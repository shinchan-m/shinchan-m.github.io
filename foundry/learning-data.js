/**
 * MJC // KNOWLEDGE REFINERY — 6-Zone Backend & AI Agent Learning Curriculum
 * Real source-level study checkpoints, 2027 internship interview drills,
 * and step-by-step live distributed architecture walkthroughs.
 */

export const ZONES = {
  juc: {
    id: "juc",
    zoneLabel: "ZONE A · JAVA CORE & JUC",
    short: "A区 Java内核/JUC",
    title: "Java 核心与 JUC 并发精馏主塔群",
    subtitle: "52m 不锈钢主蒸馏塔 · 对应 HashMap / ConcurrentHashMap / JVM 并发底层",
    summary: "全厂最高 52m 精馏塔群。把集合框架、CAS 自旋、synchronized 锁升级与多线程协同扩容，映射为高压分馏塔的逐层分离工艺。",
    monographUrl: "../posts/concurrenthashmap-jdk18-internals.html",
    monographTitle: "ConcurrentHashMap 源码深潜专著",
    extraUrl: "../posts/hashmap-source-analysis.html",
    extraTitle: "HashMap 源码解析",
    accentHex: "#6ce6ff",
    accentInt: 0x6ce6ff,
    focusPos: [-28, 24, -24],
    camPos: [18, 30, 24],
    ringPos: [-28, 0.16, -24],
    ringRadius: 17.5,
    checklist: [
      { id: "juc-1", title: "HashMap 高 16 位异或扰动 h ^ (h >>> 16) 与 2 的幂位掩码", tag: "HashMap", hint: "把高 16 位特征混入低 16 位，减少小表长下 (n-1)&hash 的低位碰撞。" },
      { id: "juc-2", title: "链表转红黑树双阈值：桶长 >= 8 且数组容量 >= 64（泊松分布推导）", tag: "树化", hint: "负载 0.75 下单桶 8 元素概率 < 0.00000006；表小优先扩容而非过早树化。" },
      { id: "juc-3", title: "JDK 1.8 扩容 (e.hash & oldCap) == 0 免 rehash 拆分为 lo / hi 链", tag: "Resize", hint: "只测新增那 1 bit：0 留原位，1 平移 +oldCap，且尾插法彻底根除头插成环。" },
      { id: "juc-4", title: "ConcurrentHashMap sizeCtl 五态控制字（-1 / -(1+N) / 0 / >0）", tag: "sizeCtl", hint: "-1 正在初始化；< -1 高 16 位扩容邮戳、低 16 位表示 (扩容线程数+1)。" },
      { id: "juc-5", title: "ForwardingNode(MOVED=-1) 读无锁转发与 stride>=16 多线程协同扩容", tag: "Transfer", hint: "遇到 MOVED 节点读线程透明转发 nextTable，写线程主动调用 helpTransfer() 帮忙搬迁。" },
      { id: "juc-6", title: "CounterCell[] 分段计数 + @Contended 128B 缓存行填充防伪共享", tag: "CPU Cache", hint: "高并发下 baseCount CAS 竞争失败自动降级分散累加，避免 L1 Cache Line 乒乓失效。" }
    ],
    drills: [
      {
        q: "JDK 1.8 HashMap 扩容为 2 倍时，判断节点留在原位还是迁移到 index + oldCap 的核心位运算是？",
        options: [
          "重新调用 key.hashCode() % newCap 取模",
          "判断 (e.hash & oldCap) == 0（仅检测新增的 1 个高位 bit）",
          "判断 (e.hash & (newCap - 1)) == 0",
          "比较链表长度是否超过 TREEIFY_THRESHOLD"
        ],
        answer: 1,
        explain: "oldCap 恒为 2 的幂（二进制只有 1 个 1）。扩容后掩码只在 oldCap 对应那一位多出 1 个 bit：该位为 0 留在原桶 loHead，为 1 精准平移 oldCap 进 hiHead，完全无需重新 hash。"
      },
      {
        q: "ConcurrentHashMap 在多线程执行 helpTransfer() 协同扩容期间，另一条线程执行 get(key) 会发生什么？",
        options: [
          "阻塞等待所有桶迁移完成后再读取",
          "加整表 ReentrantLock 保证强一致",
          "遇到 ForwardingNode(hash=-1) 时无锁透明路由到 nextTable 查询",
          "直接抛出 ConcurrentModificationException"
        ],
        answer: 2,
        explain: "已迁移完成的旧桶头会被替换为 ForwardingNode（hash = MOVED = -1），其 find() 方法会直接把读请求转发至 nextTable，整个 get() 链路基于 volatile Node[] 实现全程无锁。"
      },
      {
        q: "为什么 ConcurrentHashMap.computeIfAbsent() 在 JDK 8 中如果 Lambda 内嵌套写入同桶 Key 会触发死锁？",
        options: [
          "因为使用了公平锁导致线程饥饿",
          "外层先占用了 ReservationNode 并持有该桶 synchronized 锁，内层若落入同桶会死等该占位节点替换",
          "因为触发了全局 GC STW",
          "因为 CAS 自旋没有退出条件"
        ],
        answer: 1,
        explain: "JDK 8 computeIfAbsent 会先插入占位节点并加桶锁，若回调里递归更新映射到同一槽位的 Key，会进入死循环等待 ReservationNode 变为真实节点（JDK 9+ 已显式检测并抛 IllegalStateException）。"
      },
      {
        q: "HotSpot JVM 中 synchronized 锁升级的完整演进路径，以及为什么 JDK 15 后默认废弃了偏向锁？",
        options: [
          "无锁 → 重量级锁 → 轻量级锁；废弃是因为内存不够",
          "无锁 → 偏向锁 → 轻量级锁（CAS 自旋）→ 重量级锁（ObjectMonitor）；高并发多线程竞争下偏向锁撤销需进入全局 SafePoint，STW 开销反而高于收益",
          "直接全程使用操作系统互斥量 pthread_mutex",
          "锁降级只能在 Full GC 时关闭"
        ],
        answer: 1,
        explain: "偏向锁假设锁总由同一线程反复重入；现代高并发服务端（线程池/Netty/Spring）普遍存在多线程交替抢锁，批量撤销偏向锁触发 SafePoint 停顿，反而拖累吞吐，故 JDK 15 起默认禁用。"
      },
      {
        q: "ReentrantLock 底层基于 AQS（AbstractQueuedSynchronizer），非公平锁（默认）为何吞吐量通常显著高于公平锁？",
        options: [
          "非公平锁不使用 volatile state 字段",
          "新到来线程可直接 CAS 抢占锁，避免每次都将正在运行的线程挂起再唤醒 CLH 队列头节点所产生的内核态上下文切换开销",
          "公平锁不支持可重入",
          "非公平锁底层用的是 synchronized 字节码"
        ],
        answer: 1,
        explain: "线程唤醒（LockSupport.unpark）到真正拿到 CPU 调度存在微秒级延迟。非公平锁允许刚释放锁瞬间到达的活跃线程直接 CAS 插队完成短临界区，大幅减少线程阻塞/唤醒的上下文切换次数。"
      }
    ]
  },

  innodb: {
    id: "innodb",
    zoneLabel: "ZONE B · MYSQL INNODB & MVCC",
    short: "B区 InnoDB/MVCC",
    title: "MySQL InnoDB 与 MVCC 加氢反应器区",
    subtitle: "双联重壁加氢塔 + 四层卧式 B+ 树换热列 · 事务隔离与锁排查实战",
    summary: "对应 MySQL 存储引擎核心：16KB 数据页物理结构、聚簇与覆盖索引、Undo Log 多版本链与 Next-Key / Gap Lock 间隙锁死锁机理。",
    monographUrl: "../posts/mysql-innodb-mvcc-locks.html",
    monographTitle: "MySQL InnoDB 底层原理专著",
    accentHex: "#ff9d4d",
    accentInt: 0xff9d4d,
    focusPos: [-30, 16, 22],
    camPos: [14, 28, 56],
    ringPos: [-30, 0.16, 22],
    ringRadius: 17.5,
    checklist: [
      { id: "db-1", title: "16KB 页结构推演：非叶子 ~1,170 叉 × 叶子 ~15 行 → 三层 B+ 树 ~2,000 万行", tag: "B+ Tree", hint: "非叶子 14B/项 (8B BIGINT + 6B 指针) → 1,170² × 15 ≈ 2,050 万行，仅需 2~3 次磁盘 I/O。" },
      { id: "db-2", title: "聚簇索引 vs 二级索引回表成本，覆盖索引与最左前缀匹配原则", tag: "Index", hint: "二级索引叶子只存主键值；SELECT 字段全在联合索引内即覆盖索引 (Using index)，免回表。" },
      { id: "db-3", title: "隐藏列 DB_TRX_ID / DB_ROLL_PTR 串联 Undo Log 版本链实现无锁快照读", tag: "MVCC", hint: "普通 SELECT 按 ReadView 沿 roll_ptr 回溯可见历史版本，实现读写完全不互斥。" },
      { id: "db-4", title: "ReadView 四元组判定：RC 每次 SELECT 新建 vs RR 事务首次复用", tag: "ReadView", hint: "m_ids / min_trx_id / max_trx_id / creator_trx_id 决定每条 Undo 版本的可见性。" },
      { id: "db-5", title: "RR 下 Next-Key Lock 退化规则（唯一等值命中退行锁，未命中退间隙锁）", tag: "Lock", hint: "Next-Key = Record Lock + Gap Lock；普通索引等值命中还会向右锁到首个不满足记录间隙。" },
      { id: "db-6", title: "经典并发 SELECT...FOR UPDATE + INSERT 间隙锁死锁复现与根治", tag: "Deadlock", hint: "Gap Lock 间互相兼容却阻塞插入意向锁；用唯一约束 INSERT ON DUPLICATE KEY 原子替代。" }
    ],
    drills: [
      {
        q: "在 MySQL 默认 RR（可重复读）隔离级别下，事务 T1 先执行普通 SELECT 生成 ReadView，随后事务 T2 提交了一行 UPDATE，此时 T1 如果执行一条 UPDATE 命中该行再执行普通 SELECT，会读到谁的值？",
        options: [
          "依然读到 T1 启动时的旧快照值，完全看不到 T2 的修改",
          "读到 T1 自己 UPDATE 后的最新值（当前读触发了 DB_TRX_ID 覆写为 T1 自身）",
          "直接报错 Lock wait timeout exceeded",
          "触发脏读，读到未提交的事务数据"
        ],
        answer: 1,
        explain: "UPDATE 属于当前读，会读取最新已提交版本（含 T2 修改）并写入新版本，新版本的 DB_TRX_ID 变为 T1 自身 ID。ReadView 判断 trx_id == creator_trx_id 恒可见，因此后续快照读会看到更新后结果（即经典“幻读/快照突破”场景）。"
      },
      {
        q: "为什么两个并发事务在 RR 级别下先对一条不存在的记录执行 SELECT ... FOR UPDATE，再各自执行 INSERT 该记录，极易引发死锁？",
        options: [
          "Gap Lock 之间互斥，第一个事务直接报错",
          "Gap Lock 之间彼此兼容，两事务同时持有同一间隙锁，随后 INSERT 申请插入意向锁时互相等待对方释放间隙锁",
          "Undo Log 空间写满导致回滚",
          "表级元数据锁 MDL 冲突"
        ],
        answer: 1,
        explain: "间隙锁（Gap Lock）只阻塞插入意向锁（Insert Intention Lock），间隙锁之间互不排斥。T1、T2 同时拿到 (10, 20) 的 Gap Lock，再各自 INSERT 时互相卡死，InnoDB 死锁检测立刻回滚其一。"
      },
      {
        q: "三层 B+ 树支撑约 2,000 万行数据的前提假设里，单个 16KB 叶子页约存 15 行，估算依据是每行记录约多大？",
        options: [
          "约 16 字节",
          "约 1 KB（16KB 除去页头页尾约 15KB ÷ 1KB ≈ 15 行）",
          "约 64 KB",
          "每页只能存 1 行"
        ],
        answer: 1,
        explain: "非叶子页存 8B BIGINT 主键 + 6B 页指针 = 14B，单页可放 ~1,170 个指针；两层非叶子可指向 1,170² ≈ 136 万个叶子页；按单行 ~1KB 计每叶子页 ~15 行，总计约 2,050 万行。"
      },
      {
        q: "线上慢查询 EXPLAIN 输出中，以下哪种 type + Extra 组合通常代表性能最差、必须立即优化？",
        options: [
          "type = const, Extra = Using index",
          "type = ref, Extra = Using index condition",
          "type = ALL, Extra = Using filesort; Using temporary",
          "type = range, Extra = Using where"
        ],
        answer: 2,
        explain: "type=ALL 代表全表扫描，叠加 Using filesort（无法利用索引顺序需内存/磁盘外排）与 Using temporary（建临时表分组/去重），百万行表下极易打满 CPU 与磁盘 I/O。"
      },
      {
        q: "MySQL InnoDB 事务提交采用 Redo Log（WAL）与 Binlog 两阶段提交（2PC），若在写入 Binlog 后、写 Redo Log commit 标记前突然断电，重启崩溃恢复会如何处理？",
        options: [
          "直接回滚该事务，因为 Redo Log 还没有 commit 标记",
          "检查处于 prepare 状态的 Redo Log 中的 XID，发现 Binlog 中该事务已完整落盘，则直接提交该事务以保证主从复制一致",
          "清空整个 ibdata1 表空间",
          "要求 DBA 手动删除 Binlog 后才能启动"
        ],
        answer: 1,
        explain: "崩溃恢复以“Redo prepare + Binlog 完整（同 XID）”为提交判定准绳：只要 Binlog 已写全（可能已同步给从库），重启时即使 Redo 未打 commit 标记也会自动补提交，确保主库恢复状态与从库严格一致。"
      }
    ]
  },

  redis: {
    id: "redis",
    zoneLabel: "ZONE C · REDIS CONCURRENCY & LUA",
    short: "C区 Redis高并发炉阵",
    title: "Redis 高并发与 Lua 限流高温裂解炉阵",
    subtitle: "6 联高温裂解炉 + 蓝钢桁架 + U 型膨胀管 · 缓存一致性与削峰阀门",
    summary: "借鉴镇海炼化标志性的连排高温裂解炉与纵横蓝钢桁架。承担全厂入口削峰、Cache-Aside 一致性、分布式锁续期与 Lua 原子限流。",
    monographUrl: "../posts/redis-high-concurrency-patterns.html",
    monographTitle: "Redis 高并发工程实战专著",
    accentHex: "#f5b841",
    accentInt: 0xf5b841,
    focusPos: [30, 14, -22],
    camPos: [74, 33, 22],
    ringPos: [30, 0.16, -22],
    ringRadius: 19.5,
    checklist: [
      { id: "rd-1", title: "Cache-Aside 先写 DB 再删缓存，以及高并发下 Binlog + Canal 异步删缓存", tag: "Consistency", hint: "规避并发更新缓存乱序覆盖脏数据；删失败由 Canal 订阅 Binlog 幂等重试保证最终一致。" },
      { id: "rd-2", title: "穿透（布隆过滤器/空值）、击穿（互斥锁/逻辑过期）、雪崩（随机TTL+多级缓存）", tag: "Defense", hint: "热点 Key 永不过期 + 逻辑时间戳后台异步重建，既保吞吐又彻底消除击穿抖动。" },
      { id: "rd-3", title: "Redisson Watchdog 默认 30s 过期 / 每 10s 自动续期机制与防误删校验", tag: "Lock", hint: "仅在未显式传 leaseTime 时启动看门狗；解锁用 Lua 校验 threadId 归属防止误删他人锁。" },
      { id: "rd-4", title: "主从异步复制导致锁丢失风险与数据库版本号 Fencing Token 最终兜底", tag: "Fencing", hint: "主节点宕机 Failover 可能双持锁；核心账务必须在 DB 层校验递增 version/Fencing Token。" },
      { id: "rd-5", title: "ZSET + 单段 Lua 原子执行 ZREMRANGEBYSCORE / ZCARD / ZADD 滑动窗口限流", tag: "Lua", hint: "单次 RTT + 单线程原子性；用毫秒时间戳作 score、唯一 reqId 作 member 防同毫秒覆盖。" },
      { id: "rd-6", title: "RDB Copy-on-Write vs AOF Rewrite 混合持久化，以及 BigKey UNLINK 异步治理", tag: "Ops", hint: "Redis 4.0+ 默认混合持久化兼顾秒级加载与低丢失；严禁主线程同步 DEL 百万级 BigKey。" }
    ],
    drills: [
      {
        q: "使用 Redis ZSET 实现滑动窗口限流时，为什么要把 ZREMRANGEBYSCORE、ZCARD 和 ZADD 封装进一段 Lua 脚本？",
        options: [
          "只是为了减少 Java 代码行数",
          "Lua 能在 Redis 单线程模型下原子执行多条命令，避免并发检查 ZCARD 通过后同时 ZADD 导致超放流量，并省去多次 RTT",
          "Redis 原生不支持 ZCARD 命令",
          "Lua 可以让 Redis 开启多线程并行写同一 ZSET"
        ],
        answer: 1,
        explain: "若分三次发网络请求，多个请求可能同时读到 ZCARD = limit - 1 并全部写入导致限流击穿；Lua 脚本在单线程事件循环中不可被打断，兼具严格原子性与单次 RTT 低延迟。"
      },
      {
        q: "为什么在 Cache-Aside 模式下，工程上推荐“先更新数据库，再删除缓存”而不是“先更新数据库，再更新缓存”？",
        options: [
          "删除命令比写入命令贵",
          "并发写 A/B 时更新缓存可能因网络乱序导致旧值覆盖新值，且冷数据频繁写缓存造成大量无效序列化与内存浪费",
          "Redis 不支持覆盖已有 Key",
          "先删缓存一定不会脏读"
        ],
        answer: 1,
        explain: "线程 A 写 DB(1) → 线程 B 写 DB(2) → 线程 B 更新缓存(2) → 线程 A 慢一步更新缓存(1)，导致 DB=2 而缓存长期脏为 1；删缓存（Lazy Loading）可避免写乱序覆盖，配合重试/Binlog 最终一致。"
      },
      {
        q: "在 Redis 主从集群中，即使使用了 Redisson Watchdog，极端主节点宕机仍可能出现双客户端同时持锁，生产级终极防线是什么？",
        options: [
          "把锁超时时间改成 24 小时",
          "引入单调递增的 Fencing Token（或数据库唯一约束 / 乐观锁 version 条件更新）在存储层校验",
          "改用 String 类型的 GET + SET",
          "关闭 Redis 持久化"
        ],
        answer: 1,
        explain: "主从异步复制未同步锁 Key 时发生 Failover，新主可能再次发锁。分布式锁只是并发优化，资金/库存等强一致写操作必须配合 DB 乐观锁版本号或单调 Fencing Token 兜底。"
      },
      {
        q: "生产 Redis 突然出现 P99 延迟毛刺（从 1ms 飙到 300ms），排查发现存在一个包含 20 万元素的 Hash BigKey，线上安全清理应使用哪条命令？",
        options: [
          "直接执行 DEL big_hash 一次性删干净",
          "使用 UNLINK 异步释放（或先 HSCAN 分批 HDEL 再 UNLINK），避免 DEL 在单线程主循环同步回收海量内存阻塞所有请求",
          "执行 FLUSHALL 清空整库",
          "重启宿主机 Linux"
        ],
        answer: 1,
        explain: "DEL 是同步阻塞释放内存，删百万级元素大 Key 会卡死 Redis 主线程数百毫秒；UNLINK 仅 O(1) 从全局字典摘除并交给后台 BIO 线程异步回收，超大集合建议 HSCAN + 分批 HDEL 更平稳。"
      },
      {
        q: "高并发读多写少场景下，为了最大限度降低 Redis 与 MySQL 双写不一致，且保证“删缓存失败”也能最终收敛，大厂最稳妥的工程方案是？",
        options: [
          "先删缓存再更新 MySQL，不用重试",
          "业务代码同步更新 MySQL 后删除缓存，并配合 Canal 订阅 MySQL Binlog 异步重试删除缓存（兼顾解耦与最终一致）",
          "只写 Redis，每天凌晨同步一次 MySQL",
          "给每个读请求都加全局分布式写锁"
        ],
        answer: 1,
        explain: "Cache-Aside（先更 DB 再删缓存）概率上几乎消除脏写，但业务进程在更完 DB 后可能宕机导致删缓存丢失。接入 Canal 消费 Binlog 异步删缓存 + 失败重试（MQ 死信兜底），既无业务侵入又能保障最终一致。"
      }
    ]
  },

  agent: {
    id: "agent",
    zoneLabel: "ZONE D · SPRING BOOT & MCP AI AGENT",
    short: "D区 MCP/Agent催化塔",
    title: "Spring Boot + MCP AI Agent 催化裂化中枢",
    subtitle: "球顶 FCC 催化裂化反应器 + 6 步 ReAct 推理环 · 差异化核心王牌",
    summary: "全厂最精密的催化裂化核心装置。融合 Spring Boot 3.x、LangChain4j、MCP JSON-RPC 2.0 协议、SQL 只读沙箱与 Token 成本治理。",
    monographUrl: "../posts/mcp-protocol-langchain4j-architecture.html",
    monographTitle: "MCP & Java AI Agent 架构专著",
    extraUrl: "../posts/ai-agent-differentiation.html",
    extraTitle: "AI Agent + Java 差异化策略",
    accentHex: "#7ee8c8",
    accentInt: 0x7ee8c8,
    focusPos: [28, 21, 22],
    camPos: [0, 32, 60],
    ringPos: [30, 0.16, 22],
    ringRadius: 17.5,
    checklist: [
      { id: "ai-1", title: "MCP JSON-RPC 2.0 传输协议帧（stdio / Streamable HTTP · tools/list & call）", tag: "MCP", hint: "标准化工具发现与调用协议，让同一批 Java 企业工具无需重复写胶水即可跨模型复用。" },
      { id: "ai-2", title: "Java 四层工具调用网关：Schema 强校验 → 权限鉴权 → 超时隔离 → 结果截断", tag: "Gateway", hint: "独立线程池 + 30s 硬超时防慢 I/O 拖垮主服务；8KB 截断防脏响应打爆上下文窗口。" },
      { id: "ai-3", title: "ReAct 循环防死锁：MAX_STEPS <= 6、重复调用指纹检测与降级话术", tag: "ReAct", hint: "对 (toolName + canonicalArgs) 算哈希，连续重复 2 次立即中止并向用户说明原因。" },
      { id: "ai-4", title: "Text-to-SQL 双层安全沙箱：独立只读 DB 账号 + JSqlParser AST 白名单", tag: "Sandbox", hint: "绝不信任 Prompt 软约束！AST 校验仅放行单条 SELECT 并强插 LIMIT，DB 账号零写权限。" },
      { id: "ai-5", title: "Token 治理：稳定 System Prefix 命中 Prompt Caching (-68%) + 单会话预算熔断", tag: "FinOps", hint: "把动态时间与上下文移至末尾 User 帧，保持静态系统前缀 100% 稳定触发服务端缓存折扣。" },
      { id: "ai-6", title: "企业级混合 RAG：BM25 + 向量双路召回 → RRF 融合 → Cross-Encoder Rerank", tag: "RAG", hint: "补齐纯 Embedding 对精确错误码与表名不敏感的短板，大幅提升 Top-3 上下文信噪比。" }
    ],
    drills: [
      {
        q: "企业级 Java AI Agent 允许 LLM 调用数据库查询工具时，只靠“在 Prompt 里写禁止 DELETE/DROP”为什么远远不够？",
        options: [
          "Prompt 太短模型看不清",
          "Prompt 注入极易绕过软约束，必须采用“JSqlParser 语法树只允许单条 SELECT + 独立 MySQL 只读权限账号 + 强制 LIMIT”多层硬沙箱",
          "MySQL 不允许 SELECT",
          "LLM 从不会生成 DELETE 语句"
        ],
        answer: 1,
        explain: "任何写在 System Prompt 里的安全规则都属于概率性软约束。必须把安全前移到确定性代码层（AST 校验禁多语句/子查询写操作）和数据库 RBAC 层（只授 SELECT 权限）双保险。"
      },
      {
        q: "为什么在 Spring Boot AI Agent 里，不应该把当前时间戳或随机 RequestId 拼在 System Prompt 最开头？",
        options: [
          "会导致 JSON 解析失败",
          "会破坏大模型服务端 Prompt Caching 的最长公共前缀匹配，导致每次多轮工具调用都失去缓存折扣，成本飙升 3~5 倍",
          "会导致 Spring IoC 启动变慢",
          "会影响 MySQL 索引"
        ],
        answer: 1,
        explain: "主流 LLM 的 Prompt Caching 严格依赖前缀完全一致。应把静态角色说明、Tools Schema 固定放在最前面，把动态时间与用户输入放在最后一条 User Message。"
      },
      {
        q: "在 Java 工具网关调用外部 MCP Server 时，为什么必须做 CompletableFuture 线程池隔离 + 8KB 返回截断？",
        options: [
          "防止外部慢工具拖垮 Tomcat 主线程，并防止单次工具返回几百 KB 脏日志瞬间打爆 LLM Context Window 与 Token 预算",
          "Java 只能处理 8KB 字符串",
          "MCP 协议规定超时必须是 100ms",
          "为了替代 Redis 缓存"
        ],
        answer: 0,
        explain: "慢 I/O 隔离（独立线程池 + 硬超时）保护核心业务可用性；输出截断 + 结构化摘要保护上下文窗口不被垃圾数据污染，同时防止账单失控。"
      },
      {
        q: "Spring Boot 业务代码中，类内部方法 A 直接调用同类标有 @Transactional 的方法 B，为什么事务往往不会生效？",
        options: [
          "MySQL 不支持 Spring 事务",
          "Spring AOP 默认基于动态代理，this.methodB() 属于目标对象内部自调用，绕过了代理对象拦截器链",
          "@Transactional 只能加在 Controller 层",
          "因为方法 B 抛出的是 RuntimeException"
        ],
        answer: 1,
        explain: "Spring 声明式事务通过代理拦截外部调用开启/提交事务。类内自调用走的是原始 target 的 this 指针，完全跳过代理。解法：拆分独立 Service Bean（最推荐）或注入自身代理。"
      },
      {
        q: "企业级 Java AI Agent 接入内部文档库做 RAG 时，相比单纯向量 Top-K 检索，引入“BM25 关键词 + 向量双路召回 → RRF 融合 → Cross-Encoder Rerank”的核心收益是？",
        options: [
          "可以省去分词器与向量数据库",
          "补齐纯向量对精确错误码/表名/订单号等字面词不敏感的短板，并通过交叉编码器精排显著提升 Top-3 上下文信噪比、抑制大模型幻觉",
          "让单次调用 Token 消耗增加 10 倍",
          "绕过 LLM 的 Context Window 限制"
        ],
        answer: 1,
        explain: "纯 Embedding 对专有名词、报错码（如 ORA-01555、sizeCtl）召回极弱；BM25 精确匹配字面词、向量捕获语义，经 RRF（倒数排名融合）去重后由 Cross-Encoder 精排，能把高质量片段压入极短上下文中，大幅提升问答准确率。"
      }
    ]
  },

  infra: {
    id: "infra",
    zoneLabel: "ZONE E · ARTERIAL PIPE RACKS & DEVOPS",
    short: "E区 管廊/Docker/协议",
    title: "立体钢铁主干管廊 · Docker 与协议网络枢纽",
    subtitle: "260m 贯穿大道三层 6 联管廊 + 卧式储罐群 · 容器化与协议实证",
    summary: "串联全厂 6 大厂区的动脉管廊与立式浮顶储罐区。涵盖 WSL2 + Docker Desktop 容器数据卷治理、SignalR / OneBot 协议审计与自动化部署。",
    monographUrl: "../posts/copilot-personal-agent-research.html",
    monographTitle: "Copilot 协议逆向实证报告",
    extraUrl: "../posts/windows-docker-linux-mysql.html",
    extraTitle: "Docker + MySQL 实战",
    accentHex: "#7db6ff",
    accentInt: 0x7db6ff,
    focusPos: [-28, 12, 62],
    camPos: [10, 28, 104],
    ringPos: [-28, 0.16, 62],
    ringRadius: 18.0,
    checklist: [
      { id: "inf-1", title: "Windows WSL2 + Docker Desktop 数据卷挂载到 D 盘避免撑爆系统盘", tag: "Docker", hint: "计算与存储分离：-v 持久化 /var/lib/mysql，容器随时可重建升级且零数据丢失。" },
      { id: "inf-2", title: "国内镜像加速配置与容器 restart: always 开机自启守护", tag: "DevOps", hint: "配置 daemon.json registry-mirrors + 健康检查 healthcheck 保障本地开发库秒级自愈。" },
      { id: "inf-3", title: "SignalR Chathub 实时长连接帧拆包与开源代理源码级证伪方法", tag: "SignalR", hint: "固定 Commit Hash 读路由代码 + 离线 Mock 断言，区分“文本兼容”与“真 tool_calls”。" },
      { id: "inf-4", title: "OneBot v11 WebSocket 双向消息总线（AstrBot + NapCat + DeepSeek）", tag: "OneBot", hint: "反向 WS 解耦协议端与业务编排端，支持独立热重启、长期记忆与语音插件扩展。" },
      { id: "inf-5", title: "零第三方依赖 Node.js 离线复现测试集与 GitHub Pages 自动化发布", tag: "Testing", hint: "所有技术结论都配可离线复现脚本与确定性回归测试，杜绝“在我机器上能跑”。" },
      { id: "inf-6", title: "Linux 排障实战：ss -lnt 全连接队列溢出、top -Hp + jstack / Arthas CPU 100%", tag: "Linux", hint: "盯住 LISTEN Send-Q/Recv-Q 调大 somaxconn；Arthas thread -n 3 三秒定位死循环源码行。" }
    ],
    drills: [
      {
        q: "在 Windows 宿主机运行 Docker MySQL 容器时，为什么必须通过 -v 挂载外部卷（Bind Mount / Named Volume）到宿主机 D 盘？",
        options: [
          "不挂载容器无法启动",
          "容器自身可写层随容器删除而销毁，挂载独立数据卷能实现容器升级重建时数据持久化且避免 C 盘空间耗尽",
          "挂载后 MySQL 不需要密码",
          "可以提高 CPU 主频"
        ],
        answer: 1,
        explain: "遵循“计算与存储分离”的云原生原则：容器随时可销毁重建，将 /var/lib/mysql 映射到宿主机持久化目录，才能安全升级镜像并防止 C 盘 vhdx 无限膨胀。"
      },
      {
        q: "在审计第三方开源 AI 代理仓库声称“支持 Claude Code / Codex 工具调用”时，最可靠的工程验证方式是？",
        options: [
          "直接相信 README 里的宣传截图",
          "固定 Commit Hash 阅读路由与协议转换源码，并编写离线 Mock HTTP/SignalR 断言脚本验证 tools 字段是否真正下发与回传",
          "问大模型它支不支持",
          "只测试一句 Hello World"
        ],
        answer: 1,
        explain: "很多代理仅做了文本聊天兼容或伪造模型名标签，实际丢弃了 tools/tool_calls 协议字段。源码级定位 + 可复现离线断言是唯一不会自欺欺人的工程标准。"
      },
      {
        q: "AstrBot + NapCat 机器人架构采用 OneBot 反向 WebSocket 的核心优势是什么？",
        options: [
          "把协议端（QQ 登录）与业务编排端（LLM/记忆/插件）彻底解耦，双方可独立重启升级",
          "不需要联网就能用 DeepSeek",
          "可以让 QQ 消息延迟变成 0ms",
          "替代了操作系统内核"
        ],
        answer: 0,
        explain: "反向 WS 模式下客户端主动重连服务端，实现进程隔离、断线自愈与跨语言插件扩展，避免协议端掉线拖死整个 Agent 记忆与业务服务。"
      },
      {
        q: "线上 Java 容器突然 CPU 飙升至 100%，在 Linux 宿主机/容器内秒级定位具体哪一行 Java 代码死循环的标准三步命令流是？",
        options: [
          "ls -la → ping localhost → reboot",
          "top -Hp <pid> 找高 CPU 线程 tid → printf '%x\\n' <tid> 转十六进制 → jstack <pid> | grep -A 30 <hex_tid>（或直接 arthas thread -n 3）",
          "cat /etc/hosts → free -m → rm -rf /tmp/*",
          "直接把容器 CPU 核数翻倍掩盖问题"
        ],
        answer: 1,
        explain: "top -Hp 锁定 OS 线程号，转 16 进制对应 JVM 线程栈里的 nid=0x...，jstack 直接精确打印正在疯狂消耗 CPU 的源码行号；装有 Arthas 时一条 `thread -n 3` 3 秒出结果。"
      },
      {
        q: "高并发大促压测期间，Linux 服务端出现大量客户端连接超时但 CPU 却不高，ss -lnt 显示 Recv-Q 长期打满接近 Send-Q，最可能遇到了什么网络瓶颈？",
        options: [
          "DNS 根服务器宕机",
          "TCP 全连接队列（Accept Queue，受限于 min(somaxconn, backlog)）溢出导致内核丢弃三次握手 ACK 包，需调大 net.core.somaxconn 与应用 backlog 并排查 accept 线程阻塞",
          "本地回环地址 127.0.0.1 被禁用",
          "磁盘 inode 耗尽"
        ],
        answer: 1,
        explain: "ss -lnt 中 LISTEN 状态的 Send-Q 即全连接队列上限，Recv-Q 为当前堆积待 accept 连接数。配合 `netstat -s | grep -i listen` 若见 overflowed 飙升，即确认为全连接队列打满，需同步调优内核 somaxconn 与 Tomcat/Netty acceptCount。"
      }
    ]
  },

  system: {
    id: "system",
    zoneLabel: "ZONE F · SYSTEM DESIGN & ALGORITHMS",
    short: "F区 系统设计/球罐群",
    title: "高压球罐集群 · 系统设计与 2027 实习冲刺中枢",
    subtitle: "四联白钛高压球罐（Hortonspheres）+ 4×4 并发桶阵 · 架构取舍与刷题雷达",
    summary: "四座白钛高压球罐构成全厂缓冲压舱石。沉淀高并发系统设计方法论（秒杀/短链/分布式ID）、树图 DP 算法专题与 2027 实习核心差异化准备。",
    monographUrl: "../index.html#playground",
    monographTitle: "打开首页在线交互式实验室",
    extraUrl: "../index.html#roadmap",
    extraTitle: "查看技术纵深路线",
    accentHex: "#c4b5ff",
    accentInt: 0xc4b5ff,
    focusPos: [30, 12, 62],
    camPos: [-6, 28, 106],
    ringPos: [30, 0.16, 62],
    ringRadius: 18.5,
    checklist: [
      { id: "sys-1", title: "高并发读多写少：本地 Caffeine + Redis + MySQL 多级缓存与一致性权衡", tag: "Design", hint: "本地缓存抗极端热点 (微秒级)，Redis 扛分布式共享，MQ 广播失效通知兜底一致。" },
      { id: "sys-2", title: "分布式唯一 ID：雪花算法 Snowflake 64bit 结构与时钟回拨应对", tag: "Dist-ID", hint: "1b符号 + 41b毫秒 + 10b机器 + 12b序列；趋势递增对 InnoDB B+ 树聚簇索引极其友好。" },
      { id: "sys-3", title: "消息队列削峰填谷：Kafka/MQ 消费幂等性（唯一键/状态机）与死信队列", tag: "MQ", hint: "依托 DB 唯一索引或 WHERE status='INIT' 原子更新实现真幂等，异常消息进 DLQ 告警。" },
      { id: "sys-4", title: "高频算法专题：二叉树遍历/LCA、图论拓扑与最短路、背包与区间 DP", tag: "Algo", hint: "每日保持 1~2 题手写边界调试，面试时能清晰分析时间/空间复杂度与工程取舍。" },
      { id: "sys-5", title: "简历硬核差异化：1 个可量化压测的 Java + MCP AI Agent 真实工程项目", tag: "2027 实习", hint: "用 QPS、P99 延迟、缓存命中率、Token 降本百分比等真实压测指标代替空泛 CRUD 描述。" },
      { id: "sys-6", title: "分布式事务取舍：Transactional Outbox 本地消息表 + MQ 消费幂等 vs XA/2PC", tag: "Dist-Tx", hint: "高并发严禁跨库 XA 长锁；业务表与事件表同库 ACID 落盘 + Canal/MQ 异步幂等消费零丢单。" }
    ],
    drills: [
      {
        q: "设计高并发秒杀/抢券系统时，从流量入口到落库的标准“漏斗逐层削峰”顺序是？",
        options: [
          "所有请求直打 MySQL 行锁，靠数据库扛住",
          "前端防抖/CDN 静态化 → 网关/Redis Lua 滑动窗口限流 → Redis 原子预扣减库存 → MQ 异步落库 + DB 唯一约束防超卖",
          "全部写入本地 ArrayList 再定时保存",
          "每次请求重启一次 Spring Boot"
        ],
        answer: 1,
        explain: "把 99% 无效/超额流量拦截在网关与内存级 Redis Lua 原子脚本之前，只有拿到资格的极少数请求进入 MQ 异步平滑落库，配合 DB 唯一索引保证最终幂等与零超卖。"
      },
      {
        q: "消费者从消息队列拉取订单支付消息时，因网络抖动可能收到重复消息，如何设计“真幂等”？",
        options: [
          "假设 MQ 绝对只投递一次（Exactly-Once）",
          "基于业务唯一键（如 order_no 唯一索引 / 状态机 UPDATE ... WHERE status='INIT'）在 DB 原子去重",
          "在内存里用普通 HashSet 存一下",
          "给消费者加 5 秒 sleep"
        ],
        answer: 1,
        explain: "分布式网络不存在脱离存储层的绝对 Exactly-Once。最稳妥的是利用数据库唯一约束（防重表）或带前置条件的 CAS 状态机更新，确保重复消费 100 次结果完全等价于 1 次。"
      },
      {
        q: "雪花算法（Snowflake）64 位 ID 在服务器发生 NTP 时钟回拨时，最稳妥的工程处理策略是？",
        options: [
          "忽略回拨继续生成，撞 ID 再说",
          "轻微回拨（如 <5ms）自旋等待追上；大幅回拨则抛出告警或切换备用 WorkerId / 扩展序列位",
          "把系统时间强行改到 2099 年",
          "改用 UUIDv4 作为 InnoDB 自增聚簇主键"
        ],
        answer: 1,
        explain: "短回拨自旋等待成本极低；大幅回拨需报错摘流或使用百度 UidGenerator / 美团 Leaf 那样借助外部存储分配递增纪元/WorkerId，切忌用无序 UUID 当 InnoDB 聚簇主键以免频繁页分裂。"
      },
      {
        q: "在设计千万级短链系统（如把长 URL 压成 7 位短码）时，62 进制（0-9a-zA-Z）7 位可表示多少条不重复短链，且为何常用发号器 + Base62 而非直接 MD5 截断？",
        options: [
          "仅约 62 万条；MD5 速度太慢",
          "62^7 ≈ 3.52 万亿条；趋势递增分布式发号器转 Base62 天然零冲突无需查库判重，且按序写入 B+ 树几乎零页分裂",
          "只有 1,000 万条；Base62 可以逆向还原原始长链",
          "必须用 UUID 才能保证唯一"
        ],
        answer: 1,
        explain: "62^7 = 3,521,614,606,208（3.5 万亿）。哈希截断存在碰撞风险必须每次查 DB 回表重试；号段发号器（如 Leaf-Segment）转 Base62 零碰撞、吞吐极高，配合 Redis 缓存热点短链即可扛十万级 QPS。"
      },
      {
        q: "在电商下单扣库存 + 发积分的跨微服务场景中，为什么高并发互联网大厂普遍采用“本地消息表（Transactional Outbox）+ MQ 最终一致性”而非传统 XA 两阶段强一致事务？",
        options: [
          "MySQL 根本不支持 XA 语法",
          "XA 强一致需在协调期间长期持有多个库的底层行锁，并发吞吐骤降且单点故障易锁死；本地消息表借同一库 ACID 事务原子落盘业务与事件，异步投递 MQ + 消费幂等即可实现高吞吐最终一致",
          "本地消息表不需要数据库事务",
          "MQ 可以在不落盘的情况下永不丢消息"
        ],
        answer: 1,
        explain: "XA/2PC 在跨网络 RTT 期间锁住多节点数据库资源，高并发下极易雪崩。Outbox 模式把“写订单”和“写待发事件表”放进同一个本地 InnoDB 事务保证原子性，后台轮询或 Debezium/Canal 转发至 MQ，下游幂等消费即可兼顾高吞吐与零丢单。"
      }
    ]
  }
};

/* ==========================================================
 * 3 Interactive Step-by-Step Architecture Walkthroughs
 * Camera flies automatically station-by-station showing REAL code!
 * ========================================================== */
export const WALKTHROUGHS = {
  mcp_flow: {
    id: "mcp_flow",
    name: "MCP Agent 全链路追踪",
    colorHex: "#6ce6ff",
    simKind: "mcp",
    steps: [
      {
        zone: "redis",
        badge: "STEP 01 / 04 · 入口限流阀门",
        title: "U02 Redis Lua 滑动窗口校验放行",
        camPos: [58, 25, 10],
        target: [28, 13, -22],
        desc: "用户发起自然语言查数请求，首先抵达 C 区高温裂解限流阀：单段 Lua 原子清理过期窗口并校验配额，防止恶意刷爆 LLM Token 账单。",
        code: `-- EVALSHA sliding_window.lua 1 rl:agent:u42 60000 20 <now> <reqId>\nredis.call('ZREMRANGEBYSCORE', KEYS[1], 0, now - window)\nif redis.call('ZCARD', KEYS[1]) >= limit then return {0, retryMs} end\nredis.call('ZADD', KEYS[1], now, reqId)\nreturn {1, remaining}  -- ALLOWED (0.38ms)`
      },
      {
        zone: "agent",
        badge: "STEP 02 / 04 · 催化裂化路由",
        title: "D 区 MCP 主塔 JSON-RPC 2.0 工具调度",
        camPos: [0, 31, 58],
        target: [28, 20, 22],
        desc: "Spring Boot + LangChain4j 命中静态 System Prompt Cache (-68% 费用)，大模型输出标准 MCP tools/call 帧并进入独立 CompletableFuture 隔离线程池。",
        code: `{\n  "jsonrpc": "2.0", "id": "call-09",\n  "method": "tools/call",\n  "params": {\n    "name": "query_readonly_sql",\n    "arguments": { "sql": "SELECT dept, COUNT(*) FROM orders GROUP BY dept LIMIT 20" }\n  }\n}`
      },
      {
        zone: "innodb",
        badge: "STEP 03 / 04 · 只读沙箱 × MVCC 快照读",
        title: "B 区 InnoDB 加氢反应器无锁查表",
        camPos: [6, 22, 56],
        target: [-30, 14, 22],
        desc: "JSqlParser 语法树确认仅含单条 SELECT 后，通过独立只读账号路由至 InnoDB 聚簇/二级覆盖索引，走 ReadView + Undo Log 无锁快照读秒级返回。",
        code: `Statement stmt = CCJSqlParserUtil.parse(sql);\nif (!(stmt instanceof Select)) throw new SecurityException("READONLY_ONLY");\n// MySQL InnoDB: Covering Index + MVCC Snapshot (Zero Lock)\n// Returned 12 rows in 4.2ms · Truncated <= 8KB guard`
      },
      {
        zone: "juc",
        badge: "STEP 04 / 04 · 并发聚合与记忆落盘",
        title: "A 区 ConcurrentHashMap 会话状态回写",
        camPos: [20, 29, 24],
        target: [-28, 22, -24],
        desc: "工具执行结果截断后回传给 LLM 生成最终结论，同时以桶头细粒度锁更新本地 Token 预算计数与上下文缓存，完成零阻塞闭环。",
        code: `tokenCounters.compute(sessionId, (k, acc) -> {\n  int next = (acc == null ? 0 : acc) + usage.totalTokens();\n  if (next > MAX_SESSION_BUDGET) tripCircuitBreaker(k);\n  return next;\n});`
      }
    ]
  },

  spike_flow: {
    id: "spike_flow",
    name: "12K QPS 突发压测防线",
    colorHex: "#f5b841",
    simKind: "spike",
    steps: [
      {
        zone: "redis",
        badge: "STEP 01 / 03 · 流量突增 4.4× 削峰",
        title: "C 区六联裂解炉全负荷触发 429 限流",
        camPos: [64, 28, 18],
        target: [30, 14, -22],
        desc: "秒杀/热点突发 12,480 QPS 涌入主干管廊。C 区裂解炉升温泄压，布隆过滤器拦截非法 Key，热点商品走逻辑过期异步重建，超额流量直接返回 HTTP 429。",
        code: `HTTP/1.1 429 Too Many Requests\nRetry-After: 1\nX-RateLimit-Remaining: 0\n// Cache Hit Ratio: 99.3% · 11,920 req/s absorbed before DB`
      },
      {
        zone: "system",
        badge: "STEP 02 / 03 · 本地并发桶阵扩容",
        title: "F 区 4×4 并发罐区触发多线程协同迁移",
        camPos: [-6, 28, 104],
        target: [28, 11, 60],
        desc: "高并发读写冲击本地热点缓存，ConcurrentHashMap 检测到 size >= sizeCtl，多条工作线程按 stride >= 16 认领区间并发搬迁桶槽，期间读请求通过 ForwardingNode 无锁转发。",
        code: `// OpenJDK 8 ConcurrentHashMap.transfer()\nint stride = (NCPU > 1) ? (n >>> 3) / NCPU : n;\nif (stride < MIN_TRANSFER_STRIDE) stride = 16;\n// Worker threads claim [bound, i] via CAS(transferIndex)`
      },
      {
        zone: "innodb",
        badge: "STEP 03 / 03 · 下游存储稳态兜底",
        title: "B 区 InnoDB 连接池零雪崩 · P99 < 45ms",
        camPos: [8, 22, 58],
        target: [-30, 14, 22],
        desc: "经过 C 区与 F 区逐层削峰，真正打到 MySQL 主库的写请求平滑稳定在 560 TPS，缓冲池命中率保持 99.8%，核心链路安然度过洪峰。",
        code: `UPDATE stock SET qty = qty - 1, version = version + 1\nWHERE sku_id = 10086 AND qty > 0 AND version = #{fencingVer};\n-- Rows matched: 1 · Zero oversell · P99 = 38.4ms`
      }
    ]
  },

  mvcc_flow: {
    id: "mvcc_flow",
    name: "RR 间隙锁死锁形成与根治",
    colorHex: "#ff5c6e",
    simKind: "mvcc",
    steps: [
      {
        zone: "innodb",
        badge: "STEP 01 / 03 · 两个事务同时拿 Gap Lock",
        title: "B 区加氢塔：不存在记录上的当前读冲突隐患",
        camPos: [2, 20, 52],
        target: [-30, 13, 22],
        desc: "表中主键已有 10 和 20。T1 与 T2 同时检查 id=15 是否存在并加排他锁。由于 Gap Lock 彼此兼容，两事务同时成功锁住 (10, 20) 间隙！",
        code: `-- Session T1 & Session T2 (RR Isolation)\nBEGIN;\nSELECT * FROM orders WHERE id = 15 FOR UPDATE;\n-- Both acquire Gap Lock on (10, 20) — COMPATIBLE!`
      },
      {
        zone: "innodb",
        badge: "STEP 02 / 03 · 插入意向锁形成死锁环",
        title: "警报触发：T1 与 T2 相互等待对方释放间隙锁",
        camPos: [-6, 18, 44],
        target: [-30, 13, 22],
        desc: "两事务确认记录不存在后，紧接着各自尝试 INSERT id=15。INSERT 需申请插入意向锁，被对方持有的 Gap Lock 死死卡住 → ERROR 1213 Deadlock！",
        code: `-- T1 waits for T2's Gap Lock; T2 waits for T1's Gap Lock!\nINSERT INTO orders(id, amount) VALUES (15, 9900);\n-- ERROR 1213 (40001): Deadlock found when trying to get lock`
      },
      {
        zone: "infra",
        badge: "STEP 03 / 03 · 工业级根治方案",
        title: "以唯一约束原子幂等写替代“先查后插”",
        camPos: [14, 24, 92],
        target: [-28, 12, 62],
        desc: "根治方法极简：废除反模式“先 SELECT FOR UPDATE 再 INSERT”，直接依赖唯一索引原子执行 INSERT ... ON DUPLICATE KEY UPDATE，或业务允许时切 RC 隔离级别消除间隙锁。",
        code: `-- Atomic, Deadlock-Free Production Pattern:\nINSERT INTO orders(order_no, amount) VALUES ('ORD-15', 9900)\nON DUPLICATE KEY UPDATE amount = VALUES(amount);\n-- Single atomic round-trip · Zero Gap Lock contention`
      }
    ]
  },

  ops_flow: {
    id: "ops_flow",
    name: "CPU 100% 排障实战",
    colorHex: "#b8a6ff",
    simKind: "nominal",
    steps: [
      {
        zone: "infra",
        badge: "STEP 01 / 04 · 容器现场锁定高耗线程",
        title: "E 区管廊入口：top -Hp + Arthas 3 秒定位线程栈",
        camPos: [10, 26, 102],
        target: [-28, 12, 62],
        desc: "线上告警显示 Java 服务 CPU 飙至 390%、接口大面积超时。第一时间进入容器用 top -Hp 与 Arthas 锁定最耗 CPU 的前 3 个线程，切忌直接重启毁尸灭迹。",
        code: `$ docker exec -it agent-api bash\n$ top -Hp 1                     # Found TID=418 (98.4% CPU)\n$ printf "%x\\n" 418             # -> 0x1a2\n$ arthas> thread -n 3 -i 2000   # Instant hot stacktrace!`
      },
      {
        zone: "juc",
        badge: "STEP 02 / 04 · 定位 JUC 锁竞争 / 递归死循环",
        title: "A 区主塔：发现 JDK 8 computeIfAbsent 同桶死锁",
        camPos: [20, 29, 24],
        target: [-28, 22, -24],
        desc: "线程栈精确指向 ConcurrentHashMap.computeIfAbsent 内部桶锁阻塞（或递归计算落入同桶死等 ReservationNode），导致 Tomcat 200 个工作线程全数打满 BLOCKED。",
        code: `"http-nio-8080-exec-42" #68 prio=5 BLOCKED\n  at java.util.concurrent.ConcurrentHashMap.computeIfAbsent(1660)\n  - waiting to lock <0x000000076b12a0> (ReservationNode)\n// Fix: Pre-compute value outside map or avoid nested map writes!`
      },
      {
        zone: "innodb",
        badge: "STEP 03 / 04 · 同步核查 MySQL 慢查询拖尾",
        title: "B 区加氢塔：EXPLAIN 捕获漏索引全表扫描",
        camPos: [14, 28, 56],
        target: [-30, 16, 22],
        desc: "排查数据库慢日志发现高频 SQL 命中 type=ALL + Using filesort，连接池被慢查占满引发级联雪崩。立刻补建联合覆盖索引，查询耗时从 1,840ms 降至 3.1ms。",
        code: `EXPLAIN SELECT id, status FROM orders WHERE user_id=42 ORDER BY created_at DESC LIMIT 20;\n-- BEFORE: type=ALL, rows=2,410,000, Extra=Using where; Using filesort\nALTER TABLE orders ADD INDEX idx_uid_ctime_st (user_id, created_at, status);\n-- AFTER:  type=ref, rows=18, Extra=Backward index scan; Using index`
      },
      {
        zone: "redis",
        badge: "STEP 04 / 04 · 消除 Redis BigKey 尾延迟毛刺",
        title: "C 区裂解炉：HSCAN 分批 + UNLINK 平滑摘除大 Key",
        camPos: [74, 33, 22],
        target: [30, 14, -22],
        desc: "最后通过 redis-cli --bigkeys 发现历史会话缓存单 Hash 达 48MB。改用分桶存储 + UNLINK 后台异步释放，全厂 P99 彻底恢复至 14.2ms 稳态！",
        code: `$ redis-cli --bigkeys -i 0.1\n# Found BIG Hash: session:archive (184,200 fields, 48.6MB)\n> UNLINK session:archive    # O(1) non-blocking async free\n# Result: CPU 12% · P99 14.2ms · Zero packet drops`
      }
    ]
  },

  cache_flow: {
    id: "cache_flow",
    name: "Redis + MySQL 双写一致性 · Canal 异步删缓存",
    colorHex: "#54e6b8",
    simKind: "mcp",
    steps: [
      {
        zone: "innodb",
        badge: "STEP 01 / 04 · 业务事务落库写 Binlog",
        title: "B 区 InnoDB 主库：先提交数据库事务并落盘 ROW Binlog",
        camPos: [10, 24, 56],
        target: [-30, 14, 22],
        desc: "写请求遵循 Cache-Aside 铁律：先在 InnoDB 内完成行锁更新与 WAL+Binlog 两阶段提交，绝不在更新 DB 前先写脏缓存，避免并发乱序覆盖。",
        code: `BEGIN;\nUPDATE sku_stock SET price = 29900, version = version + 1\nWHERE sku_id = 10086;\nCOMMIT;  -- 2PC Redo(commit) + Binlog(ROW) flushed atomically`
      },
      {
        zone: "redis",
        badge: "STEP 02 / 04 · 同步删缓存",
        title: "C 区 Redis 炉阵：立即 DEL 热点 Key 缩短脏读窗口",
        camPos: [74, 32, 22],
        target: [30, 14, -22],
        desc: "DB 提交成功后业务线程立即异步/同步 DEL 对应缓存 Key。绝大多数请求在 1ms 内即可失效旧缓存，下次读触发 Lazy Loading 回源最新数据。",
        code: `// Cache-Aside fast path (Java + Spring Data Redis)\nstringRedisTemplate.delete("sku:detail:10086");\n// What if process crashes right here before DEL completes? -> Step 03!`
      },
      {
        zone: "infra",
        badge: "STEP 03 / 04 · Canal 伪装从库订阅 Binlog",
        title: "E 区管廊总线：Canal 监听 Binlog 投递 MQ 兜底重试",
        camPos: [12, 24, 96],
        target: [-28, 12, 62],
        desc: "Canal 模拟 MySQL Slave 实时拉取 Binlog ROW 变更事件并投递至 Kafka/RocketMQ。即使应用进程在 Step 02 宕机，下游消费者仍能按指数退避可靠重试删缓存。",
        code: `// Canal Binlog -> Kafka Consumer (Idempotent Cache Evict)\nif ("UPDATE".equals(evt.getType()) && "sku_stock".equals(evt.getTable())) {\n  stringRedisTemplate.unlink("sku:detail:" + evt.getRowId());\n  ack.acknowledge(); // Failure triggers retry + DLQ alert!\n}`
      },
      {
        zone: "system",
        badge: "STEP 04 / 04 · 多级缓存最终一致收敛",
        title: "F 区高并发球罐群：本地 Caffeine 广播失效 + P99 < 8ms",
        camPos: [-6, 28, 104],
        target: [28, 12, 60],
        desc: "若接入了本地 Caffeine 抗极端热点，MQ 同步以广播模式通知全部应用节点逐出本地缓存条目，实现多级缓存毫秒级最终一致且零业务侵入。",
        code: `// Broadcast pub/sub invalidation for L1 Caffeine + L2 Redis\nlocalSkuCache.invalidate(skuId);\n// Result: 99.4% L1+L2 Hit Rate · Zero long-lived dirty cache!`
      }
    ]
  },

  rag_flow: {
    id: "rag_flow",
    name: "Hybrid RAG + Prompt Cache 管线",
    colorHex: "#7ee8fa",
    simKind: "mcp",
    steps: [
      {
        zone: "redis",
        badge: "STEP 01 / 04 · 语义向量二级缓存",
        title: "C 区 Redis 炉阵：高频 Query Embedding 缓存免重复调用",
        camPos: [74, 32, 22],
        target: [30, 14, -22],
        desc: "用户提问先经 SHA-256 标准化查 Redis 语义缓存，命中则直接复用 1536 维浮点向量，省去 120ms 外部 Embedding API 往返与费用。",
        code: `String key = "emb:v3:" + sha256(normalizeQuery(q));\nfloat[] vec = redisEmbCache.get(key);\nif (vec == null) { vec = embedModel.embed(q); redisEmbCache.setEx(key, vec, 24h); }`
      },
      {
        zone: "innodb",
        badge: "STEP 02 / 04 · 元数据权限前置过滤",
        title: "B 区存储中枢：多租户 ACL + 文档切块溯源联合召回",
        camPos: [10, 24, 56],
        target: [-30, 14, 22],
        desc: "严禁先全库搜 TopK 再事后过滤权限（导致空召回或越权泄密）！必须将 tenant_id 与 dept_acl 下推至 BM25 + 向量检索前置过滤条件。",
        code: `-- Pre-filtered Hybrid Recall (Tenant ACL Pushed Down!)\nSELECT doc_id, chunk_text FROM kb_chunks\nWHERE tenant_id = ? AND acl_role IN (?) -- Zero cross-tenant leak\nORDER BY embedding <=> ? LIMIT 30;`
      },
      {
        zone: "juc",
        badge: "STEP 03 / 04 · 并发双路 RRF 重排",
        title: "A 区 JUC 主塔：CompletableFuture 并行召回 + RRF 融合",
        camPos: [20, 29, 24],
        target: [-28, 22, -24],
        desc: "A 区独立 IO 线程池并行拉取 BM25 精准关键词（保订单号/专有名词）与稠密向量 Top-30，用倒数排名融合 RRF + Cross-Encoder 精排取 Top-5。",
        code: `// Parallel BM25 + Vector Recall + Reciprocal Rank Fusion (k = 60)\ndouble rrfScore = 1.0 / (60 + rankBm25) + 1.0 / (60 + rankVector);\nList<Chunk> top5 = crossEncoder.rerank(query, fusedTop20, 5); // Recall@5 +28%`
      },
      {
        zone: "agent",
        badge: "STEP 04 / 04 · 静态前缀 Prompt Cache",
        title: "D 区 MCP 主塔：固化 System Prefix 命中缓存降本 68%",
        camPos: [0, 31, 58],
        target: [28, 20, 22],
        desc: "将不变的系统角色约束与工具 Schema 置于 Prompt 最前段以命中 LLM Prefix Cache，把精排 Top-5 证据块追加至尾部并强制输出引用编号，杜绝幻觉。",
        code: `// [STATIC CACHED PREFIX] System Rules + MCP Tool Schemas (-68% input cost)\n// [DYNAMIC SUFFIX]       Verified Top-5 Chunks [ref#1..#5] + User Query\nreturn chatModel.stream(cachedPrefix, groundedContext); // TTFT 310ms`
      }
    ]
  }
};
