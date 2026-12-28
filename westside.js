// The new districts west of the rug and the cable car that links them. Positions are "rug pixels" (10 px = 1 world unit).
const WEST = (() => {
  const xs = [-2500, -1600, -700, -60], ys = [-380, 450, 1250, 1990];
  CITY.roads.push(
    { w: 100, p: [[-60,-380],[-1300,-380],[-2500,-380]] },
    { w: 90, p: [[-60,450],[-1300,450],[-2500,450]] },
    { w: 90, p: [[-60,1250],[-1300,1250],[-2500,1250]] },
    { w: 90, p: [[80,1990],[-1200,1990],[-2500,1990]] },
    ...xs.slice(0, 3).map(x => ({ w: 90, p: [[x,-380],[x,450],[x,1250],[x,1990]] })),
    { w: 80, p: [[-2500,900],[-2950,900],[-3300,900]] },   // to the harbour
  );

  // the cable car calls here, in this order, and then starts over
  const stations = [[-380,40], [-2050,40], [-2050,870], [-1150,1620]];
  const LOW = 8, HIGH = 44, RISE = 35, HANG = 7;   // cable heights, the distance it takes to climb, cabin below cable

  // what goes on each block: old town, business district or gardens
  const blocks = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) blocks.push({ x0: xs[i], x1: xs[i + 1], y0: ys[j], y1: ys[j + 1], kind: ['old', 'business', 'garden'][j] });

  function paint(ctx) {
    const ground = { old: '#d6c7ae', business: '#c3c2cc', garden: '#b4d19c' };
    for (const b of blocks) { ctx.fillStyle = ground[b.kind]; ctx.fillRect(b.x0 + 80, b.y0 + 80, b.x1 - b.x0 - 160, b.y1 - b.y0 - 160); }
    for (const [x, y] of stations) { ctx.fillStyle = '#e8e4da'; ctx.fillRect(x - 80, y - 80, 160, 160); }
  }
  // the cable, as it shows on the map
  const line = [...stations, stations[0]];

  const mats = new Map();
  const mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
  const part = (parent, geo, color, x, y, z) => {
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
  };

  function build(k) {
    const { add, box, cyl, cone, ball, circle, house, tree, wx, wz, glowMat } = k;
    const rail = CITY.rail;
    const nearRail = (x, y) => rail.some(([ax, ay], i) => {
      const [bx, by] = rail[(i + 1) % rail.length], dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(x - ax - dx * t, y - ay - dy * t) < 130;
    });
    const free = (x, y) => !nearRail(x, y) && !stations.some(([sx, sy]) => Math.hypot(x - sx, y - sy) < 190);
    const windows = glowMat(new THREE.MeshLambertMaterial({ color: 0xd8ecfa, emissive: 0xffffff, emissiveIntensity: 0 }));
    let n = 0;
    const walls = [0xe9d8b4, 0xd98a6a, 0x9ab8a0, 0xf0e6d2, 0xc9a0b8], roofs = [0xb8483a, 0x6a4a3a, 0x3a62b0, 0x4a7a5a];
    for (const b of blocks) {
      const step = b.kind === 'business' ? 210 : b.kind === 'old' ? 150 : 200;
      for (let x = b.x0 + 150; x <= b.x1 - 140; x += step) for (let y = b.y0 + 150; y <= b.y1 - 140; y += step) {
        n++;
        if (!free(x, y)) continue;
        if (b.kind === 'old') house(x, y, walls[n % 5], roofs[n % 4], 8 + n % 3, 7, 4 + n % 3);
        else if (b.kind === 'business') {
          const w = 10 + n % 4, d = 10 + (n * 3) % 4, h = 14 + (n * 7) % 17;
          add(box(w, h, d), [0x7d8fb0, 0x8aa79a, 0xc9b48a, 0x9a86a8][n % 4], wx(x), h / 2, wz(y));
          for (let f = 3; f < h - 1; f += 3.5) add(box(w + .2, 1.3, d + .2), windows, wx(x), f, wz(y));
          add(box(w * .6, .8, d * .6), 0x66687a, wx(x), h + .4, wz(y));
          k.solids.push({ x: wx(x), z: wz(y), hx: w / 2, hz: d / 2 });
        } else if (n % 3) { house(x, y, walls[n % 5], roofs[n % 4], 8, 6, 4); tree(x + 80, y + 40, 2.6, 0x5a9a80); }
        else for (const [dx, dy] of [[-40,-30],[40,20],[-10,55]]) tree(x + dx, y + dy, 3.2);
      }
    }
    for (const [x, y] of stations) {
      const X = wx(x), Z = wz(y);
      add(box(14, .3, 14), 0xb8b4aa, X, .15, Z);
      for (const dx of [-6.2, 6.2]) for (const dz of [-6.2, 6.2]) {
        add(box(.8, LOW + 1, .8), 0x55586a, X + dx, (LOW + 1) / 2, Z + dz);
        k.solids.push({ x: X + dx, z: Z + dz, r: .6 });
      }
      add(box(14, .8, 14), 0xd8483c, X, LOW + 1.4, Z);
    }
  }

  // the cable between two stations: where it is a fraction t of the way along
  function span(i) {
    const [ax, ay] = stations[i], [bx, by] = stations[(i + 1) % stations.length];
    const a = { x: MAP.wx(ax), z: MAP.wz(ay) }, b = { x: MAP.wx(bx), z: MAP.wz(by) };
    const length = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z);
    const at = t => {
      const e = Math.max(0, Math.min(1, Math.min(t, 1 - t) * length / RISE));
      return { x: a.x + (b.x - a.x) * t, y: LOW + (HIGH - LOW) * e * e * (3 - 2 * e), z: a.z + (b.z - a.z) * t, yaw };
    };
    return { length, at };
  }

  function cabin(color) {
    const g = new THREE.Group();
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    part(g, box(3.6, .4, 4.6), color, 0, 0, 0);
    part(g, box(3.4, 1.6, 4.4), color, 0, 1, 0);
    part(g, box(3.5, 1.4, 3.6), 0x2b3a52, 0, 2.4, 0);
    part(g, box(3.8, .4, 4.8), color, 0, 3.3, 0);
    part(g, box(.3, HANG - 3.4, .3), 0x333340, 0, (HANG + 3.4) / 2, 0);
    return g;
  }

  // draws the cable and its pylons, and sets the cabins going
  function cable(scene, clear) {
    const spans = stations.map((_, i) => span(i)), still = new THREE.Group(), solids = [];
    for (const s of spans) {
      const n = Math.ceil(s.length / 6);
      for (let i = 0; i < n; i++) {
        const a = s.at(i / n), b = s.at((i + 1) / n), run = Math.hypot(b.x - a.x, b.z - a.z);
        const m = part(still, new THREE.BoxGeometry(.22, .22, Math.hypot(run, b.y - a.y)), 0x222229, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
        m.rotation.set(-Math.atan2(b.y - a.y, run), a.yaw, 0, 'YXZ');
      }
      for (let d = RISE; d < s.length - RISE + 1; d += 55) {
        const p = s.at(d / s.length);
        if (!clear(p.x, p.z)) continue;
        // a mast beside the cable with an arm over it, so the cabins pass by
        const side = { x: p.x + Math.cos(p.yaw) * 3.6, z: p.z - Math.sin(p.yaw) * 3.6 };
        part(still, new THREE.BoxGeometry(1, p.y + 1, 1), 0x8a8f99, side.x, (p.y + 1) / 2, side.z);
        part(still, new THREE.BoxGeometry(4.4, .5, .6), 0x8a8f99, p.x + Math.cos(p.yaw) * 1.8, p.y + .5, p.z - Math.sin(p.yaw) * 1.8).rotation.y = p.yaw;
        solids.push({ x: side.x, z: side.z, r: .8 });
      }
    }
    MAP.merge(still, scene);
    // cabins that go round on their own, and one that carries the passenger
    const loop = spans.reduce((t, s) => t + s.length, 0);
    const where = d => { d = ((d % loop) + loop) % loop; let i = 0; while (d > spans[i].length) d -= spans[i++].length; return spans[i].at(d / spans[i].length); };
    const put = (mesh, p) => { mesh.position.set(p.x, p.y - HANG, p.z); mesh.rotation.y = p.yaw; };
    const others = Array.from({ length: 8 }, (_, i) => { const m = cabin(i % 2 ? 0xf2b020 : 0x3a7ac0); scene.add(m); return { mesh: m, at: i * loop / 8 }; });
    const mine = cabin(0xd8483c); mine.visible = false; scene.add(mine);
    const rider = { x: 0, y: 0, z: 0, yaw: 0 };
    let ride = null;
    function step(dt) {
      const s = spans[ride.from];
      ride.d += 24 * dt;
      const p = s.at(Math.min(1, ride.d / s.length));
      put(mine, p);
      Object.assign(rider, { x: p.x, y: p.y - HANG, z: p.z, yaw: p.yaw });
      if (ride.d < s.length) return null;
      const to = (ride.from + 1) % stations.length;
      ride = null; mine.visible = false;
      return to;
    }
    return {
      solids, rider,
      spots: stations.map(([x, y]) => ({ x: MAP.wx(x), z: MAP.wz(y) })),
      ride(from) { ride = { from, d: 0 }; mine.visible = true; step(0); },
      step,
      finish: () => ride && step(1e4),
      get riding() { return !!ride; },
      update(dt) { for (const c of others) { c.at += 7 * dt; put(c.mesh, where(c.at)); } },
    };
  }

  return { stations, line, paint, build, cable };
})();
