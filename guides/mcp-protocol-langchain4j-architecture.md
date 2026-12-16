# MCP 协议与 Java AI Agent 工程架构：从 JSON-RPC 传输到安全沙箱与 Token 治理

2025 年之前，每接一个新工具（数据库、GitHub、本地文档、工单系统），都要按各家模型厂商的 Function Calling Schema 重新写一遍胶水代码。**MCP（Model Context Protocol）**把这件事抽象成了类似 USB-C 的统一协议层：主机应用（Java Agent）只需要实现一次 MCP Client，就能热插拔任何遵循协议的 Tool / Resource Server。

这篇架构笔记聚焦于如何在 **Spring Boot + LangChain4j** 技术栈里把 MCP 协议真正工程化落地，并补齐生产系统绕不开的**安全沙箱、超时隔离与 Token 成本治理**。

## 一、MCP 协议本质：基于 JSON-RPC 2.0 的三类原语

MCP 并不神秘，它的线缆层是标准 **JSON-RPC 2.0**，支持两种主流传输方式：

- **`stdio` 传输**：适合本机或同容器内的轻量 CLI 工具 Server（Host 启动子进程，通过 `stdin/stdout` 逐行收发 JSON-RPC 帧）。
- **Streamable HTTP / SSE 传输**：适合微服务与云端部署，Java 后端通过标准 HTTP POST 发送请求，长耗时工具调用通过 SSE 流式返回进度与结果，天然支持负载均衡与鉴权头传递。

协议围绕三大核心能力组织：

| 原语 | 控制权 | 典型用途 |
| --- | --- | --- |
| **Tools** | 模型驱动（Model-controlled） | 执行 SQL 只读查询、调用内部 API、创建工单、触发构建 |
| **Resources** | 应用驱动（Application-controlled） | 暴露只读上下文数据源（如表结构 DDL、架构文档、运行日志片段） |
| **Prompts** | 用户驱动（User-controlled） | 复用标准化提示词模板（如慢 SQL 诊断模板、发布前巡检清单） |

### 一次完整的 `initialize → tools/list → tools/call` 交互帧

```json
// 1. 客户端发现远端工具清单
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/list",
  "params": {}
}

// 2. 模型决策后，Agent 宿主转发结构化工具调用
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "query_readonly_sql",
    "arguments": {
      "sql": "SELECT status, COUNT(*) AS cnt FROM orders WHERE created_at >= '2026-11-01' GROUP BY status LIMIT 20"
    }
  }
}
```

## 二、Java 侧分层架构：把「模型推理」与「确定性边界」彻底拆开

很多 Demo 把大模型 Prompt、SQL 拼接和业务逻辑揉在一个 Controller 里，上线后既没法单测也不敢给写权限。我在 Spring Boot + LangChain4j 里采用清晰的四层隔离：

```text
[ HTTP / SSE Controller ]  ── Redis 滑动窗口限流 + 租户鉴权
           │
[ Agent Orchestrator ]     ── ReAct 循环上限 (maxSteps=6) + 总预算熔断
           │
[ Tool Gateway / Sandbox ] ── 参数 Schema 校验 · SQL 只读白名单 · 30s 超时隔离
           │
[ MCP Client / Local @Tool ] ── 统一适配本地 Bean 工具与远端 MCP Server
```

### 关键实现：给所有工具套上统一超时与可观测性切面

大模型有时会生成全表扫描 SQL，或者调用的外部 MCP 服务发生网络挂起。必须把每一次工具调用放进受控线程池，并用 `CompletableFuture` 硬性截断超时：

```java
public ToolExecutionResult executeSafely(String toolName, Supplier<String> action, Duration timeout) {
    long startNs = System.nanoTime();
    try {
        String output = CompletableFuture
                .supplyAsync(action, toolExecutor)
                .orTimeout(timeout.toMillis(), TimeUnit.MILLISECONDS)
                .join();
        // 截断超长返回值，防止一次 SQL 吐出 5 万行瞬间打爆上下文窗口！
        String bounded = output.length() > 8_000
                ? output.substring(0, 8_000) + "\n...[truncated, total=" + output.length() + " chars]"
                : output;
        return ToolExecutionResult.ok(toolName, bounded, elapsedMs(startNs));
    } catch (CompletionException ex) {
        Throwable cause = ex.getCause();
        if (cause instanceof TimeoutException) {
            return ToolExecutionResult.retryableError(toolName, "工具执行超时(" + timeout.toSeconds() + "s)，请缩小查询范围");
        }
        return ToolExecutionResult.fatalError(toolName, "参数或执行异常: " + cause.getMessage());
    }
}
```

> 一个极其有用的工程细节：**不要把 Java 堆栈直接抛回前端，而是把简明、可操作的错误提示作为 Tool Observation 返回给模型**（例如「查询超时，请增加时间范围或 `LIMIT`」）。绝大多数现代推理模型拿到清晰报错后，下一轮会自动修正 SQL 并成功拿到结果。

## 三、SQL 工具沙箱：绝不把数据库直接裸奔给 LLM

如果你的 Agent 具备 `query_database` 能力，只靠在 System Prompt 里写一句「请只生成 SELECT 语句」是完全不安全的（一次提示词注入即可绕过）。必须在代码与数据库双层设防：

1. **数据库账号最小权限（第一道硬防线）**：为 Agent 分配独立的 MySQL 只读账号（仅授予目标业务库的 `SELECT` 权限，物理上禁止 `DROP / UPDATE / DELETE / FILE`），并在连接串设置 `max_execution_time=5000`（单条 SQL 超过 5 秒由 MySQL 服务端强制 kill）。
2. **语法树级只读校验（第二道防线）**：引入 `JSqlParser` 解析模型生成的 SQL，只允许单条 `Select` 语句通过，拦截多语句分号注入（`; DROP TABLE ...`）、系统库窥探（`information_schema` / `mysql`）以及未带 `LIMIT` 的全表扫描（自动补齐 `LIMIT 100`）。
3. **敏感列脱敏**：在结果集序列化成 JSON 喂给模型之前，对手机号、身份证、Token 等列在网关层统一掩码，防止隐私数据流出到第三方大模型 API。

## 四、Token 治理与成本可观测性

Agent 是多轮循环结构：一次复杂问答可能触发 4～6 轮 LLM 请求，如果把全部历史工具输出原封不动塞回上下文，第 5 轮的输入 Token 往往呈**平方级膨胀**。

| 治理手段 | 落地方式 | 实测收益 |
| --- | --- | --- |
| **稳定前缀 + Prompt Caching** | 把 System Prompt 与固定工具 Schema 放在消息最前且字节级稳定，动态时间/用户状态放进最后一条 User Message | 命中厂商前缀缓存，输入成本直降 50%～80% |
| **工具输出硬截断与摘要** | 限制单次 Tool Output 上限（如 8KB），表格类结果只返回聚合统计 + Top 20 样本行 | 杜绝单次查库吃光 128K 上下文 |
| **最大步数 + 预算熔断** | 强制限制 `maxIterations = 6` 与单会话 Token 上限，死循环自动收敛并给出降级总结 | 彻底消除「模型鬼打墙烧钱」风险 |
| **全链路埋点账单** | 每次回调记录 `traceId / userId / model / promptTokens / completionTokens / latencyMs` 落库 | 精准核算单次会话成本与慢工具瓶颈 |

## 总结：工程化深度才是 Java + AI 的护城河

把 Prompt 调通只需要一个下午，但要让一个 Agent 系统**扛住并发、锁住安全边界、管住 Token 账单、还能在 CI 里用 Mock 模型跑通全套自动化测试**，拼的依然是扎实的 Java 并发、数据库治理、协议抽象与工程架构功底。
