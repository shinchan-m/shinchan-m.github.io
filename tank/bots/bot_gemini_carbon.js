(function () {
  "use strict";
  window.BOTS = window.BOTS || {};

  var TWO_PI = Math.PI * 2;
  var HALF_PI = Math.PI * 0.5;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function normAngle(a) {
    while (a > Math.PI) a -= TWO_PI;
    while (a <= -Math.PI) a += TWO_PI;
    return a;
  }

  // Reusable pre-allocated pools for sub-0.3ms GC-free execution
  var HIT_SCRATCH = { hit: false, t: 2.0, nx: 0, ny: 0 };
  var PRED_POS = { x: 0, y: 0 };
  var DODGE_POS = { x: 0, y: 0 };
  var ROLL_POS = { x: 0, y: 0, angle: 0, vx: 0, vy: 0 };
  var ROLL_TMP = { x: 0, y: 0 };

  var SHOT_SEGS = new Array(16);
  var VERIFY_SEGS = new Array(16);
  var JITTER_SEGS = new Array(16);
  var POLISH_CAP = 18;
  var POLISH_ANG = new Float64Array(POLISH_CAP);
  var POLISH_PRIO = new Float64Array(POLISH_CAP);
  var polishCount = 0;
  function addPolishedAngle(a, pr) {
    var na = normAngle(a);
    for (var i = 0; i < polishCount; i++) {
      if (Math.abs(normAngle(POLISH_ANG[i] - na)) < 0.0045) {
        if (pr > POLISH_PRIO[i]) { POLISH_ANG[i] = na; POLISH_PRIO[i] = pr; }
        return;
      }
    }
    if (polishCount < POLISH_CAP) { POLISH_ANG[polishCount] = na; POLISH_PRIO[polishCount++] = pr; return; }
    var m = 0;
    for (var j = 1; j < POLISH_CAP; j++) if (POLISH_PRIO[j] < POLISH_PRIO[m]) m = j;
    if (pr > POLISH_PRIO[m]) { POLISH_ANG[m] = na; POLISH_PRIO[m] = pr; }
  }
  for (var ssi = 0; ssi < 16; ssi++) {
    SHOT_SEGS[ssi] = { x0: 0, y0: 0, x1: 0, y1: 0, vx: 0, vy: 0, t0: 0, t1: 0, bounces: 0 };
    VERIFY_SEGS[ssi] = { x0: 0, y0: 0, x1: 0, y1: 0, vx: 0, vy: 0, t0: 0, t1: 0, bounces: 0 };
    JITTER_SEGS[ssi] = { x0: 0, y0: 0, x1: 0, y1: 0, vx: 0, vy: 0, t0: 0, t1: 0, bounces: 0 };
  }

  var BULLET_POOL_CAP = 512;
  var BULLET_POOL = new Array(BULLET_POOL_CAP);
  for (var bpi = 0; bpi < BULLET_POOL_CAP; bpi++) {
    BULLET_POOL[bpi] = {
      x0: 0, y0: 0, x1: 0, y1: 0,
      vx: 0, vy: 0, t0: 0, t1: 0,
      bounces: 0, isMine: false, baseAge: 0, ownerId: ""
    };
  }

  var mem = createFreshMem();

  function createFreshMem() {
    return {
      ready: false,
      gameIndex: -1,
      cols: 0,
      rows: 0,
      cellSize: 88,
      width: 968,
      height: 616,
      wallCount: 0,
      wallSig: 0,

      // Packed wall & corner geometry matching engine capsule physics 1:1
      hCount: 0,
      hY: null,
      hX1: null,
      hX2: null,
      vCount: 0,
      vX: null,
      vY1: null,
      vY2: null,
      cCount: 0,
      cX: null,
      cY: null,
      vertexHasCorner: null,

      // Grid topology, APSP & exact maze-constrained shrink survival deadlines
      openMask: null,
      openDeg: null,
      loopDist: null,
      apspDist: null,
      apspNext: null,
      latestSafeTime: null,

      // Cross-tick tactical tracking
      enemyTrack: {},
      aimLock: null,
      lastMove: 0,
      lastTurn: 0,
      lastGoalIdx: -1,

      // Same-tick idempotency cache
      lastTick: -1,
      lastOut: null
    };
  }

  function computeWallSignature(walls) {
    var sig = walls.length | 0;
    var step = walls.length > 8 ? ((walls.length >> 3) || 1) : 1;
    for (var i = 0; i < walls.length; i += step) {
      var w = walls[i];
      sig = ((sig * 31) + (w.x1 | 0) * 7 + (w.y1 | 0) * 13 + (w.x2 | 0) * 17 + (w.y2 | 0) * 23) | 0;
    }
    return sig;
  }

  function prepareMaze(maze, gameIndex, dzStart, timeLimit) {
    var cols = maze.cols;
    var rows = maze.rows;
    var cellSize = maze.cellSize;
    var walls = maze.walls;
    var N = rows * cols;
    var shrinkStart = dzStart || 30;
    var roundLimit = timeLimit || 45;
    var shrinkSpan = (roundLimit - shrinkStart) || 15;

    mem.ready = true;
    mem.gameIndex = gameIndex;
    mem.cols = cols;
    mem.rows = rows;
    mem.cellSize = cellSize;
    mem.width = maze.width;
    mem.height = maze.height;
    mem.wallCount = walls.length;
    mem.wallSig = computeWallSignature(walls);

    var hCount = 0, vCount = 0;
    for (var i = 0; i < walls.length; i++) {
      if (walls[i].orientation === "H") hCount++;
      else vCount++;
    }
    mem.hCount = hCount;
    mem.hY = new Float64Array(hCount);
    mem.hX1 = new Float64Array(hCount);
    mem.hX2 = new Float64Array(hCount);

    mem.vCount = vCount;
    mem.vX = new Float64Array(vCount);
    mem.vY1 = new Float64Array(vCount);
    mem.vY2 = new Float64Array(vCount);

    var hi = 0, vi = 0;
    var cornerMap = {};
    var cornersX = [];
    var cornersY = [];
    var vCols = cols + 1;
    var vertexHasCorner = new Uint8Array((rows + 1) * vCols);

    function addCorner(x, y) {
      var key = x + "," + y;
      if (!cornerMap[key]) {
        cornerMap[key] = true;
        cornersX.push(x);
        cornersY.push(y);
        var gc = Math.round(x / cellSize);
        var gr = Math.round(y / cellSize);
        if (gc >= 0 && gc <= cols && gr >= 0 && gr <= rows) {
          vertexHasCorner[gr * vCols + gc] = 1;
        }
      }
    }

    for (var wi = 0; wi < walls.length; wi++) {
      var w = walls[wi];
      if (w.orientation === "H") {
        mem.hY[hi] = w.y1;
        mem.hX1[hi] = w.x1;
        mem.hX2[hi] = w.x2;
        hi++;
      } else {
        mem.vX[vi] = w.x1;
        mem.vY1[vi] = w.y1;
        mem.vY2[vi] = w.y2;
        vi++;
      }
      addCorner(w.x1, w.y1);
      addCorner(w.x2, w.y2);
    }

    mem.cCount = cornersX.length;
    mem.cX = new Float64Array(cornersX);
    mem.cY = new Float64Array(cornersY);
    mem.vertexHasCorner = vertexHasCorner;

    var openMask = new Uint8Array(N);
    var openDeg = new Uint8Array(N);
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var idx = r * cols + c;
        var g = maze.grid[r][c];
        var m = 0, d = 0;
        if (!g.top && r > 0) { m |= 1; d++; }
        if (!g.right && c < cols - 1) { m |= 2; d++; }
        if (!g.bottom && r < rows - 1) { m |= 4; d++; }
        if (!g.left && c > 0) { m |= 8; d++; }
        openMask[idx] = m;
        openDeg[idx] = d;
      }
    }
    mem.openMask = openMask;
    mem.openDeg = openDeg;

    // 2-core leaf peeling to identify dead-end branches vs loop corridors
    var workDeg = new Uint8Array(openDeg);
    var inCore = new Uint8Array(N);
    for (var k = 0; k < N; k++) inCore[k] = 1;
    var peelQ = new Int16Array(N);
    var pHead = 0, pTail = 0;
    for (var k2 = 0; k2 < N; k2++) {
      if (workDeg[k2] <= 1) {
        inCore[k2] = 0;
        peelQ[pTail++] = k2;
      }
    }
    while (pHead < pTail) {
      var u = peelQ[pHead++];
      var um = openMask[u];
      var nbrs = [
        (um & 1) ? (u - cols) : -1,
        (um & 2) ? (u + 1) : -1,
        (um & 4) ? (u + cols) : -1,
        (um & 8) ? (u - 1) : -1
      ];
      for (var ni = 0; ni < 4; ni++) {
        var v = nbrs[ni];
        if (v >= 0 && inCore[v] === 1) {
          workDeg[v]--;
          if (workDeg[v] <= 1) {
            inCore[v] = 0;
            peelQ[pTail++] = v;
          }
        }
      }
    }

    var loopDist = new Int16Array(N);
    var bfsQ = new Int16Array(N);
    var bHead = 0, bTail = 0;
    for (var ci = 0; ci < N; ci++) {
      if (inCore[ci] === 1) {
        loopDist[ci] = 0;
        bfsQ[bTail++] = ci;
      } else {
        loopDist[ci] = 999;
      }
    }
    if (bTail === 0) {
      for (var fi = 0; fi < N; fi++) loopDist[fi] = 0;
    } else {
      while (bHead < bTail) {
        var cur = bfsQ[bHead++];
        var cd = loopDist[cur] + 1;
        var cm = openMask[cur];
        if ((cm & 1) && loopDist[cur - cols] > cd) { loopDist[cur - cols] = cd; bfsQ[bTail++] = cur - cols; }
        if ((cm & 2) && loopDist[cur + 1] > cd) { loopDist[cur + 1] = cd; bfsQ[bTail++] = cur + 1; }
        if ((cm & 4) && loopDist[cur + cols] > cd) { loopDist[cur + cols] = cd; bfsQ[bTail++] = cur + cols; }
        if ((cm & 8) && loopDist[cur - 1] > cd) { loopDist[cur - 1] = cd; bfsQ[bTail++] = cur - 1; }
      }
    }
    mem.loopDist = loopDist;

    // Exact Maze-Constrained Shrink Latest-Safe-Departure Dijkstra from map center cell!
    // Prevents ANY maze-wall cutoff where an outer corridor detour gets sealed by the red zone.
    var halfW = maze.width * 0.5;
    var halfH = maze.height * 0.5;
    var localClose = new Float64Array(N);
    for (var r2 = 0; r2 < rows; r2++) {
      for (var c2 = 0; c2 < cols; c2++) {
        var id2 = r2 * cols + c2;
        var cx2 = (c2 + 0.5) * cellSize;
        var cy2 = (r2 + 0.5) * cellSize;
        var progX = Math.min(cx2, maze.width - cx2) / halfW;
        var progY = Math.min(cy2, maze.height - cy2) / halfH;
        var pMin = progX < progY ? progX : progY;
        localClose[id2] = shrinkStart + shrinkSpan * pMin;
      }
    }

    var centerIdx = (rows >> 1) * cols + (cols >> 1);
    var latestSafe = new Float64Array(N);
    var visitedSafe = new Uint8Array(N);
    for (var si = 0; si < N; si++) latestSafe[si] = 0;
    latestSafe[centerIdx] = localClose[centerIdx];

    var stepTravelCost = (cellSize / 118.0); // conservative speed around corners
    for (var stepIter = 0; stepIter < N; stepIter++) {
      var bestNode = -1;
      var bestTime = -1;
      for (var cand = 0; cand < N; cand++) {
        if (!visitedSafe[cand] && latestSafe[cand] > bestTime) {
          bestTime = latestSafe[cand];
          bestNode = cand;
        }
      }
      if (bestNode < 0) break;
      visitedSafe[bestNode] = 1;

      var bm = openMask[bestNode];
      var bNbrs = [
        (bm & 1) ? (bestNode - cols) : -1,
        (bm & 2) ? (bestNode + 1) : -1,
        (bm & 4) ? (bestNode + cols) : -1,
        (bm & 8) ? (bestNode - 1) : -1
      ];
      for (var bni = 0; bni < 4; bni++) {
        var nb = bNbrs[bni];
        if (nb < 0 || visitedSafe[nb]) continue;
        // Doorway midpoint close time between bestNode and nb
        var doorClose = localClose[bestNode] < localClose[nb] ? localClose[bestNode] : localClose[nb];
        var departLimit = Math.min(doorClose - 0.25, bestTime - stepTravelCost);
        if (departLimit > latestSafe[nb]) {
          latestSafe[nb] = departLimit;
        }
      }
    }
    mem.latestSafeTime = latestSafe;

    // All-Pairs Shortest Path (tie-broken by latestSafeTime + loop core + degree!)
    var apspDist = new Int16Array(N * N);
    var apspNext = new Int16Array(N * N);
    for (var initI = 0; initI < N * N; initI++) {
      apspDist[initI] = 999;
      apspNext[initI] = -1;
    }

    for (var target = 0; target < N; target++) {
      apspDist[target * N + target] = 0;
      apspNext[target * N + target] = target;
      bHead = 0;
      bTail = 0;
      bfsQ[bTail++] = target;

      while (bHead < bTail) {
        var node = bfsQ[bHead++];
        var nd = apspDist[node * N + target] + 1;
        var nm = openMask[node];
        var adjs = [
          (nm & 1) ? (node - cols) : -1,
          (nm & 2) ? (node + 1) : -1,
          (nm & 4) ? (node + cols) : -1,
          (nm & 8) ? (node - 1) : -1
        ];

        for (var ai = 0; ai < 4; ai++) {
          var prev = adjs[ai];
          if (prev < 0) continue;
          var pairIdx = prev * N + target;
          var oldD = apspDist[pairIdx];
          if (nd < oldD) {
            apspDist[pairIdx] = nd;
            apspNext[pairIdx] = node;
            bfsQ[bTail++] = prev;
          } else if (nd === oldD) {
            var curBest = apspNext[pairIdx];
            var curScore = (openDeg[curBest] * 4) - (loopDist[curBest] * 10) + latestSafe[curBest] * 0.8;
            var candScore = (openDeg[node] * 4) - (loopDist[node] * 10) + latestSafe[node] * 0.8;
            if (candScore > curScore) {
              apspNext[pairIdx] = node;
            }
          }
        }
      }
    }

    mem.apspDist = apspDist;
    mem.apspNext = apspNext;
    mem.enemyTrack = {};
    mem.aimLock = null;
    mem.lastMove = 0;
    mem.lastTurn = 0;
    mem.lastGoalIdx = -1;
    mem.lastTick = -1;
    mem.lastOut = null;
  }

  // Exact swept circle-vs-capsule intersection matching engine.js findEarliestWallHit
  function findWallHitFast(sx, sy, dx, dy, R) {
    var bestT = 2.0;
    var bestNx = 0;
    var bestNy = 0;

    var minX = (dx >= 0 ? sx : sx + dx) - R - 0.05;
    var maxX = (dx >= 0 ? sx + dx : sx) + R + 0.05;
    var minY = (dy >= 0 ? sy : sy + dy) - R - 0.05;
    var maxY = (dy >= 0 ? sy + dy : sy) + R + 0.05;

    var hCount = mem.hCount;
    var hY = mem.hY, hX1 = mem.hX1, hX2 = mem.hX2;
    if (dy > 1e-9) {
      for (var i = 0; i < hCount; i++) {
        var yw = hY[i];
        if (yw < minY || yw > maxY) continue;
        var tTop = (yw - R - sy) / dy;
        if (tTop >= 0 && tTop < bestT) {
          var hx1 = sx + dx * tTop;
          if (hx1 >= hX1[i] && hx1 <= hX2[i]) {
            bestT = tTop; bestNx = 0; bestNy = -1;
          }
        }
      }
    } else if (dy < -1e-9) {
      for (var i2 = 0; i2 < hCount; i2++) {
        var yw2 = hY[i2];
        if (yw2 < minY || yw2 > maxY) continue;
        var tBot = (yw2 + R - sy) / dy;
        if (tBot >= 0 && tBot < bestT) {
          var hx2 = sx + dx * tBot;
          if (hx2 >= hX1[i2] && hx2 <= hX2[i2]) {
            bestT = tBot; bestNx = 0; bestNy = 1;
          }
        }
      }
    }

    var vCount = mem.vCount;
    var vX = mem.vX, vY1 = mem.vY1, vY2 = mem.vY2;
    if (dx > 1e-9) {
      for (var j = 0; j < vCount; j++) {
        var xw = vX[j];
        if (xw < minX || xw > maxX) continue;
        var tLeft = (xw - R - sx) / dx;
        if (tLeft >= 0 && tLeft < bestT) {
          var hy1 = sy + dy * tLeft;
          if (hy1 >= vY1[j] && hy1 <= vY2[j]) {
            bestT = tLeft; bestNx = -1; bestNy = 0;
          }
        }
      }
    } else if (dx < -1e-9) {
      for (var j2 = 0; j2 < vCount; j2++) {
        var xw2 = vX[j2];
        if (xw2 < minX || xw2 > maxX) continue;
        var tRight = (xw2 + R - sx) / dx;
        if (tRight >= 0 && tRight < bestT) {
          var hy2 = sy + dy * tRight;
          if (hy2 >= vY1[j2] && hy2 <= vY2[j2]) {
            bestT = tRight; bestNx = 1; bestNy = 0;
          }
        }
      }
    }

    var a = dx * dx + dy * dy;
    if (a > 1e-12) {
      var R2 = R * R;
      var cCount = mem.cCount;
      var cX = mem.cX, cY = mem.cY;
      for (var ci = 0; ci < cCount; ci++) {
        var cx = cX[ci];
        if (cx < minX || cx > maxX) continue;
        var cy = cY[ci];
        if (cy < minY || cy > maxY) continue;
        var fx = sx - cx;
        var fy = sy - cy;
        var halfB = fx * dx + fy * dy;
        if (halfB >= 0) continue;
        var cVal = fx * fx + fy * fy - R2;
        if (cVal < 0) continue;
        var disc = halfB * halfB - a * cVal;
        if (disc < 0) continue;
        var tCap = (-halfB - Math.sqrt(disc)) / a;
        if (tCap >= 0 && tCap < bestT) {
          var hcx = sx + dx * tCap;
          var hcy = sy + dy * tCap;
          var nx = hcx - cx;
          var ny = hcy - cy;
          var nLen = Math.hypot(nx, ny);
          if (nLen > 1e-9) {
            bestT = tCap;
            bestNx = nx / nLen;
            bestNy = ny / nLen;
          }
        }
      }
    }

    if (bestT <= 1.0) {
      HIT_SCRATCH.hit = true;
      HIT_SCRATCH.t = bestT;
      HIT_SCRATCH.nx = bestNx;
      HIT_SCRATCH.ny = bestNy;
    } else {
      HIT_SCRATCH.hit = false;
    }
    return HIT_SCRATCH;
  }

  function hasDirectLOS(ax, ay, bx, by) {
    var minX = ax < bx ? ax : bx;
    var maxX = ax > bx ? ax : bx;
    var minY = ay < by ? ay : by;
    var maxY = ay > by ? ay : by;
    var d1x = bx - ax, d1y = by - ay;

    var hCount = mem.hCount, hY = mem.hY, hX1 = mem.hX1, hX2 = mem.hX2;
    if (Math.abs(d1y) > 1e-9) {
      for (var i = 0; i < hCount; i++) {
        var yw = hY[i];
        if (yw < minY || yw > maxY) continue;
        var t = (yw - ay) / d1y;
        if (t >= 0 && t <= 1) {
          var ix = ax + d1x * t;
          if (ix >= hX1[i] && ix <= hX2[i]) return false;
        }
      }
    }

    var vCount = mem.vCount, vX = mem.vX, vY1 = mem.vY1, vY2 = mem.vY2;
    if (Math.abs(d1x) > 1e-9) {
      for (var j = 0; j < vCount; j++) {
        var xw = vX[j];
        if (xw < minX || xw > maxX) continue;
        var tv = (xw - ax) / d1x;
        if (tv >= 0 && tv <= 1) {
          var iy = ay + d1y * tv;
          if (iy >= vY1[j] && iy <= vY2[j]) return false;
        }
      }
    }
    return true;
  }

  // O(1) exact local cell wall & corner capsule resolution matching engine.js resolveTankWalls
  function resolveTankWallsFast(pos, effR) {
    var cs = mem.cellSize;
    var cols = mem.cols, rows = mem.rows;
    var vCols = cols + 1;
    var effR2 = effR * effR;
    var openMask = mem.openMask;
    var vCorner = mem.vertexHasCorner;

    for (var pass = 0; pass < 2; pass++) {
      var c = clamp(Math.floor(pos.x / cs), 0, cols - 1);
      var r = clamp(Math.floor(pos.y / cs), 0, rows - 1);
      var m = openMask[r * cols + c];
      var leftX = c * cs;
      var rightX = leftX + cs;
      var topY = r * cs;
      var botY = topY + cs;

      if (!(m & 1) && pos.y < topY + effR) pos.y = topY + effR;
      if (!(m & 4) && pos.y > botY - effR) pos.y = botY - effR;
      if (!(m & 8) && pos.x < leftX + effR) pos.x = leftX + effR;
      if (!(m & 2) && pos.x > rightX - effR) pos.x = rightX - effR;

      for (var vr = 0; vr <= 1; vr++) {
        var gr = r + vr;
        var cy = gr * cs;
        for (var vc = 0; vc <= 1; vc++) {
          var gc = c + vc;
          if (!vCorner[gr * vCols + gc]) continue;
          var cx = gc * cs;
          var dx = pos.x - cx;
          var dy = pos.y - cy;
          var d2 = dx * dx + dy * dy;
          if (d2 < effR2 && d2 > 1e-9) {
            var d = Math.sqrt(d2);
            var push = effR - d;
            pos.x += (dx / d) * push;
            pos.y += (dy / d) * push;
          }
        }
      }

      pos.x = clamp(pos.x, effR, mem.width - effR);
      pos.y = clamp(pos.y, effR, mem.height - effR);
    }
  }

  // Write active bullet bounce segments into pre-allocated BULLET_POOL starting at poolIdx
  function simulateActiveBulletIntoPool(b, maxHorizon, bulletSpeed, R, poolIdx) {
    var horizon = b.timeLeft < maxHorizon ? b.timeLeft : maxHorizon;
    if (horizon <= 1e-5) return poolIdx;

    var x = b.x, y = b.y;
    var vx = b.vx, vy = b.vy;
    var bounces = b.bounces;
    var curT = 0;
    var rem = horizon;
    var minBoundX = R + 0.05, maxBoundX = mem.width - R - 0.05;
    var minBoundY = R + 0.05, maxBoundY = mem.height - R - 0.05;

    for (var iter = 0; iter < 13 && rem > 1e-5 && poolIdx < BULLET_POOL_CAP; iter++) {
      var dx = vx * rem;
      var dy = vy * rem;
      var hit = findWallHitFast(x, y, dx, dy, R);
      if (!hit.hit) {
        var nxPos = clamp(x + dx, minBoundX, maxBoundX);
        var nyPos = clamp(y + dy, minBoundY, maxBoundY);
        var slot0 = BULLET_POOL[poolIdx++];
        slot0.x0 = x; slot0.y0 = y; slot0.x1 = nxPos; slot0.y1 = nyPos;
        slot0.vx = vx; slot0.vy = vy;
        slot0.t0 = curT; slot0.t1 = curT + rem;
        slot0.bounces = bounces; slot0.isMine = b.isMine;
        slot0.baseAge = b.age; slot0.ownerId = b.ownerId;
        break;
      }

      var segDur = rem * hit.t;
      var hx = x + dx * hit.t;
      var hy = y + dy * hit.t;
      if (segDur > 1e-6 && poolIdx < BULLET_POOL_CAP) {
        var slot = BULLET_POOL[poolIdx++];
        slot.x0 = x; slot.y0 = y; slot.x1 = hx; slot.y1 = hy;
        slot.vx = vx; slot.vy = vy;
        slot.t0 = curT; slot.t1 = curT + segDur;
        slot.bounces = bounces; slot.isMine = b.isMine;
        slot.baseAge = b.age; slot.ownerId = b.ownerId;
      }

      x = clamp(hx + hit.nx * 0.02, minBoundX, maxBoundX);
      y = clamp(hy + hit.ny * 0.02, minBoundY, maxBoundY);
      var dot = vx * hit.nx + vy * hit.ny;
      if (dot < 0) {
        vx -= 2 * dot * hit.nx;
        vy -= 2 * dot * hit.ny;
      }
      var spd = Math.hypot(vx, vy);
      if (spd > 1e-6) {
        vx = (vx / spd) * bulletSpeed;
        vy = (vy / spd) * bulletSpeed;
      }
      bounces++;
      curT += segDur;
      rem -= segDur;
    }
    return poolIdx;
  }

  // Trace a candidate shot from tank center (exact barrel sweep + post-muzzle flight)
  function traceCandidateShot(ox, oy, angle, maxHorizon, maxBounces, C, outSegs) {
    var R = C.bulletWallEffRadius;
    var bulletSpeed = C.bulletSpeed;
    var minBoundX = R + 0.05, maxBoundX = mem.width - R - 0.05;
    var minBoundY = R + 0.05, maxBoundY = mem.height - R - 0.05;

    var x = ox, y = oy;
    var vx = Math.cos(angle) * bulletSpeed;
    var vy = Math.sin(angle) * bulletSpeed;
    var bounces = 0;

    var muzzleRem = C.barrelLength / bulletSpeed;
    for (var mIter = 0; mIter < 4 && muzzleRem > 1e-6; mIter++) {
      var mdx = vx * muzzleRem;
      var mdy = vy * muzzleRem;
      var mHit = findWallHitFast(x, y, mdx, mdy, R);
      if (!mHit.hit) {
        x = clamp(x + mdx, minBoundX, maxBoundX);
        y = clamp(y + mdy, minBoundY, maxBoundY);
        muzzleRem = 0;
        break;
      }
      var mhx = x + mdx * mHit.t;
      var mhy = y + mdy * mHit.t;
      x = clamp(mhx + mHit.nx * 0.02, minBoundX, maxBoundX);
      y = clamp(mhy + mHit.ny * 0.02, minBoundY, maxBoundY);
      var mDot = vx * mHit.nx + vy * mHit.ny;
      if (mDot < 0) {
        vx -= 2 * mDot * mHit.nx;
        vy -= 2 * mDot * mHit.ny;
      }
      var mSpd = Math.hypot(vx, vy);
      if (mSpd > 1e-6) {
        vx = (vx / mSpd) * bulletSpeed;
        vy = (vy / mSpd) * bulletSpeed;
      }
      bounces++;
      muzzleRem *= (1 - mHit.t);
    }

    if (bounces > 0) {
      return { count: 0, muzzleBounced: true };
    }

    var curT = 0;
    var rem = maxHorizon;
    var count = 0;
    var cap = maxBounces + 1;
    if (cap > outSegs.length) cap = outSegs.length;

    for (var iter = 0; iter < cap && rem > 1e-5; iter++) {
      var dx = vx * rem;
      var dy = vy * rem;
      var hit = findWallHitFast(x, y, dx, dy, R);
      if (!hit.hit) {
        var nxPos = clamp(x + dx, minBoundX, maxBoundX);
        var nyPos = clamp(y + dy, minBoundY, maxBoundY);
        var sLast = outSegs[count++];
        sLast.x0 = x; sLast.y0 = y; sLast.x1 = nxPos; sLast.y1 = nyPos;
        sLast.vx = vx; sLast.vy = vy;
        sLast.t0 = curT; sLast.t1 = curT + rem;
        sLast.bounces = bounces;
        break;
      }

      var segDur = rem * hit.t;
      var hx = x + dx * hit.t;
      var hy = y + dy * hit.t;
      if (segDur > 1e-6) {
        var s = outSegs[count++];
        s.x0 = x; s.y0 = y; s.x1 = hx; s.y1 = hy;
        s.vx = vx; s.vy = vy;
        s.t0 = curT; s.t1 = curT + segDur;
        s.bounces = bounces;
      }
      if (bounces >= maxBounces || count >= outSegs.length) break;

      x = clamp(hx + hit.nx * 0.02, minBoundX, maxBoundX);
      y = clamp(hy + hit.ny * 0.02, minBoundY, maxBoundY);
      var dot = vx * hit.nx + vy * hit.ny;
      if (dot < 0) {
        vx -= 2 * dot * hit.nx;
        vy -= 2 * dot * hit.ny;
      }
      var spd = Math.hypot(vx, vy);
      if (spd > 1e-6) {
        vx = (vx / spd) * bulletSpeed;
        vy = (vy / spd) * bulletSpeed;
      }
      bounces++;
      curT += segDur;
      rem -= segDur;
    }

    return { count: count, muzzleBounced: false };
  }

  function pointSegDistSq(x0, y0, x1, y1, px, py) {
    var dx = x1 - x0, dy = y1 - y0;
    var len2 = dx * dx + dy * dy;
    var u = 0;
    if (len2 > 1e-9) {
      u = clamp(((px - x0) * dx + (py - y0) * dy) / len2, 0, 1);
    }
    var ex = px - (x0 + dx * u);
    var ey = py - (y0 + dy * u);
    return ex * ex + ey * ey;
  }

  function movingTankBulletDistSq(px0, py0, pvx, pvy, tauA, tauB, seg) {
    var tA = tauA > seg.t0 ? tauA : seg.t0;
    var tB = tauB < seg.t1 ? tauB : seg.t1;
    if (tB < tA) return 1e12;

    var bxA = seg.x0 + seg.vx * (tA - seg.t0);
    var byA = seg.y0 + seg.vy * (tA - seg.t0);
    var txA = px0 + pvx * (tA - tauA);
    var tyA = py0 + pvy * (tA - tauA);

    var rx = bxA - txA;
    var ry = byA - tyA;
    var dt = tB - tA;
    if (dt <= 1e-6) return rx * rx + ry * ry;

    var rvx = seg.vx - pvx;
    var rvy = seg.vy - pvy;
    var rv2 = rvx * rvx + rvy * rvy;
    var u = 0;
    if (rv2 > 1e-9) {
      u = clamp(-(rx * rvx + ry * rvy) / rv2, 0, dt);
    }
    var dx = rx + rvx * u;
    var dy = ry + rvy * u;
    return dx * dx + dy * dy;
  }

  function getDangerBoundsAt(tWorld, dzStartTime, timeLimit) {
    if (tWorld < dzStartTime) {
      return { active: false, minX: 0, maxX: mem.width, minY: 0, maxY: mem.height };
    }
    var denom = (timeLimit - dzStartTime) || 15;
    var prog = clamp((tWorld - dzStartTime) / denom, 0, 1);
    var mx = mem.width * 0.5 * prog;
    var my = mem.height * 0.5 * prog;
    return {
      active: true,
      minX: mx,
      maxX: mem.width - mx,
      minY: my,
      maxY: mem.height - my
    };
  }

  function updateEnemyIntel(state, bulletPoolCount) {
    var enemies = state.enemies;
    var bullets = state.bullets;
    var C = state.constants;
    var prevTrack = mem.enemyTrack;
    var nextTrack = {};
    var out = new Array(enemies.length);
    var N = mem.rows * mem.cols;
    var myCell = state.me.row * mem.cols + state.me.col;

    for (var i = 0; i < enemies.length; i++) {
      var en = enemies[i];
      var old = prevTrack[en.id];
      var svx = en.vx, svy = en.vy;
      if (old && state.tick - old.tick <= 4) {
        svx = old.svx * 0.40 + en.vx * 0.60;
        svy = old.svy * 0.40 + en.vy * 0.60;
      }
      nextTrack[en.id] = { x: en.x, y: en.y, svx: svx, svy: svy, tick: state.tick };

      var youngestBulletAge = 999;
      for (var bi = 0; bi < bullets.length; bi++) {
        var b = bullets[bi];
        if (b.ownerId === en.id && b.age < youngestBulletAge) {
          youngestBulletAge = b.age;
        }
      }
      var estCd = youngestBulletAge < C.fireCooldown ? (C.fireCooldown - youngestBulletAge) : 0;
      var cellIdx = en.row * mem.cols + en.col;
      var mask = mem.openMask[cellIdx];
      var inHCorridor = !(mask & 1) && !(mask & 4);
      var inVCorridor = !(mask & 8) && !(mask & 2);

      // Detect if enemy is already forced to dodge an incoming bullet -> compute exact checkmate dodge point!
      var threatened = false;
      var dodgeX = en.x, dodgeY = en.y;
      var earliestThreatT = 1.25;
      for (var pi = 0; pi < bulletPoolCount; pi++) {
        var seg = BULLET_POOL[pi];
        if (seg.t0 > earliestThreatT) continue;
        if (seg.ownerId === en.id && seg.bounces === 0 && seg.baseAge < 0.12) continue;
        var d2 = pointSegDistSq(seg.x0, seg.y0, seg.x1, seg.y1, en.x, en.y);
        if (d2 <= 24.0 * 24.0) {
          var bLen = Math.hypot(seg.vx, seg.vy) || 250;
          var nx = -seg.vy / bLen;
          var ny = seg.vx / bLen;
          // Test both perpendicular sides in corridor to see which side has open room
          DODGE_POS.x = en.x + nx * 26;
          DODGE_POS.y = en.y + ny * 26;
          resolveTankWallsFast(DODGE_POS, C.tankWallEffRadius);
          var disp1 = pointSegDistSq(seg.x0, seg.y0, seg.x1, seg.y1, DODGE_POS.x, DODGE_POS.y);
          var cand1X = DODGE_POS.x, cand1Y = DODGE_POS.y;

          DODGE_POS.x = en.x - nx * 26;
          DODGE_POS.y = en.y - ny * 26;
          resolveTankWallsFast(DODGE_POS, C.tankWallEffRadius);
          var disp2 = pointSegDistSq(seg.x0, seg.y0, seg.x1, seg.y1, DODGE_POS.x, DODGE_POS.y);

          if (disp1 >= disp2) {
            dodgeX = cand1X; dodgeY = cand1Y;
          } else {
            dodgeX = DODGE_POS.x; dodgeY = DODGE_POS.y;
          }
          threatened = true;
          earliestThreatT = seg.t0;
        }
      }

      out[i] = {
        raw: en,
        id: en.id,
        x: en.x,
        y: en.y,
        vx: en.vx,
        vy: en.vy,
        svx: svx,
        svy: svy,
        angle: en.angle,
        row: en.row,
        col: en.col,
        cellIdx: cellIdx,
        activeBullets: en.activeBullets,
        canShootSoon: en.activeBullets < C.maxBullets && estCd < 0.11,
        inHCorridor: inHCorridor,
        inVCorridor: inVCorridor,
        threatened: threatened,
        dodgeX: dodgeX,
        dodgeY: dodgeY,
        distToMe: Math.hypot(en.x - state.me.x, en.y - state.me.y),
        bfsToMe: mem.apspDist[myCell * N + cellIdx]
      };
    }

    mem.enemyTrack = nextTrack;
    return out;
  }

  function predictEnemyPos(enInfo, tau, effR) {
    var effTau = tau <= 0.38 ? tau : (0.38 + (tau - 0.38) * 0.40);
    if (effTau > 0.76) effTau = 0.76;
    var dx = enInfo.svx * effTau;
    var dy = enInfo.svy * effTau;
    var dist = Math.hypot(dx, dy);
    PRED_POS.x = enInfo.x;
    PRED_POS.y = enInfo.y;
    if (dist < 0.4) return PRED_POS;
    var st = dist > 44 ? 3 : (dist > 22 ? 2 : 1);
    for (var s = 0; s < st; s++) {
      PRED_POS.x += dx / st;
      PRED_POS.y += dy / st;
      resolveTankWallsFast(PRED_POS, effR);
    }
    return PRED_POS;
  }

  function stepTankOneTick(startX, startY, startAng, move, turn, enemyInfos, C, outPose) {
    var dt = C.dt;
    var nextAng = normAngle(startAng + clamp(turn, -1, 1) * C.turnSpeed * dt);
    var m = clamp(move, -1, 1);
    var spd = m >= 0 ? (m * C.forwardSpeed) : (m * C.reverseSpeed);
    var vx = Math.cos(nextAng) * spd;
    var vy = Math.sin(nextAng) * spd;

    outPose.x = startX + vx * dt;
    outPose.y = startY + vy * dt;
    outPose.angle = nextAng;
    outPose.vx = vx;
    outPose.vy = vy;

    resolveTankWallsFast(outPose, C.tankWallEffRadius);

    var minDist = C.tankRadius * 2;
    for (var i = 0; i < enemyInfos.length; i++) {
      var en = enemyInfos[i];
      if (Math.abs(en.x - outPose.x) > 36 || Math.abs(en.y - outPose.y) > 36) continue;
      var ex = en.x + en.vx * dt;
      var ey = en.y + en.vy * dt;
      var dx = ex - outPose.x;
      var dy = ey - outPose.y;
      var d = Math.hypot(dx, dy);
      if (d < minDist && d > 1e-4) {
        var push = (minDist - d) * 0.5;
        outPose.x -= (dx / d) * push;
        outPose.y -= (dy / d) * push;
        resolveTankWallsFast(outPose, C.tankWallEffRadius);
      }
    }
  }

  function selectTacticalGoalCell(state, enemyInfos, cellBulletDanger) {
    var me = state.me;
    var cols = mem.cols, rows = mem.rows, cs = mem.cellSize;
    var N = rows * cols;
    var myIdx = me.row * cols + me.col;
    var centerIdx = (rows >> 1) * cols + (cols >> 1);
    var apspDist = mem.apspDist;
    var loopDist = mem.loopDist;
    var openDeg = mem.openDeg;
    var latestSafe = mem.latestSafeTime;
    var dzStart = state.dangerZone.startTime || 30;
    var tLim = state.timeLimit || 45;
    var numEnemies = enemyInfos.length;

    // In late sudden-death shrink (>= 38.2s), anchor strictly on the center cell so we never touch the laser!
    if (state.time >= tLim - 6.8) {
      mem.lastGoalIdx = centerIdx;
      return centerIdx;
    }

    var bestIdx = centerIdx;
    var bestScore = -1e12;
    var stepSeconds = cs / 122.0;

    for (var idx = 0; idx < N; idx++) {
      var r = (idx / cols) | 0;
      var c = idx % cols;
      var cx = (c + 0.5) * cs;
      var cy = (r + 0.5) * cs;
      var stepsFromMe = apspDist[myIdx * N + idx];
      var stepsToCenter = apspDist[idx * N + centerIdx];
      var score = 0;

      // 1. Exact Maze-Constrained Shrink Reachability Guard (eliminates wall-cutoff zone deaths!)
      var arrivalAtCell = state.time + stepsFromMe * stepSeconds;
      var slack = latestSafe[idx] - arrivalAtCell;
      if (slack < 2.8) {
        score -= 25000 + (2.8 - slack) * 8000;
      } else if (slack < 6.5) {
        score -= (6.5 - slack) * 140;
      }

      if (state.time >= dzStart - 4.0) {
        score -= stepsToCenter * (state.time >= dzStart ? 38 : 16);
      } else {
        score -= stepsToCenter * 2.0;
      }

      // 2. Topological safety (loop cells prevent corner-trapping)
      var ld = loopDist[idx];
      var deg = openDeg[idx];
      if (ld === 0) {
        score += 26 + deg * 5;
      } else {
        score -= ld * (numEnemies > 0 ? 52 : 22);
        if (deg <= 1) score -= 38;
      }

      // 3. Active bullet flood avoidance
      score -= cellBulletDanger[idx] * 58;

      // 4. Dynamic combat engagement band (tightens in endgame to secure +5 pt Win before shrink climax)
      if (numEnemies > 0) {
        var minEnSteps = 999;
        var minEnPx = 1e9;
        var losEnemies = 0;

        for (var ei = 0; ei < numEnemies; ei++) {
          var en = enemyInfos[ei];
          var dSteps = apspDist[idx * N + en.cellIdx];
          if (dSteps < minEnSteps) minEnSteps = dSteps;
          var dPx = Math.hypot(cx - en.x, cy - en.y);
          if (dPx < minEnPx) minEnPx = dPx;
          if (dPx < 390 && hasDirectLOS(cx, cy, en.x, en.y)) {
            losEnemies++;
          }
        }

        if (losEnemies >= 2) {
          score -= (losEnemies - 1) * (numEnemies >= 4 ? 120 : 75);
        } else if (losEnemies === 1 && numEnemies >= 5 && me.ammoAvailable <= 2) {
          score -= 42;
        }

        var idealSteps = numEnemies >= 5 ? 2.2 : (numEnemies >= 3 ? 1.6 : 1.1);
        if (state.time > 18) idealSteps = Math.max(1.0, idealSteps - (state.time - 18) * 0.08);

        if (minEnSteps === 0) {
          score -= (state.time >= dzStart + 5 && numEnemies <= 2) ? 20 : (numEnemies >= 3 ? 125 : 55);
        } else {
          score -= Math.abs(minEnSteps - idealSteps) * (numEnemies <= 2 ? 32 : 18);
        }

        // Flanking pocket 1-2 walls away = ideal +2 pt ricochet sniping post
        if ((minEnSteps === 2 || minEnSteps === 1) && losEnemies === 0) {
          score += 24;
        }
        if (minEnPx < 78) score -= (78 - minEnPx) * 1.7;
      }

      score -= stepsFromMe * 6.2;
      if (idx === mem.lastGoalIdx) score += 12;

      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    }

    mem.lastGoalIdx = bestIdx;
    return bestIdx;
  }

  function computeNavTarget(x, y, r, c, goalIdx, state) {
    var cols = mem.cols, cs = mem.cellSize;
    var N = mem.rows * cols;
    var curIdx = r * cols + c;
    var tLim = state.timeLimit || 45;

    if (curIdx === goalIdx) {
      // In final shrink seconds inside center cell, hug exact map center (width/2, height/2)!
      if (state.time >= tLim - 8.5) {
        return { x: mem.width * 0.5, y: mem.height * 0.5, distCells: 0 };
      }
      return { x: (c + 0.5) * cs, y: (r + 0.5) * cs, distCells: 0 };
    }

    var nextIdx = mem.apspNext[curIdx * N + goalIdx];
    if (nextIdx < 0) nextIdx = curIdx;
    var nr = (nextIdx / cols) | 0;
    var nc = nextIdx % cols;

    var next2Idx = mem.apspNext[nextIdx * N + goalIdx];
    if (next2Idx >= 0 && next2Idx !== nextIdx) {
      var n2r = (next2Idx / cols) | 0;
      var n2c = next2Idx % cols;
      if ((n2r - nr === nr - r) && (n2c - nc === nc - c)) {
        return {
          x: (n2c + 0.5) * cs,
          y: (n2r + 0.5) * cs,
          distCells: mem.apspDist[curIdx * N + goalIdx]
        };
      }
    }

    return {
      x: (c + 0.5) * cs * 0.24 + (nc + 0.5) * cs * 0.76,
      y: (r + 0.5) * cs * 0.24 + (nr + 0.5) * cs * 0.76,
      distCells: mem.apspDist[curIdx * N + goalIdx]
    };
  }

  function computeFirstStepAction(mode, param1, param2, meAngle, turnStep) {
    if (mode === 0) {
      return { move: param1, turn: param2 };
    }
    var driveAngle0 = param2 >= 0 ? param1 : normAngle(param1 + Math.PI);
    var diff0 = normAngle(driveAngle0 - meAngle);
    var turn0 = clamp(diff0 / turnStep, -1, 1);
    var move0 = Math.abs(diff0) < 1.05 ? param2 : (param2 * 0.35);
    return { move: move0, turn: turn0 };
  }

  function evaluateManeuver(
    mode, param1, param2, move0, turn0,
    state, nearBulletSegs, virtualRays, enemyInfos,
    goalIdx, navTarget, cellBulletDanger, stepsCount
  ) {
    var me = state.me;
    var C = state.constants;
    var dt = C.dt;
    var cols = mem.cols, cs = mem.cellSize;
    var N = mem.rows * cols;
    var dzStart = state.dangerZone.startTime || 30;
    var tLim = state.timeLimit || 45;
    var hitR = C.bulletTankHitRadius;

    stepTankOneTick(me.x, me.y, me.angle, move0, turn0, enemyInfos, C, ROLL_POS);

    var firstHitTime = 999;
    var minClearance = 999;

    if (state.dangerZone.active) {
      var dz0 = state.dangerZone;
      var m0 = Math.min(
        ROLL_POS.x - dz0.minX, dz0.maxX - ROLL_POS.x,
        ROLL_POS.y - dz0.minY, dz0.maxY - ROLL_POS.y
      );
      if (m0 <= 1.2) {
        firstHitTime = dt;
      }
    }

    for (var bi = 0; bi < nearBulletSegs.length; bi++) {
      var seg = nearBulletSegs[bi];
      if (seg.t0 > dt || seg.t1 < 0) continue;
      if (seg.isMine && (seg.baseAge + dt < C.selfImmunityTime) && seg.bounces === 0) continue;

      var tA = seg.t0 > 0 ? seg.t0 : 0;
      var tB = seg.t1 < dt ? seg.t1 : dt;
      var bx0 = seg.x0 + seg.vx * (tA - seg.t0);
      var by0 = seg.y0 + seg.vy * (tA - seg.t0);
      var bx1 = seg.x0 + seg.vx * (tB - seg.t0);
      var by1 = seg.y0 + seg.vy * (tB - seg.t0);
      var d2 = pointSegDistSq(bx0, by0, bx1, by1, ROLL_POS.x, ROLL_POS.y);
      var d = Math.sqrt(d2) - hitR;
      if (d < minClearance) minClearance = d;
      if (d <= 0.45 && dt < firstHitTime) firstHitTime = dt;
    }

    var subDt = 3 * dt;
    var curX = ROLL_POS.x, curY = ROLL_POS.y, curAng = ROLL_POS.angle;
    var curTau = dt;
    var minZoneMargin = 999;

    for (var s = 1; s <= stepsCount; s++) {
      var nextTau = curTau + subDt;
      var mv, tr;
      if (mode === 0) {
        mv = param1;
        tr = s <= 4 ? param2 : (param2 * 0.35);
      } else {
        var driveAng = param2 >= 0 ? param1 : normAngle(param1 + Math.PI);
        var aErr = normAngle(driveAng - curAng);
        tr = clamp(aErr / (C.turnSpeed * subDt), -1, 1);
        mv = Math.abs(aErr) < 0.95 ? param2 : (param2 * 0.4);
      }

      var nextAng = normAngle(curAng + tr * C.turnSpeed * subDt);
      var spd = mv >= 0 ? (mv * C.forwardSpeed) : (mv * C.reverseSpeed);
      var pvx = Math.cos(nextAng) * spd;
      var pvy = Math.sin(nextAng) * spd;
      ROLL_TMP.x = curX + pvx * subDt;
      ROLL_TMP.y = curY + pvy * subDt;
      resolveTankWallsFast(ROLL_TMP, C.tankWallEffRadius);

      var effVx = (ROLL_TMP.x - curX) / subDt;
      var effVy = (ROLL_TMP.y - curY) / subDt;

      var tWorld = state.time + nextTau;
      if (tWorld >= dzStart) {
        var dzS = getDangerBoundsAt(tWorld, dzStart, tLim);
        var zm = Math.min(
          ROLL_TMP.x - dzS.minX, dzS.maxX - ROLL_TMP.x,
          ROLL_TMP.y - dzS.minY, dzS.maxY - ROLL_TMP.y
        );
        if (zm < minZoneMargin) minZoneMargin = zm;
        if (zm <= 3.0 && nextTau < firstHitTime) {
          firstHitTime = nextTau;
        }
      }

      var safetyPad = Math.min(2.6, nextTau * 2.1);
      for (var bj = 0; bj < nearBulletSegs.length; bj++) {
        var bSeg = nearBulletSegs[bj];
        if (bSeg.t0 > nextTau || bSeg.t1 < curTau) continue;
        if (bSeg.isMine && (bSeg.baseAge + nextTau < C.selfImmunityTime) && bSeg.bounces === 0) continue;

        var md2 = movingTankBulletDistSq(curX, curY, effVx, effVy, curTau, nextTau, bSeg);
        var clr = Math.sqrt(md2) - hitR;
        if (clr < minClearance) minClearance = clr;
        if (clr <= safetyPad && nextTau < firstHitTime) {
          firstHitTime = nextTau;
        }
      }

      curX = ROLL_TMP.x;
      curY = ROLL_TMP.y;
      curAng = nextAng;
      curTau = nextTau;
    }

    var virtualPen = 0;
    var midX = (ROLL_POS.x + curX) * 0.5;
    var midY = (ROLL_POS.y + curY) * 0.5;
    for (var vi = 0; vi < virtualRays.length; vi++) {
      var vr = virtualRays[vi];
      var vd2 = pointSegDistSq(vr.x0, vr.y0, vr.x1, vr.y1, curX, curY);
      var vdMid2 = pointSegDistSq(vr.x0, vr.y0, vr.x1, vr.y1, midX, midY);
      var minVd2 = vd2 < vdMid2 ? vd2 : vdMid2;
      if (minVd2 < 34 * 34) {
        virtualPen += (34 - Math.sqrt(minVd2)) * vr.weight;
      }
    }

    var endC = clamp(Math.floor(curX / cs), 0, cols - 1);
    var endR = clamp(Math.floor(curY / cs), 0, mem.rows - 1);
    var endIdx = endR * cols + endC;
    var endStepsToGoal = mem.apspDist[endIdx * N + goalIdx];
    var distToWaypoint = Math.hypot(curX - navTarget.x, curY - navTarget.y);

    var score = 0;
    if (firstHitTime < 999) {
      score = -1e7 + firstHitTime * 50000 + minClearance * 400;
    } else {
      if (minClearance < 26) {
        score -= (26 - minClearance) * (26 - minClearance) * 6.8;
      } else if (minClearance < 52) {
        score -= (52 - minClearance) * 0.9;
      }

      // Maze-constrained shrink deadline at rollout endpoint!
      var endSlack = mem.latestSafeTime[endIdx] - (state.time + curTau);
      if (endSlack < 2.2) {
        score -= 9000 + (2.2 - endSlack) * 4000;
      } else if (endSlack < 5.0) {
        score -= (5.0 - endSlack) * 85;
      }

      if (minZoneMargin < 54) {
        score -= (54 - minZoneMargin) * 24;
      }

      score -= virtualPen;
      score -= endStepsToGoal * 44;
      score -= distToWaypoint * 0.40;

      var cellLocalX = curX - endC * cs;
      var cellLocalY = curY - endR * cs;
      var wallMask = mem.openMask[endIdx];
      if (!(wallMask & 8) && cellLocalX < 23) score -= (23 - cellLocalX) * 1.4;
      if (!(wallMask & 2) && cellLocalX > cs - 23) score -= (cellLocalX - (cs - 23)) * 1.4;
      if (!(wallMask & 1) && cellLocalY < 23) score -= (23 - cellLocalY) * 1.4;
      if (!(wallMask & 4) && cellLocalY > cs - 23) score -= (cellLocalY - (cs - 23)) * 1.4;

      score -= mem.loopDist[endIdx] * (enemyInfos.length > 0 ? 18 : 8);
      score -= cellBulletDanger[endIdx] * 18;

      if (move0 < -0.1 && navTarget.distCells >= 3 && minClearance > 36) {
        score -= 14;
      }

      score -= Math.abs(move0 - mem.lastMove) * 2.2;
      score -= Math.abs(turn0 - mem.lastTurn) * 1.4;
    }

    return {
      move: move0,
      turn: turn0,
      nextX: ROLL_POS.x,
      nextY: ROLL_POS.y,
      nextAngle: ROLL_POS.angle,
      endX: curX,
      endY: curY,
      safe: firstHitTime >= 999,
      firstHitTime: firstHitTime,
      minClearance: minClearance,
      score: score
    };
  }

  // Ironclad anti-self-kill + corridor-hygiene check (zero self-kills even in 10-clone bullet hell!)
  function isShotSelfSafe(segs, segCount, myStartX, myStartY, myEndX, myEndY, myCellIdx, C, earliestEnemyHitT) {
    var openDeg = mem.openDeg[myCellIdx];
    var inDeadEnd = mem.loopDist[myCellIdx] > 0 || openDeg <= 1;

    if (segCount >= 2) {
      var s0 = segs[0];
      var s1 = segs[1];
      var firstWallDist = (s0.t1 - s0.t0) * C.bulletSpeed;
      if (firstWallDist < 38) {
        var dot = (s0.vx * s1.vx + s0.vy * s1.vy) / (C.bulletSpeed * C.bulletSpeed);
        if (dot < -0.50) return false;
      }
    }

    var moveVx = (myEndX - myStartX) / 0.60;
    var moveVy = (myEndY - myStartY) / 0.60;
    var myMidX = (myStartX + myEndX) * 0.5;
    var myMidY = (myStartY + myEndY) * 0.5;

    for (var i = 0; i < segCount; i++) {
      var seg = segs[i];
      if (seg.bounces === 0 && seg.t1 <= C.selfImmunityTime) continue;

      if (seg.t0 < 0.65) {
        var d2Early = movingTankBulletDistSq(
          myStartX, myStartY, moveVx, moveVy,
          0, 0.65, seg
        );
        if (d2Early < 33.0 * 33.0) return false;
        var d2Start = pointSegDistSq(seg.x0, seg.y0, seg.x1, seg.y1, myStartX, myStartY);
        if (d2Start < 31.0 * 31.0) return false;
      }

      if (seg.t1 > 0.55 && seg.t0 < 1.65) {
        var reqMid = (seg.t0 > earliestEnemyHitT + 0.22 && !inDeadEnd) ? 26.5 : 31.5;
        var reqMid2 = reqMid * reqMid;
        if (pointSegDistSq(seg.x0, seg.y0, seg.x1, seg.y1, myEndX, myEndY) < reqMid2) return false;
        if (pointSegDistSq(seg.x0, seg.y0, seg.x1, seg.y1, myMidX, myMidY) < reqMid2) return false;
        if (pointSegDistSq(seg.x0, seg.y0, seg.x1, seg.y1, myStartX, myStartY) < 27.0 * 27.0) return false;
      }

      if (seg.t1 > 1.65 && seg.t0 < 2.65) {
        var reqLate = inDeadEnd ? 28.0 : 22.0;
        if (pointSegDistSq(seg.x0, seg.y0, seg.x1, seg.y1, myEndX, myEndY) < reqLate * reqLate) return false;
      }
    }

    return true;
  }

  // Evaluate traced shot against BOTH inertial enemy position AND forced-dodge checkmate position!
  function evaluateTracedShot(
    angle, segs, segCount,
    myStartX, myStartY, myEndX, myEndY, myCellIdx,
    me, enemyInfos, myActiveBulletSegs, C, harvestPolish
  ) {
    var bestHitT = 999;
    var bestEnemy = null;
    var bestBounces = 0;
    var bestDist = 999;
    var bestCorridorAlign = false;
    var bestIsDodgeTrap = false;

    for (var si = 0; si < segCount; si++) {
      var seg = segs[si];
      if (seg.t0 >= bestHitT) break;

      var segLenX = seg.x1 - seg.x0;
      var segLenY = seg.y1 - seg.y0;
      var segLen2 = segLenX * segLenX + segLenY * segLenY + 1e-9;
      var segDur = seg.t1 - seg.t0;
      if (segDur <= 1e-6) continue;

      for (var ei = 0; ei < enemyInfos.length; ei++) {
        var en = enemyInfos[ei];
        var pad = 45 + seg.t1 * 80;
        var minSX = (seg.x0 < seg.x1 ? seg.x0 : seg.x1) - pad;
        var maxSX = (seg.x0 > seg.x1 ? seg.x0 : seg.x1) + pad;
        if (en.x < minSX || en.x > maxSX) continue;
        var minSY = (seg.y0 < seg.y1 ? seg.y0 : seg.y1) - pad;
        var maxSY = (seg.y0 > seg.y1 ? seg.y0 : seg.y1) + pad;
        if (en.y < minSY || en.y > maxSY) continue;

        var approxU = clamp(((en.x - seg.x0) * segLenX + (en.y - seg.y0) * segLenY) / segLen2, 0, 1);
        var estT = seg.t0 + segDur * approxU;
        if (estT >= bestHitT) continue;

        var aligned = (en.inHCorridor && Math.abs(seg.vx) > 2.1 * Math.abs(seg.vy)) ||
                      (en.inVCorridor && Math.abs(seg.vy) > 2.1 * Math.abs(seg.vx));

        var maxHitDist = estT <= 0.42 ? 17.2 : (estT <= 1.20 ? (aligned ? 17.8 : 15.8) : (aligned ? 17.0 : 14.4));
        var maxHitDist2 = maxHitDist * maxHitDist;

        var pred = predictEnemyPos(en, estT, C.tankWallEffRadius);
        var uPr = clamp(((pred.x - seg.x0) * segLenX + (pred.y - seg.y0) * segLenY) / segLen2, 0, 1);
        var exPr = pred.x - (seg.x0 + segLenX * uPr);
        var eyPr = pred.y - (seg.y0 + segLenY * uPr);
        var d2Pred = exPr * exPr + eyPr * eyPr;
        if (harvestPolish && d2Pred > 12.0 && d2Pred < 56.0 * 56.0 && uPr > 0.02 && uPr < 0.98) {
          var sErr = (exPr * (-seg.vy) + eyPr * seg.vx) / C.bulletSpeed;
          var pLen = Math.max(65.0, (seg.t0 + segDur * uPr) * C.bulletSpeed);
          var chir = (seg.bounces & 1) ? -1.0 : 1.0;
          addPolishedAngle(angle + chir * (sErr / pLen), (seg.bounces >= 2 ? 220 : 120) / (0.25 + estT));
        }
        var matched = false;
        var hitDist = 999;
        var targetX = pred.x, targetY = pred.y;
        var isTrap = false;

        if (d2Pred <= maxHitDist2) {
          matched = true;
          hitDist = Math.sqrt(d2Pred);
        } else if (en.threatened && estT <= 1.35) {
          var uDg = clamp(((en.dodgeX - seg.x0) * segLenX + (en.dodgeY - seg.y0) * segLenY) / segLen2, 0, 1);
          var exDg = en.dodgeX - (seg.x0 + segLenX * uDg);
          var eyDg = en.dodgeY - (seg.y0 + segLenY * uDg);
          var d2Dodge = exDg * exDg + eyDg * eyDg;
          if (d2Dodge <= 16.5 * 16.5) {
            matched = true;
            hitDist = Math.sqrt(d2Dodge);
            targetX = en.dodgeX;
            targetY = en.dodgeY;
            isTrap = true;
          } else if (harvestPolish && d2Dodge < 46.0 * 46.0 && uDg > 0.02 && uDg < 0.98) {
            var sErrDg = (exDg * (-seg.vy) + eyDg * seg.vx) / C.bulletSpeed;
            var pLenDg = Math.max(65.0, (seg.t0 + segDur * uDg) * C.bulletSpeed);
            var chirDg = (seg.bounces & 1) ? -1.0 : 1.0;
            addPolishedAngle(angle + chirDg * (sErrDg / pLenDg), 190 / (0.25 + estT));
          }
        }

        if (matched) {
          var uRef = clamp(((targetX - seg.x0) * segLenX + (targetY - seg.y0) * segLenY) / segLen2, 0, 1);
          var exactT = seg.t0 + segDur * uRef;
          if (exactT < bestHitT) {
            bestHitT = exactT;
            bestEnemy = en;
            bestBounces = seg.bounces;
            bestDist = hitDist;
            bestCorridorAlign = aligned;
            bestIsDodgeTrap = isTrap;
          }
        }
      }
    }

    if (!bestEnemy) return null;

    if (me.ammoAvailable === 1 && bestHitT > 0.60) return null;
    if (me.ammoAvailable === 2 && bestHitT > 1.08) return null;
    if (me.ammoAvailable === 3 && bestHitT > 1.65 && bestBounces < 2) return null;

    if (!isShotSelfSafe(segs, segCount, myStartX, myStartY, myEndX, myEndY, myCellIdx, C, bestHitT)) {
      return null;
    }

    var directThreat = bestEnemy.distToMe < 270 && hasDirectLOS(myStartX, myStartY, bestEnemy.x, bestEnemy.y);
    var basePts = bestBounces >= 2 ? (directThreat ? 1.55 : 2.30) : 1.05;

    var centerQuality = 1.0 - (bestDist / 19.0) * 0.40;
    var timeFactor = 1.0 / (1.0 + bestHitT * (bestCorridorAlign ? 0.80 : 1.22));
    var angDiff = Math.abs(normAngle(angle - me.angle));
    var turnFactor = 1.0 / (1.0 + angDiff * 0.72);

    var disarmMult = bestEnemy.activeBullets >= C.maxBullets ? 1.14 : (bestEnemy.activeBullets >= C.maxBullets - 1 ? 1.06 : 1.0);
    var score = basePts * 100 * centerQuality * timeFactor * turnFactor * disarmMult;
    if (bestCorridorAlign) score *= 1.20;
    if (bestIsDodgeTrap) score *= 1.28; // Guaranteed corridor V-seal checkmate!
    if (directThreat && bestBounces === 0 && bestHitT < 0.55) score += 48;

    var checkX = bestIsDodgeTrap ? bestEnemy.dodgeX : predictEnemyPos(bestEnemy, bestHitT, C.tankWallEffRadius).x;
    var checkY = bestIsDodgeTrap ? bestEnemy.dodgeY : PRED_POS.y;

    for (var fi = 0; fi < myActiveBulletSegs.length; fi++) {
      var fSeg = myActiveBulletSegs[fi];
      if (Math.abs(fSeg.t0 - bestHitT) > 0.55 && Math.abs(fSeg.t1 - bestHitT) > 0.55) continue;
      var fd = Math.sqrt(pointSegDistSq(fSeg.x0, fSeg.y0, fSeg.x1, fSeg.y1, checkX, checkY));
      if (fd < 11.5 && Math.abs(fSeg.t0 - bestHitT) < 0.30) {
        score *= 0.18;
      } else if (fd >= 13.0 && fd <= 44.0) {
        score *= 1.28;
      }
    }

    if (mem.aimLock && mem.aimLock.targetId === bestEnemy.id && Math.abs(normAngle(angle - mem.aimLock.angle)) < 0.24) {
      score *= 1.15;
    }

    return {
      angle: angle,
      targetId: bestEnemy.id,
      hitTime: bestHitT,
      bounces: bestBounces,
      missDist: bestDist,
      score: score
    };
  }

  function collectCandidateAngles(state, ox, oy, enemyInfos) {
    var me = state.me;
    var C = state.constants;
    var cs = mem.cellSize;
    var R = C.bulletWallEffRadius;
    var dThetaMax = C.turnSpeed * C.dt;

    var binUsed = new Uint8Array(256);
    var angles = [];

    function pushAngle(a, forceExact) {
      var na = normAngle(a);
      if (forceExact || Math.abs(normAngle(na - me.angle)) <= dThetaMax * 1.25) {
        angles.push(na);
        return;
      }
      var bin = ((na + Math.PI) / TWO_PI * 256) | 0;
      if (bin < 0) bin = 0;
      if (bin > 255) bin = 255;
      if (!binUsed[bin]) {
        binUsed[bin] = 1;
        angles.push(na);
      }
    }

    // 1. Sub-tick Vernier sweep across exact reachable firing arc this tick
    for (var vi = -3; vi <= 3; vi++) {
      pushAngle(me.angle + (vi / 3) * dThetaMax, true);
    }

    // 2. Dense 9-ray mini-fan around active ricochet lock (prevents losing lock on moving targets!)
    if (mem.aimLock && state.tick <= mem.aimLock.expireTick) {
      var la = mem.aimLock.angle;
      for (var li = -4; li <= 4; li++) {
        pushAngle(la + li * 0.013, true);
      }
    }

    var sortedEn = enemyInfos.slice().sort(function (a, b) {
      return a.bfsToMe - b.bfsToMe || a.distToMe - b.distToMe;
    });

    var maxMirrorTargets = sortedEn.length < 4 ? sortedEn.length : 4;
    for (var ei = 0; ei < sortedEn.length; ei++) {
      var en = sortedEn[ei];
      if (en.distToMe < 760) {
        var directAng = Math.atan2(en.y - oy, en.x - ox);
        pushAngle(directAng, true);

        var tEst1 = en.distToMe / C.bulletSpeed;
        var p1 = predictEnemyPos(en, tEst1, C.tankWallEffRadius);
        var p1x = p1.x, p1y = p1.y;
        var tEst2 = Math.hypot(p1x - ox, p1y - oy) / C.bulletSpeed;
        var p2 = predictEnemyPos(en, tEst2, C.tankWallEffRadius);
        var leadAng = Math.atan2(p2.y - oy, p2.x - ox);
        pushAngle(leadAng, true);
        pushAngle(leadAng - 0.045, false);
        pushAngle(leadAng + 0.045, false);

        if (en.threatened) {
          pushAngle(Math.atan2(en.dodgeY - oy, en.dodgeX - ox), true);
        }
      }

      if (ei < maxMirrorTargets && en.bfsToMe <= 6) {
        var predM = predictEnemyPos(en, Math.min(0.65, en.distToMe / C.bulletSpeed * 1.15), C.tankWallEffRadius);
        var tx = predM.x, ty = predM.y;

        var rMin = Math.max(0, Math.min(me.row, en.row));
        var rMax = Math.min(mem.rows, Math.max(me.row, en.row) + 1);
        var hPlanes = [];
        for (var hr = rMin; hr <= rMax; hr++) {
          var yLine = hr * cs;
          var planeH = oy < yLine ? (yLine - R) : (yLine + R);
          hPlanes.push(planeH);
          pushAngle(Math.atan2(2 * planeH - ty - oy, tx - ox), false);
          if (en.threatened) {
            pushAngle(Math.atan2(2 * planeH - en.dodgeY - oy, en.dodgeX - ox), false);
          }
        }

        var cMin = Math.max(0, Math.min(me.col, en.col));
        var cMax = Math.min(mem.cols, Math.max(me.col, en.col) + 1);
        var vPlanes = [];
        for (var vc = cMin; vc <= cMax; vc++) {
          var xLine = vc * cs;
          var planeV = ox < xLine ? (xLine - R) : (xLine + R);
          vPlanes.push(planeV);
          pushAngle(Math.atan2(ty - oy, 2 * planeV - tx - ox), false);
          if (en.threatened) {
            pushAngle(Math.atan2(en.dodgeY - oy, 2 * planeV - en.dodgeX - ox), false);
          }
        }

        for (var hpi = 0; hpi < hPlanes.length && hpi < 4; hpi++) {
          var py2 = 2 * hPlanes[hpi] - ty;
          for (var vpi = 0; vpi < vPlanes.length && vpi < 4; vpi++) {
            var px2 = 2 * vPlanes[vpi] - tx;
            pushAngle(Math.atan2(py2 - oy, px2 - ox), false);
          }
        }

        var myTopPlane = me.row * cs + R;
        var myBotPlane = (me.row + 1) * cs - R;
        pushAngle(Math.atan2(2 * myTopPlane - (2 * myBotPlane - ty) - oy, tx - ox), false);
        pushAngle(Math.atan2(2 * myBotPlane - (2 * myTopPlane - ty) - oy, tx - ox), false);

        var myLeftPlane = me.col * cs + R;
        var myRightPlane = (me.col + 1) * cs - R;
        pushAngle(Math.atan2(ty - oy, 2 * myLeftPlane - (2 * myRightPlane - tx) - ox), false);
        pushAngle(Math.atan2(ty - oy, 2 * myRightPlane - (2 * myLeftPlane - tx) - ox), false);
      }
    }

    var fanCount = enemyInfos.length <= 2 ? 60 : 45;
    var phase = (state.tick % 3) * (TWO_PI / (fanCount * 3));
    for (var fi = 0; fi < fanCount; fi++) {
      pushAngle(-Math.PI + phase + (fi * TWO_PI) / fanCount, false);
    }

    return angles;
  }

  function verifyExactTriggerShot(move, turn, state, enemyInfos, myActiveBulletSegs, endX, endY) {
    var me = state.me;
    var C = state.constants;
    var pose = { x: 0, y: 0, angle: 0, vx: 0, vy: 0 };
    stepTankOneTick(me.x, me.y, me.angle, move, turn, enemyInfos, C, pose);

    var myCellIdx = clamp(Math.floor(pose.y / mem.cellSize), 0, mem.rows - 1) * mem.cols +
                    clamp(Math.floor(pose.x / mem.cellSize), 0, mem.cols - 1);
    var maxHoriz = me.ammoAvailable >= 4 ? 2.55 : (me.ammoAvailable === 3 ? 1.85 : (me.ammoAvailable === 2 ? 1.15 : 0.62));
    var maxBnc = enemyInfos.length <= 2 ? 7 : 5;

    var tr = traceCandidateShot(pose.x, pose.y, pose.angle, maxHoriz, maxBnc, C, VERIFY_SEGS);
    if (tr.muzzleBounced || tr.count === 0) return null;

    var ev = evaluateTracedShot(
      pose.angle, VERIFY_SEGS, tr.count,
      pose.x, pose.y, endX, endY, myCellIdx,
      me, enemyInfos, myActiveBulletSegs, C, false
    );
    if (!ev) return null;

    if (ev.bounces >= 1) {
      for (var sign = -1; sign <= 1; sign += 2) {
        var jitterTr = traceCandidateShot(pose.x, pose.y, pose.angle + sign * 0.012, 1.35, 4, C, JITTER_SEGS);
        if (jitterTr.muzzleBounced) return null;
        if (!isShotSelfSafe(JITTER_SEGS, jitterTr.count, pose.x, pose.y, endX, endY, myCellIdx, C, ev.hitTime)) {
          return null;
        }
      }
    }

    return ev;
  }

  function decideCore(state) {
    var me = state.me;
    var C = state.constants;
    var dt = C.dt;
    var cols = mem.cols, rows = mem.rows, cs = mem.cellSize;
    var N = rows * cols;
    var turnStep = C.turnSpeed * dt;

    // 1. Simulate ALL active bullets into zero-GC pool FIRST (so enemy dodge prediction sees them!)
    var bulletHorizon = state.enemies.length === 0 ? 3.2 : 2.35;
    var poolCount = 0;
    for (var bi = 0; bi < state.bullets.length; bi++) {
      poolCount = simulateActiveBulletIntoPool(
        state.bullets[bi], bulletHorizon, C.bulletSpeed, C.bulletWallEffRadius, poolCount
      );
    }

    var nearBulletSegs = [];
    var myActiveBulletSegs = [];
    var cellBulletDanger = new Float32Array(N);
    var reachRadius2 = Math.pow(C.forwardSpeed * 1.35 + C.bulletTankHitRadius + 45, 2);

    for (var pi = 0; pi < poolCount; pi++) {
      var seg = BULLET_POOL[pi];
      if (seg.isMine) myActiveBulletSegs.push(seg);

      var wgt = 1.0 / (0.30 + seg.t0);
      var midX = (seg.x0 + seg.x1) * 0.5;
      var midY = (seg.y0 + seg.y1) * 0.5;
      var mc = clamp(Math.floor(midX / cs), 0, cols - 1);
      var mr = clamp(Math.floor(midY / cs), 0, rows - 1);
      cellBulletDanger[mr * cols + mc] += wgt;
      var ec = clamp(Math.floor(seg.x1 / cs), 0, cols - 1);
      var er = clamp(Math.floor(seg.y1 / cs), 0, rows - 1);
      cellBulletDanger[er * cols + ec] += wgt * 0.6;

      if (seg.t0 <= 1.55) {
        if (pointSegDistSq(seg.x0, seg.y0, seg.x1, seg.y1, me.x, me.y) <= reachRadius2) {
          nearBulletSegs.push(seg);
        }
      }
    }

    // 2. Update enemy intel (including predictive forced-dodge positions!)
    var enemyInfos = updateEnemyIntel(state, poolCount);

    // 3. Virtual muzzle threat rays for nearby cocked enemies
    var virtualRays = [];
    for (var ei = 0; ei < enemyInfos.length; ei++) {
      var en = enemyInfos[ei];
      if (!en.canShootSoon || en.distToMe > 360) continue;
      var trEn = traceCandidateShot(en.x, en.y, en.angle, 0.90, 1, C, SHOT_SEGS);
      for (var vs = 0; vs < trEn.count; vs++) {
        var es = SHOT_SEGS[vs];
        virtualRays.push({
          x0: es.x0, y0: es.y0, x1: es.x1, y1: es.y1,
          weight: vs === 0 ? 1.25 : 0.65
        });
      }
      if (en.distToMe < 300 && hasDirectLOS(en.x, en.y, me.x, me.y)) {
        var aimDiff = Math.abs(normAngle(Math.atan2(me.y - en.y, me.x - en.x) - en.angle));
        if (aimDiff < 0.75) {
          virtualRays.push({
            x0: en.x, y0: en.y, x1: me.x, y1: me.y,
            weight: (0.85 - aimDiff * 0.8)
          });
        }
      }
    }

    // 4. Macro tactical anchor & smooth doorway waypoint
    var goalIdx = selectTacticalGoalCell(state, enemyInfos, cellBulletDanger);
    var navTarget = computeNavTarget(me.x, me.y, me.row, me.col, goalIdx, state);
    var navAng = Math.atan2(navTarget.y - me.y, navTarget.x - me.x);

    // 5. Deduplicated Kinematic Rollout Search
    var stepsCount = enemyInfos.length === 0 ? 22 : 16;
    var candidates = [];

    function addManeuverCandidate(mode, p1, p2, forceKeep) {
      var act0 = computeFirstStepAction(mode, p1, p2, me.angle, turnStep);
      if (!forceKeep) {
        for (var ci = 0; ci < candidates.length; ci++) {
          var ex = candidates[ci];
          if (Math.abs(ex.move - act0.move) < 0.08 && Math.abs(ex.turn - act0.turn) < 0.08) {
            return ex;
          }
        }
      }
      var res = evaluateManeuver(
        mode, p1, p2, act0.move, act0.turn,
        state, nearBulletSegs, virtualRays, enemyInfos,
        goalIdx, navTarget, cellBulletDanger, stepsCount
      );
      candidates.push(res);
      return res;
    }

    var standManeuver = addManeuverCandidate(0, 0, 0, true);
    addManeuverCandidate(1, navAng, 1.0, false);
    addManeuverCandidate(1, navAng, -1.0, false);

    for (var dir = 0; dir < 8; dir++) {
      var wAng = -Math.PI + dir * (Math.PI * 0.25);
      var fwdErr = Math.abs(normAngle(wAng - me.angle));
      var revErr = Math.abs(normAngle(wAng + Math.PI - me.angle));
      if (fwdErr <= revErr + 0.32) addManeuverCandidate(1, wAng, 1.0, false);
      if (revErr < fwdErr + 0.32) addManeuverCandidate(1, wAng, -1.0, false);
    }

    var prims = [[1, 0], [-1, 0], [1, -1], [1, 1], [-1, -1], [-1, 1]];
    for (var pri = 0; pri < prims.length; pri++) {
      addManeuverCandidate(0, prims[pri][0], prims[pri][1], false);
    }

    var closestBulletDist2 = 95 * 95;
    var closestBulletAng = null;
    for (var nbi = 0; nbi < nearBulletSegs.length; nbi++) {
      var nb = nearBulletSegs[nbi];
      if (nb.t0 > 0.85) continue;
      var bd2 = pointSegDistSq(nb.x0, nb.y0, nb.x1, nb.y1, me.x, me.y);
      if (bd2 < closestBulletDist2) {
        closestBulletDist2 = bd2;
        closestBulletAng = Math.atan2(nb.vy, nb.vx);
      }
    }
    if (closestBulletAng !== null) {
      var perp1 = normAngle(closestBulletAng + HALF_PI);
      var perp2 = normAngle(closestBulletAng - HALF_PI);
      addManeuverCandidate(1, perp1, 1.0, false);
      addManeuverCandidate(1, perp1, -1.0, false);
      addManeuverCandidate(1, perp2, 1.0, false);
      addManeuverCandidate(1, perp2, -1.0, false);
    }

    var bestManeuver = candidates[0];
    for (var bci = 1; bci < candidates.length; bci++) {
      if (candidates[bci].score > bestManeuver.score) {
        bestManeuver = candidates[bci];
      }
    }

    // VICTORY COUNTDOWN: Zero enemies alive -> NEVER fire! Pure survival + shrink centering.
    if (enemyInfos.length === 0) {
      mem.aimLock = null;
      return {
        move: bestManeuver.move,
        turn: bestManeuver.turn,
        fire: false
      };
    }

    var chosenMove = bestManeuver.move;
    var chosenTurn = bestManeuver.turn;
    var chosenEndX = bestManeuver.endX;
    var chosenEndY = bestManeuver.endY;
    var shouldFire = false;

    var readyToFireNow = me.ammoAvailable > 0 && me.fireCooldown <= dt + 1e-6;
    var readySoon = me.ammoAvailable > 0 && me.fireCooldown <= 0.16;
    var myCellIdx = me.row * cols + me.col;
    var centerCellIdx = (rows >> 1) * cols + (cols >> 1);
    var shrinkUrgent = (myCellIdx !== centerCellIdx && (mem.latestSafeTime[myCellIdx] - state.time) < 2.3) || (
      state.dangerZone.active && (
        me.x < state.dangerZone.minX + 24 || me.x > state.dangerZone.maxX - 24 ||
        me.y < state.dangerZone.minY + 24 || me.y > state.dangerZone.maxY - 24
      )
    );
    var underImmediateBulletStress = !standManeuver.safe || standManeuver.minClearance < 15.5;

    // 6. Offensive Multi-Bounce & Direct Precision Solver
    if (underImmediateBulletStress || shrinkUrgent) {
      // Under active dodge stress, only fire clean zero-bounce point-blank shots (never add bouncing shrapnel!)
      if (readyToFireNow && bestManeuver.safe) {
        var oppHit = verifyExactTriggerShot(
          chosenMove, chosenTurn, state, enemyInfos, myActiveBulletSegs, chosenEndX, chosenEndY
        );
        if (oppHit && oppHit.bounces === 0 && oppHit.hitTime < 0.50 && oppHit.score >= 30) {
          shouldFire = true;
        }
      }
    } else if (readySoon) {
      // Late-round surgical discipline: bullets live 6.5s, so stray misses fired after 37.5s linger past 45s
      // and block instant zero-bullet victory! Keep late shots crisp and high-percentage.
      var lateEndgame = state.time >= (state.timeLimit || 45) - 7.8;
      var maxHoriz = lateEndgame ? 0.72 : (me.ammoAvailable >= 4 ? 2.45 : (me.ammoAvailable === 3 ? 1.80 : (me.ammoAvailable === 2 ? 1.10 : 0.60)));
      var maxBnc = lateEndgame ? 2 : (enemyInfos.length <= 2 ? 7 : 5);

      var candAngles = collectCandidateAngles(state, bestManeuver.nextX, bestManeuver.nextY, enemyInfos);
      var bestShot = null;
      var bestVernierShot = null;

      polishCount = 0;
      for (var ai = 0; ai < candAngles.length; ai++) {
        var ang = candAngles[ai];
        var tr = traceCandidateShot(bestManeuver.nextX, bestManeuver.nextY, ang, maxHoriz, maxBnc, C, SHOT_SEGS);
        if (tr.muzzleBounced || tr.count === 0) continue;

        var shotEv = evaluateTracedShot(
          ang, SHOT_SEGS, tr.count,
          bestManeuver.nextX, bestManeuver.nextY, bestManeuver.endX, bestManeuver.endY, myCellIdx,
          me, enemyInfos, myActiveBulletSegs, C, me.ammoAvailable >= 3
        );
        if (!shotEv) continue;

        if (!bestShot || shotEv.score > bestShot.score) {
          bestShot = shotEv;
        }
        if (Math.abs(normAngle(ang - me.angle)) <= turnStep + 1e-5) {
          if (!bestVernierShot || shotEv.score > bestVernierShot.score) {
            bestVernierShot = shotEv;
          }
        }
      }

      for (var pai = 0; pai < polishCount; pai++) {
        var pAng = POLISH_ANG[pai];
        var pTr = traceCandidateShot(bestManeuver.nextX, bestManeuver.nextY, pAng, maxHoriz, maxBnc, C, SHOT_SEGS);
        if (pTr.muzzleBounced || pTr.count === 0) continue;
        var pEv = evaluateTracedShot(
          pAng, SHOT_SEGS, pTr.count,
          bestManeuver.nextX, bestManeuver.nextY, bestManeuver.endX, bestManeuver.endY, myCellIdx,
          me, enemyInfos, myActiveBulletSegs, C, false
        );
        if (!pEv) continue;
        if (!bestShot || pEv.score > bestShot.score) bestShot = pEv;
        if (Math.abs(normAngle(pAng - me.angle)) <= turnStep + 1e-5) {
          if (!bestVernierShot || pEv.score > bestVernierShot.score) bestVernierShot = pEv;
        }
      }
      var minTriggerScore = lateEndgame ? 40 : (me.ammoAvailable >= 5 ? 19 : (me.ammoAvailable >= 3 ? 27 : 42));

      // Subcase A: Vernier sub-tick trigger lock -> fire this tick!
      if (readyToFireNow && bestVernierShot && bestVernierShot.score >= minTriggerScore) {
        var baseTurn = clamp(normAngle(bestVernierShot.angle - me.angle) / turnStep, -1, 1);
        var isCloseDirect = bestVernierShot.bounces === 0 && bestVernierShot.hitTime < 0.48;
        var trialMoves = isCloseDirect ? [-0.80, chosenMove, 0.0] : [chosenMove, 0.0, -0.45];
        var trialTurns = [baseTurn, clamp(baseTurn - 0.07, -1, 1), clamp(baseTurn + 0.07, -1, 1)];
        var verifiedBest = null;
        var verifiedMove = chosenMove;
        var verifiedTurn = chosenTurn;

        for (var mi = 0; mi < trialMoves.length && !verifiedBest; mi++) {
          var tm = trialMoves[mi];
          for (var ti = 0; ti < trialTurns.length; ti++) {
            var tt = trialTurns[ti];
            var checkRoll = evaluateManeuver(
              0, tm, tt, tm, tt,
              state, nearBulletSegs, virtualRays, enemyInfos,
              goalIdx, navTarget, cellBulletDanger, 13
            );
            if (!checkRoll.safe || checkRoll.minClearance < 15.0) continue;
            if (checkRoll.score < bestManeuver.score - 68) continue;

            var vHit = verifyExactTriggerShot(
              tm, tt, state, enemyInfos, myActiveBulletSegs, checkRoll.endX, checkRoll.endY
            );
            if (vHit && vHit.score >= minTriggerScore * 0.9) {
              if (!verifiedBest || vHit.score > verifiedBest.score) {
                verifiedBest = vHit;
                verifiedMove = tm;
                verifiedTurn = tt;
              }
            }
          }
        }

        if (verifiedBest) {
          chosenMove = verifiedMove;
          chosenTurn = verifiedTurn;
          shouldFire = true;
          mem.aimLock = null;
        }
      }

      // Subcase B: Smooth multi-tick hull rotation with 3-tick lock persistence for around-the-corner snipes
      var activeLockShot = bestShot;
      if (!activeLockShot && mem.aimLock && state.tick <= mem.aimLock.graceTick) {
        activeLockShot = mem.aimLock;
      }

      if (!shouldFire && activeLockShot && activeLockShot.score >= minTriggerScore * 1.05) {
        var turnErr = normAngle(activeLockShot.angle - me.angle);
        var maxSetupArc = activeLockShot.bounces >= 2 ? 1.55 : 1.80;

        if (Math.abs(turnErr) <= maxSetupArc) {
          var aimTurn = clamp(turnErr / turnStep, -1, 1);
          var holdMove = activeLockShot.bounces >= 1 ? 0.0 : clamp(chosenMove * 0.35, -0.4, 0.4);
          var aimRoll = evaluateManeuver(
            0, holdMove, aimTurn, holdMove, aimTurn,
            state, nearBulletSegs, virtualRays, enemyInfos,
            goalIdx, navTarget, cellBulletDanger, 13
          );
          if (aimRoll.safe && aimRoll.minClearance >= 17.0) {
            chosenMove = holdMove;
            chosenTurn = aimTurn;
            if (bestShot) {
              mem.aimLock = {
                targetId: bestShot.targetId,
                angle: bestShot.angle,
                bounces: bestShot.bounces,
                score: bestShot.score,
                graceTick: state.tick + 3,
                expireTick: state.tick + 20
              };
            }
          }
        }
      }
    }

    return {
      move: chosenMove,
      turn: chosenTurn,
      fire: shouldFire
    };
  }

  window.BOTS["gemini_carbon"] = {
    version: "v1.0",
    onRoundStart: function (roundInfo) {
      mem = createFreshMem();
      if (roundInfo && roundInfo.maze && roundInfo.maze.walls) {
        prepareMaze(roundInfo.maze, roundInfo.gameIndex || 1, 30, 45);
      }
    },
    decide: function (state) {
      if (!state || !state.me || !state.maze) {
        return { move: 0, turn: 0, fire: false };
      }

      var sig = computeWallSignature(state.maze.walls);
      if (
        !mem.ready ||
        mem.gameIndex !== state.gameIndex ||
        mem.cols !== state.maze.cols ||
        mem.rows !== state.maze.rows ||
        mem.wallCount !== state.maze.walls.length ||
        mem.wallSig !== sig ||
        (mem.lastTick > state.tick)
      ) {
        prepareMaze(
          state.maze,
          state.gameIndex,
          state.dangerZone ? state.dangerZone.startTime : 30,
          state.timeLimit || 45
        );
      }

      // Exact same-tick idempotency guard
      if (mem.lastTick === state.tick && mem.lastOut) {
        return {
          move: mem.lastOut.move,
          turn: mem.lastOut.turn,
          fire: mem.lastOut.fire
        };
      }

      var raw = decideCore(state);
      var safeMove = Number.isFinite(raw.move) ? clamp(raw.move, -1, 1) : 0;
      var safeTurn = Number.isFinite(raw.turn) ? clamp(raw.turn, -1, 1) : 0;
      var safeFire = !!raw.fire && state.enemies.length > 0 && state.me.ammoAvailable > 0;

      mem.lastMove = safeMove;
      mem.lastTurn = safeTurn;
      mem.lastTick = state.tick;
      mem.lastOut = { move: safeMove, turn: safeTurn, fire: safeFire };

      return {
        move: safeMove,
        turn: safeTurn,
        fire: safeFire
      };
    }
  };
})();
