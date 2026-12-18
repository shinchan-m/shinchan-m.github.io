/**
 * MJC // KNOWLEDGE REFINERY v3.0 — Cinema-Grade WebGL2 Engine & Backend Learning Control Room
 * Real-Time Planar Wet-Asphalt Reflections · 2048 PCFSoft Shadows · Depth SSAO · 6-Point DSLR Star-Glare
 * 6-Zone Physical Knowledge Twin: 36 Flashcard Checkpoints · 30 Drills · 5-Q Mock Exam · 6 Code Walkthroughs
 */
import * as THREE from "./vendor/three.module.min.js";
import { ZONES, WALKTHROUGHS } from "./learning-data.js";
import { createCinemaSkyMaterial, createSteamTexture, createSteamPlumeMaterial, createSparkTexture, createHeatmapPillarMaterial, CinemaRenderPipeline } from "./textures-bloom.js";
import { buildRefineryPlant } from "./plant-builder.js";

const canvas = document.getElementById("refinery-canvas");
if (!canvas) throw new Error("Missing #refinery-canvas");

/* ==========================================================
 * 1. Persistent Personal Learning Store (localStorage)
 * ========================================================== */
const STORAGE_KEY = "mjc-knowledge-refinery-v2";

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function loadStore() {
  const fallback = {
    checked: {
      "juc-1": true, "juc-2": true, "juc-3": true,
      "db-1": true, "db-3": true,
      "rd-1": true, "rd-5": true,
      "ai-1": true, "ai-4": true,
      "inf-1": true, "inf-3": true,
      "sys-1": true
    },
    drillsPassed: {},
    drillsWrong: {},
    pomodoros: 0,
    daily: {},
    notes: {
      juc: "重点复盘：sizeCtl 在扩容时的位运算含义，以及 JDK 8 computeIfAbsent 同桶死锁原因。",
      innodb: "记住 RR 下“快照读不加锁，当前读更新后改写 DB_TRX_ID 会突破旧 ReadView”。"
    }
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      checked: parsed.checked || fallback.checked,
      drillsPassed: parsed.drillsPassed || {},
      drillsWrong: parsed.drillsWrong || {},
      pomodoros: Number(parsed.pomodoros || 0),
      daily: parsed.daily || {},
      notes: parsed.notes || fallback.notes,
      bestExam: parsed.bestExam || null
    };
  } catch {
    return fallback;
  }
}

let store = loadStore();
function saveStore() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch {} }
try { if (!localStorage.getItem(STORAGE_KEY)) saveStore(); } catch {}
function bumpDaily(field) {
  const k = todayKey();
  if (!store.daily[k]) store.daily[k] = { checks: 0, drills: 0, pomodoros: 0 };
  store.daily[k][field] = (store.daily[k][field] || 0) + 1;
}
function getTodayStats() { return store.daily[todayKey()] || { checks: 0, drills: 0, pomodoros: 0 }; }
function getLearningStreak() {
  const dayActive = (offset) => {
    const dtObj = new Date(Date.now() - offset * 86400000);
    const dk = `${dtObj.getFullYear()}-${String(dtObj.getMonth() + 1).padStart(2, "0")}-${String(dtObj.getDate()).padStart(2, "0")}`;
    const stD = store.daily?.[dk];
    return !!stD && ((stD.checks || 0) + (stD.drills || 0) + (stD.pomodoros || 0)) > 0;
  };
  let start = dayActive(0) ? 0 : dayActive(1) ? 1 : -1;
  if (start < 0) return 0;
  let streak = 0;
  for (let d = start; d < 60; d++) {
    if (dayActive(d)) streak++;
    else break;
  }
  return streak;
}

function getZoneMastery(zoneId) {
  const z = ZONES[zoneId];
  if (!z) return { done: 0, total: 0, pct: 0, drillsOk: 0, drillsTotal: 0, wrong: 0 };
  const total = z.checklist.length;
  let done = 0, drillsOk = 0, wrong = 0;
  for (const item of z.checklist) if (store.checked[item.id]) done++;
  const drillsTotal = (z.drills || []).length;
  for (let i = 0; i < drillsTotal; i++) {
    const dk = `${zoneId}-${i}`;
    if (store.drillsPassed[dk]) drillsOk++;
    if (store.drillsWrong[dk]) wrong++;
  }
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0, drillsOk, drillsTotal, wrong };
}

function getGlobalMastery() {
  let done = 0, total = 0, drillsOk = 0, drillsTotal = 0;
  for (const z of Object.values(ZONES)) {
    total += z.checklist.length;
    for (const item of z.checklist) if (store.checked[item.id]) done++;
    drillsTotal += z.drills.length;
    z.drills.forEach((_, idx) => { if (store.drillsPassed[`${z.id}-${idx}`]) drillsOk++; });
  }
  return {
    done, total,
    pct: total ? Math.round((done / total) * 100) : 0,
    drillsOk, drillsTotal,
    wrongCount: Object.keys(store.drillsWrong || {}).length
  };
}

/* ==========================================================
 * 2. Camera Presets (6 Telephoto 28° Hasselblad Refinery Angles)
 * ========================================================== */
const CAM_PRESETS = {
  aerial:    { pos: [0, 58, 186],     target: [0, 22, -26],  fov: 28 },
  tower:     { pos: [46, 36, 96],     target: [-28, 42, -24], fov: 26 },
  furnace:   { pos: [86, 36, 28],     target: [29, 15, -23],  fov: 25 },
  boulevard: { pos: [0, 5.4, 76],     target: [0, 11.4, -24], fov: 34 },
  tanks:     { pos: [88, 38, 136],    target: [8, 12, 58],    fov: 30 },
  harbor:    { pos: [-92, 84, 138],   target: [6, 10, -118],  fov: 31 }
};

/* ==========================================================
 * 3. WebGL2 Renderer, 2048 Shadows, PMREM & Cinema Pipeline
 * ========================================================== */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;

const pipeline = new CinemaRenderPipeline(renderer, window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1f30);
scene.fog = new THREE.FogExp2(0x0a1f30, 0.0028);

const camera = new THREE.PerspectiveCamera(28, window.innerWidth / window.innerHeight, 0.8, 1600);
const reflectCam = new THREE.PerspectiveCamera(28, window.innerWidth / window.innerHeight, 0.8, 1600);
const reflectClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.02);
const _reflVP = new THREE.Matrix4();

/* Balanced Leica-Grade Platinum-Sapphire Architectural PMREM Studio Dome (crisp sheen, zero blown-out white!) */
(function buildPMREM() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x061420);
  const strip = (hex, mult, x, y, z, sx, sy, sz) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(sx, sy, sz),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(mult), toneMapped: false })
    );
    m.position.set(x, y, z);
    env.add(m);
  };
  // Controlled platinum overhead softbox sky canopy
  strip(0xdaf4ff, 2.0, -22, 30, -14, 30, 1.4, 10);
  strip(0xaeeaff, 1.9,  24, 30,  18, 32, 1.4, 10);
  strip(0xc8ecff, 1.6,   0, 34,   0, 22, 1.2, 22);
  // Crisp 360° industrial horizon light-ring reflections
  strip(0x3a82b0, 1.4,   0, 14, -42, 88, 10, 1);
  strip(0x34749c, 1.2,   0, 12,  44, 88, 8, 1);
  strip(0x3478a2, 1.15, -44, 14,  0, 1, 10, 88);
  strip(0x3a7ea8, 1.15,  44, 14,  0, 1, 10, 88);
  // Warm golden-amber sodium industrial bounce bands (warm/cool luxury metallic split!)
  strip(0xffa846, 2.3,  36,  7, -18, 22, 4.6, 18);
  strip(0xff8c30, 1.7, -34,  6,  22, 18, 3.8, 18);
  const rt = pmrem.fromScene(env, 0.028);
  pmrem.dispose();
  scene.environment = rt.texture;
})();

/* Procedural GLSL Nocturnal Coastal Cloud-Deck Sky Dome (Light-Polluted Refinery Underglow + Drifting Clouds!) */
const skyMat = createCinemaSkyMaterial();
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(620, 48, 28), skyMat);
scene.add(skyDome);

/* ==========================================================
 * 4. 16-Light Chiaroscuro Architectural Studio Rig (Noble Zhenhai Luminance!)
 * ========================================================== */
const hemiLight = new THREE.HemisphereLight(0x74bce6, 0x0d1f2e, 0.95);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xdcf2ff, 1.78);
keyLight.position.set(68, 108, 62);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 20;
keyLight.shadow.camera.far = 330;
keyLight.shadow.camera.left = -122;
keyLight.shadow.camera.right = 122;
keyLight.shadow.camera.top = 122;
keyLight.shadow.camera.bottom = -122;
keyLight.shadow.bias = -0.0004;
keyLight.shadow.normalBias = 0.045;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x4c98c8, 0.88);
rimLight.position.set(-78, 56, -70);
scene.add(rimLight);

const warmRimLight = new THREE.DirectionalLight(0xffb46c, 0.48);
warmRimLight.position.set(82, 32, -55);
scene.add(warmRimLight);

// 6 Hero Zone Floodlights + 8 Architectural Corridor/Apron Pools -> Crisp Luxury Contrast!
const zoneLights = {};
const zoneLightSpecs = {
  juc:    { color: 0x9ce8ff, pos: [-16, 42, -12], base: 138, dist: 102 },
  innodb: { color: 0xffb264, pos: [-18, 32,  28], base: 128, dist: 96 },
  redis:  { color: 0xff8a28, pos: [ 30, 18, -20], base: 215, dist: 98 },
  agent:  { color: 0x82f0da, pos: [ 42, 38,  32], base: 132, dist: 98 },
  infra:  { color: 0x88ccff, pos: [-28, 30,  64], base: 122, dist: 94 },
  system: { color: 0xb6c6ff, pos: [ 32, 30,  64], base: 132, dist: 96 }
};
for (const [id, spec] of Object.entries(zoneLightSpecs)) {
  const pl = new THREE.PointLight(spec.color, spec.base, spec.dist, 1.42);
  pl.position.set(...spec.pos);
  scene.add(pl);
  zoneLights[id] = { light: pl, baseColor: new THREE.Color(spec.color), base: spec.base, alarmUntil: 0, surgeUntil: 0 };
}

// 10 Dedicated High-Mast Boulevard, Foreground & Upper-Tower Platinum Floodlights (Photo-1 luminous carpet!)
[
  [0xdcf4ff, [  0, 26,  98],  96, 94],
  [0xdcf4ff, [  0, 24,  58],  92, 90],
  [0xdcf4ff, [  0, 24,  10],  90, 90],
  [0xdcf4ff, [  0, 24, -36],  94, 90],
  [0xc6ecff, [-28, 56, -24],  96, 90],
  [0xd0f2ff, [ 28, 48,  20],  88, 86],
  [0xccecff, [-30, 22,  96],  92, 86],
  [0xccecff, [ 30, 22,  96],  92, 86],
  [0xcce6ff, [-32, 22,  58],  84, 84],
  [0xffb868, [ 30, 28, -28], 112, 82]
].forEach(([hex, pos, intensity, dist]) => {
  const fl = new THREE.PointLight(hex, intensity, dist, 1.44);
  fl.position.set(...pos);
  scene.add(fl);
});

/* ==========================================================
 * 5. Build High-Detail 360m Mechanical Plant
 * ========================================================== */
const CLEAR_CAMS = [
  ...Object.values(CAM_PRESETS).map((p) => p.pos),
  ...Object.values(ZONES).map((z) => z.camPos),
  ...Object.values(WALKTHROUGHS).flatMap((w) => w.steps.map((s) => s.camPos))
];
const plant = buildRefineryPlant(scene, pipeline.rtReflect.texture, CLEAR_CAMS);

/* ==========================================================
 * 6. Steam Plumes, GPU Rain Curtain & Luminous Pipeline Pulses
 * ========================================================== */
const steamTex = createSteamTexture();
const STEAM_COUNT = 540;
const steamGeo = new THREE.BufferGeometry();
const steamPos = new Float32Array(STEAM_COUNT * 3);
const steamAges = new Float32Array(STEAM_COUNT);
const steamSeeds = new Float32Array(STEAM_COUNT);
const steamMeta = [];
for (let i = 0; i < STEAM_COUNT; i++) {
  const anchor = plant.steamAnchors[i % plant.steamAnchors.length];
  const age0 = Math.random();
  steamMeta.push({ anchor, age: age0, speed: 0.048 + Math.random() * 0.064, driftX: 8.5 + Math.random() * 12.5, driftZ: -2.2 + Math.random() * 4.4 });
  steamPos[i * 3] = anchor.x; steamPos[i * 3 + 1] = anchor.y; steamPos[i * 3 + 2] = anchor.z;
  steamAges[i] = age0;
  steamSeeds[i] = Math.random();
}
steamGeo.setAttribute("position", new THREE.BufferAttribute(steamPos, 3));
steamGeo.setAttribute("aAge", new THREE.BufferAttribute(steamAges, 1));
steamGeo.setAttribute("aSeed", new THREE.BufferAttribute(steamSeeds, 1));
const steamMat = createSteamPlumeMaterial(steamTex);
const steamPoints = new THREE.Points(steamGeo, steamMat);
scene.add(steamPoints);

/* Rising Glowing Golden Ember Sparks curling upward from Live Flare Tips into Midnight Sky! */
const EMBER_COUNT = 96;
const emberGeo = new THREE.BufferGeometry();
const emberPos = new Float32Array(EMBER_COUNT * 3);
const emberMeta = [];
for (let i = 0; i < EMBER_COUNT; i++) {
  const fl = plant.flares[i % Math.max(1, plant.flares.length)];
  const baseP = fl ? fl.core.position : new THREE.Vector3(44, 65, 12);
  emberMeta.push({ base: baseP, age: Math.random(), speed: 0.24 + Math.random() * 0.28, sway: (Math.random() - 0.5) * 4.2, driftX: 4.5 + Math.random() * 6.0 });
  emberPos[i * 3] = baseP.x; emberPos[i * 3 + 1] = baseP.y; emberPos[i * 3 + 2] = baseP.z;
}
emberGeo.setAttribute("position", new THREE.BufferAttribute(emberPos, 3));
const sparkTex = createSparkTexture();
const emberPoints = new THREE.Points(emberGeo, new THREE.PointsMaterial({ map: sparkTex, color: new THREE.Color(4.5, 2.2, 0.72), size: 1.45, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
scene.add(emberPoints);

const RAIN_COUNT = 1500;
const rainPositions = new Float32Array(RAIN_COUNT * 6);
const rainSpeeds = new Float32Array(RAIN_COUNT);
for (let i = 0; i < RAIN_COUNT; i++) {
  const rx = (Math.random() - 0.5) * 190, ry = Math.random() * 95, rz = (Math.random() - 0.5) * 210 + 18;
  rainSpeeds[i] = 52 + Math.random() * 28;
  const idx = i * 6;
  rainPositions[idx] = rx; rainPositions[idx + 1] = ry; rainPositions[idx + 2] = rz;
  rainPositions[idx + 3] = rx - 0.34; rainPositions[idx + 4] = ry - 2.6; rainPositions[idx + 5] = rz - 0.14;
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0x9ad8ee, transparent: true, opacity: 0.135, depthWrite: false }));
rainLines.visible = false;
scene.add(rainLines);

/* Subtle Light-Caught Nocturnal Coastal Mist Motes drifting gently high above the wet ground mirror (y = 8..42m) */
const MOTE_COUNT = 160;
const moteGeo = new THREE.BufferGeometry();
const motePos = new Float32Array(MOTE_COUNT * 3);
const moteMeta = [];
for (let i = 0; i < MOTE_COUNT; i++) {
  const mx = (Math.random() - 0.5) * 108, my = 8.5 + Math.random() * 34, mz = -58 + Math.random() * 142;
  motePos[i * 3] = mx; motePos[i * 3 + 1] = my; motePos[i * 3 + 2] = mz;
  moteMeta.push({ x0: mx, y0: my, z0: mz, vx: 0.45 + Math.random() * 0.65, ph: Math.random() * Math.PI * 2 });
}
moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
const airMotes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ map: steamTex, color: 0x8ec8e8, size: 2.2, transparent: true, opacity: 0.065, blending: THREE.AdditiveBlending, depthWrite: false }));
scene.add(airMotes);

/* Live HDR Telemetry Filaments Racing Strictly Along Orthogonal Steel Pipe Bridges (ZERO mid-air diagonals!) */
const FLOW_PATHS = [
  { role: "mcp",     pts: [[-10.5, 10.6, 84], [-10.5, 10.6, -46], [10.5, 10.6, -46], [10.5, 10.6, 42], [-10.5, 10.6, 42], [-10.5, 10.6, 84]] },
  { role: "spike",   pts: [[ 10.5, 13.1, -72], [10.5, 13.1, -2], [54, 13.1, -2], [54, 13.1, 42], [10.5, 13.1, 42], [10.5, 13.1, 84], [-10.5, 13.1, 84], [-10.5, 13.1, -2]] },
  { role: "mvcc",    pts: [[-10.5, 13.1, 84], [-10.5, 13.1, 42], [-54, 13.1, 42], [-54, 13.1, -2], [-10.5, 13.1, -2], [-10.5, 13.1, 84]] },
  { role: "nominal", pts: [[-54, 10.6, -2], [54, 10.6, -2], [10.5, 10.6, -2], [10.5, 10.6, -72], [-10.5, 10.6, -72], [-10.5, 10.6, 84]] }
].map((fp) => ({ role: fp.role, pts: fp.pts.map((p) => new THREE.Vector3(...p)) }));

const _pVec = new THREE.Vector3(), _pNext = new THREE.Vector3();
function samplePolyline(pts, u, out) {
  const segs = pts.length - 1;
  const scaled = (((u % 1) + 1) % 1) * segs;
  const i = Math.min(segs - 1, Math.floor(scaled));
  return out.lerpVectors(pts[i], pts[i + 1], scaled - i);
}

const pulseGeo = new THREE.BoxGeometry(0.09, 0.07, 1.8);
const pulseDummy = new THREE.Object3D();
const pulseColor = new THREE.Color();
const pulses = [];
FLOW_PATHS.forEach((fp, pIdx) => {
  for (let k = 0; k < 12; k++) {
    pulses.push({ path: fp, u: k / 12 + pIdx * 0.06, speed: 0.042 + (k % 3) * 0.011 });
  }
});
const pulseInstMesh = new THREE.InstancedMesh(
  pulseGeo,
  new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
  pulses.length
);
pulseInstMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(pulseInstMesh);

/* ==========================================================
 * 7. Interactive 6-Zone Hitboxes & Knowledge Twin Ground Rings
 * ========================================================== */
const pickTargets = [];
const zoneRings = {};
const HITBOXES = [
  { id: "juc",    pos: [-28, 28, -24], size: [34, 58, 30] },
  { id: "redis",  pos: [ 30, 16, -22], size: [38, 32, 30] },
  { id: "innodb", pos: [-30, 19,  22], size: [34, 40, 30] },
  { id: "agent",  pos: [ 30, 25,  22], size: [36, 50, 30] },
  { id: "infra",  pos: [-28, 10,  62], size: [34, 20, 28] },
  { id: "system", pos: [ 30, 12,  62], size: [36, 24, 30] }
];
const matInvis = new THREE.MeshBasicMaterial({ visible: false });

HITBOXES.forEach((hb) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...hb.size), matInvis);
  m.position.set(...hb.pos);
  m.userData.zoneId = hb.id;
  scene.add(m);
  pickTargets.push(m);

  const z = ZONES[hb.id];
  const rMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(z.accentInt).multiplyScalar(1.6), side: THREE.DoubleSide, transparent: true, opacity: 0.22, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(z.ringRadius - 0.24, z.ringRadius, 60), rMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(...z.ringPos);
  scene.add(ring);
  // Delicate Fresnel + scanline holographic architectural heatmap aura (visible when Mastery Heatmap Mode 'M' is active!)
  const pMat = createHeatmapPillarMaterial();
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(z.ringRadius * 0.88, z.ringRadius * 0.96, 52, 40, 1, true), pMat);
  pillar.position.set(z.ringPos[0], 26, z.ringPos[2]);
  pillar.visible = false;
  scene.add(pillar);
  zoneRings[hb.id] = { mesh: ring, mat: rMat, pillar, pMat, baseColor: new THREE.Color(z.accentInt) };
});

let heatmapMode = false;
function setHeatmapMode(on) {
  heatmapMode = !!on;
  const hbBtn = document.getElementById("radar-heatmap-btn");
  if (hbBtn) hbBtn.textContent = heatmapMode ? "🔥 热力图: ON (M)" : "🔥 3D 薄弱热力图 (M)";
  if (teleMode && !activeWalkthrough) {
    teleMode.textContent = heatmapMode ? "HEATMAP · 薄弱考点热力分布" : "NOMINAL · 稳态运行";
    teleMode.style.color = heatmapMode ? "#ff9b54" : "";
  }
  if (teleHint && !activeWalkthrough) {
    teleHint.textContent = heatmapMode
      ? "🔥 3D 知识热力图已开启：红橙脉冲=薄弱/错题厂区，青蓝=进阶中，翠绿=已攻克（按 M 关闭）"
      : "点击任意 3D 厂区开启考点打卡、面试压测，或启动下方全链路代码教学。";
  }
}

/* Dynamic Rising Holographic Architecture Beacon Ring + 3D Inter-Zone Data-Stream Arc for Code Walkthroughs! */
const walkRingMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 5.2, 6.4), transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const walkRing = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.18, 8, 56), walkRingMat);
walkRing.rotation.x = Math.PI / 2;
walkRing.visible = false;
scene.add(walkRing);

const walkArcGroup = new THREE.Group();
walkArcGroup.visible = false;
scene.add(walkArcGroup);
const walkArcMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 4.4, 5.8), transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const walkArcHaloMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 2.8, 3.8), transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
let walkArcMesh = null;
let walkArcHaloMesh = null;
let walkArcCurve = null;
const walkArcPacketMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 7.2, 8.6), transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const walkArcPacketGeo = new THREE.SphereGeometry(0.68, 12, 10);
const walkArcPackets = [];
for (let k = 0; k < 6; k++) {
  const pk = new THREE.Mesh(walkArcPacketGeo, walkArcPacketMat);
  walkArcGroup.add(pk);
  walkArcPackets.push(pk);
}
function rebuildWalkArc(fromZoneId, toZoneId, colorHex) {
  if (walkArcMesh) { walkArcGroup.remove(walkArcMesh); walkArcMesh.geometry.dispose(); walkArcMesh = null; }
  if (walkArcHaloMesh) { walkArcGroup.remove(walkArcHaloMesh); walkArcHaloMesh.geometry.dispose(); walkArcHaloMesh = null; }
  walkArcCurve = null;
  const zA = ZONES[fromZoneId], zB = ZONES[toZoneId];
  if (!zA || !zB || fromZoneId === toZoneId) { walkArcGroup.visible = false; return; }
  const p0 = new THREE.Vector3(zA.ringPos[0], 26, zA.ringPos[2]);
  const p2 = new THREE.Vector3(zB.ringPos[0], 26, zB.ringPos[2]);
  const mid = p0.clone().lerp(p2, 0.5);
  mid.y = Math.min(66, 38 + p0.distanceTo(p2) * 0.26);
  walkArcCurve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
  walkArcMesh = new THREE.Mesh(new THREE.TubeGeometry(walkArcCurve, 40, 0.24, 10, false), walkArcMat);
  walkArcHaloMesh = new THREE.Mesh(new THREE.TubeGeometry(walkArcCurve, 40, 0.58, 10, false), walkArcHaloMat);
  walkArcMat.color.set(colorHex).multiplyScalar(2.6);
  walkArcHaloMat.color.set(colorHex).multiplyScalar(1.4);
  walkArcPacketMat.color.set(colorHex).multiplyScalar(5.0);
  walkArcGroup.add(walkArcMesh, walkArcHaloMesh);
  walkArcGroup.visible = true;
}

/* ==========================================================
 * 8. Atmosphere Moods (Night / Rain / Dawn) & Fidelity Toggle
 * ========================================================== */
let activeMood = "night";
function setAtmosphereMood(mood) {
  if (!["night", "rain", "dawn"].includes(mood)) mood = "night";
  activeMood = mood;

  if (mood === "dawn") {
    skyMat.uniforms.uZenithColor.value.setHex(0x0c1b36);
    skyMat.uniforms.uMidColor.value.setHex(0x234268);
    skyMat.uniforms.uHorizonColor.value.setHex(0x886458);
    skyMat.uniforms.uCloudGlow.value.setHex(0xae7f6c);
    skyMat.uniforms.uWarmGlow.value.setHex(0xc88254);
    skyMat.uniforms.uCloudCover.value = 0.54;
    skyMat.uniforms.uStarVis.value = 0.10;
    scene.background.setHex(0x162538);
    scene.fog.color.setHex(0x18283c);
    scene.fog.density = 0.0018;
    plant.outerApron.material.color.setHex(0x162538);
    plant.groundMat.uniforms.uFogColor.value.setHex(0x18283c);
    plant.groundMat.uniforms.uFogDensity.value = 0.0018;
    plant.groundMat.uniforms.uReflectBoost.value = 0.80;
    plant.groundMat.uniforms.uRainAmp.value = 0.0014;
    plant.groundMat.uniforms.uAmbientTint.value.setHex(0x3a5d7a);
    hemiLight.color.setHex(0x88c0e6); hemiLight.groundColor.setHex(0x152838); hemiLight.intensity = 1.24;
    keyLight.color.setHex(0xffd8b4); keyLight.intensity = 1.92;
    rainLines.visible = false;
    plant.matMistCone.uniforms.uOpacity.value = 0.036;
    plant.matVolBeam.uniforms.uOpacity.value = 0.072;
    plant.harborWaterMat.uniforms.uSkyColor.value.setHex(0x3a526e);
    plant.harborWaterMat.uniforms.uSunriseGlow.value = 1.0;
    plant.harborWaterMat.uniforms.uFogColor.value.setHex(0x18283c);
    plant.harborWaterMat.uniforms.uFogDensity.value = 0.0018;
    pipeline.matTonemap.uniforms.uExposure.value = 1.28;
    pipeline.matTonemap.uniforms.uHazeColor.value.setHex(0x28435d);
    pipeline.matTonemap.uniforms.uHazeStrength.value = 0.68;
  } else if (mood === "rain") {
    skyMat.uniforms.uZenithColor.value.setHex(0x050e18);
    skyMat.uniforms.uMidColor.value.setHex(0x0b1f31);
    skyMat.uniforms.uHorizonColor.value.setHex(0x183f58);
    skyMat.uniforms.uCloudGlow.value.setHex(0x285d7d);
    skyMat.uniforms.uWarmGlow.value.setHex(0x46342a);
    skyMat.uniforms.uCloudCover.value = 0.74;
    skyMat.uniforms.uStarVis.value = 0.0;
    scene.background.setHex(0x05121d);
    scene.fog.color.setHex(0x05121d);
    scene.fog.density = 0.0024;
    plant.outerApron.material.color.setHex(0x05121d);
    plant.groundMat.uniforms.uFogColor.value.setHex(0x05121d);
    plant.groundMat.uniforms.uFogDensity.value = 0.0024;
    plant.groundMat.uniforms.uReflectBoost.value = 1.06; // Liquid obsidian wet rain asphalt mirror!
    plant.groundMat.uniforms.uRainAmp.value = 0.0026;
    plant.groundMat.uniforms.uAmbientTint.value.setHex(0x1e3e54);
    hemiLight.color.setHex(0x64a8d2); hemiLight.groundColor.setHex(0x0a1926); hemiLight.intensity = 0.90;
    keyLight.color.setHex(0xc8ecff); keyLight.intensity = 1.68;
    rainLines.visible = true;
    plant.matMistCone.uniforms.uOpacity.value = 0.105;
    plant.matVolBeam.uniforms.uOpacity.value = 0.195;
    plant.harborWaterMat.uniforms.uSkyColor.value.setHex(0x123247);
    plant.harborWaterMat.uniforms.uSunriseGlow.value = 0.0;
    plant.harborWaterMat.uniforms.uFogColor.value.setHex(0x05121d);
    plant.harborWaterMat.uniforms.uFogDensity.value = 0.0024;
    pipeline.matTonemap.uniforms.uExposure.value = 1.34;
    pipeline.matTonemap.uniforms.uHazeColor.value.setHex(0x123247);
    pipeline.matTonemap.uniforms.uHazeStrength.value = 0.88;
  } else {
    skyMat.uniforms.uZenithColor.value.setHex(0x05101c);
    skyMat.uniforms.uMidColor.value.setHex(0x0c2438);
    skyMat.uniforms.uHorizonColor.value.setHex(0x22526e);
    skyMat.uniforms.uCloudGlow.value.setHex(0x367494);
    skyMat.uniforms.uWarmGlow.value.setHex(0x623e2e);
    skyMat.uniforms.uCloudCover.value = 0.56;
    skyMat.uniforms.uStarVis.value = 0.24;
    scene.background.setHex(0x061522);
    scene.fog.color.setHex(0x061522);
    scene.fog.density = 0.0020;
    plant.outerApron.material.color.setHex(0x061522);
    plant.groundMat.uniforms.uFogColor.value.setHex(0x061522);
    plant.groundMat.uniforms.uFogDensity.value = 0.0020;
    plant.groundMat.uniforms.uReflectBoost.value = 0.90;
    plant.groundMat.uniforms.uRainAmp.value = 0.0016;
    plant.groundMat.uniforms.uAmbientTint.value.setHex(0x284c66);
    hemiLight.color.setHex(0x76bee8); hemiLight.groundColor.setHex(0x0d1f2e); hemiLight.intensity = 0.98;
    keyLight.color.setHex(0xe2f4ff); keyLight.intensity = 1.84;
    rainLines.visible = false;
    plant.matMistCone.uniforms.uOpacity.value = 0.068;
    plant.matVolBeam.uniforms.uOpacity.value = 0.135;
    plant.harborWaterMat.uniforms.uSkyColor.value.setHex(0x163b52);
    plant.harborWaterMat.uniforms.uSunriseGlow.value = 0.0;
    plant.harborWaterMat.uniforms.uFogColor.value.setHex(0x061522);
    plant.harborWaterMat.uniforms.uFogDensity.value = 0.0020;
    pipeline.matTonemap.uniforms.uExposure.value = 1.32;
    pipeline.matTonemap.uniforms.uHazeColor.value.setHex(0x163b52);
    pipeline.matTonemap.uniforms.uHazeStrength.value = 0.78;
  }
  document.querySelectorAll(".mood-btn[data-mood]").forEach((b) => {
    b.classList.toggle("is-active", b.getAttribute("data-mood") === mood);
  });
  const cmBtn = document.getElementById("btn-cinema-mood");
  if (cmBtn) {
    const moodNames = { night: "深海夜雾", rain: "细雨湿地", dawn: "蓝调拂晓" };
    cmBtn.textContent = `氛围: ${moodNames[mood] || "深海夜雾"} (L)`;
  }
}
const MOOD_CYCLE = ["night", "rain", "dawn"];
function cycleAtmosphereMood() {
  const next = MOOD_CYCLE[(MOOD_CYCLE.indexOf(activeMood) + 1) % MOOD_CYCLE.length];
  setAtmosphereMood(next);
}
document.querySelectorAll(".mood-btn[data-mood]").forEach((btn) => {
  btn.addEventListener("click", () => setAtmosphereMood(btn.getAttribute("data-mood")));
});
document.getElementById("btn-cinema-mood")?.addEventListener("click", cycleAtmosphereMood);
setAtmosphereMood("night");

let ultraFidelity = true;
const btnQuality = document.getElementById("btn-quality");
function setUltraFidelity(on) {
  ultraFidelity = !!on;
  pipeline.ultraMode = ultraFidelity;
  renderer.shadowMap.enabled = ultraFidelity;
  keyLight.castShadow = ultraFidelity;
  if (btnQuality) {
    btnQuality.setAttribute("aria-pressed", ultraFidelity ? "true" : "false");
    btnQuality.textContent = ultraFidelity ? "画质 ULTRA" : "画质 FAST";
  }
}
btnQuality?.addEventListener("click", () => setUltraFidelity(!ultraFidelity));

/* ==========================================================
 * 9. Inertial Spherical Camera + Orbit / Zoom / Raycasting
 * ========================================================== */
let autoOrbit = true;
let selectedZoneId = null;
let activeWalkthrough = null;
let walkStepIdx = 0;
let walkAutoPlay = false;
let walkAutoTimer = 0;
let activeTab = "checklist";

const camTarget = new THREE.Vector3(...CAM_PRESETS.aerial.target);
const desiredTarget = camTarget.clone();

function vecToSpherical(pos, target) {
  const off = new THREE.Vector3().subVectors(pos, target);
  const r = off.length();
  const phi = Math.acos(THREE.MathUtils.clamp(off.y / Math.max(0.001, r), -0.98, 0.98));
  const theta = Math.atan2(off.x, off.z);
  return { r, phi, theta };
}

const initSph = vecToSpherical(new THREE.Vector3(...CAM_PRESETS.aerial.pos), camTarget);
// Smooth IMAX opening drone descent on initial visit (instantly overridden by __snapCam or URL deep-links!)
const introSph = vecToSpherical(new THREE.Vector3(0, 74, 218), camTarget);
const sph = { ...introSph };
const desiredSph = { ...initSph };
let desiredFov = 28;

function flyTo(posArr, targetArr, fov = 28) {
  const t = new THREE.Vector3(...targetArr);
  const s = vecToSpherical(new THREE.Vector3(...posArr), t);
  desiredTarget.copy(t);
  let dTheta = ((s.theta - desiredSph.theta + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (dTheta < -Math.PI) dTheta += Math.PI * 2;
  desiredSph.theta += dTheta;
  desiredSph.phi = THREE.MathUtils.clamp(s.phi, 0.20, 1.72);
  desiredSph.r = THREE.MathUtils.clamp(s.r, 18, 280);
  desiredFov = THREE.MathUtils.clamp(Number(fov || 28), 22, 42);
}

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2(-9, -9);
const tooltip = document.getElementById("unit-tooltip");
let isDown = false, movedPx = 0, lastX = 0, lastY = 0, hoveredZoneId = null;

canvas.addEventListener("pointerdown", (e) => {
  if (e.button !== 0 && e.pointerType === "mouse") return;
  isDown = true; movedPx = 0; lastX = e.clientX; lastY = e.clientY;
  canvas.classList.add("is-dragging");
});

window.addEventListener("pointermove", (e) => {
  const rect = canvas.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  if (isDown) {
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    movedPx += Math.hypot(dx, dy);
    lastX = e.clientX; lastY = e.clientY;
    desiredSph.theta -= dx * 0.0052;
    desiredSph.phi = THREE.MathUtils.clamp(desiredSph.phi - dy * 0.0044, 0.20, 1.66);
    if (movedPx > 6) setAutoOrbit(false);
    tooltip.classList.remove("is-show");
    return;
  }

  if (e.target !== canvas || document.body.classList.contains("is-cinema")) {
    hoveredZoneId = null; canvas.classList.remove("is-hover"); tooltip.classList.remove("is-show");
    return;
  }

  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(pickTargets, false);
  const hitId = hits.length ? hits[0].object.userData.zoneId : null;
  hoveredZoneId = hitId;
  canvas.classList.toggle("is-hover", !!hitId);

  if (hitId && ZONES[hitId]) {
    const m = getZoneMastery(hitId);
    const nextCp = (ZONES[hitId].checklist || []).find((item) => !store.checked[item.id]);
    const subTxt = nextCp ? ` · 下一步: ${nextCp.title.slice(0, 14)}` : " · 已全部攻克";
    tooltip.innerHTML = `<em>${ZONES[hitId].short}</em><span>掌握 ${m.pct}% (${m.done}/${m.total})${m.wrong ? ` · ${m.wrong} 错题` : subTxt}</span>`;
    tooltip.style.left = `${e.clientX}px`; tooltip.style.top = `${e.clientY}px`;
    tooltip.classList.add("is-show");
  } else {
    tooltip.classList.remove("is-show");
  }
});

window.addEventListener("pointerup", () => {
  if (!isDown) return;
  isDown = false; canvas.classList.remove("is-dragging");
  if (movedPx < 6 && hoveredZoneId) openWorkstation(hoveredZoneId, true);
});

canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  desiredSph.r = THREE.MathUtils.clamp(desiredSph.r + e.deltaY * 0.075, 18, 280);
}, { passive: false });

/* ==========================================================
 * 10. Learning Workstation Drawer, Walkthroughs, Radar & Exam
 * ========================================================== */
const drawer = document.getElementById("workstation");
const wsCode = document.getElementById("ws-code");
const wsTitle = document.getElementById("ws-title");
const wsSub = document.getElementById("ws-sub");
const wsMasteryFill = document.getElementById("ws-mastery-fill");
const wsMasteryText = document.getElementById("ws-mastery-text");
const wsBody = document.getElementById("ws-body");
const wsLinks = document.getElementById("ws-links");
const globalPctEl = document.getElementById("global-pct");
const globalCountEl = document.getElementById("global-count");
const globalBarEl = document.getElementById("global-bar");
const teleMastery = document.getElementById("tele-mastery");
const teleDrills = document.getElementById("tele-drills");
const teleMode = document.getElementById("tele-mode");
const teleHint = document.getElementById("tele-hint");
const btnOrbit = document.getElementById("btn-orbit");
const walkPanel = document.getElementById("walkthrough-panel");
const wtBadge = document.getElementById("wt-badge");
const wtTitle = document.getElementById("wt-title");
const wtDesc = document.getElementById("wt-desc");
const wtCode = document.getElementById("wt-code");
const wtAutoBtn = document.getElementById("wt-auto");
const examPanel = document.getElementById("exam-panel");
const examProg = document.getElementById("exam-prog");
const examTimerEl = document.getElementById("exam-timer");
const examBody = document.getElementById("exam-body");

function setAutoOrbit(on) {
  autoOrbit = !!on;
  if (btnOrbit) {
    btnOrbit.setAttribute("aria-pressed", autoOrbit ? "true" : "false");
    btnOrbit.textContent = autoOrbit ? "巡航 ON" : "巡航 OFF";
  }
}

function syncMasteryUI() {
  const g = getGlobalMastery();
  if (globalPctEl) globalPctEl.textContent = `${g.pct}%`;
  if (globalCountEl) globalCountEl.textContent = `${g.done}/${g.total} 考点`;
  if (globalBarEl) globalBarEl.style.width = `${g.pct}%`;
  if (teleMastery) teleMastery.textContent = `${g.pct}% (${g.done}/${g.total})`;
  if (teleDrills) teleDrills.textContent = `${g.drillsOk} / ${g.drillsTotal} PASS`;

  document.querySelectorAll(".uq-btn[data-focus]").forEach((btn) => {
    const id = btn.getAttribute("data-focus");
    const m = getZoneMastery(id);
    const pctSpan = btn.querySelector(".uq-pct");
    if (pctSpan) pctSpan.textContent = `${m.pct}%`;
    btn.style.setProperty("--uq-pct", `${m.pct}%`);
    if (ZONES[id]?.accentHex) btn.style.setProperty("--uq-accent", ZONES[id].accentHex);
    btn.classList.toggle("is-active", id === selectedZoneId);
  });

  if (selectedZoneId && ZONES[selectedZoneId]) {
    const m = getZoneMastery(selectedZoneId);
    if (wsMasteryFill) wsMasteryFill.style.width = `${m.pct}%`;
    if (wsMasteryText) wsMasteryText.textContent = `本区掌握度 ${m.pct}% · ${m.done}/${m.total} 考点 · ${m.drillsOk}/${m.drillsTotal} 压测`;
    const tabCk = document.querySelector('.ws-tab[data-tab="checklist"]');
    const tabDr = document.querySelector('.ws-tab[data-tab="drill"]');
    if (tabCk) tabCk.innerHTML = `考点打卡<span class="ws-tab-cnt">${m.done}/${m.total}</span>`;
    if (tabDr) tabDr.innerHTML = `面试压测<span class="ws-tab-cnt">${m.drillsOk}/${m.drillsTotal}</span>`;
  }
}

function triggerZonePulse(zoneId, kind) {
  const zl = zoneLights[zoneId];
  if (!zl) return;
  const now = performance.now() * 0.001;
  if (kind === "alarm") zl.alarmUntil = now + 2.8;
  else zl.surgeUntil = now + 1.8;
}

let drillFilter = "all";
function renderWorkstationBody() {
  const z = ZONES[selectedZoneId];
  if (!z) return;
  document.querySelectorAll(".ws-tab").forEach((t) => t.classList.toggle("is-active", t.getAttribute("data-tab") === activeTab));

  if (activeTab === "checklist") {
    wsBody.innerHTML = `
      <p class="ws-desc">${z.summary}</p>
      <div class="check-list">
        ${z.checklist.map((item) => {
          const ok = !!store.checked[item.id];
          return `
            <label class="check-item ${ok ? "is-done" : ""}">
              <input type="checkbox" data-check-id="${item.id}" ${ok ? "checked" : ""}>
              <span class="check-box"></span>
              <span class="check-copy">
                <span class="check-title">${item.title}</span>
                ${item.hint ? `<span class="check-hint">${item.hint}</span>` : ""}
                <span class="check-tag">${item.tag}</span>
              </span>
            </label>`;
        }).join("")}
      </div>`;
    wsBody.querySelectorAll("input[data-check-id]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const id = cb.getAttribute("data-check-id");
        const prevPct = getZoneMastery(selectedZoneId).pct;
        if (cb.checked) { store.checked[id] = true; bumpDaily("checks"); triggerZonePulse(selectedZoneId, "surge"); }
        else delete store.checked[id];
        saveStore(); syncMasteryUI(); renderWorkstationBody();
        if (cb.checked && prevPct < 100 && getZoneMastery(selectedZoneId).pct === 100) {
          Object.keys(ZONES).forEach((zid) => triggerZonePulse(zid, "surge"));
          if (teleHint) teleHint.textContent = `🏆 恭喜攻克 ${ZONES[selectedZoneId].short} 100% 全部核心考点！`;
        }
      });
    });
  } else if (activeTab === "drill") {
    const zm = getZoneMastery(z.id);
    const unpassedCnt = zm.drillsTotal - zm.drillsOk;
    const filteredDrills = z.drills.map((d, dIdx) => ({ d, dIdx })).filter(({ dIdx }) => {
      const dk = `${z.id}-${dIdx}`;
      if (drillFilter === "todo") return !store.drillsPassed[dk];
      if (drillFilter === "wrong") return !!store.drillsWrong[dk];
      return true;
    });
    wsBody.innerHTML = `
      <div class="drill-intro">2027 实习级大厂高频深挖压测 · 答错将触发本区 3D 警报并自动记入错题本</div>
      <div class="drill-filter-row" role="group" aria-label="面试题筛选">
        <button type="button" class="df-btn${drillFilter === "all" ? " is-active" : ""}" data-df="all">全部 (${zm.drillsTotal})</button>
        <button type="button" class="df-btn${drillFilter === "todo" ? " is-active" : ""}" data-df="todo">未通过 (${unpassedCnt})</button>
        <button type="button" class="df-btn${drillFilter === "wrong" ? " is-active" : ""}" data-df="wrong">错题本 (${zm.wrong})</button>
      </div>
      <div class="drill-stack">
        ${filteredDrills.length ? filteredDrills.map(({ d, dIdx }) => {
          const passed = !!store.drillsPassed[`${z.id}-${dIdx}`];
          return `
            <div class="drill-card ${passed ? "is-passed" : ""}" data-drill-idx="${dIdx}">
              <div class="drill-q"><span class="drill-num">Q${dIdx + 1}</span><span>${d.q}</span></div>
              <div class="drill-opts">
                ${d.options.map((opt, oIdx) => `<button type="button" class="drill-opt" data-d="${dIdx}" data-o="${oIdx}"><span class="opt-key">${String.fromCharCode(65 + oIdx)}</span><span>${opt}</span></button>`).join("")}
              </div>
              <div class="drill-explain ${passed ? "is-show is-ok" : ""}" data-exp="${dIdx}">
                ${passed ? `<strong>✓ 已通过压测</strong> · ${d.explain}` : ""}
              </div>
            </div>`;
        }).join("") : `<div class="drill-empty">${drillFilter === "wrong" ? "本区错题本已清空 ✓" : "本区全部面试题已通过 ✓"}</div>`}
      </div>`;
    wsBody.querySelectorAll("[data-df]").forEach((b) => b.addEventListener("click", () => {
      drillFilter = b.getAttribute("data-df") || "all";
      renderWorkstationBody();
    }));
    wsBody.querySelectorAll(".drill-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dIdx = Number(btn.getAttribute("data-d")), oIdx = Number(btn.getAttribute("data-o"));
        const drill = z.drills[dIdx];
        const card = wsBody.querySelector(`.drill-card[data-drill-idx="${dIdx}"]`);
        const exp = wsBody.querySelector(`.drill-explain[data-exp="${dIdx}"]`);
        card.querySelectorAll(".drill-opt").forEach((b) => b.classList.remove("is-right", "is-wrong"));
        const dk = `${z.id}-${dIdx}`;
        if (oIdx === drill.answer) {
          btn.classList.add("is-right"); card.classList.add("is-passed");
          if (!store.drillsPassed[dk]) bumpDaily("drills");
          store.drillsPassed[dk] = true; delete store.drillsWrong[dk];
          saveStore(); syncMasteryUI(); triggerZonePulse(selectedZoneId, "surge");
          exp.className = "drill-explain is-show is-ok";
          exp.innerHTML = `<strong>✓ 压力测试通过</strong> · ${drill.explain}`;
        } else {
          btn.classList.add("is-wrong");
          store.drillsWrong[dk] = true; saveStore(); triggerZonePulse(selectedZoneId, "alarm");
          exp.className = "drill-explain is-show is-err";
          exp.innerHTML = `<strong>⚠ 触发故障警报（正确答案 ${String.fromCharCode(65 + drill.answer)} · 已记入错题本）</strong> · ${drill.explain}`;
        }
      });
    });
  } else {
    wsBody.innerHTML = `
      <div class="notes-wrap">
        <div class="notes-label">SHIFT LOG · 本厂区个人源码笔记 / 踩坑待复盘（自动保存至浏览器本地）</div>
        <textarea class="notes-area" id="ws-notes-area" rows="8" placeholder="记录你在这块源码/面试题上的思考、断点日志或待补齐薄弱项..."></textarea>
        <div class="notes-foot">
          <span class="notes-status" id="notes-status">已本地持久化</span>
          <button type="button" class="mini-btn" id="btn-export-log">导出档案 JSON</button>
        </div>
      </div>`;
    const ta = document.getElementById("ws-notes-area");
    ta.value = store.notes[z.id] || "";
    ta.addEventListener("input", () => {
      store.notes[z.id] = ta.value; saveStore();
      const st = document.getElementById("notes-status"); if (st) st.textContent = "已实时保存 ✓";
    });
    document.getElementById("btn-export-log")?.addEventListener("click", exportArchive);
  }
}

function exportArchive() {
  const blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = "mjc-knowledge-refinery-progress.json"; a.click();
  URL.revokeObjectURL(url);
}

function exportMarkdownReview(opts = {}) {
  const g = getGlobalMastery();
  const dateStr = todayKey();
  const lines = [
    `# MJC 2027 后端实习知识炼厂复盘报告 (${dateStr})`,
    "",
    `- **全局掌握度**：**${g.pct}%** (${g.done} / ${g.total} 核心考点)`,
    `- **面试压测通过**：**${g.drillsOk} / ${g.drillsTotal}**（当前待复测错题：${g.wrongCount} 道）`,
    `- **累计专注番茄**：${store.pomodoros || 0} 个 · **连续打卡**：${getLearningStreak()} 天`,
    ...(store.bestExam ? [`- **模拟面最高纪录**：**${store.bestExam.score} / 100**（${store.bestExam.grade} · ${store.bestExam.date}）`] : []),
    "",
    "## 一、六大厂区精通度总览",
    "",
    "| 厂区 | 主题 | 考点进度 | 压测通过 | 待攻克错题 |",
    "| --- | --- | --- | --- | --- |"
  ];
  for (const z of Object.values(ZONES)) {
    const m = getZoneMastery(z.id);
    lines.push(`| ${z.short} | ${z.title} | ${m.pct}% (${m.done}/${m.total}) | ${m.drillsOk}/${m.drillsTotal} | ${m.wrong} |`);
  }
  lines.push("", "## 二、待攻克薄弱考点清单（含核心速记提示）", "");
  let pendingCount = 0;
  for (const z of Object.values(ZONES)) {
    const unchecked = (z.checklist || []).filter((item) => !store.checked[item.id]);
    if (!unchecked.length) continue;
    lines.push(`### ${z.short} · ${z.title}`);
    unchecked.forEach((cp) => {
      pendingCount++;
      lines.push(`- [ ] **${cp.title}** \`${cp.tag}\` — ${cp.hint}`);
    });
    lines.push("");
  }
  if (!pendingCount) lines.push(`- 全部 ${g.total} 项核心考点已打卡完成！`, "");

  const wrongKeys = Object.keys(store.drillsWrong || {});
  if (wrongKeys.length) {
    lines.push("## 三、面试压测错题复盘本", "");
    wrongKeys.forEach((k) => {
      const [zid, idxStr] = k.split("-");
      const z = ZONES[zid], d = z?.drills[Number(idxStr)];
      if (z && d) lines.push(`- **【${z.short}】${d.q}**\n  - 解析：${d.explain}`);
    });
    lines.push("");
  }

  const noteEntries = Object.entries(store.notes || {}).filter(([, v]) => v && v.trim());
  if (noteEntries.length) {
    lines.push("## 四、厂区个人学习日志", "");
    noteEntries.forEach(([zid, txt]) => {
      const z = ZONES[zid];
      lines.push(`### ${z ? z.short : zid}`, "", txt.trim(), "");
    });
  }

  const md = lines.join("\n");
  if (!opts.dryRun) {
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `MJC-2027-Backend-Review-${dateStr}.md`; a.click();
    URL.revokeObjectURL(url);
    if (teleHint) teleHint.textContent = `📝 已导出 Markdown 复盘报告：MJC-2027-Backend-Review-${dateStr}.md`;
  }
  return md;
}

const ZONE_DOWNSTREAM = { juc: "innodb", innodb: "redis", redis: "agent", agent: "juc", infra: "system", system: "redis" };
const ZONE_UPSTREAM   = { juc: "agent",  innodb: "juc",   redis: "innodb", agent: "redis", infra: "innodb", system: "infra" };
const wsTopoEl = document.getElementById("ws-topo");
function openWorkstation(zoneId, shouldFly = true, initialDrillFilter = "all") {
  const z = ZONES[zoneId];
  if (!z) return;
  selectedZoneId = zoneId;
  drillFilter = initialDrillFilter;
  wsCode.textContent = z.zoneLabel; wsCode.style.color = z.accentHex;
  wsTitle.textContent = z.title; wsSub.textContent = z.subtitle;
  drawer.style.setProperty("--ws-accent", z.accentHex);
  if (wsTopoEl) {
    const up = ZONES[ZONE_UPSTREAM[zoneId]], dn = ZONES[ZONE_DOWNSTREAM[zoneId]];
    wsTopoEl.innerHTML = `
      ${up ? `<button type="button" class="ws-topo-btn" data-topo-zone="${up.id}" title="飞镜切至上游厂区">← 上游 <em>${up.short}</em></button>` : ""}
      ${dn ? `<button type="button" class="ws-topo-btn" data-topo-zone="${dn.id}" title="沿 3D 光弧飞镜切至下游厂区">下游 <em>${dn.short}</em> →</button>` : ""}`;
    wsTopoEl.querySelectorAll("[data-topo-zone]").forEach((b) => b.addEventListener("click", () => openWorkstation(b.getAttribute("data-topo-zone"), true)));
  }
  wsLinks.innerHTML = `
    <a class="ws-cta" href="${z.monographUrl}">${z.monographTitle} <span>→</span></a>
    ${z.extraUrl ? `<a class="ws-cta is-sub" href="${z.extraUrl}">${z.extraTitle} <span>↗</span></a>` : ""}`;
  drawer.classList.add("is-open"); drawer.setAttribute("aria-hidden", "false");
  syncMasteryUI(); renderWorkstationBody();
  if (!activeWalkthrough && ZONE_DOWNSTREAM[zoneId]) rebuildWalkArc(zoneId, ZONE_DOWNSTREAM[zoneId], z.accentHex);
  if (shouldFly) { setAutoOrbit(false); flyTo(z.camPos, z.focusPos); }
}

function closeWorkstation() {
  selectedZoneId = null;
  drawer.classList.remove("is-open"); drawer.setAttribute("aria-hidden", "true");
  if (!activeWalkthrough) { walkArcGroup.visible = false; walkArcCurve = null; }
  syncMasteryUI();
}
document.getElementById("ws-close")?.addEventListener("click", closeWorkstation);
document.querySelectorAll(".ws-tab[data-tab]").forEach((btn) => {
  btn.addEventListener("click", () => { activeTab = btn.getAttribute("data-tab"); renderWorkstationBody(); });
});

/* Zero-Dependency Single-Pass Industrial Code Syntax Highlighter for Walkthroughs */
function highlightWalkCode(raw) {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const tok = /(\/\/[^\n]*|--[^\n]*|#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(SELECT|FROM|WHERE|GROUP|BY|LIMIT|BEGIN|INSERT|INTO|VALUES|FOR|UPDATE|COMMIT|ROLLBACK|public|private|final|return|if|else|local|then|end|const|let|var|await|async|new|try|catch|redis|tonumber|ARGV|KEYS)\b|\b(\d+(?:\.\d+)?)\b/g;
  let out = "", last = 0, m;
  while ((m = tok.exec(raw)) !== null) {
    if (m.index > last) out += esc(raw.slice(last, m.index));
    if (m[1]) out += `<span class="hl-cmt">${esc(m[1])}</span>`;
    else if (m[2]) out += `<span class="hl-str">${esc(m[2])}</span>`;
    else if (m[3]) out += `<span class="hl-kw">${esc(m[3])}</span>`;
    else if (m[4]) out += `<span class="hl-num">${esc(m[4])}</span>`;
    last = tok.lastIndex;
  }
  if (last < raw.length) out += esc(raw.slice(last));
  return out;
}

/* Step-by-Step Real-Code Walkthroughs */
let lastWalkCodeRaw = "";
function applyWalkStep() {
  if (!activeWalkthrough) return;
  const wf = WALKTHROUGHS[activeWalkthrough], st = wf.steps[walkStepIdx];
  if (!st) return;
  wtBadge.textContent = st.badge; wtBadge.style.color = wf.colorHex;
  wtTitle.textContent = st.title; wtDesc.textContent = st.desc;
  lastWalkCodeRaw = st.code;
  wtCode.innerHTML = highlightWalkCode(st.code);
  const copyBtn = document.getElementById("wt-copy");
  if (copyBtn) copyBtn.textContent = "复制";
  const dotsEl = document.getElementById("wt-dots");
  if (dotsEl) {
    dotsEl.innerHTML = wf.steps.map((_, i) => `<button type="button" class="wt-dot${i === walkStepIdx ? " is-active" : ""}" data-wt-idx="${i}" aria-label="跳至步骤 ${i + 1}"></button>`).join("");
    dotsEl.querySelectorAll("[data-wt-idx]").forEach((b) => b.addEventListener("click", () => {
      walkStepIdx = Number(b.getAttribute("data-wt-idx")) || 0; walkAutoTimer = 0; applyWalkStep();
    }));
  }
  const openZoneBtn = document.getElementById("wt-open-zone");
  if (openZoneBtn && ZONES[st.zone]) {
    openZoneBtn.textContent = `直达 ${ZONES[st.zone].short} 考点/压测 →`;
    openZoneBtn.onclick = () => openWorkstation(st.zone, false);
  }
  walkPanel.style.setProperty("--wt-accent", wf.colorHex);
  walkPanel.classList.add("is-open"); walkPanel.setAttribute("aria-hidden", "false");
  document.body.classList.add("has-walkthrough");
  if (teleMode) { teleMode.textContent = wf.name; teleMode.style.color = wf.colorHex; }
  if (teleHint) teleHint.textContent = st.title;
  setAutoOrbit(false); flyTo(st.camPos, st.target);
  triggerZonePulse(st.zone, wf.simKind === "mvcc" && walkStepIdx === 1 ? "alarm" : "surge");
  const prevStep = walkStepIdx > 0 ? wf.steps[walkStepIdx - 1] : wf.steps[wf.steps.length - 1];
  rebuildWalkArc(prevStep?.zone, st.zone, wf.colorHex);
}
document.getElementById("wt-copy")?.addEventListener("click", (e) => {
  if (!lastWalkCodeRaw) return;
  const btn = e.currentTarget;
  navigator.clipboard?.writeText(lastWalkCodeRaw).then(() => {
    btn.textContent = "已复制 ✓";
    setTimeout(() => { btn.textContent = "复制"; }, 1400);
  }).catch(() => {});
});
function startWalkthrough(wfId) {
  if (!WALKTHROUGHS[wfId]) { stopWalkthrough(); return; }
  closeMockExam();
  activeWalkthrough = wfId; walkStepIdx = 0; walkAutoTimer = 0;
  document.querySelectorAll(".sim-mode-btn").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-walk") === wfId));
  applyWalkStep();
}
function stopWalkthrough() {
  activeWalkthrough = null; walkAutoPlay = false;
  walkArcGroup.visible = false; walkArcCurve = null;
  if (wtAutoBtn) wtAutoBtn.textContent = "自动演练";
  walkPanel.classList.remove("is-open"); walkPanel.setAttribute("aria-hidden", "true");
  document.body.classList.remove("has-walkthrough");
  document.querySelectorAll(".sim-mode-btn").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-walk") === "none"));
  if (teleMode) { teleMode.textContent = "NOMINAL · 稳态运行"; teleMode.style.color = ""; }
  if (teleHint) teleHint.textContent = "点击任意 3D 厂区开启考点打卡、面试压测，或启动下方全链路代码教学。";
}
document.getElementById("wt-prev")?.addEventListener("click", () => { if (!activeWalkthrough) return; walkStepIdx = (walkStepIdx - 1 + WALKTHROUGHS[activeWalkthrough].steps.length) % WALKTHROUGHS[activeWalkthrough].steps.length; walkAutoTimer = 0; applyWalkStep(); });
document.getElementById("wt-next")?.addEventListener("click", () => { if (!activeWalkthrough) return; walkStepIdx = (walkStepIdx + 1) % WALKTHROUGHS[activeWalkthrough].steps.length; walkAutoTimer = 0; applyWalkStep(); });
wtAutoBtn?.addEventListener("click", () => { walkAutoPlay = !walkAutoPlay; walkAutoTimer = 0; wtAutoBtn.textContent = walkAutoPlay ? "暂停演练" : "自动演练"; });
document.getElementById("wt-close")?.addEventListener("click", stopWalkthrough);
document.querySelectorAll(".sim-mode-btn[data-walk]").forEach((btn) => btn.addEventListener("click", () => startWalkthrough(btn.getAttribute("data-walk"))));
document.querySelectorAll(".cam-btn[data-cam]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.getAttribute("data-cam"), preset = CAM_PRESETS[key];
    if (!preset) return;
    document.querySelectorAll(".cam-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
    flyTo(preset.pos, preset.target, preset.fov);
    showreelIdx = Math.max(0, SHOWREEL_KEYS.indexOf(key));
    updateCinemaCaption(key);
    setAutoOrbit(key === "aerial");
  });
});
document.querySelectorAll(".uq-btn[data-focus]").forEach((btn) => btn.addEventListener("click", () => openWorkstation(btn.getAttribute("data-focus"), true)));
btnOrbit?.addEventListener("click", () => setAutoOrbit(!autoOrbit));

/* 3D Projected Zone Markers */
const markersLayer = document.getElementById("zone-markers");
const btnLabels = document.getElementById("btn-labels");
let showLabels = true;
const MARKER_ANCHORS = {
  juc:    { code: "A · JAVA & JUC",   pos: new THREE.Vector3(-28, 52, -24) },
  innodb: { code: "B · INNODB MVCC",  pos: new THREE.Vector3(-34, 42,  20) },
  redis:  { code: "C · REDIS LUA",    pos: new THREE.Vector3( 35, 34, -26) },
  agent:  { code: "D · MCP & AGENT",  pos: new THREE.Vector3( 26, 46,  20) },
  infra:  { code: "E · DOCKER & NET", pos: new THREE.Vector3(-31, 18,  62) },
  system: { code: "F · SYS DESIGN",   pos: new THREE.Vector3( 31, 20,  62) }
};
const markerEls = {};
if (markersLayer) {
  for (const [id, info] of Object.entries(MARKER_ANCHORS)) {
    const el = document.createElement("button");
    el.type = "button"; el.className = "zone-marker";
    el.style.setProperty("--zm-accent", ZONES[id].accentHex);
    el.innerHTML = `<span class="zm-pill"><span class="zm-dot"></span><span class="zm-code">${info.code}</span><span class="zm-pct">0%</span></span><span class="zm-stem"></span>`;
    el.addEventListener("click", () => openWorkstation(id, true));
    markersLayer.appendChild(el);
    markerEls[id] = { el, pctEl: el.querySelector(".zm-pct"), anchor: info.pos };
  }
}
btnLabels?.addEventListener("click", () => {
  showLabels = !showLabels;
  btnLabels.setAttribute("aria-pressed", showLabels ? "true" : "false");
  btnLabels.textContent = showLabels ? "标牌 ON" : "标牌 OFF";
  markersLayer?.classList.toggle("is-hidden", !showLabels);
});

const _projVec = new THREE.Vector3();
function updateProjectedMarkers() {
  if (!showLabels || !markersLayer) return;
  const w = window.innerWidth, h = window.innerHeight;
  const hide = w < 860 || radarModal?.classList.contains("is-open") || document.body.classList.contains("is-cinema");
  const drawerOpen = drawer?.classList.contains("is-open");
  const walkOpen = walkPanel?.classList.contains("is-open") || examPanel?.classList.contains("is-open");
  for (const [id, mk] of Object.entries(markerEls)) {
    if (hide) { mk.el.style.opacity = "0"; mk.el.style.pointerEvents = "none"; continue; }
    _projVec.copy(mk.anchor).project(camera);
    const sx = (_projVec.x * 0.5 + 0.5) * w, sy = (-_projVec.y * 0.5 + 0.5) * h;
    const ok = _projVec.z > -1 && _projVec.z < 1 && sx > 78 && sx < w - 78 && sy > 112 && sy < h - 94 &&
               !(sx < 316 && sy < 352) && !(drawerOpen && sx > w - 455) && !(walkOpen && sx < 525 && sy > h - 395);
    if (!ok) { mk.el.style.opacity = "0"; mk.el.style.pointerEvents = "none"; continue; }
    mk.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    mk.el.style.opacity = selectedZoneId && selectedZoneId !== id ? "0.45" : "1";
    mk.el.style.pointerEvents = "auto";
    mk.el.classList.toggle("is-selected", selectedZoneId === id);
    mk.pctEl.textContent = `${getZoneMastery(id).pct}%`;
  }
}

/* Cinema Showreel + Documentary Shot Captions + 5-Question Timed Mock Exam */
const btnCinema = document.getElementById("btn-cinema");
const btnCinemaExit = document.getElementById("btn-cinema-exit");
const cinemaCapEl = document.getElementById("cinema-caption");
const SHOWREEL_KEYS = ["aerial", "tower", "furnace", "boulevard", "tanks", "harbor"];
const SHOT_META = {
  aerial:    ["SHOT 01 / 06", "ZHENHAI ARTERIAL AXIS · 28MM TELE"],
  tower:     ["SHOT 02 / 06", "ZONE A · 62M JAVA & JUC · 26MM TELE"],
  furnace:   ["SHOT 03 / 06", "ZONE C · REDIS CRACKING · 25MM TELE"],
  boulevard: ["SHOT 04 / 06", "RAIN MIRROR CANYON · 34MM WIDE"],
  tanks:     ["SHOT 05 / 06", "ZONES E & F · TANK FARM · 30MM ARCH"],
  harbor:    ["SHOT 06 / 06", "NINGBO BAY BRIDGE · 31MM PANO"]
};
let showreelActive = false, showreelIdx = 0, showreelTimer = 0;

function updateCinemaCaption(key) {
  if (!cinemaCapEl || !SHOT_META[key]) return;
  const [tag, title] = SHOT_META[key];
  cinemaCapEl.innerHTML = `<span>${tag}</span><em>${title}</em><b class="cc-osd" id="cc-osd">ALT 58M · HDG 000°</b><i class="cc-progress" id="cc-progress"></i>`;
}
updateCinemaCaption("aerial");

function setCinemaMode(on) {
  document.body.classList.toggle("is-cinema", !!on);
  btnCinema?.setAttribute("aria-pressed", on ? "true" : "false");
  if (!on) btnCinema?.blur();
  showreelActive = !!on; showreelTimer = 0;
  if (on) {
    closeRadar(); closeWorkstation(); stopWalkthrough(); closeMockExam(); setAutoOrbit(true);
    updateCinemaCaption(SHOWREEL_KEYS[showreelIdx] || "aerial");
  }
}
btnCinema?.addEventListener("click", () => setCinemaMode(!document.body.classList.contains("is-cinema")));
btnCinemaExit?.addEventListener("click", () => setCinemaMode(false));

/* 1-Click Lossless Cinema Postcard Capture (Hotkey P or Cinema/Radar Capture Button) */
function capturePostcard(opts = {}) {
  const tNow = performance.now() * 0.001;
  if (ultraFidelity) renderPlanarReflection();
  pipeline.render(scene, camera, tNow, camera.position.distanceTo(camTarget));
  const dataUrl = canvas.toDataURL("image/png");
  if (!opts.dryRun) {
    const activeBtn = document.querySelector(".cam-btn.is-active");
    const camKey = activeBtn ? activeBtn.getAttribute("data-cam") : "freefly";
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `MJC-Refinery-${camKey}-${activeMood}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (teleHint) teleHint.textContent = `📸 已导出无损影院壁纸：MJC-Refinery-${camKey}-${activeMood}.png`;
  }
  return dataUrl;
}
document.getElementById("btn-cinema-shot")?.addEventListener("click", () => capturePostcard());
document.getElementById("radar-shot-btn")?.addEventListener("click", () => { closeRadar(); capturePostcard(); });
document.getElementById("radar-heatmap-btn")?.addEventListener("click", () => { setHeatmapMode(!heatmapMode); closeRadar(); flyTo(CAM_PRESETS.aerial.pos, CAM_PRESETS.aerial.target); });
document.getElementById("radar-cache-walk")?.addEventListener("click", () => { closeRadar(); startWalkthrough("cache_flow"); });
document.getElementById("radar-rag-walk")?.addEventListener("click", () => { closeRadar(); startWalkthrough("rag_flow"); });

let examState = null, examTick = null;
function closeMockExam() {
  if (examTick) { clearInterval(examTick); examTick = null; }
  examState = null;
  examPanel?.classList.remove("is-open"); examPanel?.setAttribute("aria-hidden", "true");
  document.body.classList.remove("has-walkthrough");
}
function startMockExam() {
  closeRadar(); closeWorkstation(); stopWalkthrough(); setCinemaMode(false);
  // Spaced-repetition smart selection: prioritize unreviewed wrong drills first, then unpassed drills across zones!
  const questions = [];
  const usedKeys = new Set();
  const wrongKeys = Object.keys(store.drillsWrong || {}).sort(() => Math.random() - 0.5).slice(0, 3);
  for (const wk of wrongKeys) {
    const [zid, idxStr] = wk.split("-");
    const z = ZONES[zid], dIdx = Number(idxStr);
    if (z && z.drills[dIdx]) {
      usedKeys.add(wk);
      questions.push({ zoneId: zid, drillIdx: dIdx, zone: z, drill: z.drills[dIdx], picked: null, correct: false, isRetry: true });
    }
  }
  const zoneIds = Object.keys(ZONES).slice().sort(() => Math.random() - 0.5);
  for (const zid of zoneIds) {
    if (questions.length >= 5) break;
    const z = ZONES[zid];
    const unpassed = z.drills.map((_, i) => i).filter((i) => !store.drillsPassed[`${zid}-${i}`] && !usedKeys.has(`${zid}-${i}`));
    const pool = unpassed.length ? unpassed : z.drills.map((_, i) => i).filter((i) => !usedKeys.has(`${zid}-${i}`));
    if (!pool.length) continue;
    const dIdx = pool[Math.floor(Math.random() * pool.length)];
    usedKeys.add(`${zid}-${dIdx}`);
    questions.push({ zoneId: zid, drillIdx: dIdx, zone: z, drill: z.drills[dIdx], picked: null, correct: false, isRetry: false });
  }
  examState = { questions, idx: 0, secLeft: 180, finished: false };
  if (examTick) clearInterval(examTick);
  examTick = setInterval(() => {
    if (!examState || examState.finished) return;
    examState.secLeft = Math.max(0, examState.secLeft - 1);
    if (examTimerEl) examTimerEl.textContent = `${String(Math.floor(examState.secLeft / 60)).padStart(2, "0")}:${String(examState.secLeft % 60).padStart(2, "0")}`;
    if (examState.secLeft === 0) finishMockExam();
  }, 1000);
  if (examTimerEl) examTimerEl.textContent = "03:00";
  document.body.classList.add("has-walkthrough");
  examPanel?.classList.add("is-open"); examPanel?.setAttribute("aria-hidden", "false");
  renderMockExamStep();
}
function renderMockExamStep() {
  if (!examState || !examBody) return;
  const item = examState.questions[examState.idx], z = item.zone;
  if (examProg) examProg.textContent = `EXAM · Q${examState.idx + 1}/5 · ${z.short}${item.isRetry ? " · ⚡ 错题复测" : ""} · A–D 作答`;
  examPanel?.style.setProperty("--wt-accent", z.accentHex);
  setAutoOrbit(false); flyTo(z.camPos, z.focusPos);
  selectedZoneId = z.id; syncMasteryUI();
  examBody.innerHTML = `
    <div class="exam-q">${item.drill.q}</div>
    <div class="drill-opts">
      ${item.drill.options.map((opt, oIdx) => `<button type="button" class="drill-opt" data-eo="${oIdx}"><span class="opt-key">${String.fromCharCode(65 + oIdx)}</span><span>${opt}</span></button>`).join("")}
    </div>
    <div class="drill-explain" id="exam-exp"></div>
    <div class="exam-actions" id="exam-next-wrap" style="display:none">
      <button type="button" class="mini-btn is-accent" id="exam-next-btn">${examState.idx < 4 ? "下一站飞镜 →" : "生成 2027 评估报告 →"}</button>
    </div>`;
  examBody.querySelectorAll("[data-eo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (item.picked !== null) return;
      const oIdx = Number(btn.getAttribute("data-eo"));
      item.picked = oIdx; item.correct = oIdx === item.drill.answer;
      const dk = `${item.zoneId}-${item.drillIdx}`, exp = document.getElementById("exam-exp");
      if (item.correct) {
        btn.classList.add("is-right");
        if (!store.drillsPassed[dk]) bumpDaily("drills");
        store.drillsPassed[dk] = true; delete store.drillsWrong[dk];
        triggerZonePulse(item.zoneId, "surge");
        exp.className = "drill-explain is-show is-ok";
        exp.innerHTML = `<strong>✓ 回答精准</strong> · ${item.drill.explain}`;
      } else {
        btn.classList.add("is-wrong");
        examBody.querySelector(`[data-eo="${item.drill.answer}"]`)?.classList.add("is-right");
        store.drillsWrong[dk] = true; triggerZonePulse(item.zoneId, "alarm");
        exp.className = "drill-explain is-show is-err";
        exp.innerHTML = `<strong>⚠ 触发告警（正确答案 ${String.fromCharCode(65 + item.drill.answer)} · 已收错题本）</strong> · ${item.drill.explain}`;
      }
      saveStore(); syncMasteryUI();
      const nw = document.getElementById("exam-next-wrap"); if (nw) nw.style.display = "flex";
      document.getElementById("exam-next-btn")?.addEventListener("click", () => {
        if (examState.idx < 4) { examState.idx++; renderMockExamStep(); } else finishMockExam();
      });
    });
  });
}
function finishMockExam() {
  if (!examState || !examBody) return;
  examState.finished = true;
  if (examTick) { clearInterval(examTick); examTick = null; }
  const score = examState.questions.filter((q) => q.correct).length * 20;
  const grade = score === 100 ? "S · 大厂核心直通" : score >= 80 ? "A · 具备 2027 实习竞争力" : score >= 60 ? "B · 建议补齐薄弱厂区" : "C · 需回炉精读源码专著";
  const missed = examState.questions.filter((q) => !q.correct);
  if (!store.bestExam || score >= store.bestExam.score) {
    store.bestExam = { score, grade, date: todayKey() };
    saveStore();
  }
  const bestHint = store.bestExam ? ` · 历史最高 ${store.bestExam.score} 分` : "";
  if (examProg) examProg.textContent = `2027 实习模拟面试评估报告${bestHint}`;
  selectedZoneId = null; syncMasteryUI();
  flyTo(CAM_PRESETS.aerial.pos, CAM_PRESETS.aerial.target, CAM_PRESETS.aerial.fov);
  if (score >= 80) Object.keys(ZONES).forEach((id) => triggerZonePulse(id, "surge"));
  examBody.innerHTML = `
    <div class="exam-score-row"><div class="exam-score">${score}<span> / 100</span></div><div class="exam-grade">${grade}</div></div>
    <div class="exam-summary">${missed.length === 0 ? "全部 5 大后端核心厂区压测一次通过！知识体系非常扎实。" : `发现 ${missed.length} 处薄弱环节，已归入雷达错题本：<div class="exam-weak-links">${missed.map((m) => `<a class="mini-btn" href="${m.zone.monographUrl}">${m.zone.short} 专著 ↗</a>`).join("")}</div>`}</div>
    <div class="exam-actions" style="display:flex"><button type="button" class="mini-btn" id="exam-copy-report">复制成绩单</button><button type="button" class="mini-btn is-accent" id="exam-retry">再来一轮 5 题突击</button><button type="button" class="mini-btn" id="exam-done">返回厂区巡检</button></div>`;
  document.getElementById("exam-copy-report")?.addEventListener("click", (e) => {
    const btn = e.currentTarget;
    const g = getGlobalMastery();
    const summary = `【MJC 2027 后端模拟面试成绩单 · ${todayKey()}】\n得分：${score}/100 (${grade})\n全局进度：${g.done}/${g.total} 考点 (${g.pct}%) · 面试压测 ${g.drillsOk}/${g.drillsTotal}\n薄弱待补：${missed.length ? missed.map((m) => m.zone.short).join(" / ") : "无（全对通过！）"}`;
    navigator.clipboard?.writeText(summary).then(() => { btn.textContent = "已复制 ✓"; setTimeout(() => { btn.textContent = "复制成绩单"; }, 1600); }).catch(() => {});
  });
  document.getElementById("exam-retry")?.addEventListener("click", startMockExam);
  document.getElementById("exam-done")?.addEventListener("click", closeMockExam);
}
document.getElementById("exam-close")?.addEventListener("click", closeMockExam);
document.getElementById("btn-mock-exam")?.addEventListener("click", startMockExam);
document.getElementById("radar-exam-btn")?.addEventListener("click", startMockExam);

/* Radar Modal + In-Plant Spotlight Search */
const radarModal = document.getElementById("radar-modal");
const radarVisualRow = document.getElementById("radar-visual-row");
const radarSvgBox = document.getElementById("radar-svg-box");
const radarGrid = document.getElementById("radar-grid");
const radarRec = document.getElementById("radar-rec");
const radarSearchInput = document.getElementById("radar-search");
const radarResultsEl = document.getElementById("radar-results");

const SEARCH_CORPUS = [];
for (const z of Object.values(ZONES)) {
  for (const ck of z.checklist) SEARCH_CORPUS.push({ kind: "考点", zoneId: z.id, zoneShort: z.short, accent: z.accentHex, tab: "checklist", title: ck.title, sub: ck.hint || "", hay: `${z.short} ${ck.title} ${ck.tag} ${ck.hint || ""}`.toLowerCase() });
  z.drills.forEach((dr, idx) => SEARCH_CORPUS.push({ kind: `面试 Q${idx + 1}`, zoneId: z.id, zoneShort: z.short, accent: z.accentHex, tab: "drill", title: dr.q, sub: dr.explain, hay: `${z.short} ${dr.q} ${dr.explain}`.toLowerCase() }));
}
for (const wf of Object.values(WALKTHROUGHS)) {
  SEARCH_CORPUS.push({ kind: "代码演练", walkId: wf.id, zoneShort: wf.name, accent: wf.colorHex, title: wf.name, sub: wf.steps.map((s) => s.title).join(" → "), hay: `${wf.name} ${wf.steps.map((s) => s.title + " " + s.code).join(" ")}`.toLowerCase() });
}

function renderRadarSearch(query) {
  if (!radarResultsEl || !radarGrid) return;
  const q = (query || "").trim().toLowerCase();
  if (!q) { radarResultsEl.classList.remove("is-show"); radarResultsEl.innerHTML = ""; if (radarVisualRow) radarVisualRow.style.display = ""; return; }
  const tokens = q.split(/\s+/);
  const hits = SEARCH_CORPUS.filter((it) => tokens.every((tk) => it.hay.includes(tk))).slice(0, 8);
  if (radarVisualRow) radarVisualRow.style.display = "none"; radarResultsEl.classList.add("is-show");
  if (!hits.length) { radarResultsEl.innerHTML = `<div class="rs-empty">未找到「${q}」，试试搜 MVCC / Lua / sizeCtl / Arthas</div>`; return; }
  radarResultsEl.innerHTML = hits.map((h, i) => `<button type="button" class="rs-item" data-rs-idx="${i}" style="--rc-accent:${h.accent}"><span class="rs-badge">${h.kind} · ${h.zoneShort}</span><span class="rs-title">${h.title}</span><span class="rs-sub">${h.sub.slice(0, 96)}${h.sub.length > 96 ? "…" : ""}</span></button>`).join("");
  radarResultsEl.querySelectorAll("[data-rs-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const h = hits[Number(btn.getAttribute("data-rs-idx"))];
      closeRadar();
      if (h.walkId) startWalkthrough(h.walkId); else { activeTab = h.tab || "checklist"; openWorkstation(h.zoneId, true); }
    });
  });
}
radarSearchInput?.addEventListener("input", () => renderRadarSearch(radarSearchInput.value));

function renderRadarModal() {
  if (!radarGrid) return;
  const entries = Object.values(ZONES).map((z) => {
    const m = getZoneMastery(z.id);
    let dPass = 0; z.drills.forEach((_, i) => { if (store.drillsPassed[`${z.id}-${i}`]) dPass++; });
    return { z, m, dPass, dTotal: z.drills.length };
  });
  radarGrid.innerHTML = entries.map(({ z, m, dPass, dTotal }) => `
    <button type="button" class="radar-card" data-radar-zone="${z.id}" style="--rc-accent:${z.accentHex}">
      <div class="rc-top"><span class="rc-code">${z.short}</span><span class="rc-pct">${m.pct}%</span></div>
      <div class="rc-bar"><span class="rc-fill" style="width:${m.pct}%"></span></div>
      <div class="rc-meta">考点 ${m.done}/${m.total} · 面试压测 ${dPass}/${dTotal}</div>
    </button>`).join("");
  radarGrid.querySelectorAll("[data-radar-zone]").forEach((btn) => btn.addEventListener("click", () => { closeRadar(); openWorkstation(btn.getAttribute("data-radar-zone"), true); }));

  // Render Live 6-Axis Hexagonal Backend Competency SVG Radar Chart!
  if (radarSvgBox) {
    const seq = ["juc", "innodb", "redis", "agent", "infra", "system"];
    const labels = { juc: "JUC", innodb: "INNODB", redis: "REDIS", agent: "AGENT", infra: "DOCKER", system: "SYS" };
    const cx = 120, cy = 100, R = 62;
    const pt = (idx, frac) => {
      const a = -Math.PI / 2 + (idx / 6) * Math.PI * 2;
      return [cx + Math.cos(a) * R * frac, cy + Math.sin(a) * R * frac];
    };
    const hexPath = (f) => seq.map((_, i) => pt(i, f).map((n) => n.toFixed(1)).join(",")).join(" ");
    const dataPts = seq.map((id, i) => {
      const m = getZoneMastery(id);
      const frac = Math.max(0.14, m.pct / 100);
      return { id, m, p: pt(i, frac), lp: pt(i, 1.28), accent: ZONES[id].accentHex };
    });
    const polyPts = dataPts.map((d) => d.p.map((n) => n.toFixed(1)).join(",")).join(" ");
    const g = getGlobalMastery();
    radarSvgBox.innerHTML = `
      <svg class="radar-svg" viewBox="0 0 240 202" role="img" aria-label="六大后端能力雷达图">
        <defs>
          <linearGradient id="radFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#6ce6ff" stop-opacity="0.38"/>
            <stop offset="100%" stop-color="#f5b841" stop-opacity="0.24"/>
          </linearGradient>
        </defs>
        ${[0.33, 0.66, 1.0].map((f) => `<polygon points="${hexPath(f)}" fill="none" stroke="rgba(136,208,240,${f === 1 ? 0.26 : 0.13})" stroke-width="1"/>`).join("")}
        ${seq.map((_, i) => { const p = pt(i, 1); return `<line x1="${cx}" y1="${cy}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}" stroke="rgba(136,208,240,0.13)" stroke-width="1"/>`; }).join("")}
        <polygon points="${polyPts}" fill="url(#radFill)" stroke="#6ce6ff" stroke-width="1.75"/>
        ${dataPts.map((d) => `
          <circle cx="${d.p[0].toFixed(1)}" cy="${d.p[1].toFixed(1)}" r="3.6" fill="${d.accent}" stroke="#04101a" stroke-width="1.2"/>
          <text class="r-lbl" data-radar-zone="${d.id}" x="${d.lp[0].toFixed(1)}" y="${(d.lp[1] + 3).toFixed(1)}" text-anchor="middle">${labels[d.id]} ${d.m.pct}%</text>`).join("")}
      </svg>
      <div class="radar-svg-foot">READINESS <strong>${g.pct}%</strong> · ${g.done}/${g.total}</div>`;
    radarSvgBox.querySelectorAll("[data-radar-zone]").forEach((el) => el.addEventListener("click", () => { closeRadar(); openWorkstation(el.getAttribute("data-radar-zone"), true); }));
  }

  const radarPathEl = document.getElementById("radar-path");
  if (radarPathEl) {
    const seq = ["juc", "innodb", "redis", "agent", "infra", "system"];
    radarPathEl.innerHTML = seq.map((id, i) => `<button type="button" class="rp-node" data-radar-zone="${id}" style="--rc-accent:${ZONES[id].accentHex}"><span>${id.toUpperCase()}</span><em>${getZoneMastery(id).pct}%</em></button>${i < seq.length - 1 ? '<span class="rp-arrow">→</span>' : ""}`).join("");
    radarPathEl.querySelectorAll("[data-radar-zone]").forEach((b) => b.addEventListener("click", () => { closeRadar(); openWorkstation(b.getAttribute("data-radar-zone"), true); }));
  }
  const today = getTodayStats(), wrongKeys = Object.keys(store.drillsWrong || {});
  const weakest = entries.slice().sort((a, b) => a.m.pct - b.m.pct)[0];
  if (radarRec && weakest) {
    const wrongBtn = wrongKeys.length ? `<button type="button" class="mini-btn is-danger" id="radar-go-wrong">复测错题 (${wrongKeys.length}) →</button>` : "";
    // 7-Day Learning Activity Sparkline Strip
    const days7 = [];
    for (let d = 6; d >= 0; d--) {
      const dtObj = new Date(Date.now() - d * 86400000);
      const dk = `${dtObj.getFullYear()}-${String(dtObj.getMonth() + 1).padStart(2, "0")}-${String(dtObj.getDate()).padStart(2, "0")}`;
      const stD = store.daily?.[dk] || { checks: 0, drills: 0, pomodoros: 0 };
      const score = (stD.checks || 0) + (stD.drills || 0) + (stD.pomodoros || 0) * 2;
      const lv = score === 0 ? 0 : score <= 2 ? 1 : score <= 5 ? 2 : 3;
      const lbl = `${dtObj.getMonth() + 1}/${dtObj.getDate()}`;
      days7.push(`<span class="rs-day is-lv${lv}" title="${lbl}: +${stD.checks} 考点 / +${stD.drills} 压测 / ${stD.pomodoros} 番茄"><i></i><b>${d === 0 ? "今" : lbl}</b></span>`);
    }
    const streakDays = getLearningStreak();
    const streakBadge = streakDays > 0 ? `<em class="rs-streak-badge">🔥 连续 ${streakDays} 天</em>` : `<em class="rs-streak-badge is-idle">今日待打卡</em>`;
    radarRec.innerHTML = `
      <div class="radar-rec-top">今日进度：<strong>+${today.checks} 考点 / +${today.drills} 压测 / ${store.pomodoros || 0} 番茄</strong> · 薄弱区：<strong>${weakest.z.short} (${weakest.m.pct}%)</strong> <span class="rec-actions">${wrongBtn}<button type="button" class="mini-btn" id="radar-go-weak">直达攻克 →</button></span></div>
      <div class="radar-streak" aria-label="近 7 天学习活跃度"><span class="rs-lbl">7-DAY ACTIVITY ${streakBadge}</span><div class="rs-bars">${days7.join("")}</div></div>`;
    document.getElementById("radar-go-weak")?.addEventListener("click", () => { closeRadar(); openWorkstation(weakest.z.id, true); });
    document.getElementById("radar-go-wrong")?.addEventListener("click", () => { closeRadar(); activeTab = "drill"; openWorkstation(wrongKeys[0].split("-")[0], true, "wrong"); });
  }
}

function openRadar(focusSearch = false) {
  if (!radarModal) return;
  if (radarSearchInput) { radarSearchInput.value = ""; renderRadarSearch(""); }
  renderRadarModal();
  radarModal.classList.add("is-open"); radarModal.setAttribute("aria-hidden", "false");
  if (focusSearch && radarSearchInput) setTimeout(() => radarSearchInput.focus(), 60);
}
function closeRadar() { radarModal?.classList.remove("is-open"); radarModal?.setAttribute("aria-hidden", "true"); }

document.getElementById("btn-radar-open")?.addEventListener("click", () => openRadar(false));
document.getElementById("radar-close")?.addEventListener("click", closeRadar);
radarModal?.addEventListener("click", (e) => { if (e.target === radarModal) closeRadar(); });
document.getElementById("radar-export")?.addEventListener("click", exportArchive);
document.getElementById("radar-md-export")?.addEventListener("click", () => exportMarkdownReview());

/* 1-Click STAR-Format 2027 Internship Resume Highlights Generator */
function buildResumeBullets() {
  const g = getGlobalMastery();
  const zPct = (id) => getZoneMastery(id).pct;
  const bullets = [
    `• 【Java 高并发与 JVM 调优 (${zPct("juc")}%)】深研 JDK 8 ConcurrentHashMap 桶锁/多线程协同扩容（stride >= 16）与 AQS CLH 队列机制，实战排查线上 computeIfAbsent 同桶死锁与线程栈飙高故障，结合线程池隔离将高并发接口 P99 稳定在 40ms 内。`,
    `• 【MySQL InnoDB 索引与事务治理 (${zPct("innodb")}%)】精通聚簇索引覆盖扫描、MVCC ReadView 快照读与 WAL+Binlog 两阶段提交；重构高频慢查询并根治 RR 隔离级别下“先查后插”间隙锁死锁（Error 1213），将大表核心 SQL 延迟从 1.8s 降至 3.1ms。`,
    `• 【Redis 缓存架构与双写一致性 (${zPct("redis")}%)】基于单段 Lua 滑动窗口脚本构建 12K QPS 入口限流防线，落地 Cache-Aside + Canal 订阅 Binlog 异步删缓存与逻辑过期热 Key 保护方案，缓存命中率达 99.3% 且零长时脏数据。`,
    `• 【Spring Boot + MCP AI Agent 工程化 (${zPct("agent")}%)】设计标准 JSON-RPC 2.0 MCP Tool-Calling 调度链路，落地静态 System Prompt Cache（Token 成本 -68%）、JSqlParser 只读 SQL 沙箱与 Hybrid RAG（BM25 + 向量 RRF 重排），打通 36 项后端硬核考点与 ${g.drillsOk}/${g.drillsTotal} 场生产级面试压测。`
  ];
  return bullets.join("\n");
}
document.getElementById("radar-resume-copy")?.addEventListener("click", (e) => {
  const btn = e.currentTarget;
  const txt = buildResumeBullets();
  navigator.clipboard?.writeText(txt).then(() => {
    btn.textContent = "已复制 4 条 STAR 亮点 ✓";
    if (teleHint) teleHint.textContent = "📄 已复制 4 条 2027 后端/AI 实习 STAR 简历亮点到剪贴板！";
    setTimeout(() => { btn.textContent = "📄 复制简历亮点"; }, 1800);
  }).catch(() => {});
});

const importInput = document.getElementById("radar-import-input");
document.getElementById("radar-import-btn")?.addEventListener("click", () => importInput?.click());
importInput?.addEventListener("change", () => {
  const file = importInput.files?.[0];
  if (!file) return;
  file.text().then((txt) => {
    const parsed = JSON.parse(txt);
    if (parsed && typeof parsed === "object") {
      store = { checked: parsed.checked || {}, drillsPassed: parsed.drillsPassed || {}, drillsWrong: parsed.drillsWrong || {}, pomodoros: Number(parsed.pomodoros || 0), daily: parsed.daily || {}, notes: parsed.notes || {} };
      saveStore(); syncMasteryUI(); renderRadarModal(); if (selectedZoneId) renderWorkstationBody();
    }
  }).catch(() => {});
});

function jumpNextUnmastered() {
  const order = ["juc", "innodb", "redis", "agent", "infra", "system"];
  for (const zid of order) {
    const z = ZONES[zid];
    const nextCp = (z?.checklist || []).find((cp) => !store.checked[cp.id]);
    if (nextCp) {
      closeRadar(); stopWalkthrough(); closeMockExam();
      activeTab = "checklist";
      openWorkstation(zid, true);
      triggerZonePulse(zid, "surge");
      if (teleHint) teleHint.textContent = `▶ 下一攻克目标 (${z.short})：${nextCp.title}`;
      return nextCp.id;
    }
  }
  closeRadar();
  if (teleHint) teleHint.textContent = "🏆 全厂 36 项核心考点已全部攻克！点击 5 题模拟面检验巅峰实力！";
  return null;
}
document.getElementById("radar-next-cp")?.addEventListener("click", jumpNextUnmastered);

function launchMockChallenge() {
  const cand = [];
  for (const z of Object.values(ZONES)) z.drills.forEach((_, idx) => { if (!store.drillsPassed[`${z.id}-${idx}`]) cand.push(z.id); });
  const pool = cand.length ? cand : Object.keys(ZONES);
  const pickId = pool[Math.floor(Math.random() * pool.length)];
  closeRadar(); stopWalkthrough(); closeMockExam();
  activeTab = "drill"; openWorkstation(pickId, true); triggerZonePulse(pickId, "surge");
}
document.getElementById("btn-mock-drill")?.addEventListener("click", launchMockChallenge);
document.getElementById("radar-mock-btn")?.addEventListener("click", launchMockChallenge);

/* Keyboard Shortcuts + DJI-Style Smooth WASD / QE Free-Fly Cinema Drone Controls */
const flyKeys = new Set();
const _flyFwd = new THREE.Vector3(), _flyRight = new THREE.Vector3();
let flyTurbo = false;
window.addEventListener("keyup", (e) => { if (e.key === "Shift") flyTurbo = false; flyKeys.delete(e.key.toLowerCase()); });
window.addEventListener("blur", () => { flyTurbo = false; flyKeys.clear(); });
window.addEventListener("keydown", (e) => {
  if (e.key === "Shift") { flyTurbo = true; return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openRadar(true); return; }
  if (e.target && (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT")) {
    if (e.key === "Escape") { e.target.blur(); closeRadar(); }
    return;
  }
  const lk = e.key.toLowerCase();
  if (examState && !examState.finished && examPanel?.classList.contains("is-open")) {
    const optMap = { a: 0, b: 1, c: 2, d: 3, "1": 0, "2": 1, "3": 2, "4": 3 };
    if (lk in optMap) {
      e.preventDefault();
      examBody?.querySelector(`[data-eo="${optMap[lk]}"]`)?.click();
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && examState.questions[examState.idx]?.picked !== null) {
      e.preventDefault();
      document.getElementById("exam-next-btn")?.click();
      return;
    }
  }
  if ("wasdqe".includes(lk) && !e.ctrlKey && !e.metaKey && !e.altKey) {
    flyKeys.add(lk);
    setAutoOrbit(false);
    return;
  }
  const camKeys = { "1": "aerial", "2": "tower", "3": "furnace", "4": "boulevard", "5": "tanks", "6": "harbor" };
  if (camKeys[e.key]) {
    const k = camKeys[e.key];
    flyTo(CAM_PRESETS[k].pos, CAM_PRESETS[k].target, CAM_PRESETS[k].fov);
    showreelIdx = Math.max(0, SHOWREEL_KEYS.indexOf(k));
    updateCinemaCaption(k);
    document.querySelectorAll(".cam-btn").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-cam") === k));
    setAutoOrbit(k === "aerial");
  } else if (e.key === "/" || e.key === "?") { e.preventDefault(); openRadar(true); }
  else if (e.key === "p" || e.key === "P") { e.preventDefault(); capturePostcard(); }
  else if (e.key === "l" || e.key === "L") { cycleAtmosphereMood(); }
  else if (e.key === "t" || e.key === "T") { focusBtn?.click(); }
  else if (e.key === "n" || e.key === "N") { jumpNextUnmastered(); }
  else if (e.key === "r" || e.key === "R") {
    flyTo(CAM_PRESETS.aerial.pos, CAM_PRESETS.aerial.target, CAM_PRESETS.aerial.fov);
    showreelIdx = 0; updateCinemaCaption("aerial");
    document.querySelectorAll(".cam-btn").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-cam") === "aerial"));
    setAutoOrbit(true);
  }
  else if (e.key === "m" || e.key === "M") { setHeatmapMode(!heatmapMode); }
  else if (e.key === "h" || e.key === "H") setCinemaMode(!document.body.classList.contains("is-cinema"));
  else if (e.key === "Escape") { setCinemaMode(false); closeRadar(); closeWorkstation(); stopWalkthrough(); closeMockExam(); }
  else if (e.key === " ") { e.preventDefault(); setAutoOrbit(!autoOrbit); }
  else if (e.key === "ArrowRight" && activeWalkthrough) document.getElementById("wt-next")?.click();
  else if (e.key === "ArrowLeft" && activeWalkthrough) document.getElementById("wt-prev")?.click();
});

/* Optional Zero-Asset Web Audio Refinery Focus Soundscape (Muted by Default!) */
let audioCtx = null, audioMaster = null, soundOn = false;
const btnSound = document.getElementById("btn-sound");
btnSound?.addEventListener("click", () => {
  if (!soundOn) {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AC();
        audioMaster = audioCtx.createGain(); audioMaster.gain.value = 0.0001; audioMaster.connect(audioCtx.destination);
        const osc1 = audioCtx.createOscillator(), osc2 = audioCtx.createOscillator(), hg = audioCtx.createGain(), hf = audioCtx.createBiquadFilter();
        osc1.type = "sine"; osc1.frequency.value = 56; osc2.type = "triangle"; osc2.frequency.value = 112;
        hf.type = "lowpass"; hf.frequency.value = 160; hg.gain.value = 0.07;
        osc1.connect(hf); osc2.connect(hf); hf.connect(hg); hg.connect(audioMaster); osc1.start(); osc2.start();
        const buf = audioCtx.createBuffer(1, audioCtx.sampleRate * 3, audioCtx.sampleRate), data = buf.getChannelData(0);
        let last = 0; for (let i = 0; i < data.length; i++) { last = (last + 0.03 * (Math.random() * 2 - 1)) / 1.03; data[i] = last * 3.2; }
        const n = audioCtx.createBufferSource(); n.buffer = buf; n.loop = true;
        const nf = audioCtx.createBiquadFilter(); nf.type = "bandpass"; nf.frequency.value = 420; nf.Q.value = 0.55;
        const ng = audioCtx.createGain(); ng.gain.value = 0.14;
        n.connect(nf); nf.connect(ng); ng.connect(audioMaster); n.start();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      audioMaster.gain.cancelScheduledValues(audioCtx.currentTime);
      audioMaster.gain.linearRampToValueAtTime(0.60, audioCtx.currentTime + 0.8);
      soundOn = true;
    } catch { soundOn = false; }
  } else {
    if (audioCtx && audioMaster) { audioMaster.gain.cancelScheduledValues(audioCtx.currentTime); audioMaster.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.45); }
    soundOn = false;
  }
  btnSound.setAttribute("aria-pressed", soundOn ? "true" : "false");
  btnSound.textContent = soundOn ? "声景 ON" : "声景 OFF";
});

/* 25m Focus Pomodoro Timer */
const focusTimeEl = document.getElementById("focus-time");
const focusBtn = document.getElementById("btn-focus-toggle");
let focusSec = 25 * 60, focusRunning = false, focusInterval = null;
function renderFocusClock() { if (focusTimeEl) focusTimeEl.textContent = `${String(Math.floor(focusSec / 60)).padStart(2, "0")}:${String(focusSec % 60).padStart(2, "0")}`; }
focusBtn?.addEventListener("click", () => {
  if (focusRunning) { clearInterval(focusInterval); focusRunning = false; focusBtn.textContent = "继续专注"; }
  else {
    if (focusSec <= 0) focusSec = 25 * 60;
    focusRunning = true; focusBtn.textContent = "暂停";
    focusInterval = setInterval(() => {
      focusSec = Math.max(0, focusSec - 1); renderFocusClock();
      if (focusSec === 0) {
        clearInterval(focusInterval); focusRunning = false; store.pomodoros = (store.pomodoros || 0) + 1; bumpDaily("pomodoros"); saveStore();
        focusBtn.textContent = "完成 ✓"; Object.keys(ZONES).forEach((id) => triggerZonePulse(id, "surge"));
      }
    }, 1000);
  }
});
document.getElementById("btn-focus-reset")?.addEventListener("click", () => { clearInterval(focusInterval); focusRunning = false; focusSec = 25 * 60; renderFocusClock(); if (focusBtn) focusBtn.textContent = "开始专注"; });
renderFocusClock();
syncMasteryUI();

/* ==========================================================
 * 11. 60fps Master Loop (Planar Reflection + SSAO + Star-Glare)
 * ========================================================== */
let lastTime = performance.now();
let bootDismissed = false;

function renderPlanarReflection() {
  // Mirror camera across y = 0 plane mathematically!
  reflectCam.fov = camera.fov;
  reflectCam.aspect = camera.aspect;
  reflectCam.near = camera.near;
  reflectCam.far = camera.far;
  reflectCam.updateProjectionMatrix();
  reflectCam.position.set(camera.position.x, -camera.position.y, camera.position.z);
  reflectCam.up.set(0, 1, 0);
  reflectCam.lookAt(camTarget.x, -camTarget.y, camTarget.z);
  reflectCam.updateMatrixWorld();

  _reflVP.multiplyMatrices(reflectCam.projectionMatrix, reflectCam.matrixWorldInverse);
  plant.groundMat.uniforms.uReflectVP.value.copy(_reflVP);

  // Hide ground & clip anything below y = 0 while capturing inverted wet-asphalt reflection!
  plant.ground.visible = false;
  plant.outerApron.visible = false;
  skyDome.position.copy(reflectCam.position);
  const prevShadows = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = false;
  renderer.clippingPlanes = [reflectClipPlane];
  renderer.setRenderTarget(pipeline.rtReflect);
  renderer.render(scene, reflectCam);

  // Restore exact main camera state
  renderer.clippingPlanes = [];
  renderer.shadowMap.enabled = prevShadows;
  plant.ground.visible = true;
  plant.outerApron.visible = true;
  skyDome.position.copy(camera.position);
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
  lastTime = now;
  const t = now * 0.001;

  if (activeWalkthrough && walkAutoPlay) {
    walkAutoTimer += dt;
    if (walkAutoTimer > 6.5) { walkAutoTimer = 0; walkStepIdx = (walkStepIdx + 1) % WALKTHROUGHS[activeWalkthrough].steps.length; applyWalkStep(); }
  }
  if (showreelActive && !isDown) {
    showreelTimer += dt;
    const pBar = document.getElementById("cc-progress");
    if (pBar) pBar.style.width = `${Math.min(100, (showreelTimer / 9.5) * 100).toFixed(1)}%`;
    if (showreelTimer > 9.5) {
      showreelTimer = 0;
      const nextIdx = (showreelIdx + 1) % SHOWREEL_KEYS.length;
      if (nextIdx === 0) cycleAtmosphereMood();
      showreelIdx = nextIdx;
      const k = SHOWREEL_KEYS[showreelIdx];
      flyTo(CAM_PRESETS[k].pos, CAM_PRESETS[k].target, CAM_PRESETS[k].fov);
      updateCinemaCaption(k);
    }
  }
  if (document.body.classList.contains("is-cinema")) {
    const osd = document.getElementById("cc-osd");
    if (osd) {
      const alt = Math.round(camera.position.y);
      const hdg = (((Math.round((-sph.theta * 180) / Math.PI) % 360) + 360) % 360);
      osd.textContent = `ALT ${String(alt).padStart(2, "0")}M · HDG ${String(hdg).padStart(3, "0")}°`;
    }
  }
  if (autoOrbit && !isDown) desiredSph.theta += dt * (showreelActive ? 0.036 : 0.048);

  // Smooth DJI-Style Free-Fly Drone Panning (WASD horizontal + Q/E vertical altitude!)
  if (flyKeys.size > 0) {
    camera.getWorldDirection(_flyFwd);
    _flyFwd.y = 0;
    if (_flyFwd.lengthSq() > 0.0001) _flyFwd.normalize();
    _flyRight.crossVectors(_flyFwd, camera.up).normalize();
    const step = (flyTurbo ? 92 : 38) * dt;
    if (flyKeys.has("w")) desiredTarget.addScaledVector(_flyFwd, step);
    if (flyKeys.has("s")) desiredTarget.addScaledVector(_flyFwd, -step);
    if (flyKeys.has("d")) desiredTarget.addScaledVector(_flyRight, step);
    if (flyKeys.has("a")) desiredTarget.addScaledVector(_flyRight, -step);
    if (flyKeys.has("e")) desiredTarget.y = Math.min(82, desiredTarget.y + step * 0.72);
    if (flyKeys.has("q")) desiredTarget.y = Math.max(4, desiredTarget.y - step * 0.72);
    desiredTarget.x = THREE.MathUtils.clamp(desiredTarget.x, -140, 140);
    desiredTarget.z = THREE.MathUtils.clamp(desiredTarget.z, -160, 160);
  }

  // Animated Holographic 3D Pulse Ring + Inter-Zone Data-Stream Packets during Code Walkthroughs!
  if (activeWalkthrough) {
    const wf = WALKTHROUGHS[activeWalkthrough], st = wf?.steps[walkStepIdx], z = st ? ZONES[st.zone] : null;
    if (z) {
      walkRing.visible = true;
      const phase = (t * 0.42) % 1;
      walkRing.position.set(z.ringPos[0], 2.5 + phase * 28.0, z.ringPos[2]);
      const sc = (z.ringRadius / 13.5) * (0.88 + phase * 0.22);
      walkRing.scale.set(sc, sc, 1);
      walkRingMat.color.set(wf.colorHex).multiplyScalar(2.6);
      walkRingMat.opacity = Math.sin(phase * Math.PI) * 0.58;
    } else walkRing.visible = false;
    if (walkArcCurve && walkArcGroup.visible) {
      for (let k = 0; k < walkArcPackets.length; k++) {
        const u = (t * 0.36 + k / walkArcPackets.length) % 1;
        walkArcCurve.getPointAt(u, _pVec);
        walkArcPackets[k].position.copy(_pVec);
        const s = 0.65 + 0.55 * Math.sin(u * Math.PI);
        walkArcPackets[k].scale.setScalar(s);
      }
    }
  } else {
    walkRing.visible = false;
    if (walkArcCurve && walkArcGroup.visible && selectedZoneId) {
      for (let k = 0; k < walkArcPackets.length; k++) {
        const u = (t * 0.24 + k / walkArcPackets.length) % 1;
        walkArcCurve.getPointAt(u, _pVec);
        walkArcPackets[k].position.copy(_pVec);
        walkArcPackets[k].scale.setScalar(0.50 + 0.35 * Math.sin(u * Math.PI));
      }
    } else {
      walkArcGroup.visible = false;
    }
  }

  const damp = 1 - Math.exp(-dt * 4.6);
  sph.theta += (desiredSph.theta - sph.theta) * damp;
  sph.phi   += (desiredSph.phi - sph.phi) * damp;
  sph.r     += (desiredSph.r - sph.r) * damp;
  camTarget.lerp(desiredTarget, damp);
  if (Math.abs(desiredFov - camera.fov) > 0.015) {
    camera.fov += (desiredFov - camera.fov) * damp;
    camera.updateProjectionMatrix();
  }

  camera.position.set(
    camTarget.x + sph.r * Math.sin(sph.phi) * Math.sin(sph.theta),
    Math.max(2.6, camTarget.y + sph.r * Math.cos(sph.phi)),
    camTarget.z + sph.r * Math.sin(sph.phi) * Math.cos(sph.theta)
  );
  camera.lookAt(camTarget);
  skyDome.position.copy(camera.position);

  // Animate beacons (pure deep aviation ruby-crimson!), flares, fans, radar, crane & boulevard patrol shuttles
  for (const b of plant.beacons) {
    const p = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.2 + b.phase), 3);
    b.mat.color.setRGB(7.8 * p, 0.14 * p, 0.12 * p);
  }
  for (const f of plant.flares) {
    f.mat.uniforms.uTime.value = t;
    const fl = 0.88 + 0.22 * Math.sin(t * 11.0 + f.phase) + 0.12 * Math.cos(t * 19.3 + f.phase);
    f.core.scale.setScalar(fl);
  }
  for (const fp of plant.fluePlumes) fp.uniforms.uTime.value = t;
  for (let i = 0; i < plant.fanRotors.length; i++) plant.fanRotors[i].rotation.y += dt * (4.5 + i * 0.4);
  if (plant.radarDish) plant.radarDish.rotation.y += dt * 1.15;
  plant.craneTrolley.position.x = -30 + Math.sin(t * 0.28) * 9.5;
  if (plant.craneHook) plant.craneHook.rotation.z = -Math.cos(t * 0.28) * 0.065;
  for (const sh of plant.shuttles) {
    sh.z += sh.dirZ * sh.speed * dt;
    if (sh.dirZ < 0 && sh.z < -98) sh.z = 122;
    if (sh.dirZ > 0 && sh.z > 122) sh.z = -98;
    sh.group.position.z = sh.z;
  }
  for (const ship of plant.bayShips) {
    ship.x += ship.dirX * ship.speed * dt;
    if (ship.dirX > 0 && ship.x > 260) ship.x = -260;
    if (ship.dirX < 0 && ship.x < -260) ship.x = 260;
    ship.group.position.x = ship.x;
  }
  for (const car of plant.bridgeCars) {
    car.x += car.dirX * car.speed * dt;
    if (car.dirX > 0 && car.x > 212) car.x = -212;
    if (car.dirX < 0 && car.x < -212) car.x = 212;
    car.group.position.x = car.x;
  }
  if (plant.lighthousePivot) plant.lighthousePivot.rotation.y = t * 0.28;
  if (plant.windsocks) {
    for (let i = 0; i < plant.windsocks.length; i++) {
      plant.windsocks[i].rotation.y = Math.sin(t * 1.45 + i * 2.1) * 0.24;
      plant.windsocks[i].rotation.z = Math.cos(t * 2.7 + i * 1.3) * 0.08;
    }
  }
  // Rising glowing flare ember sparks
  const eAttr = emberGeo.attributes.position;
  for (let i = 0; i < EMBER_COUNT; i++) {
    const em = emberMeta[i];
    em.age = (em.age + dt * em.speed) % 1;
    eAttr.setXYZ(i, em.base.x + em.age * em.driftX + Math.sin(t * 3.5 + i) * em.sway * em.age, em.base.y + 1.8 + em.age * 16.5, em.base.z + Math.cos(t * 2.8 + i) * 1.4 * em.age);
  }
  eAttr.needsUpdate = true;
  plant.harborWaterMat.uniforms.uTime.value = t;
  plant.matVolBeam.uniforms.uTime.value = t;
  skyMat.uniforms.uTime.value = t;
  // Subtle silent distant coastal cloud sheet-lightning pulse in rain mood (every ~16s)
  if (activeMood === "rain") {
    const cyc = (t % 16.5);
    const flash = cyc < 0.28 ? Math.sin((cyc / 0.28) * Math.PI) * 0.95 : (cyc > 0.36 && cyc < 0.56 ? Math.sin(((cyc - 0.36) / 0.20) * Math.PI) * 0.55 : 0.0);
    skyMat.uniforms.uLightning.value = flash;
  } else {
    skyMat.uniforms.uLightning.value = 0.0;
  }

  // Rising gossamer age-fading steam plumes
  const activeSim = activeWalkthrough ? WALKTHROUGHS[activeWalkthrough].simKind : "nominal";
  const posAttr = steamGeo.attributes.position;
  const ageAttr = steamGeo.attributes.aAge;
  for (let i = 0; i < STEAM_COUNT; i++) {
    const m = steamMeta[i];
    m.age = (m.age + dt * m.speed * (activeSim === "spike" ? 1.5 : 1.0)) % 1;
    posAttr.setXYZ(i, m.anchor.x + m.age * m.driftX + Math.sin(t * 0.65 + i) * m.age * 2.4, m.anchor.y + m.age * 25, m.anchor.z + m.age * m.driftZ);
    ageAttr.setX(i, m.age);
  }
  posAttr.needsUpdate = true;
  ageAttr.needsUpdate = true;

  // Rain streaks
  if (rainLines.visible) {
    const rp = rainGeo.attributes.position.array;
    for (let i = 0; i < RAIN_COUNT; i++) {
      const idx = i * 6, dy = rainSpeeds[i] * dt;
      rp[idx] -= dy * 0.12; rp[idx + 1] -= dy; rp[idx + 3] -= dy * 0.12; rp[idx + 4] -= dy;
      if (rp[idx + 1] < 0) {
        const nx = (Math.random() - 0.5) * 190, ny = 75 + Math.random() * 25, nz = (Math.random() - 0.5) * 210 + 18;
        rp[idx] = nx; rp[idx + 1] = ny; rp[idx + 2] = nz; rp[idx + 3] = nx - 0.34; rp[idx + 4] = ny - 2.6; rp[idx + 5] = nz - 0.14;
      }
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  // Gentle coastal breeze drift for elevated light-caught atmospheric motes
  const mAttr = moteGeo.attributes.position;
  for (let i = 0; i < MOTE_COUNT; i++) {
    const mm = moteMeta[i];
    const nx = ((mm.x0 + t * mm.vx + 54) % 108) - 54;
    const ny = mm.y0 + Math.sin(t * 0.55 + mm.ph) * 0.85;
    mAttr.setXYZ(i, nx, ny, mm.z0 + Math.cos(t * 0.40 + mm.ph) * 0.65);
  }
  mAttr.needsUpdate = true;

  // Overhead pipe pulses (single GPU InstancedMesh: whisper-subtle in nominal free-roam; vivid HDR surges in walkthroughs!)
  const speedMult = activeSim === "spike" ? 2.3 : activeSim === "mcp" ? 1.55 : 1.0;
  for (let i = 0; i < pulses.length; i++) {
    const pk = pulses[i];
    pk.u = (pk.u + dt * pk.speed * speedMult) % 1;
    samplePolyline(pk.path.pts, pk.u, _pVec);
    samplePolyline(pk.path.pts, pk.u + 0.006, _pNext);
    pulseDummy.position.copy(_pVec); pulseDummy.lookAt(_pNext);
    if (activeSim === "spike" && pk.path.role === "spike") {
      pulseColor.setRGB(5.8, 2.8, 0.50); pulseDummy.scale.set(2.2, 2.2, 1.55);
    } else if (activeSim === "mvcc" && pk.path.role === "mvcc") {
      pulseColor.setRGB(i % 2 === 0 ? 6.2 : 2.2, i % 2 === 0 ? 0.62 : 4.2, i % 2 === 0 ? 0.78 : 5.2);
      pulseDummy.scale.set(2.0, 2.0, 1.45);
    } else if (activeSim === "mcp" && pk.path.role === "mcp") {
      pulseColor.setRGB(1.8, 4.6, 5.8); pulseDummy.scale.set(2.0, 2.0, 1.45);
    } else if (activeSim === "nominal") {
      pulseColor.setRGB(0.26, 0.72, 0.96); pulseDummy.scale.set(0.70, 0.70, 0.85);
    } else {
      pulseColor.setRGB(0.18, 0.45, 0.62); pulseDummy.scale.set(0.55, 0.55, 0.65);
    }
    pulseDummy.updateMatrix();
    pulseInstMesh.setMatrixAt(i, pulseDummy.matrix);
    pulseInstMesh.setColorAt(i, pulseColor);
  }
  pulseInstMesh.instanceMatrix.needsUpdate = true;
  if (pulseInstMesh.instanceColor) pulseInstMesh.instanceColor.needsUpdate = true;

  // Knowledge Twin Zone Lighting, 3D Mastery Heatmap Pillars & Silos
  for (const [id, zl] of Object.entries(zoneLights)) {
    const m = getZoneMastery(id), zr = zoneRings[id], isSel = selectedZoneId === id;
    if (zr?.pillar) zr.pillar.visible = heatmapMode;
    if (t < zl.alarmUntil) {
      const fl = 0.5 + 0.5 * Math.sin(t * 16.0);
      zl.light.color.setHex(0xff384c); zl.light.intensity = zl.base * (1.25 + fl * 1.15);
      if (zr) { zr.mat.color.setRGB(6.0, 0.55, 0.65); zr.mat.opacity = 0.55 + fl * 0.40; }
    } else if (t < zl.surgeUntil) {
      zl.light.color.copy(zl.baseColor); zl.light.intensity = zl.base * 1.8;
      if (zr) { zr.mat.color.copy(zr.baseColor).multiplyScalar(3.4); zr.mat.opacity = 0.85; }
    } else if (heatmapMode) {
      const isWeak = m.pct < 40 || m.wrong > 0;
      const isMaster = m.pct >= 80 && m.wrong === 0;
      const pulse = 0.5 + 0.5 * Math.sin(t * (isWeak ? 4.2 : 1.8) + id.length);
      if (zr?.pMat) zr.pMat.uniforms.uTime.value = t;
      if (isWeak) {
        zl.light.color.setHex(0xff6a46); zl.light.intensity = zl.base * (1.10 + pulse * 0.45);
        if (zr) {
          zr.mat.color.setRGB(4.4, 1.25, 0.55); zr.mat.opacity = 0.65 + pulse * 0.30;
          zr.pMat.uniforms.uColor.value.setHex(0xff6e42); zr.pMat.uniforms.uOpacity.value = 0.24 + pulse * 0.14;
        }
      } else if (isMaster) {
        zl.light.color.setHex(0x4ae0b0); zl.light.intensity = zl.base * 1.05;
        if (zr) {
          zr.mat.color.setRGB(1.1, 3.6, 2.6); zr.mat.opacity = 0.48;
          zr.pMat.uniforms.uColor.value.setHex(0x4ae0b0); zr.pMat.uniforms.uOpacity.value = 0.18;
        }
      } else {
        zl.light.color.setHex(0x58c8f4); zl.light.intensity = zl.base * 1.05;
        if (zr) {
          zr.mat.color.setRGB(1.2, 3.0, 4.0); zr.mat.opacity = 0.52;
          zr.pMat.uniforms.uColor.value.setHex(0x58c8f4); zr.pMat.uniforms.uOpacity.value = 0.20;
        }
      }
    } else {
      zl.light.color.copy(zl.baseColor); zl.light.intensity = zl.base * (0.58 + (m.pct / 100) * 0.68) + Math.sin(t * 2.4 + id.length) * 6;
      const isHi = isSel || hoveredZoneId === id;
      if (zr) { zr.mat.color.copy(zr.baseColor).multiplyScalar(isHi ? 2.6 : 1.0 + (m.pct / 100) * 1.1); zr.mat.opacity = isHi ? 0.72 + 0.14 * Math.sin(t * 3.2) : 0.14 + (m.pct / 100) * 0.22; }
    }
  }
  for (const sh of plant.siloHighlights) {
    if (activeSim === "spike") {
      const w = Math.sin(t * 6.0 - sh.index * 0.45);
      sh.mat.color.setRGB(w > 0.2 ? 4.4 : 1.2, w > 0.2 ? 2.2 : 3.0, w > 0.2 ? 0.45 : 3.8);
    } else {
      const lit = sh.index < Math.ceil((getZoneMastery("system").pct / 100) * 16);
      sh.mat.color.setRGB(lit ? 0.46 : 0.16, lit ? 1.18 : 0.36, lit ? 1.54 : 0.50);
    }
  }

  // Update 3D projected labels
  updateProjectedMarkers();
  plant.groundMat.uniforms.uTime.value = t;

  // PASS A: Real-Time Planar Wet-Asphalt Mirror Reflection Pass!
  if (ultraFidelity) renderPlanarReflection();

  // PASS B: Full WebGL2 Depth-SSAO + Telephoto Optical Far-Bokeh + Dual-Scale HDR Bloom + 6-Point DSLR Star-Glare + ACES + FXAA!
  pipeline.render(scene, camera, t, camera.position.distanceTo(camTarget));

  if (!bootDismissed) {
    bootDismissed = true;
    document.getElementById("boot-veil")?.classList.add("is-ready");
  }
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  pipeline.resize(window.innerWidth, window.innerHeight);
  plant.groundMat.uniforms.tReflect.value = pipeline.rtReflect.texture;
  steamMat.uniforms.uPixelRat.value = Math.min(window.devicePixelRatio || 1, 2);
});

window.__snapCam = (presetKey) => {
  const p = CAM_PRESETS[presetKey];
  if (!p) return false;
  flyTo(p.pos, p.target, p.fov);
  sph.theta = desiredSph.theta; sph.phi = desiredSph.phi; sph.r = desiredSph.r;
  camTarget.copy(desiredTarget);
  camera.fov = desiredFov; camera.updateProjectionMatrix();
  setAutoOrbit(false);
  showreelIdx = Math.max(0, SHOWREEL_KEYS.indexOf(presetKey));
  updateCinemaCaption(presetKey);
  document.querySelectorAll(".cam-btn").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-cam") === presetKey));
  return true;
};
window.__snapNow = () => { sph.theta = desiredSph.theta; sph.phi = desiredSph.phi; sph.r = desiredSph.r; camTarget.copy(desiredTarget); camera.fov = desiredFov; camera.updateProjectionMatrix(); return true; };
window.__setCustomCam = (pos, target, fov = 28) => {
  flyTo(pos, target, fov);
  sph.theta = desiredSph.theta; sph.phi = desiredSph.phi; sph.r = desiredSph.r;
  camTarget.copy(desiredTarget);
  camera.fov = desiredFov; camera.updateProjectionMatrix();
  setAutoOrbit(false);
  return true;
};
window.__setMood = (m) => { setAtmosphereMood(m); return activeMood; };
window.__capturePostcard = (opts) => capturePostcard(opts);
window.__exportMarkdown = (opts) => exportMarkdownReview(opts);
window.__buildResumeBullets = () => buildResumeBullets();
window.__toggleHeatmap = (on) => { setHeatmapMode(on !== undefined ? on : !heatmapMode); return heatmapMode; };
window.__foundryState = () => ({
  selectedZoneId, activeWalkthrough, walkStepIdx, activeMood, ultraFidelity, autoOrbit, heatmapMode, drillFilter,
  streakDays: getLearningStreak(),
  sceneCalls: pipeline.lastSceneCalls || 0,
  sceneTris: pipeline.lastSceneTris || 0,
  fov: Number(camera.fov.toFixed(1)),
  walkArcActive: walkArcGroup.visible,
  walkRingActive: walkRing.visible,
  globalMastery: getGlobalMastery(),
  camPos: camera.position.toArray().map((n) => Number(n.toFixed(1)))
});

/* Deep-Link URL Router (#zone=juc&walk=mcp_flow&cam=boulevard&mood=rain&tab=drill) for Bidirectional Blog Monograph Navigation! */
function applyUrlDeepLink() {
  const raw = (window.location.hash || "").replace(/^#/, "") || (window.location.search || "").replace(/^\?/, "");
  if (!raw) return;
  const params = new URLSearchParams(raw);
  const moodP = params.get("mood");
  if (moodP && ["night", "rain", "dawn"].includes(moodP)) setAtmosphereMood(moodP);
  const camP = params.get("cam");
  if (camP && CAM_PRESETS[camP]) window.__snapCam(camP);
  const walkP = params.get("walk");
  const zoneP = params.get("zone");
  const tabP = params.get("tab");
  if (walkP && WALKTHROUGHS[walkP]) {
    startWalkthrough(walkP);
  } else if (zoneP && ZONES[zoneP]) {
    if (tabP && ["checklist", "drill", "notes"].includes(tabP)) activeTab = tabP;
    openWorkstation(zoneP, true);
    triggerZonePulse(zoneP, "surge");
  }
  if (params.get("heatmap") === "1") setHeatmapMode(true);
}
applyUrlDeepLink();
window.addEventListener("hashchange", applyUrlDeepLink);

requestAnimationFrame(animate);
