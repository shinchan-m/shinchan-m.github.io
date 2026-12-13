(function () {
  "use strict";
  window.BOTS = window.BOTS || {};

  // 初始基线测试坦克（用于验收迷宫/反弹物理；正式赛时将由对应大模型重写）
  var lastX = 0, lastY = 0, stuckTicks = 0, unstickTicks = 0;

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a <= -Math.PI) a += Math.PI * 2;
    return a;
  }

  function segHitWall(ax, ay, bx, by, walls) {
    var d1x = bx - ax, d1y = by - ay;
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      var d2x = w.x2 - w.x1, d2y = w.y2 - w.y1;
      var denom = d1x * d2y - d1y * d2x;
      if (Math.abs(denom) < 1e-9) continue;
      var rx = w.x1 - ax, ry = w.y1 - ay;
      var t = (rx * d2y - ry * d2x) / denom;
      var u = (rx * d1y - ry * d1x) / denom;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return true;
    }
    return false;
  }

  // 轻量单级直线/1次反弹预判，确保不开贴墙自杀枪
  function rayFirstWallDist(x, y, ang, walls) {
    var dx = Math.cos(ang), dy = Math.sin(ang);
    var bestT = 9999;
    var hitOri = null;
    for (var i = 0; i < walls.length; i++) {
      var w = walls[i];
      if (w.orientation === "H") {
        if (Math.abs(dy) < 1e-6) continue;
        var th = (w.y1 - y) / dy;
        if (th > 2 && th < bestT) {
          var hx = x + dx * th;
          if (hx >= w.x1 - 4 && hx <= w.x2 + 4) { bestT = th; hitOri = "H"; }
        }
      } else {
        if (Math.abs(dx) < 1e-6) continue;
        var tv = (w.x1 - x) / dx;
        if (tv > 2 && tv < bestT) {
          var hy = y + dy * tv;
          if (hy >= w.y1 - 4 && hy <= w.y2 + 4) { bestT = tv; hitOri = "V"; }
        }
      }
    }
    return { dist: bestT, ori: hitOri };
  }

  function bfsNextCell(maze, sr, sc, tr, tc) {
    if (sr === tr && sc === tc) return { r: tr, c: tc };
    var rows = maze.rows, cols = maze.cols;
    var visited = [];
    var parent = [];
    for (var r = 0; r < rows; r++) {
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

  window.BOTS["claude_fable_52"] = {
    version: "baseline-0.1",
    onRoundStart: function () {
      lastX = 0; lastY = 0; stuckTicks = 0; unstickTicks = 0;
    },
    decide: function (state) {
      var me = state.me;
      var maze = state.maze;
      var c = state.constants;
      var move = 1;
      var turn = 0;
      var fire = false;

      // 卡墙防呆检测
      if (Math.hypot(me.x - lastX, me.y - lastY) < 0.45) stuckTicks++;
      else stuckTicks = 0;
      lastX = me.x; lastY = me.y;
      if (stuckTicks > 24) { unstickTicks = 18; stuckTicks = 0; }

      // 1. 优先躲避即将命中的危险子弹（未来 0.55s 直线预判）
      var dangerBullet = null;
      var minThreatTime = 0.60;
      for (var bi = 0; bi < state.bullets.length; bi++) {
        var b = state.bullets[bi];
        if (!b.canKillMe) continue;
        var rx = me.x - b.x;
        var ry = me.y - b.y;
        var bSpd2 = b.vx * b.vx + b.vy * b.vy;
        if (bSpd2 < 1) continue;
        var tHit = (rx * b.vx + ry * b.vy) / bSpd2;
        if (tHit > 0 && tHit < minThreatTime) {
          var px = b.x + b.vx * tHit;
          var py = b.y + b.vy * tHit;
          if (Math.hypot(me.x - px, me.y - py) < 34) {
            minThreatTime = tHit;
            dangerBullet = b;
          }
        }
      }

      if (dangerBullet) {
        // 垂直于弹道方向闪避（可前进或倒车）
        var bAng = Math.atan2(dangerBullet.vy, dangerBullet.vx);
        var side1 = normAngle(bAng + Math.PI * 0.5);
        var side2 = normAngle(bAng - Math.PI * 0.5);
        var err1 = normAngle(side1 - me.angle);
        var err2 = normAngle(side2 - me.angle);
        var chosenAng = Math.abs(err1) < Math.abs(err2) ? side1 : side2;
        var diff = normAngle(chosenAng - me.angle);
        if (Math.abs(diff) > Math.PI * 0.55) {
          // 倒车比掉头更快！
          var revDiff = normAngle(chosenAng + Math.PI - me.angle);
          turn = Math.max(-1, Math.min(1, revDiff * 3));
          move = -1;
        } else {
          turn = Math.max(-1, Math.min(1, diff * 3));
          move = 1;
        }
        return { move: move, turn: turn, fire: false };
      }

      // 2. 确定导航目标（30s 后优先回红区中心，否则追最近敌人）
      var targetR = Math.floor(maze.rows / 2);
      var targetC = Math.floor(maze.cols / 2);
      var nearestEnemy = null;
      var nearestDist = Infinity;

      for (var ei = 0; ei < state.enemies.length; ei++) {
        var en = state.enemies[ei];
        var ed = Math.hypot(en.x - me.x, en.y - me.y);
        if (ed < nearestDist) { nearestDist = ed; nearestEnemy = en; }
      }

      var dz = state.dangerZone;
      var nearDangerEdge = dz.active && (
        me.x < dz.minX + 55 || me.x > dz.maxX - 55 ||
        me.y < dz.minY + 55 || me.y > dz.maxY - 55
      );

      if (!nearDangerEdge && nearestEnemy) {
        targetR = nearestEnemy.row;
        targetC = nearestEnemy.col;
      }

      // 3. 直线瞄准 & 安全开火判断（绝不贴近死墙自杀！）
      var frontWall = rayFirstWallDist(me.x, me.y, me.angle, maze.walls);
      var safeToFire = frontWall.dist > 46 && me.ammoAvailable > 0 && me.fireCooldown <= 0;

      if (nearestEnemy && !segHitWall(me.x, me.y, nearestEnemy.x, nearestEnemy.y, maze.walls)) {
        var aimAng = Math.atan2(nearestEnemy.y - me.y, nearestEnemy.x - me.x);
        var aimErr = normAngle(aimAng - me.angle);
        turn = Math.max(-1, Math.min(1, aimErr * 3.5));
        move = nearestDist > 180 ? 0.8 : (nearestDist < 90 ? -0.6 : 0.2);
        if (safeToFire && Math.abs(aimErr) < 0.14) fire = true;
      } else {
        // BFS 迷宫寻路前进
        var nextCell = bfsNextCell(maze, me.row, me.col, targetR, targetC);
        var wx = (nextCell.c + 0.5) * maze.cellSize;
        var wy = (nextCell.r + 0.5) * maze.cellSize;
        var navAng = Math.atan2(wy - me.y, wx - me.x);
        var navErr = normAngle(navAng - me.angle);

        if (unstickTicks > 0) {
          unstickTicks--;
          move = -0.8;
          turn = state.rand < 0.5 ? 1 : -1;
        } else {
          turn = Math.max(-1, Math.min(1, navErr * 3.0));
          move = Math.abs(navErr) < 0.9 ? 1.0 : 0.25;
        }

        // 偶尔尝试 1 次反弹盲射（仅当炮口距墙安全且有富余弹药）
        if (safeToFire && nearestEnemy && me.ammoAvailable >= 4 && state.tick % 25 === 0) {
          if (frontWall.dist > 60 && frontWall.dist < 320 && frontWall.ori) {
            var hx = me.x + Math.cos(me.angle) * frontWall.dist;
            var hy = me.y + Math.sin(me.angle) * frontWall.dist;
            var rAng = frontWall.ori === "H" ? -me.angle : normAngle(Math.PI - me.angle);
            var ex = nearestEnemy.x - hx;
            var ey = nearestEnemy.y - hy;
            var eAng = Math.atan2(ey, ex);
            if (Math.abs(normAngle(eAng - rAng)) < 0.16 && !segHitWall(hx, hy, nearestEnemy.x, nearestEnemy.y, maze.walls)) {
              fire = true;
            }
          }
        }
      }

      return { move: move, turn: turn, fire: fire };
    }
  };
})();