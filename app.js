/**
 * MJC no Gakushuu Note — Collector Jewel-Case Edition
 * Physical 30px 3D Acrylic Album Boxes · Steep Slanted Side Faces · Fluid Flywheel
 * Zero external dependencies · Frame-delta normalized 60/120/240fps physics
 */
(function () {
  "use strict";

  var GISCUS = {
    repo: "shinchan-m/shinchan-m.github.io",
    repoId: "R_kgDOTLjBZw",
    category: "General",
    categoryId: "DIC_kwDOTLjBZ84DKJP3"
  };

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isTouch = window.matchMedia("(hover: none), (pointer: coarse)").matches;

  /* ==========================================================
   * 1. Theme Controller (Studio Obsidian Noir / Museum Limestone)
   * ========================================================== */
  var THEME_KEY = "mjc-theme";

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function giscusThemeUrl() {
    var dark = currentTheme() === "dark";
    if (location.protocol === "https:") {
      return "https://shinchan-m.github.io/" + (dark ? "giscus-dark.css" : "giscus-light.css");
    }
    return dark ? "dark_dimmed" : "light";
  }

  function syncGiscusTheme() {
    var iframe = document.querySelector("iframe.giscus-frame");
    if (!iframe || !iframe.contentWindow) return;
    iframe.contentWindow.postMessage(
      { giscus: { setConfig: { theme: giscusThemeUrl() } } },
      "https://giscus.app"
    );
  }

  function syncThemeUI() {
    var dark = currentTheme() === "dark";
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#080A10" : "#F4EFE6");
    document.querySelectorAll("[data-theme-label]").forEach(function (el) {
      el.textContent = dark ? "深色" : "浅色";
    });
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("title", dark ? "当前：曜石深黑（点击切换石灰浅白）" : "当前：石灰浅白（点击切换曜石深黑）");
    });
  }

  function toggleTheme() {
    var next = currentTheme() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    syncThemeUI();
    syncGiscusTheme();
  }

  document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
    btn.addEventListener("click", toggleTheme);
  });
  syncThemeUI();

  /* ==========================================================
   * 2. 10 Curated Collector-Grade Technical & Interactive Editions
   *    100% hardcore engineering, systems architecture & live works
   *    Zero fluff · Symmetrical dark/platinum collector rhythm
   * ========================================================== */
  var GALLERY_ITEMS = [
    {
      id: "deepseek-qq-astrbot-napcat-guide",
      no: "01",
      spineTag: "HANDBOOK",
      year: "2026.10",
      title: "AstrBot + NapCat + DeepSeek 通用 QQ 机器人接入教程",
      shortTitle: "QQ 机器人全手册",
      subtitle: "ONEBOT · 27 CHAPTERS",
      category: "工程手册",
      date: "2026.10.28",
      cover: "assets/covers/01.jpg",
      url: "posts/deepseek-qq-astrbot-napcat-guide.html",
      cta: "阅读全文",
      keywords: "AstrBot NapCat DeepSeek OneBot QQ 机器人 长期记忆 语音 插件 部署 排障",
      lightSleeve: false,
      artA: "#221E3D",
      artB: "#0B0C1A",
      artHi: "rgba(186, 168, 245, 0.28)",
      artLo: "rgba(104, 86, 178, 0.26)",
      artOrb: "rgba(170, 148, 240, 0.36)",
      artInk: "#F4F3FC",
      artMuted: "rgba(220, 218, 246, 0.54)",
      artRule: "rgba(198, 192, 242, 0.16)",
      artWm: "rgba(255, 255, 255, 0.055)",
      spineLo: "#121126",
      spineMid: "#27244A",
      spineHi: "#4E4782",
      spineAccent: "#B8A6F6",
      stroke: "#C8BAFC",
      glow: "#6F58CC",
      glow2: "#C89E96",
      accent: "#B8A6F6",
      motif: "nodes",
      summary: "按 27 个章节完整拆解 NapCat 登录、OneBot 连接、DeepSeek 模型、长期记忆、语音与故障排查。"
    },
    {
      id: "copilot-personal-agent-research",
      no: "02",
      spineTag: "AGENT LAB",
      year: "2026.11",
      title: "个人版 Microsoft Copilot 的编程 Agent 接入研究",
      shortTitle: "Copilot Agent 研究",
      subtitle: "OFFLINE LABS · SIGNALR",
      category: "协议研究",
      date: "2026.11.11",
      cover: "assets/covers/02.jpg",
      url: "posts/copilot-personal-agent-research.html",
      cta: "阅读研究报告",
      keywords: "Copilot Microsoft Agent SignalR Chathub Codex Claude Code Hermes 工具调用 离线复现 Node.js",
      lightSleeve: false,
      artA: "#163052",
      artB: "#081222",
      artHi: "rgba(122, 186, 252, 0.30)",
      artLo: "rgba(44, 102, 182, 0.28)",
      artOrb: "rgba(102, 172, 250, 0.36)",
      artInk: "#F2F7FD",
      artMuted: "rgba(214, 230, 248, 0.56)",
      artRule: "rgba(182, 216, 250, 0.16)",
      artWm: "rgba(255, 255, 255, 0.055)",
      spineLo: "#0B192E",
      spineMid: "#1B3B66",
      spineHi: "#3A6CA8",
      spineAccent: "#7AC0FF",
      stroke: "#A4D2FF",
      glow: "#2E78D8",
      glow2: "#CFA86E",
      accent: "#7BB8FA",
      motif: "protocol",
      summary: "审计 3 个开源代理源码，用 4 组离线实验区分普通聊天兼容、模型标签与真正工具调用，附可复现脚本。"
    },
    {
      id: "concurrenthashmap-jdk18-internals",
      no: "03",
      spineTag: "JUC CORE",
      year: "2026.12",
      title: "ConcurrentHashMap 源码深潜：CAS、synchronized 桶锁与多线程协同扩容",
      shortTitle: "ConcurrentHashMap",
      subtitle: "CAS · SIZECTL · TRANSFER",
      category: "Java 核心",
      date: "2026.12.16",
      cover: "assets/covers/03.jpg",
      url: "posts/concurrenthashmap-jdk18-internals.html",
      cta: "阅读全文",
      keywords: "ConcurrentHashMap JUC CAS synchronized sizeCtl ForwardingNode helpTransfer CounterCell Contended 伪共享 扩容 并发",
      lightSleeve: true,
      artA: "#EAEAE6",
      artB: "#CECEC8",
      artHi: "rgba(255, 255, 255, 0.80)",
      artLo: "rgba(116, 114, 106, 0.18)",
      artOrb: "rgba(154, 150, 138, 0.26)",
      artInk: "#151513",
      artMuted: "rgba(21, 21, 19, 0.52)",
      artRule: "rgba(21, 21, 19, 0.14)",
      artWm: "rgba(21, 21, 19, 0.06)",
      spineLo: "#B2B4AE",
      spineMid: "#D0D2CC",
      spineHi: "#EAEBE6",
      spineAccent: "#3E547A",
      stroke: "#484742",
      glow: "#7E94B8",
      glow2: "#D8C29B",
      accent: "#D4C29A",
      motif: "compass",
      summary: "对照 OpenJDK 8 源码拆解 sizeCtl 状态机、桶头锁、ForwardingNode 多线程协同扩容与防伪共享的 CounterCell 计数。"
    },
    {
      id: "redis-high-concurrency-patterns",
      no: "04",
      spineTag: "REDIS LUA",
      year: "2026.12",
      title: "Redis 高并发工程实战：缓存一致性、分布式锁 Watchdog 与 Lua 滑动窗口限流",
      shortTitle: "Redis 高并发实战",
      subtitle: "CACHE · WATCHDOG · LUA",
      category: "高并发缓存",
      date: "2026.12.14",
      cover: "assets/covers/04.jpg",
      url: "posts/redis-high-concurrency-patterns.html",
      cta: "阅读全文",
      keywords: "Redis 缓存一致性 Cache-Aside 延迟双删 Binlog 穿透 击穿 雪崩 Redisson Watchdog Fencing Token ZSET Lua 滑动窗口 限流",
      lightSleeve: false,
      artA: "#301218",
      artB: "#0B0608",
      artHi: "rgba(224, 106, 124, 0.28)",
      artLo: "rgba(146, 44, 62, 0.24)",
      artOrb: "rgba(208, 82, 102, 0.34)",
      artInk: "#FAF2F4",
      artMuted: "rgba(240, 210, 216, 0.54)",
      artRule: "rgba(224, 146, 160, 0.16)",
      artWm: "rgba(255, 255, 255, 0.055)",
      spineLo: "#18080C",
      spineMid: "#3B151E",
      spineHi: "#702838",
      spineAccent: "#EA6E84",
      stroke: "#E89AA8",
      glow: "#C83E58",
      glow2: "#D99C6A",
      accent: "#E87288",
      motif: "telemetry",
      summary: "系统总结 Cache-Aside 一致性、穿透击穿雪崩防线、Redisson 看门狗与 Fencing Token，附可上线 Spring Boot + Lua 滑动窗口限流源码。"
    },
    {
      id: "mcp-protocol-langchain4j-architecture",
      no: "05",
      spineTag: "MCP ARCH",
      year: "2026.12",
      title: "MCP 协议与 Java AI Agent 工程架构：从 JSON-RPC 传输到安全沙箱与 Token 治理",
      shortTitle: "MCP 与 Agent 架构",
      subtitle: "JSON-RPC · SANDBOX · TOKEN",
      category: "AI Agent",
      date: "2026.12.13",
      cover: "assets/covers/05.jpg",
      url: "posts/mcp-protocol-langchain4j-architecture.html",
      cta: "阅读全文",
      keywords: "MCP Model Context Protocol JSON-RPC SSE stdio LangChain4j Java Agent JSqlParser SQL沙箱 Prompt Caching Token 治理 超时隔离",
      lightSleeve: true,
      artA: "#EAE0D0",
      artB: "#D0C2AC",
      artHi: "rgba(255, 250, 240, 0.80)",
      artLo: "rgba(56, 104, 198, 0.20)",
      artOrb: "rgba(218, 178, 112, 0.30)",
      artInk: "#1B1610",
      artMuted: "rgba(27, 22, 16, 0.54)",
      artRule: "rgba(27, 22, 16, 0.14)",
      artWm: "rgba(27, 22, 16, 0.06)",
      spineLo: "#B6A58C",
      spineMid: "#D4C5AE",
      spineHi: "#EAE0CE",
      spineAccent: "#2F66C8",
      stroke: "#2C5BB0",
      glow: "#3568D4",
      glow2: "#D8AE68",
      accent: "#E2C288",
      motif: "protocol",
      summary: "拆解 MCP JSON-RPC 2.0 协议帧、Java 四层工具网关、SQL 只读沙箱与 Prompt Caching / 预算熔断的 Token 成本治理。"
    },
    {
      id: "ai-agent-differentiation",
      no: "06",
      spineTag: "AI + JAVA",
      year: "2026.06",
      title: "AI Agent + Java：大二生的差异化竞争策略",
      shortTitle: "AI Agent + Java",
      subtitle: "SPRING BOOT · LANGCHAIN4J",
      category: "AI Agent",
      date: "2026.06.25",
      cover: "assets/covers/06.jpg",
      url: "posts/ai-agent-differentiation.html",
      cta: "阅读全文",
      keywords: "AI Agent Java Spring Boot LangChain4j DeepSeek @Tool ReAct Think Act Observe CompletableFuture 单元测试",
      lightSleeve: false,
      artA: "#122922",
      artB: "#070E0C",
      artHi: "rgba(116, 204, 168, 0.26)",
      artLo: "rgba(42, 114, 88, 0.24)",
      artOrb: "rgba(96, 188, 152, 0.32)",
      artInk: "#F2F7F5",
      artMuted: "rgba(206, 232, 222, 0.52)",
      artRule: "rgba(164, 218, 198, 0.14)",
      artWm: "rgba(255, 255, 255, 0.055)",
      spineLo: "#081411",
      spineMid: "#15322A",
      spineHi: "#2C6456",
      spineAccent: "#64CEA6",
      stroke: "#9ADCC2",
      glow: "#2E9C78",
      glow2: "#C8AE76",
      accent: "#68CFA8",
      motif: "agent",
      summary: "用 Spring Boot + LangChain4j + DeepSeek 打造完整 Agent 系统：自研 5 个 @Tool 工具、超时控制、限流与 Mock 单测。"
    },
    {
      id: "hashmap-source-analysis",
      no: "07",
      spineTag: "JDK CORE",
      year: "2026.07",
      title: "HashMap 源码深度解析：从 put 到 resize",
      shortTitle: "HashMap 源码解析",
      subtitle: "JDK 1.8 · PUT TO RESIZE",
      category: "Java 核心",
      date: "2026.07.01",
      cover: "assets/covers/07.jpg",
      url: "posts/hashmap-source-analysis.html",
      cta: "阅读全文",
      keywords: "HashMap JDK 1.8 put resize 扰动函数 红黑树 treeifyBin 哈希冲突 位运算 扩容",
      lightSleeve: false,
      artA: "#242019",
      artB: "#0B0B0D",
      artHi: "rgba(226, 204, 164, 0.26)",
      artLo: "rgba(164, 134, 86, 0.22)",
      artOrb: "rgba(218, 192, 144, 0.34)",
      artInk: "#F6F4EF",
      artMuted: "rgba(232, 224, 210, 0.54)",
      artRule: "rgba(222, 204, 172, 0.16)",
      artWm: "rgba(255, 255, 255, 0.055)",
      spineLo: "#14120E",
      spineMid: "#2B261E",
      spineHi: "#564C3A",
      spineAccent: "#E2C48D",
      stroke: "#DFC9A2",
      glow: "#C8A05E",
      glow2: "#506E9A",
      accent: "#E2C48D",
      motif: "hashmap",
      summary: "逐行分析扰动函数、哈希冲突、红黑树转换阈值与 JDK 1.8 位运算免 rehash 扩容——不背八股，真正看懂源码。"
    },
    {
      id: "windows-docker-linux-mysql",
      no: "08",
      spineTag: "DEVOPS",
      year: "2026.10",
      title: "在 Windows 上用 Docker 跑 Linux 版 MySQL 的完整过程",
      shortTitle: "Docker · Linux MySQL",
      subtitle: "WSL2 · MYSQL 8.0.26",
      category: "DevOps",
      date: "2026.10.10",
      cover: "assets/covers/08.jpg",
      url: "posts/windows-docker-linux-mysql.html",
      cta: "阅读全文",
      keywords: "Docker Windows WSL2 Linux MySQL 8.0.26 DataGrip 镜像加速 D盘 挂载 开机自启",
      lightSleeve: true,
      artA: "#E7ECEA",
      artB: "#C9D0CE",
      artHi: "rgba(255, 255, 255, 0.78)",
      artLo: "rgba(92, 114, 118, 0.18)",
      artOrb: "rgba(122, 148, 152, 0.26)",
      artInk: "#131718",
      artMuted: "rgba(19, 23, 24, 0.52)",
      artRule: "rgba(19, 23, 24, 0.14)",
      artWm: "rgba(19, 23, 24, 0.06)",
      spineLo: "#B4BCBA",
      spineMid: "#CFD6D4",
      spineHi: "#E6ECEA",
      spineAccent: "#2A7A8C",
      stroke: "#36565C",
      glow: "#589EB0",
      glow2: "#C2B8A0",
      accent: "#74C7D6",
      motif: "container",
      summary: "不用虚拟机，通过 WSL2 + Docker Desktop 在 Windows 里部署 Linux MySQL 8.0.26，数据放 D 盘并开机自启。"
    },
    {
      id: "mysql-innodb-mvcc-locks",
      no: "09",
      spineTag: "INNODB",
      year: "2026.12",
      title: "MySQL InnoDB 底层原理：B+ 树、MVCC ReadView 与间隙锁死锁实录",
      shortTitle: "MySQL InnoDB 内核",
      subtitle: "B+ TREE · MVCC · GAP LOCK",
      category: "存储引擎",
      date: "2026.12.15",
      cover: "assets/covers/09.jpg",
      url: "posts/mysql-innodb-mvcc-locks.html",
      cta: "阅读全文",
      keywords: "MySQL InnoDB B+树 16KB 聚簇索引 回表 覆盖索引 MVCC Undo Log ReadView RC RR Next-Key Lock 间隙锁 死锁",
      lightSleeve: false,
      artA: "#2E1916",
      artB: "#0E0808",
      artHi: "rgba(230, 144, 120, 0.26)",
      artLo: "rgba(148, 66, 52, 0.24)",
      artOrb: "rgba(222, 128, 102, 0.32)",
      artInk: "#FAF4F2",
      artMuted: "rgba(242, 216, 208, 0.54)",
      artRule: "rgba(232, 174, 156, 0.15)",
      artWm: "rgba(255, 255, 255, 0.055)",
      spineLo: "#160D09",
      spineMid: "#362016",
      spineHi: "#6C402D",
      spineAccent: "#E29B70",
      stroke: "#E8B09E",
      glow: "#C87246",
      glow2: "#506488",
      accent: "#DF9B72",
      motif: "telemetry",
      summary: "从 16KB 数据页推导出三层 B+ 树两千万行容量，拆解 Undo Log 版本链、ReadView 可见性算法与经典间隙锁死锁复现。"
    },
    {
      id: "core-refinery-3d",
      no: "10",
      spineTag: "3D PLANT",
      year: "LIVE 3D",
      title: "知识炼厂 · 3D 镇海炼化后端学习中枢",
      shortTitle: "3D 知识炼厂",
      subtitle: "WEBGL2 HDR · LEARNING TWIN",
      category: "3D 学习中枢",
      date: "LIVE · 3D",
      cover: "assets/covers/10.jpg",
      url: "foundry/index.html",
      cta: "进入 3D 知识炼厂",
      keywords: "知识炼厂 内核炼厂 3D 工业 镇海炼化 Three.js WebGL2 HDR 架构展厅 MCP Redis InnoDB ConcurrentHashMap 管廊 压测 面试 刷题 打卡",
      lightSleeve: false,
      artA: "#0B2234",
      artB: "#040B12",
      artHi: "rgba(108, 230, 255, 0.30)",
      artLo: "rgba(245, 184, 65, 0.24)",
      artOrb: "rgba(62, 184, 226, 0.34)",
      artInk: "#F0F8FC",
      artMuted: "rgba(196, 224, 240, 0.56)",
      artRule: "rgba(138, 210, 240, 0.18)",
      artWm: "rgba(255, 255, 255, 0.055)",
      spineLo: "#091826",
      spineMid: "#173C58",
      spineHi: "#2E6D96",
      spineAccent: "#6CE6FF",
      stroke: "#8CE8FF",
      glow: "#2588B8",
      glow2: "#F0AE3E",
      accent: "#6CE6FF",
      motif: "telemetry",
      summary: "360m 六大重工业夜景厂区映射 Java/JUC、InnoDB、Redis 与 MCP AI Agent 核心体系：WebGL2 HDR 泛光与三套夜景氛围、36 项考点打卡、30 道大厂面试压测与 6 套全链路代码演练。"
    }
  ];

  /* Sculptural collector album artworks (rich tonal fill + architectural geometry) */
  function motifSvg(item) {
    var a = item.stroke;
    var light = item.lightSleeve;
    var w = light ? "rgba(18,20,26,0.58)" : "rgba(255,255,255,0.62)";
    var f = light ? "rgba(18,20,26,0.14)" : "rgba(255,255,255,0.14)";
    var fillSoft = light ? "rgba(18,20,26,0.06)" : "rgba(255,255,255,0.06)";
    var fillAccent = light ? "rgba(138,105,52,0.16)" : "rgba(255,255,255,0.11)";
    var id = "g-" + item.no;

    switch (item.motif) {
      case "wheat":
        return '<svg viewBox="0 0 180 156" fill="none">' +
          '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + a + '" stop-opacity="0.45"/><stop offset="100%" stop-color="' + a + '" stop-opacity="0.06"/></linearGradient></defs>' +
          '<circle cx="98" cy="68" r="46" fill="url(#' + id + ')"/>' +
          '<circle cx="98" cy="68" r="46" stroke="' + f + '" stroke-width="1"/>' +
          '<path d="M84 134 C84 94 84 54 84 22" stroke="' + w + '" stroke-width="1.3"/>' +
          '<path d="M84 102 C62 92 56 76 62 62 C74 70 81 82 84 102Z" fill="' + fillAccent + '" stroke="' + a + '" stroke-width="1.2"/>' +
          '<path d="M84 78 C106 68 112 52 106 38 C94 46 87 58 84 78Z" fill="' + fillAccent + '" stroke="' + a + '" stroke-width="1.2"/>' +
          '<circle cx="84" cy="22" r="3" fill="' + a + '"/>' +
          '</svg>';
      case "protocol":
        return '<svg viewBox="0 0 180 156" fill="none">' +
          '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + a + '" stop-opacity="0.34"/><stop offset="100%" stop-color="' + a + '" stop-opacity="0.02"/></linearGradient></defs>' +
          '<rect x="38" y="26" width="84" height="84" fill="url(#' + id + ')" stroke="' + f + '" stroke-width="1"/>' +
          '<rect x="58" y="46" width="84" height="84" fill="' + fillSoft + '" stroke="' + a + '" stroke-width="1.2"/>' +
          '<circle cx="90" cy="78" r="18" fill="url(#' + id + ')" stroke="' + w + '" stroke-width="1.1"/>' +
          '<circle cx="90" cy="78" r="3.5" fill="' + a + '"/>' +
          '</svg>';
      case "nodes":
        return '<svg viewBox="0 0 180 156" fill="none">' +
          '<defs><radialGradient id="' + id + '" cx="38%" cy="35%" r="65%"><stop offset="0%" stop-color="' + a + '" stop-opacity="0.52"/><stop offset="100%" stop-color="' + a + '" stop-opacity="0.03"/></radialGradient></defs>' +
          '<circle cx="90" cy="78" r="52" stroke="' + f + '" stroke-width="1"/>' +
          '<circle cx="90" cy="78" r="34" fill="url(#' + id + ')" stroke="' + a + '" stroke-width="1.1"/>' +
          '<ellipse cx="90" cy="78" rx="64" ry="20" transform="rotate(-22 90 78)" stroke="' + w + '" stroke-width="1"/>' +
          '<circle cx="144" cy="56" r="4" fill="' + a + '"/>' +
          '<circle cx="38" cy="99" r="2.8" fill="' + w + '"/>' +
          '</svg>';
      case "container":
        return '<svg viewBox="0 0 180 156" fill="none">' +
          '<polygon points="90,22 142,50 90,78 38,50" fill="rgba(38,99,118,0.16)" stroke="' + a + '" stroke-width="1.2"/>' +
          '<polygon points="38,50 90,78 90,134 38,106" fill="rgba(18,29,34,0.14)" stroke="' + w + '" stroke-width="1.1"/>' +
          '<polygon points="142,50 90,78 90,134 142,106" fill="rgba(38,99,118,0.08)" stroke="' + w + '" stroke-width="1.1"/>' +
          '<polygon points="90,38 118,53 90,68 62,53" stroke="' + a + '" stroke-width="0.95" stroke-dasharray="3 3"/>' +
          '</svg>';
      case "hashmap":
        return '<svg viewBox="0 0 180 156" fill="none">' +
          '<defs><radialGradient id="' + id + '" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="' + a + '" stop-opacity="0.40"/><stop offset="100%" stop-color="' + a + '" stop-opacity="0.02"/></radialGradient></defs>' +
          '<circle cx="96" cy="78" r="52" fill="url(#' + id + ')"/>' +
          '<rect x="24" y="28" width="18" height="100" fill="' + fillSoft + '" stroke="' + f + '" stroke-width="1"/>' +
          '<rect x="24" y="54" width="18" height="22" fill="rgba(223,201,162,0.28)" stroke="' + a + '" stroke-width="1.2"/>' +
          '<path d="M42 65 H78 M78 65 L114 42 M78 65 L114 88 M114 42 L148 30 M114 42 L148 54 M114 88 L148 76 M114 88 L148 102" stroke="' + a + '" stroke-width="1.15"/>' +
          '<circle cx="78" cy="65" r="4" fill="' + a + '"/>' +
          '<circle cx="114" cy="42" r="3.6" fill="#0d0d10" stroke="' + w + '" stroke-width="1.3"/>' +
          '<circle cx="114" cy="88" r="3.6" fill="' + a + '"/>' +
          '<circle cx="148" cy="30" r="2.6" fill="' + w + '"/>' +
          '<circle cx="148" cy="54" r="2.6" fill="' + a + '"/>' +
          '<circle cx="148" cy="76" r="2.6" fill="' + w + '"/>' +
          '<circle cx="148" cy="102" r="2.6" fill="' + a + '"/>' +
          '</svg>';
      case "agent":
        return '<svg viewBox="0 0 180 156" fill="none">' +
          '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="' + a + '" stop-opacity="0.38"/><stop offset="100%" stop-color="' + a + '" stop-opacity="0.04"/></linearGradient></defs>' +
          '<circle cx="70" cy="78" r="44" fill="url(#' + id + ')" stroke="' + w + '" stroke-width="1"/>' +
          '<circle cx="110" cy="78" r="44" fill="' + fillSoft + '" stroke="' + a + '" stroke-width="1.2"/>' +
          '<circle cx="90" cy="78" r="4" fill="' + a + '"/>' +
          '</svg>';
      case "telemetry":
        return '<svg viewBox="0 0 180 156" fill="none">' +
          '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + a + '" stop-opacity="0.38"/><stop offset="100%" stop-color="' + a + '" stop-opacity="0"/></linearGradient></defs>' +
          '<path d="M24 114 C64 108 98 80 154 28 L154 122 L24 122 Z" fill="url(#' + id + ')"/>' +
          '<path d="M24 114 C64 108 98 80 154 28" stroke="' + a + '" stroke-width="1.6"/>' +
          '<path d="M24 72 C72 80 112 94 154 106" stroke="' + w + '" stroke-width="1" stroke-dasharray="3 4"/>' +
          '<line x1="24" y1="122" x2="156" y2="122" stroke="' + f + '" stroke-width="1"/>' +
          '<circle cx="154" cy="28" r="4" fill="' + a + '"/>' +
          '</svg>';
      case "compass":
        return '<svg viewBox="0 0 180 156" fill="none">' +
          '<circle cx="90" cy="78" r="52" fill="rgba(62,74,132,0.08)" stroke="' + w + '" stroke-width="1.1"/>' +
          '<circle cx="90" cy="78" r="34" stroke="' + a + '" stroke-width="1" stroke-dasharray="3 4"/>' +
          '<polygon points="90,30 98,78 90,90 82,78" fill="rgba(62,74,132,0.28)" stroke="' + a + '" stroke-width="1.1"/>' +
          '<polygon points="90,126 96,78 90,66 84,78" stroke="' + w + '" stroke-width="0.9"/>' +
          '<circle cx="90" cy="78" r="3.5" fill="' + a + '"/>' +
          '</svg>';
      default: /* hallway */
        return '<svg viewBox="0 0 180 156" fill="none">' +
          '<defs><linearGradient id="' + id + '" x1="0.5" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="' + a + '" stop-opacity="0.52"/><stop offset="100%" stop-color="' + a + '" stop-opacity="0.04"/></linearGradient></defs>' +
          '<rect x="26" y="22" width="128" height="112" stroke="' + f + '" stroke-width="1"/>' +
          '<rect x="52" y="40" width="76" height="76" stroke="' + w + '" stroke-width="1"/>' +
          '<rect x="74" y="54" width="32" height="48" fill="url(#' + id + ')" stroke="' + a + '" stroke-width="1.2"/>' +
          '<polygon points="74,102 106,102 136,134 44,134" fill="url(#' + id + ')" opacity="0.42"/>' +
          '<line x1="26" y1="22" x2="74" y2="54" stroke="' + f + '" stroke-width="0.9"/>' +
          '<line x1="154" y1="22" x2="106" y2="54" stroke="' + f + '" stroke-width="0.9"/>' +
          '</svg>';
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildSleeveMarkup(item) {
    var vars =
      "--art-a:" + item.artA + ";" +
      "--art-b:" + item.artB + ";" +
      "--art-hi:" + item.artHi + ";" +
      "--art-lo:" + item.artLo + ";" +
      "--art-orb:" + item.artOrb + ";" +
      "--art-ink:" + item.artInk + ";" +
      "--art-muted:" + item.artMuted + ";" +
      "--art-rule:" + item.artRule + ";" +
      "--art-wm:" + item.artWm;
    return (
      '<div class="sleeve-art" style="' + vars + '">' +
        '<div class="sleeve-orb" aria-hidden="true"></div>' +
        '<div class="sleeve-big-no" aria-hidden="true">' + escapeHtml(item.no) + '</div>' +
        '<div class="sleeve-head">' +
          '<span>EDITION ' + escapeHtml(item.no) + '</span>' +
          '<span>' + escapeHtml(item.year) + '</span>' +
        '</div>' +
        '<div class="sleeve-art-center">' + motifSvg(item) + '</div>' +
        '<div class="sleeve-foot">' +
          '<div class="sleeve-title">' + escapeHtml(item.shortTitle) + '</div>' +
          '<div class="sleeve-sub">' + escapeHtml(item.subtitle) + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ==========================================================
   * 3. Zero-Gravity Elastic Cover Flow & Fluid Momentum Flywheel
   *    · True continuous flywheel coasting (NO mechanical discrete ratchet!)
   *    · Per-card staggered elastic follow-through (`cardPos[i]`)
   *    · Dual-harmonic organic floating breath + curved 3D amphitheater arc
   *    · Physical 18px album box spines + magnetic cursor parallax
   * ========================================================== */
  (function initCoverFlow() {
    var galleryBand = document.getElementById("home");
    var stage = document.getElementById("cf-stage");
    var stageWrap = document.getElementById("cf-stage-wrap");
    var track = document.getElementById("cf-track");
    var glowEl = document.getElementById("cf-ambient-glow");
    var floorPool = document.getElementById("cf-floor-pool");
    var metaInner = document.getElementById("cf-meta-inner");
    var metaKicker = document.getElementById("cf-meta-kicker");
    var metaTitle = document.getElementById("cf-meta-title");
    var metaDesc = document.getElementById("cf-meta-desc");
    var readBtn = document.getElementById("cf-read-btn");
    var scrubber = document.getElementById("cf-scrubber");
    if (!stage || !track) return;

    var activeItems = GALLERY_ITEMS.slice();
    var nodes = [];

    // Master fluid flywheel state
    var cameraPos = 4;      // Smooth floating camera coordinate
    var flyVel = 0;         // Free-gliding velocity (covers / sec)
    var detentTarget = 4;   // Soft magnetic detent integer target
    var mode = "detent";    // "free" | "detent" | "drag"
    var activeIndex = -1;
    var swapTimer = null;

    var cardSize = 352;
    var boxDepth = 30;
    var stageW = 1280;
    var inViewport = true;
    var rafId = null;
    var lastFrameTime = performance.now();

    // Smooth damped magnetic cursor parallax [-1, 1]
    var ptrTargetX = 0;
    var ptrTargetY = 0;
    var ptrX = 0;
    var ptrY = 0;

    function measure() {
      var cs = getComputedStyle(document.documentElement);
      var parsed = parseFloat(cs.getPropertyValue("--cf-size"));
      var parsedDepth = parseFloat(cs.getPropertyValue("--cf-depth"));
      cardSize = isFinite(parsed) && parsed > 100 ? parsed : 352;
      boxDepth = isFinite(parsedDepth) && parsedDepth > 4 ? parsedDepth : 30;
      stageW = stage.clientWidth || window.innerWidth;
    }

    function clamp(v, lo, hi) {
      return v < lo ? lo : v > hi ? hi : v;
    }

    function clampIndex(i) {
      if (!activeItems.length) return 0;
      return Math.max(0, Math.min(activeItems.length - 1, i));
    }

    function pad2(n) { return n < 10 ? "0" + n : String(n); }

    function createCoverNode(item, idx) {
      var el = document.createElement("div");
      el.className = "cf-item" + (item.lightSleeve ? " is-light-sleeve" : "");
      el.style.setProperty("--spine-lo", item.spineLo);
      el.style.setProperty("--spine-mid", item.spineMid);
      el.style.setProperty("--spine-hi", item.spineHi);
      el.style.setProperty("--spine-accent", item.spineAccent || item.accent || "#e0c28c");
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "-1");
      el.setAttribute("aria-label", item.title);

      var sleeveHtml = buildSleeveMarkup(item);
      var frontContent = sleeveHtml;
      var reflContent = sleeveHtml;
      if (item.cover) {
        var prio = idx === 4 ? ' fetchpriority="high"' : '';
        frontContent =
          '<img class="cf-cover-img" src="' + escapeHtml(item.cover) + '" alt="' + escapeHtml(item.title) + '" loading="eager" decoding="sync"' + prio + '>' +
          '<div class="cf-fallback-wrap" style="display:none;width:100%;height:100%">' + sleeveHtml + '</div>' +
          '<div class="cf-cover-caption" aria-hidden="true">' +
            '<div class="cf-cap-row">' +
              '<span class="cf-cap-title">' + escapeHtml(item.shortTitle) + '</span>' +
              '<span class="cf-cap-no">' + escapeHtml(item.no) + '</span>' +
            '</div>' +
          '</div>';
        reflContent =
          '<img class="cf-cover-img" src="' + escapeHtml(item.cover) + '" alt="" loading="eager" decoding="sync">';
      }

      var spineMarkup =
        '<span class="cf-spine-no">' + escapeHtml(item.no) + '</span>' +
        '<span class="cf-spine-title">' + escapeHtml(item.shortTitle) + '</span>' +
        '<span class="cf-spine-bar"></span>';

      el.innerHTML =
        '<div class="cf-slab">' +
          '<div class="cf-levitate-shadow" aria-hidden="true"></div>' +
          '<div class="cf-face-front">' +
            frontContent +
            '<div class="cf-case-bevel" aria-hidden="true"></div>' +
            '<div class="cf-specular" aria-hidden="true"></div>' +
            '<div class="cf-shade" aria-hidden="true"></div>' +
          '</div>' +
          '<div class="cf-face-back" aria-hidden="true"></div>' +
          '<div class="cf-edge cf-edge-left" aria-hidden="true">' + spineMarkup + '</div>' +
          '<div class="cf-edge cf-edge-right" aria-hidden="true">' + spineMarkup + '</div>' +
          '<div class="cf-edge cf-edge-top" aria-hidden="true"></div>' +
          '<div class="cf-edge cf-edge-bottom" aria-hidden="true"></div>' +
          '<div class="cf-reflection" aria-hidden="true">' +
            '<div class="cf-reflection-inner">' + reflContent + '</div>' +
          '</div>' +
        '</div>';

      if (item.cover) {
        var img = el.querySelector(".cf-face-front .cf-cover-img");
        var fb = el.querySelector(".cf-fallback-wrap");
        var cap = el.querySelector(".cf-cover-caption");
        var reflInner = el.querySelector(".cf-reflection-inner");
        if (img && fb) {
          img.addEventListener("error", function () {
            img.style.display = "none";
            if (cap) cap.style.display = "none";
            fb.style.display = "block";
            if (reflInner) reflInner.innerHTML = sleeveHtml;
          });
        }
      }

      var node = {
        el: el,
        item: item,
        index: idx,
        cardPos: cameraPos,  // Individual elastic follow-through position!
        shade: el.querySelector(".cf-shade"),
        front: el.querySelector(".cf-face-front"),
        caption: el.querySelector(".cf-cover-caption"),
        specular: el.querySelector(".cf-specular"),
        refl: el.querySelector(".cf-reflection"),
        shadow: el.querySelector(".cf-levitate-shadow"),
        edges: el.querySelectorAll(".cf-edge")
      };

      el.addEventListener("click", function (e) {
        if (wasDrag) {
          e.preventDefault();
          return;
        }
        var nearest = clampIndex(Math.round(cameraPos));
        if (idx === nearest && Math.abs(cameraPos - idx) < 0.34) {
          window.location.href = item.url;
        } else {
          goTo(idx);
        }
      });

      return node;
    }

    function buildScrubber() {
      if (!scrubber) return;
      scrubber.innerHTML = "";
      activeItems.forEach(function (item, idx) {
        var dot = document.createElement("button");
        dot.type = "button";
        dot.className = "cf-dot";
        dot.setAttribute("aria-label", "跳转到第 " + (idx + 1) + " 篇：" + item.shortTitle);
        dot.addEventListener("click", function () { goTo(idx); });
        scrubber.appendChild(dot);
      });
    }

    function syncMeta(idx, immediate) {
      if (idx === activeIndex || !activeItems[idx]) return;
      activeIndex = idx;
      var item = activeItems[idx];

      // Sync full chromatic studio atmosphere (key glow + counter glow + dynamic accent) smoothly!
      var rootStyle = document.documentElement.style;
      rootStyle.setProperty("--cf-glow", item.glow);
      rootStyle.setProperty("--cf-glow-2", item.glow2 || "#d6b272");
      rootStyle.setProperty("--cf-accent", item.accent || item.glow);
      if (glowEl) {
        glowEl.style.setProperty("--cf-glow", item.glow);
        glowEl.style.setProperty("--cf-glow-2", item.glow2 || "#d6b272");
      }
      if (floorPool) {
        floorPool.style.setProperty("--cf-glow", item.glow);
        floorPool.style.setProperty("--cf-glow-2", item.glow2 || "#d6b272");
      }

      if (scrubber) {
        scrubber.querySelectorAll(".cf-dot").forEach(function (d, i) {
          d.classList.toggle("is-active", i === idx);
        });
      }

      function applyText() {
        if (metaKicker) {
          metaKicker.innerHTML =
            '<span class="kicker-dot" aria-hidden="true"></span>' +
            "<strong>" + pad2(idx + 1) + "</strong> / " + pad2(activeItems.length) +
            " &nbsp;·&nbsp; " + escapeHtml(item.date) + " &nbsp;·&nbsp; " + escapeHtml(item.category);
        }
        if (metaTitle) metaTitle.textContent = item.title;
        if (metaDesc) metaDesc.textContent = item.summary;
        if (readBtn) {
          readBtn.innerHTML = escapeHtml(item.cta) + ' <span class="arrow">→</span>';
          readBtn.setAttribute("href", item.url);
        }
      }

      if (immediate || reduceMotion || !metaInner) {
        applyText();
        return;
      }

      clearTimeout(swapTimer);
      metaInner.classList.add("is-swapping");
      swapTimer = setTimeout(function () {
        applyText();
        metaInner.classList.remove("is-swapping");
      }, 150);
    }

    /* Render each physical 30px jewel-case album box with steep slanted side faces! */
    function renderFrame(dt, nowMs) {
      var narrow = stageW < 680;
      var stackStep = cardSize * (narrow ? 0.19 : 0.285);
      var centerBoost = cardSize * (narrow ? 0.42 : 0.64);
      var maxAngle = narrow ? 64 : 75;
      var activeZ = narrow ? 58 : 112;
      var nearest = clampIndex(Math.round(cameraPos));
      var tSec = nowMs * 0.001;
      var isLight = currentTheme() === "light";

      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];

        // Per-card progressive staggered elastic follow-through (center leads, outer wings trail like silk!)
        if (reduceMotion) {
          n.cardPos = cameraPos;
        } else {
          var dist = Math.abs(i - cameraPos);
          var rate = Math.max(5.0, 16.0 - dist * 2.1);
          var prevCard = n.cardPos;
          n.cardPos += (cameraPos - n.cardPos) * (1 - Math.exp(-dt * rate));
          // Distance-scaled progressive max lag preserves silky silk-ribbon wave even at high spin speed!
          var maxLag = 0.06 + Math.min(dist, 4) * 0.075;
          n.cardPos = clamp(n.cardPos, cameraPos - maxLag, cameraPos + maxLag);
          var cardLocalVel = dt > 0.001 ? (n.cardPos - prevCard) / dt : 0;
        }

        var d = i - n.cardPos;
        var absD = Math.abs(d);

        if (absD > 4.6) {
          n.el.style.visibility = "hidden";
          n.el.style.pointerEvents = "none";
          continue;
        }

        n.el.style.visibility = "visible";
        n.el.style.pointerEvents = "auto";

        var gaussActive = Math.exp(-d * d * 1.45);
        var gaussWide = Math.exp(-d * d * 0.68);

        // Local aerodynamic banking & buoyant glide lift from this card's own velocity
        var localVel = reduceMotion ? 0 : cardLocalVel;
        var bankRotY = clamp(localVel * 3.6, -11.5, 11.5);
        var bankRollZ = clamp(-localVel * 0.55, -2.2, 2.2);
        var bankLift = Math.min(Math.abs(localVel) * 3.8, 13);

        // 1. C∞ horizontal spacing (mathematically verified zero crossover 3D clipping)
        var x = d * stackStep + Math.tanh(d * 1.25) * centerBoost;

        // 2. Steep C∞ 3D rotation exposing 30px slanted album box side faces (±62° at d=±1, ±74° on wings!)
        var rotY = -maxAngle * Math.tanh(d * 1.18) + bankRotY * (0.42 + 0.58 * gaussActive);
        var rotX = 0;
        var rotZ = 0;

        // Subtle floating curved amphitheater arc: centerpiece hovers slightly higher above wings
        var arcY = (1 - gaussWide) * 14 - 6 * gaussActive;
        var floatY = arcY;

        // 3. Dual-harmonic non-repetitive zero-gravity levitation breath
        if (!reduceMotion) {
          var p1 = tSec * 0.90 + i * 0.95;
          var p2 = tSec * 0.41 + i * 1.65;
          var breath = Math.sin(p1) * (3.4 + gaussActive * 4.8) + Math.sin(p2) * (1.2 + gaussActive * 1.7);
          floatY += breath - bankLift * (0.38 + 0.62 * gaussActive);
          rotX = Math.cos(p1 * 0.85) * (0.85 + gaussActive * 1.05) - ptrY * 5.2 * gaussActive;
          rotZ = Math.sin(p2) * (0.32 + gaussActive * 0.42) + bankRollZ * (0.45 + 0.55 * gaussActive);
          rotY += ptrX * 6.2 * gaussActive;
        }

        // 4. Deep sculptural Z levitation clearance & center bloom
        var z = activeZ * Math.exp(-d * d * 1.12) - (1 - Math.exp(-d * d * 0.72)) * 164 - absD * 48;
        var scale = 0.76 + 0.32 * gaussWide;

        // 5. Restrained depth dimming (keeps slanted photography rich & luminous while centerpiece pops!)
        var shadeMax = n.item.lightSleeve ? 0.38 : 0.48;
        var shadeAlpha = clamp((1 - gaussWide) * 0.32 + Math.max(0, absD - 1.2) * 0.07, 0, shadeMax);
        var zIdx = Math.round(100 - absD * 12);

        n.el.style.transform =
          "translate3d(" + x.toFixed(2) + "px, " + floatY.toFixed(2) + "px, " + z.toFixed(2) + "px) " +
          "rotateY(" + rotY.toFixed(2) + "deg) " +
          "rotateX(" + rotX.toFixed(2) + "deg) " +
          "rotateZ(" + rotZ.toFixed(2) + "deg) " +
          "scale(" + scale.toFixed(4) + ")";
        n.el.style.zIndex = String(zIdx);
        n.el.classList.toggle("is-active", i === nearest && absD < 0.35);

        if (n.shade) n.shade.style.opacity = shadeAlpha.toFixed(3);

        // Fade front bottom caption smoothly out on slanted wings so wing covers show pure art + full vertical spine titles!
        if (n.caption) {
          var capAlpha = absD < 0.85 ? Math.pow(gaussActive, 1.55) : 0;
          n.caption.style.opacity = capAlpha.toFixed(3);
        }

        // Detached grounded floor shadow responds inversely to floatY (unmistakable levitation!)
        var liftDelta = floatY - arcY;
        if (n.shadow) {
          var sScale = 1 - liftDelta * 0.015;
          var sAlpha = clamp((0.44 + 0.56 * gaussActive) * (1 - liftDelta * 0.018), 0.16, 0.95);
          n.shadow.style.transform =
            "translate3d(0px, " + (-liftDelta * 0.95).toFixed(2) + "px, 0px) rotateX(82deg) scale(" + sScale.toFixed(3) + ")";
          n.shadow.style.opacity = sAlpha.toFixed(3);
        }

        if (n.specular && gaussActive > 0.22) {
          n.specular.style.setProperty("--mx", (50 + ptrX * 34).toFixed(1) + "%");
          n.specular.style.setProperty("--my", (34 + ptrY * 30).toFixed(1) + "%");
        }

        var edgeFade = absD > 4.15 ? Math.max(0, 1 - (absD - 4.15) / 0.45) : 1;
        if (n.front) n.front.style.opacity = edgeFade.toFixed(3);
        // True optical floor reflection: recedes symmetrically downward & softens as the box levitates upward!
        if (n.refl) {
          var baseRefl = isLight ? 0.16 : 0.36;
          var reflOpt = clamp(1 + liftDelta * 0.022, 0.55, 1.2);
          n.refl.style.transform =
            "translate3d(0px, " + (-liftDelta * 1.85).toFixed(2) + "px, " + (boxDepth / 2).toFixed(1) + "px)";
          n.refl.style.opacity = (edgeFade * baseRefl * (0.55 + 0.45 * gaussActive) * reflOpt).toFixed(3);
        }
        for (var e = 0; e < n.edges.length; e++) {
          n.edges[e].style.opacity = edgeFade.toFixed(3);
        }
      }

      syncMeta(nearest, false);
    }

    /* Master Delta-Normalized Fluid Flywheel & Soft Magnetic Detent Loop */
    function tick(now) {
      rafId = null;
      if (document.hidden || !inViewport) return;

      var dt = Math.min(0.032, Math.max(0.004, (now - lastFrameTime) / 1000));
      lastFrameTime = now;
      var maxIdx = Math.max(0, activeItems.length - 1);

      // Damped magnetic cursor parallax
      var ptrLerp = 1 - Math.exp(-dt * 5.5);
      ptrX += (ptrTargetX - ptrX) * ptrLerp;
      ptrY += (ptrTargetY - ptrY) * ptrLerp;

      if (mode === "drag") {
        var prev = cameraPos;
        var dragLerp = 1 - Math.exp(-dt * 18);
        cameraPos += (detentTarget - cameraPos) * dragLerp;
        flyVel = (cameraPos - prev) / dt;
      } else if (mode === "free") {
        // Pure zero-gravity fluid coasting! Smooth exponential decay like magnetic air bearing
        var friction = Math.exp(-dt * 3.15);
        flyVel *= friction;
        cameraPos += flyVel * dt;

        // Soft elastic boundary cushion if coasting past 0 or maxIdx
        if (cameraPos < 0) {
          cameraPos = Math.max(-0.28, cameraPos);
          flyVel *= Math.exp(-dt * 14);
          if (flyVel < 0) flyVel *= 0.6;
        } else if (cameraPos > maxIdx) {
          cameraPos = Math.min(maxIdx + 0.28, cameraPos);
          flyVel *= Math.exp(-dt * 14);
          if (flyVel > 0) flyVel *= 0.6;
        }

        // Transition imperceptibly into velvet magnetic detent once drifting slowly
        if (Math.abs(flyVel) < 0.52) {
          detentTarget = clampIndex(Math.round(cameraPos + flyVel * 0.22));
          mode = "detent";
        }
      } else {
        // Ultra-smooth critically-damped magnetic detent cradle (ζ≈1.006, zero bounce, liquid velvet settle)
        var stiffness = 20;
        var damping = 9.0;
        var accel = (detentTarget - cameraPos) * stiffness - flyVel * damping;
        flyVel += accel * dt;
        cameraPos += flyVel * dt;

        if (Math.abs(detentTarget - cameraPos) < 0.0005 && Math.abs(flyVel) < 0.0025) {
          cameraPos = detentTarget;
          flyVel = 0;
        }
      }

      renderFrame(dt, now);

      if (!reduceMotion || mode !== "detent" || Math.abs(detentTarget - cameraPos) > 0.001) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function ensureLoop() {
      if (!rafId && inViewport && !document.hidden) {
        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    }

    function goTo(idx) {
      var next = clampIndex(idx);
      var diff = next - cameraPos;
      detentTarget = next;
      mode = "detent";
      if (!reduceMotion && Math.abs(diff) > 0.01) {
        flyVel += clamp(diff * 1.15, -3.0, 3.0);
      }
      if (reduceMotion) {
        cameraPos = detentTarget;
        flyVel = 0;
        for (var i = 0; i < nodes.length; i++) nodes[i].cardPos = cameraPos;
        renderFrame(0.016, performance.now());
      } else {
        ensureLoop();
      }
    }

    function mountDeck(items, startIdx) {
      activeItems = items.slice();
      track.innerHTML = "";
      var initIdx = startIdx != null ? clampIndex(startIdx) : Math.floor(activeItems.length / 2);
      cameraPos = initIdx;
      detentTarget = initIdx;
      flyVel = 0;
      mode = "detent";
      activeIndex = -1;

      nodes = activeItems.map(function (item, idx) {
        var n = createCoverNode(item, idx);
        track.appendChild(n.el);
        return n;
      });
      buildScrubber();
      renderFrame(0.016, performance.now());
      syncMeta(initIdx, true);
      ensureLoop();
    }

    /* ---- Magnetic Cursor Parallax ---- */
    if (!isTouch && !reduceMotion && stageWrap) {
      stageWrap.addEventListener("pointermove", function (e) {
        if (mode === "drag") return;
        var rect = stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        ptrTargetX = clamp(((e.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
        ptrTargetY = clamp(((e.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
        ensureLoop();
      });
      stageWrap.addEventListener("pointerleave", function () {
        ptrTargetX = 0;
        ptrTargetY = 0;
      });
    }

    /* ---- Pointer Drag (Mouse + Touch with Vertical Page Scroll Yield) ---- */
    var pointerId = null;
    var dragStartX = 0;
    var dragStartY = 0;
    var dragStartPos = 0;
    var lastX = 0;
    var lastTime = 0;
    var dragVelX = 0;
    var wasDrag = false;
    var gestureLock = null;

    function startDrag(clientX, clientY) {
      gestureLock = null;
      wasDrag = false;
      dragStartX = clientX;
      dragStartY = clientY;
      dragStartPos = cameraPos;
      lastX = clientX;
      lastTime = performance.now();
      dragVelX = 0;
    }

    function moveDrag(clientX, clientY) {
      if (pointerId === null) return false;
      var dx = clientX - dragStartX;
      var dy = clientY - dragStartY;

      if (!gestureLock) {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return false;
        gestureLock = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
        if (gestureLock === "x") {
          mode = "drag";
          stage.classList.add("is-dragging");
        }
      }
      if (gestureLock === "y") return false;

      if (Math.abs(dx) > 7) wasDrag = true;

      var now = performance.now();
      var dt = Math.max(8, now - lastTime);
      dragVelX = (clientX - lastX) / dt; // px / ms
      lastX = clientX;
      lastTime = now;

      var dragScale = Math.max(155, cardSize * 0.66);
      var raw = dragStartPos - dx / dragScale;
      var maxIdx = Math.max(0, activeItems.length - 1);
      if (raw < 0) raw = raw * 0.24;
      else if (raw > maxIdx) raw = maxIdx + (raw - maxIdx) * 0.24;

      detentTarget = raw;
      ensureLoop();
      return true;
    }

    function endDrag() {
      if (mode === "drag") {
        stage.classList.remove("is-dragging");
        // Launch into silky free-coasting flywheel using pointer flick velocity!
        var dragScale = Math.max(155, cardSize * 0.66);
        var flickVel = clamp((-dragVelX * 1000) / dragScale, -9.5, 9.5);
        if (Math.abs(flickVel) > 0.75) {
          flyVel = flickVel;
          mode = "free";
        } else {
          detentTarget = clampIndex(Math.round(cameraPos));
          mode = "detent";
        }
        ensureLoop();
        setTimeout(function () { wasDrag = false; }, 60);
      } else {
        wasDrag = false;
      }
      gestureLock = null;
    }

    stage.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      pointerId = e.pointerId;
      startDrag(e.clientX, e.clientY);
    });

    window.addEventListener("pointermove", function (e) {
      if (pointerId === null || e.pointerId !== pointerId) return;
      var consumed = moveDrag(e.clientX, e.clientY);
      if (consumed && e.cancelable) e.preventDefault();
    }, { passive: false });

    window.addEventListener("pointerup", function (e) {
      if (pointerId === null || e.pointerId !== pointerId) return;
      pointerId = null;
      endDrag();
    });
    window.addEventListener("pointercancel", function () {
      pointerId = null;
      endDrag();
    });

    /* ---- True Continuous Fluid Momentum Flywheel on Mouse Wheel & Trackpad ----
       Hover anywhere in the floating gallery and roll your mouse wheel!
       No rigid discrete click-clunk ratchet: every scroll injects smooth fluid
       momentum into a zero-gravity flywheel, gliding seamlessly across covers
       and softly cradling to rest via magnetic detent when speed eases. */
    var wheelBoundaryAccum = 0;
    var wheelResetTimer = null;

    function onGalleryWheel(e) {
      var maxIdx = Math.max(0, activeItems.length - 1);
      if (maxIdx === 0) return;

      var useX = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      var raw = useX ? e.deltaX : e.deltaY;
      if (Math.abs(raw) < 1.5) return;

      if (e.deltaMode === 1) raw *= 36;
      else if (e.deltaMode === 2) raw *= 320;

      // Only capture vertical wheel when parked at top gallery view:
      // scrolling UP when scrollY > 4 always finishes returning to y=0 cleanly!
      if (!useX) {
        if (window.scrollY > 4 && raw < 0) return;
        if (window.scrollY > 80) return;

        var atStart = cameraPos <= 0.08 && flyVel <= 0.1 && raw < 0;
        var atEnd = cameraPos >= maxIdx - 0.08 && flyVel >= -0.1 && raw > 0;
        if (atStart) return;
        if (atEnd) {
          wheelBoundaryAccum += raw;
          clearTimeout(wheelResetTimer);
          wheelResetTimer = setTimeout(function () { wheelBoundaryAccum = 0; }, 520);
          if (wheelBoundaryAccum > 180) return; // Graceful release to archive below!
          e.preventDefault();
          return;
        }
      }

      wheelBoundaryAccum = 0;
      e.preventDefault();

      // Continuous fluid impulse: integral of v0 * e^(-3.15t) = v0 / 3.15
      // 1 desktop mouse notch (100px) -> v0 ≈ 3.28 -> glides effortlessly ~1.04 covers!
      // Rapid multi-notch spin compounds smoothly into one continuous liquid wave!
      var impulse = clamp(raw / 30.5, -5.0, 5.0);
      // If reversing direction mid-flight, gently bleed old momentum first for responsive feel
      if (flyVel * impulse < 0) flyVel *= 0.25;
      flyVel = clamp(flyVel + impulse, -13.0, 13.0);
      mode = "free";
      ensureLoop();
    }

    (galleryBand || stageWrap || stage).addEventListener("wheel", onGalleryWheel, { passive: false });

    /* ---- Keyboard Navigation (yields when Cmd+K search modal is open) ---- */
    document.addEventListener("keydown", function (e) {
      if (document.body.classList.contains("cmdk-open")) return;
      var tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target && e.target.isContentEditable)) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goTo(Math.round(mode === "detent" ? detentTarget : cameraPos) - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goTo(Math.round(mode === "detent" ? detentTarget : cameraPos) + 1);
      } else if (e.key === "Enter" && document.activeElement === stage) {
        var cur = activeItems[clampIndex(Math.round(cameraPos))];
        if (cur) window.location.href = cur.url;
      }
    });

    /* ---- Power-Saving Viewport & Tab Observers ---- */
    if ("IntersectionObserver" in window && galleryBand) {
      var vio = new IntersectionObserver(function (entries) {
        inViewport = entries[0].isIntersecting;
        if (inViewport) ensureLoop();
      }, { rootMargin: "120px" });
      vio.observe(galleryBand);
    }

    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) ensureLoop();
    });

    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        measure();
        renderFrame(0.016, performance.now());
      }, 120);
    });

    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        renderFrame(0.016, performance.now());
      });
    });

    // Read-only telemetry for automated motion-wave verification
    window.__cfState = function () {
      var spread = 0;
      if (nodes.length > 1) {
        var minP = nodes[0].cardPos, maxP = nodes[0].cardPos;
        for (var i = 1; i < nodes.length; i++) {
          if (nodes[i].cardPos < minP) minP = nodes[i].cardPos;
          if (nodes[i].cardPos > maxP) maxP = nodes[i].cardPos;
        }
        spread = maxP - minP;
      }
      return {
        pos: Number(cameraPos.toFixed(4)),
        vel: Number(flyVel.toFixed(4)),
        mode: mode,
        elasticSpread: Number(spread.toFixed(4)),
        active: activeIndex,
        count: activeItems.length
      };
    };

    measure();
    mountDeck(GALLERY_ITEMS, 4); // Centerpiece NO.05 Redis Garnet-Ruby Crystal with symmetrical 4+1+4 wings (+10 poised)
  })();

  /* ==========================================================
   * 3.5 Interactive Engineering Micro-Simulators (#playground)
   *     Lab 01: JDK 1.8 HashMap Bitwise Perturbation & Resize
   *     Lab 02: Redis ZSET + Lua Sliding-Window Rate Limiter
   * ========================================================== */
  (function initEngineeringLabs() {
    // ---- Lab 01: JDK 1.8 HashMap Bitwise & Resize Simulator ----
    var hmKey = document.getElementById("hm-key");
    var hmRaw = document.getElementById("hm-raw-h");
    var hmSpread = document.getElementById("hm-spread-h");
    var hmIndexOut = document.getElementById("hm-index-out");
    var hmBuckets = document.getElementById("hm-buckets");
    var hmVerdict = document.getElementById("hm-verdict");

    if (hmKey && hmBuckets) {
      var hmCap = 16;

      function javaStringHashCode(str) {
        var h = 0;
        for (var i = 0; i < str.length; i++) {
          h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
        }
        return h;
      }

      function toBin32(num) {
        var u = (num >>> 0).toString(2);
        while (u.length < 32) u = "0" + u;
        return u.slice(0, 16) + " " + u.slice(16);
      }

      function renderHashMapLab() {
        var key = hmKey.value || "";
        var h = javaStringHashCode(key);
        var spread = (h ^ (h >>> 16)) | 0;
        var mask = hmCap - 1;
        var idx = spread & mask;
        var resizeBit = (spread & hmCap) !== 0 ? 1 : 0;
        var nextCap = hmCap * 2;
        var nextIdx = resizeBit ? (idx + hmCap) : idx;

        var rawBin = toBin32(h);
        var spreadBin = toBin32(spread);
        var lowBits = Math.round(Math.log2(hmCap));
        var hiPart = spreadBin.slice(0, spreadBin.length - lowBits);
        var loPart = spreadBin.slice(spreadBin.length - lowBits);

        if (hmRaw) hmRaw.textContent = h + "  (" + rawBin + ")";
        if (hmSpread) hmSpread.innerHTML = spread + "  (" + hiPart + "<em>" + loPart + "</em>)";
        if (hmIndexOut) hmIndexOut.innerHTML = "<strong>slot[" + idx + "]</strong> / " + hmCap + "  (mask 0b" + mask.toString(2) + ")";

        // Render visual bucket cells (full 16 for n=16, 32 for n=32, or 16-slot quadrant window for n=64)
        var start = hmCap <= 32 ? 0 : Math.floor(idx / 16) * 16;
        var count = hmCap <= 32 ? hmCap : 16;
        var html = "";
        for (var b = start; b < start + count; b++) {
          html += '<div class="bucket-cell' + (b === idx ? " is-hit" : "") + '">' + b + '</div>';
        }
        hmBuckets.innerHTML = html;

        if (hmVerdict) {
          hmVerdict.innerHTML =
            "<strong>2× 扩容判定 (" + hmCap + " → " + nextCap + ")：</strong>" +
            "(hash &amp; " + hmCap + ") == <strong>" + (resizeBit ? hmCap : 0) + "</strong> → " +
            (resizeBit
              ? "落入 <strong>hi 链</strong>，免 rehash 直接平移至新桶 <strong>slot[" + nextIdx + "]</strong>（" + idx + " + " + hmCap + "）。"
              : "落入 <strong>lo 链</strong>，免 rehash 原地留在 <strong>slot[" + nextIdx + "]</strong>。");
        }
      }

      hmKey.addEventListener("input", renderHashMapLab);
      document.querySelectorAll("[data-hm-cap]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          hmCap = parseInt(btn.getAttribute("data-hm-cap"), 10) || 16;
          document.querySelectorAll("[data-hm-cap]").forEach(function (b) {
            b.classList.toggle("is-active", b === btn);
          });
          renderHashMapLab();
        });
      });
      document.querySelectorAll("[data-hm-sample]").forEach(function (chip) {
        chip.addEventListener("click", function () {
          hmKey.value = chip.getAttribute("data-hm-sample") || "hashmap";
          renderHashMapLab();
        });
      });
      renderHashMapLab();
    }

    // ---- Lab 02: Redis ZSET + Lua Sliding-Window Rate Limiter ----
    var swSend = document.getElementById("sw-send");
    var swBurst = document.getElementById("sw-burst");
    var swReset = document.getElementById("sw-reset");
    var swBadge = document.getElementById("sw-badge");
    var swQuota = document.getElementById("sw-quota");
    var swTrack = document.getElementById("sw-track");
    var swLog = document.getElementById("sw-log");

    if (swSend && swTrack) {
      var WINDOW_MS = 6000;
      var swLimit = 5;
      var swEvents = []; // [{ ts, el }]
      var swLogs = [];
      var swRaf = null;

      function fmtClock(ms) {
        var d = new Date(ms);
        return String(d.getMinutes()).padStart(2, "0") + ":" +
               String(d.getSeconds()).padStart(2, "0") + "." +
               String(Math.floor(d.getMilliseconds() / 10)).padStart(2, "0");
      }

      function pushLog(line) {
        swLogs.unshift(line);
        if (swLogs.length > 3) swLogs.pop();
        if (swLog) swLog.textContent = swLogs.join("\n");
      }

      function pruneAndRender(now) {
        var cutoff = now - WINDOW_MS;
        var next = [];
        for (var i = 0; i < swEvents.length; i++) {
          var ev = swEvents[i];
          if (ev.ts <= cutoff) {
            if (ev.el && ev.el.parentNode) ev.el.parentNode.removeChild(ev.el);
          } else {
            var pct = ((now - ev.ts) / WINDOW_MS) * 100;
            ev.el.style.left = pct.toFixed(2) + "%";
            next.push(ev);
          }
        }
        swEvents = next;
        if (swQuota) swQuota.innerHTML = "活跃窗口 <strong>" + swEvents.length + "</strong> / " + swLimit;
        if (swEvents.length === 0 && swBadge && swBadge.classList.contains("is-denied")) {
          swBadge.className = "sw-badge is-ok";
          swBadge.textContent = "WINDOW CLEAR · 200 OK";
        }
      }

      function swTick() {
        swRaf = null;
        pruneAndRender(Date.now());
        if (swEvents.length > 0 && !document.hidden) {
          swRaf = requestAnimationFrame(swTick);
        }
      }

      function ensureSwTick() {
        if (!swRaf && swEvents.length > 0) {
          swRaf = requestAnimationFrame(swTick);
        }
      }

      function fireRequest() {
        var now = Date.now();
        pruneAndRender(now);
        if (swEvents.length >= swLimit) {
          var oldestTs = swEvents[0].ts;
          var retryMs = Math.max(50, oldestTs + WINDOW_MS - now);
          if (swBadge) {
            swBadge.className = "sw-badge is-denied";
            swBadge.textContent = "429 RATE_LIMITED · Retry " + (retryMs / 1000).toFixed(1) + "s";
          }
          pushLog("[" + fmtClock(now) + "] EVALSHA → {0, " + swEvents.length + ", " + retryMs + "ms}  REJECTED (ZCARD >= " + swLimit + ")");
          return;
        }

        var dot = document.createElement("div");
        dot.className = "sw-dot";
        dot.style.left = "0%";
        swTrack.appendChild(dot);
        swEvents.push({ ts: now, el: dot });
        pruneAndRender(now);
        if (swBadge) {
          swBadge.className = "sw-badge is-ok";
          swBadge.textContent = "200 ALLOWED · ZADD OK";
        }
        pushLog("[" + fmtClock(now) + "] EVALSHA → {1, " + swEvents.length + ", 0}  ALLOWED (ZREMRANGE + ZADD)");
        ensureSwTick();
      }

      swSend.addEventListener("click", fireRequest);
      if (swBurst) {
        swBurst.addEventListener("click", function () {
          fireRequest();
          setTimeout(fireRequest, 90);
          setTimeout(fireRequest, 180);
        });
      }
      if (swReset) {
        swReset.addEventListener("click", function () {
          swEvents.forEach(function (ev) {
            if (ev.el && ev.el.parentNode) ev.el.parentNode.removeChild(ev.el);
          });
          swEvents = [];
          swLogs = [];
          if (swQuota) swQuota.innerHTML = "活跃窗口 <strong>0</strong> / " + swLimit;
          if (swBadge) {
            swBadge.className = "sw-badge is-ok";
            swBadge.textContent = "READY · 200 OK";
          }
          if (swLog) swLog.textContent = "窗口已清空。点击「发送请求」或「突发 3×」重新压测。";
        });
      }
      document.querySelectorAll("[data-sw-limit]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          swLimit = parseInt(btn.getAttribute("data-sw-limit"), 10) || 5;
          document.querySelectorAll("[data-sw-limit]").forEach(function (b) {
            b.classList.toggle("is-active", b === btn);
          });
          pruneAndRender(Date.now());
        });
      });
    }

    // ---- Lab 03: MySQL InnoDB MVCC ReadView Visibility & Undo-Chain Tracer ----
    var mvccFields = document.getElementById("mvcc-rv-fields");
    var mvccChain = document.getElementById("mvcc-chain");
    var mvccVerdict = document.getElementById("mvcc-verdict");
    if (mvccFields && mvccChain) {
      var mvccIso = "RR";
      var mvccScene = "uncommitted";

      var MVCC_SCENES = {
        uncommitted: {
          rrView: { creator: 100, mIds: [100, 102], min: 100, max: 104 },
          rcView: { creator: 100, mIds: [100, 102], min: 100, max: 104 },
          versions: [
            { trx: 102, val: "¥ 900", note: "T102 活跃未提交" },
            { trx: 98,  val: "¥ 1,000", note: "T98 早已提交" },
            { trx: 95,  val: "¥ 1,200", note: "T95 历史快照" },
            { trx: 80,  val: "¥ 2,000", note: "初始建行记录" }
          ],
          explain: function () {
            return "<strong>InnoDB changes_visible() 判定：</strong>T102 仍在活跃集合 <strong>m_ids=[100, 102]</strong> 中（未提交），沿 roll_pointer 跳过；下一版本 trx_id=98 &lt; min_trx_id(100) → <strong>命中 ¥ 1,000</strong>（RR 与 RC 均彻底杜绝脏读）。";
          }
        },
        committed: {
          rrView: { creator: 100, mIds: [100, 102], min: 100, max: 104 },
          rcView: { creator: 100, mIds: [100],      min: 100, max: 104 },
          versions: [
            { trx: 102, val: "¥ 900", note: "T102 中途已 COMMIT" },
            { trx: 98,  val: "¥ 1,000", note: "T98 早已提交" },
            { trx: 95,  val: "¥ 1,200", note: "T95 历史快照" },
            { trx: 80,  val: "¥ 2,000", note: "初始建行记录" }
          ],
          explain: function (iso) {
            return iso === "RR"
              ? "<strong>RR 可重复读核心：</strong>虽然 T102 已提交，但 T100 复用第一次快照读冻结的 <strong>m_ids=[100, 102]</strong>，102 仍落在 m_ids 中 → 跳过并继续读到 <strong>¥ 1,000</strong>（保证可重复读！）。"
              : "<strong>RC 读已提交核心：</strong>第二次 SELECT 触发重建最新 ReadView，此时 T102 已提交移出 m_ids（m_ids=[100]），102 ∈ [100, 104) 且不在 m_ids 中 → 立即看到 <strong>¥ 900</strong>（不可重复读）。";
          }
        },
        current_read: {
          rrView: { creator: 100, mIds: [100, 102], min: 100, max: 104 },
          rcView: { creator: 100, mIds: [100],      min: 100, max: 104 },
          versions: [
            { trx: 100, val: "¥ 850", note: "T100 执行 UPDATE 后改写" },
            { trx: 102, val: "¥ 900", note: "T102 已提交新值" },
            { trx: 98,  val: "¥ 1,000", note: "T98 历史旧值" },
            { trx: 80,  val: "¥ 2,000", note: "初始建行记录" }
          ],
          explain: function () {
            return "<strong>面试高频陷阱（快照读被当前读打破）：</strong>T100 在 RR 下执行了 <strong>UPDATE ... SET balance = balance - 50</strong>（当前读读取最新提交值 ¥ 900 并把该行 DB_TRX_ID 改写为 <strong>100 == creator_trx_id</strong>），随后再次普通 SELECT 直接命中 <strong>¥ 850</strong>！";
          }
        },
        future_trx: {
          rrView: { creator: 100, mIds: [100, 102], min: 100, max: 104 },
          rcView: { creator: 100, mIds: [100],      min: 100, max: 105 },
          versions: [
            { trx: 104, val: "¥ 666", note: "T104 稍后开启并 COMMIT" },
            { trx: 98,  val: "¥ 1,000", note: "T98 早已提交" },
            { trx: 95,  val: "¥ 1,200", note: "T95 历史快照" },
            { trx: 80,  val: "¥ 2,000", note: "初始建行记录" }
          ],
          explain: function (iso) {
            return iso === "RR"
              ? "<strong>RR 拦截未来事务：</strong>T104 是在 T100 生成 ReadView 之后才启动的，满足 <strong>trx_id(104) &gt;= max_trx_id(104)</strong> → 不可见并回溯命中 <strong>¥ 1,000</strong>。"
              : "<strong>RC 每次重建 ReadView：</strong>新 ReadView 的 max_trx_id 推进至 <strong>105</strong> 且 m_ids=[100]，T104 已提交 → 直接命中最新值 <strong>¥ 666</strong>。";
          }
        }
      };

      function evalVisible(trx, rv) {
        if (trx === rv.creator) return { ok: true, reason: "✓ trx == creator_trx_id" };
        if (trx < rv.min) return { ok: true, reason: "✓ trx < min_trx_id" };
        if (trx >= rv.max) return { ok: false, reason: "SKIP · trx >= max_trx_id" };
        if (rv.mIds.indexOf(trx) !== -1) return { ok: false, reason: "SKIP · trx ∈ m_ids (活跃)" };
        return { ok: true, reason: "✓ 不在 m_ids (已提交)" };
      }

      function renderMvccLab() {
        var sc = MVCC_SCENES[mvccScene] || MVCC_SCENES.uncommitted;
        var rv = mvccIso === "RR" ? sc.rrView : sc.rcView;
        mvccFields.innerHTML =
          '<div class="mvcc-kv"><span>creator_trx_id</span><strong>T' + rv.creator + '</strong></div>' +
          '<div class="mvcc-kv"><span>m_ids (活跃集合)</span><strong>[' + rv.mIds.join(", ") + ']</strong></div>' +
          '<div class="mvcc-kv"><span>min_trx_id</span><strong>' + rv.min + '</strong></div>' +
          '<div class="mvcc-kv"><span>max_trx_id (高水位)</span><strong>' + rv.max + '</strong></div>';

        var matched = false;
        var html = "";
        sc.versions.forEach(function (v, idx) {
          var cls = "mvcc-node";
          var tag = "HISTORY · 历史归档";
          if (!matched) {
            var ev = evalVisible(v.trx, rv);
            if (ev.ok) {
              matched = true;
              cls += " is-visible";
              tag = ev.reason;
            } else {
              cls += " is-skip";
              tag = ev.reason;
            }
          } else {
            cls += " is-past";
          }
          html +=
            '<div class="' + cls + '">' +
              '<div class="mvcc-node-top"><span>trx_id = ' + v.trx + '</span><span>' + (idx === 0 ? 'HEAD' : 'UNDO #' + idx) + '</span></div>' +
              '<div class="mvcc-node-val">' + v.val + '</div>' +
              '<div class="mvcc-node-top"><span>' + v.note + '</span></div>' +
              '<div class="mvcc-node-tag">' + tag + '</div>' +
            '</div>';
        });
        mvccChain.innerHTML = html;
        if (mvccVerdict) mvccVerdict.innerHTML = sc.explain(mvccIso);
      }

      document.querySelectorAll("[data-mvcc-iso]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          mvccIso = btn.getAttribute("data-mvcc-iso") || "RR";
          document.querySelectorAll("[data-mvcc-iso]").forEach(function (b) { b.classList.toggle("is-active", b === btn); });
          renderMvccLab();
        });
      });
      document.querySelectorAll("[data-mvcc-scene]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          mvccScene = btn.getAttribute("data-mvcc-scene") || "uncommitted";
          document.querySelectorAll("[data-mvcc-scene]").forEach(function (b) { b.classList.toggle("is-active", b === btn); });
          renderMvccLab();
        });
      });
      renderMvccLab();
    }
  })();

  /* ==========================================================
   * 3.8 Global Cmd+K / Ctrl+K Spotlight Search Modal
   *     Works on Home & every Post page with instant keyword match
   * ========================================================== */
  (function initCommandPalette() {
    var isPost = !!document.querySelector(".post-content");
    var prefix = isPost ? "../" : "";

    var SEARCH_ITEMS = GALLERY_ITEMS.map(function (it) {
      return {
        title: it.title,
        sub: it.summary,
        tag: it.category,
        url: prefix + it.url,
        haystack: (it.title + " " + it.shortTitle + " " + it.category + " " + (it.keywords || "") + " " + it.summary).toLowerCase()
      };
    }).concat([
      {
        title: "AI 坦克动荡 · 五厂十雄竞技场",
        sub: "10 位大模型 AI 同场混战的迷宫反弹坦克对战，支持观战或 WASD 亲自挑战。",
        tag: "互动作品",
        url: prefix + "tank/index.html",
        haystack: "ai 坦克动荡 五厂十雄 tank game llm arena 互动 迷宫".toLowerCase()
      },
      {
        title: "交互式实验室：HashMap 扰动哈希与 2× 扩容位运算仪",
        sub: "实时输入任意 Key，观察 String.hashCode()、高 16 位异或扰动与 lo/hi 链迁移。",
        tag: "在线实验",
        url: prefix + "index.html#sim-hashmap",
        haystack: "hashmap 实验室 位运算 扩容 扰动 hashcode playground lab".toLowerCase()
      },
      {
        title: "交互式实验室：Redis ZSET + Lua 滑动窗口限流压测仪",
        sub: "点击发送或突发请求，实时观察滑动窗口过期淘汰与 429 Retry-After 精确计算。",
        tag: "在线实验",
        url: prefix + "index.html#sim-redis",
        haystack: "redis lua 滑动窗口 限流 压测 zset rate limiter playground lab".toLowerCase()
      },
      {
        title: "交互式实验室：MySQL InnoDB MVCC ReadView 版本链可见性推演仪",
        sub: "切换 RR / RC 隔离级别与 4 大高频并发场景，实时验证 m_ids、min/max_trx_id 与 Undo Log 版本链判定。",
        tag: "在线实验",
        url: prefix + "index.html#sim-mvcc",
        haystack: "mysql innodb mvcc readview undo log rr rc 隔离级别 幻读 版本链 可见性 playground lab".toLowerCase()
      }
    ]);

    var backdrop = document.createElement("div");
    backdrop.className = "cmdk-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", "全站技术检索");
    backdrop.innerHTML =
      '<div class="cmdk-dialog">' +
        '<div class="cmdk-input-row">' +
          '<span class="cmdk-icon">⌘K</span>' +
          '<input class="cmdk-input" type="search" placeholder="搜索源码专著、协议、实验室（如 MVCC、CAS、Lua、MCP、SignalR）…" autocomplete="off" spellcheck="false">' +
          '<span class="kbd-pill">ESC</span>' +
        '</div>' +
        '<div class="cmdk-list" role="listbox"></div>' +
        '<div class="cmdk-foot">' +
          '<span>↑ ↓ 选择 · ENTER 跳转</span>' +
          '<span>' + SEARCH_ITEMS.length + ' INDEXED ENTRIES</span>' +
        '</div>' +
      '</div>';
    document.body.appendChild(backdrop);

    var input = backdrop.querySelector(".cmdk-input");
    var listEl = backdrop.querySelector(".cmdk-list");
    var filtered = SEARCH_ITEMS.slice();
    var selectedIdx = 0;

    function renderList() {
      if (!filtered.length) {
        listEl.innerHTML = '<div class="cmdk-empty">未找到匹配内容，试试搜索 HashMap、MVCC、Redis、MCP 或 Docker。</div>';
        return;
      }
      var html = "";
      for (var i = 0; i < filtered.length; i++) {
        var it = filtered[i];
        html +=
          '<a class="cmdk-item' + (i === selectedIdx ? " is-selected" : "") + '" href="' + escapeHtml(it.url) + '" role="option" data-cmdk-idx="' + i + '">' +
            '<div>' +
              '<div class="cmdk-item-title">' + escapeHtml(it.title) + '</div>' +
              '<div class="cmdk-item-sub">' + escapeHtml(it.sub) + '</div>' +
            '</div>' +
            '<span class="cmdk-item-tag">' + escapeHtml(it.tag) + '</span>' +
          '</a>';
      }
      listEl.innerHTML = html;
      listEl.querySelectorAll(".cmdk-item").forEach(function (row) {
        row.addEventListener("mouseenter", function () {
          selectedIdx = parseInt(row.getAttribute("data-cmdk-idx"), 10) || 0;
          syncSelection();
        });
        row.addEventListener("click", function () {
          closePalette();
        });
      });
    }

    function syncSelection() {
      var rows = listEl.querySelectorAll(".cmdk-item");
      rows.forEach(function (r, idx) {
        r.classList.toggle("is-selected", idx === selectedIdx);
      });
      var activeRow = rows[selectedIdx];
      if (activeRow && activeRow.scrollIntoView) {
        activeRow.scrollIntoView({ block: "nearest" });
      }
    }

    function filterItems() {
      var q = (input.value || "").trim().toLowerCase();
      if (!q) {
        filtered = SEARCH_ITEMS.slice();
      } else {
        var terms = q.split(/\s+/).filter(Boolean);
        filtered = SEARCH_ITEMS.filter(function (it) {
          for (var t = 0; t < terms.length; t++) {
            if (it.haystack.indexOf(terms[t]) === -1) return false;
          }
          return true;
        });
      }
      selectedIdx = 0;
      renderList();
    }

    function openPalette() {
      document.body.classList.add("cmdk-open");
      backdrop.classList.add("is-open");
      input.value = "";
      filterItems();
      setTimeout(function () { input.focus(); }, 20);
    }

    function closePalette() {
      document.body.classList.remove("cmdk-open");
      backdrop.classList.remove("is-open");
    }

    document.querySelectorAll("[data-cmdk-open]").forEach(function (btn) {
      btn.addEventListener("click", openPalette);
    });

    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closePalette();
    });

    input.addEventListener("input", filterItems);

    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (backdrop.classList.contains("is-open")) closePalette();
        else openPalette();
        return;
      }
      if (!backdrop.classList.contains("is-open")) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closePalette();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (filtered.length) {
          selectedIdx = (selectedIdx + 1) % filtered.length;
          syncSelection();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (filtered.length) {
          selectedIdx = (selectedIdx - 1 + filtered.length) % filtered.length;
          syncSelection();
        }
      } else if (e.key === "Enter" && filtered[selectedIdx]) {
        e.preventDefault();
        var dest = filtered[selectedIdx].url;
        closePalette();
        window.location.href = dest;
      }
    });
  })();

  /* ==========================================================
   * 4. Quiet Monospace Log Typewriter (#binft)
   * ========================================================== */
  (function initTypewriter() {
    var el = document.getElementById("binft");
    if (!el) return;
    var phrases = (el.getAttribute("data-phrases") || "").split("|").filter(Boolean);
    if (!phrases.length || reduceMotion) return;

    var pIdx = 0, cIdx = 0, deleting = false;
    function step() {
      if (document.hidden) { setTimeout(step, 500); return; }
      var full = phrases[pIdx];
      if (!deleting) {
        cIdx++;
        el.textContent = full.slice(0, cIdx);
        if (cIdx >= full.length) { deleting = true; setTimeout(step, 2800); return; }
        setTimeout(step, 64);
      } else {
        cIdx--;
        el.textContent = full.slice(0, cIdx);
        if (cIdx <= 0) { deleting = false; pIdx = (pIdx + 1) % phrases.length; setTimeout(step, 460); return; }
        setTimeout(step, 34);
      }
    }
    el.textContent = "";
    setTimeout(step, 600);
  })();

  /* ==========================================================
   * 5. Scroll Reveal, Skill Bar Fill & Navbar Scroll-Spy
   * ========================================================== */
  (function initRevealAndSpy() {
    var items = document.querySelectorAll(".reveal");
    if (items.length) {
      if (reduceMotion || !("IntersectionObserver" in window)) {
        items.forEach(function (el) { el.classList.add("is-in"); });
      } else {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-in");
              io.unobserve(entry.target);
            }
          });
        }, { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });
        items.forEach(function (el) { io.observe(el); });
      }
    }

    var skillSection = document.getElementById("skills");
    if (skillSection && !reduceMotion && "IntersectionObserver" in window) {
      var bars = skillSection.querySelectorAll(".progress-fill[data-width]");
      bars.forEach(function (b) { b.style.width = "0%"; });
      var sio = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          bars.forEach(function (b) { b.style.width = b.getAttribute("data-width") || "0%"; });
          sio.disconnect();
        }
      }, { threshold: 0.15 });
      sio.observe(skillSection);
    }

    var navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
    if (navLinks.length) {
      var targets = navLinks.map(function (a) {
        var id = a.getAttribute("href").slice(1);
        return { link: a, el: document.getElementById(id) };
      }).filter(function (t) { return !!t.el; });

      function updateSpy() {
        var y = window.scrollY + 180;
        var current = targets[0];
        for (var i = 0; i < targets.length; i++) {
          if (targets[i].el.offsetTop <= y) current = targets[i];
        }
        targets.forEach(function (t) {
          t.link.classList.toggle("is-active", t === current);
        });
      }
      window.addEventListener("scroll", updateSpy, { passive: true });
      updateSpy();
    }
  })();

  /* ==========================================================
   * 6. Post Reading Progress Bar, Reading Time, Sticky TOC & Code COPY
   * ========================================================== */
  (function initPostReading() {
    var content = document.querySelector(".post-content");
    if (!content) return;

    // Estimated reading time & word count injected quietly into breadcrumb
    var rawTxt = (content.innerText || "").replace(/\s+/g, "");
    var charCount = rawTxt.length;
    var mins = Math.max(2, Math.round(charCount / 360));
    var bc = document.querySelector(".post-breadcrumb");
    if (bc && bc.lastElementChild) {
      bc.lastElementChild.textContent = bc.lastElementChild.textContent + "  ·  约 " + mins + " MIN";
    }

    var bar = document.createElement("div");
    bar.className = "reading-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    function updateBar() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      bar.style.width = pct.toFixed(1) + "%";
    }
    window.addEventListener("scroll", updateBar, { passive: true });
    updateBar();

    // Auto-generated floating right-hand outline TOC from H2 headings on wide desktop
    var headings = Array.from(content.querySelectorAll("h2"));
    if (headings.length >= 2) {
      var toc = document.createElement("aside");
      toc.className = "post-toc";
      toc.setAttribute("aria-label", "文章目录");
      var tocHtml = '<div class="post-toc-head">OUTLINE</div>';
      var links = [];
      headings.forEach(function (h, idx) {
        if (!h.id) h.id = "sec-" + (idx + 1);
        tocHtml += '<a class="post-toc-link" href="#' + escapeHtml(h.id) + '">' + escapeHtml(h.textContent.trim()) + '</a>';
      });
      toc.innerHTML = tocHtml;
      document.body.appendChild(toc);
      links = Array.from(toc.querySelectorAll(".post-toc-link"));

      function updateTocSpy() {
        var y = window.scrollY + 140;
        var curIdx = 0;
        for (var i = 0; i < headings.length; i++) {
          if (headings[i].offsetTop <= y) curIdx = i;
        }
        links.forEach(function (a, idx) {
          a.classList.toggle("is-active", idx === curIdx);
        });
      }
      window.addEventListener("scroll", updateTocSpy, { passive: true });
      updateTocSpy();
    }

    document.querySelectorAll(".post-content pre").forEach(function (pre) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "code-copy-btn";
      btn.textContent = "COPY";
      btn.addEventListener("click", function () {
        var code = pre.querySelector("code");
        var txt = (code ? code.innerText : pre.innerText) || "";
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () {
            btn.textContent = "COPIED";
            setTimeout(function () { btn.textContent = "COPY"; }, 1600);
          }).catch(function () {});
        }
      });
      pre.appendChild(btn);
    });

    // Auto-inject sleek Prev / Next Editorial Monograph Pager (.post-pager) across all 9 monographs!
    var monographs = GALLERY_ITEMS.filter(function (it) { return it.url && it.url.indexOf("posts/") === 0; });
    var curFile = (location.pathname.split("/").pop() || "").toLowerCase();
    var curPos = -1;
    for (var mi = 0; mi < monographs.length; mi++) {
      if (monographs[mi].url.toLowerCase().endsWith("/" + curFile)) { curPos = mi; break; }
    }
    if (curPos !== -1) {
      var prevM = curPos > 0 ? monographs[curPos - 1] : null;
      var nextM = curPos < monographs.length - 1 ? monographs[curPos + 1] : null;
      var pager = document.createElement("nav");
      pager.className = "post-pager";
      pager.setAttribute("aria-label", "上下篇技术专著导航");
      pager.innerHTML =
        (prevM
          ? '<a class="pp-card" href="../' + escapeHtml(prevM.url) + '"><span class="pp-kicker">← 上一篇 · ' + escapeHtml(prevM.category) + '</span><span class="pp-title">' + escapeHtml(prevM.shortTitle) + '</span></a>'
          : '<span class="pp-card is-empty"><span class="pp-kicker">EDITION 01</span><span class="pp-title">已是首篇专著</span></span>') +
        (nextM
          ? '<a class="pp-card is-next" href="../' + escapeHtml(nextM.url) + '"><span class="pp-kicker">' + escapeHtml(nextM.category) + ' · 下一篇 →</span><span class="pp-title">' + escapeHtml(nextM.shortTitle) + '</span></a>'
          : '<a class="pp-card is-next" href="../foundry/index.html"><span class="pp-kicker">LIVE 3D TWIN · 下一站 →</span><span class="pp-title">进入 3D 知识炼厂实战</span></a>');
      var backWrap = content.querySelector(".back-link")?.parentElement;
      if (backWrap && backWrap.parentNode) backWrap.parentNode.insertBefore(pager, backWrap);
      else content.appendChild(pager);
    }
  })();

  /* ==========================================================
   * 7. Quiet Floating Back-to-Top Circle
   * ========================================================== */
  (function initBackToTop() {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "back-to-top";
    btn.setAttribute("aria-label", "返回顶部");
    btn.textContent = "↑";
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
    document.body.appendChild(btn);

    function syncScroll() {
      btn.classList.toggle("is-visible", window.scrollY > 420);
    }
    window.addEventListener("scroll", syncScroll, { passive: true });
    syncScroll();
  })();

  /* ==========================================================
   * 8. Giscus Comments / Guestbook (Home + Posts, excludes /foundry/)
   * ========================================================== */
  (function initGiscus() {
    if (!GISCUS.repoId || !GISCUS.categoryId) return;
    if (/\/(foundry|book)(\/|$)/.test(location.pathname)) return;
    var footer = document.querySelector("footer.site-footer");
    if (!footer || !footer.parentNode) return;

    var isPost = !!document.querySelector(".post-content");
    var sec = document.createElement("section");
    sec.className = "comments card";
    sec.id = "comments";
    sec.innerHTML =
      '<div class="comments-head">' +
        '<h2>' + (isPost ? "评论" : "留言板") + '</h2>' +
        '<span class="comments-hint">GITHUB DISCUSSIONS · GISCUS</span>' +
      '</div>' +
      '<div class="giscus-mount"></div>';

    footer.parentNode.insertBefore(sec, footer);

    var mount = sec.querySelector(".giscus-mount");
    var loaded = false;
    function loadScript() {
      if (loaded) return;
      loaded = true;
      var s = document.createElement("script");
      s.src = "https://giscus.app/client.js";
      s.async = true;
      s.crossOrigin = "anonymous";
      s.setAttribute("data-repo", GISCUS.repo);
      s.setAttribute("data-repo-id", GISCUS.repoId);
      s.setAttribute("data-category", GISCUS.category);
      s.setAttribute("data-category-id", GISCUS.categoryId);
      s.setAttribute("data-mapping", "pathname");
      s.setAttribute("data-strict", "0");
      s.setAttribute("data-reactions-enabled", "1");
      s.setAttribute("data-emit-metadata", "0");
      s.setAttribute("data-input-position", "top");
      s.setAttribute("data-theme", giscusThemeUrl());
      s.setAttribute("data-lang", "zh-CN");
      mount.appendChild(s);
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          io.disconnect();
          loadScript();
        }
      }, { rootMargin: "260px" });
      io.observe(sec);
    } else {
      loadScript();
    }
  })();

  /* ==========================================================
   * 8b. Monograph Archive Domain Filter Tabs (#archive-filters)
   * ========================================================== */
  (function initArchiveFilters() {
    var bar = document.getElementById("archive-filters");
    var list = document.getElementById("monograph-list");
    if (!bar || !list) return;
    var rows = Array.from(list.querySelectorAll(".mono-row"));
    bar.querySelectorAll(".af-btn[data-cat]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cat = btn.getAttribute("data-cat") || "all";
        bar.querySelectorAll(".af-btn").forEach(function (b) { b.classList.toggle("is-active", b === btn); });
        rows.forEach(function (r) {
          var show = cat === "all" || r.getAttribute("data-cat") === cat;
          r.classList.toggle("is-hidden", !show);
        });
      });
    });
  })();

  /* ==========================================================
   * 9. Live Sync Homepage & All 9 Blog Monographs with 3D Refinery Store
   * ========================================================== */
  (function syncRefineryLiveProgress() {
    var st = null;
    try {
      var raw = localStorage.getItem("mjc-knowledge-refinery-v2");
      if (raw) st = JSON.parse(raw);
    } catch (e) {}
    if (!st || typeof st !== "object") return;

    var checked = st.checked || {};
    var passed = st.drillsPassed || {};
    var wrong = st.drillsWrong || {};

    var txtEl = document.getElementById("refinery-sync-text");
    if (txtEl) {
      var done = Object.keys(checked).filter(function (k) { return !!checked[k]; }).length;
      var drills = Object.keys(passed).filter(function (k) { return !!passed[k]; }).length;
      var wrongN = Object.keys(wrong).length;
      var pct = Math.min(100, Math.round((done / 36) * 100));
      txtEl.textContent =
        "LIVE TWIN · " + pct + "% · " + done + "/36 考点 · " + drills + "/30 压测" +
        (wrongN ? " · " + wrongN + " 错题" : "");
    }

    var prefixMap = { juc: ["juc-", 6], innodb: ["db-", 6], redis: ["rd-", 6], agent: ["ai-", 6], infra: ["inf-", 6], system: ["sys-", 6] };
    // Live-sync Homepage Capability Matrix (#skills) with real 3D Refinery zone mastery!
    document.querySelectorAll(".skill-card[data-live-zones]").forEach(function (card) {
      var zList = (card.getAttribute("data-live-zones") || "").split(",").filter(Boolean);
      var zDoneSum = 0, zTotSum = 0;
      zList.forEach(function (zid) {
        var sp = prefixMap[zid];
        if (!sp) return;
        zTotSum += sp[1];
        zDoneSum += Object.keys(checked).filter(function (k) { return k.indexOf(sp[0]) === 0 && checked[k]; }).length;
      });
      if (zTotSum > 0) {
        var zPct = Math.round((zDoneSum / zTotSum) * 100);
        var pctEl = card.querySelector(".skill-pct");
        var fillEl = card.querySelector(".progress-fill");
        if (pctEl) pctEl.textContent = "LIVE " + zPct + "%";
        if (fillEl) { fillEl.style.width = zPct + "%"; fillEl.setAttribute("data-width", zPct + "%"); }
      }
    });

    var bridge = document.querySelector(".refinery-bridge");
    if (bridge) {
      var btn = bridge.querySelector(".rb-btn");
      var href = btn ? btn.getAttribute("href") || "" : "";
      var m = href.match(/zone=(juc|innodb|redis|agent|infra|system)/);
      if (m) {
        var zid = m[1];
        var spec = prefixMap[zid];
        if (spec) {
          var zDone = Object.keys(checked).filter(function (k) { return k.indexOf(spec[0]) === 0 && checked[k]; }).length;
          var zDrill = Object.keys(passed).filter(function (k) { return k.indexOf(zid + "-") === 0 && passed[k]; }).length;
          var zPct = Math.round((zDone / spec[1]) * 100);
          var kicker = bridge.querySelector(".rb-kicker");
          if (kicker && kicker.textContent.indexOf("LIVE ") === -1) {
            kicker.textContent += " · LIVE " + zPct + "% (" + zDone + "/" + spec[1] + " 考点 · " + zDrill + "/5 压测)";
          }
        }
      }
    }
  })();
})();
