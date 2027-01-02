// The Interstate Express: an elevated railway over the sea round the whole land, with a station in every city and region. Trains
// run both ways, each way on its own track, and where they are depends only on the clock of the public transport. One goes up to
// a platform, which lies between the two tracks, by the lift of its station. Positions are "rug pixels" unless they are called x and z.
const EXPRESS = (() => {
  const HIGH = 14, DECK = HIGH + 1, CARS = 4, CAR = 10.4, EACH = 4, TOP = 88, PULL = 13, DWELL = 9, HALF = 3.3, REACH = 21;
  // once round, clockwise from the west coast; `key`: a station stands here, `door`: its lift on the street
  const WAY = [
    [-3300,150], { key: 'westcoast', at: [-3300,-150], door: [-3060,-60] }, [-3300,-450], [-3250,-1400], [-3050,-3000], [-2700,-4400], [-1900,-5450],
    [-750,-5740], { key: 'snowyork', at: [-400,-5740], door: [-400,-5915] }, [-50,-5740], [1500,-5740], [3200,-5760], [4800,-5980], [6300,-6090], [7300,-6060],
    [7850,-6090], { key: 'pinepass', at: [8150,-6110], door: [8110,-6370] }, [8450,-6110], [9500,-5750], [10500,-4700], [11150,-3200], [11440,-2000],
    [11530,-1250], { key: 'race', at: [11560,-900], door: [11255,-900] }, [11600,-550], [11710,150], [11730,1100], [11450,2600], [11000,4300], [10500,5800], [9800,7000], [9100,7560],
    [8460,7715], { key: 'mesa', at: [8150,7720], door: [8060,7960] }, [7840,7720], [6800,7640], [5500,7200], [4300,6250], [3200,5500], [2000,5330],
    [620,5390], { key: 'coral', at: [300,5390], door: [300,5600] }, [-20,5390], [-1400,5370], [-2600,5150], [-3400,4500], [-3720,3500], [-3720,2400], [-3640,1500], [-3520,780],
  ];
  const STOPS = WAY.filter(q => q.key);

  // g: { scene, ground, timetable, name, label, lit, pillars(px, py): may one stand here? }
  function make(g) {
    const { scene, ground, timetable, name, label } = g, wx = MAP.wx, wz = MAP.wz, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const curve = new THREE.CatmullRomCurve3(WAY.map(q => q.key ? q.at : q).map(([x, y]) => new THREE.Vector3(wx(x), 0, wz(y))), true, 'centripetal'); curve.arcLengthDivisions = 4000;
    // the middle of the line at every unit of its length, and the way it goes there
    const long = curve.getLength(), N = Math.round(long), mid = new Float32Array(N * 2), dir = new Float32Array(N * 2), p = new THREE.Vector3();
    for (let i = 0; i < N; i++) { curve.getPointAt(i / N, p); mid[i * 2] = p.x; mid[i * 2 + 1] = p.z; }
    for (let i = 0; i < N; i++) { const a = (i + N - 2) % N, b = (i + 2) % N, x = mid[b * 2] - mid[a * 2], z = mid[b * 2 + 1] - mid[a * 2 + 1], l = Math.hypot(x, z); dir[i * 2] = x / l; dir[i * 2 + 1] = z / l; }
    const stops = STOPS.map(q => { let best = 0, least = Infinity; for (let i = 0; i < N; i++) { const d = Math.hypot(mid[i * 2] - wx(q.at[0]), mid[i * 2 + 1] - wz(q.at[1])); if (d < least) { least = d; best = i; } } return best * long / N; });
    // how far each track is from the middle: further apart round the platforms
    const apart = s => { let w = 2.5; for (const v of stops) { const d = Math.abs(((s - v) % long + long * 1.5) % long - long / 2); if (d < 75) w = Math.max(w, 2.5 + 2.9 * (1 - Math.max(0, (d - REACH - 3) / (72 - REACH)) ** 2 * (3 - 2 * Math.max(0, (d - REACH - 3) / (72 - REACH))))); } return w; };
    // a place at a distance along the line and beside it, to the right of the way it goes
    function at(s, off, o = {}) { const f = ((s / long) % 1 + 1) % 1 * N, i = Math.floor(f) % N, j = (i + 1) % N, t = f - Math.floor(f), x = dir[i * 2] + (dir[j * 2] - dir[i * 2]) * t, z = dir[i * 2 + 1] + (dir[j * 2 + 1] - dir[i * 2 + 1]) * t; o.x = mid[i * 2] + (mid[j * 2] - mid[i * 2]) * t - z * off; o.z = mid[i * 2 + 1] + (mid[j * 2 + 1] - mid[i * 2 + 1]) * t + x * off; o.yaw = Math.atan2(x, z); return o; }

    // it goes higher where it crosses the bridge to the carnival
    const hump = (() => { let best = 0, h = 0; for (let i = 0; i < N; i++) { const d = VIADUCT.deck(mid[i * 2], mid[i * 2 + 1]); if (d && d.h > h) { h = d.h; best = i; } } return { s: best * long / N, more: Math.max(0, h + 7 - HIGH) }; })();
    const high = s => { const d = Math.abs(((s - hump.s) % long + long * 1.5) % long - long / 2); return HIGH + (d < 130 ? hump.more * (1 + Math.cos(Math.PI * d / 130)) / 2 : 0); };

    // ---------- the track ----------
    const colour = c => new THREE.MeshLambertMaterial({ color: c }), mats = new Map(), mat = c => mats.get(c) || mats.set(c, colour(c)).get(c), box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const put = (parent, geo, c, x, y, z, shadow = true) => { const m = new THREE.Mesh(geo, c.isMaterial || Array.isArray(c) ? c : mat(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = shadow; parent.add(m); return m; };
    {
      // each strip: [from the middle, further in or out with the tracks?, height, colour], joined to the one before it
      const SHAPE = [[[-2.1,1,-1], [-2.1,1,0], 0xdfe3ea], [[-2.1,1,0], [2.1,2,0], 0xb9c0cc], [[2.1,2,0], [2.1,2,-1], 0xdfe3ea], [[2.1,2,-1], [-2.1,1,-1], 0x8f97a6], ...[1, 2].flatMap(k => [[[-.55,k,0], [-.55,k,.55], 0x6f7888], [[-.55,k,.55], [.55,k,.55], 0xf4f6fa], [[.55,k,.55], [.55,k,0], 0x6f7888]])];
      const look = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), PART = 160, STEP = 5, tint = new THREE.Color(), n = Math.round(long / PART);
      for (let k = 0; k < n; k++) {
        const pos = [], col = [], idx = [], m = Math.round(PART / STEP);
        for (const [a, b, c] of SHAPE) { tint.set(c); const from = pos.length / 3; for (let i = 0; i <= m; i++) { const s = (k + i / m) * long / n, w = apart(s); for (const [off, side, h] of [a, b]) { const q = at(s, off + (side === 1 ? -w : w)); pos.push(q.x, high(s) + h, q.z); col.push(tint.r, tint.g, tint.b); } if (i < m) { const v = from + i * 2; idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); } } }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const o = new THREE.Mesh(geo, look); o.castShadow = true; o.receiveShadow = true; o.userData.moves = true; scene.add(o);
      }
    }
    // pillars, where there is room for one
    const feet = []; { let last = -99; for (let s = 0; s < long - 15; s += 4) if (s - last >= 32) { const q = at(s, 0); if (!g.pillars(q.x * 10 + MAP.W / 2, q.z * 10 + MAP.H / 2) || !RAILWAY.clear(q.x * 10 + MAP.W / 2, q.z * 10 + MAP.H / 2, 18)) continue; last = s; feet.push({ ...q, r: 1.1, w: apart(s), h: high(s) }); } }
    {
      const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(.9, 1.15, HIGH + 6, 10).translate(0, -2.5, 0), mat(0xcdd3dc), feet.length), head = new THREE.InstancedMesh(box(1, 1.1, 1.6), mat(0xcdd3dc), feet.length), m = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      feet.forEach((f, i) => { post.setMatrixAt(i, m.makeTranslation(f.x, (HIGH - 3) / 2 + f.h - HIGH, f.z)); turn.setFromAxisAngle(up, f.yaw); head.setMatrixAt(i, m.compose(new THREE.Vector3(f.x, f.h - 1.5, f.z), turn, new THREE.Vector3(f.w * 2 + 2.4, 1, 1))); });
      for (const o of [post, head]) { o.castShadow = true; o.computeBoundingSphere(); scene.add(o); }
    }

    // ---------- the stations ----------
    const solids = feet.map(f => ({ x: f.x, z: f.z, r: f.r }));
    const halls = STOPS.map((stop, n) => {
      const c = at(stops[n], 0), o = new THREE.Group(), door = { x: wx(stop.door[0]), z: wz(stop.door[1]) }, y0 = ground(door.x, door.z); o.position.set(c.x, DECK, c.z); o.rotation.y = c.yaw; scene.add(o);
      const key = stop.key, L = REACH * 2 + 2, glass = new THREE.MeshLambertMaterial({ color: 0xa9d8ea, transparent: true, opacity: .55 });
      // the platform with its yellow lines, and the roof over either half of it
      put(o, box(HALF * 2, 2.1, L), 0xe7e3da, 0, -1.05, 0); for (const s of [-1, 1]) { put(o, box(.25, .03, L), 0xffcf33, s * (HALF - .55), .02, 0, false); put(o, box(HALF * 2 + .8, .25, REACH - 4.5), 0x3d6f8f, 0, 5.3, s * (REACH / 2 + 3)); for (const z of [6.5, 12.5, 18.5]) put(o, new THREE.CylinderGeometry(.16, .16, 5.3, 8), 0xf4f6fa, 0, 2.65, s * z); put(o, box(1, .12, 3), 0x9a6a3c, 0, .55, s * 9.5); put(o, box(.7, .5, 2.4), 0x6b4a2c, 0, .28, s * 9.5); }
      // the lift in the middle of it
      put(o, box(2.6, 7.6, 2.6), glass, 0, 3.8, 0, false); for (const s of [-1, 1]) for (const e of [-1, 1]) put(o, box(.2, 7.6, .2), 0xf4f6fa, s * 1.3, 3.8, e * 1.3); put(o, box(1.9, .2, 1.9), 0xffcf33, 0, .15, 0, false);
      const text = () => name(key), board = label(text(), '#14507a', '#ffffff', 512, 80, 46); for (const z of [-14, 14]) put(o, box(.14, .9, 5.6), [board, board, mat(0x14507a), mat(0x14507a), mat(0x14507a), mat(0x14507a)], 0, 4.3, z, false);
      // the lift on the street, and the bridge from its top to the platform
      const tower = new THREE.Group(), rise = DECK + 7.6 - y0, far = Math.hypot(c.x - door.x, c.z - door.z), to = Math.atan2(c.x - door.x, c.z - door.z); tower.position.set(door.x, y0, door.z); tower.rotation.y = to; scene.add(tower);
      put(tower, box(5, .16, 5), 0xc9ccd6, 0, .08, 0, false); put(tower, box(3.2, rise, 3.2), glass, 0, rise / 2, 0, false); for (const s of [-1, 1]) for (const e of [-1, 1]) put(tower, box(.3, rise, .3), 0xf4f6fa, s * 1.6, rise / 2, e * 1.6);
      for (let y = 5; y < rise - 3; y += 5) put(tower, box(3.5, .25, 3.5), 0xf4f6fa, 0, y, 0); put(tower, box(3.8, .4, 3.8), 0x14507a, 0, rise + .1, 0);
      const span = far - 1.3; put(tower, box(2.8, .35, span), 0xf4f6fa, 0, rise - 3.2, span / 2); put(tower, box(2.6, 2.6, span), glass, 0, rise - 1.7, span / 2, false); put(tower, box(3, .3, span), 0x3d6f8f, 0, rise - .2, span / 2);
      const sign = label('🚄', '#14507a', '#ffffff', 128, 128, 88), side = mat(0x14507a); put(tower, box(4.2, 4.2, .3), [side, side, side, side, sign, sign], 0, rise + 2.6, 0, false).rotation.y = Math.PI / 4; put(tower, box(.3, 4.2, 4.2), [sign, sign, side, side, side, side], 0, rise + 2.6, 0, false).rotation.y = Math.PI / 4;
      const ring = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.9, 32), new THREE.MeshBasicMaterial({ color: 0xffcf33, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(-Math.sin(to) * 4, .2, -Math.cos(to) * 4).applyAxisAngle(new THREE.Vector3(0, 1, 0), -to); ring.position.y = .2; tower.add(ring);
      // the ring lies on the side away from the sea
      const spot = { x: door.x - Math.sin(to) * 4.2, z: door.z - Math.cos(to) * 4.2 }; ring.position.set(0, .2, -4.2);
      solids.push({ x: door.x, z: door.z, r: 2.1 });
      return { n, key, c, yaw: c.yaw, door, spot, out: to + Math.PI, px: stop.door[0], py: stop.door[1] };
    });
    const here = (h, x, z) => { const dx = x - h.c.x, dz = z - h.c.z, s = Math.sin(h.yaw), c = Math.cos(h.yaw); return [-dx * c + dz * s, dx * s + dz * c]; };   // [to the right, along]
    const there = (h, a, b) => { const s = Math.sin(h.yaw), c = Math.cos(h.yaw); return [h.c.x - a * c + b * s, h.c.z + a * s + b * c]; };
    const hallOf = o => halls.reduce((b, h) => Math.hypot(h.c.x - o.x, h.c.z - o.z) < Math.hypot(b.c.x - o.x, b.c.z - o.z) ? h : b);
    // is somebody up on a platform?
    const on = (x, z, y) => { if (!(y > HIGH - 1 && y < HIGH + 8)) return null; const h = hallOf({ x, z }), [a, b] = here(h, x, z); return Math.abs(a) < HALF + 1.5 && Math.abs(b) < REACH + 3 ? h : null; };
    const up = o => o ? on(o.x, o.z, o.y || 0) : null;
    // keeps them there, and out of the lift
    function keep(o) {
      const h = hallOf(o); let [a, b] = here(h, o.x, o.z); const a0 = a, b0 = b; a = clamp(a, -HALF + .45, HALF - .45); b = clamp(b, -REACH, REACH);
      if (Math.abs(a) < 1.75 && Math.abs(b) < 1.75) { if (Math.abs(a) > Math.abs(b)) a = Math.sign(a) * 1.75; else b = (Math.sign(b) || 1) * 1.75; }
      for (const s of [-9.5, 9.5]) if (Math.abs(a) < .9 && Math.abs(b - s) < 1.9) a = (Math.sign(a) || 1) * .9;
      if (a === a0 && b === b0) return false; [o.x, o.z] = there(h, a, b); return true;
    }

    // ---------- the trains ----------
    // one timetable for each way; the second runs against the length of the line
    const ways = [1, -1].map(way => { const order = halls.map(h => h.n); if (way < 0) order.reverse(); const loop = { long, stops: order.map(n => way > 0 ? stops[n] : long - stops[n]), top: () => TOP, pull: PULL, dwell: DWELL }; return { way, order, table: timetable(loop) }; });
    const coat = [0x14507a, 0xb8342c];
    function carriage(first, last, c) {
      const o = new THREE.Group(), l = CAR - .5, nose = first || last; put(o, box(2.7, 2.5, nose ? l - 2.4 : l), 0xf4f6fa, 0, 2.05, nose ? (first ? -1.2 : 1.2) : 0); put(o, box(2.76, .5, nose ? l - 2.4 : l), c, 0, 1.2, nose ? (first ? -1.2 : 1.2) : 0); put(o, box(2.78, .85, nose ? l - 3.4 : l - 1), 0x1f2a3d, 0, 2.5, nose ? (first ? -1.4 : 1.4) : 0); put(o, box(1.4, .7, l - 2), 0x8f97a6, 0, .6, 0);
      if (nose) { const e = first ? 1 : -1, tip = new THREE.CylinderGeometry(.55, 1.9, 2.6, 4, 1); tip.rotateY(Math.PI / 4); tip.rotateX(Math.PI / 2 * e); tip.scale(1, .92, 1); const m = put(o, tip, 0xf4f6fa, 0, 2, e * (l / 2 - 1.15)); m.position.y = 1.95; put(o, box(1.5, .6, .9), 0x1f2a3d, 0, 2.95, e * (l / 2 - 1.9)).rotation.x = e * .5; put(o, box(1.1, .25, .2), new THREE.MeshBasicMaterial({ color: first ? 0xfff3c4 : 0xe0362c }), 0, 1.5, e * (l / 2 + .1), false); }
      return o;
    }
    const trains = ways.flatMap((w, k) => Array.from({ length: EACH }, (_, i) => {
      const mesh = new THREE.Group(), cars = Array.from({ length: CARS }, (_, n) => carriage(!n, n === CARS - 1, coat[k])); cars.forEach(c => mesh.add(c)); scene.add(mesh);
      return { kind: 'express', k, mesh, cars, info: { speed: TOP }, late: (i + k * .5) * w.table.period / EACH, x: 0, y: DECK - .3, z: 0, yaw: 0, v: 0, steer: 0, s: 0, stop: -1, next: 0, get waiting() { return this.stop >= 0; } };
    }));
    const spot = {};
    function update(clock) {
      for (const q of trains) {
        const { way, order, table } = ways[q.k], n = table.at.length, f = ((((clock + q.late) % table.period) + table.period) % table.period) * 10, i = Math.floor(f) % n, a = table.at[i], b = table.at[(i + 1) % n], gap = ((b - a) % long + long * 1.5) % long - long / 2, s = a + gap * (f - Math.floor(f));
        q.now = clock; q.s = way > 0 ? s : long - s; q.v = gap * 10; q.stop = table.stand[i] < 0 ? -1 : order[table.stand[i]];
        q.cars.forEach((c, m) => { const d = q.s + way * ((CARS - 1) / 2 - m) * (CAR + .1); at(d, way * apart(d), spot); c.position.set(spot.x, high(d) + .5, spot.z); c.rotation.set(-Math.atan2(high(d + way * 2) - high(d - way * 2), 4), spot.yaw + (way > 0 ? 0 : Math.PI), 0, 'YXZ'); });
        at(q.s + way * CAR * .5, way * apart(q.s), spot); q.x = spot.x; q.y = high(q.s) + .7; q.z = spot.z; q.yaw = spot.yaw + (way > 0 ? 0 : Math.PI);
      }
    }
    const due = (q, n, clock) => { if (q.stop === n) return 0; const { table, order } = ways[q.k]; return ((table.comes[order.indexOf(n)] - clock - q.late) % table.period + table.period) % table.period; };
    const after = (k, n) => { const { order } = ways[k]; return halls[order[(order.indexOf(n) + 1) % order.length]]; };
    return {
      update, halls, trains, solids, feet, stops, long, up, on, keep, DECK,
      // the train somebody on a platform can get on: the one on their side of it
      ride(o) { const h = up(o); if (!h) return null; const [a] = here(h, o.x, o.z), wait = trains.filter(q => q.stop === h.n); return wait.find(q => (q.k ? -1 : 1) * a > 0) || wait[0] || null; },
      off(q) { const h = halls[q.stop < 0 ? 0 : q.stop], e = q.k ? -1 : 1, [x, z] = there(h, e * 2.2, 3.4); return { x, y: DECK, z, yaw: h.yaw + (q.k ? Math.PI : 0) }; },
      // the lift: from the street, and back down
      way(o) { const h = up(o); if (h) { const [a, b] = here(h, o.x, o.z); return Math.hypot(a, b) < 4.6 ? { express: h, down: true } : null; } const d = halls.find(h => Math.hypot(h.door.x - o.x, h.door.z - o.z) < 6.2 && Math.abs((o.y || 0) - ground(h.door.x, h.door.z)) < 3); return d ? { express: d, down: false } : null; },
      take(w) { const h = w.express; if (w.down) return { x: h.spot.x, y: ground(h.spot.x, h.spot.z), z: h.spot.z, yaw: h.out }; const [x, z] = there(h, 0, 2.6); return { x, y: DECK, z, yaw: h.yaw }; },
      // what comes next on either side
      comes: (h, clock) => ways.map((_, k) => ({ k, to: after(k, h.n).key, in: Math.min(...trains.filter(q => q.k === k).map(q => due(q, h.n, clock))) })),
      placeOf: q => name(halls[q.stop >= 0 ? q.stop : ways[q.k].order.reduce((b, n) => due(q, n, q.now || 0) < due(q, b, q.now || 0) ? n : b)].key),
      nextOf: q => name(after(q.k, q.stop).key),
      // the line for the map
      pts: Array.from({ length: Math.ceil(long / 12) }, (_, i) => { const q = at(i * 12, 0); return [q.x * 10 + MAP.W / 2, q.z * 10 + MAP.H / 2]; }), at, apart, high,
    };
  }
  return { WAY, STOPS, HIGH, DECK, make };
})();
