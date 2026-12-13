(function () {
  "use strict";

  var CFG = window.TANK_CONFIG;
  var C = CFG.CONSTANTS;

  // ==================== Deterministic PRNG ====================
  function hashString(str) {
    var s = String(str || "seed");
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createRng(seedStr) {
    var a = hashString(seedStr) || 1;
    return function next() {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function botTickRand(seedHash, tick, botIndex) {
    var x = (seedHash ^ Math.imul(tick + 1, 0x9E3779B1) ^ Math.imul(botIndex + 1, 0x85EBCA6B)) >>> 0;
    x ^= x >>> 16;
    x = Math.imul(x, 0x7FEB352D) >>> 0;
    x ^= x >>> 15;
    x = Math.imul(x, 0x846CA68B) >>> 0;
    x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  }

  // ==================== Math & Geometry Helpers ====================
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a <= -Math.PI) a += Math.PI * 2;
    return a;
  }

  function segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
    var d1x = bx - ax, d1y = by - ay;
    var d2x = dx - cx, d2y = dy - cy;
    var denom = d1x * d2y - d1y * d2x;
    if (Math.abs(denom) < 1e-9) return false;
    var rx = cx - ax, ry = cy - ay;
    var t = (rx * d2y - ry * d2x) / denom;
    var u = (rx * d1y - ry * d1x) / denom;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
  }

  function hasLineOfSight(ax, ay, bx, by, walls) {
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      if (segmentsIntersect(ax, ay, bx, by, w.x1, w.y1, w.x2, w.y2)) return false;
    }
    return true;
  }

  // Closest point parameter u in [0,1] on segment (x0,y0)->(x1,y1) to point (px,py)
  function segmentPointClosest(x0, y0, x1, y1, px, py) {
    var dx = x1 - x0, dy = y1 - y0;
    var len2 = dx * dx + dy * dy;
    var u = 0;
    if (len2 > 1e-9) {
      u = clamp(((px - x0) * dx + (py - y0) * dy) / len2, 0, 1);
    }
    var cx = x0 + dx * u;
    var cy = y0 + dy * u;
    var ex = px - cx, ey = py - cy;
    return { u: u, distSq: ex * ex + ey * ey, cx: cx, cy: cy };
  }

  function resolveBotHandle(id) {
    var raw = window.BOTS && window.BOTS[id];
    if (!raw) return null;
    if (typeof raw === "function") {
      return { version: "fn", onRoundStart: null, decide: raw };
    }
    if (typeof raw === "object" && typeof raw.decide === "function") {
      return {
        version: raw.version ? String(raw.version) : "v1.0",
        onRoundStart: typeof raw.onRoundStart === "function" ? raw.onRoundStart : null,
        decide: raw.decide
      };
    }
    return null;
  }

  // ==================== Seeded Loop-Rich Maze Generator ====================
  function generateMaze(cols, rows, cellSize, rng) {
    var grid = [];
    for (var r = 0; r < rows; r++) {
      var row = [];
      for (var c = 0; c < cols; c++) {
        row.push({ top: true, right: true, bottom: true, left: true, visited: false });
      }
      grid.push(row);
    }

    // 1. Randomized DFS spanning tree (100% connected!)
    var startR = Math.floor(rng() * rows);
    var startC = Math.floor(rng() * cols);
    var stack = [{ r: startR, c: startC }];
    grid[startR][startC].visited = true;

    var dirs = [
      { dr: -1, dc: 0, w: "top", opp: "bottom" },
      { dr: 0, dc: 1, w: "right", opp: "left" },
      { dr: 1, dc: 0, w: "bottom", opp: "top" },
      { dr: 0, dc: -1, w: "left", opp: "right" }
    ];

    while (stack.length > 0) {
      var cur = stack[stack.length - 1];
      var nbrs = [];
      for (var di = 0; di < 4; di++) {
        var nr = cur.r + dirs[di].dr;
        var nc = cur.c + dirs[di].dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !grid[nr][nc].visited) {
          nbrs.push({ r: nr, c: nc, dir: dirs[di] });
        }
      }
      if (nbrs.length === 0) {
        stack.pop();
      } else {
        var pick = nbrs[Math.floor(rng() * nbrs.length)];
        grid[cur.r][cur.c][pick.dir.w] = false;
        grid[pick.r][pick.c][pick.dir.opp] = false;
        grid[pick.r][pick.c].visited = true;
        stack.push({ r: pick.r, c: pick.c });
      }
    }

    // 2. Open ~28% of remaining interior walls to create loops, flanks & ricochet corridors
    var interiorWalls = [];
    for (var r2 = 0; r2 < rows; r2++) {
      for (var c2 = 0; c2 < cols; c2++) {
        if (c2 < cols - 1 && grid[r2][c2].right) interiorWalls.push({ r: r2, c: c2, dir: "right" });
        if (r2 < rows - 1 && grid[r2][c2].bottom) interiorWalls.push({ r: r2, c: c2, dir: "bottom" });
      }
    }
    for (var i = interiorWalls.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = interiorWalls[i];
      interiorWalls[i] = interiorWalls[j];
      interiorWalls[j] = tmp;
    }
    var toOpen = Math.floor(interiorWalls.length * C.extraWallOpenRatio);
    for (var k = 0; k < toOpen; k++) {
      var iw = interiorWalls[k];
      if (iw.dir === "right") {
        grid[iw.r][iw.c].right = false;
        grid[iw.r][iw.c + 1].left = false;
      } else {
        grid[iw.r][iw.c].bottom = false;
        grid[iw.r + 1][iw.c].top = false;
      }
    }

    // 3. Build deduplicated exact wall segments (and merge collinear adjacent segments for cleaner raycasts!)
    var rawWalls = [];
    // Horizontal walls (rows + 1 horizontal lines)
    for (var hr = 0; hr <= rows; hr++) {
      var runStart = -1;
      for (var hc = 0; hc <= cols; hc++) {
        var hasWall = false;
        if (hc < cols) {
          hasWall = (hr === 0) ? true : (hr === rows ? true : grid[hr][hc].top);
        }
        if (hasWall && runStart === -1) {
          runStart = hc;
        } else if (!hasWall && runStart !== -1) {
          rawWalls.push({
            x1: runStart * cellSize,
            y1: hr * cellSize,
            x2: hc * cellSize,
            y2: hr * cellSize,
            orientation: "H"
          });
          runStart = -1;
        }
      }
    }
    // Vertical walls (cols + 1 vertical lines)
    for (var vc = 0; vc <= cols; vc++) {
      var vStart = -1;
      for (var vr = 0; vr <= rows; vr++) {
        var hasV = false;
        if (vr < rows) {
          hasV = (vc === 0) ? true : (vc === cols ? true : grid[vr][vc].left);
        }
        if (hasV && vStart === -1) {
          vStart = vr;
        } else if (!hasV && vStart !== -1) {
          rawWalls.push({
            x1: vc * cellSize,
            y1: vStart * cellSize,
            x2: vc * cellSize,
            y2: vr * cellSize,
            orientation: "V"
          });
          vStart = -1;
        }
      }
    }

    // 4. Deduplicated corner vertices for exact rounded-capsule endcap reflection
    var cornerMap = {};
    var corners = [];
    function addCorner(x, y) {
      var key = x + "," + y;
      if (!cornerMap[key]) {
        cornerMap[key] = true;
        corners.push({ x: x, y: y });
      }
    }
    for (var wi = 0; wi < rawWalls.length; wi++) {
      addCorner(rawWalls[wi].x1, rawWalls[wi].y1);
      addCorner(rawWalls[wi].x2, rawWalls[wi].y2);
    }

    // Clean frozen grid representation for bots
    var publicGrid = [];
    for (var pr = 0; pr < rows; pr++) {
      var prow = [];
      for (var pc = 0; pc < cols; pc++) {
        var cell = grid[pr][pc];
        prow.push(Object.freeze({
          top: cell.top,
          right: cell.right,
          bottom: cell.bottom,
          left: cell.left
        }));
      }
      publicGrid.push(Object.freeze(prow));
    }

    return {
      cols: cols,
      rows: rows,
      cellSize: cellSize,
      width: cols * cellSize,
      height: rows * cellSize,
      wallThickness: C.wallThickness,
      wallHalf: C.wallHalf,
      grid: Object.freeze(publicGrid),
      walls: rawWalls,
      corners: corners
    };
  }

  // BFS shortest step distance table from a cell
  function computeBfsDistances(maze, startR, startC) {
    var rows = maze.rows, cols = maze.cols;
    var dist = [];
    for (var r = 0; r < rows; r++) {
      var row = new Array(cols);
      for (var c = 0; c < cols; c++) row[c] = 999;
      dist.push(row);
    }
    dist[startR][startC] = 0;
    var q = [{ r: startR, c: startC }];
    var head = 0;
    while (head < q.length) {
      var cur = q[head++];
      var d = dist[cur.r][cur.c];
      var g = maze.grid[cur.r][cur.c];
      if (!g.top && cur.r > 0 && dist[cur.r - 1][cur.c] > d + 1) {
        dist[cur.r - 1][cur.c] = d + 1;
        q.push({ r: cur.r - 1, c: cur.c });
      }
      if (!g.right && cur.c < cols - 1 && dist[cur.r][cur.c + 1] > d + 1) {
        dist[cur.r][cur.c + 1] = d + 1;
        q.push({ r: cur.r, c: cur.c + 1 });
      }
      if (!g.bottom && cur.r < rows - 1 && dist[cur.r + 1][cur.c] > d + 1) {
        dist[cur.r + 1][cur.c] = d + 1;
        q.push({ r: cur.r + 1, c: cur.c });
      }
      if (!g.left && cur.c > 0 && dist[cur.r][cur.c - 1] > d + 1) {
        dist[cur.r][cur.c - 1] = d + 1;
        q.push({ r: cur.r, c: cur.c - 1 });
      }
    }
    return dist;
  }

  // 4-Constraint Fair Spawn Selection
  function pickFairSpawns(maze, count, rng) {
    var cells = [];
    for (var r = 0; r < maze.rows; r++) {
      for (var c = 0; c < maze.cols; c++) {
        cells.push({
          r: r, c: c,
          x: (c + 0.5) * maze.cellSize,
          y: (r + 0.5) * maze.cellSize
        });
      }
    }

    var chosen = [];
    var bfsTables = [];

    // First tank chosen uniformly at random
    var firstIdx = Math.floor(rng() * cells.length);
    chosen.push(cells[firstIdx]);
    bfsTables.push(computeBfsDistances(maze, cells[firstIdx].r, cells[firstIdx].c));

    var minEuclidPx = C.minSpawnEuclidCells * maze.cellSize;

    for (var k = 1; k < count; k++) {
      var bestCell = null;
      var bestTier = -1;
      var bestScore = -1;

      for (var ci = 0; ci < cells.length; ci++) {
        var cand = cells[ci];
        var duplicate = false;
        var minBfs = 999;
        var minDist = Infinity;
        var anyLos = false;

        for (var j = 0; j < chosen.length; j++) {
          var ch = chosen[j];
          if (ch.r === cand.r && ch.c === cand.c) { duplicate = true; break; }
          var bSteps = bfsTables[j][cand.r][cand.c];
          if (bSteps < minBfs) minBfs = bSteps;
          var ed = Math.hypot(cand.x - ch.x, cand.y - ch.y);
          if (ed < minDist) minDist = ed;
          if (!anyLos && hasLineOfSight(cand.x, cand.y, ch.x, ch.y, maze.walls)) {
            anyLos = true;
          }
        }
        if (duplicate) continue;

        // Tier 3: meets ALL constraints (no LOS + BFS>=3 + Euclid>=2 cells)
        // Tier 2: meets BFS>=3 + Euclid>=2 cells
        // Tier 1: meets no LOS + Euclid>=1.5 cells
        // Tier 0: fallback maximize min distance
        var tier = 0;
        if (!anyLos && minBfs >= C.minSpawnBfsSteps && minDist >= minEuclidPx) tier = 3;
        else if (minBfs >= C.minSpawnBfsSteps && minDist >= minEuclidPx) tier = 2;
        else if (!anyLos && minDist >= maze.cellSize * 1.4) tier = 1;

        var score = minBfs * 45 + minDist + rng() * 12;
        if (tier > bestTier || (tier === bestTier && score > bestScore)) {
          bestTier = tier;
          bestScore = score;
          bestCell = cand;
        }
      }

      chosen.push(bestCell);
      bfsTables.push(computeBfsDistances(maze, bestCell.r, bestCell.c));
    }

    // Shuffle assignment so player index has zero spawn-order bias
    for (var si = chosen.length - 1; si > 0; si--) {
      var sj = Math.floor(rng() * (si + 1));
      var tmp = chosen[si];
      chosen[si] = chosen[sj];
      chosen[sj] = tmp;
    }

    // Assign open-corridor facing angle for each spawn cell (never facing directly into a wall!)
    var out = [];
    for (var oi = 0; oi < chosen.length; oi++) {
      var sp = chosen[oi];
      var g = maze.grid[sp.r][sp.c];
      var openAngles = [];
      if (!g.right) openAngles.push(0);
      if (!g.bottom) openAngles.push(Math.PI * 0.5);
      if (!g.left) openAngles.push(Math.PI);
      if (!g.top) openAngles.push(-Math.PI * 0.5);
      var baseAng = openAngles.length > 0 ? openAngles[Math.floor(rng() * openAngles.length)] : 0;
      var jitter = (rng() - 0.5) * 0.35;
      out.push({
        r: sp.r, c: sp.c, x: sp.x, y: sp.y,
        angle: normalizeAngle(baseAng + jitter)
      });
    }
    return out;
  }

  // ==================== Exact Swept Circle-vs-Capsule Raycast ====================
  // Finds the earliest hit along segment (sx,sy) -> (sx+dx, sy+dy) against all maze wall capsules (radius R)
  function findEarliestWallHit(sx, sy, dx, dy, R, maze) {
    var bestT = 2.0;
    var bestNx = 0;
    var bestNy = 0;
    var walls = maze.walls;
    var corners = maze.corners;

    // 1. Flat sides of all horizontal & vertical wall segments
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      if (w.orientation === "H") {
        var yw = w.y1;
        if (dy > 1e-9) {
          var tTop = (yw - R - sy) / dy;
          if (tTop >= 0 && tTop < bestT) {
            var hx1 = sx + dx * tTop;
            if (hx1 >= w.x1 && hx1 <= w.x2) {
              bestT = tTop; bestNx = 0; bestNy = -1;
            }
          }
        } else if (dy < -1e-9) {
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
        if (dx > 1e-9) {
          var tLeft = (xw - R - sx) / dx;
          if (tLeft >= 0 && tLeft < bestT) {
            var hy1 = sy + dy * tLeft;
            if (hy1 >= w.y1 && hy1 <= w.y2) {
              bestT = tLeft; bestNx = -1; bestNy = 0;
            }
          }
        } else if (dx < -1e-9) {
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

    // 2. Rounded circular corner caps (prevents ANY corner tunneling or infinite bounce jitter!)
    var a = dx * dx + dy * dy;
    if (a > 1e-12) {
      var R2 = R * R;
      for (var ci = 0; ci < corners.length; ci++) {
        var cp = corners[ci];
        var fx = sx - cp.x;
        var fy = sy - cp.y;
        var halfB = fx * dx + fy * dy;
        if (halfB >= 0) continue; // moving away from corner center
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
          if (nLen > 1e-9) {
            bestT = tCap;
            bestNx = nx / nLen;
            bestNy = ny / nLen;
          }
        }
      }
    }

    if (bestT <= 1.0) {
      return { t: bestT, nx: bestNx, ny: bestNy };
    }
    return null;
  }

  // Advance a bullet smoothly along (vx, vy) for duration `stepTime`, executing exact reflections
  // Returns list of straight sub-segments traversed (for swept bullet-vs-tank hit detection!)
  function advanceBulletSwept(bullet, stepTime, maze) {
    var R = C.bulletWallEffRadius;
    var remTime = stepTime;
    var segments = [];
    var bouncesThisStep = 0;

    for (var iter = 0; iter < C.maxBouncesPerTick && remTime > 1e-6; iter++) {
      var x0 = bullet.x;
      var y0 = bullet.y;
      var dx = bullet.vx * remTime;
      var dy = bullet.vy * remTime;
      var hit = findEarliestWallHit(x0, y0, dx, dy, R, maze);

      if (!hit) {
        var nxPos = clamp(x0 + dx, R + 0.05, maze.width - R - 0.05);
        var nyPos = clamp(y0 + dy, R + 0.05, maze.height - R - 0.05);
        segments.push({ x0: x0, y0: y0, x1: nxPos, y1: nyPos, bounces: bullet.bounces });
        bullet.x = nxPos;
        bullet.y = nyPos;
        remTime = 0;
        break;
      }

      var hx = x0 + dx * hit.t;
      var hy = y0 + dy * hit.t;
      segments.push({ x0: x0, y0: y0, x1: hx, y1: hy, bounces: bullet.bounces });

      // Nudge slightly off wall surface along normal to guarantee zero stuck-at-t=0 loops
      bullet.x = clamp(hx + hit.nx * 0.02, R + 0.05, maze.width - R - 0.05);
      bullet.y = clamp(hy + hit.ny * 0.02, R + 0.05, maze.height - R - 0.05);

      var dot = bullet.vx * hit.nx + bullet.vy * hit.ny;
      if (dot < 0) {
        bullet.vx -= 2 * dot * hit.nx;
        bullet.vy -= 2 * dot * hit.ny;
      }
      // Re-normalize speed to exact bulletSpeed to prevent floating-point drift over 15 bounces
      var spd = Math.hypot(bullet.vx, bullet.vy);
      if (spd > 1e-6) {
        bullet.vx = (bullet.vx / spd) * C.bulletSpeed;
        bullet.vy = (bullet.vy / spd) * C.bulletSpeed;
      }

      bullet.bounces++;
      bouncesThisStep++;
      if (bullet.trail) {
        bullet.trail.push({ x: hx, y: hy });
        if (bullet.trail.length > 24) bullet.trail.shift();
      }
      remTime *= (1 - hit.t);
    }

    return { segments: segments, bounced: bouncesThisStep > 0 };
  }

  // Smooth circle-vs-capsule wall resolution for tanks (zero snagging!)
  function resolveTankWalls(tank, maze) {
    var effR = C.tankWallEffRadius;
    var effR2 = effR * effR;
    var walls = maze.walls;

    for (var pass = 0; pass < 3; pass++) {
      for (var i = 0; i < walls.length; i++) {
        var w = walls[i];
        var cx, cy;
        if (w.orientation === "H") {
          cx = clamp(tank.x, w.x1, w.x2);
          cy = w.y1;
        } else {
          cx = w.x1;
          cy = clamp(tank.y, w.y1, w.y2);
        }
        var dx = tank.x - cx;
        var dy = tank.y - cy;
        var d2 = dx * dx + dy * dy;
        if (d2 < effR2) {
          var d = Math.sqrt(d2);
          if (d > 1e-6) {
            var push = effR - d;
            tank.x += (dx / d) * push;
            tank.y += (dy / d) * push;
          } else {
            if (w.orientation === "H") tank.y += (tank.y < maze.height * 0.5 ? effR : -effR);
            else tank.x += (tank.x < maze.width * 0.5 ? effR : -effR);
          }
        }
      }
      tank.x = clamp(tank.x, effR, maze.width - effR);
      tank.y = clamp(tank.y, effR, maze.height - effR);
    }
  }

  // ==================== Single Round Engine ====================
  function TankRoundEngine(options) {
    options = options || {};
    this.seed = String(options.seed || "TT-1");
    this.seedHash = hashString(this.seed);
    this.rng = createRng(this.seed);
    this.gameIndex = options.gameIndex || 1;
    this.totalGames = options.totalGames || C.defaultTotalGames;
    this.visualMode = options.visualMode !== false;
    this.onEvent = typeof options.onEvent === "function" ? options.onEvent : null;
    this.seriesScores = options.seriesScores || {};

    var selectedIds = Array.isArray(options.selectedIds) && options.selectedIds.length >= 2
      ? options.selectedIds.slice()
      : CFG.ROSTER.map(function (b) { return b.id; });
    this.selectedIds = selectedIds;

    var useSmall = selectedIds.length <= C.smallMazeMaxPlayers;
    var cols = useSmall ? C.smallCols : C.standardCols;
    var rows = useSmall ? C.smallRows : C.standardRows;

    this.maze = generateMaze(cols, rows, C.cellSize, this.rng);
    this.mazeNumber = (this.seedHash % 900) + 100;

    this.tick = 0;
    this.time = 0;
    this.finished = false;
    this.victoryCountdown = null;
    this.winnerId = null;
    this.roundOutcome = null; // "WIN" | "DRAW_MUTUAL" | "DRAW_RESIDUAL" | "DRAW_TIMEOUT"
    this.nextBulletId = 1;

    this.dangerZone = {
      active: false,
      startTime: C.dangerZoneStartTime,
      minX: 0,
      maxX: this.maze.width,
      minY: 0,
      maxY: this.maze.height
    };

    this.tanks = [];
    this.tanksById = {};
    this.bullets = [];
    this.vfxQueue = [];
    this.ricochetHighlights = []; // { trail, color, label, life, maxLife }

    this._initTanks();
    this._notifyRoundStart();
  }

  TankRoundEngine.prototype._initTanks = function () {
    var metas = [];
    for (var i = 0; i < this.selectedIds.length; i++) {
      var m = CFG.getBotMeta(this.selectedIds[i]);
      if (m) metas.push(m);
    }

    var spawns = pickFairSpawns(this.maze, metas.length, this.rng);
    for (var si = 0; si < metas.length; si++) {
      var meta = metas[si];
      var sp = spawns[si];
      var handle = resolveBotHandle(meta.id);
      var loadErr = window.BOT_LOAD_ERRORS && window.BOT_LOAD_ERRORS[meta.id] ? window.BOT_LOAD_ERRORS[meta.id] : null;
      var sc = this.seriesScores[meta.id] || { wins: 0, kills: 0, points: 0, ricochetKills: 0, selfKills: 0 };

      var tank = {
        index: si,
        id: meta.id,
        name: meta.name,
        shortName: meta.shortName,
        vendor: meta.vendor,
        file: meta.file,
        color: meta.color,
        dark: meta.dark,
        light: meta.light,
        labelColor: meta.labelColor,
        handle: handle,
        version: handle ? handle.version : "-",
        loadError: loadErr ? (loadErr.message + (loadErr.line ? " (L" + loadErr.line + ")" : "")) : (handle ? null : "未注册 window.BOTS[\"" + meta.id + "\"]"),
        runtimeErrorCount: 0,
        lastError: null,
        avgLatencyMs: 0,
        maxLatencyMs: 0,
        consecutiveSlowTicks: 0,
        throttled: false,

        alive: true,
        x: sp.x,
        y: sp.y,
        angle: sp.angle,
        vx: 0,
        vy: 0,
        col: sp.c,
        row: sp.r,
        fireCooldown: 0,
        activeBullets: 0,
        lastAction: { move: 0, turn: 0, fire: false },

        // Per-round delta stats
        roundKills: 0,
        roundRicochetKills: 0,
        roundMaxBounceKill: 0,
        roundSelfKill: false,
        roundPoints: 0,
        seriesWins: sc.wins,
        seriesKills: sc.kills,
        seriesPoints: sc.points
      };
      this.tanks.push(tank);
      this.tanksById[tank.id] = tank;
    }
  };

  TankRoundEngine.prototype._getFrozenMazeSnap = function () {
    if (this._mazeSnap) return this._mazeSnap;
    var frozenWalls = this.maze.walls.map(function (w) {
      return Object.freeze({ x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, orientation: w.orientation });
    });
    this._mazeWallsItems = frozenWalls;
    this._mazeSnap = {
      cols: this.maze.cols,
      rows: this.maze.rows,
      cellSize: this.maze.cellSize,
      width: this.maze.width,
      height: this.maze.height,
      wallThickness: this.maze.wallThickness,
      wallHalf: this.maze.wallHalf,
      grid: this.maze.grid,
      walls: frozenWalls
    };
    return this._mazeSnap;
  };

  TankRoundEngine.prototype._getConstantsSnap = function () {
    if (this._constSnap) return this._constSnap;
    this._constSnap = Object.freeze({
      dt: C.dt,
      tankRadius: C.tankRadius,
      barrelLength: C.barrelLength,
      forwardSpeed: C.forwardSpeed,
      reverseSpeed: C.reverseSpeed,
      turnSpeed: C.turnSpeed,
      maxBullets: C.maxBullets,
      fireCooldown: C.fireCooldown,
      bulletRadius: C.bulletRadius,
      bulletSpeed: C.bulletSpeed,
      bulletLifetime: C.bulletLifetime,
      selfImmunityTime: C.selfImmunityTime,
      wallHalf: C.wallHalf,
      bulletWallEffRadius: C.bulletWallEffRadius,
      tankWallEffRadius: C.tankWallEffRadius,
      bulletTankHitRadius: C.bulletTankHitRadius,
      pointsWin: C.pointsWin,
      pointsKill: C.pointsKill,
      pointsRicochetBonus: C.pointsRicochetBonus,
      pointsSelfKillPenalty: C.pointsSelfKillPenalty
    });
    return this._constSnap;
  };

  TankRoundEngine.prototype._notifyRoundStart = function () {
    var mSnap = this._getFrozenMazeSnap();
    var cSnap = this._getConstantsSnap();
    for (var i = 0; i < this.tanks.length; i++) {
      var tk = this.tanks[i];
      if (!tk.handle || !tk.handle.onRoundStart) continue;
      try {
        tk.handle.onRoundStart({
          myId: tk.id,
          seed: this.seed,
          gameIndex: this.gameIndex,
          totalGames: this.totalGames,
          maze: {
            cols: mSnap.cols, rows: mSnap.rows, cellSize: mSnap.cellSize,
            width: mSnap.width, height: mSnap.height,
            wallThickness: mSnap.wallThickness, wallHalf: mSnap.wallHalf,
            grid: mSnap.grid, walls: mSnap.walls.slice()
          },
          constants: cSnap
        });
      } catch (err) {
        tk.runtimeErrorCount++;
        tk.lastError = "onRoundStart: " + (err && err.message ? err.message : String(err));
      }
    }
  };

  TankRoundEngine.prototype._emit = function (evt) {
    evt.tick = this.tick;
    evt.time = this.time;
    if (this.onEvent) {
      try { this.onEvent(evt); } catch (_) {}
    }
  };

  TankRoundEngine.prototype._pushVfx = function (fx) {
    if (!this.visualMode) return;
    this.vfxQueue.push(fx);
    if (this.vfxQueue.length > 120) this.vfxQueue.shift();
  };

  TankRoundEngine.prototype._updateDangerZone = function () {
    var dz = this.dangerZone;
    if (this.time < C.dangerZoneStartTime) {
      dz.active = false;
      dz.minX = 0; dz.maxX = this.maze.width;
      dz.minY = 0; dz.maxY = this.maze.height;
      return;
    }
    if (!dz.active) {
      dz.active = true;
      this._emit({ type: "DANGER_ZONE_START", text: "🔴 30s 外圈红区启动，向迷宫中心收缩决战！", level: "warn", sfx: "alarm" });
    }
    var prog = clamp((this.time - C.dangerZoneStartTime) / (C.roundTimeLimit - C.dangerZoneStartTime), 0, 1);
    var halfW = this.maze.width * 0.5;
    var halfH = this.maze.height * 0.5;
    dz.minX = halfW * prog;
    dz.maxX = this.maze.width - halfW * prog;
    dz.minY = halfH * prog;
    dz.maxY = this.maze.height - halfH * prog;
  };

  TankRoundEngine.prototype._collectDecisions = function () {
    var mSnap = this._getFrozenMazeSnap();
    var cSnap = this._getConstantsSnap();
    var dzSnap = Object.freeze({
      active: this.dangerZone.active,
      startTime: this.dangerZone.startTime,
      minX: this.dangerZone.minX, maxX: this.dangerZone.maxX,
      minY: this.dangerZone.minY, maxY: this.dangerZone.maxY
    });

    var aliveCount = 0;
    for (var ac = 0; ac < this.tanks.length; ac++) if (this.tanks[ac].alive) aliveCount++;

    var nowFn = (typeof performance !== "undefined" && performance.now)
      ? function () { return performance.now(); }
      : function () { return Date.now(); };

    for (var i = 0; i < this.tanks.length; i++) {
      var me = this.tanks[i];
      if (!me.alive) continue;

      if (!me.handle) {
        me.lastAction = { move: 0, turn: 0, fire: false };
        continue;
      }

      if (me.throttled && (this.tick % C.botThrottleStride !== 0)) {
        me.lastAction = { move: me.lastAction.move, turn: me.lastAction.turn, fire: false };
        continue;
      }

      var enemies = [];
      for (var ei = 0; ei < this.tanks.length; ei++) {
        var ot = this.tanks[ei];
        if (!ot.alive || ot.id === me.id) continue;
        enemies.push(Object.freeze({
          id: ot.id, name: ot.name, shortName: ot.shortName,
          x: ot.x, y: ot.y, angle: ot.angle, vx: ot.vx, vy: ot.vy,
          col: ot.col, row: ot.row, activeBullets: ot.activeBullets,
          wins: ot.seriesWins, kills: ot.seriesKills, points: ot.seriesPoints
        }));
      }

      var bulletsSnap = new Array(this.bullets.length);
      for (var bi = 0; bi < this.bullets.length; bi++) {
        var b = this.bullets[bi];
        var isMine = b.ownerId === me.id;
        var canKillMe = !(isMine && b.age < C.selfImmunityTime && b.bounces === 0);
        bulletsSnap[bi] = Object.freeze({
          id: b.id, ownerId: b.ownerId, isMine: isMine,
          x: b.x, y: b.y, vx: b.vx, vy: b.vy,
          age: b.age, timeLeft: Math.max(0, C.bulletLifetime - b.age),
          bounces: b.bounces, canKillMe: canKillMe
        });
      }

      var state = {
        tick: this.tick,
        time: this.time,
        timeLimit: C.roundTimeLimit,
        rand: botTickRand(this.seedHash, this.tick, me.index),
        gameIndex: this.gameIndex,
        totalGames: this.totalGames,
        aliveCount: aliveCount,
        victoryCountdown: this.victoryCountdown,
        maze: {
          cols: mSnap.cols, rows: mSnap.rows, cellSize: mSnap.cellSize,
          width: mSnap.width, height: mSnap.height,
          wallThickness: mSnap.wallThickness, wallHalf: mSnap.wallHalf,
          grid: mSnap.grid, walls: this._mazeWallsItems.slice()
        },
        dangerZone: dzSnap,
        constants: cSnap,
        me: Object.freeze({
          id: me.id, name: me.name, shortName: me.shortName, alive: true,
          x: me.x, y: me.y, angle: me.angle, vx: me.vx, vy: me.vy,
          col: me.col, row: me.row,
          activeBullets: me.activeBullets,
          ammoAvailable: Math.max(0, C.maxBullets - me.activeBullets),
          fireCooldown: me.fireCooldown,
          wins: me.seriesWins, kills: me.seriesKills, points: me.seriesPoints
        }),
        enemies: enemies,
        bullets: bulletsSnap
      };

      var t0 = nowFn();
      var res = null;
      try {
        res = me.handle.decide(state);
      } catch (err) {
        me.runtimeErrorCount++;
        me.lastError = "tick " + this.tick + ": " + (err && err.message ? err.message : String(err));
        res = null;
      }
      var elapsed = nowFn() - t0;
      if (elapsed > me.maxLatencyMs) me.maxLatencyMs = elapsed;
      me.avgLatencyMs = me.avgLatencyMs === 0 ? elapsed : (me.avgLatencyMs * 0.92 + elapsed * 0.08);

      if (elapsed > C.botLatencySpikeMs) {
        me.throttled = true;
        me.consecutiveSlowTicks = C.botLatencyConsecutiveLimit;
      } else if (elapsed > C.botLatencyWarnMs) {
        me.consecutiveSlowTicks++;
        if (me.consecutiveSlowTicks >= C.botLatencyConsecutiveLimit) me.throttled = true;
      } else {
        me.consecutiveSlowTicks = Math.max(0, me.consecutiveSlowTicks - 1);
      }

      if (res && typeof res === "object" && Number.isFinite(res.move) && Number.isFinite(res.turn)) {
        me.lastAction = {
          move: clamp(res.move, -1, 1),
          turn: clamp(res.turn, -1, 1),
          fire: !!res.fire
        };
      } else {
        if (res !== null) {
          me.runtimeErrorCount++;
          me.lastError = "tick " + this.tick + ": 返回值缺少有限数值 move/turn";
        }
        me.lastAction = { move: 0, turn: 0, fire: false };
      }
    }
  };

  TankRoundEngine.prototype._stepTanksAndFire = function () {
    var dt = C.dt;

    // 1. Rotate & drive tanks
    for (var i = 0; i < this.tanks.length; i++) {
      var tk = this.tanks[i];
      if (!tk.alive) continue;
      if (tk.fireCooldown > 0) tk.fireCooldown = Math.max(0, tk.fireCooldown - dt);

      var act = tk.lastAction;
      tk.angle = normalizeAngle(tk.angle + act.turn * C.turnSpeed * dt);
      var spd = act.move >= 0 ? (act.move * C.forwardSpeed) : (act.move * C.reverseSpeed);
      tk.vx = Math.cos(tk.angle) * spd;
      tk.vy = Math.sin(tk.angle) * spd;
      tk.x += tk.vx * dt;
      tk.y += tk.vy * dt;

      resolveTankWalls(tk, this.maze);
    }

    // 2. Soft tank-vs-tank separation
    var minDist = C.tankRadius * 2;
    for (var a = 0; a < this.tanks.length; a++) {
      var ta = this.tanks[a];
      if (!ta.alive) continue;
      for (var b = a + 1; b < this.tanks.length; b++) {
        var tb = this.tanks[b];
        if (!tb.alive) continue;
        var dx = tb.x - ta.x;
        var dy = tb.y - ta.y;
        var d = Math.hypot(dx, dy);
        if (d < minDist) {
          var nx, ny;
          if (d < 1e-4) {
            var ang = (a * 2.399963 + b) % (Math.PI * 2);
            nx = Math.cos(ang); ny = Math.sin(ang);
          } else {
            nx = dx / d; ny = dy / d;
          }
          var push = (minDist - d) * 0.5;
          ta.x -= nx * push; ta.y -= ny * push;
          tb.x += nx * push; tb.y += ny * push;
          resolveTankWalls(ta, this.maze);
          resolveTankWalls(tb, this.maze);
        }
      }
    }

    // Update cell coordinates & danger zone check
    for (var u = 0; u < this.tanks.length; u++) {
      var ut = this.tanks[u];
      if (!ut.alive) continue;
      ut.col = clamp(Math.floor(ut.x / this.maze.cellSize), 0, this.maze.cols - 1);
      ut.row = clamp(Math.floor(ut.y / this.maze.cellSize), 0, this.maze.rows - 1);

      if (this.dangerZone.active) {
        var dz = this.dangerZone;
        if (ut.x < dz.minX || ut.x > dz.maxX || ut.y < dz.minY || ut.y > dz.maxY) {
          ut.alive = false;
          this._pushVfx({ type: "explosion", x: ut.x, y: ut.y, color: ut.color });
          this._emit({
            type: "ZONE_KILL",
            text: "🔴 " + ut.shortName + " 触碰红区边界被摧毁！",
            level: "warn",
            sfx: "explode"
          });
        }
      }
    }

    // 3. Process firing (sweeping from tank center to muzzle to prevent shooting through walls!)
    for (var fi = 0; fi < this.tanks.length; fi++) {
      var shooter = this.tanks[fi];
      if (!shooter.alive) continue;
      if (!shooter.lastAction.fire || shooter.fireCooldown > 0 || shooter.activeBullets >= C.maxBullets) continue;

      var dirX = Math.cos(shooter.angle);
      var dirY = Math.sin(shooter.angle);
      var bullet = {
        id: this.nextBulletId++,
        ownerId: shooter.id,
        ownerColor: shooter.color,
        x: shooter.x,
        y: shooter.y,
        vx: dirX * C.bulletSpeed,
        vy: dirY * C.bulletSpeed,
        age: 0,
        bounces: 0,
        trail: this.visualMode ? [{ x: shooter.x, y: shooter.y }] : null
      };

      // Trace barrelLength distance safely from tank center (guaranteed outside all wall capsules!)
      var muzzleTime = C.barrelLength / C.bulletSpeed;
      advanceBulletSwept(bullet, muzzleTime, this.maze);

      this.bullets.push(bullet);
      shooter.activeBullets++;
      shooter.fireCooldown = C.fireCooldown;
      this._pushVfx({ type: "muzzle", x: bullet.x, y: bullet.y, angle: shooter.angle });
      this._emit({ type: "FIRE_SFX", silentLog: true, sfx: "fire" });
    }
  };

  TankRoundEngine.prototype._stepBulletsAndHits = function () {
    var dt = C.dt;
    var hitR2 = C.bulletTankHitRadius * C.bulletTankHitRadius;
    var anyWallBounce = false;

    for (var bi = this.bullets.length - 1; bi >= 0; bi--) {
      var b = this.bullets[bi];
      b.age += dt;
      if (b.age >= C.bulletLifetime) {
        var ownExp = this.tanksById[b.ownerId];
        if (ownExp) ownExp.activeBullets = Math.max(0, ownExp.activeBullets - 1);
        this.bullets.splice(bi, 1);
        continue;
      }

      var stepRes = advanceBulletSwept(b, dt, this.maze);
      if (stepRes.bounced) anyWallBounce = true;

      // Swept bullet-vs-tank hit detection across all traversed straight sub-segments
      var hitVictim = null;
      var hitPoint = null;
      var segs = stepRes.segments;
      for (var si = 0; si < segs.length && !hitVictim; si++) {
        var seg = segs[si];
        var bestU = 2.0;
        for (var ti = 0; ti < this.tanks.length; ti++) {
          var tk = this.tanks[ti];
          if (!tk.alive) continue;
          // Self-immunity ONLY if age < 0.12s AND zero wall bounces!
          if (b.ownerId === tk.id && b.age < C.selfImmunityTime && seg.bounces === 0) continue;
          var cp = segmentPointClosest(seg.x0, seg.y0, seg.x1, seg.y1, tk.x, tk.y);
          if (cp.distSq <= hitR2 && cp.u < bestU) {
            bestU = cp.u;
            hitVictim = tk;
            hitPoint = { x: cp.cx, y: cp.cy };
          }
        }
      }

      if (hitVictim) {
        var shooter = this.tanksById[b.ownerId];
        if (shooter) shooter.activeBullets = Math.max(0, shooter.activeBullets - 1);
        hitVictim.alive = false;

        this._pushVfx({ type: "explosion", x: hitVictim.x, y: hitVictim.y, color: hitVictim.color });
        this.bullets.splice(bi, 1);

        if (shooter && shooter.id === hitVictim.id) {
          // Hilarious wall-ricochet suicide!
          hitVictim.roundSelfKill = true;
          hitVictim.roundPoints += C.pointsSelfKillPenalty;
          if (this.visualMode && b.trail && b.bounces >= 1) {
            var selfTrail = b.trail.concat([hitPoint]);
            this.ricochetHighlights.push({
              trail: selfTrail,
              color: "#DC2626",
              label: "💀 自杀(" + b.bounces + "弹)",
              x: hitVictim.x,
              y: hitVictim.y,
              life: 0.9,
              maxLife: 0.9
            });
          }
          this._emit({
            type: "SELF_KILL",
            text: "💀 经典自杀！" + hitVictim.shortName + " 被自己的反弹炮弹（" + b.bounces + "弹）炸飞！（-1 分）",
            level: "danger",
            sfx: "explode"
          });
        } else if (shooter) {
          shooter.roundKills++;
          var isRicochet = b.bounces >= 2;
          var pts = C.pointsKill + (isRicochet ? C.pointsRicochetBonus : 0);
          shooter.roundPoints += pts;

          if (isRicochet) {
            shooter.roundRicochetKills++;
            if (b.bounces > shooter.roundMaxBounceKill) shooter.roundMaxBounceKill = b.bounces;
            if (this.visualMode && b.trail) {
              var fullTrail = b.trail.concat([hitPoint]);
              this.ricochetHighlights.push({
                trail: fullTrail,
                color: "#EF4444",
                label: "🎯 " + b.bounces + "连反弹!",
                x: hitVictim.x,
                y: hitVictim.y,
                life: 1.0,
                maxLife: 1.0
              });
            }
            this._emit({
              type: "RICOCHET_KILL",
              text: "🎯 神级 " + b.bounces + " 连反弹！" + shooter.shortName + " 隔墙狙杀 " + hitVictim.shortName + "（+" + pts + " 分）",
              level: "gold",
              sfx: "ricochet_kill"
            });
          } else {
            this._emit({
              type: "KILL",
              text: "💥 " + shooter.shortName + " 击毁 " + hitVictim.shortName + (b.bounces === 1 ? "（1弹墙）" : "") + "（+1 分）",
              level: "kill",
              sfx: "explode"
            });
          }
        }
      }
    }

    if (anyWallBounce) {
      this._emit({ type: "BOUNCE_SFX", silentLog: true, sfx: "bounce" });
    }
  };

  TankRoundEngine.prototype._checkRoundEnd = function () {
    var aliveTanks = [];
    for (var i = 0; i < this.tanks.length; i++) {
      if (this.tanks[i].alive) aliveTanks.push(this.tanks[i]);
    }

    if (aliveTanks.length === 0) {
      this.finished = true;
      this.winnerId = null;
      this.roundOutcome = this.victoryCountdown !== null ? "DRAW_RESIDUAL" : "DRAW_MUTUAL";
      this._emit({
        type: "ROUND_END",
        text: this.roundOutcome === "DRAW_RESIDUAL"
          ? "😂 乐极生悲！最后幸存者被场上残弹炸死，本局平局（0 胜）！"
          : "💥 全员阵亡！本局同归于尽平局（0 胜）！",
        level: "warn",
        sfx: "explode"
      });
      return true;
    }

    if (aliveTanks.length === 1) {
      if (this.victoryCountdown === null) {
        this.victoryCountdown = C.victorySurviveSeconds;
      } else {
        this.victoryCountdown -= C.dt;
      }
      // If zero bullets remain on map OR 2.5s residual survival timer hits 0 -> WIN!
      if (this.bullets.length === 0 || this.victoryCountdown <= 0) {
        var champ = aliveTanks[0];
        champ.roundPoints += C.pointsWin;
        this.finished = true;
        this.winnerId = champ.id;
        this.roundOutcome = "WIN";
        this._emit({
          type: "ROUND_END",
          text: "🏆 第 " + this.gameIndex + " 局吃鸡：" + champ.name + "（+" + C.pointsWin + " 分）！",
          level: "gold",
          sfx: "win"
        });
        return true;
      }
      return false;
    }

    // Timeout
    if (this.tick + 1 >= C.roundTimeLimit * C.tickRate) {
      this.finished = true;
      this.winnerId = null;
      this.roundOutcome = "DRAW_TIMEOUT";
      this._emit({
        type: "ROUND_END",
        text: "⏱ 第 " + this.gameIndex + " 局时间到平局（0 胜）！",
        level: "info",
        sfx: "alarm"
      });
      return true;
    }
    return false;
  };

  TankRoundEngine.prototype.stepTick = function () {
    if (this.finished) return true;
    this.time = this.tick * C.dt;

    this._updateDangerZone();
    this._collectDecisions();
    this._stepTanksAndFire();
    this._stepBulletsAndHits();

    this.tick++;
    this.time = this.tick * C.dt;
    return this._checkRoundEnd();
  };

  // ==================== 50-Game Tournament Series Manager ====================
  function TankSeries(options) {
    options = options || {};
    this.seriesSeed = String(options.seed || "TT-CUP-2026");
    this.totalGames = Math.max(1, Math.min(200, options.totalGames || C.defaultTotalGames));
    this.selectedIds = Array.isArray(options.selectedIds) && options.selectedIds.length >= 2
      ? options.selectedIds.slice()
      : CFG.ROSTER.map(function (b) { return b.id; });
    this.visualMode = options.visualMode !== false;
    this.onEvent = typeof options.onEvent === "function" ? options.onEvent : null;
    this.onRoundFinished = typeof options.onRoundFinished === "function" ? options.onRoundFinished : null;

    this.completedGames = 0;
    this.draws = 0;
    this.currentGameIndex = 1;
    this.seriesFinished = false;
    this.roundHistory = [];

    this.scores = {};
    for (var i = 0; i < this.selectedIds.length; i++) {
      var meta = CFG.getBotMeta(this.selectedIds[i]);
      if (!meta) continue;
      this.scores[meta.id] = {
        id: meta.id,
        name: meta.name,
        shortName: meta.shortName,
        vendor: meta.vendor,
        color: meta.color,
        dark: meta.dark,
        light: meta.light,
        labelColor: meta.labelColor,
        file: meta.file,
        wins: 0,
        kills: 0,
        ricochetKills: 0,
        maxBounceKill: 0,
        selfKills: 0,
        points: 0,
        version: "-",
        avgLatencyMs: 0,
        errorCount: 0
      };
    }

    this.round = null;
    this.startRound(1);
  }

  TankSeries.prototype.startRound = function (gameIdx) {
    this.currentGameIndex = gameIdx;
    var rSeed = this.seriesSeed + "-G" + gameIdx;
    this.round = new TankRoundEngine({
      seed: rSeed,
      gameIndex: gameIdx,
      totalGames: this.totalGames,
      selectedIds: this.selectedIds,
      visualMode: this.visualMode,
      seriesScores: this.scores,
      onEvent: this.onEvent
    });
    // Sync versions
    for (var i = 0; i < this.round.tanks.length; i++) {
      var tk = this.round.tanks[i];
      if (this.scores[tk.id]) this.scores[tk.id].version = tk.version;
    }
  };

  TankSeries.prototype.commitCurrentRound = function () {
    var r = this.round;
    if (!r || !r.finished || r._committed) return;
    r._committed = true;

    this.completedGames++;
    if (!r.winnerId) this.draws++;

    for (var i = 0; i < r.tanks.length; i++) {
      var tk = r.tanks[i];
      var sc = this.scores[tk.id];
      if (!sc) continue;
      if (r.winnerId === tk.id) sc.wins++;
      sc.kills += tk.roundKills;
      sc.ricochetKills += tk.roundRicochetKills;
      if (tk.roundMaxBounceKill > sc.maxBounceKill) sc.maxBounceKill = tk.roundMaxBounceKill;
      if (tk.roundSelfKill) sc.selfKills++;
      sc.points += tk.roundPoints;
      sc.avgLatencyMs = tk.avgLatencyMs;
      sc.errorCount += tk.runtimeErrorCount;
    }

    var winnerMeta = r.winnerId ? CFG.getBotMeta(r.winnerId) : null;
    this.roundHistory.push({
      gameIndex: r.gameIndex,
      seed: r.seed,
      mazeNumber: r.mazeNumber,
      durationSec: +r.time.toFixed(1),
      outcome: r.roundOutcome,
      winnerId: r.winnerId,
      winnerName: winnerMeta ? winnerMeta.shortName : "平局"
    });

    if (this.completedGames >= this.totalGames) {
      this.seriesFinished = true;
    }
    if (this.onRoundFinished) {
      this.onRoundFinished(r);
    }
  };

  TankSeries.prototype.getStandings = function (sortBy) {
    var arr = [];
    for (var id in this.scores) {
      if (this.scores.hasOwnProperty(id)) arr.push(this.scores[id]);
    }
    arr.sort(function (a, b) {
      if (sortBy === "wins") {
        if (b.wins !== a.wins) return b.wins - a.wins;
        if (b.kills !== a.kills) return b.kills - a.kills;
        return b.points - a.points;
      }
      if (b.points !== a.points) return b.points - a.points;
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.kills !== a.kills) return b.kills - a.kills;
      return b.ricochetKills - a.ricochetKills;
    });
    return arr;
  };

  TankSeries.prototype.simulateRemainingHeadless = function (onProgress, onDone) {
    var self = this;
    var cancelled = false;
    this.visualMode = false;

    function runChunk() {
      if (cancelled) return;
      var chunkStart = performance.now();
      while (!self.seriesFinished && (performance.now() - chunkStart < 28)) {
        if (!self.round.finished) {
          self.round.visualMode = false;
          while (!self.round.finished) self.round.stepTick();
        }
        self.commitCurrentRound();
        if (!self.seriesFinished) {
          self.startRound(self.currentGameIndex + 1);
        }
      }
      if (onProgress) onProgress(self.completedGames, self.totalGames);
      if (self.seriesFinished) {
        self.visualMode = true;
        if (onDone) onDone(self.getStandings("points"));
      } else {
        setTimeout(runChunk, 0);
      }
    }

    setTimeout(runChunk, 0);
    return { cancel: function () { cancelled = true; self.visualMode = true; } };
  };

  // ==================== Zero-CORS Conformity Gate ====================
  var FORBIDDEN_PATTERNS = [
    { name: "Math.random", re: /\bMath\s*\.\s*random\b/ },
    { name: "Date", re: /\bDate\b/ },
    { name: "performance", re: /\bperformance\b/ },
    { name: "fetch", re: /\bfetch\s*\(/ },
    { name: "XMLHttpRequest", re: /\bXMLHttpRequest\b/ },
    { name: "WebSocket", re: /\bWebSocket\b/ },
    { name: "document", re: /\bdocument\b/ },
    { name: "localStorage", re: /\blocalStorage\b/ },
    { name: "sessionStorage", re: /\bsessionStorage\b/ },
    { name: "eval", re: /\beval\s*\(/ },
    { name: "new Function", re: /\bnew\s+Function\b/ }
  ];

  function runConformityCheck() {
    var reports = [];
    for (var i = 0; i < CFG.ROSTER.length; i++) {
      var meta = CFG.ROSTER[i];
      var loadErr = window.BOT_LOAD_ERRORS && window.BOT_LOAD_ERRORS[meta.id];
      var handle = resolveBotHandle(meta.id);
      var issues = [];
      var warnings = [];

      if (loadErr) {
        issues.push("加载/语法报错：" + loadErr.message + (loadErr.line ? " (行 " + loadErr.line + ")" : ""));
      }
      if (!handle) {
        issues.push("未注册 window.BOTS[\"" + meta.id + "\"]");
      } else {
        var src = "";
        try {
          src += Function.prototype.toString.call(handle.decide) + "\n";
          if (handle.onRoundStart) src += Function.prototype.toString.call(handle.onRoundStart);
        } catch (_) {}
        for (var fi = 0; fi < FORBIDDEN_PATTERNS.length; fi++) {
          if (FORBIDDEN_PATTERNS[fi].re.test(src)) {
            issues.push("静态扫描检测到禁用 API：" + FORBIDDEN_PATTERNS[fi].name);
          }
        }
      }

      reports.push({
        id: meta.id, name: meta.name, shortName: meta.shortName, file: meta.file,
        version: handle ? handle.version : "-",
        status: issues.length > 0 ? "FAIL" : "PASS",
        issues: issues, warnings: warnings, avgMs: 0, p99Ms: 0, maxMs: 0
      });
    }

    // 120-tick runtime dry-run with live API traps
    var trapHits = {};
    var activeBotId = null;
    var origMathRandom = Math.random;
    var origDateNow = Date.now;
    var origFetch = typeof window !== "undefined" ? window.fetch : undefined;

    function recordTrap(apiName) {
      if (!activeBotId) return;
      if (!trapHits[activeBotId]) trapHits[activeBotId] = {};
      trapHits[activeBotId][apiName] = true;
    }

    var latenciesById = {};
    var errorsById = {};
    var nonFiniteById = {};
    var purityFailById = {};

    var sim = new TankRoundEngine({ seed: "CONFORMITY-TANK-V1", visualMode: false });
    for (var pi = 0; pi < sim.tanks.length; pi++) {
      var tk = sim.tanks[pi];
      if (!tk.handle) continue;
      latenciesById[tk.id] = [];
      (function (botId, realHandle) {
        tk.handle = {
          version: realHandle.version,
          onRoundStart: realHandle.onRoundStart,
          decide: function (state) {
            activeBotId = botId;
            var t0 = performance.now();
            var out;
            try {
              out = realHandle.decide(state);
            } catch (e) {
              errorsById[botId] = (errorsById[botId] || 0) + 1;
              activeBotId = null;
              throw e;
            }
            latenciesById[botId].push(performance.now() - t0);
            if (!out || typeof out !== "object" || !Number.isFinite(out.move) || !Number.isFinite(out.turn)) {
              nonFiniteById[botId] = (nonFiniteById[botId] || 0) + 1;
            }
            if (state.tick === 12 && out && typeof out === "object") {
              var out2 = null;
              try { out2 = realHandle.decide(state); } catch (_) {}
              if (
                !out2 ||
                Math.abs((out.move || 0) - (out2.move || 0)) > 1e-6 ||
                Math.abs((out.turn || 0) - (out2.turn || 0)) > 1e-6 ||
                !!out.fire !== !!out2.fire
              ) {
                purityFailById[botId] = true;
              }
            }
            activeBotId = null;
            return out;
          }
        };
      })(tk.id, tk.handle);
    }

    try {
      Math.random = function () { recordTrap("Math.random()"); return origMathRandom.call(Math); };
      Date.now = function () { recordTrap("Date.now()"); return origDateNow.call(Date); };
      if (typeof window !== "undefined" && origFetch) {
        window.fetch = function () { recordTrap("fetch()"); throw new Error("fetch() forbidden"); };
      }
      for (var t = 0; t < 120 && !sim.finished; t++) sim.stepTick();
    } finally {
      Math.random = origMathRandom;
      Date.now = origDateNow;
      if (typeof window !== "undefined" && origFetch) window.fetch = origFetch;
      activeBotId = null;
    }

    for (var ri = 0; ri < reports.length; ri++) {
      var rep = reports[ri];
      var lats = latenciesById[rep.id] || [];
      if (lats.length > 0) {
        var sorted = lats.slice().sort(function (a, b) { return a - b; });
        var sum = 0;
        for (var li = 0; li < sorted.length; li++) sum += sorted[li];
        rep.avgMs = +(sum / sorted.length).toFixed(3);
        rep.p99Ms = +sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))].toFixed(3);
        rep.maxMs = +sorted[sorted.length - 1].toFixed(3);
      }
      if (trapHits[rep.id]) {
        for (var api in trapHits[rep.id]) {
          if (trapHits[rep.id].hasOwnProperty(api)) rep.issues.push("运行态捕获违规调用：" + api);
        }
      }
      if (errorsById[rep.id]) rep.issues.push("试跑抛出异常 " + errorsById[rep.id] + " 次");
      if (nonFiniteById[rep.id]) rep.issues.push("返回非有限 move/turn " + nonFiniteById[rep.id] + " 次");
      if (purityFailById[rep.id]) rep.warnings.push("同帧重复调用结果不一致");
      if (rep.p99Ms > C.botLatencyWarnMs) rep.warnings.push("单帧 p99 耗时 " + rep.p99Ms + "ms > 8ms");

      if (rep.issues.length > 0) rep.status = "FAIL";
      else if (rep.warnings.length > 0) rep.status = "WARN";
      else rep.status = "PASS";
    }

    return reports;
  }

  window.TankRoundEngine = TankRoundEngine;
  window.TankSeries = TankSeries;
  window.TANK_TOOLS = {
    runConformityCheck: runConformityCheck,
    findEarliestWallHit: findEarliestWallHit,
    hasLineOfSight: hasLineOfSight
  };
})();
