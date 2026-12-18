/**
 * MJC // KNOWLEDGE REFINERY v3.0 — High-Detail Petrochemical Mechanical Builder
 * Authentic Sinopec Zhenhai Refining Architectural Intricacy:
 *  - LatheGeometry stepped welded pressure vessels with bolted nozzles & manways
 *  - Alpha-tested perforated steel grating decks & zigzag switchback stair towers
 *  - Tiny hooded pinpoint halogen sconces (zero Minecraft glowstone blocks!)
 *  - Concrete-saddled stacked shell-and-tube heat exchangers & red valve manifolds
 *  - Flanged 10-pipe multi-tier corridors, U-bend thermal loops & 360° Bay Skyline
 */
import * as THREE from "./vendor/three.module.min.js";
import {
  createCladdingTextures,
  createGratingTextures,
  createBlueSteelTextures,
  createSpherePanelTextures,
  createTankShellTextures,
  createUnitSignTexture,
  createScadaFacadeTexture,
  createGantrySignTexture,
  createRefineryGroundTextures,
  createRadialFadeAlpha,
  createPlanarReflectiveGroundMaterial,
  createHarborWaterMaterial,
  createVolumetricBeamMaterial,
  createFlareFlameMaterial,
  createFlueGlowMaterial
} from "./textures-bloom.js";

/* ==========================================================
 * High-Throughput Instanced Structural Batcher (Shadow-Ready!)
 * ========================================================== */
class Batcher {
  constructor(geo, mat, opts = {}) {
    this.geo = geo;
    this.mat = mat;
    this.castShadow = !!opts.castShadow;
    this.receiveShadow = !!opts.receiveShadow;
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
    mesh.castShadow = this.castShadow;
    mesh.receiveShadow = this.receiveShadow;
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

function addStrut(batch, x1, y1, z1, x2, y2, z2, thick = 0.13) {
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

export function buildRefineryPlant(scene, reflectTex, clearCams) {
  /* ---- 1. Procedural High-Res PBR & Alpha-Grating Materials ---- */
  const cladTex = createCladdingTextures();
  const grateTex = createGratingTextures();
  const blueTex = createBlueSteelTextures();
  const sphereTex = createSpherePanelTextures();
  const tankTex = createTankShellTextures();
  const groundTex = createRefineryGroundTextures();

  const matCladding = new THREE.MeshStandardMaterial({
    map: cladTex.map,
    bumpMap: cladTex.bumpMap,
    bumpScale: 0.32,
    roughnessMap: cladTex.roughnessMap,
    roughness: 0.90,
    metalness: 0.88
  });

  const matPipeSilver = new THREE.MeshStandardMaterial({
    color: 0xc2d3df,
    metalness: 0.92,
    roughness: 0.22
  });

  const matPipeInsul = new THREE.MeshStandardMaterial({
    color: 0x7b8f9e,
    metalness: 0.72,
    roughness: 0.36
  });

  const matBlueSteel = new THREE.MeshStandardMaterial({
    map: blueTex.map,
    roughnessMap: blueTex.roughnessMap,
    roughness: 0.84,
    metalness: 0.64
  });

  const matDarkSteel = new THREE.MeshStandardMaterial({
    color: 0x16222e,
    metalness: 0.82,
    roughness: 0.36
  });

  const matConcrete = new THREE.MeshStandardMaterial({
    color: 0x3a4b58,
    metalness: 0.08,
    roughness: 0.84
  });

  const matGrating = new THREE.MeshStandardMaterial({
    map: grateTex.map,
    alphaMap: grateTex.alphaMap,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    metalness: 0.82,
    roughness: 0.36
  });

  // Desaturated brushed champagne-brass safety rails (luxury architectural filigree — ZERO loud LEGO yellow!)
  const matYellow = new THREE.MeshStandardMaterial({
    color: 0xc8a454,
    metalness: 0.38,
    roughness: 0.40
  });

  // Architectural gunmetal slate-teal motor housings (DoubleSide for open air-cooler fan shrouds!)
  const matTealMotor = new THREE.MeshStandardMaterial({
    color: 0x1e3c46,
    metalness: 0.70,
    roughness: 0.34,
    side: THREE.DoubleSide
  });

  const matCopperBand = new THREE.MeshStandardMaterial({
    color: 0xa27454,
    metalness: 0.86,
    roughness: 0.28
  });

  const matWhiteTank = new THREE.MeshStandardMaterial({
    color: 0xbcccd8,
    bumpMap: cladTex.bumpMap,
    bumpScale: 0.14,
    metalness: 0.40,
    roughness: 0.46
  });

  const matSphereWelded = new THREE.MeshStandardMaterial({
    map: sphereTex.map,
    bumpMap: sphereTex.bumpMap,
    bumpScale: 0.28,
    roughnessMap: sphereTex.roughnessMap,
    roughness: 0.86,
    metalness: 0.44
  });

  const matTankShell = new THREE.MeshStandardMaterial({
    map: tankTex.map,
    bumpMap: tankTex.bumpMap,
    bumpScale: 0.24,
    roughnessMap: tankTex.roughnessMap,
    roughness: 0.88,
    metalness: 0.38
  });

  const matTankRoof = new THREE.MeshStandardMaterial({
    color: 0x5c7080,
    metalness: 0.42,
    roughness: 0.54
  });

  // Weathered architectural industrial oxide-crimson (ZERO fire-engine toy red!)
  const matRedPaint = new THREE.MeshStandardMaterial({
    color: 0x9c323b,
    metalness: 0.32,
    roughness: 0.48
  });

  // Razor-sharp pinpoint HDR Lamp Core Materials (ice-platinum & focused tungsten -> Photo-1 jewel carpet!)
  const matPinWhite = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.8, 6.8, 7.8), toneMapped: false });
  const matPinCyan  = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 6.0, 7.8), toneMapped: false });
  const matPinAmber = new THREE.MeshBasicMaterial({ color: new THREE.Color(7.4, 3.6, 0.72), toneMapped: false });
  const matPinRed   = new THREE.MeshBasicMaterial({ color: new THREE.Color(8.0, 0.56, 0.70), toneMapped: false });

  /* ---- 2. Reflective Rain-Wet Petrochemical Ground & Feathered Horizon ---- */
  const groundMat = createPlanarReflectiveGroundMaterial(groundTex.map, groundTex.wetMap, reflectTex);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(340, 340), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const outerApron = new THREE.Mesh(
    new THREE.CircleGeometry(740, 64),
    new THREE.MeshStandardMaterial({
      color: 0x061724,
      alphaMap: createRadialFadeAlpha(),
      transparent: true,
      depthWrite: false,
      roughness: 0.82,
      metalness: 0.14
    })
  );
  outerApron.rotation.x = -Math.PI / 2;
  outerApron.position.y = -0.07;
  scene.add(outerApron);

  // Shimmering Ningbo Coastal Harbor Water Plane along Northern Bay Horizon (reflects Cable-Stayed Bridge!)
  const harborWaterMat = createHarborWaterMaterial();
  const harborWater = new THREE.Mesh(new THREE.PlaneGeometry(980, 340), harborWaterMat);
  harborWater.rotation.x = -Math.PI / 2;
  harborWater.position.set(0, -0.02, -356);
  scene.add(harborWater);

  // Soft Volumetric Searchlight Beam Shader for High-Mast Stadium Floodlight Towers
  const matVolBeam = createVolumetricBeamMaterial();
  const volBeamGeo = new THREE.ConeGeometry(13.5, 29.0, 22, 1, true);

  /* ---- 3. Instanced Structural Batches ---- */
  const uBox   = new THREE.BoxGeometry(1, 1, 1);
  const uPlane = new THREE.PlaneGeometry(1, 1);
  const uCyl   = new THREE.CylinderGeometry(1, 1, 1, 18);
  const uCylHi = new THREE.CylinderGeometry(1, 1, 1, 28);
  const uSph   = new THREE.SphereGeometry(1, 10, 8);

  const B = {
    blue:      new Batcher(uBox,   matBlueSteel,  { castShadow: true, receiveShadow: true }),
    dark:      new Batcher(uBox,   matDarkSteel,  { castShadow: true, receiveShadow: true }),
    concrete:  new Batcher(uBox,   matConcrete,   { castShadow: true, receiveShadow: true }),
    yellow:    new Batcher(uBox,   matYellow,     { castShadow: false, receiveShadow: true }),
    grate:     new Batcher(uPlane, matGrating,    { castShadow: false, receiveShadow: true }),
    cClad:     new Batcher(uCylHi, matCladding,   { castShadow: true, receiveShadow: true }),
    cPipe:     new Batcher(uCyl,   matPipeSilver, { castShadow: true, receiveShadow: true }),
    cInsul:    new Batcher(uCyl,   matPipeInsul,  { castShadow: false, receiveShadow: true }),
    cBlue:     new Batcher(uCyl,   matBlueSteel,  { castShadow: true, receiveShadow: true }),
    cDark:     new Batcher(uCyl,   matDarkSteel,  { castShadow: true, receiveShadow: true }),
    cWarm:     new Batcher(uCyl,   matCopperBand, { castShadow: true, receiveShadow: true }),
    cWhite:    new Batcher(uCylHi, matWhiteTank,  { castShadow: true, receiveShadow: true }),
    cRed:      new Batcher(uCyl,   matRedPaint,   { castShadow: false, receiveShadow: true }),
    cTeal:     new Batcher(uCyl,   matTealMotor,  { castShadow: false, receiveShadow: true }),
    // Tiny pinpoint optical bulbs + recessed firebox embers (ZERO oversized glowstone bricks!)
    pinWhite:  new Batcher(uSph,   matPinWhite),
    pinCyan:   new Batcher(uSph,   matPinCyan),
    pinAmber:  new Batcher(uSph,   matPinAmber),
    pinRed:    new Batcher(uSph,   matPinRed),
    emberBox:  new Batcher(uBox,   matPinAmber),
    windowC:   new Batcher(uBox,   new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 2.3, 3.0), toneMapped: false })),
    windowA:   new Batcher(uBox,   new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.35, 0.40), toneMapped: false }))
  };

  const beacons = [];
  const flares = [];
  const fluePlumes = [];
  const steamAnchors = [];
  const fanRotors = [];
  const siloHighlights = [];

  /** Tiny architectural hooded halogen sconce fixture -> delicate crystalline 6-point DSLR glint! */
  function addFixture(x, y, z, kind = "white", bulbR = 0.105) {
    const r = bulbR * 0.84;
    // Small dark protective lamp hood right above the bulb
    B.dark.add(x, y + r * 0.98, z, r * 2.9, r * 0.9, r * 2.2);
    if (kind === "amber") B.pinAmber.add(x, y, z, r, r * 0.85, r);
    else if (kind === "cyan") B.pinCyan.add(x, y, z, r, r * 0.85, r);
    else B.pinWhite.add(x, y, z, r, r * 0.85, r);
  }

  function addBeacon(x, y, z, phase = 0, radius = 0.15) {
    const r = Math.min(radius, 0.24);
    const mat = matPinRed.clone();
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
    bulb.position.set(x, y, z);
    scene.add(bulb);
    beacons.push({ bulb, mat, phase });
  }

  // Shared 3-crossed volumetric plane geometry for organic GLSL turbulent gas-flare flames!
  const flareQuadGeo = new THREE.PlaneGeometry(3.4, 7.2);
  function addFlareFlame(x, y, z, phase = 0) {
    // Perforated industrial flare-tip windshield shroud & igniter manifold ring
    B.cDark.add(x, y - 0.18, z, 0.86, 1.35, 0.86);
    B.cPipe.add(x, y + 0.36, z, 0.96, 0.16, 0.96);
    const mat = createFlareFlameMaterial(phase);
    const group = new THREE.Group();
    group.position.set(x, y + 3.85, z);
    for (let k = 0; k < 3; k++) {
      const p = new THREE.Mesh(flareQuadGeo, mat);
      p.rotation.y = (k * Math.PI) / 3;
      group.add(p);
    }
    scene.add(group);
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(8.2, 4.8, 1.4), toneMapped: false })
    );
    core.position.set(x, y + 0.65, z);
    scene.add(core);
    flares.push({ group, mat, core, phase });
    steamAnchors.push(new THREE.Vector3(x + 0.6, y + 6.2, z));
  }

  /** Helper: Add a perforated alpha-tested steel grating deck panel lying horizontal at Y */
  function addGratePanel(x, y, z, w, d) {
    B.grate.add(x, y, z, w, d, 1, -Math.PI / 2, 0, 0);
  }

  /* ==========================================================
   * 4. Mechanical Hero Assemblies (Architectural Realism!)
   * ========================================================== */

  /** Multi-Story External Switchback Zigzag Industrial Steel Stair Tower (Photo 2 iconic detail!) */
  function addSwitchbackStairTower(x, z, levels, levelH = 4.2) {
    const w = 3.2, d = 4.6;
    const totalH = levels * levelH;
    const x0 = x - w / 2, z0 = z - d / 2;

    // 4 Corner H-columns
    for (const cx of [x0, x0 + w]) {
      for (const cz of [z0, z0 + d]) {
        B.blue.add(cx, totalH / 2, cz, 0.24, totalH, 0.24);
      }
    }
    for (let lv = 0; lv < levels; lv++) {
      const y1 = lv * levelH;
      const yMid = y1 + levelH * 0.5;
      const y2 = (lv + 1) * levelH;
      // Intermediate & top grating landings
      addGratePanel(x, yMid, z0 + 0.65, w - 0.1, 1.3);
      addGratePanel(x, y2, z0 + d - 0.65, w - 0.1, 1.3);
      // Perimeter blue steel landing beams
      B.blue.add(x, y2, z0, w, 0.20, 0.20);
      B.blue.add(x, y2, z0 + d, w, 0.20, 0.20);
      B.blue.add(x0, y2, z, 0.20, 0.20, d);
      B.blue.add(x0 + w, y2, z, 0.20, 0.20, d);
      // Two switchback diagonal stair stringers + stepped metal treads + safety-yellow rails!
      addStrut(B.dark, x - 0.72, y1, z0 + d - 1.1, x - 0.72, yMid, z0 + 1.1, 0.20);
      addStrut(B.yellow, x - 0.12, y1 + 0.9, z0 + d - 1.1, x - 0.12, yMid + 0.9, z0 + 1.1, 0.055);
      addStrut(B.dark, x + 0.72, yMid, z0 + 1.1, x + 0.72, y2, z0 + d - 1.1, 0.20);
      addStrut(B.yellow, x + 0.12, yMid + 0.9, z0 + 1.1, x + 0.12, y2 + 0.9, z0 + d - 1.1, 0.055);
      for (let st = 1; st <= 5; st++) {
        const ft = st / 6;
        B.dark.add(x - 0.72, y1 + ft * (levelH * 0.5), z0 + d - 1.1 - ft * (d - 2.2), 1.05, 0.06, 0.28);
        B.dark.add(x + 0.72, yMid + ft * (levelH * 0.5), z0 + 1.1 + ft * (d - 2.2), 1.05, 0.06, 0.28);
      }
      // Yellow landing guardrails (top + mid + 4 vertical corner stanchion posts -> ZERO floating rails!)
      B.yellow.add(x, y2 + 0.92, z0 + d, w, 0.065, 0.065);
      B.yellow.add(x, y2 + 0.48, z0 + d, w, 0.045, 0.045);
      B.yellow.add(x, yMid + 0.92, z0, w, 0.065, 0.065);
      B.yellow.add(x, yMid + 0.48, z0, w, 0.045, 0.045);
      B.yellow.add(x0, y2 + 0.92, z, 0.065, 0.065, d);
      B.yellow.add(x0 + w, y2 + 0.92, z, 0.065, 0.065, d);
      for (const cx of [x0, x0 + w]) {
        for (const cz of [z0, z0 + d]) {
          B.yellow.add(cx, y2 + 0.46, cz, 0.06, 0.94, 0.06);
        }
      }
      if (lv % 2 === 1) addFixture(x, y2 - 0.18, z0 + d + 0.22, "white", 0.12);
    }
  }

  /** Horizontal Pressurized Reflux / Steam Surge Drum on Steel Saddles (Rich Mechanical Cathedral Guts!) */
  function addHorizontalDrum(x, y, z, r = 1.05, len = 8.4, alignX = true) {
    const rx = alignX ? 0 : Math.PI / 2;
    const rz = alignX ? Math.PI / 2 : 0;
    B.cClad.add(x, y, z, r, len, r, rx, 0, rz);
    for (const end of [-len / 2, len / 2]) {
      const ex = alignX ? x + end : x, ez = alignX ? z : z + end;
      B.cDark.add(ex, y, ez, r * 1.14, 0.28, r * 1.14, rx, 0, rz);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 0.98, 16, 10), matCladding);
      dome.scale.set(alignX ? 0.55 : 1, 1, alignX ? 1 : 0.55);
      dome.position.set(ex, y, ez);
      scene.add(dome);
    }
    // Twin heavy dark steel saddle cradles firmly anchoring drum down onto the structural deck girder!
    for (const sOff of [-len * 0.30, len * 0.30]) {
      B.dark.add(alignX ? x + sOff : x, y - r * 0.92, alignX ? z : z + sOff, alignX ? 0.48 : r * 1.82, r * 1.48, alignX ? r * 1.82 : 0.48);
    }
    // Top relief valve stack & crimson handwheel
    B.cPipe.add(x, y + r + 0.75, z, 0.20, 1.5, 0.20);
    B.cRed.add(x, y + r + 1.55, z, 0.32, 0.11, 0.32);
  }

  /** Ground-Level Industrial Centrifugal Pump Skid Row (Motors + Volutes + Vertical Pipe Risers + Red Valves) */
  function addPumpSkidRow(x, z, count = 4, alignX = true) {
    for (let i = 0; i < count; i++) {
      const px = alignX ? x + (i - (count - 1) / 2) * 3.1 : x;
      const pz = alignX ? z : z + (i - (count - 1) / 2) * 3.1;
      // Concrete inertia plinth + dark steel skid plate
      B.concrete.add(px, 0.28, pz, alignX ? 2.1 : 3.2, 0.56, alignX ? 3.2 : 2.1);
      // Horizontal electric induction motor housing (Prussian blue-grey) + rear cooling shroud
      B.cBlue.add(alignX ? px : px - 0.55, 1.05, alignX ? pz - 0.55 : pz, 0.48, 1.35, 0.48, alignX ? Math.PI / 2 : 0, 0, alignX ? 0 : Math.PI / 2);
      // Cast-iron centrifugal pump volute + flanged vertical discharge riser climbing up into pipe deck!
      B.cDark.add(alignX ? px : px + 0.55, 1.02, alignX ? pz + 0.55 : pz, 0.56, 0.52, 0.56, alignX ? Math.PI / 2 : 0, 0, alignX ? 0 : Math.PI / 2);
      B.cPipe.add(alignX ? px : px + 0.55, 3.85, alignX ? pz + 0.55 : pz, 0.19, 5.6, 0.19);
      B.cDark.add(alignX ? px : px + 0.55, 2.35, alignX ? pz + 0.55 : pz, 0.30, 0.14, 0.30);
      B.cRed.add(alignX ? px : px + 0.55, 2.35, alignX ? pz + 0.88 : pz + 0.33, 0.28, 0.10, 0.28, Math.PI / 2, 0, 0);
    }
  }

  /** High-Altitude Warren-Truss Inter-Zone Steel Sky-Bridge Walkway Spanning Over the Boulevard! */
  function addSkyBridge(z, y = 18.8, x1 = -15.5, x2 = 15.5) {
    const len = x2 - x1;
    const cx = (x1 + x2) / 2;
    const w = 2.6, h = 2.6;
    // Lower & upper longitudinal Prussian-blue chords
    for (const s of [-1, 1]) {
      const bz = z + s * (w / 2);
      B.blue.add(cx, y, bz, len, 0.26, 0.24);
      B.blue.add(cx, y + h, bz, len, 0.22, 0.22);
      // Safety-yellow double handrails inside truss
      B.yellow.add(cx, y + 1.05, z + s * (w / 2 - 0.12), len, 0.06, 0.06);
      B.yellow.add(cx, y + 0.55, z + s * (w / 2 - 0.12), len, 0.04, 0.04);
    }
    // Perforated expanded-metal grating walkway floor
    addGratePanel(cx, y + 0.14, z, len, w - 0.16);
    // Overhead cable tray / auxiliary silver process pipe + crisp recessed architectural underside soffit strip!
    B.cPipe.add(cx, y - 0.42, z - 0.55, 0.20, len, 0.20, 0, 0, Math.PI / 2);
    B.cInsul.add(cx, y - 0.42, z + 0.55, 0.16, len, 0.16, 0, 0, Math.PI / 2);
    B.windowC.add(cx, y - 0.18, z, len * 0.48, 0.07, 0.12);
    // Warren diagonal web struts + top portal cross-braces + downward hooded walkway lamps
    const bays = Math.max(6, Math.round(len / 3.4));
    const step = len / bays;
    for (let i = 0; i <= bays; i++) {
      const px = x1 + i * step;
      B.blue.add(px, y, z, 0.20, 0.20, w);
      B.blue.add(px, y + h, z, 0.18, 0.18, w);
      B.blue.add(px, y + h / 2, z - w / 2, 0.18, h, 0.18);
      B.blue.add(px, y + h / 2, z + w / 2, 0.18, h, 0.18);
      if (i < bays) {
        const nx = px + step;
        const upFirst = i % 2 === 0;
        for (const s of [-1, 1]) {
          const bz = z + s * (w / 2);
          addStrut(B.blue, px, upFirst ? y : y + h, bz, nx, upFirst ? y + h : y, bz, 0.11);
        }
      }
      if (i > 0 && i < bays && i % 2 === 0) {
        addFixture(px, y + h - 0.24, z, "white", 0.115);
      }
    }
  }

  /** High-Altitude Inter-Column Maintenance Steel Catwalk Bridge Connecting Neighboring Fractionators (Photo-1/2 Detail!) */
  function addTowerCatwalk(x1, z1, x2, z2, y) {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    if (len < 3) return;
    const ang = Math.atan2(dx, dz), w = 1.45;
    const nx = Math.cos(ang), nz = -Math.sin(ang);
    const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
    // Longitudinal twin Prussian-blue deck stringers + champagne-brass safety handrails
    for (const s of [-1, 1]) {
      const ox = nx * s * (w / 2), oz = nz * s * (w / 2);
      B.blue.add(mx + ox, y, mz + oz, 0.18, 0.24, len, 0, ang, 0);
      B.yellow.add(mx + ox, y + 1.02, mz + oz, 0.045, 0.045, len, 0, ang, 0);
      B.yellow.add(mx + ox, y + 0.54, mz + oz, 0.036, 0.036, len, 0, ang, 0);
    }
    B.dark.add(mx, y + 0.08, mz, w - 0.14, 0.08, len, 0, ang, 0);
    // Stanchion posts, under-slung silver transfer pipe & overhead hooded worklights!
    const segs = Math.max(3, Math.round(len / 2.6));
    for (let i = 0; i <= segs; i++) {
      const u = i / segs, px = x1 + dx * u, pz = z1 + dz * u;
      for (const s of [-1, 1]) {
        B.yellow.add(px + nx * s * (w / 2), y + 0.56, pz + nz * s * (w / 2), 0.04, 1.0, 0.04);
      }
      if (i > 0 && i < segs && i % 2 === 0) addFixture(px, y + 1.15, pz, "white", 0.095);
    }
    B.cPipe.add(mx, y - 0.36, mz, 0.16, len, 0.16, Math.PI / 2, ang, 0);
  }

  /** Open Prussian-Blue Structural Steel Cathedral Bay with Gusset Collars, X-Bracing & Perforated Grating */
  function addSteelCathedral(x, z, w, d, levels, levelH = 4.2, withAmber = false) {
    const colsX = Math.max(2, Math.round(w / 5.2) + 1);
    const colsZ = Math.max(2, Math.round(d / 5.2) + 1);
    const totalH = levels * levelH;
    const x0 = x - w / 2, z0 = z - d / 2;

    // Concrete foundation plinths + Vertical Prussian-blue H-columns with splice plates!
    for (let ix = 0; ix < colsX; ix++) {
      const cx = x0 + (ix / (colsX - 1)) * w;
      for (let iz = 0; iz < colsZ; iz++) {
        const cz = z0 + (iz / (colsZ - 1)) * d;
        B.concrete.add(cx, 0.35, cz, 0.85, 0.70, 0.85);
        B.blue.add(cx, totalH / 2 + 0.3, cz, 0.34, totalH, 0.34);
      }
    }

    // Perimeter diagonal X-bracing
    for (let lv = 0; lv < levels; lv++) {
      const yLo = lv * levelH + 0.24, yHi = (lv + 1) * levelH - 0.18;
      for (let ix = 0; ix < colsX - 1; ix++) {
        if ((ix + lv) % 2 !== 0) continue;
        const ax = x0 + (ix / (colsX - 1)) * w, bx = x0 + ((ix + 1) / (colsX - 1)) * w;
        addStrut(B.blue, ax, yLo, z0, bx, yHi, z0, 0.12);
        addStrut(B.blue, bx, yLo, z0, ax, yHi, z0, 0.12);
        addStrut(B.blue, ax, yLo, z0 + d, bx, yHi, z0 + d, 0.12);
        addStrut(B.blue, bx, yLo, z0 + d, ax, yHi, z0 + d, 0.12);
      }
      for (let iz = 0; iz < colsZ - 1; iz++) {
        if ((iz + lv) % 2 !== 0) continue;
        const az = z0 + (iz / (colsZ - 1)) * d, bz = z0 + ((iz + 1) / (colsZ - 1)) * d;
        addStrut(B.blue, x0, yLo, az, x0, yHi, bz, 0.12);
        addStrut(B.blue, x0, yLo, bz, x0, yHi, az, 0.12);
        addStrut(B.blue, x0 + w, yLo, az, x0 + w, yHi, bz, 0.12);
        addStrut(B.blue, x0 + w, yLo, bz, x0 + w, yHi, az, 0.12);
      }
    }

    // Horizontal girders + perforated grating perimeter catwalks + safety-yellow double rails + hooded sconces!
    for (let lv = 1; lv <= levels; lv++) {
      const y = lv * levelH;
      for (let iz = 0; iz < colsZ; iz++) {
        B.blue.add(x, y, z0 + (iz / (colsZ - 1)) * d, w + 0.34, 0.30, 0.24);
      }
      for (let ix = 0; ix < colsX; ix++) {
        B.blue.add(x0 + (ix / (colsX - 1)) * w, y, z, 0.24, 0.30, d + 0.34);
      }
      // Perforated expanded-metal grating walkways around perimeter!
      const walk = 1.25;
      addGratePanel(x, y + 0.16, z0 + walk / 2, w - 0.1, walk);
      addGratePanel(x, y + 0.16, z0 + d - walk / 2, w - 0.1, walk);
      addGratePanel(x0 + walk / 2, y + 0.16, z, walk, d - walk * 2);
      addGratePanel(x0 + w - walk / 2, y + 0.16, z, walk, d - walk * 2);

      // Ultra-fine safety-yellow top rail + mid rail + toe-board + dense architectural picket stanchions!
      B.yellow.add(x, y + 1.00, z0, w, 0.052, 0.052);
      B.yellow.add(x, y + 0.54, z0, w, 0.034, 0.034);
      B.yellow.add(x, y + 0.20, z0, w, 0.11, 0.032);
      B.yellow.add(x, y + 1.00, z0 + d, w, 0.052, 0.052);
      B.yellow.add(x, y + 0.54, z0 + d, w, 0.034, 0.034);
      B.yellow.add(x, y + 0.20, z0 + d, w, 0.11, 0.032);
      B.yellow.add(x0, y + 1.00, z, 0.052, 0.052, d);
      B.yellow.add(x0, y + 0.54, z, 0.034, 0.034, d);
      B.yellow.add(x0 + w, y + 1.00, z, 0.052, 0.052, d);
      B.yellow.add(x0 + w, y + 0.54, z, 0.034, 0.034, d);

      // Dense fine vertical handrail pickets every ~1.8m around ALL 4 sides (Photo-2 architectural delicacy!)
      const pX = Math.max(4, Math.round(w / 1.8));
      for (let i = 0; i <= pX; i++) {
        const px = x0 + (i / pX) * w;
        B.yellow.add(px, y + 0.54, z0, 0.038, 0.94, 0.038);
        B.yellow.add(px, y + 0.54, z0 + d, 0.038, 0.94, 0.038);
      }
      const pZ = Math.max(4, Math.round(d / 1.8));
      for (let i = 1; i < pZ; i++) {
        const pz = z0 + (i / pZ) * d;
        B.yellow.add(x0, y + 0.54, pz, 0.038, 0.94, 0.038);
        B.yellow.add(x0 + w, y + 0.54, pz, 0.038, 0.94, 0.038);
      }

      for (let ix = 0; ix < colsX; ix++) {
        const cx = x0 + (ix / (colsX - 1)) * w;
        // Bolted structural gusset cap plates at column-girder joints
        B.dark.add(cx, y + 0.17, z0, 0.52, 0.06, 0.52);
        B.dark.add(cx, y + 0.17, z0 + d, 0.52, 0.06, 0.52);
        if ((ix + lv) % 2 === 0) {
          addFixture(cx, y - 0.22, z0 + d + 0.22, withAmber && lv <= 2 ? "amber" : "white", 0.11);
        } else {
          addFixture(cx, y - 0.22, z0 - 0.22, "cyan", 0.10);
        }
      }
      for (let iz = 0; iz < colsZ; iz++) {
        const cz = z0 + (iz / (colsZ - 1)) * d;
        if ((iz + lv) % 2 === 0) {
          addFixture(x0 - 0.22, y - 0.22, cz, "white", 0.105);
          addFixture(x0 + w + 0.22, y - 0.22, cz, "white", 0.105);
        }
      }
    }
  }

  /** Photo-2 Signature Rooftop Fin-Fan Air-Cooler Bank (Open Cowlings + Visible Spinning 4-Blade Impellers!) */
  const openShroudGeo = new THREE.CylinderGeometry(1.24, 1.32, 0.56, 20, 1, true);
  const shroudRingGeo = new THREE.TorusGeometry(1.24, 0.055, 8, 22);
  function addAirCoolerDeck(x, y, z, bays = 5, alignZ = true) {
    const step = 3.6;
    for (let i = 0; i < bays; i++) {
      const bx = alignZ ? x : x + (i - (bays - 1) / 2) * step;
      const bz = alignZ ? z + (i - (bays - 1) / 2) * step : z;
      // Galvanized radiator fin plenum + dark recessed interior deck
      B.blue.add(bx, y + 0.52, bz, alignZ ? 4.4 : 3.2, 0.72, alignZ ? 3.2 : 4.4);
      B.dark.add(bx, y + 0.96, bz, alignZ ? 4.1 : 2.9, 0.16, alignZ ? 2.9 : 4.1);
      // Open-top cylindrical cowling shroud + rim collar so spinning brushed-silver fan blades gleam in view!
      const shroud = new THREE.Mesh(openShroudGeo, matTealMotor);
      shroud.position.set(bx, y + 1.34, bz);
      const rim = new THREE.Mesh(shroudRingGeo, matDarkSteel);
      rim.rotation.x = Math.PI / 2; rim.position.set(bx, y + 1.62, bz);
      scene.add(shroud, rim);
      // Central drive hub + spinning pitched 4-blade brushed-silver impeller!
      B.cDark.add(bx, y + 1.36, bz, 0.30, 0.58, 0.30);
      const rotor = new THREE.Group();
      rotor.position.set(bx, y + 1.54, bz);
      const bGeo = new THREE.BoxGeometry(2.24, 0.045, 0.24);
      const m1 = new THREE.Mesh(bGeo, matPipeSilver), m2 = new THREE.Mesh(bGeo, matPipeSilver);
      m1.rotation.x = 0.22; m2.rotation.y = Math.PI / 2; m2.rotation.z = 0.22;
      rotor.add(m1, m2);
      scene.add(rotor);
      fanRotors.push(rotor);
      // Side maintenance walkway grate + fine champagne-brass handrail along cooler bank
      B.yellow.add(alignZ ? bx + 2.35 : bx, y + 1.48, alignZ ? bz : bz + 2.35, alignZ ? 0.045 : 3.5, 0.045, alignZ ? 3.5 : 0.045);
      B.yellow.add(alignZ ? bx + 2.35 : bx, y + 1.05, alignZ ? bz : bz + 2.35, 0.038, 0.88, 0.038);
      if (i % 2 === 0) addFixture(alignZ ? bx + 2.35 : bx, y + 1.62, alignZ ? bz : bz + 2.35, "white", 0.10);
    }
  }

  /** Photo-2 Signature 90° Vertical Pipe Waterfall Cascade Dropping Off Elevated Pipe Rack to Floor! */
  function addPipeDropManifold(x, z, dropDirX = 1, count = 5, topY = 10.6) {
    for (let i = 0; i < count; i++) {
      const pz = z + (i - (count - 1) / 2) * 0.68;
      const r = i % 2 === 0 ? 0.17 : 0.13;
      const yStart = topY + (i % 2) * 2.55;
      const dropX = x + dropDirX * (2.6 + (i % 3) * 0.34);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, yStart, pz),
        new THREE.Vector3(dropX - dropDirX * 0.4, yStart, pz),
        new THREE.Vector3(dropX, yStart - 0.9, pz),
        new THREE.Vector3(dropX, 1.5, pz),
        new THREE.Vector3(dropX + dropDirX * 0.7, 0.95, pz),
        new THREE.Vector3(dropX + dropDirX * 3.8, 0.95, pz)
      ]);
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 22, r, 10, false), i % 3 === 0 ? matPipeInsul : matPipeSilver));
      // Bolted flange collars & crimson gate-valve handwheel at human chest height (y = 1.8m)!
      for (let fy = 2.6; fy < yStart - 1.2; fy += 2.6) {
        B.cDark.add(dropX, fy, pz, r * 1.62, 0.13, r * 1.62);
      }
      B.cRed.add(dropX + dropDirX * 0.28, 2.0, pz, 0.24, 0.08, 0.24, 0, 0, Math.PI / 2);
    }
    // Concrete pipe-sleeper beam & steel pipe-support bracket framing the vertical waterfall
    B.concrete.add(x + dropDirX * 4.4, 0.28, z, 3.2, 0.56, count * 0.78 + 0.6);
    B.blue.add(x + dropDirX * 2.6, topY * 0.5, z - count * 0.38, 0.18, topY, 0.18);
    B.blue.add(x + dropDirX * 2.6, topY * 0.5, z + count * 0.38, 0.18, topY, 0.18);
  }

  /** High-Mast Multi-Head Industrial Floodlight Tower + Service Ladder + Switchgear + Volumetric God-Ray Cone! */
  function addFloodlightMast(x, z, h = 28) {
    B.concrete.add(x, 0.45, z, 1.65, 0.9, 1.65);
    B.cDark.add(x, h / 2, z, 0.28, h, 0.28);
    // Base electrical control cabinet & vertical service ladder climbing mast!
    B.dark.add(x + 0.65, 1.55, z, 0.62, 1.35, 0.54);
    B.pinCyan.add(x + 0.98, 1.85, z, 0.045, 0.045, 0.045);
    B.yellow.add(x - 0.34, h * 0.48 + 0.8, z, 0.04, h * 0.88, 0.24);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 6, 20), matBlueSteel);
    ring.rotation.x = Math.PI / 2; ring.position.set(x, h, z);
    scene.add(ring);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      addFixture(x + Math.cos(a) * 0.95, h - 0.15, z + Math.sin(a) * 0.95, "white", 0.14);
    }
    // Delicate angled volumetric searchlight cone slicing downward through coastal sea-mist!
    const beam = new THREE.Mesh(volBeamGeo, matVolBeam);
    beam.position.set(x + (x < 0 ? 4.2 : -4.2), h * 0.48, z);
    beam.rotation.z = x < 0 ? 0.28 : -0.28;
    scene.add(beam);
    addBeacon(x, h + 1.1, z, x * 0.17, 0.16);
  }

  /** Crisp Brushed-Aluminum Architectural Unit Identification Signage Panel */
  function addUnitSign(x, y, z, w, h, rotY, code, subtitle, accentHex) {
    const tex = createUnitSignTexture(code, subtitle, accentHex);
    const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: true });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), [
      matDarkSteel, matDarkSteel, matDarkSteel, matDarkSteel, mat, mat
    ]);
    plate.position.set(x, y, z);
    plate.rotation.y = rotY;
    scene.add(plate);
  }

  /** LatheGeometry Stepped Welded Master Distillation Column with Flanged Piping, Grated Decks & Davit Crane */
  function addMasterColumn(x, z, rBase, height, tiers = 10, opts = {}) {
    const { hasBeacon = true, hasGooseneck = true, hasStairTower = false, angleOffset = 0 } = opts;
    const skirtH = 5.0;
    const transY = skirtH + (height - skirtH) * 0.52;
    const rTop = rBase * 0.78;

    // Octagonal concrete anchor foundation pad + flared steel skirt base
    B.cDark.add(x, 0.45, z, rBase * 1.38, 0.90, rBase * 1.38);
    // True smooth LatheGeometry stepped pressure vessel (skirt -> lower shell -> taper cone -> upper shell -> elliptical head!)
    const pts = [
      new THREE.Vector2(rBase * 1.24, 0.8),
      new THREE.Vector2(rBase * 1.12, skirtH),
      new THREE.Vector2(rBase,        skirtH + 0.4),
      new THREE.Vector2(rBase,        transY - 1.1),
      new THREE.Vector2(rTop,         transY + 1.1),
      new THREE.Vector2(rTop,         height - rTop * 0.45)
    ];
    for (let k = 1; k <= 8; k++) {
      const a = (k / 8) * (Math.PI / 2);
      pts.push(new THREE.Vector2(Math.cos(a) * rTop, height - rTop * 0.45 + Math.sin(a) * rTop * 0.82));
    }
    const vesselMesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), matCladding);
    vesselMesh.position.set(x, 0, z);
    vesselMesh.castShadow = true;
    vesselMesh.receiveShadow = true;
    scene.add(vesselMesh);

    // Circular grated maintenance decks + 8 blue knee braces + yellow double rails + stanchions + hooded pinpoint sconces!
    for (let i = 1; i <= tiers; i++) {
      const py = skirtH + 1.8 + ((height - skirtH - 4.2) * i) / tiers;
      const r = py < transY ? rBase : rTop;
      // Heavy welded circumferential stiffener collar
      B.cDark.add(x, py, z, r * 1.06, 0.22, r * 1.06);
      // Perforated annular steel grating maintenance ring
      const deckRing = new THREE.Mesh(new THREE.RingGeometry(r + 0.04, r + 1.65, 36), matGrating);
      deckRing.rotation.x = -Math.PI / 2;
      deckRing.position.set(x, py - 0.14, z);
      scene.add(deckRing);
      // Outer rim steel channel + double yellow rails
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r + 1.64, 0.09, 6, 36), matBlueSteel);
      rim.rotation.x = Math.PI / 2; rim.position.set(x, py - 0.16, z);
      scene.add(rim);
      const railTop = new THREE.Mesh(new THREE.TorusGeometry(r + 1.58, 0.05, 6, 36), matYellow);
      railTop.rotation.x = Math.PI / 2; railTop.position.set(x, py + 0.88, z);
      scene.add(railTop);
      const railMid = new THREE.Mesh(new THREE.TorusGeometry(r + 1.58, 0.032, 6, 36), matYellow);
      railMid.rotation.x = Math.PI / 2; railMid.position.set(x, py + 0.46, z);
      scene.add(railMid);

      // 8 knee-brace struts + 20 fine vertical yellow guardrail pickets!
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2 + angleOffset;
        addStrut(B.blue, x + Math.cos(a) * r, py - 1.4, z + Math.sin(a) * r, x + Math.cos(a) * (r + 1.58), py - 0.18, z + Math.sin(a) * (r + 1.58), 0.085);
      }
      for (let k = 0; k < 20; k++) {
        const a = (k / 20) * Math.PI * 2;
        B.yellow.add(x + Math.cos(a) * (r + 1.58), py + 0.36, z + Math.sin(a) * (r + 1.58), 0.038, 0.96, 0.038);
      }
      // Inter-deck angled steel stair flight connecting consecutive circular tiers!
      if (i < tiers) {
        const pyNext = skirtH + 1.8 + ((height - skirtH - 4.2) * (i + 1)) / tiers;
        const rN = pyNext < transY ? rBase : rTop;
        const a1 = angleOffset + i * 0.78, a2 = a1 + 0.62;
        addStrut(B.dark, x + Math.cos(a1) * (r + 1.25), py - 0.1, z + Math.sin(a1) * (r + 1.25), x + Math.cos(a2) * (rN + 1.25), pyNext - 0.1, z + Math.sin(a2) * (rN + 1.25), 0.16);
        addStrut(B.yellow, x + Math.cos(a1) * (r + 1.54), py + 0.85, z + Math.sin(a1) * (r + 1.54), x + Math.cos(a2) * (rN + 1.54), pyNext + 0.85, z + Math.sin(a2) * (rN + 1.54), 0.045);
      }

      // 6 Crisp hooded architectural worklights washing the platinum vessel shell!
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + i * 0.52;
        const lx = x + Math.cos(a) * (r + 1.52);
        const lz = z + Math.sin(a) * (r + 1.52);
        addFixture(lx, py + 0.90, lz, i % 3 === 0 && k % 3 === 0 ? "amber" : "white", 0.115);
      }

      // Bolted side inspection manway nozzle every 2nd tier + horizontal side-draw pipe spur on hero towers!
      if (i % 2 === 1) {
        const ma = angleOffset + 0.5 + i * 0.4;
        const nx = x + Math.cos(ma) * (r + 0.42), nz = z + Math.sin(ma) * (r + 0.42);
        B.cDark.add(nx, py + 1.25, nz, 0.46, 0.85, 0.46, Math.PI / 2, Math.atan2(Math.cos(ma), Math.sin(ma)), 0);
        B.cPipe.add(x + Math.cos(ma) * (r + 0.86), py + 1.25, z + Math.sin(ma) * (r + 0.86), 0.56, 0.14, 0.56, Math.PI / 2, Math.atan2(Math.cos(ma), Math.sin(ma)), 0);
        if (height >= 38 && i % 4 === 1) {
          const sa2 = ma + Math.PI * 0.65;
          const sx1 = x + Math.cos(sa2) * (r + 0.15), sz1 = z + Math.sin(sa2) * (r + 0.15);
          const sx2 = x + Math.cos(sa2) * (r + 1.95), sz2 = z + Math.sin(sa2) * (r + 1.95);
          addStrut(B.cPipe, sx1, py + 1.1, sz1, sx2, py + 1.1, sz2, 0.16);
          B.cDark.add(sx2, py + 1.1, sz2, 0.24, 0.24, 0.24);
          B.cPipe.add(sx2, py - 0.6, sz2, 0.14, 3.4, 0.14);
        }
      }
    }

    // Upper Crown Floodlight Halo Ring for Hero Fractionators (Photo-2 luminous silver dome rim!)
    if (height >= 38) {
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const cx = x + Math.cos(a) * (rTop + 1.32), cz = z + Math.sin(a) * (rTop + 1.32);
        addFixture(cx, height - 0.4, cz, k % 2 === 0 ? "white" : "cyan", 0.095);
      }
    }

    // 4 Insulated External Vertical Process Risers with Bolted Flange Collars every 5m!
    for (let p = 0; p < 4; p++) {
      const a = angleOffset + 1.9 + p * 0.28;
      const pr = rBase + 0.58;
      const px = x + Math.cos(a) * pr, pz = z + Math.sin(a) * pr;
      const pRad = 0.26 - p * 0.035;
      const pH = height * (0.86 - p * 0.06);
      (p % 2 === 0 ? B.cPipe : B.cInsul).add(px, pH / 2 + 2.5, pz, pRad, pH, pRad);
      for (let fy = 7; fy < pH + 1; fy += 5.2) {
        B.cDark.add(px, fy, pz, pRad * 1.48, 0.16, pRad * 1.48); // Bolted pipe flange collar!
      }
    }

    // Dramatic Flanged Overhead Vapor Gooseneck Duct with Tangent-Aligned Bolted Expansion Collars!
    if (hasGooseneck) {
      const gx = Math.cos(angleOffset + Math.PI), gz = Math.sin(angleOffset + Math.PI);
      const ptsC = [
        new THREE.Vector3(x, height + rTop * 0.35, z),
        new THREE.Vector3(x, height + rTop + 3.2, z),
        new THREE.Vector3(x + gx * (rBase + 2.4), height + rTop + 2.8, z + gz * (rBase + 2.4)),
        new THREE.Vector3(x + gx * (rBase + 2.6), height * 0.65, z + gz * (rBase + 2.6)),
        new THREE.Vector3(x + gx * (rBase + 2.6), 5.2, z + gz * (rBase + 2.6))
      ];
      const gCurve = new THREE.CatmullRomCurve3(ptsC);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(gCurve, 32, 0.50, 14, false), matPipeSilver);
      tube.castShadow = true;
      scene.add(tube);
      // Tangent-aligned bolted flange rings around the upper bend + vertical downcomer leg!
      for (const u of [0.10, 0.22, 0.36, 0.50, 0.64, 0.78, 0.90]) {
        const pt = gCurve.getPointAt(u), tan = gCurve.getTangentAt(u).normalize();
        _qt.setFromUnitVectors(_up, tan);
        _sc.set(0.70, 0.19, 0.70);
        B.cDark.addMatrix(new THREE.Matrix4().compose(pt, _qt, _sc));
      }
    }

    // Attached Full-Height External Zigzag Switchback Steel Stair Tower + Caged Service Ladder + Thermosyphon Reboiler!
    if (hasStairTower) {
      const sa = angleOffset + 0.15;
      addSwitchbackStairTower(x + Math.cos(sa) * (rBase + 3.1), z + Math.sin(sa) * (rBase + 3.1), Math.max(4, Math.floor((height - 6) / 4.2)), 4.2);
      // Side thermosyphon reboiler vessel plumbed directly into the lower tower skirt!
      const ra = angleOffset + 2.45;
      const rbx = x + Math.cos(ra) * (rBase + 2.4), rbz = z + Math.sin(ra) * (rBase + 2.4);
      B.cClad.add(rbx, 5.2, rbz, 0.88, 7.6, 0.88);
      B.cDark.add(rbx, 9.1, rbz, 1.02, 0.22, 1.02);
      B.cDark.add(rbx, 1.4, rbz, 1.02, 0.22, 1.02);
      addStrut(B.cPipe, rbx, 8.6, rbz, x + Math.cos(ra) * rBase, 9.4, z + Math.sin(ra) * rBase, 0.24);
      addStrut(B.cPipe, rbx, 2.2, rbz, x + Math.cos(ra) * rBase, 2.6, z + Math.sin(ra) * rBase, 0.24);
    }
    // Full-height caged vertical inspection ladder hugging opposite side of tower shaft!
    {
      const la = angleOffset - 1.15;
      const lx = x + Math.cos(la) * (rBase + 0.42), lz = z + Math.sin(la) * (rBase + 0.42);
      B.yellow.add(lx, height * 0.48 + 1.5, lz, 0.055, height * 0.88, 0.34, 0, -la, 0);
      for (let cy = 6; cy < height - 3; cy += 2.2) {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 5, 10), matYellow);
        hoop.rotation.x = Math.PI / 2;
        hoop.position.set(x + Math.cos(la) * (rBase + 0.68), cy, z + Math.sin(la) * (rBase + 0.68));
        scene.add(hoop);
      }
    }

    if (hasBeacon) {
      // Lightning mast + crisp ruby aviation beacon + authentic yellow top davit maintenance jib crane!
      B.cDark.add(x, height + rTop + 2.1, z, 0.08, 4.2, 0.08);
      addBeacon(x, height + rTop + 4.3, z, x * 0.14 + z * 0.11, 0.20);
      const da = angleOffset + 0.7;
      const dx = Math.cos(da), dz = Math.sin(da);
      B.yellow.add(x + dx * (rTop * 0.68), height + rTop + 1.0, z + dz * (rTop * 0.68), 0.16, 2.5, 0.16);
      B.yellow.add(x + dx * (rTop * 1.45), height + rTop + 2.15, z + dz * (rTop * 1.45), 0.14, 0.14, rTop * 1.75, 0, Math.atan2(dx, dz), 0);
      addStrut(B.yellow, x + dx * (rTop * 0.68), height + rTop + 0.6, z + dz * (rTop * 0.68), x + dx * (rTop * 1.65), height + rTop + 2.1, z + dz * (rTop * 1.65), 0.09);
    }
  }

  /** Concrete-Saddled Stacked Shell-and-Tube Heat Exchanger Train with Bolted Bonnets & Valve Trees */
  function addHeatExchangerTrain(x, z, count = 4, stacked = 2, alignZ = true) {
    for (let i = 0; i < count; i++) {
      const px = alignZ ? x + i * 3.4 : x;
      const pz = alignZ ? z : z + i * 3.4;
      // Twin concrete pier pedestals under every shell
      for (const off of [-2.8, 2.8]) {
        B.concrete.add(alignZ ? px : px + off, 0.75, alignZ ? pz + off : pz, alignZ ? 1.8 : 0.75, 1.5, alignZ ? 0.75 : 1.8);
      }
      for (let lv = 0; lv < stacked; lv++) {
        const py = 2.35 + lv * 2.85;
        const rx = alignZ ? Math.PI / 2 : 0;
        const rz = alignZ ? 0 : Math.PI / 2;
        // Main riveted stainless shell
        B.cClad.add(px, py, pz, 0.92, 8.8, 0.92, rx, 0, rz);
        // Heavy bolted end flange collars + hemispherical end bonnets!
        for (const end of [-4.4, 4.4]) {
          const ex = alignZ ? px : px + end, ez = alignZ ? pz + end : pz;
          B.cDark.add(ex, py, ez, 1.12, 0.34, 1.12, rx, 0, rz);
          B.cPipe.add(alignZ ? px : px + end * 1.07, py, alignZ ? pz + end * 1.07 : pz, 0.88, 0.55, 0.88, rx, 0, rz);
        }
        // Inter-shell saddle braces & crimson isolation valve wheel on top
        if (lv === stacked - 1) {
          B.cPipe.add(px, py + 1.3, pz, 0.22, 1.4, 0.22);
          B.cRed.add(px, py + 2.05, pz, 0.34, 0.12, 0.34);
        }
      }
      if (i % 2 === 0) addFixture(px, 2.5 + stacked * 2.85, pz + (alignZ ? 3.8 : 0), "white", 0.11);
    }
  }

  /** Elevated Multi-Tier Dense Pipe Corridor (10 varied conduits/tier + bolted flanges + perforated catwalk!) */
  function addPipeCorridor(x1, z1, x2, z2, levels = 3, baseH = 7.4, width = 5.6, pipesPerTier = 10) {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const bays = Math.max(2, Math.round(len / 8.0));
    const nx = Math.cos(angle), nz = -Math.sin(angle);
    const isEW = Math.abs(dx) > Math.abs(dz);

    for (let i = 0; i <= bays; i++) {
      const t = i / bays;
      const px = x1 + dx * t, pz = z1 + dz * t;
      const topH = baseH + (levels - 1) * 2.55 + 1.25;

      const inMainRoad = isEW && Math.abs(px) < 7.6;
      const inCrossRoad = !isEW && (Math.abs(pz) < 4.8 || Math.abs(pz + 46) < 4.8 || Math.abs(pz - 42) < 4.8 || Math.abs(pz - 84) < 4.8);
      if (!inMainRoad && !inCrossRoad) {
        for (const s of [-1, 1]) {
          const lx = px + nx * s * (width / 2), lz = pz + nz * s * (width / 2);
          // Stepped industrial concrete pedestal boot + heavy Prussian-blue portal column + 45° steel knee-brace gusset!
          B.concrete.add(lx, 0.22, lz, 1.06, 0.44, 1.06);
          B.concrete.add(lx, 0.72, lz, 0.76, 0.64, 0.76);
          B.blue.add(lx, topH / 2 + 0.3, lz, 0.38, topH, 0.38, 0, angle, 0);
          if (i % 2 === 0) {
            const ix = px + nx * s * (width / 2 - 1.45), iz = pz + nz * s * (width / 2 - 1.45);
            addStrut(B.blue, lx, baseH - 1.55, lz, ix, baseH - 0.12, iz, 0.12);
          }
        }
      }
      for (let lv = 0; lv < levels; lv++) {
        const y = baseH + lv * 2.55;
        B.blue.add(px, y, pz, width + 0.65, 0.32, 0.30, 0, angle, 0);
        // Periodic bolted flange collar clusters across the pipe rack!
        if (i > 0 && i < bays && i % 2 === 0) {
          B.dark.add(px, y + 0.34, pz, width * 0.84, 0.14, 0.22, 0, angle, 0);
        }
      }
      if (i < bays && levels >= 2) {
        const t2 = (i + 1) / bays;
        const px2 = x1 + dx * t2, pz2 = z1 + dz * t2;
        addStrut(B.blue, px - nx * (width / 2), baseH, pz - nz * (width / 2), px2 - nx * (width / 2), baseH + 2.55, pz2 - nz * (width / 2), 0.12);
        addStrut(B.blue, px + nx * (width / 2), baseH, pz + nz * (width / 2), px2 + nx * (width / 2), baseH + 2.55, pz2 + nz * (width / 2), 0.12);
      }
      // Crisp tiny hooded halogen fixture underneath every 2nd portal bent (NO giant white neon bricks!)
      if (i % 2 === 1) {
        addFixture(px, baseH - 0.32, pz, "white", 0.13);
      }
    }

    for (let lv = 0; lv < levels; lv++) {
      const y = baseH + lv * 2.55;
      B.blue.add(cx - nx * (width / 2), y, cz - nz * (width / 2), 0.24, 0.32, len, 0, angle, 0);
      B.blue.add(cx + nx * (width / 2), y, cz + nz * (width / 2), 0.24, 0.32, len, 0, angle, 0);
      // Ultra-fine hairline champagne-brass double handrails + dense vertical guardrail pickets!
      B.yellow.add(cx - nx * (width / 2), y + 0.92, cz - nz * (width / 2), 0.036, 0.036, len, 0, angle, 0);
      B.yellow.add(cx - nx * (width / 2), y + 0.48, cz - nz * (width / 2), 0.024, 0.024, len, 0, angle, 0);
      B.yellow.add(cx + nx * (width / 2), y + 0.92, cz + nz * (width / 2), 0.036, 0.036, len, 0, angle, 0);
      B.yellow.add(cx + nx * (width / 2), y + 0.48, cz + nz * (width / 2), 0.024, 0.024, len, 0, angle, 0);
      const pickets = Math.max(4, Math.round(len / 2.4));
      for (let pk = 0; pk <= pickets; pk++) {
        const t = pk / pickets;
        const px = x1 + dx * t, pz = z1 + dz * t;
        B.yellow.add(px - nx * (width / 2), y + 0.47, pz - nz * (width / 2), 0.028, 0.88, 0.028);
        B.yellow.add(px + nx * (width / 2), y + 0.47, pz + nz * (width / 2), 0.028, 0.88, 0.028);
      }

      for (let p = 0; p < pipesPerTier; p++) {
        const off = -width * 0.44 + (p / Math.max(1, pipesPerTier - 1)) * (width * 0.88);
        // Ultra-fine fractal conduit bundle (16 slim pipes -> Swiss-watch industrial filigree!)
        const rPipe = p % 5 === 0 ? 0.19 : p % 3 === 0 ? 0.14 : p % 2 === 0 ? 0.105 : 0.082;
        const batch = p % 3 === 1 ? B.cInsul : p % 5 === 0 ? B.cDark : p % 7 === 0 ? B.cWarm : B.cPipe;
        batch.add(cx + nx * off, y + 0.24 + rPipe, cz + nz * off, rPipe, len, rPipe, Math.PI / 2, angle, 0);
      }
    }
  }

  /** Photo-4 Signature Thermal Cracking Furnace Bay (Refractory Box + Sloped Hood + Cage Ladder + Copper Stack!) */
  function addCrackingFurnace(fx, fz) {
    // Concrete piers + Heavy refractory radiant furnace firebox
    B.concrete.add(fx, 0.45, fz, 4.6, 0.9, 6.6);
    B.dark.add(fx, 5.1, fz, 4.3, 8.6, 6.2);
    // Exterior vertical buckstay steel ribs + Front Fuel-Gas Burner Manifold Tree & Red Shutoff Valves!
    for (const bx of [-1.6, 0, 1.6]) {
      B.blue.add(fx + bx, 5.1, fz + 3.16, 0.18, 8.6, 0.16);
      B.blue.add(fx + bx, 5.1, fz - 3.16, 0.18, 8.6, 0.16);
      // Vertical fuel-gas burner drop pipe + crimson shutoff valve along front face!
      B.cPipe.add(fx + bx * 0.72, 2.3, fz + 3.46, 0.10, 3.2, 0.10);
      B.cRed.add(fx + bx * 0.72, 2.1, fz + 3.66, 0.20, 0.07, 0.20, Math.PI / 2, 0, 0);
    }
    B.cPipe.add(fx, 3.85, fz + 3.46, 0.14, 3.6, 0.14, 0, 0, Math.PI / 2); // Fuel header manifold!
    // Finned upper convection box header housing
    B.dark.add(fx, 9.6, fz, 3.8, 1.4, 5.4);
    B.blue.add(fx, 10.35, fz, 4.1, 0.20, 5.7);
    // Recessed glowing ember-amber burner inspection slits
    for (let s = 0; s < 3; s++) {
      B.emberBox.add(fx, 2.5 + s * 1.15, fz + 3.14, 1.9, 0.16, 0.08);
      B.emberBox.add(fx, 2.5 + s * 1.15, fz - 3.14, 1.6, 0.14, 0.08);
    }
    // Sloped trapezoidal convection breeching transition hood
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 2.35, 3.6, 12), matDarkSteel);
    hood.position.set(fx, 11.2, fz);
    hood.castShadow = true;
    scene.add(hood);
    // Tall riveted stainless exhaust stack + heat-colored weathered copper upper collar (Photo-4 Authentic!)
    B.cClad.add(fx, 19.6, fz, 1.28, 14.4, 1.28);
    B.cWarm.add(fx, 27.9, fz, 1.33, 2.6, 1.33);
    // Dark welded steel flue lip + subtle recessed interior furnace heat core (NO blinding lightbulb ring!)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.30, 0.11, 8, 24), matDarkSteel);
    rim.rotation.x = Math.PI / 2; rim.position.set(fx, 29.25, fz);
    scene.add(rim);
    const flueCore = new THREE.Mesh(
      new THREE.CircleGeometry(1.14, 18),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.65, 0.62, 0.16), toneMapped: false })
    );
    flueCore.rotation.x = -Math.PI / 2; flueCore.position.set(fx, 29.15, fz);
    scene.add(flueCore);
    // Mid-stack emissions sampling balcony ring + yellow guardrail + stanchions + twin acoustic damper vent risers!
    const sRing = new THREE.Mesh(new THREE.RingGeometry(1.32, 2.08, 22), matGrating);
    sRing.rotation.x = -Math.PI / 2; sRing.position.set(fx, 22.8, fz);
    scene.add(sRing);
    const sRail = new THREE.Mesh(new THREE.TorusGeometry(2.04, 0.045, 5, 22), matYellow);
    sRail.rotation.x = Math.PI / 2; sRail.position.set(fx, 23.65, fz);
    scene.add(sRail);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      B.yellow.add(fx + Math.cos(a) * 2.04, 23.22, fz + Math.sin(a) * 2.04, 0.036, 0.86, 0.036);
    }
    // Twin vertical thermal sampling/relief pipes hugging the stack + acoustic upper silencer band!
    B.cPipe.add(fx - 1.48, 20.8, fz + 0.45, 0.11, 14.8, 0.11);
    B.cPipe.add(fx - 1.48, 20.8, fz - 0.45, 0.09, 13.6, 0.09);
    B.cDark.add(fx, 26.5, fz, 1.42, 0.34, 1.42);
    // Diagonal X-brace structural tie on front bay face (Photo-4 heavy steel frame!)
    addStrut(B.blue, fx - 1.6, 1.2, fz + 3.24, fx + 1.6, 8.8, fz + 3.24, 0.09);
    addStrut(B.blue, fx + 1.6, 1.2, fz + 3.24, fx - 1.6, 8.8, fz + 3.24, 0.09);
    // Vertical stack access cage ladder!
    B.yellow.add(fx + 1.48, 20.5, fz, 0.07, 16.5, 0.42);
    for (let cy = 14; cy <= 28; cy += 2.4) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 5, 12), matYellow);
      hoop.rotation.x = Math.PI / 2; hoop.position.set(fx + 1.75, cy, fz);
      scene.add(hoop);
    }
    // Warm sodium-amber stack uplight sconces + subtle Photo-4 backlit flue-exhaust vapor plume rising above rim!
    addFixture(fx, 13.4, fz + 2.15, "amber", 0.14);
    addFixture(fx, 17.6, fz + 1.68, "amber", 0.115);
    {
      const fMat = createFlueGlowMaterial(fx * 0.21 + fz * 0.13);
      const fGeo = new THREE.PlaneGeometry(3.8, 6.2);
      const fg = new THREE.Group();
      fg.position.set(fx, 32.1, fz);
      for (let k = 0; k < 2; k++) {
        const p = new THREE.Mesh(fGeo, fMat);
        p.rotation.y = k * (Math.PI / 2) + 0.4;
        fg.add(p);
      }
      scene.add(fg);
      fluePlumes.push(fMat);
    }
    steamAnchors.push(new THREE.Vector3(fx, 29.8, fz));
  }

  /** Welded-Plate Spherical Hortonsphere with Orange-Peel Seams, Hugging Curved Stair & Equatorial Catwalk */
  function addHortonsphere(x, z, r = 5.2) {
    const cy = r + 3.8;
    const sph = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), matSphereWelded);
    sph.position.set(x, cy, z);
    sph.castShadow = true; sph.receiveShadow = true;
    scene.add(sph);
    // Heavy bolted steel equatorial weld belt around sphere perimeter
    const eqBelt = new THREE.Mesh(new THREE.TorusGeometry(r + 0.02, 0.09, 6, 40), matDarkSteel);
    eqBelt.rotation.x = Math.PI / 2; eqBelt.position.set(x, cy, z);
    scene.add(eqBelt);

    // Equatorial perforated steel grating catwalk ring + double yellow rails + stanchions
    const eqGrate = new THREE.Mesh(new THREE.RingGeometry(r + 0.08, r + 1.05, 36), matGrating);
    eqGrate.rotation.x = -Math.PI / 2; eqGrate.position.set(x, cy - 0.1, z);
    scene.add(eqGrate);
    const eqRim = new THREE.Mesh(new THREE.TorusGeometry(r + 1.05, 0.08, 6, 36), matBlueSteel);
    eqRim.rotation.x = Math.PI / 2; eqRim.position.set(x, cy - 0.12, z);
    scene.add(eqRim);
    const eqRail = new THREE.Mesh(new THREE.TorusGeometry(r + 1.02, 0.055, 6, 36), matYellow);
    eqRail.rotation.x = Math.PI / 2; eqRail.position.set(x, cy + 0.82, z);
    scene.add(eqRail);

    // 8 Cross-braced tubular columns + concrete footing piers
    const legPts = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const lx = x + Math.cos(a) * (r * 0.94), lz = z + Math.sin(a) * (r * 0.94);
      B.concrete.add(lx, 0.45, lz, 0.95, 0.90, 0.95);
      B.cBlue.add(lx, cy * 0.52, lz, 0.30, cy, 0.30);
      legPts.push([lx, lz]);
    }
    for (let k = 0; k < 8; k++) {
      const [ax, az] = legPts[k], [bx, bz] = legPts[(k + 1) % 8];
      addStrut(B.blue, ax, 0.8, az, bx, cy * 0.68, bz, 0.09);
      addStrut(B.blue, bx, 0.8, bz, ax, cy * 0.68, az, 0.09);
    }
    // Curved spiral staircase hugging lower hemisphere up to equatorial catwalk!
    for (let s = 0; s < 16; s++) {
      const t = s / 16;
      const a = 0.6 + t * 1.8;
      const sy = 0.8 + t * (cy - 1.0);
      const dy = sy - cy;
      const rad = Math.sqrt(Math.max(1, r * r - dy * dy)) + 0.72;
      B.dark.add(x + Math.cos(a) * rad, sy, z + Math.sin(a) * rad, 0.78, 0.08, 0.36, 0, -a, 0);
      if (s % 2 === 0) B.yellow.add(x + Math.cos(a) * (rad + 0.4), sy + 0.45, z + Math.sin(a) * (rad + 0.4), 0.05, 0.86, 0.05);
    }
    // Top relief manifold + equatorial stanchion posts + triple bottom withdrawal cluster + crisp pinpoint lamps
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      B.yellow.add(x + Math.cos(a) * (r + 1.02), cy + 0.36, z + Math.sin(a) * (r + 1.02), 0.04, 0.92, 0.04);
    }
    // Upper dome water-deluge cooling spray torus ring + 4 radial roof feeders + twin PSV relief nozzles!
    const delugeRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.46, 0.075, 6, 32), matPipeSilver);
    delugeRing.rotation.x = Math.PI / 2;
    delugeRing.position.set(x, cy + r * 0.89, z);
    scene.add(delugeRing);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      addStrut(B.cPipe, x + Math.cos(a) * (r * 0.46), cy + r * 0.89, z + Math.sin(a) * (r * 0.46), x + Math.cos(a) * 0.28, cy + r + 0.35, z + Math.sin(a) * 0.28, 0.065);
    }
    B.cDark.add(x, cy + r + 0.95, z, 0.36, 1.9, 0.36);
    B.cPipe.add(x - 0.55, cy + r + 1.05, z, 0.11, 1.85, 0.11);
    B.cPipe.add(x + 0.55, cy + r + 1.05, z, 0.11, 1.85, 0.11);
    B.cRed.add(x - 0.55, cy + r + 1.45, z, 0.20, 0.08, 0.20);
    B.cRed.add(x + 0.55, cy + r + 1.45, z, 0.20, 0.08, 0.20);
    B.cPipe.add(x, cy * 0.48, z, 0.34, cy * 0.92, 0.34);
    for (const off of [-0.75, 0.75]) {
      B.cPipe.add(x + off, 1.8, z + 0.35, 0.16, 3.4, 0.16);
      B.cRed.add(x + off, 1.65, z + 0.62, 0.24, 0.09, 0.24, Math.PI / 2, 0, 0);
    }
    B.cRed.add(x, 1.6, z + 0.55, 0.36, 0.14, 0.36);
    addFixture(x, cy + r + 2.0, z, "white", 0.13);
    addFixture(x + r * 0.75, cy + 0.9, z + r * 0.75, "cyan", 0.11);
    addFixture(x - r * 0.65, 1.45, z + r * 0.65, "white", 0.09);
  }

  /** Welded Cone-Roof Petrochemical Storage Tank with Radial Roof Rafters, Foam Risers & Identification Band */
  function addStorageTank(x, z, r = 5.2, h = 12.0) {
    // Dedicated welded plate + Sinopec Prussian-blue/amber stripe cylinder shell
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 36, 1, false), matTankShell);
    shell.position.set(x, h / 2, z);
    shell.castShadow = true; shell.receiveShadow = true;
    scene.add(shell);

    B.concrete.add(x, 0.35, z, r * 2.12, 0.7, r * 2.12); // Foundation pad
    for (const ry of [h * 0.34, h * 0.68, h + 0.12]) {
      B.cDark.add(x, ry, z, r * 1.03, 0.22, r * 1.03);
    }
    // Matte galvanized painted steel roof cone (NO shiny stretched CD-disc reflections!)
    const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.01, 1.55, 36), matTankRoof);
    roof.position.set(x, h + 0.88, z);
    roof.castShadow = true; roof.receiveShadow = true;
    scene.add(roof);
    // 12 physical radial welded roof stiffening rafters radiating from center breather turret!
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      addStrut(B.dark, x + Math.cos(a) * 0.55, h + 1.58, z + Math.sin(a) * 0.55, x + Math.cos(a) * (r * 0.99), h + 0.18, z + Math.sin(a) * (r * 0.99), 0.08);
    }
    // Twin vertical fire-suppression foam chamber pipes + rooftop P/V red breather vent manifold!
    for (const fa of [Math.PI * 0.25, Math.PI * 1.25]) {
      const fx = x + Math.cos(fa) * (r + 0.26), fz = z + Math.sin(fa) * (r + 0.26);
      B.cRed.add(fx, h * 0.52, fz, 0.12, h * 0.96, 0.12);
      B.cDark.add(x + Math.cos(fa) * (r - 0.1), h + 0.42, z + Math.sin(fa) * (r - 0.1), 0.38, 0.52, 0.38);
    }
    B.cDark.add(x, h + 1.72, z, 0.56, 0.82, 0.56);
    B.cRed.add(x + 1.25, h + 1.48, z, 0.24, 0.52, 0.24);
    B.cPipe.add(x - 1.25, h + 1.56, z, 0.18, 0.72, 0.18);
    B.cDark.add(x, h + 2.52, z, 0.08, 1.4, 0.08);
    addFixture(x, h + 3.25, z, "white", 0.11);

    const rail = new THREE.Mesh(new THREE.TorusGeometry(r - 0.12, 0.055, 6, 36), matYellow);
    rail.rotation.x = Math.PI / 2; rail.position.set(x, h + 1.05, z);
    scene.add(rail);
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      B.yellow.add(x + Math.cos(a) * (r - 0.12), h + 0.62, z + Math.sin(a) * (r - 0.12), 0.055, 0.90, 0.055);
    }
    // Base flanged discharge manifold + crimson gate valve wheel
    B.cPipe.add(x + r + 1.4, 1.35, z, 0.28, 3.2, 0.28, 0, 0, Math.PI / 2);
    B.cDark.add(x + r + 0.7, 1.35, z, 0.42, 0.18, 0.42, 0, 0, Math.PI / 2);
    B.cRed.add(x + r + 1.65, 2.05, z, 0.36, 0.13, 0.36);

    for (let s = 0; s < 20; s++) {
      const t = s / 20, a = t * Math.PI * 1.15;
      B.dark.add(x + Math.cos(a) * (r + 0.45), 0.6 + t * (h - 0.8), z + Math.sin(a) * (r + 0.45), 0.75, 0.08, 0.36, 0, -a, 0);
      if (s % 2 === 0) B.yellow.add(x + Math.cos(a) * (r + 0.82), 1.05 + t * (h - 0.8), z + Math.sin(a) * (r + 0.82), 0.055, 0.88, 0.055);
      if (s === 9 || s === 18) addFixture(x + Math.cos(a) * (r + 0.92), 1.55 + t * (h - 0.8), z + Math.sin(a) * (r + 0.92), "white", 0.085);
    }
    addFixture(x + r * 0.75, h + 0.95, z, "cyan", 0.11);
    addFixture(x - r * 0.75, h + 0.95, z, "cyan", 0.11);
  }

  /* ==========================================================
   * 5. Construct All 6 Hero Zones + 360° Petrochemical Metropolis
   * ========================================================== */

  /* --- ZONE A (-28, -24): Java Core & JUC Fractionation Cathedral (62m Monumental Skyscraper Tower!) --- */
  addMasterColumn(-28, -24, 4.0, 62, 12, { hasBeacon: true, hasGooseneck: true, hasStairTower: true, angleOffset: 0.45 });
  addMasterColumn(-39, -28, 2.6, 44, 9,  { hasBeacon: true, hasGooseneck: true, hasStairTower: false, angleOffset: 1.7 });
  addMasterColumn(-20, -35, 2.1, 35, 7,  { hasBeacon: false, hasGooseneck: false, hasStairTower: false, angleOffset: 0.1 });
  // Monumental North-Flank Companion Platinum Columns (deepens Zhenhai skyscraper skyline!)
  addMasterColumn(-46, -56, 3.0, 52, 10, { hasBeacon: true, hasGooseneck: true, hasStairTower: false, angleOffset: 0.8 });
  addMasterColumn( 46, -56, 2.8, 48, 9,  { hasBeacon: true, hasGooseneck: true, hasStairTower: false, angleOffset: 2.3 });
  addSteelCathedral(-29, -27, 25, 19, 6, 4.4, false);
  // Dense mechanical guts inside Zone A steel cathedral (horizontal reflux drums + ground-level pump skids!)
  addHorizontalDrum(-22.5, 9.8, -22.5, 1.05, 9.2, false);
  addHorizontalDrum(-34.5, 14.2, -20.5, 0.95, 7.6, true);
  addHorizontalDrum(-23.0, 18.6, -24.5, 0.88, 7.4, false);
  addPumpSkidRow(-29.0, -17.5, 5, true);
  addHeatExchangerTrain(-36, -11.2, 6, 2, true); // 12 stacked shell-and-tube reboilers on concrete saddles!

  /* --- ZONE C (+30, -22): Redis High-Concurrency 6-Furnace Cracking Cathedral (Photo 4 Tribute!) --- */
  addSteelCathedral(30, -22, 35, 23, 4, 4.2, true);
  for (let i = 0; i < 6; i++) addCrackingFurnace(16.5 + i * 5.4, -27.5);
  // Photo-4 Signature Horizontal Insulated Steam Collector Drums firmly saddled & plumbed into the 6 furnaces!
  addHorizontalDrum(22.5, 13.8, -19.2, 1.18, 11.4, true);
  addHorizontalDrum(37.5, 13.8, -19.2, 1.18, 11.4, true);
  addHorizontalDrum(30.0, 18.0, -21.2, 1.05, 16.5, true);
  for (let i = 0; i < 6; i++) {
    const fx = 16.5 + i * 5.4;
    const feedCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(fx, 13.2, -25.2),
      new THREE.Vector3(fx, 18.6, -24.0),
      new THREE.Vector3(Math.max(22.5, Math.min(37.5, fx)), 18.4, -21.2)
    ]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(feedCurve, 14, 0.24, 10, false), matPipeSilver));
    // Photo-4 Signature Sweeping Insulated Steam Transfer-Header S-Elbows dropping from drums into foreground manifold!
    const elbowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(fx, 13.6, -18.5),
      new THREE.Vector3(fx, 13.2, -15.8),
      new THREE.Vector3(fx, 10.4, -14.8),
      new THREE.Vector3(fx,  7.6, -13.6)
    ]);
    const elbowMesh = new THREE.Mesh(new THREE.TubeGeometry(elbowCurve, 18, 0.29, 10, false), matPipeInsul);
    elbowMesh.castShadow = true;
    scene.add(elbowMesh);
    for (const u of [0.22, 0.54, 0.84]) {
      const pt = elbowCurve.getPointAt(u), tan = elbowCurve.getTangentAt(u).normalize();
      _qt.setFromUnitVectors(_up, tan);
      _sc.set(0.42, 0.14, 0.42);
      B.cDark.addMatrix(new THREE.Matrix4().compose(pt, _qt, _sc));
    }
  }
  addPumpSkidRow(30.0, -12.6, 6, true);
  for (let i = 0; i < 5; i++) {
    B.cPipe.add(30, 6.2 + (i % 2) * 3.8, -14.2 - i * 1.45, 0.84, 32, 0.84, 0, 0, Math.PI / 2);
  }
  for (let i = 0; i < 5; i++) {
    const ux = 17.5 + i * 6.2;
    const uCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ux - 2.1, 13.0, -14.5),
      new THREE.Vector3(ux - 2.1, 17.0, -14.5),
      new THREE.Vector3(ux,       18.2, -14.5),
      new THREE.Vector3(ux + 2.1, 17.0, -14.5),
      new THREE.Vector3(ux + 2.1, 13.0, -14.5)
    ]);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(uCurve, 22, 0.35, 12, false), matPipeSilver);
    mesh.castShadow = true;
    scene.add(mesh);
    B.cDark.add(ux - 2.1, 14.5, -14.5, 0.50, 0.16, 0.50);
    B.cDark.add(ux + 2.1, 14.5, -14.5, 0.50, 0.16, 0.50);
    // Vertical PSV pressure-safety-valve relief standpipes & bolted bonnets atop Zone C steam drum!
    B.cPipe.add(ux, 21.8, -19.5, 0.14, 2.8, 0.14);
    B.cDark.add(ux, 20.9, -19.5, 0.26, 0.24, 0.26);
    B.cRed.add(ux, 21.3, -19.15, 0.20, 0.07, 0.20, Math.PI / 2, 0, 0);
  }
  addBeacon(16.5, 32.2, -27.5, 0.8, 0.17);
  addBeacon(43.5, 32.2, -27.5, 2.5, 0.17);

  /* --- ZONE B (-30, +22): MySQL InnoDB & MVCC Hydrocracking Reactors + Gantry Crane + Air-Coolers --- */
  addMasterColumn(-36, 18, 2.9, 39, 8, { hasBeacon: true, hasGooseneck: true, hasStairTower: true, angleOffset: 0.9 });
  addMasterColumn(-26, 26, 2.3, 31, 6, { hasBeacon: false, hasGooseneck: true, hasStairTower: false, angleOffset: 2.1 });
  addSteelCathedral(-30, 22, 26, 20, 4, 4.1, true);
  addHorizontalDrum(-30.5, 9.2, 21.5, 1.02, 10.2, true);
  addHorizontalDrum(-31.0, 13.4, 24.5, 0.90, 8.6, true);
  addPumpSkidRow(-31.5, 12.6, 4, true);
  addHeatExchangerTrain(-20.5, 15.2, 4, 3, false); // 3-tier B+ Tree stratified horizontal exchanger stack!
  // 4-Bay Industrial Fin-Fan Air-Cooler Bank with open cowlings & visible animated brushed-silver rotors!
  const zoneBShroudGeo = new THREE.CylinderGeometry(1.58, 1.66, 0.64, 22, 1, true);
  const zoneBRimGeo = new THREE.TorusGeometry(1.58, 0.06, 8, 22);
  for (let b = 0; b < 4; b++) {
    const fx = -39.5 + b * 4.8, fz = 30.2;
    B.blue.add(fx, 8.6, fz, 4.4, 0.7, 5.2);
    B.dark.add(fx, 9.0, fz, 4.1, 0.14, 4.9);
    const sh = new THREE.Mesh(zoneBShroudGeo, matTealMotor);
    sh.position.set(fx, 9.34, fz);
    const rm = new THREE.Mesh(zoneBRimGeo, matDarkSteel);
    rm.rotation.x = Math.PI / 2; rm.position.set(fx, 9.66, fz);
    scene.add(sh, rm);
    B.cDark.add(fx, 9.34, fz, 0.36, 0.62, 0.36);
    const rotor = new THREE.Group();
    rotor.position.set(fx, 9.54, fz);
    const bladeGeo = new THREE.BoxGeometry(2.85, 0.06, 0.28);
    const b1 = new THREE.Mesh(bladeGeo, matPipeSilver), b2 = new THREE.Mesh(bladeGeo, matPipeSilver);
    b1.rotation.x = 0.22; b2.rotation.y = Math.PI / 2; b2.rotation.z = 0.22;
    rotor.add(b1, b2);
    scene.add(rotor);
    fanRotors.push(rotor);
  }
  const craneTrolley = new THREE.Group();
  const craneHook = new THREE.Group();
  {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 19.6), matYellow);
    const hoist = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 2.2), matDarkSteel);
    hoist.position.set(0, -0.75, 2.5);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), matPinAmber);
    lamp.position.set(0, -1.35, 2.5);
    craneHook.position.set(0, -1.25, 2.5);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), matPipeSilver);
    cable.position.y = -1.6;
    const hookBlock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.42), matYellow);
    hookBlock.position.y = -3.3;
    craneHook.add(cable, hookBlock);
    craneTrolley.add(bridge, hoist, lamp, craneHook);
    craneTrolley.position.set(-28, 17.2, 22);
    scene.add(craneTrolley);
  }

  /* --- ZONE D (+30, +22): Spring Boot & MCP AI Agent Bulbous FCC Catalytic Cracker + 66m Live Flare --- */
  addSteelCathedral(30, 22, 28, 22, 5, 4.2, false);
  {
    const rx = 26, rz = 20;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      B.concrete.add(rx + Math.cos(a) * 4.2, 0.5, rz + Math.sin(a) * 4.2, 1.0, 1.0, 1.0);
      B.cBlue.add(rx + Math.cos(a) * 4.2, 6.8, rz + Math.sin(a) * 4.2, 0.34, 13.0, 0.34);
    }
    // Smooth LatheGeometry bulbous FCC regenerator-reactor!
    const fPts = [
      new THREE.Vector2(2.1, 9.0),
      new THREE.Vector2(4.6, 13.4),
      new THREE.Vector2(4.6, 24.0),
      new THREE.Vector2(2.2, 28.8),
      new THREE.Vector2(2.1, 44.5)
    ];
    for (let k = 1; k <= 7; k++) {
      const a = (k / 7) * (Math.PI / 2);
      fPts.push(new THREE.Vector2(Math.cos(a) * 2.1, 44.5 + Math.sin(a) * 1.9));
    }
    const fccMesh = new THREE.Mesh(new THREE.LatheGeometry(fPts, 36), matCladding);
    fccMesh.position.set(rx, 0, rz);
    fccMesh.castShadow = true; fccMesh.receiveShadow = true;
    scene.add(fccMesh);

    // Authentic FCC External Insulated Catalyst Return Standpipe + Hydraulic Slide-Valve Housing!
    {
      const stCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx - 2.4, 20.2, rz + 1.9),
        new THREE.Vector3(rx - 4.4, 19.6, rz + 3.6),
        new THREE.Vector3(rx - 5.4, 16.8, rz + 4.4),
        new THREE.Vector3(rx - 5.4, 10.5, rz + 4.4),
        new THREE.Vector3(rx - 3.8,  5.2, rz + 3.2),
        new THREE.Vector3(rx - 2.0,  4.2, rz + 1.8)
      ]);
      const stTube = new THREE.Mesh(new THREE.TubeGeometry(stCurve, 24, 0.44, 12, false), matPipeInsul);
      stTube.castShadow = true;
      scene.add(stTube);
      for (const u of [0.20, 0.48, 0.74]) {
        const pt = stCurve.getPointAt(u), tan = stCurve.getTangentAt(u).normalize();
        _qt.setFromUnitVectors(_up, tan);
        _sc.set(0.62, 0.18, 0.62);
        B.cDark.addMatrix(new THREE.Matrix4().compose(pt, _qt, _sc));
      }
      // Hydraulic slide-valve actuator housing + crimson handwheel!
      B.dark.add(rx - 5.4, 12.2, rz + 4.4, 1.35, 1.05, 1.35);
      B.cRed.add(rx - 6.18, 12.2, rz + 4.4, 0.38, 0.12, 0.38, 0, 0, Math.PI / 2);
    }

    [14.5, 23.8, 31.0, 38.5, 43.6].forEach((py, idx) => {
      const rr = py < 25 ? 5.8 : 3.5;
      const rIn = py < 25 ? 4.6 : 2.1;
      const dr = new THREE.Mesh(new THREE.RingGeometry(rIn, rr, 36), matGrating);
      dr.rotation.x = -Math.PI / 2; dr.position.set(rx, py - 0.14, rz);
      scene.add(dr);
      const rimB = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.08, 6, 36), matBlueSteel);
      rimB.rotation.x = Math.PI / 2; rimB.position.set(rx, py - 0.14, rz);
      scene.add(rimB);
      const tr = new THREE.Mesh(new THREE.TorusGeometry(rr - 0.06, 0.042, 6, 36), matYellow);
      tr.rotation.x = Math.PI / 2; tr.position.set(rx, py + 0.80, rz);
      scene.add(tr);
      const trMid = new THREE.Mesh(new THREE.TorusGeometry(rr - 0.06, 0.028, 6, 36), matYellow);
      trMid.rotation.x = Math.PI / 2; trMid.position.set(rx, py + 0.42, rz);
      scene.add(trMid);
      // 8 knee-brace struts + 18 fine champagne-brass handrail pickets + 6 architectural downlights!
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        addStrut(B.blue, rx + Math.cos(a) * rIn, py - 1.3, rz + Math.sin(a) * rIn, rx + Math.cos(a) * rr, py - 0.15, rz + Math.sin(a) * rr, 0.08);
      }
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2;
        B.yellow.add(rx + Math.cos(a) * (rr - 0.06), py + 0.34, rz + Math.sin(a) * (rr - 0.06), 0.032, 0.90, 0.032);
      }
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + idx * 0.55;
        addFixture(rx + Math.cos(a) * rr, py + 0.85, rz + Math.sin(a) * rr, k % 2 === 0 ? "white" : "cyan", 0.11);
      }
    });
    // 8 exterior vertical structural stiffener ribs + 4 insulated vertical catalyst risers with bolted flanges!
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.2;
      B.blue.add(rx + Math.cos(a) * 4.68, 18.8, rz + Math.sin(a) * 4.68, 0.16, 10.8, 0.16);
      if (k % 2 === 0) {
        const px = rx + Math.cos(a + 0.18) * 2.55, pz = rz + Math.sin(a + 0.18) * 2.55;
        B.cPipe.add(px, 34.0, pz, 0.20, 22.0, 0.20);
        for (let fy = 26; fy <= 43; fy += 4.2) B.cDark.add(px, fy, pz, 0.32, 0.15, 0.32);
      }
    }
    // Twin overhead cyclone transfer ducts with tangent-aligned bolted expansion-bellows collars!
    const catCurve2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rx, 41.0, rz),
      new THREE.Vector3(rx + 5.5, 42.2, rz + 3.2),
      new THREE.Vector3(rx + 10.8, 34.0, rz + 5.8),
      new THREE.Vector3(rx + 10.8, 25.0, rz + 5.8)
    ]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(catCurve2, 24, 0.36, 12, false), matPipeInsul));
    for (const u of [0.16, 0.38, 0.62, 0.84]) {
      const pt = catCurve2.getPointAt(u), tan = catCurve2.getTangentAt(u).normalize();
      _qt.setFromUnitVectors(_up, tan);
      _sc.set(0.52, 0.18, 0.52);
      B.cDark.addMatrix(new THREE.Matrix4().compose(pt, _qt, _sc));
    }
    // Move Zone D switchback stair tower to East flank (keeps central boulevard & 02 Hero Tower view 100% unobstructed!)
    addSwitchbackStairTower(rx + 6.8, rz - 2.4, 9, 4.2);
    addHorizontalDrum(29.5, 9.4, 27.5, 1.05, 10.6, true);
    addHorizontalDrum(22.5, 13.6, 15.8, 0.92, 8.0, false);
    addPumpSkidRow(30.5, 12.4, 4, true);
    B.cDark.add(rx, 48.2, rz, 0.08, 4.0, 0.08);
    addBeacon(rx, 50.3, rz, 1.9, 0.20);
    const catCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rx, 43.0, rz),
      new THREE.Vector3(rx + 6, 44.5, rz + 4),
      new THREE.Vector3(rx + 12, 35.5, rz + 7),
      new THREE.Vector3(rx + 12, 26.5, rz + 7)
    ]);
    const ct = new THREE.Mesh(new THREE.TubeGeometry(catCurve, 26, 0.58, 14, false), matPipeSilver);
    ct.castShadow = true;
    scene.add(ct);
    for (const u of [0.14, 0.34, 0.56, 0.78]) {
      const pt = catCurve.getPointAt(u), tan = catCurve.getTangentAt(u).normalize();
      _qt.setFromUnitVectors(_up, tan);
      _sc.set(0.78, 0.22, 0.78);
      B.cDark.addMatrix(new THREE.Matrix4().compose(pt, _qt, _sc));
    }
  }
  addMasterColumn(38, 27, 2.3, 36, 7, { hasBeacon: false, hasGooseneck: true, hasStairTower: false, angleOffset: 2.6 });

  // Towering 64m Open-Lattice Live Flare Derrick behind Zone D
  {
    const fx = 44, fz = 12, fh = 64;
    for (const [ox, oz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) {
      addStrut(B.blue, fx + ox * 1.4, 0, fz + oz * 1.4, fx + ox * 0.52, fh, fz + oz * 0.52, 0.20);
    }
    for (let lv = 0; lv < 11; lv++) {
      const y1 = (lv / 11) * fh, y2 = ((lv + 1) / 11) * fh;
      const w1 = 2.3 - lv * 0.12, w2 = 2.3 - (lv + 1) * 0.12;
      addStrut(B.blue, fx - w1, y1, fz - w1, fx + w2, y2, fz - w2, 0.10);
      addStrut(B.blue, fx + w1, y1, fz + w1, fx - w2, y2, fz + w2, 0.10);
      addStrut(B.blue, fx - w1, y1, fz + w1, fx - w2, y2, fz - w2, 0.10);
      addStrut(B.blue, fx + w1, y1, fz - w1, fx + w2, y2, fz + w2, 0.10);
    }
    B.cDark.add(fx, fh / 2, fz, 0.42, fh + 2, 0.42);
    addFlareFlame(fx, fh + 1.0, fz, 0.4);
    addBeacon(fx + 1.1, fh * 0.65, fz, 3.1, 0.20);
    // Authentic Petrochemical Base Flare Knockout Drum + 3-Way High-Tensile Steel Guy-Wire Anchors!
    addHorizontalDrum(fx + 5.6, 2.1, fz, 0.98, 7.2, false);
    for (let g = 0; g < 3; g++) {
      const a = 0.35 + (g / 3) * Math.PI * 2;
      const ax = fx + Math.cos(a) * 14.5, az = fz + Math.sin(a) * 14.5;
      B.concrete.add(ax, 0.45, az, 1.2, 0.9, 1.2);
      addStrut(B.cPipe, fx + Math.cos(a) * 1.1, 48.0, fz + Math.sin(a) * 1.1, ax, 0.7, az, 0.042);
      addStrut(B.cPipe, fx + Math.cos(a) * 1.4, 30.0, fz + Math.sin(a) * 1.4, ax, 0.7, az, 0.038);
    }
  }

  /* --- ZONE E (-28, +62): Docker / Protocol Cone-Roof Tank Farm with Concrete Bund Dike Walls --- */
  addStorageTank(-38, 54, 5.2, 12.0);
  addStorageTank(-25, 54, 5.2, 12.0);
  addStorageTank(-38, 69, 5.2, 12.0);
  addStorageTank(-25, 69, 5.2, 12.0);
  // Concrete containment bund wall surrounding tank farm
  B.concrete.add(-31.5, 0.75, 47.0, 29.5, 1.5, 0.55);
  B.concrete.add(-31.5, 0.75, 76.0, 29.5, 1.5, 0.55);
  B.concrete.add(-46.0, 0.75, 61.5, 0.55, 1.5, 29.5);
  for (const tz of [54, 69]) {
    B.blue.add(-31.5, 12.2, tz, 4.2, 0.24, 1.3);
    addGratePanel(-31.5, 12.35, tz, 4.1, 1.25);
    B.yellow.add(-31.5, 13.1, tz - 0.62, 4.2, 0.05, 0.05);
    B.yellow.add(-31.5, 13.1, tz + 0.62, 4.2, 0.05, 0.05);
    // Overhead stainless vapor-recovery manifold plumbing Zone E tank roofs straight into arterial pipe rack!
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-25, 13.6, tz),
      new THREE.Vector3(-18, 14.5, tz),
      new THREE.Vector3(-12.5, 12.8, tz),
      new THREE.Vector3(-10.5, 11.4, tz)
    ]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(tCurve, 18, 0.22, 10, false), matPipeSilver));
  }
  addSteelCathedral(-16, 62, 10, 26, 2, 4.4, false);

  /* --- ZONE F (+30, +62): System Design Hortonsphere Cluster & 4×4 Dynamic Bucket Silos --- */
  addHortonsphere(38, 54, 5.2);
  addHortonsphere(38, 70, 5.2);
  addHortonsphere(24, 72, 4.6);
  // Elevated inter-sphere perforated walkway bridge + overhead curved pressure-equalizer piping!
  B.blue.add(38, 9.0, 62, 1.6, 0.24, 7.2);
  addGratePanel(38, 9.15, 62, 1.5, 7.1);
  B.yellow.add(37.25, 9.95, 62, 0.06, 0.06, 7.2);
  B.yellow.add(38.75, 9.95, 62, 0.06, 0.06, 7.2);
  const eqCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(38, 14.8, 54),
    new THREE.Vector3(38, 16.4, 62),
    new THREE.Vector3(38, 14.8, 70)
  ]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(eqCurve1, 18, 0.24, 10, false), matPipeSilver));
  const eqCurve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(38, 14.8, 70),
    new THREE.Vector3(31, 15.8, 71),
    new THREE.Vector3(24, 13.8, 72)
  ]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(eqCurve2, 18, 0.22, 10, false), matPipeSilver));
  // Plumb the Hortonsphere vapor header cleanly back into the Zone F arterial pipe rack!
  const eqFeed = new THREE.CatmullRomCurve3([
    new THREE.Vector3(38, 14.8, 54),
    new THREE.Vector3(38, 15.6, 47),
    new THREE.Vector3(38, 13.0, 42)
  ]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(eqFeed, 16, 0.24, 10, false), matPipeSilver));

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const sx = 16.5 + c * 3.4, sz = 50.5 + r * 3.4;
      B.cClad.add(sx, 5.0, sz, 1.16, 9.6, 1.16);
      B.cDark.add(sx, 9.9, sz, 1.24, 0.24, 1.24);
      const capMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.22, 0.72, 1.05), toneMapped: false });
      const cap = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.075, 8, 22), capMat);
      cap.rotation.x = Math.PI / 2; cap.position.set(sx, 10.12, sz);
      scene.add(cap);
      siloHighlights.push({ mat: capMat, index: r * 4 + c });
    }
  }
  addSteelCathedral(21.6, 55.6, 15.0, 15.0, 2, 5.4, false);

  /* --- MONUMENTAL 280m ARTERIAL FRACTAL 16-PIPE CORRIDORS + FOREGROUND PROCESS CATHEDRALS (Photo-1 Scale!) --- */
  addPipeCorridor(-10.5, -88, -10.5, 126, 3, 7.6, 5.4, 16);
  addPipeCorridor( 10.5, -88,  10.5, 126, 3, 7.6, 5.4, 16);
  addPipeCorridor(-76, -72, 76, -72, 2, 8.2, 4.8, 12);
  addPipeCorridor(-76, -46, 76, -46, 3, 7.8, 5.4, 16);
  addPipeCorridor(-76,  -2, 76,  -2, 3, 7.8, 5.6, 16);
  addPipeCorridor(-76,  42, 76,  42, 3, 7.8, 5.4, 16);
  addPipeCorridor(-76,  84, 76,  84, 3, 7.8, 5.2, 16);
  // Split southernmost corridor into West & East wings so the liquid-obsidian arterial road enters cleanly at bottom!
  addPipeCorridor(-76, 114, -14, 114, 2, 7.8, 4.8, 12);
  addPipeCorridor( 14, 114,  76, 114, 2, 7.8, 4.8, 12);
  addPipeCorridor(-54, -84, -54, 118, 2, 9.8, 4.6, 12);
  addPipeCorridor( 54, -84,  54, 118, 2, 9.8, 4.6, 12);

  // Foreground South-Gate Intricate Steel Processing Cathedrals (replaces open empty corners with Photo-1 mechanical maze!)
  addSteelCathedral(-30, 100, 26, 18, 3, 4.0, false);
  addHorizontalDrum(-29, 9.2, 98, 1.0, 11.0, true);
  addHorizontalDrum(-29, 13.0, 102, 0.9, 9.5, true);
  addHeatExchangerTrain(-38, 92, 5, 2, true);
  addPumpSkidRow(-28, 107, 5, true);
  addMasterColumn(-44, 102, 2.0, 28, 5, { hasBeacon: false, hasGooseneck: true, hasStairTower: false, angleOffset: 1.2 });

  addSteelCathedral( 30, 100, 26, 18, 3, 4.0, false);
  addHorizontalDrum( 29, 9.2, 98, 1.0, 11.0, true);
  addHorizontalDrum( 29, 13.0, 102, 0.9, 9.5, true);
  addHeatExchangerTrain( 22, 92, 5, 2, true);
  addPumpSkidRow( 29, 107, 5, true);
  addMasterColumn( 44, 102, 2.2, 32, 6, { hasBeacon: false, hasGooseneck: true, hasStairTower: false, angleOffset: 2.1 });

  // Three Monumental Elevated Inter-Zone Sky-Bridge Walkways Spanning High Over the Rain Boulevard!
  addSkyBridge(-22, 18.8, -16.5, 14.5);
  addSkyBridge( 22, 18.8, -17.0, 16.0);
  addSkyBridge( 64, 18.4, -17.0, 16.0);

  // 5 High-Altitude Inter-Column Maintenance Catwalk Bridges Connecting Neighboring Fractionators & Reactors!
  addTowerCatwalk(-28, -24, -39, -28, 25.5);
  addTowerCatwalk(-28, -24, -39, -28, 36.2);
  addTowerCatwalk(-28, -24, -20, -35, 22.8);
  addTowerCatwalk(-36,  18, -26,  26, 22.4);
  addTowerCatwalk( 26,  20,  38,  12, 24.0);

  // Photo-2 Signature Rooftop Fin-Fan Air-Cooler Banks perched atop Arterial Pipe Corridors & Zone Racks!
  addAirCoolerDeck(-10.5, 13.6, -24, 5, true);
  addAirCoolerDeck( 10.5, 13.6,  22, 5, true);
  addAirCoolerDeck(-30.0, 13.6,  -2, 5, false);
  addAirCoolerDeck( 30.0, 13.6,  42, 5, false);
  addAirCoolerDeck(-30.0, 12.6, 100, 5, false);
  addAirCoolerDeck( 30.0, 12.6, 100, 5, false);

  // Photo-2 Signature 90° Vertical Pipe Waterfall Cascades & Crimson Valve Trees dropping down to Floodlit Aprons!
  addPipeDropManifold(-10.5, -18, -1, 5, 10.6);
  addPipeDropManifold(-10.5,  18, -1, 5, 10.6);
  addPipeDropManifold( 10.5, -18,  1, 5, 10.6);
  addPipeDropManifold( 10.5,  18,  1, 5, 10.6);
  addPipeDropManifold(-10.5,  56, -1, 4, 10.6);
  addPipeDropManifold( 10.5,  56,  1, 4, 10.6);

  // 6 High-Mast Multi-Head Industrial Floodlight Towers bathing aprons & tank farms in platinum light!
  addFloodlightMast(-15.5, -40, 28);
  addFloodlightMast( 15.5, -40, 28);
  addFloodlightMast(-15.5,  48, 28);
  addFloodlightMast( 15.5,  48, 28);
  addFloodlightMast(-48.0,  62, 26);
  addFloodlightMast( 48.0,  62, 26);

  // Illuminated Brushed-Aluminum Architectural Unit Identification Signage Panels (100% unobstructed sightlines!)
  addUnitSign(0, 9.15, 44.98, 9.0, 1.28, 0, "MJC // REFINERY", "ZHENHAI-CLASS BACKEND PLANT", "#6ce6ff");
  addUnitSign(-16.5, 18.0, -17.1, 4.6, 1.35, 0, "T-101", "JAVA & JUC CORE", "#6ce6ff");
  addUnitSign( 14.5, 17.6, -10.1, 4.8, 1.35, 0, "F-301", "REDIS CRACKING", "#f8b848");
  addUnitSign(-16.8, 17.2,  32.4, 4.6, 1.35, 0, "R-201", "INNODB MVCC", "#ff8a54");
  addUnitSign( 16.0, 17.4,  33.4, 4.6, 1.35, 0, "C-401", "MCP AI AGENT", "#64e8b8");
  addUnitSign(-18.5, 11.4,  76.2, 4.4, 1.25, 0, "TK-501", "DOCKER & NET", "#8ec8f6");
  addUnitSign( 21.6, 11.6,  63.4, 4.6, 1.25, 0, "S-601", "SYSTEM DESIGN", "#b6b8ff");

  // Human-Scale Curbside DCS Telemetry Kiosks & Overhead Fiber-Optic Cable-Tray Ladders along Rain Boulevard!
  [-36, 10, 56].forEach((kz) => {
    for (const sx of [-7.85, 7.85]) {
      B.concrete.add(sx, 0.16, kz, 1.15, 0.32, 1.15);
      B.dark.add(sx, 1.05, kz, 0.72, 1.48, 0.56);
      B.windowC.add(sx + (sx < 0 ? 0.37 : -0.37), 1.32, kz, 0.05, 0.42, 0.36);
      B.pinCyan.add(sx, 1.88, kz, 0.06, 0.06, 0.06);
    }
  });
  // 4-Vessel Horizontal Pressurized LPG Bullet-Tank Battery tucked beside Zone E Tank Farm!
  for (let i = 0; i < 4; i++) {
    const bx = -49.5, bz = 51.5 + i * 4.4;
    B.concrete.add(bx - 2.6, 0.75, bz, 0.65, 1.5, 1.9);
    B.concrete.add(bx + 2.6, 0.75, bz, 0.65, 1.5, 1.9);
    B.cWhite.add(bx, 2.35, bz, 1.18, 9.2, 1.18, 0, 0, Math.PI / 2);
    for (const end of [-4.6, 4.6]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1.16, 14, 10), matWhiteTank);
      cap.scale.set(0.65, 1, 1); cap.position.set(bx + end, 2.35, bz);
      scene.add(cap);
    }
    B.cRed.add(bx, 3.85, bz, 0.24, 0.09, 0.24);
  }

  // 4 Pairs of Graceful Overhead Vertical Thermal Expansion Pipe Loops + Elevated Valve-Station Platforms!
  [-34, 12, 58].forEach((lz) => {
    for (const sx of [-10.5, 10.5]) {
      for (const off of [-1.2, 1.2]) {
        const expCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx + off, 13.0, lz - 3.6),
          new THREE.Vector3(sx + off, 16.8, lz - 3.2),
          new THREE.Vector3(sx + off, 17.5, lz),
          new THREE.Vector3(sx + off, 16.8, lz + 3.2),
          new THREE.Vector3(sx + off, 13.0, lz + 3.6)
        ]);
        const m = new THREE.Mesh(new THREE.TubeGeometry(expCurve, 20, 0.24, 10, false), matPipeSilver);
        m.castShadow = true;
        scene.add(m);
      }
      // Elevated valve-manifold inspection platform perched beside the thermal expansion loop!
      const px = sx + (sx < 0 ? -2.45 : 2.45);
      B.blue.add(px, 12.85, lz, 2.2, 0.22, 4.4);
      B.yellow.add(px + (sx < 0 ? -1.05 : 1.05), 13.85, lz, 0.05, 0.05, 4.4);
      B.yellow.add(px + (sx < 0 ? -1.05 : 1.05), 13.42, lz, 0.04, 0.04, 4.4);
      for (const dz of [-2.0, 0, 2.0]) B.yellow.add(px + (sx < 0 ? -1.05 : 1.05), 13.4, lz + dz, 0.045, 0.95, 0.045);
      B.cRed.add(px + (sx < 0 ? 0.55 : -0.55), 13.6, lz - 0.9, 0.26, 0.09, 0.26);
      B.cRed.add(px + (sx < 0 ? 0.55 : -0.55), 13.6, lz + 0.9, 0.26, 0.09, 0.26);
      addFixture(px, 14.3, lz, "white", 0.09);
    }
  });

  // Authentic Crimson-Red Petrochemical Fire-Hydrant Deluge Water Monitor Cannons guarding Tank Farms & Intersections!
  function addFireMonitor(x, z, yaw = 0) {
    B.concrete.add(x, 0.22, z, 1.05, 0.44, 1.05);
    B.cRed.add(x, 1.28, z, 0.16, 1.72, 0.16);
    B.cDark.add(x, 0.54, z, 0.26, 0.12, 0.26);
    B.cRed.add(x, 2.15, z, 0.22, 0.26, 0.22);
    // Angled deluge water cannon turret nozzle + elevation handwheel!
    const dx = Math.sin(yaw), dz = Math.cos(yaw);
    addStrut(B.cPipe, x, 2.18, z, x + dx * 0.95, 2.68, z + dz * 0.95, 0.09);
    B.cRed.add(x - dz * 0.28, 1.75, z + dx * 0.28, 0.24, 0.07, 0.24, Math.PI / 2, yaw, 0);
    B.pinAmber.add(x, 2.55, z, 0.06, 0.06, 0.06);
  }
  [
    [-16.2, 46.5,  0.7], [-16.2, 78.5,  2.3],
    [ 16.2, 46.5, -0.7], [ 16.2, 78.5, -2.3],
    [-46.5, 45.5,  0.4], [ 46.5, 45.5, -0.4],
    [ -8.6, 86.5,  0.0], [  8.6, 86.5,  0.0]
  ].forEach(([fx, fz, fy]) => addFireMonitor(fx, fz, fy));
  // GB-7231 Crimson Pressurized Fire-Water Ring Main Pipelines connecting Zone E & F deluge monitors!
  for (const sx of [-16.2, 16.2]) {
    B.cRed.add(sx, 0.56, 62.5, 0.11, 32.0, 0.11, Math.PI / 2, 0, 0);
    for (let pz = 48; pz <= 76; pz += 7) B.concrete.add(sx, 0.24, pz, 0.44, 0.48, 0.34);
  }
  B.cRed.add(-31.35, 0.56, 46.0, 0.11, 30.3, 0.11, 0, 0, Math.PI / 2);
  B.cRed.add( 31.35, 0.56, 46.0, 0.11, 30.3, 0.11, 0, 0, Math.PI / 2);

  /* --- CENTRAL BOULEVARD GANTRY, STREETLAMPS, W-BEAM GUARDRAILS & FRESNEL MIST CONES --- */
  {
    const gz = 22;
    B.blue.add(-8.2, 6.2, gz, 0.55, 12.4, 0.55);
    B.blue.add( 8.2, 6.2, gz, 0.55, 12.4, 0.55);
    B.blue.add(0, 11.4, gz, 17.2, 0.42, 0.45);
    B.blue.add(0, 12.6, gz, 17.2, 0.34, 0.45);
    for (let i = -3; i <= 3; i++) addStrut(B.blue, i * 2.4 - 1.2, 11.4, gz, i * 2.4 + 1.2, 12.6, gz, 0.11);
    // Suspended Dual-Sided Overhead Arterial Directional Gantry Signboard (framed cleanly below z=45 arch!)
    const signY = 8.05;
    B.blue.add(-3.8, 9.95, gz + 0.24, 0.14, 2.7, 0.14);
    B.blue.add( 3.8, 9.95, gz + 0.24, 0.14, 2.7, 0.14);
    B.dark.add(0, signY, gz + 0.24, 9.8, 1.48, 0.20);
    const gantryMat = new THREE.MeshBasicMaterial({ map: createGantrySignTexture(), toneMapped: true });
    const gFront = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 1.38), gantryMat);
    gFront.position.set(0, signY, gz + 0.36);
    const gBack = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 1.38), gantryMat);
    gBack.rotation.y = Math.PI;
    gBack.position.set(0, signY, gz + 0.12);
    scene.add(gFront, gBack);
    addFixture(-3.6, signY + 0.86, gz + 0.48, "cyan", 0.11);
    addFixture( 0.0, signY + 0.86, gz + 0.48, "white", 0.12);
    addFixture( 3.6, signY + 0.86, gz + 0.48, "amber", 0.11);
  }

  const matMistCone = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0x84e4ff) }, uOpacity: { value: 0.075 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity;
      varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewDir;
      void main() {
        float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 2.8);
        float vert = smoothstep(0.0, 0.48, vUv.y) * smoothstep(1.0, 0.58, vUv.y);
        float a = edge * vert * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });
  const coneGeo = new THREE.ConeGeometry(4.8, 8.2, 20, 1, true);

  for (let z = -96; z <= 120; z += 13) {
    for (const side of [-7.0, 7.0]) {
      B.cDark.add(side, 3.2, z, 0.12, 6.4, 0.12);
      // Curved streetlamp arm + hooded pinpoint LED cobra head!
      B.cDark.add(side + (side < 0 ? 0.55 : -0.55), 6.45, z, 1.1, 0.10, 0.10);
      addFixture(side + (side < 0 ? 1.0 : -1.0), 6.32, z, "white", 0.13);
      (Math.abs(z) % 26 === 0 ? B.pinAmber : B.pinCyan).add(side * 0.94, 0.12, z + 6.5, 0.08, 0.06, 0.08);
    }
    if (z >= -56 && z <= 98 && Math.abs(z) % 26 === 0) {
      for (const sx of [-5.8, 5.8]) {
        const mc = new THREE.Mesh(coneGeo, matMistCone);
        mc.position.set(sx, 2.35, z);
        scene.add(mc);
      }
    }
  }
  [[-84, -52], [-40, -8], [6, 36], [48, 78], [90, 118]].forEach(([zA, zB]) => {
    const len = zB - zA, cz = (zA + zB) / 2;
    for (const sx of [-6.85, 6.85]) {
      B.cPipe.add(sx, 0.72, cz, 0.08, len, 0.08, Math.PI / 2, 0, 0);
      for (let pz = zA; pz <= zB; pz += 4.5) B.dark.add(sx, 0.42, pz, 0.10, 0.84, 0.10);
    }
  });
  // Recessed industrial road cat's-eye reflector studs down the central wet arterial median!
  for (let z = -88; z <= 112; z += 18) {
    B.dark.add(0, 0.04, z, 0.22, 0.06, 0.22);
    B.pinAmber.add(0, 0.08, z, 0.042, 0.025, 0.042);
  }

  /* --- 14 ORGANIC INTER-ZONE CURVED PROCESS PIPING WITH TANGENT-ALIGNED BOLTED FLANGE COLLARS --- */
  function addCurvedPipe(pts, radius = 0.34) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, radius, 12, false), matPipeSilver);
    m.castShadow = true;
    scene.add(m);
    for (const u of [0.20, 0.50, 0.80]) {
      const pt = curve.getPointAt(u), tan = curve.getTangentAt(u).normalize();
      _qt.setFromUnitVectors(_up, tan);
      _sc.set(radius * 1.44, 0.16, radius * 1.44);
      B.cDark.addMatrix(new THREE.Matrix4().compose(pt, _qt, _sc));
    }
  }
  addCurvedPipe([[-24, 18, -24], [-17, 18.5, -24], [-13, 13.5, -22], [-10.5, 11.2, -18]], 0.38);
  addCurvedPipe([[-24, 13, -22], [-16, 13.2, -16], [-10.5, 11.2, -12]], 0.30);
  addCurvedPipe([[16, 13, -15], [13.5, 15.5, -12], [10.5, 13.8, -8]], 0.36);
  addCurvedPipe([[26, 14, -14], [26, 16.5, -2], [26, 14.5, 12]], 0.42);
  addCurvedPipe([[32, 13.5, -14], [32, 16.0, -2], [32, 14.0, 12]], 0.34);
  addCurvedPipe([[22, 17, 20], [15, 17.5, 20], [10.5, 13.8, 22]], 0.38);
  addCurvedPipe([[-22, 14, 22], [-15, 15.0, 22], [-10.5, 13.8, 22]], 0.36);
  addCurvedPipe([[-26, 11, 30], [-26, 12.8, 42], [-25, 10.5, 50]], 0.34);
  addCurvedPipe([[-34, 11, 30], [-34, 12.8, 42], [-38, 10.5, 50]], 0.30);
  addCurvedPipe([[24, 12, 32], [24, 14.2, 42], [22, 11.2, 50]], 0.36);
  addCurvedPipe([[34, 12, 32], [36, 14.2, 42], [38, 11.5, 49]], 0.34);
  addCurvedPipe([[16, 10.5, 56], [13, 11.8, 56], [10.5, 11.2, 58]], 0.28);

  /* --- WEST COOLING TOWERS, EAST SUBSTATION & MJC CENTRAL OPS HQ --- */
  for (let i = 0; i < 4; i++) {
    const cx = -76, cz = -6 + i * 13.5;
    B.dark.add(cx, 6.2, cz, 12.5, 12.4, 11.2);
    B.blue.add(cx + 6.4, 6.2, cz, 0.35, 12.4, 11.4);
    // Illuminated cooling-tower intake louvers & warm basin mist-reflection strip along East face
    B.windowC.add(cx + 6.32, 2.4, cz, 0.08, 2.2, 8.6);
    B.blue.add(cx + 6.44, 2.4, cz, 0.14, 0.14, 9.0);
    B.yellow.add(cx, 13.2, cz - 5.6, 12.5, 0.08, 0.08);
    B.yellow.add(cx, 13.2, cz + 5.6, 12.5, 0.08, 0.08);
    B.cDark.add(cx, 14.1, cz, 3.6, 3.4, 3.6);
    addFixture(cx + 6.5, 11.6, cz, "cyan", 0.14);
    addFixture(cx + 6.5, 4.2, cz, "white", 0.13);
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

  /* --- WEST PETROCHEMICAL RAIL TANK-CAR LOADING SIDING SPUR (x = -67.5, z = 45.5..80.5) --- */
  {
    const rx = -67.5, zMin = 45.5, zMax = 80.5, rLen = zMax - zMin, zMid = (zMin + zMax) / 2;
    // Gravel ballast apron + 36 sleepers + twin matte steel parallel railway rails
    B.concrete.add(rx, 0.08, zMid, 3.6, 0.16, rLen + 1.2);
    for (let sz = zMin + 0.5; sz <= zMax - 0.5; sz += 0.96) B.dark.add(rx, 0.16, sz, 2.35, 0.12, 0.24);
    for (const ox of [-0.72, 0.72]) B.cDark.add(rx + ox, 0.26, zMid, 0.09, rLen, 0.09, Math.PI / 2, 0, 0);
    // Heavy steel rail buffer stop block + twin amber warning lamps at north dead-end (z = 45.8)
    B.yellow.add(rx, 0.92, zMin + 0.35, 2.2, 0.36, 0.26);
    addStrut(B.blue, rx - 0.72, 0.25, zMin + 1.6, rx - 0.72, 1.05, zMin + 0.35, 0.11);
    addStrut(B.blue, rx + 0.72, 0.25, zMin + 1.6, rx + 0.72, 1.05, zMin + 0.35, 0.11);
    B.pinAmber.add(rx - 0.85, 1.26, zMin + 0.35, 0.09, 0.09, 0.09);
    B.pinAmber.add(rx + 0.85, 1.26, zMin + 0.35, 0.09, 0.09, 0.09);
    // 3 Coupled Pressurized Petrochemical Rail Tank Cars (silver-white barrels + bogies + top manway domes!)
    [52.0, 62.5, 73.0].forEach((cz) => {
      B.dark.add(rx, 0.98, cz, 2.25, 0.34, 9.1);
      for (const bz of [-3.1, 3.1]) {
        B.cDark.add(rx, 0.52, cz + bz, 0.42, 2.15, 0.42, 0, 0, Math.PI / 2);
        B.dark.add(rx, 0.62, cz + bz, 2.3, 0.44, 1.7);
      }
      B.cWhite.add(rx, 2.48, cz, 1.26, 8.2, 1.26, Math.PI / 2, 0, 0);
      for (const end of [-4.1, 4.1]) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(1.24, 12, 8), matWhiteTank);
        cap.scale.set(1, 1, 0.55); cap.position.set(rx, 2.48, cz + end);
        scene.add(cap);
      }
      for (const band of [-2.4, 2.4]) B.cDark.add(rx, 2.48, cz + band, 1.32, 0.18, 1.32, Math.PI / 2, 0, 0);
      B.cDark.add(rx, 3.92, cz, 0.54, 0.48, 0.54);
      B.cRed.add(rx, 4.28, cz, 0.22, 0.10, 0.22);
      B.pinAmber.add(rx + 1.15, 1.05, cz + 4.4, 0.08, 0.08, 0.08);
    });
    // Elevated Top-Loading Steel Rack Platform + 3 Overhead Hinged Loading Arms along East flank (x = -64.4)
    const gx = rx + 3.1;
    for (const gz of [49, 57, 65, 73, 77]) B.blue.add(gx, 2.4, gz, 0.28, 4.8, 0.28);
    B.blue.add(gx, 4.35, 63.0, 2.0, 0.26, 28.4);
    B.yellow.add(gx + 0.94, 5.25, 63.0, 0.05, 0.05, 28.4);
    B.yellow.add(gx + 0.94, 4.82, 63.0, 0.04, 0.04, 28.4);
    B.cPipe.add(gx - 0.55, 5.15, 63.0, 0.16, 28.0, 0.16, Math.PI / 2, 0, 0);
    [52.0, 62.5, 73.0].forEach((cz) => {
      addStrut(B.cPipe, gx - 0.55, 5.15, cz, rx + 0.15, 4.32, cz, 0.095);
      addFixture(gx - 0.3, 5.55, cz, "white", 0.12);
    });
  }

  for (let i = 0; i < 4; i++) {
    const ex = 76, ez = -34 + i * 11.0;
    B.blue.add(ex - 5, 7.5, ez, 0.32, 15.0, 0.32);
    B.blue.add(ex + 5, 7.5, ez, 0.32, 15.0, 0.32);
    B.blue.add(ex, 14.2, ez, 11.2, 0.28, 0.28);
    B.dark.add(ex, 2.6, ez, 4.6, 5.2, 5.2);
    for (let k = -1; k <= 1; k++) B.cWhite.add(ex + k * 1.4, 6.6, ez, 0.22, 3.0, 0.22);
    addFixture(ex, 13.8, ez, "cyan", 0.13);
    addFixture(ex - 2.4, 3.8, ez + 2.7, "amber", 0.11);
  }
  // Overhead 110kV High-Voltage Substation Busbar Feeder Bridges linking East Substation into Zones C & D!
  for (const bz of [-22, -11, 14]) {
    for (const dy of [12.4, 13.8]) {
      B.cPipe.add(62, dy, bz, 0.08, 22, 0.08, 0, 0, Math.PI / 2);
      B.cWhite.add(56, dy + 0.45, bz, 0.18, 0.9, 0.18);
      B.cWhite.add(68, dy + 0.45, bz, 0.18, 0.9, 0.18);
    }
    B.blue.add(62, 7.2, bz, 0.34, 14.4, 0.34);
  }
  // Refinery Main Arterial South Gate Security Bollards & Twin Amber Beacon Gateposts (z = 114)!
  for (const gx of [-9.4, 9.4]) {
    B.concrete.add(gx, 0.45, 114, 1.5, 0.9, 1.5);
    B.blue.add(gx, 3.2, 114, 0.42, 5.2, 0.42);
    B.yellow.add(gx, 1.4, 114, 0.50, 0.22, 0.50);
    addFixture(gx, 5.9, 114, "amber", 0.15);
  }

  let radarDish = null;
  {
    // Modern Cantilevered MJC Central SCADA Operations Pavilion + Illuminated Rooftop Helipad ("H")!
    const hx = -18, hz = 94;
    B.dark.add(hx, 3.6, hz, 12.0, 7.2, 8.6);
    B.blue.add(hx, 7.4, hz, 13.0, 0.50, 9.6);
    B.yellow.add(hx, 8.2, hz - 4.6, 12.8, 0.06, 0.06);
    B.yellow.add(hx, 8.2, hz + 4.6, 12.8, 0.06, 0.06);
    // Glowing Night-Shift SCADA Glass Curtain-Wall Facade revealing interior refinery flow monitors!
    const scadaMat = new THREE.MeshBasicMaterial({ map: createScadaFacadeTexture(), toneMapped: true });
    const scadaFront = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 4.4), scadaMat);
    scadaFront.position.set(hx, 4.2, hz + 4.36);
    const scadaSide = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.2), scadaMat);
    scadaSide.rotation.y = Math.PI / 2;
    scadaSide.position.set(hx + 6.06, 4.2, hz);
    scene.add(scadaFront, scadaSide);
    // Illuminated rooftop helipad circle + H bars + 4 corner landing beacons!
    const hPad = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.62, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 2.8, 3.6), side: THREE.DoubleSide, toneMapped: false }));
    hPad.rotation.x = -Math.PI / 2; hPad.position.set(hx - 2.2, 7.72, hz);
    scene.add(hPad);
    B.yellow.add(hx - 3.0, 7.72, hz, 0.24, 0.04, 2.2);
    B.yellow.add(hx - 1.4, 7.72, hz, 0.24, 0.04, 2.2);
    B.yellow.add(hx - 2.2, 7.72, hz, 1.6, 0.04, 0.24);
    for (const [ox, oz] of [[-5.6, -4.0], [-5.6, 4.0], [1.2, -4.0], [1.2, 4.0]]) {
      B.pinCyan.add(hx + ox, 7.82, hz + oz, 0.11, 0.11, 0.11);
    }
    B.cDark.add(hx + 3.8, 8.8, hz - 1.2, 0.25, 2.4, 0.25);
    radarDish = new THREE.Group();
    radarDish.position.set(hx + 3.8, 10.2, hz - 1.2);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.32, 0.22), matPipeSilver);
    const tipL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), matPinCyan);
    tipL.position.x = 1.4;
    radarDish.add(bar, tipL);
    scene.add(radarDish);
  }
  {
    // East Cryogenic ISO Tanker-Truck Loading Gantry Bay (mirroring West SCADA HQ across z = 94 southern apron!)
    const lx = 20, lz = 94;
    B.concrete.add(lx, 0.16, lz, 14.4, 0.32, 10.6);
    for (const ox of [-6.0, 0, 6.0]) {
      for (const oz of [-4.2, 4.2]) B.blue.add(lx + ox, 3.25, lz + oz, 0.34, 6.2, 0.34);
    }
    B.blue.add(lx, 6.5, lz, 13.8, 0.52, 9.8);
    B.yellow.add(lx, 7.15, lz - 4.7, 13.4, 0.06, 0.06);
    B.yellow.add(lx, 7.15, lz + 4.7, 13.4, 0.06, 0.06);
    // Overhead stainless cryogenic drop loading arms + warm/cool bay inspection floodlights
    for (const ox of [-2.8, 2.8]) {
      B.cPipe.add(lx + ox, 5.1, lz - 1.2, 0.12, 2.4, 0.12);
      addStrut(B.cPipe, lx + ox, 4.1, lz - 1.2, lx + ox, 3.4, lz + 0.4, 0.09);
      addFixture(lx + ox, 6.1, lz, "white", 0.13);
      B.yellow.add(lx + ox, 0.45, lz - 4.5, 4.8, 0.35, 0.22);
    }
    // Parked White-and-Steel ISO Cryogenic LNG Tanker Truck inside Bay 1!
    B.dark.add(lx - 2.6, 0.92, lz + 0.2, 2.2, 0.62, 7.6);
    B.cWhite.add(lx - 2.6, 2.25, lz - 0.6, 1.08, 6.4, 1.08, Math.PI / 2, 0, 0);
    B.cDark.add(lx - 2.6, 2.25, lz - 2.8, 1.16, 0.18, 1.16, Math.PI / 2, 0, 0);
    B.cDark.add(lx - 2.6, 2.25, lz + 1.6, 1.16, 0.18, 1.16, Math.PI / 2, 0, 0);
    B.dark.add(lx - 2.6, 1.95, lz + 3.45, 2.1, 1.95, 1.7);
    B.windowC.add(lx - 2.6, 2.28, lz + 4.32, 1.72, 0.56, 0.08);
    B.pinAmber.add(lx - 3.35, 2.95, lz + 3.8, 0.09, 0.09, 0.09);
    B.pinAmber.add(lx - 1.85, 2.95, lz + 3.8, 0.09, 0.09, 0.09);
    B.pinRed.add(lx - 3.3, 1.0, lz - 3.7, 0.10, 0.10, 0.10);
    B.pinRed.add(lx - 1.9, 1.0, lz - 3.7, 0.10, 0.10, 0.10);
  }

  /* --- 360° ENDLESS PETROCHEMICAL SKYLINE + NINGBO BAY CABLE-STAYED BRIDGE --- */
  (function buildMegaSkyline() {
    let seed = 202612179;
    const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const isNearCam = (px, pz, pad = 30) => clearCams.some((c) => Math.hypot(px - c[0], pz - c[2]) < pad);

    addPipeCorridor(-176, -108, 176, -108, 2, 8.5, 4.6, 8);
    addPipeCorridor(-192, -148, 192, -148, 2, 8.8, 4.6, 8);
    addPipeCorridor(-210, -196, 210, -196, 2, 9.2, 4.4, 6);
    addPipeCorridor(-94, -182, -94, 102, 2, 9.2, 4.4, 8);
    addPipeCorridor( 94, -182,  94, 102, 2, 9.2, 4.4, 8);

    // Authentic Weathered Titanium & Dark-Slate Refinery Flare & Exhaust Stacks (ZERO toy candy-cane barber poles!)
    const chimneys = [
      [-76, -96, 68, true,  false], [ 80, -102, 74, true,  false],
      [-118, -42, 62, false, false], [122, -46, 66, true,  false],
      [-102, 48, 58, false, false], [108, 52, 62, false, false],
      [-28, -148, 76, true,  true], [ 38, -158, 70, false, true],
      [-144, 14, 58, false, false], [148, -10, 64, false, false]
    ];
    chimneys.forEach(([fx, fz, h, hasFlare, subtleAvi], idx) => {
      const segs = 10, segH = h / segs;
      for (let s = 0; s < segs; s++) {
        const r = 1.42 - s * 0.052;
        // Only the 2 distant coastal aviation chimneys carry subtle top-only muted oxide bands (like Photo 1!)
        const batch = (subtleAvi && s >= 7 && s % 2 === 1) ? B.cRed : (s >= 8 ? B.cDark : B.cClad);
        batch.add(fx, s * segH + segH / 2, fz, r, segH, r);
      }
      if (hasFlare) addFlareFlame(fx, h + 0.4, fz, idx * 1.1);
      else steamAnchors.push(new THREE.Vector3(fx, h + 0.8, fz));
      addBeacon(fx, h + 1.1, fz, idx * 0.9, 0.18);
    });

    // 240 Endless Multi-Ring Illuminated Refinery Columns & Open Slate Lattice Frames (keeping clear central bay vista!)
    for (let i = 0; i < 240; i++) {
      const ang = (i / 240) * Math.PI * 2 + (rand() - 0.5) * 0.05;
      const ring = i % 4 === 0 ? 78 + rand() * 44 : i % 4 === 1 ? 122 + rand() * 62 : i % 4 === 2 ? 184 + rand() * 88 : 272 + rand() * 140;
      const tx = Math.cos(ang) * ring, tz = Math.sin(ang) * ring;
      // Preserve clean Photo-1 central infinity sightline + unobstructed telephoto camera corridors + West Rail Siding!
      if ((Math.abs(tx) < 68 && tz > 74) || (tx > -78 && tx < -56 && tz > 39 && tz < 86) || (Math.abs(tx) < 22 && tz < -75) || tz < -205 || isNearCam(tx, tz, 46)) continue;

      const h = 16 + rand() * 48, r = 1.1 + rand() * 2.0;
      B.cClad.add(tx, h / 2, tz, r, h, r);
      const decks = 4 + Math.floor(rand() * 4);
      for (let d = 1; d <= decks; d++) {
        const dy = 3.2 + (d / decks) * (h - 4.2);
        B.cDark.add(tx, dy, tz, r + 0.78, 0.16, r + 0.78);
        const lb = rand() < 0.22 ? B.pinAmber : rand() < 0.78 ? B.pinWhite : B.pinCyan;
        lb.add(tx + r + 0.65, dy + 0.22, tz, 0.14, 0.14, 0.14);
        lb.add(tx - r - 0.65, dy + 0.22, tz, 0.14, 0.14, 0.14);
      }
      if (h > 44) addBeacon(tx, h + 1.0, tz, rand() * 6.28, 0.14);

      const sx = tx + r + 3.6, sw = 4.8 + rand() * 6.2, sh = h * (0.48 + rand() * 0.32);
      for (const ox of [-sw / 2, sw / 2]) for (const oz of [-sw / 2, sw / 2]) B.blue.add(sx + ox, sh / 2, tz + oz, 0.22, sh, 0.22);
      const floors = 4 + Math.floor(rand() * 4);
      for (let f = 1; f <= floors; f++) {
        const fy = (f / floors) * sh;
        B.blue.add(sx, fy, tz - sw / 2, sw, 0.18, 0.18);
        B.blue.add(sx, fy, tz + sw / 2, sw, 0.18, 0.18);
        (rand() < 0.20 ? B.pinAmber : B.pinWhite).add(sx, fy - 0.16, tz + sw / 2 + 0.14, 0.14, 0.14, 0.14);
      }
    }

    // 65 Distant Floodlit Industrial Compressor Halls (with rooftop skylight monitors, steel parapets & HVAC chillers!) + 36 Distant Storage Tanks
    for (let i = 0; i < 65; i++) {
      const ang = (i / 65) * Math.PI * 2 + 0.14, dist = 88 + rand() * 145;
      const bx = Math.cos(ang) * dist, bz = Math.sin(ang) * dist;
      if ((Math.abs(bx) < 68 && bz > 72) || (bx > -80 && bx < -55 && bz > 38 && bz < 88) || (Math.abs(bx) < 18 && bz < -90) || bz < -200 || isNearCam(bx, bz, 40)) continue;
      const bw = 11 + rand() * 16, bh = 5.5 + rand() * 8.0, bd = 8 + rand() * 12;
      B.dark.add(bx, bh / 2, bz, bw, bh, bd);
      // Steel roof parapet rim + central skylight monitor ridge + twin galvanized rooftop HVAC vents!
      B.blue.add(bx, bh + 0.22, bz, bw + 0.4, 0.42, bd + 0.4);
      B.dark.add(bx, bh + 0.95, bz, bw * 0.72, 1.15, bd * 0.34);
      B.windowC.add(bx, bh + 0.96, bz + bd * 0.18, bw * 0.66, 0.36, 0.08);
      B.cPipe.add(bx - bw * 0.24, bh + 1.05, bz - bd * 0.24, 0.75, 1.5, 0.75);
      B.cPipe.add(bx + bw * 0.24, bh + 1.05, bz - bd * 0.24, 0.75, 1.5, 0.75);
      B.windowC.add(bx, bh * 0.72, bz + bd / 2 + 0.1, bw * 0.80, 0.34, 0.10);
      B.windowA.add(bx, bh * 0.38, bz + bd / 2 + 0.1, bw * 0.58, 0.24, 0.10);
    }
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2 + 0.22, dist = 94 + rand() * 110;
      const tx = Math.cos(ang) * dist, tz = Math.sin(ang) * dist;
      if ((Math.abs(tx) < 68 && tz > 70) || (tx > -80 && tx < -55 && tz > 38 && tz < 88) || (Math.abs(tx) < 22 && tz < -85) || tz < -198 || isNearCam(tx, tz, 32)) continue;
      const r = 4.2 + rand() * 3.0, h = 9.5 + rand() * 5.0;
      B.cWhite.add(tx, h / 2, tz, r, h, r);
      B.pinCyan.add(tx, h + 0.45, tz, 0.13, 0.13, 0.13);
    }

    // 6,000 Razor-Crisp Pinpoint Coastal Refinery Horizon Micro-Lights (strictly outside central boulevard & open harbor water!)
    for (let i = 0; i < 6000; i++) {
      const ang = rand() * Math.PI * 2;
      const isBelt = i >= 3800;
      const dist = isBelt ? 170 + rand() * 270 : 72 + rand() * 210;
      const lx = Math.cos(ang) * dist, lz = Math.sin(ang) * dist;
      if (Math.abs(lx) < 48 && lz > 86) continue;
      if (lx > -78 && lx < -56 && lz > 40 && lz < 86) continue;
      if (Math.abs(lx) < 28 && lz < -68) continue;
      if (lz < -202 && lz > -360) continue;
      const isFarCoast = lz <= -360;
      const ly = isFarCoast ? 0.9 + rand() * 4.0 : isBelt ? 0.9 + rand() * 7.5 : 1.2 + Math.pow(rand(), 2.4) * 14.5;
      const sz = isBelt ? 0.12 + rand() * 0.16 : 0.11 + rand() * 0.15;
      const pick = rand();
      if (pick < 0.22) B.pinAmber.add(lx, ly, lz, sz, sz, sz);
      else if (pick < 0.76) B.pinWhite.add(lx, ly, lz, sz, sz, sz);
      else B.pinCyan.add(lx, ly, lz, sz, sz, sz);
    }

    // Distant Port Industrial Silhouette Ring (strictly on solid land south of z = -192 coastal seawall!)
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2 + 0.04, d = 235 + rand() * 55;
      const bx = Math.cos(a) * d, bz = Math.sin(a) * d;
      if ((Math.abs(bx) < 75 && bz > 110) || (Math.abs(bx) < 118 && bz < -170) || bz < -192) continue;
      const w = 16 + rand() * 24, h = 8 + rand() * 20, dep = 12 + rand() * 14;
      B.dark.add(bx, h / 2, bz, w, h, dep);
      if (i % 4 === 0) {
        B.blue.add(bx, h + 12, bz, 1.4, 24, 1.4);
        B.blue.add(bx + 8, h + 22, bz, 18, 1.1, 1.1);
        B.pinAmber.add(bx + 15, h + 22.8, bz, 0.34, 0.34, 0.34);
      }
    }
    // 4 Authentic Grounded Ningbo Port Container Gantry Cranes planted on solid quay aprons flanking LNG berths!
    for (const gx of [-174, -154, 154, 174]) {
      const gz = -189;
      for (const ox of [-3.2, 3.2]) {
        B.blue.add(gx + ox, 12.5, gz + 2.4, 0.72, 25, 0.72);
        B.blue.add(gx + ox, 12.5, gz - 2.4, 0.72, 25, 0.72);
      }
      B.blue.add(gx, 24.4, gz - 5.5, 1.4, 1.2, 26.0);
      addStrut(B.cPipe, gx, 29.5, gz, gx, 24.8, gz - 18.0, 0.14);
      addStrut(B.cPipe, gx, 29.5, gz, gx, 24.8, gz + 6.5, 0.14);
      B.blue.add(gx, 27.2, gz, 6.8, 5.2, 0.65);
      addFixture(gx, 24.0, gz - 12.0, "amber", 0.22);
      addBeacon(gx, 30.2, gz, gx * 0.04, 0.20);
    }
    // Reinforced Coastal Ningbo Bay Quay Seawall (z = -196) + Twin Marine LNG Unloading Jetty Arms!
    B.concrete.add(0, 1.1, -196, 420, 2.2, 5.2);
    for (let qx = -198; qx <= 198; qx += 18) {
      B.cDark.add(qx, 2.55, -198.0, 0.24, 0.72, 0.24);
      if (Math.abs(qx) > 14 && qx % 36 === 0) addFixture(qx, 4.6, -196.4, "cyan", 0.18);
    }
    for (const jx of [-136, 136]) {
      B.concrete.add(jx, 1.4, -214, 9.5, 2.8, 34.0);
      B.blue.add(jx, 5.2, -226, 6.4, 5.6, 4.4);
      // Twin articulated stainless LNG marine loading arms extending over berth!
      for (const ox of [-1.6, 1.6]) {
        addStrut(B.cPipe, jx + ox, 3.2, -225, jx + ox, 11.4, -227.5, 0.22);
        addStrut(B.cPipe, jx + ox, 11.4, -227.5, jx + ox, 8.2, -232.0, 0.18);
      }
      addFixture(jx, 8.6, -226, "amber", 0.22);
    }
    // Twin Ningbo Bay Shipping Channel Entrance Signal Towers flanking the open quay waterway!
    for (const sx of [-106, 106]) {
      B.concrete.add(sx, 1.4, -195.5, 4.2, 2.8, 4.2);
      for (const ox of [-1.2, 1.2]) for (const oz of [-1.2, 1.2]) B.blue.add(sx + ox, 9.2, -195.5 + oz, 0.24, 13.2, 0.24);
      B.dark.add(sx, 16.2, -195.5, 3.2, 1.8, 3.2);
      addFixture(sx, 17.6, -195.5, sx > 0 ? "cyan" : "amber", 0.26);
      addBeacon(sx, 18.4, -195.5, sx * 0.03, 0.24);
    }

    const bz = -248, deckY = 15.5;
    B.dark.add(0, deckY, bz, 440, 1.4, 4.8);
    for (let bx = -210; bx <= 210; bx += 9) B.pinAmber.add(bx, deckY + 1.3, bz + 1.6, 0.24, 0.24, 0.24);
    // Monumental 84m Twin Diamond A-Pylons with 12 Pairs of Silver Stay-Cables & Pylon Uplights!
    for (const px of [-68, 68]) {
      addStrut(B.blue, px - 7.5, 0, bz, px - 1.4, 84, bz, 1.35);
      addStrut(B.blue, px + 7.5, 0, bz, px + 1.4, 84, bz, 1.35);
      B.blue.add(px, 28, bz, 11.2, 1.4, 1.4);
      B.blue.add(px, 54, bz, 7.2, 1.2, 1.2);
      B.blue.add(px, 74, bz, 4.2, 1.0, 1.0);
      addFixture(px, 55.2, bz + 1.0, "white", 0.28);
      addFixture(px, 75.2, bz + 1.0, "cyan", 0.24);
      addBeacon(px, 85.8, bz, px * 0.04, 0.48);
      for (let c = 1; c <= 12; c++) {
        const span = c * 6.8, topY = 80 - c * 2.8;
        addStrut(B.cPipe, px, topY, bz, px - span, deckY + 0.8, bz, 0.085);
        addStrut(B.cPipe, px, topY, bz, px + span, deckY + 0.8, bz, 0.085);
      }
    }

    // Delicate Far-Northern Ningbo Bay Distant Harbor Lights & Misty Coastal Spires (z = -472..-538, ZERO boxy blocks!)
    for (let cx = -340; cx <= 340; cx += 22) {
      const inBridgeBay = Math.abs(cx) < 102;
      const cz = -472 - rand() * 64;
      if (!inBridgeBay && rand() < 0.65) {
        const sh = 2.4 + rand() * 4.4;
        B.cBlue.add(cx, sh / 2, cz, 1.3 + rand() * 1.4, sh, 1.3 + rand() * 1.4);
      }
      (rand() < 0.52 ? B.pinAmber : B.pinWhite).add(cx + (rand() - 0.5) * 6, 1.2 + rand() * 2.4, cz + 3, 0.24, 0.24, 0.24);
      if (!inBridgeBay && rand() < 0.35) {
        B.pinCyan.add(cx + 4, 2.2 + rand() * 3.0, cz + 2, 0.22, 0.22, 0.22);
      }
    }
  })();

  // Flush all instanced architectural batches in ~18 ultra-fast GPU draw calls!
  Object.values(B).forEach((batch) => batch.flush(scene));

  /* --- LIVE BOULEVARD PATROL SHUTTLES (Human Scale + Real Headlights Mirroring in Wet Asphalt!) --- */
  const shuttles = [];
  function createShuttle(laneX, dirZ, startZ, speed) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.05, 3.8), matDarkSteel);
    body.position.y = 0.72;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.65, 1.8), matWhiteTank);
    cab.position.set(0, 1.45, dirZ * 0.25);
    const hlL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), matPinWhite);
    const hlR = hlL.clone();
    hlL.position.set(-0.56, 0.72, dirZ * 1.94); hlR.position.set(0.56, 0.72, dirZ * 1.94);
    const tlL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), matPinRed);
    const tlR = tlL.clone();
    tlL.position.set(-0.56, 0.78, -dirZ * 1.94); tlR.position.set(0.56, 0.78, -dirZ * 1.94);
    const roofLight = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), matPinAmber);
    roofLight.position.set(0, 1.88, dirZ * 0.2);
    const beam = new THREE.PointLight(0xeef6ff, 20, 22, 1.8);
    beam.position.set(0, 1.2, dirZ * 3.2);
    g.add(body, cab, hlL, hlR, tlL, tlR, roofLight, beam);
    g.position.set(laneX, 0, startZ);
    scene.add(g);
    shuttles.push({ group: g, laneX, dirZ, z: startZ, speed });
  }
  createShuttle( 2.8, -1,  28, 11.5);
  createShuttle(-2.8,  1, -78, 10.2);

  /* --- 2 SLOW-GLIDING ILLUMINATED NINGBO BAY LNG SUPERTANKER SHIPS (Living Coastal Horizon!) --- */
  const bayShips = [];
  function createLngShip(startX, zPos, dirX, speed) {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(28, 2.8, 5.4), matDarkSteel);
    hull.position.y = 1.4;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.8, 4.4), matWhiteTank);
    bridge.position.set(-dirX * 10.5, 5.0, 0);
    g.add(hull, bridge);
    // 4 Moss-type LNG spherical cargo domes along the tanker deck!
    for (let d = 0; d < 4; d++) {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.1, 14, 10), matWhiteTank);
      dome.position.set(-4.5 + d * 4.8, 3.3, 0);
      g.add(dome);
    }
    const navW = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), matPinWhite);
    navW.position.set(-dirX * 10.5, 8.2, 0);
    const navR = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), matPinRed);
    navR.position.set(dirX * 13.8, 3.2, 1.8);
    const deckA = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), matPinAmber);
    deckA.position.set(0, 5.6, 0);
    // Warm bridge cabin window band + subtle luminous maritime stern wake ribbon!
    const cabWin = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.52, 4.52), B.windowA.mat);
    cabWin.position.set(-dirX * 10.5, 6.2, 0);
    const wakeMat = new THREE.MeshBasicMaterial({ color: 0x8ad8f4, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(24, 3.2), wakeMat);
    wake.rotation.x = -Math.PI / 2;
    wake.position.set(-dirX * 26.0, 0.16, 0);
    g.add(navW, navR, deckA, cabWin, wake);
    g.position.set(startX, 0, zPos);
    scene.add(g);
    bayShips.push({ group: g, x: startX, dirX, speed });
  }
  createLngShip(-95, -282,  1, 4.2);
  createLngShip(110, -326, -1, 3.6);
  // Subtle Photo-3 mid-deck refinery steam-trap vent wisps across Zones A, B, C, D!
  [[-36, 22, -26], [24, 19, -20], [-30, 17, 22], [30, 24, 22]].forEach(([sx, sy, sz]) => {
    steamAnchors.push(new THREE.Vector3(sx, sy, sz));
  });

  /* --- 4 NINGBO BAY SHIPPING CHANNEL MARITIME NAVIGATION BUOYS (Starboard Emerald & Port Ruby!) --- */
  const matBuoyGreen = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.55, 5.2, 3.2), toneMapped: false });
  [
    [-108, -226, false], [ 108, -226, true],
    [-124, -296, false], [ 124, -296, true]
  ].forEach(([bx, bz, isGreen]) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.2, 1.8, 10), isGreen ? matTealMotor : matRedPaint);
    base.position.set(bx, 0.9, bz);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 2.4, 8), matDarkSteel);
    mast.position.set(bx, 2.9, bz);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), isGreen ? matBuoyGreen : matPinRed);
    light.position.set(bx, 4.2, bz);
    scene.add(base, mast, light);
  });

  /* --- 4 ILLUMINATED EMERALD PETROCHEMICAL EMERGENCY SAFETY SHOWER / EYEWASH STATIONS AT ARTERIAL JUNCTIONS --- */
  [[-12.2, -3.5], [12.2, -3.5], [-12.2, 41.5], [12.2, 41.5]].forEach(([sx, sz]) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.24, 1.3), matConcrete);
    pad.position.set(sx, 0.12, sz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.75, 8), matTealMotor);
    pole.position.set(sx, 1.5, sz);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.08), matTealMotor);
    arm.position.set(sx + (sx < 0 ? 0.30 : -0.30), 2.55, sz);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), matBuoyGreen);
    beacon.position.set(sx, 2.98, sz);
    scene.add(pad, pole, arm, beacon);
  });

  /* --- LIVE MOVING HIGHWAY TRAFFIC LIGHTS GLIDING ACROSS NINGBO BAY CABLE-STAYED BRIDGE (z = -248) --- */
  const bridgeCars = [];
  const carHeadGeo = new THREE.SphereGeometry(0.28, 6, 6);
  for (let i = 0; i < 10; i++) {
    const dirX = i % 2 === 0 ? 1 : -1;
    const x0 = -195 + (i / 10) * 390;
    const g = new THREE.Group();
    const head = new THREE.Mesh(carHeadGeo, dirX > 0 ? matPinWhite : matPinAmber);
    const tail = new THREE.Mesh(carHeadGeo, matPinRed);
    tail.position.x = -dirX * 1.4;
    g.add(head, tail);
    g.position.set(x0, 16.55, -248 + (dirX > 0 ? 1.1 : -1.1));
    scene.add(g);
    bridgeCars.push({ group: g, x: x0, dirX, speed: 12.5 + (i % 3) * 3.8 });
  }

  /* --- DISTANT NINGBO HARBOR HEADLAND LIGHTHOUSE WITH SWEEPING VOLUMETRIC BEACON BEAM --- */
  const lighthousePivot = new THREE.Group();
  {
    const lx = -196, lz = -292;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 22, 12), matWhiteTank);
    tower.position.set(lx, 11, lz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.4, 12), matDarkSteel);
    cap.position.set(lx, 22.8, lz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), matPinWhite);
    bulb.position.set(lx, 23.2, lz);
    scene.add(tower, cap, bulb);

    lighthousePivot.position.set(lx, 23.2, lz);
    const beamCone = new THREE.Mesh(new THREE.ConeGeometry(16, 115, 20, 1, true), matVolBeam);
    beamCone.rotation.z = -Math.PI / 2;
    beamCone.position.x = 57.5;
    lighthousePivot.add(beamCone);
    scene.add(lighthousePivot);
  }

  /* --- 2 ANIMATED PETROCHEMICAL SAFETY WINDSOCK MASTS (SCADA HQ Roof & Zone E Tank Farm!) --- */
  const windsocks = [];
  const matSockRed = new THREE.MeshStandardMaterial({ color: 0xe84d2a, roughness: 0.65, metalness: 0.08, side: THREE.DoubleSide });
  const matSockWht = new THREE.MeshStandardMaterial({ color: 0xe6eff4, roughness: 0.65, metalness: 0.08, side: THREE.DoubleSide });
  [[-13.5, 7.6, 97.6, 4.6], [-45.5, 0.2, 74.5, 8.2]].forEach(([wx, wy, wz, mh]) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, mh, 8), matPipeSilver);
    mast.position.set(wx, wy + mh / 2, wz);
    scene.add(mast);
    const pivot = new THREE.Group();
    pivot.position.set(wx, wy + mh - 0.15, wz);
    for (let seg = 0; seg < 4; seg++) {
      const r1 = 0.28 - seg * 0.045, r2 = 0.28 - (seg + 1) * 0.045;
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, 0.42, 10, 1, true), seg % 2 === 0 ? matSockRed : matSockWht);
      cone.rotation.z = -Math.PI / 2;
      cone.position.x = 0.24 + seg * 0.42;
      pivot.add(cone);
    }
    scene.add(pivot);
    windsocks.push(pivot);
  });

  return {
    ground,
    groundMat,
    outerApron,
    harborWaterMat,
    matVolBeam,
    matMistCone,
    beacons,
    flares,
    fluePlumes,
    steamAnchors,
    fanRotors,
    siloHighlights,
    shuttles,
    bayShips,
    bridgeCars,
    lighthousePivot,
    radarDish,
    craneTrolley,
    craneHook,
    windsocks
  };
}
