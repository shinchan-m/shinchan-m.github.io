/**
 * MJC // KNOWLEDGE REFINERY — Procedural PBR Texture Suite & WebGL2 HDR Bloom Composer
 * Zero external asset dependencies · True HalfFloat HDR Selective Bloom + Anamorphic Glare + ACES Filmic
 */
import * as THREE from "./vendor/three.module.min.js";

/* ==========================================================
 * 1. Procedural High-Resolution PBR Textures (Zero Plastic!)
 * ========================================================== */

/** Riveted brushed stainless-steel industrial cladding (Albedo + Bump + Roughness) */
export function createCladdingTextures() {
  const w = 512, h = 512;

  const cAlb = document.createElement("canvas");
  cAlb.width = w; cAlb.height = h;
  const gA = cAlb.getContext("2d");

  const cBump = document.createElement("canvas");
  cBump.width = w; cBump.height = h;
  const gB = cBump.getContext("2d");

  const cRough = document.createElement("canvas");
  cRough.width = w; cRough.height = h;
  const gR = cRough.getContext("2d");

  // Base brushed silver aluminum alloy
  gA.fillStyle = "#b5c6d4";
  gA.fillRect(0, 0, w, h);
  gB.fillStyle = "#808080";
  gB.fillRect(0, 0, w, h);
  gR.fillStyle = "#424242"; // ~0.26 base roughness
  gR.fillRect(0, 0, w, h);

  // Horizontal brushed aluminum cladding courses (8 bands)
  const bands = 8;
  const bh = h / bands;
  for (let i = 0; i < bands; i++) {
    const y = i * bh;
    // Slight panel-to-panel tonal & roughness variation like real sheet cladding!
    const shade = 166 + ((i * 37) % 24);
    const rShade = 48 + ((i * 29) % 34);
    gA.fillStyle = `rgb(${shade}, ${shade + 16}, ${shade + 28})`;
    gA.fillRect(0, y + 2, w, bh - 3);
    gR.fillStyle = `rgb(${rShade}, ${rShade}, ${rShade})`;
    gR.fillRect(0, y + 2, w, bh - 3);

    // Fine anisotropic horizontal brush lines
    for (let s = 0; s < 42; s++) {
      const sy = y + 3 + ((s * 17 + i * 11) % (bh - 5));
      gA.fillStyle = s % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(18,32,46,0.06)";
      gA.fillRect(0, sy, w, 1);
      gR.fillStyle = s % 2 === 0 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
      gR.fillRect(0, sy, w, 1);
    }

    // Deep horizontal panel seam + metallic bevel highlight
    gA.fillStyle = "#3c4f60";
    gA.fillRect(0, y, w, 2);
    gA.fillStyle = "rgba(235, 248, 255, 0.35)";
    gA.fillRect(0, y + 2, w, 1);

    gB.fillStyle = "#222222";
    gB.fillRect(0, y, w, 2);
    gB.fillStyle = "#c8c8c8";
    gB.fillRect(0, y + 2, w, 2);

    gR.fillStyle = "#b8b8b8";
    gR.fillRect(0, y, w, 3);

    // Vertical staggered sheet joints & bolt rivets
    const offset = (i % 2) * 64;
    for (let x = offset; x < w; x += 128) {
      gA.fillStyle = "#485d70";
      gA.fillRect(x, y, 2, bh);
      gB.fillStyle = "#303030";
      gB.fillRect(x, y, 2, bh);
      // Rivet dots beside vertical seam
      for (let ry = y + 9; ry < y + bh - 6; ry += 14) {
        gB.fillStyle = "#e0e0e0";
        gB.fillRect(x + 5, ry, 2, 2);
        gB.fillRect((x - 6 + w) % w, ry, 2, 2);
      }
    }
  }

  const wrap = (canvas, isColor) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 5);
    tex.anisotropy = 8;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: wrap(cAlb, true),
    bumpMap: wrap(cBump, false),
    roughnessMap: wrap(cRough, false)
  };
}

/** Weathered Prussian-Blue structural I-beam epoxy texture */
export function createBlueSteelRoughness() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#5a5a5a";
  ctx.fillRect(0, 0, 256, 256);
  let seed = 918273;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 650; i++) {
    const v = 58 + Math.floor(rnd() * 68);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 14, 1 + rnd() * 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 4);
  return tex;
}

/** Rain-wet industrial asphalt avenue + 6 marked refinery pads + matching specular puddle roughness map */
export function createRefineryGroundTextures() {
  const S = 2048;
  const cAlb = document.createElement("canvas");
  cAlb.width = S; cAlb.height = S;
  const ctx = cAlb.getContext("2d");

  const cRough = document.createElement("canvas");
  cRough.width = S; cRough.height = S;
  const rtx = cRough.getContext("2d");

  // Dark slate wet industrial concrete base
  ctx.fillStyle = "#0b141c";
  ctx.fillRect(0, 0, S, S);
  rtx.fillStyle = "#888888"; // moderately rough concrete
  rtx.fillRect(0, 0, S, S);

  // Subtle wet rain puddle blotches for authentic night specular reflection variation!
  let seed = 442299;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 140; i++) {
    const px = rnd() * S, py = rnd() * S, rad = 40 + rnd() * 150;
    const g = rtx.createRadialGradient(px, py, 4, px, py, rad);
    g.addColorStop(0, "rgba(28,28,28,0.68)"); // mirror-wet low roughness!
    g.addColorStop(1, "rgba(136,136,136,0)");
    rtx.fillStyle = g;
    rtx.beginPath(); rtx.arc(px, py, rad, 0, Math.PI * 2); rtx.fill();
  }

  // Concrete slab expansion joints
  ctx.strokeStyle = "rgba(125, 178, 212, 0.065)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= S; i += 48) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke();
  }

  // World coordinate [-170..+170] -> Canvas [0..2048]
  const wx = (x) => ((x + 170) / 340) * S;
  const wz = (z) => ((z + 170) / 340) * S;
  const ws = (d) => (d / 340) * S;

  // 6 Major Hero Refinery Unit Pads with crisp safety-yellow perimeter borders!
  const pads = [
    { x: -28, z: -24, w: 38, d: 34, label: "ZONE-A // JUC" },
    { x:  30, z: -22, w: 42, d: 34, label: "ZONE-C // REDIS" },
    { x: -30, z:  22, w: 38, d: 34, label: "ZONE-B // INNODB" },
    { x:  30, z:  22, w: 40, d: 34, label: "ZONE-D // MCP-AI" },
    { x: -28, z:  62, w: 38, d: 32, label: "ZONE-E // INFRA" },
    { x:  30, z:  62, w: 40, d: 32, label: "ZONE-F // SYS-DES" }
  ];

  pads.forEach((p) => {
    const px = wx(p.x - p.w / 2);
    const pz = wz(p.z - p.d / 2);
    const pw = ws(p.w);
    const pd = ws(p.d);
    ctx.fillStyle = "rgba(28, 49, 64, 0.44)";
    ctx.fillRect(px, pz, pw, pd);
    // Crisp safety yellow industrial perimeter border
    ctx.strokeStyle = "rgba(242, 188, 56, 0.42)";
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 3, pz + 3, pw - 6, pd - 6);
    // Subtle inner cyan concrete drain lines
    ctx.strokeStyle = "rgba(108, 224, 255, 0.14)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 12, pz + 12, pw - 24, pd - 24);
    // Crisp stenciled industrial zone paint marking on concrete apron corner!
    ctx.save();
    ctx.fillStyle = "rgba(242, 188, 56, 0.34)";
    ctx.font = "600 16px monospace";
    ctx.fillText(p.label, px + 16, pz + pd - 16);
    ctx.restore();
    // Slightly wetter concrete sheen inside unit pads
    rtx.fillStyle = "rgba(52, 52, 52, 0.55)";
    rtx.fillRect(px, pz, pw, pd);
  });

  // Main Zhenhai Arterial Asphalt Boulevard down X = 0 (width 13m)
  const roadX = wx(-6.5);
  const roadW = ws(13);
  ctx.fillStyle = "#060c12";
  ctx.fillRect(roadX, 0, roadW, S);
  // Wet sheen on central boulevard asphalt!
  rtx.fillStyle = "#2c2c2c";
  rtx.fillRect(roadX, 0, roadW, S);

  // Crisp bright white road edge shoulders
  ctx.fillStyle = "rgba(218, 242, 255, 0.52)";
  ctx.fillRect(roadX + 4, 0, 3, S);
  ctx.fillRect(roadX + roadW - 7, 0, 3, S);
  // Double amber/yellow central arterial dashed lines
  ctx.fillStyle = "rgba(246, 198, 72, 0.65)";
  const midX = wx(0);
  for (let y = 0; y < S; y += 36) {
    ctx.fillRect(midX - 2, y, 4, 18);
  }

  // 3 East-West Cross Service Roads at Z = -46, Z = 0, Z = 42, Z = 84
  [-46, 0, 42, 84].forEach((cz) => {
    const ry = wz(cz - 4.2);
    const rh = ws(8.4);
    ctx.fillStyle = "#060c12";
    ctx.fillRect(0, ry, S, rh);
    rtx.fillStyle = "#323232";
    rtx.fillRect(0, ry, S, rh);
    ctx.fillStyle = "rgba(204, 236, 252, 0.28)";
    ctx.fillRect(0, ry + 3, S, 2);
    ctx.fillRect(0, ry + rh - 5, S, 2);
    // Crisp crosswalk stripes across central boulevard intersection
    ctx.fillStyle = "rgba(220, 242, 255, 0.30)";
    for (let sx = roadX + 8; sx < roadX + roadW - 10; sx += 11) {
      ctx.fillRect(sx, ry - 12, 5, 10);
      ctx.fillRect(sx, ry + rh + 2, 5, 10);
    }
  });

  // Outer perimeter service ring roads at X = ±58
  [-58, 58].forEach((cx) => {
    const rx = wx(cx - 3.6);
    const rw = ws(7.2);
    ctx.fillStyle = "#070d14";
    ctx.fillRect(rx, 0, rw, S);
    rtx.fillStyle = "#383838";
    rtx.fillRect(rx, 0, rw, S);
  });

  const map = new THREE.CanvasTexture(cAlb);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;

  const roughnessMap = new THREE.CanvasTexture(cRough);
  roughnessMap.anisotropy = 8;

  return { map, roughnessMap };
}

/** 3 Hasselblad Nocturnal Sky Dome Gradients (Steel-Teal Night / Storm Rain / 5:30 AM Cobalt Blue-Hour) */
export function createSkyTexture(mood = "night") {
  const sc = document.createElement("canvas");
  sc.width = 32; sc.height = 256;
  const ctx = sc.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  if (mood === "dawn") {
    g.addColorStop(0.00, "#040a18");
    g.addColorStop(0.24, "#0b1f3b");
    g.addColorStop(0.39, "#183c63");
    g.addColorStop(0.47, "#3a4b62");
    g.addColorStop(0.502, "#6c524a"); // Subtle Ningbo harbor 5:30 AM rose-amber pre-dawn horizon whisper!
    g.addColorStop(0.545, "#192638"); // Smooth transition into twilight ground haze
    g.addColorStop(1.00, "#0e1a2b");
  } else if (mood === "rain") {
    g.addColorStop(0.00, "#010306");
    g.addColorStop(0.32, "#030a12");
    g.addColorStop(0.45, "#061724");
    g.addColorStop(0.50, "#0c2739");
    g.addColorStop(0.535, "#05121d");
    g.addColorStop(1.00, "#05121d");
  } else {
    g.addColorStop(0.00, "#010509");
    g.addColorStop(0.32, "#030d18");
    g.addColorStop(0.45, "#082032");
    g.addColorStop(0.50, "#11364d");
    g.addColorStop(0.535, "#071a27");
    g.addColorStop(1.00, "#071a27");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(sc);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Smooth radial alpha feather map so the outer ground apron dissolves invisibly into horizon mist */
export function createRadialFadeAlpha() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(128, 128, 36, 128, 128, 126);
  g.addColorStop(0.00, "#ffffff");
  g.addColorStop(0.42, "#ffffff");
  g.addColorStop(0.76, "#555555");
  g.addColorStop(1.00, "#000000");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/** Multi-lobe soft wispy refinery steam cloud texture (zero round bokeh dots!) */
export function createSteamTexture() {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  const puffs = [
    [64, 64, 54, 0.16],
    [46, 56, 38, 0.12],
    [82, 58, 36, 0.11],
    [58, 78, 34, 0.10],
    [74, 44, 30, 0.09]
  ];
  for (const [x, y, r, a] of puffs) {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0.0, `rgba(182, 218, 238, ${a})`);
    g.addColorStop(0.48, `rgba(118, 168, 198, ${a * 0.48})`);
    g.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ==========================================================
 * 2. True WebGL2 HDR Selective Bloom + Anamorphic Streak
 *    + Filmic ACES Tone-Mapping Post-Processing Pipeline
 * ========================================================== */

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const BRIGHT_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform float uThreshold;
  uniform float uKnee;
  varying vec2 vUv;

  void main() {
    vec3 col = texture2D(tDiffuse, vUv).rgb;
    float br = max(col.r, max(col.g, col.b));
    float soft = br - uThreshold + uKnee;
    soft = clamp(soft, 0.0, 2.0 * uKnee);
    soft = soft * soft / max(0.0001, 4.0 * uKnee);
    float contrib = max(soft, br - uThreshold) / max(br, 0.0001);
    gl_FragColor = vec4(col * contrib, 1.0);
  }
`;

const BLUR_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uStep;
  varying vec2 vUv;

  void main() {
    // 9-tap separable Gaussian kernel (clean, smooth, zero ringing!)
    vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;
    sum += texture2D(tDiffuse, vUv + uStep * 1.0).rgb * 0.1945946;
    sum += texture2D(tDiffuse, vUv - uStep * 1.0).rgb * 0.1945946;
    sum += texture2D(tDiffuse, vUv + uStep * 2.0).rgb * 0.1216216;
    sum += texture2D(tDiffuse, vUv - uStep * 2.0).rgb * 0.1216216;
    sum += texture2D(tDiffuse, vUv + uStep * 3.0).rgb * 0.0540540;
    sum += texture2D(tDiffuse, vUv - uStep * 3.0).rgb * 0.0540540;
    sum += texture2D(tDiffuse, vUv + uStep * 4.0).rgb * 0.0162162;
    sum += texture2D(tDiffuse, vUv - uStep * 4.0).rgb * 0.0162162;
    gl_FragColor = vec4(sum, 1.0);
  }
`;

const COMPOSITE_FRAG = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tBloomTight;
  uniform sampler2D tBloomWide;
  uniform sampler2D tAnamorphic;
  uniform float uExposure;
  uniform float uTime;
  varying vec2 vUv;

  // Krzysztof Narkowicz ACES Filmic Tone Mapping Curve
  vec3 acesFilmic(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec3 base  = texture2D(tScene, vUv).rgb;
    vec3 tight = texture2D(tBloomTight, vUv).rgb;
    vec3 wide  = texture2D(tBloomWide, vUv).rgb;
    vec3 flare = texture2D(tAnamorphic, vUv).rgb;

    // Combine razor-sharp PBR scene + controlled dual-scale optical bloom + subtle horizontal cinema flare
    vec3 hdr = base + tight * 0.34 + wide * 0.22 + flare * vec3(0.09, 0.14, 0.20);

    // Filmic ACES exposure & highlight rolloff (crisp metallic definition, zero washout!)
    vec3 col = acesFilmic(hdr * uExposure);

    // Luxury Zhenhai nocturnal cinema color grade: deep steel-teal shadows, crisp neutral-silver highlights
    col = mix(col, col * vec3(0.94, 1.02, 1.07), 0.24 * (1.0 - dot(col, vec3(0.333))));

    // Gentle optical corner vignette
    vec2 q = vUv * 2.0 - 1.0;
    float vig = 1.0 - dot(q * vec2(0.55, 0.65), q * vec2(0.55, 0.65)) * 0.36;
    col *= clamp(vig, 0.62, 1.0);

    // Linear -> sRGB display gamma
    col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));

    // Ultra-fine filmic dither eliminates 8-bit gradient banding in nocturnal mist
    float dither = (hash12(gl_FragCoord.xy + fract(uTime)) - 0.5) * (1.2 / 255.0);
    col += vec3(dither);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export class HDRBloomPipeline {
  constructor(renderer, width, height) {
    this.renderer = renderer;
    const isWebGL2 = renderer.capabilities.isWebGL2;
    this.rtType = isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.samples = isWebGL2 ? Math.min(4, renderer.capabilities.maxSamples || 0) : 0;

    this.orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadGeo = new THREE.PlaneGeometry(2, 2);

    this.matBright = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BRIGHT_FRAG,
      uniforms: {
        tDiffuse: { value: null },
        uThreshold: { value: isWebGL2 ? 1.32 : 0.86 },
        uKnee: { value: 0.36 }
      },
      depthTest: false,
      depthWrite: false
    });

    this.matBlur = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BLUR_FRAG,
      uniforms: {
        tDiffuse: { value: null },
        uStep: { value: new THREE.Vector2(0.001, 0) }
      },
      depthTest: false,
      depthWrite: false
    });

    this.matComposite = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: COMPOSITE_FRAG,
      uniforms: {
        tScene: { value: null },
        tBloomTight: { value: null },
        tBloomWide: { value: null },
        tAnamorphic: { value: null },
        uExposure: { value: 1.12 },
        uTime: { value: 0 }
      },
      depthTest: false,
      depthWrite: false
    });

    this.quadMesh = new THREE.Mesh(this.quadGeo, this.matBright);
    this.quadScene = new THREE.Scene();
    this.quadScene.add(this.quadMesh);

    this._createTargets(width, height);
  }

  _makeRT(w, h, withSamples = false) {
    return new THREE.WebGLRenderTarget(Math.max(2, w), Math.max(2, h), {
      type: this.rtType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: withSamples,
      stencilBuffer: false,
      samples: withSamples ? this.samples : 0
    });
  }

  _createTargets(width, height) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.floor(width * dpr);
    const ph = Math.floor(height * dpr);
    this.w = pw;
    this.h = ph;

    this.rtScene = this._makeRT(pw, ph, true);
    this.rtHalfA = this._makeRT(pw >> 1, ph >> 1, false);
    this.rtHalfB = this._makeRT(pw >> 1, ph >> 1, false);
    this.rtQuarA = this._makeRT(pw >> 2, ph >> 2, false);
    this.rtQuarB = this._makeRT(pw >> 2, ph >> 2, false);
    this.rtAnamA = this._makeRT(pw >> 2, ph >> 3, false);
    this.rtAnamB = this._makeRT(pw >> 2, ph >> 3, false);
  }

  resize(width, height) {
    [this.rtScene, this.rtHalfA, this.rtHalfB, this.rtQuarA, this.rtQuarB, this.rtAnamA, this.rtAnamB]
      .forEach((rt) => rt && rt.dispose());
    this._createTargets(width, height);
  }

  _runPass(mat, target) {
    this.quadMesh.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.orthoCam);
  }

  render(scene, camera, timeSec) {
    // 1. Render crisp linear HDR scene
    this.renderer.setRenderTarget(this.rtScene);
    this.renderer.render(scene, camera);

    // 2. Extract HDR emissive & hot metallic highlights
    this.matBright.uniforms.tDiffuse.value = this.rtScene.texture;
    this._runPass(this.matBright, this.rtHalfA);

    // 3. Tight optical halogen bloom (half-res H + V)
    const hx = 1.0 / this.rtHalfA.width;
    const hy = 1.0 / this.rtHalfA.height;
    this.matBlur.uniforms.tDiffuse.value = this.rtHalfA.texture;
    this.matBlur.uniforms.uStep.value.set(hx * 1.35, 0);
    this._runPass(this.matBlur, this.rtHalfB);

    this.matBlur.uniforms.tDiffuse.value = this.rtHalfB.texture;
    this.matBlur.uniforms.uStep.value.set(0, hy * 1.35);
    this._runPass(this.matBlur, this.rtHalfA);

    // 4. Wide atmospheric refinery night halo (quarter-res 2-pass)
    const qx = 1.0 / this.rtQuarA.width;
    const qy = 1.0 / this.rtQuarA.height;
    this.matBlur.uniforms.tDiffuse.value = this.rtHalfA.texture;
    this.matBlur.uniforms.uStep.value.set(qx * 2.1, 0);
    this._runPass(this.matBlur, this.rtQuarA);

    this.matBlur.uniforms.tDiffuse.value = this.rtQuarA.texture;
    this.matBlur.uniforms.uStep.value.set(0, qy * 2.1);
    this._runPass(this.matBlur, this.rtQuarB);

    this.matBlur.uniforms.tDiffuse.value = this.rtQuarB.texture;
    this.matBlur.uniforms.uStep.value.set(qx * 3.4, 0);
    this._runPass(this.matBlur, this.rtQuarA);

    this.matBlur.uniforms.tDiffuse.value = this.rtQuarA.texture;
    this.matBlur.uniforms.uStep.value.set(0, qy * 3.4);
    this._runPass(this.matBlur, this.rtQuarB);

    // 5. Subtle horizontal anamorphic optical streak (long-exposure cinema lens!)
    const ax = 1.0 / this.rtAnamA.width;
    this.matBlur.uniforms.tDiffuse.value = this.rtHalfA.texture;
    this.matBlur.uniforms.uStep.value.set(ax * 4.8, 0);
    this._runPass(this.matBlur, this.rtAnamA);

    this.matBlur.uniforms.tDiffuse.value = this.rtAnamA.texture;
    this.matBlur.uniforms.uStep.value.set(ax * 8.5, 0);
    this._runPass(this.matBlur, this.rtAnamB);

    // 6. Final Filmic ACES Composite to screen
    this.matComposite.uniforms.tScene.value = this.rtScene.texture;
    this.matComposite.uniforms.tBloomTight.value = this.rtHalfA.texture;
    this.matComposite.uniforms.tBloomWide.value = this.rtQuarB.texture;
    this.matComposite.uniforms.tAnamorphic.value = this.rtAnamB.texture;
    this.matComposite.uniforms.uTime.value = timeSec;
    this._runPass(this.matComposite, null);
  }
}
