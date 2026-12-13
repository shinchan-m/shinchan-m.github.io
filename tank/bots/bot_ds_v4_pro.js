// ============================================================
//  bot_ds_v4_pro.js —— 《AI 坦克动荡》DeepSeek V4 Pro 参赛策略
//  version: v1.0
//
//  核心思路：
//  1. 每局缓存迷宫几何 + 全源 BFS（格子导航/追逐/避让即时查表）
//  2. 确定性 DDA 网格光线追踪（含圆角端点镜面反射），对全场子弹
//     做未来 300px 弹道预测 → 弹道级闪避（比单一 canKillMe 更早反应）
//  3. 射击体系：贴脸速射 / 预判直射（平滑速度提前量）/ 镜像法单反弹
//     隔墙狙杀 / 双反弹深墙狙杀（真实折线验证）/ 走廊盲射压制
//  4. 开火全链路自检：枪管扫掠贴墙、弹道净空、折返自杀拦截，
//     并规避自己子弹免疫期后的回弹
//  5. 残局：独苗 2.5s 残弹校验纯闪避、双人对决逐格猎杀、
//     30s 红区收缩提前 55px 内撤；卡墙自动倒车脱困
// ============================================================
(function () {
  "use strict";
  window.BOTS = window.BOTS || {};

  // ---- 物理常量（与 RULES.md 数值完全一致）----
  var BEW = 7;        // 子弹撞墙有效半径 wallHalf(3) + bulletRadius(4)
  var BTH = 19;       // 子弹命中坦克距离 tankRadius(15) + bulletRadius(4)
  var BSPD = 250;     // 弹速 px/s
  var BARREL = 21;    // 炮管长度 px
  var TAU = Math.PI * 2;

  var G = null;       // 本局迷宫几何缓存
  var MEM = null;     // 本局内部记忆

  // ---------------- 基础数学工具 ----------------
  function norm(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function aDiff(a, b) { return norm(a - b); }
  function dist2(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return dx * dx + dy * dy; }
  function vlen(x, y) { return Math.sqrt(x * x + y * y); }

  // 点到线段最近距离：返回 {d, t, cx, cy}
  function segPointDist(x1, y1, x2, y2, px, py) {
    var vx = x2 - x1, vy = y2 - y1;
    var wx = px - x1, wy = py - y1;
    var L2 = vx * vx + vy * vy;
    var t = L2 < 1e-9 ? 0 : (wx * vx + wy * vy) / L2;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    var cx = x1 + vx * t, cy = y1 + vy * t;
    return { d: vlen(px - cx, py - cy), t: t, cx: cx, cy: cy };
  }

  // ---------------- 每局迷宫几何缓存 ----------------
  function buildGeo(maze) {
    var g = {};
    g.cols = maze.cols; g.rows = maze.rows;
    g.cs = maze.cellSize || 88;
    g.w = g.cols * g.cs; g.h = g.rows * g.cs;
    g.cx = g.w / 2; g.cy = g.h / 2;
    g.n = g.cols * g.rows;
    var cols = g.cols, rows = g.rows;

    var grid = [];
    for (var r = 0; r < rows; r++) {
      var rowA = [];
      for (var c = 0; c < cols; c++) {
        var s = maze.grid[r][c];
        rowA.push({ t: !!s.top, r: !!s.right, b: !!s.bottom, l: !!s.left });
      }
      grid.push(rowA);
    }
    g.grid = grid;

    // 全源 BFS：nextF[src*n+tgt]=下一步方向(0上1右2下3左)，distF=迷宫步数
    var n = g.n;
    var nextF = new Int16Array(n * n);
    var distF = new Int16Array(n * n);
    var dc = [0, 1, 0, -1], dr = [-1, 0, 1, 0];
    var dist = new Int32Array(n), from = new Int32Array(n), q = new Int32Array(n);
    for (var s = 0; s < n; s++) {
      for (var i = 0; i < n; i++) dist[i] = -1;
      var qh = 0, qt = 0;
      q[qt++] = s; dist[s] = 0; from[s] = -1;
      while (qh < qt) {
        var cur = q[qh++];
        // 索引统一为行主序：idx = row*cols + col
        var cr = (cur / cols) | 0, cc = cur - cr * cols;
        var cell = grid[cr][cc];
        for (var d = 0; d < 4; d++) {
          var openSide = d === 0 ? (!cell.t && cr > 0)
                       : d === 1 ? (!cell.r && cc < cols - 1)
                       : d === 2 ? (!cell.b && cr < rows - 1)
                       : (!cell.l && cc > 0);
          if (!openSide) continue;
          var nIdx = cur + dr[d] * cols + dc[d];
          if (dist[nIdx] >= 0) continue;
          dist[nIdx] = dist[cur] + 1;
          from[nIdx] = cur;
          q[qt++] = nIdx;
        }
      }
      for (var t = 0; t < n; t++) {
        distF[s * n + t] = dist[t] < 0 ? 999 : dist[t];
        if (t === s || dist[t] < 0) continue;
        var node = t;
        while (from[node] !== s && from[node] >= 0) node = from[node];
        var pr = (node / cols) | 0, pc = node - pr * cols;
        var sr = (s / cols) | 0, sc = s - sr * cols;
        nextF[s * n + t] = pr < sr ? 0 : (pr > sr ? 2 : (pc > sc ? 1 : 3));
      }
    }
    g.nextF = nextF; g.distF = distF;

    // 格子中心坐标与开放度
    g.cellCx = new Float64Array(cols);
    g.cellCy = new Float64Array(rows);
    for (var c = 0; c < cols; c++) g.cellCx[c] = c * g.cs + g.cs / 2;
    for (var r = 0; r < rows; r++) g.cellCy[r] = r * g.cs + g.cs / 2;
    g.open = new Int8Array(n);
    for (var i = 0; i < n; i++) {
      var rr = (i / cols) | 0, cc = i - rr * cols;
      var s2 = grid[rr][cc];
      var o = 0;
      if (!s2.t && rr > 0) o++;
      if (!s2.b && rr < rows - 1) o++;
      if (!s2.l && cc > 0) o++;
      if (!s2.r && cc < cols - 1) o++;
      g.open[i] = o;
    }

    // 全部墙段 + 每格 160px 范围内的墙段索引（供镜像反弹狙杀）
    var walls = [];
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var x0 = c * g.cs, y0 = r * g.cs, x1 = x0 + g.cs, y1 = y0 + g.cs;
      var s3 = grid[r][c];
      if (s3.t) walls.push({ o: "H", y: y0, x1: x0, x2: x1, y1: y0, y2: y0 });
      if (s3.b) walls.push({ o: "H", y: y1, x1: x0, x2: x1, y1: y1, y2: y1 });
      if (s3.l) walls.push({ o: "V", x: x0, y1: y0, y2: y1, x1: x0, x2: x0 });
      if (s3.r) walls.push({ o: "V", x: x1, y1: y0, y2: y1, x1: x1, x2: x1 });
    }
    g.walls = walls;
    g.wallsNear = [];
    for (var i = 0; i < n; i++) g.wallsNear.push([]);
    for (var wi = 0; wi < walls.length; wi++) {
      var wseg = walls[wi];
      var wcx = wseg.o === "H" ? (wseg.x1 + wseg.x2) / 2 : wseg.x;
      var wcy = wseg.o === "H" ? wseg.y : (wseg.y1 + wseg.y2) / 2;
      var cMin = Math.max(0, Math.floor((wcx - 160) / g.cs));
      var cMax = Math.min(cols - 1, Math.floor((wcx + 160) / g.cs));
      var rMin = Math.max(0, Math.floor((wcy - 160) / g.cs));
      var rMax = Math.min(rows - 1, Math.floor((wcy + 160) / g.cs));
      for (var rr = rMin; rr <= rMax; rr++) {
        for (var cc = cMin; cc <= cMax; cc++) {
          g.wallsNear[rr * cols + cc].push(wi);
        }
      }
    }
    return g;
  }

  // ---------------- DDA 网格光线追踪（含圆角端点反射）----------------
  // 从 (x,y) 沿单位方向 (dx,dy) 追踪 maxLen，返回直线段数组
  // 每段 {x1,y1,x2,y2,b}，b = 进入该段前已发生的反弹次数
  function traceSegs(x, y, dx, dy, maxLen, maxB) {
    var segs = [];
    var px = x, py = y, ddx = dx, ddy = dy;
    var remain = maxLen, b = 0, guard = 0;
    while (remain > 0.05 && guard++ < 60) {
      var c = clamp((px / G.cs) | 0, 0, G.cols - 1);
      var r = clamp((py / G.cs) | 0, 0, G.rows - 1);
      var x0 = c * G.cs, y0 = r * G.cs, x1 = x0 + G.cs, y1 = y0 + G.cs;
      var tX = Infinity, tY = Infinity;
      if (ddx > 1e-9) tX = (x1 - BEW - px) / ddx;
      else if (ddx < -1e-9) tX = (x0 + BEW - px) / ddx;
      if (ddy > 1e-9) tY = (y1 - BEW - py) / ddy;
      else if (ddy < -1e-9) tY = (y0 + BEW - py) / ddy;
      if (tX <= 1e-6) tX = Infinity; // 负值 = 已越过该偏移线（正在远离该墙），忽略该轴
      if (tY <= 1e-6) tY = Infinity;
      if (tX === Infinity && tY === Infinity) { // 身处墙角带内：微步走出
        px += ddx * 1.5; py += ddy * 1.5; remain -= 1.5;
        continue;
      }
      var isX = tX <= tY;
      var tHit = isX ? tX : tY;
      if (tHit > remain) {
        segs.push({ x1: px, y1: py, x2: px + ddx * remain, y2: py + ddy * remain, b: b });
        break;
      }
      var hx = px + ddx * tHit, hy = py + ddy * tHit;
      // 墙归属查表必须用过墙点所在格（过墙点可能落进邻格，如贴角穿越）
      var hc = clamp((hx / G.cs) | 0, 0, G.cols - 1);
      var hr = clamp((hy / G.cs) | 0, 0, G.rows - 1);
      var wall = isX ? (ddx > 0 ? G.grid[hr][hc].r : G.grid[hr][hc].l)
                     : (ddy > 0 ? G.grid[hr][hc].b : G.grid[hr][hc].t);
      if (!wall) { // 无墙边界：微步过线（避免斜向大跳越过相邻墙的偏移线）
        segs.push({ x1: px, y1: py, x2: hx, y2: hy, b: b });
        var advS = isX ? 0.3 / Math.abs(ddx) : 0.3 / Math.abs(ddy);
        px = hx + ddx * advS;
        py = hy + ddy * advS;
        remain -= tHit + advS;
        continue;
      }
      // 圆角端点检测：过墙点距墙段端点切向 < BEW（双侧有界），
      // 且拐角处存在垂直墙帽 → 端点法线镜面反射
      var ccx0 = hc * G.cs, ccy0 = hr * G.cs, ccx1 = (hc + 1) * G.cs, ccy1 = (hr + 1) * G.cs;
      var corner = null;
      if (isX) {
        if (ddx > 0) {
          if (Math.abs(hy - ccy0) < BEW && hc < G.cols - 1 && G.grid[hr][hc + 1].t) corner = { x: ccx1, y: ccy0 };
          else if (Math.abs(hy - ccy1) < BEW && hc < G.cols - 1 && G.grid[hr][hc + 1].b) corner = { x: ccx1, y: ccy1 };
        } else {
          if (Math.abs(hy - ccy0) < BEW && hc > 0 && G.grid[hr][hc - 1].t) corner = { x: ccx0, y: ccy0 };
          else if (Math.abs(hy - ccy1) < BEW && hc > 0 && G.grid[hr][hc - 1].b) corner = { x: ccx0, y: ccy1 };
        }
      } else {
        if (ddy > 0) {
          if (Math.abs(hx - ccx0) < BEW && hr < G.rows - 1 && G.grid[hr + 1][hc].l) corner = { x: ccx0, y: ccy1 };
          else if (Math.abs(hx - ccx1) < BEW && hr < G.rows - 1 && G.grid[hr + 1][hc].r) corner = { x: ccx1, y: ccy1 };
        } else {
          if (Math.abs(hx - ccx0) < BEW && hr > 0 && G.grid[hr - 1][hc].l) corner = { x: ccx0, y: ccy0 };
          else if (Math.abs(hx - ccx1) < BEW && hr > 0 && G.grid[hr - 1][hc].r) corner = { x: ccx1, y: ccy0 };
        }
      }
      segs.push({ x1: px, y1: py, x2: hx, y2: hy, b: b });
      if (corner) {
        var nx = hx - corner.x, ny = hy - corner.y;
        var nl = vlen(nx, ny);
        if (nl < 1e-6) { nx = 0; ny = 1; } else { nx /= nl; ny /= nl; }
        var dot = ddx * nx + ddy * ny;
        ddx -= 2 * dot * nx;
        ddy -= 2 * dot * ny;
        px = corner.x + nx; py = corner.y + ny;
      } else {
        if (isX) ddx = -ddx; else ddy = -ddy;
        px = hx; py = hy;
      }
      b++;
      if (b > maxB) break;
      remain -= tHit;
    }
    return segs;
  }

  // 直线行进到第一面墙（净空判定）：返回 {hit, d, x, y}
  function firstWallHit(mx, my, dx, dy, maxD) {
    var px = mx, py = my, remain = maxD, guard = 0;
    while (remain > 0.05 && guard++ < 60) {
      var c = clamp((px / G.cs) | 0, 0, G.cols - 1);
      var r = clamp((py / G.cs) | 0, 0, G.rows - 1);
      var x0 = c * G.cs, y0 = r * G.cs, x1 = x0 + G.cs, y1 = y0 + G.cs;
      var tX = Infinity, tY = Infinity;
      if (dx > 1e-9) tX = (x1 - BEW - px) / dx;
      else if (dx < -1e-9) tX = (x0 + BEW - px) / dx;
      if (dy > 1e-9) tY = (y1 - BEW - py) / dy;
      else if (dy < -1e-9) tY = (y0 + BEW - py) / dy;
      if (tX <= 1e-6) tX = Infinity; // 负值 = 已越过该偏移线，忽略该轴
      if (tY <= 1e-6) tY = Infinity;
      if (tX === Infinity && tY === Infinity) { // 墙角带内：微步走出
        px += dx * 1.5; py += dy * 1.5; remain -= 1.5;
        continue;
      }
      var isX = tX <= tY;
      var tHit = isX ? tX : tY;
      if (tHit > remain) return { hit: false, d: maxD, x: px + dx * remain, y: py + dy * remain };
      var hx = px + dx * tHit, hy = py + dy * tHit;
      // 墙归属查表必须用过墙点所在格（过墙点可能落进邻格，如贴角穿越）
      var hc = clamp((hx / G.cs) | 0, 0, G.cols - 1);
      var hr = clamp((hy / G.cs) | 0, 0, G.rows - 1);
      var wall = isX ? (dx > 0 ? G.grid[hr][hc].r : G.grid[hr][hc].l)
                     : (dy > 0 ? G.grid[hr][hc].b : G.grid[hr][hc].t);
      if (wall) return { hit: true, d: maxD - remain + tHit, x: hx, y: hy };
      var advS = isX ? 0.3 / Math.abs(dx) : 0.3 / Math.abs(dy);
      px = hx + dx * advS;
      py = hy + dy * advS;
      remain -= tHit + advS;
    }
    return { hit: false, d: maxD, x: px, y: py };
  }

  // 枪管扫掠安全检查：炮管(21px)是否距墙 < 7px（贴墙开火=当场反弹自杀）
  function barrelBlocked(x, y, ang) {
    var dx = Math.cos(ang), dy = Math.sin(ang);
    var ex = x + BARREL * dx, ey = y + BARREL * dy;
    var c = clamp((x / G.cs) | 0, 0, G.cols - 1);
    var r = clamp((y / G.cs) | 0, 0, G.rows - 1);
    var s = G.grid[r][c];
    var x0 = c * G.cs, y0 = r * G.cs, x1 = x0 + G.cs, y1 = y0 + G.cs;
    function chk(wx1, wy1, wx2, wy2) {
      var t1 = (wx1 - x) * dx + (wy1 - y) * dy;
      if (t1 > 0 && t1 < BARREL + 1 && Math.abs(-(wx1 - x) * dy + (wy1 - y) * dx) < BEW) return true;
      var t2 = (wx2 - x) * dx + (wy2 - y) * dy;
      if (t2 > 0 && t2 < BARREL + 1 && Math.abs(-(wx2 - x) * dy + (wy2 - y) * dx) < BEW) return true;
      if (segPointDist(wx1, wy1, wx2, wy2, ex, ey).d < BEW) return true;
      if (segPointDist(wx1, wy1, wx2, wy2, x, y).d < BEW) return true;
      return false;
    }
    if (s.t && chk(x0, y0, x1, y0)) return true;
    if (s.b && chk(x0, y1, x1, y1)) return true;
    if (s.l && chk(x0, y0, x0, y1)) return true;
    if (s.r && chk(x1, y0, x1, y1)) return true;
    return false;
  }

  // 预判拦截求解：t 秒后子弹与匀速移动敌人相遇
  function intercept(mx, my, ex, ey, evx, evy) {
    var dx = ex - mx, dy = ey - my;
    var A = evx * evx + evy * evy - BSPD * BSPD; // 恒 < 0
    var B = 2 * (dx * evx + dy * evy);
    var C = dx * dx + dy * dy;
    var disc = B * B - 4 * A * C;
    if (disc < 0) return null;
    var sq = Math.sqrt(disc);
    var t1 = (-B + sq) / (2 * A);
    var t2 = (-B - sq) / (2 * A);
    var t = null;
    if (t1 > 0 && (t2 <= 0 || t1 < t2)) t = t1;
    else if (t2 > 0) t = t2;
    if (t === null || t < 0.05 || t > 2.6) return null;
    return { t: t, x: ex + evx * t, y: ey + evy * t };
  }

  // 开火后折返自查：弹道前 D+extra 距离内是否折返逼近自身
  function returnDanger(mx, my, dx, dy, D, tx, ty, extra) {
    var segs = traceSegs(mx, my, dx, dy, D + (extra || 220), 10);
    var walked = 0;
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      var L = vlen(s.x2 - s.x1, s.y2 - s.y1);
      var pd = segPointDist(s.x1, s.y1, s.x2, s.y2, tx, ty);
      var tSec = (walked + pd.t * L) / BSPD;
      if (tSec > 0.13 && pd.d < 26) return true;
      walked += L;
    }
    return false;
  }

  // 镜像法一次反弹狙杀：敌人预测点关于墙段做镜像，直线射向镜像点
  // （我与敌人须在反射墙同侧），再用真实 DDA 折线验证首撞墙与命中
  function ricochetCheck(mx, my, ex, ey, wseg, tx, ty) {
    var rx, ry;
    if (wseg.o === "H") {
      if (Math.abs(my - wseg.y) < 10 || Math.abs(ey - wseg.y) < 10) return null;
      if ((my < wseg.y) !== (ey < wseg.y)) return null; // 必须同侧
      ry = 2 * wseg.y - ey; rx = ex;
    } else {
      if (Math.abs(mx - wseg.x) < 10 || Math.abs(ex - wseg.x) < 10) return null;
      if ((mx < wseg.x) !== (ex < wseg.x)) return null;
      ry = ey; rx = 2 * wseg.x - ex;
    }
    var ang = Math.atan2(ry - my, rx - mx);
    var dx = Math.cos(ang), dy = Math.sin(ang);
    var total = vlen(rx - mx, ry - my);
    if (total > 620 || total < 40) return null;
    // 真实弹道验证：找到首次反弹的跳变点（首撞墙必须是目标反射墙），
    // 再检查所有反弹后段（b>=1）：任一命中敌人预测点即可，任一段不得自伤
    var segs = traceSegs(mx, my, dx, dy, total + 40, 3);
    var sPre = null;
    for (var k = 0; k < segs.length - 1; k++) {
      if (segs[k].b === 0 && segs[k + 1].b >= 1) { sPre = segs[k]; break; }
    }
    if (!sPre) return null;
    var nearLine = wseg.o === "H" ? Math.abs(sPre.y2 - wseg.y) < 9 : Math.abs(sPre.x2 - wseg.x) < 9;
    if (!nearLine) return null;
    var hit = false;
    for (var k = 0; k < segs.length; k++) {
      var s = segs[k];
      if (s.b < 1) continue;
      if (segPointDist(s.x1, s.y1, s.x2, s.y2, ex, ey).d <= BTH) hit = true;
      if (segPointDist(s.x1, s.y1, s.x2, s.y2, tx, ty).d < 26) return null;
    }
    if (!hit) return null;
    return { ang: ang, len: total };
  }

  // 双反弹狙杀：镜像两次（先最后墙 B，再首墙 A）得虚拟目标，
  // 再用真实 DDA 折线验证 A→B 顺序与末段命中（≥2 连反弹 = +2 分）
  function twoBounceCheck(mx, my, ip, myIdx, eIdx, tx, ty) {
    var listA = [], seen = {};
    function addFrom(idx) {
      var wl = G.wallsNear[idx];
      for (var k = 0; k < wl.length; k++) {
        var wi = wl[k];
        if (!seen[wi]) { seen[wi] = 1; listA.push(wi); }
      }
    }
    addFrom(myIdx);
    var midR = clamp((((my + ip.y) / 2) / G.cs) | 0, 0, G.rows - 1);
    var midC = clamp((((mx + ip.x) / 2) / G.cs) | 0, 0, G.cols - 1);
    addFrom(midR * G.cols + midC);
    var listB = G.wallsNear[eIdx];
    for (var b = 0; b < listB.length; b++) {
      var wB = G.walls[listB[b]];
      // 末段需要飞行空间
      var perpB = wB.o === "H" ? Math.abs(ip.y - wB.y) : Math.abs(ip.x - wB.x);
      if (perpB < 16) continue;
      var r1x, r1y;
      if (wB.o === "H") { r1x = ip.x; r1y = 2 * wB.y - ip.y; }
      else { r1x = 2 * wB.x - ip.x; r1y = ip.y; }
      for (var a = 0; a < listA.length; a++) {
        var wA = G.walls[listA[a]];
        if (wA === wB) continue;
        var perpA = wA.o === "H" ? Math.abs(my - wA.y) : Math.abs(mx - wA.x);
        if (perpA < 26) continue; // 第一撞距炮口太近
        var r2x, r2y;
        if (wA.o === "H") { r2x = r1x; r2y = 2 * wA.y - r1y; }
        else { r2x = 2 * wA.x - r1x; r2y = r1y; }
        var ang = Math.atan2(r2y - my, r2x - mx);
        var dx = Math.cos(ang), dy = Math.sin(ang);
        var total = vlen(r2x - mx, r2y - my);
        if (total > 680 || total < 60) continue;
        // 快速线相交测试：A 必须在弹道前方且过墙点在墙段内
        var tA;
        if (wA.o === "H") {
          if (Math.abs(dy) < 1e-6) continue;
          tA = (wA.y - my) / dy;
        } else {
          if (Math.abs(dx) < 1e-6) continue;
          tA = (wA.x - mx) / dx;
        }
        if (tA < 30 || tA > total - 20) continue;
        var pAx = mx + dx * tA, pAy = my + dy * tA;
        if (pAx < wA.x1 - 2 || pAx > wA.x2 + 2 || pAy < wA.y1 - 2 || pAy > wA.y2 + 2) continue;
        // 真实弹道验证：找首次（b0→b1）与二次（b1→b2）反弹跳变点，
        // 首撞 A → 二撞 B → 末段（b>=2）穿过敌人预测点且不自伤
        var segs = traceSegs(mx, my, dx, dy, total + 50, 4);
        var sA = null, sB = null;
        for (var k = 0; k < segs.length - 1; k++) {
          if (!sA && segs[k].b === 0 && segs[k + 1].b >= 1) sA = segs[k];
          else if (!sB && segs[k].b === 1 && segs[k + 1].b >= 2) sB = segs[k];
        }
        if (!sA || !sB) continue;
        var nearA = wA.o === "H" ? Math.abs(sA.y2 - wA.y) < 9 : Math.abs(sA.x2 - wA.x) < 9;
        if (!nearA) continue;
        var nearB = wB.o === "H" ? Math.abs(sB.y2 - wB.y) < 9 : Math.abs(sB.x2 - wB.x) < 9;
        if (!nearB) continue;
        var hit2 = false, selfBad = false;
        for (var k = 0; k < segs.length; k++) {
          var s2 = segs[k];
          if (s2.b < 2) continue;
          if (segPointDist(s2.x1, s2.y1, s2.x2, s2.y2, ip.x, ip.y).d <= BTH) hit2 = true;
          if (segPointDist(s2.x1, s2.y1, s2.x2, s2.y2, tx, ty).d < 26) selfBad = true;
        }
        if (selfBad) continue;
        if (!hit2) continue;
        return { ang: ang, len: total };
      }
    }
    return null;
  }

  // ---------------- 弹道威胁预测 ----------------
  // 模拟每颗子弹未来 300px 弹道（含反射），判定是否会逼近我
  function computeThreats(state, mx, my) {
    var th = [];
    var bullets = state.bullets;
    if (!bullets) return th;
    for (var i = 0; i < bullets.length; i++) {
      var b = bullets[i];
      var sp = vlen(b.vx, b.vy);
      if (sp < 1e-6) continue;
      var dx = b.vx / sp, dy = b.vy / sp;
      var segs = traceSegs(b.x, b.y, dx, dy, 300, 6);
      var walked = 0, bnc = b.bounces || 0;
      var best = null;
      for (var j = 0; j < segs.length; j++) {
        var s = segs[j];
        var L = vlen(s.x2 - s.x1, s.y2 - s.y1);
        var pd = segPointDist(s.x1, s.y1, s.x2, s.y2, mx, my);
        var tSec = (walked + pd.t * L) / BSPD;
        // 我方子弹免疫窗口：age<0.12 && bounces===0
        var immune = b.isMine && (b.age + tSec) < 0.12 && (bnc + s.b) === 0;
        if (!immune && (best === null || pd.d < best.d)) {
          best = { d: pd.d, t: tSec, cax: pd.cx, cay: pd.cy };
        }
        walked += L;
      }
      if (!best || best.d >= 34) continue;
      var w;
      if (b.canKillMe) w = 1.7;
      else if (best.d < BTH) w = 1.4;
      else w = 0.8;
      w *= clamp(1.2 - best.t * 0.9, 0.25, 1.2);
      if (b.canKillMe && w < 0.6) w = 0.6;
      if (w > 0.3) th.push({ w: w, t: best.t, d: best.d, cax: best.cax, cay: best.cay });
    }
    th.sort(function (a, b) { return b.w - a.w; });
    return th;
  }

  // ---------------- 射击方案选择 ----------------
  // 优先级：贴脸速射 > 预判直射 > 镜像单反弹 > 双反弹
  function findShot(state, mx, my) {
    var me = state.me;
    var best = null;
    var enemies = state.enemies;
    var track = MEM.enemyTrack;
    function ev(e) {
      var rec = track ? track[e.id] : null;
      return { vx: rec && rec.svx ? rec.svx : (e.vx || 0), vy: rec && rec.svy ? rec.svy : (e.vy || 0) };
    }
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      var dC = vlen(e.x - mx, e.y - my);
      if (dC < 140) { // 贴脸速射（无需预判）
        var pAng = Math.atan2(e.y - my, e.x - mx);
        var pdx = Math.cos(pAng), pdy = Math.sin(pAng);
        if (!barrelBlocked(me.x, me.y, pAng)) {
          var pfw = firstWallHit(mx, my, pdx, pdy, Math.max(dC - 14, 30));
          if (!pfw.hit && !returnDanger(mx, my, pdx, pdy, dC, me.x, me.y, 90)) {
            if (best === null || best.score < 4) best = { angle: pAng, score: 4, kind: "p" };
          }
        }
        continue;
      }
      // 预判直射（平滑速度提前量）
      var evv = ev(e);
      var ip = intercept(mx, my, e.x, e.y, evv.vx, evv.vy);
      if (!ip) continue;
      var D = ip.t * BSPD;
      if (D > 700) continue;
      var ang = Math.atan2(ip.y - my, ip.x - mx);
      var dx = Math.cos(ang), dy = Math.sin(ang);
      if (barrelBlocked(me.x, me.y, ang)) continue;
      if (firstWallHit(mx, my, dx, dy, Math.max(D - 14, 30)).hit) continue;
      if (returnDanger(mx, my, dx, dy, D, me.x, me.y, 90)) continue;
      var score = 3.2 - ip.t * 1.4 - D * 0.0004;
      if (best === null || score > best.score) best = { angle: ang, score: score, kind: "d" };
    }
    // 镜像法单反弹狙杀（隔墙盲狙 +2 分）
    if (best === null || best.score < 2.4) {
      for (var i = 0; i < enemies.length; i++) {
        var e = enemies[i];
        if (dist2(mx, my, e.x, e.y) > 700 * 700) continue;
        var evv = ev(e);
        var ip = intercept(mx, my, e.x, e.y, evv.vx, evv.vy);
        if (!ip) continue;
        var er = e.row !== undefined ? e.row : clamp((e.y / G.cs) | 0, 0, G.rows - 1);
        var ec = e.col !== undefined ? e.col : clamp((e.x / G.cs) | 0, 0, G.cols - 1);
        var wl = G.wallsNear[er * G.cols + ec];
        for (var wi = 0; wi < wl.length; wi++) {
          var res = ricochetCheck(mx, my, ip.x, ip.y, G.walls[wl[wi]], me.x, me.y);
          if (!res) continue;
          var score = 2.6 - res.len * 0.0012;
          if (best === null || score > best.score) best = { angle: res.ang, score: score, kind: "r" };
        }
      }
    }
    // 双反弹狙杀（混战期启用，残局少人时禁用防自伤）
    if ((best === null || best.score < 2.5) && state.aliveCount >= 4) {
      for (var i = 0; i < enemies.length && i < 3; i++) {
        var e = enemies[i];
        if (dist2(mx, my, e.x, e.y) > 640 * 640) continue;
        var evv = ev(e);
        var ip = intercept(mx, my, e.x, e.y, evv.vx, evv.vy);
        if (!ip) continue;
        var er = e.row !== undefined ? e.row : clamp((e.y / G.cs) | 0, 0, G.rows - 1);
        var ec = e.col !== undefined ? e.col : clamp((e.x / G.cs) | 0, 0, G.cols - 1);
        var res = twoBounceCheck(mx, my, ip, me.row * G.cols + me.col, er * G.cols + ec, me.x, me.y);
        if (res) {
          var score = 3.0 - res.len * 0.001;
          if (best === null || score > best.score) best = { angle: res.ang, score: score, kind: "r2" };
          break;
        }
      }
    }
    return best;
  }

  // 走廊盲射方向（流弹压制 / 反弹乱杀）：净空≥120px 且无快速折返
  function findBlindDir(state, mx, my) {
    var ang;
    if (state.enemies.length > 0) {
      var e = state.enemies[0];
      var bd = dist2(mx, my, e.x, e.y);
      for (var i = 1; i < state.enemies.length; i++) {
        var dd = dist2(mx, my, state.enemies[i].x, state.enemies[i].y);
        if (dd < bd) { bd = dd; e = state.enemies[i]; }
      }
      ang = Math.atan2(e.y - my, e.x - mx);
    } else {
      ang = Math.atan2(G.cy - my, G.cx - mx);
    }
    if (barrelBlocked(state.me.x, state.me.y, ang)) return null;
    var dx = Math.cos(ang), dy = Math.sin(ang);
    var fw = firstWallHit(mx, my, dx, dy, 330);
    if (fw.hit && fw.d < 120) return null;
    if (returnDanger(mx, my, dx, dy, 120, state.me.x, state.me.y, 350)) return null;
    return ang;
  }

  // ---------------- 移动控制 ----------------
  // 方向开阔度（含红区边界约束）
  function openness(state, dx, dy) {
    var me = state.me;
    var s = G.grid[me.row][me.col];
    var xo = dx > 0.4 ? (s.r ? 0 : 1) : (dx < -0.4 ? (s.l ? 0 : 1) : 1);
    var yo = dy > 0.4 ? (s.b ? 0 : 1) : (dy < -0.4 ? (s.t ? 0 : 1) : 1);
    if (Math.min(xo, yo) < 1) return 0;
    var dz = state.dangerZone;
    if (dz && dz.active) {
      var px2 = me.x + 40 * dx, py2 = me.y + 40 * dy;
      if (px2 < dz.minX + 40 || px2 > dz.maxX - 40 || py2 < dz.minY + 40 || py2 > dz.maxY - 40) return 0;
    }
    return 1;
  }

  // 弹道闪避：12 方向评分（8 罗盘 + 精确远离 + 远离垂向，含开阔与转向代价）
  function evadeMove(state, threats, out) {
    var me = state.me;
    var ox = 0, oy = 0;
    for (var i = 0; i < threats.length && i < 3; i++) {
      var t = threats[i];
      var tx2 = me.x - t.cax, ty2 = me.y - t.cay;
      var tl = vlen(tx2, ty2);
      if (tl > 1e-6) {
        ox += (tx2 / tl) * (i === 0 ? 1 : 0.5);
        oy += (ty2 / tl) * (i === 0 ? 1 : 0.5);
      }
    }
    var ol = vlen(ox, oy);
    if (ol < 1e-6) { ox = 0; oy = -1; } else { ox /= ol; oy /= ol; }
    var dirs = [];
    for (var a = 0; a < 8; a++) dirs.push(a * Math.PI / 4);
    var awayAng = Math.atan2(oy, ox);
    dirs.push(awayAng);
    dirs.push(awayAng + Math.PI / 2);
    dirs.push(awayAng - Math.PI / 2);
    var bestAng = null, bestS = -Infinity;
    for (var k = 0; k < dirs.length; k++) {
      var ang = dirs[k];
      var dx = Math.cos(ang), dy = Math.sin(ang);
      if (openness(state, dx, dy) < 1) continue;
      var s = 2.0 * (dx * ox + dy * oy) + 1.6 - 0.9 * Math.abs(aDiff(ang, me.angle)) / Math.PI;
      if (s > bestS) { bestS = s; bestAng = ang; }
    }
    if (bestAng === null) { // 全堵死：倒车
      out.move = -1; out.turn = 0;
      return out;
    }
    var diff = aDiff(bestAng, me.angle);
    if (Math.abs(diff) > 2.0) { // 目标在正后方：倒车更快
      var backA = aDiff(bestAng + Math.PI, me.angle);
      out.turn = clamp(backA * 4, -1, 1);
      out.move = Math.abs(backA) < 0.5 ? -1 : -0.6;
    } else {
      out.turn = clamp(diff * 5, -1, 1);
      out.move = Math.abs(diff) < 1.0 ? 1 : 0.3;
    }
    return out;
  }

  // 巡航目标格选择：开阔 + 向心 + 红区过滤（猎杀模式除外）
  function pickTargetCell(state, opts) {
    var me = state.me;
    var myIdx = me.row * G.cols + me.col;
    var dz = state.dangerZone;
    var best = -1, second = -1, bestS = -Infinity, secS = -Infinity;
    for (var i = 0; i < G.n; i++) {
      var r = (i / G.cols) | 0, c = i - r * G.cols;
      var s;
      if (opts && opts.huntIdx >= 0) {
        if (i === myIdx) continue;
        s = -G.distF[myIdx * G.n + i] * 10 - G.distF[opts.huntIdx * G.n + i];
        if (dz && dz.active) {
          var cx = G.cellCx[c], cy = G.cellCy[r], m = 55;
          if (cx < dz.minX + m || cx > dz.maxX - m || cy < dz.minY + m || cy > dz.maxY - m) continue;
        }
      } else {
        var cx = G.cellCx[c], cy = G.cellCy[r];
        if (dz && dz.active) {
          var m = 55;
          if (cx < dz.minX + m || cx > dz.maxX - m || cy < dz.minY + m || cy > dz.maxY - m) continue;
        }
        if (i === myIdx) {
          s = -10;
        } else {
          s = G.open[i] * 1.2 - (Math.abs(cx - G.cx) + Math.abs(cy - G.cy)) / (G.w + G.h)
              - G.distF[myIdx * G.n + i] * 0.06;
        }
      }
      if (s > bestS) { secS = bestS; second = best; bestS = s; best = i; }
      else if (s > secS) { secS = s; second = i; }
    }
    if (best < 0) { // 兜底：离地图中心最近的格
      var bd = Infinity;
      for (var i = 0; i < G.n; i++) {
        var r = (i / G.cols) | 0, c = i - r * G.cols;
        var d = Math.abs(G.cellCx[c] - G.cx) + Math.abs(G.cellCy[r] - G.cy);
        if (d < bd) { bd = d; best = i; }
      }
    }
    if (second >= 0 && state.rand < 0.18) return second;
    return best;
  }

  // BFS 导航：朝目标格的下一格中心行进
  function navMove(state, out, opts) {
    var me = state.me;
    var tick = state.tick;
    var myIdx = me.row * G.cols + me.col;
    if (opts && opts.huntIdx >= 0 && G.distF[myIdx * G.n + opts.huntIdx] <= 1) {
      // 与敌人相邻：缓缓逼近获得射击角度（瞄准模块对齐后自会开火）
      var tr = (opts.huntIdx / G.cols) | 0, tc = opts.huntIdx - tr * G.cols;
      var tAng = Math.atan2(G.cellCy[tr] - me.y, G.cellCx[tc] - me.x);
      var td = aDiff(tAng, me.angle);
      out.turn = clamp(td * 4, -1, 1);
      out.move = Math.abs(td) > 1.4 ? 0 : 0.4;
      return out;
    }
    var repick = MEM.targetIdx < 0 || tick - MEM.targetTick > 300 || myIdx === MEM.targetIdx ||
                 (opts && opts.huntIdx >= 0);
    if (repick) {
      MEM.targetIdx = pickTargetCell(state, opts);
      MEM.targetTick = tick;
    }
    if (MEM.targetIdx < 0 || MEM.targetIdx === myIdx) {
      out.move = 1; out.turn = 0;
      return out;
    }
    var d = G.nextF[myIdx * G.n + MEM.targetIdx];
    if (d < 0) d = 0;
    var nc = me.col + [0, 1, 0, -1][d];
    var nr = me.row + [-1, 0, 1, 0][d];
    nc = clamp(nc, 0, G.cols - 1); nr = clamp(nr, 0, G.rows - 1);
    var wx = G.cellCx[nc], wy = G.cellCy[nr];
    var diff = aDiff(Math.atan2(wy - me.y, wx - me.x), me.angle);
    out.turn = clamp(diff * 4.5, -1, 1);
    out.move = Math.abs(diff) > 1.9 ? 0.2 : 1;
    return out;
  }

  function newMem(state) {
    return {
      gameIndex: state.gameIndex,
      targetIdx: -1,
      targetTick: -999,
      lastBlindTick: -999,
      lastFireTick: -999,
      enemyTrack: {},
      stuckTicks: 0,
      lastX: 0,
      lastY: 0,
      unstickTicks: 0
    };
  }

  // ---------------- 每帧决策主流程 ----------------
  function decideInner(state) {
    if (!G || !MEM || MEM.gameIndex !== state.gameIndex) {
      G = buildGeo(state.maze);
      MEM = newMem(state);
    }
    var me = state.me;
    if (!me.alive) return { move: 0, turn: 0, fire: false };
    var res = decideBody(state, me);
    // 卡墙检测：前进指令下位移不足 → 倒车脱困（瞄准站定不计入）
    var moved = Math.hypot(me.x - MEM.lastX, me.y - MEM.lastY);
    MEM.lastX = me.x; MEM.lastY = me.y;
    if (res.move > 0.4) {
      if (moved < 0.45) MEM.stuckTicks++; else MEM.stuckTicks = 0;
    } else {
      MEM.stuckTicks = 0;
    }
    if (MEM.unstickTicks > 0) {
      MEM.unstickTicks--;
      return { move: -0.9, turn: state.rand < 0.5 ? 1 : -1, fire: false };
    }
    if (MEM.stuckTicks > 30) {
      MEM.unstickTicks = 18;
      MEM.stuckTicks = 0;
      return { move: -0.9, turn: state.rand < 0.5 ? 1 : -1, fire: false };
    }
    return res;
  }

  function decideBody(state, me) {
    var out = { move: 0, turn: 0, fire: false };

    var muzzleX = me.x + BARREL * Math.cos(me.angle);
    var muzzleY = me.y + BARREL * Math.sin(me.angle);
    var dz = state.dangerZone;
    var dzActive = !!(dz && dz.active);
    var dzIn = true;
    if (dzActive) {
      var zm = 46;
      if (me.x < dz.minX + zm || me.x > dz.maxX - zm || me.y < dz.minY + zm || me.y > dz.maxY - zm) dzIn = false;
    }

    // 敌人速度平滑追踪（提高预判直射的提前量精度）
    var track = MEM.enemyTrack;
    for (var tei = 0; tei < state.enemies.length; tei++) {
      var te = state.enemies[tei];
      var trec = track[te.id];
      if (!trec) {
        track[te.id] = { px: te.x, py: te.y, pt: state.tick, svx: 0, svy: 0 };
      } else {
        var tdt = state.tick - trec.pt;
        if (tdt > 0 && tdt < 30) {
          var trvx = (te.x - trec.px) * 60 / tdt;
          var trvy = (te.y - trec.py) * 60 / tdt;
          trec.svx = trec.svx * 0.65 + trvx * 0.35;
          trec.svy = trec.svy * 0.65 + trvy * 0.35;
        }
        trec.px = te.x; trec.py = te.y; trec.pt = state.tick;
      }
    }

    var threats = computeThreats(state, me.x, me.y);

    // 混战中补充近距离敌人炮口威胁（防止被贴脸偷袭；隔墙的敌人不算）
    if (state.aliveCount > 2) {
      for (var ei = 0; ei < state.enemies.length; ei++) {
        var en = state.enemies[ei];
        var enDist = dist2(me.x, me.y, en.x, en.y);
        if (enDist < 220 * 220) {
          var toMe = Math.atan2(me.y - en.y, me.x - en.x);
          if (Math.abs(aDiff(toMe, en.angle)) < 0.5) {
            // 敌人到我的视线必须畅通才算炮口威胁
            var los = firstWallHit(en.x, en.y, Math.cos(toMe), Math.sin(toMe), Math.sqrt(enDist) - 10);
            if (!los.hit) threats.push({ w: 0.5, t: 0.4, d: 18, cax: en.x, cay: en.y });
          }
        }
      }
      threats.sort(function (a, b) { return b.w - a.w; });
    }

    var urgent = threats.length > 0 && threats[0].w > 0.9 && (threats[0].t < 0.42 || threats[0].d < 22);

    // 残局独苗（2.5s 残弹校验）：只躲不射
    if ((state.victoryCountdown !== null && state.victoryCountdown !== undefined) || state.aliveCount <= 1) {
      out.fire = false;
      if (threats.length === 0) return navMove(state, out, null);
      return evadeMove(state, threats, out);
    }

    // 红区越界：立即内撤
    if (dzActive && !dzIn) {
      navMove(state, out, null);
      return out;
    }

    var canFire = (me.fireCooldown || 0) <= 0 &&
                  (me.ammoAvailable !== undefined ? me.ammoAvailable > 0 : me.activeBullets < 6);
    var aim = canFire ? findShot(state, muzzleX, muzzleY) : null;
    var aligned = false, aimDiff = 99;
    if (aim) {
      aimDiff = aDiff(aim.angle, me.angle);
      aligned = Math.abs(aimDiff) < 0.06;
      // 站定瞄准模式（无威胁时；贴脸必杀在非紧急威胁下也允许）
      var canAimMode = dzIn && (aim.kind === "p" || aim.score > 1.6) &&
                       (threats.length === 0 || (aim.kind === "p" && !urgent));
      if (canAimMode && Math.abs(aimDiff) < (aim.kind === "p" ? 9 : 0.55)) {
        out.turn = clamp(aimDiff * 6, -1, 1);
        out.move = 0;
        if (aligned) { out.fire = true; MEM.lastFireTick = state.tick; }
        return out;
      }
    }

    // 走廊盲射压制（富余弹量 + 混战期）
    if (canFire && !aim && !urgent && dzIn && state.aliveCount >= 5 &&
        me.activeBullets <= 3 && state.tick - MEM.lastBlindTick > 90) {
      var bAng = findBlindDir(state, muzzleX, muzzleY);
      if (bAng !== null) {
        var bDiff = aDiff(bAng, me.angle);
        if (Math.abs(bDiff) < 0.5) {
          out.turn = clamp(bDiff * 6, -1, 1);
          out.move = 0;
          if (Math.abs(bDiff) < 0.06) {
            out.fire = true;
            MEM.lastBlindTick = state.tick;
            MEM.lastFireTick = state.tick;
          }
          return out;
        }
      }
    }

    // 弹道威胁闪避（带机会射击；非紧急时贴脸必杀优先）
    if (threats.length > 0 && threats[0].w > 0.45) {
      if (aim && aim.kind === "p" && !urgent && Math.abs(aimDiff) < 1.2) {
        out.turn = clamp(aimDiff * 6, -1, 1);
        out.move = 0;
        if (aligned) out.fire = true;
        return out;
      }
      evadeMove(state, threats, out);
      if (aim && aligned) out.fire = true;
      return out;
    }

    // 边推进边瞄准的漂移射击（中近距离好机会；反弹方案单独阈值）
    var isBounce = aim && (aim.kind === "r" || aim.kind === "r2");
    if (aim && ((isBounce && aim.score > 1.9) || (!isBounce && aim.score > 2.0))) {
      out.turn = clamp(aimDiff * 6, -1, 1);
      out.move = Math.abs(aimDiff) > 1.2 ? 0.3 : 0.7;
      if (aligned) out.fire = true;
      return out;
    }

    // 巡航（双人对决时逐格猎杀）
    var opts = null;
    if (state.aliveCount === 2 && state.enemies.length === 1) {
      var e0 = state.enemies[0];
      var e0r = e0.row !== undefined ? e0.row : clamp((e0.y / G.cs) | 0, 0, G.rows - 1);
      var e0c = e0.col !== undefined ? e0.col : clamp((e0.x / G.cs) | 0, 0, G.cols - 1);
      opts = { huntIdx: e0r * G.cols + e0c };
    }
    navMove(state, out, opts);
    if (aim && aligned) out.fire = true;
    return out;
  }

  // ---------------- 注册接口 ----------------
  window.BOTS["ds_v4_pro"] = {
    version: "v1.0",
    onRoundStart: function (info) {
      G = null;
      MEM = null;
      if (info && info.maze) {
        G = buildGeo(info.maze);
        MEM = newMem({ gameIndex: info.gameIndex || 0 });
      }
    },
    decide: function (state) {
      try {
        return decideInner(state);
      } catch (err) {
        return { move: 0, turn: 0, fire: false };
      }
    }
  };
})();
