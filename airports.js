// The airports of the three cities and of the snow village, their aircraft and the scheduled flights between them. Every pair of
// airports with flights has its own gate and ticket desk at either end. Where each airliner is depends on nothing but the clock of
// the public transport, so it is the same on every device. Positions are "rug pixels" (10 px = 1 world unit).
const AIRPORTS = (() => {
  // area = everything that belongs to the airport; runways run east to west. The gates are at the west end of the apron.
  const list = [
    { // south, below the city
      icon: '🏙', area: [1350, 3000, 3500, 4100], runway: [1420, 3420, 3800], apron: [1420, 3150, 3520], plane: 2710, heli: 3000,
      buildings: { y: 3240, tower: 2825, terminal: 2600, hangar: 3000 },
    },
    { // north, in the snow
      icon: '⛷', area: [1700, -4250, 4650, -3450], runway: [1850, 4350, -4050], apron: [2450, 3650, -3820], plane: 3080, heli: 3500,
      buildings: { y: -3575, tower: 2620, terminal: 2900, hangar: 3400 },
    },
    { // Snow York, north of the town
      icon: '🗽', city: 'snow', area: [-1750, -11230, 1950, -10380], runway: [-1600, 1800, -11020], apron: [-700, 740, -10790], plane: 230, heli: 560,
      buildings: { y: -10545, tower: -330, terminal: -50, hangar: 350 },
    },
    { // Coral Bay, in the south west
      icon: '🌴', city: 'coral', area: [-4050, 8980, -1300, 9880], runway: [-3950, -1450, 9620], apron: [-3100, -1700, 9340], plane: -2160, heli: -1860,
      buildings: { y: 9090, tower: -2750, terminal: -2450, hangar: -2050 },
    },
  ];
  CITY.roads.push(
    { w: 80, p: [[1820,2325],[1820,2520],[2030,2800],[2110,3100],[2130,3380]] },
    { w: 80, p: [[1700,-2480],[2050,-2900],[2150,-3400],[2420,-3720]] },
    { w: 80, city: 'snow', p: [[-800,-10050],[-800,-10350],[-760,-10500],[-690,-10640]] },
    { w: 80, city: 'coral', p: [[-2250,8400],[-2400,8750],[-2850,8850],[-2950,9060],[-2930,9210]] },
  );
  // a gate is where an airliner stands, nose to the west; it comes in by the lane on its east side and goes out by that on the west
  const GAP = 330, gateX = (a, n) => a.apron[0] + 190 + n * GAP;
  // which airports have flights between them, in which colour, how many seconds after the full minute they leave (so that no
  // two of them come near each other), and the way there
  // and back in the air: [x, y, height, speed on the way there]
  const CYCLE = 60, ROUTES = [
    { a: 0, b: 2, color: 0x2f6bb0, late: 0, there: [[4120,3800,40,70],[4400,3000,80,85],[4000,0,160,120],[3700,-5000,172,135],[3700,-8500,150,120],[3900,-10300,90,85]], back: [[2500,-11020,40,70],[3300,-10900,62,80],[5200,-9500,120,100],[5300,-5000,172,135],[5400,0,165,135],[5700,2600,90,85]] },
    { a: 0, b: 3, color: 0xe0702c, late: 4.5, there: [[4120,3800,40,70],[4450,5200,90,75],[3300,7200,112,90],[2300,9000,92,75]], back: [[-750,9620,38,70],[600,10200,70,75],[2600,10300,100,90],[5000,9000,120,95],[6000,6500,110,90]] },
    { a: 2, b: 3, color: 0x8a4fd0, late: 4, there: [[2500,-11020,40,70],[3400,-10300,90,90],[3650,-9300,125,110],[3000,-5500,175,160],[1800,8000,150,160],[1500,9400,90,95]], back: [[-750,9620,38,70],[200,9900,70,90],[1700,9700,105,105],[1700,7000,140,135],[1700,0,182,160],[2600,-6000,182,160],[4300,-9000,150,135],[4700,-10500,90,95]] },
    { a: 0, b: 1, color: 0xd8483c, late: 12, there: [[4120,3800,40,70],[4700,2700,85,70],[5200,0,112,85],[6300,-2500,85,70]], back: [[5050,-4050,40,70],[5300,-3000,85,70],[4500,0,112,85],[5400,2600,82,70]] },
  ];
  // what every airport has: a gate for each of its routes
  list.forEach((a, i) => { a.gates = ROUTES.filter(r => r.a === i || r.b === i).map((route, n) => ({ route, n, airport: i, to: route.a === i ? route.b : route.a, x: gateX(a, n) })); });
  for (const a of list) {
    const [x0, x1, y] = a.runway, [p0, p1, py] = a.apron, own = { quiet: 1, ...(a.city && { city: a.city }) };
    CITY.roads.push({ ...own, w: 150, p: [[x0,y],[x1,y]] }, { ...own, w: 260, p: [[p0,py],[p1,py]] });
    for (let n = 0; n <= a.gates.length; n++) CITY.roads.push({ ...own, w: 110, p: [[gateX(a, n) - GAP / 2,py],[gateX(a, n) - GAP / 2,y]] });
  }

  const strips = [];   // landing strips elsewhere: only the ground they take up
  const SAFE = 58; // clear of the towers and mountains
  const inside = (px, py, room = 0) => [...list.map(a => a.area), ...strips].some(([x0, y0, x1, y1]) => px > x0 - room && px < x1 + room && py > y0 - room && py < y1 + room);
  // the lowest a plane may fly above a spot: nothing at an airport, sloping up to SAFE away from it
  const floor = (x, z) => {
    const px = x * 10 + MAP.W / 2, py = z * 10 + MAP.H / 2;
    const away = Math.min(...[...list.map(a => a.area), ...strips].map(([x0, y0, x1, y1]) => Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(y0 - py, 0, py - y1))));
    return Math.min(SAFE, away / 10 * .6);
  };

  const mats = new Map();
  const mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
  const part = (parent, geo, color, x, y, z) => {
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // where things stand on each apron
  const spot = (a, x) => ({ x: MAP.wx(x), z: MAP.wz(a.apron[2]) });
  const planeHomes = () => list.map(a => ({ ...spot(a, a.plane), yaw: -Math.PI / 2 }));
  const heliHomes = () => list.map(a => ({ ...spot(a, a.heli), yaw: -Math.PI / 2 }));
  // the ticket desks, between the terminal and the apron, one for each route: a kiosk and a ring to stand in, on the side of the planes
  let where;
  const desks = () => where ||= list.flatMap(a => a.gates.map(g => { const { y, terminal } = a.buildings, face = Math.sign(a.apron[2] - y); return { ...g, face, x: MAP.wx(terminal - 120 - (a.gates.length - 1 - g.n) * 90), z: MAP.wz(y + face * 95), yaw: face > 0 ? 0 : Math.PI }; }));
  // a picture of one sign or letter
  function sign(text, back) {
    const p = document.createElement('canvas'), c = p.getContext('2d'); p.width = p.height = 128; c.fillStyle = back; c.fillRect(0, 0, 128, 128); c.fillStyle = '#ffffff'; c.font = 'bold 84px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 64, 70);
    const map = new THREE.CanvasTexture(p); map.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map });
  }

  function build(scene) {
    const group = new THREE.Group(), solids = [], wx = MAP.wx, wz = MAP.wz;
    const flat = (x0, x1, y, width, color, top) => part(group, box((x1 - x0) / 10, .1, width / 10), color, wx((x0 + x1) / 2), top - .05, wz(y)).castShadow = false;
    const house = (px, py, w, h, d, color) => {
      part(group, box(w, h, d), color, wx(px), h / 2, wz(py));
      solids.push({ x: wx(px), z: wz(py), hx: w / 2, hz: d / 2 });
    };
    for (const a of list) {
      const [x0, x1, y] = a.runway, [p0, p1, py] = a.apron, b = a.buildings;
      const face = Math.sign(py - b.y); // which way the apron lies from the buildings
      flat(x0, x1, y, 154, 0x4a4d5a, .12);
      flat(p0, p1, py, 264, 0x8d909c, .1);
      for (let x = x0 + 220; x < x1 - 260; x += 130) flat(x, x + 65, y, 9, 0xf4f4f4, .16);
      for (const x of [x0 + 30, x1 - 130]) for (let k = -60; k <= 60; k += 20) flat(x, x + 100, y + k, 9, 0xf4f4f4, .16);
      for (const k of [-72, 72]) flat(x0, x1, y + k, 5, 0xf2c230, .16);
      house(b.terminal, b.y, 32, 8, 11, 0xe9e4d8);
      part(group, box(32.6, 2.2, 11.4), 0x3a6a9a, wx(b.terminal), 4.8, wz(b.y));
      part(group, box(10, 3, 8), 0xe9e4d8, wx(b.terminal), 9.4, wz(b.y));
      house(b.hangar, b.y, 22, 11, 15, 0x8a94a8);
      part(group, box(18, 8.5, .3), 0x2b3a52, wx(b.hangar), 4.25, wz(b.y) + face * 7.6);
      house(b.tower, b.y, 4, 24, 4, 0xe9e4d8);
      part(group, box(8, 4, 8), 0x2b3a52, wx(b.tower), 26, wz(b.y));
      part(group, box(8.8, .7, 8.8), 0xd8483c, wx(b.tower), 28.3, wz(b.y));
      // the ticket desks, in the colour of their planes and with a picture of where they go
      for (const { x: kx, z: kz, route, to } of desks().filter(d => list[d.airport] === a)) {
        const back = kz - face * 4.2;
        part(group, box(4.6, 3, 2), route.color, kx, 1.5, back); part(group, box(3.8, 1.2, .2), 0xf4f2ea, kx, 2, back + face * 1);
        part(group, box(5.2, .3, 2.8), 0xffcf33, kx, 3.15, back); part(group, box(5, .25, .5), 0xe9e4d8, kx, 1.35, back + face * 1.1);
        for (const s of [-1.1, 1.1]) part(group, box(.2, 1.4, .2), 0x55586a, kx + s, 3.8, back - face * .2);
        const m = sign(list[to].icon, '#' + route.color.toString(16).padStart(6, '0')), board = new THREE.Mesh(box(2.8, 2.8, .25), m); board.position.set(kx, 5.2, back); scene.add(board);
        const ring = part(group, new THREE.RingGeometry(2, 2.6, 28), 0xffcf33, kx, .16, kz); ring.rotation.x = -Math.PI / 2; ring.castShadow = false;
        solids.push({ x: kx, z: back, hx: 2.4, hz: 1.1 });
      }
      // where the airliners stand, and the way to it
      for (const g of a.gates) { for (let k = -1; k <= 1; k++) part(group, box(.5, .06, 5), 0xf2c230, wx(g.x) + k * 5 - 6, .17, wz(py)).castShadow = false; }
      // the helicopter pad
      const pad = spot(a, a.heli);
      part(group, new THREE.CylinderGeometry(7, 7, .06, 28), 0x55586a, pad.x, .12, pad.z);
      for (const dx of [-2.2, 2.2]) part(group, box(1, .06, 6), 0xf4f4f4, pad.x + dx, .17, pad.z);
      part(group, box(4, .06, 1), 0xf4f4f4, pad.x, .17, pad.z);
      part(group, box(.3, 7, .3), 0xdddddd, wx(x1 + 10), 3.5, wz(y + 110));             // windsock
      part(group, new THREE.ConeGeometry(.9, 3.4, 8), 0xf08030, wx(x1 + 10) + 1.7, 6.6, wz(y + 110)).rotation.z = -Math.PI / 2;
    }
    MAP.merge(group, scene);
    return solids;
  }

  function wheels(g, at) {
    for (const [x, z] of at) {
      part(g, box(.18, 1.4, .18), 0x55555f, x, 1.1, z);
      part(g, new THREE.CylinderGeometry(.45, .45, .35, 10), 0x222229, x, .45, z).rotation.z = Math.PI / 2;
    }
  }

  // a little propeller plane, nose towards +z
  function plane(color) {
    const g = new THREE.Group();
    part(g, new THREE.CylinderGeometry(1.2, .55, 8, 12), 0xf4f2ea, 0, 2.2, -.5).rotation.x = Math.PI / 2;
    part(g, new THREE.SphereGeometry(1.2, 12, 8), color, 0, 2.2, 3.5);
    part(g, box(12, .25, 2.2), color, 0, 2.5, 1);
    part(g, box(4.6, .2, 1.2), color, 0, 2.4, -3.9);
    part(g, box(.2, 2, 1.3), color, 0, 3.4, -4);
    part(g, box(1.3, .8, 1.8), 0x2b3a52, 0, 3.3, 1.2);
    const prop = part(g, box(3.6, .3, .12), 0x333340, 0, 2.2, 4.75);
    wheels(g, [[-1.5, 1.4], [1.5, 1.4], [0, -3.4]]);
    g.userData = { prop, front: [], wheels: [] };
    return g;
  }

  function helicopter(color) {
    const g = new THREE.Group();
    part(g, new THREE.SphereGeometry(2, 14, 10), color, 0, 2.6, .4).scale.set(1, .95, 1.35);
    part(g, new THREE.SphereGeometry(1.5, 14, 10), 0x2b3a52, 0, 2.9, 1.9);
    part(g, box(.7, .7, 6), color, 0, 3, -4.4);
    part(g, box(.2, 2.2, 1), color, 0, 3.8, -7);
    part(g, box(.5, .9, .5), 0x333340, 0, 4.7, 0);
    const prop = new THREE.Group(); prop.position.set(0, 5.2, 0); g.add(prop);
    part(prop, box(12, .12, .55), 0x333340, 0, 0, 0);
    part(prop, box(.55, .12, 12), 0x333340, 0, 0, 0);
    const tail = new THREE.Group(); tail.position.set(.45, 3.4, -7); g.add(tail);
    part(tail, box(.1, 2.4, .28), 0x333340, 0, 0, 0);
    for (const x of [-1.6, 1.6]) {
      part(g, box(.25, .25, 5.4), 0x55555f, x, .15, .4);
      for (const z of [-.8, 1.6]) part(g, box(.18, 1.2, .18), 0x55555f, x * .85, .8, z);
    }
    g.userData = { prop, tail, front: [], wheels: [] };
    return g;
  }

  function airliner(color = 0x2f6bb0) {
    const g = new THREE.Group();
    part(g, new THREE.CylinderGeometry(2.2, 2.2, 17, 16), 0xf4f2ea, 0, 4, 0).rotation.x = Math.PI / 2;
    part(g, new THREE.SphereGeometry(2.2, 16, 10), 0xf4f2ea, 0, 4, 8.5).scale.z = 1.4;
    part(g, new THREE.ConeGeometry(2.2, 6, 16), 0xf4f2ea, 0, 4, -11.5).rotation.x = -Math.PI / 2;
    part(g, box(4.46, .5, 17), color, 0, 3.6, 0);
    part(g, box(3, .9, 1.2), 0x2b3a52, 0, 4.9, 10.4);
    part(g, box(24, .4, 4), 0xc9ced6, 0, 3.4, .5);
    part(g, box(9, .3, 2.4), 0xc9ced6, 0, 4.4, -11);
    part(g, box(.4, 5, 3.4), color, 0, 7, -11.4);
    for (const x of [-6, 6]) part(g, new THREE.CylinderGeometry(1, .85, 3.6, 12), 0x55586a, x, 2.4, 1.4).rotation.x = Math.PI / 2;
    wheels(g, [[-2.6, 0], [2.6, 0], [0, 7.5]]);
    return g;
  }

  // ---------- the scheduled flights ----------
  // the whole way from one gate to another: out to the runway, off to the east, through the air, down from the east, and in
  function route(r, back) {
    const gate = (i) => list[i].gates.find(g => g.route === r), A = gate(back ? r.b : r.a), B = gate(back ? r.a : r.b), a = list[A.airport], b = list[B.airport], [, ax1, ay] = a.runway, [, bx1, by] = b.runway;
    return [[A.x, a.apron[2], 0, 0], [A.x - GAP / 2, a.apron[2], 0, 13], [A.x - GAP / 2, ay, 0, 17], [ax1 - 420, ay, 0, 78], [ax1, ay, 9, 84], ...(back ? r.back : r.there),
      [bx1 + 1500, by, 46, 82], [bx1 + 520, by, 15, 70], [bx1 - 220, by, 0, 62], [B.x + GAP / 2, by, 0, 50], [B.x + GAP / 2, b.apron[2], 0, 17], [B.x, b.apron[2], 0, 13]];
  }
  // where it is every TICK seconds: [x, y, z, yaw, pitch, roll]. Corners are rounded off, and it speeds up and slows down gently.
  const TICK = .1, STEP = 1.5, SPEEDUP = 17, BRAKE = 19;
  function trip(way) {
    const at = way.map(([x, y, h]) => new THREE.Vector3(MAP.wx(x), h, MAP.wz(y))), line = new THREE.CurvePath(), limits = [];
    let from = at[0];
    for (let i = 1; i < at.length; i++) {
      const last = i === at.length - 1, air = at[i].y > 1 || way[i][3] > 60, cut = last ? 0 : Math.min(air ? 90 : 7, at[i].distanceTo(at[i - 1]) * .45, at[i].distanceTo(at[i + 1]) * .45);
      const before = at[i].clone().lerp(at[i - 1], cut / at[i].distanceTo(at[i - 1])); line.add(new THREE.LineCurve3(from, before)); limits.push(way[i][3]);
      if (!last) { from = at[i].clone().lerp(at[i + 1], cut / at[i].distanceTo(at[i + 1])); line.add(new THREE.QuadraticBezierCurve3(before, at[i], from)); limits.push(air ? Math.max(way[i][3], way[i + 1][3]) : 11); }
    }
    // how fast at each step of the way
    const ends = line.getCurveLengths(), long = ends[ends.length - 1], n = Math.ceil(long / STEP), fast = new Float32Array(n + 1), d = long / n;
    for (let i = 0, k = 0; i <= n; i++) { while (k < ends.length - 1 && i * d > ends[k]) k++; fast[i] = limits[k]; }
    fast[0] = fast[n] = 1.5; for (let i = 1; i <= n; i++) fast[i] = Math.min(fast[i], Math.sqrt(fast[i - 1] ** 2 + 2 * SPEEDUP * d)); for (let i = n - 1; i >= 0; i--) fast[i] = Math.min(fast[i], Math.sqrt(fast[i + 1] ** 2 + 2 * BRAKE * d));
    const out = [], p = new THREE.Vector3(), q = new THREE.Vector3(); let s = 0, yaw = null;
    while (s < long) {
      line.getPointAt(Math.min(1, s / long), p); line.getPointAt(Math.min(1, (s + 1) / long), q); if (s + 1 > long) { q.copy(p); }
      const i = Math.min(n - 1, Math.floor(s / d)), v = fast[i] + (fast[i + 1] - fast[i]) * (s / d - i), want = q.distanceToSquared(p) > .01 ? Math.atan2(q.x - p.x, q.z - p.z) : yaw, turn = yaw === null ? 0 : Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)); yaw = want;
      out.push([p.x, p.y, p.z, yaw, p.y > .5 && q.distanceToSquared(p) > .01 ? -Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z)) * .8 : 0, p.y > 2 ? Math.max(-.5, Math.min(.5, -turn / TICK * 1.1)) : 0, v]); s += Math.max(.5, v) * TICK;
    }
    const end = at[at.length - 1]; out.push([end.x, 0, end.z, -Math.PI / 2, 0, 0, 0]);
    // the turns in the air a little softer
    for (const k of [4, 5]) { const was = out.map(o => o[k]); out.forEach((o, i) => { if (!o[1]) return; let sum = 0, m = 0; for (let j = Math.max(0, i - 6); j <= Math.min(out.length - 1, i + 6); j++) { sum += was[j]; m++; } o[k] = sum / m; }); }
    return out;
  }
  // Two airliners on every route, that leave together from either end and swap places. Every CYCLE seconds they leave, and after the
  // flight they stand at the gate until the cycle is over, so that nobody waits longer than that.
  function flights() {
    const crafts = ROUTES.flatMap((r, line) => {
      const ways = r.ways ||= [trip(route(r, false)), trip(route(r, true))], long = Math.max(...ways.map(w => w.length - 1)) * TICK;
      return [0, 1].map(k => ({ kind: 'plane', mesh: airliner(r.color), line, route: r, k, ways, long, x: 0, y: 0, z: 0, yaw: 0, v: 0, steer: 0, waiting: false, at: k ? r.b : r.a, to: k ? r.a : r.b }));
    });
    const phase = (r, clock) => (((clock - r.late) % CYCLE) + CYCLE) % CYCLE;
    // moves them all to where they are at this time; tells which have just left
    crafts.update = clock => {
      const left = [];
      for (const q of crafts) {
        const turn = Math.floor((clock - q.route.late) / CYCLE) + q.k, back = ((turn % 2) + 2) % 2, way = q.ways[back], u = phase(q.route, clock), f = Math.min(way.length - 1, u / TICK), i = Math.min(way.length - 2, Math.floor(f)), a = way[i], b = way[i + 1], t = f - i, mix = k => a[k] + (b[k] - a[k]) * t;
        const was = q.waiting; q.waiting = u >= (way.length - 1) * TICK; const from = back ? q.route.b : q.route.a, to = back ? q.route.a : q.route.b; q.at = q.waiting ? to : from; q.to = q.waiting ? from : to; if (was && !q.waiting) left.push(q);
        q.x = mix(0); q.y = mix(1); q.z = mix(2); q.yaw = a[3] + Math.atan2(Math.sin(b[3] - a[3]), Math.cos(b[3] - a[3])) * t; q.v = mix(6);
        q.mesh.position.set(q.x, q.y, q.z); q.mesh.rotation.set(mix(4), q.yaw, mix(5), 'YXZ');
      }
      return left;
    };
    // seconds until the plane for this desk next stands at its gate, and the one that stands there now
    crafts.eta = (desk, clock) => { const back = desk.route.b === desk.airport ? 0 : 1, u = phase(desk.route, clock); return Math.max(0, (crafts.find(q => q.route === desk.route).ways[back].length - 1) * TICK - u); };
    crafts.here = desk => crafts.find(q => q.waiting && q.route === desk.route && q.at === desk.airport) || null;
    // the ways they fly, for the map
    crafts.ways = ROUTES.flatMap(r => r.ways.map(w => ({ css: '#' + r.color.toString(16).padStart(6, '0'), pts: w.filter((_, i) => i % 8 === 0).map(q => [q[0] * 10 + MAP.W / 2, q[2] * 10 + MAP.H / 2]) })));
    return crafts;
  }

  return { strips, list, ROUTES, CYCLE, get desks() { return desks(); }, inside, floor, build, plane, helicopter, airliner, flights, planeHomes, heliHomes, SAFE };
})();
