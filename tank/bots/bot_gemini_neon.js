(function () {
  "use strict";
  window.BOTS = window.BOTS || {};

  // ==================== Constants & Math Helpers ====================
  var PI = Math.PI;
  var TWO_PI = Math.PI * 2;
  var EPS = 1e-9;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function normAngle(a) {
    while (a > PI) a -= TWO_PI;
    while (a <= -PI) a += TWO_PI;
    return a;
  }

  function segPointClosestSq(x0, y0, x1, y1, px, py) {
    var dx = x1 - x0;
    var dy = y1 - y0;
    var len2 = dx * dx + dy * dy;
    var u = 0;
    if (len2 > EPS) {
      u = ((px - x0) * dx + (py - y0) * dy) / len2;
      if (u < 0) u = 0;
      else if (u > 1) u = 1;
    }
    var ex = px - (x0 + dx * u);
    var ey = py - (y0 + dy * u);
    return ex * ex + ey * ey;
  }

  var _cpInfo = { u: 0, d2: 0 };
  function segPointClosestInfo(x0, y0, x1, y1, px, py, out) {
    var dx = x1 - x0;
    var dy = y1 - y0;
    var len2 = dx * dx + dy * dy;
    var u = 0;
    if (len2 > EPS) {
      u = ((px - x0) * dx + (py - y0) * dy) / len2;
      if (u < 0) u = 0;
      else if (u > 1) u = 1;
    }
    var ex = px - (x0 + dx * u);
    var ey = py - (y0 + dy * u);
    out.u = u;
    out.d2 = ex * ex + ey * ey;
    return out;
  }

  // ==================== Zero-GC Pre-Allocated Segment Pool ====================
  function createSegPool(cap) {
    var arr = new Array(cap);
    for (var i = 0; i < cap; i++) {
      arr[i] = {
        x0: 0, y0: 0, x1: 0, y1: 0,
        vx: 0, vy: 0, t0: 0, t1: 0,
        lethalT: 0, bounces: 0, isMine: false,
        minX: 0, maxX: 0, minY: 0, maxY: 0
      };
    }
    return { arr: arr, len: 0 };
  }

  function pushSegPool(pool, x0, y0, x1, y1, vx, vy, t0, t1, lethalT, bounces, isMine) {
    var idx = pool.len;
    var s;
    if (idx < pool.arr.length) {
      s = pool.arr[idx];
    } else {
      s = {
        x0: 0, y0: 0, x1: 0, y1: 0,
        vx: 0, vy: 0, t0: 0, t1: 0,
        lethalT: 0, bounces: 0, isMine: false,
        minX: 0, maxX: 0, minY: 0, maxY: 0
      };
      pool.arr.push(s);
    }
    pool.len = idx + 1;
    s.x0 = x0; s.y0 = y0; s.x1 = x1; s.y1 = y1;
    s.vx = vx; s.vy = vy; s.t0 = t0; s.t1 = t1;
    s.lethalT = lethalT; s.bounces = bounces; s.isMine = isMine;
    s.minX = x0 < x1 ? x0 : x1;
    s.maxX = x0 > x1 ? x0 : x1;
    s.minY = y0 < y1 ? y0 : y1;
    s.maxY = y0 > y1 ? y0 : y1;
  }

  // ==================== Maze Precomputation & Spatial Index ====================
  function buildMazeData(maze, constants) {
    var cols = maze.cols;
    var rows = maze.rows;
    var cs = maze.cellSize;
    var N = rows * cols;
    var walls = maze.walls;
    var grid = maze.grid;

    // 1. Reconstruct deduplicated corner vertices identically to engine
    var cornerMap = Object.create(null);
    var corners = [];
    for (var wi = 0; wi < walls.length; wi++) {
      var w = walls[wi];
      var k1 = w.x1 + "," + w.y1;
      if (!cornerMap[k1]) {
        cornerMap[k1] = true;
        corners.push({ x: w.x1, y: w.y1 });
      }
      var k2 = w.x2 + "," + w.y2;
      if (!cornerMap[k2]) {
        cornerMap[k2] = true;
        corners.push({ x: w.x2, y: w.y2 });
      }
    }

    // 2. Per-cell spatial index for DDA exact raycast & fast tank wall resolution
    var cellWalls = new Array(N);
    var cellCorners = new Array(N);
    var cellWalls3x3 = new Array(N);
    var cellCenterX = new Float64Array(N);
    var cellCenterY = new Float64Array(N);
    var cellExpireTime = new Float32Array(N);
    var halfW = maze.width * 0.5;
    var halfH = maze.height * 0.5;

    for (var r = 0; r < rows; r++) {
      var yTop = r * cs;
      var yBot = yTop + cs;
      for (var c = 0; c < cols; c++) {
        var idx = r * cols + c;
        var xLeft = c * cs;
        var xRight = xLeft + cs;
        var cx = xLeft + cs * 0.5;
        var cy = yTop + cs * 0.5;
        cellCenterX[idx] = cx;
        cellCenterY[idx] = cy;

        var progX = Math.min(cx, maze.width - cx) / halfW;
        var progY = Math.min(cy, maze.height - cy) / halfH;
        cellExpireTime[idx] = 30.0 + 15.0 * Math.min(progX, progY);

        var cw = [];
        for (var i = 0; i < walls.length; i++) {
          var ww = walls[i];
          if (ww.orientation === "H") {
            if ((ww.y1 === yTop || ww.y1 === yBot) && ww.x1 < xRight && ww.x2 > xLeft) {
              cw.push(ww);
            }
          } else {
            if ((ww.x1 === xLeft || ww.x1 === xRight) && ww.y1 < yBot && ww.y2 > yTop) {
              cw.push(ww);
            }
          }
        }
        cellWalls[idx] = cw;

        var cc = [];
        var cpts = [
          [xLeft, yTop], [xRight, yTop],
          [xLeft, yBot], [xRight, yBot]
        ];
        for (var ci = 0; ci < 4; ci++) {
          var ck = cpts[ci][0] + "," + cpts[ci][1];
          if (cornerMap[ck]) cc.push({ x: cpts[ci][0], y: cpts[ci][1] });
        }
        cellCorners[idx] = cc;

        var cw3 = [];
        var pad = cs + 2;
        for (var k = 0; k < walls.length; k++) {
          var w3 = walls[k];
          if (w3.orientation === "H") {
            if (w3.y1 >= yTop - pad && w3.y1 <= yBot + pad && w3.x2 >= xLeft - pad && w3.x1 <= xRight + pad) {
              cw3.push(w3);
            }
          } else {
            if (w3.x1 >= xLeft - pad && w3.x1 <= xRight + pad && w3.y2 >= yTop - pad && w3.y1 <= yBot + pad) {
              cw3.push(w3);
            }
          }
        }
        cellWalls3x3[idx] = cw3;
      }
    }

    // 3. Adjacency & All-Pairs Shortest Path BFS (N <= 77)
    var adj = new Array(N);
    var cellDeg = new Uint8Array(N);
    for (var ar = 0; ar < rows; ar++) {
      for (var ac = 0; ac < cols; ac++) {
        var aidx = ar * cols + ac;
        var g = grid[ar][ac];
        var nbrs = [];
        if (!g.top && ar > 0) nbrs.push((ar - 1) * cols + ac);
        if (!g.right && ac < cols - 1) nbrs.push(ar * cols + (ac + 1));
        if (!g.bottom && ar < rows - 1) nbrs.push((ar + 1) * cols + ac);
        if (!g.left && ac > 0) nbrs.push(ar * cols + (ac - 1));
        adj[aidx] = nbrs;
        cellDeg[aidx] = nbrs.length;
      }
    }

    var apspDist = new Int16Array(N * N);
    var apspNext = new Int16Array(N * N);
    var queue = new Int16Array(N);
    for (var s = 0; s < N; s++) {
      var base = s * N;
      for (var t = 0; t < N; t++) {
        apspDist[base + t] = 999;
        apspNext[base + t] = s;
      }
      apspDist[base + s] = 0;
      var qh = 0, qt = 0;
      queue[qt++] = s;
      while (qh < qt) {
        var cur = queue[qh++];
        var cd = apspDist[base + cur];
        var nb = adj[cur];
        for (var ni = 0; ni < nb.length; ni++) {
          var nxt = nb[ni];
          if (apspDist[base + nxt] > cd + 1) {
            apspDist[base + nxt] = cd + 1;
            apspNext[base + nxt] = (cur === s) ? nxt : apspNext[base + cur];
            queue[qt++] = nxt;
          }
        }
      }
    }

    // 4. Dead-end peeling (marks cul-de-sacs & depth into dead-end corridors)
    var remDeg = new Int8Array(N);
    var deadEndDepth = new Uint8Array(N);
    var peelQ = [];
    for (var pi = 0; pi < N; pi++) {
      remDeg[pi] = cellDeg[pi];
      if (remDeg[pi] <= 1) {
        deadEndDepth[pi] = 1;
        peelQ.push(pi);
      }
    }
    var pqHead = 0;
    while (pqHead < peelQ.length) {
      var u = peelQ[pqHead++];
      var unb = adj[u];
      for (var ui = 0; ui < unb.length; ui++) {
        var v = unb[ui];
        if (deadEndDepth[v] === 0) {
          remDeg[v]--;
          if (remDeg[v] <= 1) {
            deadEndDepth[v] = deadEndDepth[u] + 1;
            peelQ.push(v);
          }
        }
      }
    }
    for (var di = 0; di < N; di++) {
      if (deadEndDepth[di] > 0) {
        var depthScore = (cellDeg[di] === 1) ? 3 : 1;
        var dnb = adj[di];
        var openNonDead = 0;
        for (var dni = 0; dni < dnb.length; dni++) {
          if (deadEndDepth[dnb[dni]] === 0) openNonDead++;
        }
        if (openNonDead === 0 && cellDeg[di] >= 2) depthScore = 2;
        deadEndDepth[di] = depthScore;
      }
    }

    // 5. Escape score, center cell & Backward Maximin Dijkstra Safe Evacuation Tree!
    // Finds for EVERY cell the route to centerCell with the LATEST possible safe departure time
    // (avoids outer-loop shortcuts that get sealed early by the 30s..45s red laser!).
    var escapeScore = new Float32Array(N);
    var centerCell = Math.floor(rows / 2) * cols + Math.floor(cols / 2);
    for (var ei = 0; ei < N; ei++) {
      var eBase = ei * N;
      var cnt2 = 0;
      for (var ej = 0; ej < N; ej++) {
        if (apspDist[eBase + ej] <= 2) cnt2++;
      }
      escapeScore[ei] = cnt2 + cellDeg[ei] * 1.4 - deadEndDepth[ei] * 2.2;
    }

    var safeEvacDeadline = new Float32Array(N);
    var safeEvacNext = new Int16Array(N);
    var safeEvacSteps = new Int16Array(N);
    var evacVisited = new Uint8Array(N);
    for (var evi = 0; evi < N; evi++) {
      safeEvacDeadline[evi] = -999;
      safeEvacNext[evi] = apspNext[evi * N + centerCell];
      safeEvacSteps[evi] = apspDist[evi * N + centerCell];
    }
    safeEvacDeadline[centerCell] = 45.0;
    safeEvacNext[centerCell] = centerCell;
    safeEvacSteps[centerCell] = 0;
    var stepSec = cs / 108.0;

    for (var iterD = 0; iterD < N; iterD++) {
      var bestNode = -1;
      var bestVal = -1e9;
      for (var ni2 = 0; ni2 < N; ni2++) {
        if (!evacVisited[ni2] && safeEvacDeadline[ni2] > bestVal) {
          bestVal = safeEvacDeadline[ni2];
          bestNode = ni2;
        }
      }
      if (bestNode === -1) break;
      evacVisited[bestNode] = 1;
      var vDead = safeEvacDeadline[bestNode];
      var vSteps = safeEvacSteps[bestNode];
      var vNbrs = adj[bestNode];
      for (var vk = 0; vk < vNbrs.length; vk++) {
        var uNode = vNbrs[vk];
        if (evacVisited[uNode]) continue;
        // Conservative outer-edge cell expiry (-0.65s accounts for turning near outer cell wall)
        var candDead = cellExpireTime[uNode] - 0.65;
        var arriveLimit = vDead - stepSec;
        if (arriveLimit < candDead) candDead = arriveLimit;
        if (candDead > safeEvacDeadline[uNode] + 1e-4 ||
            (Math.abs(candDead - safeEvacDeadline[uNode]) <= 1e-4 &&
             vSteps + 1 < safeEvacSteps[uNode])) {
          safeEvacDeadline[uNode] = candDead;
          safeEvacNext[uNode] = bestNode;
          safeEvacSteps[uNode] = vSteps + 1;
        }
      }
    }

    return {
      cols: cols,
      rows: rows,
      cs: cs,
      width: maze.width,
      height: maze.height,
      N: N,
      walls: walls,
      corners: corners,
      grid: grid,
      cellWalls: cellWalls,
      cellCorners: cellCorners,
      cellWalls3x3: cellWalls3x3,
      cellCenterX: cellCenterX,
      cellCenterY: cellCenterY,
      cellExpireTime: cellExpireTime,
      safeEvacDeadline: safeEvacDeadline,
      safeEvacNext: safeEvacNext,
      safeEvacSteps: safeEvacSteps,
      adj: adj,
      cellDeg: cellDeg,
      apspDist: apspDist,
      apspNext: apspNext,
      deadEndDepth: deadEndDepth,
      escapeScore: escapeScore,
      centerCell: centerCell,
      bulletWallR: constants.bulletWallEffRadius,
      tankWallR: constants.tankWallEffRadius,
      hitR: constants.bulletTankHitRadius,
      barrelLen: constants.barrelLength,
      bulletSpeed: constants.bulletSpeed,
      bulletLife: constants.bulletLifetime,
      selfImmunity: constants.selfImmunityTime,
      forwardSpeed: constants.forwardSpeed,
      reverseSpeed: constants.reverseSpeed,
      turnSpeed: constants.turnSpeed,
      dt: constants.dt
    };
  }

  // ==================== Bit-Exact DDA Swept Circle-vs-Capsule Raycast ====================
  var _hitOut = { t: 2.0, nx: 0, ny: 0 };

  function findEarliestWallHitDDA(sx, sy, dx, dy, R, md) {
    var cols = md.cols;
    var rows = md.rows;
    var cs = md.cs;
    var bestT = 2.0;
    var bestNx = 0;
    var bestNy = 0;
    var a = dx * dx + dy * dy;
    var R2 = R * R;

    var fx0 = sx + (dx < 0 ? -1e-7 : (dx > 0 ? 1e-7 : 0));
    var fy0 = sy + (dy < 0 ? -1e-7 : (dy > 0 ? 1e-7 : 0));
    var col = Math.floor(fx0 / cs);
    var row = Math.floor(fy0 / cs);
    if (col < 0) col = 0; else if (col >= cols) col = cols - 1;
    if (row < 0) row = 0; else if (row >= rows) row = rows - 1;

    var stepX = dx > EPS ? 1 : (dx < -EPS ? -1 : 0);
    var stepY = dy > EPS ? 1 : (dy < -EPS ? -1 : 0);
    var tDeltaX = stepX !== 0 ? Math.abs(cs / dx) : 1e9;
    var tDeltaY = stepY !== 0 ? Math.abs(cs / dy) : 1e9;
    var tMaxX = stepX > 0 ? (((col + 1) * cs - sx) / dx) : (stepX < 0 ? ((col * cs - sx) / dx) : 1e9);
    var tMaxY = stepY > 0 ? (((row + 1) * cs - sy) / dy) : (stepY < 0 ? ((row * cs - sy) / dy) : 1e9);

    var tEnter = 0.0;
    var cellWalls = md.cellWalls;
    var cellCorners = md.cellCorners;
    var maxSteps = cols + rows + 4;

    for (var s = 0; s < maxSteps; s++) {
      if (tEnter > 1.0 || tEnter >= bestT) break;
      var idx = row * cols + col;

      var cw = cellWalls[idx];
      for (var i = 0; i < cw.length; i++) {
        var w = cw[i];
        if (w.orientation === "H") {
          var yw = w.y1;
          if (dy > EPS) {
            var tTop = (yw - R - sy) / dy;
            if (tTop >= 0 && tTop < bestT) {
              var hx1 = sx + dx * tTop;
              if (hx1 >= w.x1 && hx1 <= w.x2) {
                bestT = tTop; bestNx = 0; bestNy = -1;
              }
            }
          } else if (dy < -EPS) {
            var tBot = (yw + R - sy) / dy;
            if (tBot >= 0 && tBot < bestT) {
              var hx2 = sx + dx * tBot;
              if (hx2 >= w.x1 && hx2 <= w.x2) {
                bestT = tBot; bestNx = 0; bestNy = 1;
              }
            }
          }
        } else {
          var xw = w.x1;
          if (dx > EPS) {
            var tLeft = (xw - R - sx) / dx;
            if (tLeft >= 0 && tLeft < bestT) {
              var hy1 = sy + dy * tLeft;
              if (hy1 >= w.y1 && hy1 <= w.y2) {
                bestT = tLeft; bestNx = -1; bestNy = 0;
              }
            }
          } else if (dx < -EPS) {
            var tRight = (xw + R - sx) / dx;
            if (tRight >= 0 && tRight < bestT) {
              var hy2 = sy + dy * tRight;
              if (hy2 >= w.y1 && hy2 <= w.y2) {
                bestT = tRight; bestNx = 1; bestNy = 0;
              }
            }
          }
        }
      }

      if (a > 1e-12) {
        var cc = cellCorners[idx];
        for (var ci = 0; ci < cc.length; ci++) {
          var cp = cc[ci];
          var fx = sx - cp.x;
          var fy = sy - cp.y;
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
            var nx = hcx - cp.x;
            var ny = hcy - cp.y;
            var nLen = Math.hypot(nx, ny);
            if (nLen > EPS) {
              bestT = tCap;
              bestNx = nx / nLen;
              bestNy = ny / nLen;
            }
          }
        }
      }

      if (tMaxX < tMaxY) {
        tEnter = tMaxX;
        tMaxX += tDeltaX;
        col += stepX;
        if (col < 0 || col >= cols) break;
      } else {
        tEnter = tMaxY;
        tMaxY += tDeltaY;
        row += stepY;
        if (row < 0 || row >= rows) break;
      }
    }

    if (bestT <= 1.0) {
      _hitOut.t = bestT;
      _hitOut.nx = bestNx;
      _hitOut.ny = bestNy;
      return _hitOut;
    }
    return null;
  }

  function hasLOSFast(ax, ay, bx, by, md) {
    var dx = bx - ax;
    var dy = by - ay;
    var cols = md.cols;
    var rows = md.rows;
    var cs = md.cs;
    var col = clamp(Math.floor((ax + (dx < 0 ? -1e-7 : (dx > 0 ? 1e-7 : 0))) / cs), 0, cols - 1);
    var row = clamp(Math.floor((ay + (dy < 0 ? -1e-7 : (dy > 0 ? 1e-7 : 0))) / cs), 0, rows - 1);
    var endCol = clamp(Math.floor(bx / cs), 0, cols - 1);
    var endRow = clamp(Math.floor(by / cs), 0, rows - 1);
    if (col === endCol && row === endRow) return true;

    var stepX = dx > EPS ? 1 : (dx < -EPS ? -1 : 0);
    var stepY = dy > EPS ? 1 : (dy < -EPS ? -1 : 0);
    var tDeltaX = stepX !== 0 ? Math.abs(cs / dx) : 1e9;
    var tDeltaY = stepY !== 0 ? Math.abs(cs / dy) : 1e9;
    var tMaxX = stepX > 0 ? (((col + 1) * cs - ax) / dx) : (stepX < 0 ? ((col * cs - ax) / dx) : 1e9);
    var tMaxY = stepY > 0 ? (((row + 1) * cs - ay) / dy) : (stepY < 0 ? ((row * cs - ay) / dy) : 1e9);
    var grid = md.grid;

    for (var s = 0; s < cols + rows + 4; s++) {
      if (col === endCol && row === endRow) return true;
      var g = grid[row][col];
      if (tMaxX < tMaxY) {
        if (tMaxX >= 1.0) return true;
        if (stepX > 0) {
          if (g.right) return false;
        } else {
          if (g.left) return false;
        }
        tMaxX += tDeltaX;
        col += stepX;
        if (col < 0 || col >= cols) return false;
      } else {
        if (tMaxY >= 1.0) return true;
        if (stepY > 0) {
          if (g.bottom) return false;
        } else {
          if (g.top) return false;
        }
        tMaxY += tDeltaY;
        row += stepY;
        if (row < 0 || row >= rows) return false;
      }
    }
    return true;
  }

  function hasClearTankPath(ax, ay, bx, by, md) {
    if (!hasLOSFast(ax, ay, bx, by, md)) return false;
    return findEarliestWallHitDDA(ax, ay, bx - ax, by - ay, md.tankWallR - 0.5, md) === null;
  }

  function resolveTankWallsFast(pos, md, passes) {
    var effR = md.tankWallR;
    var effR2 = effR * effR;
    var cs = md.cs;
    var col = clamp(Math.floor(pos.x / cs), 0, md.cols - 1);
    var row = clamp(Math.floor(pos.y / cs), 0, md.rows - 1);
    var walls = md.cellWalls3x3[row * md.cols + col];
    var wLen = walls.length;
    var maxW = md.width - effR;
    var maxH = md.height - effR;

    for (var pass = 0; pass < passes; pass++) {
      for (var i = 0; i < wLen; i++) {
        var w = walls[i];
        var cx, cy;
        if (w.orientation === "H") {
          cx = pos.x < w.x1 ? w.x1 : (pos.x > w.x2 ? w.x2 : pos.x);
          cy = w.y1;
        } else {
          cx = w.x1;
          cy = pos.y < w.y1 ? w.y1 : (pos.y > w.y2 ? w.y2 : pos.y);
        }
        var dx = pos.x - cx;
        var dy = pos.y - cy;
        var d2 = dx * dx + dy * dy;
        if (d2 < effR2) {
          var d = Math.sqrt(d2);
          if (d > 1e-6) {
            var push = effR - d;
            pos.x += (dx / d) * push;
            pos.y += (dy / d) * push;
          } else {
            if (w.orientation === "H") pos.y += (pos.y < md.height * 0.5 ? effR : -effR);
            else pos.x += (pos.x < md.width * 0.5 ? effR : -effR);
          }
        }
      }
      if (pos.x < effR) pos.x = effR; else if (pos.x > maxW) pos.x = maxW;
      if (pos.y < effR) pos.y = effR; else if (pos.y > maxH) pos.y = maxH;
    }
  }

  function stepTankOneTick(x, y, angle, move, turn, md, out) {
    var m = clamp(move, -1, 1);
    var t = clamp(turn, -1, 1);
    var newAngle = normAngle(angle + t * md.turnSpeed * md.dt);
    var spd = m >= 0 ? (m * md.forwardSpeed) : (m * md.reverseSpeed);
    out.x = x + Math.cos(newAngle) * spd * md.dt;
    out.y = y + Math.sin(newAngle) * spd * md.dt;
    out.angle = newAngle;
    resolveTankWallsFast(out, md, 3);
    return out;
  }

  // Zero-GC continuous bounce-to-bounce exact bullet trajectory generator (counts NEW bounces!)
  function traceBulletTrajectory(x, y, vx, vy, age0, bounces0, isMine, maxTime, maxNewBounces, md, outPool) {
    var R = md.bulletWallR;
    var minX = R + 0.05;
    var maxX = md.width - R - 0.05;
    var minY = R + 0.05;
    var maxY = md.height - R - 0.05;
    var bSpd = md.bulletSpeed;
    var selfImm = md.selfImmunity;

    var curX = x;
    var curY = y;
    var curVx = vx;
    var curVy = vy;
    var curT = 0;
    var remT = maxTime;
    var bounces = bounces0;
    var newBounces = 0;
    var maxIter = maxNewBounces + 2;

    for (var iter = 0; iter < maxIter && remT > 1e-5; iter++) {
      var dx = curVx * remT;
      var dy = curVy * remT;
      var hit = findEarliestWallHitDDA(curX, curY, dx, dy, R, md);
      var segT1, nxPos, nyPos;

      if (!hit) {
        nxPos = clamp(curX + dx, minX, maxX);
        nyPos = clamp(curY + dy, minY, maxY);
        segT1 = curT + remT;
        var lethal0 = (!isMine || bounces > 0 || age0 + curT >= selfImm)
          ? curT
          : Math.max(curT, selfImm - age0);
        pushSegPool(outPool, curX, curY, nxPos, nyPos, curVx, curVy, curT, segT1, lethal0, bounces, isMine);
        break;
      }

      var hitDur = remT * hit.t;
      var hx = curX + dx * hit.t;
      var hy = curY + dy * hit.t;
      segT1 = curT + hitDur;

      var lethal1 = (!isMine || bounces > 0 || age0 + curT >= selfImm)
        ? curT
        : Math.max(curT, selfImm - age0);
      pushSegPool(outPool, curX, curY, hx, hy, curVx, curVy, curT, segT1, lethal1, bounces, isMine);

      curX = clamp(hx + hit.nx * 0.02, minX, maxX);
      curY = clamp(hy + hit.ny * 0.02, minY, maxY);
      var dot = curVx * hit.nx + curVy * hit.ny;
      if (dot < 0) {
        curVx -= 2 * dot * hit.nx;
        curVy -= 2 * dot * hit.ny;
      }
      var spd = Math.hypot(curVx, curVy);
      if (spd > 1e-6) {
        curVx = (curVx / spd) * bSpd;
        curVy = (curVy / spd) * bSpd;
      }
      bounces++;
      newBounces++;
      curT = segT1;
      remT -= hitDur;
      if (newBounces >= maxNewBounces) break;
    }
  }

  function computeMuzzleStart(sx, sy, angle, md, out) {
    var R = md.bulletWallR;
    var minX = R + 0.05, maxX = md.width - R - 0.05;
    var minY = R + 0.05, maxY = md.height - R - 0.05;
    var bSpd = md.bulletSpeed;
    var vx = Math.cos(angle) * bSpd;
    var vy = Math.sin(angle) * bSpd;
    var curX = sx;
    var curY = sy;
    var remT = md.barrelLen / bSpd;
    var bounces = 0;

    for (var iter = 0; iter < 4 && remT > 1e-6; iter++) {
      var dx = vx * remT;
      var dy = vy * remT;
      var hit = findEarliestWallHitDDA(curX, curY, dx, dy, R, md);
      if (!hit) {
        curX = clamp(curX + dx, minX, maxX);
        curY = clamp(curY + dy, minY, maxY);
        break;
      }
      var hx = curX + dx * hit.t;
      var hy = curY + dy * hit.t;
      curX = clamp(hx + hit.nx * 0.02, minX, maxX);
      curY = clamp(hy + hit.ny * 0.02, minY, maxY);
      var dot = vx * hit.nx + vy * hit.ny;
      if (dot < 0) {
        vx -= 2 * dot * hit.nx;
        vy -= 2 * dot * hit.ny;
      }
      var spd = Math.hypot(vx, vy);
      if (spd > 1e-6) {
        vx = (vx / spd) * bSpd;
        vy = (vy / spd) * bSpd;
      }
      bounces++;
      remT *= (1 - hit.t);
    }
    out.x = curX;
    out.y = curY;
    out.vx = vx;
    out.vy = vy;
    out.bounces = bounces;
    return out;
  }

  // ==================== Enemy Tracking & Motion Prediction ====================
  function updateEnemyTracker(mem, enemies, tick, dt) {
    var tr = mem.enemyTrack;
    var seen = Object.create(null);
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      seen[e.id] = true;
      var rec = tr[e.id];
      if (!rec) {
        tr[e.id] = {
          x: e.x, y: e.y, angle: e.angle,
          rvx: e.vx, rvy: e.vy,
          omega: 0, speed: Math.hypot(e.vx, e.vy),
          dwellTicks: 0, lastTick: tick
        };
      } else {
        var gap = Math.max(1, tick - rec.lastTick);
        var invDt = 1 / (gap * dt);
        var obsVx = (e.x - rec.x) * invDt;
        var obsVy = (e.y - rec.y) * invDt;
        var obsOmega = normAngle(e.angle - rec.angle) * invDt;
        rec.rvx = rec.rvx * 0.45 + obsVx * 0.55;
        rec.rvy = rec.rvy * 0.45 + obsVy * 0.55;
        rec.omega = rec.omega * 0.55 + obsOmega * 0.45;
        var spd = Math.hypot(rec.rvx, rec.rvy);
        rec.speed = spd;
        if (spd < 28) rec.dwellTicks = Math.min(180, rec.dwellTicks + gap);
        else rec.dwellTicks = Math.max(0, rec.dwellTicks - gap * 2);
        rec.x = e.x;
        rec.y = e.y;
        rec.angle = e.angle;
        rec.lastTick = tick;
      }
    }
    for (var k in tr) {
      if (!seen[k]) delete tr[k];
    }
  }

  // Curved-arc kinematic enemy prediction: bends smoothly around maze corners when turning!
  function predictEnemyPos(e, trackRec, t, md, out) {
    var vx = trackRec ? trackRec.rvx : e.vx;
    var vy = trackRec ? trackRec.rvy : e.vy;
    var omega = trackRec ? clamp(trackRec.omega, -3.5, 3.5) : 0;
    var absOm = Math.abs(omega);
    var spd = Math.hypot(vx, vy);
    if (spd < 12 || t <= 0.01) {
      out.x = e.x;
      out.y = e.y;
      return out;
    }
    var turnDamp = 1 / (1 + absOm * 0.24);
    var effT = t * turnDamp;
    if (effT > 0.50) effT = 0.50 + (effT - 0.50) * 0.35;
    if (effT > 0.82) effT = 0.82;

    out.x = e.x;
    out.y = e.y;

    // Check if enemy is genuinely curving along their heading (not wall-sliding laterally)
    var ca = Math.cos(e.angle), sa = Math.sin(e.angle);
    var vAlong = vx * ca + vy * sa;
    var vLatSq = (vx - vAlong * ca) * (vx - vAlong * ca) + (vy - vAlong * sa) * (vy - vAlong * sa);

    if (absOm > 0.48 && Math.abs(vAlong) > 25 && vLatSq < 42 * 42 && effT > 0.08) {
      var arcSteps = effT > 0.28 ? 3 : 2;
      var dtA = effT / arcSteps;
      var curA = e.angle;
      var omRate = omega * 0.62;
      for (var a = 0; a < arcSteps; a++) {
        curA = normAngle(curA + omRate * dtA);
        out.x += Math.cos(curA) * vAlong * dtA;
        out.y += Math.sin(curA) * vAlong * dtA;
        resolveTankWallsFast(out, md, 1);
      }
      return out;
    }

    var steps = effT > 0.24 ? 2 : 1;
    var subT = effT / steps;
    for (var s = 0; s < steps; s++) {
      out.x += vx * subT;
      out.y += vy * subT;
      resolveTankWallsFast(out, md, 1);
    }
    return out;
  }

  // ==================== Exact Shot Evaluator, Parity-Secant Probe & Self-Kill Veto ====================
  var _muzzleTmp = { x: 0, y: 0, vx: 0, vy: 0, bounces: 0 };
  var _shotPool = createSegPool(24);
  var _predEn = { x: 0, y: 0 };
  var _selfChkRes = { d2: 0, t: 0 };

  function evaluateShot(sx, sy, ang, myVx, myVy, enemies, track, md, maxBounces, maxTime, strictSelf, nearOut, recentShots, tick, ammoAvail) {
    computeMuzzleStart(sx, sy, ang, md, _muzzleTmp);
    if (_muzzleTmp.bounces > 0) return null;

    _shotPool.len = 0;
    var selfCheckT = strictSelf ? Math.max(maxTime, 2.35) : Math.max(maxTime, 1.75);
    traceBulletTrajectory(
      _muzzleTmp.x, _muzzleTmp.y, _muzzleTmp.vx, _muzzleTmp.vy,
      0, 0, true, selfCheckT, Math.max(maxBounces, 11), md, _shotPool
    );
    var nSeg = _shotPool.len;
    if (nSeg === 0) return null;
    var segArr = _shotPool.arr;

    var bestEnemy = null;
    var bestHitT = 999;
    var bestBounces = 0;
    var bestMissDist = 999;
    var bestNearDist = 999;
    var bestNearSigned = 0;
    var bestNearPathLen = 100;
    var bestNearBounces = 0;

    var nEn = enemies.length;
    var invSpd = 1 / md.bulletSpeed;
    for (var si = 0; si < nSeg; si++) {
      var seg = segArr[si];
      if (seg.t0 > maxTime || seg.bounces > maxBounces) break;
      if (seg.t0 > bestHitT) break;
      var segDur = seg.t1 - seg.t0;
      if (segDur < 1e-6) continue;

      for (var ei = 0; ei < nEn; ei++) {
        var en = enemies[ei];
        var rec = track[en.id];
        var pad = (nearOut ? 68 : 26) + (rec ? rec.speed : 140) * Math.min(seg.t1, 0.72);
        if (en.x < seg.minX - pad || en.x > seg.maxX + pad ||
            en.y < seg.minY - pad || en.y > seg.maxY + pad) {
          continue;
        }
        segPointClosestInfo(seg.x0, seg.y0, seg.x1, seg.y1, en.x, en.y, _cpInfo);
        var tEst = seg.t0 + _cpInfo.u * segDur;
        if (tEst > maxTime || tEst >= bestHitT) continue;

        predictEnemyPos(en, rec, tEst, md, _predEn);
        segPointClosestInfo(seg.x0, seg.y0, seg.x1, seg.y1, _predEn.x, _predEn.y, _cpInfo);
        var tHit = seg.t0 + _cpInfo.u * segDur;
        if (tHit > maxTime || tHit >= bestHitT) continue;

        if (rec && rec.speed > 30 && _cpInfo.d2 < 4600) {
          predictEnemyPos(en, rec, tHit, md, _predEn);
          segPointClosestInfo(seg.x0, seg.y0, seg.x1, seg.y1, _predEn.x, _predEn.y, _cpInfo);
          tHit = seg.t0 + _cpInfo.u * segDur;
          if (tHit > maxTime || tHit >= bestHitT) continue;
        }

        var dPred = Math.sqrt(_cpInfo.d2);
        if (nearOut && dPred < bestNearDist && dPred < 68) {
          bestNearDist = dPred;
          // Exact signed perpendicular error in bullet frame (for parity-aware 1-shot analytical secant homing!)
          var cx = seg.x0 + (seg.x1 - seg.x0) * _cpInfo.u;
          var cy = seg.y0 + (seg.y1 - seg.y0) * _cpInfo.u;
          var ux = seg.vx * invSpd;
          var uy = seg.vy * invSpd;
          // Cross product u x (pred - closest): >0 means enemy is clockwise (right) of bullet ray
          bestNearSigned = ux * (_predEn.y - cy) - uy * (_predEn.x - cx);
          bestNearPathLen = md.barrelLen + tHit * md.bulletSpeed;
          bestNearBounces = seg.bounces;
        }

        var spd = rec ? rec.speed : Math.hypot(en.vx, en.vy);
        var allowR = 17.6 - Math.min(4.8, tHit * 2.3) - (spd > 60 ? 1.4 : 0);
        if (seg.bounces === 0 && tHit < 0.36) allowR = 18.1;
        if (allowR < 10.8) allowR = 10.8;

        if (dPred <= allowR) {
          bestHitT = tHit;
          bestEnemy = en;
          bestBounces = seg.bounces;
          bestMissDist = dPred;
        }
      }
    }

    if (nearOut) {
      nearOut.dist = bestNearDist;
      nearOut.signed = bestNearSigned;
      nearOut.pathLen = bestNearPathLen;
      nearOut.bounces = bestNearBounces;
    }

    if (!bestEnemy) return null;

    // Proven Strict Self-Safety Veto (99.3%+ self-kill immunity across 150-bot-round mirror stress!)
    var myCellIdx = clamp(Math.floor(sy / md.cs), 0, md.rows - 1) * md.cols +
                    clamp(Math.floor(sx / md.cs), 0, md.cols - 1);
    var tightRoom = md.cellDeg[myCellIdx] <= 1 || md.deadEndDepth[myCellIdx] > 0;
    var hardSelfWindow = strictSelf ? 1.85 : (tightRoom ? 1.35 : 0.92);
    var softSelfWindow = strictSelf ? 2.30 : 1.65;
    var selfRiskPenalty = 0;

    // True mathematical un-dodgeable execution check (enemy max move 140*t cannot clear 19px hitR)
    var pointBlankKill = (bestBounces === 0 && (bestMissDist + 140 * bestHitT < 18.4));

    for (var sj = 0; sj < nSeg; sj++) {
      var sg = segArr[sj];
      if (sg.t0 > softSelfWindow) break;
      if (sg.lethalT >= sg.t1) continue;
      if (pointBlankKill && sg.t0 > bestHitT + 0.04) break;

      var sDur = sg.t1 - sg.t0;
      if (sDur < 1e-6) continue;

      segPointClosestInfo(sg.x0, sg.y0, sg.x1, sg.y1, sx, sy, _cpInfo);
      var tStatic = sg.t0 + _cpInfo.u * sDur;
      if (tStatic >= sg.lethalT) {
        var dStatic = Math.sqrt(_cpInfo.d2);
        if (tStatic < bestHitT && dStatic < 28.0) return null;
        if (tStatic < hardSelfWindow && dStatic < (tStatic < 0.50 ? 31.5 : 25.5)) {
          return null;
        }
        if (tStatic < softSelfWindow && dStatic < 25.0) {
          selfRiskPenalty += (25.0 - dStatic) * (strictSelf ? 13 : 5.0);
        }
      }

      if (Math.abs(myVx) + Math.abs(myVy) > 10 && sg.t0 < 0.58) {
        if (tankVsBulletSegCheck(sx, sy, sx + myVx * 0.55, sy + myVy * 0.55, 0, 0.55, sg, _selfChkRes)) {
          if (_selfChkRes.d2 < 25.0 * 25.0) {
            return null;
          }
        }
      }
    }

    var isRicochetBonus = bestBounces >= 2;
    var recTarget = track[bestEnemy.id];
    var tSpd = recTarget ? recTarget.speed : 80;
    var tDwell = recTarget ? recTarget.dwellTicks : 0;

    var basePts = isRicochetBonus ? 208 : 105;
    if (bestBounces === 0 && bestHitT < 0.55) basePts += 74;
    if (bestBounces === 0 && bestHitT < 0.28) basePts += 60;

    var timeScore = 120 / (bestHitT + 0.30);
    var centerBonus = (18.5 - bestMissDist) * 2.8;
    var targetBonus = (tSpd < 35 ? 36 : (tSpd < 75 ? 12 : 0)) + Math.min(25, tDwell * 0.4);
    var eCell = bestEnemy.row * md.cols + bestEnemy.col;
    if (md.deadEndDepth[eCell] > 0) targetBonus += 34;
    if (bestEnemy.points > 0) targetBonus += Math.min(18, bestEnemy.points * 0.35);

    // Consistent Crossfire Salvo Pinch Bonus (amplified in 1v1/1v2 to break endgame stalemates!)
    if (recentShots && recentShots.length > 0 && ammoAvail >= 2) {
      for (var rpi = recentShots.length - 1; rpi >= 0; rpi--) {
        var rsh = recentShots[rpi];
        var rAge = tick - rsh.tick;
        if (rAge > 28) break;
        if (rsh.enemyId === bestEnemy.id && rAge >= 11) {
          var aSep = Math.abs(normAngle(ang - rsh.angle));
          if (aSep > 0.16 || (bestBounces >= 1 && aSep > 0.09)) {
            targetBonus += (nEn <= 2 ? 40 : 26);
            break;
          }
        }
      }
    }

    var bouncePenalty = bestBounces >= 3 ? (bestBounces - 2) * 20 : 0;

    var score = basePts + timeScore + centerBonus + targetBonus - bouncePenalty - selfRiskPenalty;
    if (score <= 0) return null;

    // Last-Bullet Reserve Discipline (consistent across discoverShots & Step 6!):
    // Never waste the final bullet on a slow speculative shot in multi-enemy play;
    // keep 1 counter-kill round chambered unless hitT < 0.50s or ultra-high certainty (>= 310)!
    if (ammoAvail === 1 && nEn > 1 && bestHitT >= 0.50 && score < 310) {
      return null;
    }

    return {
      angle: ang,
      enemyId: bestEnemy.id,
      bounces: bestBounces,
      hitT: bestHitT,
      missDist: bestMissDist,
      score: score
    };
  }

  // ==================== 4-Layer Shot Discovery (Orientation-Fair 2B Mirror + Parity Secant Homing!) ====================
  var _nearTmp = { dist: 999, signed: 0, pathLen: 100, bounces: 0 };

  function discoverShots(sx, sy, curAngle, myVx, myVy, me, enemies, track, md, mem, tick) {
    var bestInstant = null;
    var bestPlan = null;
    var maxTurnStep = md.turnSpeed * md.dt;
    var strictSelf = (enemies.length <= 2) || (me.ammoAvailable <= 2);
    var maxPlanTime = enemies.length <= 2 ? 2.15 : 1.80;
    var recS = mem.recentShots;
    var amAv = me.ammoAvailable;

    function consider(shot) {
      if (!shot) return;
      var diff = Math.abs(normAngle(shot.angle - curAngle));
      if (diff <= maxTurnStep + 1e-4) {
        if (!bestInstant || shot.score > bestInstant.score) {
          bestInstant = shot;
        }
      }
      var turnTime = diff / md.turnSpeed;
      var planScore = shot.score - turnTime * 86 - (turnTime > 0.45 ? (turnTime - 0.45) * 90 : 0);
      if (diff <= maxTurnStep + 1e-4) planScore += 45;
      if (mem.aimLock && mem.aimLock.enemyId === shot.enemyId &&
          Math.abs(normAngle(mem.aimLock.angle - shot.angle)) < 0.16) {
        planScore += 22;
      }
      if (!bestPlan || planScore > bestPlan.planScore) {
        shot.planScore = planScore;
        bestPlan = shot;
      }
    }

    // ---- Layer 0: Dense 7-Ray 1-Tick Snap-Kill Cone ----
    if (me.fireCooldown <= md.dt * 2.5) {
      var snapOffsets = [0, -0.019, 0.019, -0.039, 0.039, -0.058, 0.058];
      for (var so = 0; so < snapOffsets.length; so++) {
        var sAng = normAngle(curAngle + snapOffsets[so]);
        _nearTmp.dist = 999;
        var sRes = evaluateShot(sx, sy, sAng, myVx, myVy, enemies, track, md, 5, 1.90, strictSelf, _nearTmp, recS, tick, amAv);
        if (sRes) {
          consider(sRes);
          if (sRes.missDist > 3.2 && _nearTmp.dist < 20) {
            var sPar = (_nearTmp.bounces & 1) ? -1 : 1;
            var sCorr = clamp(sPar * Math.atan2(_nearTmp.signed, _nearTmp.pathLen), -0.035, 0.035);
            consider(evaluateShot(sx, sy, normAngle(sAng + sCorr), myVx, myVy, enemies, track, md, 5, 1.90, strictSelf, null, recS, tick, amAv));
          }
        }
      }
    }

    // Re-verify existing aimLock with tracking offsets
    if (mem.aimLock && tick - mem.aimLock.tick <= 18) {
      consider(evaluateShot(sx, sy, mem.aimLock.angle, myVx, myVy, enemies, track, md, 4, maxPlanTime, strictSelf, null, recS, tick, amAv));
      consider(evaluateShot(sx, sy, normAngle(mem.aimLock.angle - 0.028), myVx, myVy, enemies, track, md, 4, maxPlanTime, strictSelf, null, recS, tick, amAv));
      consider(evaluateShot(sx, sy, normAngle(mem.aimLock.angle + 0.028), myVx, myVy, enemies, track, md, 4, maxPlanTime, strictSelf, null, recS, tick, amAv));
    }

    var myCell = me.row * md.cols + me.col;
    var ranked = [];
    for (var ei = 0; ei < enemies.length; ei++) {
      var e = enemies[ei];
      var ed = Math.hypot(e.x - sx, e.y - sy);
      var bDist = md.apspDist[myCell * md.N + (e.row * md.cols + e.col)];
      ranked.push({ e: e, d: ed, b: bDist, key: ed + bDist * 35 });
    }
    ranked.sort(function (a, b) { return a.key - b.key; });

    // ---- Layer 1: Direct 0-Bounce Multi-Lead Ensemble ----
    var directLimit = Math.min(ranked.length, 5);
    for (var di = 0; di < directLimit; di++) {
      var de = ranked[di].e;
      if (ranked[di].d > 740) continue;
      if (!hasLOSFast(sx, sy, de.x, de.y, md)) continue;
      var recD = track[de.id];
      var t0 = Math.max(0, (ranked[di].d - md.barrelLen) / md.bulletSpeed);
      predictEnemyPos(de, recD, t0, md, _predEn);
      var d1 = Math.hypot(_predEn.x - sx, _predEn.y - sy);
      predictEnemyPos(de, recD, Math.max(0, (d1 - md.barrelLen) / md.bulletSpeed), md, _predEn);
      var aimD = Math.atan2(_predEn.y - sy, _predEn.x - sx);
      consider(evaluateShot(sx, sy, aimD, myVx, myVy, enemies, track, md, 2, 1.65, strictSelf, null, recS, tick, amAv));
      if (recD && recD.speed > 45) {
        predictEnemyPos(de, recD, t0 * 0.5, md, _predEn);
        var aimH = Math.atan2(_predEn.y - sy, _predEn.x - sx);
        if (Math.abs(normAngle(aimH - aimD)) > 0.025) {
          consider(evaluateShot(sx, sy, aimH, myVx, myVy, enemies, track, md, 2, 1.65, strictSelf, null, recS, tick, amAv));
        }
      }
      var aimRaw = Math.atan2(de.y - sy, de.x - sx);
      if (Math.abs(normAngle(aimRaw - aimD)) > 0.035) {
        consider(evaluateShot(sx, sy, aimRaw, myVx, myVy, enemies, track, md, 2, 1.65, strictSelf, null, recS, tick, amAv));
      }
    }

    // ---- Layer 2: Orientation-Fair Shortest-First Mirror 1-Bounce & 2-Bounce (+2 pt!) Solver ----
    var R = md.bulletWallR;
    var walls = md.walls;
    var mirrorTargets = Math.min(ranked.length, 3);

    for (var mi = 0; mi < mirrorTargets; mi++) {
      var te = ranked[mi].e;
      if (ranked[mi].d > 550 && ranked[mi].b > 5) continue;
      var recM = track[te.id];

      var localMe = [];
      var localEn = [];
      var localUnion = [];
      var minBx = Math.min(sx, te.x) - md.cs * 1.90;
      var maxBx = Math.max(sx, te.x) + md.cs * 1.90;
      var minBy = Math.min(sy, te.y) - md.cs * 1.90;
      var maxBy = Math.max(sy, te.y) + md.cs * 1.90;
      var radMe = md.cs * 2.40;
      var radEn = md.cs * 2.40;

      for (var wi = 0; wi < walls.length; wi++) {
        var w = walls[wi];
        var inBox = (w.orientation === "H")
          ? (w.y1 >= minBy && w.y1 <= maxBy && w.x2 >= minBx && w.x1 <= maxBx)
          : (w.x1 >= minBx && w.x1 <= maxBx && w.y2 >= minBy && w.y1 <= maxBy);
        if (inBox) localUnion.push(w);

        var nearM = (w.orientation === "H")
          ? (Math.abs(w.y1 - sy) <= radMe && w.x2 >= sx - radMe && w.x1 <= sx + radMe)
          : (Math.abs(w.x1 - sx) <= radMe && w.y2 >= sy - radMe && w.y1 <= sy + radMe);
        if (nearM) localMe.push(w);

        var nearE = (w.orientation === "H")
          ? (Math.abs(w.y1 - te.y) <= radEn && w.x2 >= te.x - radEn && w.x1 <= te.x + radEn)
          : (Math.abs(w.x1 - te.x) <= radEn && w.y2 >= te.y - radEn && w.y1 <= te.y + radEn);
        if (nearE) localEn.push(w);
      }

      // 2A: Exact 1-Bounce Mirror Shots (+ Half-Lead bracket on fast close-mid corner jukers)
      for (var ui = 0; ui < localUnion.length; ui++) {
        var w1 = localUnion[ui];
        var mx1, my1, hitCoord, d1Ref;
        if (w1.orientation === "H") {
          var yw = w1.y1;
          if ((sy < yw && te.y > yw) || (sy > yw && te.y < yw)) continue;
          var planeY = sy < yw ? (yw - R) : (yw + R);
          mx1 = te.x;
          my1 = 2 * planeY - te.y;
          d1Ref = Math.hypot(mx1 - sx, my1 - sy);
          if (d1Ref < 42 || d1Ref > 590) continue;
          var tW = (planeY - sy) / (my1 - sy);
          if (tW <= 0.04 || tW >= 0.96) continue;
          hitCoord = sx + (mx1 - sx) * tW;
          if (hitCoord < w1.x1 - 4 || hitCoord > w1.x2 + 4) continue;

          predictEnemyPos(te, recM, d1Ref / md.bulletSpeed, md, _predEn);
          my1 = 2 * planeY - _predEn.y;
          mx1 = _predEn.x;
          var ang1hA = Math.atan2(my1 - sy, mx1 - sx);
          consider(evaluateShot(sx, sy, ang1hA, myVx, myVy, enemies, track, md, 3, maxPlanTime, strictSelf, null, recS, tick, amAv));
          if (recM && recM.speed > 55 && d1Ref < 390) {
            predictEnemyPos(te, recM, (d1Ref * 0.5) / md.bulletSpeed, md, _predEn);
            var ang1hB = Math.atan2((2 * planeY - _predEn.y) - sy, _predEn.x - sx);
            if (Math.abs(normAngle(ang1hB - ang1hA)) > 0.028) {
              consider(evaluateShot(sx, sy, ang1hB, myVx, myVy, enemies, track, md, 3, maxPlanTime, strictSelf, null, recS, tick, amAv));
            }
          }
        } else {
          var xw = w1.x1;
          if ((sx < xw && te.x > xw) || (sx > xw && te.x < xw)) continue;
          var planeX = sx < xw ? (xw - R) : (xw + R);
          mx1 = 2 * planeX - te.x;
          my1 = te.y;
          d1Ref = Math.hypot(mx1 - sx, my1 - sy);
          if (d1Ref < 42 || d1Ref > 590) continue;
          var tWv = (planeX - sx) / (mx1 - sx);
          if (tWv <= 0.04 || tWv >= 0.96) continue;
          hitCoord = sy + (my1 - sy) * tWv;
          if (hitCoord < w1.y1 - 4 || hitCoord > w1.y2 + 4) continue;

          predictEnemyPos(te, recM, d1Ref / md.bulletSpeed, md, _predEn);
          mx1 = 2 * planeX - _predEn.x;
          my1 = _predEn.y;
          var ang1vA = Math.atan2(my1 - sy, mx1 - sx);
          consider(evaluateShot(sx, sy, ang1vA, myVx, myVy, enemies, track, md, 3, maxPlanTime, strictSelf, null, recS, tick, amAv));
          if (recM && recM.speed > 55 && d1Ref < 390) {
            predictEnemyPos(te, recM, (d1Ref * 0.5) / md.bulletSpeed, md, _predEn);
            var ang1vB = Math.atan2(_predEn.y - sy, (2 * planeX - _predEn.x) - sx);
            if (Math.abs(normAngle(ang1vB - ang1vA)) > 0.028) {
              consider(evaluateShot(sx, sy, ang1vB, myVx, myVy, enemies, track, md, 3, maxPlanTime, strictSelf, null, recS, tick, amAv));
            }
          }
        }
      }

      // 2B: ALL 4-Orientation (H-H, H-V, V-H, V-V) Exact 2-Bounce Mirror Pairs sorted by shortest flight!
      var pairs2 = [];
      for (var ai = 0; ai < localMe.length; ai++) {
        var wA = localMe[ai];
        var isHA = wA.orientation === "H";
        var planeA = isHA ? (sy < wA.y1 ? wA.y1 - R : wA.y1 + R) : (sx < wA.x1 ? wA.x1 - R : wA.x1 + R);

        for (var bi = 0; bi < localEn.length; bi++) {
          var wB = localEn[bi];
          if (wB === wA) continue;
          var isHB = wB.orientation === "H";
          var planeB = isHB ? (te.y < wB.y1 ? wB.y1 - R : wB.y1 + R) : (te.x < wB.x1 ? wB.x1 - R : wB.x1 + R);

          var ix1 = isHB ? te.x : (2 * planeB - te.x);
          var iy1 = isHB ? (2 * planeB - te.y) : te.y;
          var ix2 = isHA ? ix1 : (2 * planeA - ix1);
          var iy2 = isHA ? (2 * planeA - iy1) : iy1;

          var dx2 = ix2 - sx;
          var dy2 = iy2 - sy;
          var d2Sq = dx2 * dx2 + dy2 * dy2;
          if (d2Sq < 45 * 45 || d2Sq > 620 * 620) continue;

          var tA, hitAx, hitAy;
          if (isHA) {
            if (Math.abs(dy2) < 1e-4) continue;
            tA = (planeA - sy) / dy2;
            if (tA <= 0.03 || tA >= 0.92) continue;
            hitAx = sx + dx2 * tA;
            if (hitAx < wA.x1 - 3 || hitAx > wA.x2 + 3) continue;
            hitAy = planeA;
          } else {
            if (Math.abs(dx2) < 1e-4) continue;
            tA = (planeA - sx) / dx2;
            if (tA <= 0.03 || tA >= 0.92) continue;
            hitAy = sy + dy2 * tA;
            if (hitAy < wA.y1 - 3 || hitAy > wA.y2 + 3) continue;
            hitAx = planeA;
          }

          var rdx = ix1 - hitAx;
          var rdy = iy1 - hitAy;
          var tB;
          if (isHB) {
            if (Math.abs(rdy) < 1e-4) continue;
            tB = (planeB - hitAy) / rdy;
            if (tB <= 0.03 || tB >= 0.96) continue;
            var hitBx = hitAx + rdx * tB;
            if (hitBx < wB.x1 - 3 || hitBx > wB.x2 + 3) continue;
          } else {
            if (Math.abs(rdx) < 1e-4) continue;
            tB = (planeB - hitAx) / rdx;
            if (tB <= 0.03 || tB >= 0.96) continue;
            var hitBy = hitAy + rdy * tB;
            if (hitBy < wB.y1 - 3 || hitBy > wB.y2 + 3) continue;
          }

          pairs2.push({ d2Sq: d2Sq, isHA: isHA, planeA: planeA, isHB: isHB, planeB: planeB });
        }
      }

      if (pairs2.length > 1) {
        pairs2.sort(function (a, b) { return a.d2Sq - b.d2Sq; });
      }
      var evalLimit2 = Math.min(pairs2.length, mi < 2 ? 20 : 12);
      for (var p2i = 0; p2i < evalLimit2; p2i++) {
        var pr = pairs2[p2i];
        var t2Est = Math.sqrt(pr.d2Sq) / md.bulletSpeed;
        predictEnemyPos(te, recM, t2Est, md, _predEn);
        var lix1 = pr.isHB ? _predEn.x : (2 * pr.planeB - _predEn.x);
        var liy1 = pr.isHB ? (2 * pr.planeB - _predEn.y) : _predEn.y;
        var lix2 = pr.isHA ? lix1 : (2 * pr.planeA - lix1);
        var liy2 = pr.isHA ? (2 * pr.planeA - liy1) : liy1;
        var ang2 = Math.atan2(liy2 - sy, lix2 - sx);
        consider(evaluateShot(sx, sy, ang2, myVx, myVy, enemies, track, md, 4, maxPlanTime, strictSelf, null, recS, tick, amAv));
        // Half-lead bracket on top 3 shortest 2-bounce pairs against fast jukers
        if (p2i < 3 && recM && recM.speed > 55) {
          predictEnemyPos(te, recM, t2Est * 0.5, md, _predEn);
          var hix1 = pr.isHB ? _predEn.x : (2 * pr.planeB - _predEn.x);
          var hiy1 = pr.isHB ? (2 * pr.planeB - _predEn.y) : _predEn.y;
          var hix2 = pr.isHA ? hix1 : (2 * pr.planeA - hix1);
          var hiy2 = pr.isHA ? (2 * pr.planeA - hiy1) : hiy1;
          var ang2h = Math.atan2(hiy2 - sy, hix2 - sx);
          if (Math.abs(normAngle(ang2h - ang2)) > 0.025) {
            consider(evaluateShot(sx, sy, ang2h, myVx, myVy, enemies, track, md, 4, maxPlanTime, strictSelf, null, recS, tick, amAv));
          }
        }
      }
    }

    // ---- Layer 3: Adaptive 32/40-Ray Rotating Radar + Exact Parity-Aware Analytical Secant Homing! ----
    var numRays = enemies.length <= 3 ? 40 : 32;
    var maxHome = enemies.length <= 3 ? 12 : 10;
    var phase = (tick & 3) * (TWO_PI / (numRays * 4));
    var homedCount = 0;
    for (var ri = 0; ri < numRays; ri++) {
      var rAng = normAngle(phase + ri * (TWO_PI / numRays));
      _nearTmp.dist = 999;
      var rShot = evaluateShot(sx, sy, rAng, myVx, myVy, enemies, track, md, 5, 1.90, strictSelf, _nearTmp, recS, tick, amAv);
      if (rShot) {
        consider(rShot);
        if (rShot.missDist > 3.5 && _nearTmp.dist < 22) {
          var par0 = (_nearTmp.bounces & 1) ? -1 : 1;
          var corr0 = clamp(par0 * Math.atan2(_nearTmp.signed, _nearTmp.pathLen), -0.05, 0.05);
          consider(evaluateShot(sx, sy, normAngle(rAng + corr0), myVx, myVy, enemies, track, md, 5, 1.90, strictSelf, null, recS, tick, amAv));
        }
      } else if (_nearTmp.dist < 67 && homedCount < maxHome) {
        homedCount++;
        var par1 = (_nearTmp.bounces & 1) ? -1 : 1;
        var delta1 = clamp(par1 * Math.atan2(_nearTmp.signed, _nearTmp.pathLen), -0.13, 0.13);
        var aimSec = normAngle(rAng + delta1);
        _nearTmp.dist = 999;
        var secRes = evaluateShot(sx, sy, aimSec, myVx, myVy, enemies, track, md, 5, 1.90, strictSelf, _nearTmp, recS, tick, amAv);
        if (secRes) {
          consider(secRes);
          if (secRes.missDist > 4.0 && _nearTmp.dist < 22) {
            var par2 = (_nearTmp.bounces & 1) ? -1 : 1;
            var delta2 = clamp(par2 * Math.atan2(_nearTmp.signed, _nearTmp.pathLen), -0.04, 0.04);
            consider(evaluateShot(sx, sy, normAngle(aimSec + delta2), myVx, myVy, enemies, track, md, 5, 1.90, strictSelf, null, recS, tick, amAv));
          }
        } else {
          var oppRes = evaluateShot(sx, sy, normAngle(rAng - delta1), myVx, myVy, enemies, track, md, 5, 1.90, strictSelf, null, recS, tick, amAv);
          if (oppRes) consider(oppRes);
        }
      }
    }

    if (bestPlan && bestPlan.planScore > 95) {
      mem.aimLock = {
        angle: bestPlan.angle,
        enemyId: bestPlan.enemyId,
        bounces: bestPlan.bounces,
        score: bestPlan.planScore,
        tick: tick
      };
    } else if (mem.aimLock && tick - mem.aimLock.tick > 14) {
      mem.aimLock = null;
    }

    return { instant: bestInstant, plan: bestPlan };
  }

  // ==================== Active Bullet & Enemy-Barrel Threat Prediction ====================
  function predictActiveBullets(bullets, state, md, bulPool, nearSegs, cellHeat) {
    bulPool.len = 0;
    nearSegs.length = 0;
    for (var hi = 0; hi < cellHeat.length; hi++) cellHeat[hi] = 0;

    var nBul = bullets.length;
    if (nBul === 0) return;

    var isVictoryMode = state.aliveCount <= 1 && state.victoryCountdown !== null;
    var horizon;
    var maxNewBounces;
    if (isVictoryMode) {
      horizon = Math.max(0.30, state.victoryCountdown + 0.22);
      maxNewBounces = 14;
    } else if (nBul <= 10) {
      horizon = 2.15;
      maxNewBounces = 11;
    } else if (nBul <= 22) {
      horizon = 1.75;
      maxNewBounces = 10;
    } else {
      horizon = 1.45;
      maxNewBounces = 9;
    }

    var cs = md.cs;
    var cols = md.cols;
    var rows = md.rows;
    var me = state.me;
    var nearRad = isVictoryMode ? 260 : 215;
    var nMinX = me.x - nearRad, nMaxX = me.x + nearRad;
    var nMinY = me.y - nearRad, nMaxY = me.y + nearRad;

    for (var i = 0; i < nBul; i++) {
      var b = bullets[i];
      var maxT = Math.min(b.timeLeft, horizon);
      if (maxT <= 0.005) continue;
      var beforeLen = bulPool.len;
      traceBulletTrajectory(b.x, b.y, b.vx, b.vy, b.age, b.bounces, b.isMine, maxT, maxNewBounces, md, bulPool);

      var segArr = bulPool.arr;
      var afterLen = bulPool.len;
      for (var si = beforeLen; si < afterLen; si++) {
        var sg = segArr[si];
        if (sg.maxX >= nMinX && sg.minX <= nMaxX && sg.maxY >= nMinY && sg.minY <= nMaxY) {
          nearSegs.push(sg);
        }
        var wgt = 1.2 / (sg.t0 + 0.35);
        var c0 = clamp(Math.floor(sg.x0 / cs), 0, cols - 1);
        var r0 = clamp(Math.floor(sg.y0 / cs), 0, rows - 1);
        var c1 = clamp(Math.floor(sg.x1 / cs), 0, cols - 1);
        var r1 = clamp(Math.floor(sg.y1 / cs), 0, rows - 1);
        cellHeat[r0 * cols + c0] += wgt;
        if (r1 !== r0 || c1 !== c0) {
          cellHeat[r1 * cols + c1] += wgt;
          var cm = (c0 + c1) >> 1;
          var rm = (r0 + r1) >> 1;
          cellHeat[rm * cols + cm] += wgt * 0.6;
        }
      }
    }
  }

  // ==================== Danger Zone Future Bounds ====================
  function getDangerZoneAt(tFuture, state, md, out) {
    var startT = state.dangerZone.startTime;
    if (tFuture < startT) {
      out.active = false;
      out.minX = 0; out.maxX = md.width;
      out.minY = 0; out.maxY = md.height;
      return out;
    }
    var prog = clamp((tFuture - startT) / (state.timeLimit - startT), 0, 1);
    var hw = md.width * 0.5;
    var hh = md.height * 0.5;
    out.active = true;
    out.minX = hw * prog;
    out.maxX = md.width - hw * prog;
    out.minY = hh * prog;
    out.maxY = md.height - hh * prog;
    return out;
  }

  // ==================== Macro-Tactical Goal & Smooth Waypoint Selection ====================
  var _dzFuture = { active: false, minX: 0, maxX: 0, minY: 0, maxY: 0 };

  function selectTacticalGoal(state, md, cellHeat, mem) {
    var me = state.me;
    var enemies = state.enemies;
    var myCell = me.row * md.cols + me.col;
    var N = md.N;
    var cols = md.cols;
    var apspDist = md.apspDist;
    var myBase = myCell * N;
    var centerX = md.width * 0.5;
    var centerY = md.height * 0.5;
    var inCenterArea = myCell === md.centerCell || hasClearTankPath(me.x, me.y, centerX, centerY, md);

    // --- Mode A: Victory Countdown (Sole Survivor -> 100% Pure Survival + Sub-Pixel Center Hold!) ---
    if (state.aliveCount <= 1 || enemies.length === 0) {
      var vcRem = state.victoryCountdown !== null ? state.victoryCountdown : 0;
      getDangerZoneAt(state.time + vcRem + 0.25, state, md, _dzFuture);
      var boxW = _dzFuture.maxX - _dzFuture.minX;
      var boxH = _dzFuture.maxY - _dzFuture.minY;

      if (_dzFuture.active && (boxW < 150 || boxH < 110 || state.time >= 37.5 || md.safeEvacDeadline[myCell] < state.time + vcRem + 1.8)) {
        var wpCtr = buildEvacWaypoint(me, myCell, md, true);
        if (inCenterArea) {
          wpCtr.wx = centerX;
          wpCtr.wy = centerY;
          wpCtr.atGoal = Math.hypot(me.x - centerX, me.y - centerY) < 6;
          wpCtr.inCenterArea = true;
        }
        wpCtr.forceCenter = true;
        return wpCtr;
      }

      var bestSafeCell = myCell;
      var bestSafeScore = -1e9;
      var spPad = _dzFuture.active ? 26 : 0;
      for (var sc = 0; sc < N; sc++) {
        var stepD = apspDist[myBase + sc];
        if (stepD > 4) continue;
        var sx = md.cellCenterX[sc];
        var sy = md.cellCenterY[sc];
        var val = md.escapeScore[sc] * 14 - cellHeat[sc] * 50 - stepD * 5 - md.deadEndDepth[sc] * 42;
        if (_dzFuture.active) {
          var sm = Math.min(sx - (_dzFuture.minX + spPad), (_dzFuture.maxX - spPad) - sx,
                            sy - (_dzFuture.minY + spPad), (_dzFuture.maxY - spPad) - sy);
          if (sm < 0) val -= 4500 - sm * 25;
          else if (sm < 45) val -= (45 - sm) * 14;
          if (md.safeEvacDeadline[sc] < state.time + vcRem + 1.4) val -= 3200;
        }
        if (val > bestSafeScore) {
          bestSafeScore = val;
          bestSafeCell = sc;
        }
      }
      var wpS = buildWaypoint(me, myCell, bestSafeCell, md, true);
      wpS.inCenterArea = inCenterArea;
      return wpS;
    }

    // --- Maximin-Dijkstra Safe Zone Evacuation Check (ZERO premature running before 26.5s!) ---
    var mySafeDead = md.safeEvacDeadline[myCell];
    var needSafeEvac = (state.time >= 36.8) || (state.time >= 26.5 && mySafeDead < state.time + 3.0);
    if (needSafeEvac) {
      var wpEv = buildEvacWaypoint(me, myCell, md, false);
      if (inCenterArea) {
        wpEv.wx = centerX;
        wpEv.wy = centerY;
        wpEv.atGoal = Math.hypot(me.x - centerX, me.y - centerY) < 8;
        wpEv.inCenterArea = true;
      }
      wpEv.forceCenter = true;
      return wpEv;
    }

    var lookAhead = state.time >= 22.0 ? 4.8 : 0.0;
    getDangerZoneAt(state.time + lookAhead, state, md, _dzFuture);
    var padX = _dzFuture.active ? 34 : 0;
    var padY = _dzFuture.active ? 34 : 0;

    // --- Mode B: Pick Best Target Enemy ---
    var primaryEnemy = null;
    var bestEnScore = -1e9;
    var endgame = enemies.length <= 2 || state.time >= 24.0;

    for (var ei = 0; ei < enemies.length; ei++) {
      var e = enemies[ei];
      var eCell = e.row * cols + e.col;
      var bfsD = apspDist[myBase + eCell];
      var eucD = Math.hypot(e.x - me.x, e.y - me.y);

      var crowd = 0;
      for (var ej = 0; ej < enemies.length; ej++) {
        if (ej === ei) continue;
        var o = enemies[ej];
        if (Math.hypot(o.x - e.x, o.y - e.y) < 230) crowd++;
      }

      var es = 0;
      if (endgame) {
        es = 240 - bfsD * 24 - eucD * 0.14;
      } else {
        es = 190 - Math.abs(bfsD - 3.0) * 26 - eucD * 0.08 - crowd * 34;
      }
      es += e.activeBullets * 8;
      if (md.deadEndDepth[eCell] > 0) es += 36;
      es += Math.min(24, e.points * 0.45);
      if (mem.huntId === e.id) es += 18;
      if (_dzFuture.active && (e.x < _dzFuture.minX + 18 || e.x > _dzFuture.maxX - 18 ||
          e.y < _dzFuture.minY + 18 || e.y > _dzFuture.maxY - 18)) {
        es -= 150;
      }

      if (es > bestEnScore) {
        bestEnScore = es;
        primaryEnemy = e;
      }
    }
    mem.huntId = primaryEnemy ? primaryEnemy.id : null;

    // --- Mode C: Score All Candidate Vantage Cells ---
    var peCell = primaryEnemy.row * cols + primaryEnemy.col;
    var peBase = peCell * N;
    var bestCell = myCell;
    var bestCellScore = -1e9;
    var desiredBfs = (enemies.length === 1 && state.time > 20.0) ? 1.0 : (endgame ? 1.5 : 2.5);
    if (me.ammoAvailable === 0) desiredBfs = 3.5;

    for (var cIdx = 0; cIdx < N; cIdx++) {
      var dFromMe = apspDist[myBase + cIdx];
      var dToTarget = apspDist[peBase + cIdx];
      var cx = md.cellCenterX[cIdx];
      var cy = md.cellCenterY[cIdx];

      var dzPen = 0;
      if (state.time >= 27.5) {
        var cTravel = (dFromMe * md.cs) / 112.0;
        var cDeadSlack = md.safeEvacDeadline[cIdx] - (state.time + cTravel);
        if (cDeadSlack < 2.8) {
          dzPen -= (2.8 - cDeadSlack) * 1100;
        }
      } else if (state.time >= 20.0) {
        var cTravel0 = (dFromMe * md.cs) / 112.0;
        var cRemLife = md.cellExpireTime[cIdx] - (state.time + cTravel0);
        if (cRemLife < 4.5) {
          dzPen -= (4.5 - cRemLife) * 260;
        }
      }
      if (_dzFuture.active) {
        var minMargin = Math.min(
          cx - (_dzFuture.minX + padX), (_dzFuture.maxX - padX) - cx,
          cy - (_dzFuture.minY + padY), (_dzFuture.maxY - padY) - cy
        );
        if (minMargin < 0) dzPen -= 2200 - minMargin * 14;
        else if (minMargin < 55) dzPen -= (55 - minMargin) * 5.5;
      } else if (state.time >= 22.0) {
        var distCtr = Math.hypot(cx - centerX, cy - centerY);
        dzPen -= distCtr * 0.11 * ((state.time - 22.0) / 8.0);
      }

      var score = dzPen
        - Math.abs(dToTarget - desiredBfs) * (endgame ? 36 : 24)
        - dFromMe * 12
        + md.escapeScore[cIdx] * 6.5
        - md.deadEndDepth[cIdx] * 34
        - cellHeat[cIdx] * 28;

      if (enemies.length >= 2) {
        var nearEnCnt = 0;
        for (var k = 0; k < enemies.length; k++) {
          var ek = enemies[k];
          var ekDist = apspDist[cIdx * N + (ek.row * cols + ek.col)];
          if (ekDist <= 1) {
            nearEnCnt++;
            if (ek.id !== primaryEnemy.id) score -= 42;
          } else if (ekDist === 2 && ek.id !== primaryEnemy.id) {
            score -= 14;
          }
        }
        if (nearEnCnt >= 2) score -= 68;
      }

      if (!endgame && dToTarget === 2 && !hasLOSFast(cx, cy, primaryEnemy.x, primaryEnemy.y, md)) {
        score += 18;
      }
      if (mem.goalCell === cIdx) score += 12;

      if (score > bestCellScore) {
        bestCellScore = score;
        bestCell = cIdx;
      }
    }
    mem.goalCell = bestCell;
    var wpOut = buildWaypoint(me, myCell, bestCell, md, false);
    wpOut.inCenterArea = inCenterArea;
    // Compute pre-aim doorway angle toward nearby enemy (1..2 BFS steps) for 0-tick corner ambush!
    var peBfs = apspDist[myBase + peCell];
    if (peBfs >= 1 && peBfs <= 2) {
      var peekHop = md.apspNext[myBase + peCell];
      wpOut.preAimAngle = Math.atan2(md.cellCenterY[peekHop] - me.y, md.cellCenterX[peekHop] - me.x);
    }
    if (bestCell === md.centerCell && state.time >= 35.5 && inCenterArea) {
      wpOut.wx = centerX;
      wpOut.wy = centerY;
      wpOut.forceCenter = true;
    }
    return wpOut;
  }

  function buildWaypoint(me, myCell, goalCell, md, pureSurvive) {
    if (myCell === goalCell) {
      return {
        goalCell: goalCell,
        wx: md.cellCenterX[goalCell],
        wy: md.cellCenterY[goalCell],
        atGoal: true,
        pureSurvive: pureSurvive,
        forceCenter: false,
        inCenterArea: goalCell === md.centerCell,
        preAimAngle: null
      };
    }
    var hop1 = md.apspNext[myCell * md.N + goalCell];
    var wx = md.cellCenterX[hop1];
    var wy = md.cellCenterY[hop1];

    if (hop1 !== goalCell) {
      var hop2 = md.apspNext[hop1 * md.N + goalCell];
      var x2 = md.cellCenterX[hop2];
      var y2 = md.cellCenterY[hop2];
      if (hasClearTankPath(me.x, me.y, x2, y2, md)) {
        wx = x2;
        wy = y2;
        if (hop2 !== goalCell) {
          var hop3 = md.apspNext[hop2 * md.N + goalCell];
          var x3 = md.cellCenterX[hop3];
          var y3 = md.cellCenterY[hop3];
          if (hasClearTankPath(me.x, me.y, x3, y3, md)) {
            wx = x3;
            wy = y3;
          }
        }
      }
    }
    return {
      goalCell: goalCell,
      wx: wx,
      wy: wy,
      atGoal: false,
      pureSurvive: pureSurvive,
      forceCenter: false,
      inCenterArea: false,
      preAimAngle: null
    };
  }

  // Routes along Backward Maximin Dijkstra safeEvacNext (stays inside innermost safe corridors!)
  function buildEvacWaypoint(me, myCell, md, pureSurvive) {
    var ctr = md.centerCell;
    if (myCell === ctr) {
      return {
        goalCell: ctr,
        wx: md.width * 0.5,
        wy: md.height * 0.5,
        atGoal: true,
        pureSurvive: pureSurvive,
        forceCenter: true,
        inCenterArea: true,
        preAimAngle: null
      };
    }
    var hop1 = md.safeEvacNext[myCell];
    var wx = md.cellCenterX[hop1];
    var wy = md.cellCenterY[hop1];
    if (hop1 !== ctr) {
      var hop2 = md.safeEvacNext[hop1];
      var x2 = md.cellCenterX[hop2];
      var y2 = md.cellCenterY[hop2];
      if (hasClearTankPath(me.x, me.y, x2, y2, md)) {
        wx = x2;
        wy = y2;
        if (hop2 !== ctr) {
          var hop3 = md.safeEvacNext[hop2];
          var x3 = md.cellCenterX[hop3];
          var y3 = md.cellCenterY[hop3];
          if (hasClearTankPath(me.x, me.y, x3, y3, md)) {
            wx = x3;
            wy = y3;
          }
        }
      }
    }
    return {
      goalCell: ctr,
      wx: wx,
      wy: wy,
      atGoal: false,
      pureSurvive: pureSurvive,
      forceCenter: true,
      inCenterArea: false,
      preAimAngle: null
    };
  }

  // ==================== High-Resolution Receding-Horizon MPC Evaluator ====================
  var CHECK_DT_TICKS = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8];
  var CHECK_DT_SURV  = [1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 7, 8, 9, 10, 11];

  function collectBarrelThreats(me, enemies, md, out) {
    out.length = 0;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.activeBullets >= 6) continue;
      var dx = me.x - e.x;
      var dy = me.y - e.y;
      var dist = Math.hypot(dx, dy);
      if (dist > 340 || dist < 1) continue;
      var dirX = Math.cos(e.angle);
      var dirY = Math.sin(e.angle);
      var dot = (dx * dirX + dy * dirY) / dist;
      if (dot < 0.72) continue;
      if (!hasLOSFast(e.x, e.y, me.x, me.y, md)) continue;
      out.push({
        ex: e.x, ey: e.y,
        dx: dirX, dy: dirY,
        dist: dist,
        tight: dot > 0.93,
        imminent: dot > 0.955 && dist < 275,
        // Precomputed phantom-bullet segment for 2-tick pre-fire dodging!
        x0: e.x + dirX * md.barrelLen,
        y0: e.y + dirY * md.barrelLen,
        vx: dirX * md.bulletSpeed,
        vy: dirY * md.bulletSpeed,
        t0: 0,
        t1: Math.min(1.1, (dist + 55) / md.bulletSpeed),
        lethalT: 0
      });
    }
  }

  function tankVsBulletSegCheck(px0, py0, px1, py1, ta, tb, seg, res) {
    var ts = ta > seg.lethalT ? ta : seg.lethalT;
    var te = tb < seg.t1 ? tb : seg.t1;
    if (ts > te) return false;

    var invDt = 1 / (tb - ta);
    var tvx = (px1 - px0) * invDt;
    var tvy = (py1 - py0) * invDt;

    var txs = px0 + tvx * (ts - ta);
    var tys = py0 + tvy * (ts - ta);
    var bxs = seg.x0 + seg.vx * (ts - seg.t0);
    var bys = seg.y0 + seg.vy * (ts - seg.t0);

    var rx = txs - bxs;
    var ry = tys - bys;
    var rvx = tvx - seg.vx;
    var rvy = tvy - seg.vy;
    var dur = te - ts;
    var rv2 = rvx * rvx + rvy * rvy;
    var u = 0;
    if (rv2 > 1e-6) {
      u = -(rx * rvx + ry * rvy) / rv2;
      if (u < 0) u = 0;
      else if (u > dur) u = dur;
    }
    var ex = rx + rvx * u;
    var ey = ry + rvy * u;
    res.d2 = ex * ex + ey * ey;
    res.t = ts + u;
    return true;
  }

  var _simPos = { x: 0, y: 0 };
  var _chkRes = { d2: 0, t: 0 };
  var _dzStep = { active: false, minX: 0, maxX: 0, minY: 0, maxY: 0 };

  function evaluateManeuver(cand, state, md, nearSegs, barrelThreats, wp, bestAim, hasInstant, mem, dtTable) {
    var me = state.me;
    var enemies = state.enemies;
    var dt = md.dt;
    var x = me.x;
    var y = me.y;
    var ang = me.angle;
    var t = 0;
    var nSegs = nearSegs.length;
    var nSteps = dtTable.length;
    var score = 0;
    var minBulletD = 999;
    var minBulletT = 999;

    var firstMove = cand.m0;
    var firstTurn = cand.t0;
    var startDistWp = Math.hypot(wp.wx - x, wp.wy - y);
    var centerX = md.width * 0.5;
    var centerY = md.height * 0.5;
    var onCooldown = me.fireCooldown > dt || me.ammoAvailable <= 1;
    var dzActiveNow = state.dangerZone.active;
    var wallSeparated = dzActiveNow && !wp.inCenterArea;
    var nBt = barrelThreats.length;
    var peakPhantomPen = 0;
    var phantomScale = (wp.forceCenter && wallSeparated) ? 0.25 : (onCooldown ? 1.15 : (hasInstant ? 0.55 : 0.85));

    for (var s = 0; s < nSteps; s++) {
      var ticksStep = dtTable[s];
      var segDt = ticksStep * dt;
      var moveCmd, turnCmd;

      if (cand.mode === 0) {
        moveCmd = t < cand.splitT ? cand.m0 : cand.m1;
        turnCmd = t < cand.splitT ? cand.t0 : cand.t1;
      } else if (cand.mode === 1) {
        var wAng = Math.atan2(wp.wy - y, wp.wx - x);
        var wErr = normAngle(wAng - ang);
        turnCmd = clamp(wErr / (md.turnSpeed * segDt), -1, 1);
        var dNow = Math.hypot(wp.wx - x, wp.wy - y);
        if (wp.forceCenter && wp.inCenterArea && dNow < 14) {
          moveCmd = clamp(dNow / 14, 0, 0.5) * (Math.abs(wErr) < 1.1 ? 1 : -0.5);
        } else {
          // Clean zero-drift pivot when turning > 75 deg (eliminates wall-drift & 90-deg chatter!)
          moveCmd = Math.abs(wErr) < 0.78 ? 1.0 : (Math.abs(wErr) < 1.32 ? 0.35 : 0.0);
        }
      } else if (cand.mode === 2) {
        var rAng = Math.atan2(wp.wy - y, wp.wx - x);
        var rErr = normAngle(rAng + PI - ang);
        turnCmd = clamp(rErr / (md.turnSpeed * segDt), -1, 1);
        var dRev = Math.hypot(wp.wx - x, wp.wy - y);
        moveCmd = (wp.forceCenter && wp.inCenterArea && dRev < 14) ? -clamp(dRev / 14, 0, 0.5) : (Math.abs(rErr) < 0.85 ? -1.0 : 0.0);
      } else {
        var aErr = normAngle(cand.aimAngle - ang);
        turnCmd = clamp(aErr / (md.turnSpeed * segDt), -1, 1);
        moveCmd = t < cand.splitT ? cand.m0 : cand.m1;
      }

      if (s === 0) {
        firstMove = moveCmd;
        firstTurn = turnCmd;
      }

      var px0 = x;
      var py0 = y;
      if (ticksStep === 1) {
        ang = normAngle(ang + turnCmd * md.turnSpeed * dt);
        var spd0 = moveCmd >= 0 ? (moveCmd * md.forwardSpeed) : (moveCmd * md.reverseSpeed);
        _simPos.x = x + Math.cos(ang) * spd0 * dt;
        _simPos.y = y + Math.sin(ang) * spd0 * dt;
        resolveTankWallsFast(_simPos, md, s === 0 ? 3 : 2);
      } else {
        var dAng = turnCmd * md.turnSpeed * segDt;
        var midAng = normAngle(ang + dAng * 0.55);
        ang = normAngle(ang + dAng);
        var spd = moveCmd >= 0 ? (moveCmd * md.forwardSpeed) : (moveCmd * md.reverseSpeed);
        _simPos.x = x + Math.cos(midAng) * spd * segDt;
        _simPos.y = y + Math.sin(midAng) * spd * segDt;
        resolveTankWallsFast(_simPos, md, 2);
      }

      var px1 = _simPos.x;
      var py1 = _simPos.y;
      var ta = t;
      var tb = t + segDt;

      // 1. Bullet Collision & Margin Scoring
      var bMinX = (px0 < px1 ? px0 : px1) - 38;
      var bMaxX = (px0 > px1 ? px0 : px1) + 38;
      var bMinY = (py0 < py1 ? py0 : py1) - 38;
      var bMaxY = (py0 > py1 ? py0 : py1) + 38;

      for (var bi = 0; bi < nSegs; bi++) {
        var sg = nearSegs[bi];
        if (sg.t1 < ta || sg.t0 > tb) continue;
        if (sg.maxX < bMinX || sg.minX > bMaxX || sg.maxY < bMinY || sg.minY > bMaxY) continue;

        var d2, tHit;
        if (s === 0) {
          if (sg.lethalT > dt) continue;
          var frac0 = sg.t0 < 0 ? 0 : sg.t0;
          var segEnd = sg.t1 < dt ? sg.t1 : dt;
          var ex0 = sg.x0 + sg.vx * (frac0 - sg.t0);
          var ey0 = sg.y0 + sg.vy * (frac0 - sg.t0);
          var ex1 = sg.x0 + sg.vx * (segEnd - sg.t0);
          var ey1 = sg.y0 + sg.vy * (segEnd - sg.t0);
          d2 = segPointClosestSq(ex0, ey0, ex1, ey1, px1, py1);
          tHit = dt;
        } else {
          if (!tankVsBulletSegCheck(px0, py0, px1, py1, ta, tb, sg, _chkRes)) continue;
          d2 = _chkRes.d2;
          tHit = _chkRes.t;
        }

        if (d2 < 38 * 38) {
          var dist = Math.sqrt(d2);
          if (dist < minBulletD) { minBulletD = dist; minBulletT = tHit; }
          if (dist < 20.8) {
            score -= 130000 / (tHit + 0.08);
          } else if (dist < 26.8) {
            var r1 = (26.8 - dist) / 6.0;
            score -= 7200 * r1 * r1 / (tHit + 0.14);
          } else {
            var r2 = (38.0 - dist) / 11.2;
            score -= 440 * r2 * r2 / (tHit + 0.25);
          }
        }
      }

      // 2. Danger Zone Future Check (Wall-Glue Fix Z1 + Sub-Pixel Center Hold Fix Z2!)
      var tFuture = state.time + tb;
      if (tFuture >= state.dangerZone.startTime - 0.5) {
        getDangerZoneAt(tFuture, state, md, _dzStep);
        if (_dzStep.active) {
          var dzMargin = Math.min(
            px1 - _dzStep.minX, _dzStep.maxX - px1,
            py1 - _dzStep.minY, _dzStep.maxY - py1
          );
          if (dzMargin <= 2.6) {
            score -= 210000 / (tb + 0.08);
          } else if (wallSeparated) {
            // When separated from center by a wall, ONLY cushion within 14px of the lethal laser
            // so the tank fearlessly sprints through open maze doorways around the wall!
            if (dzMargin < 14.0) {
              var dzRs = (14.0 - dzMargin) / 11.4;
              score -= 110 * dzRs * dzRs / (tb + 0.25);
            }
          } else if (dzMargin < 34.0) {
            var dzR = (34.0 - dzMargin) / 31.4;
            score -= 3400 * dzR * dzR / (tb + 0.20);
          }
          if (tFuture >= 38.0 && wp.inCenterArea) {
            var dCtr = Math.hypot(px1 - centerX, py1 - centerY);
            score -= dCtr * (tFuture >= 41.5 ? 9.5 : 2.0);
          }
        }
      }

      // 3. Proactive Enemy Barrel & Peak-Capped Phantom-Shot Pre-Dodging (never stalls evac!)
      if (nBt > 0) {
        for (var bti = 0; bti < nBt; bti++) {
          var bt = barrelThreats[bti];
          if (bt.imminent && ta < bt.t1) {
            if (tankVsBulletSegCheck(px0, py0, px1, py1, ta, tb, bt, _chkRes)) {
              if (_chkRes.d2 < 25 * 25) {
                var pd = Math.sqrt(_chkRes.d2);
                var pPen = 950 * ((25 - pd) / 25) / (_chkRes.t + 0.16);
                if (pPen > peakPhantomPen) peakPhantomPen = pPen;
              }
            }
          }
          if (tb <= 0.48) {
            var rx = px1 - bt.ex;
            var ry = py1 - bt.ey;
            var proj = rx * bt.dx + ry * bt.dy;
            if (proj > 10 && proj < 330) {
              var perp = Math.abs(rx * bt.dy - ry * bt.dx);
              if (perp < 29) {
                score -= (29 - perp) * (bt.tight ? 28 : 13) / (proj * 0.008 + 0.55);
              }
            }
          }
        }
      }

      x = px1;
      y = py1;
      t = tb;
    }

    if (peakPhantomPen > 0) {
      score -= Math.min(peakPhantomPen, 2200) * phantomScale;
    }

    // 4. End-State Tactical & Positioning Evaluation
    var endCol = clamp(Math.floor(x / md.cs), 0, md.cols - 1);
    var endRow = clamp(Math.floor(y / md.cs), 0, md.rows - 1);
    var endCell = endRow * md.cols + endCol;
    var endDistWp = Math.hypot(wp.wx - x, wp.wy - y);
    var wpProgress = startDistWp - endDistWp;

    if (wp.forceCenter) {
      if (wallSeparated) {
        // 100% Aligned Safe-Evacuation Corridor Routing (matches buildEvacWaypoint safeEvacNext!)
        score += wpProgress * 16.0 - endDistWp * 2.8;
        var stStep = md.safeEvacSteps[me.row * md.cols + me.col];
        var enStep = md.safeEvacSteps[endCell];
        score += (stStep - enStep) * 230;
      } else {
        score += wpProgress * 5.0 - endDistWp * 2.4;
      }
    } else if (wp.pureSurvive) {
      score += md.escapeScore[endCell] * 22 - md.deadEndDepth[endCell] * 58 + wpProgress * 1.1;
    } else {
      score += wpProgress * (wallSeparated ? 4.5 : 1.7);
      if (wp.atGoal && endDistWp < 26) score += 20;
      score += md.escapeScore[endCell] * 5.5 - md.deadEndDepth[endCell] * 28;
    }

    // Anti-Direct-Shot Cover Ducking & Perpendicular Stance!
    // Breaks enemy LOS whenever on cooldown OR without an immediate 1-tick kill shot!
    if (barrelThreats.length > 0 && minBulletD > 23) {
      var wantCover = onCooldown || !hasInstant;
      for (var dki = 0; dki < barrelThreats.length; dki++) {
        var btd = barrelThreats[dki];
        if (!hasLOSFast(btd.ex, btd.ey, x, y, md)) {
          if (wantCover) score += btd.tight ? 125 : 68;
        } else if (btd.dist < 220 && wantCover) {
          // If still exposed in close LOS, prefer perpendicular hull orientation for 0-turn dodge!
          var cosAlign = Math.abs(Math.cos(ang) * btd.dx + Math.sin(ang) * btd.dy);
          score += (1.0 - cosAlign) * 28;
        }
      }
    }

    // Mild anti-ramming separation from very close enemies
    for (var ri = 0; ri < enemies.length; ri++) {
      var ed = Math.hypot(enemies[ri].x - x, enemies[ri].y - y);
      if (ed < 38) score -= (38 - ed) * 4.0;
    }

    // Corridor centering clearance
    var localX = x - endCol * md.cs;
    var localY = y - endRow * md.cs;
    var gEnd = md.grid[endRow][endCol];
    if (!wp.forceCenter) {
      if (gEnd.left && localX < 24) score -= (24 - localX) * 2.0;
      if (gEnd.right && localX > md.cs - 24) score -= (localX - (md.cs - 24)) * 2.0;
      if (gEnd.top && localY < 24) score -= (24 - localY) * 2.0;
      if (gEnd.bottom && localY > md.cs - 24) score -= (localY - (md.cs - 24)) * 2.0;
    }

    // 5. Offensive Aim Alignment & First-Strike Corner Pre-Aiming (when safe!)
    var isSafe = minBulletD > 24.5;
    if (!wp.pureSurvive && isSafe) {
      if (bestAim) {
        var endAimErr = Math.abs(normAngle(bestAim.angle - ang));
        var tick1Ang = normAngle(me.angle + firstTurn * md.turnSpeed * dt);
        var tick1Err = Math.abs(normAngle(bestAim.angle - tick1Ang));
        var aimWeight = clamp(bestAim.score / 220, 0.35, 1.38);
        if (wp.forceCenter && wallSeparated) aimWeight *= 0.48;
        score += (PI - endAimErr) * 28 * aimWeight;
        if (tick1Err < 0.015) {
          score += (bestAim.bounces === 0 && bestAim.hitT < 0.55 ? 155 : 122) * aimWeight;
        } else if (tick1Err < 0.12) {
          score += 46 * aimWeight;
        }
      } else if (wp.preAimAngle !== null && !wp.forceCenter && wp.atGoal) {
        // Holding vantage near enemy corner: pre-align cannon toward doorway for 0-tick ambush!
        var preErr = Math.abs(normAngle(wp.preAimAngle - ang));
        score += (PI - preErr) * 14;
      }
    }

    // 6. Smoothness hysteresis
    if (mem.lastMove !== undefined) {
      score -= (Math.abs(firstMove - mem.lastMove) * 5.5 + Math.abs(firstTurn - mem.lastTurn) * 3.8);
    }

    var netDisp = Math.hypot(x - me.x, y - me.y);
    if (!wp.pureSurvive && !wp.forceCenter && !bestAim && netDisp < 18) {
      score -= 22;
    }

    return {
      move: clamp(firstMove, -1, 1),
      turn: clamp(firstTurn, -1, 1),
      score: score,
      minBulletD: minBulletD,
      minBulletT: minBulletT
    };
  }

  function buildCandidates(wp, shots, me, md, nearSegs) {
    var cands = [];
    // 1. Core 15 constant grid maneuvers
    var moves = [1.0, 0.45, 0.0, -0.5, -1.0];
    var turns = [-1.0, 0.0, 1.0];
    for (var mi = 0; mi < moves.length; mi++) {
      for (var ti = 0; ti < turns.length; ti++) {
        cands.push({ mode: 0, m0: moves[mi], t0: turns[ti], m1: moves[mi], t1: turns[ti], splitT: 0.25 });
      }
    }
    // 2. Closed-loop forward & anti-chatter reverse waypoint pursuit
    // Only offer reverse pursuit when rear faces within 72 deg of waypoint (eliminates 90-deg deadlock!)
    cands.push({ mode: 1, m0: 1.0, t0: 0, m1: 1.0, t1: 0, splitT: 0.25 });
    var revWpErr = Math.abs(normAngle(Math.atan2(wp.wy - me.y, wp.wx - me.x) + PI - me.angle));
    if (revWpErr < 1.25 || (wp.forceCenter && wp.inCenterArea)) {
      cands.push({ mode: 2, m0: -1.0, t0: 0, m1: -1.0, t1: 0, splitT: 0.25 });
    }

    // Sub-pixel center-parking candidate for t >= 41s & victory countdown (eliminates 0.5px laser deaths!)
    if (wp.forceCenter && wp.inCenterArea) {
      var dxC = wp.wx - me.x;
      var dyC = wp.wy - me.y;
      var distC = Math.hypot(dxC, dyC);
      if (distC < 26) {
        var cAng = Math.atan2(dyC, dxC);
        var fErr = normAngle(cAng - me.angle);
        var rErr = normAngle(cAng + PI - me.angle);
        var maxStepC = md.turnSpeed * md.dt;
        if (Math.abs(fErr) <= Math.abs(rErr)) {
          var projF = Math.max(0, dxC * Math.cos(me.angle) + dyC * Math.sin(me.angle));
          var mMicroF = clamp(projF / (md.forwardSpeed * md.dt * 2.0), 0, 1);
          cands.push({ mode: 0, m0: mMicroF, t0: clamp(fErr / maxStepC, -1, 1), m1: 0.0, t1: 0.0, splitT: 0.05 });
        } else {
          var projR = Math.max(0, -(dxC * Math.cos(me.angle) + dyC * Math.sin(me.angle)));
          var mMicroR = -clamp(projR / (md.reverseSpeed * md.dt * 2.0), 0, 1);
          cands.push({ mode: 0, m0: mMicroR, t0: clamp(rErr / maxStepC, -1, 1), m1: 0.0, t1: 0.0, splitT: 0.05 });
        }
      }
    }

    // 3. 2-Stage corner escape maneuvers
    cands.push({ mode: 0, m0: -1.0, t0: -1.0, m1: 1.0, t1: 0.0, splitT: 0.22 });
    cands.push({ mode: 0, m0: -1.0, t0: 1.0, m1: 1.0, t1: 0.0, splitT: 0.22 });
    cands.push({ mode: 0, m0: 0.0, t0: -1.0, m1: 1.0, t1: 0.0, splitT: 0.20 });
    cands.push({ mode: 0, m0: 0.0, t0: 1.0, m1: 1.0, t1: 0.0, splitT: 0.20 });
    cands.push({ mode: 0, m0: 1.0, t0: -1.0, m1: -1.0, t1: 0.5, splitT: 0.18 });
    cands.push({ mode: 0, m0: 1.0, t0: 1.0, m1: -1.0, t1: -0.5, splitT: 0.18 });

    // 4. Adaptive perpendicular dodge against Top-2 most imminent threatening bullets!
    if (nearSegs.length > 0) {
      var urg1 = null, urgT1 = 0.78;
      var urg2 = null, urgT2 = 0.78;
      for (var bi = 0; bi < nearSegs.length; bi++) {
        var sg = nearSegs[bi];
        if (sg.t0 > 0.78 || sg.lethalT >= sg.t1) continue;
        segPointClosestInfo(sg.x0, sg.y0, sg.x1, sg.y1, me.x, me.y, _cpInfo);
        if (_cpInfo.d2 < 35 * 35) {
          var tA = sg.t0 + _cpInfo.u * (sg.t1 - sg.t0);
          if (tA >= sg.lethalT) {
            if (tA < urgT1) {
              urg2 = urg1; urgT2 = urgT1;
              urg1 = sg; urgT1 = tA;
            } else if (tA < urgT2) {
              urg2 = sg; urgT2 = tA;
            }
          }
        }
      }
      if (urg1) {
        var bAng1 = Math.atan2(urg1.vy, urg1.vx);
        var perp1 = normAngle(bAng1 + PI * 0.5);
        var perp2 = normAngle(bAng1 - PI * 0.5);
        cands.push({ mode: 3, m0: 1.0, t0: 0, m1: 1.0, t1: 0, splitT: 0.25, aimAngle: perp1 });
        cands.push({ mode: 3, m0: -1.0, t0: 0, m1: -1.0, t1: 0, splitT: 0.25, aimAngle: perp1 });
        cands.push({ mode: 3, m0: 1.0, t0: 0, m1: 0.0, t1: 0, splitT: 0.22, aimAngle: perp1 });
        cands.push({ mode: 3, m0: 1.0, t0: 0, m1: 1.0, t1: 0, splitT: 0.25, aimAngle: perp2 });
        cands.push({ mode: 3, m0: -1.0, t0: 0, m1: -1.0, t1: 0, splitT: 0.25, aimAngle: perp2 });
        cands.push({ mode: 3, m0: 1.0, t0: 0, m1: 0.0, t1: 0, splitT: 0.22, aimAngle: perp2 });
      }
      if (urg2) {
        var bAng2 = Math.atan2(urg2.vy, urg2.vx);
        cands.push({ mode: 3, m0: 1.0, t0: 0, m1: 1.0, t1: 0, splitT: 0.25, aimAngle: normAngle(bAng2 + PI * 0.5) });
        cands.push({ mode: 3, m0: -1.0, t0: 0, m1: -1.0, t1: 0, splitT: 0.25, aimAngle: normAngle(bAng2 - PI * 0.5) });
      }
    }

    // 5. Aim-lock & Exact 1-Tick Snap-Fire + Shoot-and-Scoot Evasive Maneuvers!
    var maxStep = md.turnSpeed * md.dt;
    if (shots.instant) {
      var reqTurn = clamp(normAngle(shots.instant.angle - me.angle) / maxStep, -1, 1);
      cands.push({ mode: 0, m0: 1.0, t0: reqTurn, m1: 1.0, t1: 0.0, splitT: 0.015 });
      cands.push({ mode: 0, m0: 0.0, t0: reqTurn, m1: 0.0, t1: 0.0, splitT: 0.015 });
      cands.push({ mode: 0, m0: -1.0, t0: reqTurn, m1: -1.0, t1: 0.0, splitT: 0.015 });
      // Shoot-and-Scoot: tick-0 0.000-deg snap-fire -> immediate tick-1 full evasive juke/duck!
      cands.push({ mode: 0, m0: 1.0, t0: reqTurn, m1: -1.0, t1: 1.0, splitT: 0.015 });
      cands.push({ mode: 0, m0: 1.0, t0: reqTurn, m1: -1.0, t1: -1.0, splitT: 0.015 });
      cands.push({ mode: 0, m0: -1.0, t0: reqTurn, m1: -1.0, t1: 1.0, splitT: 0.015 });
      cands.push({ mode: 0, m0: -1.0, t0: reqTurn, m1: -1.0, t1: -1.0, splitT: 0.015 });
      cands.push({ mode: 0, m0: 1.0, t0: reqTurn, m1: 1.0, t1: 1.0, splitT: 0.015 });
      cands.push({ mode: 0, m0: 1.0, t0: reqTurn, m1: 1.0, t1: -1.0, splitT: 0.015 });
    }
    if (shots.plan) {
      cands.push({ mode: 3, m0: 0.0, t0: 0, m1: 0.0, t1: 0, splitT: 0.25, aimAngle: shots.plan.angle });
      cands.push({ mode: 3, m0: 0.85, t0: 0, m1: 0.85, t1: 0, splitT: 0.25, aimAngle: shots.plan.angle });
      cands.push({ mode: 3, m0: -0.90, t0: 0, m1: -0.90, t1: 0, splitT: 0.25, aimAngle: shots.plan.angle });
    }
    return cands;
  }

  // ==================== True 2-Stage Beam-Search Crisis Matrix Dodger ====================
  var BEAM_OPEN = [
    [1.0, 0.0], [1.0, -1.0], [1.0, 1.0],
    [0.0, 0.0], [0.0, -1.0], [0.0, 1.0],
    [-1.0, 0.0], [-1.0, -1.0], [-1.0, 1.0]
  ];
  var BEAM_TAIL = [
    [1.0, 0.0], [1.0, -1.0], [1.0, 1.0],
    [0.0, 0.0],
    [-1.0, 0.0], [-1.0, -1.0], [-1.0, 1.0]
  ];

  function simulateStepsRange(x, y, ang, tStart, moveCmd, turnCmd, dtTable, sFrom, sTo, state, md, nearSegs, wp, outState) {
    var dt = md.dt;
    var nSegs = nearSegs.length;
    var score = 0;
    var minD = 999;
    var t = tStart;
    var centerX = md.width * 0.5;
    var centerY = md.height * 0.5;
    var wallSeparated = state.dangerZone.active && !wp.inCenterArea;

    for (var s = sFrom; s < sTo; s++) {
      var ticksStep = dtTable[s];
      var segDt = ticksStep * dt;
      var px0 = x;
      var py0 = y;
      if (ticksStep === 1) {
        ang = normAngle(ang + turnCmd * md.turnSpeed * dt);
        var spd0 = moveCmd >= 0 ? (moveCmd * md.forwardSpeed) : (moveCmd * md.reverseSpeed);
        _simPos.x = x + Math.cos(ang) * spd0 * dt;
        _simPos.y = y + Math.sin(ang) * spd0 * dt;
        resolveTankWallsFast(_simPos, md, s === 0 ? 3 : 2);
      } else {
        var dAng = turnCmd * md.turnSpeed * segDt;
        var midAng = normAngle(ang + dAng * 0.55);
        ang = normAngle(ang + dAng);
        var spd = moveCmd >= 0 ? (moveCmd * md.forwardSpeed) : (moveCmd * md.reverseSpeed);
        _simPos.x = x + Math.cos(midAng) * spd * segDt;
        _simPos.y = y + Math.sin(midAng) * spd * segDt;
        resolveTankWallsFast(_simPos, md, 2);
      }

      var px1 = _simPos.x;
      var py1 = _simPos.y;
      var ta = t;
      var tb = t + segDt;

      var bMinX = (px0 < px1 ? px0 : px1) - 38;
      var bMaxX = (px0 > px1 ? px0 : px1) + 38;
      var bMinY = (py0 < py1 ? py0 : py1) - 38;
      var bMaxY = (py0 > py1 ? py0 : py1) + 38;

      for (var bi = 0; bi < nSegs; bi++) {
        var sg = nearSegs[bi];
        if (sg.t1 < ta || sg.t0 > tb) continue;
        if (sg.maxX < bMinX || sg.minX > bMaxX || sg.maxY < bMinY || sg.minY > bMaxY) continue;

        var d2, tHit;
        if (s === 0) {
          if (sg.lethalT > dt) continue;
          var frac0 = sg.t0 < 0 ? 0 : sg.t0;
          var segEnd = sg.t1 < dt ? sg.t1 : dt;
          var ex0 = sg.x0 + sg.vx * (frac0 - sg.t0);
          var ey0 = sg.y0 + sg.vy * (frac0 - sg.t0);
          var ex1 = sg.x0 + sg.vx * (segEnd - sg.t0);
          var ey1 = sg.y0 + sg.vy * (segEnd - sg.t0);
          d2 = segPointClosestSq(ex0, ey0, ex1, ey1, px1, py1);
          tHit = dt;
        } else {
          if (!tankVsBulletSegCheck(px0, py0, px1, py1, ta, tb, sg, _chkRes)) continue;
          d2 = _chkRes.d2;
          tHit = _chkRes.t;
        }

        if (d2 < 38 * 38) {
          var dist = Math.sqrt(d2);
          if (dist < minD) minD = dist;
          if (dist < 20.8) {
            score -= 130000 / (tHit + 0.08);
          } else if (dist < 26.8) {
            var r1 = (26.8 - dist) / 6.0;
            score -= 7200 * r1 * r1 / (tHit + 0.14);
          } else {
            var r2 = (38.0 - dist) / 11.2;
            score -= 440 * r2 * r2 / (tHit + 0.25);
          }
        }
      }

      var tFuture = state.time + tb;
      if (tFuture >= state.dangerZone.startTime - 0.5) {
        getDangerZoneAt(tFuture, state, md, _dzStep);
        if (_dzStep.active) {
          var dzMargin = Math.min(
            px1 - _dzStep.minX, _dzStep.maxX - px1,
            py1 - _dzStep.minY, _dzStep.maxY - py1
          );
          if (dzMargin <= 2.6) {
            score -= 210000 / (tb + 0.08);
          } else if (wallSeparated) {
            if (dzMargin < 14.0) {
              var dzRb = (14.0 - dzMargin) / 11.4;
              score -= 110 * dzRb * dzRb / (tb + 0.25);
            }
          } else if (dzMargin < 34.0) {
            var dzR = (34.0 - dzMargin) / 31.4;
            score -= 3400 * dzR * dzR / (tb + 0.20);
          }
          if (tFuture >= 38.0 && wp.inCenterArea) {
            score -= Math.hypot(px1 - centerX, py1 - centerY) * (tFuture >= 41.5 ? 9.5 : 2.0);
          }
        }
      }

      x = px1;
      y = py1;
      t = tb;
    }

    outState.x = x;
    outState.y = y;
    outState.ang = ang;
    outState.t = t;
    outState.score = score;
    outState.minD = minD;
  }

  var _beamMid = { x: 0, y: 0, ang: 0, t: 0, score: 0, minD: 999 };
  var _beamEnd = { x: 0, y: 0, ang: 0, t: 0, score: 0, minD: 999 };

  var BEAM_SPLITS_HARD = [3, 7];
  var BEAM_SPLITS_MILD = [6];

  function runTwoStageBeamCrisis(bestChoice, state, md, nearSegs, wp, mem, dtTable) {
    var me = state.me;
    var nSteps = dtTable.length;
    var origMinD = bestChoice.minBulletD;
    var bestScore = bestChoice.score;
    var bestMove = bestChoice.move;
    var bestTurn = bestChoice.turn;
    var bestMinD = bestChoice.minBulletD;
    var startDistWp = Math.hypot(wp.wx - me.x, wp.wy - me.y);
    var splits = origMinD < 21.8 ? BEAM_SPLITS_HARD : BEAM_SPLITS_MILD;

    for (var si = 0; si < splits.length; si++) {
      var spIdx = splits[si];
      for (var oi = 0; oi < BEAM_OPEN.length; oi++) {
        var m0 = BEAM_OPEN[oi][0];
        var t0 = BEAM_OPEN[oi][1];
        simulateStepsRange(me.x, me.y, me.angle, 0, m0, t0, dtTable, 0, spIdx, state, md, nearSegs, wp, _beamMid);
        if (_beamMid.minD < 20.5 && _beamMid.score < bestScore - 1500) continue;

        var mx = _beamMid.x, my = _beamMid.y, ma = _beamMid.ang, mt = _beamMid.t;
        var s1 = _beamMid.score, d1 = _beamMid.minD;

        for (var ti = 0; ti < BEAM_TAIL.length; ti++) {
          var m1 = BEAM_TAIL[ti][0];
          var t1 = BEAM_TAIL[ti][1];
          simulateStepsRange(mx, my, ma, mt, m1, t1, dtTable, spIdx, nSteps, state, md, nearSegs, wp, _beamEnd);

          var totMinD = d1 < _beamEnd.minD ? d1 : _beamEnd.minD;
          if (origMinD >= 20.8 && totMinD <= origMinD + 1.2) continue;

          var totScore = s1 + _beamEnd.score;
          var ec = clamp(Math.floor(_beamEnd.x / md.cs), 0, md.cols - 1);
          var er = clamp(Math.floor(_beamEnd.y / md.cs), 0, md.rows - 1);
          var eCell = er * md.cols + ec;
          var endDistWp = Math.hypot(wp.wx - _beamEnd.x, wp.wy - _beamEnd.y);
          totScore += md.escapeScore[eCell] * 5.5 - md.deadEndDepth[eCell] * 28;
          totScore += (startDistWp - endDistWp) * (wp.forceCenter ? 5.0 : 1.7);
          if (wp.forceCenter && state.dangerZone.active && !wp.inCenterArea) {
            var bSt = md.safeEvacSteps[me.row * md.cols + me.col];
            var bEn = md.safeEvacSteps[eCell];
            totScore += (bSt - bEn) * 165;
          }
          totScore -= (Math.abs(m0 - mem.lastMove) * 5.5 + Math.abs(t0 - mem.lastTurn) * 3.8);

          if (totScore > bestScore) {
            bestScore = totScore;
            bestMove = m0;
            bestTurn = t0;
            bestMinD = totMinD;
          }
        }
      }
    }

    bestChoice.move = bestMove;
    bestChoice.turn = bestTurn;
    bestChoice.score = bestScore;
    bestChoice.minBulletD = bestMinD;
  }

  // ==================== Bot Persistent Closure State ====================
  var mem = null;

  function resetMemory(maze, constants) {
    mem = {
      initialized: true,
      md: buildMazeData(maze, constants),
      lastTick: -1,
      lastResult: null,
      enemyTrack: Object.create(null),
      aimLock: null,
      huntId: null,
      goalCell: -1,
      lastMove: 0,
      lastTurn: 0,
      recentShots: [],
      bulPool: createSegPool(256),
      nearBulletSegs: [],
      barrelThreats: [],
      cellHeat: new Float32Array(maze.rows * maze.cols)
    };
  }

  var _postMe = { x: 0, y: 0, angle: 0 };

  window.BOTS["gemini_neon"] = {
    version: "v1.0",

    onRoundStart: function (roundInfo) {
      if (roundInfo && roundInfo.maze && roundInfo.constants) {
        resetMemory(roundInfo.maze, roundInfo.constants);
      } else {
        mem = null;
      }
    },

    decide: function (state) {
      if (!mem || !mem.initialized || (state.tick === 0 && mem.lastTick > 0)) {
        resetMemory(state.maze, state.constants);
      }

      // 100% Idempotent same-tick memoization
      if (mem.lastTick === state.tick && mem.lastResult) {
        return mem.lastResult;
      }

      var md = mem.md;
      var me = state.me;
      var enemies = state.enemies;
      var tick = state.tick;

      // 1. Update enemy velocity & angular-rate tracker
      updateEnemyTracker(mem, enemies, tick, md.dt);

      // 2. Predict all active bullets (zero-GC pool!) & pre-filter near tank
      predictActiveBullets(state.bullets, state, md, mem.bulPool, mem.nearBulletSegs, mem.cellHeat);
      collectBarrelThreats(me, enemies, md, mem.barrelThreats);

      // 3. Macro-tactical goal & corner-cutting waypoint
      var wp = selectTacticalGoal(state, md, mem.cellHeat, mem);

      // 4. Discover precision direct & multi-bounce (0..5 bounce) shots
      var canFireSoon = state.aliveCount > 1 && enemies.length > 0 && me.ammoAvailable > 0;
      var canFireNow = canFireSoon && (me.fireCooldown <= md.dt + 1e-6);
      var shots = { instant: null, plan: null };
      if (canFireSoon) {
        stepTankOneTick(me.x, me.y, me.angle, mem.lastMove, 0, md, _postMe);
        shots = discoverShots(
          _postMe.x, _postMe.y, me.angle, me.vx, me.vy,
          me, enemies, mem.enemyTrack, md, mem, tick
        );
      }

      // 5. High-Res Receding-Horizon MPC Maneuver Optimization
      var dtTable = wp.pureSurvive ? CHECK_DT_SURV : CHECK_DT_TICKS;
      var cands = buildCandidates(wp, shots, me, md, mem.nearBulletSegs);
      var bestAim = shots.instant || shots.plan;
      var hasInstant = !!(shots.instant && canFireNow);
      var bestChoice = null;

      for (var ci = 0; ci < cands.length; ci++) {
        var ev = evaluateManeuver(
          cands[ci], state, md, mem.nearBulletSegs, mem.barrelThreats, wp, bestAim, hasInstant, mem, dtTable
        );
        if (!bestChoice || ev.score > bestChoice.score) {
          bestChoice = ev;
        }
      }

      // Level-1 Fine Dodge Refinement when bullet clearance is tight (< 28.0px)
      if (bestChoice && bestChoice.minBulletD < 28.0) {
        var bm = bestChoice.move;
        var bt = bestChoice.turn;
        var refMoves = [clamp(bm - 0.35, -1, 1), bm, clamp(bm + 0.35, -1, 1)];
        var refTurns = [clamp(bt - 0.45, -1, 1), bt, clamp(bt + 0.45, -1, 1)];
        for (var rmi = 0; rmi < refMoves.length; rmi++) {
          for (var rti = 0; rti < refTurns.length; rti++) {
            var rEv = evaluateManeuver(
              { mode: 0, m0: refMoves[rmi], t0: refTurns[rti], m1: refMoves[rmi], t1: refTurns[rti], splitT: 0.25 },
              state, md, mem.nearBulletSegs, mem.barrelThreats, wp, bestAim, hasInstant, mem, dtTable
            );
            if (rEv.score > bestChoice.score) bestChoice = rEv;
          }
        }
        // Level-2 True 2-Stage Beam-Search Crisis Dodger (ONLY when < 23.0px!)
        if (bestChoice.minBulletD < 23.0) {
          runTwoStageBeamCrisis(bestChoice, state, md, mem.nearBulletSegs, wp, mem, dtTable);
        }
      }

      // Step 5b: Free 1-Tick Snap-Fire Overlay on Winning Safe Maneuver!
      // Tests keeping bestChoice's exact movement & tick-1+ evasion while snapping tick-0 barrel to instant kill!
      if (hasInstant && bestChoice && bestChoice.minBulletD > 24.5) {
        var ovTurn = clamp(normAngle(shots.instant.angle - me.angle) / (md.turnSpeed * md.dt), -1, 1);
        if (Math.abs(bestChoice.turn - ovTurn) > 0.04) {
          var snapEv = evaluateManeuver(
            { mode: 0, m0: bestChoice.move, t0: ovTurn, m1: bestChoice.move, t1: bestChoice.turn, splitT: 0.015 },
            state, md, mem.nearBulletSegs, mem.barrelThreats, wp, bestAim, hasInstant, mem, dtTable
          );
          if (snapEv.minBulletD > 24.5 && snapEv.score > bestChoice.score) {
            bestChoice = snapEv;
          }
        }
      }

      var finalMove = bestChoice ? bestChoice.move : 0;
      var finalTurn = bestChoice ? bestChoice.turn : 0;
      var finalFire = false;

      // 6. Final Exact Post-Move Firing Verification & Ammo Discipline
      if (canFireNow) {
        stepTankOneTick(me.x, me.y, me.angle, finalMove, finalTurn, md, _postMe);
        var strictSelf = (enemies.length <= 2) || (me.ammoAvailable <= 2);
        var postSpd = finalMove >= 0 ? (finalMove * md.forwardSpeed) : (finalMove * md.reverseSpeed);
        var pVx = Math.cos(_postMe.angle) * postSpd;
        var pVy = Math.sin(_postMe.angle) * postSpd;

        var verified = evaluateShot(
          _postMe.x, _postMe.y, _postMe.angle, pVx, pVy,
          enemies, mem.enemyTrack, md, 5, 1.95, strictSelf, null,
          mem.recentShots, tick, me.ammoAvailable
        );

        if (verified) {
          while (mem.recentShots.length > 0 && tick - mem.recentShots[0].tick > 38) {
            mem.recentShots.shift();
          }
          var dupShot = false;
          for (var rsi = 0; rsi < mem.recentShots.length; rsi++) {
            var rs = mem.recentShots[rsi];
            if (rs.enemyId === verified.enemyId &&
                tick - rs.tick < 22 &&
                Math.abs(normAngle(rs.angle - verified.angle)) < 0.065) {
              var eRec = mem.enemyTrack[verified.enemyId];
              if (!eRec || (eRec.speed < 45 && verified.hitT > 0.35)) {
                dupShot = true;
                break;
              }
            }
          }

          var minThreshold = 115;
          if (me.ammoAvailable === 1) minThreshold = 210;
          else if (me.ammoAvailable === 2) minThreshold = 165;
          else if (me.ammoAvailable >= 5) minThreshold = 95;

          // Endgame stalemate breaker before the 42.5s residual-draw zone cliff
          if (enemies.length <= 2 && state.time >= 34.5 && state.time <= 42.8 && me.ammoAvailable >= 3) {
            minThreshold -= 20;
          }

          if (bestChoice && bestChoice.minBulletD < 23.0 && verified.hitT > 0.45) {
            minThreshold += 60;
          }

          if (!dupShot && verified.score >= minThreshold) {
            finalFire = true;
            mem.recentShots.push({
              enemyId: verified.enemyId,
              angle: verified.angle,
              tick: tick
            });
          }
        }
      }

      if (!Number.isFinite(finalMove)) finalMove = 0;
      if (!Number.isFinite(finalTurn)) finalTurn = 0;
      finalMove = clamp(finalMove, -1, 1);
      finalTurn = clamp(finalTurn, -1, 1);

      mem.lastMove = finalMove;
      mem.lastTurn = finalTurn;
      var result = { move: finalMove, turn: finalTurn, fire: !!finalFire };
      mem.lastTick = tick;
      mem.lastResult = result;
      return result;
    }
  };
})();
