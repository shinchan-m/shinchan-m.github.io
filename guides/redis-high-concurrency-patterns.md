# Redis 高并发工程实战：缓存一致性、分布式锁 Watchdog 与 Lua 滑动窗口限流

把 Redis 当成「加一层 `get/set`」很容易，但真正放到线上高并发场景里，最先炸掉的往往就是缓存与数据库的边界：**双写脏数据、热点 Key 击穿打挂 MySQL、分布式锁提前过期导致并发超卖、或者第三方大模型 API 额度被恶意脚本瞬间刷穿**。

这篇笔记整理我在 Spring Boot 后端与 AI Agent 网关里落地过的三套 Redis 核心模式，重点落到**可直接上线的源码级细节与 Lua 原子脚本**。

## 一、缓存一致性：为什么选「先更新 DB，再删缓存」？

工程里最常用的策略是 **Cache-Aside（旁路缓存）**：读请求先查缓存，未命中则回源 DB 并回填；写请求更新 DB 后**删除**缓存（而不是更新缓存，避免冷数据高频写入时的无效序列化开销与并发覆盖乱序）。

### 为什么不是「先删缓存，再更新 DB」？

假设请求 A（写）先删了缓存，在它更新完 MySQL 之前的毫秒窗口里，请求 B（读）进来发现缓存空了，立刻查 DB 拿到**旧值**写回缓存；随后 A 写完新值——从此缓存里永远留着旧脏数据，直到 TTL 过期。

### 「先更新 DB，再删缓存」还可能出问题吗？

理论上只有一种极低概率窗口：缓存刚好失效 → 读请求 A 查到旧值 → 写请求 B 更新 DB 并删除缓存 → 读请求 A 把旧值回填进缓存。由于写 DB 通常比回填 Redis 慢 1～2 个数量级，实战概率极低；如果要做到金融/强一致级别的兜底，工程上有两档方案：

| 级别 | 方案 | 适用场景 | 成本与权衡 |
| --- | --- | --- | --- |
| 常规业务 | 先更新 DB + 删除缓存 + 合理随机 TTL | 90% 互联网读多写少接口 | 零额外组件，极端不一致最多持续至 TTL 过期 |
| 更高一致 | **延迟双删**（写后删一次，异步延迟 300～500ms 再删一次） | 热点商品/配置更新 | 延迟时间需大于一次主从同步 + 读回填耗时 |
| 工业级解耦 | **订阅 MySQL Binlog（Canal / Debezium）→ MQ 异步删缓存** | 核心交易/账户系统 | 业务代码与缓存完全解耦，自带消费重试与顺序保证 |

## 二、穿透、击穿与雪崩：一张防线对照表

| 故障类型 | 触发本质 | 工程落地防线 |
| --- | --- | --- |
| **缓存穿透** | 查询 DB 和缓存都**不存在**的 Key（如恶意遍历负数 ID），请求直穿 MySQL | 1) 参数前置校验；2) 缓存空对象 `NULL`（短 TTL 如 60s）；3) 布隆过滤器 `RBloomFilter` 拦截绝大部分非法 Key |
| **缓存击穿** | 单个**超高频热点 Key** 过期瞬间，数万并发同时回源 DB | 1) 互斥锁（`SETNX` / Redisson）仅放行一个线程重建，其余短暂重试；2) **逻辑过期**（Redis 永不过期，Value 带 `expireAt`，异步线程池重建） |
| **缓存雪崩** | 大量 Key **同一秒集体过期** 或 Redis 实例宕机 | 1) TTL 加上随机抖动 `baseTtl + random(0, 300s)`；2) 本地二级缓存（Caffeine）+ 熔断降级（Sentinel / Resilience4j）；3) 哨兵/Cluster 高可用 |

## 三、分布式锁：从 `SET NX PX` 到 Redisson Watchdog 看门狗

手写 Redis 分布式锁最常踩的三个坑：**① 加锁和设过期时间非原子**（宕机死锁）、**② 误删别人持有的锁**、**③ 业务执行超时导致锁提前释放**。

### 1. 基础正确姿势：原子加锁 + Lua 原子校验解锁

```bash
# 加锁必须单条命令原子执行，value 必须是当前线程唯一的 UUID/requestId
SET lock:order:1024 "nodeA-thread12-9f2c" NX PX 30000
```

```lua
-- 解锁必须用 Lua 保证「比较锁归属 + 删除」原子执行，绝不能先 GET 再 DEL！
if redis.call('GET', KEYS[1]) == ARGV[1] then
    return redis.call('DEL', KEYS[1])
else
    return 0
end
```

### 2. Redisson Watchdog 自动续期机制

如果业务执行超过 30 秒，固定 TTL 锁会自动失效，此时第二个线程拿锁进来就会出现**并发双写**。Redisson 的解决方案是：

- 当调用 `lock.lock()`（**不显式传 `leaseTime`**）时，默认加锁 30 秒，并在 Netty 时间轮里启动一个后台定时任务，每隔 `leaseTime / 3 = 10 秒` 检查当前线程是否仍持有该锁。
- 若仍持有，通过 Lua `pexpire` 自动把 TTL 重新续回 30 秒；一旦进程崩溃（OOM / `kill -9`），定时任务随之死亡，锁最晚 30 秒自动释放，不会永久死锁。
- **更高阶的脑裂兜底（Fencing Token）**：即便有 Watchdog，如果持有锁的 JVM 发生长时间 Full GC（STW 40s），锁依然会被过期抢占。针对资金扣款等严格场景，必须在数据库层配合**单调递增版本号 / 乐观锁 `WHERE version = #{token}`**，让旧锁复活的请求在落库时被直接拒绝。

## 四、生产实战：Redis `ZSET` + Lua 滑动窗口限流器

在我的 Spring Boot + LangChain4j AI Agent 系统里，单次调用大模型既耗时又烧 Token 费用。固定窗口计数（`INCR + EXPIRE`）存在**窗口临界突刺问题**（例如第 59 秒和第 61 秒各放行 10 次，2 秒内瞬间打进 20 次请求）。

使用 Redis 有序集合 `ZSET` + 单段 Lua 脚本，可以用极低内存实现**毫秒级精度、严格原子**的滑动窗口限流：

```lua
-- KEYS[1]: 限流键，例如 rate:agent:uid_42
-- ARGV[1]: 当前毫秒时间戳 nowMs
-- ARGV[2]: 窗口大小（毫秒），例如 60000
-- ARGV[3]: 窗口内允许的最大请求数 limit
-- ARGV[4]: 本次请求的全局唯一标识 member（避免同毫秒覆盖）

local key       = KEYS[1]
local now       = tonumber(ARGV[1])
local windowMs  = tonumber(ARGV[2])
local limit     = tonumber(ARGV[3])
local member    = ARGV[4]

-- 1. 清理已经滑出窗口左侧的过期记录
redis.call('ZREMRANGEBYSCORE', key, 0, now - windowMs)

-- 2. 统计当前活跃窗口内的请求数
local current = redis.call('ZCARD', key)
if current >= limit then
    -- 返回 {0, 当前计数, 距离最早一条过期还剩多少毫秒}
    local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
    local retryAfter = 0
    if oldest[2] then
        retryAfter = math.max(0, tonumber(oldest[2]) + windowMs - now)
    end
    return {0, current, retryAfter}
end

-- 3. 未超限：写入本次时间戳，并刷新 Key 过期时间防止冷数据常驻内存
redis.call('ZADD', key, now, member)
redis.call('PEXPIRE', key, windowMs + 1000)
return {1, current + 1, 0}
```

### Spring Boot 侧封装调用（预加载 SHA1 减少网络传输）

```java
@Component
public class SlidingWindowRateLimiter {

    private final StringRedisTemplate redis;
    private final DefaultRedisScript<List> script;

    public SlidingWindowRateLimiter(StringRedisTemplate redis) {
        this.redis = redis;
        this.script = new DefaultRedisScript<>();
        this.script.setLocation(new ClassPathResource("lua/sliding_window.lua"));
        this.script.setResultType(List.class);
    }

    public RateDecision tryAcquire(String userId, Duration window, int limit) {
        long now = System.currentTimeMillis();
        String member = now + ":" + UUID.randomUUID().toString().substring(0, 8);
        @SuppressWarnings("unchecked")
        List<Long> res = redis.execute(
                script,
                Collections.singletonList("rate:agent:" + userId),
                String.valueOf(now),
                String.valueOf(window.toMillis()),
                String.valueOf(limit),
                member
        );
        boolean allowed = res != null && !res.isEmpty() && res.get(0) == 1L;
        long count = (res != null && res.size() > 1) ? res.get(1) : limit;
        long retryAfterMs = (res != null && res.size() > 2) ? res.get(2) : window.toMillis();
        return new RateDecision(allowed, count, retryAfterMs);
    }
}
```

> 回到首页下方的「**交互式工程实验室**」，你可以直接在线压测这套 `ZSET` 滑动窗口算法，实时观察窗口滑动、配额占满与精确 `Retry-After` 倒计时。
