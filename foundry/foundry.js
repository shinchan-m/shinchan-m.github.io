/**
 * MJC // CORE REFINERY 3D — Modern Petrochemical Heavy-Industrial Architecture Studio
 * Inspired by Sinopec Zhenhai Refining & Chemical Night Mega-Complex
 * Three.js r170 Local ES Module · Instanced PBR Metal · Volumetric Night Lighting
 */
import * as THREE from "./vendor/three.module.min.js";

const canvas = document.getElementById("refinery-canvas");
if (!canvas) throw new Error("Missing #refinery-canvas");

/* ==========================================================
 * 1. Unit Specifications (5 Clickable Industrial Backend Units)
 * ========================================================== */
const UNITS = {
  mcp: {
    id: "mcp",
    code: "UNIT 01 · MAIN FRACTIONATOR",
    short: "U01 MCP & AI Agent 主蒸馏塔",
    title: "MCP 协议与 AI Agent 催化裂化主塔",
    desc: "全厂最高 48m 不锈钢精馏主塔。对应 Spring Boot + LangChain4j Agent 调度中枢，负责多轮 ReAct 推理、JSON-RPC 2.0 工具分发、JSqlParser SQL 只读沙箱检验与 Token 预算熔断。",
    metrics: [
      { label: "MAX STEPS", val: "6 LOOPS" },
      { label: "TOOL TIMEOUT", val: "30s HARD" },
      { label: "SQL GUARD", val: "AST READONLY" },
      { label: "CACHE SAVING", val: "-68% TOKENS" }
    ],
    specs: [
      "标准 MCP JSON-RPC 2.0 协议帧（tools/list · tools/call）",
      "CompletableFuture 线程池隔离 + 8KB 工具输出防爆截断",
      "独立 MySQL 只读账号 + JSqlParser 防注入双层安全沙箱",
      "Prompt Caching 稳定前缀 + 全链路 Token 成本落库审计"
    ],
    url: "../posts/mcp-protocol-langchain4j-architecture.html",
    cta: "阅读 MCP & Agent 架构专著",
    focusPos: [-16, 18, -6],
    camPos: [16, 26, 26],
    accent: 0x6ce6ff,
    ringPos: [-16, 0.14, -6],
    ringRadius: 11.5
  },
  redis: {
    id: "redis",
    code: "UNIT 02 · THERMAL CRACKING FURNACES",
    short: "U02 Redis Lua 限流裂解炉阵",
    title: "Redis 高并发缓存与 Lua 滑动窗口裂解炉阵",
    desc: "由五座高温裂解炉与普鲁士蓝钢桁架组成的入口高压阀门区。承担突发流量削峰、Cache-Aside 一致性保障、Redisson 看门狗分布式锁与毫秒级 ZSET Lua 滑动窗口限流。",
    metrics: [
      { label: "PEAK QPS", val: "12,800 /s" },
      { label: "LUA ATOMIC", val: "0.42 ms" },
      { label: "WATCHDOG", val: "30s / 10s" },
      { label: "CACHE HIT", val: "99.3%" }
    ],
    specs: [
      "单段 Lua 原子执行 ZREMRANGEBYSCORE + ZCARD + ZADD",
      "Cache-Aside 先写 DB 再删缓存 + Binlog Canal 异步解耦",
      "布隆过滤器防穿透 · 逻辑过期防击穿 · 随机 TTL 防雪崩",
      "Redisson Watchdog 自动续期 + 数据库版本号 Fencing Token"
    ],
    url: "../posts/redis-high-concurrency-patterns.html",
    cta: "阅读 Redis 高并发实战专著",
    focusPos: [20, 11, -10],
    camPos: [50, 26, 20],
    accent: 0xf5b841,
    ringPos: [20, 0.14, -10],
    ringRadius: 14.0
  },
  innodb: {
    id: "innodb",
    code: "UNIT 03 · HYDROCRACKING REACTORS",
    short: "U03 MySQL InnoDB & MVCC 塔组",
    title: "MySQL InnoDB 存储引擎与 MVCC 加氢反应器",
    desc: "双联重壁加氢塔 + 三层卧式 B+ 树换热容器阵列。对应 16KB 数据页物理存储、聚簇索引与覆盖索引优化、Undo Log 版本链 ReadView 快照读以及 Next-Key / Gap Lock 事务隔离。",
    metrics: [
      { label: "PAGE SIZE", val: "16 KB" },
      { label: "3-LEVEL B+", val: "~20M ROWS" },
      { label: "ISOLATION", val: "RR / MVCC" },
      { label: "DEADLOCK", val: "GAP INSPECT" }
    ],
    specs: [
      "非叶子节点 ~1,100 叉 × 叶子 15 行 → 三层 B+ 树两千万行推导",
      "DB_TRX_ID + DB_ROLL_PTR 串联 Undo Log 无锁快照读",
      "ReadView 四元组判定 RC 每次生成 vs RR 首次复用的本质差异",
      "INSERT + 间隙锁经典死锁复现与唯一约束原子根治方案"
    ],
    url: "../posts/mysql-innodb-mvcc-locks.html",
    cta: "阅读 MySQL InnoDB 底层专著",
    focusPos: [-22, 11, 20],
    camPos: [8, 22, 48],
    accent: 0xff8c42,
    ringPos: [-22, 0.14, 20],
    ringRadius: 12.5
  },
  chm: {
    id: "chm",
    code: "UNIT 04 · PARALLEL FRACTIONATION SILOS",
    short: "U04 ConcurrentHashMap 并发罐区",
    title: "ConcurrentHashMap / HashMap 并发分馏罐区",
    desc: "4×4 精密不锈钢哈希桶罐阵与双联白钛高压球罐（Hortonspheres）。对应 JDK 1.8 CAS 无锁初始化、桶头 synchronized 细粒度锁、多线程步长协同扩容与 @Contended 防伪共享计数。",
    metrics: [
      { label: "LOCK SCOPE", val: "BUCKET HEAD" },
      { label: "MIN STRIDE", val: "16 SLOTS" },
      { label: "TREEIFY", val: "LEN≥8 & N≥64" },
      { label: "PADDING", val: "128B CACHE" }
    ],
    specs: [
      "sizeCtl 五态控制字协调 initTable() 与多线程 helpTransfer()",
      "ForwardingNode(MOVED=-1) 保障扩容期间读线程无锁透明转发",
      "(hash & oldCap) == 0 位运算拆分 lo / hi 链，零 rehash 迁移",
      "CounterCell[] 分段累加 + @Contended 消除 64B 伪共享"
    ],
    url: "../posts/concurrenthashmap-jdk18-internals.html",
    cta: "阅读 ConcurrentHashMap 专著",
    focusPos: [22, 8, 20],
    camPos: [50, 22, 48],
    accent: 0x7ab4fa,
    ringPos: [22, 0.14, 20],
    ringRadius: 14.0
  },
  pipe: {
    id: "pipe",
    code: "UNIT 05 · ARTERIAL STEEL PIPE RACKS",
    short: "U05 立体主干管廊（协议与容器网络）",
    title: "立体钢铁主干管廊 · SignalR / OneBot / Docker 网络",
    desc: "横跨中央大道的三层普鲁士蓝钢结构主干管廊，内置 12 路并行抛光合金导管。串联 Copilot SignalR 离线实证、AstrBot + OneBot 机器人消息总线与 Windows WSL2 Docker 容器网络。",
    metrics: [
      { label: "CONDUITS", val: "12 PARALLEL" },
      { label: "PROTOCOLS", val: "RPC / WS" },
      { label: "OFFLINE LAB", val: "4 ASSERTIONS" },
      { label: "CONTAINER", val: "WSL2 + D:\\" }
    ],
    specs: [
      "固定提交审计 3 个开源 Copilot 代理的 SignalR 与工具解析边界",
      "AstrBot + NapCat + DeepSeek 27 章 OneBot 接入与长期记忆手册",
      "Docker Desktop 定制 D 盘 WSL2 数据卷与 MySQL 8.0.26 开机自启",
      "低延迟数据流脉冲实时贯穿全厂 5 大工业装置"
    ],
    url: "../posts/copilot-personal-agent-research.html",
    cta: "阅读 Copilot 协议研究报告",
    focusPos: [0, 9.5, 4],
    camPos: [0, 22, 46],
    accent: 0x6ce6ff,
    ringPos: [0, 0.14, 4],
    ringRadius: 10.0
  }
};

/* 4 Heroic Camera Presets matching the 4 Zhenhai Refining reference angles! */
const CAM_PRESETS = {
  aerial:  { pos: [0, 44, 94],    target: [0, 17, -4] },    // Photo 1: Wide symmetrical aerial boulevard panorama (full 46m tower + beacon visible)
  tower:   { pos: [28, 17, 46],   target: [-15, 25, -6] },  // Photo 2: Heroic diagonal low-angle up the 46m tower + blue bridge
  furnace: { pos: [52, 27, 26],   target: [15, 11, -9] },   // Photo 4: High-angle industrial density over blue trusses + 5 amber stacks
  silos:   { pos: [4, 28, 60],    target: [0, 9, 18] }      // Elevated inspection across InnoDB reactors & ConcurrentHashMap spheres
};

/* ==========================================================
 * 2. Three.js Renderer, Industrial Night Sky & PMREM Studio
 * ========================================================== */
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.24;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040b12);
scene.fog = new THREE.FogExp2(0x05111b, 0.0072);

const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.5, 340);

/* Procedural Night-Industrial PMREM Environment Map so brushed stainless steel
   and Prussian-blue girders reflect real cold-halogen + warm-amber night lights! */
function buildIndustrialEnvMap() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x06131e);

  const addStrip = (color, x, y, z, sx, sy, sz) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(sx, sy, sz),
      new THREE.MeshBasicMaterial({ color })
    );
    m.position.set(x, y, z);
    envScene.add(m);
  };
  // Cold cyan-white halogen light bands overhead
  addStrip(0xcaf7ff, -18, 20, -10, 22, 1.5, 6);
  addStrip(0x88e6ff, 14, 24, 16, 26, 1.5, 6);
  addStrip(0x285a7a, 0, 12, -28, 56, 8, 1);
  // Warm sodium-amber furnace reflection strips on lower horizon
  addStrip(0xffa73d, 26, 4, -12, 14, 4, 14);
  addStrip(0xff842a, -22, 3, 18, 12, 3, 12);

  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return rt.texture;
}
scene.environment = buildIndustrialEnvMap();

/* Atmospheric Steel-Teal Night Sky Dome (matches Photos 1-3 horizon haze!) */
(function buildSkyDome() {
  const geo = new THREE.SphereGeometry(220, 32, 20);
  const skyCanvas = document.createElement("canvas");
  skyCanvas.width = 32;
  skyCanvas.height = 256;
  const ctx = skyCanvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, "#02060b");
  grad.addColorStop(0.35, "#05101b");
  grad.addColorStop(0.49, "#0d2638");
  grad.addColorStop(0.53, "#14374c");
  grad.addColorStop(0.60, "#071521");
  grad.addColorStop(1.0, "#03080e");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(skyCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false });
  scene.add(new THREE.Mesh(geo, mat));
})();

/* ==========================================================
 * 3. Procedural Glow Sprites & Wet Industrial Concrete Ground
 * ========================================================== */
function createGlowTexture(c0, c1, c2, sharp = true) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0.5, 64, 64, 64);
  if (sharp) {
    g.addColorStop(0.0, c0);
    g.addColorStop(0.10, c0);
    g.addColorStop(0.24, c1);
    g.addColorStop(0.54, c2);
    g.addColorStop(1.0, "rgba(0,0,0,0)");
  } else {
    g.addColorStop(0.0, c0);
    g.addColorStop(0.32, c1);
    g.addColorStop(0.68, c2);
    g.addColorStop(1.0, "rgba(0,0,0,0)");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const texGlowCyan  = createGlowTexture("rgba(255,255,255,1)", "rgba(176,246,255,0.72)", "rgba(48,188,236,0.09)", true);
const texGlowAmber = createGlowTexture("rgba(255,252,235,1)", "rgba(255,186,74,0.72)",  "rgba(255,104,22,0.10)", true);
const texGlowRed   = createGlowTexture("rgba(255,245,246,1)", "rgba(255,58,82,0.82)",   "rgba(255,24,48,0.12)", true);
const texSteam     = createGlowTexture("rgba(186,222,240,0.22)", "rgba(124,174,202,0.10)", "rgba(44,82,110,0.02)", false);

const matSpriteCyan  = new THREE.SpriteMaterial({ map: texGlowCyan,  blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.92 });
const matSpriteAmber = new THREE.SpriteMaterial({ map: texGlowAmber, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.90 });
const matSpriteRed   = new THREE.SpriteMaterial({ map: texGlowRed,   blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 1.0 });

function createGroundTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d");

  // Dark wet concrete apron base
  ctx.fillStyle = "#101b24";
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle concrete slab joints
  ctx.strokeStyle = "rgba(120, 170, 200, 0.08)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 1024; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 1024); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(1024, i); ctx.stroke();
  }

  // Industrial unit concrete pads
  const pads = [
    [190, 280, 230, 250], [580, 240, 260, 260],
    [160, 580, 250, 240], [580, 580, 260, 250]
  ];
  pads.forEach(([x, y, w, h]) => {
    ctx.fillStyle = "rgba(38, 62, 78, 0.34)";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "rgba(242, 184, 52, 0.36)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  });

  // Central Zhenhai arterial asphalt boulevard down X = 0 (center x = 512)
  ctx.fillStyle = "#080f16";
  ctx.fillRect(486, 0, 52, 1024);
  // Crisp white road edges
  ctx.fillStyle = "rgba(210, 238, 252, 0.42)";
  ctx.fillRect(489, 0, 2, 1024);
  ctx.fillRect(533, 0, 2, 1024);
  // Dashed center lane line
  ctx.fillStyle = "rgba(245, 198, 72, 0.55)";
  for (let y = 0; y < 1024; y += 32) {
    ctx.fillRect(511, y, 2, 16);
  }
  // Cross service road at z = 6
  ctx.fillStyle = "#080f16";
  ctx.fillRect(0, 522, 1024, 34);
  ctx.fillStyle = "rgba(210, 238, 252, 0.25)";
  ctx.fillRect(0, 524, 1024, 1.5);
  ctx.fillRect(0, 553, 1024, 1.5);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Seamless infinite dark-slate industrial horizon apron underneath the detailed concrete plant pad
const outerApron = new THREE.Mesh(
  new THREE.CircleGeometry(320, 48),
  new THREE.MeshStandardMaterial({ color: 0x061019, roughness: 0.72, metalness: 0.14 })
);
outerApron.rotation.x = -Math.PI / 2;
outerApron.position.y = -0.06;
scene.add(outerApron);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(290, 290),
  new THREE.MeshStandardMaterial({
    map: createGroundTexture(),
    roughness: 0.42,
    metalness: 0.26
  })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

/* ==========================================================
 * 4. Lighting Rig (Zhenhai Cold Halogen × Warm Sodium Amber)
 * ========================================================== */
scene.add(new THREE.HemisphereLight(0x5292b8, 0x0a1622, 0.95));

const keyLight = new THREE.DirectionalLight(0xc8ecff, 1.45);
keyLight.position.set(42, 74, 36);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x3a82b8, 0.85);
rimLight.position.set(-55, 42, -45);
scene.add(rimLight);

// Strategic local industrial floodlights
const ptTower = new THREE.PointLight(0x9ceeff, 110, 68, 1.45);
ptTower.position.set(-14, 24, -4);
scene.add(ptTower);

const ptFurnace = new THREE.PointLight(0xff9f38, 130, 64, 1.45);
ptFurnace.position.set(20, 14, -10);
scene.add(ptFurnace);

const ptBridge = new THREE.PointLight(0xb8f4ff, 90, 62, 1.5);
ptBridge.position.set(0, 15, 6);
scene.add(ptBridge);

const ptInno = new THREE.PointLight(0xffa452, 85, 58, 1.5);
ptInno.position.set(-22, 16, 20);
scene.add(ptInno);

const ptSilos = new THREE.PointLight(0x7cc8ff, 90, 60, 1.5);
ptSilos.position.set(22, 15, 20);
scene.add(ptSilos);

/* ==========================================================
 * 5. Instanced Heavy-Industrial Geometry Batcher (60fps!)
 * ========================================================== */
const matStainless  = new THREE.MeshStandardMaterial({ color: 0xb2c8d8, metalness: 0.88, roughness: 0.24 });
const matBlueSteel  = new THREE.MeshStandardMaterial({ color: 0x1b527a, metalness: 0.62, roughness: 0.36 });
const matDarkSteel  = new THREE.MeshStandardMaterial({ color: 0x1c2b38, metalness: 0.72, roughness: 0.44 });
const matYellow     = new THREE.MeshStandardMaterial({ color: 0xebb534, metalness: 0.26, roughness: 0.42 });
const matCopperWarm = new THREE.MeshStandardMaterial({ color: 0x9c7258, metalness: 0.80, roughness: 0.30 });
const matWhiteTank  = new THREE.MeshStandardMaterial({ color: 0xd0dfe8, metalness: 0.56, roughness: 0.28 });
const matHalogen    = new THREE.MeshBasicMaterial({ color: 0xe6fbff });
const matAmberBar   = new THREE.MeshBasicMaterial({ color: 0xffb347 });

class Batcher {
  constructor(geo, mat) {
    this.geo = geo;
    this.mat = mat;
    this.items = [];
    this.matrices = [];
  }
  add(x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    this.items.push([x, y, z, sx, sy, sz, rx, ry, rz]);
  }
  addMatrix(m) {
    this.matrices.push(m);
  }
  flush(parent) {
    const total = this.items.length + this.matrices.length;
    if (!total) return null;
    const mesh = new THREE.InstancedMesh(this.geo, this.mat, total);
    const dummy = new THREE.Object3D();
    // YXZ order ensures Ry(angle) rotates an Rx(PI/2)-tilted cylinder accurately in the XZ plane!
    dummy.rotation.order = "YXZ";
    let idx = 0;
    for (let i = 0; i < this.items.length; i++) {
      const [x, y, z, sx, sy, sz, rx, ry, rz] = this.items[i];
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, rz);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx++, dummy.matrix);
    }
    for (let i = 0; i < this.matrices.length; i++) {
      mesh.setMatrixAt(idx++, this.matrices[i]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    parent.add(mesh);
    return mesh;
  }
}

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecMid = new THREE.Vector3();
const _vecDir = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();

function addStrut(batch, x1, y1, z1, x2, y2, z2, thick = 0.14) {
  _vecA.set(x1, y1, z1);
  _vecB.set(x2, y2, z2);
  const len = _vecA.distanceTo(_vecB);
  if (len < 0.01) return;
  _vecMid.addVectors(_vecA, _vecB).multiplyScalar(0.5);
  _vecDir.subVectors(_vecB, _vecA).divideScalar(len);
  _quat.setFromUnitVectors(_upAxis, _vecDir);
  _scale.set(thick, len, thick);
  const mat4 = new THREE.Matrix4().compose(_vecMid, _quat, _scale);
  batch.addMatrix(mat4);
}

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 16);

const B = {
  blue:   new Batcher(unitBox, matBlueSteel),
  dark:   new Batcher(unitBox, matDarkSteel),
  yellow: new Batcher(unitBox, matYellow),
  steel:  new Batcher(unitBox, matStainless),
  halo:   new Batcher(unitBox, matHalogen),
  amber:  new Batcher(unitBox, matAmberBar),
  cSteel: new Batcher(unitCyl, matStainless),
  cBlue:  new Batcher(unitCyl, matBlueSteel),
  cDark:  new Batcher(unitCyl, matDarkSteel),
  cWarm:  new Batcher(unitCyl, matCopperWarm)
};

const glowGroup = new THREE.Group();
scene.add(glowGroup);
const beacons = []; // Pulsing red aviation warning beacons

function addHalo(x, y, z, size = 3.2, kind = "cyan") {
  const mat = kind === "amber" ? matSpriteAmber : kind === "red" ? matSpriteRed : matSpriteCyan;
  const s = new THREE.Sprite(mat);
  s.position.set(x, y, z);
  s.scale.set(size, size, 1);
  glowGroup.add(s);
  return s;
}

function addRedBeacon(x, y, z, phase = 0) {
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xff3b4e })
  );
  bulb.position.set(x, y, z);
  scene.add(bulb);
  const sprite = new THREE.Sprite(matSpriteRed.clone());
  sprite.position.set(x, y, z);
  sprite.scale.set(5.2, 5.2, 1);
  glowGroup.add(sprite);
  beacons.push({ sprite, bulb, phase });
}

/* Helper: Build an authentic Zhenhai open steel girder scaffolding bay with X-bracing & yellow catwalks */
function addTrussRack(x, z, w, d, levels, levelH = 4.2, withAmber = false, openCenter = true) {
  const colsX = Math.max(2, Math.round(w / 5.2) + 1);
  const colsZ = Math.max(2, Math.round(d / 5.2) + 1);
  const totalH = levels * levelH;
  const x0 = x - w / 2;
  const z0 = z - d / 2;

  // Vertical Prussian-blue steel H-columns
  for (let ix = 0; ix < colsX; ix++) {
    const cx = x0 + (ix / (colsX - 1)) * w;
    for (let iz = 0; iz < colsZ; iz++) {
      const cz = z0 + (iz / (colsZ - 1)) * d;
      B.blue.add(cx, totalH / 2, cz, 0.34, totalH, 0.34);
    }
  }

  // Diagonal Prussian-blue X-bracing struts along perimeter bays (iconic Photo 2 & 4 steel lattice!)
  for (let lv = 0; lv < levels; lv++) {
    const yLo = lv * levelH + 0.2;
    const yHi = (lv + 1) * levelH - 0.2;
    for (let ix = 0; ix < colsX - 1; ix++) {
      if ((ix + lv) % 2 !== 0) continue;
      const ax = x0 + (ix / (colsX - 1)) * w;
      const bx = x0 + ((ix + 1) / (colsX - 1)) * w;
      addStrut(B.blue, ax, yLo, z0, bx, yHi, z0, 0.14);
      addStrut(B.blue, bx, yLo, z0, ax, yHi, z0, 0.14);
      addStrut(B.blue, ax, yLo, z0 + d, bx, yHi, z0 + d, 0.14);
      addStrut(B.blue, bx, yLo, z0 + d, ax, yHi, z0 + d, 0.14);
    }
    for (let iz = 0; iz < colsZ - 1; iz++) {
      if ((iz + lv) % 2 !== 0) continue;
      const az = z0 + (iz / (colsZ - 1)) * d;
      const bz = z0 + ((iz + 1) / (colsZ - 1)) * d;
      addStrut(B.blue, x0, yLo, az, x0, yHi, bz, 0.14);
      addStrut(B.blue, x0, yLo, bz, x0, yHi, az, 0.14);
      addStrut(B.blue, x0 + w, yLo, az, x0 + w, yHi, bz, 0.14);
      addStrut(B.blue, x0 + w, yLo, bz, x0 + w, yHi, az, 0.14);
    }
  }

  // Horizontal girder decks + open perimeter catwalks + safety-yellow railings + halogen lights
  for (let lv = 1; lv <= levels; lv++) {
    const y = lv * levelH;
    // Longitudinal blue steel girders
    for (let iz = 0; iz < colsZ; iz++) {
      const cz = z0 + (iz / (colsZ - 1)) * d;
      B.blue.add(x, y, cz, w + 0.3, 0.30, 0.26);
    }
    for (let ix = 0; ix < colsX; ix++) {
      const cx = x0 + (ix / (colsX - 1)) * w;
      B.blue.add(cx, y, z, 0.26, 0.30, d + 0.3);
    }
    // Open steel perimeter walkway strips (keeps silos, pipes & furnaces visibly glowing through!)
    if (openCenter) {
      const walk = 1.05;
      B.dark.add(x, y + 0.15, z0 + walk / 2, w - 0.1, 0.10, walk);
      B.dark.add(x, y + 0.15, z0 + d - walk / 2, w - 0.1, 0.10, walk);
      B.dark.add(x0 + walk / 2, y + 0.15, z, walk, 0.10, d - walk * 2);
      B.dark.add(x0 + w - walk / 2, y + 0.15, z, walk, 0.10, d - walk * 2);
    } else {
      B.dark.add(x, y + 0.15, z, w - 0.2, 0.10, d - 0.2);
    }

    // Industrial safety-yellow double handrails + posts along perimeter
    B.yellow.add(x, y + 0.96, z0, w, 0.08, 0.08);
    B.yellow.add(x, y + 0.52, z0, w, 0.05, 0.05);
    B.yellow.add(x, y + 0.96, z0 + d, w, 0.08, 0.08);
    B.yellow.add(x, y + 0.52, z0 + d, w, 0.05, 0.05);
    B.yellow.add(x0, y + 0.96, z, 0.08, 0.08, d);
    B.yellow.add(x0 + w, y + 0.96, z, 0.08, 0.08, d);
    for (let ix = 0; ix < colsX; ix++) {
      const cx = x0 + (ix / (colsX - 1)) * w;
      B.yellow.add(cx, y + 0.52, z0, 0.07, 0.92, 0.07);
      B.yellow.add(cx, y + 0.52, z0 + d, 0.07, 0.92, 0.07);
    }

    // Crisp halogen / sodium work-light bars under decks
    for (let ix = 0; ix < colsX; ix += 1) {
      const cx = x0 + (ix / (colsX - 1)) * w;
      if ((ix + lv) % 2 === 0) {
        if (withAmber && lv <= 2) {
          B.amber.add(cx, y - 0.20, z0 + d + 0.18, 0.72, 0.11, 0.11);
          addHalo(cx, y - 0.20, z0 + d + 0.25, 2.8, "amber");
        } else {
          B.halo.add(cx, y - 0.20, z0 + d + 0.18, 0.80, 0.11, 0.11);
          addHalo(cx, y - 0.20, z0 + d + 0.25, 2.7, "cyan");
        }
      }
      if ((ix + lv) % 2 === 1) {
        B.halo.add(cx, y - 0.20, z0 - 0.18, 0.80, 0.11, 0.11);
        addHalo(cx, y - 0.20, z0 - 0.25, 2.4, "cyan");
      }
    }
  }
}

/* Helper: Build an authentic stepped stainless-steel Distillation Column (Photo 2 & 3!) */
function addDistillationColumn(x, z, radius, height, tiers = 7, hasBeacon = true, hasGooseneck = true) {
  // Heavy concrete & dark steel skirt base
  B.cDark.add(x, 2.0, z, radius * 1.18, 4.0, radius * 1.18);
  // Lower main vessel section
  const lowerH = height * 0.56;
  B.cSteel.add(x, 4 + lowerH / 2, z, radius, lowerH, radius);
  // Upper slightly tapered column section
  const upperH = height * 0.44 - 4;
  const rTop = radius * 0.82;
  B.cSteel.add(x, 4 + lowerH + upperH / 2, z, rTop, upperH, rTop);

  // Hemispherical top pressure dome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(rTop, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    matStainless
  );
  dome.position.set(x, height, z);
  scene.add(dome);

  // Horizontal flange stiffener rings + circular inspection catwalks + deck floodlights
  for (let i = 1; i <= tiers; i++) {
    const py = 5 + ((height - 7) * i) / tiers;
    const r = py < 4 + lowerH ? radius : rTop;
    B.cDark.add(x, py, z, r * 1.08, 0.24, r * 1.08);
    // Circular grated maintenance platform
    B.cDark.add(x, py - 0.2, z, r + 1.45, 0.12, r + 1.45);
    // Safety-yellow circular handrail ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r + 1.38, 0.055, 6, 28),
      matYellow
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, py + 0.72, z);
    scene.add(ring);

    // 3 cold-halogen deck floodlights around each ring!
    for (let a = 0; a < 3; a++) {
      const ang = (a / 3) * Math.PI * 2 + i * 0.65;
      const lx = x + Math.cos(ang) * (r + 1.35);
      const lz = z + Math.sin(ang) * (r + 1.35);
      addHalo(lx, py + 0.65, lz, 3.1, i % 3 === 0 ? "amber" : "cyan");
    }
  }

  // External vertical steel access ladder + vertical downcomer pipe
  B.blue.add(x + radius + 0.75, height / 2, z, 0.45, height - 2, 0.45);
  B.cSteel.add(x - radius - 0.65, height * 0.48, z, 0.34, height * 0.9, 0.34);

  // Dramatic curved gooseneck overhead vapor pipe (Photo 3 iconic silhouette!)
  if (hasGooseneck) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, height + rTop * 0.7, z),
      new THREE.Vector3(x, height + rTop + 2.8, z),
      new THREE.Vector3(x - radius - 1.9, height + rTop + 2.4, z),
      new THREE.Vector3(x - radius - 2.1, height * 0.72, z),
      new THREE.Vector3(x - radius - 2.1, 6.0, z)
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.42, 10, false), matStainless);
    scene.add(tube);
  }

  if (hasBeacon) {
    B.cDark.add(x, height + rTop + 1.8, z, 0.08, 3.6, 0.08);
    addRedBeacon(x, height + rTop + 3.8, z, x * 0.2 + z * 0.1);
  }
}

/* ==========================================================
 * 6. Build the 6 Iconic Heavy-Industrial Plant Units
 * ========================================================== */

/* --- UNIT 01: MCP & AI Agent Main Distillation Complex (-16, -6) --- */
addDistillationColumn(-16, -6, 3.4, 46, 9, true, true);     // Towering 46m Hero Column!
addDistillationColumn(-24, -10, 2.2, 34, 6, true, true);    // Secondary Scrubbing Column
addDistillationColumn(-10, -16, 1.8, 28, 5, false, false);  // Auxiliary Stripper
addTrussRack(-17, -11, 16, 14, 5, 4.4, false);              // Dense Blue Steel Structure Tower!
// Horizontal heat-exchanger reboiler drums at base of Unit 01
for (let i = 0; i < 3; i++) {
  B.cSteel.add(-12 - i * 3.8, 2.4, 2.5, 1.25, 8.0, 1.25, Math.PI / 2, 0, 0);
  B.cDark.add(-12 - i * 3.8, 2.4, 6.5, 1.32, 0.4, 1.32, Math.PI / 2, 0, 0);
  addHalo(-12 - i * 3.8, 3.8, 3.5, 2.8, "cyan");
}

/* --- UNIT 02: Redis Lua Thermal Cracking Furnace Array (+20, -10) (Photo 4!) --- */
addTrussRack(20, -10, 26, 16, 4, 4.0, true);
const steamAnchors = [];
for (let i = 0; i < 5; i++) {
  const fx = 10.5 + i * 4.8;
  const fz = -13.5;
  // Dark heavy furnace firebox at lower tier
  B.dark.add(fx, 4.2, fz, 3.4, 7.6, 5.2);
  // Warm glowing sodium-amber thermal furnace inspection glow!
  B.amber.add(fx, 3.2, fz + 2.66, 2.2, 1.1, 0.14);
  addHalo(fx, 3.4, fz + 3.0, 5.4, "amber");
  // Tall gleaming silver-copper exhaust stack rising through blue steel rack
  B.cSteel.add(fx, 14.5, fz, 1.15, 14.5, 1.15);
  B.cWarm.add(fx, 22.8, fz, 1.22, 2.6, 1.22);
  // Warm furnace heat-glow halo at stack mouth (Photo 4 signature!)
  addHalo(fx, 24.4, fz, 6.2, "amber");
  steamAnchors.push(new THREE.Vector3(fx, 25.0, fz));
}
// Horizontal overhead collection drums & signature silver U-bend expansion loops in front of furnaces (Photo 4!)
for (let i = 0; i < 4; i++) {
  B.cSteel.add(20, 6.2 + (i % 2) * 3.6, -4.5 - i * 1.4, 0.88, 22, 0.88, 0, 0, Math.PI / 2);
}
for (let i = 0; i < 3; i++) {
  const ux = 13 + i * 6.8;
  const loopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(ux - 2.2, 12.6, -4.4),
    new THREE.Vector3(ux - 2.2, 15.8, -4.4),
    new THREE.Vector3(ux,       16.8, -4.4),
    new THREE.Vector3(ux + 2.2, 15.8, -4.4),
    new THREE.Vector3(ux + 2.2, 12.6, -4.4)
  ]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(loopCurve, 20, 0.34, 10, false), matStainless));
}
addRedBeacon(10.5, 26.8, -13.5, 1.1);
addRedBeacon(29.7, 26.8, -13.5, 2.6);

/* --- UNIT 03: MySQL InnoDB Hydrocracking & MVCC Reactor Complex (-22, +20) --- */
addDistillationColumn(-26, 18, 2.6, 33, 6, true, true);
addDistillationColumn(-18, 22, 2.2, 27, 5, false, true);
addTrussRack(-21, 19, 16, 14, 3, 4.0, true);
// 3-Tier Horizontal B+ Tree Stratified Heat-Exchanger Bays (L1 Root / L2 Branch / L3 Leaf!)
for (let lv = 0; lv < 3; lv++) {
  const y = 2.6 + lv * 3.4;
  for (let k = 0; k < 2; k++) {
    B.cSteel.add(-14.5, y, 16.5 + k * 5.2, 1.05, 11.0, 1.05, 0, 0, Math.PI / 2);
    B.cWarm.add(-9.2, y, 16.5 + k * 5.2, 1.12, 0.6, 1.12, 0, 0, Math.PI / 2);
  }
  addHalo(-14.5, y + 1.2, 19.0, 3.6, lv === 1 ? "amber" : "cyan");
}

/* --- UNIT 04: ConcurrentHashMap Parallel Bucket Silos & Hortonspheres (+22, +20) --- */
// 4x4 Stainless-Steel Bucket Silo Matrix (glows during spike migration!)
const siloHighlights = [];
for (let r = 0; r < 4; r++) {
  for (let c = 0; c < 4; c++) {
    const sx = 12.5 + c * 3.5;
    const sz = 13.5 + r * 3.5;
    B.cSteel.add(sx, 4.8, sz, 1.2, 9.2, 1.2);
    B.cDark.add(sx, 9.5, sz, 1.26, 0.25, 1.26);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.18, 0.24, 16),
      new THREE.MeshBasicMaterial({ color: 0x3b86b8 })
    );
    cap.position.set(sx, 9.75, sz);
    scene.add(cap);
    siloHighlights.push({ mesh: cap, index: r * 4 + c });
  }
}
// Overhead gantry bridge over bucket silo matrix
addTrussRack(17.8, 18.8, 14.5, 14.5, 2, 5.2, false);

// Twin Iconic White-Titanium Spherical Pressure Tanks (Hortonspheres!)
function addHortonsphere(x, z, r = 5.4) {
  const cy = r + 3.4;
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 22), matWhiteTank);
  sphere.position.set(x, cy, z);
  scene.add(sphere);
  // Equatorial inspection catwalk ring
  const eq = new THREE.Mesh(new THREE.TorusGeometry(r + 0.55, 0.14, 8, 36), matYellow);
  eq.rotation.x = Math.PI / 2;
  eq.position.set(x, cy, z);
  scene.add(eq);
  // 8 angled Prussian-blue steel support legs
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const lx = x + Math.cos(a) * (r * 0.92);
    const lz = z + Math.sin(a) * (r * 0.92);
    B.cBlue.add(lx, cy * 0.5, lz, 0.28, cy, 0.28);
  }
  addHalo(x, cy + r + 0.8, z, 4.0, "cyan");
}
addHortonsphere(31, 16, 4.8);
addHortonsphere(31, 28, 4.8);

/* --- UNIT 05: Elevated Multi-Tier Steel Pipe-Rack Bridges (Photo 1, 2 & 4!) --- */
function addPipeBridge(x1, z1, x2, z2, levels = 2, baseH = 7.2) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const bays = Math.max(2, Math.round(len / 7.5));
  const nx = Math.cos(angle);
  const nz = -Math.sin(angle);
  const width = 4.6;

  // Portal columns every 7.5m + diagonal side truss bracing!
  for (let i = 0; i <= bays; i++) {
    const t = i / bays;
    const px = x1 + dx * t;
    const pz = z1 + dz * t;
    const topH = baseH + (levels - 1) * 2.6 + 1.2;
    // Skip columns inside the central boulevard (|x| < 5.5) on east-west bridges so road stays 100% clear!
    const inRoad = Math.abs(dx) > Math.abs(dz) && Math.abs(px) < 5.8;
    if (!inRoad) {
      B.blue.add(px - nx * (width / 2), topH / 2, pz - nz * (width / 2), 0.36, topH, 0.36, 0, angle, 0);
      B.blue.add(px + nx * (width / 2), topH / 2, pz + nz * (width / 2), 0.36, topH, 0.36, 0, angle, 0);
    }
    for (let lv = 0; lv < levels; lv++) {
      const y = baseH + lv * 2.6;
      B.blue.add(px, y, pz, width + 0.5, 0.32, 0.32, 0, angle, 0);
    }
    if (i < bays && levels >= 2) {
      const t2 = (i + 1) / bays;
      const px2 = x1 + dx * t2;
      const pz2 = z1 + dz * t2;
      const y1 = baseH;
      const y2 = baseH + 2.6;
      addStrut(B.blue, px - nx * (width / 2), y1, pz - nz * (width / 2), px2 - nx * (width / 2), y2, pz2 - nz * (width / 2), 0.12);
      addStrut(B.blue, px + nx * (width / 2), y1, pz + nz * (width / 2), px2 + nx * (width / 2), y2, pz2 + nz * (width / 2), 0.12);
    }
    if (i % 2 === 1) {
      addHalo(px, baseH - 0.35, pz, 3.0, "cyan");
      B.halo.add(px, baseH - 0.22, pz, 1.4, 0.11, 0.13, 0, angle, 0);
    }
  }

  // Longitudinal side trusses + safety yellow rails + 6 gleaming parallel silver conduits per tier!
  for (let lv = 0; lv < levels; lv++) {
    const y = baseH + lv * 2.6;
    B.blue.add(cx - nx * (width / 2), y, cz - nz * (width / 2), 0.24, 0.30, len, 0, angle, 0);
    B.blue.add(cx + nx * (width / 2), y, cz + nz * (width / 2), 0.24, 0.30, len, 0, angle, 0);
    B.yellow.add(cx - nx * (width / 2), y + 0.9, cz - nz * (width / 2), 0.08, 0.08, len, 0, angle, 0);
    B.yellow.add(cx + nx * (width / 2), y + 0.9, cz + nz * (width / 2), 0.08, 0.08, len, 0, angle, 0);

    for (let p = 0; p < 6; p++) {
      const off = -width * 0.38 + (p / 5) * (width * 0.76);
      const rPipe = p % 2 === 0 ? 0.28 : 0.20;
      B.cSteel.add(cx + nx * off, y + 0.45, cz + nz * off, rPipe, len, rPipe, Math.PI / 2, angle, 0);
    }
  }
}

// Iconic bridges arching across the central boulevard (x = 0) & running north-south!
addPipeBridge(-32, -18, 34, -18, 2, 7.6);
addPipeBridge(-34, 6, 36, 6, 3, 7.2);
addPipeBridge(-32, 28, 34, 28, 2, 7.4);
addPipeBridge(-9, -32, -9, 38, 2, 9.8);
addPipeBridge(9, -32, 9, 38, 2, 9.8);

// Central Boulevard Halogen Streetlamps (Photo 1 arterial avenue glow!)
for (let z = -52; z <= 56; z += 12) {
  for (const side of [-5.8, 5.8]) {
    B.cDark.add(side, 2.8, z, 0.12, 5.6, 0.12);
    addHalo(side, 5.7, z, 3.2, "cyan");
  }
}

/* --- UNIT 06: Sprawling Zhenhai Night Horizon Skyline (360° Depth!) --- */
(function buildHorizonSkyline() {
  // Deterministic pseudo-random generator for stable architectural layout
  let seed = 20261217;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Tall Red-and-White Striped Industrial Flare Chimneys on horizon (Photo 1 & 3!)
  const flareCoords = [[-46, -54], [48, -58], [-62, -16], [66, -24]];
  flareCoords.forEach(([fx, fz], idx) => {
    const h = 52 + idx * 4;
    for (let s = 0; s < 8; s++) {
      const segH = h / 8;
      const mat = s % 2 === 0 ? matWhiteTank : new THREE.MeshStandardMaterial({ color: 0xb9323a, roughness: 0.5, metalness: 0.25 });
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(1.05 - s * 0.04, 1.12 - s * 0.04, segH, 12), mat);
      seg.position.set(fx, s * segH + segH / 2, fz);
      scene.add(seg);
    }
    addRedBeacon(fx, h + 1.2, fz, idx * 1.4);
    steamAnchors.push(new THREE.Vector3(fx, h + 1.5, fz));
  });

  // Perimeter cluster of 34 distant distillation columns & skeletal steel lattice frames (no chunky solid boxes!)
  for (let i = 0; i < 34; i++) {
    const ang = (i / 34) * Math.PI * 2 + (rand() - 0.5) * 0.10;
    const dist = 56 + rand() * 54;
    const tx = Math.cos(ang) * dist;
    const tz = Math.sin(ang) * dist;
    if (Math.abs(tx) < 13 && tz > 8) continue; // Keep front central boulevard vista wide open!
    const h = 15 + rand() * 34;
    const r = 1.1 + rand() * 1.5;
    B.cSteel.add(tx, h / 2, tz, r, h, r);
    // Open 4-post skeletal lattice bay next to distant tower
    const sx = tx + r + 2.4;
    const sw = 3.6 + rand() * 2.6;
    const sh = h * (0.68 + rand() * 0.2);
    for (const ox of [-sw / 2, sw / 2]) {
      for (const oz of [-sw / 2, sw / 2]) {
        B.blue.add(sx + ox, sh / 2, tz + oz, 0.28, sh, 0.28);
      }
    }
    const decks = 3 + Math.floor(rand() * 3);
    for (let d = 1; d <= decks; d++) {
      const dy = (d / decks) * sh;
      B.blue.add(sx, dy, tz - sw / 2, sw, 0.22, 0.22);
      B.blue.add(sx, dy, tz + sw / 2, sw, 0.22, 0.22);
      B.halo.add(sx, dy - 0.18, tz + sw / 2 + 0.1, sw * 0.65, 0.10, 0.10);
    }
    // Crisp pinpoint industrial work floodlights
    const lamps = 4 + Math.floor(rand() * 4);
    for (let l = 0; l < lamps; l++) {
      const ly = 3.5 + (l / lamps) * (h - 2);
      const isAmber = rand() < 0.30;
      addHalo(tx + (rand() - 0.5) * 5.2, ly, tz + (rand() - 0.5) * 5.2, 1.9 + rand() * 1.4, isAmber ? "amber" : "cyan");
    }
    if (h > 32) addRedBeacon(tx, h + 1.0, tz, rand() * 6.28);
  }

  // Distant industrial light horizon belt (gives Photo 1's massive endless sparkling refinery skyline!)
  for (let i = 0; i < 220; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = 68 + rand() * 76;
    const lx = Math.cos(ang) * dist;
    const lz = Math.sin(ang) * dist;
    const ly = 1.2 + rand() * 17;
    const kind = rand() < 0.28 ? "amber" : rand() < 0.94 ? "cyan" : "red";
    addHalo(lx, ly, lz, 1.3 + rand() * 1.6, kind);
  }
})();

// Flush all instanced structural meshes in ~10 ultra-fast GPU draw calls!
Object.values(B).forEach((batch) => batch.flush(scene));

/* ==========================================================
 * 7. Animated Rising Steam Plumes & Live Pipeline Data Flows
 * ========================================================== */
const STEAM_COUNT = 220;
const steamGeo = new THREE.BufferGeometry();
const steamPos = new Float32Array(STEAM_COUNT * 3);
const steamMeta = [];
for (let i = 0; i < STEAM_COUNT; i++) {
  const anchor = steamAnchors[i % steamAnchors.length];
  const age = Math.random();
  steamMeta.push({
    anchor,
    age,
    speed: 0.08 + Math.random() * 0.09,
    driftX: 2.8 + Math.random() * 3.8,
    driftZ: -1.2 + Math.random() * 2.4
  });
  steamPos[i * 3]     = anchor.x;
  steamPos[i * 3 + 1] = anchor.y;
  steamPos[i * 3 + 2] = anchor.z;
}
steamGeo.setAttribute("position", new THREE.BufferAttribute(steamPos, 3));
const steamPoints = new THREE.Points(
  steamGeo,
  new THREE.PointsMaterial({
    map: texSteam,
    size: 5.6,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    blending: THREE.NormalBlending
  })
);
scene.add(steamPoints);

/* Live Luminous Telemetry Pulses Racing Through the Real Overhead 3D Pipes! */
const FLOW_PATHS = [
  // Path 0: Central Entry -> Redis Lua Furnaces -> MCP Main Tower
  {
    role: "mcp",
    pts: [
      new THREE.Vector3(9, 10.3, 34),
      new THREE.Vector3(9, 10.3, -18),
      new THREE.Vector3(20, 10.3, -18),
      new THREE.Vector3(20, 10.3, -10),
      new THREE.Vector3(20, 10.3, -18),
      new THREE.Vector3(-16, 10.3, -18),
      new THREE.Vector3(-16, 10.3, -6)
    ]
  },
  // Path 1: MCP Main Tower -> InnoDB B+ Tree Reactors -> Return
  {
    role: "mvcc",
    pts: [
      new THREE.Vector3(-16, 8.2, -6),
      new THREE.Vector3(-9, 10.3, -6),
      new THREE.Vector3(-9, 10.3, 20),
      new THREE.Vector3(-22, 10.3, 20),
      new THREE.Vector3(-22, 8.2, 6),
      new THREE.Vector3(0, 8.2, 6),
      new THREE.Vector3(-9, 10.3, 6)
    ]
  },
  // Path 2: Redis Furnaces <-> ConcurrentHashMap Bucket Silos
  {
    role: "spike",
    pts: [
      new THREE.Vector3(20, 10.3, -10),
      new THREE.Vector3(9, 10.3, -10),
      new THREE.Vector3(9, 10.3, 20),
      new THREE.Vector3(22, 10.3, 20),
      new THREE.Vector3(31, 9.2, 20),
      new THREE.Vector3(22, 8.2, 28),
      new THREE.Vector3(-22, 8.2, 28)
    ]
  },
  // Path 3: Cross-Plant High-Speed Trunk Bridge
  {
    role: "nominal",
    pts: [
      new THREE.Vector3(-32, 10.3, 6),
      new THREE.Vector3(34, 10.3, 6),
      new THREE.Vector3(9, 10.3, 6),
      new THREE.Vector3(9, 10.3, -28),
      new THREE.Vector3(-9, 10.3, -28),
      new THREE.Vector3(-9, 10.3, 34)
    ]
  }
];

function samplePolyline(pts, u) {
  const segs = pts.length - 1;
  const scaled = (((u % 1) + 1) % 1) * segs;
  const i = Math.min(segs - 1, Math.floor(scaled));
  const f = scaled - i;
  return new THREE.Vector3().lerpVectors(pts[i], pts[i + 1], f);
}

const packets = [];
FLOW_PATHS.forEach((fp, pIdx) => {
  for (let k = 0; k < 9; k++) {
    const sp = new THREE.Sprite(matSpriteCyan.clone());
    sp.scale.set(2.8, 2.8, 1);
    glowGroup.add(sp);
    packets.push({
      sprite: sp,
      path: fp,
      u: k / 9 + pIdx * 0.07,
      baseSpeed: 0.055 + (k % 3) * 0.014
    });
  }
});

/* ==========================================================
 * 8. Interactive Unit Hitboxes & Luminous Selection Ground Ring
 * ========================================================== */
const pickTargets = [];
const hitboxSpecs = [
  { id: "mcp",    pos: [-16, 22, -6],  size: [18, 46, 18] },
  { id: "redis",  pos: [20, 13, -10],  size: [26, 26, 18] },
  { id: "innodb", pos: [-21, 15, 20],  size: [20, 32, 18] },
  { id: "chm",    pos: [22, 10, 20],   size: [26, 18, 22] },
  { id: "pipe",   pos: [0, 9.5, 6],    size: [16, 8, 26] }
];
const matInvisible = new THREE.MeshBasicMaterial({ visible: false });
hitboxSpecs.forEach((hb) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...hb.size), matInvisible);
  m.position.set(...hb.pos);
  m.userData.unitId = hb.id;
  scene.add(m);
  pickTargets.push(m);
});

const selectRing = new THREE.Mesh(
  new THREE.RingGeometry(0.94, 1.0, 48),
  new THREE.MeshBasicMaterial({ color: 0x6ce6ff, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
);
selectRing.rotation.x = -Math.PI / 2;
selectRing.position.set(0, 0.16, 0);
scene.add(selectRing);

/* ==========================================================
 * 9. Smooth Inertial Spherical Orbit Camera + Presets + Fly-To
 * ========================================================== */
let autoOrbit = true;
let selectedUnitId = null;
let simMode = "nominal";

const camTarget = new THREE.Vector3(...CAM_PRESETS.aerial.target);
const desiredTarget = camTarget.clone();

function vecToSpherical(pos, target) {
  const offset = new THREE.Vector3().subVectors(pos, target);
  const r = offset.length();
  const phi = Math.acos(THREE.MathUtils.clamp(offset.y / Math.max(0.001, r), -0.98, 0.98));
  const theta = Math.atan2(offset.x, offset.z);
  return { r, phi, theta };
}

const initSph = vecToSpherical(new THREE.Vector3(...CAM_PRESETS.aerial.pos), camTarget);
const sph = { ...initSph };
const desiredSph = { ...initSph };

function flyTo(posArr, targetArr) {
  const t = new THREE.Vector3(...targetArr);
  const s = vecToSpherical(new THREE.Vector3(...posArr), t);
  desiredTarget.copy(t);
  // Take shortest angular path for theta
  let dTheta = ((s.theta - desiredSph.theta + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (dTheta < -Math.PI) dTheta += Math.PI * 2;
  desiredSph.theta += dTheta;
  desiredSph.phi = THREE.MathUtils.clamp(s.phi, 0.22, 1.44);
  desiredSph.r = THREE.MathUtils.clamp(s.r, 24, 128);
}

/* Pointer Orbit / Zoom / Click Raycasting */
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2(-9, -9);
const tooltip = document.getElementById("unit-tooltip");

let isDown = false;
let movedPx = 0;
let lastX = 0;
let lastY = 0;
let hoveredUnitId = null;

canvas.addEventListener("pointerdown", (e) => {
  if (e.button !== 0 && e.pointerType === "mouse") return;
  isDown = true;
  movedPx = 0;
  lastX = e.clientX;
  lastY = e.clientY;
  canvas.classList.add("is-dragging");
});

window.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  if (isDown) {
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    movedPx += Math.hypot(dx, dy);
    lastX = e.clientX;
    lastY = e.clientY;
    desiredSph.theta -= dx * 0.0055;
    desiredSph.phi = THREE.MathUtils.clamp(desiredSph.phi - dy * 0.0045, 0.22, 1.42);
    if (movedPx > 6) setAutoOrbit(false);
    tooltip.classList.remove("is-show");
    return;
  }

  // Only hover-raycast when pointer is directly over the 3D canvas (never over HUD bars!)
  if (e.target !== canvas) {
    hoveredUnitId = null;
    canvas.classList.remove("is-hover");
    tooltip.classList.remove("is-show");
    return;
  }

  // Hover raycast
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(pickTargets, false);
  const hitId = hits.length ? hits[0].object.userData.unitId : null;
  hoveredUnitId = hitId;
  canvas.classList.toggle("is-hover", !!hitId);

  if (hitId && UNITS[hitId]) {
    tooltip.innerHTML = `<em>${UNITS[hitId].id.toUpperCase()}</em>${UNITS[hitId].short}`;
    tooltip.style.left = `${e.clientX}px`;
    tooltip.style.top = `${e.clientY}px`;
    tooltip.classList.add("is-show");
  } else {
    tooltip.classList.remove("is-show");
  }
});

window.addEventListener("pointerup", () => {
  if (!isDown) return;
  isDown = false;
  canvas.classList.remove("is-dragging");
  if (movedPx < 6 && hoveredUnitId) {
    openInspector(hoveredUnitId, true);
  }
});

canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  desiredSph.r = THREE.MathUtils.clamp(desiredSph.r + e.deltaY * 0.042, 24, 128);
}, { passive: false });

/* ==========================================================
 * 10. Inspector Drawer, Camera Presets & Live Simulation HUD
 * ========================================================== */
const inspector = document.getElementById("inspector");
const inspCode = document.getElementById("insp-code");
const inspTitle = document.getElementById("insp-title");
const inspDesc = document.getElementById("insp-desc");
const inspMetrics = document.getElementById("insp-metrics");
const inspList = document.getElementById("insp-list");
const inspLink = document.getElementById("insp-link");
const teleQps = document.getElementById("tele-qps");
const teleLat = document.getElementById("tele-lat");
const teleMode = document.getElementById("tele-mode");
const teleTrace = document.getElementById("tele-trace");
const btnOrbit = document.getElementById("btn-orbit");

function setAutoOrbit(on) {
  autoOrbit = !!on;
  if (btnOrbit) {
    btnOrbit.setAttribute("aria-pressed", autoOrbit ? "true" : "false");
    btnOrbit.textContent = autoOrbit ? "自动巡航 ON" : "自动巡航 OFF";
  }
}

function openInspector(unitId, shouldFly = true) {
  const u = UNITS[unitId];
  if (!u) return;
  selectedUnitId = unitId;

  inspCode.textContent = u.code;
  inspTitle.textContent = u.title;
  inspDesc.textContent = u.desc;
  inspMetrics.innerHTML = u.metrics
    .map((m) => `<div class="insp-metric"><div class="insp-m-label">${m.label}</div><div class="insp-m-val">${m.val}</div></div>`)
    .join("");
  inspList.innerHTML = u.specs.map((s) => `<li>${s}</li>`).join("");
  inspLink.setAttribute("href", u.url);
  inspLink.innerHTML = `${u.cta} <span>→</span>`;
  inspector.classList.add("is-open");
  inspector.setAttribute("aria-hidden", "false");

  selectRing.position.set(...u.ringPos);
  selectRing.scale.set(u.ringRadius, u.ringRadius, 1);
  selectRing.material.color.setHex(u.accent);
  selectRing.material.opacity = 0.78;

  document.querySelectorAll(".uq-btn").forEach((b) => {
    b.classList.toggle("is-active", b.getAttribute("data-focus") === unitId);
  });

  if (shouldFly) {
    setAutoOrbit(false);
    flyTo(u.camPos, u.focusPos);
  }
}

function closeInspector() {
  selectedUnitId = null;
  inspector.classList.remove("is-open");
  inspector.setAttribute("aria-hidden", "true");
  selectRing.material.opacity = 0;
  document.querySelectorAll(".uq-btn").forEach((b) => b.classList.remove("is-active"));
}

document.getElementById("insp-close")?.addEventListener("click", closeInspector);
btnOrbit?.addEventListener("click", () => setAutoOrbit(!autoOrbit));

document.querySelectorAll(".cam-btn[data-cam]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.getAttribute("data-cam");
    const preset = CAM_PRESETS[key];
    if (!preset) return;
    document.querySelectorAll(".cam-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
    flyTo(preset.pos, preset.target);
    if (key === "aerial") setAutoOrbit(true);
    else setAutoOrbit(false);
  });
});

document.querySelectorAll(".uq-btn[data-focus]").forEach((btn) => {
  btn.addEventListener("click", () => openInspector(btn.getAttribute("data-focus"), true));
});

const SIM_PROFILES = {
  nominal: {
    qps: "2,840 QPS",
    lat: "14.2 ms",
    modeText: "NOMINAL · STEADY",
    modeClass: "is-cyan",
    traces: [
      "管廊主干稳态输送 · Redis 缓存命中率 99.3% · InnoDB 缓冲池命中 99.8%",
      "MCP 催化主塔空闲待命 · 5 座裂解限流阀压力正常 · 点击任意装置查看源码"
    ]
  },
  mcp: {
    qps: "4,120 QPS",
    lat: "38.6 ms",
    modeText: "MCP AGENT TRACE",
    modeClass: "is-cyan",
    traces: [
      "[STEP 1] U02 Redis Lua → EVALSHA {1, 3, 0} ALLOWED · 放行请求至主塔",
      "[STEP 2] U01 MCP 主塔 → JSON-RPC tools/call(query_readonly_sql)",
      "[STEP 3] JSqlParser AST 只读沙箱校验通过 → 路由至 U03 InnoDB 聚簇查询",
      "[STEP 4] 返回 18 行聚合数据 · Prompt Cache 命中 -68% Token 成本"
    ],
    cam: "tower"
  },
  spike: {
    qps: "12,480 QPS",
    lat: "41.8 ms",
    modeText: "SPIKE · 429 SHEDDING",
    modeClass: "is-amber",
    traces: [
      "[ALERT] 流量突增 4.4× · U02 Redis 裂解炉全负荷触发 ZSET 429 削峰",
      "[RESIZE] U04 ConcurrentHashMap 触发多线程 helpTransfer() · stride=16 协同搬迁",
      "[GUARD] 下游 U03 InnoDB 连接池受保护，零雪崩，核心 P99 稳住 < 45ms"
    ],
    cam: "furnace"
  },
  mvcc: {
    qps: "3,460 QPS",
    lat: "27.4 ms",
    modeText: "MVCC · GAP LOCK CHECK",
    modeClass: "is-red",
    traces: [
      "[SNAPSHOT] 普通 SELECT 走 ReadView + Undo Log 版本链，全程无锁零阻塞",
      "[CONTENTION] T1 & T2 并发 SELECT ... FOR UPDATE 持有 Gap Lock (10, 20)",
      "[FIX] 建议改为 INSERT ON DUPLICATE KEY UPDATE 或 RC 隔离级别根治死锁"
    ],
    cam: "silos"
  }
};

let traceIdx = 0;
let traceTimer = 0;

function setSimMode(nextMode) {
  simMode = SIM_PROFILES[nextMode] ? nextMode : "nominal";
  const prof = SIM_PROFILES[simMode];
  document.querySelectorAll(".sim-mode-btn").forEach((b) => {
    b.classList.toggle("is-active", b.getAttribute("data-sim") === simMode);
  });
  teleQps.textContent = prof.qps;
  teleLat.textContent = prof.lat;
  teleMode.textContent = prof.modeText;
  teleMode.className = "tele-val " + prof.modeClass;
  traceIdx = 0;
  traceTimer = 0;
  teleTrace.textContent = prof.traces[0];

  if (prof.cam && CAM_PRESETS[prof.cam]) {
    const p = CAM_PRESETS[prof.cam];
    flyTo(p.pos, p.target);
    document.querySelectorAll(".cam-btn").forEach((b) => {
      b.classList.toggle("is-active", b.getAttribute("data-cam") === prof.cam);
    });
    setAutoOrbit(false);
  }
}

document.querySelectorAll(".sim-mode-btn[data-sim]").forEach((btn) => {
  btn.addEventListener("click", () => setSimMode(btn.getAttribute("data-sim")));
});

/* ==========================================================
 * 11. Main 60fps Render Loop & Resize Handling
 * ========================================================== */
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
  lastTime = now;
  const t = now * 0.001;

  // Smooth inertial camera orbit & fly-to damping
  if (autoOrbit && !isDown) {
    desiredSph.theta += dt * 0.065;
  }
  const damp = 1 - Math.exp(-dt * 4.8);
  sph.theta += (desiredSph.theta - sph.theta) * damp;
  sph.phi   += (desiredSph.phi - sph.phi) * damp;
  sph.r     += (desiredSph.r - sph.r) * damp;
  camTarget.lerp(desiredTarget, damp);

  camera.position.set(
    camTarget.x + sph.r * Math.sin(sph.phi) * Math.sin(sph.theta),
    camTarget.y + sph.r * Math.cos(sph.phi),
    camTarget.z + sph.r * Math.sin(sph.phi) * Math.cos(sph.theta)
  );
  camera.lookAt(camTarget);

  // Pulsing crimson aircraft warning beacons atop high towers & flare stacks
  for (let i = 0; i < beacons.length; i++) {
    const b = beacons[i];
    const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + b.phase), 2);
    b.sprite.material.opacity = pulse;
    const sc = 3.8 + pulse * 2.4;
    b.sprite.scale.set(sc, sc, 1);
  }

  // Animate rising soft steam plumes from furnace stacks & flare chimneys
  const posAttr = steamGeo.attributes.position;
  for (let i = 0; i < STEAM_COUNT; i++) {
    const m = steamMeta[i];
    m.age = (m.age + dt * m.speed * (simMode === "spike" ? 1.55 : 1.0)) % 1;
    const rise = m.age * 20;
    const sway = Math.sin(t * 0.7 + i) * m.age * 1.8;
    posAttr.setXYZ(
      i,
      m.anchor.x + m.age * m.driftX + sway,
      m.anchor.y + rise,
      m.anchor.z + m.age * m.driftZ
    );
  }
  posAttr.needsUpdate = true;

  // Animate luminous telemetry packets racing along 3D overhead pipes!
  const speedMult = simMode === "spike" ? 2.4 : simMode === "mcp" ? 1.5 : 1.0;
  for (let i = 0; i < packets.length; i++) {
    const pk = packets[i];
    pk.u = (pk.u + dt * pk.baseSpeed * speedMult) % 1;
    const pos = samplePolyline(pk.path.pts, pk.u);
    pk.sprite.position.copy(pos);

    const highlighted = simMode === "nominal" || pk.path.role === simMode;
    if (simMode === "spike" && pk.path.role === "spike") {
      pk.sprite.material.map = texGlowAmber;
      pk.sprite.scale.set(3.8, 3.8, 1);
      pk.sprite.material.opacity = 1.0;
    } else if (simMode === "mvcc" && pk.path.role === "mvcc") {
      pk.sprite.material.map = i % 2 === 0 ? texGlowRed : texGlowCyan;
      pk.sprite.scale.set(3.5, 3.5, 1);
      pk.sprite.material.opacity = 1.0;
    } else {
      pk.sprite.material.map = highlighted ? texGlowCyan : texGlowCyan;
      const sc = highlighted ? 3.1 : 1.6;
      pk.sprite.scale.set(sc, sc, 1);
      pk.sprite.material.opacity = highlighted ? 0.95 : 0.28;
    }
  }

  // Dynamic furnace glow & ConcurrentHashMap bucket silo migration wave
  ptFurnace.intensity = (simMode === "spike" ? 185 : 125) + Math.sin(t * 3.8) * 14;
  ptInno.intensity = (simMode === "mvcc" ? 150 : 85) + Math.sin(t * 4.5) * 18;
  for (let i = 0; i < siloHighlights.length; i++) {
    const sh = siloHighlights[i];
    if (simMode === "spike") {
      const wave = Math.sin(t * 6.0 - sh.index * 0.45);
      sh.mesh.material.color.setHex(wave > 0.25 ? 0xf5b841 : 0x6ce6ff);
    } else {
      sh.mesh.material.color.setHex(0x3b86b8);
    }
  }

  // Gentle selection ring pulse
  if (selectedUnitId) {
    selectRing.material.opacity = 0.55 + 0.30 * Math.sin(t * 3.2);
  }

  // Cycle telemetry trace message every 3.4s
  traceTimer += dt;
  if (traceTimer > 3.4) {
    traceTimer = 0;
    const traces = SIM_PROFILES[simMode].traces;
    traceIdx = (traceIdx + 1) % traces.length;
    teleTrace.textContent = traces[traceIdx];
  }

  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.__foundryState = () => ({
  simMode,
  selectedUnitId,
  autoOrbit,
  drawCalls: renderer.info.render.calls,
  triangles: renderer.info.render.triangles,
  camPos: camera.position.toArray().map((n) => Number(n.toFixed(1)))
});

requestAnimationFrame(animate);
