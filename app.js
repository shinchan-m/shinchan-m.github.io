/**
 * MJC no Gakushuu Note — v3.5 Floating Architectural Minimalism
 * Zero-Gravity C∞ 3D Cover Flow · Direct Wheel Flywheel · Magnetic Parallax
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
   * 1. Theme Controller (Carbon Noir default / Gallery Stone)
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
    if (meta) meta.setAttribute("content", dark ? "#08080A" : "#F9F9F8");
    document.querySelectorAll("[data-theme-label]").forEach(function (el) {
      el.textContent = dark ? "NOIR" : "STONE";
    });
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.setAttribute("title", dark ? "当前：曜石深黑（点击切换画廊石白）" : "当前：画廊石白（点击切换曜石深黑）");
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
   * 2. Curated Museum-Edition 1:1 Gallery Dataset
   *    Set `cover: "assets/..."` on any entry to show a 1:1 photo
   *    with `object-fit: cover`; empty `cover` renders the bespoke
   *    monolithic mineral-obsidian art sleeve automatically.
   * ========================================================== */
  var GALLERY_ITEMS = [
    {
      id: "mai-sui-yu-yang",
      no: "01",
      year: "2026.11",
      title: "麦穗与羊",
      shortTitle: "麦穗与羊",
      subtitle: "FICTION · 109 PAGES",
      category: "青春文学",
      cats: ["青春文学"],
      date: "2026.11.18",
      cover: "",
      url: "posts/mai-sui-yu-yang.html",
      cta: "阅读全文 →",
      artA: "#221e19",
      artB: "#0d0c0a",
      artHi: "rgba(212, 191, 152, 0.16)",
      stroke: "#d4c2a3",
      glow: "#b8a382",
      motif: "wheat",
      summary: "一段关于杨沫与宋穗的青春故事，从九年级的同桌开始。含 109 页网页精排阅读版与原版 PDF。"
    },
    {
      id: "copilot-personal-agent-research",
      no: "02",
      year: "2026.11",
      title: "个人版 Microsoft Copilot 的编程 Agent 接入研究",
      shortTitle: "Copilot Agent 研究",
      subtitle: "OFFLINE EXPERIMENTS · 04",
      category: "AI Agent",
      cats: ["AI Agent"],
      date: "2026.11.11",
      cover: "",
      url: "posts/copilot-personal-agent-research.html",
      cta: "阅读全文 →",
      artA: "#161c26",
      artB: "#0a0c10",
      artHi: "rgba(130, 168, 224, 0.16)",
      stroke: "#98b8e8",
      glow: "#6a8ec4",
      motif: "protocol",
      summary: "用四组离线实验区分消费者 Copilot 的普通聊天兼容、模型标签与真正的工具调用。附固定提交与可复现脚本。"
    },
    {
      id: "deepseek-qq-astrbot-napcat-guide",
      no: "03",
      year: "2026.10",
      title: "AstrBot + NapCat + DeepSeek 通用 QQ 机器人接入教程",
      shortTitle: "QQ 机器人手册",
      subtitle: "ONEBOT · 27 CHAPTERS",
      category: "AI Agent",
      cats: ["AI Agent", "踩坑实录"],
      date: "2026.10.28",
      cover: "",
      url: "posts/deepseek-qq-astrbot-napcat-guide.html",
      cta: "阅读全文 →",
      artA: "#1c1826",
      artB: "#0b0a10",
      artHi: "rgba(164, 146, 214, 0.16)",
      stroke: "#b8a8e2",
      glow: "#8b7ab8",
      motif: "nodes",
      summary: "按 27 个章节完整拆解 NapCat 登录、OneBot 连接、DeepSeek 模型、长期记忆、语音与故障排查。"
    },
    {
      id: "windows-docker-linux-mysql",
      no: "04",
      year: "2026.10",
      title: "在 Windows 上用 Docker 跑 Linux 版 MySQL 的完整过程",
      shortTitle: "Docker · Linux MySQL",
      subtitle: "WSL2 · MYSQL 8.0.26",
      category: "踩坑实录",
      cats: ["踩坑实录"],
      date: "2026.10.10",
      cover: "",
      url: "posts/windows-docker-linux-mysql.html",
      cta: "阅读全文 →",
      artA: "#142024",
      artB: "#090d0f",
      artHi: "rgba(114, 184, 198, 0.16)",
      stroke: "#8ec8d4",
      glow: "#5a9aa8",
      motif: "container",
      summary: "不用虚拟机，通过 WSL2 + Docker Desktop 在 Windows 里部署 Linux MySQL 8.0.26，数据放 D 盘并开机自启。"
    },
    {
      id: "hashmap-source-analysis",
      no: "05",
      year: "2026.07",
      title: "HashMap 源码深度解析：从 put 到 resize",
      shortTitle: "HashMap 源码解析",
      subtitle: "JDK 1.8 · PUT TO RESIZE",
      category: "Java核心",
      cats: ["Java核心"],
      date: "2026.07.01",
      cover: "",
      url: "posts/hashmap-source-analysis.html",
      cta: "阅读全文 →",
      artA: "#1e1d1a",
      artB: "#0c0c0d",
      artHi: "rgba(212, 197, 169, 0.17)",
      stroke: "#d4c5a9",
      glow: "#a89b82",
      motif: "hashmap",
      summary: "逐行分析扰动函数、哈希冲突、红黑树转换阈值与 JDK 1.8 位运算扩容——不背八股，真正看懂源码。"
    },
    {
      id: "ai-agent-differentiation",
      no: "06",
      year: "2026.06",
      title: "AI Agent + Java：大二生的差异化竞争策略",
      shortTitle: "AI Agent + Java",
      subtitle: "SPRING BOOT · LANGCHAIN4J",
      category: "AI Agent",
      cats: ["AI Agent", "Java核心"],
      date: "2026.06.25",
      cover: "",
      url: "posts/ai-agent-differentiation.html",
      cta: "阅读全文 →",
      artA: "#14201c",
      artB: "#090d0c",
      artHi: "rgba(116, 178, 152, 0.16)",
      stroke: "#8cc4ac",
      glow: "#5a927a",
      motif: "agent",
      summary: "95% 的候选人简历上没有 AI 项目。用 Spring Boot + LangChain4j + DeepSeek 打造完整 Agent 系统。"
    },
    {
      id: "job-market-2026-truth",
      no: "07",
      year: "2026.06",
      title: "2026 就业市场真相：Java 没死，但 CRUD 的窗口已经关闭",
      shortTitle: "2026 就业真相",
      subtitle: "TELEMETRY · 42,000 ROLES",
      category: "就业真相",
      cats: ["就业真相"],
      date: "2026.06.24",
      cover: "",
      url: "posts/job-market-2026-truth.html",
      cta: "阅读全文 →",
      artA: "#231918",
      artB: "#0e0a0a",
      artHi: "rgba(206, 142, 126, 0.16)",
      stroke: "#d8a496",
      glow: "#a87062",
      motif: "telemetry",
      summary: "全国 Java 岗 ~42,000，初级岗竞争比 1:35+，阿里系超 80% 要求 AI 技能。用真实数据拆解破局路线。"
    },
    {
      id: "java-roadmap-14-weeks",
      no: "08",
      year: "2026.06",
      title: "Java 后端实习路线：从 0 到 Offer 的 14 周冲刺计划",
      shortTitle: "14 周到 Offer",
      subtitle: "SPRINT ARCHITECTURE · 14W",
      category: "Java核心",
      cats: ["Java核心", "就业真相"],
      date: "2026.06.23",
      cover: "",
      url: "posts/java-roadmap-14-weeks.html",
      cta: "阅读全文 →",
      artA: "#171924",
      artB: "#0a0b10",
      artHi: "rgba(146, 156, 212, 0.16)",
      stroke: "#a8b2e2",
      glow: "#727cb4",
      motif: "compass",
      summary: "面向 2027 年第一份日常实习，逐天拆解 14 周核心模块——从 Java 源码基础到 AI Agent 工程部署。"
    },
    {
      id: "bookstore-3d",
      no: "09",
      year: "LIVE 3D",
      title: "樱花书店 · 走进我的 3D 书架",
      shortTitle: "樱花 3D 书店",
      subtitle: "WEBGL SPACE · RSS SYNC",
      category: "青春文学",
      cats: ["AI Agent", "青春文学"],
      date: "LIVE · 3D",
      cover: "",
      url: "book/index.html",
      cta: "走进 3D 书店 →",
      artA: "#22191e",
      artB: "#0d0a0c",
      artHi: "rgba(208, 162, 174, 0.16)",
      stroke: "#d6adb8",
      glow: "#a47a86",
      motif: "hallway",
      summary: "一间会下雨、有天光的 3D 书店，博客文章实时同步为架上的书。走进去，抽一本，翻开来读。"
    }
  ];

  /* Minimal sculptural geometric art (ECM Records / Dieter Rams gallery aesthetic) */
  function motifSvg(key, accent) {
    var a = accent || "#d4c5a9";
    var w = "rgba(255,255,255,0.48)";
    var f = "rgba(255,255,255,0.12)";
    switch (key) {
      case "wheat":
        return '<svg viewBox="0 0 180 150" fill="none">' +
          '<circle cx="90" cy="75" r="52" stroke="' + f + '" stroke-width="0.9"/>' +
          '<path d="M90 124 V26" stroke="' + w + '" stroke-width="1"/>' +
          '<path d="M90 96 C70 88 64 74 70 62 C80 69 87 80 90 96Z" stroke="' + a + '" stroke-width="1"/>' +
          '<path d="M90 74 C110 66 116 52 110 40 C100 47 93 58 90 74Z" stroke="' + a + '" stroke-width="1"/>' +
          '<circle cx="90" cy="26" r="2.2" fill="' + a + '"/>' +
          '</svg>';
      case "protocol":
        return '<svg viewBox="0 0 180 150" fill="none">' +
          '<circle cx="90" cy="75" r="46" stroke="' + f + '" stroke-width="0.9"/>' +
          '<rect x="52" y="37" width="76" height="76" stroke="' + w + '" stroke-width="0.9"/>' +
          '<rect x="66" y="51" width="48" height="48" transform="rotate(45 90 75)" stroke="' + a + '" stroke-width="1"/>' +
          '<circle cx="90" cy="75" r="3" fill="' + a + '"/>' +
          '</svg>';
      case "nodes":
        return '<svg viewBox="0 0 180 150" fill="none">' +
          '<circle cx="90" cy="75" r="54" stroke="' + f + '" stroke-width="0.9"/>' +
          '<circle cx="90" cy="75" r="34" stroke="' + w + '" stroke-width="0.9"/>' +
          '<circle cx="90" cy="75" r="14" stroke="' + a + '" stroke-width="1.1"/>' +
          '<circle cx="90" cy="21" r="2.2" fill="' + a + '"/>' +
          '<circle cx="124" cy="75" r="2.2" fill="' + w + '"/>' +
          '<circle cx="56" cy="75" r="2.2" fill="' + a + '"/>' +
          '</svg>';
      case "container":
        return '<svg viewBox="0 0 180 150" fill="none">' +
          '<polygon points="90,22 140,49 140,101 90,128 40,101 40,49" stroke="' + w + '" stroke-width="1"/>' +
          '<polyline points="40,49 90,76 140,49" stroke="' + a + '" stroke-width="1"/>' +
          '<line x1="90" y1="76" x2="90" y2="128" stroke="' + a + '" stroke-width="1"/>' +
          '<polygon points="90,42 118,57 90,72 62,57" stroke="' + f + '" stroke-width="0.9"/>' +
          '</svg>';
      case "hashmap":
        return '<svg viewBox="0 0 180 150" fill="none">' +
          '<line x1="34" y1="30" x2="34" y2="120" stroke="' + w + '" stroke-width="1"/>' +
          '<line x1="34" y1="54" x2="78" y2="54" stroke="' + a + '" stroke-width="1"/>' +
          '<path d="M78 54 L114 34 M78 54 L114 74 M114 34 L146 24 M114 34 L146 46 M114 74 L146 64 M114 74 L146 88" stroke="' + a + '" stroke-width="0.95"/>' +
          '<line x1="34" y1="98" x2="126" y2="98" stroke="' + f + '" stroke-width="0.9" stroke-dasharray="3 4"/>' +
          '<circle cx="34" cy="54" r="3" fill="' + a + '"/>' +
          '<circle cx="78" cy="54" r="3" fill="' + a + '"/>' +
          '<circle cx="114" cy="34" r="2.6" fill="#0d0d10" stroke="' + w + '" stroke-width="1.1"/>' +
          '<circle cx="114" cy="74" r="2.6" fill="' + a + '"/>' +
          '<circle cx="146" cy="24" r="2" fill="' + w + '"/>' +
          '<circle cx="146" cy="46" r="2" fill="' + a + '"/>' +
          '<circle cx="146" cy="64" r="2" fill="' + w + '"/>' +
          '<circle cx="146" cy="88" r="2" fill="' + a + '"/>' +
          '</svg>';
      case "agent":
        return '<svg viewBox="0 0 180 150" fill="none">' +
          '<circle cx="74" cy="75" r="38" stroke="' + w + '" stroke-width="0.95"/>' +
          '<circle cx="106" cy="75" r="38" stroke="' + a + '" stroke-width="1"/>' +
          '<circle cx="90" cy="75" r="3" fill="' + a + '"/>' +
          '</svg>';
      case "telemetry":
        return '<svg viewBox="0 0 180 150" fill="none">' +
          '<line x1="26" y1="112" x2="154" y2="112" stroke="' + f + '" stroke-width="0.9"/>' +
          '<path d="M28 102 C64 98 94 76 150 32" stroke="' + a + '" stroke-width="1.2"/>' +
          '<path d="M28 66 C74 74 112 88 150 100" stroke="' + w + '" stroke-width="0.9" stroke-dasharray="3 4"/>' +
          '<circle cx="150" cy="32" r="2.8" fill="' + a + '"/>' +
          '</svg>';
      case "compass":
        return '<svg viewBox="0 0 180 150" fill="none">' +
          '<circle cx="90" cy="75" r="50" stroke="' + f + '" stroke-width="0.9"/>' +
          '<circle cx="90" cy="75" r="30" stroke="' + w + '" stroke-width="0.85"/>' +
          '<line x1="90" y1="18" x2="90" y2="132" stroke="' + a + '" stroke-width="0.95"/>' +
          '<line x1="33" y1="75" x2="147" y2="75" stroke="' + f + '" stroke-width="0.85"/>' +
          '<circle cx="90" cy="75" r="3" fill="' + a + '"/>' +
          '</svg>';
      default: /* hallway */
        return '<svg viewBox="0 0 180 150" fill="none">' +
          '<rect x="26" y="24" width="128" height="102" stroke="' + w + '" stroke-width="0.9"/>' +
          '<rect x="52" y="42" width="76" height="66" stroke="' + a + '" stroke-width="1"/>' +
          '<rect x="74" y="58" width="32" height="34" stroke="' + f + '" stroke-width="0.9"/>' +
          '<line x1="26" y1="24" x2="74" y2="58" stroke="' + f + '" stroke-width="0.8"/>' +
          '<line x1="154" y1="24" x2="106" y2="58" stroke="' + f + '" stroke-width="0.8"/>' +
          '<line x1="26" y1="126" x2="74" y2="92" stroke="' + f + '" stroke-width="0.8"/>' +
          '<line x1="154" y1="126" x2="106" y2="92" stroke="' + f + '" stroke-width="0.8"/>' +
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
      '<div class="sleeve-art" style="--art-a:' + item.artA + ';--art-b:' + item.artB + ';--art-hi:' + item.artHi + '">' +
        '<div class="sleeve-head">' +
          '<span>' + escapeHtml(item.no) + '</span>' +
          '<span>' + escapeHtml(item.year) + '</span>' +
        '</div>' +
        '<div class="sleeve-art-center">' + motifSvg(item.motif, item.stroke) + '</div>' +
        '<div class="sleeve-foot">' +
          '<div class="sleeve-title">' + escapeHtml(item.shortTitle) + '</div>' +
          '<div class="sleeve-sub">' + escapeHtml(item.subtitle) + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ==========================================================
   * 3. Zero-Gravity C∞ 3D Cover Flow & Direct Wheel Flywheel
   * ========================================================== */
  (function initCoverFlow() {
    var galleryBand = document.getElementById("home");
    var stage = document.getElementById("cf-stage");
    var stageWrap = document.getElementById("cf-stage-wrap");
    var track = document.getElementById("cf-track");
    var glowEl = document.getElementById("cf-ambient-glow");
    var metaInner = document.getElementById("cf-meta-inner");
    var metaKicker = document.getElementById("cf-meta-kicker");
    var metaTitle = document.getElementById("cf-meta-title");
    var metaDesc = document.getElementById("cf-meta-desc");
    var readBtn = document.getElementById("cf-read-btn");
    var scrubber = document.getElementById("cf-scrubber");
    var floorPool = document.getElementById("cf-floor-pool");
    if (!stage || !track) return;

    var activeItems = GALLERY_ITEMS.slice();
    var nodes = [];
    var currentPos = 4;     // Continuous C∞ camera position
    var targetPos = 4;      // Target position (float during drag/wheel, integer on snap)
    var velocity = 0;       // Units: covers / second
    var activeIndex = -1;
    var swapTimer = null;

    var cardSize = 344;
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
      cardSize = isFinite(parsed) && parsed > 100 ? parsed : 320;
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
          '<div class="cf-levitate-shadow" aria-hidden="true"></div>' +
          '<div class="cf-face-front">' +
            frontContent +
            '<div class="cf-specular" aria-hidden="true"></div>' +
            '<div class="cf-shade" aria-hidden="true"></div>' +
          '</div>' +
          '<div class="cf-face-back" aria-hidden="true"></div>' +
          '<div class="cf-edge cf-edge-left" aria-hidden="true"><span class="cf-spine-mark"></span></div>' +
          '<div class="cf-edge cf-edge-right" aria-hidden="true"><span class="cf-spine-mark"></span></div>' +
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

      var node = {
        el: el,
        item: item,
        index: idx,
        shade: el.querySelector(".cf-shade"),
        front: el.querySelector(".cf-face-front"),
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
        var nearest = clampIndex(Math.round(targetPos));
        if (idx === nearest && Math.abs(currentPos - idx) < 0.32) {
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

      if (glowEl) {
        glowEl.style.setProperty("--cf-glow", item.glow);
      }
      if (floorPool) {
        floorPool.style.setProperty("--cf-glow", item.glow);
      }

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
          readBtn.textContent = item.cta;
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

    /* Smooth C∞ analytic rendering + zero-gravity floating buoyancy */
    function renderFrame(pos, nowMs) {
      var narrow = stageW < 680;
      var stackStep = cardSize * (narrow ? 0.23 : 0.31);
      var centerBoost = cardSize * (narrow ? 0.46 : 0.61);
      var maxAngle = narrow ? 44 : 48;
      var activeZ = narrow ? 54 : 94;
      var nearest = clampIndex(Math.round(pos));
      var tSec = nowMs * 0.001;
      var isLight = currentTheme() === "light";

      // Aerodynamic banking & buoyant lift proportional to glide speed
      var bankRotY = clamp(velocity * 3.1, -10.0, 10.0);
      var bankLift = Math.min(Math.abs(velocity) * 3.2, 11);

      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var d = i - pos;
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

        // 1. Smooth C∞ horizontal spacing (wide clean crossover gap at |d|=0.5, zero 3D clipping)
        var x = d * stackStep + Math.tanh(d * 1.22) * centerBoost;

        // 2. Smooth C∞ Y rotation + aerodynamic glide banking + magnetic cursor parallax
        var rotY = -maxAngle * Math.tanh(d * 0.96) + bankRotY * (0.4 + 0.6 * gaussActive);
        var rotX = 0;
        var rotZ = 0;
        var floatY = -7.0 * gaussActive; // Active piece gently hovers slightly higher above wings

        // 3. Zero-gravity floating harmonic breath + magnetic cursor parallax
        if (!reduceMotion) {
          var phase = tSec * 1.12 + i * 0.94;
          floatY += Math.sin(phase) * (4.0 + gaussActive * 5.8) - bankLift * (0.35 + 0.65 * gaussActive);
          rotX = Math.cos(phase * 0.84) * (0.8 + gaussActive * 1.0) - ptrY * 5.4 * gaussActive;
          rotZ = Math.sin(phase * 0.60) * (0.28 + gaussActive * 0.38);
          rotY += ptrX * 6.4 * gaussActive;
        }

        // 4. Smooth Z levitation bloom & scale (zero plane intersection during glide)
        var z = activeZ * Math.exp(-d * d * 1.08) - (1 - Math.exp(-d * d * 0.65)) * 134 - absD * 42;
        var scale = 0.76 + 0.31 * gaussWide;

        // 5. Soft depth dimming scrim
        var shadeAlpha = clamp((1 - gaussWide) * 0.42 + Math.max(0, absD - 1.2) * 0.08, 0, 0.56);
        var zIdx = Math.round(100 - absD * 12);

        n.el.style.transform =
          "translate3d(" + x.toFixed(2) + "px, " + floatY.toFixed(2) + "px, " + z.toFixed(2) + "px) " +
          "rotateY(" + rotY.toFixed(2) + "deg) " +
          "rotateX(" + rotX.toFixed(2) + "deg) " +
          "rotateZ(" + rotZ.toFixed(2) + "deg) " +
          "scale(" + scale.toFixed(4) + ")";
        n.el.style.zIndex = String(zIdx);
        n.el.classList.toggle("is-active", i === nearest && absD < 0.34);

        if (n.shade) {
          n.shade.style.opacity = shadeAlpha.toFixed(3);
        }

        // Detached grounded shadow scales inversely with floatY -> authentic floating weightlessness!
        if (n.shadow) {
          var sScale = 1 - floatY * 0.015;
          var sAlpha = clamp((0.46 + 0.54 * gaussActive) * (1 - floatY * 0.018), 0.18, 0.96);
          n.shadow.style.transform =
            "translate3d(0px, " + (-floatY * 0.92).toFixed(2) + "px, 0px) rotateX(82deg) scale(" + sScale.toFixed(3) + ")";
          n.shadow.style.opacity = sAlpha.toFixed(3);
        }

        // Moving satin glass specular highlight on active card
        if (n.specular && gaussActive > 0.25) {
          var mx = (50 + ptrX * 34).toFixed(1) + "%";
          var my = (36 + ptrY * 30).toFixed(1) + "%";
          n.specular.style.setProperty("--mx", mx);
          n.specular.style.setProperty("--my", my);
        }

        // Solid albums for |d| <= 4.1 (zero gray translucency on light stone bg!)
        var edgeFade = absD > 4.15 ? Math.max(0, 1 - (absD - 4.15) / 0.45) : 1;
        if (n.front) n.front.style.opacity = edgeFade.toFixed(3);
        if (n.refl) {
          var baseRefl = isLight ? 0.14 : 0.25;
          n.refl.style.opacity = (edgeFade * baseRefl * (0.55 + 0.45 * gaussActive)).toFixed(3);
        }
        for (var e = 0; e < n.edges.length; e++) {
          n.edges[e].style.opacity = edgeFade.toFixed(3);
        }
      }

      syncMeta(nearest, false);
    }

    /* Frame-delta normalized silky fluid spring loop */
    function tick(now) {
      rafId = null;
      if (document.hidden || !inViewport) return;

      var dt = Math.min(0.032, Math.max(0.004, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      // Damped cursor parallax tracking
      var ptrLerp = 1 - Math.exp(-dt * 6.0);
      ptrX += (ptrTargetX - ptrX) * ptrLerp;
      ptrY += (ptrTargetY - ptrY) * ptrLerp;

      if (isDragging) {
        var prev = currentPos;
        var dragLerp = 1 - Math.exp(-dt * 20);
        currentPos += (targetPos - currentPos) * dragLerp;
        velocity = (currentPos - prev) / dt;
      } else {
        // Silky dreamy critically-damped floating spring (identical at 60/120/240Hz!)
        var stiffness = 34;
        var damping = 11.4;
        var accel = (targetPos - currentPos) * stiffness - velocity * damping;
        velocity += accel * dt;
        currentPos += velocity * dt;

        if (Math.abs(targetPos - currentPos) < 0.0008 && Math.abs(velocity) < 0.004) {
          currentPos = targetPos;
          velocity = 0;
        }
      }

      renderFrame(currentPos, now);

      // Keep running gently for zero-gravity floating breath while visible in viewport
      if (!reduceMotion) {
        rafId = requestAnimationFrame(tick);
      } else if (Math.abs(targetPos - currentPos) > 0.001 || Math.abs(velocity) > 0.005) {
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
      var diff = next - targetPos;
      targetPos = next;
      // Subtle floating impulse for responsive launch
      if (!reduceMotion && Math.abs(diff) > 0.01) {
        velocity += clamp(diff * 1.4, -3.2, 3.2);
      }
      if (reduceMotion) {
        currentPos = targetPos;
        velocity = 0;
        renderFrame(currentPos, performance.now());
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
      renderFrame(currentPos, performance.now());
      syncMeta(initIdx, true);
      ensureLoop();
    }

    /* ---- Magnetic Cursor Parallax inside Gallery ---- */
    if (!isTouch && !reduceMotion && stageWrap) {
      stageWrap.addEventListener("pointermove", function (e) {
        if (isDragging) return;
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
    var isDragging = false;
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
      isDragging = true;
      gestureLock = null;
      wasDrag = false;
      dragStartX = clientX;
      dragStartY = clientY;
      dragStartPos = currentPos;
      lastX = clientX;
      lastTime = performance.now();
      dragVelX = 0;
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

      var dragScale = Math.max(155, cardSize * 0.66);
      var raw = dragStartPos - dx / dragScale;
      var maxIdx = Math.max(0, activeItems.length - 1);
      if (raw < 0) raw = raw * 0.25;
      else if (raw > maxIdx) raw = maxIdx + (raw - maxIdx) * 0.25;

      targetPos = raw;
      ensureLoop();
      return true;
    }

    function endDrag() {
      if (!isDragging) return;
      isDragging = false;
      stage.classList.remove("is-dragging");
      if (gestureLock === "x") {
        var flick = -dragVelX * 0.82;
        var projected = targetPos + clamp(flick, -2.0, 2.0);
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

    /* ---- Direct Mouse-Wheel & Trackpad Flywheel over Gallery Zone ----
       Hover anywhere on the Cover Flow stage or metadata and spin your
       mouse wheel (vertical OR horizontal) to glide seamlessly!
       At index 0 (scrolling up) or last index (extra scroll down),
       it gracefully releases to normal page scroll so you never feel trapped. */
    var wheelSnapTimer = null;
    var wheelBoundaryAccum = 0;
    var wheelResetTimer = null;
    var wheelZone = stageWrap || stage;

    function onGalleryWheel(e) {
      var maxIdx = Math.max(0, activeItems.length - 1);
      if (maxIdx === 0) return;

      var useX = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      var raw = useX ? e.deltaX : e.deltaY;
      if (Math.abs(raw) < 1.5) return;

      // Normalize line/page wheel units
      if (e.deltaMode === 1) raw *= 36;
      else if (e.deltaMode === 2) raw *= 320;

      // Only capture vertical wheel when user is parked at the top gallery view:
      // if scrolling UP while scrollY > 4, always let the page finish returning to top first!
      if (!useX) {
        if (window.scrollY > 4 && raw < 0) return;
        if (window.scrollY > 80) return;
      }

      // Smart boundary release for vertical wheel so user can scroll page naturally past gallery
      if (!useX) {
        var atStart = Math.round(targetPos) <= 0 && currentPos <= 0.12 && raw < 0;
        var atEnd = Math.round(targetPos) >= maxIdx && currentPos >= maxIdx - 0.12 && raw > 0;
        if (atStart) {
          return; // Already at top of page
        }
        if (atEnd) {
          wheelBoundaryAccum += raw;
          clearTimeout(wheelResetTimer);
          wheelResetTimer = setTimeout(function () { wheelBoundaryAccum = 0; }, 520);
          if (wheelBoundaryAccum > 180) {
            return; // Graceful release to vertical page scroll below gallery!
          }
          e.preventDefault();
          return;
        }
      }

      wheelBoundaryAccum = 0;
      e.preventDefault();

      var isNotchedMouse = Math.abs(raw) >= 65;
      if (isNotchedMouse) {
        // Desktop mouse wheel notch: crisp fluid single-step chaining (spin 3 clicks -> glide 3 covers!)
        var dir = raw > 0 ? 1 : -1;
        var baseTarget = Math.round(targetPos);
        var nextTarget = clampIndex(baseTarget + dir);
        if (nextTarget !== targetPos) {
          targetPos = nextTarget;
          velocity += dir * 2.5;
        }
      } else {
        // Smooth laptop trackpad gesture: continuous proportional glide + soft snap on release
        targetPos = clamp(targetPos + raw / 200, -0.18, maxIdx + 0.18);
      }

      ensureLoop();
      clearTimeout(wheelSnapTimer);
      wheelSnapTimer = setTimeout(function () {
        targetPos = clampIndex(Math.round(targetPos));
        ensureLoop();
      }, 150);
    }

    (galleryBand || wheelZone).addEventListener("wheel", onGalleryWheel, { passive: false });

    /* ---- Keyboard Navigation ---- */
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

    /* ---- Borderless Category Filters ---- */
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

    /* ---- Visibility / Viewport Power Optimization ---- */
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
        renderFrame(currentPos, performance.now());
      }, 120);
    });

    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        renderFrame(currentPos, performance.now());
      });
    });

    // Expose read-only diagnostics for automated physics verification
    window.__cfState = function () {
      return {
        pos: Number(currentPos.toFixed(4)),
        target: Number(targetPos.toFixed(4)),
        vel: Number(velocity.toFixed(4)),
        active: activeIndex,
        count: activeItems.length
      };
    };

    measure();
    mountDeck(GALLERY_ITEMS, 4); // Start symmetrically centered on NO.05 HashMap
  })();

  /* ==========================================================
   * 4. Quiet Monospace Log Typewriter (#binft)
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
      if (document.hidden) { setTimeout(step, 500); return; }
      var full = phrases[pIdx];
      if (!deleting) {
        cIdx++;
        el.textContent = full.slice(0, cIdx);
        if (cIdx >= full.length) {
          deleting = true;
          setTimeout(step, 2800);
          return;
        }
        setTimeout(step, 64);
      } else {
        cIdx--;
        el.textContent = full.slice(0, cIdx);
        if (cIdx <= 0) {
          deleting = false;
          pIdx = (pIdx + 1) % phrases.length;
          setTimeout(step, 460);
          return;
        }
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
