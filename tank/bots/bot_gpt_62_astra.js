(function () {
  "use strict";
  window.BOTS = window.BOTS || {};

  const PI = Math.PI, TAU = 2 * PI, EPS = 1e-7;
  const N = 14, STEP = 0.1, HORIZON = N * STEP, PRED = 0.18, K = 14;
  const clamp = (x, lo, hi) => x < lo ? lo : x > hi ? hi : x;
  const sq = (x, y) => x * x + y * y;
  const len = (x, y) => Math.sqrt(x * x + y * y);
  function wrap(a) { return a > PI ? a - TAU : a < -PI ? a + TAU : a; }
  let m;

  function reset(info) {
    m = { map: null, tracks: new Map(), balls: new Map(), lanes: [], ray: [], ghost: [],
      ax: new Float64Array(N + 1), ay: new Float64Array(N + 1),
      bx: new Float64Array(N + 1), by: new Float64Array(N + 1),
      aimSeen: new Int32Array(1024), aimStamp: 0, castId: 0, lock: null, enemies: [],
      navCell: -1, goal: -1, nextNav: -1, navCount: -1, lastMove: 0, lastTurn: 0,
      lastKey: -1, lastFire: -100, lastFireAngle: 0, lastVictim: '', tick: -1 };
    for (let j = 0; j < N; j++) m.lanes[j] = [];
    if (info && info.maze && info.maze.grid && info.maze.walls) build(info.maze);
  }

  function build(z) {
    const w = z.cols, h = z.rows, n = w * h, c = z.cellSize;
    const g = m.map = { w, h, n, c, W: z.width, H: z.height, adj: [], bins: [],
      cx: [], cy: [], walls: [], hop: new Uint16Array(n * n), visit: new Float64Array(n),
      deadline: new Float64Array(n), escape: new Int16Array(n),
      cost: new Float64Array(n), eta: new Float64Array(n), prev: new Int16Array(n),
      heat: new Float64Array(n), near: new Float64Array(n), done: new Uint8Array(n),
      center: (h >> 1) * w + (w >> 1), timed: false };
    for (let i = 0; i < n; i++) {
      const x = i % w, y = (i / w) | 0, t = z.grid[y][x], a = g.adj[i] = [];
      g.cx[i] = (x + 0.5) * c; g.cy[i] = (y + 0.5) * c; g.bins[i] = [];
      if (x + 1 < w && !t.right) a.push(i + 1);
      if (y + 1 < h && !t.bottom) a.push(i + w);
      if (x && !t.left) a.push(i - 1);
      if (y && !t.top) a.push(i - w);
    }
    for (const s of z.walls) {
      const a = { x: Math.min(s.x1, s.x2), X: Math.max(s.x1, s.x2),
        y: Math.min(s.y1, s.y2), Y: Math.max(s.y1, s.y2), h: s.y1 === s.y2, mark: 0 };
      g.walls.push(a);
      const pad = 24 + (z.wallHalf || 3);
      const l = clamp(Math.floor((a.x - pad) / c), 0, w - 1), r = clamp(Math.floor((a.X + pad) / c), 0, w - 1);
      const t = clamp(Math.floor((a.y - pad) / c), 0, h - 1), b = clamp(Math.floor((a.Y + pad) / c), 0, h - 1);
      for (let y = t; y <= b; y++) for (let x = l; x <= r; x++) g.bins[y * w + x].push(a);
    }
    const lines = new Map();
    for (const w of g.walls) {
      const z = w.h ? w.y : w.x, key = (w.h ? 'h' : 'v') + z;
      if (!lines.has(key)) lines.set(key, { h: w.h, z, parts: [] });
      lines.get(key).parts.push(w);
    }
    g.faces = [];
    for (let i = 0; i < n; i++) {
      const x = g.cx[i], y = g.cy[i];
      const dist = w => sq(x - clamp(x, w.x, w.X), y - clamp(y, w.y, w.Y));
      const ranked = Array.from(lines.values(), p => ({ p, d: Math.min(...p.parts.map(dist)) }));
      g.faces[i] = ranked.sort((a, b) => a.d - b.d).slice(0, 9).map(a => a.p);
    }
    const q = new Int16Array(n); g.hop.fill(32767); g.visit.fill(-100);
    for (let s = 0; s < n; s++) {
      const o = s * n; let a = 0, b = 1; q[0] = s; g.hop[o + s] = 0;
      while (a < b) {
        const u = q[a++]; for (const v of g.adj[u]) if (g.hop[o + v] === 32767) {
          g.hop[o + v] = g.hop[o + u] + 1; q[b++] = v;
        }
      }
    }
  }
  function cell(x, y) {
    const g = m.map;
    return clamp((y / g.c) | 0, 0, g.h - 1) * g.w + clamp((x / g.c) | 0, 0, g.w - 1);
  }

  // Grid traversal only visits bins along the ray. Each capsule is tested once.
  function cast(x, y, u, v, limit, r) {
    const g = m.map, tag = ++m.castId, c = g.c;
    let ix = clamp((x / c) | 0, 0, g.w - 1), iy = clamp((y / c) | 0, 0, g.h - 1);
    const sx = u > 0 ? 1 : -1, sy = v > 0 ? 1 : -1;
    const tx = Math.abs(u) > EPS ? c / Math.abs(u) : Infinity;
    const ty = Math.abs(v) > EPS ? c / Math.abs(v) : Infinity;
    let ex = tx === Infinity ? Infinity : ((ix + (sx > 0 ? 1 : 0)) * c - x) / u;
    let ey = ty === Infinity ? Infinity : ((iy + (sy > 0 ? 1 : 0)) * c - y) / v;
    let best = limit + 1e-6, nx = 0, ny = 0;
    while (ix >= 0 && ix < g.w && iy >= 0 && iy < g.h) {
      const bin = g.bins[iy * g.w + ix];
      for (let i = 0; i < bin.length; i++) {
        const w = bin[i]; if (w.mark === tag) continue; w.mark = tag;
        const k = w.h ? v : u;
        if (Math.abs(k) > EPS) {
          const sign = k > 0 ? -1 : 1;
          const t = ((w.h ? w.y - y : w.x - x) + sign * r) / k;
          if (t >= -1e-6 && t < best) {
            const along = w.h ? x + u * t : y + v * t;
            if (along >= (w.h ? w.x : w.y) && along <= (w.h ? w.X : w.Y)) {
              best = Math.max(0, t); nx = w.h ? 0 : sign; ny = w.h ? sign : 0;
            }
          }
        }
        for (let j = 0; j < 2; j++) {
          const dx = x - (j ? w.X : w.x), dy = y - (j ? w.Y : w.y);
          const proj = -(dx * u + dy * v), cross = dx * v - dy * u;
          if (proj <= 0 || Math.abs(cross) >= r || proj - r >= best) continue;
          const t = proj - Math.sqrt(Math.max(0, r * r - cross * cross));
          if (t < -1e-6 || t >= best) continue;
          const ax = dx + u * t, ay = dy + v * t, inv = 1 / Math.sqrt(ax * ax + ay * ay);
          best = Math.max(0, t); nx = ax * inv; ny = ay * inv;
        }
      }
      if (best <= Math.min(ex, ey) + EPS || Math.min(ex, ey) >= limit) break;
      if (ex < ey) { ix += sx; ex += tx; } else { iy += sy; ey += ty; }
    }
    m.nx = nx; m.ny = ny; return best;
  }

  function slide(x, y) {
    const g = m.map, r = m.c.tankWallEffRadius;
    for (let pass = 0; pass < 2; pass++) {
      const bin = g.bins[cell(x, y)]; let changed = false;
      for (let i = 0; i < bin.length; i++) {
        const w = bin[i], dx = x - clamp(x, w.x, w.X), dy = y - clamp(y, w.y, w.Y);
        const d2 = dx * dx + dy * dy; if (d2 >= r * r || d2 < 1e-12) continue;
        const k = r / Math.sqrt(d2) - 1; x += dx * k; y += dy * k; changed = true;
      }
      if (!changed) break;
    }
    m.px = clamp(x, r, g.W - r); m.py = clamp(y, r, g.H - r);
  }

  // Legs: t0,t1,x0,y0,vx,vy,bounces. A barrel starts at negative flight time.
  function trace(out, x, y, u, v, t, end, speed, bounce) {
    let o = 0;
    for (let j = 0; j < 30 && t < end - EPS; j++) {
      const cap = (end - t) * speed, d = cast(x, y, u, v, cap, m.c.bulletWallEffRadius);
      const hit = d <= cap, f = hit ? t + d / speed : end;
      out[o++] = t; out[o++] = f; out[o++] = x; out[o++] = y;
      out[o++] = u * speed; out[o++] = v * speed; out[o++] = bounce;
      if (!hit) break;
      const nx = m.nx, ny = m.ny, dot = 2 * (u * nx + v * ny);
      x += u * d + nx * 0.012; y += v * d + ny * 0.012;
      u -= dot * nx; v -= dot * ny; t = f; bounce++;
    }
    out.length = o;
  }

  function expire(x, y) {
    const g = m.map;
    return m.end - (m.end - m.start) * Math.max(Math.abs(2 * x / g.W - 1), Math.abs(2 * y / g.H - 1));
  }
  function timedMap() {
    const g = m.map, n = g.n, step = g.c / m.c.forwardSpeed + 0.24;
    g.deadline.fill(-100); g.escape.fill(-1); g.done.fill(0);
    g.deadline[g.center] = expire(g.cx[g.center], g.cy[g.center]);
    for (let it = 0; it < n; it++) {
      let u = -1, top = -99;
      for (let i = 0; i < n; i++) if (!g.done[i] && g.deadline[i] > top) { top = g.deadline[i]; u = i; }
      if (u < 0) break; g.done[u] = 1;
      for (const v of g.adj[u]) {
        const mid = expire((g.cx[u] + g.cx[v]) * 0.5, (g.cy[u] + g.cy[v]) * 0.5);
        const d = Math.min(expire(g.cx[v], g.cy[v]), mid - step * 0.5, top - step);
        if (d > g.deadline[v]) { g.deadline[v] = d; g.escape[v] = u; }
      }
    }
    g.timed = true;
  }

  function trackOpponents(s) {
    const c = m.c, me = s.me, g = m.map, f = m.enemies; f.length = 0;
    for (const en of s.enemies) {
      let e = m.tracks.get(en.id);
      if (!e) {
        e = { xs: new Float64Array(K + 1), ys: new Float64Array(K + 1), tick: -100,
          vx: en.vx || 0, vy: en.vy || 0, spin: 0, noise: 0, straight: 0,
          curved: 0, omega: 0, bearing: 0, lastSpeed: 0, still: 0,
          inbound: [], covered: false, id: en.id };
        m.tracks.set(en.id, e);
      }
      const elapsed = (s.tick - e.tick) * c.dt;
      let vx = en.vx || 0, vy = en.vy || 0, bodyTurn = 0;
      if (elapsed > 0 && elapsed < 0.3) {
        const dx = (en.x - e.x) / elapsed, dy = (en.y - e.y) / elapsed;
        vx = 0.86 * dx + 0.14 * vx; vy = 0.86 * dy + 0.14 * vy;
        bodyTurn = clamp(wrap(en.angle - e.angle) / elapsed, -c.turnSpeed, c.turnSpeed);
        e.spin += (bodyTurn - e.spin) * 0.35;
      }
      const scale = Math.min(1, c.forwardSpeed / Math.max(1, len(vx, vy))); vx *= scale; vy *= scale;
      const variation = len(e.vx - vx, e.vy - vy), speed = len(vx, vy);
      const bearing = Math.atan2(vy, vx), recent = elapsed > 0 && elapsed < 0.25;
      e.still = recent && speed < 6 ? Math.min(1, e.still + elapsed) : 0;
      const omega = recent ? wrap(bearing - e.bearing) / elapsed : 0;
      // A turning hull is not necessarily a turning track (e.g. sliding against a wall).
      if (recent && speed > 22 && e.lastSpeed > 22 && Math.abs(speed - e.lastSpeed) < 3 + 0.06 * speed &&
          Math.abs(bodyTurn) > 0.42 && Math.abs(omega - bodyTurn) < 0.65 &&
          (!e.curved || Math.abs(omega - e.omega) < 0.75)) {
        e.omega = e.curved ? 0.65 * e.omega + 0.35 * bodyTurn : bodyTurn;
        e.curved = Math.min(0.65, e.curved + elapsed);
      } else { e.omega = 0; e.curved = 0; }
      e.bearing = bearing; e.lastSpeed = speed;
      e.noise = 0.8 * e.noise + 0.2 * variation;
      if (elapsed > 0 && elapsed < 0.25 && speed > 20 && variation < 4 + 0.045 * speed && Math.abs(e.spin) < 0.40)
        e.straight = Math.min(0.50, e.straight + elapsed);
      else e.straight = 0;
      const gain = sq(vx, vy) < 36 || vx * e.vx + vy * e.vy < 0 ? 0.90 : 0.68;
      e.vx += (vx - e.vx) * gain; e.vy += (vy - e.vy) * gain;
      if (sq(e.vx, e.vy) < 4) { e.vx = 0; e.vy = 0; }
      e.x = e.xs[0] = en.x; e.y = e.ys[0] = en.y; e.angle = en.angle; e.tick = s.tick;
      e.speed = len(e.vx, e.vy); e.cell = cell(en.x, en.y); e.ammo = c.maxBullets - (en.activeBullets || 0);
      e.dist = len(en.x - me.x, en.y - me.y); e.rank = e.dist + 12 * g.hop[m.here * g.n + e.cell];
      if (e.speed < 2) { e.xs.fill(en.x); e.ys.fill(en.y); }
      else {
        let x = en.x, y = en.y, u = e.vx, v = e.vy;
        const carry = clamp((e.straight - 0.07) / 0.16, 0, 1);
        const arc = clamp((e.curved - 0.055) / 0.18, 0, 1), turnUntil = Math.min(2.2, 0.46 + 3.2 * e.curved);
        for (let k = 1; k <= K; k++) {
          const trust = arc * clamp((turnUntil + 0.45 - (k - 0.5) * PRED) / 0.45, 0, 1);
          const drift = e.spin * (k === 1 ? 0.70 : k === 2 ? 0.32 : 0);
          const ang = PRED * (trust * e.omega + (1 - trust) * drift);
          let ux = u, uy = v;
          if (ang) {
            const co = Math.cos(ang), si = Math.sin(ang), a = u * co - v * si;
            v = u * si + v * co; u = a;
            ux = u + 0.5 * trust * (ux - u); uy = v + 0.5 * trust * (uy - v);
          }
          const faded = k < 4 ? 1 : k < 7 ? 0.74 : 0.43;
          const dt = PRED * (faded + (1 - faded) * Math.max(carry, trust));
          // A long prediction step must not cross the middle of a wall before projection.
          if (dt * e.speed >= c.tankWallEffRadius * 0.90) {
            slide(x + ux * dt * 0.5, y + uy * dt * 0.5);
            x = m.px; y = m.py; slide(x + ux * dt * 0.5, y + uy * dt * 0.5);
          } else slide(x + ux * dt, y + uy * dt);
          x = e.xs[k] = m.px; y = e.ys[k] = m.py;
        }
      }
      f.push(e);
    }
    f.sort((a, b) => a.rank - b.rank);
  }
  function predicted(e, t) {
    const z = clamp(t / PRED, 0, K - 1e-6), k = z | 0, a = z - k;
    m.ex = e.xs[k] + a * (e.xs[k + 1] - e.xs[k]); m.ey = e.ys[k] + a * (e.ys[k + 1] - e.ys[k]);
  }

  function addLane(x, y, vx, vy, a, b, weight) {
    const me = m.me, L = m.lanes, c = m.c;
    for (let j = Math.max(0, Math.floor(a / STEP)); j < N && j * STEP < b - EPS; j++) {
      const base = j * STEP, lo = Math.max(0, a - base), hi = Math.min(STEP, b - base);
      if (lo >= hi) continue;
      const px = x + vx * (base + lo - a), py = y + vy * (base + lo - a);
      const rx = me.x - px, ry = me.y - py;
      const dt = clamp((rx * vx + ry * vy) / (vx * vx + vy * vy), 0, hi - lo);
      const ds = sq(rx - vx * dt, ry - vy * dt), reach = c.forwardSpeed * (base + hi) + 43;
      if (ds > reach * reach) continue;
      L[j].push(lo, hi, px, py, vx, vy, weight); m.laneCount++;
      if (weight === 1 && ds < 36 * 36 && base + lo + dt < m.hitSoon) {
        m.hitSoon = base + lo + dt; m.crossAngle = Math.atan2(vy, vx) + PI * 0.5;
      }
    }
  }

  function observedFire(s) {
    const me = s.me, c = m.c, now = s.time;
    m.untilWin = Infinity;
    if (s.aliveCount === 1 && !m.enemies.length) {
      let last = 0;
      for (const b of s.bullets) last = Math.max(last, b.timeLeft);
      const left = Number.isFinite(s.victoryCountdown) ? Math.max(0, s.victoryCountdown) : 2.5;
      m.untilWin = (Math.ceil(Math.min(last, left) / c.dt - EPS) + 1) * c.dt;
    }
    m.window = Math.min(HORIZON, m.untilWin);
    const stop = now + m.window;
    for (const lane of m.lanes) lane.length = 0;
    for (const e of m.enemies) { e.wasCovered = e.covered; e.covered = false; e.inbound.length = 0; }
    m.laneCount = 0; m.hitSoon = Infinity; m.crossAngle = 0;
    for (const b of s.bullets) {
      const v = len(b.vx, b.vy), life = b.timeLeft; if (v < 1 || !(life > 0)) continue;
      const reach = (v + c.forwardSpeed) * Math.min(life, m.window) + 44;
      const nearMe = sq(me.x - b.x, me.y - b.y) <= reach * reach;
      const ownAttack = b.isMine && me.ammoAvailable > 0 && m.enemies.length > 0;
      if (!nearMe && !ownAttack) continue;
      let q = m.balls.get(b.id);
      if (!q) { q = { p: [], k: 0, until: -1 }; m.balls.set(b.id, q); }
      q.seen = s.tick; const p = q.p; let k = q.k;
      while (k < p.length && p[k + 1] <= now + 1e-6) k += 7;
      const dt = now - p[k];
      if (k >= p.length || q.until + 0.008 < Math.min(stop, now + life) ||
          p[k + 6] !== b.bounces || sq(p[k + 4] - b.vx, p[k + 5] - b.vy) > 4 ||
          sq(b.x - p[k + 2] - p[k + 4] * dt, b.y - p[k + 3] - p[k + 5] * dt) > 2.25) {
        q.until = now + Math.min(2.25, life); k = 0;
        trace(p, b.x, b.y, b.vx / v, b.vy / v, now, q.until, v, b.bounces);
      }
      q.k = k;
      if (ownAttack) creditFirstContact(b, q, now, Math.min(1.20, life, m.end - now), v);
      if (!nearMe) continue;
      for (; k < p.length && p[k] < stop; k += 7) {
        let a = Math.max(now, p[k]); const end = Math.min(stop, p[k + 1]);
        if (b.isMine && p[k + 6] === 0) a = Math.max(a, now + c.selfImmunityTime - b.age);
        if (a >= end) continue;
        const dx = p[k + 4], dy = p[k + 5];
        addLane(p[k + 2] + dx * (a - p[k]), p[k + 3] + dy * (a - p[k]), dx, dy, a - now, end - now, 1);
      }
    }
    for (const [id, q] of m.balls) if (q.seen !== s.tick) m.balls.delete(id);
    if (m.enemies.some(e => e.covered !== e.wasCovered)) m.aimTick = null;
    // A visible loaded barrel is a soft threat; it never counts as a real hit.
    for (const e of m.enemies) {
      if (e.dist > 270 || e.ammo <= 0) continue;
      const u = Math.cos(e.angle), v = Math.sin(e.angle), rx = me.x - e.x, ry = me.y - e.y;
      const along = rx * u + ry * v;
      if (along < 0 || Math.abs(rx * v - ry * u) > 37 + 0.20 * along) continue;
      const max = c.bulletSpeed * 0.88 + c.barrelLength;
      const d = Math.min(max, cast(e.x, e.y, u, v, max, c.bulletWallEffRadius));
      if (d < c.barrelLength + 5 || d < e.dist - 70) continue;
      addLane(e.x + c.barrelLength * u, e.y + c.barrelLength * v, u * c.bulletSpeed, v * c.bulletSpeed,
        0, (d - c.barrelLength) / c.bulletSpeed, 0.30);
    }
    // Model one plausible next shot, using only public bullet ages and observed motion.
    for (const b of s.bullets) {
      const e = m.tracks.get(b.ownerId);
      if (e && e.tick === s.tick) e.lastShot = Math.max(e.lastShot || -100, now - b.age);
    }
    for (const e of m.enemies) {
      if (e.ammo <= 0 || e.dist > 220 || e.dist < 28) continue;
      const ready = Math.max(0.065, (e.lastShot == null ? -100 : e.lastShot) + c.fireCooldown - now);
      const wind = Math.max(ready, Math.min(0.34, Math.abs(wrap(Math.atan2(me.y-e.y, me.x-e.x) - e.angle)) / c.turnSpeed));
      predicted(e, wind); const x = m.ex, y = m.ey;
      const lead = Math.min(0.45, wind + Math.max(0, e.dist - c.barrelLength) / c.bulletSpeed) * 0.70;
      const dx = me.x + (me.vx || 0) * lead - x, dy = me.y + (me.vy || 0) * lead - y, d = len(dx,dy);
      if (d < 1 || Math.abs(wrap(Math.atan2(dy,dx)-e.angle)) > c.turnSpeed * wind + 0.18) continue;
      const u = dx/d, v = dy/d, reach = Math.min(d + 65, c.bulletSpeed * (HORIZON-wind) + c.barrelLength);
      const f = Math.min(reach, cast(x,y,u,v,reach,c.bulletWallEffRadius));
      if (f < Math.max(c.barrelLength+4, d-28)) continue;
      addLane(x + u*c.barrelLength,y + v*c.barrelLength,u*c.bulletSpeed,v*c.bulletSpeed,wind,wind+(f-c.barrelLength)/c.bulletSpeed,0.40);
    }
  }

  function navigate(s) {
    const g = m.map, n = g.n, here = m.here, me = s.me, t = s.time, enemies = m.enemies;
    const slack = g.deadline[here] - t;
    m.rush = Math.max(clamp((7.5 - slack) / 5, 0, 1), clamp((t - m.start + 2) / 7, 0, 1));
    const count = enemies.length;
    if (s.tick < m.nextNav && here === m.navCell && count === m.navCount) return;
    m.nextNav = s.tick + 12; m.navCount = count; m.navCell = here;
    for (let i = 0; i < n; i++) {
      let heat = 0, near = 99;
      for (const e of enemies) {
        const h = g.hop[i * n + e.cell]; near = Math.min(near, h);
        heat += h === 0 ? 2.4 : h === 1 ? 1.15 : h === 2 ? 0.36 : h === 3 ? 0.10 : 0;
      }
      g.heat[i] = heat; g.near[i] = near;
    }
    for (const b of s.bullets) g.heat[cell(b.x, b.y)] += 0.32;
    g.cost.fill(Infinity); g.eta.fill(Infinity); g.prev.fill(-1); g.done.fill(0);
    g.cost[here] = 0; g.eta[here] = 0;
    const step = g.c / m.c.forwardSpeed + 0.19;
    for (let it = 0; it < n; it++) {
      let u = -1, best = Infinity;
      for (let i = 0; i < n; i++) if (!g.done[i] && g.cost[i] < best) { best = g.cost[i]; u = i; }
      if (u < 0) break; g.done[u] = 1;
      for (const v of g.adj[u]) {
        if (g.done[v]) continue;
        const arrival = g.eta[u] + step;
        const late = Math.max(0, t + arrival + 1.15 - Math.min(expire(g.cx[v], g.cy[v]), g.deadline[v]));
        const cost = best + 1 + 0.25 * g.heat[v] + Math.min(60, 6 * late);
        if (cost < g.cost[v]) { g.cost[v] = cost; g.eta[v] = arrival; g.prev[v] = u; }
      }
    }
    let goal = here, best = -Infinity;
    const centerWeight = 0.22 + 0.56 * clamp((t - m.start + 17) / 14, 0, 1) + 1.9 * m.rush;
    for (let i = 0; i < n; i++) {
      if (g.cost[i] === Infinity) continue;
      const near = g.near[i], deg = g.adj[i].length, spare = g.deadline[i] - t - g.eta[i];
      let q = -0.49 * g.cost[i] - centerWeight * g.hop[i * n + g.center] - 0.85 * g.heat[i];
      q += 0.68 * Math.min(deg, 3) - (deg < 2 ? 1.6 : 0) - 2.3 * Math.max(0, 5 - spare);
      if (count) q -= 1.34 * Math.max(0, near - 2) + (near < 1 ? 1.05 : 0);
      else q -= 1.2 * g.cost[i];
      if (count && near > 0 && near <= 3 && m.rush < 0.75 && (!m.lock || i === here)) {
        let view = 0;
        for (const e of enemies) {
          const dx = e.x - g.cx[i], dy = e.y - g.cy[i], d = len(dx, dy);
          if (d < 30 || d > 345) continue;
          if (cast(g.cx[i], g.cy[i], dx / d, dy / d, d, m.c.bulletWallEffRadius) >= d)
            view = Math.max(view, 2.1 - Math.abs(d - 145) * 0.006);
        }
        q += view;
      }
      if (i === m.goal) q += 0.65;
      if (i !== here && t - g.visit[i] < 2.2) q -= 0.65;
      if (q > best) { best = q; goal = i; }
    }
    if (t >= m.start + 2.6 || slack < 5.2) goal = g.center;
    m.goal = goal; g.visit[here] = t;
    const path = []; let u = goal;
    while (u !== here && u >= 0 && path.length < n) { path.push(u); u = g.prev[u]; }
    if (slack < 5.2 && here !== g.center && g.escape[here] >= 0) {
      path.length = 0; path.push(g.escape[here]);
    }
    m.wx = g.cx[here]; m.wy = g.cy[here];
    for (let k = Math.min(path.length, 4); k >= 1; k--) {
      const v = path[path.length - k], dx = g.cx[v] - me.x, dy = g.cy[v] - me.y, d = len(dx, dy);
      if (d < 1 || cast(me.x, me.y, dx / d, dy / d, d, m.c.tankWallEffRadius + 0.6) >= d) {
        m.wx = g.cx[v]; m.wy = g.cy[v]; break;
      }
      if (k === 1) {
        const px = (g.cx[here] + g.cx[v]) * 0.5, py = (g.cy[here] + g.cy[v]) * 0.5;
        const ax = px - me.x, ay = py - me.y, l = len(ax, ay);
        if (l > 1 && cast(me.x, me.y, ax / l, ay / l, l, m.c.tankWallEffRadius) >= l) { m.wx = px; m.wy = py; }
      }
    }
  }

  function onFace(p, along) {
    for (const w of p.parts) if (along >= (p.h ? w.x : w.y) && along <= (p.h ? w.X : w.Y)) return true;
    return false;
  }
  const coordinate = (p, x, y) => p.h ? y : x;
  function unfolded(e, p, q, factor, x, y, angle, branch = 0) {
    const c = m.c, r = c.bulletWallEffRadius;
    if (p === q && p) return false;
    const a = p ? p.z + (coordinate(p, x, y) >= p.z ? r : -r) : 0;
    let tx = e.x, ty = e.y, dx = 0, dy = 0, d = 0, flight = 0, b = 0, ang = angle, wind = 0;
    for (let it = 0; it < 3; it++) {
      let mx = tx, my = ty;
      if (q) {
        b = q.z + (coordinate(q, tx, ty) >= q.z ? r : -r);
        if (q.h) my = 2 * b - my; else mx = 2 * b - mx;
      }
      if (p) { if (p.h) my = 2 * a - my; else mx = 2 * a - mx; }
      dx = mx - x; dy = my - y; d = len(dx, dy);
      if (d < 1 || d > c.bulletSpeed * 2.49 + c.barrelLength) return false;
      flight = Math.max(0, (d - c.barrelLength) / c.bulletSpeed); ang = Math.atan2(dy, dx);
      wind = Math.min(0.40, Math.abs(wrap(ang - angle)) / c.turnSpeed);
      if (it === 2 || (!branch && e.speed < 2)) break;
      predicted(branch ? escapes(e)[branch-1] : e, (flight + wind) * factor); tx = m.ex; ty = m.ey;
    }
    if (p) {
      const v = coordinate(p, dx, dy); if (Math.abs(v) < EPS) return false;
      const t = (a - coordinate(p, x, y)) / v;
      if (t <= 0 || t >= 1 || t * d < c.barrelLength + 1 || !onFace(p, p.h ? x + dx * t : y + dy * t)) return false;
      if (q) {
        const dv = coordinate(q, dx, dy); if (Math.abs(dv) < EPS) return false;
        const zz = q.h === p.h ? 2 * a - b : b, u = (zz - coordinate(q, x, y)) / dv;
        if (u <= t + 0.0002 || u >= 1) return false;
        let along = q.h ? x + dx * u : y + dy * u; if (p.h !== q.h) along = 2 * a - along;
        if (!onFace(q, along)) return false;
      }
    }
    m.solA = ang; m.solT = flight; m.solWind = wind; return true;
  }

  // Test the swept relative motion, not just the target's eventual endpoint.
  function hitTrack(ray, e, wait, until, epoch = 0, firstLeg = 0, path = e) {
    const r = m.c.bulletTankHitRadius - 0.35, rr = r * r;
    let first = Infinity, miss = rr, bounce = 0, entry = -1, closest = 0, closestLeg = -1;
    for (let o = firstLeg; o < ray.length && ray[o] - epoch < Math.min(until, first + 0.14); o += 7) {
      const start = ray[o] - epoch, end = Math.min(ray[o + 1] - epoch, until, first + 0.14);
      let t = Math.max(0, start);
      while (t < end - EPS) {
        const z = (t + wait) / PRED, k = Math.min(K, Math.floor(z + 1e-8));
        const j = Math.min(K, k + 1), u = (path.xs[j] - path.xs[k]) / PRED, v = (path.ys[j] - path.ys[k]) / PRED;
        const sub = k === K ? end : Math.min(end, (k + 1) * PRED - wait);
        const dt = Math.max(0, sub - t), lead = t + wait - k * PRED;
        const rx = ray[o + 2] + ray[o + 4] * (t - start) - path.xs[k] - u * lead;
        const ry = ray[o + 3] + ray[o + 5] * (t - start) - path.ys[k] - v * lead;
        const ax = ray[o + 4] - u, ay = ray[o + 5] - v, den = ax * ax + ay * ay + 1e-12;
        const mid = -(rx * ax + ry * ay) / den, at = clamp(mid, 0, dt);
        const ds = sq(rx + ax * at, ry + ay * at);
        if (ds < rr) {
          if (first === Infinity) {
            const lineD = sq(rx + ax * mid, ry + ay * mid);
            first = t + clamp(mid - Math.sqrt(Math.max(0, (rr - lineD) / den)), 0, dt); bounce = ray[o + 6]; entry = o;
          }
          if (ds < miss) { miss = ds; closest = t + at; closestLeg = o; }
        }
        t = sub;
      }
    }
    m.impact = first; m.edge = Math.sqrt(miss); m.banks = bounce;
    if (first === Infinity) return 0;
    m.entry = entry; m.closest = closest; m.closestLeg = closestLeg;
    const uncertainty = 1 + first * (0.17 + e.noise * 0.011 + Math.min(1, e.speed / 110) * 0.46);
    const bounty = bounce >= 2 ? 1.48 : bounce === 1 ? 1.015 : 1;
    return 108 * bounty * (1 - 0.36 * miss / rr) / ((1 + 0.86 * first + 0.34 * first * first) * uncertainty);
  }

  // A real projectile can remove only the first tank on its path. Rebuild credits from this frame's observations.
  function creditFirstContact(b, q, now, limit, speed) {
    const c = m.c, p = q.p, reach = (speed + c.forwardSpeed) * limit + c.bulletTankHitRadius;
    let victim = null, first = Infinity, confidence = 0, leg = -1;
    for (const e of m.enemies) {
      if (sq(e.x - b.x, e.y - b.y) > reach * reach) continue;
      if (!hitTrack(p, e, 0, Math.min(limit, first + 0.14), now, q.k) || m.impact >= first) continue;
      victim = e; first = m.impact; leg = m.entry;
      const k = m.closestLeg, dt = now + m.closest - p[k];
      const dx = p[k + 2] + p[k + 4] * dt - e.x, dy = p[k + 3] + p[k + 5] * dt - e.y;
      const reachAtPass = len(dx, dy) + c.forwardSpeed * (m.closest + c.dt);
      if (reachAtPass < c.bulletTankHitRadius - 1) { confidence = 1; continue; }
      const steady = clamp(Math.max(e.still / 0.36, e.straight / 0.34, e.curved / 0.51), 0, 1);
      const risk = 0.36 + 0.69 * (1 - steady) + 0.21 * Math.min(1, e.speed / 110) + Math.min(0.58, e.noise * 0.026);
      const rim = m.edge / c.bulletTankHitRadius;
      confidence = (0.97 - 0.56 * rim * rim) / (1 + risk * first + 0.04 * (m.banks - b.bounces));
    }
    if (victim) {
      victim.inbound.push(first, confidence, p[leg + 4] / speed, p[leg + 5] / speed);
      if (confidence >= 0.42) victim.covered = true;
    }
  }

  function coveredBefore(e, eta, ray, leg) {
    const shots = e.inbound;
    if (!shots.length) return 0;
    const vx = ray[leg + 4] / m.c.bulletSpeed, vy = ray[leg + 5] / m.c.bulletSpeed;
    let best = 0;
    for (let j = 0; j < shots.length; j += 4) {
      const lead = eta - shots[j];
      if (lead <= m.c.dt) continue;
      // A simultaneous shot from another angle can cover a different escape direction.
      const conf = shots[j + 1], cross = Math.abs(vx * shots[j + 3] - vy * shots[j + 2]);
      const independent = 0.48 * (1 - conf) * cross;
      best = Math.max(best, conf * (1 - independent) * clamp((lead - m.c.dt) / 0.14, 0, 1));
    }
    return best;
  }
  // The first reaction interval is shared; after it a tank can brake or drive along either end of its hull.
  function escapes(e) {
    if (e.escapeTick === m.tick) return e.escapes;
    if (!e.escapes) e.escapes = Array.from({length: 3}, () => ({xs: new Float64Array(K+1), ys: new Float64Array(K+1)}));
    e.escapeTick = m.tick;
    const c = m.c, a = e.angle + e.spin * 0.14, u = Math.cos(a), v = Math.sin(a);
    for (let j = 0; j < 3; j++) {
      const p = e.escapes[j]; p.xs[0] = e.x; p.ys[0] = e.y;
      let x = p.xs[1] = e.xs[1], y = p.ys[1] = e.ys[1];
      const d = (j === 0 ? c.forwardSpeed : -c.reverseSpeed) * PRED / 2;
      for (let k = 2; k <= K; k++) {
        if (j !== 2) { slide(x + u*d, y + v*d); slide(m.px + u*d, m.py + v*d); x = m.px; y = m.py; }
        p.xs[k] = x; p.ys[k] = y;
      }
    }
    return e.escapes;
  }
  function followUp(e) {
    if (m.me.ammoAvailable < 3) return false;
    for (let j = 0; j < e.inbound.length; j += 4) {
      const t = e.inbound[j], conf = e.inbound[j+1];
      if (t > 0.19 && t < 0.93 && conf > 0.32 && conf < 0.96) return true;
    }
    return false;
  }
  function shotValue(ray, e, wait, until) {
    const main = hitTrack(ray, e, wait, until);
    const maySplit = followUp(e);
    m.splitShot = false;
    if ((!main && !maySplit) || (main && m.impact < 0.17)) return main;
    if (e.dist > 505) return main;
    let impact = m.impact, edge = m.edge, entry = m.entry, banks = m.banks;
    let total = 0, best = 0, hits = 0;
    const paths = escapes(e), end = main ? Math.min(until, impact + 0.46) : until;
    for (const p of paths) {
      const v = hitTrack(ray, e, wait, end, 0, 0, p);
      total += v; if (v > 0) hits++;
      if (!main && v > best) { best = v; impact = m.impact; edge = m.edge; entry = m.entry; banks = m.banks; }
    }
    if (!main && (!hits || impact < 0.19 || impact > 1.32)) return 0;
    m.impact = impact; m.edge = edge; m.entry = entry; m.banks = banks; m.splitShot = !main;
    return main ? 0.61 * main + 0.39 * total / 3 : 0.50 * best + 0.15 * total / 3;
  }
  function gunRay(ray, x, y, a, end) {
    const c = m.c;
    trace(ray, x, y, Math.cos(a), Math.sin(a), -c.barrelLength / c.bulletSpeed, end, c.bulletSpeed, 0);
    return ray.length && ray[1] > 0.007;
  }
  function angleRating(opt, angle, e, extra, p, q, factor, branch = 0) {
    const me = m.me, diff = Math.abs(wrap(angle - me.angle));
    if (!gunRay(m.ray, me.x, me.y, angle, 2.38)) return;
    const delay = Math.min(0.4, diff / m.c.turnSpeed);
    let score = shotValue(m.ray, e, delay, 2.36);
    if (score <= 0) return;
    const covered = coveredBefore(e, Math.max(delay, me.fireCooldown) + m.impact, m.ray, m.entry);
    if (covered > 0.97) return;
    score *= 1 - (m.splitShot ? 0.13 : 0.94) * covered;
    // A short return before the putative kill is a poor investment even if we can turn away.
    const impact = m.impact, banks = m.banks;
    for (let k = 7; k < m.ray.length && m.ray[k] < Math.min(impact, 0.72); k += 7) {
      const r = m.ray, ax = me.x - r[k + 2], ay = me.y - r[k + 3];
      const t = clamp((ax * r[k + 4] + ay * r[k + 5]) / sq(r[k + 4], r[k + 5]), 0, Math.min(impact, r[k + 1]) - r[k]);
      if (sq(ax - r[k + 4] * t, ay - r[k + 5] * t) < 24 * 24) { score *= r[k] + t < 0.27 ? 0.13 : 0.62; break; }
    }
    score = score / (1 + 0.47 * diff) + extra;
    if (!opt.best || score > opt.best.score) opt.best = { a: angle, e, p, q, factor, branch, score, impact, banks };
  }
  function aim(s) {
    const me = s.me, enemies = m.enemies, old = m.lock, g = m.map;
    if (!enemies.length || me.ammoAvailable === 0 || s.victoryCountdown != null) { m.lock = null; return; }
    const period = enemies[0].dist < 155 ? 3 : 5;
    if (m.aimTick != null && s.tick - m.aimTick < period && (!old || old.e.tick === s.tick)) {
      if (old && old.factor >= 0 && unfolded(old.e, old.p, old.q, old.factor, me.x, me.y, me.angle, old.branch)) old.a = m.solA;
      return;
    }
    m.aimTick = s.tick;
    const opt = { best: null }, local = g.faces[m.here], offers = [];
    if (old && old.e.tick === s.tick) angleRating(opt, old.a, old.e, 2.0, old.p, old.q, old.factor, old.branch);
    const offer = (e, p, q, factor, branch = 0) => {
      if (!unfolded(e, p, q, factor, me.x, me.y, me.angle, branch)) return;
      const a = m.solA, key = clamp(((a + PI) * (1023 / TAU)) | 0, 0, 1023);
      if (m.aimSeen[key] === m.aimStamp) return; m.aimSeen[key] = m.aimStamp;
      const f = m.solT, d = Math.abs(wrap(a - me.angle));
      const rank = (q ? 1.38 : 1) / ((0.53 + f + 0.25 * f * f) * (1 + d * 0.45));
      if (!p) angleRating(opt, a, e, 0, p, q, factor, branch);
      else offers.push({ a, e, p, q, factor, branch, rank });
    };
    for (let i = 0; i < Math.min(5, enemies.length); i++) {
      const e = enemies[i]; if (e.dist > 575) continue; m.aimStamp++;
      offer(e, null, null, 1); if (e.speed > 30) offer(e, null, null, 0.70);
      if (i < 3 && e.dist < 365 && followUp(e)) { offer(e, null, null, 1, 1); offer(e, null, null, 1, 2); }
      if (i > 2 || e.dist > 470) continue;
      const far = g.faces[e.cell];
      for (const p of local) {
        offer(e, p, null, 1);
        if (i < 2 && e.dist < 380) for (const q of far) if (p !== q) offer(e, p, q, 1);
      }
    }
    offers.sort((a, b) => b.rank - a.rank);
    for (let i = 0; i < Math.min(22, offers.length); i++) {
      const o = offers[i]; angleRating(opt, o.a, o.e, 0, o.p, o.q, o.factor, o.branch);
    }
    if (enemies[0].dist < 330 && (!opt.best || opt.best.score < 35)) {
      const e = enemies[0], direct = Math.atan2(e.y - me.y, e.x - me.x);
      const phase = ((s.tick * 0.61803398875) % 1 - 0.5) * 0.26;
      for (let j = -4; j <= 4; j++) angleRating(opt, wrap(direct + j * 0.29 + phase), e, 0, null, null, -1);
    }
    m.lock = opt.best && opt.best.score >= 11.5 ? opt.best : null;
  }

  function zone(s) {
    const g = m.map, dz = s.dangerZone, t = s.time;
    if (!m.zones) m.zones = new Float64Array(N * 4);
    for (let j = 0; j < N; j++) {
      const future = t + Math.min((j + 1) * STEP, m.window), f = clamp((future - m.start) / (m.end - m.start), 0, 1);
      const k = j * 4, x = g.W * 0.5, y = g.H * 0.5;
      if (dz && dz.active) {
        const a = clamp((future - t) / Math.max(0.001, m.end - t), 0, 1);
        m.zones[k] = dz.minX + (x - dz.minX) * a; m.zones[k + 1] = dz.maxX + (x - dz.maxX) * a;
        m.zones[k + 2] = dz.minY + (y - dz.minY) * a; m.zones[k + 3] = dz.maxY + (y - dz.maxY) * a;
      } else {
        m.zones[k] = x * f; m.zones[k + 1] = g.W - x * f;
        m.zones[k + 2] = y * f; m.zones[k + 3] = g.H - y * f;
      }
    }
  }

  function closeExposure(x, y, a, t) {
    let loss = 0;
    for (const e of m.nearby) {
      predicted(e, t); const dx = x - m.ex, dy = y - m.ey, d2 = dx * dx + dy * dy;
      if (d2 >= 160 * 160) continue;
      const d = Math.sqrt(Math.max(1, d2)), u = dx / d, v = dy / d;
      const face = clamp((e.ux * u + e.uy * v - 0.15) / 0.80, 0, 1);
      if (face < 0.03 && d > 85) continue;
      if (cast(m.ex, m.ey, u, v, d - 1, m.c.bulletWallEffRadius) < d - 1) continue;
      const side = Math.abs(Math.cos(a) * v - Math.sin(a) * u);
      const close = Math.max(0, (150 - d) / 80);
      loss += (0.17 + 0.83 * face) * close * close * (1.55 - 0.55 * side);
    }
    return loss;
  }
  function motion(s) {
    const me = s.me, c = m.c, lock = m.lock, here = m.here, g = m.map, urgent = m.rush;
    const gx = m.wx, gy = m.wy, target = lock ? lock.a : me.angle, danger = m.laneCount > 0;
    const startD = len(gx - me.x, gy - me.y), startA = Math.abs(wrap(target - me.angle));
    const centerStop = here === g.center && m.goal === here && startD < 18 && s.time >= m.end - 2.1;
    const hard = c.bulletTankHitRadius + 1.5, hh = hard * hard, L = m.lanes, Z = m.zones;
    const att = lock ? clamp((lock.score - 7) / 29, 0.23, 1.35) * (1 - 0.72 * urgent) : 0;
    const nav = (lock ? 0.15 : 0.34) + 0.66 * urgent;
    const steps = Math.max(1, Math.min(N, Math.ceil(m.window / STEP - EPS)));
    m.nearby = m.enemies.filter(e => e.dist < 265 && e.ammo > 0).slice(0, 3);
    for (const e of m.nearby) { e.ux = Math.cos(e.angle); e.uy = Math.sin(e.angle); }
    m.best = -Infinity;
    function test(key, mode, throttle, parameter, cut) {
      let x = me.x, y = me.y, a = me.angle, firstM = 0, firstT = 0, fatal = Infinity;
      let exposure = 0, risk = 0, peak = 0, ring = 0, align = 0, progress = 0, travel = 0, past = 0;
      const X = m.ax, Y = m.ay; X[0] = x; Y[0] = y;
      for (let j = 0; j < steps; j++) {
        const ox = x, oy = y, base = j * STEP, span = Math.min(STEP, m.window - base);
        const half = j + 1 < steps || span >= STEP - EPS ? (j === 0 ? 6 : 2) :
          Math.max(1, Math.ceil(span / (j === 0 ? c.dt : STEP / 2) - EPS));
        const dt = span / half;
        const effective = mode === 4 ? (base < cut ? 1 : 0) : mode === 5 ? (base < cut ? 0 : 1) : mode;
        for (let sub = 0; sub < half; sub++) {
          let want = target, mv = throttle, turn = 0;
          if (effective === 0) {
            const dx = gx - x, dy = gy - y, d2 = dx * dx + dy * dy;
            if (d2 > 1) want = wrap(Math.atan2(dy, dx) + (mv < 0 ? PI : 0));
            else want = lock ? target : a;
            const err = Math.abs(wrap(want - a));
            mv *= clamp(1.55 - 0.90 * err, 0.10, 1) * clamp((Math.sqrt(d2) - 1.2) / 12, 0, 1);
          } else if (effective === 2) want = parameter;
          else if (effective === 3) turn = (base + sub * dt < cut - EPS) ? parameter : 0;
          else if (effective === 6) { want = parameter; if (base >= cut) mv = -mv; }
          else if (effective === 7) {
            const dx = gx - x, dy = gy - y, d = len(dx, dy);
            if (d > 1e-8) want = wrap(Math.atan2(dy, dx) + (mv < 0 ? PI : 0));
            mv *= d < 1e-8 || Math.abs(wrap(want - a)) > c.turnSpeed * dt + EPS ? 0 :
              Math.min(1, d / ((mv < 0 ? c.reverseSpeed : c.forwardSpeed) * dt));
          }
          else if (effective >= 8) {
            const phase = base + sub * dt, early = phase < cut - EPS;
            if (effective === 8) { mv = early ? 0 : throttle; turn = early ? parameter : 0; }
            if (effective === 9) { mv = early ? -throttle : throttle; turn = early ? parameter : 0; }
            if (effective === 10) { turn = early ? 0 : phase < cut + 0.52 ? parameter : 0; }
            if (effective === 11) { turn = early ? parameter : phase < cut + 0.55 ? -parameter : 0; }
            if (effective === 12) { mv = early ? throttle : 0; turn = early ? parameter : 0; }
          }
          if (effective !== 3 && effective < 8) turn = clamp(wrap(want - a) / (c.turnSpeed * dt), -1, 1);
          if (j === 0 && sub === 0) { firstM = mv; firstT = turn; }
          const da = turn * c.turnSpeed * dt;
          const mid = a + da * (j === 0 || effective === 7 ? 1 : (0.5 + c.dt / (2 * dt)));
          a = wrap(a + da);
          if (mv !== 0) {
            const d = mv * (mv < 0 ? c.reverseSpeed : c.forwardSpeed) * dt;
            slide(x + Math.cos(mid) * d, y + Math.sin(mid) * d); x = m.px; y = m.py;
          }
        }
        X[j + 1] = x; Y[j + 1] = y;
        const vx = (x - ox) / span, vy = (y - oy) / span, weight = 1 / (1 + 0.87 * base);
        travel += len(x - ox, y - oy);
        if (danger) {
          const lane = L[j]; let worst = 0;
          for (let k = 0; k < lane.length; k += 7) {
            const lo = lane[k], hi = lane[k + 1], w = lane[k + 6];
            const rx = ox + vx * lo - lane[k + 2], ry = oy + vy * lo - lane[k + 3];
            const dx = vx - lane[k + 4], dy = vy - lane[k + 5], den = sq(dx, dy) + 1e-9;
            const mid = -(rx * dx + ry * dy) / den, at = clamp(mid, 0, hi - lo);
            const ds = sq(rx + dx * at, ry + dy * at);
            if (ds >= 43 * 43) continue;
            if (w === 1 && ds < hh) {
              const lineD = sq(rx + dx * mid, ry + dy * mid);
              fatal = Math.min(fatal, base + lo + clamp(mid - Math.sqrt(Math.max(0, (hh - lineD) / den)), 0, hi - lo));
            }
            const d = Math.sqrt(ds), close = (43 - d) / (43 - hard);
            const v = w * weight * close * close; worst = Math.max(worst, v);
          }
          peak = Math.max(peak, worst); risk += worst;
        }
        if (s.time + base >= m.start - 0.3) {
          const k = j * 4, margin = Math.min(x - Z[k], Z[k + 1] - x, y - Z[k + 2], Z[k + 3] - y);
          if (margin < -0.01) fatal = Math.min(fatal, base + span);
          const centerMargin = Math.min((Z[k + 1] - Z[k]) * 0.5, (Z[k + 3] - Z[k + 2]) * 0.5);
          ring += weight * Math.max(0, Math.min(25, centerMargin - 1) - margin) * 0.20;
        }
        if (m.nearby.length && j % 3 === 1) exposure += weight * closeExposure(x, y, a, base + span);
        if (att) align += weight * Math.max(0, 1 - Math.abs(wrap(target - a)) / 0.72);
        const moved = startD - len(gx - x, gy - y);
        progress += weight * moved; if (j === 5) past = moved;
        if (fatal < Infinity && m.best > -1000) return;
      }
      const dGoal = len(gx - x, gy - y), arc = Math.abs(wrap(target - a));
      const gMove = 0.42 * (startD - dGoal) + 0.35 * progress / 9.1 + 0.23 * past;
      let value = nav * gMove + att * (2.7 * align + 4.2 * (startA - arc)) - 30 * peak - 7.7 * risk - ring - 19 * exposure;
      if (fatal < Infinity) value -= 10500 / (1 + 1.05 * fatal);
      if (centerStop) value -= 35 * dGoal + 3 * len(gx - X[Math.min(4, steps)], gy - Y[Math.min(4, steps)]);
      value -= 0.72 * Math.abs(firstM - m.lastMove) + 0.35 * Math.abs(firstT - m.lastTurn);
      if (key === m.lastKey) value += 0.68;
      if (!danger && !lock && m.goal === here && startD < 7) value -= 0.06 * travel;
      if (lock && m.enemies.length && m.enemies[0].dist < 215 && urgent < 0.85) {
        const e = m.enemies[0];
        const dist = len(x - e.xs[4], y - e.ys[4]);
        value -= Math.max(0, 92 - dist) * 0.35;
        if (e.ammo > 0 && e.dist < 155) {
          const bx = Math.cos(e.angle), by = Math.sin(e.angle);
          const initial = Math.abs((me.x - e.x) * by - (me.y - e.y) * bx);
          const final = Math.abs((x - e.xs[3]) * by - (y - e.ys[3]) * bx);
          value += 0.13 * clamp(final - initial, -32, 38);
        }
      }
      if (s.time > m.start - 4 && g.deadline[cell(x, y)] < s.time + HORIZON + 1.6) value -= 5;
      if (value > m.best) {
        m.best = value; m.bx.set(X); m.by.set(Y); m.move = firstM; m.turn = firstT; m.key = key;
      }
    }
    test(0, 0, 1, 0, 0); test(1, 0, -1, 0, 0); test(2, 1, 0, 0, 0);
    if (centerStop) { test(24, 7, 1, 0, 0); test(25, 7, -1, 0, 0); }
    if (lock) {
      test(3, 1, 1, 0, 0); test(4, 1, -1, 0, 0); test(5, 4, 1, 0, 0.45);
      test(6, 4, -1, 0, 0.45); test(7, 5, 1, 0, 0.40);
    }
    if (danger || (s.time >= m.start && urgent > 0.75)) {
      test(8, 3, 1, 0, 0); test(9, 3, -1, 0, 0);
      for (let i = 0; i < 4; i++) {
        const sign = i & 1 ? -1 : 1, move = i & 2 ? -1 : 1;
        test(10 + i, 3, move, sign, 0.4); test(14 + i, 3, move, sign, 0.9);
      }
      if (m.hitSoon < Infinity) {
        for (let i = 0; i < 4; i++) {
          const a = wrap(m.crossAngle + (i & 1 ? PI : 0));
          test(18 + i, 2, i & 2 ? -1 : 1, a, 0);
        }
        test(22, 6, 1, me.angle, 0.4); test(23, 6, -1, me.angle, 0.4);
      }
      if (danger && (m.best < -900 || (m.hitSoon < 0.95 && m.best < -18))) {
        for (let sign = -1; sign <= 1; sign += 2) for (let way = -1; way <= 1; way += 2) {
          const id = 26 + (sign > 0 ? 10 : 0) + (way > 0 ? 5 : 0);
          test(id, 8, way, sign, 0.24); test(id + 1, 9, way, sign, 0.24);
          test(id + 2, 10, way, sign, 0.24); test(id + 3, 11, way, sign, 0.32);
          test(id + 4, 12, way, sign, 0.30);
        }
      }
    }
  }

  function crossesPlan(ray, impact, definite) {
    const c = m.c, rad = c.bulletTankHitRadius + 3, X = m.bx, Y = m.by;
    for (let k = 7; k < ray.length && ray[k] < HORIZON + 0.26; k += 7) {
      const end = Math.min(HORIZON + 0.26, ray[k + 1]); let t = Math.max(0, ray[k]);
      while (t < end - EPS) {
        const j = Math.min(N, Math.floor(t / STEP + 1e-8)), next = Math.min(N, j + 1);
        const stop = j === N ? end : Math.min(end, (j + 1) * STEP);
        const u = (X[next] - X[j]) / STEP, v = (Y[next] - Y[j]) / STEP;
        const rx = ray[k + 2] + ray[k + 4] * (t - ray[k]) - X[j] - u * (t - j * STEP);
        const ry = ray[k + 3] + ray[k + 5] * (t - ray[k]) - Y[j] - v * (t - j * STEP);
        const dx = ray[k + 4] - u, dy = ray[k + 5] - v;
        const at = clamp(-(rx * dx + ry * dy) / (sq(dx, dy) + 1e-9), 0, stop - t);
        if (sq(rx + dx * at, ry + dy * at) < rad * rad &&
            (!definite || t + at < Math.max(0.72, impact + 0.26))) return true;
        t = stop;
      }
    }
    return false;
  }
  function shoot(s) {
    const me = s.me, c = m.c;
    if (s.aliveCount <= 1 || s.victoryCountdown != null || !m.enemies.length || me.ammoAvailable < 1 ||
        me.fireCooldown > 1e-6 || s.time - m.lastFire < c.fireCooldown - 1e-6) return false;
    const a = wrap(me.angle + m.turn * c.turnSpeed * c.dt), u = Math.cos(a), v = Math.sin(a);
    const step = m.move * (m.move < 0 ? c.reverseSpeed : c.forwardSpeed) * c.dt;
    slide(me.x + step * u, me.y + step * v); const x = m.px, y = m.py;
    if (!gunRay(m.ghost, x, y, a, 2.48)) return false;
    let t = Infinity, rating = 0, victim = null, edge = 0, leg = -1, split = false;
    for (const e of m.enemies) {
      if (e.dist > 620) continue;
      const score = shotValue(m.ghost, e, 0, Math.min(2.46, t + 0.14));
      if (score > 0 && m.impact < t) { t = m.impact; edge = m.edge; rating = score; victim = e; leg = m.entry; split = m.splitShot; }
    }
    if (!victim) return false;
    const covered = coveredBefore(victim, t, m.ghost, leg);
    if (covered > 0.97) return false;
    let floor = me.ammoAvailable >= 4 ? 13 : me.ammoAvailable >= 2 ? 24 : 36;
    rating *= 1 - (split ? 0.13 : 0.90) * covered; floor += (split ? 2 : 12) * covered;
    if (s.time - m.lastFire < 0.46 && m.lastVictim === victim.id && Math.abs(wrap(a - m.lastFireAngle)) < 0.07) floor += 13;
    if (rating < floor || crossesPlan(m.ghost, t, !split && t < 0.45 && edge < 11 && victim.noise < 9)) return false;
    m.lastFire = s.time; m.lastFireAngle = a; m.lastVictim = victim.id; return true;
  }

  window.BOTS["gpt_62_astra"] = {
    version: "v1.0",
    onRoundStart: reset,
    decide: function (s) {
      if (!m || s.tick < m.tick) reset(null);
      if (!m.map) build(s.maze);
      m.tick = s.tick; m.me = s.me; m.c = s.constants; m.here = cell(s.me.x, s.me.y);
      m.start = s.dangerZone && Number.isFinite(s.dangerZone.startTime) ? s.dangerZone.startTime : 30;
      m.end = s.timeLimit || 45;
      if (!m.map.timed) timedMap();
      trackOpponents(s); observedFire(s);
      // Parking is a proof over the entire remaining countdown, not just a quiet instant.
      if (m.untilWin <= HORIZON && m.hitSoon === Infinity && expire(s.me.x, s.me.y) > s.time + m.untilWin + m.c.dt) {
        m.lock = null; m.lastMove = 0; m.lastTurn = 0; m.lastKey = -1;
        return { move: 0, turn: 0, fire: false };
      }
      aim(s); navigate(s); zone(s); motion(s);
      const fire = shoot(s); m.lastKey = m.key; m.lastMove = m.move; m.lastTurn = m.turn;
      return { move: m.move, turn: m.turn, fire };
    }
  };
})();
