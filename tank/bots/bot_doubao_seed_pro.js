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

  function segSeg(ax, ay, bx, by, cx, cy, dx, dy) {
    var d1x = bx - ax, d1y = by - ay;
    var d2x = dx - cx, d2y = dy - cy;
    var denom = d1x * d2y - d1y * d2x;
    if (Math.abs(denom) < 1e-9) return false;
    var rx = cx - ax, ry = cy - ay;
    var t = (rx * d2y - ry * d2x) / denom;
    var u = (rx * d1y - ry * d1x) / denom;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1;
  }

  function losClear(ax, ay, bx, by, walls) {
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      if (segSeg(ax, ay, bx, by, w.x1, w.y1, w.x2, w.y2)) return false;
    }
    return true;
  }

  function rayWallDist(x, y, ang, walls) {
    var dx = Math.cos(ang), dy = Math.sin(ang);
    var best = 9999;
    var ori = null;
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      var t;
      if (w.orientation === "H") {
        if (Math.abs(dy) < 1e-6) continue;
        t = (w.y1 - y) / dy;
        if (t > 1 && t < best) {
          var hx = x + dx * t;
          if (hx >= w.x1 - 5 && hx <= w.x2 + 5) { best = t; ori = "H"; }
        }
      } else {
        if (Math.abs(dx) < 1e-6) continue;
        t = (w.x1 - x) / dx;
        if (t > 1 && t < best) {
          var hy = y + dy * t;
          if (hy >= w.y1 - 5 && hy <= w.y2 + 5) { best = t; ori = "V"; }
        }
      }
    }
    return { dist: best, ori: ori };
  }

  function bfsNext(maze, sr, sc, tr, tc) {
    var rows = maze.rows, cols = maze.cols;
    var visited = [], parent = [];
    var r, c;
    for (r = 0; r < rows; r++) {
      visited.push(new Array(cols));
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

  function nearestThreat(state, me) {
    var best = null, bestT = 0.7;
    for (var i = 0; i < state.bullets.length; i++) {
      var b = state.bullets[i];
      if (!b.canKillMe) continue;
      var rx = me.x - b.x, ry = me.y - b.y;
      var v2 = b.vx * b.vx + b.vy * b.vy;
      if (v2 < 1) continue;
      var t = (rx * b.vx + ry * b.vy) / v2;
      if (t < 0 || t > bestT) continue;
      var px = b.x + b.vx * t, py = b.y + b.vy * t;
      var miss = Math.hypot(me.x - px, me.y - py);
      if (miss < 30) {
        bestT = t;
        best = b;
      }
    }
    return best;
  }

  function ricochetAim(state, me, en) {
    var walls = state.maze.walls;
    var leadT = Math.hypot(en.x - me.x, en.y - me.y) / 250;
    var ex = en.x + en.vx * leadT;
    var ey = en.y + en.vy * leadT;
    var best = { ang: null, err: 9, dist: 9999 };
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      var mx, my, bx, by;
      if (w.orientation === "H") {
        my = 2 * w.y1 - ey;
        mx = ex;
        var tH = (w.y1 - me.y) / (my - me.y);
        if (tH <= 0 || tH >= 1) continue;
        bx = me.x + (mx - me.x) * tH;
        by = w.y1;
        if (bx < w.x1 - 6 || bx > w.x2 + 6) continue;
      } else {
        mx = 2 * w.x1 - ex;
        my = ey;
        var tV = (w.x1 - me.x) / (mx - me.x);
        if (tV <= 0 || tV >= 1) continue;
        bx = w.x1;
        by = me.y + (my - me.y) * tV;
        if (by < w.y1 - 6 || by > w.y2 + 6) continue;
      }
      if (!losClear(me.x, me.y, bx, by, walls)) continue;
      if (!losClear(bx, by, ex, ey, walls)) continue;
      var ang = Math.atan2(my - me.y, mx - me.x);
      var err = Math.abs(normAngle(ang - me.angle));
      var d = Math.hypot(bx - me.x, by - me.y);
      if (err < best.err || (Math.abs(err - best.err) < 0.05 && d < best.dist)) {
        best = { ang: ang, err: err, dist: d };
      }
    }
    return best;
  }

  window.BOTS["doubao_seed_pro"] = {
    version: "v1.0",
    onRoundStart: function () {
      mem = { lastX: 0, lastY: 0, stuck: 0, unstick: 0, cool: 0 };
    },
    decide: function (state) {
      var me = state.me;
      var maze = state.maze;
      var walls = maze.walls;
      var move = 0, turn = 0, fire = false;

      if (Math.hypot(me.x - mem.lastX, me.y - mem.lastY) < 0.45) mem.stuck++;
      else mem.stuck = 0;
      mem.lastX = me.x; mem.lastY = me.y;
      if (mem.stuck > 24) { mem.unstick = 18; mem.stuck = 0; }

      var threat = nearestThreat(state, me);
      if (threat) {
        var bAng = Math.atan2(threat.vy, threat.vx);
        var s1 = normAngle(bAng + Math.PI * 0.5);
        var s2 = normAngle(bAng - Math.PI * 0.5);
        var e1 = Math.abs(normAngle(s1 - me.angle));
        var e2 = Math.abs(normAngle(s2 - me.angle));
        var dodge = e1 < e2 ? s1 : s2;
        var diff = normAngle(dodge - me.angle);
        if (Math.abs(diff) > Math.PI * 0.55) {
          turn = clamp(normAngle(dodge + Math.PI - me.angle) * 3, -1, 1);
          move = -1;
        } else {
          turn = clamp(diff * 3, -1, 1);
          move = 1;
        }
        return { move: move, turn: turn, fire: false };
      }

      var dz = state.dangerZone;
      var centerR = Math.floor(maze.rows / 2);
      var centerC = Math.floor(maze.cols / 2);

      var near = null, nearD = Infinity;
      for (var i = 0; i < state.enemies.length; i++) {
        var en = state.enemies[i];
        var d = Math.hypot(en.x - me.x, en.y - me.y);
        if (d < nearD) { nearD = d; near = en; }
      }

      var edge = dz.active && (
        me.x < dz.minX + 55 || me.x > dz.maxX - 55 ||
        me.y < dz.minY + 55 || me.y > dz.maxY - 55
      );

      var front = rayWallDist(me.x, me.y, me.angle, walls);
      var safeBarrel = front.dist > 30;
      var canFire = me.ammoAvailable > 0 && me.fireCooldown <= 0 && safeBarrel;

      var aimEnemy = null;
      if (near && !edge) aimEnemy = near;

      if (aimEnemy) {
        var lead = nearD / 250;
        var tx = aimEnemy.x + aimEnemy.vx * lead;
        var ty = aimEnemy.y + aimEnemy.vy * lead;
        var direct = losClear(me.x, me.y, aimEnemy.x, aimEnemy.y, walls);
        var aimAng = Math.atan2(ty - me.y, tx - me.x);
        var aimErr = normAngle(aimAng - me.angle);

        if (direct) {
          turn = clamp(aimErr * 3.5, -1, 1);
          move = nearD > 190 ? 0.8 : (nearD < 95 ? -0.6 : 0.15);
          if (canFire && Math.abs(aimErr) < 0.13) fire = true;
        } else {
          var ric = ricochetAim(state, me, aimEnemy);
          if (ric.ang !== null) {
            var rErr = normAngle(ric.ang - me.angle);
            turn = clamp(rErr * 3.5, -1, 1);
            move = Math.abs(rErr) < 0.3 ? 0.1 : 0.3;
            if (canFire && ric.dist > 40 && ric.dist < 360 && Math.abs(rErr) < 0.15) fire = true;
          } else {
            var nav = bfsNext(maze, me.row, me.col, aimEnemy.row, aimEnemy.col);
            var nx = (nav.c + 0.5) * maze.cellSize;
            var ny = (nav.r + 0.5) * maze.cellSize;
            var nAng = Math.atan2(ny - me.y, nx - me.x);
            var nErr = normAngle(nAng - me.angle);
            turn = clamp(nErr * 3.0, -1, 1);
            move = Math.abs(nErr) < 0.9 ? 1.0 : 0.25;
          }
        }
      } else {
        var tr = centerR, tc = centerC;
        var nav2 = bfsNext(maze, me.row, me.col, tr, tc);
        var wx = (nav2.c + 0.5) * maze.cellSize;
        var wy = (nav2.r + 0.5) * maze.cellSize;
        var navAng = Math.atan2(wy - me.y, wx - me.x);
        var navErr = normAngle(navAng - me.angle);
        if (mem.unstick > 0) {
          mem.unstick--;
          move = -0.8;
          turn = state.rand < 0.5 ? 1 : -1;
        } else {
          turn = clamp(navErr * 3.0, -1, 1);
          move = Math.abs(navErr) < 0.9 ? 1.0 : 0.25;
        }
      }

      if (state.victoryCountdown !== null) {
        move = 0.3;
        fire = false;
      }

      return { move: clamp(move, -1, 1), turn: clamp(turn, -1, 1), fire: fire === true };
    }
  };
})();
