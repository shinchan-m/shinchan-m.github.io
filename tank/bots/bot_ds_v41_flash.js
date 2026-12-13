(function () {
  "use strict";

  window.BOTS = window.BOTS || {};

  // ================================================================
  // DeepSeek V4.1 Flash · Tank Trouble AI 参赛策略 v1.0
  // 核心：精确胶囊墙面多级镜面反射弹道推演 + 全图流弹威胁预测闪避
  //       + BFS 迷宫寻路 + 红区中心收缩战术 + 贴墙自伤防护
  // ================================================================

  var DT = 1 / 60;            // 固定物理步长
  var BSPD = 250;             // 子弹速度
  var BR = 7;                 // 子弹撞墙有效胶囊半径
  var TANK_WALL_R = 18;       // 坦克撞墙有效半径
  var BARREL = 21;            // 炮管长度
  var TSPD = 3.5;             // 转向角速度
  var FSPD = 140;             // 前进最大速度
  var RSPD = 98;              // 倒车最大速度
  var MAX_ANG_TICK = TSPD * DT; // 单帧最大转向角
  var SELF_SAFE_R = 34;       // 自伤安全半径（引擎命中半径 19 + 混沌余量）
  var BULLET_RANGE = BSPD * 6.5; // 子弹全射程 1625px
  var DZ_START = 30;
  var DZ_END = 45;

  var R = null;               // 本局闭包缓存（每局重置）
  var HIT = { t: 0, nx: 0, ny: 0 }; // castRay 的共享输出

  function clampNum(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a <= -Math.PI) a += Math.PI * 2;
    return a;
  }

  function dist2d(x0, y0, x1, y1) {
    var dx = x1 - x0, dy = y1 - y0;
    return Math.sqrt(dx * dx + dy * dy);
  }

  // ---------------- 每局开始：缓存迷宫几何并清空全部状态 ----------------
  function prepareRound(info) {
    var maze = info.maze;
    var walls = maze.walls;
    var h1 = [], h2 = [], hY = [], v1 = [], v2 = [], vX = [];
    var cxs = [], cys = [];
    var seen = {};

    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      if (w.orientation === "H") {
        h1.push(w.x1); h2.push(w.x2); hY.push(w.y1);
      } else {
        v1.push(w.y1); v2.push(w.y2); vX.push(w.x1);
      }
      var k1 = w.x1 + "," + w.y1;
      if (!seen[k1]) { seen[k1] = 1; cxs.push(w.x1); cys.push(w.y1); }
      var k2 = w.x2 + "," + w.y2;
      if (!seen[k2]) { seen[k2] = 1; cxs.push(w.x2); cys.push(w.y2); }
    }

    R = {
      h1: h1, h2: h2, hY: hY,
      v1: v1, v2: v2, vX: vX,
      cxs: cxs, cys: cys,
      cols: maze.cols, rows: maze.rows, cell: maze.cellSize,
      width: maze.width, height: maze.height,
      centerX: maze.width * 0.5,
      centerY: maze.height * 0.5,
      centerR: maze.rows >> 1,
      centerC: maze.cols >> 1,
      grid: maze.grid,

      lastTick: -1,
      decision: null,
      lastMove: 0,
      anchorTick: -1, anchorX: 0, anchorY: 0,
      unstickUntil: -1,
      bfsTick: -999, bfsR: -1, bfsC: -1,
      dist: null, pR: null, pC: null,
      ricValid: false, ricAngle: 0, ricScore: 0, ricTick: -999, ricX: 0, ricY: 0,
      aimStall: 0,
      forceNavUntil: -1,
      tickStamp: -1
    };
  }

  // ---------------- 精确扫掠：线段 vs 胶囊墙（可复用于 7px / 18px） ----------------
  function castRay(x0, y0, dx, dy, rad) {
    var best = 2.0, bnx = 0, bny = 0;
    var i, t, hitX, hitY;
    var eps = 1e-9;
    var lenH = R.hY.length;
    var lenV = R.vX.length;
    var lenC = R.cxs.length;

    if (dy > eps) {
      for (i = 0; i < lenH; i++) {
        t = (R.hY[i] - rad - y0) / dy;
        if (t >= 0 && t < best) {
          hitX = x0 + dx * t;
          if (hitX >= R.h1[i] && hitX <= R.h2[i]) { best = t; bnx = 0; bny = -1; }
        }
      }
    } else if (dy < -eps) {
      for (i = 0; i < lenH; i++) {
        t = (R.hY[i] + rad - y0) / dy;
        if (t >= 0 && t < best) {
          hitX = x0 + dx * t;
          if (hitX >= R.h1[i] && hitX <= R.h2[i]) { best = t; bnx = 0; bny = 1; }
        }
      }
    }

    if (dx > eps) {
      for (i = 0; i < lenV; i++) {
        t = (R.vX[i] - rad - x0) / dx;
        if (t >= 0 && t < best) {
          hitY = y0 + dy * t;
          if (hitY >= R.v1[i] && hitY <= R.v2[i]) { best = t; bnx = -1; bny = 0; }
        }
      }
    } else if (dx < -eps) {
      for (i = 0; i < lenV; i++) {
        t = (R.vX[i] + rad - x0) / dx;
        if (t >= 0 && t < best) {
          hitY = y0 + dy * t;
          if (hitY >= R.v1[i] && hitY <= R.v2[i]) { best = t; bnx = 1; bny = 0; }
        }
      }
    }

    var a = dx * dx + dy * dy;
    if (a > 1e-12) {
      var r2 = rad * rad;
      for (i = 0; i < lenC; i++) {
        var fx = x0 - R.cxs[i];
        var fy = y0 - R.cys[i];
        var halfB = fx * dx + fy * dy;
        if (halfB >= 0) continue;
        var cVal = fx * fx + fy * fy - r2;
        if (cVal < 0) continue;
        var disc = halfB * halfB - a * cVal;
        if (disc < 0) continue;
        t = (-halfB - Math.sqrt(disc)) / a;
        if (t >= 0 && t < best) {
          hitX = x0 + dx * t;
          hitY = y0 + dy * t;
          var nx = hitX - R.cxs[i];
          var ny = hitY - R.cys[i];
          var nl = Math.sqrt(nx * nx + ny * ny);
          if (nl > 1e-9) { best = t; bnx = nx / nl; bny = ny / nl; }
        }
      }
    }

    if (best <= 1.0) {
      HIT.t = best;
      HIT.nx = bnx;
      HIT.ny = bny;
      return true;
    }
    return false;
  }

  function segPointDist(px, py, x0, y0, x1, y1) {
    var dx = x1 - x0, dy = y1 - y0;
    var l2 = dx * dx + dy * dy;
    var f = 0;
    if (l2 > 1e-9) f = ((px - x0) * dx + (py - y0) * dy) / l2;
    if (f < 0) f = 0; else if (f > 1) f = 1;
    var cx = x0 + dx * f, cy = y0 + dy * f;
    var ex = px - cx, ey = py - cy;
    return Math.sqrt(ex * ex + ey * ey);
  }

  // 线段上最近的敌人（按速度前推 leadCap 秒，用于直射/反弹的提前量判定）
  function segEnemyHit(x0, y0, x1, y1, t0, t1, enemies, tol, leadCap) {
    var dx = x1 - x0, dy = y1 - y0;
    var len2 = dx * dx + dy * dy;
    if (len2 < 1e-9) return null;
    var dur = t1 - t0;
    var best = null;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      var tt = t0 + dur * 0.5;
      if (tt > leadCap) tt = leadCap;
      var px = e.x + e.vx * tt;
      var py = e.y + e.vy * tt;
      var frac = ((px - x0) * dx + (py - y0) * dy) / len2;
      if (frac < 0) frac = 0; else if (frac > 1) frac = 1;
      var cx = x0 + dx * frac, cy = y0 + dy * frac;
      var d1x = px - cx, d1y = py - cy;
      var d1 = d1x * d1x + d1y * d1y;

      var tt2 = t0 + dur * frac;
      if (tt2 > leadCap) tt2 = leadCap;
      px = e.x + e.vx * tt2;
      py = e.y + e.vy * tt2;
      frac = ((px - x0) * dx + (py - y0) * dy) / len2;
      if (frac < 0) frac = 0; else if (frac > 1) frac = 1;
      cx = x0 + dx * frac; cy = y0 + dy * frac;
      var d2x = px - cx, d2y = py - cy;
      var d2 = d2x * d2x + d2y * d2y;
      var dd = d2 < d1 ? d2 : d1;

      if (dd <= tol * tol) {
        if (!best || frac < best.frac) {
          best = { idx: i, frac: frac, dist: Math.sqrt(dd), time: t0 + dur * frac };
        }
      }
    }
    return best;
  }

  // 完整弹道推演：炮口安全 + 多级反弹 + 敌命中 + 自伤检测
  function simulateShot(state, angle, maxLen, maxBounce, tol, leadCap) {
    var me = state.me;
    var ux = Math.cos(angle), uy = Math.sin(angle);
    var res = { blocked: false, selfHarm: false, hitIdx: -1, hitTime: 0, hitDist: 0, bounces: 0 };

    if (castRay(me.x, me.y, ux * BARREL, uy * BARREL, BR)) {
      res.blocked = true;
      return res;
    }

    var px = me.x + ux * BARREL;
    var py = me.y + uy * BARREL;
    var dx = ux, dy = uy;
    var travel = 0;

    for (var b = 0; b <= maxBounce; b++) {
      var rem = maxLen - travel;
      if (rem <= 0.6) break;
      var hasHit = castRay(px, py, dx * rem, dy * rem, BR);
      var segLen = hasHit ? rem * HIT.t : rem;
      var ex = px + dx * segLen;
      var ey = py + dy * segLen;
      var t0 = travel / BSPD;
      var t1 = (travel + segLen) / BSPD;

      var hit = segEnemyHit(px, py, ex, ey, t0, t1, state.enemies, tol, leadCap);
      if (hit) {
        res.hitIdx = hit.idx;
        res.hitTime = hit.time;
        res.hitDist = travel + segLen * hit.frac;
        res.bounces = b;
        return res;
      }

      if (b > 0 && segPointDist(me.x, me.y, px, py, ex, ey) < SELF_SAFE_R) {
        res.selfHarm = true;
        return res;
      }

      if (!hasHit) break;
      px = ex + HIT.nx * 0.02;
      py = ey + HIT.ny * 0.02;
      var dot = dx * HIT.nx + dy * HIT.ny;
      if (dot < 0) { dx -= 2 * dot * HIT.nx; dy -= 2 * dot * HIT.ny; }
      var sp = Math.sqrt(dx * dx + dy * dy);
      if (sp > 1e-9) { dx /= sp; dy /= sp; }
      travel += segLen;
    }
    return res;
  }

  // 最坏情况预演：假设目标躲开、子弹一路飞完，是否会折返命中自己
  // 同时把自身在开火后仍会滑行一小段的前瞻位置纳入安全圈（防“边打边漂”被回弹命中）
  function missPathSelfHarm(state, angle, maxLen, maxBounce) {
    var me = state.me;
    var ux = Math.cos(angle), uy = Math.sin(angle);
    if (castRay(me.x, me.y, ux * BARREL, uy * BARREL, BR)) return true;

    var vx = me.vx, vy = me.vy;
    var driftN = 0;
    var dxs = [0, 0, 0], dys = [0, 0, 0];
    if (vx * vx + vy * vy > 400) {
      dxs[0] = me.x + vx * 0.18; dys[0] = me.y + vy * 0.18;
      dxs[1] = me.x + vx * 0.42; dys[1] = me.y + vy * 0.42;
      dxs[2] = me.x + vx * 0.68; dys[2] = me.y + vy * 0.68;
      driftN = 3;
    }

    var px = me.x + ux * BARREL;
    var py = me.y + uy * BARREL;
    var dx = ux, dy = uy;
    var travel = 0;

    for (var b = 0; b <= maxBounce; b++) {
      var rem = maxLen - travel;
      if (rem <= 0.6) break;
      var hasHit = castRay(px, py, dx * rem, dy * rem, BR);
      var segLen = hasHit ? rem * HIT.t : rem;
      var ex = px + dx * segLen;
      var ey = py + dy * segLen;
      if (b > 0) {
        if (segPointDist(me.x, me.y, px, py, ex, ey) < SELF_SAFE_R) return true;
        for (var q = 0; q < driftN; q++) {
          if (segPointDist(dxs[q], dys[q], px, py, ex, ey) < 26) return true;
        }
      }
      if (!hasHit) break;
      px = ex + HIT.nx * 0.02;
      py = ey + HIT.ny * 0.02;
      var dot = dx * HIT.nx + dy * HIT.ny;
      if (dot < 0) { dx -= 2 * dot * HIT.nx; dy -= 2 * dot * HIT.ny; }
      var sp = Math.sqrt(dx * dx + dy * dy);
      if (sp > 1e-9) { dx /= sp; dy /= sp; }
      travel += segLen;
    }
    return false;
  }

  // 反弹发现射线：从炮口出发，找所有敌人中最早可命中的方案
  function scanRayAt(state, angle) {
    var me = state.me;
    var ux = Math.cos(angle), uy = Math.sin(angle);
    if (castRay(me.x, me.y, ux * BARREL, uy * BARREL, BR)) return null;

    var px = me.x + ux * BARREL;
    var py = me.y + uy * BARREL;
    var dx = ux, dy = uy;
    var travel = 0;
    var best = null;

    for (var b = 0; b <= 7; b++) {
      var rem = 1100 - travel;
      if (rem <= 0.6) break;
      var hasHit = castRay(px, py, dx * rem, dy * rem, BR);
      var segLen = hasHit ? rem * HIT.t : rem;
      var ex = px + dx * segLen;
      var ey = py + dy * segLen;
      var t0 = travel / BSPD;
      var t1 = (travel + segLen) / BSPD;

      if (t1 <= 3.7) {
        var hit = segEnemyHit(px, py, ex, ey, t0, t1, state.enemies, 24, 0.6);
        if (hit) {
          var bounceBonus = Math.min(b, 5) * 1.0;
          var score = hit.dist + hit.time * 12 - bounceBonus;
          if (!best || score < best.score) {
            best = { angle: angle, score: score, time: hit.time, dist: hit.dist, bounces: b };
          }
        }
      }

      if (!hasHit) break;
      px = ex + HIT.nx * 0.02;
      py = ey + HIT.ny * 0.02;
      var dot = dx * HIT.nx + dy * HIT.ny;
      if (dot < 0) { dx -= 2 * dot * HIT.nx; dy -= 2 * dot * HIT.ny; }
      var sp = Math.sqrt(dx * dx + dy * dy);
      if (sp > 1e-9) { dx /= sp; dy /= sp; }
      travel += segLen;
    }
    return best;
  }

  // ---------------- 全场流弹威胁推演 ----------------
  function assessThreats(state) {
    var me = state.me;
    var bullets = state.bullets;
    var samples = [];
    var used = 0;
    var minTime = 9;
    var closest = null;
    var maxTravel = BSPD * 1.0;

    for (var i = 0; i < bullets.length; i++) {
      var b = bullets[i];
      if (!b.canKillMe) continue;
      if (dist2d(me.x, me.y, b.x, b.y) > 360) continue;

      var ux = b.vx / BSPD, uy = b.vy / BSPD;
      var px = b.x, py = b.y;
      var dx = ux, dy = uy;
      var travel = 0;

      for (var bnc = 0; bnc <= 4; bnc++) {
        var rem = maxTravel - travel;
        if (rem <= 0.2) break;
        var hasHit = castRay(px, py, dx * rem, dy * rem, BR);
        var segLen = hasHit ? rem * HIT.t : rem;
        var ex = px + dx * segLen;
        var ey = py + dy * segLen;
        var sdx = ex - px, sdy = ey - py;
        var l2 = sdx * sdx + sdy * sdy;

        var f = 0;
        if (l2 > 1e-9) f = ((me.x - px) * sdx + (me.y - py) * sdy) / l2;
        if (f < 0) f = 0; else if (f > 1) f = 1;
        var cx = px + sdx * f, cy = py + sdy * f;
        var dist = dist2d(me.x, me.y, cx, cy);
        var tt = (travel + segLen * f) / BSPD;

        var ownOld = b.isMine && b.age > 3.0;
        var warnR = ownOld ? 36 : 27;
        if (dist < warnR && tt < minTime) {
          minTime = tt;
          closest = { x: cx, y: cy, t: tt, ownOld: ownOld };
        }

        var steps = Math.round(segLen / 26);
        if (steps < 1) steps = 1;
        if (steps > 12) steps = 12;
        for (var s = 0; s <= steps; s++) {
          if (used >= 300) break;
          var ff = s / steps;
          samples.push({
            x: px + sdx * ff,
            y: py + sdy * ff,
            t: (travel + segLen * ff) / BSPD
          });
          used++;
        }

        if (!hasHit) break;
        px = ex + HIT.nx * 0.02;
        py = ey + HIT.ny * 0.02;
        var dot = dx * HIT.nx + dy * HIT.ny;
        if (dot < 0) { dx -= 2 * dot * HIT.nx; dy -= 2 * dot * HIT.ny; }
        var sp = Math.sqrt(dx * dx + dy * dy);
        if (sp > 1e-9) { dx /= sp; dy /= sp; }
        travel += segLen;
      }
    }
    return { minTime: minTime, closest: closest, samples: samples };
  }

  // ---------------- 闪避：16 条“转向+正倒车”轨迹评分 ----------------
  function chooseEscape(state, threat) {
    var me = state.me;
    var dz = state.dangerZone;

    if (dz.active) {
      var progNow = clampNum((state.time - DZ_START) / (DZ_END - DZ_START), 0, 1);
      var halfX = R.width * 0.5 * (1 - progNow);
      var halfY = R.height * 0.5 * (1 - progNow);
      if (halfX < 12 || halfY < 12) return { move: 0, turn: 0 };
    }

    var samples = threat.samples;
    var bestScore = -1e9;
    var bestTurn = 0;
    var bestMove = 0;
    var lim = 16;

    for (var k = 0; k < 8; k++) {
      var desired = k * (Math.PI / 4);
      for (var si = 0; si < 2; si++) {
        var sgn = si === 0 ? 1 : -1;
        var hx = me.x, hy = me.y, hAng = me.angle;
        var tgt = sgn > 0 ? desired : normAngle(desired + Math.PI);
        var speed = sgn > 0 ? FSPD : RSPD;
        var worst = 130;
        var penalty = 0;

        for (var st = 1; st <= 7; st++) {
          var diff = normAngle(tgt - hAng);
          var mt = TSPD * 0.07;
          if (diff > mt) hAng += mt;
          else if (diff < -mt) hAng -= mt;
          else hAng = tgt;

          var mvAng = sgn > 0 ? hAng : normAngle(hAng + Math.PI);
          hx += Math.cos(mvAng) * speed * 0.07;
          hy += Math.sin(mvAng) * speed * 0.07;
          var t = st * 0.07;

          if (hx < lim || hx > R.width - lim || hy < lim || hy > R.height - lim) {
            penalty -= 60;
            break;
          }

          if (dz.active) {
            var prog = clampNum((state.time + t - DZ_START) / (DZ_END - DZ_START), 0, 1);
            var bx = R.width * 0.5 * prog;
            var by = R.height * 0.5 * prog;
            if (hx < bx || hx > R.width - bx || hy < by || hy > R.height - by) {
              penalty -= 500;
              break;
            }
          }

          var mind2 = 16900;
          for (var j = 0; j < samples.length; j++) {
            var sp = samples[j];
            var td = sp.t - t;
            if (td > 0.1 || td < -0.1) continue;
            var ddx = hx - sp.x, ddy = hy - sp.y;
            var d2 = ddx * ddx + ddy * ddy;
            if (d2 < mind2) mind2 = d2;
          }
          var md = Math.sqrt(mind2);
          if (md < worst) worst = md;
        }

        var clear = 60;
        var a0 = sgn > 0 ? me.angle : normAngle(me.angle + Math.PI);
        if (castRay(me.x, me.y, Math.cos(a0) * 60, Math.sin(a0) * 60, TANK_WALL_R)) {
          clear = 60 * HIT.t;
        }

        var score = worst * 2.6 + Math.min(clear, 60) * 0.5 + penalty;
        if (score > bestScore) {
          bestScore = score;
          bestTurn = clampNum(normAngle(tgt - me.angle) / MAX_ANG_TICK, -1, 1);
          bestMove = sgn;
        }
      }
    }

    if (bestMove === 0) { bestMove = -1; bestTurn = 0; }
    return { move: bestMove, turn: bestTurn };
  }

  // ---------------- BFS 迷宫寻路 ----------------
  function rebuildBfs(state) {
    var me = state.me;
    if (R.dist && R.bfsR === me.row && R.bfsC === me.col && state.tick - R.bfsTick < 8) return;

    var rows = R.rows, cols = R.cols;
    var dist = [], pR = [], pC = [];
    for (var r = 0; r < rows; r++) {
      var dr = [], pr = [], pc = [];
      for (var c = 0; c < cols; c++) {
        dr.push(999); pr.push(-1); pc.push(-1);
      }
      dist.push(dr);
      pR.push(pr);
      pC.push(pc);
    }

    var qr = new Array(rows * cols);
    var qc = new Array(rows * cols);
    var head = 0, tail = 0;
    qr[0] = me.row;
    qc[0] = me.col;
    tail = 1;
    dist[me.row][me.col] = 0;

    while (head < tail) {
      var cr = qr[head], cc = qc[head];
      head++;
      var g = R.grid[cr][cc];
      var nd = dist[cr][cc] + 1;

      if (!g.top && cr > 0 && dist[cr - 1][cc] > nd) {
        dist[cr - 1][cc] = nd; pR[cr - 1][cc] = cr; pC[cr - 1][cc] = cc;
        qr[tail] = cr - 1; qc[tail] = cc; tail++;
      }
      if (!g.right && cc < cols - 1 && dist[cr][cc + 1] > nd) {
        dist[cr][cc + 1] = nd; pR[cr][cc + 1] = cr; pC[cr][cc + 1] = cc;
        qr[tail] = cr; qc[tail] = cc + 1; tail++;
      }
      if (!g.bottom && cr < rows - 1 && dist[cr + 1][cc] > nd) {
        dist[cr + 1][cc] = nd; pR[cr + 1][cc] = cr; pC[cr + 1][cc] = cc;
        qr[tail] = cr + 1; qc[tail] = cc; tail++;
      }
      if (!g.left && cc > 0 && dist[cr][cc - 1] > nd) {
        dist[cr][cc - 1] = nd; pR[cr][cc - 1] = cr; pC[cr][cc - 1] = cc;
        qr[tail] = cr; qc[tail] = cc - 1; tail++;
      }
    }

    R.dist = dist; R.pR = pR; R.pC = pC;
    R.bfsTick = state.tick; R.bfsR = me.row; R.bfsC = me.col;
  }

  function nextStepTo(state, tr, tc) {
    var me = state.me;
    var sr = me.row, sc = me.col;
    if (sr === tr && sc === tc) return { r: sr, c: sc };
    if (!R.dist || R.dist[tr][tc] >= 999) return { r: sr, c: sc };

    var cr = tr, cc = tc;
    var guard = 0;
    var cap = R.rows * R.cols + 4;
    while (guard++ < cap) {
      var pr = R.pR[cr][cc];
      var pc = R.pC[cr][cc];
      if (pr < 0) return { r: sr, c: sc };
      if (pr === sr && pc === sc) return { r: cr, c: cc };
      cr = pr; cc = pc;
    }
    return { r: sr, c: sc };
  }

  // ---------------- 导航：中心驻守 / 就近交战 ----------------
  function planNav(state) {
    var me = state.me;
    var dz = state.dangerZone;
    var centerCell = (me.row === R.centerR && me.col === R.centerC);
    var centerPhase = dz.active || state.time >= 26;

    rebuildBfs(state);

    var tr, tc;
    var pointMode = false;

    if (centerPhase) {
      tr = R.centerR; tc = R.centerC;
      if (centerCell) {
        tr = me.row; tc = me.col;
        pointMode = true;
      }
    } else {
      var bestBfs = 999;
      var btR = R.centerR, btC = R.centerC;
      for (var i = 0; i < state.enemies.length; i++) {
        var e = state.enemies[i];
        var bd = R.dist[e.row][e.col];
        if (bd < bestBfs) { bestBfs = bd; btR = e.row; btC = e.col; }
      }
      if (bestBfs <= 4) { tr = btR; tc = btC; }
      else { tr = R.centerR; tc = R.centerC; }
    }

    var wx, wy;
    if (pointMode) {
      wx = R.centerX;
      wy = R.centerY;
    } else {
      var nxt = nextStepTo(state, tr, tc);
      if (nxt.r === me.row && nxt.c === me.col) {
        wx = (me.col + 0.5) * R.cell;
        wy = (me.row + 0.5) * R.cell;
      } else {
        wx = (nxt.c + 0.5) * R.cell;
        wy = (nxt.r + 0.5) * R.cell;
      }
    }

    var dd = dist2d(me.x, me.y, wx, wy);
    if (pointMode && dd < 2.0) {
      return { move: 0, turn: 0, ang: me.angle, forward: false, needMove: false };
    }

    var ang = Math.atan2(wy - me.y, wx - me.x);
    var err = normAngle(ang - me.angle);
    var turn = clampNum(err / MAX_ANG_TICK, -1, 1);
    var ae = Math.abs(err);
    var move = 1;
    if (ae > 1.5) move = 0;
    else if (ae > 0.7) move = 0.35;
    if (pointMode && dd < 14) move = clampNum(dd / 16, 0.05, 0.6);
    if (state.tick < R.unstickUntil && !dz.active) { move = -1; turn = 0; }

    return { move: move, turn: turn, ang: ang, forward: move > 0.55, needMove: true };
  }

  // ---------------- 直射：提前量 + 墙前截断 + 炮口/通路校验 ----------------
  function planDirect(state) {
    var me = state.me;
    var enemies = state.enemies;
    var list = [];

    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      var d = dist2d(me.x, me.y, e.x, e.y);
      if (d < 26 || d > 930) continue;

      var t = d / BSPD;
      var px = e.x, py = e.y;
      var ok = true;

      for (var it = 0; it < 3; it++) {
        px = e.x + e.vx * t;
        py = e.y + e.vy * t;
        var mvx = px - e.x, mvy = py - e.y;
        var mvL = Math.sqrt(mvx * mvx + mvy * mvy);
        if (mvL > 1) {
          if (castRay(e.x, e.y, mvx, mvy, TANK_WALL_R)) {
            var f = HIT.t * 0.94;
            px = e.x + mvx * f;
            py = e.y + mvy * f;
          }
        }
        t = dist2d(me.x, me.y, px, py) / BSPD;
        if (t > 3.4) { ok = false; break; }
      }
      if (!ok) continue;

      var aim = Math.atan2(py - me.y, px - me.x);
      for (var k = 0; k < 2; k++) {
        var mux = me.x + Math.cos(aim) * BARREL;
        var muy = me.y + Math.sin(aim) * BARREL;
        aim = Math.atan2(py - muy, px - mux);
      }

      if (castRay(me.x, me.y, Math.cos(aim) * BARREL, Math.sin(aim) * BARREL, BR)) continue;

      var mx = me.x + Math.cos(aim) * BARREL;
      var my = me.y + Math.sin(aim) * BARREL;
      if (castRay(mx, my, px - mx, py - my, BR)) continue;

      var ux = Math.cos(aim), uy = Math.sin(aim);
      var perp = Math.abs(-uy * e.vx + ux * e.vy);
      var toMeAng = Math.atan2(me.y - e.y, me.x - e.x);
      var aimingMe = Math.abs(normAngle(toMeAng - e.angle)) < 0.25;
      var score = t * 10 + perp * 0.8 + d * 0.008 - (aimingMe ? 2.5 : 0);
      var aimDiff = Math.abs(normAngle(aim - me.angle));
      list.push({
        score: score, aim: aim, time: t, perp: perp,
        idx: i, dist: d, aimDiff: aimDiff
      });
    }

    if (list.length === 0) return null;
    list.sort(function (a, b) { return a.score - b.score; });

    for (var li = 0; li < list.length; li++) {
      var cand = list[li];
      if (cand.aimDiff > 1.9) continue;
      if (!(cand.time <= 1.7 || (cand.time <= 3.0 && cand.perp <= 55))) continue;
      return cand;
    }
    return null;
  }

  // ---------------- 反弹候选扫描（每帧 12 条射线，约 0.1s 扫完 360°） ----------------
  function scanRicochetTick(state) {
    var me = state.me;
    if (R.ricValid && dist2d(me.x, me.y, R.ricX, R.ricY) > 130) R.ricValid = false;

    var N = 72;
    var PER = 12;
    var base = (state.tick * PER) % N;
    var found = null;

    for (var k = 0; k < PER; k++) {
      var slot = (base + k) % N;
      var a = slot * (Math.PI * 2 / N);
      var hit = scanRayAt(state, a);
      if (hit && (!found || hit.score < found.score)) found = hit;
    }

    if (found) {
      var accept;
      if (!R.ricValid) {
        accept = true;
      } else {
        var decay = (state.tick - R.ricTick) * 3.0;
        accept = found.score < R.ricScore + decay;
      }
      if (accept) {
        R.ricValid = true;
        R.ricAngle = found.angle;
        R.ricScore = found.score;
        R.ricTick = state.tick;
        R.ricX = me.x;
        R.ricY = me.y;
      }
    }
  }

  // 在候选角附近做局部细化，取真实可命中的角度
  function refineRicochet(state) {
    if (!R.ricValid) return null;
    var offs = [0, 0.015, -0.015, 0.035, -0.035, 0.06, -0.06, 0.09, -0.09, 0.13, -0.13];
    var best = null;

    for (var i = 0; i < offs.length; i++) {
      var a = normAngle(R.ricAngle + offs[i]);
      var sim = simulateShot(state, a, 1150, 8, 18, 0.6);
      if (sim.blocked || sim.selfHarm) continue;
      if (sim.hitIdx >= 0 && sim.hitTime <= 3.7) {
        var score = sim.hitTime - Math.min(sim.bounces, 5) * 0.06;
        if (!best || score < best.score) {
          best = { angle: a, time: sim.hitTime, idx: sim.hitIdx, score: score };
        }
      }
    }
    return best;
  }

  // ---------------- 决策收尾：幂等记忆 + 卡墙检测 ----------------
  function finish(state, out, aimed) {
    var me = state.me;
    out.move = clampNum(out.move, -1, 1);
    out.turn = clampNum(out.turn, -1, 1);
    out.fire = !!out.fire;

    if (aimed) {
      if (out.fire) {
        R.aimStall = 0;
      } else {
        R.aimStall++;
        if (R.aimStall > 75) {
          R.forceNavUntil = state.tick + 45;
          R.aimStall = 0;
        }
      }
    } else {
      R.aimStall = 0;
    }

    if (state.tick - R.anchorTick >= 18) {
      if (!state.dangerZone.active && R.anchorTick >= 0 && Math.abs(R.lastMove) > 0.4) {
        if (dist2d(me.x, me.y, R.anchorX, R.anchorY) < 9) {
          R.unstickUntil = state.tick + 16;
        }
      }
      R.anchorX = me.x;
      R.anchorY = me.y;
      R.anchorTick = state.tick;
    }

    R.lastMove = out.move;
    R.lastTick = state.tick;
    R.decision = out;
    return out;
  }

  // ---------------- 主决策 ----------------
  function decide(state) {
    if (!R) return { move: 0, turn: 0, fire: false };
    if (R.lastTick === state.tick && R.decision) return R.decision;

    var me = state.me;
    var out = { move: 0, turn: 0, fire: false };
    var threat = assessThreats(state);
    var dz = state.dangerZone;
    var now = state.time;
    var victory = state.victoryCountdown !== null;

    // 1) 迫近流弹：全速闪避，绝不贪枪
    if (threat.minTime < 0.7 || (threat.closest && threat.closest.ownOld && threat.minTime < 0.95)) {
      var esc = chooseEscape(state, threat);
      out.move = esc.move;
      out.turn = esc.turn;
      return finish(state, out, false);
    }

    var nav = planNav(state);
    var centerCell = (me.row === R.centerR && me.col === R.centerC);
    var distC = dist2d(me.x, me.y, R.centerX, R.centerY);

    // 2) 最后幸存者：只保命，不开火
    if (victory) {
      out.move = nav.move;
      out.turn = nav.turn;
      return finish(state, out, false);
    }

    var shoot = me.ammoAvailable > 0 && me.fireCooldown <= DT + 1e-9;
    var zoneBusy = dz.active && now >= 32 && (!centerCell || (now >= 41 && distC > 2.0));

    // 3) 直射优先
    var direct = planDirect(state);
    var directGood = !!direct && !zoneBusy && state.tick >= R.forceNavUntil;

    if (directGood) {
      var err = normAngle(direct.aim - me.angle);
      var turn = clampNum(err / MAX_ANG_TICK, -1, 1);
      var angAfter = normAngle(me.angle + turn * MAX_ANG_TICK);
      var aligned = Math.abs(normAngle(direct.aim - angAfter)) < 0.006;
      var bigTurn = Math.abs(err) > 0.35;
      var holdZone = dz.active && now >= 41;

      if (bigTurn || holdZone) {
        out.move = 0;
      } else {
        var nd = Math.abs(normAngle(direct.aim - nav.ang));
        out.move = (nd < 0.7 && nav.move > 0) ? nav.move * 0.7 : 0;
      }
      out.turn = turn;
      if (aligned && shoot && !missPathSelfHarm(state, angAfter, BULLET_RANGE, 14)) {
        out.fire = true;
      }
      return finish(state, out, true);
    }

    // 4) 反弹狙击：无直射机会时尝试多级镜面弹道
    var canRic = !zoneBusy &&
      me.ammoAvailable >= 2 &&
      me.activeBullets < 4 &&
      state.enemies.length > 0 &&
      state.tick >= R.forceNavUntil;

    if (canRic) {
      scanRicochetTick(state);
      if (R.ricValid &&
          state.tick - R.ricTick <= 45 &&
          Math.abs(normAngle(R.ricAngle - me.angle)) <= 2.2) {
        var rp = refineRicochet(state);
        if (rp) {
          R.ricAngle = rp.angle;
          R.ricTick = state.tick;
          R.ricScore = rp.score;

          var rerr = normAngle(rp.angle - me.angle);
          var rturn = clampNum(rerr / MAX_ANG_TICK, -1, 1);
          var rang = normAngle(me.angle + rturn * MAX_ANG_TICK);
          var rAligned = Math.abs(normAngle(rp.angle - rang)) < 0.006;
          var rBig = Math.abs(rerr) > 0.35;

          if (rBig || (dz.active && now >= 41)) {
            out.move = 0;
          } else {
            var rnd = Math.abs(normAngle(rp.angle - nav.ang));
            out.move = (rnd < 0.7 && nav.move > 0) ? nav.move * 0.7 : 0;
          }
          out.turn = rturn;

          if (rAligned && shoot) {
            var chk = simulateShot(state, rang, 1200, 8, 18, 0.6);
            if (!chk.blocked && !chk.selfHarm && chk.hitIdx >= 0 && chk.hitTime <= 3.7 &&
                !missPathSelfHarm(state, rang, BULLET_RANGE, 14)) {
              out.fire = true;
            }
          }
          return finish(state, out, true);
        }
        R.ricValid = false;
      }
    }

    // 5) 常规导航 + 顺路开火
    out.move = nav.move;
    out.turn = nav.turn;

    if (shoot && me.activeBullets < 5 && nav.forward) {
      var nAng = normAngle(me.angle + out.turn * MAX_ANG_TICK);
      var nsim = simulateShot(state, nAng, 900, 5, 20, 0.6);
      if (!nsim.blocked && !nsim.selfHarm && nsim.hitIdx >= 0 && nsim.hitTime <= 2.4 &&
          !missPathSelfHarm(state, nAng, BULLET_RANGE, 14)) {
        out.fire = true;
      }
    }

    return finish(state, out, false);
  }

  window.BOTS["ds_v41_flash"] = {
    version: "v1.0",
    onRoundStart: function (info) {
      prepareRound(info);
    },
    decide: decide
  };
})();
