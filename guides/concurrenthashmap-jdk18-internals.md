# ConcurrentHashMap 源码深潜：CAS、synchronized 桶锁与多线程协同扩容

读懂 `HashMap` 之后，面试官下一句几乎必问：「并发场景下为什么不能用 `HashMap`，`ConcurrentHashMap` 在 JDK 1.8 里到底做了哪些底层改造？」

这篇笔记直接对照 OpenJDK 8 的 `java.util.concurrent.ConcurrentHashMap` 源码，把最容易背混的四件事彻底讲透：**`sizeCtl` 状态机、CAS + 桶头 `synchronized` 的锁粒度、`ForwardingNode` 与多线程协同扩容 `helpTransfer()`、以及规避伪共享的 `CounterCell` 分段计数**。

## 为什么 JDK 1.8 放弃 Segment 分段锁，改回 synchronized？

很多资料把 JDK 1.7 和 1.8 的区别简化成一句话「1.7 用分段锁，1.8 用 CAS + synchronized」，但这并没有回答最关键的问题：**为什么 1.8 反而用了曾经被嫌弃「重」的 `synchronized`？**

| 维度 | JDK 1.7（`Segment[]` + `HashEntry[]`） | JDK 1.8（`Node[]` + 桶头锁） |
| --- | --- | --- |
| 并发度上限 | 固定为 `Segment` 数组长度（默认 16），扩容无法提升并发度 | 与哈希桶数组长度 `table.length` 同步增长，扩容后锁竞争线性下降 |
| 锁实现 | 每个 `Segment` 继承 `ReentrantLock`，带来额外对象头与 AQS 节点开销 | 桶头 `Node` 直接作为监视器锁，配合 JDK 6+ 的偏向/轻量级锁与锁粗化 |
| 内存寻址 | 两次哈希定位（先定位 `Segment`，再定位桶），缓存局部性更差 | 一次 `(n - 1) & spread(hash)` 直接命中桶，CPU L1 Cache 命中率更高 |
| 哈希冲突退化 | 链表最坏 `O(n)` | 链表长度 ≥ 8 且容量 ≥ 64 转为 `TreeBin`（红黑树封装节点），最坏 `O(log n)` |
| 扩容并发 | 单线程锁住整个 `Segment` 独占扩容 | 所有写线程碰到 `MOVED` 占位节点自动加入 `helpTransfer()` 协同搬迁 |

> 换句话说，JDK 1.8 的设计哲学是：**用更细的锁粒度（桶级）+ 无锁读（`volatile` 内存语义）+ 热点分散（扩容协作与分段计数）**，把争用压到极致。

## 核心控制字 `sizeCtl` 的五种状态

读懂 `ConcurrentHashMap` 的钥匙就是成员变量 `private transient volatile int sizeCtl;`。同一个 `int` 字段在不同阶段承载了完全不同的协议含义：

| `sizeCtl` 的值 | 语义说明 | 触发位置 |
| --- | --- | --- |
| `0` | 默认值，表示哈希表尚未初始化，首次插入时默认分配 `16` | 无参构造 |
| `> 0`（表未初始化） | 构造时传入的初始容量（会向上对齐到 2 的幂） | `new ConcurrentHashMap(cap)` |
| `> 0`（表已初始化） | 下一次触发扩容的阈值，等价于 `n - (n >>> 2)` 即 `0.75n` | `initTable()` / `transfer()` 结束后 |
| `-1` | 某个线程正在执行 `initTable()` 初始化数组，其余线程调用 `Thread.yield()` 自旋让出 CPU | `initTable()` CAS 置 `-1` |
| `< -1`（如 `-(1 + n)` 或高 16 位戳 + 低 16 位线程数） | 正在进行多线程扩容；高 16 位为容量识别戳 `resizeStamp(n)`，低 16 位记录当前参与扩容的线程数 `+ 1` | `addCount()` / `helpTransfer()` |

```java
// 1. 初始化数组时的无锁竞争（JDK 1.8 简化核心逻辑）
private final Node<K,V>[] initTable() {
    Node<K,V>[] tab; int sc;
    while ((tab = table) == null || tab.length == 0) {
        if ((sc = sizeCtl) < 0)
            Thread.yield(); // 其他线程正在初始化，礼让自旋
        else if (U.compareAndSwapInt(this, SIZECTL, sc, -1)) {
            try {
                if ((tab = table) == null || tab.length == 0) {
                    int n = (sc > 0) ? sc : DEFAULT_CAPACITY;
                    @SuppressWarnings("unchecked")
                    Node<K,V>[] nt = (Node<K,V>[])new Node<?,?>[n];
                    table = tab = nt;
                    sc = n - (n >>> 2); // 0.75 * n
                }
            } finally {
                sizeCtl = sc;
            }
            break;
        }
    }
    return tab;
}
```

## `putVal()` 写入全路径：能 CAS 就不加锁

与 `HashMap` 不同，`ConcurrentHashMap` 不允许 `key == null` 或 `value == null`（为了消除二义性：`get(k)` 返回 `null` 时，在并发环境下无法用 `containsKey(k)` 原子区分「键不存在」还是「值为 null」）。

`putVal()` 的执行被精心拆分成四条分支：

1. **哈希扩散**：`spread(h) = (h ^ (h >>> 16)) & HASH_BITS`，其中 `HASH_BITS = 0x7fffffff` 强制将符号位清零，确保普通节点的哈希值一定是非负数；**负数哈希值专门留给控制节点**（`MOVED = -1` 表示扩容迁移中，`TREEBIN = -2` 表示红黑树代理根，`RESERVED = -3` 表示 `computeIfAbsent` 临时占位）。
2. **空桶无锁写入**：通过 `tabAt(tab, i)`（底层 `Unsafe.getObjectVolatile` 保证读取最新主存引用）发现桶为空时，直接用 `casTabAt(tab, i, null, new Node<>(...))` 写入，成功立刻返回，全程零锁。
3. **遇到扩容哨兵**：若桶头节点的 `fh == MOVED (-1)`，说明其他线程正在搬迁该桶，当前写线程**不干等**，直接调用 `helpTransfer(tab, f)` 领取一段连续桶下标一起搬数据。
4. **冲突桶局部加锁**：对桶头节点 `f` 执行 `synchronized (f)`，再次校验 `tabAt(tab, i) == f`（Double-Check 防止加锁瞬间被扩容迁走），然后遍历链表尾插或委托给 `TreeBin.putTreeVal()` 插入红黑树。

```java
// 无锁读的核心：get() 全程不加任何锁！
public V get(Object key) {
    Node<K,V>[] tab; Node<K,V> e, p; int n, eh; K ek;
    int h = spread(key.hashCode());
    if ((tab = table) != null && (n = tab.length) > 0 &&
        (e = tabAt(tab, (n - 1) & h)) != null) {
        if ((eh = e.hash) == h) {
            if ((ek = e.key) == key || (ek != null && key.equals(ek)))
                return e.val; // Node.val 与 Node.next 均为 volatile
        }
        else if (eh < 0) // MOVED 转发到 nextTable，或 TREEBIN 走红黑树查找
            return (p = e.find(h, key)) != null ? p.val : null;
        while ((e = e.next) != null) {
            if (e.hash == h && ((ek = e.key) == key || (ek != null && key.equals(ek))))
                return e.val;
        }
    }
    return null;
}
```

> 关键点：`get()` 之所以能完全无锁还能保证弱一致性，靠的是三重 `volatile` 约束：`table` 数组引用本身、`tabAt()` 的 volatile 数组元素读语义、以及 `Node` 内部 `volatile V val` 和 `volatile Node<K,V> next` 的可见性与禁止重排序保证。

## 多线程协同扩容：`ForwardingNode` 与分片步长 `stride`

这是整个 JUC 里最优雅的工程设计之一。如果数组从 100 万扩容到 200 万，单线程搬迁会造成长时间 STW 级写阻塞；`ConcurrentHashMap` 把旧数组切分成若干固定步长的任务片，让所有碰到的线程一起并发搬迁：

```text
oldTab (length = 64, stride = 16)
[ 0 .. 15 ]   [ 16 .. 31 ]   [ 32 .. 47 ]   [ 48 .. 63 ]
    ▲              ▲              ▲              ▲
  待领取       Thread C 搬迁   Thread B 搬迁   Thread A 已完成
                                             (旧桶置为 ForwardingNode → nextTab)
```

- **任务分配指针 `transferIndex`**：从旧数组末尾 `n` 往 `0` 递减。每个线程通过 CAS 将 `transferIndex` 减去 `stride`（多核下为 `(n >>> 3) / NCPU`，最小 `16`），从而无锁独占 `[bound, i]` 这一段桶区间。
- **单桶迁移与 `lastRun` 复用优化**：对当前旧桶头加 `synchronized (f)`，和 `HashMap` 一样利用 `(p.hash & n) == 0` 拆分为 `ln`（低位链）和 `hn`（高位链）。额外亮点是 JDK 1.8 会先扫描找到链表尾部最后一段**连续具有相同高低位标志**的子链 `lastRun`，直接整段复用不再 `new Node`，减少 GC 压力。
- **放哨兵与读流量无感转发**：旧桶搬迁完成后，立刻通过 `setTabAt(tab, i, fwd)` 放入 `ForwardingNode`（内部持有 `nextTable` 引用且 `hash == MOVED`）。此时：
  - **读线程**落到已迁走的旧桶，调用 `ForwardingNode.find()` 会透明跳转到 `nextTable` 继续查询，全程不阻塞。
  - **写线程**落到该桶，看到 `MOVED` 就立刻调用 `helpTransfer()` 帮着领下一段步长继续搬。

## 分段计数 `CounterCell[]` 与 `@Contended` 伪共享防御

如果每次 `put()` 都在单一 `volatile long baseCount` 上做 CAS 累加，64 核高并发下所有 CPU 核心的缓存行会疯狂失效（Cache Line Ping-Pong），吞吐量直接腰斩。

`ConcurrentHashMap` 直接复用了 `LongAdder` 的思想：

1. 竞争轻时，优先 CAS 更新 `baseCount`。
2. 一旦 CAS 失败，立即按线程探针哈希 `ThreadLocalRandom.getProbe()` 映射到 `CounterCell[]` 数组的某个独立槽位做 CAS 累加。
3. 每个 `CounterCell` 类都标注了 `@sun.misc.Contended`，JVM 会在其前后填充共 **128 字节（覆盖常见 64B CPU 缓存行）**，确保不同核心修改相邻槽位时绝不触发**伪共享（False Sharing）**。
4. 调用 `mappingCount()`（推荐替代 `size()`，返回 `long` 不溢出）时，把 `baseCount` 与所有非空 `CounterCell.value` 求和即可。

## 真实生产踩坑清单

1. **JDK 8 的 `computeIfAbsent` 递归死循环 Bug**：在 JDK 8 中，如果 `computeIfAbsent(k1, key -> map.computeIfAbsent(k2, ...))` 里的 `k1` 和 `k2` 恰好落入**同一个哈希桶**，外层先对桶头加锁并写入 `ReservationNode (hash = -3)`，内层进入同一个桶会死等外层释放，导致永久自锁（JDK 9 已抛 `IllegalStateException` 修复）。生产上避免在回调里嵌套操作同一个 `ConcurrentHashMap`。
2. **复合操作不具备原子性**：`if (!map.containsKey(k)) map.put(k, v)` 是典型的竞态漏洞，必须改用原子方法 `putIfAbsent` / `compute` / `merge`。
3. **预估初始容量避免多次扩容**：虽然传入 `new ConcurrentHashMap(1000)`，底层会按 `tableSizeFor(cap + (cap >>> 1) + 1)` 计算成 `2048`（比 `HashMap` 更保守，直接留足 0.75 负载余量），提前预估数据量可以省掉大量多线程 `transfer()` 开销。
4. **不要在高频路径依赖 `size()` 做精确门控**：`size()` 是并发近似快照，且上限受限于 `Integer.MAX_VALUE`；限流与配额统计应使用独立原子计数器或 Redis Lua。
