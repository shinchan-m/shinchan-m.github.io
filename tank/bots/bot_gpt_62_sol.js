(function () {
  "use strict";

  var ID = "gpt_62_sol", PI = Math.PI, TAU = 2 * PI, EPS = 1e-7;
  var abs = Math.abs, min = Math.min, max = Math.max, floor = Math.floor;
  var cos = Math.cos, sin = Math.sin, sqrt = Math.sqrt, atan = Math.atan2;
  var TRACK_DT = 0.125, TRACK_N = 22, LOOK = TRACK_DT * TRACK_N;
  var world = null;

  function cap(n, a, b) { return min(b, max(a, n)); }
  function sq(n) { return n * n; }
  function len(x, y) { return sqrt(x * x + y * y); }
  function wrap(a) {
    if (a > TAU || a < -TAU) a %= TAU;
    return a > PI ? a - TAU : a < -PI ? a + TAU : a;
  }
  function bucket(m, x, y) {
    return cap(floor(y / m.size), 0, m.rows - 1) * m.cols + cap(floor(x / m.size), 0, m.cols - 1);
  }

  function setup(s) {
    var a = s.maze, c = s.constants, n = a.cols * a.rows;
    var m = { cols: a.cols, rows: a.rows, size: a.cellSize, w: a.width, h: a.height,
      tank: c.tankWallEffRadius, ball: c.bulletWallEffRadius, hit: c.bulletTankHitRadius,
      speed: c.bulletSpeed, muzzle: c.barrelLength, immune: c.selfImmunityTime,
      dt: c.dt, walls: [], bins: [], graph: [], cx: [], cy: [],
      center: 0, distances: [], history: Object.create(null), scan: 0, aim: null, bank: [],
      bankAt: -99, bankIndex: 0, routeAt: -99, route: null, plan: null, tick: -1 };
    m.center = bucket(m, m.w / 2, m.h / 2);
    var ordered = a.walls.map(function (w) {
      var h = w.orientation === "H" || w.y1 === w.y2;
      return { h: h, base: h ? w.y1 : w.x1, lo: h ? min(w.x1, w.x2) : min(w.y1, w.y2),
        hi: h ? max(w.x1, w.x2) : max(w.y1, w.y2), seen: 0 };
    }).sort(function (u, v) { return Number(u.h) - Number(v.h) || u.base - v.base || u.lo - v.lo; });
    var i, j, r, q, w, last;
    for (i = 0; i < ordered.length; i++) {
      w = ordered[i]; last = m.walls[m.walls.length - 1];
      if (last && last.h === w.h && last.base === w.base && last.hi + EPS >= w.lo) last.hi = max(last.hi, w.hi);
      else m.walls.push(w);
    }
    for (i = 0; i < n; i++) m.bins[i] = [];
    var pad = max(m.tank, m.ball) + 1;
    for (i = 0; i < m.walls.length; i++) {
      w = m.walls[i];
      var x0 = w.h ? w.lo : w.base, x1 = w.h ? w.hi : w.base;
      var y0 = w.h ? w.base : w.lo, y1 = w.h ? w.base : w.hi;
      var l = max(0, floor((x0 - pad) / m.size)), u = min(m.cols - 1, floor((x1 + pad) / m.size));
      var t = max(0, floor((y0 - pad) / m.size)), b = min(m.rows - 1, floor((y1 + pad) / m.size));
      for (r = t; r <= b; r++) for (j = l; j <= u; j++) m.bins[r * m.cols + j].push(w);
    }
    for (i = 0; i < n; i++) {
      r = floor(i / m.cols); q = i % m.cols;
      m.cx[i] = (q + 0.5) * m.size; m.cy[i] = (r + 0.5) * m.size;
      var g = a.grid[r][q], adj = [];
      if (q > 0 && !g.left) adj.push(i - 1);
      if (q + 1 < m.cols && !g.right) adj.push(i + 1);
      if (r > 0 && !g.top) adj.push(i - m.cols);
      if (r + 1 < m.rows && !g.bottom) adj.push(i + m.cols);
      m.graph.push(adj);
    }
    for (i = 0; i < n; i++) {
      var d = new Uint8Array(n), fifo = [i]; d.fill(255); d[i] = 0;
      for (j = 0; j < fifo.length; j++) {
        var v = fifo[j], ns = m.graph[v];
        for (q = 0; q < ns.length; q++) if (d[ns[q]] === 255) { d[ns[q]] = d[v] + 1; fifo.push(ns[q]); }
      }
      m.distances.push(d);
    }
    return m;
  }

  // Check each capsule once while stepping through the grid cells the ray crosses.
  function wallHit(m, x, y, ux, uy, limit, radius) {
    var best = limit, nx = 0, ny = 0, face = null, flat = false;
    var cx = cap(floor(x / m.size), 0, m.cols - 1), cy = cap(floor(y / m.size), 0, m.rows - 1);
    var ix = ux >= 0 ? 1 : -1, iy = uy >= 0 ? 1 : -1, s = ++m.scan;
    var ax = abs(ux), ay = abs(uy);
    var tx = ax < EPS ? Infinity : ((cx + (ix > 0 ? 1 : 0)) * m.size - x) / ux;
    var ty = ay < EPS ? Infinity : ((cy + (iy > 0 ? 1 : 0)) * m.size - y) / uy;
    var sx = ax < EPS ? Infinity : m.size / ax, sy = ay < EPS ? Infinity : m.size / ay;
    var r2 = radius * radius;
    while (cx >= 0 && cx < m.cols && cy >= 0 && cy < m.rows) {
      var ws = m.bins[cy * m.cols + cx];
      for (var i = 0; i < ws.length; i++) {
        var w = ws[i];
        if (w.seen === s) continue;
        w.seen = s;
        var p = w.h ? uy : ux, q = w.h ? ux : uy;
        var y0 = w.h ? y : x, x0 = w.h ? x : y;
        if (abs(p) >= EPS) {
          var side = p < 0 ? 1 : -1, t = (w.base + side * radius - y0) / p, along = x0 + q * t;
          if (t >= -EPS && t < best && along >= w.lo && along <= w.hi) {
            best = max(0, t); nx = w.h ? 0 : side; ny = w.h ? side : 0; face = w; flat = true;
          }
        }
        var oy = y0 - w.base;
        for (var end = 0; end < 2; end++) {
          var ox = x0 - (end ? w.hi : w.lo), dot = ox * q + oy * p;
          if (dot >= 0) continue;
          var det = dot * dot - ox * ox - oy * oy + r2;
          if (det <= EPS) continue;
          t = -dot - sqrt(det);
          if (t < -EPS || t >= best) continue;
          var j = ox + q * t, k = oy + p * t;
          if (end ? j < 0 : j > 0) continue;
          best = max(0, t); nx = (w.h ? j : k) / radius; ny = (w.h ? k : j) / radius;
          face = w; flat = false;
        }
      }
      if (min(tx, ty) > best + EPS) break;
      if (tx < ty) { tx += sx; cx += ix; } else { ty += sy; cy += iy; }
    }
    return { length: best, nx: nx, ny: ny, face: face, flat: flat };
  }

  function push(m, x, y, out) {
    var r = m.tank, r2 = r * r;
    x = cap(x, r, m.w - r); y = cap(y, r, m.h - r);
    for (var pass = 0; pass < 3; pass++) {
      var ws = m.bins[bucket(m, x, y)], touched = false;
      for (var j = 0; j < ws.length; j++) {
        var w = ws[j], dx = x - (w.h ? cap(x, w.lo, w.hi) : w.base);
        var dy = y - (w.h ? w.base : cap(y, w.lo, w.hi)), d2 = dx * dx + dy * dy;
        if (d2 >= r2 || d2 < EPS) continue;
        var rscale = (r + 0.0001) / sqrt(d2) - 1;
        x += dx * rscale; y += dy * rscale; touched = true;
      }
      if (!touched) break;
    }
    out.x = x; out.y = y; return out;
  }

  function segments(m, x, y, vx, vy, until, bounces, limit) {
    var speed = len(vx, vy), path = [], t = 0;
    if (speed < EPS) return path;
    var dx = vx / speed, dy = vy / speed;
    for (var i = 0; i < limit && t < until - EPS; i++) {
      var h = wallHit(m, x, y, dx, dy, speed * (until - t), m.ball);
      var end = t + h.length / speed, u = x + dx * h.length, v = y + dy * h.length;
      if (end > t + EPS) path.push({ x: x, y: y, u: u, v: v, vx: dx * speed, vy: dy * speed,
        t: t, end: end, bounces: bounces, contact: h.face ? h : null });
      if (!h.face) break;
      var k = 2 * (dx * h.nx + dy * h.ny);
      dx -= k * h.nx; dy -= k * h.ny; x = u + 0.001 * h.nx; y = v + 0.001 * h.ny;
      bounces++; t = end;
    }
    return path;
  }

  function forecast(s, m) {
    var targets = [], c = s.constants, me = s.me, out = {};
    for (var i = 0; i < s.enemies.length; i++) {
      var e = s.enemies[i], dx = e.vx || 0, dy = e.vy || 0, speed = len(dx, dy);
      var scale = min(1, c.forwardSpeed / max(EPS, speed)); dx *= scale; dy *= scale;
      var prior = m.history[e.id], same = 0, turn = 0, turns = 0;
      if (prior) {
        var dt = (s.tick - prior.tick) * m.dt;
        if (dt > 0 && dt < 0.12) {
          var steady = len(dx - prior.dx, dy - prior.dy) < 12 + 3 * speed * dt;
          same = steady ? min(0.8, prior.same + dt) : 0;
          var spin = cap(wrap(e.angle - prior.a) / dt, -c.turnSpeed, c.turnSpeed);
          if (steady && speed > 24 && abs(spin) > 0.2 && abs(dx * sin(e.angle) - dy * cos(e.angle)) < speed * 0.25) {
            turns = spin * prior.turn > 0 ? min(0.45, prior.turns + dt) : dt;
            turn = turns > dt ? 0.65 * prior.turn + 0.35 * spin : spin;
          }
        } else if (!dt) { same = prior.same; turn = prior.turn; turns = prior.turns; }
      }
      m.history[e.id] = { dx: dx, dy: dy, a: e.angle, same: same, turn: turn, turns: turns, tick: s.tick };
      var tr = { id: e.id, e: e, x: [e.x], y: [e.y], vx: [], vy: [], speed: speed,
        d: len(e.x - me.x, e.y - me.y), minX: e.x, maxX: e.x, minY: e.y, maxY: e.y,
        cell: bucket(m, e.x, e.y), awake: same };
      var x = e.x, y = e.y, span = 0.68 + min(0.85, same * 2.4), decay = 1;
      var omega = turn * cap((turns - 0.04) * 8, 0, 1) * TRACK_DT / 2, u = cos(omega), v = sin(omega);
      for (var j = 0; j < TRACK_N; j++) {
        if ((j + 0.5) * TRACK_DT > span) decay *= 0.64;
        if (speed > EPS) for (var k = 0; k < 2; k++) {
          if (omega && j * TRACK_DT < span) { var ndx = dx * u - dy * v; dy = dy * u + dx * v; dx = ndx; }
          push(m, x + dx * decay * TRACK_DT / 2, y + dy * decay * TRACK_DT / 2, out); x = out.x; y = out.y;
        }
        tr.x.push(x); tr.y.push(y); tr.vx.push((x - tr.x[j]) / TRACK_DT); tr.vy.push((y - tr.y[j]) / TRACK_DT);
        tr.minX = min(tr.minX, x); tr.maxX = max(tr.maxX, x); tr.minY = min(tr.minY, y); tr.maxY = max(tr.maxY, y);
      }
      targets.push(tr);
    }
    targets.sort(function (u, v) { return u.d - v.d; });
    return targets;
  }

  function arena(s, m, time) {
    var dz = s.dangerZone, start = dz.startTime, stop = s.timeLimit;
    var q = cap((min(stop - m.dt, time) - start) / max(0.1, stop - start), 0, 1);
    var x = m.w * q / 2, y = m.h * q / 2;
    return [max(x, dz.minX), max(y, dz.minY), min(m.w - x, dz.maxX), min(m.h - y, dz.maxY)];
  }

  function margin(z, x, y) { return min(x - z[0], y - z[1], z[2] - x, z[3] - y); }

  function projectiles(s, m, targets, frames) {
    var slices = [], density = new Float64Array(m.graph.length), c = s.constants, dt = m.dt, reach = frames * dt;
    var x = s.me.x, y = s.me.y, speed = c.forwardSpeed, front = false;
    var maxD = (speed + m.speed) * reach + 48;
    for (var j = 0; j < frames; j++) slices.push([]);
    function add(path, armed, weight) {
      for (var k = 0; k < path.length; k++) {
        var p = path[k], from = max(p.t, p.bounces === 0 ? armed : 0), to = p.end;
        if (to <= from) continue;
        if (weight === 1 && from < 0.85) {
          density[bucket(m, p.x, p.y)] += 0.16;
          density[bucket(m, (p.x + p.u) / 2, (p.y + p.v) / 2)] += 0.18;
        }
        for (var i = max(0, floor(from / dt)); i < frames && i * dt < to; i++) {
          var t = max(from, i * dt), end = min(to, (i + 1) * dt);
          if (end <= t) continue;
          var ax = p.x + p.vx * (t - p.t), ay = p.y + p.vy * (t - p.t);
          var d2 = sq(x - ax) + sq(y - ay);
          if (d2 > sq(48 + speed * (i + 1) * dt)) continue;
          var dx = p.vx * (end - t), dy = p.vy * (end - t);
          slices[i].push(ax, ay, dx, dy, 1 / (dx * dx + dy * dy || 1), weight);
          if (weight === 1 && i < 42 && d2 < sq(37 + 25 * i * dt)) front = true;
        }
      }
    }
    for (j = 0; j < s.bullets.length; j++) {
      var b = s.bullets[j];
      if (sq(b.x - x) + sq(b.y - y) > maxD * maxD) continue;
      var armed = (b.isMine || b.ownerId === ID) ? max(0, m.immune - b.age - dt) : 0;
      add(segments(m, b.x, b.y, b.vx, b.vy, min(reach, b.timeLeft), b.bounces, 24), armed, 1);
    }
    for (j = 0; j < targets.length; j++) {
      var tr = targets[j], e = tr.e;
      if (tr.d > 320 || e.activeBullets >= c.maxBullets) continue;
      var ux = cos(e.angle), uy = sin(e.angle), rx = x - e.x, ry = y - e.y;
      var line = rx * ux + ry * uy;
      if (line < m.muzzle || abs(rx * uy - ry * ux) > 53) continue;
      if (wallHit(m, e.x, e.y, ux, uy, max(m.muzzle + 2, line - 14), m.ball).face) continue;
      add(segments(m, e.x + m.muzzle * ux, e.y + m.muzzle * uy, m.speed * ux, m.speed * uy, min(0.73, reach), 0, 5), 0, 0.19);
    }
    return { slices: slices, density: density, front: front };
  }

  function visible(m, x, y, tx, ty, r, slack) {
    var dx = tx - x, dy = ty - y, d = len(dx, dy);
    return d <= slack || !wallHit(m, x, y, dx / d, dy / d, d - slack, r).face;
  }

  function route(s, m, foes, density) {
    var me = s.me, c = s.constants, source = bucket(m, me.x, me.y), edges = m.graph;
    var n = edges.length, cx = m.w / 2, cy = m.h / 2;
    var left = s.timeLimit - s.time;
    if (!foes.length && margin(arena(s, m, s.time + min(left, s.victoryCountdown == null ? 2.5 : s.victoryCountdown)), me.x, me.y) > 2) {
      return { x: me.x, y: me.y, home: false, hold: true };
    }
    var home = !foes.length || s.time >= 23.5 || s.time + m.distances[source][m.center] * 0.94 >= s.dangerZone.startTime - 1.6;
    if (home && (source === m.center || visible(m, me.x, me.y, cx, cy, m.tank, 0.01))) {
      return { x: cx, y: cy, home: true, hold: false, settle: true };
    }
    if (m.route && m.routeFrom === source && m.route.home === home && m.routeCount === foes.length && s.tick - m.routeAt < 8) return m.route;
    var cost = new Float64Array(n), eta = new Float64Array(n), used = new Uint8Array(n), predecessor = new Int16Array(n);
    cost.fill(Infinity); predecessor.fill(-1); cost[source] = 0;
    var i, j, k, a, b, nz, turn, travel, next;
    for (i = 0; i < n; i++) {
      a = -1;
      for (j = 0; j < n; j++) if (!used[j] && (a < 0 || cost[j] < cost[a])) a = j;
      if (a < 0 || !Number.isFinite(cost[a])) break;
      used[a] = 1;
      for (j = 0; j < edges[a].length; j++) {
        b = edges[a][j];
        if (used[b]) continue;
        turn = 0;
        var heading = atan(m.cy[b] - m.cy[a], m.cx[b] - m.cx[a]);
        if (a === source) turn = min(abs(wrap(heading - me.angle)) / c.turnSpeed,
          abs(wrap(heading - me.angle + PI)) / c.turnSpeed + 0.22) * 0.58;
        else if (predecessor[a] >= 0 && b - a !== a - predecessor[a]) turn = 0.20;
        travel = eta[a] + turn + m.size / (c.forwardSpeed * 0.94);
        nz = s.time + travel + 0.4 > s.dangerZone.startTime ?
          margin(arena(s, m, s.time + travel + 0.4), m.cx[b], m.cy[b]) : m.size;
        next = cost[a] + 1 + turn * 0.9 + min(1.8, density[b]) * 0.65 + max(0, 12 - nz) * 0.10;
        if (next < cost[b]) { cost[b] = next; eta[b] = travel; predecessor[b] = a; }
      }
    }
    var pick = m.center, val = Infinity, goalX = cx, goalY = cy;
    if (!home) {
      // Look for a nearby firing lane. Chasing the last sighting is the fallback.
      for (i = 0; i < n; i++) {
        var dist = m.distances[source][i];
        if (dist > 6 || !Number.isFinite(cost[i])) continue;
        var x = i === source ? me.x : m.cx[i], y = i === source ? me.y : m.cy[i];
        var canRetreat = edges[i].length, local = Infinity;
        for (j = 0; j < foes.length; j++) {
          var e = foes[j], vx = e.e.x - x, vy = e.e.y - y, d = len(vx, vy);
          if (d < 54 || d > 330 || cost[i] + 0.6 >= val) continue;
          if (!visible(m, x, y, e.e.x, e.e.y, m.ball + 1, 4)) continue;
          var alignment = abs(wrap(atan(vy, vx) - me.angle));
          var pointed = (vx * cos(e.e.angle) + vy * sin(e.e.angle)) < -0.85 * d;
          var quality = 0.55 + abs(d - 135) * 0.012 + alignment * 0.26 + (pointed && d < 175 ? 0.54 : 0);
          if (!me.ammoAvailable && i === source && d < 155) quality += 2.8;
          local = min(local, quality);
        }
        var utility = cost[i] + local + (canRetreat <= 1 ? 0.70 : 0) + min(1.8, density[i]) * 0.65 +
          0.025 * m.distances[i][m.center];
        if (utility < val) { val = utility; pick = i; }
      }
      for (j = 0; j < foes.length; j++) {
        var near = foes[j], cell = near.cell;
        var chase = cost[cell] + 2.65 + min(1, near.d / 350) + (edges[cell].length < 2 ? 0.45 : 0);
        if (cell !== source && chase < val) { val = chase; pick = cell; }
      }
      if (!Number.isFinite(val)) {
        var best = -Infinity;
        for (j = 0; j < edges[source].length; j++) {
          b = edges[source][j];
          var rank = edges[b].length - density[b] - 0.24 * m.distances[b][m.center];
          if (rank > best) { best = rank; pick = b; }
        }
      }
      goalX = pick === source ? me.x : m.cx[pick]; goalY = pick === source ? me.y : m.cy[pick];
    }
    if (source !== pick) {
      var path = [];
      for (k = pick; k !== source && k >= 0 && path.length <= n; k = predecessor[k]) path.push(k);
      if (k === source) {
        goalX = m.cx[path[path.length - 1]]; goalY = m.cy[path[path.length - 1]];
        if (!visible(m, me.x, me.y, goalX, goalY, m.tank - 0.08, 0.1)) {
          goalX = m.cx[source]; goalY = m.cy[source];
        } else for (i = path.length - 2; i >= max(0, path.length - 4); i--) {
          b = path[i];
          if (!visible(m, me.x, me.y, m.cx[b], m.cy[b], m.tank + 0.12, 0.1)) break;
          if (home && margin(arena(s, m, s.time + eta[b] + 0.3), m.cx[b], m.cy[b]) <= 0) break;
          goalX = m.cx[b]; goalY = m.cy[b];
        }
      }
    }
    m.routeFrom = source; m.routeAt = s.tick; m.routeCount = foes.length;
    m.route = { x: goalX, y: goalY, home: home, hold: source === pick && !home };
    return m.route;
  }

  // Unfold up to two flat reflections, then solve the moving intercept on its time interval.
  function lead(m, tr, x, y, sx, ox, sy, oy) {
    var i = 0, j = TRACK_N, speed = m.speed, muzzle = m.muzzle;
    if (sq(sx * tr.x[j] + ox - x) + sq(sy * tr.y[j] + oy - y) > sq(muzzle + speed * LOOK)) return null;
    while (j > i + 1) {
      var k = (i + j) >> 1;
      if (sq(sx * tr.x[k] + ox - x) + sq(sy * tr.y[k] + oy - y) > sq(muzzle + speed * TRACK_DT * k)) i = k;
      else j = k;
    }
    var dx = sx * tr.x[i] + ox - x, dy = sy * tr.y[i] + oy - y;
    var t = i * TRACK_DT, r = muzzle + speed * t, u = sx * tr.vx[i], v = sy * tr.vy[i];
    var diff = dx * dx + dy * dy - r * r, dt = 0;
    if (diff > EPS) {
      var b = r * speed - dx * u - dy * v, a = speed * speed - u * u - v * v;
      dt = cap(diff / max(EPS, b + sqrt(max(0, b * b + a * diff))), 0, TRACK_DT);
    }
    return { a: atan(dy + v * dt, dx + u * dt), t: t + dt };
  }

  function nearWall(w, x, y) {
    var u = w.h ? x : y, v = w.h ? y : x;
    return sq(v - w.base) + sq(u - cap(u, w.lo, w.hi));
  }

  function flatRange(w, face, x, y, ux, uy) {
    var d = w.h ? uy : ux;
    if (abs(d) < EPS) return -1;
    var at = (face - (w.h ? y : x)) / d;
    var along = w.h ? x + at * ux : y + at * uy;
    return at > 0 && along >= w.lo + 0.1 && along <= w.hi - 0.1 ? at : -1;
  }

  function bankAim(m, tr, x, y, a, f, b, g) {
    var sx = 1, sy = 1, ox = 0, oy = 0;
    if (b) { if (b.h) { sy = -1; oy = 2 * g; } else { sx = -1; ox = 2 * g; } }
    if (a.h) { sy = -sy; oy = 2 * f - oy; } else { sx = -sx; ox = 2 * f - ox; }
    var p = lead(m, tr, x, y, sx, ox, sy, oy);
    if (!p) return null;
    var ux = cos(p.a), uy = sin(p.a), L = m.muzzle + m.speed * p.t;
    var d = flatRange(a, f, x, y, ux, uy);
    if (d <= m.muzzle + 3 || d >= L) return null;
    if (!b) return p;
    x += d * ux; y += d * uy;
    if (a.h) uy = -uy; else ux = -ux;
    var d2 = flatRange(b, g, x, y, ux, uy);
    return d2 <= 0 || d + d2 >= L ? null : p;
  }

  function refreshBanks(s, m, foes) {
    var me = s.me, x = me.x, y = me.y, walls = m.walls, ordered = [], bank = [], known = Object.create(null);
    var i, j, k;
    for (i = 0; i < walls.length; i++) {
      var d = nearWall(walls[i], x, y);
      if (d < sq(305)) ordered.push({ w: walls[i], d: d });
    }
    ordered.sort(function (p, q) { return p.d - q.d; });
    function add(p, hops, w) {
      if (!p) return;
      var key = Math.round(p.a * 640);
      if (known[key]) return;
      known[key] = true;
      bank.push({ a: p.a, sort: p.t + 0.30 * abs(wrap(p.a - me.angle)) - (hops >= 2 ? 0.28 : 0), w: w });
    }
    for (i = 0; i < foes.length; i++) {
      var tr = foes[i];
      if (tr.d > 500) break;
      for (j = 0; j < min(14, ordered.length); j++) {
        var a = ordered[j].w, face = a.base + ((a.h ? y : x) >= a.base ? m.ball : -m.ball);
        add(bankAim(m, tr, x, y, a, face, null, 0), 1, a);
      }
      if (i >= 3) continue;
      var near = [], tx = tr.x[8], ty = tr.y[8];
      for (j = 0; j < walls.length; j++) {
        d = nearWall(walls[j], tx, ty);
        if (d < sq(200)) near.push({ w: walls[j], d: d });
      }
      near.sort(function (p, q) { return p.d - q.d; });
      for (j = 0; j < min(9, ordered.length); j++) {
        a = ordered[j].w; face = a.base + ((a.h ? y : x) >= a.base ? m.ball : -m.ball);
        for (k = 0; k < min(8, near.length); k++) {
          var b = near[k].w;
          if (a === b) continue;
          var side = b.base + ((b.h ? ty : tx) >= b.base ? m.ball : -m.ball);
          add(bankAim(m, tr, x, y, a, face, b, side), 2, a);
        }
      }
    }
    bank.sort(function (p, q) { return p.sort - q.sort; });
    m.bank = bank; m.bankIndex = 0; m.bankAt = s.tick; m.bankX = x; m.bankY = y;
  }

  function meet(x, y, vx, vy, dt, radius, out) {
    var p = vx * vx + vy * vy, rv = x * vx + y * vy, c = x * x + y * y - radius * radius;
    if (c >= 0 && (p < EPS || rv >= 0)) return false;
    var closest = cap(-rv / (p || 1), 0, dt), d2 = sq(x + vx * closest) + sq(y + vy * closest);
    if (d2 >= radius * radius) return false;
    var root = c <= 0 ? 0 : c / (-rv + sqrt(max(0, rv * rv - p * c)));
    out.enter = root; out.depth = 1 - sqrt(d2) / radius;
    return true;
  }

  function firstContacts(m, path, targets) {
    var moving = null, still = null, out = {}, r = m.hit;
    for (var i = 0; i < path.length; i++) {
      var b = path[i], minX = min(b.x, b.u) - r, maxX = max(b.x, b.u) + r;
      var minY = min(b.y, b.v) - r, maxY = max(b.y, b.v) + r;
      var testStill = !still, testMove = !moving;
      if (!testStill && !testMove) break;
      for (var j = 0; j < targets.length; j++) {
        var tr = targets[j], e = tr.e;
        if (maxX < tr.minX || minX > tr.maxX || maxY < tr.minY || minY > tr.maxY) continue;
        if ((testStill || (testMove && tr.speed < 1)) && e.x >= minX && e.x <= maxX && e.y >= minY && e.y <= maxY &&
            meet(b.x - e.x, b.y - e.y, b.vx, b.vy, b.end - b.t, r, out)) {
          var t = b.t + out.enter;
          var contact = { target: tr, t: t, depth: out.depth, bounces: b.bounces };
          if (testStill && (!still || t < still.t)) still = contact;
          if (testMove && tr.speed < 1 && (!moving || t < moving.t)) moving = contact;
        }
        if (!testMove || tr.speed < 1) continue;
        var from = cap(floor(b.t / TRACK_DT), 0, TRACK_N - 1), to = cap(floor(b.end / TRACK_DT), from, TRACK_N - 1);
        var enter = Infinity, depth = 0;
        for (var k = from; k <= to; k++) {
          var start = max(b.t, k * TRACK_DT), end = min(b.end, (k + 1) * TRACK_DT);
          if (end <= start || (moving && start > moving.t && !Number.isFinite(enter))) break;
          var x = b.x + b.vx * (start - b.t) - tr.x[k] - tr.vx[k] * (start - k * TRACK_DT);
          var y = b.y + b.vy * (start - b.t) - tr.y[k] - tr.vy[k] * (start - k * TRACK_DT);
          if (meet(x, y, b.vx - tr.vx[k], b.vy - tr.vy[k], end - start, r, out)) {
            enter = min(enter, start + out.enter); depth = max(depth, out.depth);
          } else if (Number.isFinite(enter)) break;
        }
        if (Number.isFinite(enter) && (!moving || enter < moving.t)) {
          moving = { target: tr, t: enter, depth: depth, bounces: b.bounces };
        }
      }
    }
    return { moving: moving, still: still };
  }

  function volley(s, m, foes, x, y, a, face) {
    var ux = cos(a), uy = sin(a), short = wallHit(m, x, y, ux, uy, m.muzzle + 2.5, m.ball);
    if (short.face) return null;
    var mx = x + ux * m.muzzle, my = y + uy * m.muzzle, r = m.hit;
    var sure = r - s.constants.forwardSpeed * m.dt - 2;
    for (var j = 0; j < foes.length; j++) {
      var q = foes[j].e;
      if (sq(mx - q.x) + sq(my - q.y) < sure * sure) return { a: a, value: 1.10, t: 0, sure: true, id: q.id, bounces: 0 };
    }
    var path = segments(m, mx, my, ux * m.speed, uy * m.speed, LOOK, 0, 16);
    if (!path.length || (face && (!path[0].contact || path[0].contact.face !== face))) return null;
    var first = firstContacts(m, path, foes), f = first.moving, g = first.still;
    if (!f && !g) return null;
    var self = Infinity, out = {};
    for (var i = 1; i < path.length && path[i].t < 0.87; i++) {
      var p = path[i];
      if (meet(p.x - x, p.y - y, p.vx, p.vy, min(p.end, 0.87) - p.t, r + 1.5, out)) {
        self = p.t + out.enter; break;
      }
    }
    if (self < 0.19 && (!f || f.t >= self || f.t > 0.09)) return null;
    var weight = f ? min(0.98, 0.75 + f.target.speed * 0.0028 + f.target.awake * 0.14) : 0.94;
    if (!f && g && g.target.speed < 18) weight = 0.65;
    function award(h) {
      if (!h || h.t >= self) return 0;
      var gain = h.bounces >= 2 ? 1.48 : h.bounces ? 1.02 : 1;
      return gain * (0.50 + 0.50 * h.depth) / (1 + 1.17 * sq(h.t)) - (Number.isFinite(self) ? (0.87 - self) * 0.14 : 0);
    }
    var vf = max(0, award(f)) * weight, vg = max(0, award(g)) * (1 - weight);
    if (vf + vg < 0.035) return null;
    var expected = vf >= vg ? f : g;
    return { a: a, value: vf + vg, t: expected.t, sure: false, id: expected.target.id, bounces: expected.bounces };
  }

  function bestShot(s, m, foes, busy) {
    var me = s.me, x = me.x, y = me.y, best = null, merits = 0;
    var tested = Object.create(null);
    function offer(a, wall) {
      var key = Math.round(wrap(a) * 1400);
      if (tested[key]) return;
      var shot = volley(s, m, foes, x, y, a, wall);
      if (!wall || shot) tested[key] = true;
      if (!shot) return;
      var merit = shot.value / (1 + abs(wrap(a - me.angle)) * 0.46);
      if (merit > merits) { best = shot; merits = merit; }
    }
    offer(me.angle, null);
    if (m.aim) offer(m.aim.a, null);
    for (var i = 0; i < foes.length; i++) {
      var p = lead(m, foes[i], x, y, 1, 0, 1, 0);
      if (p) offer(p.a, null);
    }
    if (!busy || !best) {
      if (s.tick - m.bankAt >= 5 || sq(m.bankX - x) + sq(m.bankY - y) > sq(27)) refreshBanks(s, m, foes);
      var budget = busy ? 5 : me.fireCooldown > 0.09 ? 12 : 20;
      for (i = 0; i < budget && m.bankIndex < m.bank.length; i++) {
        var option = m.bank[m.bankIndex++]; offer(option.a, option.w);
      }
      // Rotating probes also discover rounded-cap and longer bounce trajectories.
      var phase = (s.tick * 7) % 17;
      offer(me.angle + 0.066 * (phase - 8), null);
      offer(me.angle + 0.112 * ((phase * 9) % 17 - 8), null);
      offer(me.angle + (phase - 8) * 0.38, null);
    }
    m.aim = best;
    return best && best.value >= 0.125 ? best : null;
  }

  var NAV = { mode: 1 }, STILL = { mode: 0, move: 0, turn: 0 };

  function fixed(move, turn) { return { mode: 0, move: move, turn: turn }; }

  function steer(x, y, a, c, goal, out) {
    var dx = goal.x - x, dy = goal.y - y, d = len(dx, dy);
    if (d < 0.008) { out.move = 0; out.turn = 0; return; }
    var f = wrap(atan(dy, dx) - a), b = wrap(f + PI);
    var reverse = abs(b) / c.turnSpeed + min(d, 85) / c.reverseSpeed <
      abs(f) / c.turnSpeed + min(d, 85) / c.forwardSpeed;
    var heading = reverse ? b : f, sign = reverse ? -1 : 1;
    var step = c.turnSpeed * c.dt, turn = cap(heading / step, -1, 1);
    var error = heading - turn * step, alignment = cos(error);
    var speed = reverse ? c.reverseSpeed : c.forwardSpeed;
    out.turn = turn;
    // A moving turn near the center can keep circling instead of converging.
    out.move = goal.settle && d < 22 && abs(error) > (d < 6 ? EPS : 0.16) ? 0 :
      sign * min(1, d / (speed * c.dt)) * max(0, alignment);
  }

  function itinerary(first, until, second, last, tail) {
    var parts = [];
    if (until > 0) parts.push({ cmd: first, end: until });
    if (last > until) parts.push({ cmd: second, end: last });
    return { parts: parts, tail: tail };
  }

  function retain(saved, tick) {
    if (!saved || tick <= saved.tick || tick - saved.tick > 8) return null;
    var age = tick - saved.tick, parts = [];
    for (var i = 0; i < saved.plan.parts.length; i++) {
      var p = saved.plan.parts[i];
      if (p.end > age) parts.push({ cmd: p.cmd, end: p.end - age });
    }
    return parts.length ? { parts: parts, tail: saved.plan.tail } : null;
  }

  function prepareMotion(s, m, foes, goal, frames) {
    var zone = null, people = [], dt = m.dt;
    if (s.dangerZone.active || s.time + frames * dt >= s.dangerZone.startTime) {
      zone = [];
      for (var i = 0; i < frames; i++) zone.push(arena(s, m, s.time + (i + 1) * dt));
    }
    var nearest = min(foes.length, 5);
    for (i = 3; i < frames; i += 4) {
      var row = [], t = (i + 1) * dt, k = min(TRACK_N - 1, floor(t / TRACK_DT));
      for (var j = 0; j < nearest; j++) {
        var tr = foes[j];
        if (tr.d > 340) break;
        row.push(tr.x[k] + (t - k * TRACK_DT) * tr.vx[k], tr.y[k] + (t - k * TRACK_DT) * tr.vy[k]);
      }
      people[i] = row;
    }
    return { zone: zone, people: people, goal: goal, frames: frames };
  }

  function movePlan(s, m, field, bullets, aim, plan) {
    var me = s.me, x = me.x, y = me.y, a = me.angle, c = s.constants, dt = m.dt, goal = field.goal;
    var out = {}, command = {}, phases = plan.parts, at = 0;
    var xs = [x], ys = [y], risk = 0, bad = 0, clearance = Infinity, travel = 0, pose = 0;
    var mv0 = 0, turn0 = 0, a0 = a, last = field.frames, nearestThreat = m.hit + 25;
    var r2 = sq(m.hit + 0.45), soft = nearestThreat * nearestThreat;
    var aimWeight = aim ? min(1, 2.2 * aim.value) * (goal.home && s.timeLimit - s.time < 1.8 ? 0.35 : 1) : 0;
    for (var i = 0; i < last; i++) {
      while (at < phases.length && i >= phases[at].end) at++;
      var step = at < phases.length ? phases[at].cmd : plan.tail, move, turn;
      if (step.mode === 1) {
        steer(x, y, a, c, goal, command); move = command.move; turn = command.turn;
        if (aim && abs(move) < 0.08 && sq(x - goal.x) + sq(y - goal.y) < 0.1) turn = cap(wrap(aim.a - a) / (c.turnSpeed * dt), -1, 1);
      } else if (step.mode === 2) {
        move = step.move; turn = aim ? cap(wrap(aim.a - a) / (c.turnSpeed * dt), -1, 1) : 0;
      } else { move = step.move; turn = step.turn; }
      a = wrap(a + turn * c.turnSpeed * dt);
      if (move) {
        var d = move * dt * (move > 0 ? c.forwardSpeed : c.reverseSpeed);
        push(m, x + d * cos(a), y + d * sin(a), out);
        travel += len(out.x - x, out.y - y); x = out.x; y = out.y;
      }
      if (i === 0) { mv0 = move; turn0 = turn; a0 = a; }
      xs.push(x); ys.push(y);
      if (field.zone) {
        var rim = margin(field.zone[i], x, y);
        if (rim <= 0) { bad = 1; break; }
        risk += 0.0027 * max(0, 30 - rim);
      }
      var slice = bullets.slices[i];
      for (var j = 0; j < slice.length; j += 6) {
        var rx = x - slice[j], ry = y - slice[j + 1], ux = slice[j + 2], uy = slice[j + 3];
        var t = cap((rx * ux + ry * uy) * slice[j + 4], 0, 1);
        var r = sq(rx - t * ux) + sq(ry - t * uy), weight = slice[j + 5];
        if (weight === 1) {
          clearance = min(clearance, r);
          if (r < r2) { bad = 1; break; }
        }
        if (r < soft) risk += weight * sq(nearestThreat - sqrt(r)) * (i < 30 ? 0.0039 : 0.0024);
      }
      if (bad) break;
      var people = field.people[i];
      if (people) for (j = 0; j < people.length; j += 2) {
        var d2 = sq(x - people[j]) + sq(y - people[j + 1]);
        if (d2 < sq(49)) risk += 0.012 * sq(49 - sqrt(d2));
      }
      if (aim && (i === 10 || i === 22 || i === 41)) pose += aimWeight * abs(wrap(aim.a - a)) * (i < 25 ? 4.8 : 2.2);
      if (i === 24) pose += len(goal.x - x, goal.y - y) * (goal.hold ? 0.020 : 0.033);
    }
    var distance = len(goal.x - x, goal.y - y), value = risk + pose;
    if (bad) value = 100000 + (last - i) * 800 + min(500, risk) + 0.03 * distance;
    else {
      value += distance * (goal.home ? 0.18 : goal.hold ? 0.11 : 0.128);
      if (goal.home && s.timeLimit - s.time < 2.6) value += 0.4 * distance;
      if (goal.hold) value += min(2, 0.021 * travel);
      value += 0.07 * sq(max(0, m.hit + 11 - sqrt(clearance)));
      if (abs(mv0) > 0.65 && travel < 8 && distance > 12) value += 4;
      value += (mv0 * (m.prevMove || 0) < 0 ? 0.22 : 0) + abs(turn0) * 0.04;
    }
    return { value: value, clear: sqrt(clearance), alive: !bad, survived: i,
      move: mv0, turn: turn0, angle: a0, x: xs, y: ys, plan: plan };
  }

  function safeFlight(m, test, result) {
    if (test.sure) return true;
    var x = result.x[1], y = result.y[1], ux = cos(result.angle), uy = sin(result.angle), dt = m.dt;
    var path = segments(m, x + m.muzzle * ux, y + m.muzzle * uy, m.speed * ux, m.speed * uy,
      (result.x.length - 1) * dt, 0, 16);
    var radius2 = sq(m.hit + 1.4), inv = 1 / (m.speed * m.speed);
    for (var i = 0; i < path.length; i++) {
      var p = path[i], start = p.bounces ? p.t : max(p.t, m.immune - dt);
      for (var k = max(0, floor(start / dt)); k + 1 < result.x.length && k * dt < p.end; k++) {
        var lo = max(k * dt, start) - p.t, hi = min(p.end, (k + 1) * dt) - p.t;
        if (hi <= lo) continue;
        var dx = result.x[k + 1] - p.x, dy = result.y[k + 1] - p.y;
        var t = cap((dx * p.vx + dy * p.vy) * inv, lo, hi);
        if (sq(dx - t * p.vx) + sq(dy - t * p.vy) < radius2) return false;
      }
    }
    return true;
  }

  function choose(s, m, foes, goal, threat, aim, frames) {
    var scope = prepareMotion(s, m, foes, goal, frames), rayChoices = [], mvs = [-1, 0, 1], spins = [-1, -0.52, 0, 0.52, 1];
    var best = null, roots = [], saved = retain(m.plan, s.tick);
    function assess(plan) {
      var next = movePlan(s, m, scope, threat, aim, plan);
      if (!best || next.value < best.value) best = next;
      rayChoices.push(next); return next;
    }
    assess(itinerary(null, 0, null, 0, NAV));
    if (saved) assess(saved);
    for (var i = 0; i < mvs.length; i++) {
      for (var j = 0; j < spins.length; j++) {
        var cmd = fixed(mvs[i], spins[j]), rest = fixed(mvs[i], 0);
        var p = assess(itinerary(cmd, 14, null, 14, rest));
        if (!roots[i] || p.value < roots[i].result.value) roots[i] = { cmd: cmd, result: p };
      }
    }
    if (aim) {
      for (i = 0; i < 4; i++) {
        cmd = { mode: 2, move: [0, -0.82, 0.56, 1][i] };
        assess(itinerary(cmd, 17, null, 17, NAV));
      }
    }
    // Spend extra search only when no simple plan survives comfortably.
    if (!best.alive || best.clear < m.hit + 11) {
      var nextMoves = [STILL, fixed(1, -1), fixed(1, 0), fixed(1, 1), fixed(-1, -1), fixed(-1, 0), fixed(-1, 1)];
      for (i = 0; i < roots.length; i++) {
        var root = roots[i];
        for (j = 0; j < 2; j++) {
          var split = j ? 15 : 6;
          if (root.result.survived < split - 1) continue;
          for (var k = 0; k < nextMoves.length; k++) {
            cmd = nextMoves[k];
            if (cmd.move === root.cmd.move && cmd.turn === root.cmd.turn) continue;
            assess(itinerary(root.cmd, split, cmd, split + 18, fixed(cmd.move, 0)));
          }
        }
      }
      if (!best.alive && best.survived >= 12 && best.plan.parts.length >= 2) {
        var piv = best.plan.parts, bend = max(piv[0].end + 1, min(best.survived - 3, piv[1].end));
        for (k = 0; k < nextMoves.length; k++) {
          assess({ parts: [piv[0], { cmd: piv[1].cmd, end: bend }, { cmd: nextMoves[k], end: bend + 16 }],
            tail: fixed(nextMoves[k].move, 0) });
        }
      }
    }
    var fire = false;
    if (foes.length && s.me.ammoAvailable > 0 && s.me.fireCooldown <= EPS) {
      var cutoff = best.value + 11, minGain = s.me.activeBullets >= 4 ? 0.29 : s.me.activeBullets >= 2 ? 0.21 : 0.138;
      var pick = best, merit = best.value, tried = Object.create(null), count = 0;
      rayChoices.sort(function (a, b) { return a.value - b.value; });
      for (i = 0; i < rayChoices.length && count < 6; i++) {
        var candidate = rayChoices[i];
        if (candidate.value > cutoff || (best.alive && !candidate.alive)) break;
        var key = Math.round(candidate.turn * 280) * 1024 + Math.round(candidate.move * 270);
        if (tried[key]) continue;
        tried[key] = true; count++;
        var shot = volley(s, m, foes, candidate.x[1], candidate.y[1], candidate.angle, null);
        if (!shot || shot.value < minGain * (candidate.alive ? 1 : 0.70)) continue;
        var useful = candidate.value - min(11, 11 * shot.value);
        if (useful < merit && safeFlight(m, shot, candidate)) { merit = useful; pick = candidate; fire = true; }
      }
      best = pick;
    }
    m.plan = { tick: s.tick, plan: best.plan }; m.prevMove = best.move;
    return { move: best.move, turn: best.turn, fire: fire };
  }

  window.BOTS = window.BOTS || {};
  window.BOTS[ID] = {
    version: "v1.0",
    onRoundStart: function () { world = null; },
    decide: function (s) {
      if (!s.me.alive) return { move: 0, turn: 0, fire: false };
      if (!world || s.tick < world.tick || world.cols !== s.maze.cols || world.rows !== s.maze.rows) world = setup(s);
      world.tick = s.tick;
      var foes = forecast(s, world), frames = foes.length ? 72 : 78;
      var threat = projectiles(s, world, foes, frames), goal = route(s, world, foes, threat.density);
      var aim = foes.length && s.me.ammoAvailable > 0 ? bestShot(s, world, foes, threat.front) : null;
      return choose(s, world, foes, goal, threat, aim, frames);
    }
  };
})();
