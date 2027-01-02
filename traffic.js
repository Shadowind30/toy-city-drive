// Traffic: cars, taxis, vans, pickups and trucks that keep to their lane, stop for red lights, stop signs, trains, buses,
// players and pets, and drive on. Only the ones near a player exist. The host (or a player on their own) drives them all and
// tells the others where they are. Lengths here are in units; ROADS works in rug pixels (10 to a unit).
const TRAFFIC = (() => {
  const MAX = 34, NEAR = 105, FAR = 165, GONE = 190;
  const PAINT = [0xd9483b, 0x3f78c9, 0xf1f1ee, 0x3a3f4b, 0x9aa3ad, 0x3f9a64, 0xe9a13b, 0x7a5aa8, 0x7fc4d8, 0xb86b45];
  const TOP = { street: 9.5, avenue: 13, highway: 19 };
  // len and wide in units, the share of them in town and outside
  const KINDS = [
    { name: 'sedan', len: 5, wide: 2.2, town: 5, land: 4 }, { name: 'hatch', len: 4.1, wide: 2.1, town: 4, land: 2 }, { name: 'taxi', len: 5, wide: 2.2, town: 2, land: .3, paint: 0xf6c21c },
    { name: 'van', len: 5.6, wide: 2.4, town: 2, land: 1.5 }, { name: 'pickup', len: 5.3, wide: 2.3, town: 1, land: 3 }, { name: 'truck', len: 7.6, wide: 2.6, town: 1, land: 2.5 },
  ];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), finite = l => Array.isArray(l) && l.every(Number.isInteger);

  // ---------- what they look like: one shape per kind, drawn once for all of that kind ----------
  function shapes({ name, len, wide }) {
    const body = [], rest = [], lamps = [], L = len / 2;
    const box = (list, w, h, d, x, y, z, c = 0xffffff) => list.push([new THREE.BoxGeometry(w, h, d).translate(x, y, z), c]);
    const side = (list, pts, w, c = 0xffffff) => list.push([new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(-Math.PI / 2), c]);
    const GLASS = 0x2b3a52, BLACK = 0x1b1c22, STEEL = 0xc4c9d2;
    if (name === 'sedan' || name === 'taxi') {
      side(body, [[-L, .45], [L, .45], [L, 1], [L - .25, 1.15], [1.1, 1.3], [-1.7, 1.3], [-L, 1.2]], wide);
      side(rest, [[1.15, 1.28], [.45, 1.9], [-1.15, 1.9], [-1.85, 1.28]], wide - .3, GLASS); box(body, wide - .25, .1, 1.7, 0, 1.94, -.35);
      if (name === 'taxi') { box(lamps, .9, .32, .4, 0, 2.15, -.3, 0xfff3b0); for (const x of [-1, 1]) for (let i = 0; i < 8; i++) box(rest, .03, .16, .22, x * (wide / 2 + .01), i % 2 ? .95 : .79, -1.4 + i * .35, BLACK); }
    } else if (name === 'hatch') {
      side(body, [[-L, .45], [L, .45], [L, .95], [1.1, 1.3], [-L, 1.35]], wide);
      side(rest, [[1.2, 1.28], [.5, 2], [-1.6, 2], [-L + .05, 1.33]], wide - .25, GLASS); box(body, wide - .2, .1, 2.1, 0, 2.04, -.55);
    } else if (name === 'van') {
      side(body, [[-L, .45], [L, .45], [L, 1.2], [1.9, 1.5], [1.2, 2.6], [-L, 2.6]], wide);
      side(rest, [[1.95, 1.52], [1.3, 2.5], [.5, 2.5], [.5, 1.52]], wide + .04, GLASS); box(rest, wide - .5, .8, .06, 0, 2, -L - .01, GLASS);
    } else if (name === 'pickup') {
      side(body, [[-L, .55], [L, .55], [L, 1.2], [1, 1.45], [-L, 1.45]], wide);
      side(rest, [[1.05, 1.43], [.5, 2.15], [-.7, 2.15], [-.8, 1.43]], wide - .25, GLASS); box(body, wide - .2, .1, 1.3, 0, 2.19, -.1);
      box(rest, wide - .4, .1, 1.7, 0, 1.46, -1.75, 0x3b3530); box(rest, .9, .7, .9, .3, 1.75, -1.7, 0xa9764a);
    } else {
      box(body, wide - .1, 1.9, 1.7, 0, 1.5, L - .9); box(rest, wide - .4, .75, .08, 0, 1.95, L - .03, GLASS); for (const x of [-1, 1]) box(rest, .06, .7, .8, x * (wide / 2 - .03), 1.95, L - .7, GLASS);
      box(rest, wide, 2.7, len - 2.1, 0, 2.15, -1.05, 0xeceae4); box(body, wide + .04, .5, len - 2.1, 0, 1.6, -1.05); box(rest, wide - .6, .3, len - .4, 0, .65, 0, 0x33353e);
    }
    const R = name === 'truck' ? .55 : .45;
    for (const z of [L - 1.1, -L + 1.1]) for (const x of [-1, 1]) { rest.push([new THREE.CylinderGeometry(R, R, .3, 12).rotateZ(Math.PI / 2).translate(x * (wide / 2 - .1), R, z), BLACK], [new THREE.CylinderGeometry(R * .5, R * .5, .32, 8).rotateZ(Math.PI / 2).translate(x * (wide / 2 - .1), R, z), STEEL]); }
    if (name !== 'truck') { box(rest, wide - .1, .22, .1, 0, .55, L + .02, STEEL); box(rest, wide - .1, .22, .1, 0, .55, -L - .02, STEEL); }
    for (const x of [-1, 1]) { box(lamps, .42, .2, .06, x * (wide / 2 - .35), .88, L + .03, 0xfff6c0); box(lamps, .36, .2, .06, x * (wide / 2 - .3), .95, -L - .03, 0xe0362c); }
    return { body, rest, lamps };
  }
  function weld(parts) {
    const flat = parts.map(([geo, c]) => [geo.index ? geo.toNonIndexed() : geo, new THREE.Color(c)]), n = flat.reduce((s, [q]) => s + q.attributes.position.count, 0);
    const pos = new Float32Array(n * 3), normal = new Float32Array(n * 3), color = new Float32Array(n * 3); let k = 0;
    for (const [q, c] of flat) { pos.set(q.attributes.position.array, k * 3); normal.set(q.attributes.normal.array, k * 3); for (let i = 0; i < q.attributes.position.count; i++) color.set([c.r, c.g, c.b], (k + i) * 3); k += q.attributes.position.count; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); out.setAttribute('color', new THREE.BufferAttribute(color, 3));
    return out;
  }

  // g: { scene, ground, crossings, horn(q), clock() }
  function make(g) {
    const { nodes, edges } = ROADS.network(), wx = MAP.wx, wz = MAP.wz;

    // ---------- the roads they use ----------
    // not into roads that lead nowhere: those are taken away one after another
    for (const e of edges) e.open = !e.ends.some(n => n.dead);
    for (let again = true; again;) { again = false; for (const n of nodes) { const l = n.arms.filter(a => a.e.open); if (l.length === 1) { l[0].e.open = false; again = true; } } }
    for (const e of edges) {
      if (!e.open) continue;
      e.size = e.long / 10; const n = Math.max(2, Math.ceil(e.size)); e.step = e.size / n; e.mid = [];
      for (let i = 0; i <= n; i++) { const [x, y, dx, dy] = ROADS.middle(e, i / n * e.long); e.mid.push([wx(x), wz(y), dx, dy]); }
      e.out = [ROADS.offset(e, 0) / 10, e.lanes > 1 ? ROADS.offset(e, 1) / 10 : ROADS.offset(e, 0) / 10];
      // in either direction: where they come in, where the stop line is, and what crosses the road on the way
      e.run = {};
      for (const dir of [1, -1]) {
        const a = dir > 0 ? 0 : 1, from = e.trim[a] / 10 + .5;
        e.run[dir] = { from, to: Math.max(from + 1.5, e.size - e.stop[1 - a] / 10), node: e.ends[1 - a], arm: e.ends[1 - a].arms.find(q => q.e === e && q.dir === -dir), bars: [], cars: [] };
      }
      // no faster than the bends allow
      e.top = e.mid.map(([, , dx, dy], i) => { const q = e.mid[Math.min(n, i + 4)], p = e.mid[Math.max(0, i - 4)], d = Math.abs(Math.atan2(p[2] * q[3] - p[3] * q[2], p[2] * q[2] + p[3] * q[3])), l = (Math.min(n, i + 4) - Math.max(0, i - 4)) * e.step; return Math.min(TOP[e.kind], Math.sqrt(6 * l / Math.max(.01, d))); });
    }
    for (const n of nodes) for (const a of n.arms) a.bars = [];
    for (const c of g.crossings.list) for (const e of edges) {
      if (!e.open) continue;
      let best = c.half + 1, at = -1; e.mid.forEach(([x, z], i) => { const d = Math.hypot(x - c.x, z - c.z); if (d < best) { best = d; at = i * e.step; } });
      if (at < 0) continue;
      const back = Math.max(...c.sides.map(s => s.back)) + 1;
      for (const dir of [1, -1]) {
        const run = e.run[dir], s = dir > 0 ? at : e.size - at;
        if (s - back > run.from - 2 && s < run.to) run.bars.push({ c, stop: s - back, s });
        else if (s >= run.to) run.arm.bars.push(c);                                                    // beyond the stop line: wait there
        else { const other = e.run[-dir].arm; if (!other.bars.includes(c)) other.bars.push(c); }          // just past the junction: wait before it
      }
    }
    // a place on a road: s from where they come in, lane between 0 (outer) and 1, side: how far they pull out to the left
    function onEdge(e, dir, s, lane, side, to) {
      const f = clamp((dir > 0 ? s : e.size - s) / e.step, 0, e.mid.length - 1.001), i = Math.floor(f), t = f - i, a = e.mid[i], b = e.mid[i + 1];
      const dx = (a[2] + (b[2] - a[2]) * t) * dir, dz = (a[3] + (b[3] - a[3]) * t) * dir, off = e.out[0] + (e.out[1] - e.out[0]) * lane - side;
      to[0] = a[0] + (b[0] - a[0]) * t - dz * off; to[1] = a[1] + (b[1] - a[1]) * t + dx * off; to[2] = dx; to[3] = dz; return to;
    }
    // the way across a junction, from one lane to another
    const ways = new Map();
    function across(e, dir, lane, arm, into) {
      const key = [e.id, dir, lane, arm.e.id, arm.dir, into].join();
      if (ways.has(key)) return ways.get(key);
      const a = onEdge(e, dir, e.run[dir].to, lane, 0, []), b = onEdge(arm.e, arm.dir, arm.e.run[arm.dir].from, into, 0, []), far = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const turn = Math.atan2(a[2] * b[3] - a[3] * b[2], a[2] * b[2] + a[3] * b[3]), k = far * (.33 + .1 * Math.min(1.5, Math.abs(turn)));
      const N = Math.max(4, Math.ceil(far)), p = [];
      for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t, c = j => u * u * u * a[j] + 3 * u * u * t * (a[j] + a[j + 2] * k) + 3 * u * t * t * (b[j] - b[j + 2] * k) + t * t * t * b[j]; p.push([c(0), c(1)]); }
      const at = [0]; for (let i = 1; i <= N; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
      const long = Math.max(.1, at[N]), w = { p, at, long, turn, key, from: a, top: Math.min(13, Math.sqrt(6 * long / Math.max(.05, Math.abs(turn)))), clash: new Map() };
      ways.set(key, w); return w;
    }
    function onWay(w, s, to) {
      let i = 0; while (i < w.at.length - 2 && w.at[i + 1] < s) i++;
      const a = w.p[i], b = w.p[i + 1], l = w.at[i + 1] - w.at[i] || 1, t = clamp((s - w.at[i]) / l, 0, 1);
      to[0] = a[0] + (b[0] - a[0]) * t; to[1] = a[1] + (b[1] - a[1]) * t; to[2] = (b[0] - a[0]) / l; to[3] = (b[1] - a[1]) / l; return to;
    }
    // do two ways across get in each other's way?
    function clash(a, b) {
      if (a === b) return false;
      let v = a.clash.get(b); if (v !== undefined) return v;
      v = false; const same = Math.hypot(a.from[0] - b.from[0], a.from[1] - b.from[1]) < 1;       // one behind the other
      if (!same) for (const p of a.p) if (b.p.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 2.7)) { v = true; break; }
      a.clash.set(b, v); b.clash.set(a, v); return v;
    }

    // ---------- the drivers ----------
    const cars = [], circles = [], spot = [0, 0, 0, 0], look = [0, 0, 0, 0];
    let count = 0, spawnIn = 0, honkIn = 0;
    function plan(q) {      // where to at the next junction, and the lane for it
      const run = q.e.run[q.dir], here = run.arm, arms = run.node.arms.filter(a => a.e.open && a !== here);
      const way = arms.map(a => { const h = here.ang + Math.PI, t = Math.atan2(Math.sin(a.ang - h), Math.cos(a.ang - h)); return { a, t, w: Math.abs(t) > 2.4 ? .02 : (Math.abs(t) < .5 ? 3 : 1.3) * (a.e.kind === 'street' ? 1 : 1.6) }; });
      let r = Math.random() * way.reduce((s, x) => s + x.w, 0), pick = way[0]; for (const x of way) { r -= x.w; pick = x; if (r <= 0) break; }
      q.to = pick.a; q.turn = pick.t;
      q.want = q.e.lanes < 2 ? 0 : pick.t > .5 ? 0 : pick.t < -.5 ? 1 : Math.round(q.lane);
      q.into = pick.a.e.lanes < 2 ? 0 : pick.t > .5 ? 0 : pick.t < -.5 ? 1 : q.want;
      q.way = null;
    }
    const wayOf = q => q.way ||= across(q.e, q.dir, Math.round(q.lane), q.to, q.into);
    // the place d units further on
    function ahead(q, d, to) {
      if (q.on) { const s = q.s + d, w = q.way; return s <= w.long ? onWay(w, s, to) : onEdge(q.to.e, q.to.dir, q.to.e.run[q.to.dir].from + s - w.long, q.into, 0, to); }
      const run = q.e.run[q.dir], s = q.s + d;
      if (s <= run.to || !q.go) return onEdge(q.e, q.dir, Math.min(s, q.e.size), q.lane, q.side, to);
      const w = wayOf(q); return s - run.to <= w.long ? onWay(w, s - run.to, to) : onEdge(q.to.e, q.to.dir, q.to.e.run[q.to.dir].from + s - run.to - w.long, q.into, 0, to);
    }
    function add(kind, color, e, dir, s, lane) {
      const q = { id: count = count % 9999 + 1, kind, color, info: KINDS[kind], len: KINDS[kind].len, wide: KINDS[kind].wide / 2 + 1.1, traffic: true, e, dir, s, lane, want: lane, side: 0, v: TOP[e.kind] * .7, on: false, go: false, stuck: 0, wait: 0, ghost: 0, shock: 0, grow: .05, x: 0, y: 0, z: 0, yaw: 0, tilt: 0, pull: 0 };
      cars.push(q); plan(q); place(q); return q;
    }
    function place(q) {
      if (q.on) onWay(q.way, q.s, spot); else onEdge(q.e, q.dir, q.s, q.lane, q.side, spot);
      q.x = spot[0]; q.z = spot[1]; q.yaw = Math.atan2(spot[2], spot[3]); level(q);
    }
    function level(q) { const L = q.len * .35, a = g.ground(q.x + Math.sin(q.yaw) * L, q.z + Math.cos(q.yaw) * L), b = g.ground(q.x - Math.sin(q.yaw) * L, q.z - Math.cos(q.yaw) * L); q.y = (a + b) / 2; q.tilt = -Math.atan2(a - b, L * 2); }

    // who goes first at a junction: 0 straight on with green or on the main road, 1 turning left there, 2 from a side road
    const rank = q => (q.e.run[q.dir].arm.minor ? 2 : 0) + (q.turn < -.5 ? 1 : 0);
    function mayGo(q, who) {
      const run = q.e.run[q.dir], n = run.node, arm = run.arm, w = wayOf(q), left = run.to - q.s;
      q.queue = false; q.for = null; q.why = 'light';
      if (n.rule === 'lights') { const c = ROADS.light(n, arm.axis, g.clock()); if (c === 0 || (c === 1 && left > q.v * q.v / 14)) { q.queue = true; return false; } }
      q.why = 'bars';
      if (arm.bars.some(c => c.shut) || q.to.bars.some(c => c.shut)) { q.queue = true; q.wait = 0; return false; }
      q.why = 'sign';
      if (arm.minor && n.arms.length > 2 && !q.stopped) { if (q.v < .6 && left < q.len / 2 + 2.5) q.stopped = true; else return false; }
      // room on the other side
      const next = q.to.e.run[q.to.dir]; for (const o of next.cars) if (o !== q && Math.round(o.lane) === q.into && o.s - o.len / 2 < next.from + q.len + 1) { q.for = o; q.why = 'room'; return false; }
      for (const o of cars) {
        if (o === q || o.ghost > 0) continue;
        if (o.on ? o.node === n : o.go && o.e.run[o.dir].node === n) { if (clash(w, wayOf(o))) { q.for = o; q.why = 'inside'; return false; } }
        else if (q.wait < 9 && !o.on && o.e.run[o.dir].node === n && o.e !== q.e) {
          const r = o.e.run[o.dir], far = r.to - o.s;
          if (n.rule === 'lights' && ROADS.light(n, r.arm.axis, g.clock()) === 0) continue;
          if (r.arm.bars.some(c => c.shut) || o.v < .5 && far > 6) continue;
          const a = rank(q), b = rank(o);
          if ((b < a || (b === a && b < 2 && far < left - 1)) && far < Math.max(8, o.v * 3) && clash(w, wayOf(o))) { q.for = o; q.why = 'first'; return false; }
        }
      }
      // players, buses and the like on their way across it
      q.why = 'others';
      for (const o of who) if (Math.hypot(o.x - q.x, o.z - q.z) < 45 && Math.abs(o.v || 0) > 1.5) for (const t of [0, .5, 1, 1.5]) {
        const x = o.x + Math.sin(o.yaw || 0) * o.v * t, z = o.z + Math.cos(o.yaw || 0) * o.v * t;
        if (Math.hypot(o.x - w.from[0], o.z - w.from[1]) > 4 && w.p.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.6)) return false;
      }
      return true;
    }
    // how far the road is free, up to `far`, and by whom it is not
    function free(q, far, who) {
      const L = q.len / 2; q.by = null;
      const close = who.filter(o => Math.abs((o.y || 0) - q.y) < 3.5 && Math.hypot(o.x - q.x, o.z - q.z) < far + L + 6), mates = cars.filter(o => {
        if (o === q || o.ghost > 0 || Math.hypot(o.x - q.x, o.z - q.z) > far + L + 6) return false;
        const lead = (o.x - q.x) * Math.sin(q.yaw) + (o.z - q.z) * Math.cos(q.yaw); return lead > .5 || (lead > -.5 && o.id < q.id);      // only those in front
      });
      if (!close.length && !mates.length) return far;
      for (let d = 0; d <= far; d += 1) {
        ahead(q, L + d, look);
        for (const o of close) if (Math.hypot(o.x - look[0], o.z - look[1]) < (o.half || 1.7) + q.info.wide / 2 - (d ? 0 : .5) || (o.ends && o.ends.some(k => Math.hypot(o.x + Math.sin(o.yaw) * k - look[0], o.z + Math.cos(o.yaw) * k - look[1]) < 1.4 + q.info.wide / 2 - .3))) { q.by = o; return d; }
        for (const o of mates) {
          const dx = look[0] - o.x, dz = look[1] - o.z, along = dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw), off = Math.abs(dx * Math.cos(o.yaw) - dz * Math.sin(o.yaw));
          if (Math.abs(along) < o.len / 2 + .2 && off < (q.info.wide + o.info.wide) / 2 - .5 && Math.sin(o.yaw) * look[2] + Math.cos(o.yaw) * look[3] > -.5) { q.by = o; return d; }
        }
      }
      return far;
    }
    const roomIn = (q, lane) => !q.e.run[q.dir].cars.some(o => o !== q && Math.abs(o.lane - lane) < .6 && o.s > q.s - o.len - 3 - Math.max(0, o.v - q.v) * 2 && o.s < q.s + q.len + 2);
    function drive(q, dt, who) {
      q.grow = Math.min(1, q.grow + dt * 2); if (q.ghost > 0 && (q.ghost > dt || !cars.some(o => o !== q && Math.hypot(o.x - q.x, o.z - q.z) < (o.len + q.len) / 2))) q.ghost = Math.max(0, q.ghost - dt); q.shock = Math.max(0, q.shock - dt);
      const run = q.e.run[q.dir];
      // as fast as the road allows, slowing down in time for bends
      let top = q.on ? q.way.top : 99;
      const see = Math.max(6, q.v * q.v / 9 + 4);
      if (!q.on) for (let d = 0; d < see; d += 4) { const s = q.s + d; if (s > run.to) { top = Math.min(top, Math.sqrt(wayOf(q).top ** 2 + 2 * 4 * (run.to - q.s))); break; } top = Math.min(top, Math.sqrt(q.e.top[clamp(Math.round((q.dir > 0 ? s : q.e.size - s) / q.e.step), 0, q.e.top.length - 1)] ** 2 + 2 * 4 * d)); }
      const halt = d => { top = Math.min(top, d <= .15 ? 0 : Math.sqrt(2 * 5 * d)); };
      let line = false;
      if (!q.on) {
        for (const b of run.bars) { const d = b.stop - q.len / 2 - q.s; if (d > -2.5 && d < see && (b.c.shut || run.cars.some(o => o !== q && o.s > q.s && o.s - o.len / 2 < b.s + 6 + q.len && o.s > b.s - 3 && o.v < 1.5 && Math.abs(o.lane - q.lane) < .6))) { halt(d); line = true; } }
        const d = run.to - q.len / 2 - .4 - q.s;
        if (!q.go && d < see) { if (mayGo(q, who)) q.go = true; else { halt(d); if (d < 2) { line = true; if (q.v < .5) q.wait += dt; } } }
      }
      const gap = q.ghost > 0 ? 99 : free(q, see, who);
      if (gap < see) halt(gap - 1.6);
      if (q.shock > 0) top = 0;
      q.v = Math.max(0, q.v + clamp(top - q.v, -14 * dt, 4.5 * dt));
      // behind something that does not move: into the other lane, or honk, pull out and creep past
      const by = gap < see && gap < 5 ? q.by : null, waits = by && by.traffic && (by.queue || by.v > .3 || by.stuck > 0 || by.wait > 0);
      // everybody waiting for one another: this one goes first
      let knot = false; if (q.v < .3 && !q.queue) for (let o = q, i = 0; i < 12; i++) { o = o.traffic && !(o.v > .3) && !o.queue ? (o.go || o.on || !o.for ? o.by : o.for) : null; if (!o) break; if (o === q) { knot = true; break; } }
      if (q.v > 1) q.stuck = 0; else if (q.v < .3 && (knot || (by && !line))) q.stuck += dt * (knot ? 1 : waits ? .06 : 1);
      if (knot && q.stuck > 2.5) { q.ghost = 2.5; q.stuck = 0; if (!q.on) q.go = true; }
      if (by && !waits && q.stuck > 1.2 && q.e.lanes > 1 && !q.on && run.to - q.s > 14) { const other = 1 - Math.round(q.lane); if (q.want !== other && roomIn(q, other)) { q.want = other; q.stuck = 0; } }
      if (q.stuck > 3 && !q.told && by && !by.traffic) { q.told = true; honk(q); }
      if (q.stuck > 5) { q.ghost = 3.5; q.pull = by && !by.traffic ? 3.5 : 0; q.stuck = 0; q.told = false; }
      q.pull = Math.max(0, q.pull - dt); q.side += clamp((q.pull > 0 && !q.on ? 1.6 : 0) - q.side, -2 * dt, 2 * dt);
      q.idle = q.v < .3 ? (q.idle || 0) + dt : 0;
      if (!q.on && q.lane !== q.want && (Math.abs(q.lane - Math.round(q.lane)) > .02 || roomIn(q, q.want))) { if (q.v > 1) q.lane += clamp(q.want - q.lane, -dt * .55, dt * .55); q.way = q.go ? q.way : null; }
      q.s += q.v * dt;
      if (!q.on && q.s >= run.to) {
        if (!q.go) q.s = run.to - .01; else { const w = wayOf(q); run.cars.splice(run.cars.indexOf(q), 1); q.s -= run.to; q.on = true; q.way = w; q.node = run.node; q.to.e.run[q.to.dir].cars.push(q); q.old = [q.e, q.dir]; q.lane = q.into; q.side = 0; }
      } else if (q.on && q.s >= q.way.long) { q.s = q.s - q.way.long + q.to.e.run[q.to.dir].from; q.e = q.to.e; q.dir = q.to.dir; q.lane = q.into; q.on = q.go = q.stopped = false; q.wait = 0; plan(q); }
      place(q);
    }
    function honk(q) { if (honkIn <= 0) { honkIn = 2.5; g.horn(q); } }
    // cars waiting to come out of a junction are counted on the road they are going to, at its start
    function sort() { for (const e of edges) if (e.open) e.run[1].cars.length = e.run[-1].cars.length = 0; for (const q of cars) if (q.e) (q.on ? q.to.e.run[q.to.dir] : q.e.run[q.dir]).cars.push(q); }

    // ---------- how many, and where ----------
    const TOWN = (x, z) => x > wx(-2700) && x < wx(2400) && z > wz(-950) && z < wz(2150) || CITIES.town(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2), samples = [];
    for (const e of edges) if (e.open) for (const dir of [1, -1]) { const r = e.run[dir]; for (let s = r.from + 3; s < r.to - 8; s += 12) for (let l = 0; l < e.lanes; l++) { const [x, z] = onEdge(e, dir, s, l, 0, []); samples.push({ e, dir, s, l, x, z, town: TOWN(x, z) }); } }
    const share = h => h < 5 ? .3 : h < 7 ? .3 + (h - 5) * .35 : h < 20 ? 1 : h < 23 ? 1 - (h - 20) * .2 : .35;
    function crowd(dt, eyes, hour, rate) {
      const dist = q => Math.min(...eyes.map(o => Math.hypot(o.x - q.x, o.z - q.z)));
      for (let i = cars.length - 1; i >= 0; i--) { const q = cars[i], d = dist(q); if (d > GONE || (q.idle > 45 && d > 70)) cars.splice(i, 1); }
      if ((spawnIn -= dt) > 0) return;
      spawnIn = cars.length ? .35 : 0;
      const close = samples.filter(q => { q.d = dist(q); return q.d < FAR; }), aim = Math.min(MAX, close.reduce((s, q) => s + (q.town ? .11 : .055), 0) * share(hour) * rate);
      if (cars.length > aim + 3) { const l = cars.map(q => [dist(q), q]).sort((a, b) => b[0] - a[0])[0]; if (l[0] > NEAR) cars.splice(cars.indexOf(l[1]), 1); return; }
      const first = !cars.length;       // everywhere at once to begin with, later only out of sight
      for (let k = first ? Math.ceil(aim) : 1; k > 0 && cars.length < aim; k--) {
        const l = close.filter(q => q.d > (first ? 28 : NEAR) && !cars.some(o => Math.hypot(o.x - q.x, o.z - q.z) < 13)); if (!l.length) return;
        const at = l[Math.floor(Math.random() * l.length)], key = at.town ? 'town' : 'land';
        let r = Math.random() * KINDS.reduce((s, x) => s + x[key], 0), kind = 0; KINDS.some((x, i) => { kind = i; return (r -= x[key]) <= 0; });
        const q = add(kind, Math.floor(Math.random() * PAINT.length), at.e, at.dir, at.s, at.l); if (first) q.grow = 1;
      }
    }

    // ---------- drawing ----------
    const looks = KINDS.map(k => {
      const s = shapes(k), mesh = (parts, mat) => { const m = new THREE.InstancedMesh(weld(parts), mat, MAX + 10); m.count = 0; m.frustumCulled = false; g.scene.add(m); return m; };
      const l = [mesh(s.body, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 50 })), mesh(s.rest, new THREE.MeshLambertMaterial({ vertexColors: true })), mesh(s.lamps, new THREE.MeshBasicMaterial({ vertexColors: true }))];
      l[0].castShadow = l[1].castShadow = true; l[0].setColorAt(0, new THREE.Color(0xffffff)); return l;
    });
    const m = new THREE.Matrix4(), at = new THREE.Vector3(), turn = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YXZ'), size = new THREE.Vector3(), tint = new THREE.Color();
    function show() {
      const n = KINDS.map(() => 0); circles.length = 0;
      for (const q of cars) {
        const i = n[q.kind]++; if (i >= MAX + 10) continue;
        m.compose(at.set(q.x, q.y, q.z), turn.setFromEuler(euler.set(q.tilt, q.yaw, 0)), size.setScalar(q.grow));
        const l = looks[q.kind]; for (const o of l) o.setMatrixAt(i, m); l[0].setColorAt(i, tint.set(q.info.paint || PAINT[q.color]));
        if (!(q.ghost > 0) && q.grow === 1) { const r = q.info.wide / 2 + .1; for (const k of q.len > 7 ? [-1, 0, 1] : [-1, 1]) circles.push({ x: q.x + Math.sin(q.yaw) * k * (q.len / 2 - r), y: q.y, z: q.z + Math.cos(q.yaw) * k * (q.len / 2 - r), r, car: q }); }
      }
      looks.forEach((l, k) => { for (const o of l) { o.count = n[k]; o.visible = n[k] > 0; o.instanceMatrix.needsUpdate = true; } l[0].instanceColor.needsUpdate = true; });
    }

    // who: everybody and everything they have to look out for; eyes: where the players are; rate: 1 as usual, less for fewer
    function update(dt, lead, who, eyes, hour, rate) {
      honkIn -= dt;
      if (lead) {
        for (let i = cars.length - 1; i >= 0; i--) if (!cars[i].e) cars.splice(i, 1);        // told by a host who has left
        if (eyes.length) crowd(dt, eyes, hour, rate);
        sort(); for (const q of cars) drive(q, Math.min(dt, .05), who);
      } else for (const q of cars) {
        q.grow = Math.min(1, q.grow + dt * 2); if (!q.told2) continue;
        q.age += dt; const v = q.age < 1.2 ? q.v : 0, k = 1 - Math.exp(-dt * 7), a = q.told2; a[0] += Math.sin(a[2]) * v * dt; a[1] += Math.cos(a[2]) * v * dt;
        if (Math.hypot(a[0] - q.x, a[1] - q.z) > 12) { q.x = a[0]; q.z = a[1]; } else { q.x += Math.sin(q.yaw) * v * dt; q.z += Math.cos(q.yaw) * v * dt; q.x += (a[0] - q.x) * k; q.z += (a[1] - q.z) * k; }
        q.yaw += Math.atan2(Math.sin(a[2] - q.yaw), Math.cos(a[2] - q.yaw)) * k; level(q);
      }
      // whoever bumps into one hears about it
      for (const q of cars) if (!(q.shock > 0) && !(q.ghost > 0)) for (const o of who) if (o.player && Math.abs(o.v || 0) > 4 && Math.abs((o.y || 0) - q.y) < 3 && Math.hypot(o.x - q.x, o.z - q.z) < 6 && circles.some(c => c.car === q && [-1, 1].some(k => Math.hypot(o.x + Math.sin(o.yaw) * k * 1.6 - c.x, o.z + Math.cos(o.yaw) * k * 1.6 - c.z) < c.r + 1.75))) { q.shock = 1.6; honk(q); }
      if (!lead) for (const q of cars) q.shock = Math.max(0, q.shock - dt);
      show();
    }
    return {
      cars, circles, update, edges, nodes, samples,
      state: () => cars.map(q => [q.id, q.kind, q.color, Math.round(q.x * 20), Math.round(q.z * 20), Math.round(q.yaw * 200), Math.round(q.v * 20), q.ghost > 0 ? 1 : 0]),
      follow(all) {
        if (!Array.isArray(all) || all.length > MAX + 10) return;
        const seen = new Set();
        for (const d of all) {
          if (!finite(d) || d.length !== 8 || !KINDS[d[1]] || !(d[2] >= 0 && d[2] < PAINT.length) || Math.abs(d[3]) > 4e4 || Math.abs(d[4]) > 4e4 || Math.abs(d[5]) > 2000 || d[6] < 0 || d[6] > 800) continue;
          const told = [d[3] / 20, d[4] / 20, d[5] / 200]; seen.add(d[0]);
          let q = cars.find(o => o.id === d[0] && !o.e);
          if (!q) { q = { id: d[0], x: told[0], z: told[1], y: 0, yaw: told[2], tilt: 0, grow: .05, shock: 0, traffic: true, wide: KINDS[d[1]].wide / 2 + 1.1 }; cars.push(q); }
          Object.assign(q, { kind: d[1], color: d[2], info: KINDS[d[1]], len: KINDS[d[1]].len, v: d[6] / 20, ghost: d[7], told2: told, age: 0 });
        }
        for (let i = cars.length - 1; i >= 0; i--) if (!seen.has(cars[i].id) || cars[i].e) cars.splice(i, 1);
      },
    };
  }
  return { make, KINDS };
})();
