(function () {
  "use strict";

  // Global bot registry & early parse/load error capture (loaded BEFORE bots/*.js)
  window.BOTS = window.BOTS || {};
  window.BOT_LOAD_ERRORS = window.BOT_LOAD_ERRORS || {};

  // 10 high-contrast tank skins designed for crisp readability on light-gray maze floor
  var ROSTER = [
    {
      id: "gpt_62_sol",
      name: "ChatGPT 6.2 Sol",
      shortName: "6.2 Sol",
      vendor: "OpenAI",
      file: "bots/bot_gpt_62_sol.js",
      color: "#0D9488",
      dark: "#115E59",
      light: "#5EEAD4",
      labelColor: "#0F766E"
    },
    {
      id: "gpt_62_astra",
      name: "ChatGPT 6.2 Astra",
      shortName: "6.2 Astra",
      vendor: "OpenAI",
      file: "bots/bot_gpt_62_astra.js",
      color: "#94A3B8",
      dark: "#475569",
      light: "#E2E8F0",
      labelColor: "#475569"
    },
    {
      id: "ds_v4_pro",
      name: "DeepSeek V4 Pro",
      shortName: "DS V4 Pro",
      vendor: "DeepSeek",
      file: "bots/bot_ds_v4_pro.js",
      color: "#2563EB",
      dark: "#1E3A8A",
      light: "#93C5FD",
      labelColor: "#1D4ED8"
    },
    {
      id: "ds_v41_flash",
      name: "DeepSeek V4.1 Flash",
      shortName: "DS V4.1f",
      vendor: "DeepSeek",
      file: "bots/bot_ds_v41_flash.js",
      color: "#0EA5E9",
      dark: "#0369A1",
      light: "#7DD3FC",
      labelColor: "#0369A1"
    },
    {
      id: "gemini_neon",
      name: "Gemini Neon",
      shortName: "Gem Neon",
      vendor: "Google",
      file: "bots/bot_gemini_neon.js",
      color: "#7C3AED",
      dark: "#4C1D95",
      light: "#C4B5FD",
      labelColor: "#6D28D9"
    },
    {
      id: "gemini_carbon",
      name: "Gemini Carbon",
      shortName: "Gem Carbon",
      vendor: "Google",
      file: "bots/bot_gemini_carbon.js",
      color: "#334155",
      dark: "#0F172A",
      light: "#94A3B8",
      labelColor: "#1E293B"
    },
    {
      id: "claude_fable_52",
      name: "Claude Fable 5.2",
      shortName: "Fable 5.2",
      vendor: "Anthropic",
      file: "bots/bot_claude_fable_52.js",
      color: "#16A34A",
      dark: "#14532D",
      light: "#86EFAC",
      labelColor: "#15803D"
    },
    {
      id: "claude_fable_5",
      name: "Claude Fable 5",
      shortName: "Fable 5",
      vendor: "Anthropic",
      file: "bots/bot_claude_fable_5.js",
      color: "#EA580C",
      dark: "#9A3412",
      light: "#FDBA74",
      labelColor: "#C2410C"
    },
    {
      id: "doubao_seed_pro",
      name: "Doubao Seed Pro",
      shortName: "Seed Pro",
      vendor: "字节豆包",
      file: "bots/bot_doubao_seed_pro.js",
      color: "#E11D48",
      dark: "#881337",
      light: "#FDA4AF",
      labelColor: "#BE123C"
    },
    {
      id: "doubao_seed_lite",
      name: "Doubao Seed Lite",
      shortName: "Seed Lite",
      vendor: "字节豆包",
      file: "bots/bot_doubao_seed_lite.js",
      color: "#CA8A04",
      dark: "#713F12",
      light: "#FDE047",
      labelColor: "#A16207"
    }
  ];

  // Optional human-controlled player slot (WASD + Space), kept outside ROSTER so 10-AI conformity gate stays untouched
  var HUMAN_PLAYER = {
    id: "human_player",
    name: "玩家 (WASD+空格)",
    shortName: "★ 玩家",
    vendor: "人类操控",
    file: "键盘操控 (WASD + Space)",
    isHuman: true,
    color: "#D946EF",
    dark: "#86198F",
    light: "#F5D0FE",
    labelColor: "#A21CAF"
  };

  // Capture parse/load errors in bots/*.js cleanly
  if (typeof window !== "undefined" && window.addEventListener) {
    window.addEventListener("error", function (ev) {
      var src = (ev && ev.filename) ? String(ev.filename).replace(/\\/g, "/") : "";
      for (var i = 0; i < ROSTER.length; i++) {
        var b = ROSTER[i];
        if (src.indexOf(b.file) !== -1 || src.indexOf("bot_" + b.id + ".js") !== -1) {
          window.BOT_LOAD_ERRORS[b.id] = {
            message: ev.message || "脚本加载/语法错误",
            line: ev.lineno || 0,
            col: ev.colno || 0,
            file: b.file
          };
          break;
        }
      }
    });
  }

  var CONSTANTS = {
    version: "v1.0",
    tickRate: 60,
    dt: 1 / 60,

    // Series & round timing
    defaultTotalGames: 50,
    roundTimeLimit: 45,
    dangerZoneStartTime: 30,
    victorySurviveSeconds: 2.5,
    betweenRoundPauseSeconds: 1.4,

    // Maze geometry (11x7 = 968x616 for 6..10 players; 7x5 = 616x440 for <=5 players)
    standardCols: 11,
    standardRows: 7,
    smallCols: 7,
    smallRows: 5,
    smallMazeMaxPlayers: 5,
    cellSize: 88,
    wallThickness: 6,
    wallHalf: 3,
    extraWallOpenRatio: 0.28,

    // Spawn fairness
    minSpawnBfsSteps: 3,
    minSpawnEuclidCells: 2.0,

    // Tank kinematics & collision
    tankRadius: 15,
    barrelLength: 21,
    forwardSpeed: 140,
    reverseSpeed: 98,
    turnSpeed: 3.5,
    maxBullets: 6,
    fireCooldown: 0.20,

    // Bullet physics (1.79x tank speed, 6.5s = 1625px range -> 10+ bounces)
    bulletRadius: 4,
    bulletSpeed: 250,
    bulletLifetime: 6.5,
    selfImmunityTime: 0.12,
    maxBouncesPerTick: 4,

    // Derived effective radii
    bulletWallEffRadius: 7,   // wallHalf(3) + bulletRadius(4)
    tankWallEffRadius: 18,    // wallHalf(3) + tankRadius(15)
    bulletTankHitRadius: 19,  // tankRadius(15) + bulletRadius(4)

    // Scoring (Option 2: High-drama aggressive + skill-rewarding)
    pointsWin: 5,
    pointsKill: 1,
    pointsRicochetBonus: 1,   // extra +1 for kills with bounces >= 2
    pointsSelfKillPenalty: -1,

    // Guardrails
    botLatencyWarnMs: 8.0,
    botLatencySpikeMs: 50.0,
    botLatencyConsecutiveLimit: 10,
    botThrottleStride: 4
  };

  window.TANK_CONFIG = {
    ROSTER: ROSTER,
    HUMAN_PLAYER: HUMAN_PLAYER,
    CONSTANTS: CONSTANTS,
    getBotMeta: function (id) {
      if (id === HUMAN_PLAYER.id) return HUMAN_PLAYER;
      for (var i = 0; i < ROSTER.length; i++) {
        if (ROSTER[i].id === id) return ROSTER[i];
      }
      return null;
    }
  };
})();
