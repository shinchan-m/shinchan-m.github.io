/**
 * MJC no Gakushuu Note — v3 Industrial Tech Minimalism × 3D Cover Flow
 * Zero external dependencies · GPU-only 60fps rAF spring physics
 */
(function () {
  "use strict";

  var GISCUS = {
    repo: "shinchan-m/shinchan-m.github.io",
    repoId: "R_kgDOTLjBZw",
    category: "General",
    categoryId: "DIC_kwDOTLjBZ84DKJP3"
  };

  var mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduceMotion = mqReduce.matches;

  /* ==========================================================
   * 1. Theme Controller (Obsidian Dark default / Ceramic White)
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
    if (meta) meta.setAttribute("content", dark ? "#0A0A0A" : "#FFFFFF");
    document.querySelectorAll("[data-theme-label]").forEach(function (el) {
      el.textContent = dark ? "OBSIDIAN" : "CERAMIC";
    });
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("title", dark ? "当前：曜石黑（点击切换陶瓷白）" : "当前：陶瓷白（点击切换曜石黑）");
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
   * 2. Real Blog Articles + 3D Bookstore Dataset (1:1 Cover Flow)
   *    Add a `cover: "assets/..."` URL on any item to display a
   *    1:1 cropped photo; empty `cover` uses the bespoke industrial
   *    matte-obsidian + champagne-gold graphic sleeve automatically.
   * ========================================================== */
  var GALLERY_ITEMS = [
    {
      id: "mai-sui-yu-yang",
      no: "01",
      catno: "MJC—01",
      edition: "109P · PDF",
      title: "麦穗与羊",
      shortTitle: "麦穗与羊",
      subtitle: "YOUTH FICTION · FULL TEXT",
      category: "青春文学",
      cats: ["青春文学"],
      date: "2026.11.18",
      cover: "",
      url: "posts/mai-sui-yu-yang.html",
      cta: "READ ARTICLE →",
      glow: "#D4A359",
      tint: "rgba(212, 163, 89, 0.24)",
      motif: "wheat",
      summary: "一段关于杨沫与宋穗的青春故事，从九年级的同桌开始。含 109 页网页精排阅读版、快速章节跳转与原版 PDF。",
      tags: ["青春故事", "长篇阅读", "原版PDF"]
    },
    {
      id: "copilot-personal-agent-research",
      no: "02",
      catno: "MJC—02",
      edition: "4 LABS",
      title: "个人版 Microsoft Copilot 的编程 Agent 接入研究",
      shortTitle: "Copilot Agent 接入研究",
      subtitle: "TOOL CALLING · RESEARCH",
      category: "AI Agent",
      cats: ["AI Agent"],
      date: "2026.11.11",
      cover: "",
      url: "posts/copilot-personal-agent-research.html",
      cta: "READ ARTICLE →",
      glow: "#4F8EF7",
      tint: "rgba(79, 142, 247, 0.24)",
      motif: "protocol",
      summary: "检查消费者 Copilot 与三个代理项目，用四组离线实验区分普通聊天兼容、模型标签与真正的工具调用。附固定提交与可复现脚本。",
      tags: ["AI Agent", "Copilot", "源码研究"]
    },
    {
      id: "deepseek-qq-astrbot-napcat-guide",
      no: "03",
      catno: "MJC—03",
      edition: "27 CHAPTERS",
      title: "AstrBot + NapCat + DeepSeek 通用 QQ 机器人接入教程",
      shortTitle: "QQ 机器人 27 章手册",
      subtitle: "ONEBOT · DEEPSEEK · GUIDE",
      category: "AI Agent",
      cats: ["AI Agent", "踩坑实录"],
      date: "2026.10.28",
      cover: "",
      url: "posts/deepseek-qq-astrbot-napcat-guide.html",
      cta: "READ ARTICLE →",
      glow: "#9D7BFF",
      tint: "rgba(157, 123, 255, 0.24)",
      motif: "nodes",
      summary: "按 27 个章节讲清环境准备、NapCat 登录、OneBot 连接、DeepSeek 模型、安全设置、人格、长期记忆、语音与故障排查。",
      tags: ["AstrBot", "NapCat", "DeepSeek"]
    },
    {
      id: "windows-docker-linux-mysql",
      no: "04",
      catno: "MJC—04",
      edition: "WSL2 · 8.0.26",
      title: "在 Windows 上用 Docker 跑 Linux 版 MySQL 的完整过程",
      shortTitle: "Docker 跑 Linux MySQL",
      subtitle: "WSL2 · D-DRIVE · AUTOSTART",
      category: "踩坑实录",
      cats: ["踩坑实录"],
      date: "2026.10.10",
      cover: "",
      url: "posts/windows-docker-linux-mysql.html",
      cta: "READ ARTICLE →",
      glow: "#22B8CF",
      tint: "rgba(34, 184, 207, 0.24)",
      motif: "container",
      summary: "不用装虚拟机：用 WSL2 + Docker Desktop 在 Windows 里跑 Linux 版 MySQL 8.0.26，程序与数据全部放 D 盘并开机自启。",
      tags: ["Docker", "MySQL", "WSL2"]
    },
    {
      id: "hashmap-source-analysis",
      no: "05",
      catno: "MJC—05",
      edition: "JDK 1.8 CORE",
      title: "HashMap 源码深度解析：从 put 到 resize",
      shortTitle: "HashMap 源码深度解析",
      subtitle: "PUT · RBTREE · BITWISE RESIZE",
      category: "Java核心",
      cats: ["Java核心"],
      date: "2026.07.01",
      cover: "",
      url: "posts/hashmap-source-analysis.html",
      cta: "READ ARTICLE →",
      glow: "#C5A059",
      tint: "rgba(197, 160, 89, 0.26)",
      motif: "hashmap",
      summary: "逐行分析扰动函数、哈希冲突解决、链表转红黑树阈值与 JDK 1.8 位运算扩容机制——不只是背八股，而是真正看懂源码。",
      tags: ["源码", "面试", "数据结构"]
    },
    {
      id: "ai-agent-differentiation",
      no: "06",
      catno: "MJC—06",
      edition: "SPRING · MCP",
      title: "AI Agent + Java：大二生的差异化竞争策略",
      shortTitle: "AI Agent + Java 差异化",
      subtitle: "LANGCHAIN4J · FUNCTION CALL",
      category: "AI Agent",
      cats: ["AI Agent", "Java核心"],
      date: "2026.06.25",
      cover: "",
      url: "posts/ai-agent-differentiation.html",
      cta: "READ ARTICLE →",
      glow: "#2FB380",
      tint: "rgba(47, 179, 128, 0.24)",
      motif: "agent",
      summary: "95% 的候选人简历上没有 AI 项目。用 Spring Boot + LangChain4j + DeepSeek 打造完整 Agent 系统——完整架构拆解。",
      tags: ["AI Agent", "LangChain4j", "Spring"]
    },
    {
      id: "job-market-2026-truth",
      no: "07",
      catno: "MJC—07",
      edition: "42,000 · 1:35+",
      title: "2026 就业市场真相：Java 没死，但 CRUD 的窗口已经关闭",
      shortTitle: "2026 就业市场真相",
      subtitle: "MARKET DATA · 80% AI SKILL",
      category: "就业真相",
      cats: ["就业真相"],
      date: "2026.06.24",
      cover: "",
      url: "posts/job-market-2026-truth.html",
      cta: "READ ARTICLE →",
      glow: "#E06C4A",
      tint: "rgba(224, 108, 74, 0.24)",
      motif: "telemetry",
      summary: "全国 Java 岗位 ~42,000 个，初级岗竞争比 1:35+，阿里系 Java 岗超 80% 要求 AI 技能。用真实数据拆解破局路线。",
      tags: ["就业分析", "数据", "求职"]
    },
    {
      id: "java-roadmap-14-weeks",
      no: "08",
      catno: "MJC—08",
      edition: "14W SPRINT",
      title: "Java 后端实习路线：从 0 到 Offer 的 14 周冲刺计划",
      shortTitle: "14 周从 0 到 Offer",
      subtitle: "DAY-BY-DAY · 2027 INTERN",
      category: "Java核心",
      cats: ["Java核心", "就业真相"],
      date: "2026.06.23",
      cover: "",
      url: "posts/java-roadmap-14-weeks.html",
      cta: "READ ARTICLE →",
      glow: "#7C8CF8",
      tint: "rgba(124, 140, 248, 0.24)",
      motif: "compass",
      summary: "江南大学 211 计算机大一升大二，目标 2027 年拿到第一份日常实习，逐天拆解 14 周核心模块——从 Java 基础到 AI Agent 部署。",
      tags: ["Java", "路线图", "2027实习"]
    },
    {
      id: "bookstore-3d",
      no: "09",
      catno: "MJC—3D",
      edition: "WEBGL · LIVE",
      title: "樱花书店 · 走进我的 3D 书架（实时同步 RSS 全文）",
      shortTitle: "樱花 3D 博客书店",
      subtitle: "INTERACTIVE SPACE · WALK IN",
      category: "青春文学",
      cats: ["AI Agent", "青春文学"],
      date: "LIVE · 3D",
      cover: "",
      url: "book/index.html",
      cta: "ENTER 3D BOOKSHOP →",
      glow: "#D68C9E",
      tint: "rgba(214, 140, 158, 0.24)",
      motif: "hallway",
      summary: "一间会下雨、有天光的 3D 书店，博客文章实时同步为架上的书。走进去，抽一本，翻开来读。",
      tags: ["WebGL 3D", "RSS联动", "站内交互"]
    }
  ];

  /* Precision 1px geometric technical SVG artworks (Swiss / Leica / Nanfu aesthetic) */
  function motifSvg(key, stroke) {
    var s = stroke || "#C5A059";
    var w = "rgba(255,255,255,0.62)";
    var d = "rgba(255,255,255,0.18)";
    switch (key) {
      case "wheat":
        return '<svg viewBox="0 0 180 140" fill="none">' +
          '<circle cx="90" cy="70" r="54" stroke="' + d + '" stroke-width="1"/>' +
          '<circle cx="90" cy="70" r="36" stroke="' + s + '" stroke-width="1" stroke-dasharray="3 4"/>' +
          '<path d="M90 122 C90 88 90 52 90 20" stroke="' + w + '" stroke-width="1.2"/>' +
          '<path d="M90 94 C72 86 64 74 68 62 C78 68 86 78 90 94Z" stroke="' + s + '" stroke-width="1.2"/>' +
          '<path d="M90 76 C108 68 116 56 112 44 C102 50 94 60 90 76Z" stroke="' + s + '" stroke-width="1.2"/>' +
          '<path d="M90 58 C74 50 68 39 72 28 C81 34 87 44 90 58Z" stroke="' + w + '" stroke-width="1"/>' +
          '<line x1="22" y1="70" x2="158" y2="70" stroke="' + d + '" stroke-width="0.8"/>' +
          '<circle cx="90" cy="20" r="2.5" fill="' + s + '"/>' +
          '</svg>';
      case "protocol":
        return '<svg viewBox="0 0 180 140" fill="none">' +
          '<rect x="24" y="24" width="44" height="36" stroke="' + w + '" stroke-width="1.1"/>' +
          '<rect x="112" y="24" width="44" height="36" stroke="' + s + '" stroke-width="1.2"/>' +
          '<rect x="24" y="80" width="44" height="36" stroke="' + d + '" stroke-width="1.1"/>' +
          '<rect x="112" y="80" width="44" height="36" stroke="' + w + '" stroke-width="1.1"/>' +
          '<path d="M68 42 H112 M68 98 H112 M46 60 V80 M134 60 V80" stroke="' + s + '" stroke-width="1" stroke-dasharray="3 3"/>' +
          '<circle cx="90" cy="70" r="16" fill="#0b0b0e" stroke="' + s + '" stroke-width="1.3"/>' +
          '<circle cx="90" cy="70" r="4" fill="' + s + '"/>' +
          '<path d="M68 42 L78 58 M112 42 L102 58 M68 98 L78 82 M112 98 L102 82" stroke="' + w + '" stroke-width="0.9"/>' +
          '</svg>';
      case "nodes":
        return '<svg viewBox="0 0 180 140" fill="none">' +
          '<circle cx="90" cy="70" r="56" stroke="' + d + '" stroke-width="1"/>' +
          '<circle cx="90" cy="70" r="38" stroke="' + w + '" stroke-width="1" stroke-dasharray="2 4"/>' +
          '<circle cx="90" cy="70" r="20" stroke="' + s + '" stroke-width="1.3"/>' +
          '<line x1="90" y1="14" x2="90" y2="126" stroke="' + d + '" stroke-width="0.8"/>' +
          '<line x1="34" y1="70" x2="146" y2="70" stroke="' + d + '" stroke-width="0.8"/>' +
          '<circle cx="90" cy="32" r="3.5" fill="' + s + '"/>' +
          '<circle cx="128" cy="70" r="3.5" fill="' + w + '"/>' +
          '<circle cx="90" cy="108" r="3.5" fill="' + w + '"/>' +
          '<circle cx="52" cy="70" r="3.5" fill="' + s + '"/>' +
          '<circle cx="90" cy="70" r="4" fill="#ffffff"/>' +
          '</svg>';
      case "container":
        return '<svg viewBox="0 0 180 140" fill="none">' +
          '<polygon points="90,16 144,44 144,98 90,126 36,98 36,44" stroke="' + w + '" stroke-width="1.2"/>' +
          '<polyline points="36,44 90,72 144,44" stroke="' + s + '" stroke-width="1.2"/>' +
          '<line x1="90" y1="72" x2="90" y2="126" stroke="' + s + '" stroke-width="1.2"/>' +
          '<polygon points="90,34 122,50 90,66 58,50" stroke="' + s + '" stroke-width="1" stroke-dasharray="3 3"/>' +
          '<line x1="52" y1="76" x2="78" y2="90" stroke="' + d + '" stroke-width="1"/>' +
          '<line x1="52" y1="88" x2="78" y2="102" stroke="' + d + '" stroke-width="1"/>' +
          '<circle cx="90" cy="72" r="3" fill="' + s + '"/>' +
          '</svg>';
      case "hashmap":
        return '<svg viewBox="0 0 180 140" fill="none">' +
          '<rect x="18" y="20" width="22" height="100" stroke="' + w + '" stroke-width="1.1"/>' +
          '<line x1="18" y1="40" x2="40" y2="40" stroke="' + d + '" stroke-width="1"/>' +
          '<line x1="18" y1="60" x2="40" y2="60" stroke="' + d + '" stroke-width="1"/>' +
          '<line x1="18" y1="80" x2="40" y2="80" stroke="' + d + '" stroke-width="1"/>' +
          '<line x1="18" y1="100" x2="40" y2="100" stroke="' + d + '" stroke-width="1"/>' +
          '<rect x="18" y="40" width="22" height="20" fill="rgba(197,160,89,0.22)" stroke="' + s + '" stroke-width="1.2"/>' +
          '<path d="M40 50 H72 M72 50 L108 32 M72 50 L108 68 M108 32 L144 22 M108 32 L144 42 M108 68 L144 58 M108 68 L144 82" stroke="' + s + '" stroke-width="1.1"/>' +
          '<path d="M40 90 H86 H128" stroke="' + w + '" stroke-width="1" stroke-dasharray="3 3"/>' +
          '<circle cx="72" cy="50" r="4" fill="' + s + '"/>' +
          '<circle cx="108" cy="32" r="4" fill="#0b0b0e" stroke="' + w + '" stroke-width="1.3"/>' +
          '<circle cx="108" cy="68" r="4" fill="' + s + '"/>' +
          '<circle cx="144" cy="22" r="3" fill="' + w + '"/>' +
          '<circle cx="144" cy="42" r="3" fill="' + s + '"/>' +
          '<circle cx="144" cy="58" r="3" fill="' + w + '"/>' +
          '<circle cx="144" cy="82" r="3" fill="' + s + '"/>' +
          '<rect x="82" y="86" width="12" height="8" stroke="' + w + '" stroke-width="1"/>' +
          '<rect x="122" y="86" width="12" height="8" stroke="' + w + '" stroke-width="1"/>' +
          '</svg>';
      case "agent":
        return '<svg viewBox="0 0 180 140" fill="none">' +
          '<polygon points="90,18 136,44 136,96 90,122 44,96 44,44" stroke="' + d + '" stroke-width="1"/>' +
          '<circle cx="90" cy="70" r="34" stroke="' + s + '" stroke-width="1.2" stroke-dasharray="18 6"/>' +
          '<rect x="74" y="54" width="32" height="32" transform="rotate(45 90 70)" stroke="' + w + '" stroke-width="1.1"/>' +
          '<circle cx="90" cy="70" r="5" fill="' + s + '"/>' +
          '<line x1="90" y1="18" x2="90" y2="36" stroke="' + s + '" stroke-width="1.2"/>' +
          '<line x1="90" y1="104" x2="90" y2="122" stroke="' + s + '" stroke-width="1.2"/>' +
          '<line x1="34" y1="70" x2="56" y2="70" stroke="' + w + '" stroke-width="1"/>' +
          '<line x1="124" y1="70" x2="146" y2="70" stroke="' + w + '" stroke-width="1"/>' +
          '</svg>';
      case "telemetry":
        return '<svg viewBox="0 0 180 140" fill="none">' +
          '<line x1="20" y1="112" x2="160" y2="112" stroke="' + w + '" stroke-width="1.1"/>' +
          '<line x1="20" y1="22" x2="20" y2="112" stroke="' + w + '" stroke-width="1.1"/>' +
          '<line x1="20" y1="82" x2="160" y2="82" stroke="' + d + '" stroke-width="0.8" stroke-dasharray="3 3"/>' +
          '<line x1="20" y1="52" x2="160" y2="52" stroke="' + d + '" stroke-width="0.8" stroke-dasharray="3 3"/>' +
          '<polyline points="26,96 54,90 82,80 110,56 138,34 156,24" stroke="' + s + '" stroke-width="1.6"/>' +
          '<polyline points="26,64 58,72 90,82 122,92 156,100" stroke="' + w + '" stroke-width="1" stroke-dasharray="4 3"/>' +
          '<circle cx="110" cy="56" r="3.5" fill="' + s + '"/>' +
          '<circle cx="156" cy="24" r="4" fill="' + s + '"/>' +
          '</svg>';
      case "compass":
        return '<svg viewBox="0 0 180 140" fill="none">' +
          '<circle cx="90" cy="70" r="52" stroke="' + w + '" stroke-width="1"/>' +
          '<circle cx="90" cy="70" r="42" stroke="' + s + '" stroke-width="1" stroke-dasharray="4 5"/>' +
          '<circle cx="90" cy="70" r="14" stroke="' + d + '" stroke-width="1"/>' +
          '<polygon points="90,26 97,70 90,82 83,70" stroke="' + s + '" stroke-width="1.2" fill="rgba(197,160,89,0.22)"/>' +
          '<polygon points="90,114 95,70 90,58 85,70" stroke="' + w + '" stroke-width="0.9"/>' +
          '<line x1="30" y1="70" x2="150" y2="70" stroke="' + d + '" stroke-width="0.8"/>' +
          '<circle cx="90" cy="70" r="3" fill="#ffffff"/>' +
          '</svg>';
      default: /* hallway */
        return '<svg viewBox="0 0 180 140" fill="none">' +
          '<rect x="20" y="18" width="140" height="104" stroke="' + w + '" stroke-width="1.1"/>' +
          '<rect x="44" y="34" width="92" height="72" stroke="' + s + '" stroke-width="1.1"/>' +
          '<rect x="66" y="48" width="48" height="44" stroke="' + w + '" stroke-width="1"/>' +
          '<line x1="20" y1="18" x2="66" y2="48" stroke="' + d + '" stroke-width="0.9"/>' +
          '<line x1="160" y1="18" x2="114" y2="48" stroke="' + d + '" stroke-width="0.9"/>' +
          '<line x1="20" y1="122" x2="66" y2="92" stroke="' + d + '" stroke-width="0.9"/>' +
          '<line x1="160" y1="122" x2="114" y2="92" stroke="' + d + '" stroke-width="0.9"/>' +
          '<line x1="90" y1="48" x2="90" y2="92" stroke="' + s + '" stroke-width="1" stroke-dasharray="2 3"/>' +
          '<circle cx="90" cy="70" r="3" fill="' + s + '"/>' +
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
    return (
      '<div class="sleeve-art" style="--art-tint:' + item.tint + '">' +
        '<div class="sleeve-top">' +
          '<span class="sleeve-catno">' + escapeHtml(item.catno) + '</span>' +
          '<span class="sleeve-edition">' + escapeHtml(item.edition) + '</span>' +
        '</div>' +
        '<div class="sleeve-visual">' + motifSvg(item.motif, item.glow) + '</div>' +
        '<div class="sleeve-foot">' +
          '<div class="sleeve-title">' + escapeHtml(item.shortTitle) + '</div>' +
          '<div class="sleeve-sub-row">' +
            '<span>' + escapeHtml(item.subtitle) + '</span>' +
            '<span class="sleeve-open-cue">OPEN ↗</span>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ==========================================================
   * 3. 3D Cover Flow Continuous Spring Physics Engine
   * ========================================================== */
  (function initCoverFlow() {
    var stage = document.getElementById("cf-stage");
    var track = document.getElementById("cf-track");
    var glowEl = document.getElementById("cf-ambient-glow");
    var prevBtn = document.getElementById("cf-prev");
    var nextBtn = document.getElementById("cf-next");
    var metaInner = document.getElementById("cf-meta-inner");
    var metaKicker = document.getElementById("cf-meta-kicker");
    var metaTitle = document.getElementById("cf-meta-title");
    var metaDesc = document.getElementById("cf-meta-desc");
    var metaTags = document.getElementById("cf-meta-tags");
    var readBtn = document.getElementById("cf-read-btn");
    var scrubber = document.getElementById("cf-scrubber");
    if (!stage || !track) return;

    var activeItems = GALLERY_ITEMS.slice();
    var nodes = [];
    var currentPos = 4;   // Continuous floating-point camera index
    var targetPos = 4;    // Target index (float during drag, integer on snap)
    var velocity = 0;
    var activeIndex = -1;
    var rafId = null;
    var swapTimer = null;

    var cardSize = 336;
    var stageW = 1200;

    function measure() {
      var cs = getComputedStyle(document.documentElement);
      var parsed = parseFloat(cs.getPropertyValue("--cf-size"));
      cardSize = isFinite(parsed) && parsed > 100 ? parsed : 300;
      stageW = stage.clientWidth || window.innerWidth;
    }

    function pad2(n) { return n < 10 ? "0" + n : String(n); }

    function createCoverNode(item, idx) {
      var el = document.createElement("div");
      el.className = "cf-item";
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "-1");
      el.setAttribute("aria-label", item.title);

      var sleeveHtml = buildSleeveMarkup(item);
      var frontContent = sleeveHtml;
      if (item.cover) {
        frontContent =
          '<img class="cf-cover-img" src="' + escapeHtml(item.cover) + '" alt="' + escapeHtml(item.title) + '" loading="eager">' +
          '<div class="cf-fallback-wrap" style="display:none;width:100%;height:100%">' + sleeveHtml + '</div>';
      }

      el.innerHTML =
        '<div class="cf-slab">' +
          '<div class="cf-face-front">' +
            frontContent +
            '<div class="cf-sheen" aria-hidden="true"></div>' +
            '<div class="cf-shade" aria-hidden="true"></div>' +
          '</div>' +
          '<div class="cf-face-back" aria-hidden="true"></div>' +
          '<div class="cf-edge cf-edge-left" aria-hidden="true"><span class="cf-spine-tick"></span><span class="cf-spine-tick bottom"></span></div>' +
          '<div class="cf-edge cf-edge-right" aria-hidden="true"><span class="cf-spine-tick"></span><span class="cf-spine-tick bottom"></span></div>' +
          '<div class="cf-edge cf-edge-top" aria-hidden="true"></div>' +
          '<div class="cf-edge cf-edge-bottom" aria-hidden="true"></div>' +
          '<div class="cf-reflection" aria-hidden="true">' +
            '<div class="cf-reflection-inner">' + sleeveHtml + '</div>' +
          '</div>' +
        '</div>';

      if (item.cover) {
        var img = el.querySelector(".cf-cover-img");
        var fb = el.querySelector(".cf-fallback-wrap");
        if (img && fb) {
          img.addEventListener("error", function () {
            img.style.display = "none";
            fb.style.display = "block";
          });
        }
      }

      var shade = el.querySelector(".cf-shade");
      var front = el.querySelector(".cf-face-front");
      var refl = el.querySelector(".cf-reflection");
      var edges = el.querySelectorAll(".cf-edge");

      el.addEventListener("click", function (e) {
        if (wasDrag) {
          e.preventDefault();
          return;
        }
        var nearest = clampIndex(Math.round(targetPos));
        if (idx === nearest) {
          window.location.href = item.url;
        } else {
          goTo(idx);
        }
      });

      return {
        el: el,
        item: item,
        index: idx,
        shade: shade,
        front: front,
        refl: refl,
        edges: edges
      };
    }

    function clampIndex(i) {
      if (activeItems.length === 0) return 0;
      return Math.max(0, Math.min(activeItems.length - 1, i));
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

      if (glowEl) {
        glowEl.style.setProperty("--cf-glow", item.glow);
      }

      if (prevBtn) prevBtn.disabled = idx <= 0;
      if (nextBtn) nextBtn.disabled = idx >= activeItems.length - 1;

      if (scrubber) {
        var dots = scrubber.querySelectorAll(".cf-dot");
        dots.forEach(function (d, i) {
          d.classList.toggle("is-active", i === idx);
        });
      }

      function applyText() {
        if (metaKicker) {
          metaKicker.textContent =
            pad2(idx + 1) + " / " + pad2(activeItems.length) +
            " · " + item.date + " · " + item.category;
        }
        if (metaTitle) metaTitle.textContent = item.title;
        if (metaDesc) metaDesc.textContent = item.summary;
        if (readBtn) {
          readBtn.textContent = item.cta;
          readBtn.setAttribute("href", item.url);
        }
        if (metaTags) {
          metaTags.innerHTML = item.tags.map(function (t) {
            return '<span class="cf-tag">' + escapeHtml(t) + '</span>';
          }).join("");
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
      }, 135);
    }

    function renderFrame(pos) {
      var narrow = stageW < 640;
      var centerGap = cardSize * (narrow ? 0.56 : 0.72);
      var stackStep = cardSize * (narrow ? 0.19 : 0.27);
      var maxAngle = narrow ? 42 : 46;
      var activeZ = narrow ? 38 : 68;
      var nearest = clampIndex(Math.round(pos));

      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var d = i - pos;
        var absD = Math.abs(d);
        var sign = d === 0 ? 0 : (d > 0 ? 1 : -1);

        if (absD > 4.6) {
          n.el.style.visibility = "hidden";
          n.el.style.pointerEvents = "none";
          continue;
        }

        n.el.style.visibility = "visible";
        n.el.style.pointerEvents = "auto";

        var step1 = Math.min(absD, 1);
        var stepRest = Math.max(absD - 1, 0);

        var x = sign * (step1 * centerGap + stepRest * stackStep);
        var rotY = -sign * (step1 * maxAngle + Math.min(stepRest, 3.2) * 2.6);
        var z = activeZ - step1 * 158 - stepRest * 54;
        var scale = 1.07 - step1 * 0.21 - Math.min(stepRest, 4) * 0.052;
        var shadeAlpha = Math.min(0.56, step1 * 0.26 + stepRest * 0.12);
        var zIdx = Math.round(100 - absD * 12);

        n.el.style.transform =
          "translate3d(" + x.toFixed(2) + "px, 0px, " + z.toFixed(2) + "px) " +
          "rotateY(" + rotY.toFixed(2) + "deg) " +
          "scale(" + scale.toFixed(4) + ")";
        n.el.style.zIndex = String(zIdx);
        n.el.classList.toggle("is-active", i === nearest && absD < 0.35);

        if (n.shade) {
          n.shade.style.opacity = shadeAlpha.toFixed(3);
        }

        var edgeFade = absD > 4.15 ? Math.max(0, 1 - (absD - 4.15) / 0.55) : 1;
        if (n.front) n.front.style.opacity = edgeFade.toFixed(3);
        if (n.refl) n.refl.style.opacity = (edgeFade * (currentTheme() === "light" ? 0.20 : 0.36)).toFixed(3);
        for (var e = 0; e < n.edges.length; e++) {
          n.edges[e].style.opacity = edgeFade.toFixed(3);
        }
      }

      syncMeta(nearest, false);
    }

    function tick() {
      rafId = null;
      if (isDragging) {
        currentPos += (targetPos - currentPos) * 0.38;
        renderFrame(currentPos);
        if (Math.abs(targetPos - currentPos) > 0.0008) {
          rafId = requestAnimationFrame(tick);
        }
        return;
      }

      var force = (targetPos - currentPos) * 0.135;
      velocity = (velocity + force) * 0.76;
      currentPos += velocity;

      if (Math.abs(targetPos - currentPos) < 0.0006 && Math.abs(velocity) < 0.0006) {
        currentPos = targetPos;
        velocity = 0;
        renderFrame(currentPos);
        return;
      }

      renderFrame(currentPos);
      rafId = requestAnimationFrame(tick);
    }

    function ensureLoop() {
      if (!rafId) rafId = requestAnimationFrame(tick);
    }

    function goTo(idx) {
      targetPos = clampIndex(idx);
      if (reduceMotion) {
        currentPos = targetPos;
        velocity = 0;
        renderFrame(currentPos);
      } else {
        ensureLoop();
      }
    }

    function mountDeck(items, startIdx) {
      activeItems = items.slice();
      track.innerHTML = "";
      nodes = activeItems.map(function (item, idx) {
        var n = createCoverNode(item, idx);
        track.appendChild(n.el);
        return n;
      });
      buildScrubber();
      var initIdx = startIdx != null ? clampIndex(startIdx) : Math.floor(activeItems.length / 2);
      currentPos = initIdx;
      targetPos = initIdx;
      velocity = 0;
      activeIndex = -1;
      renderFrame(currentPos);
      syncMeta(initIdx, true);
    }

    /* ---- Pointer Drag (Mouse + Touch with vertical-scroll yield) ---- */
    var isDragging = false;
    var pointerId = null;
    var dragStartX = 0;
    var dragStartY = 0;
    var dragStartPos = 0;
    var lastX = 0;
    var lastTime = 0;
    var dragVelX = 0;
    var wasDrag = false;
    var gestureLock = null; // null | "x" | "y"

    function startDrag(clientX, clientY) {
      isDragging = true;
      gestureLock = null;
      wasDrag = false;
      dragStartX = clientX;
      dragStartY = clientY;
      dragStartPos = currentPos;
      lastX = clientX;
      lastTime = performance.now();
      dragVelX = 0;
      velocity = 0;
    }

    function moveDrag(clientX, clientY) {
      if (!isDragging) return false;
      var dx = clientX - dragStartX;
      var dy = clientY - dragStartY;

      if (!gestureLock) {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return false;
        gestureLock = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
        if (gestureLock === "x") stage.classList.add("is-dragging");
      }
      if (gestureLock === "y") return false;

      if (Math.abs(dx) > 7) wasDrag = true;

      var now = performance.now();
      var dt = Math.max(8, now - lastTime);
      dragVelX = (clientX - lastX) / dt;
      lastX = clientX;
      lastTime = now;

      var dragScale = Math.max(150, cardSize * 0.68);
      var raw = dragStartPos - dx / dragScale;
      var maxIdx = Math.max(0, activeItems.length - 1);
      // Rubber-band edge resistance beyond 0 or maxIdx
      if (raw < 0) raw = raw * 0.28;
      else if (raw > maxIdx) raw = maxIdx + (raw - maxIdx) * 0.28;

      targetPos = raw;
      ensureLoop();
      return true;
    }

    function endDrag() {
      if (!isDragging) return;
      isDragging = false;
      stage.classList.remove("is-dragging");
      if (gestureLock === "x") {
        // Momentum flick projection + snap to nearest cover
        var flick = -dragVelX * 0.62;
        var projected = targetPos + Math.max(-1.6, Math.min(1.6, flick));
        targetPos = clampIndex(Math.round(projected));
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
      if (!isDragging || (pointerId !== null && e.pointerId !== pointerId)) return;
      var consumed = moveDrag(e.clientX, e.clientY);
      if (consumed && e.cancelable) e.preventDefault();
    }, { passive: false });

    window.addEventListener("pointerup", function (e) {
      if (pointerId !== null && e.pointerId !== pointerId) return;
      pointerId = null;
      endDrag();
    });
    window.addEventListener("pointercancel", function () {
      pointerId = null;
      endDrag();
    });

    /* ---- Horizontal Trackpad & Shift+Wheel Control ---- */
    var wheelSnapTimer = null;
    stage.addEventListener("wheel", function (e) {
      var horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2;
      var shifted = e.shiftKey && Math.abs(e.deltaY) > 2;
      if (!horizontal && !shifted) return;

      e.preventDefault();
      var delta = horizontal ? e.deltaX : e.deltaY;
      var maxIdx = Math.max(0, activeItems.length - 1);
      targetPos = Math.max(-0.25, Math.min(maxIdx + 0.25, targetPos + delta / 260));
      ensureLoop();

      clearTimeout(wheelSnapTimer);
      wheelSnapTimer = setTimeout(function () {
        targetPos = clampIndex(Math.round(targetPos));
        ensureLoop();
      }, 130);
    }, { passive: false });

    /* ---- Keyboard & Arrow Controls ---- */
    if (prevBtn) prevBtn.addEventListener("click", function () { goTo(Math.round(targetPos) - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { goTo(Math.round(targetPos) + 1); });

    document.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target && e.target.isContentEditable)) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goTo(Math.round(targetPos) - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goTo(Math.round(targetPos) + 1);
      } else if (e.key === "Enter" && document.activeElement === stage) {
        var cur = activeItems[clampIndex(Math.round(targetPos))];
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

    /* ---- Resize & Theme Reflection Sync ---- */
    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        measure();
        renderFrame(currentPos);
      }, 120);
    });

    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () { renderFrame(currentPos); });
    });

    measure();
    mountDeck(GALLERY_ITEMS, 4); // Start centered on NO.05 HashMap for symmetrical 4+1+4 wings
  })();

  /* ==========================================================
   * 4. Monospace Spec Log Typewriter (#binft)
   * ========================================================== */
  (function initTypewriter() {
    var el = document.getElementById("binft");
    if (!el) return;
    var phrases = (el.getAttribute("data-phrases") || "").split("|").filter(Boolean);
    if (!phrases.length || reduceMotion) return;

    var pIdx = 0;
    var cIdx = 0;
    var deleting = false;

    function step() {
      if (document.hidden) {
        setTimeout(step, 500);
        return;
      }
      var full = phrases[pIdx];
      if (!deleting) {
        cIdx++;
        el.textContent = full.slice(0, cIdx);
        if (cIdx >= full.length) {
          deleting = true;
          setTimeout(step, 2600);
          return;
        }
        setTimeout(step, 62);
      } else {
        cIdx--;
        el.textContent = full.slice(0, cIdx);
        if (cIdx <= 0) {
          deleting = false;
          pIdx = (pIdx + 1) % phrases.length;
          setTimeout(step, 420);
          return;
        }
        setTimeout(step, 32);
      }
    }
    el.textContent = "";
    setTimeout(step, 500);
  })();

  /* ==========================================================
   * 5. Scroll Reveal, Skill Gauge Fill & Navbar Scroll-Spy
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

    // Skill precision bar fill animation when #skills enters viewport
    var skillSection = document.getElementById("skills");
    if (skillSection && !reduceMotion && "IntersectionObserver" in window) {
      var bars = skillSection.querySelectorAll(".progress-fill[data-width]");
      bars.forEach(function (b) { b.style.width = "0%"; });
      var sio = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) {
          bars.forEach(function (b) {
            b.style.width = b.getAttribute("data-width") || "0%";
          });
          sio.disconnect();
        }
      }, { threshold: 0.15 });
      sio.observe(skillSection);
    }

    // Navbar scroll-spy for homepage section anchors
    var navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
    if (navLinks.length) {
      var targets = navLinks.map(function (a) {
        var id = a.getAttribute("href").slice(1);
        return { link: a, el: document.getElementById(id), id: id };
      }).filter(function (t) { return !!t.el; });

      function updateSpy() {
        var y = window.scrollY + 140;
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
    if (document.querySelector(".post-content")) {
      var bar = document.createElement("div");
      bar.className = "reading-progress";
      bar.setAttribute("aria-hidden", "true");
      document.body.appendChild(bar);

      var updateBar = function () {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
        bar.style.width = pct.toFixed(1) + "%";
      };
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
    }
  })();

  /* ==========================================================
   * 7. Precision Back-to-Top Dial
   * ========================================================== */
  (function initBackToTop() {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "back-to-top";
    btn.setAttribute("aria-label", "返回顶部");
    btn.innerHTML = '<span>↑</span><span class="btt-pct">0%</span>';
    var pctEl = btn.querySelector(".btt-pct");
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
    document.body.appendChild(btn);

    function syncScroll() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(100, Math.round((window.scrollY / max) * 100)) : 0;
      pctEl.textContent = pct + "%";
      btn.classList.toggle("is-visible", window.scrollY > 360);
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
      '<div class="comments-box">' +
        '<div class="comments-head">' +
          '<h2>' + (isPost ? "评论讨论" : "全站留言板") + '</h2>' +
          '<span class="comments-hint">POWERED BY GITHUB DISCUSSIONS · GISCUS</span>' +
        '</div>' +
        '<div class="giscus-mount"></div>' +
      '</div>';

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
