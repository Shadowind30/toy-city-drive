// Two airports, their aircraft and the scheduled flight between them. Positions are "rug pixels" (10 px = 1 world unit).
const AIRPORTS = (() => {
  // area = everything that belongs to the airport; runways run east to west
  const list = [
    { // south, below the city
      area: [1350, 3000, 3500, 4100], runway: [1420, 3420, 3800], apron: [1950, 3150, 3520],
      buildings: { y: 3240, tower: 2370, terminal: 2600, hangar: 3000 },
    },
    { // north, in the snow
      area: [1700, -4250, 4650, -3450], runway: [1850, 4350, -4050], apron: [2450, 3650, -3820],
      buildings: { y: -3575, tower: 2620, terminal: 2900, hangar: 3400 },
    },
  ];
  CITY.roads.push(
    { w: 80, p: [[1820,2325],[1820,2520],[2030,2800],[2120,3100],[2200,3520]] },
    { w: 80, p: [[1700,-2480],[2050,-2900],[2150,-3400],[2500,-3820]] },
  );
  for (const a of list) {
    const [x0, x1, y] = a.runway, [p0, p1, py] = a.apron;
    CITY.roads.push({ quiet: 1, w: 150, p: [[x0,y],[x1,y]] }, { quiet: 1, w: 260, p: [[p0,py],[p1,py]] }, { quiet: 1, w: 110, p: [[p0 + 40,py],[p0 + 40,y]] });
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
  const planeHomes = () => list.map(a => ({ ...spot(a, a.apron[0] + 600), yaw: -Math.PI / 2 }));
  const heliHomes = () => list.map(a => ({ ...spot(a, a.apron[1] - 150), yaw: -Math.PI / 2 }));
  const gate = a => a.apron[0] + 260;
  // the ticket desk, between the terminal and the apron: a kiosk and a yellow ring to stand in, on the side of the planes
  const desk = a => { const { y, terminal } = a.buildings, face = Math.sign(a.apron[2] - y); return { x: terminal - 120, y: y + face * 95, face }; };
  let where;
  const desks = () => where ||= list.map(desk).map(d => ({ x: MAP.wx(d.x), z: MAP.wz(d.y), yaw: d.face > 0 ? 0 : Math.PI }));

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
      // the ticket desk
      const { x: kx, z: kz } = desks()[list.indexOf(a)], back = kz - face * 4.2;
      part(group, box(4.6, 3, 2), 0x2f6bb0, kx, 1.5, back); part(group, box(3.8, 1.2, .2), 0xf4f2ea, kx, 2, back + face * 1);
      part(group, box(5.2, .3, 2.8), 0xffcf33, kx, 3.15, back); part(group, box(5, .25, .5), 0xe9e4d8, kx, 1.35, back + face * 1.1);
      part(group, box(4.2, 1.5, .25), 0xffcf33, kx, 4.4, back); for (const s of [-1.6, 1.6]) part(group, box(.2, 1.4, .2), 0x55586a, kx + s, 3.8, back - face * .2);
      part(group, box(2.6, .3, .1), 0x2b3a52, kx, 4.4, back + face * .16); const wing = part(group, box(.5, 1.1, .1), 0x2b3a52, kx - .1, 4.4, back + face * .16); wing.rotation.z = .5;   // a plane on the sign
      const ring = part(group, new THREE.RingGeometry(2, 2.6, 28), 0xffcf33, kx, .16, kz); ring.rotation.x = -Math.PI / 2; ring.castShadow = false;
      solids.push({ x: kx, z: back, hx: 2.4, hz: 1.1 });
      // the helicopter pad
      const pad = spot(a, p1 - 150);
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

  function airliner() {
    const g = new THREE.Group();
    part(g, new THREE.CylinderGeometry(2.2, 2.2, 17, 16), 0xf4f2ea, 0, 4, 0).rotation.x = Math.PI / 2;
    part(g, new THREE.SphereGeometry(2.2, 16, 10), 0xf4f2ea, 0, 4, 8.5).scale.z = 1.4;
    part(g, new THREE.ConeGeometry(2.2, 6, 16), 0xf4f2ea, 0, 4, -11.5).rotation.x = -Math.PI / 2;
    part(g, box(4.46, .5, 17), 0x2f6bb0, 0, 3.6, 0);
    part(g, box(3, .9, 1.2), 0x2b3a52, 0, 4.9, 10.4);
    part(g, box(24, .4, 4), 0xc9ced6, 0, 3.4, .5);
    part(g, box(9, .3, 2.4), 0xc9ced6, 0, 4.4, -11);
    part(g, box(.4, 5, 3.4), 0xd8483c, 0, 7, -11.4);
    for (const x of [-6, 6]) part(g, new THREE.CylinderGeometry(1, .85, 3.6, 12), 0x55586a, x, 2.4, 1.4).rotation.x = Math.PI / 2;
    wheels(g, [[-2.6, 0], [2.6, 0], [0, 7.5]]);
    return g;
  }

  // the scheduled flight: taxi, take off to the east, fly over, land from the west, taxi in, wait, go back
  const WAIT = 15;
  function route(from) {
    const a = list[from], b = list[1 - from];
    const [ax0, ax1, ay] = a.runway, [bx0, bx1, by] = b.runway, ap = a.apron, bp = b.apron;
    // the long way round keeps the turns wide and ends lined up with the runway
    const way = from === 0
      ? [[4300,3800,30,75],[5250,2600,80,95],[5250,-1500,98,95],[2700,-2900,85,90],[900,-3500,55,75],[700,-4050,35,60],[1500,-4050,14,45]]
      : [[4750,-4050,30,75],[4850,-3000,65,95],[4400,-500,75,95],[2600,1500,75,90],[500,2900,55,75],[300,3800,35,60],[950,3800,14,45]];
    return [ // [x, y, height, speed on the way there]
      [gate(a), ap[2], 0, 0], [ap[0] + 40, ap[2], 0, 15], [ap[0] + 40, ay, 0, 14], [ax0 + 60, ay, 0, 14], [ax1 - 500, ay, 0, 55], [ax1, ay, 9, 65],
      ...way,
      [bx0 + 150, by, 0, 30], [bx1 - 300, by, 0, 18], [bp[0] + 40, by, 0, 16], [bp[0] + 40, bp[2], 0, 14], [gate(b), bp[2], 0, 12],
    ];
  }

  // how far an undisturbed flight has got, every TICK seconds
  const TICK = .1, profiles = [];
  function profile(way) {
    if (profiles[way]) return profiles[way];
    const p = route(way), list = [];
    let v = 0, all = 0;
    for (let i = 0; i < p.length - 1; i++) {
      const len = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1], (p[i + 1][2] - p[i][2]) * 10) / 10, goal = p[i + 1][3];
      for (let d = 0; d < len;) { v += Math.sign(goal - v) * Math.min(Math.abs(goal - v), 16 * TICK); d += v * TICK; list.push(all + Math.min(d, len)); }
      all += len;
    }
    return profiles[way] = list;
  }
  // Two airliners, one at each airport, that leave together and swap places, so the next plane is never far off.
  function flights() {
    const pair = [flight(0), flight(1)];
    pair[0].partner = pair[1]; pair[1].partner = pair[0];
    // seconds until one next stands at the gate of this airport
    pair.eta = airport => Math.min(...pair.map(q => q.eta(airport)));
    return pair;
  }
  function flight(start) {
    const mesh = airliner();
    let from = start, path = route(start), leg = 0, along = 0, wait = WAIT, told = false, held = 0;
    const craft = { mesh, x: 0, y: 0, z: 0, yaw: -Math.PI / 2, v: 0, get from() { return from; }, get waiting() { return leg === 0 && wait > 0; },
      get ready() { return leg === 0 && wait < .1; } };   // about to leave, or just off
    const at = p => ({ x: MAP.wx(p[0]), z: MAP.wz(p[1]), y: p[2] });
    Object.assign(craft, at(path[0]));
    const show = () => mesh.position.set(craft.x, craft.y, craft.z);
    show(); mesh.rotation.set(0, craft.yaw, 0, 'YXZ');
    // blocked(x, z) says whether something is in the way on the ground; returns true at the moment of departure
    craft.update = (dt, blocked) => {
      let left = false;
      if (leg === 0 && wait > 0) {
        wait -= dt;
        if (wait <= 0 && !told && !craft.partner.ready) wait = .001;   // the two leave together
        if (wait > 0) return false;
        left = true; told = false; wait = 0;
      }
      const a = at(path[leg]), b = at(path[leg + 1]), goal = path[leg + 1][3];
      const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      const fx = Math.sin(craft.yaw), fz = Math.cos(craft.yaw);
      // it stops for whatever is in the way, but not for ever: people are waiting for it
      const stop = craft.y < 1 && blocked(craft.x + fx * 16, craft.z + fz * 16);
      held = stop ? held + dt : Math.max(0, held - dt * .5);
      if (stop && held < 6) craft.v = 0;
      else craft.v += Math.sign(goal - craft.v) * Math.min(Math.abs(goal - craft.v), 16 * dt);
      along += craft.v * dt;
      const t = Math.min(1, along / len);
      craft.x = a.x + (b.x - a.x) * t; craft.y = a.y + (b.y - a.y) * t; craft.z = a.z + (b.z - a.z) * t;
      const want = Math.atan2(b.x - a.x, b.z - a.z), turn = Math.atan2(Math.sin(want - craft.yaw), Math.cos(want - craft.yaw));
      craft.yaw += turn * (1 - Math.exp(-dt * (craft.y > 1 ? 1.6 : 5)));
      show();
      mesh.rotation.set(craft.y > 1 ? -Math.atan2(b.y - a.y, len) * .8 : 0, craft.yaw, craft.y > 1 ? Math.max(-.4, Math.min(.4, -turn)) : 0, 'YXZ');
      if (t === 1) {
        leg++; along = 0;
        if (leg === path.length - 1) { from = 1 - from; path = route(from); leg = 0; wait = WAIT; craft.v = 0; }
      }
      return left;
    };
    // Telling another device about the flight, and following what it tells.
    const length = i => { const a = at(path[i]), b = at(path[i + 1]); return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); };
    const flown = () => { let d = along; for (let i = 0; i < leg; i++) d += length(i); return d; };
    Object.defineProperty(craft, 'state', { get: () => [from, flown(), Math.max(0, wait), craft.v, craft.yaw].map(v => +v.toFixed(3)) });
    // how many seconds are left of the flight, once `distance` of it has been flown, and until it next stands at this airport
    const left = (way, distance) => {
      const flown = profile(way);
      let i = 0;
      while (i < flown.length && flown[i] < distance) i++;
      return (flown.length - i) * TICK;
    };
    craft.eta = airport => craft.waiting && from === airport ? 0 : (leg === 0 ? Math.max(0, wait) : 0) + left(from, flown()) + (from === airport ? WAIT + left(1 - from, 0) : 0);
    craft.follow = ([way, distance, rest, v, yaw]) => {
      const other = way !== from;
      if (other && leg === 0 && wait > WAIT - 1) return;   // just landed here, and about to land there
      if (other) { from = way; path = route(from); }
      const gap = other ? Infinity : distance - flown(), far = Math.abs(gap) > 80;
      let d = far ? distance : Math.max(0, flown() + gap * .2);
      for (leg = 0; leg < path.length - 2 && d >= length(leg); leg++) d -= length(leg);
      along = d; craft.v = v;
      if (far) craft.yaw = yaw;
      // a moment is left over, so that this device too notices it leaving
      told = !(rest > 0) && wait > 0;
      wait = rest > 0 ? rest : told ? 1e-6 : wait;
    };
    return craft;
  }

  return { strips, list, get desks() { return desks(); }, inside, floor, build, plane, helicopter, airliner, flights, planeHomes, heliHomes, SAFE };
})();
