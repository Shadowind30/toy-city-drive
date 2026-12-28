// The western blocks, the neighbourhoods round the city and the cable car that links them. Positions are "rug pixels" (10 px = 1 world unit).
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

  // residential streets to the north, along the south coast and out east
  const streets = [
    // North Heights
    { w: 80, p: [[-1600,-1100],[-900,-1100],[-200,-1100]] },
    { w: 80, p: [[-1600,-1450],[-900,-1450],[-200,-1450]] },
    ...[-1600, -900, -200].map(x => ({ w: 80, p: [[x,-1450],[x,-1275],[x,-1100]] })),
    { w: 80, p: [[-200,-1100],[0,-800],[250,-640]] },
    { w: 80, p: [[-1600,-1100],[-1400,-750],[-1300,-380]] },
    // South Shore
    { w: 80, p: [[-2300,2420],[-1200,2420],[-900,2420]] },
    { w: 80, p: [[-1200,1990],[-1200,2200],[-1200,2420]] },
    // East Village
    { w: 80, p: [[5000,150],[5100,150],[5100,-100],[5100,-380],[5300,-380],[5560,-380]] },
    { w: 80, p: [[5100,150],[5100,330],[5100,480],[5300,480],[5560,480]] },
  ];
  CITY.roads.push(...streets);

  // where houses go, in groups; nothing else is planted inside these
  const hoods = [
    { x0: -1750, x1: -50, y0: -1610, y1: -940, rows: [-1580, -1340, -1220, -980], step: 160 },
    { x0: -2350, x1: -850, y0: 2350, y1: 2640, rows: [2545], step: 150 },
    { x0: 4950, x1: 5620, y0: -540, y1: 640, rows: [-500, -270, 320, 600], step: 160 },
  ];
  const inside = (x, y, room = 0) => hoods.some(h => x > h.x0 - room && x < h.x1 + room && y > h.y0 - room && y < h.y1 + room);

  // the cable car line from one end to the other; cabins run both ways, side by side
  const stations = [[-1600,2545], [-2050,40], [-600,-1275], [-380,40], [5320,-150]];
  const LOW = 8, HIGH = 52, RISE = 40, HANG = 7, SIDE = 3.2;   // cable heights, the distance it takes to climb, cabin below cable

  // what goes on each western block, mixed so that no one kind has a side to itself
  const kinds = [['old', 'park', 'business'], ['business', 'garden', 'old'], ['park', 'business', 'garden']];
  const blocks = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) blocks.push({ x0: xs[i], x1: xs[i + 1], y0: ys[j], y1: ys[j + 1], kind: kinds[i][j] });

  function paint(ctx) {
    const ground = { old: '#d6c7ae', business: '#c3c2cc', garden: '#b4d19c', park: '#a3c98c' };
    for (const b of blocks) { ctx.fillStyle = ground[b.kind]; ctx.fillRect(b.x0 + 80, b.y0 + 80, b.x1 - b.x0 - 160, b.y1 - b.y0 - 160); }
    for (const [x, y] of stations) { ctx.fillStyle = '#e8e4da'; ctx.fillRect(x - 80, y - 80, 160, 160); }
  }
  // the cable, as it shows on the map
  const line = stations;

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
    const nearRoad = (x, y, room) => CITY.roads.some(r => r.p.some(([ax, ay], i) => {
      if (!i) return false;
      const [px, py] = r.p[i - 1], dx = ax - px, dy = ay - py;
      const t = Math.max(0, Math.min(1, ((x - px) * dx + (y - py) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - px - dx * t, y - py - dy * t) < r.w / 2 + room;
    }));
    const free = (x, y) => !nearRail(x, y) && !stations.some(([sx, sy]) => Math.hypot(x - sx, y - sy) < 190);
    const windows = glowMat(new THREE.MeshLambertMaterial({ color: 0xd8ecfa, emissive: 0xffffff, emissiveIntensity: 0 }));
    let n = 0;
    const walls = [0xe9d8b4, 0xd98a6a, 0x9ab8a0, 0xf0e6d2, 0xc9a0b8], roofs = [0xb8483a, 0x6a4a3a, 0x3a62b0, 0x4a7a5a];
    for (const b of blocks) {
      const step = b.kind === 'business' ? 210 : b.kind === 'old' ? 150 : b.kind === 'park' ? 130 : 200;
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
        } else if (b.kind === 'garden' && n % 3) { house(x, y, walls[n % 5], roofs[n % 4], 8, 6, 4); tree(x + 80, y + 40, 2.6, 0x5a9a80); }
        else for (const [dx, dy] of [[-40,-30],[40,20],[-10,55]]) tree(x + dx, y + dy, 3.2);
      }
    }
    // the neighbourhoods: rows of houses, each with a tree in the yard now and then
    for (const h of hoods) for (const y of h.rows) for (let x = h.x0 + 80; x <= h.x1 - 60; x += h.step) {
      n++;
      if (!free(x, y) || nearRoad(x, y, 75) || RIVER.near(x, y, 80)) continue;
      house(x, y, walls[n % 5], roofs[(n * 3) % 4], 8 + n % 3, 7, 4 + n % 2);
      if (n % 3 === 0 && !nearRoad(x + 75, y, 40) && !nearRail(x + 75, y)) tree(x + 75, y, 2.4, 0x5a9a80);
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

  // the middle of the line between two stations: where it is a fraction t of the way along
  function span(i) {
    const [ax, ay] = stations[i], [bx, by] = stations[i + 1];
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

  // draws the two cables and their pylons, and sets the cabins going
  function cable(scene, clear) {
    const spans = stations.slice(1).map((_, i) => span(i)), still = new THREE.Group(), solids = [];
    // each direction keeps to its own right
    const lane = (p, dir) => ({ x: p.x + Math.cos(p.yaw) * SIDE * dir, y: p.y, z: p.z - Math.sin(p.yaw) * SIDE * dir, yaw: dir > 0 ? p.yaw : p.yaw + Math.PI });
    for (const s of spans) {
      const n = Math.ceil(s.length / 6);
      for (let i = 0; i < n; i++) for (const dir of [1, -1]) {
        const a = lane(s.at(i / n), dir), b = lane(s.at((i + 1) / n), dir), run = Math.hypot(b.x - a.x, b.z - a.z);
        const m = part(still, new THREE.BoxGeometry(.22, .22, Math.hypot(run, b.y - a.y)), 0x222229, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
        m.rotation.set(-Math.atan2(b.y - a.y, run), s.at(0).yaw, 0, 'YXZ');
      }
      for (let d = RISE; d < s.length - RISE + 1; d += 55) {
        const p = s.at(d / s.length);
        if (!clear(p.x, p.z)) continue;
        // a mast between the two cables, with an arm out to each
        part(still, new THREE.BoxGeometry(.9, p.y + 1, .9), 0x8a8f99, p.x, (p.y + 1) / 2, p.z);
        part(still, new THREE.BoxGeometry(SIDE * 2 + .6, .5, .6), 0x8a8f99, p.x, p.y + .5, p.z).rotation.y = p.yaw;
        solids.push({ x: p.x, z: p.z, r: .7 });
      }
    }
    MAP.merge(still, scene);
    // cabins that go up and down the line on their own, and one that carries the passenger
    const total = spans.reduce((t, s) => t + s.length, 0);
    const where = d => {
      d = ((d % (2 * total)) + 2 * total) % (2 * total);
      const dir = d < total ? 1 : -1;
      let along = dir > 0 ? d : 2 * total - d, i = 0;
      while (i < spans.length - 1 && along > spans[i].length) along -= spans[i++].length;
      return lane(spans[i].at(along / spans[i].length), dir);
    };
    const put = (mesh, p) => { mesh.position.set(p.x, p.y - HANG, p.z); mesh.rotation.y = p.yaw; };
    const others = Array.from({ length: 24 }, (_, i) => { const m = cabin(i % 2 ? 0xf2b020 : 0x3a7ac0); scene.add(m); return { mesh: m, at: i * total / 12 }; });
    const mine = cabin(0xd8483c); mine.visible = false; scene.add(mine);
    const rider = { x: 0, y: 0, z: 0, yaw: 0 };
    let ride = null;
    function step(dt) {
      const s = spans[ride.dir > 0 ? ride.from : ride.from - 1];
      ride.d += 40 * dt;
      const t = Math.min(1, ride.d / s.length), p = lane(s.at(ride.dir > 0 ? t : 1 - t), ride.dir);
      put(mine, p);
      Object.assign(rider, { x: p.x, y: p.y - HANG, z: p.z, yaw: p.yaw });
      if (ride.d < s.length) return null;
      const to = ride.from + ride.dir;
      ride = null; mine.visible = false;
      return to;
    }
    return {
      solids, rider,
      spots: stations.map(([x, y]) => ({ x: MAP.wx(x), z: MAP.wz(y) })),
      // dir is 1 towards the far end of the line and -1 back again
      ride(from, dir) { ride = { from, dir, d: 0 }; mine.visible = true; step(0); },
      step,
      finish: () => ride && step(1e4),
      get riding() { return !!ride; },
      update(dt) { for (const c of others) { c.at += 7 * dt; put(c.mesh, where(c.at)); } },
    };
  }

  return { stations, line, inside, paint, build, cable };
})();
