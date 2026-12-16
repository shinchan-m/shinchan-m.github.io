# MySQL InnoDB 底层原理：B+ 树、MVCC ReadView 与间隙锁死锁实录

写业务 SQL 的时候，MySQL 看起来像一个黑盒；一旦线上出现慢查询雪崩、幻读或者 `Deadlock found when trying to get lock`，不懂 InnoDB 的页结构、MVCC 版本链和行锁范围规则，排查只能靠猜。

这篇笔记从底层 16KB 数据页出发，把 **B+ 树三层容量推导、MVCC ReadView 可见性算法、RC/RR 锁范围矩阵** 以及一个**可完整复现的间隙锁死锁案例**串成一条清晰主线。

## 一、InnoDB B+ 树：为什么三层就能扛住两千万行？

InnoDB 默认的磁盘 I/O 最小单位是 **Page（16 KB = 16,384 字节）**。之所以用 B+ 树而不是二叉树、红黑树或 B 树，核心目标只有一个：**把树高死死压在 3 层以内，让一次主键检索最多只发生 1～3 次磁盘 I/O（且非叶子节点常驻 Buffer Pool 内存）**。

我们来算一笔精确账：

- **非叶子节点（索引页）**：只存「主键值 + 子页指针」。假设主键为 `BIGINT`（8 字节），页指针为 6 字节，一条索引项仅占 `14 字节`。扣除页头页尾约 1KB，单个 16KB 索引页可存放：
  `15,360 / 14 ≈ 1,097` 个子页指针（工程上按填充率估算约 **1,000～1,170 叉**）。
- **叶子节点（数据页）**：存放完整行记录。假设单行业务数据占 `1 KB`，一页可存约 **15 行**。
- **三层 B+ 树理论承载量**：
  - 第 1 层（根节点）：1 页 → 指向约 1,100 个二级索引页
  - 第 2 层（中间层）：1,100 页 → 指向 `1,100 × 1,100 ≈ 121 万` 个叶子数据页
  - 第 3 层（叶子层）：`121 万 × 15 ≈ 1,815 万 ～ 2,100 万` 行记录！

> 这也是为什么业界流传「单表超过两千万行建议评估分表或归档」的真正物理原因——树高一旦从 3 层涨到 4 层，且 Buffer Pool 放不下索引层时，随机回表 I/O 会断崖式放大。

### 聚簇索引 vs 二级索引与「回表」

- **聚簇索引（Clustered Index）**：叶子节点直接存整行数据，物理上按主键有序（这就是为什么**强烈建议自增/趋势递增主键**——随机 UUID 会导致高频页分裂 Page Split 和大量磁盘碎片）。
- **二级索引（Secondary Index）**：叶子节点只存「索引列值 + 主键 ID」。若 `SELECT` 需要的字段不在二级索引里，就需要拿主键去聚簇索引再查一次，称为**回表**；如果二级索引已经包含所有查询列（`EXPLAIN` 中 `Extra` 出现 `Using index`），就是**覆盖索引**，直接省掉回表。

## 二、MVCC 底层真相：Undo Log 版本链与 ReadView

InnoDB 能在不加读锁的前提下实现「读不阻塞写、写不阻塞读」（快照读），靠的是隐藏列、Undo Log 版本链与 `ReadView` 三件套协同工作。

每一行聚簇索引记录背后都藏着两个关键系统列：

- `DB_TRX_ID`（6 字节）：最后一次修改该行的事务 ID（全局严格递增）。
- `DB_ROLL_PTR`（7 字节）：回滚指针，指向 `Undo Log` 中该行的上一个历史版本，串成一条单向版本链。

```text
当前行 (id=10, name="v3", trx_id=205)
   │ roll_ptr
   ▼
Undo v2 (id=10, name="v2", trx_id=201)
   │ roll_ptr
   ▼
Undo v1 (id=10, name="v1", trx_id=195)  ← 事务 202 的 ReadView 命中此处！
```

### ReadView 四元组与精确可见性判定

当事务发起快照读时，InnoDB 生成一个 `ReadView`，记录当前时刻活跃（未提交）的事务快照：

| 字段 | 含义 |
| --- | --- |
| `m_ids` | 生成 ReadView 时，系统内所有活跃且未提交的事务 ID 集合 |
| `min_trx_id` | `m_ids` 中的最小值（低水位） |
| `max_trx_id` | 系统即将分配给下一个新事务的 ID（高水位，注意不是 `m_ids` 最大值） |
| `creator_trx_id` | 创建当前 ReadView 的事务自身 ID |

遍历版本链时，针对每个版本的 `trx_id` 按固定顺序判断四条规则：

1. `trx_id == creator_trx_id`：是自己修改的数据 → **可见**。
2. `trx_id < min_trx_id`：该版本在 ReadView 创建前早已提交 → **可见**。
3. `trx_id >= max_trx_id`：该版本在 ReadView 创建之后才开启 → **不可见**，顺着 `roll_ptr` 找旧版本。
4. `min_trx_id <= trx_id < max_trx_id`：
   - 若 `trx_id` 在 `m_ids` 中：创建快照时它还没提交 → **不可见**，继续找旧版本；
   - 若 `trx_id` 不在 `m_ids` 中：创建快照时它已经提交 → **可见**。

### RC 与 RR 的本质差异只有一句话

- **READ COMMITTED（读已提交）**：**每一次 `SELECT` 语句**都会重新生成一个新的 `ReadView`，因此能立刻看到别人刚刚提交的最新数据。
- **REPEATABLE READ（可重复读，MySQL 默认）**：**仅在事务内第一次 `SELECT` 时**生成一次 `ReadView` 并复用至事务结束，保证同一事务里反复快照读结果完全一致。

> 容易忽略的细节：RR 级别下，MVCC 解决的是**快照读**下的幻读；一旦你在事务里执行 `UPDATE` / `DELETE` / `SELECT ... FOR UPDATE`（**当前读**），就会绕过快照读看到最新已提交记录——此时防止并发插入幻行的机制不再是 MVCC，而是 **Next-Key Lock（临键锁）**。

## 三、InnoDB 行锁、间隙锁与 Next-Key Lock 规则

InnoDB 的锁默认加在**索引记录**上（如果 `WHERE` 条件没走索引导致全表扫描，会退化为锁住聚簇索引全部记录与间隙，极易拖垮并发！）。在 RR 隔离级别下，默认加锁基本单位是 **Next-Key Lock = 左开右闭区间 `(prev, curr]`**，但会针对唯一索引做精准退化：

| 查询条件（RR 级别 `FOR UPDATE`） | 索引类型 | 实际加锁范围 |
| --- | --- | --- |
| 等值查询且**命中**记录（如 `id = 10`） | 唯一索引 / 主键 | 退化为 **Record Lock（仅锁 `10` 这一行）** |
| 等值查询但**未命中**（如表中有 `5, 15`，查 `id = 10`） | 唯一索引 / 主键 | 退化为 **Gap Lock `(5, 15)`**，阻止向该区间插入 |
| 等值查询且命中记录（如 `age = 20`） | 普通非唯一索引 | 对命中项加 **Next-Key Lock `(prev, 20]`**，并向后扫描到第一个不满足项加 **Gap Lock `(20, next)`** |
| 范围查询（如 `id >= 10 AND id < 20`） | 主键 / 普通索引 | 逐个索引区间加 **Next-Key Lock**，直至第一个越界记录（MySQL 8.0.18+ 对唯一索引上限有优化） |

## 四、经典死锁现场复现：`INSERT` + 间隙锁互相等待

很多同学以为「表里根本没有这条数据，怎么还会死锁？」——恰恰相反，**高并发下最常见的 InnoDB 死锁就是「查无此行 → 拿间隙锁 → 插入意向锁互相阻塞」**！

假设表 `orders` 现有主键 `id = 10` 和 `id = 20`（不存在 `id = 15`），隔离级别为默认 RR：

```sql
-- T1                                    -- T2
BEGIN;                                   BEGIN;
-- 1. 查 id=15 不存在，获取 Gap Lock (10, 20)
SELECT * FROM orders
  WHERE id = 15 FOR UPDATE;
                                         -- 2. Gap Lock 之间彼此兼容！
                                         --    T2 也顺利拿到 Gap Lock (10, 20)
                                         SELECT * FROM orders
                                           WHERE id = 15 FOR UPDATE;
-- 3. T1 尝试插入 id=15，申请插入意向锁，
--    被 T2 的 Gap Lock (10, 20) 阻塞等待
INSERT INTO orders(id, amount)
  VALUES (15, 100);
                                         -- 4. T2 尝试插入 id=15，申请插入意向锁，
                                         --    被 T1 的 Gap Lock (10, 20) 阻塞 → 环路形成！
                                         INSERT INTO orders(id, amount)
                                           VALUES (15, 100);
                                         -- ERROR 1213 (40001): Deadlock found!
```

### 线上排查与根治手段

1. **第一时间抓取现场**：执行 `SHOW ENGINE INNODB STATUS\G`，重点看 `LATEST DETECTED DEADLOCK` 段里的 `HOLDS THE LOCK(S)` 与 `WAITING FOR THIS LOCK TO BE GRANTED`（如果看到 `lock_mode X locks gap before rec insert intention waiting`，基本 100% 就是上述场景）。
2. **用 `INSERT ... ON DUPLICATE KEY UPDATE` 或唯一约束兜底**：不要用「先 `SELECT ... FOR UPDATE` 判空，不存在再 `INSERT`」的两段式反模式，直接利用数据库唯一索引的原子性 `INSERT IGNORE` / 捕获 `DuplicateKeyException` 重试更新。
3. **互联网高并发业务评估切换到 RC 隔离级别**：在不需要 RR 强一致快照的场景下，将隔离级别设为 `READ COMMITTED` + `binlog_format = ROW`，InnoDB 会禁用大部分 Gap Lock，死锁率通常能直接下降一个数量级。
4. **保持固定加锁顺序、缩短事务体积**：禁止在数据库事务内部做 RPC / 大模型 HTTP 调用，把外部网络耗时全部移出 `@Transactional` 边界之外。
