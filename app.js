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
    if (meta) meta.setAttribute("content", dark ? "#030305" : "#F5F5F2");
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
   * 2. 9 Collector-Grade Physical Album Box Editions
   *    Alternating dark obsidian & sculptural light parchment/platinum
   *    collector sleeves for authentic museum tonal rhythm!
   *    Set `cover: "assets/..."` on any item to display a 1:1 photo.
   * ========================================================== */
  var GALLERY_ITEMS = [
    {
      id: "mai-sui-yu-yang",
      no: "01",
      spineTag: "FICTION",
      year: "2026.11",
      title: "麦穗与羊",
      shortTitle: "麦穗与羊",
      subtitle: "COLLECTOR EDITION · 109P",
      category: "青春文学",
      cats: ["青春文学"],
      date: "2026.11.18",
      cover: "assets/covers/01.jpg",
      url: "posts/mai-sui-yu-yang.html",
      cta: "阅读全文",
      lightSleeve: false,
      artA: "#2B2218",
      artB: "#0E0B08",
      artHi: "rgba(232, 184, 108, 0.28)",
      artLo: "rgba(156, 114, 58, 0.22)",
      artOrb: "rgba(216, 168, 92, 0.34)",
      artInk: "#F6F1E7",
      artMuted: "rgba(236, 224, 204, 0.54)",
      artRule: "rgba(226, 202, 166, 0.16)",
      artWm: "rgba(255, 255, 255, 0.055)",
      spineLo: "#120D08",
      spineMid: "#2A2015",
      spineHi: "#4E3C26",
      stroke: "#DFB674",
      glow: "#C99A58",
      motif: "wheat",
      summary: "一段关于杨沫与宋穗的青春故事，从九年级的同桌开始。含 109 页网页精排阅读版与原版 PDF。"
    },
    {
      id: "copilot-personal-agent-research",
      no: "02",
      spineTag: "AGENT LAB",
      year: "2026.11",
      title: "个人版 Microsoft Copilot 的编程 Agent 接入研究",
      shortTitle: "Copilot Agent 研究",
      subtitle: "OFFLINE LABS · 04",
      category: "AI Agent",
      cats: ["AI Agent"],
      date: "2026.11.11",
      cover: "assets/covers/02.jpg",
      url: "posts/copilot-personal-agent-research.html",
      cta: "阅读全文",
      lightSleeve: false,
      artA: "#142238",
      artB: "#080D16",
      artHi: "rgba(118, 174, 245, 0.26)",
      artLo: "rgba(44, 86, 156, 0.28)",
      artOrb: "rgba(96, 158, 242, 0.34)",
      artInk: "#F3F6FA",
      artMuted: "rgba(216, 228, 246, 0.52)",
      artRule: "rgba(186, 212, 248, 0.14)",
      artWm: "rgba(255, 255, 255, 0.055)",
      spineLo: "#080D16",
      spineMid: "#142238",
      spineHi: "#2C4872",
      stroke: "#9CC4FA",
      glow: "#5888D6",
      motif: "protocol",
      summary: "用四组离线实验区分消费者 Copilot 的普通聊天兼容、模型标签与真正的工具调用。附固定提交与可复现脚本。"
    },
    {
      id: "deepseek-qq-astrbot-napcat-guide",
      no: "03",
      spineTag: "HANDBOOK",
      year: "2026.10",
      title: "AstrBot + NapCat + DeepSeek 通用 QQ 机器人接入教程",
      shortTitle: "QQ 机器人手册",
      subtitle: "ONEBOT · 27 CHAPTERS",
      category: "AI Agent",
      cats: ["AI Agent", "踩坑实录"],
      date: "2026.10.28",
      cover: "assets/covers/03.jpg",
      url: "posts/deepseek-qq-astrbot-napcat-guide.html",
      cta: "阅读全文",
      lightSleeve: false,
      artA: "#1D1F2A",
      artB: "#090A0E",
      artHi: "rgba(176, 186, 220, 0.24)",
      artLo: "rgba(88, 96, 134, 0.22)",
      artOrb: "rgba(156, 168, 208, 0.30)",
      artInk: "#F4F5FA",
      artMuted: "rgba(218, 222, 238, 0.52)",
      artRule: "rgba(196, 204, 228, 0.14)",
      artWm: "rgba(255, 255, 255, 0.055)",
      spineLo: "#0C0D12",
      spineMid: "#1C1E28",
      spineHi: "#373B4E",
      stroke: "#C4CBE4",
      glow: "#868EA8",
      motif: "nodes",
      summary: "按 27 个章节完整拆解 NapCat 登录、OneBot 连接、DeepSeek 模型、长期记忆、语音与故障排查。"
    },
    {
      id: "windows-docker-linux-mysql",
      no: "04",
      spineTag: "DEVOPS",
      year: "2026.10",
      title: "在 Windows 上用 Docker 跑 Linux 版 MySQL 的完整过程",
      shortTitle: "Docker · Linux MySQL",
      subtitle: "WSL2 · MYSQL 8.0.26",
      category: "踩坑实录",
      cats: ["踩坑实录"],
      date: "2026.10.10",
      cover: "assets/covers/04.jpg",
      url: "posts/windows-docker-linux-mysql.html",
      cta: "阅读全文",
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
      spineLo: "#B4B9B6",
      spineMid: "#CFD4D1",
      spineHi: "#E6EAE8",
      stroke: "#36565C",
      glow: "#9AA8A4",
      motif: "container",
      summary: "不用虚拟机，通过 WSL2 + Docker Desktop 在 Windows 里部署 Linux MySQL 8.0.26，数据放 D 盘并开机自启。"
    },
    {
      id: "hashmap-source-analysis",
      no: "05",
      spineTag: "JDK CORE",
      year: "2026.07",
      title: "HashMap 源码深度解析：从 put 到 resize",
      shortTitle: "HashMap 源码解析",
      subtitle: "JDK 1.8 · PUT TO RESIZE",
      category: "Java核心",
      cats: ["Java核心"],
      date: "2026.07.01",
      cover: "assets/covers/05.jpg",
      url: "posts/hashmap-source-analysis.html",
      cta: "阅读全文",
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
      spineLo: "#12110F",
      spineMid: "#26231D",
      spineHi: "#4C4436",
      stroke: "#DFC9A2",
      glow: "#C8B088",
      motif: "hashmap",
      summary: "逐行分析扰动函数、哈希冲突、红黑树转换阈值与 JDK 1.8 位运算扩容——不背八股，真正看懂源码。"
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
      cats: ["AI Agent", "Java核心"],
      date: "2026.06.25",
      cover: "assets/covers/06.jpg",
      url: "posts/ai-agent-differentiation.html",
      cta: "阅读全文",
      lightSleeve: false,
      artA: "#122620",
      artB: "#070E0C",
      artHi: "rgba(116, 204, 168, 0.26)",
      artLo: "rgba(42, 114, 88, 0.24)",
      artOrb: "rgba(96, 188, 152, 0.32)",
      artInk: "#F2F7F5",
      artMuted: "rgba(206, 232, 222, 0.52)",
      artRule: "rgba(164, 218, 198, 0.14)",
      artWm: "rgba(255, 255, 255, 0.055)",
      spineLo: "#07100E",
      spineMid: "#132924",
      spineHi: "#28544A",
      stroke: "#9ADCC2",
      glow: "#4F9B83",
      motif: "agent",
      summary: "95% 的候选人简历上没有 AI 项目。用 Spring Boot + LangChain4j + DeepSeek 打造完整 Agent 系统。"
    },
    {
      id: "job-market-2026-truth",
      no: "07",
      spineTag: "INSIGHT",
      year: "2026.06",
      title: "2026 就业市场真相：Java 没死，但 CRUD 的窗口已经关闭",
      shortTitle: "2026 就业真相",
      subtitle: "MARKET · 42,000 ROLES",
      category: "就业真相",
      cats: ["就业真相"],
      date: "2026.06.24",
      cover: "assets/covers/07.jpg",
      url: "posts/job-market-2026-truth.html",
      cta: "阅读全文",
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
      spineLo: "#120B09",
      spineMid: "#2C1B15",
      spineHi: "#5A372B",
      stroke: "#E8B09E",
      glow: "#B87654",
      motif: "telemetry",
      summary: "全国 Java 岗 ~42,000，初级岗竞争比 1:35+，阿里系超 80% 要求 AI 技能。用真实数据拆解破局路线。"
    },
    {
      id: "java-roadmap-14-weeks",
      no: "08",
      spineTag: "ROADMAP",
      year: "2026.06",
      title: "Java 后端实习路线：从 0 到 Offer 的 14 周冲刺计划",
      shortTitle: "14 周到 Offer",
      subtitle: "14W SPRINT · 2027 INTERN",
      category: "Java核心",
      cats: ["Java核心", "就业真相"],
      date: "2026.06.23",
      cover: "assets/covers/08.jpg",
      url: "posts/java-roadmap-14-weeks.html",
      cta: "阅读全文",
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
      spineLo: "#B2B2AC",
      spineMid: "#CECEC8",
      spineHi: "#E6E6E0",
      stroke: "#484742",
      glow: "#B8B6AC",
      motif: "compass",
      summary: "面向 2027 年第一份日常实习，逐天拆解 14 周核心模块——从 Java 源码基础到 AI Agent 工程部署。"
    },
    {
      id: "bookstore-3d",
      no: "09",
      spineTag: "3D SPACE",
      year: "LIVE 3D",
      title: "樱花书店 · 走进我的 3D 书架",
      shortTitle: "樱花 3D 书店",
      subtitle: "WEBGL SPACE · RSS SYNC",
      category: "青春文学",
      cats: ["AI Agent", "青春文学"],
      date: "LIVE · 3D",
      cover: "assets/covers/09.jpg",
      url: "book/index.html",
      cta: "走进 3D 书店",
      lightSleeve: false,
      artA: "#2B1E1D",
      artB: "#0E0A0A",
      artHi: "rgba(228, 174, 166, 0.28)",
      artLo: "rgba(142, 86, 80, 0.24)",
      artOrb: "rgba(224, 164, 156, 0.34)",
      artInk: "#FAF4F3",
      artMuted: "rgba(242, 220, 218, 0.54)",
      artRule: "rgba(234, 188, 182, 0.15)",
      artWm: "rgba(255, 255, 255, 0.055)",
      spineLo: "#161212",
      spineMid: "#302422",
      spineHi: "#5C433F",
      stroke: "#E8C0B8",
      glow: "#C68B82",
      motif: "hallway",
      summary: "一间会下雨、有天光的 3D 书店，博客文章实时同步为架上的书。走进去，抽一本，翻开来读。"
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
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "-1");
      el.setAttribute("aria-label", item.title);

      var sleeveHtml = buildSleeveMarkup(item);
      var frontContent = sleeveHtml;
      var reflContent = sleeveHtml;
      if (item.cover) {
        frontContent =
          '<img class="cf-cover-img" src="' + escapeHtml(item.cover) + '" alt="' + escapeHtml(item.title) + '" loading="eager" decoding="async">' +
          '<div class="cf-fallback-wrap" style="display:none;width:100%;height:100%">' + sleeveHtml + '</div>' +
          '<div class="cf-cover-caption" aria-hidden="true">' +
            '<div class="cf-cap-row">' +
              '<span class="cf-cap-title">' + escapeHtml(item.shortTitle) + '</span>' +
              '<span class="cf-cap-no">' + escapeHtml(item.no) + '</span>' +
            '</div>' +
          '</div>';
        reflContent =
          '<img class="cf-cover-img" src="' + escapeHtml(item.cover) + '" alt="" loading="eager" decoding="async">' +
          '<div class="cf-jewel-tray" aria-hidden="true"></div>';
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
            '<div class="cf-jewel-tray" aria-hidden="true"></div>' +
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

      if (glowEl) glowEl.style.setProperty("--cf-glow", item.glow);
      if (floorPool) floorPool.style.setProperty("--cf-glow", item.glow);

      if (scrubber) {
        scrubber.querySelectorAll(".cf-dot").forEach(function (d, i) {
          d.classList.toggle("is-active", i === idx);
        });
      }

      function applyText() {
        if (metaKicker) {
          metaKicker.innerHTML =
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

    /* ---- Keyboard Navigation ---- */
    document.addEventListener("keydown", function (e) {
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

    /* ---- Category Filters ---- */
    var filterBtns = document.querySelectorAll(".cf-filter-btn[data-filter]");
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var cat = btn.getAttribute("data-filter");
        filterBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        var subset = cat === "all"
          ? GALLERY_ITEMS
          : GALLERY_ITEMS.filter(function (it) { return it.cats.indexOf(cat) >= 0; });
        mountDeck(subset, Math.floor(subset.length / 2));
      });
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
    mountDeck(GALLERY_ITEMS, 4); // Centerpiece NO.05 HashMap with symmetrical 4+1+4 collector boxes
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
   * 6. Post Reading Progress Bar & Code Block COPY Button
   * ========================================================== */
  (function initPostReading() {
    if (!document.querySelector(".post-content")) return;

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
   * 8. Giscus Comments / Guestbook (Home + Posts, excludes /book/)
   * ========================================================== */
  (function initGiscus() {
    if (!GISCUS.repoId || !GISCUS.categoryId) return;
    if (/\/book(\/|$)/.test(location.pathname)) return;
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
})();
