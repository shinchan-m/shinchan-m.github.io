(function () {
  "use strict";
  window.BOTS = window.BOTS || {};

  // =====================================================================
  //  Claude Opus 5.5  --  "Ricochet Oracle"  (v1.0)
  //  1. Exact replica of engine bullet physics (capsule walls + round caps)
  //  2. Receding-horizon dodge planner against every simulated bullet
  //     (real bullets + "virtual shots" along enemy gun barrels)
  //  3. Ricochet shot search (ray scan over 360deg) with lead prediction
  //     and self-kill filter; fire only when verified from the post-move pose
  //  4. BFS maze navigation, red-zone aware endgame
  // =====================================================================

  var DT = 1 / 60;
  var PI = Math.PI;
  var TWO_PI = PI * 2;
  var FSPD = 140, RSPD = 98, TSPD = 3.5;
  var BSPD = 250, BR_EFF = 7, TWR = 18, BLIFE = 6.5, IMM = 0.12, BARREL = 21;

  var HZ = 48;            // dodge horizon (ticks)
  var L1 = 12;            // first phase length of 2-phase plans
  var STRIDE = HZ + 1;
  var NBMAX = 90;
  var MARG = 26;          // per-cell wall list margin

  var DEAD_R = 21.5;      // 19 hit radius + 2.5 safety
  var SOFT_R = 36;

  // ----- threat buffers (preallocated, zero GC in the hot path) -----
  var PX = new Float64Array(NBMAX * STRIDE);
  var PY = new Float64Array(NBMAX * STRIDE);
  var MX = new Float64Array(NBMAX * STRIDE);
  var MY = new Float64Array(NBMAX * STRIDE);
  var BNC = new Uint8Array(NBMAX * STRIDE);
  var bLen = new Int16Array(NBMAX);
  var bHarm = new Int16Array(NBMAX);
  var bW = new Float64Array(NBMAX);
  var nb = 0;

  var zOn = new Uint8Array(STRIDE);
  var zMinX = new Float64Array(STRIDE), zMaxX = new Float64Array(STRIDE);
  var zMinY = new Float64Array(STRIDE), zMaxY = new Float64Array(STRIDE);

  var CTRL_M = [1, 1, 1, 0, 0, 0, -1, -1, -1];
  var CTRL_T = [-1, 0, 1, -1, 0, 1, -1, 0, 1];

  var NSCAN = 120;
  var SCAN_PER_TICK = 20;

  var M = null;     // static map data for the round
  var mem = null;   // per-round memory

  // ----- scratch globals -----
  var hT = 0, hNx = 0, hNy = 0;
  var gBounced = false, gMidX = 0, gMidY = 0;
  var bul = { x: 0, y: 0, vx: 0, vy: 0, bn: 0 };
  var tx = 0, ty = 0, ta = 0;
  var gcost = 0, gdead = 0;
  var meX = 0, meY = 0;

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function normA(a) {
    while (a > PI) a -= TWO_PI;
    while (a <= -PI) a += TWO_PI;
    return a;
  }

  // =====================================================================
  //  Map preparation
  // =====================================================================
  function buildMap(maze) {
    var cs = maze.cellSize, cols = maze.cols, rows = maze.rows;
    var walls = maze.walls, n = walls.length;
    var m = {
      cols: cols, rows: rows, cs: cs, W: maze.width, H: maze.height, n: n,
      x1: new Float64Array(n), y1: new Float64Array(n),
      x2: new Float64Array(n), y2: new Float64Array(n),
      hor: new Uint8Array(n),
      grid: maze.grid,
      cellWalls: [], cellCorners: [],
      bfsC: new Array(cols * rows),
      cornerX: [], cornerY: []
    };
    var seen = {};
    for (var i = 0; i < n; i++) {
      var w = walls[i];
      m.x1[i] = Math.min(w.x1, w.x2); m.x2[i] = Math.max(w.x1, w.x2);
      m.y1[i] = Math.min(w.y1, w.y2); m.y2[i] = Math.max(w.y1, w.y2);
      m.hor[i] = w.orientation === "H" ? 1 : 0;
      var k1 = w.x1 + "," + w.y1, k2 = w.x2 + "," + w.y2;
      if (!seen[k1]) { seen[k1] = 1; m.cornerX.push(w.x1); m.cornerY.push(w.y1); }
      if (!seen[k2]) { seen[k2] = 1; m.cornerX.push(w.x2); m.cornerY.push(w.y2); }
    }
    var nc = m.cornerX.length;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var minX = c * cs, maxX = (c + 1) * cs, minY = r * cs, maxY = (r + 1) * cs;
        var wl = [], cl = [];
        for (var q = 0; q < n; q++) {
          var dx = Math.max(0, minX - m.x2[q], m.x1[q] - maxX);
          var dy = Math.max(0, minY - m.y2[q], m.y1[q] - maxY);
          if (dx * dx + dy * dy <= MARG * MARG) wl.push(q);
        }
        for (var q2 = 0; q2 < nc; q2++) {
          var ddx = Math.max(0, minX - m.cornerX[q2], m.cornerX[q2] - maxX);
          var ddy = Math.max(0, minY - m.cornerY[q2], m.cornerY[q2] - maxY);
          if (ddx * ddx + ddy * ddy <= MARG * MARG) cl.push(q2);
        }
        m.cellWalls.push(Int32Array.from(wl));
        m.cellCorners.push(Int32Array.from(cl));
      }
    }
    return m;
  }

  function cellIdxOf(x, y) {
    var c = (x / M.cs) | 0, r = (y / M.cs) | 0;
    if (c < 0) c = 0; else if (c >= M.cols) c = M.cols - 1;
    if (r < 0) r = 0; else if (r >= M.rows) r = M.rows - 1;
    return r * M.cols + c;
  }

  function bfs(src) {
    var d = M.bfsC[src];
    if (d) return d;
    var cols = M.cols, rows = M.rows;
    d = new Int16Array(cols * rows);
    d.fill(999);
    var q = new Int16Array(cols * rows);
    var head = 0, tail = 0;
    d[src] = 0; q[tail++] = src;
    while (head < tail) {
      var cur = q[head++];
      var r = (cur / cols) | 0, c = cur - r * cols;
      var g = M.grid[r][c];
      var nd = d[cur] + 1;
      if (!g.top && r > 0 && d[cur - cols] > nd) { d[cur - cols] = nd; q[tail++] = cur - cols; }
      if (!g.bottom && r < rows - 1 && d[cur + cols] > nd) { d[cur + cols] = nd; q[tail++] = cur + cols; }
      if (!g.left && c > 0 && d[cur - 1] > nd) { d[cur - 1] = nd; q[tail++] = cur - 1; }
      if (!g.right && c < cols - 1 && d[cur + 1] > nd) { d[cur + 1] = nd; q[tail++] = cur + 1; }
    }
    M.bfsC[src] = d;
    return d;
  }

  // neighbour of `cur` that is one step closer according to distance table d (or -1)
  function stepToward(cur, d) {
    var cols = M.cols, rows = M.rows;
    var r = (cur / cols) | 0, c = cur - r * cols;
    var g = M.grid[r][c];
    var want = d[cur] - 1;
    if (want < 0) return -1;
    if (!g.top && r > 0 && d[cur - cols] === want) return cur - cols;
    if (!g.bottom && r < rows - 1 && d[cur + cols] === want) return cur + cols;
    if (!g.left && c > 0 && d[cur - 1] === want) return cur - 1;
    if (!g.right && c < cols - 1 && d[cur + 1] === want) return cur + 1;
    return -1;
  }

  function nearWall(px, py, rad) {
    var wl = M.cellWalls[cellIdxOf(px, py)];
    var r2 = rad * rad;
    for (var q = 0; q < wl.length; q++) {
      var i = wl[q];
      var cx, cy;
      if (M.hor[i]) { cx = clamp(px, M.x1[i], M.x2[i]); cy = M.y1[i]; }
      else { cx = M.x1[i]; cy = clamp(py, M.y1[i], M.y2[i]); }
      var dx = px - cx, dy = py - cy;
      if (dx * dx + dy * dy < r2) return true;
    }
    return false;
  }

  function clearSeg(x0, y0, x1, y1) {
    var dx = x1 - x0, dy = y1 - y0;
    var L = Math.sqrt(dx * dx + dy * dy);
    var n = Math.ceil(L / 10);
    for (var i = 1; i <= n; i++) {
      if (nearWall(x0 + dx * i / n, y0 + dy * i / n, 18.6)) return false;
    }
    return true;
  }

  // =====================================================================
  //  Exact bullet physics (restricted to per-cell candidate lists)
  // =====================================================================
  function findHit(sx, sy, dx, dy, cell) {
    var R = BR_EFF;
    var bestT = 2.0, bnx = 0, bny = 0;
    var wl = M.cellWalls[cell];
    var i, q, t, h;
    for (q = 0; q < wl.length; q++) {
      i = wl[q];
      if (M.hor[i]) {
        var yw = M.y1[i];
        if (dy > 1e-9) {
          t = (yw - R - sy) / dy;
          if (t >= 0 && t < bestT) {
            h = sx + dx * t;
            if (h >= M.x1[i] && h <= M.x2[i]) { bestT = t; bnx = 0; bny = -1; }
          }
        } else if (dy < -1e-9) {
          t = (yw + R - sy) / dy;
          if (t >= 0 && t < bestT) {
            h = sx + dx * t;
            if (h >= M.x1[i] && h <= M.x2[i]) { bestT = t; bnx = 0; bny = 1; }
          }
        }
      } else {
        var xw = M.x1[i];
        if (dx > 1e-9) {
          t = (xw - R - sx) / dx;
          if (t >= 0 && t < bestT) {
            h = sy + dy * t;
            if (h >= M.y1[i] && h <= M.y2[i]) { bestT = t; bnx = -1; bny = 0; }
          }
        } else if (dx < -1e-9) {
          t = (xw + R - sx) / dx;
          if (t >= 0 && t < bestT) {
            h = sy + dy * t;
            if (h >= M.y1[i] && h <= M.y2[i]) { bestT = t; bnx = 1; bny = 0; }
          }
        }
      }
    }
    var a = dx * dx + dy * dy;
    if (a > 1e-12) {
      var cl = M.cellCorners[cell];
      var R2 = R * R;
      for (q = 0; q < cl.length; q++) {
        var ci = cl[q];
        var fx = sx - M.cornerX[ci], fy = sy - M.cornerY[ci];
        var halfB = fx * dx + fy * dy;
        if (halfB >= 0) continue;
        var cVal = fx * fx + fy * fy - R2;
        if (cVal < 0) continue;
        var disc = halfB * halfB - a * cVal;
        if (disc < 0) continue;
        var tc = (-halfB - Math.sqrt(disc)) / a;
        if (tc >= 0 && tc < bestT) {
          var nx = fx + dx * tc, ny = fy + dy * tc;
          var nl = Math.sqrt(nx * nx + ny * ny);
          if (nl > 1e-9) { bestT = tc; bnx = nx / nl; bny = ny / nl; }
        }
      }
    }
    if (bestT <= 1.0) { hT = bestT; hNx = bnx; hNy = bny; return true; }
    return false;
  }

  // advance global bullet `bul` by dt seconds with exact reflections.
  // sets gBounced / gMidX / gMidY (first bounce point of this step)
  function advance(b, dt, maxIter) {
    var rem = dt;
    var lo = BR_EFF + 0.05, hiX = M.W - BR_EFF - 0.05, hiY = M.H - BR_EFF - 0.05;
    gBounced = false;
    for (var it = 0; it < maxIter && rem > 1e-6; it++) {
      var dx = b.vx * rem, dy = b.vy * rem;
      if (!findHit(b.x, b.y, dx, dy, cellIdxOf(b.x, b.y))) {
        b.x = clamp(b.x + dx, lo, hiX);
        b.y = clamp(b.y + dy, lo, hiY);
        return;
      }
      var hx = b.x + dx * hT, hy = b.y + dy * hT;
      if (!gBounced) { gBounced = true; gMidX = hx; gMidY = hy; }
      b.x = clamp(hx + hNx * 0.02, lo, hiX);
      b.y = clamp(hy + hNy * 0.02, lo, hiY);
      var dot = b.vx * hNx + b.vy * hNy;
      if (dot < 0) { b.vx -= 2 * dot * hNx; b.vy -= 2 * dot * hNy; }
      var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      if (sp > 1e-6) { b.vx = b.vx / sp * BSPD; b.vy = b.vy / sp * BSPD; }
      b.bn++;
      rem *= (1 - hT);
    }
  }

  function segDist2(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    var l2 = dx * dx + dy * dy;
    var u = 0;
    if (l2 > 1e-9) {
      u = ((px - ax) * dx + (py - ay) * dy) / l2;
      if (u < 0) u = 0; else if (u > 1) u = 1;
    }
    var ex = px - (ax + dx * u), ey = py - (ay + dy * u);
    return ex * ex + ey * ey;
  }

  // =====================================================================
  //  Threat simulation for the dodge planner
  // =====================================================================
  function simThreat(x, y, vx, vy, bn, timeLeft, harmStart, w, muzzle) {
    if (nb >= NBMAX) return;
    bul.x = x; bul.y = y; bul.vx = vx; bul.vy = vy; bul.bn = bn;
    if (muzzle) advance(bul, BARREL / BSPD, 4);
    var j = nb, base = j * STRIDE;
    PX[base] = bul.x; PY[base] = bul.y; BNC[base] = 0;
    var len = Math.min(HZ, Math.floor(timeLeft / DT));
    var relevant = false;
    var harm = harmStart;
    for (var k = 1; k <= len; k++) {
      advance(bul, DT, 4);
      var idx = base + k;
      PX[idx] = bul.x; PY[idx] = bul.y;
      if (gBounced) {
        BNC[idx] = 1; MX[idx] = gMidX; MY[idx] = gMidY;
        if (k < harm) harm = k;
      } else BNC[idx] = 0;
      if (!relevant && k >= harm) {
        var dx = bul.x - meX, dy = bul.y - meY;
        var lim = SOFT_R + FSPD * k * DT;
        if (dx * dx + dy * dy <= lim * lim) relevant = true;
      }
    }
    if (!relevant) return;
    bLen[j] = len; bHarm[j] = harm; bW[j] = w;
    nb++;
  }

  function resolveTank() {
    for (var pass = 0; pass < 2; pass++) {
      var wl = M.cellWalls[cellIdxOf(tx, ty)];
      for (var q = 0; q < wl.length; q++) {
        var i = wl[q];
        var cx, cy;
        if (M.hor[i]) { cx = clamp(tx, M.x1[i], M.x2[i]); cy = M.y1[i]; }
        else { cx = M.x1[i]; cy = clamp(ty, M.y1[i], M.y2[i]); }
        var dx = tx - cx, dy = ty - cy;
        var d2 = dx * dx + dy * dy;
        if (d2 < 324) {
          if (d2 > 1e-10) {
            var d = Math.sqrt(d2), push = TWR - d;
            tx += dx / d * push; ty += dy / d * push;
          } else {
            if (M.hor[i]) ty += (ty < M.H * 0.5 ? TWR : -TWR);
            else tx += (tx < M.W * 0.5 ? TWR : -TWR);
          }
        }
      }
      tx = clamp(tx, TWR, M.W - TWR);
      ty = clamp(ty, TWR, M.H - TWR);
    }
  }

  function runPhase(mv, tn, k0, k1) {
    var step = mv >= 0 ? mv * FSPD * DT : mv * RSPD * DT;
    var dang = tn * TSPD * DT;
    for (var k = k0; k <= k1; k++) {
      ta += dang;
      tx += Math.cos(ta) * step;
      ty += Math.sin(ta) * step;
      resolveTank();
      if (zOn[k]) {
        if (tx < zMinX[k] || tx > zMaxX[k] || ty < zMinY[k] || ty > zMaxY[k]) { gdead = k; gcost += 6000 - k * 15; return; }
        if (tx < zMinX[k] + 14 || tx > zMaxX[k] - 14 || ty < zMinY[k] + 14 || ty > zMaxY[k] - 14) gcost += 40;
      }
      for (var j = 0; j < nb; j++) {
        if (k > bLen[j] || k < bHarm[j]) continue;
        var base = j * STRIDE + k;
        var d2;
        if (BNC[base]) {
          var d2a = segDist2(tx, ty, PX[base - 1], PY[base - 1], MX[base], MY[base]);
          var d2b = segDist2(tx, ty, MX[base], MY[base], PX[base], PY[base]);
          d2 = d2a < d2b ? d2a : d2b;
        } else {
          d2 = segDist2(tx, ty, PX[base - 1], PY[base - 1], PX[base], PY[base]);
        }
        if (d2 < SOFT_R * SOFT_R) {
          if (d2 <= DEAD_R * DEAD_R) {
            if (bW[j] >= 1) { gdead = k; gcost += 6000 - k * 15; return; }
            gcost += 45 * bW[j];
          } else {
            gcost += (SOFT_R - Math.sqrt(d2)) * 5 * bW[j];
          }
        }
      }
    }
  }

  // returns {move, turn}
  var planOut = { move: 0, turn: 0 };
  function planDodge(me, hasWp, wpx, wpy, aimOn, aimAng) {
    var best = 1e18, bestP = 4;
    var s1x, s1y, s1a, s1c;
    for (var p1 = 0; p1 < 9; p1++) {
      tx = me.x; ty = me.y; ta = me.angle; gcost = 0; gdead = 0;
      runPhase(CTRL_M[p1], CTRL_T[p1], 1, L1);
      if (gdead) {
        var cd = gcost + p1 * 0.01 + 400;
        if (cd < best) { best = cd; bestP = p1; }
        continue;
      }
      s1x = tx; s1y = ty; s1a = ta; s1c = gcost;
      for (var p2 = 0; p2 < 9; p2++) {
        tx = s1x; ty = s1y; ta = s1a; gcost = s1c; gdead = 0;
        runPhase(CTRL_M[p2], CTRL_T[p2], L1 + 1, HZ);
        var c = gcost;
        if (!gdead) {
          if (hasWp) {
            var ddx = tx - wpx, ddy = ty - wpy;
            c += 0.8 * Math.sqrt(ddx * ddx + ddy * ddy);
          } else {
            var ex = tx - me.x, ey = ty - me.y;
            c += 0.35 * Math.sqrt(ex * ex + ey * ey);
          }
          if (aimOn) c += 55 * Math.abs(normA(aimAng - ta));
        } else c += 400;
        c += p1 * 0.01 + p2 * 0.001;
        if (c < best) { best = c; bestP = p1; }
      }
    }
    planOut.move = CTRL_M[bestP];
    planOut.turn = CTRL_T[bestP];
    return planOut;
  }

  // =====================================================================
  //  Shot evaluation
  // =====================================================================
  var trN = 0;
  var trX = new Float64Array(12), trY = new Float64Array(12);
  var trVX = new Float64Array(12), trVY = new Float64Array(12);
  var trR2 = new Float64Array(12), trSp = new Float64Array(12);

  var sHit = -1, sT = 0, sBn = 0, sSelf = false, sScore = 0;
  var SELF_R2 = 27 * 27;

  function evalShot(px, py, ang, maxT, stepTicks, selfX, selfY) {
    bul.x = px; bul.y = py;
    bul.vx = Math.cos(ang) * BSPD; bul.vy = Math.sin(ang) * BSPD; bul.bn = 0;
    advance(bul, BARREL / BSPD, 4);
    sHit = -1; sT = 0; sBn = 0; sSelf = false; sScore = 0;
    var dtS = stepTicks * DT;
    var steps = Math.ceil(maxT / dtS);
    var age = 0;
    for (var k = 1; k <= steps; k++) {
      var x0 = bul.x, y0 = bul.y;
      advance(bul, dtS, 8);
      age += dtS;
      var t = age;
      var mxx = gBounced ? gMidX : bul.x, myy = gBounced ? gMidY : bul.y;
      var bnc = gBounced;
      var x1 = bul.x, y1 = bul.y;
      // self hit first (ambiguous => treated as risk)
      if ((age >= IMM || bul.bn > 0) && t <= 2.2) {
        var sd;
        if (bnc) {
          var sa = segDist2(selfX, selfY, x0, y0, mxx, myy), sb = segDist2(selfX, selfY, mxx, myy, x1, y1);
          sd = sa < sb ? sa : sb;
        } else sd = segDist2(selfX, selfY, x0, y0, x1, y1);
        if (sd <= SELF_R2) { sSelf = true; return; }
      }
      var te = t < 0.45 ? t : 0.45;
      for (var e = 0; e < trN; e++) {
        var ex = trX[e] + trVX[e] * te, ey = trY[e] + trVY[e] * te;
        var d2;
        if (bnc) {
          var da = segDist2(ex, ey, x0, y0, mxx, myy), db = segDist2(ex, ey, mxx, myy, x1, y1);
          d2 = da < db ? da : db;
        } else d2 = segDist2(ex, ey, x0, y0, x1, y1);
        if (d2 <= trR2[e]) {
          sHit = e; sT = t; sBn = bul.bn;
          var u = t * (0.3 + trSp[e] / 140);
          var p = Math.exp(-1.2 * u);
          sScore = p * (sBn >= 2 ? 1.6 : 1.0);
          return;
        }
      }
      if (age >= BLIFE) return;
    }
  }

  // =====================================================================
  //  Round state
  // =====================================================================
  function freshMem() {
    return {
      tick: -1, res: null,
      ev: {},
      scScore: new Float64Array(NSCAN),
      scTick: new Int32Array(NSCAN),
      scanIdx: 0,
      hist: [],
      escapeUntil: -1, escapeTurn: 1,
      lastX: 0, lastY: 0, lastMoveTick: 0
    };
  }

  function think(S) {
    var me = S.me;
    if (!M || M.W !== S.maze.width || M.H !== S.maze.height || M.n !== S.maze.walls.length) M = buildMap(S.maze);
    if (!mem) mem = freshMem();

    var enemies = S.enemies;
    var tick = S.tick;
    meX = me.x; meY = me.y;
    var myCell = cellIdxOf(me.x, me.y);

    // ---- enemy velocity estimation ----
    trN = 0;
    var ne = Math.min(enemies.length, 11);
    for (var i = 0; i < ne; i++) {
      var en = enemies[i];
      var rec = mem.ev[en.id];
      var vx = 0, vy = 0;
      if (rec && rec.tick === tick - 1) {
        var rvx = (en.x - rec.x) / DT, rvy = (en.y - rec.y) / DT;
        vx = 0.55 * rvx + 0.45 * rec.vx; vy = 0.55 * rvy + 0.45 * rec.vy;
      }
      var sp = Math.sqrt(vx * vx + vy * vy);
      if (sp > 140) { vx *= 140 / sp; vy *= 140 / sp; sp = 140; }
      mem.ev[en.id] = { x: en.x, y: en.y, vx: vx, vy: vy, tick: tick };
      trX[i] = en.x; trY[i] = en.y; trVX[i] = vx; trVY[i] = vy; trSp[i] = sp;
      var rr = sp < 20 ? 16.5 : 13.5;
      trR2[i] = rr * rr;
      trN++;
    }

    var alone = S.aliveCount <= 1 || enemies.length === 0;

    // ---- zone arrays for the planner ----
    var dzActive = S.dangerZone.active || S.time > 29.5;
    for (var k = 0; k <= HZ; k++) {
      var tt = (tick + k - 1) * DT;
      if (tt >= 30) {
        var prog = clamp((tt - 30) / 15, 0, 1);
        zOn[k] = 1;
        zMinX[k] = M.W * 0.5 * prog; zMaxX[k] = M.W - M.W * 0.5 * prog;
        zMinY[k] = M.H * 0.5 * prog; zMaxY[k] = M.H - M.H * 0.5 * prog;
      } else zOn[k] = 0;
    }

    // ---- threats ----
    nb = 0;
    var bullets = S.bullets;
    var nbul = bullets.length;
    for (var bi = 0; bi < nbul; bi++) {
      var b = bullets[bi];
      var dxb = b.x - me.x, dyb = b.y - me.y;
      var far = 360;
      if (dxb * dxb + dyb * dyb > far * far) continue;
      var harm = 1;
      if (!b.canKillMe) harm = Math.max(1, Math.ceil((IMM - b.age) / DT));
      simThreat(b.x, b.y, b.vx, b.vy, b.bounces, b.timeLeft, harm, 1.0, false);
    }
    // virtual shots along enemy barrels
    for (var vi = 0; vi < ne; vi++) {
      var ev2 = enemies[vi];
      var ddx = ev2.x - me.x, ddy = ev2.y - me.y;
      if (ddx * ddx + ddy * ddy > 640 * 640) continue;
      if (ev2.activeBullets >= 6) continue;
      simThreat(ev2.x, ev2.y, Math.cos(ev2.angle) * BSPD, Math.sin(ev2.angle) * BSPD, 0, BLIFE, 1, 0.35, true);
    }
    var threatened = nb > 0;

    // ---- strategy: goal / waypoint ----
    var hasWp = false, wpx = me.x, wpy = me.y, holdMode = false;
    var zoneMode = dzActive || S.time > 26;
    var dg = null, goalCell = myCell;
    if (zoneMode) {
      var zx = (S.dangerZone.minX + S.dangerZone.maxX) * 0.5;
      var zy = (S.dangerZone.minY + S.dangerZone.maxY) * 0.5;
      if (!S.dangerZone.active) { zx = M.W * 0.5; zy = M.H * 0.5; }
      goalCell = cellIdxOf(zx, zy);
      dg = bfs(goalCell);
      if (myCell === goalCell) { hasWp = true; wpx = zx; wpy = zy; }
      else { hasWp = true; }
      mem.goalX = zx; mem.goalY = zy;
    } else if (!alone) {
      var dme = bfs(myCell);
      var bd = 1e9, bt = -1;
      for (var gi = 0; gi < ne; gi++) {
        var ee = enemies[gi];
        var dd = dme[ee.row * M.cols + ee.col];
        var ed = Math.sqrt((ee.x - me.x) * (ee.x - me.x) + (ee.y - me.y) * (ee.y - me.y));
        var sc = dd * 100 + ed * 0.1;
        if (sc < bd) { bd = sc; bt = gi; }
      }
      if (bt >= 0) {
        var tg = enemies[bt];
        var steps = dme[tg.row * M.cols + tg.col];
        var holdDist = S.aliveCount <= 3 ? 1 : 2;
        if (steps <= holdDist) holdMode = true;
        else { goalCell = tg.row * M.cols + tg.col; dg = bfs(goalCell); hasWp = true; }
      } else holdMode = true;
    } else holdMode = true;

    if (hasWp && dg && myCell !== goalCell) {
      var cur = myCell, firstSet = false;
      for (var st = 0; st < 5; st++) {
        var nx = stepToward(cur, dg);
        if (nx < 0) break;
        var nr = (nx / M.cols) | 0, nc = nx - nr * M.cols;
        var cx = (nc + 0.5) * M.cs, cy = (nr + 0.5) * M.cs;
        if (!firstSet) { wpx = cx; wpy = cy; firstSet = true; }
        else if (clearSeg(me.x, me.y, cx, cy)) { wpx = cx; wpy = cy; }
        else break;
        cur = nx;
        if (cur === goalCell) {
          if (zoneMode && clearSeg(me.x, me.y, mem.goalX, mem.goalY)) { wpx = mem.goalX; wpy = mem.goalY; }
          break;
        }
      }
    }

    // ---- aim search ----
    var aimOn = false, aimAng = 0, aimScore = 0;
    var canFire = !alone;
    if (canFire && trN > 0) {
      // 1. ricochet scan (time sliced)
      for (var s = 0; s < SCAN_PER_TICK; s++) {
        var bk = (mem.scanIdx + s) % NSCAN;
        var ang = -PI + (bk + 0.5) * (TWO_PI / NSCAN);
        evalShot(me.x, me.y, ang, 1.7, 3, me.x, me.y);
        mem.scScore[bk] = (sHit >= 0 && !sSelf) ? sScore : 0;
        mem.scTick[bk] = tick;
      }
      mem.scanIdx = (mem.scanIdx + SCAN_PER_TICK) % NSCAN;
      var bestVal = 0.28;
      for (var bk2 = 0; bk2 < NSCAN; bk2++) {
        if (mem.scScore[bk2] <= 0 || tick - mem.scTick[bk2] > 8) continue;
        var a2 = -PI + (bk2 + 0.5) * (TWO_PI / NSCAN);
        var val = mem.scScore[bk2] - 0.25 * Math.abs(normA(a2 - me.angle));
        if (val > bestVal) { bestVal = val; aimOn = true; aimAng = a2; aimScore = mem.scScore[bk2]; }
      }
      // 2. direct lead shots at the nearest few enemies
      var cand = Math.min(trN, 4);
      for (var di = 0; di < cand; di++) {
        var tdx = trX[di] - me.x, tdy = trY[di] - me.y;
        var dist = Math.sqrt(tdx * tdx + tdy * tdy);
        var t0 = dist / BSPD;
        var lx = trX[di], ly = trY[di];
        for (var it = 0; it < 3; it++) {
          var te2 = t0 < 0.45 ? t0 : 0.45;
          lx = trX[di] + trVX[di] * te2; ly = trY[di] + trVY[di] * te2;
          t0 = Math.sqrt((lx - me.x) * (lx - me.x) + (ly - me.y) * (ly - me.y)) / BSPD;
        }
        var da = Math.atan2(ly - me.y, lx - me.x);
        evalShot(me.x, me.y, da, 2.2, 2, me.x, me.y);
        if (sHit >= 0 && !sSelf) {
          var v2 = sScore - 0.25 * Math.abs(normA(da - me.angle));
          if (v2 > bestVal) { bestVal = v2; aimOn = true; aimAng = da; aimScore = sScore; }
        }
      }
    }

    // ---- movement ----
    var move = 0, turn = 0;
    var escaping = false;
    if (tick <= mem.escapeUntil && !threatened) {
      move = -1; turn = mem.escapeTurn; escaping = true;
    } else if (threatened) {
      var pl = planDodge(me, hasWp || holdMode, wpx, wpy, aimOn && !alone, aimAng);
      move = pl.move; turn = pl.turn;
    } else if (aimOn) {
      var er = normA(aimAng - me.angle);
      turn = clamp(er / (TSPD * DT), -1, 1);
      move = 0;
    } else if (hasWp) {
      var ddx2 = wpx - me.x, ddy2 = wpy - me.y;
      var dd2 = Math.sqrt(ddx2 * ddx2 + ddy2 * ddy2);
      if (dd2 > 4) {
        var want = Math.atan2(ddy2, ddx2);
        var er2 = normA(want - me.angle);
        if (Math.abs(er2) > 2.4 && dd2 < 70) {
          move = -1; turn = 0;
        } else {
          turn = clamp(er2 / (TSPD * DT), -1, 1);
          var ae = Math.abs(er2);
          move = ae < 0.5 ? 1 : (ae < 1.2 ? 0.45 : 0.08);
        }
      }
    } else {
      move = 0; turn = 0;
    }

    // ---- stuck detection ----
    if (!threatened && hasWp && !aimOn) {
      mem.hist.push(me.x, me.y);
      if (mem.hist.length > 100) mem.hist.splice(0, 2);
      if (mem.hist.length >= 100 && tick > mem.escapeUntil + 30) {
        var sdx = me.x - mem.hist[0], sdy = me.y - mem.hist[1];
        if (sdx * sdx + sdy * sdy < 64) {
          mem.escapeUntil = tick + 28;
          mem.escapeTurn = S.rand < 0.5 ? -1 : 1;
          mem.hist.length = 0;
        }
      }
    } else if (mem.hist.length) {
      mem.hist.length = 0;
    }

    // ---- fire decision from the post-move pose ----
    var fire = false;
    if (canFire && trN > 0 && me.ammoAvailable > 0 && me.fireCooldown <= DT + 1e-9) {
      tx = me.x; ty = me.y; ta = me.angle + turn * TSPD * DT;
      var stp = move >= 0 ? move * FSPD * DT : move * RSPD * DT;
      tx += Math.cos(ta) * stp; ty += Math.sin(ta) * stp;
      resolveTank();
      evalShot(tx, ty, ta, 2.4, 2, tx, ty);
      if (sHit >= 0 && !sSelf) {
        var thr = me.ammoAvailable >= 4 ? 0.33 : 0.55;
        if (sScore >= thr) fire = true;
      }
    }

    return { move: move, turn: turn, fire: fire };
  }

  window.BOTS["claude_fable_5"] = {
    version: "v1.0",
    onRoundStart: function (info) {
      mem = freshMem();
      M = null;
      if (info && info.maze) M = buildMap(info.maze);
    },
    decide: function (state) {
      if (mem && mem.tick === state.tick && mem.res) return mem.res;
      var res;
      try {
        res = think(state);
        if (!(isFinite(res.move) && isFinite(res.turn))) res = { move: 0, turn: 0, fire: false };
      } catch (err) {
        res = { move: 0, turn: 0, fire: false };
      }
      if (!mem) mem = freshMem();
      mem.tick = state.tick;
      mem.res = res;
      return res;
    }
  };
})();
