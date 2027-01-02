// What runs on the lines of network.js: the platforms of the old railway, the buses, trolleys and coaches along the roads, and
// the metros, whose stations are also passages from one side of a street to the other. Positions are "rug pixels" unless they
// are called x and z.
const TRANSIT = (() => {
  const wx = px => MAP.wx(px), wz = py => MAP.wz(py), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const { METROS, LINES, name } = NETWORK;
  const DEEP = -60, HALL = { x0: -2.4, x1: 10, z: 18, h: 6.6 };

  // Something that runs round a loop and halts at given places. s: how far along it is, next: the stop it is making for,
  // hold: seconds it still stands there.
  function advance(o, dt, loop, blocked) {
    const { long, stops, top, pull, dwell } = loop;
    if (o.hold > 0) { o.v = 0; o.hold -= dt; if (o.hold <= 0) { o.hold = 0; o.next = (o.next + 1) % stops.length; } return; }
    let gap = ((stops[o.next] - o.s) % long + long) % long; if (gap > long - 1) gap = 0;
    if (gap < .12) { o.s = stops[o.next]; o.v = 0; o.hold = dwell; return; }
    const want = blocked ? 0 : Math.min(top(o.s), Math.sqrt(2 * pull * .8 * gap) + .25);
    o.v += clamp(want - o.v, -pull * 3 * dt, pull * dt); o.v = Math.max(0, o.v); o.s = (o.s + Math.min(gap, o.v * dt)) % long;
  }
  // one round with nothing in the way: how far along it is at every tenth of a second, and which stop it stands at
  function timetable(loop) {
    const o = { s: loop.stops[0], v: 0, next: 0, hold: loop.dwell }, at = [], stand = [];
    for (let i = 0; i < 9000; i++) { at.push(o.s); stand.push(o.hold > 0 ? o.next : -1); const was = o.next; advance(o, .1, loop, false); if (o.next === 0 && was !== 0) loop.last = true; if (loop.last && o.hold > 0 && o.next === 0) break; }
    // when it comes in at every stop, and when it is at any place in between
    const comes = loop.stops.map((_, n) => stand.indexOf(n) / 10), period = at.length / 10;
    const when = s => { let a = 0, b = at.length - 1; const go = v => ((v - loop.stops[0]) % loop.long + loop.long) % loop.long, w = go(s); while (a < b) { const m = (a + b) >> 1; if (go(at[m]) < w) a = m + 1; else b = m; } return a / 10; };
    return { at, stand, comes, period, when, eta(o, stop) {
      if (o.hold > 0 && o.next === stop) return 0;
      const here = o.hold > 0 ? comes[o.next] + loop.dwell - o.hold : when(o.s);
      return ((comes[stop] - here) % period + period) % period;
    } };
  }

  const canvasOf = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t }); };
  const label = (text, back, ink, w = 256, h = 64, size = 40) => canvasOf(w, h, g => { g.fillStyle = back; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${size}px system-ui, sans-serif`; g.fillText(text, w / 2, h / 2 + 2, w - 16); });

  function make(g) {
    const trackLength = RAILWAY.long, { scene, ground, surface, onRoad, inSea, solids, crossings, CAR } = g;
    const mats = new Map(), mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rod = (r, h) => new THREE.CylinderGeometry(r, r, h, 10);
    const put = (o, geo, m, x, y, z, shade = true) => { const k = new THREE.Mesh(geo, typeof m === 'number' ? mat(m) : m); k.position.set(x, y, z); k.castShadow = shade; o.add(k); return k; };
    const posts = [], lights = new Map(), lit = c => lights.get(c) || lights.set(c, new THREE.MeshBasicMaterial({ color: c })).get(c);
    // what stands near a spot, found quickly: squares of ten units
    const squares = new Map(), square = (x, z) => Math.floor(x / 10) + ':' + Math.floor(z / 10);
    for (const o of solids) { const hx = (o.r ?? o.hx) + 3, hz = (o.r ?? o.hz) + 3; for (let i = Math.floor((o.x - hx) / 10); i <= Math.floor((o.x + hx) / 10); i++) for (let k = Math.floor((o.z - hz) / 10); k <= Math.floor((o.z + hz) / 10); k++) { const key = i + ':' + k; (squares.get(key) || squares.set(key, []).get(key)).push(o); } }
    const standing = (x, z) => squares.get(square(x, z)) || [];

    // ---------- the train's platforms ----------
    // on the ground, or beside the raised track, where a lift stands behind them
    const towers = [];
    const halts = RAILWAY.halts.map(h => {
      const p = RAILWAY.at(h.d), a = RAILWAY.at(h.d - 6), b = RAILWAY.at(h.d + 6), l = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / l, dz = (b.z - a.z) / l, high = RAILWAY.raised(h), y = high ? RAILWAY.high(h.d) : 0;
      const ox = dz * h.side, oz = -dx * h.side, o = new THREE.Group(); o.position.set(p.x + ox * 3.8, y, p.z + oz * 3.8); o.rotation.y = Math.atan2(-ox, -oz) ; scene.add(o);   // its own +z faces the rails
      put(o, box(24, .12, 3.6), 0xc9ccd6, 0, .06, 0, false); put(o, box(24, .13, .3), 0xffcf33, 0, .07, 1.55, false);
      put(o, box(12, .2, 2.6), 0xb8402f, 0, 3.4, -.5); put(o, box(12.2, .12, 2.8), 0xf4efe4, 0, 3.25, -.5);
      const post = (x, z) => { if (!high) posts.push(o.localToWorld(new THREE.Vector3(x, 0, z))); };
      for (const x of [-5, 0, 5]) { put(o, rod(.13, 3.2), 0x4a4d5a, x, 1.6, -1.4); post(x, -1.4); }
      for (const x of [-2.5, 2.5]) { put(o, box(2.2, .14, .6), 0x9a6a3c, x, .62, -1.1); for (const e of [-.9, .9]) put(o, box(.12, .5, .5), 0x4a4d5a, x + e, .3, -1.1); }
      const sign = label(name(h.key), '#14233a', '#ffffff', 384, 64);
      for (const x of [-9, 9]) { put(o, rod(.1, 2.6), 0x4a4d5a, x, 1.3, -1.2); post(x, -1.2); put(o, box(4.2, .7, .1), [mat(0x14233a), mat(0x14233a), mat(0x14233a), mat(0x14233a), sign, sign], x, 2.4, -1.1); }
      const halt = { ...h, n: 0, high, y, x: o.position.x, z: o.position.z, dx, dz, ox, oz, px: MAP.W / 2 + o.position.x * 10, py: MAP.H / 2 + o.position.z * 10 };
      if (high) {
        // the slab it lies on with its railing, the lift, and the ring on the street that shows the way in
        const street = k => ({ x: halt.x + ox * k, z: halt.z + oz * k }), at = street(3.5), low = ground(at.x, at.z) - y, glass = new THREE.MeshLambertMaterial({ color: 0xa9d8ea, transparent: true, opacity: .55 });
        put(o, box(24, .8, 3.9), 0x9a958a, 0, -.4, -.15); for (const s of [-1, 1]) { put(o, box(10.2, .12, .12), 0xf4f6fa, s * 6.9, 1, -1.8); for (let x = 2; x < 12.1; x += 2) put(o, box(.1, 1, .1), 0xf4f6fa, s * x, .5, -1.8); put(o, box(.12, .12, 3.4), 0xf4f6fa, s * 11.95, 1, -.1); put(o, box(1.2, -low - .8, 1.2), 0x9a958a, s * 8, (low - .8) / 2, -.9); posts.push(o.localToWorld(new THREE.Vector3(s * 8, -y, -.9))); }
        put(o, box(3, 4.6 - low, 3), glass, 0, (4.6 + low) / 2, -3.5, false); for (const a of [-1.5, 1.5]) for (const b of [-5, -2]) put(o, box(.24, 4.6 - low, .24), 0xf4f6fa, a, (4.6 + low) / 2, b); put(o, box(3.5, .35, 3.5), 0xb8402f, 0, 4.7, -3.5); put(o, box(4.6, .14, 4.6), 0xc9ccd6, 0, low + .07, -3.5, false);
        const tall = label('🚂', '#14233a', '#ffffff', 128, 128, 88), side = mat(0x14233a); for (const t of [Math.PI / 4, -Math.PI / 4]) put(o, box(3, 3, .2), [side, side, side, side, tall, tall], 0, 6.6, -3.5, false).rotation.y = t;
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.2, 28), new THREE.MeshBasicMaterial({ color: 0xffcf33, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(0, low + .17, -7.1); o.add(ring);
        halt.door = at; halt.street = street(7.1); towers.push({ x: at.x, z: at.z, r: 1.9 });
      }
      return halt;
    });
    halts.forEach((h, i) => { h.n = i; });
    const onPlatform = o => halts.findIndex(h => { const x = o.x - h.x, z = o.z - h.z; return Math.abs((o.y || 0) - h.y) < 2 && Math.abs(x * h.dx + z * h.dz) < 13 && Math.abs(x * h.ox + z * h.oz) < 2.6; });
    // the raised platform somebody is on; they stay on it, for it is a long way down
    const aloft = (x, z, y) => y > 3 && halts.find(h => h.high && Math.abs(y - h.y) < 4 && Math.abs((x - h.x) * h.dx + (z - h.z) * h.dz) < 14 && Math.abs((x - h.x) * h.ox + (z - h.z) * h.oz) < 5) || null;
    const spotOn = (h, a, b) => ({ x: h.x + h.dx * a + h.ox * b, y: h.y, z: h.z + h.dz * a + h.oz * b });

    // ---------- the bus lines ----------
    const lines = LINES.map((line, n) => {
      let p = [];
      line.way.forEach((a, i) => p.push(...NAV.route(...a, ...line.way[(i + 1) % line.way.length])));
      const even = (pts, step) => {   // the same loop with a point every so often
        pts = pts.filter((q, i) => { const w = pts[(i + pts.length - 1) % pts.length]; return Math.hypot(q[0] - w[0], q[1] - w[1]) > .5; });
        const far = [0]; for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; far.push(far[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
        const all = far[pts.length], count = Math.round(all / step), out = []; let k = 0;
        for (let i = 0; i < count; i++) { const d = i * all / count; while (far[k + 1] < d) k++; const a = pts[k], b = pts[(k + 1) % pts.length], t = (d - far[k]) / (far[k + 1] - far[k]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
        return out;
      };
      const soft = (pts, r) => pts.map((_, i) => { let x = 0, y = 0; for (let k = -r; k <= r; k++) { const q = pts[(i + k + pts.length * 2) % pts.length]; x += q[0]; y += q[1]; } return [x / (2 * r + 1), y / (2 * r + 1)]; });
      p = soft(soft(even(p, 10), 3), 3);
      // on the right hand side of the road, in the outer lane
      const raw = p.map(([x, y]) => ROADS.outer(x, y)), lanes = raw.map((_, i) => { let s = 0; for (let k = -6; k <= 6; k++) s += raw[(i + k + raw.length) % raw.length]; return s / 13; });
      p = even(soft(p.map((q, i) => { const a = p[(i + p.length - 2) % p.length], b = p[(i + 2) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const o = lanes[i]; return [q[0] - (b[1] - a[1]) / l * o, q[1] + (b[0] - a[0]) / l * o]; }), 3), 10);
      const pts = p.map(([x, y]) => [wx(x), wz(y)]), N = pts.length;
      let long = 0; for (let i = 0; i < N; i++) long += Math.hypot(pts[(i + 1) % N][0] - pts[i][0], pts[(i + 1) % N][1] - pts[i][1]);
      const at = s => { const f = ((s / long) % 1 + 1) % 1 * N, i = Math.floor(f) % N, t = f - Math.floor(f), a = pts[i], b = pts[(i + 1) % N]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
      const facing = s => { const a = at(s - 1.6), b = at(s + 1.6); return Math.atan2(b[0] - a[0], b[1] - a[1]); };
      // slower through bends, and in good time
      const bend = pts.map((_, i) => { const s = i / N * long, d = facing(s + 2.5) - facing(s - 2.5); return clamp(Math.sqrt(9 * 5 / Math.max(.03, Math.abs(Math.atan2(Math.sin(d), Math.cos(d))))), 5, line.fast); });
      for (let r = 0; r < 2; r++) for (let i = N - 1; i >= 0; i--) bend[i] = Math.min(bend[i], Math.sqrt(bend[(i + 1) % N] ** 2 + 2 * 6 * long / N));
      const top = s => bend[Math.floor(((s / long) % 1 + 1) % 1 * N) % N];
      // how high the road is, over the bridges too
      const high = new Float32Array(N); { let y = ground(...pts[0]); for (let r = 0; r < 2; r++) for (let i = 0; i < N; i++) high[i] = y = surface(pts[i][0], pts[i][1], y); }
      const rise = s => { const f = ((s / long) % 1 + 1) % 1 * N, i = Math.floor(f) % N; return high[i] + (high[(i + 1) % N] - high[i]) * (f - Math.floor(f)); };
      // the stops: the free place beside the road that is nearest to the one wanted
      const free = (x, z) => [[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]].every(([a, b]) => !onRoad(x + a, z + b) && !inSea(x + a, z + b)) && !standing(x, z).some(o => o.r !== undefined ? Math.hypot(o.x - x, o.z - z) < o.r + 1.6 : Math.abs(o.x - x) < o.hx + 1.6 && Math.abs(o.z - z) < o.hz + 1.6) && !crossings.list.some(c => Math.hypot(c.x - x, c.z - z) < 24);
      const stops = []; let from = 0;
      for (const [px, py, key] of line.stops) {
        let near = from, least = Infinity;
        for (let s = from; s < long - 5; s += 1) { const q = at(s), d = Math.hypot(q[0] - wx(px), q[1] - wz(py)); if (d < least - .5) { least = d; near = s; } }
        let found = null;
        for (let k = 0; k < 120 && !found; k++) for (const s of k ? [near + k, near - k] : [near]) {
          if (found || s < from || s > long - 5) continue;
          const [x, z] = at(s), yaw = facing(s), turn = facing(s + 6) - facing(s - 6); if (Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) > .3) continue;
          for (let out = 2.6; out < 8 && !found; out += .3) { const a = x - Math.cos(yaw) * out, b = z + Math.sin(yaw) * out; if (free(a, b) && Math.abs(ground(a, b) - ground(x, z)) < 1.2) found = { s, x: a, z: b, yaw, key, line: n, out }; }
        }
        if (!found) continue;
        found.n = stops.length; from = found.s + 25; stops.push(found);
      }
      const loop = { long, stops: stops.map(q => q.s), top, pull: 7, dwell: 6 };
      const css = '#' + line.color.toString(16).padStart(6, '0'), plate = label(line.tag, css, '#fff', 64, 64, 48);
      for (const q of stops) {
        const o = new THREE.Group(); o.position.set(q.x, ground(q.x, q.z), q.z); o.rotation.y = q.yaw + Math.PI / 2; scene.add(o);   // +z looks at the road
        put(o, rod(.09, 3), 0xe9e9ee, 1.2, 1.5, 0); put(o, box(.9, .9, .1), [mat(line.color), mat(line.color), mat(line.color), mat(line.color), plate, plate], 1.2, 2.9, .02);
        put(o, box(2.6, .1, 1.2), line.color, -.4, 2.3, -.5); put(o, box(2.6, 1.5, .08), 0xb9dcea, -.4, 1.4, -1); put(o, box(1.8, .12, .5), 0x9a6a3c, -.4, .55, -.7);
        for (const x of [-1.6, .8]) put(o, rod(.06, 2.3), 0x4a4d5a, x, 1.15, -1); for (const x of [-1.1, .3]) put(o, box(.1, .5, .4), 0x4a4d5a, x, .28, -.7);
        posts.push(o.localToWorld(new THREE.Vector3(1.2, 0, 0)), o.localToWorld(new THREE.Vector3(-.4, 0, -.9)), o.localToWorld(new THREE.Vector3(-1.4, 0, -.9)));
      }
      const table = timetable(loop);
      // where the railway is in the way
      const bars = crossings.list.map(c => { let best = 0, d = 99; for (let s = 0; s < long; s += .5) { const q = at(s), e = Math.hypot(q[0] - c.x, q[1] - c.z); if (e < d) { d = e; best = s; } } return { c, d, s: best }; });
      const spots = new Map(); for (let s = 0; s < long; s += .5) { const key = square(...at(s)); (spots.get(key) || spots.set(key, []).get(key)).push(s); }
      const passing = (x, z) => { const out = []; for (const i of [-10, 0, 10]) for (const k of [-10, 0, 10]) out.push(...(spots.get(square(x + i, z + k)) || [])); return out.sort((a, b) => a - b); };
      const gates = []; for (const { c } of bars) { let last = -99; for (let s = 0; s < long; s += 1) { const q = at(s); if (Math.hypot(q[0] - c.x, q[1] - c.z) < c.half + .5 && s - last > 40) { let e = s, d = 99; for (let k = 0; k < 20; k += .5) { const w = at(s + k), r = Math.hypot(w[0] - c.x, w[1] - c.z); if (r < d) { d = r; e = s + k; } } gates.push({ c, s: e, back: 4.6 / c.skew + 7 }); last = s; } } }
      // the traffic lights on the way: the stop line in front of each
      for (const n of ROADS.network().nodes) if (n.rule === 'lights') for (const { e: road, dir, axis } of n.arms) {
        const [px, py, ux, uy] = ROADS.lane(road, -dir, 0, road.long - road.stop[dir > 0 ? 0 : 1]), x = wx(px), z = wz(py); let best = 3.5, where = -1, last = -99;
        const keepIt = () => { if (where >= 0) gates.push({ c: { get shut() { return ROADS.light(n, axis, clock) !== 2; } }, s: where, back: 5.2 }); where = -1; best = 3.5; };
        for (const s of passing(x, z)) { if (s - last > 5) keepIt(); const q = at(s), d = Math.hypot(q[0] - x, q[1] - z); if (d > 3.5) { if (s - last > 5) keepIt(); continue; } last = s; const r = at(s + 1), l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; if (d < best && ((r[0] - q[0]) * ux + (r[1] - q[1]) * uy) / l > .8) { best = d; where = s; } }
        keepIt();
      }
      return { ...line, n, css, pts, long, at, rise, facing, stops, loop, table, gates };
    });
    const plates = [];
    // wheels at the corners, as the cars have them
    const rolling = (o, zs) => { const wheels = []; for (const x of [-1.95, 1.95]) for (const z of zs) { const w = put(o, new THREE.CylinderGeometry(1.05, 1.05, .6, 14), 0x17171b, x, 1.05, z); w.geometry.rotateZ(Math.PI / 2); put(w, box(.66, .9, .3), 0xc9ced6, 0, 0, 0); wheels.push(w); } o.userData.wheels = wheels; o.userData.front = []; return o; };
    // an open trolley with a roof, for the beach
    function trolley(color) {
      const o = new THREE.Group(); put(o, box(4, .9, 9.6), color, 0, 1.5, 0); put(o, box(4.1, .25, 9.7), 0xf6f2ea, 0, 1.95, 0);
      for (const z of [-3.4, -1.7, 0, 1.7]) { put(o, box(3.5, .25, .9), 0x9a6a3c, 0, 2.6, z); put(o, box(3.5, .9, .2), 0x9a6a3c, 0, 3, z - .45); }
      put(o, box(3.8, 1.3, .2), 0xf6f2ea, 0, 2.6, 4.7); put(o, box(3.4, 1.1, .1), lit(0x9cc9dc), 0, 3.9, 4.72); for (const x of [-1.85, 1.85]) for (const z of [-4.6, -2.5, -.8, .9, 2.6, 4.65]) put(o, rod(.09, 2.9), 0xf6f2ea, x, 3.4, z);
      put(o, box(4.3, .3, 10), color, 0, 4.95, 0); put(o, box(2.6, .45, 7.6), 0xf6f2ea, 0, 5.25, -.2); for (const x of [-1.3, 1.3]) put(o, box(.5, .35, .1), lit(0xfff3c4), x, 1.6, 4.86);
      return rolling(o, [-3, 3]);
    }
    // a long distance coach, higher and longer than a bus
    function coach(color) {
      const o = new THREE.Group(); put(o, box(4.2, 3.9, 11.4), 0xeef1f5, 0, 2.85, 0); put(o, box(4.26, .9, 11.46), color, 0, 1.7, 0); put(o, box(4.26, .3, 11.46), 0xffcf33, 0, 2.35, 0); put(o, box(4.28, 1.25, 9.8), 0x22304a, 0, 3.55, -.5);
      put(o, box(3.9, 1.9, .2), 0x22304a, 0, 3.3, 5.66); put(o, box(3.6, .35, 6), 0xd5dae2, 0, 4.95, -1.5); for (const x of [-1.5, 1.5]) { put(o, box(.7, .4, .1), lit(0xfff3c4), x, 1.5, 5.78); put(o, box(.5, .5, .1), lit(0xe0362c), x, 1.6, -5.76); }
      return rolling(o, [-3.6, 3.7]);
    }
    const buses = lines.flatMap(line => Array.from({ length: line.count }, (_, i) => {
      const mesh = line.look === 'trolley' ? trolley(line.color) : line.look === 'coach' ? coach(line.color) : CARS.make({ kind: 'bus', body: line.color, trim: 0xf6f2ea }); mesh.scale.setScalar(line.look === 'coach' ? .8 : .72); scene.add(mesh);
      const plate = plates[line.n] ||= label(line.tag, line.css, '#ffffff', 128, 48, 38); put(mesh, box(2.6, .9, .1), plate, 0, 5.5, 4.66); put(mesh, box(2.6, .9, .1), plate, 0, 5.1, -4.85);
      const k = Math.floor(i * line.table.at.length / line.count), n = line.table.stand[k], s = line.table.at[k];
      let next = n; if (n < 0) next = line.loop.stops.reduce((b, v, j) => { const d = v => ((v - s) % line.long + line.long) % line.long; return d(v) < d(line.loop.stops[b]) ? j : b; }, 0);
      return { kind: 'bus', line, mesh, info: { speed: line.fast, name: line.icon + ' ' + line.tag }, s, v: 0, next, hold: n < 0 ? 0 : line.loop.dwell, x: 0, y: 0, z: 0, yaw: 0, steer: 0, side: 0, swerve: 0, stuck: 0, ghost: 0, get waiting() { return this.hold > 0; } };
    }));

    // ---------- the metros ----------
    const under = new THREE.Group(); under.visible = false; scene.add(under);
    const night = new THREE.Mesh(new THREE.SphereGeometry(56, 24, 16), new THREE.MeshBasicMaterial({ color: 0x0b0d14, side: THREE.BackSide })); under.add(night);
    const TILES = [0x8fd3ff, 0x6fc3b0, 0xf2b84c, 0xb79ae0, 0xf28a7a, 0xcfe6f5, 0x9ad07a, 0xf0785a];
    function subwayCars(color, own) {
      const o = new THREE.Group();
      for (const z of [-8, 0, 8]) {
        put(o, box(2.9, 2.6, 7.6), 0xf0f2f6, 0, 1.5, z, false); put(o, box(2.96, .5, 7.62), color, 0, .75, z, false); put(o, box(2.6, .3, 7.2), 0x9aa0b0, 0, 2.95, z, false); put(o, box(2.2, .7, 6.8), 0x23252e, 0, -.2, z, false);
        for (const k of [-2.4, 0, 2.4]) put(o, box(2.98, .9, 1.3), lit(0xfff3c4), 0, 2, z + k, false);
      }
      put(o, box(2.4, 1.1, .1), lit(0x1c2a40), 0, 2, 11.82, false); for (const x of [-.9, .9]) { put(o, box(.5, .3, .1), lit(0xffffff), x, .7, 11.84, false); put(o, box(.5, .3, .1), lit(0xff3b2a), x, .7, -11.84, false); }
      own.add(o); return o;
    }
    const metros = METROS.map((line, number) => {
      const mids = line.stations.map(q => new THREE.Vector3((wx(q.in[0][0]) + wx(q.in[1][0])) / 2, DEEP, (wz(q.in[0][1]) + wz(q.in[1][1])) / 2)), M = mids.length;
      const dirs = mids.map((_, i) => mids[(i + 1) % M].clone().sub(mids[(i + M - 1) % M]).normalize());
      // straight through every station, and one wide bend from each to the next
      const tube = new THREE.CurvePath(), beside = (i, k) => mids[i].clone().addScaledVector(dirs[i], k);
      mids.forEach((_, i) => {
        const n = (i + 1) % M, a = beside(i, 24), b = beside(n, -24), far = a.distanceTo(b) * .4;
        tube.add(new THREE.LineCurve3(beside(i, -24), a)); tube.add(new THREE.CubicBezierCurve3(a, beside(i, 24 + far), beside(n, -24 - far), b));
      });
      tube.curves.forEach(c => { c.arcLengthDivisions = 400; }); tube.arcLengthDivisions = 2400;
      const deepLong = tube.getLength(), reach = tube.getCurveLengths(), metroLoop = { long: deepLong, stops: mids.map((_, i) => (i ? reach[i * 2 - 1] : 0) + 24), top: () => 62, pull: 14, dwell: 9 }, metroTable = timetable(metroLoop);
      const inTube = (s, out) => tube.getPointAt((((s / deepLong) % 1) + 1) % 1, out);
      const own = new THREE.Group(); under.add(own);
      // the tunnel, left out where the stations are; every face looks inwards, so that a camera outside sees in
      {
        const pos = [], idx = [], light = [], up = new THREE.Vector3(), t = new THREE.Vector3(), c = new THREE.Vector3(), W = 2.5, H = 5.6, ring = [[-W, -1], [W, -1], [W, H], [-W, H]], count = Math.round(deepLong / 4);
        const hall = s => metroLoop.stops.some(v => Math.abs(((s - v) % deepLong + deepLong * 1.5) % deepLong - deepLong / 2) < HALL.z);
        for (let i = 0; i <= count; i++) { const s = i / count * deepLong; inTube(s, c); tube.getTangentAt(i / count % 1, t); for (const [a, h] of ring) pos.push(c.x + -t.z * a, DEEP + h, c.z + t.x * a); if (i % 3 === 0 && !hall(s)) light.push([c.x, c.z, Math.atan2(t.x, t.z)]); }
        for (let i = 0; i < count; i++) if (!hall((i + .5) / count * deepLong)) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; idx.push(a, b, a + 4, b, b + 4, a + 4); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
        own.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x6a7288, flatShading: true })));
        const lamps = new THREE.InstancedMesh(box(.5, .12, 3), lit(0xfff1c0), light.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(); up.set(0, 1, 0);
        light.forEach(([x, z, yaw], i) => { q.setFromAxisAngle(up, yaw); lamps.setMatrixAt(i, m.compose(new THREE.Vector3(x, DEEP + H - .15, z), q, new THREE.Vector3(1, 1, 1))); }); own.add(lamps);
        const sleepers = new THREE.InstancedMesh(box(2, .12, .5), lit(0x3b3f4c), Math.round(deepLong / 2.5)); for (let i = 0; i < sleepers.count; i++) { const u = i / sleepers.count; tube.getPointAt(u, c); tube.getTangentAt(u, t); q.setFromAxisAngle(up, Math.atan2(t.x, t.z)); sleepers.setMatrixAt(i, m.compose(new THREE.Vector3(c.x, DEEP - .9, c.z), q, new THREE.Vector3(1, 1, 1))); } own.add(sleepers);
        lamps.frustumCulled = sleepers.frustumCulled = false;
      }
      const halls = line.stations.map((q, i) => {
        const o = new THREE.Group(), c = mids[i], u = dirs[i], { x0, x1, z, h } = HALL; o.position.copy(c); o.rotation.y = Math.atan2(u.x, u.z) + Math.PI; own.add(o);
        // seen from inside: +x is the platform, the train runs towards -z
        const W = x1 - x0, inside = (w, hh, d, m, x, y, zz) => { const k = put(o, box(w, hh, d), m, x, y, zz, false); return k; };
        const room = new THREE.Mesh(box(W, h + 1, z * 2), [TILES[(i + number * 3) % 8], TILES[(i + number * 3) % 8], 0xe8eaf0, 0x4a4d5a, 0xd9dce6, 0xd9dce6].map(k => new THREE.MeshLambertMaterial({ color: k, side: THREE.BackSide }))); room.position.set((x0 + x1) / 2, (h - 1) / 2, 0); o.add(room);
        inside(x1 - 1.9, 1, z * 2, 0xc3c7d2, (x1 + 1.9) / 2, -.5, 0); inside(.35, .06, z * 2, lit(0xffcf33), 2.1, .02, 0);
        for (const e of [-1, 1]) { const door = (w, hh, m, y, off) => { const k = put(o, new THREE.PlaneGeometry(w, hh), m, 0, y, e * (z - off), false); if (e > 0) k.rotation.y = Math.PI; }; door(4.4, 5.4, lit(0x14161f), 1.7, .04); door(5, .3, mat(0x8a8f9f), 4.5, .07); }
        for (const zz of [-9, -3, 3, 9]) { inside(.5, h, .5, 0xf6f4ee, 5.6, h / 2, zz); inside(.56, .5, .56, TILES[(i + number * 3) % 8], 5.6, 2.2, zz); }
        for (const zz of [-12, -4, 4, 12]) { inside(.3, .1, 4, lit(0xffffff), 4, h - .1, zz); }
        for (const zz of [-6, 0, 6]) { inside(.7, .14, 2.4, 0x9a6a3c, 9.2, .65, zz); inside(.5, .6, 1.8, 0x4a4d5a, 9.2, .3, zz); }
        const sign = label(name(q.key), '#14233a', '#ffffff', 512, 80, 52);
        for (const zz of [-10, 0, 10]) { const s = put(o, new THREE.PlaneGeometry(6, .95), sign, x0 + .06, 3.4, zz, false); s.rotation.y = Math.PI / 2; const w = put(o, new THREE.PlaneGeometry(6, .95), sign, x1 - .06, 3.4, zz, false); w.rotation.y = -Math.PI / 2; }
        // stairs at both ends, up to either side of the street
        for (const [n, e] of [[0, -1], [1, 1]]) {
          for (let k = 0; k < 8; k++) inside(3.4, .45 * (k + 1), .6, k % 2 ? 0xb4b8c4 : 0xa4a8b6, 7.4, .225 * (k + 1), e * (z - 4.8 + k * .6));
          const exit = put(o, new THREE.PlaneGeometry(2.6, .8), label('⬆ ' + 'AB'[n], '#1c8a4a', '#ffffff', 208, 64, 44), 7.4, 5.4, e * (z - .12), false); exit.rotation.y = e > 0 ? Math.PI : 0;
        }
        return { ...q, n: i, metro: number, line, o, c, ux: -u.x, uz: -u.z, rx: -u.z, rz: u.x };   // u: along +z of the hall; r: across, towards the platform
      });
      const subs = Array.from({ length: line.trains }, (_, i) => ({ kind: 'sub', line, metro: number, mesh: subwayCars(line.color, own), info: { speed: 62 }, late: i * metroTable.period / line.trains, x: 0, y: DEEP, z: 0, yaw: 0, v: 0, steer: 0, s: 0, stop: -1, get waiting() { return this.stop >= 0; } }));
      return { ...line, own, halls, subs, inTube, long: deepLong, loop: metroLoop, table: metroTable, css: '#' + line.color.toString(16).padStart(6, '0') };
    });
    const halls = metros.flatMap(m => m.halls), subs = metros.flatMap(m => m.subs);
    const here = (h, x, z) => { const p = h.o.position, a = h.o.rotation.y, dx = x - p.x, dz = z - p.z; return [dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)]; };
    const there = (h, a, b) => { const p = h.o.position, r = h.o.rotation.y; return [p.x + a * Math.cos(r) + b * Math.sin(r), p.z - a * Math.sin(r) + b * Math.cos(r)]; };
    const hallOf = o => halls.reduce((b, h) => Math.hypot(h.c.x - o.x, h.c.z - o.z) < Math.hypot(b.c.x - o.x, b.c.z - o.z) ? h : b);
    const below = o => !!o && (o.y || 0) < -30 && o.y > -1000;   // the Moon is further down still
    // keeps somebody on the platform, off the pillars and the benches
    function keep(o) {
      if (express.up(o)) return express.keep(o);
      const halt = aloft(o.x, o.z, o.y || 0); if (halt) { const x = o.x - halt.x, z = o.z - halt.z, a = x * halt.dx + z * halt.dz, b = x * halt.ox + z * halt.oz, c = clamp(a, -11.5, 11.5), d = clamp(b, -1.15, 1.35); if (a === c && b === d) return false; Object.assign(o, spotOn(halt, c, d), { y: o.y }); return true; }
      const h = hallOf(o); let [a, b] = here(h, o.x, o.z); const wasA = a, wasB = b;
      a = clamp(a, 2.3, HALL.x1 - .5); b = clamp(b, -HALL.z + .6, HALL.z - .6);
      if (a > 5.2 && Math.abs(b) > HALL.z - 5.4) { if (a < 5.7) a = 5.2; else b = Math.sign(b) * (HALL.z - 5.4); }
      for (const zz of [-9, -3, 3, 9]) { const dx = a - 5.6, dz = b - zz, d = Math.hypot(dx, dz); if (d < .85 && d) { a = 5.6 + dx / d * .85; b = zz + dz / d * .85; } }
      if (a > 8.4) for (const zz of [-6, 0, 6]) if (Math.abs(b - zz) < 1.6) a = 8.4;
      if (a === wasA && b === wasB) return false;
      [o.x, o.z] = there(h, a, b); return true;
    }
    // the ways in on the street
    const ways = halls.flatMap((h, i) => h.in.map(([px, py], n) => {
      const x = wx(px), z = wz(py), { color, slim } = h.line, css = '#' + color.toString(16).padStart(6, '0'), o = new THREE.Group(), e1 = slim ? .6 : 1; o.position.set(x, 0, z); o.scale.x = e1; scene.add(o);
      put(o, box(3.6, .06, 5), 0xc9ccd6, 0, .03, .3, false); put(o, box(2.6, .08, 3.6), lit(0x14161f), 0, .04, -.2, false);
      for (let k = 0; k < 5; k++) put(o, box(2.6, .02, .32), lit([0x8a8f9f, 0x6a6f7f, 0x4d5160, 0x343844, 0x22252f][k]), 0, .1, 1.4 - k * .62, false);
      for (const e of [-1, 1]) put(o, box(.25, 1.1, 4.2), color, e * 1.5, .55, -.2); put(o, box(3.25, 1.1, .25), color, 0, .55, -2.2);
      for (const e of [-1, 1]) for (const f of [-2.1, 1.7]) put(o, rod(.08, 2.9), 0xe9e9ee, e * 1.5, 1.45, f); put(o, box(3.6, .14, 4.4), color, 0, 2.95, -.2);
      const m = label('🚇 ' + 'AB'[n], css, '#ffffff', 160, 64, 44), side = mat(color); put(o, box(2.6, .9, .1), [side, side, side, side, m, m], 0, 3.45, 2);
      // a sign high enough to be found from down the street
      const tall = label('🚇', css, '#ffffff', 128, 128, 88); put(o, rod(.12, 8), 0xe9e9ee, 0, 4, -2.35); put(o, box(3, 3, .2), [side, side, side, side, tall, tall], 0, 9, -2.35); put(o, box(.2, 3, 3), [tall, tall, side, side, side, side], 0, 9, -2.35);
      return { x, z, hall: i, n, solids: [{ x: x - 1.5 * e1, z: z - .2, hx: .15, hz: 2.1 }, { x: x + 1.5 * e1, z: z - .2, hx: .15, hz: 2.1 }, { x, z: z - 2.2, hx: 1.6 * e1, hz: .15 }] };
    }));
    let clock = 0;
    const due = (q, stop) => q.stop === stop ? 0 : ((metros[q.metro].table.comes[stop] - clock - q.late) % metros[q.metro].table.period + metros[q.metro].table.period) % metros[q.metro].table.period;
    const spot = new THREE.Vector3(), turnTo = new THREE.Vector3();
    function runSubway(dt) {
      clock += dt;
      for (const q of subs) {
        const { table: metroTable, long: deepLong, inTube } = metros[q.metro];
        const n = metroTable.at.length, f = ((((clock + q.late) % metroTable.period) + metroTable.period) % metroTable.period) * 10, i = Math.floor(f) % n, a = metroTable.at[i], b = metroTable.at[(i + 1) % n];
        const gap = ((b - a) % deepLong + deepLong * 1.5) % deepLong - deepLong / 2; q.s = a + gap * (f - Math.floor(f)); q.v = gap * 10; q.stop = metroTable.stand[i];
        inTube(q.s, spot); inTube(q.s + 3, turnTo); Object.assign(q, { x: spot.x, z: spot.z, yaw: Math.atan2(turnTo.x - spot.x, turnTo.z - spot.z) });
        q.mesh.position.set(q.x, DEEP, q.z); q.mesh.rotation.y = q.yaw;
      }
    }

    // ---------- the buses on their way ----------
    const circles = [];
    let ready = false;
    function show(q) {
      const { line } = q, [x, z] = line.at(q.s), yaw = line.facing(q.s), out = q.side;
      q.x = x + Math.cos(yaw) * out; q.z = z - Math.sin(yaw) * out; q.yaw = yaw; q.y = line.rise(q.s);
      const f = [Math.sin(yaw), Math.cos(yaw)], a = line.rise(q.s + 2.4), b = line.rise(q.s - 2.4);
      q.mesh.position.set(q.x, (a + b) / 2, q.z); q.mesh.rotation.set(-Math.atan2(a - b, 4.8), yaw, 0, 'YXZ');
      for (const w of q.mesh.userData.wheels) w.rotation.x += q.v * .016 / .76;
      for (const e of [-2, 0, 2]) circles.push({ x: q.x + f[0] * e, y: q.y, z: q.z + f[1] * e, r: 1.5, of: q });
    }
    function blocked(q, who) {
      const far = 5.5 + q.v * q.v / 30 + 1.5, { line } = q;
      for (const e of line.gates) { const gap = ((e.s - e.back - q.s) % line.long + line.long) % line.long; if ((e.c.shut) && (gap < far - 4 || gap > line.long - 2)) return 'gate'; }
      if (q.ghost > 0) return '';
      for (let d = 4.6; d <= far; d += 1.6) {
        const [x, z] = line.at(q.s + d), yaw = line.facing(q.s + d), ax = x + Math.cos(yaw) * q.side, az = z - Math.sin(yaw) * q.side;
        for (const o of who) if (o !== q && Math.abs((o.y || 0) - q.y) < 4 && Math.hypot(o.x - ax, o.z - az) < (o.kind === 'bus' ? 2.7 : o.wide || 2.3)) return o.traffic ? 'queue' : o.kind === 'bus' ? 'bus' : 'other';
      }
      return '';
    }
    function runBuses(dt, lead, who) {
      circles.length = 0;
      const all = who.concat(buses), near = [];
      for (const q of buses) {
        if (lead) {
          const far = 12 + q.v * q.v / 30; near.length = 0; for (const o of all) if (Math.abs(o.x - q.x) < far && Math.abs(o.z - q.z) < far) near.push(o);
          const why = blocked(q, near); q.ghost = Math.max(0, q.ghost - dt); q.swerve = Math.max(0, q.swerve - dt);
          // it waits for whatever is in the way, then tries the other side of the road, and in the end carries on
          if (q.v < .3 && !q.hold && why && why !== 'gate') { q.stuck += why === 'queue' ? dt * .12 : dt; if (q.stuck > 2.5 && q.swerve <= 0 && q.stuck < 4) { q.swerve = 5; g.horn(q); } if (q.stuck > 7) { q.ghost = 4; q.stuck = 0; } } else if (!why) q.stuck = 0;
          const want = q.swerve > 0 ? 4.2 : 0; q.side += clamp(want - q.side, -2.6 * dt, 2.6 * dt);
          advance(q, dt, q.line.loop, !!why && !(q.swerve > 0 && q.side < 3.9 && why === 'other' && q.stuck > 2.5 && false));
        } else { q.s = (q.s + q.v * dt) % q.line.long; if (q.told) { const gap = ((q.told[0] - q.s) % q.line.long + q.line.long * 1.5) % q.line.long - q.line.long / 2; q.s = (q.s + (Math.abs(gap) > 15 ? gap : gap * (1 - Math.exp(-dt * 6))) + q.line.long) % q.line.long; q.told[0] += q.told[1] * dt; q.side += (q.told[4] - q.side) * (1 - Math.exp(-dt * 6)); q.hold = Math.max(0, q.hold - dt); } }
        show(q); q.mesh.visible = !ready || g.close(q);
      }
    }

    // ---------- the train between its platforms ----------
    const railLoop = { long: trackLength, stops: halts.map(h => h.d + g.half), top: RAILWAY.top, pull: RAILWAY.PULL, dwell: 8 }, railTable = timetable(railLoop);
    // evenly spread in time, not in length: where each of them starts
    const railStarts = Array.from({ length: RAILWAY.TRAINS }, (_, i) => railTable.at[Math.floor(i * railTable.at.length / RAILWAY.TRAINS)]);
    // A train on its own: from where it is and how fast it goes to where it is next. rail: its place in the timetable,
    // to be worked out anew after anything else has moved it; room: how many seconds ahead the next train is. One that has come
    // too close behind another stays a little longer at the platforms, so that they spread out again.
    function drive(dt, rail, s, v, room) {
      if (!rail.set || Math.abs(((s - rail.s) % trackLength + trackLength * 1.5) % trackLength - trackLength / 2) > 1) { rail.hold = 0; rail.next = railLoop.stops.reduce((b, q, i) => { const d = q => ((q - s - .5) % trackLength + trackLength) % trackLength; return d(q) < d(railLoop.stops[b]) ? i : b; }, 0); rail.set = true; }
      if (rail.hold <= 0) rail.more = 6; else if (rail.hold <= dt && room < railTable.period / RAILWAY.TRAINS * .85 && rail.more > 0) { rail.more -= dt; rail.hold += dt; }
      rail.s = s; rail.v = Math.max(0, v); advance(rail, dt, railLoop, false); return rail;
    }
    const trainAt = (s, v) => Math.abs(v) < .5 ? halts.findIndex((_, i) => Math.abs(((railLoop.stops[i] - s) % trackLength + trackLength * 1.5) % trackLength - trackLength / 2) < 1.5) : -1;
    const trainEta = (halt, s, v) => trainAt(s, v) === halt ? 0 : railTable.eta({ s, hold: 0, next: 0 }, halt);

    // ---------- people ----------
    // ---------- the express round the whole land ----------
    const express = EXPRESS.make({ scene, ground, timetable, name, label, pillars: g.pillars });
    const list = [...buses, ...subs, ...express.trains];
    const stopNear = o => { let best = null, d = 5; for (const l of lines) for (const q of l.stops) { const e = Math.hypot(o.x - q.x, o.z - q.z); if (e < d) { d = e; best = q; } } return best; };
    // what somebody on foot can get on to right here
    function ride(o) {
      if (express.up(o)) return express.ride(o);
      if (below(o)) { const h = hallOf(o); return metros[h.metro].subs.find(q => q.stop === h.n) || null; }
      return buses.find(q => q.hold > .3 && Math.abs(q.y - o.y) < 3 && (Math.hypot(q.x - o.x, q.z - o.z) < 5 || (stopNear(o) && stopNear(o) === q.line.stops[q.next]))) || null;
    }
    // where to stand after getting off
    function off(q) {
      if (q.kind === 'express') return express.off(q);
      if (q.kind === 'sub') { const h = metros[q.metro].halls[Math.max(0, q.stop)], [x, z] = there(h, 3.6, 0); return { x, y: DEEP, z, yaw: h.o.rotation.y + Math.PI / 2 }; }
      const e = q.line.stops[q.next], y = e.yaw, f = [Math.sin(y), Math.cos(y)]; return { x: e.x - f[0] * 2.3, y: ground(e.x, e.z), z: e.z - f[1] * 2.3, yaw: y };
    }
    const clockText = s => { s = Math.ceil(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    // the notice: what comes here next
    function notice(o, trains) {
      const t = I18N.t, say = (icon, place, s) => `${icon} ${place} · ${s > .5 ? clockText(s) : t('nowHere')}`;
      const high = express.up(o); if (high) return express.comes(high, clock).sort((a, b) => a.in - b.in).map(c => say('🚄', name(c.to), c.in)).join('   ');
      if (below(o)) { const h = hallOf(o), m = metros[h.metro]; return say('🚇', name(h.key) + ' ➜ ' + name(m.halls[(h.n + 1) % m.halls.length].key), Math.min(...m.subs.map(q => due(q, h.n)))); }
      const halt = onPlatform(o); if (halt >= 0) return say('🚂', name(halts[halt].key) + ' ➜ ' + name(halts[(halt + 1) % halts.length].key), Math.min(...trains.map(q => trainEta(halt, q.d, q.v))));
      const stop = stopNear(o); if (!stop) return '';
      const l = lines[stop.line]; return say(l.icon + ' ' + l.tag, name(stop.key) + ' ➜ ' + name(l.stops[(stop.n + 1) % l.stops.length].key), Math.min(...buses.filter(q => q.line === l).map(q => l.table.eta(q, stop.n))));
    }
    // the lift of a raised railway platform, from the street or from the platform
    const wayUp = o => { const h = aloft(o.x, o.z, o.y || 0); if (h) return Math.abs((o.x - h.x) * h.dx + (o.z - h.z) * h.dz) < 2.6 ? { halt: h, down: true } : null; const d = halts.find(h => h.high && Math.hypot(h.street.x - o.x, h.street.z - o.z) < 3.4 && Math.abs((o.y || 0) - ground(h.street.x, h.street.z)) < 3); return d ? { halt: d, down: false } : null; };
    // where a train stands by a platform, or nearly: to get off there
    const besideHalt = (s, v) => Math.abs(v) < 4 ? halts.findIndex((_, i) => Math.abs(((railLoop.stops[i] - s) % trackLength + trackLength * 1.5) % trackLength - trackLength / 2) < 8) : -1;
    const offTrain = (s, v) => { const h = halts[besideHalt(s, v)]; return h && h.high ? { ...spotOn(h, 1.5, .2), yaw: Math.atan2(h.dx, h.dz) } : null; };
    const way = o => {   // the stairs somebody stands at
      if (!below(o)) return express.way(o) || wayUp(o) || ways.find(w => Math.abs(o.x - w.x) < 1.9 && o.z - w.z > -2.2 && o.z - w.z < 4.4 && Math.abs(o.y) < 2) || null;
      const h = hallOf(o), b = here(h, o.x, o.z)[1]; return Math.abs(b) > 9.8 ? ways.find(w => w.hall === halls.indexOf(h) && w.n === (b > 0 ? 1 : 0)) : null;
    };
    function take(o, w) {
      if (w.express) return express.take(w);
      if (w.halt) return w.down ? { ...w.halt.street, y: ground(w.halt.street.x, w.halt.street.z), yaw: Math.atan2(w.halt.ox, w.halt.oz) } : { ...spotOn(w.halt, 0, .4), yaw: Math.atan2(w.halt.dx, w.halt.dz) };
      if (below(o)) return { x: w.x, y: 0, z: w.z + 3.4, yaw: 0 };
      const h = halls[w.hall], e = w.n ? 1 : -1, [x, z] = there(h, 7.4, e * (HALL.z - 6.4)); return { x, y: DEEP, z, yaw: h.o.rotation.y + (e > 0 ? Math.PI : 0) };
    }
    const placeOf = q => q.kind === 'express' ? express.placeOf(q) : name(q.kind === 'sub' ? metros[q.metro].halls[q.stop < 0 ? metroNext(q) : q.stop].key : q.line.stops[q.next].key);
    const metroNext = q => { const { loop, long } = metros[q.metro], d = v => ((v - q.s) % long + long) % long; return loop.stops.reduce((b, v, i) => d(v) < d(loop.stops[b]) ? i : b, 0); };

    // the camera down there
    function camera(q, k, eye, look, swing) {
      if (q.kind === 'sub') { const { inTube } = metros[q.metro]; inTube(q.s - 13, spot); inTube(q.s - 8, turnTo); const l = Math.hypot(turnTo.x - spot.x, turnTo.z - spot.z), a = (turnTo.x - spot.x) / l, b = (turnTo.z - spot.z) / l; eye.set(spot.x - a * 8, DEEP + 4.6, spot.z - b * 8); inTube(q.s + 2, turnTo); look.set(turnTo.x, DEEP + 1.4, turnTo.z); return; }
      const fx = Math.sin(q.yaw + swing), fz = Math.cos(q.yaw + swing);
      eye.lerp(spot.set(q.x - fx * 5.6, DEEP + 3.5, q.z - fz * 5.6), k); look.lerp(spot.set(q.x + fx * 3, DEEP + 1.4, q.z + fz * 3), k);
    }
    function update(dt, seen) {
      runSubway(dt); express.update(clock); const down = below(seen); under.visible = down;
      if (down) { night.position.set(seen.x, DEEP, seen.z); halls.forEach(h => { h.o.visible = Math.hypot(h.c.x - seen.x, h.c.z - seen.z) < 90; }); for (const q of subs) q.mesh.visible = Math.hypot(q.x - seen.x, q.z - seen.z) < 90; }
    }
    update(0, null); runBuses(0, true, []); ready = true;
    return {
      update, runBuses, circles, list, buses, subs, lines, halts, halls, ways, below: o => !!o && (o.y || 0) < -30, keep, DEEP, drive, release: rail => { rail.set = false; }, ride, off, notice, way, take, camera, placeOf, express, onPlatform, near: q => !ready || g.close(q), trainAt, trainEta, besideHalt, offTrain, railTable, railStarts, aloft, spotOn, towers, metros, due,
      haltName: i => name(halts[i].key),
      solids: [...express.solids, ...towers, ...posts.map(p => ({ x: p.x, z: p.z, r: .18, y: p.y > 2 ? p.y : undefined })), ...ways.flatMap(w => w.solids)],
      get clock() { return clock; }, state: () => buses.map(q => [+q.s.toFixed(2), +q.v.toFixed(2), q.next, +q.hold.toFixed(2), +q.side.toFixed(2)]),
      follow(time, all) {
        if (Number.isFinite(time)) { const gap = time - clock; clock += Math.abs(gap) > 1 ? gap : gap * .2; }
        if (Array.isArray(all) && all.length === buses.length) all.forEach((d, i) => { const q = buses[i]; if (!Array.isArray(d) || d.length !== 5 || !d.every(Number.isFinite) || d[0] < 0 || d[0] > q.line.long || d[1] < 0 || d[1] > 40 || !Number.isInteger(d[2]) || d[2] < 0 || d[2] >= q.line.stops.length || Math.abs(d[4]) > 6) return; q.told = d; q.v = d[1]; q.next = d[2]; q.hold = d[3]; });
      },
      places: [...halts.map(h => [h.px, h.py, '🚉']), ...METROS.flatMap(m => m.stations.map(q => [(q.in[0][0] + q.in[1][0]) / 2, (q.in[0][1] + q.in[1][1]) / 2, '🚇', true]))],
      metroWays: metros.map(m => ({ css: m.css, pts: Array.from({ length: Math.round(m.long / 12) }, (_, i) => { m.inTube(i * 12, spot); return [spot.x * 10 + MAP.W / 2, spot.z * 10 + MAP.H / 2]; }) })),
      busStops: lines.flatMap(l => l.stops.map(q => [q.x * 10 + MAP.W / 2, q.z * 10 + MAP.H / 2, l.css, l.tag, l.level])), busWays: lines.map(l => ({ css: l.css, level: l.level, pts: l.pts.map(([x, z]) => [x * 10 + MAP.W / 2, z * 10 + MAP.H / 2]) })),
    };
  }
  return { METROS, LINES, name, make };
})();
