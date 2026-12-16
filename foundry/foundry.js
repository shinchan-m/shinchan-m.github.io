/**
 * MJC // KNOWLEDGE REFINERY 3D — Zhenhai Mega-Plant Scale × Backend Learning Control Room
 * 360m × 360m 6-Zone Petrochemical Metropolis · Procedural PBR Cladding · WebGL2 HDR Bloom
 * Physical Knowledge Twin: Study Checkpoints, Interview Drills, Real-Code Walkthroughs & Shift Logs
 */
import * as THREE from "./vendor/three.module.min.js";
import { ZONES, WALKTHROUGHS } from "./learning-data.js";
import {
  createCladdingTextures,
  createBlueSteelRoughness,
  createRefineryGroundTextures,
  createRadialFadeAlpha,
  createSkyTexture,
  createSteamTexture,
  HDRBloomPipeline
} from "./textures-bloom.js";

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
      notes: parsed.notes || fallback.notes
    };
  } catch {
    return fallback;
  }
}

let store = loadStore();
function saveStore() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch {}
}
function bumpDaily(field) {
  const k = todayKey();
  if (!store.daily[k]) store.daily[k] = { checks: 0, drills: 0, pomodoros: 0 };
  store.daily[k][field] = (store.daily[k][field] || 0) + 1;
}
function getTodayStats() {
  return store.daily[todayKey()] || { checks: 0, drills: 0, pomodoros: 0 };
}

function getZoneMastery(zoneId) {
  const z = ZONES[zoneId];
  if (!z) return { done: 0, total: 0, pct: 0 };
  const total = z.checklist.length;
  let done = 0;
  for (const item of z.checklist) {
    if (store.checked[item.id]) done++;
  }
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
}

function getGlobalMastery() {
  let done = 0, total = 0, drillsOk = 0, drillsTotal = 0;
  for (const z of Object.values(ZONES)) {
    total += z.checklist.length;
    for (const item of z.checklist) if (store.checked[item.id]) done++;
    drillsTotal += z.drills.length;
    z.drills.forEach((_, idx) => {
      if (store.drillsPassed[`${z.id}-${idx}`]) drillsOk++;
    });
  }
  return {
    done, total,
    pct: total ? Math.round((done / total) * 100) : 0,
    drillsOk, drillsTotal,
    wrongCount: Object.keys(store.drillsWrong || {}).length
  };
}

/* ==========================================================
 * 2. Camera Presets (5 Cinematic Zhenhai Industrial Angles)
 * ========================================================== */
const CAM_PRESETS = {
  aerial:    { pos: [0, 56, 138],   target: [0, 14, 4] },      // Photo 1: Wide symmetrical aerial mega-refinery vista
  tower:     { pos: [24, 22, 36],   target: [-28, 28, -24] },  // Photo 2: Heroic diagonal up full 52m riveted tower + spiral stairs + beacon
  furnace:   { pos: [76, 33, 24],   target: [28, 13, -20] },   // Photo 4: High industrial density over blue trusses + 6 amber stacks
  boulevard: { pos: [0, 14.5, 114], target: [0, 13, -30] },    // Low dramatic tunnel down wet boulevard under 5 pipe bridges
  tanks:     { pos: [70, 34, 118],  target: [4, 12, 50] }      // Sweeping unobstructed overview of Hortonspheres, silos, tanks & FCC cracker
};

/* ==========================================================
 * 3. WebGL2 Renderer, HDR Bloom Pipeline & Steel-Teal Night Sky
 * ========================================================== */
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
// Keep linear HDR values intact into rtScene; ACES Filmic + sRGB runs inside HDRBloomPipeline!
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

const hdrPipeline = new HDRBloomPipeline(renderer, window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x071a27);
scene.fog = new THREE.FogExp2(0x071a27, 0.0040);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.6, 1400);

/* Rich Night-Industrial PMREM Environment Map so brushed stainless steel
   and wet concrete mirror crisp cold-halogen + warm-sodium industrial horizons */
(function buildIndustrialPMREM() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x040d16);

  const strip = (hex, mult, x, y, z, sx, sy, sz) => {
    const col = new THREE.Color(hex).multiplyScalar(mult);
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(sx, sy, sz),
      new THREE.MeshBasicMaterial({ color: col, toneMapped: false })
    );
    m.position.set(x, y, z);
    envScene.add(m);
  };
  // Crisp cold cyan-white halogen studio bands
  strip(0xc8f6ff, 2.2, -22, 24, -14, 28, 1.4, 8);
  strip(0x74dfff, 1.9,  24, 26,  18, 32, 1.4, 8);
  strip(0x286488, 1.2,   0, 14, -40, 80, 10, 1);
  strip(0x1f5270, 1.0,   0, 12,  42, 80, 8, 1);
  // Warm sodium-amber cracking furnace reflection bands on horizon
  strip(0xff9c34, 2.4,  34, 5, -18, 20, 4.5, 18);
  strip(0xff7e24, 1.8, -32, 4,  22, 18, 3.5, 18);

  const rt = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  scene.environment = rt.texture;
})();

/* Deep Steel-Teal Night Sky Dome locked to camera position (3 Cinema Moods: Night / Rain / Pre-Dawn!) */
const skyTextures = {
  night: createSkyTexture("night"),
  rain:  createSkyTexture("rain"),
  dawn:  createSkyTexture("dawn")
};
const skyMat = new THREE.MeshBasicMaterial({ map: skyTextures.night, side: THREE.BackSide, fog: false, depthWrite: false });
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(540, 40, 24), skyMat);
scene.add(skyDome);

/* ==========================================================
 * 4. Procedural PBR Materials & HDR Emissive Fixtures
 * ========================================================== */
const claddingTex = createCladdingTextures();
const blueRoughTex = createBlueSteelRoughness();
const groundTex = createRefineryGroundTextures();
const steamTex = createSteamTexture();

const matCladding = new THREE.MeshStandardMaterial({
  map: claddingTex.map,
  bumpMap: claddingTex.bumpMap,
  bumpScale: 0.22,
  roughnessMap: claddingTex.roughnessMap,
  roughness: 0.92,
  metalness: 0.90
});

const matPipeSilver = new THREE.MeshStandardMaterial({
  color: 0xc2d6e4,
  metalness: 0.94,
  roughness: 0.19
});

const matBlueSteel = new THREE.MeshStandardMaterial({
  color: 0x164c73,
  roughnessMap: blueRoughTex,
  roughness: 0.92,
  metalness: 0.58
});

const matDarkSteel = new THREE.MeshStandardMaterial({
  color: 0x162330,
  metalness: 0.78,
  roughness: 0.40
});

const matYellow = new THREE.MeshStandardMaterial({
  color: 0xf0ba34,
  metalness: 0.22,
  roughness: 0.42
});

const matCopperBand = new THREE.MeshStandardMaterial({
  color: 0x9b6b4b,
  metalness: 0.85,
  roughness: 0.28
});

const matWhiteTank = new THREE.MeshStandardMaterial({
  color: 0xd5e3ec,
  bumpMap: claddingTex.bumpMap,
  bumpScale: 0.08,
  metalness: 0.52,
  roughness: 0.28
});

const matRedStripe = new THREE.MeshStandardMaterial({
  color: 0xbf323b,
  metalness: 0.24,
  roughness: 0.46
});

// Calibrated Linear HDR Emissive Fixtures (crisp Hasselblad night sparkle, zero cyan washout!)
const matHdrCyan  = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 2.95, 3.85), toneMapped: false });
const matHdrWhite = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.35, 2.95, 3.35), toneMapped: false });
const matHdrAmber = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.40, 2.05, 0.44), toneMapped: false });
const matHdrRed   = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.40, 0.45, 0.62), toneMapped: false });

/* Seamless Rain-Wet Industrial Ground & Radially Feathered Infinite Horizon Apron (Zero Dawn Rim!) */
const outerApron = new THREE.Mesh(
  new THREE.CircleGeometry(720, 64),
  new THREE.MeshStandardMaterial({
    color: 0x071a27,
    alphaMap: createRadialFadeAlpha(),
    transparent: true,
    depthWrite: false,
    roughness: 0.80,
    metalness: 0.14
  })
);
outerApron.rotation.x = -Math.PI / 2;
outerApron.position.y = -0.06;
scene.add(outerApron);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(340, 340),
  new THREE.MeshStandardMaterial({
    map: groundTex.map,
    roughnessMap: groundTex.roughnessMap,
    roughness: 0.92,
    metalness: 0.34
  })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

/* ==========================================================
 * 5. Studio Lighting Rig + Per-Zone Knowledge Twin PointLights
 * ========================================================== */
const hemiLight = new THREE.HemisphereLight(0x4c8cb4, 0x08131d, 0.85);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xc2ebff, 1.35);
keyLight.position.set(55, 92, 48);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x2f76aa, 0.78);
rimLight.position.set(-70, 54, -65);
scene.add(rimLight);

// 6 Dynamic Zone Lights — intensity scales live with your real learning mastery %!
const zoneLights = {};
const zoneLightSpecs = {
  juc:    { color: 0x8ce8ff, pos: [-26, 30, -20], base: 125, dist: 82 },
  innodb: { color: 0xffa654, pos: [-28, 22,  24], base: 118, dist: 76 },
  redis:  { color: 0xff9a30, pos: [ 30, 20, -20], base: 155, dist: 84 },
  agent:  { color: 0x76ebd0, pos: [ 39, 30,  31], base: 102, dist: 82 },
  infra:  { color: 0x80c8ff, pos: [-28, 20,  62], base: 110, dist: 76 },
  system: { color: 0xb2b8ff, pos: [ 30, 20,  62], base: 115, dist: 78 }
};
for (const [id, spec] of Object.entries(zoneLightSpecs)) {
  const pl = new THREE.PointLight(spec.color, spec.base, spec.dist, 1.45);
  pl.position.set(...spec.pos);
  scene.add(pl);
  zoneLights[id] = { light: pl, baseColor: new THREE.Color(spec.color), base: spec.base, alarmUntil: 0, surgeUntil: 0 };
}

// Boulevard spine illumination (elevated smoothly so wet asphalt reflects silky continuous sheen!)
const ptBlvdN = new THREE.PointLight(0xb2f0ff, 88, 78, 1.45);
ptBlvdN.position.set(0, 22, -14);
scene.add(ptBlvdN);
const ptBlvdS = new THREE.PointLight(0xa4e8ff, 74, 78, 1.45);
ptBlvdS.position.set(0, 22, 44);
scene.add(ptBlvdS);

/* ==========================================================
 * 6. High-Throughput Instanced Geometry Batcher (60fps!)
 * ========================================================== */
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

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vM = new THREE.Vector3();
const _vD = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _qt = new THREE.Quaternion();
const _sc = new THREE.Vector3();

function addStrut(batch, x1, y1, z1, x2, y2, z2, thick = 0.14) {
  _vA.set(x1, y1, z1);
  _vB.set(x2, y2, z2);
  const len = _vA.distanceTo(_vB);
  if (len < 0.02) return;
  _vM.addVectors(_vA, _vB).multiplyScalar(0.5);
  _vD.subVectors(_vB, _vA).divideScalar(len);
  _qt.setFromUnitVectors(_up, _vD);
  _sc.set(thick, len, thick);
  batch.addMatrix(new THREE.Matrix4().compose(_vM, _qt, _sc));
}

const unitBox = new THREE.BoxGeometry(1, 1, 1);
const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 20);
const unitCylHi = new THREE.CylinderGeometry(1, 1, 1, 28);
const unitSph = new THREE.SphereGeometry(1, 12, 10);

const B = {
  blue:     new Batcher(unitBox, matBlueSteel),
  dark:     new Batcher(unitBox, matDarkSteel),
  yellow:   new Batcher(unitBox, matYellow),
  cladBox:  new Batcher(unitBox, matCladding),
  cClad:    new Batcher(unitCylHi, matCladding),
  cPipe:    new Batcher(unitCyl, matPipeSilver),
  cBlue:    new Batcher(unitCyl, matBlueSteel),
  cDark:    new Batcher(unitCyl, matDarkSteel),
  cWarm:    new Batcher(unitCyl, matCopperBand),
  cWhite:   new Batcher(unitCylHi, matWhiteTank),
  cRed:     new Batcher(unitCyl, matRedStripe),
  // True physical HDR Emissive Fixtures (no fake sprite circles!)
  hdrCyan:  new Batcher(unitBox, matHdrCyan),
  hdrWhite: new Batcher(unitBox, matHdrWhite),
  hdrAmber: new Batcher(unitBox, matHdrAmber),
  hdrPinC:  new Batcher(unitSph, matHdrCyan),
  hdrPinA:  new Batcher(unitSph, matHdrAmber)
};

const beacons = [];
const flares = [];
const steamAnchors = [];
const fanRotors = [];

function addBeacon(x, y, z, phase = 0, radius = 0.28) {
  const mat = matHdrRed.clone();
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), mat);
  bulb.position.set(x, y, z);
  scene.add(bulb);
  beacons.push({ bulb, mat, phase });
}

function addFlareFlame(x, y, z, phase = 0) {
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(7.0, 3.2, 0.55), toneMapped: false });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.6, 10), mat);
  cone.position.set(x, y + 1.8, z);
  scene.add(cone);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 10, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(8.5, 5.8, 1.8), toneMapped: false })
  );
  core.position.set(x, y + 0.6, z);
  scene.add(core);
  flares.push({ cone, core, phase });
  steamAnchors.push(new THREE.Vector3(x, y + 3.2, z));
}

/* ==========================================================
 * 7. Architectural Mega-Plant Helpers (Authentic Zhenhai Detail!)
 * ========================================================== */

/** Open Prussian-Blue Structural Steel Bay with X-Bracing, Yellow Double Handrails & HDR Halogen Work-Bars */
function addSteelStructure(x, z, w, d, levels, levelH = 4.2, withAmber = false) {
  const colsX = Math.max(2, Math.round(w / 5.4) + 1);
  const colsZ = Math.max(2, Math.round(d / 5.4) + 1);
  const totalH = levels * levelH;
  const x0 = x - w / 2;
  const z0 = z - d / 2;

  for (let ix = 0; ix < colsX; ix++) {
    const cx = x0 + (ix / (colsX - 1)) * w;
    for (let iz = 0; iz < colsZ; iz++) {
      const cz = z0 + (iz / (colsZ - 1)) * d;
      B.blue.add(cx, totalH / 2, cz, 0.36, totalH, 0.36);
    }
  }

  // Perimeter diagonal X-bracing struts
  for (let lv = 0; lv < levels; lv++) {
    const yLo = lv * levelH + 0.18;
    const yHi = (lv + 1) * levelH - 0.18;
    for (let ix = 0; ix < colsX - 1; ix++) {
      if ((ix + lv) % 2 !== 0) continue;
      const ax = x0 + (ix / (colsX - 1)) * w;
      const bx = x0 + ((ix + 1) / (colsX - 1)) * w;
      addStrut(B.blue, ax, yLo, z0, bx, yHi, z0, 0.13);
      addStrut(B.blue, bx, yLo, z0, ax, yHi, z0, 0.13);
      addStrut(B.blue, ax, yLo, z0 + d, bx, yHi, z0 + d, 0.13);
      addStrut(B.blue, bx, yLo, z0 + d, ax, yHi, z0 + d, 0.13);
    }
    for (let iz = 0; iz < colsZ - 1; iz++) {
      if ((iz + lv) % 2 !== 0) continue;
      const az = z0 + (iz / (colsZ - 1)) * d;
      const bz = z0 + ((iz + 1) / (colsZ - 1)) * d;
      addStrut(B.blue, x0, yLo, az, x0, yHi, bz, 0.13);
      addStrut(B.blue, x0, yLo, bz, x0, yHi, az, 0.13);
      addStrut(B.blue, x0 + w, yLo, az, x0 + w, yHi, bz, 0.13);
      addStrut(B.blue, x0 + w, yLo, bz, x0 + w, yHi, az, 0.13);
    }
  }

  // Horizontal girders + open perimeter catwalks + safety-yellow railings + crisp HDR work-bars
  for (let lv = 1; lv <= levels; lv++) {
    const y = lv * levelH;
    for (let iz = 0; iz < colsZ; iz++) {
      B.blue.add(x, y, z0 + (iz / (colsZ - 1)) * d, w + 0.3, 0.30, 0.26);
    }
    for (let ix = 0; ix < colsX; ix++) {
      B.blue.add(x0 + (ix / (colsX - 1)) * w, y, z, 0.26, 0.30, d + 0.3);
    }
    const walk = 1.05;
    B.dark.add(x, y + 0.14, z0 + walk / 2, w - 0.1, 0.10, walk);
    B.dark.add(x, y + 0.14, z0 + d - walk / 2, w - 0.1, 0.10, walk);
    B.dark.add(x0 + walk / 2, y + 0.14, z, walk, 0.10, d - walk * 2);
    B.dark.add(x0 + w - walk / 2, y + 0.14, z, walk, 0.10, d - walk * 2);

    // Double yellow safety rails + vertical stanchions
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

    // Crisp physical HDR halogen/amber tube worklights under girders!
    for (let ix = 0; ix < colsX; ix++) {
      const cx = x0 + (ix / (colsX - 1)) * w;
      if ((ix + lv) % 2 === 0) {
        if (withAmber && lv <= 2) {
          B.hdrAmber.add(cx, y - 0.22, z0 + d + 0.18, 0.95, 0.13, 0.14);
        } else {
          B.hdrWhite.add(cx, y - 0.22, z0 + d + 0.18, 0.95, 0.12, 0.14);
        }
      } else {
        B.hdrCyan.add(cx, y - 0.22, z0 - 0.18, 0.88, 0.12, 0.14);
      }
    }
    for (let iz = 0; iz < colsZ; iz += 2) {
      const cz = z0 + (iz / (colsZ - 1)) * d;
      B.hdrCyan.add(x0 - 0.18, y - 0.22, cz, 0.13, 0.12, 0.85);
      B.hdrCyan.add(x0 + w + 0.18, y - 0.22, cz, 0.13, 0.12, 0.85);
    }
  }
}

/** Hero Riveted Stainless Distillation Column with Spiral External Staircase, Knee-Braces & Gooseneck */
function addHeroColumn(x, z, rBase, height, tiers = 9, opts = {}) {
  const { hasBeacon = true, hasGooseneck = true, hasSpiralStair = true, angleOffset = 0 } = opts;
  const skirtH = 4.6;
  const hLow = (height - skirtH) * 0.54;
  const hTop = (height - skirtH) * 0.46;
  const rTop = rBase * 0.80;

  // Heavy flared steel skirt pedestal
  B.cDark.add(x, skirtH / 2, z, rBase * 1.18, skirtH, rBase * 1.18);
  // Riveted brushed stainless lower & upper pressure column
  B.cClad.add(x, skirtH + hLow / 2, z, rBase, hLow, rBase);
  B.cClad.add(x, skirtH + hLow + hTop / 2, z, rTop, hTop, rTop);

  // Tapered reducer frustum between lower and upper sections
  const frustum = new THREE.Mesh(
    new THREE.CylinderGeometry(rTop, rBase, 1.8, 28),
    matCladding
  );
  frustum.position.set(x, skirtH + hLow, z);
  scene.add(frustum);

  // Hemispherical top pressure dome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(rTop, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    matCladding
  );
  dome.position.set(x, height, z);
  scene.add(dome);

  // Circular inspection decks + structural diagonal knee-braces + yellow circular rails + HDR halogen lamps
  for (let i = 1; i <= tiers; i++) {
    const py = skirtH + 1.5 + ((height - skirtH - 3.5) * i) / tiers;
    const r = py < skirtH + hLow ? rBase : rTop;
    B.cDark.add(x, py, z, r * 1.07, 0.24, r * 1.07);
    B.cDark.add(x, py - 0.18, z, r + 1.55, 0.11, r + 1.55);

    // Cantilever knee braces under deck
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + angleOffset;
      addStrut(
        B.blue,
        x + Math.cos(a) * r, py - 1.35, z + Math.sin(a) * r,
        x + Math.cos(a) * (r + 1.45), py - 0.22, z + Math.sin(a) * (r + 1.45),
        0.10
      );
    }

    // Yellow circular handrail ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r + 1.48, 0.055, 6, 32), matYellow);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, py + 0.78, z);
    scene.add(ring);

    // 4 Crisp Physical HDR Halogen Floodlight Bars around every deck!
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + i * 0.55;
      const lx = x + Math.cos(a) * (r + 1.45);
      const lz = z + Math.sin(a) * (r + 1.45);
      if (i % 3 === 0 && k % 2 === 0) {
        B.hdrAmber.add(lx, py + 0.62, lz, 0.52, 0.13, 0.14, 0, -a, 0);
      } else {
        B.hdrWhite.add(lx, py + 0.62, lz, 0.58, 0.12, 0.14, 0, -a, 0);
      }
    }
  }

  // Real Spiral Wrap-Around External Steel Staircase! (Signature heavy-industrial realism!)
  if (hasSpiralStair) {
    const steps = Math.floor((height - 5) * 1.35);
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const sy = 3.5 + t * (height - 6.0);
      const a = angleOffset + t * Math.PI * 3.8;
      const r = (sy < skirtH + hLow ? rBase : rTop) + 0.72;
      const sx = x + Math.cos(a) * r;
      const sz = z + Math.sin(a) * r;
      B.dark.add(sx, sy, sz, 0.95, 0.09, 0.42, 0, -a, 0);
      if (s % 2 === 0) {
        const ox = x + Math.cos(a) * (r + 0.44);
        const oz = z + Math.sin(a) * (r + 0.44);
        B.yellow.add(ox, sy + 0.48, oz, 0.06, 0.92, 0.06);
      }
    }
  }

  // Triple external stainless downcomer / feed risers hugging the shaft
  for (let p = 0; p < 3; p++) {
    const a = angleOffset + 2.2 + p * 0.32;
    const pr = rBase + 0.55;
    B.cPipe.add(x + Math.cos(a) * pr, height * 0.46, z + Math.sin(a) * pr, 0.24 - p * 0.03, height * 0.88, 0.24 - p * 0.03);
  }

  // Dramatic curved overhead vapor gooseneck pipe (Photo 3 iconic silhouette!)
  if (hasGooseneck) {
    const gx = Math.cos(angleOffset + Math.PI);
    const gz = Math.sin(angleOffset + Math.PI);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, height + rTop * 0.65, z),
      new THREE.Vector3(x, height + rTop + 3.2, z),
      new THREE.Vector3(x + gx * (rBase + 2.3), height + rTop + 2.7, z + gz * (rBase + 2.3)),
      new THREE.Vector3(x + gx * (rBase + 2.5), height * 0.68, z + gz * (rBase + 2.5)),
      new THREE.Vector3(x + gx * (rBase + 2.5), 5.5, z + gz * (rBase + 2.5))
    ]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 26, 0.46, 12, false), matPipeSilver));
  }

  if (hasBeacon) {
    B.cDark.add(x, height + rTop + 2.2, z, 0.08, 4.4, 0.08);
    addBeacon(x, height + rTop + 4.5, z, x * 0.14 + z * 0.11, 0.30);
    // Authentic Petrochemical Tower Top Maintenance Davit Crane Arm (Photo 2 signature!)
    const da = angleOffset + 0.8;
    const dx = Math.cos(da), dz = Math.sin(da);
    B.yellow.add(x + dx * (rTop * 0.65), height + rTop + 1.1, z + dz * (rTop * 0.65), 0.16, 2.4, 0.16);
    B.yellow.add(x + dx * (rTop * 1.35), height + rTop + 2.2, z + dz * (rTop * 1.35), 0.14, 0.14, rTop * 1.6, 0, Math.atan2(dx, dz), 0);
  }
}

/** Elevated Multi-Tier Steel Pipe-Rack Corridor carrying 8 parallel gleaming silver conduits per tier */
function addPipeCorridor(x1, z1, x2, z2, levels = 2, baseH = 7.4, width = 5.4, pipesPerTier = 8) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);
  const cx = (x1 + x2) / 2;
  const cz = (z1 + z2) / 2;
  const bays = Math.max(2, Math.round(len / 8.0));
  const nx = Math.cos(angle);
  const nz = -Math.sin(angle);
  const isEW = Math.abs(dx) > Math.abs(dz);

  for (let i = 0; i <= bays; i++) {
    const t = i / bays;
    const px = x1 + dx * t;
    const pz = z1 + dz * t;
    const topH = baseH + (levels - 1) * 2.6 + 1.2;

    // Keep central boulevard (|x| < 7.2) & cross roads free of pillars!
    const inMainRoad = isEW && Math.abs(px) < 7.6;
    const inCrossRoad = !isEW && (Math.abs(pz) < 4.8 || Math.abs(pz + 46) < 4.8 || Math.abs(pz - 42) < 4.8 || Math.abs(pz - 84) < 4.8);
    if (!inMainRoad && !inCrossRoad) {
      B.blue.add(px - nx * (width / 2), topH / 2, pz - nz * (width / 2), 0.38, topH, 0.38, 0, angle, 0);
      B.blue.add(px + nx * (width / 2), topH / 2, pz + nz * (width / 2), 0.38, topH, 0.38, 0, angle, 0);
    }

    for (let lv = 0; lv < levels; lv++) {
      const y = baseH + lv * 2.6;
      B.blue.add(px, y, pz, width + 0.5, 0.32, 0.32, 0, angle, 0);
    }
    if (i < bays && levels >= 2) {
      const t2 = (i + 1) / bays;
      const px2 = x1 + dx * t2;
      const pz2 = z1 + dz * t2;
      addStrut(B.blue, px - nx * (width / 2), baseH, pz - nz * (width / 2), px2 - nx * (width / 2), baseH + 2.6, pz2 - nz * (width / 2), 0.12);
      addStrut(B.blue, px + nx * (width / 2), baseH, pz + nz * (width / 2), px2 + nx * (width / 2), baseH + 2.6, pz2 + nz * (width / 2), 0.12);
    }
    if (i % 2 === 1) {
      B.hdrWhite.add(px, baseH - 0.24, pz, 1.6, 0.12, 0.16, 0, angle, 0);
    }
  }

  for (let lv = 0; lv < levels; lv++) {
    const y = baseH + lv * 2.6;
    B.blue.add(cx - nx * (width / 2), y, cz - nz * (width / 2), 0.24, 0.30, len, 0, angle, 0);
    B.blue.add(cx + nx * (width / 2), y, cz + nz * (width / 2), 0.24, 0.30, len, 0, angle, 0);
    B.yellow.add(cx - nx * (width / 2), y + 0.92, cz - nz * (width / 2), 0.08, 0.08, len, 0, angle, 0);
    B.yellow.add(cx + nx * (width / 2), y + 0.92, cz + nz * (width / 2), 0.08, 0.08, len, 0, angle, 0);

    for (let p = 0; p < pipesPerTier; p++) {
      const off = -width * 0.40 + (p / Math.max(1, pipesPerTier - 1)) * (width * 0.80);
      const rPipe = p % 3 === 0 ? 0.30 : p % 2 === 0 ? 0.22 : 0.17;
      B.cPipe.add(cx + nx * off, y + 0.44, cz + nz * off, rPipe, len, rPipe, Math.PI / 2, angle, 0);
    }
  }
}

/** Iconic Photo-4 Thermal Cracking Furnace Bay with Glowing Amber Burner Grates & Stack */
function addCrackingFurnace(fx, fz) {
  // Lower radiant firebox
  B.dark.add(fx, 4.6, fz, 4.2, 8.8, 6.2);
  // Slatted incandescent HDR amber burner inspection grates (front + back)
  for (let s = 0; s < 3; s++) {
    B.hdrAmber.add(fx, 2.2 + s * 1.15, fz + 3.16, 2.6, 0.28, 0.10);
    B.hdrAmber.add(fx, 2.2 + s * 1.15, fz - 3.16, 2.2, 0.24, 0.10);
  }
  // Upper convection hood
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.2, 3.2, 16), matDarkSteel);
  hood.position.set(fx, 10.6, fz);
  scene.add(hood);
  // Tall stainless exhaust stack + bronze-copper thermal band + glowing stack heat crown
  B.cClad.add(fx, 19.2, fz, 1.25, 14.5, 1.25);
  B.cWarm.add(fx, 27.6, fz, 1.32, 2.6, 1.32);
  // Subtle incandescent stack mouth ring
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.16, 8, 22), matHdrAmber);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(fx, 28.9, fz);
  scene.add(rim);
  steamAnchors.push(new THREE.Vector3(fx, 29.5, fz));
}

/** White-Titanium Spherical Pressure Vessel (Hortonsphere) with Cross-Braced Legs & Catwalk */
function addHortonsphere(x, z, r = 5.4) {
  const cy = r + 3.8;
  const sph = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), matWhiteTank);
  sph.position.set(x, cy, z);
  scene.add(sph);

  // Equatorial yellow walkway + dark steel skirt band
  const eqWalk = new THREE.Mesh(new THREE.TorusGeometry(r + 0.55, 0.18, 8, 36), matDarkSteel);
  eqWalk.rotation.x = Math.PI / 2; eqWalk.position.set(x, cy - 0.15, z);
  scene.add(eqWalk);
  const eqRail = new THREE.Mesh(new THREE.TorusGeometry(r + 0.72, 0.06, 6, 36), matYellow);
  eqRail.rotation.x = Math.PI / 2; eqRail.position.set(x, cy + 0.72, z);
  scene.add(eqRail);

  // 8 Blue steel support legs + diagonal X-bracing between legs!
  const legPts = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const lx = x + Math.cos(a) * (r * 0.94);
    const lz = z + Math.sin(a) * (r * 0.94);
    B.cBlue.add(lx, cy * 0.5, lz, 0.30, cy, 0.30);
    legPts.push([lx, lz]);
  }
  for (let k = 0; k < 8; k++) {
    const [ax, az] = legPts[k];
    const [bx, bz] = legPts[(k + 1) % 8];
    addStrut(B.blue, ax, 0.5, az, bx, cy * 0.68, bz, 0.10);
    addStrut(B.blue, bx, 0.5, bz, ax, cy * 0.68, az, 0.10);
  }
  // Top pressure relief valve & crisp HDR lamp + underside industrial containment basin lights
  B.cDark.add(x, cy + r + 0.9, z, 0.38, 1.8, 0.38);
  B.hdrWhite.add(x, cy + r + 1.85, z, 0.55, 0.14, 0.55);
  B.cPipe.add(x, cy * 0.45, z, 0.32, cy * 0.9, 0.32); // Central vertical bottom outlet standpipe
  B.hdrCyan.add(x, 0.35, z + r * 0.52, 0.85, 0.10, 0.16);
  B.hdrAmber.add(x, 0.35, z - r * 0.52, 0.85, 0.10, 0.16);
}

/** Cylindrical Cone-Roof Storage Tank with Wind-Girder Rings, Spiral Stairs, Inlet Valve & Crown Rail */
function addStorageTank(x, z, r = 5.4, h = 11.5) {
  B.cWhite.add(x, h / 2, z, r, h, r);
  B.cDark.add(x, 0.35, z, r * 1.05, 0.7, r * 1.05);
  // 3 Structural horizontal wind-girder stiffening collars around tank shell!
  for (const ry of [h * 0.32, h * 0.66, h + 0.12]) {
    B.cDark.add(x, ry, z, r * 1.028, 0.22, r * 1.028);
  }

  // Subtle low-pitched conical petrochemical roof plate + top pressure vent dome!
  const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.01, 1.45, 32), matCladding);
  roof.position.set(x, h + 0.85, z);
  scene.add(roof);
  B.cDark.add(x, h + 1.65, z, 0.55, 0.75, 0.55);

  const rail = new THREE.Mesh(new THREE.TorusGeometry(r - 0.12, 0.06, 6, 36), matYellow);
  rail.rotation.x = Math.PI / 2;
  rail.position.set(x, h + 1.05, z);
  scene.add(rail);

  // Base horizontal silver discharge manifold + crimson industrial valve wheel!
  B.cPipe.add(x + r + 1.4, 1.35, z, 0.28, 3.2, 0.28, 0, 0, Math.PI / 2);
  B.cRed.add(x + r + 1.6, 2.05, z, 0.36, 0.14, 0.36);

  // Vertical yellow crown handrail stanchion posts + pressure-gauge telemetry mast
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    B.yellow.add(x + Math.cos(a) * (r - 0.12), h + 0.62, z + Math.sin(a) * (r - 0.12), 0.06, 0.90, 0.06);
  }
  B.cDark.add(x, h + 2.45, z, 0.08, 1.4, 0.08);
  B.hdrWhite.add(x, h + 3.18, z, 0.24, 0.14, 0.24);

  // Wrap-around spiral staircase up tank wall
  for (let s = 0; s < 18; s++) {
    const t = s / 18;
    const a = t * Math.PI * 1.1;
    const sx = x + Math.cos(a) * (r + 0.45);
    const sz = z + Math.sin(a) * (r + 0.45);
    B.dark.add(sx, 0.6 + t * (h - 0.8), sz, 0.75, 0.09, 0.38, 0, -a, 0);
    if (s % 2 === 0) B.yellow.add(x + Math.cos(a) * (r + 0.82), 1.05 + t * (h - 0.8), z + Math.sin(a) * (r + 0.82), 0.06, 0.88, 0.06);
  }
  B.hdrCyan.add(x + r * 0.7, h + 0.9, z, 0.52, 0.12, 0.14);
  B.hdrCyan.add(x - r * 0.7, h + 0.9, z, 0.52, 0.12, 0.14);
}

/* ==========================================================
 * 8. Construct the 6 Hero Mega-Plant Zones + 360° Metropolis
 * ========================================================== */

/* --- ZONE A (-28, -24): Java Core & JUC Fractionation Complex (52m Hero Tower!) --- */
addHeroColumn(-28, -24, 3.8, 52, 10, { hasBeacon: true, hasGooseneck: true, hasSpiralStair: true, angleOffset: 0.4 });
addHeroColumn(-38, -28, 2.5, 38, 7,  { hasBeacon: true, hasGooseneck: true, hasSpiralStair: true, angleOffset: 1.6 });
addHeroColumn(-20, -34, 2.0, 31, 6,  { hasBeacon: false, hasGooseneck: false, hasSpiralStair: false, angleOffset: 0.0 });
addSteelStructure(-29, -27, 24, 18, 6, 4.4, false);
// 6 Horizontal Shell-and-Tube Reboiler Drums at base of Zone A
for (let i = 0; i < 6; i++) {
  const rx = -18 - i * 3.6;
  B.cClad.add(rx, 2.4, -12.5, 1.18, 8.6, 1.18, Math.PI / 2, 0, 0);
  B.cDark.add(rx, 2.4, -8.1, 1.26, 0.45, 1.26, Math.PI / 2, 0, 0);
  if (i % 2 === 0) B.hdrCyan.add(rx, 4.1, -11.5, 0.8, 0.12, 0.14);
}

/* --- ZONE C (+30, -22): Redis High-Concurrency 6-Furnace Thermal Cracking Battery (Photo 4!) --- */
addSteelStructure(30, -22, 34, 22, 4, 4.2, true);
for (let i = 0; i < 6; i++) {
  addCrackingFurnace(16.5 + i * 5.4, -27.5);
}
// Dense overhead horizontal vapor collector drums & 6 sweeping stainless U-bend thermal expansion loops!
for (let i = 0; i < 5; i++) {
  B.cPipe.add(30, 6.2 + (i % 2) * 3.8, -14.2 - i * 1.45, 0.85, 31, 0.85, 0, 0, Math.PI / 2);
}
for (let i = 0; i < 5; i++) {
  const ux = 17.5 + i * 6.2;
  const uCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(ux - 2.1, 13.0, -14.5),
    new THREE.Vector3(ux - 2.1, 16.8, -14.5),
    new THREE.Vector3(ux,       17.9, -14.5),
    new THREE.Vector3(ux + 2.1, 16.8, -14.5),
    new THREE.Vector3(ux + 2.1, 13.0, -14.5)
  ]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(uCurve, 20, 0.34, 10, false), matPipeSilver));
}
addBeacon(16.5, 31.2, -27.5, 0.8, 0.28);
addBeacon(43.5, 31.2, -27.5, 2.5, 0.28);

/* --- ZONE B (-30, +22): MySQL InnoDB & MVCC Hydrocracking Reactors + Fin-Fan Air-Coolers --- */
addHeroColumn(-36, 18, 2.9, 37, 7, { hasBeacon: true, hasGooseneck: true, hasSpiralStair: true, angleOffset: 0.9 });
addHeroColumn(-26, 26, 2.4, 30, 6, { hasBeacon: false, hasGooseneck: true, hasSpiralStair: false, angleOffset: 2.1 });
addSteelStructure(-30, 22, 26, 20, 4, 4.1, true);
// 3-Tier B+ Tree Horizontal Heat-Exchanger Bank
for (let lv = 0; lv < 3; lv++) {
  const y = 2.6 + lv * 3.5;
  for (let k = 0; k < 3; k++) {
    B.cClad.add(-21, y, 15.5 + k * 4.5, 1.02, 12.0, 1.02, 0, 0, Math.PI / 2);
    B.cWarm.add(-14.8, y, 15.5 + k * 4.5, 1.10, 0.55, 1.10, 0, 0, Math.PI / 2);
  }
}
// 4-Bay Industrial Fin-Fan Air-Cooler Bank with animated fan rotors!
for (let b = 0; b < 4; b++) {
  const fx = -39.5 + b * 4.8;
  const fz = 30.0;
  B.blue.add(fx, 8.6, fz, 4.4, 0.7, 5.2);
  B.cDark.add(fx, 9.25, fz, 1.65, 0.65, 1.65);
  const rotor = new THREE.Group();
  rotor.position.set(fx, 9.45, fz);
  const bladeGeo = new THREE.BoxGeometry(2.8, 0.08, 0.28);
  const b1 = new THREE.Mesh(bladeGeo, matPipeSilver);
  const b2 = new THREE.Mesh(bladeGeo, matPipeSilver);
  b2.rotation.y = Math.PI / 2;
  rotor.add(b1, b2);
  scene.add(rotor);
  fanRotors.push(rotor);
}
// Animated Overhead Safety-Yellow Industrial Gantry Crane Trolley atop Zone B InnoDB!
const craneTrolley = new THREE.Group();
{
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 19.6), matYellow);
  const hoist = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 2.2), matDarkSteel);
  hoist.position.set(0, -0.75, 2.5);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), matPipeSilver);
  cable.position.set(0, -2.5, 2.5);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.45), matHdrAmber);
  lamp.position.set(0, -1.35, 2.5);
  craneTrolley.add(bridge, hoist, cable, lamp);
  craneTrolley.position.set(-28, 17.2, 22);
  scene.add(craneTrolley);
}

/* --- ZONE D (+30, +22): Spring Boot & MCP AI Agent Bulbous FCC Catalytic Cracker + 64m Flare Derrick! --- */
addSteelStructure(30, 22, 28, 22, 5, 4.2, false);
// Iconic Bulbous FCC Regenerator Reactor Vessel (elevated wide-waist pressurized chamber!)
{
  const rx = 26, rz = 20;
  // 8-post structural pedestal under regenerator
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    B.cBlue.add(rx + Math.cos(a) * 4.2, 6.5, rz + Math.sin(a) * 4.2, 0.34, 13.0, 0.34);
  }
  // Wide pressurized regenerator cylinder + lower & upper conical transitions
  B.cClad.add(rx, 18.5, rz, 4.5, 10.5, 4.5);
  const botCone = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 2.2, 4.2, 28), matCladding);
  botCone.position.set(rx, 11.2, rz);
  scene.add(botCone);
  const topCone = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 4.5, 4.8, 28), matCladding);
  topCone.position.set(rx, 26.2, rz);
  scene.add(topCone);
  // Upper riser reactor stack rising to 45m!
  B.cClad.add(rx, 36.2, rz, 2.1, 15.6, 2.1);
  const fccDome = new THREE.Mesh(new THREE.SphereGeometry(2.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), matCladding);
  fccDome.position.set(rx, 44.0, rz);
  scene.add(fccDome);
  // Circular yellow maintenance decks + HDR halogen ring lights
  [14.5, 23.8, 31.0, 38.5, 43.2].forEach((py, idx) => {
    const rr = py < 25 ? 5.7 : 3.4;
    B.cDark.add(rx, py - 0.15, rz, rr, 0.12, rr);
    const tr = new THREE.Mesh(new THREE.TorusGeometry(rr - 0.08, 0.06, 6, 36), matYellow);
    tr.rotation.x = Math.PI / 2; tr.position.set(rx, py + 0.78, rz);
    scene.add(tr);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + idx * 0.6;
      B.hdrCyan.add(rx + Math.cos(a) * rr, py + 0.55, rz + Math.sin(a) * rr, 0.62, 0.13, 0.14, 0, -a, 0);
    }
  });
  addBeacon(rx, 48.2, rz, 1.9, 0.30);
  B.cDark.add(rx, 46.2, rz, 0.08, 4.0, 0.08);
  // Curved overhead catalyst transfer conduit from FCC to secondary fractionator
  const catCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(rx, 42.0, rz),
    new THREE.Vector3(rx + 6, 43.5, rz + 4),
    new THREE.Vector3(rx + 12, 34.5, rz + 7),
    new THREE.Vector3(rx + 12, 26.0, rz + 7)
  ]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(catCurve, 22, 0.58, 12, false), matPipeSilver));
}
addHeroColumn(38, 27, 2.3, 35, 6, { hasBeacon: false, hasGooseneck: true, hasSpiralStair: true, angleOffset: 2.6 });

// Towering 62m Open-Lattice Live Flare Derrick right behind Zone D!
{
  const fx = 44, fz = 12, fh = 60;
  for (const [ox, oz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) {
    addStrut(B.blue, fx + ox * 1.4, 0, fz + oz * 1.4, fx + ox * 0.55, fh, fz + oz * 0.55, 0.20);
  }
  for (let lv = 0; lv < 10; lv++) {
    const y1 = (lv / 10) * fh, y2 = ((lv + 1) / 10) * fh;
    const w1 = 2.2 - lv * 0.12, w2 = 2.2 - (lv + 1) * 0.12;
    addStrut(B.blue, fx - w1, y1, fz - w1, fx + w2, y2, fz - w2, 0.10);
    addStrut(B.blue, fx + w1, y1, fz + w1, fx - w2, y2, fz + w2, 0.10);
    addStrut(B.blue, fx - w1, y1, fz + w1, fx - w2, y2, fz - w2, 0.10);
    addStrut(B.blue, fx + w1, y1, fz - w1, fx + w2, y2, fz + w2, 0.10);
  }
  B.cDark.add(fx, fh / 2, fz, 0.42, fh + 2, 0.42);
  addFlareFlame(fx, fh + 1.0, fz, 0.4);
  addBeacon(fx + 1.1, fh * 0.65, fz, 3.1, 0.24);
}

/* --- ZONE E (-28, +62): Docker / Protocol Arterial Storage Tank Farm (4 Cone-Roof Tanks + Overhead Bridges!) --- */
addStorageTank(-38, 54, 5.2, 12.0);
addStorageTank(-25, 54, 5.2, 12.0);
addStorageTank(-38, 69, 5.2, 12.0);
addStorageTank(-25, 69, 5.2, 12.0);
// Elevated inter-tank maintenance steel catwalk bridges
for (const tz of [54, 69]) {
  B.blue.add(-31.5, 12.2, tz, 4.2, 0.25, 1.3);
  B.yellow.add(-31.5, 13.1, tz - 0.62, 4.2, 0.07, 0.07);
  B.yellow.add(-31.5, 13.1, tz + 0.62, 4.2, 0.07, 0.07);
}
addSteelStructure(-16, 62, 10, 26, 2, 4.4, false); // Manifold pump gantry beside tank farm

/* --- ZONE F (+30, +62): System Design 4× Hortonspheres + 4×4 Dynamic ConcurrentHashMap Bucket Silos --- */
addHortonsphere(38, 54, 5.2);
addHortonsphere(38, 70, 5.2);
addHortonsphere(24, 72, 4.6);
const siloHighlights = [];
for (let r = 0; r < 4; r++) {
  for (let c = 0; c < 4; c++) {
    const sx = 16.5 + c * 3.4;
    const sz = 50.5 + r * 3.4;
    B.cClad.add(sx, 5.0, sz, 1.18, 9.6, 1.18);
    B.cDark.add(sx, 9.9, sz, 1.24, 0.24, 1.24);
    const capMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 1.55, 2.25), toneMapped: false });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.24, 18), capMat);
    cap.position.set(sx, 10.15, sz);
    scene.add(cap);
    siloHighlights.push({ mat: capMat, index: r * 4 + c });
  }
}
addSteelStructure(21.6, 55.6, 15.0, 15.0, 2, 5.4, false);

/* --- MONUMENTAL ARTERIAL ELEVATED PIPE CORRIDORS (260m Mega-Grid!) --- */
// Dual 180m North-South 3-Tier Super-Corridors flanking the Zhenhai Central Boulevard!
addPipeCorridor(-10.5, -76, -10.5, 104, 3, 7.6, 5.2, 8);
addPipeCorridor( 10.5, -76,  10.5, 104, 3, 7.6, 5.2, 8);
// 5 Massive East-West Pipe Bridges arching cleanly over the wet central boulevard!
addPipeCorridor(-64, -72, 64, -72, 2, 8.2, 4.8, 6);
addPipeCorridor(-64, -46, 64, -46, 3, 7.8, 5.2, 8);
addPipeCorridor(-64,  -2, 64,  -2, 3, 7.8, 5.4, 8);
addPipeCorridor(-64,  42, 64,  42, 3, 7.8, 5.2, 8);
addPipeCorridor(-64,  84, 64,  84, 2, 8.0, 5.0, 6);
// Outer East/West Perimeter Feeder Corridors
addPipeCorridor(-54, -72, -54, 86, 2, 9.8, 4.6, 6);
addPipeCorridor( 54, -72,  54, 86, 2, 9.8, 4.6, 6);

// Iconic Illuminated Central Boulevard Steel Instrument Gantry Portal at Z = 22
{
  const gz = 22;
  B.blue.add(-8.2, 6.2, gz, 0.55, 12.4, 0.55);
  B.blue.add( 8.2, 6.2, gz, 0.55, 12.4, 0.55);
  B.blue.add(0, 11.4, gz, 17.2, 0.42, 0.45);
  B.blue.add(0, 12.6, gz, 17.2, 0.34, 0.45);
  for (let i = -3; i <= 3; i++) {
    addStrut(B.blue, i * 2.4 - 1.2, 11.4, gz, i * 2.4 + 1.2, 12.6, gz, 0.11);
  }
  B.dark.add(0, 11.95, gz + 0.32, 9.6, 1.35, 0.14);
  B.hdrCyan.add(-3.2, 11.95, gz + 0.42, 1.4, 0.16, 0.08);
  B.hdrWhite.add(0,   11.95, gz + 0.42, 2.2, 0.16, 0.08);
  B.hdrAmber.add(3.2, 11.95, gz + 0.42, 1.4, 0.16, 0.08);
}

// Wet Central Boulevard Halogen Streetlamps, W-Beam Guardrails, Reflectors & Fresnel-Feathered Tyndall Mist Cones!
const mistCones = [];
const matMistCone = new THREE.ShaderMaterial({
  uniforms: {
    uColor: { value: new THREE.Color(0x88e6ff) },
    uOpacity: { value: 0.085 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    varying vec3 vNormalV;
    varying vec3 vViewDir;
    void main() {
      vUv = uv;
      vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
      vNormalV = normalize(normalMatrix * normal);
      vViewDir = normalize(-mvPos.xyz);
      gl_Position = projectionMatrix * mvPos;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 uColor;
    uniform float uOpacity;
    varying vec2 vUv;
    varying vec3 vNormalV;
    varying vec3 vViewDir;
    void main() {
      // Zero hard cone silhouette edges: smooth Fresnel grazing falloff + vertical mist attenuation!
      float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 2.6);
      float vert = smoothstep(0.0, 0.48, vUv.y) * smoothstep(1.0, 0.58, vUv.y);
      float alpha = edge * vert * uOpacity;
      gl_FragColor = vec4(uColor * alpha, alpha);
    }
  `,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  side: THREE.DoubleSide
});
const coneGeo = new THREE.ConeGeometry(5.0, 8.2, 20, 1, true);

for (let z = -96; z <= 120; z += 13) {
  for (const side of [-7.0, 7.0]) {
    B.cDark.add(side, 3.2, z, 0.12, 6.4, 0.12);
    B.hdrWhite.add(side + (side < 0 ? 0.55 : -0.55), 6.45, z, 0.9, 0.12, 0.22);
    // Curb reflector cat-eye studs
    const studBatch = Math.abs(z) % 26 === 0 ? B.hdrAmber : B.hdrCyan;
    studBatch.add(side * 0.94, 0.12, z + 6.5, 0.16, 0.08, 0.28);
  }
  // Delicate volumetric Tyndall mist cone under alternating boulevard halogen pairs!
  if (z >= -56 && z <= 98 && Math.abs(z) % 26 === 0) {
    for (const sx of [-5.8, 5.8]) {
      const mc = new THREE.Mesh(coneGeo, matMistCone);
      mc.position.set(sx, 2.35, z);
      scene.add(mc);
      mistCones.push(mc);
    }
  }
}
// Overhead Bridge Under-Span Volumetric Mist Cones over the central wet avenue
[-46, -2, 42, 84].forEach((bz) => {
  const mc = new THREE.Mesh(new THREE.ConeGeometry(6.4, 8.6, 18, 1, true), matMistCone);
  mc.position.set(0, 3.5, bz);
  scene.add(mc);
  mistCones.push(mc);
});
// Continuous steel W-beam road guardrails along central boulevard segments (skipping cross-roads!)
[[-84, -52], [-40, -8], [6, 36], [48, 78], [90, 118]].forEach(([zA, zB]) => {
  const len = zB - zA, cz = (zA + zB) / 2;
  for (const sx of [-6.85, 6.85]) {
    B.cPipe.add(sx, 0.72, cz, 0.08, len, 0.08, Math.PI / 2, 0, 0);
    for (let pz = zA; pz <= zB; pz += 4.5) B.dark.add(sx, 0.42, pz, 0.10, 0.84, 0.10);
  }
});

/* --- ORGANIC INTER-ZONE CURVED PROCESS PIPING (Eliminates Rigid Grid Feel!) --- */
function addCurvedTransferPipe(pts, radius = 0.34, mat = matPipeSilver) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 10, false), mat));
}
// Sweeping high-pressure headers tying Zone A 52m Tower, Zone B InnoDB, Zone C Furnaces, Zone D FCC & Zone E/F Tanks directly into trunk racks!
addCurvedTransferPipe([[-24, 18, -24], [-17, 18.5, -24], [-13, 13.5, -22], [-10.5, 11.2, -18]], 0.38);
addCurvedTransferPipe([[-24, 13, -22], [-16, 13.2, -16], [-10.5, 11.2, -12]], 0.30);
addCurvedTransferPipe([[16, 13, -15], [13.5, 15.5, -12], [10.5, 13.8, -8]], 0.36);
addCurvedTransferPipe([[26, 14, -14], [26, 16.5, -2], [26, 14.5, 12]], 0.42);
addCurvedTransferPipe([[32, 13.5, -14], [32, 16.0, -2], [32, 14.0, 12]], 0.34);
addCurvedTransferPipe([[22, 17, 20], [15, 17.5, 20], [10.5, 13.8, 22]], 0.38);
addCurvedTransferPipe([[-22, 14, 22], [-15, 15.0, 22], [-10.5, 13.8, 22]], 0.36);
addCurvedTransferPipe([[-26, 11, 30], [-26, 12.8, 42], [-25, 10.5, 50]], 0.34);
addCurvedTransferPipe([[-34, 11, 30], [-34, 12.8, 42], [-38, 10.5, 50]], 0.30);
addCurvedTransferPipe([[24, 12, 32], [24, 14.2, 42], [22, 11.2, 50]], 0.36);
addCurvedTransferPipe([[34, 12, 32], [36, 14.2, 42], [38, 11.5, 49]], 0.34);
addCurvedTransferPipe([[16, 10.5, 56], [13, 11.8, 56], [10.5, 11.2, 58]], 0.28);

/* --- WEST-FLANK FORCED-DRAFT INDUSTRIAL COOLING TOWER COMPLEX (-76, +12) --- */
{
  const cx = -76;
  for (let i = 0; i < 4; i++) {
    const cz = -6 + i * 13.5;
    // Heavy corrugated cooling tower cell housing + louver intake bands
    B.dark.add(cx, 6.2, cz, 12.5, 12.4, 11.2);
    B.blue.add(cx + 6.4, 6.2, cz, 0.35, 12.4, 11.4);
    B.yellow.add(cx, 13.2, cz - 5.6, 12.5, 0.08, 0.08);
    B.yellow.add(cx, 13.2, cz + 5.6, 12.5, 0.08, 0.08);
    // Cylindrical top fan shroud + spinning cooling fan + rising backlit mist!
    B.cDark.add(cx, 14.1, cz, 3.6, 3.4, 3.6);
    B.hdrCyan.add(cx + 6.5, 11.6, cz, 0.16, 0.16, 6.2);
    B.hdrWhite.add(cx + 6.5, 4.2, cz, 0.16, 0.14, 5.4);
    const rotor = new THREE.Group();
    rotor.position.set(cx, 14.8, cz);
    const bl = new THREE.BoxGeometry(5.6, 0.10, 0.45);
    const m1 = new THREE.Mesh(bl, matPipeSilver), m2 = new THREE.Mesh(bl, matPipeSilver);
    m2.rotation.y = Math.PI / 2;
    rotor.add(m1, m2);
    scene.add(rotor);
    fanRotors.push(rotor);
    steamAnchors.push(new THREE.Vector3(cx, 16.5, cz));
  }
}

/* --- EAST-FLANK HIGH-VOLTAGE ELECTRICAL SWITCHYARD & TRANSFORMER SUBSTATION (+76, -16) --- */
{
  const ex = 76;
  for (let i = 0; i < 4; i++) {
    const ez = -34 + i * 11.0;
    // Heavy steel switchyard H-portal frames
    B.blue.add(ex - 5, 7.5, ez, 0.32, 15.0, 0.32);
    B.blue.add(ex + 5, 7.5, ez, 0.32, 15.0, 0.32);
    B.blue.add(ex, 14.2, ez, 11.2, 0.28, 0.28);
    // Transformer block + high-voltage porcelain insulator stacks
    B.dark.add(ex, 2.6, ez, 4.6, 5.2, 5.2);
    for (let k = -1; k <= 1; k++) {
      B.cWhite.add(ex + k * 1.4, 6.6, ez, 0.22, 3.0, 0.22);
    }
    B.hdrCyan.add(ex, 13.8, ez, 4.2, 0.12, 0.12);
    B.hdrAmber.add(ex - 2.4, 3.8, ez + 2.7, 0.42, 0.16, 0.08);
  }
}

/* --- 360° ENDLESS PETROCHEMICAL MEGA-REFINERY SKYLINE (80m .. 255m Radius!) --- */
(function buildEndlessMegaSkyline() {
  let seed = 202612179;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Mathematical 28m clearance around ALL camera presets & walkthrough viewpoints so NO structure ever photobombs a lens!
  const CLEAR_CAMS = [
    ...Object.values(CAM_PRESETS).map((p) => p.pos),
    ...Object.values(ZONES).map((z) => z.camPos),
    ...Object.values(WALKTHROUGHS).flatMap((w) => w.steps.map((s) => s.camPos))
  ];
  const isNearAnyCam = (px, pz, pad = 28) => {
    for (let i = 0; i < CLEAR_CAMS.length; i++) {
      if (Math.hypot(px - CLEAR_CAMS[i][0], pz - CLEAR_CAMS[i][2]) < pad) return true;
    }
    return false;
  };

  // Distant Outer Elevated Pipe-Rack Corridors tying the outer refinery blocks into a seamless mega-metropolis!
  addPipeCorridor(-136, -108, 136, -108, 2, 8.5, 4.6, 4);
  addPipeCorridor(-152, -144, 152, -144, 2, 8.8, 4.6, 4);
  addPipeCorridor(-94, -142, -94, 72, 2, 9.2, 4.4, 4);
  addPipeCorridor( 94, -142,  94, 62, 2, 9.2, 4.4, 4);

  // 10 Towering Red-and-White Striped Industrial Chimneys & Distant Flare Stacks!
  const chimneys = [
    [-72, -88, 66, true],  [76, -94, 70, true],   [-112, -38, 60, false],
    [116, -42, 64, true],  [-96, 48, 58, false],  [104, 52, 62, false],
    [-26, -126, 68, true], [34, -132, 64, false], [-134, 14, 56, false],
    [138, -8, 60, false]
  ];
  chimneys.forEach(([fx, fz, h, hasFlare], idx) => {
    const segs = 10;
    const segH = h / segs;
    for (let s = 0; s < segs; s++) {
      const r = 1.45 - s * 0.055;
      const batch = s % 2 === 0 ? B.cWhite : B.cRed;
      batch.add(fx, s * segH + segH / 2, fz, r, segH, r);
    }
    if (hasFlare) addFlareFlame(fx, h + 0.4, fz, idx * 1.1);
    else steamAnchors.push(new THREE.Vector3(fx, h + 0.8, fz));
    addBeacon(fx, h + 1.4, fz, idx * 0.9, 0.34);
  });

  // 96 Detailed Surrounding Distillation Towers + Skeletal Multi-Story Blue Steel Lattice Bays!
  for (let i = 0; i < 96; i++) {
    const ang = (i / 96) * Math.PI * 2 + (rand() - 0.5) * 0.07;
    const ring = i % 3 === 0 ? 82 + rand() * 38 : i % 3 === 1 ? 120 + rand() * 52 : 168 + rand() * 54;
    const tx = Math.cos(ang) * ring;
    const tz = Math.sin(ang) * ring;
    // Keep front curated vista corridor AND all preset camera positions 100% unobstructed!
    if ((Math.abs(tx) < 68 && tz > 66) || isNearAnyCam(tx, tz, 30)) continue;

    const h = 15 + rand() * 40;
    const r = 1.15 + rand() * 1.85;
    B.cClad.add(tx, h / 2, tz, r, h, r);
    const decks = 3 + Math.floor(rand() * 4);
    for (let d = 1; d <= decks; d++) {
      const dy = 3.5 + (d / decks) * (h - 4.5);
      B.cDark.add(tx, dy, tz, r + 0.78, 0.18, r + 0.78);
      const isAmber = rand() < 0.28;
      const lb = isAmber ? B.hdrAmber : B.hdrCyan;
      lb.add(tx + r + 0.62, dy + 0.22, tz, 0.48, 0.14, 0.48);
      lb.add(tx - r - 0.62, dy + 0.22, tz, 0.48, 0.14, 0.48);
    }
    if (h > 40) addBeacon(tx, h + 1.2, tz, rand() * 6.28, 0.26);

    // Adjacent open multi-story Prussian-blue skeletal lattice frame with crisp floor LED strips!
    const sx = tx + r + 3.6;
    const sw = 4.6 + rand() * 5.6;
    const sh = h * (0.50 + rand() * 0.30);
    for (const ox of [-sw / 2, sw / 2]) {
      for (const oz of [-sw / 2, sw / 2]) {
        B.blue.add(sx + ox, sh / 2, tz + oz, 0.28, sh, 0.28);
      }
    }
    const floors = 3 + Math.floor(rand() * 4);
    for (let f = 1; f <= floors; f++) {
      const fy = (f / floors) * sh;
      B.blue.add(sx, fy, tz - sw / 2, sw, 0.22, 0.22);
      B.blue.add(sx, fy, tz + sw / 2, sw, 0.22, 0.22);
      const barBatch = rand() < 0.26 ? B.hdrAmber : B.hdrWhite;
      barBatch.add(sx, fy - 0.16, tz + sw / 2 + 0.12, sw * 0.70, 0.12, 0.12);
      if (f % 2 === 0) B.yellow.add(sx, fy + 0.75, tz + sw / 2, sw, 0.08, 0.08);
    }
  }

  // 34 Distant Low-Rise Compressor Halls & Illuminated Sub-Plant Blocks (fills mid-horizon depth!)
  for (let i = 0; i < 34; i++) {
    const ang = (i / 34) * Math.PI * 2 + 0.14;
    const dist = 94 + rand() * 78;
    const bx = Math.cos(ang) * dist;
    const bz = Math.sin(ang) * dist;
    if ((Math.abs(bx) < 68 && bz > 64) || isNearAnyCam(bx, bz, 30)) continue;
    const bw = 10 + rand() * 14, bh = 5.5 + rand() * 6.5, bd = 8 + rand() * 10;
    B.dark.add(bx, bh / 2, bz, bw, bh, bd);
    B.hdrWhite.add(bx, bh * 0.68, bz + bd / 2 + 0.1, bw * 0.76, 0.24, 0.10);
    B.hdrCyan.add(bx, bh * 0.34, bz + bd / 2 + 0.1, bw * 0.68, 0.18, 0.10);
  }

  // 28 Distant Tank Farm Cylinders along outer petrochemical perimeter
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2 + 0.22;
    const dist = 96 + rand() * 66;
    const tx = Math.cos(ang) * dist;
    const tz = Math.sin(ang) * dist;
    if ((Math.abs(tx) < 68 && tz > 62) || isNearAnyCam(tx, tz, 30)) continue;
    const r = 4.2 + rand() * 3.0;
    const h = 9.5 + rand() * 5.0;
    B.cWhite.add(tx, h / 2, tz, r, h, r);
    B.hdrCyan.add(tx, h + 0.4, tz, 0.7, 0.14, 0.7);
  }

  // 1,750 Razor-Crisp Far-Horizon Twinkling Micro-Lights (Photo 1's massive endless coastal refinery light ocean!)
  for (let i = 0; i < 1750; i++) {
    const ang = rand() * Math.PI * 2;
    const isHorizonBelt = i >= 1350;
    const dist = isHorizonBelt ? 155 + rand() * 145 : 82 + rand() * 172;
    const lx = Math.cos(ang) * dist;
    const lz = Math.sin(ang) * dist;
    if (Math.abs(lx) < 52 && lz > 72) continue;
    const ly = isHorizonBelt ? 0.9 + rand() * 5.8 : 1.4 + Math.pow(rand(), 1.85) * 24;
    const sz = isHorizonBelt ? 0.13 + rand() * 0.15 : 0.15 + rand() * 0.18;
    if (rand() < 0.34) B.hdrPinA.add(lx, ly, lz, sz, sz, sz);
    else B.hdrPinC.add(lx, ly, lz, sz, sz, sz);
  }
})();

/* --- MJC CENTRAL OPERATIONS & TELEMETRY CONTROL HQ (-18, +94) --- */
let radarDish = null;
{
  const hx = -18, hz = 94;
  // Two-story dark architectural steel & glass industrial control center
  B.dark.add(hx, 3.6, hz, 12.0, 7.2, 8.6);
  B.blue.add(hx, 7.4, hz, 12.6, 0.45, 9.2);
  B.yellow.add(hx, 8.2, hz - 4.4, 12.4, 0.08, 0.08);
  B.yellow.add(hx, 8.2, hz + 4.4, 12.4, 0.08, 0.08);
  // Warm/cyan illuminated panoramic control-room observation windows
  B.hdrCyan.add(hx, 5.2, hz + 4.35, 9.8, 1.15, 0.10);
  B.hdrAmber.add(hx, 2.2, hz + 4.35, 7.2, 0.90, 0.10);
  B.hdrCyan.add(hx + 6.05, 5.2, hz, 0.10, 1.15, 6.4);
  // Rotating rooftop telemetry radar scanner!
  B.cDark.add(hx + 3.2, 8.8, hz - 1.2, 0.25, 2.4, 0.25);
  radarDish = new THREE.Group();
  radarDish.position.set(hx + 3.2, 10.2, hz - 1.2);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.32, 0.22), matPipeSilver);
  const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.26), matHdrCyan);
  tipL.position.x = 1.4;
  radarDish.add(bar, tipL);
  scene.add(radarDish);
}

/* --- 360° DISTANT PORT CRANE & REFINERY HORIZON SILHOUETTE RING (Softens Dawn Horizon Seam!) --- */
(function buildHorizonSilhouetteBelt() {
  let s = 883121;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2 + 0.04;
    const d = 235 + rnd() * 55;
    const bx = Math.cos(a) * d;
    const bz = Math.sin(a) * d;
    if (Math.abs(bx) < 75 && bz > 110) continue;
    const w = 16 + rnd() * 24, h = 8 + rnd() * 20, dep = 12 + rnd() * 14;
    B.dark.add(bx, h / 2, bz, w, h, dep);
    if (i % 4 === 0) {
      // Distant harbor gantry crane / refinery flare silhouette
      B.blue.add(bx, h + 12, bz, 1.4, 24, 1.4);
      B.blue.add(bx + 8, h + 22, bz, 18, 1.1, 1.1);
      B.hdrAmber.add(bx + 15, h + 22.8, bz, 0.6, 0.6, 0.6);
    }
  }

  // Far-Horizon Coastal Cable-Stayed Sea Bridge Silhouette (Ningbo Zhenhai Harbor Soul at Z = -248!)
  const bz = -248;
  const deckY = 14.5;
  B.dark.add(0, deckY, bz, 360, 1.2, 4.2);
  // Warm sodium highway deck light strip sparkling across the distant bay
  for (let bx = -165; bx <= 165; bx += 11) {
    B.hdrPinA.add(bx, deckY + 1.2, bz + 1.4, 0.22, 0.22, 0.22);
  }
  // Twin A-frame bridge pylons with slender stay-cables & pulsing crimson aircraft beacons!
  for (const px of [-64, 64]) {
    addStrut(B.blue, px - 5.5, 0, bz, px - 1.2, 62, bz, 1.15);
    addStrut(B.blue, px + 5.5, 0, bz, px + 1.2, 62, bz, 1.15);
    B.blue.add(px, 32, bz, 7.2, 1.2, 1.2);
    B.blue.add(px, 52, bz, 4.4, 1.0, 1.0);
    addBeacon(px, 63.5, bz, px * 0.04, 0.42);
    for (let c = 1; c <= 6; c++) {
      const span = c * 9.5;
      const topY = 58 - c * 3.8;
      addStrut(B.cPipe, px, topY, bz, px - span, deckY + 0.6, bz, 0.09);
      addStrut(B.cPipe, px, topY, bz, px + span, deckY + 0.6, bz, 0.09);
    }
  }
})();

// Flush all instanced structural meshes in ~15 blazing-fast GPU draw calls!
Object.values(B).forEach((batch) => batch.flush(scene));

/* --- LIVE PATROL SHUTTLE VEHICLES GLIDING ALONG WET CENTRAL BOULEVARD (Human Scale!) --- */
const shuttles = [];
function createShuttle(laneX, dirZ, startZ, speed) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.05, 3.8), matDarkSteel);
  body.position.y = 0.72;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.65, 1.8), matWhiteTank);
  cab.position.set(0, 1.45, dirZ * 0.25);
  const hlMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 4.4, 3.6), toneMapped: false });
  const tlMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 0.45, 0.55), toneMapped: false });
  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.12), hlMat);
  const hlR = hlL.clone();
  hlL.position.set(-0.56, 0.72, dirZ * 1.94);
  hlR.position.set( 0.56, 0.72, dirZ * 1.94);
  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.12), tlMat);
  const tlR = tlL.clone();
  tlL.position.set(-0.56, 0.78, -dirZ * 1.94);
  tlR.position.set( 0.56, 0.78, -dirZ * 1.94);
  // Small amber industrial roof beacon
  const roofLight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.22), matHdrAmber);
  roofLight.position.set(0, 1.84, dirZ * 0.2);
  // Subtle road-pool glow under headlights
  const beam = new THREE.PointLight(0xeef6ff, 18, 22, 1.8);
  beam.position.set(0, 1.2, dirZ * 3.2);
  g.add(body, cab, hlL, hlR, tlL, tlR, roofLight, beam);
  g.position.set(laneX, 0, startZ);
  scene.add(g);
  shuttles.push({ group: g, laneX, dirZ, z: startZ, speed });
}
createShuttle( 2.8, -1,  92, 11.5); // Northbound inspection shuttle on right lane
createShuttle(-2.8,  1, -78, 10.2); // Southbound patrol shuttle on left lane

/* ==========================================================
 * 9. Rising Vapor Plumes & Luminous HDR Pipeline Data Pulses
 * ========================================================== */
const STEAM_COUNT = 260;
const steamGeo = new THREE.BufferGeometry();
const steamPos = new Float32Array(STEAM_COUNT * 3);
const steamMeta = [];
for (let i = 0; i < STEAM_COUNT; i++) {
  const anchor = steamAnchors[i % steamAnchors.length];
  steamMeta.push({
    anchor,
    age: Math.random(),
    speed: 0.065 + Math.random() * 0.085,
    driftX: 3.5 + Math.random() * 5.0,
    driftZ: -1.6 + Math.random() * 3.2
  });
  steamPos[i * 3] = anchor.x;
  steamPos[i * 3 + 1] = anchor.y;
  steamPos[i * 3 + 2] = anchor.z;
}
steamGeo.setAttribute("position", new THREE.BufferAttribute(steamPos, 3));
const steamPoints = new THREE.Points(
  steamGeo,
  new THREE.PointsMaterial({
    map: steamTex,
    size: 8.2,
    transparent: true,
    opacity: 0.15,
    depthWrite: false
  })
);
scene.add(steamPoints);

/* Fine GPU Diagonal Rain Curtain (Visible cleanly in "细雨湿地" Cinema Mood!) */
const RAIN_COUNT = 1200;
const rainPositions = new Float32Array(RAIN_COUNT * 6);
const rainSpeeds = new Float32Array(RAIN_COUNT);
for (let i = 0; i < RAIN_COUNT; i++) {
  const rx = (Math.random() - 0.5) * 190;
  const ry = Math.random() * 95;
  const rz = (Math.random() - 0.5) * 210 + 18;
  rainSpeeds[i] = 48 + Math.random() * 26;
  const idx = i * 6;
  rainPositions[idx]     = rx;       rainPositions[idx + 1] = ry;       rainPositions[idx + 2] = rz;
  rainPositions[idx + 3] = rx - 0.5; rainPositions[idx + 4] = ry - 3.6; rainPositions[idx + 5] = rz - 0.2;
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
const rainLines = new THREE.LineSegments(
  rainGeo,
  new THREE.LineBasicMaterial({ color: 0x9ce2f8, transparent: true, opacity: 0.19, depthWrite: false })
);
rainLines.visible = false;
scene.add(rainLines);

let activeMood = "night";
function setAtmosphereMood(mood) {
  if (!skyTextures[mood]) mood = "night";
  activeMood = mood;
  skyMat.map = skyTextures[mood];
  skyMat.needsUpdate = true;

  if (mood === "dawn") {
    scene.background.setHex(0x162436);
    scene.fog.color.setHex(0x19283c);
    scene.fog.density = 0.0032;
    outerApron.material.color.setHex(0x162436);
    hemiLight.color.setHex(0x7ab0dc);
    hemiLight.groundColor.setHex(0x142230);
    hemiLight.intensity = 1.25;
    keyLight.color.setHex(0xffd2a8);
    keyLight.intensity = 1.55;
    ground.material.roughness = 0.88;
    ground.material.metalness = 0.34;
    rainLines.visible = false;
    matMistCone.uniforms.uOpacity.value = 0.045;
    hdrPipeline.matComposite.uniforms.uExposure.value = 1.15;
  } else if (mood === "rain") {
    scene.background.setHex(0x05121d);
    scene.fog.color.setHex(0x05121d);
    scene.fog.density = 0.0046;
    outerApron.material.color.setHex(0x05121d);
    hemiLight.color.setHex(0x4684aa);
    hemiLight.groundColor.setHex(0x06101a);
    hemiLight.intensity = 0.80;
    keyLight.color.setHex(0xb2e6ff);
    keyLight.intensity = 1.28;
    ground.material.roughness = 0.42; // Mirror-wet rain-slicked asphalt!
    ground.material.metalness = 0.48;
    rainLines.visible = true;
    matMistCone.uniforms.uOpacity.value = 0.125; // Velvety coastal rain mist scatter (zero hard edge!)
    hdrPipeline.matComposite.uniforms.uExposure.value = 1.18;
  } else {
    scene.background.setHex(0x071a27);
    scene.fog.color.setHex(0x071a27);
    scene.fog.density = 0.0040;
    outerApron.material.color.setHex(0x071a27);
    hemiLight.color.setHex(0x4c8cb4);
    hemiLight.groundColor.setHex(0x08131d);
    hemiLight.intensity = 0.85;
    keyLight.color.setHex(0xc2ebff);
    keyLight.intensity = 1.35;
    ground.material.roughness = 0.92;
    ground.material.metalness = 0.34;
    rainLines.visible = false;
    matMistCone.uniforms.uOpacity.value = 0.085;
    hdrPipeline.matComposite.uniforms.uExposure.value = 1.12;
  }
  document.querySelectorAll(".mood-btn[data-mood]").forEach((b) => {
    b.classList.toggle("is-active", b.getAttribute("data-mood") === mood);
  });
}
document.querySelectorAll(".mood-btn[data-mood]").forEach((btn) => {
  btn.addEventListener("click", () => setAtmosphereMood(btn.getAttribute("data-mood")));
});

/* Luminous HDR Data Capsules Racing Along the Overhead 3D Pipe Corridors! */
const FLOW_PATHS = [
  {
    role: "mcp",
    pts: [
      new THREE.Vector3(10.5, 11.2, 84),
      new THREE.Vector3(10.5, 11.2, -22),
      new THREE.Vector3(30, 11.2, -22),
      new THREE.Vector3(30, 11.2, 22),
      new THREE.Vector3(10.5, 11.2, 22),
      new THREE.Vector3(-10.5, 11.2, 22),
      new THREE.Vector3(-30, 11.2, 22),
      new THREE.Vector3(-10.5, 11.2, -24),
      new THREE.Vector3(-28, 11.2, -24)
    ]
  },
  {
    role: "spike",
    pts: [
      new THREE.Vector3(10.5, 13.8, -46),
      new THREE.Vector3(30, 13.8, -22),
      new THREE.Vector3(10.5, 13.8, -2),
      new THREE.Vector3(10.5, 13.8, 62),
      new THREE.Vector3(30, 13.8, 62),
      new THREE.Vector3(10.5, 13.8, 42),
      new THREE.Vector3(-30, 13.8, 42),
      new THREE.Vector3(-30, 13.8, 22)
    ]
  },
  {
    role: "mvcc",
    pts: [
      new THREE.Vector3(-10.5, 13.8, 84),
      new THREE.Vector3(-10.5, 13.8, 22),
      new THREE.Vector3(-30, 13.8, 22),
      new THREE.Vector3(-30, 13.8, 62),
      new THREE.Vector3(-10.5, 13.8, 62),
      new THREE.Vector3(10.5, 13.8, 42)
    ]
  },
  {
    role: "nominal",
    pts: [
      new THREE.Vector3(-54, 11.2, -2),
      new THREE.Vector3(54, 11.2, -2),
      new THREE.Vector3(10.5, 11.2, -2),
      new THREE.Vector3(10.5, 11.2, -72),
      new THREE.Vector3(-10.5, 11.2, -72),
      new THREE.Vector3(-10.5, 11.2, 96)
    ]
  }
];

const _pVec = new THREE.Vector3();
const _pNext = new THREE.Vector3();
function samplePolyline(pts, u, out) {
  const segs = pts.length - 1;
  const scaled = (((u % 1) + 1) % 1) * segs;
  const i = Math.min(segs - 1, Math.floor(scaled));
  return out.lerpVectors(pts[i], pts[i + 1], scaled - i);
}

const pulseGeo = new THREE.BoxGeometry(0.42, 0.36, 2.4);
const pulses = [];
FLOW_PATHS.forEach((fp, pIdx) => {
  for (let k = 0; k < 12; k++) {
    const mat = matHdrCyan.clone();
    const mesh = new THREE.Mesh(pulseGeo, mat);
    scene.add(mesh);
    pulses.push({
      mesh,
      mat,
      path: fp,
      u: k / 12 + pIdx * 0.06,
      speed: 0.042 + (k % 3) * 0.011
    });
  }
});

/* ==========================================================
 * 10. Interactive 6-Zone Hitboxes & Knowledge Twin Ground Rings
 * ========================================================== */
const pickTargets = [];
const zoneRings = {};

const HITBOXES = [
  { id: "juc",    pos: [-28, 26, -24], size: [34, 54, 30] },
  { id: "redis",  pos: [ 30, 16, -22], size: [38, 32, 30] },
  { id: "innodb", pos: [-30, 18,  22], size: [34, 38, 30] },
  { id: "agent",  pos: [ 30, 24,  22], size: [36, 48, 30] },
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

  // Subtle physical HDR mastery ground halo around each zone!
  const z = ZONES[hb.id];
  const rMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(z.accentInt).multiplyScalar(1.8),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.25,
    toneMapped: false
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(z.ringRadius - 0.28, z.ringRadius, 56), rMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(...z.ringPos);
  scene.add(ring);
  zoneRings[hb.id] = { mesh: ring, mat: rMat, baseColor: new THREE.Color(z.accentInt) };
});

/* ==========================================================
 * 11. Inertial Spherical Camera + Orbit / Zoom / Raycasting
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
const sph = { ...initSph };
const desiredSph = { ...initSph };

function flyTo(posArr, targetArr) {
  const t = new THREE.Vector3(...targetArr);
  const s = vecToSpherical(new THREE.Vector3(...posArr), t);
  desiredTarget.copy(t);
  let dTheta = ((s.theta - desiredSph.theta + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (dTheta < -Math.PI) dTheta += Math.PI * 2;
  desiredSph.theta += dTheta;
  desiredSph.phi = THREE.MathUtils.clamp(s.phi, 0.20, 1.46);
  desiredSph.r = THREE.MathUtils.clamp(s.r, 26, 210);
}

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2(-9, -9);
const tooltip = document.getElementById("unit-tooltip");

let isDown = false, movedPx = 0, lastX = 0, lastY = 0, hoveredZoneId = null;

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
    desiredSph.theta -= dx * 0.0052;
    desiredSph.phi = THREE.MathUtils.clamp(desiredSph.phi - dy * 0.0044, 0.20, 1.44);
    if (movedPx > 6) setAutoOrbit(false);
    tooltip.classList.remove("is-show");
    return;
  }

  if (e.target !== canvas) {
    hoveredZoneId = null;
    canvas.classList.remove("is-hover");
    tooltip.classList.remove("is-show");
    return;
  }

  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(pickTargets, false);
  const hitId = hits.length ? hits[0].object.userData.zoneId : null;
  hoveredZoneId = hitId;
  canvas.classList.toggle("is-hover", !!hitId);

  if (hitId && ZONES[hitId]) {
    const m = getZoneMastery(hitId);
    tooltip.innerHTML = `<em>${ZONES[hitId].short}</em><span>掌握 ${m.pct}% (${m.done}/${m.total})</span>`;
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
  if (movedPx < 6 && hoveredZoneId) {
    openWorkstation(hoveredZoneId, true);
  }
});

canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  desiredSph.r = THREE.MathUtils.clamp(desiredSph.r + e.deltaY * 0.055, 26, 210);
}, { passive: false });

/* ==========================================================
 * 12. Learning Workstation Drawer & Global Mastery Sync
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
    btn.classList.toggle("is-active", id === selectedZoneId);
  });

  if (selectedZoneId && ZONES[selectedZoneId]) {
    const m = getZoneMastery(selectedZoneId);
    if (wsMasteryFill) wsMasteryFill.style.width = `${m.pct}%`;
    if (wsMasteryText) wsMasteryText.textContent = `本区掌握度 ${m.pct}% · ${m.done}/${m.total} 考点`;
  }
}

function triggerZonePulse(zoneId, kind) {
  const zl = zoneLights[zoneId];
  if (!zl) return;
  const now = performance.now() * 0.001;
  if (kind === "alarm") zl.alarmUntil = now + 2.8;
  else zl.surgeUntil = now + 1.8;
}

function renderWorkstationBody() {
  const z = ZONES[selectedZoneId];
  if (!z) return;

  document.querySelectorAll(".ws-tab").forEach((t) => {
    t.classList.toggle("is-active", t.getAttribute("data-tab") === activeTab);
  });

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
            </label>
          `;
        }).join("")}
      </div>
    `;
    wsBody.querySelectorAll("input[data-check-id]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const id = cb.getAttribute("data-check-id");
        if (cb.checked) {
          store.checked[id] = true;
          bumpDaily("checks");
          triggerZonePulse(selectedZoneId, "surge");
        } else {
          delete store.checked[id];
        }
        saveStore();
        syncMasteryUI();
        renderWorkstationBody();
      });
    });
  } else if (activeTab === "drill") {
    wsBody.innerHTML = `
      <div class="drill-intro">2027 实习级大厂高频深挖压测 · 答错将触发本区 3D 警报并展开源码解析</div>
      <div class="drill-stack">
        ${z.drills.map((d, dIdx) => {
          const passed = !!store.drillsPassed[`${z.id}-${dIdx}`];
          return `
            <div class="drill-card ${passed ? "is-passed" : ""}" data-drill-idx="${dIdx}">
              <div class="drill-q">
                <span class="drill-num">Q${dIdx + 1}</span>
                <span>${d.q}</span>
              </div>
              <div class="drill-opts">
                ${d.options.map((opt, oIdx) => `
                  <button type="button" class="drill-opt" data-d="${dIdx}" data-o="${oIdx}">
                    <span class="opt-key">${String.fromCharCode(65 + oIdx)}</span>
                    <span>${opt}</span>
                  </button>
                `).join("")}
              </div>
              <div class="drill-explain ${passed ? "is-show is-ok" : ""}" data-exp="${dIdx}">
                ${passed ? `<strong>✓ 已通过压测</strong> · ${d.explain}` : ""}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
    wsBody.querySelectorAll(".drill-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dIdx = Number(btn.getAttribute("data-d"));
        const oIdx = Number(btn.getAttribute("data-o"));
        const drill = z.drills[dIdx];
        const card = wsBody.querySelector(`.drill-card[data-drill-idx="${dIdx}"]`);
        const exp = wsBody.querySelector(`.drill-explain[data-exp="${dIdx}"]`);
        card.querySelectorAll(".drill-opt").forEach((b) => b.classList.remove("is-right", "is-wrong"));

        if (oIdx === drill.answer) {
          btn.classList.add("is-right");
          card.classList.add("is-passed");
          const dk = `${z.id}-${dIdx}`;
          if (!store.drillsPassed[dk]) bumpDaily("drills");
          store.drillsPassed[dk] = true;
          delete store.drillsWrong[dk];
          saveStore();
          syncMasteryUI();
          triggerZonePulse(selectedZoneId, "surge");
          exp.className = "drill-explain is-show is-ok";
          exp.innerHTML = `<strong>✓ 压力测试通过</strong> · ${drill.explain}`;
        } else {
          btn.classList.add("is-wrong");
          store.drillsWrong[`${z.id}-${dIdx}`] = true;
          saveStore();
          triggerZonePulse(selectedZoneId, "alarm");
          exp.className = "drill-explain is-show is-err";
          exp.innerHTML = `<strong>⚠ 触发故障警报（正确答案 ${String.fromCharCode(65 + drill.answer)} · 已记入错题本）</strong> · ${drill.explain}`;
        }
      });
    });
  } else if (activeTab === "notes") {
    const val = store.notes[z.id] || "";
    wsBody.innerHTML = `
      <div class="notes-wrap">
        <div class="notes-label">SHIFT LOG · 本厂区个人源码笔记 / 踩坑待复盘（自动保存至浏览器本地）</div>
        <textarea class="notes-area" id="ws-notes-area" rows="8" placeholder="记录你在这块源码/面试题上的思考、断点日志或待补齐薄弱项..."></textarea>
        <div class="notes-foot">
          <span class="notes-status" id="notes-status">已本地持久化</span>
          <div class="notes-btns">
            <button type="button" class="mini-btn" id="btn-export-log">导出学习档案 JSON</button>
          </div>
        </div>
      </div>
    `;
    const ta = document.getElementById("ws-notes-area");
    ta.value = val;
    ta.addEventListener("input", () => {
      store.notes[z.id] = ta.value;
      saveStore();
      const st = document.getElementById("notes-status");
      if (st) st.textContent = "已实时保存 ✓";
    });
    document.getElementById("btn-export-log")?.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "mjc-knowledge-refinery-progress.json";
      a.click();
      URL.revokeObjectURL(url);
    });
  }
}

function openWorkstation(zoneId, shouldFly = true) {
  const z = ZONES[zoneId];
  if (!z) return;
  selectedZoneId = zoneId;
  wsCode.textContent = z.zoneLabel;
  wsCode.style.color = z.accentHex;
  wsTitle.textContent = z.title;
  wsSub.textContent = z.subtitle;
  drawer.style.setProperty("--ws-accent", z.accentHex);

  wsLinks.innerHTML = `
    <a class="ws-cta" href="${z.monographUrl}">${z.monographTitle} <span>→</span></a>
    ${z.extraUrl ? `<a class="ws-cta is-sub" href="${z.extraUrl}">${z.extraTitle} <span>↗</span></a>` : ""}
  `;

  drawer.classList.add("is-open");
  drawer.setAttribute("aria-hidden", "false");
  syncMasteryUI();
  renderWorkstationBody();

  if (shouldFly) {
    setAutoOrbit(false);
    flyTo(z.camPos, z.focusPos);
  }
}

function closeWorkstation() {
  selectedZoneId = null;
  drawer.classList.remove("is-open");
  drawer.setAttribute("aria-hidden", "true");
  syncMasteryUI();
}

document.getElementById("ws-close")?.addEventListener("click", closeWorkstation);
document.querySelectorAll(".ws-tab[data-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeTab = btn.getAttribute("data-tab");
    renderWorkstationBody();
  });
});

/* ==========================================================
 * 13. Step-by-Step Real-Code Architecture Walkthrough Engine
 * ========================================================== */
const walkPanel = document.getElementById("walkthrough-panel");
const wtBadge = document.getElementById("wt-badge");
const wtTitle = document.getElementById("wt-title");
const wtDesc = document.getElementById("wt-desc");
const wtCode = document.getElementById("wt-code");
const wtAutoBtn = document.getElementById("wt-auto");

function applyWalkStep() {
  if (!activeWalkthrough) return;
  const wf = WALKTHROUGHS[activeWalkthrough];
  const st = wf.steps[walkStepIdx];
  if (!st) return;

  wtBadge.textContent = st.badge;
  wtBadge.style.color = wf.colorHex;
  wtTitle.textContent = st.title;
  wtDesc.textContent = st.desc;
  wtCode.textContent = st.code;
  walkPanel.style.setProperty("--wt-accent", wf.colorHex);
  walkPanel.classList.add("is-open");
  walkPanel.setAttribute("aria-hidden", "false");
  document.body.classList.add("has-walkthrough");

  if (teleMode) {
    teleMode.textContent = wf.name;
    teleMode.style.color = wf.colorHex;
  }
  if (teleHint) teleHint.textContent = st.title;

  setAutoOrbit(false);
  flyTo(st.camPos, st.target);
  triggerZonePulse(st.zone, wf.simKind === "mvcc" && walkStepIdx === 1 ? "alarm" : "surge");
}

function startWalkthrough(wfId) {
  if (!WALKTHROUGHS[wfId]) {
    stopWalkthrough();
    return;
  }
  activeWalkthrough = wfId;
  walkStepIdx = 0;
  walkAutoTimer = 0;
  document.querySelectorAll(".sim-mode-btn").forEach((b) => {
    b.classList.toggle("is-active", b.getAttribute("data-walk") === wfId);
  });
  applyWalkStep();
}

function stopWalkthrough() {
  activeWalkthrough = null;
  walkAutoPlay = false;
  if (wtAutoBtn) wtAutoBtn.textContent = "自动演练";
  walkPanel.classList.remove("is-open");
  walkPanel.setAttribute("aria-hidden", "true");
  document.body.classList.remove("has-walkthrough");
  document.querySelectorAll(".sim-mode-btn").forEach((b) => {
    b.classList.toggle("is-active", b.getAttribute("data-walk") === "none");
  });
  if (teleMode) {
    teleMode.textContent = "NOMINAL · 稳态运行";
    teleMode.style.color = "";
  }
  if (teleHint) teleHint.textContent = "点击任意 3D 厂区开启考点打卡、面试压测，或启动下方全链路代码教学。";
}

document.getElementById("wt-prev")?.addEventListener("click", () => {
  if (!activeWalkthrough) return;
  const len = WALKTHROUGHS[activeWalkthrough].steps.length;
  walkStepIdx = (walkStepIdx - 1 + len) % len;
  walkAutoTimer = 0;
  applyWalkStep();
});

document.getElementById("wt-next")?.addEventListener("click", () => {
  if (!activeWalkthrough) return;
  const len = WALKTHROUGHS[activeWalkthrough].steps.length;
  walkStepIdx = (walkStepIdx + 1) % len;
  walkAutoTimer = 0;
  applyWalkStep();
});

wtAutoBtn?.addEventListener("click", () => {
  walkAutoPlay = !walkAutoPlay;
  walkAutoTimer = 0;
  wtAutoBtn.textContent = walkAutoPlay ? "暂停演练" : "自动演练";
});

document.getElementById("wt-close")?.addEventListener("click", stopWalkthrough);

document.querySelectorAll(".sim-mode-btn[data-walk]").forEach((btn) => {
  btn.addEventListener("click", () => startWalkthrough(btn.getAttribute("data-walk")));
});

document.querySelectorAll(".cam-btn[data-cam]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.getAttribute("data-cam");
    const preset = CAM_PRESETS[key];
    if (!preset) return;
    document.querySelectorAll(".cam-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
    flyTo(preset.pos, preset.target);
    setAutoOrbit(key === "aerial");
  });
});

document.querySelectorAll(".uq-btn[data-focus]").forEach((btn) => {
  btn.addEventListener("click", () => openWorkstation(btn.getAttribute("data-focus"), true));
});

btnOrbit?.addEventListener("click", () => setAutoOrbit(!autoOrbit));

/* ==========================================================
 * 13B. Projected 3D Floating Architectural Zone Markers & Mastery Radar
 * ========================================================== */
const markersLayer = document.getElementById("zone-markers");
const btnLabels = document.getElementById("btn-labels");
let showLabels = true;

const MARKER_ANCHORS = {
  juc:    { code: "A // JAVA & JUC",    pos: new THREE.Vector3(-28, 45, -24) },
  innodb: { code: "B // INNODB MVCC",   pos: new THREE.Vector3(-34, 40,  20) },
  redis:  { code: "C // REDIS LUA",     pos: new THREE.Vector3( 30, 34, -25) },
  agent:  { code: "D // MCP & AGENT",   pos: new THREE.Vector3( 26, 45,  20) },
  infra:  { code: "E // DOCKER & NET",  pos: new THREE.Vector3(-31, 17,  62) },
  system: { code: "F // SYSTEM DESIGN", pos: new THREE.Vector3( 31, 19,  62) }
};

const markerEls = {};
if (markersLayer) {
  for (const [id, info] of Object.entries(MARKER_ANCHORS)) {
    const z = ZONES[id];
    const el = document.createElement("button");
    el.type = "button";
    el.className = "zone-marker";
    el.style.setProperty("--zm-accent", z.accentHex);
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
  if (markersLayer) markersLayer.classList.toggle("is-hidden", !showLabels);
});

const _projVec = new THREE.Vector3();
function updateProjectedMarkers() {
  if (!showLabels || !markersLayer) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const hideForMobile = w < 860;
  const radarOpen = radarModal?.classList.contains("is-open");
  const drawerOpen = drawer?.classList.contains("is-open");
  const walkOpen = walkPanel?.classList.contains("is-open") || examPanel?.classList.contains("is-open");
  for (const [id, mk] of Object.entries(markerEls)) {
    if (hideForMobile || radarOpen) {
      mk.el.style.opacity = "0";
      mk.el.style.pointerEvents = "none";
      continue;
    }
    _projVec.copy(mk.anchor).project(camera);
    const inFront = _projVec.z > -1 && _projVec.z < 1;
    const sx = (_projVec.x * 0.5 + 0.5) * w;
    const sy = (-_projVec.y * 0.5 + 0.5) * h;
    // Smart exclusion zones so floating 3D markers NEVER get clipped by the top navbar or collide with HUD cards!
    const hitsTelemetry = sx < 316 && sy < 348;
    const hitsDrawer = drawerOpen && sx > w - 455;
    const hitsWalk = walkOpen && sx < 515 && sy > h - 385;
    const cinemaOn = document.body.classList.contains("is-cinema");
    const inBounds = !cinemaOn && inFront && sx > 78 && sx < w - 78 && sy > 112 && sy < h - 94 && !hitsTelemetry && !hitsDrawer && !hitsWalk;
    if (!inBounds) {
      mk.el.style.opacity = "0";
      mk.el.style.pointerEvents = "none";
      continue;
    }
    mk.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    mk.el.style.opacity = selectedZoneId && selectedZoneId !== id ? "0.45" : "1";
    mk.el.style.pointerEvents = "auto";
    mk.el.classList.toggle("is-selected", selectedZoneId === id);
    const m = getZoneMastery(id);
    mk.pctEl.textContent = `${m.pct}%`;
  }
}

/* Pure Cinema / 4K Wallpaper Immersion Toggle + Automated 5-Shot Drone Showreel (Shortcut: H) */
const btnCinema = document.getElementById("btn-cinema");
const btnCinemaExit = document.getElementById("btn-cinema-exit");
const SHOWREEL_KEYS = ["aerial", "tower", "furnace", "boulevard", "tanks"];
let showreelActive = false;
let showreelIdx = 0;
let showreelTimer = 0;

function setCinemaMode(on) {
  document.body.classList.toggle("is-cinema", !!on);
  if (btnCinema) btnCinema.setAttribute("aria-pressed", on ? "true" : "false");
  showreelActive = !!on;
  showreelTimer = 0;
  if (on) {
    closeRadar();
    closeWorkstation();
    stopWalkthrough();
    closeMockExam();
    setAutoOrbit(true);
  }
}
btnCinema?.addEventListener("click", () => setCinemaMode(!document.body.classList.contains("is-cinema")));
btnCinemaExit?.addEventListener("click", () => setCinemaMode(false));

/* ==========================================================
 * 13D. 5-Question Timed Cross-Zone 2027 Mock Interview Sprint
 * ========================================================== */
const examPanel = document.getElementById("exam-panel");
const examProg = document.getElementById("exam-prog");
const examTimerEl = document.getElementById("exam-timer");
const examBody = document.getElementById("exam-body");
let examState = null;
let examTick = null;

function closeMockExam() {
  if (examTick) { clearInterval(examTick); examTick = null; }
  examState = null;
  if (examPanel) {
    examPanel.classList.remove("is-open");
    examPanel.setAttribute("aria-hidden", "true");
  }
  document.body.classList.remove("has-walkthrough");
}

function startMockExam() {
  closeRadar();
  closeWorkstation();
  stopWalkthrough();
  setCinemaMode(false);

  // Pick 5 diverse high-value questions across 5 distinct refinery zones!
  const zoneIds = Object.keys(ZONES).slice().sort(() => Math.random() - 0.5).slice(0, 5);
  const questions = zoneIds.map((zid) => {
    const z = ZONES[zid];
    const dIdx = Math.floor(Math.random() * z.drills.length);
    return { zoneId: zid, drillIdx: dIdx, zone: z, drill: z.drills[dIdx], picked: null, correct: false };
  });

  examState = { questions, idx: 0, secLeft: 180, finished: false };
  if (examTick) clearInterval(examTick);
  examTick = setInterval(() => {
    if (!examState || examState.finished) return;
    examState.secLeft = Math.max(0, examState.secLeft - 1);
    const m = String(Math.floor(examState.secLeft / 60)).padStart(2, "0");
    const s = String(examState.secLeft % 60).padStart(2, "0");
    if (examTimerEl) examTimerEl.textContent = `${m}:${s}`;
    if (examState.secLeft === 0) finishMockExam();
  }, 1000);

  if (examTimerEl) examTimerEl.textContent = "03:00";
  document.body.classList.add("has-walkthrough");
  examPanel?.classList.add("is-open");
  examPanel?.setAttribute("aria-hidden", "false");
  renderMockExamStep();
}

function renderMockExamStep() {
  if (!examState || !examBody) return;
  const item = examState.questions[examState.idx];
  const z = item.zone;
  if (examProg) examProg.textContent = `MOCK INTERVIEW · Q${examState.idx + 1} / 5 · ${z.short}`;
  examPanel?.style.setProperty("--wt-accent", z.accentHex);

  // Fly 3D camera dramatically to this question's refinery zone!
  setAutoOrbit(false);
  flyTo(z.camPos, z.focusPos);
  selectedZoneId = z.id;
  syncMasteryUI();

  examBody.innerHTML = `
    <div class="exam-q">${item.drill.q}</div>
    <div class="drill-opts">
      ${item.drill.options.map((opt, oIdx) => `
        <button type="button" class="drill-opt" data-eo="${oIdx}">
          <span class="opt-key">${String.fromCharCode(65 + oIdx)}</span>
          <span>${opt}</span>
        </button>
      `).join("")}
    </div>
    <div class="drill-explain" id="exam-exp"></div>
    <div class="exam-actions" id="exam-next-wrap" style="display:none">
      <button type="button" class="mini-btn is-accent" id="exam-next-btn">${examState.idx < 4 ? "下一站飞镜 →" : "生成 2027 评估报告 →"}</button>
    </div>
  `;

  examBody.querySelectorAll("[data-eo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (item.picked !== null) return;
      const oIdx = Number(btn.getAttribute("data-eo"));
      item.picked = oIdx;
      item.correct = oIdx === item.drill.answer;
      const dk = `${item.zoneId}-${item.drillIdx}`;
      const exp = document.getElementById("exam-exp");
      if (item.correct) {
        btn.classList.add("is-right");
        if (!store.drillsPassed[dk]) bumpDaily("drills");
        store.drillsPassed[dk] = true;
        delete store.drillsWrong[dk];
        triggerZonePulse(item.zoneId, "surge");
        exp.className = "drill-explain is-show is-ok";
        exp.innerHTML = `<strong>✓ 回答精准</strong> · ${item.drill.explain}`;
      } else {
        btn.classList.add("is-wrong");
        const rightBtn = examBody.querySelector(`[data-eo="${item.drill.answer}"]`);
        rightBtn?.classList.add("is-right");
        store.drillsWrong[dk] = true;
        triggerZonePulse(item.zoneId, "alarm");
        exp.className = "drill-explain is-show is-err";
        exp.innerHTML = `<strong>⚠ 触发告警（正确答案 ${String.fromCharCode(65 + item.drill.answer)} · 已收错题本）</strong> · ${item.drill.explain}`;
      }
      saveStore();
      syncMasteryUI();
      const nw = document.getElementById("exam-next-wrap");
      if (nw) nw.style.display = "flex";
      document.getElementById("exam-next-btn")?.addEventListener("click", () => {
        if (examState.idx < 4) {
          examState.idx++;
          renderMockExamStep();
        } else {
          finishMockExam();
        }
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

  if (examProg) examProg.textContent = "2027 实习模拟面试评估报告";
  selectedZoneId = null;
  syncMasteryUI();
  flyTo(CAM_PRESETS.aerial.pos, CAM_PRESETS.aerial.target);
  if (score >= 80) Object.keys(ZONES).forEach((id) => triggerZonePulse(id, "surge"));

  examBody.innerHTML = `
    <div class="exam-score-row">
      <div class="exam-score">${score}<span> / 100</span></div>
      <div class="exam-grade">${grade}</div>
    </div>
    <div class="exam-summary">
      ${missed.length === 0
        ? "全部 5 大后端核心厂区压测一次通过！你对 Java/JUC、存储引擎、缓存与 Agent 架构的理解已非常扎实。"
        : `本次共发现 ${missed.length} 处薄弱环节，已自动归入雷达错题本：<div class="exam-weak-links">${missed.map((m) => `<a class="mini-btn" href="${m.zone.monographUrl}">${m.zone.short} 专著 ↗</a>`).join("")}</div>`}
    </div>
    <div class="exam-actions" style="display:flex">
      <button type="button" class="mini-btn is-accent" id="exam-retry">再来一轮 5 题突击</button>
      <button type="button" class="mini-btn" id="exam-done">返回厂区巡检</button>
    </div>
  `;
  document.getElementById("exam-retry")?.addEventListener("click", startMockExam);
  document.getElementById("exam-done")?.addEventListener("click", closeMockExam);
}

document.getElementById("exam-close")?.addEventListener("click", closeMockExam);
document.getElementById("btn-mock-exam")?.addEventListener("click", startMockExam);
document.getElementById("radar-exam-btn")?.addEventListener("click", startMockExam);

/* Aerospace Control-Room Keyboard Shortcuts (1-5 Cameras, / or Ctrl+K Search, H Cinema, Arrows, Space, Esc) */
window.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    openRadar(true);
    return;
  }
  if (e.target && (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT")) {
    if (e.key === "Escape") { e.target.blur(); closeRadar(); }
    return;
  }
  const camKeys = { "1": "aerial", "2": "tower", "3": "furnace", "4": "boulevard", "5": "tanks" };
  if (camKeys[e.key]) {
    const k = camKeys[e.key];
    flyTo(CAM_PRESETS[k].pos, CAM_PRESETS[k].target);
    document.querySelectorAll(".cam-btn").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-cam") === k));
    setAutoOrbit(k === "aerial");
  } else if (e.key === "/") {
    e.preventDefault();
    openRadar(true);
  } else if (e.key === "h" || e.key === "H") {
    setCinemaMode(!document.body.classList.contains("is-cinema"));
  } else if (e.key === "Escape") {
    setCinemaMode(false);
    closeRadar();
    closeWorkstation();
    stopWalkthrough();
    closeMockExam();
  } else if (e.key === " ") {
    e.preventDefault();
    setAutoOrbit(!autoOrbit);
  } else if (e.key === "ArrowRight" && activeWalkthrough) {
    document.getElementById("wt-next")?.click();
  } else if (e.key === "ArrowLeft" && activeWalkthrough) {
    document.getElementById("wt-prev")?.click();
  }
});

/* Global 2027 Internship Mastery Radar Modal */
const radarModal = document.getElementById("radar-modal");
const radarGrid = document.getElementById("radar-grid");
const radarRec = document.getElementById("radar-rec");

function renderRadarModal() {
  if (!radarGrid) return;
  const entries = Object.values(ZONES).map((z) => {
    const m = getZoneMastery(z.id);
    let dPass = 0;
    z.drills.forEach((_, i) => { if (store.drillsPassed[`${z.id}-${i}`]) dPass++; });
    return { z, m, dPass, dTotal: z.drills.length };
  });

  radarGrid.innerHTML = entries.map(({ z, m, dPass, dTotal }) => `
    <button type="button" class="radar-card" data-radar-zone="${z.id}" style="--rc-accent:${z.accentHex}">
      <div class="rc-top">
        <span class="rc-code">${z.short}</span>
        <span class="rc-pct">${m.pct}%</span>
      </div>
      <div class="rc-bar"><span class="rc-fill" style="width:${m.pct}%"></span></div>
      <div class="rc-meta">考点 ${m.done}/${m.total} · 面试压测 ${dPass}/${dTotal}</div>
    </button>
  `).join("");

  radarGrid.querySelectorAll("[data-radar-zone]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeRadar();
      openWorkstation(btn.getAttribute("data-radar-zone"), true);
    });
  });

  const today = getTodayStats();
  const wrongKeys = Object.keys(store.drillsWrong || {});
  const radarPathEl = document.getElementById("radar-path");
  if (radarPathEl) {
    const seq = ["juc", "innodb", "redis", "agent", "infra", "system"];
    radarPathEl.innerHTML = seq.map((id, i) => {
      const z = ZONES[id];
      const m = getZoneMastery(id);
      return `<button type="button" class="rp-node" data-radar-zone="${id}" style="--rc-accent:${z.accentHex}"><span>${id.toUpperCase()}</span><em>${m.pct}%</em></button>${i < seq.length - 1 ? '<span class="rp-arrow">→</span>' : ""}`;
    }).join("");
    radarPathEl.querySelectorAll("[data-radar-zone]").forEach((b) => {
      b.addEventListener("click", () => {
        closeRadar();
        openWorkstation(b.getAttribute("data-radar-zone"), true);
      });
    });
  }

  const weakest = entries.slice().sort((a, b) => a.m.pct - b.m.pct)[0];
  if (radarRec && weakest) {
    const wrongBtn = wrongKeys.length
      ? `<button type="button" class="mini-btn is-danger" id="radar-go-wrong">复测错题 (${wrongKeys.length}) →</button>`
      : "";
    radarRec.innerHTML = `今日进度：<strong>+${today.checks} 考点 / +${today.drills} 压测 / ${store.pomodoros || 0} 番茄</strong> · 薄弱区：<strong>${weakest.z.short} (${weakest.m.pct}%)</strong> <span class="rec-actions">${wrongBtn}<button type="button" class="mini-btn" id="radar-go-weak">直达攻克 →</button></span>`;
    document.getElementById("radar-go-weak")?.addEventListener("click", () => {
      closeRadar();
      openWorkstation(weakest.z.id, true);
    });
    document.getElementById("radar-go-wrong")?.addEventListener("click", () => {
      const firstZone = wrongKeys[0].split("-")[0];
      closeRadar();
      activeTab = "drill";
      openWorkstation(firstZone, true);
    });
  }
}

/* In-Plant Instant Knowledge Spotlight Search across 32 Checkpoints + 24 Drills + 4 Walkthroughs */
const radarSearchInput = document.getElementById("radar-search");
const radarResultsEl = document.getElementById("radar-results");

const SEARCH_CORPUS = [];
for (const z of Object.values(ZONES)) {
  for (const ck of z.checklist) {
    SEARCH_CORPUS.push({
      kind: "考点",
      zoneId: z.id,
      zoneShort: z.short,
      accent: z.accentHex,
      tab: "checklist",
      title: ck.title,
      sub: ck.hint || "",
      hay: `${z.short} ${ck.title} ${ck.tag} ${ck.hint || ""}`.toLowerCase()
    });
  }
  z.drills.forEach((dr, idx) => {
    SEARCH_CORPUS.push({
      kind: `面试 Q${idx + 1}`,
      zoneId: z.id,
      zoneShort: z.short,
      accent: z.accentHex,
      tab: "drill",
      title: dr.q,
      sub: dr.explain,
      hay: `${z.short} ${dr.q} ${dr.explain}`.toLowerCase()
    });
  });
}
for (const wf of Object.values(WALKTHROUGHS)) {
  SEARCH_CORPUS.push({
    kind: "代码演练",
    walkId: wf.id,
    zoneShort: wf.name,
    accent: wf.colorHex,
    title: wf.name,
    sub: wf.steps.map((s) => s.title).join(" → "),
    hay: `${wf.name} ${wf.steps.map((s) => s.title + " " + s.code).join(" ")}`.toLowerCase()
  });
}

function renderRadarSearch(query) {
  if (!radarResultsEl || !radarGrid) return;
  const q = (query || "").trim().toLowerCase();
  if (!q) {
    radarResultsEl.classList.remove("is-show");
    radarResultsEl.innerHTML = "";
    radarGrid.style.display = "";
    return;
  }
  const tokens = q.split(/\s+/);
  const hits = SEARCH_CORPUS.filter((it) => tokens.every((tk) => it.hay.includes(tk))).slice(0, 8);
  radarGrid.style.display = "none";
  radarResultsEl.classList.add("is-show");
  if (!hits.length) {
    radarResultsEl.innerHTML = `<div class="rs-empty">未找到包含「${q}」的考点或真题，试试搜 MVCC / Lua / sizeCtl / Arthas / JSqlParser</div>`;
    return;
  }
  radarResultsEl.innerHTML = hits.map((h, i) => `
    <button type="button" class="rs-item" data-rs-idx="${i}" style="--rc-accent:${h.accent}">
      <span class="rs-badge">${h.kind} · ${h.zoneShort}</span>
      <span class="rs-title">${h.title}</span>
      <span class="rs-sub">${h.sub.slice(0, 96)}${h.sub.length > 96 ? "…" : ""}</span>
    </button>
  `).join("");
  radarResultsEl.querySelectorAll("[data-rs-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const h = hits[Number(btn.getAttribute("data-rs-idx"))];
      closeRadar();
      if (h.walkId) {
        startWalkthrough(h.walkId);
      } else {
        activeTab = h.tab || "checklist";
        openWorkstation(h.zoneId, true);
      }
    });
  });
}

radarSearchInput?.addEventListener("input", () => renderRadarSearch(radarSearchInput.value));

function openRadar(focusSearch = false) {
  if (!radarModal) return;
  if (radarSearchInput) {
    radarSearchInput.value = "";
    renderRadarSearch("");
  }
  renderRadarModal();
  radarModal.classList.add("is-open");
  radarModal.setAttribute("aria-hidden", "false");
  if (focusSearch && radarSearchInput) setTimeout(() => radarSearchInput.focus(), 60);
}
function closeRadar() {
  if (!radarModal) return;
  radarModal.classList.remove("is-open");
  radarModal.setAttribute("aria-hidden", "true");
}

document.getElementById("btn-radar-open")?.addEventListener("click", () => openRadar(false));
document.getElementById("radar-close")?.addEventListener("click", closeRadar);
radarModal?.addEventListener("click", (e) => { if (e.target === radarModal) closeRadar(); });

/* Random 2027 Mock Interview Fly-To Challenge (flies straight to an unpassed zone & opens Drill tab!) */
function launchMockChallenge() {
  const candidates = [];
  for (const z of Object.values(ZONES)) {
    z.drills.forEach((_, idx) => {
      if (!store.drillsPassed[`${z.id}-${idx}`]) candidates.push(z.id);
    });
  }
  const pool = candidates.length ? candidates : Object.keys(ZONES);
  const pickId = pool[Math.floor(Math.random() * pool.length)];
  closeRadar();
  stopWalkthrough();
  activeTab = "drill";
  openWorkstation(pickId, true);
  triggerZonePulse(pickId, "surge");
}
document.getElementById("btn-mock-drill")?.addEventListener("click", launchMockChallenge);
document.getElementById("radar-mock-btn")?.addEventListener("click", launchMockChallenge);

/* ==========================================================
 * 13C. Zero-Asset Web Audio Refinery Focus Soundscape & 25m Pomodoro
 * ========================================================== */
let audioCtx = null;
let audioMaster = null;
let soundOn = false;
const btnSound = document.getElementById("btn-sound");

function toggleRefinerySound() {
  if (!soundOn) {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AC();
        audioMaster = audioCtx.createGain();
        audioMaster.gain.value = 0.0001;
        audioMaster.connect(audioCtx.destination);

        // Deep 56Hz + 112Hz nocturnal refinery turbine hum
        const osc1 = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator();
        const humGain = audioCtx.createGain();
        const humFilter = audioCtx.createBiquadFilter();
        osc1.type = "sine"; osc1.frequency.value = 56;
        osc2.type = "triangle"; osc2.frequency.value = 112;
        humFilter.type = "lowpass"; humFilter.frequency.value = 160;
        humGain.gain.value = 0.07;
        osc1.connect(humFilter); osc2.connect(humFilter);
        humFilter.connect(humGain); humGain.connect(audioMaster);
        osc1.start(); osc2.start();

        // Soft distant petrochemical steam & coastal night breeze (filtered brown noise)
        const bufLen = audioCtx.sampleRate * 3;
        const buf = audioCtx.createBuffer(1, bufLen, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < bufLen; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.03 * white) / 1.03;
          data[i] = last * 3.2;
        }
        const noise = audioCtx.createBufferSource();
        noise.buffer = buf;
        noise.loop = true;
        const nFilter = audioCtx.createBiquadFilter();
        nFilter.type = "bandpass"; nFilter.frequency.value = 420; nFilter.Q.value = 0.55;
        const nGain = audioCtx.createGain();
        nGain.gain.value = 0.14;
        noise.connect(nFilter); nFilter.connect(nGain); nGain.connect(audioMaster);
        noise.start();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      audioMaster.gain.cancelScheduledValues(audioCtx.currentTime);
      audioMaster.gain.linearRampToValueAtTime(0.65, audioCtx.currentTime + 0.8);
      soundOn = true;
    } catch {
      soundOn = false;
    }
  } else {
    if (audioCtx && audioMaster) {
      audioMaster.gain.cancelScheduledValues(audioCtx.currentTime);
      audioMaster.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.45);
    }
    soundOn = false;
  }
  if (btnSound) {
    btnSound.setAttribute("aria-pressed", soundOn ? "true" : "false");
    btnSound.textContent = soundOn ? "声景 ON" : "声景 OFF";
  }
}
btnSound?.addEventListener("click", toggleRefinerySound);

/* 25-Minute Industrial Control-Room Focus Pomodoro Timer */
const focusTimeEl = document.getElementById("focus-time");
const focusBtn = document.getElementById("btn-focus-toggle");
const focusResetBtn = document.getElementById("btn-focus-reset");
let focusSec = 25 * 60;
let focusRunning = false;
let focusInterval = null;

function renderFocusClock() {
  if (!focusTimeEl) return;
  const mm = String(Math.floor(focusSec / 60)).padStart(2, "0");
  const ss = String(focusSec % 60).padStart(2, "0");
  focusTimeEl.textContent = `${mm}:${ss}`;
}

function toggleFocusTimer() {
  if (focusRunning) {
    clearInterval(focusInterval);
    focusRunning = false;
    if (focusBtn) focusBtn.textContent = "继续专注";
  } else {
    if (focusSec <= 0) focusSec = 25 * 60;
    focusRunning = true;
    if (focusBtn) focusBtn.textContent = "暂停";
    focusInterval = setInterval(() => {
      focusSec = Math.max(0, focusSec - 1);
      renderFocusClock();
      if (focusSec === 0) {
        clearInterval(focusInterval);
        focusRunning = false;
        store.pomodoros = (store.pomodoros || 0) + 1;
        bumpDaily("pomodoros");
        saveStore();
        if (focusBtn) focusBtn.textContent = "完成 ✓";
        Object.keys(ZONES).forEach((id) => triggerZonePulse(id, "surge"));
      }
    }, 1000);
  }
}

focusBtn?.addEventListener("click", toggleFocusTimer);
focusResetBtn?.addEventListener("click", () => {
  clearInterval(focusInterval);
  focusRunning = false;
  focusSec = 25 * 60;
  renderFocusClock();
  if (focusBtn) focusBtn.textContent = "开始专注";
});
renderFocusClock();

document.getElementById("radar-export")?.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "mjc-knowledge-refinery-progress.json";
  a.click();
  URL.revokeObjectURL(url);
});

const importInput = document.getElementById("radar-import-input");
document.getElementById("radar-import-btn")?.addEventListener("click", () => importInput?.click());
importInput?.addEventListener("change", () => {
  const file = importInput.files?.[0];
  if (!file) return;
  file.text().then((txt) => {
    const parsed = JSON.parse(txt);
    if (parsed && typeof parsed === "object") {
      store = {
        checked: parsed.checked || {},
        drillsPassed: parsed.drillsPassed || {},
        notes: parsed.notes || {}
      };
      saveStore();
      syncMasteryUI();
      renderRadarModal();
      if (selectedZoneId) renderWorkstationBody();
    }
  }).catch(() => {});
});

syncMasteryUI();

/* ==========================================================
 * 14. 60fps HDR Animation Loop (Beacons, Flares, Fans, Pulses, Twin Lights)
 * ========================================================== */
let lastTime = performance.now();
let bootDismissed = false;

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
  lastTime = now;
  const t = now * 0.001;

  // Walkthrough auto-advance every 6.5s
  if (activeWalkthrough && walkAutoPlay) {
    walkAutoTimer += dt;
    if (walkAutoTimer > 6.5) {
      walkAutoTimer = 0;
      const len = WALKTHROUGHS[activeWalkthrough].steps.length;
      walkStepIdx = (walkStepIdx + 1) % len;
      applyWalkStep();
    }
  }

  // Automated 5-Shot Drone Showreel cycling gracefully in Pure Cinema Mode
  if (showreelActive && !isDown) {
    showreelTimer += dt;
    if (showreelTimer > 9.5) {
      showreelTimer = 0;
      showreelIdx = (showreelIdx + 1) % SHOWREEL_KEYS.length;
      const k = SHOWREEL_KEYS[showreelIdx];
      flyTo(CAM_PRESETS[k].pos, CAM_PRESETS[k].target);
    }
  }

  // Smooth inertial camera orbit & fly-to
  if (autoOrbit && !isDown) {
    desiredSph.theta += dt * (showreelActive ? 0.036 : 0.048);
  }
  const damp = 1 - Math.exp(-dt * 4.6);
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
  skyDome.position.copy(camera.position);

  // Pulsing HDR crimson aircraft warning beacons
  for (let i = 0; i < beacons.length; i++) {
    const b = beacons[i];
    const p = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.2 + b.phase), 3);
    b.mat.color.setRGB(6.8 * p, 0.48 * p, 0.65 * p);
  }

  // Live flickering refinery flare flames
  for (let i = 0; i < flares.length; i++) {
    const f = flares[i];
    const fl = 0.86 + 0.28 * Math.sin(t * 11.0 + f.phase) + 0.14 * Math.cos(t * 19.3 + f.phase);
    f.cone.scale.set(0.92 + fl * 0.14, fl, 0.92 + fl * 0.14);
  }

  // Spinning Fin-Fan Air-Cooler & Cooling Tower rotors + Ops HQ radar dish + Zone B overhead gantry crane
  for (let i = 0; i < fanRotors.length; i++) {
    fanRotors[i].rotation.y += dt * (4.5 + i * 0.4);
  }
  if (radarDish) radarDish.rotation.y += dt * 1.15;
  craneTrolley.position.x = -30 + Math.sin(t * 0.28) * 9.5;

  // Live Patrol Shuttles gliding smoothly down the wet central arterial boulevard!
  for (let i = 0; i < shuttles.length; i++) {
    const sh = shuttles[i];
    sh.z += sh.dirZ * sh.speed * dt;
    if (sh.dirZ < 0 && sh.z < -98) sh.z = 122;
    if (sh.dirZ > 0 && sh.z > 122) sh.z = -98;
    sh.group.position.z = sh.z;
  }

  // Soft rising steam plumes from cracking furnaces & chimneys
  const posAttr = steamGeo.attributes.position;
  const activeSim = activeWalkthrough ? WALKTHROUGHS[activeWalkthrough].simKind : "nominal";
  for (let i = 0; i < STEAM_COUNT; i++) {
    const m = steamMeta[i];
    m.age = (m.age + dt * m.speed * (activeSim === "spike" ? 1.5 : 1.0)) % 1;
    const rise = m.age * 24;
    const sway = Math.sin(t * 0.65 + i) * m.age * 2.1;
    posAttr.setXYZ(i, m.anchor.x + m.age * m.driftX + sway, m.anchor.y + rise, m.anchor.z + m.age * m.driftZ);
  }
  posAttr.needsUpdate = true;

  // Animate crisp falling GPU rain streaks when in "细雨湿地" mood
  if (rainLines.visible) {
    const rp = rainGeo.attributes.position.array;
    for (let i = 0; i < RAIN_COUNT; i++) {
      const idx = i * 6;
      const dy = rainSpeeds[i] * dt;
      rp[idx]     -= dy * 0.12;
      rp[idx + 1] -= dy;
      rp[idx + 3] -= dy * 0.12;
      rp[idx + 4] -= dy;
      if (rp[idx + 1] < 0) {
        const nx = (Math.random() - 0.5) * 190;
        const ny = 75 + Math.random() * 25;
        const nz = (Math.random() - 0.5) * 210 + 18;
        rp[idx]     = nx;       rp[idx + 1] = ny;       rp[idx + 2] = nz;
        rp[idx + 3] = nx - 0.5; rp[idx + 4] = ny - 3.6; rp[idx + 5] = nz - 0.2;
      }
    }
    rainGeo.attributes.position.needsUpdate = true;
  }

  // HDR glowing telemetry bolts racing inside elevated pipes
  const speedMult = activeSim === "spike" ? 2.3 : activeSim === "mcp" ? 1.55 : 1.0;
  for (let i = 0; i < pulses.length; i++) {
    const pk = pulses[i];
    pk.u = (pk.u + dt * pk.speed * speedMult) % 1;
    samplePolyline(pk.path.pts, pk.u, _pVec);
    samplePolyline(pk.path.pts, pk.u + 0.008, _pNext);
    pk.mesh.position.copy(_pVec);
    pk.mesh.lookAt(_pNext);

    const isFocused = activeSim === "nominal" || pk.path.role === activeSim;
    if (activeSim === "spike" && pk.path.role === "spike") {
      pk.mat.color.setRGB(5.8, 2.9, 0.55);
      pk.mesh.scale.set(1.2, 1.2, 1.5);
    } else if (activeSim === "mvcc" && pk.path.role === "mvcc") {
      if (i % 2 === 0) pk.mat.color.setRGB(6.2, 0.65, 0.80);
      else pk.mat.color.setRGB(2.4, 4.4, 5.4);
      pk.mesh.scale.set(1.15, 1.15, 1.4);
    } else if (isFocused) {
      pk.mat.color.setRGB(2.0, 4.2, 5.2);
      pk.mesh.scale.set(1.0, 1.0, 1.15);
    } else {
      pk.mat.color.setRGB(0.45, 0.95, 1.25);
      pk.mesh.scale.set(0.65, 0.65, 0.75);
    }
  }

  // Physical Knowledge Twin: Zone Lights & Ground Rings respond live to Mastery %, Drills & Alarms!
  for (const [id, zl] of Object.entries(zoneLights)) {
    const m = getZoneMastery(id);
    const masteryFactor = 0.55 + (m.pct / 100) * 0.75;
    const zr = zoneRings[id];
    const isSel = selectedZoneId === id;

    if (t < zl.alarmUntil) {
      const flash = 0.5 + 0.5 * Math.sin(t * 16.0);
      zl.light.color.setHex(0xff384c);
      zl.light.intensity = zl.base * (1.2 + flash * 1.1);
      if (zr) {
        zr.mat.color.setRGB(6.0, 0.55, 0.65);
        zr.mat.opacity = 0.55 + flash * 0.40;
      }
    } else if (t < zl.surgeUntil) {
      zl.light.color.copy(zl.baseColor);
      zl.light.intensity = zl.base * 1.85;
      if (zr) {
        zr.mat.color.copy(zr.baseColor).multiplyScalar(3.6);
        zr.mat.opacity = 0.88;
      }
    } else {
      zl.light.color.copy(zl.baseColor);
      zl.light.intensity = zl.base * masteryFactor + Math.sin(t * 2.4 + id.length) * 8;
      if (zr) {
        zr.mat.color.copy(zr.baseColor).multiplyScalar(isSel ? 2.8 : 1.1 + (m.pct / 100) * 1.2);
        zr.mat.opacity = isSel ? 0.72 + 0.16 * Math.sin(t * 3.2) : 0.14 + (m.pct / 100) * 0.24;
      }
    }
  }

  // ConcurrentHashMap 4x4 Bucket Silos dynamic wave (subtle crisp technical rings, zero white blowout!)
  for (let i = 0; i < siloHighlights.length; i++) {
    const sh = siloHighlights[i];
    if (activeSim === "spike") {
      const wave = Math.sin(t * 6.0 - sh.index * 0.45);
      if (wave > 0.2) sh.mat.color.setRGB(3.2, 1.8, 0.42);
      else sh.mat.color.setRGB(0.95, 2.2, 2.9);
    } else {
      const m = getZoneMastery("system");
      const lit = sh.index < Math.ceil((m.pct / 100) * 16);
      if (lit) sh.mat.color.setRGB(0.90, 2.1, 2.8);
      else sh.mat.color.setRGB(0.24, 0.58, 0.84);
    }
  }

  // Update 3D projected architectural zone beacon labels smoothly at 60fps
  updateProjectedMarkers();

  // Render full HDR Selective Bloom + Anamorphic Flare + Filmic ACES Composite!
  hdrPipeline.render(scene, camera, t);

  // Dismiss smooth cold-load boot veil after first live HDR frame renders
  if (!bootDismissed) {
    bootDismissed = true;
    document.getElementById("boot-veil")?.classList.add("is-ready");
  }
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  hdrPipeline.resize(window.innerWidth, window.innerHeight);
});

// Deterministic camera snap helper for visual regression verification & instant jump
window.__snapCam = (presetKey) => {
  const p = CAM_PRESETS[presetKey];
  if (!p) return false;
  flyTo(p.pos, p.target);
  sph.theta = desiredSph.theta;
  sph.phi = desiredSph.phi;
  sph.r = desiredSph.r;
  camTarget.copy(desiredTarget);
  setAutoOrbit(false);
  document.querySelectorAll(".cam-btn").forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-cam") === presetKey));
  return true;
};
window.__snapNow = () => {
  sph.theta = desiredSph.theta;
  sph.phi = desiredSph.phi;
  sph.r = desiredSph.r;
  camTarget.copy(desiredTarget);
  return true;
};

window.__setMood = (m) => { setAtmosphereMood(m); return activeMood; };

window.__foundryState = () => ({
  selectedZoneId,
  activeWalkthrough,
  walkStepIdx,
  activeMood,
  autoOrbit,
  globalMastery: getGlobalMastery(),
  drawCalls: renderer.info.render.calls,
  triangles: renderer.info.render.triangles,
  camPos: camera.position.toArray().map((n) => Number(n.toFixed(1)))
});

requestAnimationFrame(animate);
