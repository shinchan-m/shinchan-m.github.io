(function () {
  "use strict";
  window.BOTS = window.BOTS || {};

  var mem = {};

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a <= -Math.PI) a += Math.PI * 2;
    return a;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function buildCorners(walls) {
    var map = {};
    var out = [];
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      var k1 = w.x1 + "," + w.y1;
      var k2 = w.x2 + "," + w.y2;
      if (!map[k1]) { map[k1] = true; out.push({ x: w.x1, y: w.y1 }); }
      if (!map[k2]) { map[k2] = true; out.push({ x: w.x2, y: w.y2 }); }
    }
    return out;
  }

  function rayWall(x, y, dx, dy, R, walls, corners) {
    var bestT = 1e9;
    var nx = 0, ny = 0;
    var i, w, t, hx, hy;
    for (i = 0; i < walls.length; i++) {
      w = walls[i];
      if (w.orientation === "H") {
        var yw = w.y1;
        if (dy > 1e-9) {
          t = (yw - R - y) / dy;
          if (t >= 0 && t < bestT) {
            hx = x + dx * t;
            if (hx >= w.x1 && hx <= w.x2) { bestT = t; nx = 0; ny = -1; }
          }
        } else if (dy < -1e-9) {
          t = (yw + R - y) / dy;
          if (t >= 0 && t < bestT) {
            hx = x + dx * t;
            if (hx >= w.x1 && hx <= w.x2) { bestT = t; nx = 0; ny = 1; }
          }
        }
      } else {
        var xw = w.x1;
        if (dx > 1e-9) {
          t = (xw - R - x) / dx;
          if (t >= 0 && t < bestT) {
            hy = y + dy * t;
            if (hy >= w.y1 && hy <= w.y2) { bestT = t; nx = -1; ny = 0; }
          }
        } else if (dx < -1e-9) {
          t = (xw + R - x) / dx;
          if (t >= 0 && t < bestT) {
            hy = y + dy * t;
            if (hy >= w.y1 && hy <= w.y2) { bestT = t; nx = 1; ny = 0; }
          }
        }
      }
    }
    var a = dx * dx + dy * dy;
    if (a > 1e-12) {
      var R2 = R * R;
      for (var ci = 0; ci < corners.length; ci++) {
        var cp = corners[ci];
        var fx = x - cp.x, fy = y - cp.y;
        var halfB = fx * dx + fy * dy;
        if (halfB >= 0) continue;
        var cVal = fx * fx + fy * fy - R2;
        if (cVal < 0) continue;
        var disc = halfB * halfB - a * cVal;
        if (disc < 0) continue;
        var tc = (-halfB - Math.sqrt(disc)) / a;
        if (tc >= 0 && tc < bestT) {
          var hcx = x + dx * tc, hcy = y + dy * tc;
          var nnx = hcx - cp.x, nny = hcy - cp.y;
          var nl = Math.hypot(nnx, nny);
          if (nl > 1e-9) { bestT = tc; nx = nnx / nl; ny = nny / nl; }
        }
      }
    }
    if (bestT > 1e8) return null;
    return { t: bestT, nx: nx, ny: ny };
  }

  function firstWallDist(x, y, ang, walls, corners) {
    var dx = Math.cos(ang) * 400;
    var dy = Math.sin(ang) * 400;
    var hit = rayWall(x, y, dx, dy, 7, walls, corners);
    return hit ? hit.t * 400 : 1e9;
  }

  function losClear(x1, y1, x2, y2, walls) {
    var d1x = x2 - x1, d1y = y2 - y1;
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      var d2x = w.x2 - w.x1, d2y = w.y2 - w.y1;
      var den = d1x * d2y - d1y * d2x;
      if (Math.abs(den) < 1e-9) continue;
      var rx = w.x1 - x1, ry = w.y1 - y1;
      var t = (rx * d2y - ry * d2x) / den;
      var u = (rx * d1y - ry * d1x) / den;
      if (t >= 0.02 && t <= 0.98 && u >= 0 && u <= 1) return false;
    }
    return true;
  }

  function segPointDistSq(x0, y0, x1, y1, px, py) {
    var dx = x1 - x0, dy = y1 - y0;
    var a = dx * dx + dy * dy;
    if (a < 1e-12) return Math.hypot(px - x0, py - y0);
    var u = clamp(((px - x0) * dx + (py - y0) * dy) / a, 0, 1);
    var cx = x0 + dx * u, cy = y0 + dy * u;
    return Math.hypot(px - cx, py - cy);
  }

  function simulateHit(x, y, ang, walls, corners, targets, maxBounces, lifeDist) {
    var spd = 250;
    var vx = Math.cos(ang) * spd, vy = Math.sin(ang) * spd;
    var px = x, py = y;
    var traveled = 0, bounces = 0;
    var R = 7, hitR = 19;
    while (traveled < lifeDist && bounces <= maxBounces) {
      var horizon = lifeDist - traveled;
      var dx = (vx / spd) * horizon, dy = (vy / spd) * horizon;
      var hit = rayWall(px, py, dx, dy, R, walls, corners);
      var ex, ey;
      if (!hit) { ex = px + dx; ey = py + dy; }
      else { ex = px + dx * hit.t; ey = py + dy * hit.t; }
      for (var ti = 0; ti < targets.length; ti++) {
        var tg = targets[ti];
        if (segPointDistSq(px, py, ex, ey, tg.x, tg.y) < hitR) return { hit: true, bounces: bounces };
      }
      if (!hit) break;
      px = ex; py = ey;
      var dot = vx * hit.nx + vy * hit.ny;
      if (dot < 0) { vx -= 2 * dot * hit.nx; vy -= 2 * dot * hit.ny; }
      var s = Math.hypot(vx, vy);
      if (s > 1e-6) { vx = vx / s * spd; vy = vy / s * spd; }
      bounces++;
      traveled += horizon * hit.t;
      px += hit.nx * 0.02; py += hit.ny * 0.02;
    }
    return { hit: false, bounces: bounces };
  }

  function bounceSolution(sx, sy, en, walls, corners) {
    var best = null;
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      var mx, my, ix, iy, t;
      if (w.orientation === "H") {
        my = 2 * w.y1 - en.y; mx = en.x;
        if (Math.abs(my - sy) < 1e-9) continue;
        t = (w.y1 - sy) / (my - sy);
        if (t <= 0 || t >= 1) continue;
        ix = sx + (mx - sx) * t;
        if (ix < w.x1 - 6 || ix > w.x2 + 6) continue;
        iy = w.y1;
      } else {
        mx = 2 * w.x1 - en.x; my = en.y;
        if (Math.abs(mx - sx) < 1e-9) continue;
        t = (w.x1 - sx) / (mx - sx);
        if (t <= 0 || t >= 1) continue;
        iy = sy + (my - sy) * t;
        if (iy < w.y1 - 6 || iy > w.y2 + 6) continue;
        ix = w.x1;
      }
      if (!losClear(sx, sy, ix, iy, walls)) continue;
      if (!losClear(ix, iy, en.x, en.y, walls)) continue;
      var ang = Math.atan2(my - sy, mx - sx);
      var fd = firstWallDist(sx, sy, ang, walls, corners);
      if (fd < 34) continue;
      var d = Math.hypot(en.x - sx, en.y - sy);
      if (!best || d < best.dist) best = { ang: ang, dist: d };
    }
    return best;
  }

  function bfsNext(maze, sr, sc, tr, tc) {
    if (sr === tr && sc === tc) return { r: tr, c: tc };
    var rows = maze.rows, cols = maze.cols;
    var visited = [], parent = [];
    var r, c;
    for (r = 0; r < rows; r++) {
      visited.push(new Array(cols).fill(false));
      parent.push(new Array(cols));
    }
    var q = [{ r: sr, c: sc }];
    visited[sr][sc] = true;
    var head = 0, found = false;
    while (head < q.length) {
      var cur = q[head++];
      if (cur.r === tr && cur.c === tc) { found = true; break; }
      var g = maze.grid[cur.r][cur.c];
      var steps = [
        { ok: !g.top && cur.r > 0, r: cur.r - 1, c: cur.c },
        { ok: !g.right && cur.c < cols - 1, r: cur.r, c: cur.c + 1 },
        { ok: !g.bottom && cur.r < rows - 1, r: cur.r + 1, c: cur.c },
        { ok: !g.left && cur.c > 0, r: cur.r, c: cur.c - 1 }
      ];
      for (var i = 0; i < 4; i++) {
        var st = steps[i];
        if (st.ok && !visited[st.r][st.c]) {
          visited[st.r][st.c] = true;
          parent[st.r][st.c] = cur;
          q.push({ r: st.r, c: st.c });
        }
      }
    }
    if (!found) return { r: sr, c: sc };
    var cr = tr, cc = tc;
    while (parent[cr][cc] && !(parent[cr][cc].r === sr && parent[cr][cc].c === sc)) {
      var p = parent[cr][cc];
      cr = p.r; cc = p.c;
    }
    return { r: cr, c: cc };
  }

  window.BOTS["doubao_seed_lite"] = {
    version: "v1.0",
    onRoundStart: function () {
      mem = { corners: null, lastX: 0, lastY: 0, stuck: 0, unstick: 0 };
    },
    decide: function (state) {
      var me = state.me;
      var maze = state.maze;
      var c = state.constants || {};
      var enemies = state.enemies || [];
      var bullets = state.bullets || [];
      var walls = maze.walls;

      if (!mem.corners) mem.corners = buildCorners(walls);
      var corners = mem.corners;

      var barrel = c.barrelLength || 21;

      if (Math.hypot(me.x - mem.lastX, me.y - mem.lastY) < 0.5) mem.stuck++;
      else mem.stuck = 0;
      mem.lastX = me.x; mem.lastY = me.y;
      if (mem.stuck > 20) { mem.unstick = 16; mem.stuck = 0; }

      var danger = null;
      var bestT = 0.6;
      for (var bi = 0; bi < bullets.length; bi++) {
        var b = bullets[bi];
        if (!b.canKillMe) continue;
        var bspd2 = b.vx * b.vx + b.vy * b.vy;
        if (bspd2 < 1) continue;
        var rx = me.x - b.x, ry = me.y - b.y;
        var tHit = (rx * b.vx + ry * b.vy) / bspd2;
        if (tHit > 0 && tHit < bestT) {
          var px = b.x + b.vx * tHit;
          var py = b.y + b.vy * tHit;
          if (Math.hypot(me.x - px, me.y - py) < 36) {
            bestT = tHit; danger = b;
          }
        }
      }

      if (danger) {
        var bAng = Math.atan2(danger.vy, danger.vx);
        var sideA = normAngle(bAng + Math.PI * 0.5);
        var sideB = normAngle(bAng - Math.PI * 0.5);
        var dA = firstWallDist(me.x, me.y, sideA, walls, corners);
        var dB = firstWallDist(me.x, me.y, sideB, walls, corners);
        var chosenAng = dA > dB ? sideA : sideB;
        var diff = normAngle(chosenAng - me.angle);
        var move, turn;
        if (Math.abs(diff) > Math.PI * 0.55) {
          turn = clamp(normAngle(chosenAng + Math.PI - me.angle) * 3, -1, 1);
          move = -1;
        } else {
          turn = clamp(diff * 3, -1, 1);
          move = 1;
        }
        return { move: move, turn: turn, fire: false };
      }

      var target = null;
      var nearestDist = Infinity;
      for (var ei = 0; ei < enemies.length; ei++) {
        var en = enemies[ei];
        var ed = Math.hypot(en.x - me.x, en.y - me.y);
        if (ed < nearestDist) { nearestDist = ed; target = en; }
      }

      var dz = state.dangerZone || {};
      var inDanger = false;
      if (dz.active) {
        var margin = 48;
        if (me.x < dz.minX + margin || me.x > dz.maxX - margin ||
            me.y < dz.minY + margin || me.y > dz.maxY - margin) inDanger = true;
      }

      var aimAng = null;
      var aimBounce = false;

      if (target && !inDanger) {
        var leadT = nearestDist / 250;
        var tx = target.x + (target.vx || 0) * leadT;
        var ty = target.y + (target.vy || 0) * leadT;
        if (losClear(me.x, me.y, tx, ty, walls)) {
          aimAng = Math.atan2(ty - me.y, tx - me.x);
        } else {
          var sol = bounceSolution(me.x, me.y, target, walls, corners);
          if (sol) { aimAng = sol.ang; aimBounce = true; }
        }
      }

      var move = 0, turn = 0, fire = false;

      var sr = (typeof me.row === "number") ? me.row : Math.floor(me.y / maze.cellSize);
      var sc = (typeof me.col === "number") ? me.col : Math.floor(me.x / maze.cellSize);
      var tr, tc;
      if (inDanger || !target) {
        tr = Math.floor(maze.rows / 2);
        tc = Math.floor(maze.cols / 2);
      } else {
        tr = (typeof target.row === "number") ? target.row : Math.floor(target.y / maze.cellSize);
        tc = (typeof target.col === "number") ? target.col : Math.floor(target.x / maze.cellSize);
      }

      if (mem.unstick > 0) {
        mem.unstick--;
        return { move: -0.8, turn: mem.unstick % 2 === 0 ? 1 : -1, fire: false };
      }

      if (aimAng !== null) {
        var err = normAngle(aimAng - me.angle);
        turn = clamp(err * 3.2, -1, 1);
        if (nearestDist > 200) move = 0.85;
        else if (nearestDist < 100) move = -0.7;
        else move = 0.15;

        var muzzleClear = firstWallDist(me.x, me.y, me.angle, walls, corners) > barrel + 12;
        var ammoOk = me.ammoAvailable > 0 && me.fireCooldown <= 0;
        if (ammoOk && muzzleClear && Math.abs(err) < 0.13) {
          if (aimBounce) {
            var res = simulateHit(me.x, me.y, aimAng, walls, corners, [target], 3, 900);
            if (res.hit) fire = true;
          } else {
            fire = true;
          }
        }
      } else {
        var next = bfsNext(maze, sr, sc, tr, tc);
        var wx = (next.c + 0.5) * maze.cellSize;
        var wy = (next.r + 0.5) * maze.cellSize;
        var navAng = Math.atan2(wy - me.y, wx - me.x);
        var navErr = normAngle(navAng - me.angle);
        turn = clamp(navErr * 3.0, -1, 1);
        move = Math.abs(navErr) < 0.9 ? 1.0 : 0.25;
      }

      return { move: clamp(move, -1, 1), turn: clamp(turn, -1, 1), fire: fire };
    }
  };
})();
