/**
 * MJC // KNOWLEDGE REFINERY v3.0 — Cinema-Grade WebGL2 Graphics & Procedural PBR Suite
 * Features:
 *  - High-Res Riveted/Seamed Brushed Stainless Cladding (Albedo + Bump + Roughness)
 *  - Alpha-Tested Perforated Industrial Steel Grating (Transparent Expanded Metal Walkways)
 *  - Rain-Slicked Petrochemical Ground with Real-Time Planar Mirror Reflection Shader
 *  - WebGL2 HalfFloat HDR Pipeline: Depth-Reconstructed SSAO + Dual-Scale Bloom
 *    + 6-Point DSLR Aperture Diffraction Star-Glare + Filmic ACES + Luma FXAA
 */
import * as THREE from "./vendor/three.module.min.js";

/* ==========================================================
 * 1. High-Resolution Procedural Industrial PBR Texture Suite
 * ========================================================== */

/** 1024x1024 Riveted & Weathered Aluminum/Stainless Jacket Cladding */
export function createCladdingTextures() {
  const S = 1024;
  const cAlb = document.createElement("canvas"); cAlb.width = S; cAlb.height = S;
  const gA = cAlb.getContext("2d");
  const cBump = document.createElement("canvas"); cBump.width = S; cBump.height = S;
  const gB = cBump.getContext("2d");
  const cRough = document.createElement("canvas"); cRough.width = S; cRough.height = S;
  const gR = cRough.getContext("2d");

  gA.fillStyle = "#b8cbd9"; gA.fillRect(0, 0, S, S);
  gB.fillStyle = "#808080"; gB.fillRect(0, 0, S, S);
  gR.fillStyle = "#484848"; gR.fillRect(0, 0, S, S);

  let seed = 77319;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  // 16 fine overlapping brushed platinum-stainless insulation cladding courses
  const bands = 16;
  const bh = S / bands;
  for (let i = 0; i < bands; i++) {
    const y = i * bh;
    const base = 168 + Math.floor(rnd() * 34);
    const rVal = 50 + Math.floor(rnd() * 44);
    gA.fillStyle = `rgb(${base}, ${base + 12}, ${base + 20})`;
    gA.fillRect(0, y + 2, S, bh - 2);
    gR.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
    gR.fillRect(0, y + 2, S, bh - 2);

    // Delicate vertical industrial condensate streaks beneath seams
    for (let s = 0; s < 30; s++) {
      const sx = rnd() * S;
      const len = 8 + rnd() * (bh * 0.65);
      const gr = gA.createLinearGradient(0, y + 2, 0, y + 2 + len);
      gr.addColorStop(0, "rgba(24, 42, 58, 0.16)");
      gr.addColorStop(1, "rgba(24, 42, 58, 0)");
      gA.fillStyle = gr;
      gA.fillRect(sx, y + 2, 1.5 + rnd() * 3.5, len);
    }

    // Fine anisotropic brushed stainless micro-lines
    for (let s = 0; s < 72; s++) {
      const sy = y + 2 + rnd() * (bh - 4);
      gA.fillStyle = s % 2 === 0 ? "rgba(255,255,255,0.08)" : "rgba(18,34,48,0.055)";
      gA.fillRect(0, sy, S, 1);
      gR.fillStyle = s % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
      gR.fillRect(0, sy, S, 1);
    }

    // Crisp lap seam + bright platinum specular bevel lip
    gA.fillStyle = "#3a5368";
    gA.fillRect(0, y, S, 2);
    gA.fillStyle = "rgba(245, 252, 255, 0.62)";
    gA.fillRect(0, y + 2, S, 1.5);

    gB.fillStyle = "#1a1a1a";
    gB.fillRect(0, y, S, 2.5);
    gB.fillStyle = "#e6e6e6";
    gB.fillRect(0, y + 2.5, S, 1.8);

    gR.fillStyle = "#b8b8b8";
    gR.fillRect(0, y, S, 3);

    // Fine staggered vertical sheet seams + tension strapping rivets
    const off = (i % 2) * 64;
    for (let x = off; x < S; x += 128) {
      gA.fillStyle = "#48647a";
      gA.fillRect(x, y, 2, bh);
      gB.fillStyle = "#262626";
      gB.fillRect(x, y, 2, bh);
      for (let ry = y + 8; ry < y + bh - 5; ry += 12) {
        gB.fillStyle = "#f2f2f2";
        gB.fillRect(x + 5, ry, 2, 2);
        gB.fillRect((x - 6 + S) % S, ry, 2, 2);
        gA.fillStyle = "rgba(248,253,255,0.58)";
        gA.fillRect(x + 5, ry, 2, 2);
      }
    }
  }

  const wrap = (cv, isColor) => {
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 5);
    tex.anisotropy = 12;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  return { map: wrap(cAlb, true), bumpMap: wrap(cBump, false), roughnessMap: wrap(cRough, false) };
}

/** 512x512 Alpha-Tested Perforated Industrial Steel Grating (Transparent Expanded-Metal Catwalks!) */
export function createGratingTextures() {
  const S = 256;
  const cAlb = document.createElement("canvas"); cAlb.width = S; cAlb.height = S;
  const gA = cAlb.getContext("2d");
  const cAlpha = document.createElement("canvas"); cAlpha.width = S; cAlpha.height = S;
  const gAl = cAlpha.getContext("2d");

  gA.fillStyle = "#080e14"; gA.fillRect(0, 0, S, S);
  gAl.fillStyle = "#000000"; gAl.fillRect(0, 0, S, S);

  // Heavy bearing bars + cross twisted steel rods
  gA.fillStyle = "#52697d";
  gAl.fillStyle = "#ffffff";
  for (let x = 0; x < S; x += 16) {
    gA.fillRect(x, 0, 5, S);
    gAl.fillRect(x, 0, 5, S);
  }
  gA.fillStyle = "#6e869a";
  for (let y = 0; y < S; y += 32) {
    gA.fillRect(0, y, S, 4);
    gAl.fillRect(0, y, S, 4);
  }
  // Outer steel framing band
  gA.strokeStyle = "#8aa2b6"; gA.lineWidth = 6; gA.strokeRect(3, 3, S - 6, S - 6);
  gAl.strokeStyle = "#ffffff"; gAl.lineWidth = 6; gAl.strokeRect(3, 3, S - 6, S - 6);

  const wrap = (cv, isColor) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(4, 4); t.anisotropy = 8;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: wrap(cAlb, true), alphaMap: wrap(cAlpha, false) };
}

/** Weathered Prussian-Blue Painted Structural Steel (Epoxy Texture + Bolted Plate Seams) */
export function createBlueSteelTextures() {
  const S = 256;
  const cAlb = document.createElement("canvas"); cAlb.width = S; cAlb.height = S;
  const gA = cAlb.getContext("2d");
  const cRough = document.createElement("canvas"); cRough.width = S; cRough.height = S;
  const gR = cRough.getContext("2d");

  gA.fillStyle = "#182d3e"; gA.fillRect(0, 0, S, S);
  gR.fillStyle = "#545454"; gR.fillRect(0, 0, S, S);

  let seed = 918273;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 720; i++) {
    const v = 44 + Math.floor(rnd() * 64);
    gR.fillStyle = `rgb(${v},${v},${v})`;
    gR.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 14, 1 + rnd() * 6);
    gA.fillStyle = rnd() > 0.45 ? "rgba(210,234,248,0.075)" : "rgba(5,14,24,0.09)";
    gA.fillRect(rnd() * S, rnd() * S, 3 + rnd() * 18, 1 + rnd() * 4);
  }
  // Machined bolted splice plate & flange bevel lines
  gA.fillStyle = "rgba(6, 16, 26, 0.56)";
  gA.fillRect(0, 64, S, 2); gA.fillRect(0, 192, S, 2);
  gA.fillStyle = "rgba(195, 228, 245, 0.24)";
  gA.fillRect(0, 66, S, 1.5); gA.fillRect(0, 194, S, 1.5);
  for (let bx = 12; bx < S; bx += 24) {
    gA.fillStyle = "rgba(210, 244, 255, 0.28)";
    gA.fillRect(bx, 58, 3, 3); gA.fillRect(bx, 70, 3, 3);
    gA.fillRect(bx, 186, 3, 3); gA.fillRect(bx, 198, 3, 3);
  }

  const wrap = (cv, isColor) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 4); t.anisotropy = 8;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: wrap(cAlb, true), roughnessMap: wrap(cRough, false) };
}

/** 1024x512 Equirectangular Welded Steel Plate Map for Spherical Hortonspheres */
export function createSpherePanelTextures() {
  const W = 1024, H = 512;
  const cAlb = document.createElement("canvas"); cAlb.width = W; cAlb.height = H;
  const gA = cAlb.getContext("2d");
  const cBump = document.createElement("canvas"); cBump.width = W; cBump.height = H;
  const gB = cBump.getContext("2d");
  const cRough = document.createElement("canvas"); cRough.width = W; cRough.height = H;
  const gR = cRough.getContext("2d");

  gA.fillStyle = "#b8cad7"; gA.fillRect(0, 0, W, H);
  gB.fillStyle = "#808080"; gB.fillRect(0, 0, W, H);
  gR.fillStyle = "#6e6e6e"; gR.fillRect(0, 0, W, H);

  let seed = 514229;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  // 7 spherical welded steel plate courses (orange-peel latitude zones)
  const rows = 7;
  const rh = H / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh;
    const cols = r === 0 || r === rows - 1 ? 6 : r === 1 || r === rows - 2 ? 12 : 16;
    const cw = W / cols;
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + off;
      const tone = 180 + Math.floor(rnd() * 24);
      const rg = 96 + Math.floor(rnd() * 42);
      gA.fillStyle = `rgb(${tone}, ${tone + 11}, ${tone + 18})`;
      gA.fillRect(x + 2, y + 2, cw - 3, rh - 3);
      gR.fillStyle = `rgb(${rg}, ${rg}, ${rg})`;
      gR.fillRect(x + 2, y + 2, cw - 3, rh - 3);

      // Subtle vertical rain & industrial condensate weathering streaks per plate
      for (let s = 0; s < 5; s++) {
        const sx = x + 4 + rnd() * Math.max(4, cw - 8);
        const len = 10 + rnd() * (rh * 0.72);
        const gr = gA.createLinearGradient(0, y + 2, 0, y + 2 + len);
        gr.addColorStop(0, "rgba(26, 44, 58, 0.17)");
        gr.addColorStop(1, "rgba(26, 44, 58, 0)");
        gA.fillStyle = gr;
        gA.fillRect(sx, y + 2, 2 + rnd() * 3, len);
      }

      // Vertical meridian weld bead seam
      gA.fillStyle = "#4d6476";
      gA.fillRect(x, y, 2.2, rh);
      gB.fillStyle = "#2a2a2a";
      gB.fillRect(x, y, 2.2, rh);
      gB.fillStyle = "#c8c8c8";
      gB.fillRect(x + 2.2, y, 1.5, rh);
    }
    // Horizontal latitude weld bead seam
    gA.fillStyle = "#43596b";
    gA.fillRect(0, y, W, 2.6);
    gA.fillStyle = "rgba(235, 248, 255, 0.34)";
    gA.fillRect(0, y + 2.6, W, 1.4);
    gB.fillStyle = "#222222";
    gB.fillRect(0, y, W, 3);
    gB.fillStyle = "#d2d2d2";
    gB.fillRect(0, y + 3, W, 2);
  }

  // Restrained architectural obsidian-slate & champagne-gold equatorial band (ZERO loud toy stripes!)
  gA.fillStyle = "rgba(24, 46, 62, 0.72)";
  gA.fillRect(0, H * 0.484, W, H * 0.032);
  gA.fillStyle = "rgba(212, 178, 108, 0.58)";
  gA.fillRect(0, H * 0.481, W, 2.0);
  gA.fillRect(0, H * 0.517, W, 2.0);

  // Fine matte industrial paint speckle grain
  for (let i = 0; i < 1800; i++) {
    const gx = rnd() * W, gy = rnd() * H;
    gA.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(10,22,34,0.06)";
    gA.fillRect(gx, gy, 2 + rnd() * 4, 1 + rnd() * 2);
  }

  const wrap = (cv, isColor) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = 8;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: wrap(cAlb, true), bumpMap: wrap(cBump, false), roughnessMap: wrap(cRough, false) };
}

/** 1024x512 Welded Petrochemical Storage Tank Shell Texture (Plate Courses + Sinopec Identification Band) */
export function createTankShellTextures() {
  const W = 1024, H = 512;
  const cAlb = document.createElement("canvas"); cAlb.width = W; cAlb.height = H;
  const gA = cAlb.getContext("2d");
  const cBump = document.createElement("canvas"); cBump.width = W; cBump.height = H;
  const gB = cBump.getContext("2d");
  const cRough = document.createElement("canvas"); cRough.width = W; cRough.height = H;
  const gR = cRough.getContext("2d");

  gA.fillStyle = "#b5c6d3"; gA.fillRect(0, 0, W, H);
  gB.fillStyle = "#808080"; gB.fillRect(0, 0, W, H);
  gR.fillStyle = "#7c7c7c"; gR.fillRect(0, 0, W, H);

  let seed = 882143;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  // 8 Horizontal welded steel ring courses
  const rings = 8;
  const rh = H / rings;
  for (let r = 0; r < rings; r++) {
    const y = r * rh;
    const base = 172 + Math.floor(rnd() * 22);
    const rVal = 112 + Math.floor(rnd() * 38);
    gA.fillStyle = `rgb(${base}, ${base + 11}, ${base + 19})`;
    gA.fillRect(0, y + 2, W, rh - 2);
    gR.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
    gR.fillRect(0, y + 2, W, rh - 2);

    // Subtle rain grime beneath top lip and ring weld seams
    for (let s = 0; s < 38; s++) {
      const sx = rnd() * W, len = 10 + rnd() * (rh * 0.85);
      const gr = gA.createLinearGradient(0, y + 2, 0, y + 2 + len);
      gr.addColorStop(0, r === 0 ? "rgba(22, 36, 48, 0.30)" : "rgba(22, 36, 48, 0.16)");
      gr.addColorStop(1, "rgba(22, 36, 48, 0)");
      gA.fillStyle = gr;
      gA.fillRect(sx, y + 2, 2 + rnd() * 5, len);
    }

    // Ring weld seam
    gA.fillStyle = "#485e70";
    gA.fillRect(0, y, W, 2.5);
    gB.fillStyle = "#262626";
    gB.fillRect(0, y, W, 3);
    gB.fillStyle = "#cccccc";
    gB.fillRect(0, y + 3, W, 1.5);

    const off = (r % 2) * 64;
    for (let x = off; x < W; x += 128) {
      gA.fillStyle = "#52697b";
      gA.fillRect(x, y, 2, rh);
      gB.fillStyle = "#303030";
      gB.fillRect(x, y, 2, rh);
    }
  }

  // Restrained architectural slate-graphite & muted champagne-gold identification band (luxury monochrome!)
  gA.fillStyle = "#1c3244";
  gA.fillRect(0, H * 0.25, W, H * 0.072);
  gA.fillStyle = "#c8a964";
  gA.fillRect(0, H * 0.244, W, 2.5);
  gA.fillRect(0, H * 0.323, W, 2.5);

  // Ground splash weathering along bottom skirt
  const botGrad = gA.createLinearGradient(0, H * 0.82, 0, H);
  botGrad.addColorStop(0, "rgba(18, 28, 38, 0)");
  botGrad.addColorStop(1, "rgba(18, 28, 38, 0.42)");
  gA.fillStyle = botGrad;
  gA.fillRect(0, H * 0.82, W, H * 0.18);

  const wrap = (cv, isColor) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.ClampToEdgeWrapping;
    t.anisotropy = 8;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return { map: wrap(cAlb, true), bumpMap: wrap(cBump, false), roughnessMap: wrap(cRough, false) };
}

/** Crisp Illuminated Brushed-Aluminum Industrial Unit Signage Plate (T-101 // JUC etc.) */
export function createUnitSignTexture(code, subtitle, accentHex = "#6ce6ff") {
  const W = 512, H = 160;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#081724"; g.fillRect(0, 0, W, H);
  // Subtle horizontal brushed aluminum lines
  for (let y = 0; y < H; y += 3) {
    g.fillStyle = y % 6 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.08)";
    g.fillRect(0, y, W, 1);
  }
  // Top & left accent industrial status bar
  g.fillStyle = accentHex;
  g.fillRect(0, 0, 14, H);
  g.strokeStyle = "rgba(180, 228, 250, 0.45)";
  g.lineWidth = 4;
  g.strokeRect(4, 4, W - 8, H - 8);
  // Stenciled industrial code & Chinese engineering title
  g.fillStyle = "#f2faff";
  g.font = "700 54px monospace";
  g.fillText(code, 34, 78);
  g.fillStyle = accentHex;
  g.font = "600 28px monospace";
  g.fillText(subtitle, 36, 126);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Procedural Glowing Night-Shift SCADA Control-Room Glass Curtain-Wall Facade for MJC Central Ops HQ! */
export function createScadaFacadeTexture() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 192;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#06111c"; ctx.fillRect(0, 0, 512, 192);
  // Subtle glowing telemetry monitors inside glass control hall
  for (let i = 0; i < 6; i++) {
    const sx = 18 + i * 82, sy = 28, sw = 68, sh = 54;
    ctx.fillStyle = i % 3 === 1 ? "rgba(248, 184, 72, 0.24)" : "rgba(86, 204, 242, 0.24)";
    ctx.fillRect(sx, sy, sw, sh);
    ctx.strokeStyle = i % 3 === 1 ? "rgba(248, 184, 72, 0.85)" : "rgba(108, 224, 255, 0.85)";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(sx + 1, sy + 1, sw - 2, sh - 2);
    // Miniature telemetry trend waveform on each SCADA screen
    ctx.beginPath();
    for (let x = 4; x < sw - 4; x += 6) {
      const y = sy + sh * 0.52 + Math.sin(x * 0.22 + i * 1.4) * 12;
      if (x === 4) ctx.moveTo(sx + x, y); else ctx.lineTo(sx + x, y);
    }
    ctx.stroke();
    // Console desk LED strips below screens
    ctx.fillStyle = i % 2 === 0 ? "rgba(118, 232, 255, 0.75)" : "rgba(245, 184, 65, 0.72)";
    ctx.fillRect(sx + 6, 118, sw - 12, 6);
    ctx.fillStyle = "rgba(168, 218, 244, 0.35)";
    ctx.fillRect(sx + 6, 132, sw * 0.6, 4);
  }
  // Dark structural aluminum curtain-wall mullions
  ctx.fillStyle = "#0a1724";
  for (let x = 0; x <= 512; x += 82) ctx.fillRect(x, 0, 6, 192);
  ctx.fillRect(0, 96, 512, 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** 1024x160 Illuminated Arterial Boulevard Overhead Gantry Directional Signboard */
export function createGantrySignTexture() {
  const W = 1024, H = 160;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#071521"; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 3) {
    g.fillStyle = y % 6 === 0 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.08)";
    g.fillRect(0, y, W, 1);
  }
  // Brushed titanium bezel & subtle top/bottom industrial accent rails
  g.strokeStyle = "rgba(154, 212, 240, 0.42)";
  g.lineWidth = 4;
  g.strokeRect(4, 4, W - 8, H - 8);
  g.fillStyle = "#6ce6ff"; g.fillRect(6, 6, 420, 6);
  g.fillStyle = "#f5b841"; g.fillRect(598, 6, 420, 6);
  g.fillStyle = "rgba(140, 204, 232, 0.22)";
  g.fillRect(436, 18, 2, H - 36);
  g.fillRect(586, 18, 2, H - 36);

  // Left sector directions (West Plants A & B)
  g.fillStyle = "#6ce6ff";
  g.font = "700 32px monospace";
  g.fillText("← WEST", 24, 56);
  g.fillStyle = "#eaf6ff";
  g.font = "700 30px monospace";
  g.fillText("A·JAVA/JUC   B·INNODB", 24, 114);

  // Center artery milestone medallion
  g.textAlign = "center";
  g.fillStyle = "#f5b841";
  g.font = "700 22px monospace";
  g.fillText("ARTERIAL", 512, 54);
  g.fillStyle = "#f2faff";
  g.font = "700 34px monospace";
  g.fillText("KM 0.2", 512, 108);
  g.fillStyle = "rgba(160, 214, 238, 0.72)";
  g.font = "600 15px monospace";
  g.fillText("2027 CORE", 512, 136);

  // Right sector directions (East Plants C & D)
  g.textAlign = "right";
  g.fillStyle = "#f5b841";
  g.font = "700 32px monospace";
  g.fillText("EAST →", W - 24, 56);
  g.fillStyle = "#eaf6ff";
  g.font = "700 30px monospace";
  g.fillText("C·REDIS   D·AI AGENT", W - 24, 114);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** 2048x2048 Floodlit Zhenhai Concrete Aprons, Luminous Light Pools & Mirror-Wet Asphalt Avenue */
export function createRefineryGroundTextures() {
  const S = 2048;
  const cAlb = document.createElement("canvas"); cAlb.width = S; cAlb.height = S;
  const ctx = cAlb.getContext("2d");
  const cWet = document.createElement("canvas"); cWet.width = S; cWet.height = S;
  const wtx = cWet.getContext("2d");

  // Authentic Zhenhai Photo-1/2 architectural floodlit slate concrete apron (rich nocturnal contrast!)
  ctx.fillStyle = "#14222f"; ctx.fillRect(0, 0, S, S);
  wtx.fillStyle = "#363636"; wtx.fillRect(0, 0, S, S);

  let seed = 442299;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  // Organic rain puddles across industrial aprons & roadways
  for (let i = 0; i < 240; i++) {
    const px = rnd() * S, py = rnd() * S, rad = 28 + rnd() * 140;
    const g = wtx.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(0.0, "rgba(242, 242, 242, 0.88)");
    g.addColorStop(0.55, "rgba(176, 176, 176, 0.45)");
    g.addColorStop(1.0, "rgba(52, 52, 52, 0)");
    wtx.fillStyle = g;
    wtx.beginPath(); wtx.arc(px, py, rad, 0, Math.PI * 2); wtx.fill();
  }

  // Crisp concrete expansion slab joints & industrial concrete surface texture
  ctx.strokeStyle = "rgba(162, 212, 238, 0.14)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= S; i += 48) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(S, i); ctx.stroke();
  }

  const wx = (x) => ((x + 170) / 340) * S;
  const wz = (z) => ((z + 170) / 340) * S;
  const ws = (d) => (d / 340) * S;

  const pads = [
    { x: -28, z: -24, w: 38, d: 34, label: "ZONE-A // JUC FRACTIONATOR", tint: "rgba(156, 206, 228, 0.52)" },
    { x:  30, z: -22, w: 42, d: 34, label: "ZONE-C // REDIS FURNACES",   tint: "rgba(188, 152, 114, 0.48)" },
    { x: -30, z:  22, w: 38, d: 34, label: "ZONE-B // INNODB MVCC",      tint: "rgba(150, 198, 222, 0.50)" },
    { x:  30, z:  22, w: 40, d: 34, label: "ZONE-D // MCP AI AGENT",     tint: "rgba(148, 204, 218, 0.52)" },
    { x: -28, z:  64, w: 40, d: 34, label: "ZONE-E // DOCKER & NET",     tint: "rgba(142, 192, 216, 0.48)" },
    { x:  30, z:  64, w: 40, d: 34, label: "ZONE-F // SYSTEM DESIGN",    tint: "rgba(146, 194, 220, 0.48)" },
    { x: -28, z: 102, w: 38, d: 28, label: "NORTH-GATE // EXCHANGE",     tint: "rgba(136, 186, 210, 0.44)" },
    { x:  30, z: 102, w: 38, d: 28, label: "SOUTH-GATE // PUMPING",      tint: "rgba(136, 186, 210, 0.44)" }
  ];

  pads.forEach((p) => {
    const px = wx(p.x - p.w / 2), pz = wz(p.z - p.d / 2), pw = ws(p.w), pd = ws(p.d);
    const cx = wx(p.x), cz = wz(p.z);
    // Floodlit architectural light-pool baked cleanly onto the concrete deck (Photo-1 luminous floor glow!)
    const pool = ctx.createRadialGradient(cx, cz, pw * 0.08, cx, cz, Math.max(pw, pd) * 0.78);
    pool.addColorStop(0.0, p.tint);
    pool.addColorStop(0.62, "rgba(74, 114, 140, 0.28)");
    pool.addColorStop(1.0, "rgba(26, 44, 58, 0.0)");
    ctx.fillStyle = pool;
    ctx.fillRect(px - 40, pz - 40, pw + 80, pd + 80);

    ctx.fillStyle = "rgba(62, 96, 120, 0.36)";
    ctx.fillRect(px, pz, pw, pd);
    // Restrained hairline industrial apron border (desaturated champagne-brass, NOT thick LEGO yellow!)
    ctx.strokeStyle = "rgba(218, 190, 118, 0.36)";
    ctx.lineWidth = 2.0;
    ctx.strokeRect(px + 3, pz + 3, pw - 6, pd - 6);
    ctx.strokeStyle = "rgba(168, 224, 248, 0.22)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(px + 12, pz + 12, pw - 24, pd - 24);
    // Crisp stenciled concrete zone ID
    ctx.fillStyle = "rgba(220, 238, 248, 0.44)";
    ctx.font = "600 15px monospace";
    ctx.fillText(p.label, px + 16, pz + pd - 16);
    wtx.fillStyle = "rgba(136, 136, 136, 0.48)";
    wtx.fillRect(px, pz, pw, pd);
  });

  // Main Zhenhai Arterial Asphalt Boulevard down X = 0 (liquid obsidian wet mirror tarmac!)
  const roadX = wx(-6.5), roadW = ws(13);
  ctx.fillStyle = "#08111a";
  ctx.fillRect(roadX, 0, roadW, S);
  wtx.fillStyle = "#d2d2d2"; // High rain-slicked mirror reflectivity on dark obsidian asphalt!
  wtx.fillRect(roadX, 0, roadW, S);

  // Subtle dual wheel-track roughness variation
  wtx.fillStyle = "rgba(104, 104, 104, 0.52)";
  wtx.fillRect(roadX + roadW * 0.20, 0, roadW * 0.12, S);
  wtx.fillRect(roadX + roadW * 0.68, 0, roadW * 0.12, S);

  // Crisp bright white road shoulders, luminous amber dashed center median & stenciled tarmac markings!
  ctx.fillStyle = "rgba(232, 248, 255, 0.72)";
  ctx.fillRect(roadX + 4, 0, 3.2, S);
  ctx.fillRect(roadX + roadW - 7, 0, 3.2, S);
  ctx.fillStyle = "rgba(252, 206, 82, 0.85)";
  const midX = wx(0);
  for (let y = 0; y < S; y += 36) ctx.fillRect(midX - 2, y, 4, 18);
  // Subtle industrial tarmac directional lane chevrons & process-zone crosswalk speed stencils!
  ctx.fillStyle = "rgba(216, 238, 252, 0.34)";
  [-24, 24, 62].forEach((mz) => {
    const my = wz(mz);
    ctx.beginPath(); ctx.moveTo(wx(2.8), my - 10); ctx.lineTo(wx(1.8), my + 4); ctx.lineTo(wx(3.8), my + 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(wx(-2.8), my + 10); ctx.lineTo(wx(-1.8), my - 4); ctx.lineTo(wx(-3.8), my - 4); ctx.fill();
  });

  // 4 Cross Service Roads
  [-46, 0, 42, 84].forEach((cz) => {
    const ry = wz(cz - 4.2), rh = ws(8.4);
    ctx.fillStyle = "#111f2c";
    ctx.fillRect(0, ry, S, rh);
    wtx.fillStyle = "#c2c2c2";
    wtx.fillRect(0, ry, S, rh);
    ctx.fillStyle = "rgba(220, 244, 255, 0.45)";
    ctx.fillRect(0, ry + 3, S, 2.2);
    ctx.fillRect(0, ry + rh - 5, S, 2.2);
    ctx.fillStyle = "rgba(232, 248, 255, 0.52)";
    for (let sx = roadX + 8; sx < roadX + roadW - 10; sx += 11) {
      ctx.fillRect(sx, ry - 12, 5, 10);
      ctx.fillRect(sx, ry + rh + 2, 5, 10);
    }
  });

  // Outer perimeter ring roads at X = ±58
  [-58, 58].forEach((cx) => {
    const rx = wx(cx - 3.6), rw = ws(7.2);
    ctx.fillStyle = "#12202d";
    ctx.fillRect(rx, 0, rw, S);
    wtx.fillStyle = "#b2b2b2";
    wtx.fillRect(rx, 0, rw, S);
  });

  const map = new THREE.CanvasTexture(cAlb);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;

  const wetMap = new THREE.CanvasTexture(cWet);
  wetMap.anisotropy = 8;

  return { map, wetMap };
}

/** Procedural GLSL Nocturnal Coastal Cloud-Deck Sky Dome (Light-Polluted Refinery Underglow + Drifting Clouds + Stars!) */
export function createCinemaSkyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime:         { value: 0 },
      uZenithColor:  { value: new THREE.Color(0x02070e) },
      uMidColor:     { value: new THREE.Color(0x061626) },
      uHorizonColor: { value: new THREE.Color(0x1b4762) },
      uCloudGlow:    { value: new THREE.Color(0x286280) },
      uWarmGlow:     { value: new THREE.Color(0x523426) },
      uCloudCover:   { value: 0.62 },
      uStarVis:      { value: 0.55 },
      uLightning:    { value: 0.0 }
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uCloudGlow;
      uniform vec3 uWarmGlow;
      uniform float uCloudCover;
      uniform float uStarVis;
      uniform float uLightning;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.12);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0, a = 0.52;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.04 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        // Shift effective horizon down slightly (-0.05) so high drone views (y=64..76m) see ZERO hard seam!
        float h = d.y + 0.045;

        // Smooth physical twilight/nocturnal atmospheric dome gradient (ALREADY in linear light space!)
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(-0.02, 0.24, h));
        col = mix(col, uZenithColor, smoothstep(0.18, 0.72, h));
        // Below horizon blends seamlessly into basin fog
        if (h < -0.02) col = mix(uHorizonColor, uMidColor * 0.72, smoothstep(-0.02, -0.22, h));

        if (h > -0.01) {
          float hPos = max(0.0, h);
          // Project sky ray onto high-altitude coastal cloud canopy plane (realistic perspective compression!)
          vec2 uv = d.xz / (hPos + 0.19);
          float c1 = fbm(uv * 0.78 + vec2(uTime * 0.0085, uTime * 0.0032));
          float c2 = fbm(uv * 1.85 - vec2(uTime * 0.0055, -uTime * 0.0028));
          float cloud = smoothstep(1.0 - uCloudCover, 1.0 - uCloudCover + 0.42, c1 * 0.70 + c2 * 0.30);
          float horizonBand = exp(-hPos * 5.2);

          // Moody dark coastal clouds above, softly underlit underneath by the blazing 50M-ton refinery city!
          float underlit = smoothstep(0.24, 0.76, c2) * (0.32 + 0.88 * horizonBand);
          vec3 cloudCol = mix(uMidColor * 0.65, uCloudGlow * (0.72 + 0.52 * horizonBand) + uWarmGlow * (0.42 * horizonBand), underlit);
          // Optional distant silent coastal storm-cloud sheet lightning glow in rain mode!
          float stormSpot = smoothstep(0.55, 0.92, c1) * exp(-abs(d.x + 0.28) * 3.5) * exp(-abs(hPos - 0.14) * 10.0);
          cloudCol += vec3(0.45, 0.78, 1.0) * stormSpot * uLightning;

          col = mix(col, cloudCol, cloud * smoothstep(-0.01, 0.085, h) * 0.82);

          // Ultra-sparse pinpoint stars peeking cleanly through cloud breaks in the upper midnight zenith!
          if (uStarVis > 0.01 && hPos > 0.14) {
            vec2 sGrid = floor(uv * 165.0);
            float rnd = hash21(sGrid);
            if (rnd > 0.9965) {
              vec2 sOff = fract(uv * 165.0) - 0.5;
              float star = smoothstep(0.085, 0.008, length(sOff));
              float twk = 0.65 + 0.35 * sin(uTime * 2.2 + rnd * 90.0);
              col += vec3(0.75, 0.88, 1.0) * star * twk * uStarVis * (1.0 - cloud * 0.92) * smoothstep(0.14, 0.38, hPos);
            }
          }
        }

        // Direct linear HDR output (NO double pow 2.2 -> rich noble Prussian-teal night & luminous peach-cobalt dawn!)
        gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
      }
    `,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false
  });
}

/** 3 Hasselblad Nocturnal Sky Dome Gradients (Legacy Fallback) */
export function createSkyTexture(mood = "night") {
  const sc = document.createElement("canvas"); sc.width = 32; sc.height = 256;
  const ctx = sc.getContext("2d");
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  if (mood === "dawn") {
    g.addColorStop(0.00, "#040a18");
    g.addColorStop(0.24, "#0a1c36");
    g.addColorStop(0.40, "#17375b");
    g.addColorStop(0.475, "#3a4960");
    g.addColorStop(0.502, "#6c5048");
    g.addColorStop(0.545, "#172537");
    g.addColorStop(1.00, "#0d1a2a");
  } else if (mood === "rain") {
    g.addColorStop(0.00, "#02060c");
    g.addColorStop(0.30, "#05121f");
    g.addColorStop(0.44, "#0a2234");
    g.addColorStop(0.50, "#143c54");
    g.addColorStop(0.54, "#081c2c");
    g.addColorStop(1.00, "#081c2c");
  } else {
    g.addColorStop(0.00, "#02070e");
    g.addColorStop(0.30, "#051422");
    g.addColorStop(0.44, "#0d2b40");
    g.addColorStop(0.50, "#1b4a66");
    g.addColorStop(0.54, "#0a2132");
    g.addColorStop(1.00, "#0a2132");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(sc);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Smooth radial alpha feather map so the outer ground dissolves invisibly into coastal mist */
export function createRadialFadeAlpha() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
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

/** Soft incandescent radial spark texture for rising flare embers (ZERO square pixels!) */
export function createSparkTexture() {
  const c = document.createElement("canvas"); c.width = 64; c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0.00, "rgba(255, 248, 210, 1.0)");
  g.addColorStop(0.28, "rgba(255, 178, 72, 0.85)");
  g.addColorStop(0.62, "rgba(240, 102, 24, 0.25)");
  g.addColorStop(1.00, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Multi-lobe gossamer backlit refinery steam cloud veil texture */
export function createSteamTexture() {
  const c = document.createElement("canvas"); c.width = 128; c.height = 128;
  const ctx = c.getContext("2d");
  const puffs = [[64, 64, 60, 0.16], [42, 58, 44, 0.12], [86, 60, 42, 0.11], [58, 80, 40, 0.10], [74, 46, 36, 0.09]];
  for (const [x, y, r, a] of puffs) {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0.0, `rgba(202, 232, 248, ${a})`);
    g.addColorStop(0.45, `rgba(136, 184, 212, ${a * 0.42})`);
    g.addColorStop(1.0, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Age-Driven Smooth Expanding Gossamer Steam Plume Shader (ZERO beaded grey dots!) */
export function createSteamPlumeMaterial(steamTex) {
  return new THREE.ShaderMaterial({
    uniforms: {
      tMap:      { value: steamTex },
      uTint:     { value: new THREE.Color(0x9ec8df) },
      uOpacity:  { value: 0.24 },
      uPixelRat: { value: Math.min(window.devicePixelRatio || 1, 2) }
    },
    vertexShader: /* glsl */ `
      attribute float aAge;
      attribute float aSeed;
      uniform float uPixelRat;
      varying float vAge;
      varying float vSeed;
      void main() {
        vAge = aAge;
        vSeed = aSeed;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float baseSize = mix(11.0, 32.0, pow(aAge, 0.72)) * (0.82 + aSeed * 0.38);
        gl_PointSize = clamp((baseSize * 540.0 * uPixelRat) / max(8.0, -mvPos.z), 4.0, 210.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tMap;
      uniform vec3 uTint;
      uniform float uOpacity;
      varying float vAge;
      varying float vSeed;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float ang = vSeed * 6.28318 + vAge * 0.9;
        float cs = cos(ang), sn = sin(ang);
        uv = vec2(uv.x * cs - uv.y * sn, uv.x * sn + uv.y * cs) + 0.5;
        vec4 s = texture2D(tMap, uv);
        float env = smoothstep(0.0, 0.16, vAge) * smoothstep(1.0, 0.42, vAge);
        float a = s.a * env * uOpacity;
        if (a < 0.003) discard;
        gl_FragColor = vec4(uTint * (0.75 + 0.25 * s.r), a);
      }
    `,
    transparent: true,
    depthWrite: false
  });
}

/** Volumetric GLSL Turbulent Petrochemical Gas-Flare Flame Shader (ZERO geometric triangle cones!) */
export function createFlareFlameMaterial(phase = 0) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime:  { value: 0 },
      uPhase: { value: phase }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.53);
        return fract(p.x * p.y);
      }
      float vNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.55;
        for (int i = 0; i < 3; i++) { v += vNoise(p) * a; p = p * 2.08 + vec2(1.9, -2.3); a *= 0.48; }
        return v;
      }

      void main() {
        float y = vUv.y;
        float t = uTime * 4.2 + uPhase * 7.1;
        // Organic coastal wind lean (+X) & sinuous high-pressure flame flicker
        float windLean = pow(y, 1.55) * 0.20 + sin(y * 5.0 - t * 1.35) * 0.055 * y;
        float x = (vUv.x - 0.5) - windLean;

        // Turbulent upward-advected hydrocarbon flame density field
        float n1 = fbm(vec2(x * 4.2 + uPhase, y * 3.1 - t * 0.85));
        float n2 = fbm(vec2(x * 8.5 - uPhase, y * 5.8 - t * 1.45));
        float turb = n1 * 0.65 + n2 * 0.35;

        // Teardrop burner envelope -> wide near nozzle, shredded wispy flame tongues at summit
        float baseEnv = smoothstep(0.0, 0.14, y) * pow(max(0.0, 1.0 - y), 0.72);
        float width = 0.12 + 0.16 * sin(min(1.0, y * 1.35) * 3.14159) * (1.0 - y * 0.45);
        float radial = abs(x) / max(0.025, width);
        float shape = (1.0 - radial) + (turb - 0.44) * (0.48 + y * 0.92);
        float mask = smoothstep(0.08, 0.58, shape) * baseEnv * smoothstep(1.0, 0.72, y + (0.5 - turb) * 0.32);

        if (mask < 0.01) discard;

        // Blackbody gas-flare color temperature ramp: blazing white-gold core -> molten amber -> deep crimson tips!
        float core = smoothstep(0.32, 0.88, mask) * smoothstep(0.58, 0.06, y);
        vec3 colTip  = vec3(3.0, 0.52, 0.08);
        vec3 colMid  = vec3(6.4, 2.35, 0.38);
        vec3 colCore = vec3(9.2, 6.4,  2.65);
        vec3 col = mix(colTip, colMid, smoothstep(0.15, 0.65, mask));
        col = mix(col, colCore, core);

        gl_FragColor = vec4(col * mask, mask * 0.95);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

/** Photo-4 Authentic Warm-Uplit Cracking Furnace Flue Vapor Plume Shader (subtle molten-amber haze rising off stacks!) */
export function createFlueGlowMaterial(phase = 0) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime:  { value: 0 },
      uPhase: { value: phase }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.53);
        return fract(p.x * p.y);
      }
      float vNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float y = vUv.y;
        float lean = pow(y, 1.4) * 0.22;
        float x = (vUv.x - 0.5) - lean;
        float t = uTime * 1.4 + uPhase * 5.0;
        float n = vNoise(vec2(x * 3.8 + uPhase, y * 2.8 - t)) * 0.65
                + vNoise(vec2(x * 7.2 - uPhase, y * 5.4 - t * 1.5)) * 0.35;
        float width = 0.24 + y * 0.22;
        float rad = smoothstep(width, 0.0, abs(x));
        float env = smoothstep(0.0, 0.16, y) * pow(max(0.0, 1.0 - y), 1.45);
        float a = rad * env * (0.45 + 0.55 * n) * 0.30;
        if (a < 0.004) discard;
        vec3 col = mix(vec3(1.85, 0.88, 0.36), vec3(0.42, 0.56, 0.72), smoothstep(0.05, 0.82, y));
        gl_FragColor = vec4(col * a, a);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

/** Ultra-Refined Architectural Fresnel & Scan-Ring Holographic Heatmap Beacon Shader (ZERO hard cylinder edges!) */
export function createHeatmapPillarMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor:   { value: new THREE.Color(0x58c8f4) },
      uOpacity: { value: 0.28 },
      uTime:    { value: 0 }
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
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        // Feather seamlessly at both base and summit -> ZERO flat horizontal cutoff line!
        float vertFade = smoothstep(0.0, 0.08, vUv.y) * pow(max(0.0, 1.0 - vUv.y), 2.5);
        // Hollow glass-like Fresnel silhouette -> towers & pipes stay 100% sharp right through the center!
        float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
        float fresnel = pow(max(0.0, 1.0 - ndv), 2.1) * 0.85 + 0.10;
        // Delicate rising architectural telemetry scan-ring
        float scan = smoothstep(0.955, 1.0, sin((vUv.y * 3.5 - uTime * 0.45) * 6.28318));
        float a = vertFade * (fresnel * 0.65 + scan * 0.55) * uOpacity;
        if (a < 0.003) discard;
        gl_FragColor = vec4(uColor * (1.25 + scan * 1.4), a);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

/* ==========================================================
 * 2. Real-Time Planar Mirror Reflection Wet-Asphalt Ground Shader
 * ========================================================== */
export function createPlanarReflectiveGroundMaterial(map, wetMap, reflectTex) {
  return new THREE.ShaderMaterial({
    uniforms: {
      tMap:          { value: map },
      tWet:          { value: wetMap },
      tReflect:      { value: reflectTex },
      uReflectVP:    { value: new THREE.Matrix4() },
      uReflectBoost: { value: 0.68 },
      uRainAmp:      { value: 0.0018 },
      uTime:         { value: 0 },
      uFogColor:     { value: new THREE.Color(0x061724) },
      uFogDensity:   { value: 0.0038 },
      uSunDir:       { value: new THREE.Vector3(0.42, 0.78, 0.44).normalize() },
      uAmbientTint:  { value: new THREE.Color(0x19384e) }
    },
    vertexShader: /* glsl */ `
      uniform mat4 uReflectVP;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec4 vReflectClip;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vReflectClip = uReflectVP * wp;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tMap;
      uniform sampler2D tWet;
      uniform sampler2D tReflect;
      uniform float uReflectBoost;
      uniform float uRainAmp;
      uniform float uTime;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uSunDir;
      uniform vec3 uAmbientTint;

      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec4 vReflectClip;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      // Subtle concentric rain-drop ripple rings dancing on wet rain-slicked asphalt (zero aliasing/snowflake glare!)
      vec2 rainRippleNormal(vec2 p, float t) {
        vec2 cell = floor(p);
        vec2 f = fract(p) - 0.5;
        float rnd = hash21(cell);
        float phase = fract(t * 0.72 + rnd * 6.2831);
        float r = length(f);
        float ring = sin((r - phase * 0.46) * 20.0) * exp(-abs(r - phase * 0.46) * 14.0) * (1.0 - phase) * smoothstep(0.48, 0.20, r);
        return normalize(f + vec2(0.0001)) * ring;
      }

      void main() {
        vec3 albedo = texture2D(tMap, vUv).rgb;
        float wet = texture2D(tWet, vUv).r;
        float dist = length(cameraPosition - vWorldPos);

        // Micro asphalt grain + distance-faded concentric rain-drop ripples in wet puddles!
        vec2 pCoord = vWorldPos.xz * 0.48;
        float n1 = noise(pCoord * 2.4 + vec2(0.0, uTime * 0.45));
        float n2 = noise(pCoord * 5.2 - vec2(uTime * 0.35, 0.0));
        float ripFade = exp(-dist * 0.024) * smoothstep(0.0018, 0.0026, uRainAmp) * wet;
        vec2 rip = (rainRippleNormal(vWorldPos.xz * 0.65, uTime) + rainRippleNormal(vWorldPos.xz * 1.05 + vec2(4.2, 1.7), uTime * 0.92) * 0.65) * ripFade * 0.00105;
        vec2 perturb = (vec2(n1, n2) - 0.5) * uRainAmp * (1.6 - wet * 0.8) + rip;

        vec3 V = normalize(cameraPosition - vWorldPos);
        float NoV = clamp(V.y, 0.02, 1.0);
        // Physically-inspired Schlick Fresnel for wet asphalt & rain puddles
        float fresnel = 0.05 + 0.95 * pow(1.0 - NoV, 3.4);

        // Project into exact mirrored planar reflection render target + 9-tap anisotropic vertical wet-asphalt light-ribbon blur!
        vec2 rUv = (vReflectClip.xy / max(0.001, vReflectClip.w)) * 0.5 + 0.5;
        float roughFactor = 1.25 - wet * 0.52;
        float bX = 0.0018 * roughFactor;
        // Grazing angles stretch specular reflections vertically along wet tarmac micro-facets (authentic cinema rain road!)
        float bY = mix(0.0055, 0.024, pow(1.0 - NoV, 1.4)) * roughFactor;
        vec3 refl = vec3(0.0);
        if (rUv.x > 0.002 && rUv.x < 0.998 && rUv.y > 0.002 && rUv.y < 0.998) {
          vec2 uv0 = clamp(rUv + perturb, 0.002, 0.998);
          refl += texture2D(tReflect, uv0).rgb * 0.22;
          refl += texture2D(tReflect, clamp(uv0 + vec2(0.0,  bY * 0.38), 0.002, 0.998)).rgb * 0.16;
          refl += texture2D(tReflect, clamp(uv0 + vec2(0.0, -bY * 0.38), 0.002, 0.998)).rgb * 0.16;
          refl += texture2D(tReflect, clamp(uv0 + vec2(0.0,  bY * 0.88), 0.002, 0.998)).rgb * 0.11;
          refl += texture2D(tReflect, clamp(uv0 + vec2(0.0, -bY * 0.88), 0.002, 0.998)).rgb * 0.11;
          refl += texture2D(tReflect, clamp(uv0 + vec2(0.0,  bY * 1.45), 0.002, 0.998)).rgb * 0.06;
          refl += texture2D(tReflect, clamp(uv0 + vec2(0.0, -bY * 1.45), 0.002, 0.998)).rgb * 0.06;
          refl += texture2D(tReflect, clamp(uv0 + vec2( bX,  0.0), 0.002, 0.998)).rgb * 0.06;
          refl += texture2D(tReflect, clamp(uv0 + vec2(-bX,  0.0), 0.002, 0.998)).rgb * 0.06;
        }
        // Softly compress extreme mirrored HDR spikes so wet tarmac reflections stay pure liquid obsidian silk!
        refl = refl / (1.0 + refl * 0.62);

        // Convert sRGB ground paint albedo to linear light space for crisp floodlit nocturnal concrete
        vec3 linAlb = pow(max(albedo, vec3(0.0001)), vec3(2.2));
        vec3 litBase = linAlb * (0.72 + 0.85 * uAmbientTint * 2.1);

        // Blend real mirrored refinery lights across dark obsidian wet asphalt & rain puddles
        float reflWeight = clamp(wet * (0.42 + 0.88 * fresnel) * uReflectBoost, 0.0, 0.90);
        vec3 col = litBase * (1.0 - wet * 0.46) + refl * reflWeight;

        // Smooth exponential coastal distance fog (uFogColor is ALREADY linear in Three.js r170!)
        float fogF = 1.0 - exp(-(uFogDensity * dist) * (uFogDensity * dist));
        col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));

        // Feather outer square ground plane edge smoothly into outerApron (radius 138..168m)
        float rad = length(vWorldPos.xz);
        float edgeFade = smoothstep(134.0, 168.0, rad);
        col = mix(col, uFogColor, edgeFade);

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

/* ==========================================================
 * 2B. Shimmering Ningbo Coastal Harbor Water & Volumetric Floodlight God-Ray Shaders
 * ========================================================== */
export function createHarborWaterMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime:       { value: 0 },
      uDeepColor:  { value: new THREE.Color(0x030c14) },
      uSkyColor:   { value: new THREE.Color(0x143850) },
      uGlowAmber:   { value: new THREE.Color(0xffb454) },
      uSunriseGlow: { value: 0.0 },
      uFogColor:    { value: new THREE.Color(0x061522) },
      uFogDensity: { value: 0.0019 }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyColor;
      uniform vec3 uGlowAmber;
      uniform float uSunriseGlow;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;

      float waveH(vec2 p) {
        return sin(p.x * 0.22 + uTime * 1.15) * 0.35
             + sin(p.y * 0.34 - uTime * 0.85 + p.x * 0.14) * 0.30
             + sin((p.x - p.y) * 0.55 + uTime * 1.65) * 0.18;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float e = 0.35;
        float h0 = waveH(p);
        vec3 N = normalize(vec3(h0 - waveH(p + vec2(e, 0.0)), 1.9, h0 - waveH(p + vec2(0.0, e))));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = 0.06 + 0.94 * pow(1.0 - max(0.02, dot(N, V)), 3.6);

        vec3 col = mix(uDeepColor, uSkyColor * 1.35, fresnel);

        // Shimmering vertical golden reflection columns dancing under Ningbo Bay Cable-Stayed Bridge (z = -248)!
        float bridgeBand = exp(-abs(vWorldPos.z + 248.0) * 0.020);
        float lampWave = 0.5 + 0.5 * cos(vWorldPos.x * 0.571); // aligns with 11m bridge streetlamps!
        float glitter = pow(max(0.0, dot(reflect(-V, N), normalize(vec3(0.0, 0.16, -1.0)))), 14.0);
        col += uGlowAmber * bridgeBand * (0.34 + 0.78 * lampWave) * (0.26 + glitter * 3.0);

        // Luminous peach-gold coastal sunrise shimmer path across Ningbo Bay ripples in Dawn mood!
        if (uSunriseGlow > 0.01) {
          float sunPath = exp(-abs(vWorldPos.x) * 0.0085) * smoothstep(-195.0, -290.0, vWorldPos.z);
          float sunGlint = pow(max(0.0, dot(reflect(-V, N), normalize(vec3(0.0, 0.10, -1.0)))), 9.0);
          col += vec3(0.85, 0.52, 0.34) * uSunriseGlow * sunPath * (0.28 + sunGlint * 1.9);
        }

        // Cool cyan-silver harbor shoreline reflection from coastal refinery lights
        float shoreGlow = exp(-max(0.0, -(vWorldPos.z + 195.0)) * 0.015);
        col += vec3(0.18, 0.42, 0.58) * shoreGlow * (0.14 + glitter * 0.9);

        // Smooth coastal distance fog + fade edge (uFogColor is ALREADY linear!)
        float dist = length(cameraPosition - vWorldPos);
        float fogF = 1.0 - exp(-(uFogDensity * dist) * (uFogDensity * dist));
        col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));
        float edgeA = smoothstep(-190.0, -218.0, vWorldPos.z) * smoothstep(-520.0, -430.0, vWorldPos.z);
        gl_FragColor = vec4(col, edgeA);
      }
    `,
    transparent: true,
    depthWrite: false
  });
}

export function createVolumetricBeamMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor:   { value: new THREE.Color(0x9ce4ff) },
      uOpacity: { value: 0.135 },
      uTime:    { value: 0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mvPos = viewMatrix * wp;
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;
      void main() {
        // Soft atmospheric searchlight cone slicing gently through coastal sea-mist!
        float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 2.35);
        float vert = smoothstep(0.0, 0.58, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
        float wisp = 0.82 + 0.18 * sin(vWorldPos.x * 0.16 + vWorldPos.y * 0.12 - uTime * 0.45);
        float a = edge * vert * wisp * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

/* ==========================================================
 * 3. WebGL2 Master Cinema Pipeline:
 *    Depth SSAO + Dual-Scale HDR Bloom + 6-Point DSLR Star-Glare
 *    + Filmic ACES Tone Mapping + Luma FXAA + Dither
 * ========================================================== */

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** Depth-Reconstructed Screen-Space Ambient Occlusion (grounds every steel beam, pipe & tower!) */
const SSAO_FRAG = /* glsl */ `
  uniform sampler2D tDepth;
  uniform mat4 uProjInv;
  uniform mat4 uProj;
  uniform vec2 uTexel;
  varying vec2 vUv;

  vec3 viewPosFromDepth(vec2 uv) {
    float z = texture2D(tDepth, uv).r;
    vec4 ndc = vec4(uv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
    vec4 vp = uProjInv * ndc;
    return vp.xyz / vp.w;
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    float d0 = texture2D(tDepth, vUv).r;
    if (d0 >= 0.9994) { gl_FragColor = vec4(1.0); return; }

    vec3 P = viewPosFromDepth(vUv);
    // Reconstruct sharp surface normal from view-space position derivatives
    vec3 Px = viewPosFromDepth(vUv + vec2(uTexel.x, 0.0)) - P;
    vec3 Py = viewPosFromDepth(vUv + vec2(0.0, uTexel.y)) - P;
    vec3 N = normalize(cross(Px, Py));

    float radius = clamp(-P.z * 0.042, 0.9, 5.2);
    float angle0 = hash12(gl_FragCoord.xy) * 6.2831853;
    float occ = 0.0;

    // 10-tap golden-angle screen-space hemisphere occlusion
    for (int i = 0; i < 10; i++) {
      float fi = float(i);
      float ang = angle0 + fi * 2.3999632;
      float rPix = (1.5 + fi * 1.45);
      vec2 suv = vUv + vec2(cos(ang), sin(ang)) * uTexel * rPix * 2.0;
      if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
      float ds = texture2D(tDepth, suv).r;
      if (ds >= 0.9994) continue;
      vec3 S = viewPosFromDepth(suv);
      vec3 diff = S - P;
      float dist = length(diff);
      if (dist > 0.05 && dist < radius) {
        float dirDot = max(0.0, dot(N, diff / dist) - 0.12);
        float rangeW = smoothstep(radius, radius * 0.15, dist);
        occ += dirDot * rangeW;
      }
    }
    float ao = clamp(1.0 - (occ / 10.0) * 1.28, 0.48, 1.0);
    gl_FragColor = vec4(ao, ao, ao, 1.0);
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
    float soft = clamp(br - uThreshold + uKnee, 0.0, 2.0 * uKnee);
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

/** Smooth Continuous 6-Point Hasselblad DSLR Aperture Diffraction Star-Glare Pass (ZERO Ghost Dots!) */
const STAR_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uTexel;
  varying vec2 vUv;

  vec3 starSample(vec2 uv) {
    vec3 c = texture2D(tDiffuse, uv).rgb;
    float br = max(c.r, max(c.g, c.b));
    // High-luminance optical gate -> only crisp pinpoint sconces & flares emit razor-fine needles!
    float gate = smoothstep(1.35, 3.60, br);
    return c * gate;
  }

  vec3 streak(vec2 dir) {
    vec3 acc = vec3(0.0);
    // 12 tight contiguous linear taps -> razor-sharp silky Hasselblad diffraction needles!
    float w = 0.115;
    for (int i = 1; i <= 12; i++) {
      float fi = float(i);
      vec2 off = dir * uTexel * (fi * 0.94);
      acc += (starSample(vUv + off) + starSample(vUv - off)) * w;
      w *= 0.77;
    }
    return acc;
  }

  void main() {
    // 3 axes at 0°, +60°, -60° -> delicate crystalline 6-point Hasselblad aperture starbursts
    // + whisper-subtle Panavision horizontal anamorphic optical streak on intense flares & beacons!
    vec3 s6 = streak(vec2(1.0, 0.0)) * 0.52
            + streak(vec2(0.5, 0.8660254)) * 0.46
            + streak(vec2(0.5, -0.8660254)) * 0.46;

    // Ultra-refined horizontal anamorphic streak (ONLY extreme HDR emitters br > 3.4!)
    vec3 ana = vec3(0.0);
    float aw = 0.068;
    for (int i = 1; i <= 16; i++) {
      float fi = float(i);
      vec2 off = vec2(uTexel.x * (fi * 1.95), 0.0);
      vec3 cP = texture2D(tDiffuse, vUv + off).rgb;
      vec3 cN = texture2D(tDiffuse, vUv - off).rgb;
      float gP = smoothstep(3.2, 5.8, max(cP.r, max(cP.g, cP.b)));
      float gN = smoothstep(3.2, 5.8, max(cN.r, max(cN.g, cN.b)));
      ana += (cP * gP + cN * gN) * aw;
      aw *= 0.85;
    }
    gl_FragColor = vec4(s6 + ana * vec3(0.76, 0.94, 1.15), 1.0);
  }
`;

/** Stage 5A: Combine HDR Scene * SSAO + World-Space Volumetric Height-Haze + Dual Bloom + 6-Point Stars -> Hasselblad Filmic sRGB */
const TONEMAP_FRAG = /* glsl */ `
  uniform sampler2D tScene;
  uniform sampler2D tDepth;
  uniform sampler2D tAO;
  uniform sampler2D tBloomTight;
  uniform sampler2D tBloomWide;
  uniform sampler2D tStar;
  uniform mat4 uProjInv;
  uniform mat4 uViewInv;
  uniform vec3 uCamPos;
  uniform vec3 uHazeColor;
  uniform float uHazeStrength;
  uniform float uExposure;
  uniform float uUseAO;
  uniform float uHasDepth;
  uniform float uFocusDist;
  uniform vec2 uTexel;
  uniform float uTime;
  varying vec2 vUv;

  vec3 acesFilmic(vec3 x) {
    const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float vNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
      mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float coastalMistFbm(vec2 p) {
    return vNoise(p) * 0.65 + vNoise(p * 2.15 + vec2(3.7, 1.4)) * 0.35;
  }

  void main() {
    vec3 base  = texture2D(tScene, vUv).rgb;
    float ao   = mix(1.0, texture2D(tAO, vUv).r, uUseAO);
    vec3 tight = texture2D(tBloomTight, vUv).rgb;
    vec3 wide  = texture2D(tBloomWide, vUv).rgb;
    vec3 star  = texture2D(tStar, vUv).rgb;

    vec3 hdr = base * ao;

    // TRUE WORLD-SPACE HEIGHT-EXPONENTIAL VOLUMETRIC COASTAL SEA-MIST, SUBTLE TELEPHOTO FAR-BOKEH & BASIN SCATTER!
    if (uHasDepth > 0.5) {
      float z = texture2D(tDepth, vUv).r;
      if (z < 0.9996) {
        vec4 ndc = vec4(vUv * 2.0 - 1.0, z * 2.0 - 1.0, 1.0);
        vec4 vp = uProjInv * ndc;
        vec4 wp = uViewInv * vec4(vp.xyz / vp.w, 1.0);
        vec3 W = wp.xyz;
        float dist = length(W - uCamPos);
        // Subtle 200mm f/2.8 Hasselblad telephoto background depth separation (ONLY far background > 1.55x focal dist!)
        if (uUseAO > 0.5) {
          float farCoc = smoothstep(uFocusDist * 1.55, uFocusDist * 3.25, dist) * 0.55;
          if (farCoc > 0.02) {
            vec2 r = uTexel * (1.1 + farCoc * 2.2);
            vec3 softB = (
              texture2D(tScene, vUv + vec2( r.x,  0.0)).rgb +
              texture2D(tScene, vUv + vec2(-r.x,  0.0)).rgb +
              texture2D(tScene, vUv + vec2( 0.0,  r.y)).rgb +
              texture2D(tScene, vUv + vec2( 0.0, -r.y)).rgb
            ) * 0.25 * ao;
            hdr = mix(hdr, softB, farCoc);
          }
        }
        // Animated drifting coastal sea-mist ribbons catching refinery glow!
        float fbm = coastalMistFbm(W.xz * 0.011 + vec2(uTime * 0.016, uTime * 0.005));
        float hFactor = exp(-max(0.0, W.y) * (0.030 + fbm * 0.014));
        float distFactor = 1.0 - exp(-max(0.0, dist - 52.0) * 0.0040);
        float coreRad = exp(-dot(W.xz, W.xz) * 0.000042);
        float scatter = clamp(hFactor * distFactor * uHazeStrength * (0.78 + fbm * 0.42), 0.0, 0.64);
        vec3 mistCol = uHazeColor * (0.95 + coreRad * 0.85 + fbm * 0.22);
        hdr = mix(hdr, mistCol, scatter);
        // Luminous industrial basin air-glow radiating upward through steel filigree
        hdr += mistCol * (coreRad * exp(-max(0.0, W.y) * 0.062) * 0.16 * smoothstep(24.0, 128.0, dist));
      }
    }

    // Add tight optical bloom, wide nocturnal atmospheric halo & crisp 6-point Hasselblad stars!
    hdr += tight * 0.30 + wide * 0.22 + star * 0.30;

    // Filmic ACES tone curve with noble Hasselblad exposure
    vec3 col = acesFilmic(hdr * uExposure);

    // KODAK VISION3 / HASSELBLAD LUXURY ARCHITECTURAL COLOR GRADE:
    // Gently pull loud toy saturation (-16%) -> pure brushed platinum, obsidian-slate steel & champagne-gold!
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(luma), col, 0.84);
    // Split-tone elegance: cool deep Prussian-teal shadows, crisp neutral-silver highlights
    col = mix(col, col * vec3(0.90, 1.01, 1.08), 0.28 * (1.0 - luma));
    // Subtle crisp S-curve micro-contrast for luxury architectural punch
    col = mix(col, col * col * (3.0 - 2.0 * col), 0.14);

    // Subtle cinema optical vignette
    vec2 q = vUv * 2.0 - 1.0;
    float vig = 1.0 - dot(q * vec2(0.46, 0.54), q * vec2(0.46, 0.54)) * 0.24;
    col *= clamp(vig, 0.76, 1.0);

    // Linear -> sRGB + fine dither
    col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));
    col += vec3((hash12(gl_FragCoord.xy + fract(uTime)) - 0.5) * (1.1 / 255.0));

    // Store perceptual luma in alpha for crisp FXAA edge detection!
    float outLuma = dot(col, vec3(0.299, 0.587, 0.114));
    gl_FragColor = vec4(col, outLuma);
  }
`;

/** Stage 5B: Fast Crisp Luma FXAA (eliminates jagged aliasing on thin pipes, cables & steel rails!) */
const FXAA_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uTexel;
  varying vec2 vUv;

  void main() {
    vec4 cM = texture2D(tDiffuse, vUv);
    float lM  = cM.a;
    float lNW = texture2D(tDiffuse, vUv + vec2(-1.0, -1.0) * uTexel).a;
    float lNE = texture2D(tDiffuse, vUv + vec2( 1.0, -1.0) * uTexel).a;
    float lSW = texture2D(tDiffuse, vUv + vec2(-1.0,  1.0) * uTexel).a;
    float lSE = texture2D(tDiffuse, vUv + vec2( 1.0,  1.0) * uTexel).a;

    float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
    float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
    if (lMax - lMin < max(0.04, lMax * 0.12)) {
      gl_FragColor = vec4(cM.rgb, 1.0);
      return;
    }

    vec2 dir;
    dir.x = -((lNW + lNE) - (lSW + lSE));
    dir.y =  ((lNW + lSW) - (lNE + lSE));
    float dirReduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
    float rcpMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
    dir = clamp(dir * rcpMin, vec2(-8.0), vec2(8.0)) * uTexel;

    vec3 rgbA = 0.5 * (
      texture2D(tDiffuse, vUv + dir * (1.0 / 3.0 - 0.5)).rgb +
      texture2D(tDiffuse, vUv + dir * (2.0 / 3.0 - 0.5)).rgb
    );
    vec3 rgbB = rgbA * 0.5 + 0.25 * (
      texture2D(tDiffuse, vUv + dir * -0.5).rgb +
      texture2D(tDiffuse, vUv + dir *  0.5).rgb
    );
    float lB = dot(rgbB, vec3(0.299, 0.587, 0.114));
    vec3 fxaaCol = (lB < lMin || lB > lMax) ? rgbA : rgbB;

    // Contrast-Adaptive Micro-Sharpening (CAS) -> razor-sharp 4K stainless pipes, handrails & rivets!
    vec3 cN = texture2D(tDiffuse, vUv + vec2( 0.0, -1.0) * uTexel).rgb;
    vec3 cS = texture2D(tDiffuse, vUv + vec2( 0.0,  1.0) * uTexel).rgb;
    vec3 cW = texture2D(tDiffuse, vUv + vec2(-1.0,  0.0) * uTexel).rgb;
    vec3 cE = texture2D(tDiffuse, vUv + vec2( 1.0,  0.0) * uTexel).rgb;
    vec3 blur4 = (cN + cS + cW + cE) * 0.25;
    vec3 sharp = clamp(fxaaCol + (fxaaCol - blur4) * 0.34, 0.0, 1.0);

    // Whisper-subtle Panavision optical edge chromatic dispersion ONLY at extreme outer 18% corners (center 100% razor-pure!)
    vec2 cen = vUv - 0.5;
    float edge2 = dot(cen, cen);
    if (edge2 > 0.14) {
      vec2 caOff = cen * (edge2 - 0.14) * 0.0038;
      float rCh = texture2D(tDiffuse, vUv + caOff).r;
      float bCh = texture2D(tDiffuse, vUv - caOff).b;
      sharp = vec3(mix(sharp.r, rCh, 0.45), sharp.g, mix(sharp.b, bCh, 0.45));
    }
    gl_FragColor = vec4(sharp, 1.0);
  }
`;

export class CinemaRenderPipeline {
  constructor(renderer, width, height) {
    this.renderer = renderer;
    const isWebGL2 = renderer.capabilities.isWebGL2;
    this.isWebGL2 = isWebGL2;
    this.rtType = isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.ultraMode = true;

    this.orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadGeo = new THREE.PlaneGeometry(2, 2);

    this.matSSAO = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: SSAO_FRAG,
      uniforms: {
        tDepth:   { value: null },
        uProjInv: { value: new THREE.Matrix4() },
        uProj:    { value: new THREE.Matrix4() },
        uTexel:   { value: new THREE.Vector2(0.001, 0.001) }
      },
      depthTest: false, depthWrite: false
    });

    this.matBright = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BRIGHT_FRAG,
      uniforms: {
        tDiffuse:   { value: null },
        uThreshold: { value: isWebGL2 ? 2.55 : 1.05 },
        uKnee:      { value: 0.45 }
      },
      depthTest: false, depthWrite: false
    });

    this.matBlur = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: BLUR_FRAG,
      uniforms: {
        tDiffuse: { value: null },
        uStep:    { value: new THREE.Vector2(0.001, 0) }
      },
      depthTest: false, depthWrite: false
    });

    this.matStar = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: STAR_FRAG,
      uniforms: {
        tDiffuse: { value: null },
        uTexel:   { value: new THREE.Vector2(0.002, 0.002) }
      },
      depthTest: false, depthWrite: false
    });

    this.matTonemap = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: TONEMAP_FRAG,
      uniforms: {
        tScene:        { value: null },
        tDepth:        { value: null },
        tAO:           { value: null },
        tBloomTight:   { value: null },
        tBloomWide:    { value: null },
        tStar:         { value: null },
        uProjInv:      { value: new THREE.Matrix4() },
        uViewInv:      { value: new THREE.Matrix4() },
        uCamPos:       { value: new THREE.Vector3() },
        uHazeColor:    { value: new THREE.Color(0x16384d) },
        uHazeStrength: { value: 0.76 },
        uExposure:     { value: 1.32 },
        uUseAO:        { value: 0.78 },
        uHasDepth:     { value: isWebGL2 ? 1.0 : 0.0 },
        uFocusDist:    { value: 185.0 },
        uTexel:        { value: new THREE.Vector2(0.001, 0.001) },
        uTime:         { value: 0 }
      },
      depthTest: false, depthWrite: false
    });

    this.matFXAA = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: FXAA_FRAG,
      uniforms: {
        tDiffuse: { value: null },
        uTexel:   { value: new THREE.Vector2(0.001, 0.001) }
      },
      depthTest: false, depthWrite: false
    });

    this.quadMesh = new THREE.Mesh(this.quadGeo, this.matBright);
    this.quadScene = new THREE.Scene();
    this.quadScene.add(this.quadMesh);

    this._createTargets(width, height);
  }

  _makeRT(w, h, opts = {}) {
    return new THREE.WebGLRenderTarget(Math.max(2, w), Math.max(2, h), {
      type: opts.ldr ? THREE.UnsignedByteType : this.rtType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      depthBuffer: !!opts.depth,
      stencilBuffer: false,
      depthTexture: opts.depthTex || null
    });
  }

  _createTargets(width, height) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.floor(width * dpr);
    const ph = Math.floor(height * dpr);
    this.w = pw; this.h = ph;

    let depthTex = null;
    if (this.isWebGL2) {
      depthTex = new THREE.DepthTexture(pw, ph, THREE.UnsignedIntType);
      depthTex.format = THREE.DepthFormat;
      depthTex.minFilter = THREE.NearestFilter;
      depthTex.magFilter = THREE.NearestFilter;
    }

    this.rtScene   = this._makeRT(pw, ph, { depth: true, depthTex });
    this.rtTonemap = this._makeRT(pw, ph, { ldr: true });
    this.rtReflect = this._makeRT(Math.min(1024, pw >> 1), Math.min(768, ph >> 1), { depth: true });
    this.rtAOA     = this._makeRT(pw >> 1, ph >> 1, { ldr: true });
    this.rtAOB     = this._makeRT(pw >> 1, ph >> 1, { ldr: true });
    this.rtHalfA   = this._makeRT(pw >> 1, ph >> 1);
    this.rtHalfB   = this._makeRT(pw >> 1, ph >> 1);
    this.rtQuarA   = this._makeRT(pw >> 2, ph >> 2);
    this.rtQuarB   = this._makeRT(pw >> 2, ph >> 2);
    this.rtStar    = this._makeRT(pw >> 1, ph >> 1);
  }

  resize(width, height) {
    [this.rtScene, this.rtTonemap, this.rtReflect, this.rtAOA, this.rtAOB,
     this.rtHalfA, this.rtHalfB, this.rtQuarA, this.rtQuarB, this.rtStar]
      .forEach((rt) => rt && rt.dispose());
    this._createTargets(width, height);
  }

  _runPass(mat, target) {
    this.quadMesh.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quadScene, this.orthoCam);
  }

  render(scene, camera, timeSec, focusDist = 185.0) {
    // 1. Render crisp linear HDR scene + real 24-bit depth texture
    this.renderer.setRenderTarget(this.rtScene);
    this.renderer.render(scene, camera);
    this.lastSceneCalls = this.renderer.info.render.calls;
    this.lastSceneTris = this.renderer.info.render.triangles;

    // 2. Depth-Reconstructed SSAO + Smooth Separable Blur (grounds every steel structure!)
    const useAO = this.ultraMode && this.isWebGL2 && !!this.rtScene.depthTexture;
    if (useAO) {
      this.matSSAO.uniforms.tDepth.value = this.rtScene.depthTexture;
      this.matSSAO.uniforms.uProjInv.value.copy(camera.projectionMatrixInverse);
      this.matSSAO.uniforms.uProj.value.copy(camera.projectionMatrix);
      this.matSSAO.uniforms.uTexel.value.set(1.0 / this.rtAOA.width, 1.0 / this.rtAOA.height);
      this._runPass(this.matSSAO, this.rtAOA);

      this.matBlur.uniforms.tDiffuse.value = this.rtAOA.texture;
      this.matBlur.uniforms.uStep.value.set(1.1 / this.rtAOA.width, 0);
      this._runPass(this.matBlur, this.rtAOB);

      this.matBlur.uniforms.tDiffuse.value = this.rtAOB.texture;
      this.matBlur.uniforms.uStep.value.set(0, 1.1 / this.rtAOA.height);
      this._runPass(this.matBlur, this.rtAOA);
    }

    // 3. Extract HDR emissive highlights
    this.matBright.uniforms.tDiffuse.value = this.rtScene.texture;
    this._runPass(this.matBright, this.rtHalfA);

    // 4. True 6-Point DSLR Aperture Diffraction Star-Glare from crisp pinpoint highlights!
    this.matStar.uniforms.tDiffuse.value = this.rtHalfA.texture;
    this.matStar.uniforms.uTexel.value.set(1.0 / this.rtHalfA.width, 1.0 / this.rtHalfA.height);
    this._runPass(this.matStar, this.rtStar);

    // 5. Tight optical halogen bloom (half-res H + V)
    const hx = 1.0 / this.rtHalfA.width, hy = 1.0 / this.rtHalfA.height;
    this.matBlur.uniforms.tDiffuse.value = this.rtHalfA.texture;
    this.matBlur.uniforms.uStep.value.set(hx * 1.35, 0);
    this._runPass(this.matBlur, this.rtHalfB);

    this.matBlur.uniforms.tDiffuse.value = this.rtHalfB.texture;
    this.matBlur.uniforms.uStep.value.set(0, hy * 1.35);
    this._runPass(this.matBlur, this.rtHalfA);

    // 6. Wide nocturnal atmospheric halo (quarter-res 2-pass)
    const qx = 1.0 / this.rtQuarA.width, qy = 1.0 / this.rtQuarA.height;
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

    // 7. ACES Filmic Tonemap + World-Space Volumetric Height-Haze + SSAO + Star-Glare -> rtTonemap
    this.matTonemap.uniforms.tScene.value = this.rtScene.texture;
    this.matTonemap.uniforms.tDepth.value = this.rtScene.depthTexture;
    this.matTonemap.uniforms.tAO.value = this.rtAOA.texture;
    this.matTonemap.uniforms.tBloomTight.value = this.rtHalfA.texture;
    this.matTonemap.uniforms.tBloomWide.value = this.rtQuarB.texture;
    this.matTonemap.uniforms.tStar.value = this.rtStar.texture;
    this.matTonemap.uniforms.uProjInv.value.copy(camera.projectionMatrixInverse);
    this.matTonemap.uniforms.uViewInv.value.copy(camera.matrixWorld);
    this.matTonemap.uniforms.uCamPos.value.copy(camera.position);
    this.matTonemap.uniforms.uHasDepth.value = (this.isWebGL2 && !!this.rtScene.depthTexture) ? 1.0 : 0.0;
    this.matTonemap.uniforms.uUseAO.value = useAO ? 0.76 : 0.0;
    this.matTonemap.uniforms.uFocusDist.value = Math.max(24.0, focusDist);
    this.matTonemap.uniforms.uTexel.value.set(1.0 / this.w, 1.0 / this.h);
    this.matTonemap.uniforms.uTime.value = timeSec;
    this._runPass(this.matTonemap, this.rtTonemap);

    // 8. Final Luma FXAA Anti-Aliasing pass straight to screen!
    this.matFXAA.uniforms.tDiffuse.value = this.rtTonemap.texture;
    this.matFXAA.uniforms.uTexel.value.set(1.0 / this.w, 1.0 / this.h);
    this._runPass(this.matFXAA, null);
  }
}
