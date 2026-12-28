// The mountain east of the countryside. Three roads spiral up it on flat terraces, with a ring round
// the foot, a loop on top and a tunnel underneath. Positions are "rug pixels" (10 px = 1 world unit).
const MOUNTAIN = (() => {
  const CX = 8400, CY = 0;
  const FOOT = 2600, CREST = 700, HIGH = 150; // foot radius, radius where full height is reached, height (world units)
  const PASS = 300;                           // distance between one level of road and the next
  const FLAT = .23, ROAD = 100;               // half the flat part of a terrace (in levels), road width
  const ARMS = 3, lead = a => a * ARMS / (Math.PI * 2); // how many levels a road has climbed by angle a

  // q counts levels: it is a whole number along the middle of the spiral roads
  const polar = (x, y) => ({ r: Math.hypot(x - CX, y - CY), a: (Math.atan2(y - CY, x - CX) + Math.PI * 2) % (Math.PI * 2) });
  const clamp = v => Math.max(0, Math.min(1, v)), ease = v => { const t = clamp(v); return t * t * (3 - 2 * t); };
  // the level of the ground: flat along every road, with a steep bank between one and the next
  const level = q => { const near = Math.round(q); return near + bank(q - near); };
  const bank = f => Math.sign(f) * .5 * ease((Math.abs(f) - FLAT) / (.5 - FLAT));

  function height(x, y) {
    const { r, a } = polar(x, y);
    if (r >= FOOT + 40) return 0;
    const u = lead(a) + level((FOOT - r) / PASS - lead(a));
    return HIGH * clamp(u * PASS / (FOOT - CREST));
  }

  // ---------- roads ----------
  const roads = [];
  const line = (from, to, step, f) => {
    const n = Math.max(2, Math.ceil(Math.abs(to - from) / step));
    return Array.from({ length: n + 1 }, (_, i) => f(from + (to - from) * i / n));
  };
  const INNER = 420; // where the spirals reach the summit loop
  const ends = Array.from({ length: ARMS }, (_, k) => {
    const start = k * Math.PI * 2 / ARMS;
    const turn = (FOOT - INNER) / PASS * Math.PI * 2 / ARMS; // angle swept from the foot to the summit
    const p = line(0, turn, .12, t => { const r = FOOT - PASS * lead(t), a = start + t; return [CX + Math.cos(a) * r, CY + Math.sin(a) * r]; });
    roads.push({ w: ROAD, p });
    return { a: start + turn, start };
  });
  const spoke = (a, r) => [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
  const ring = (r, w) => ({ w, p: line(0, Math.PI * 2, 130 / r, a => [CX + Math.cos(a) * r, CY + Math.sin(a) * r]) });
  roads.push(ring(FOOT + 150, 110), ring(300, 90));
  for (const e of ends) {
    // from the spiral in to the summit loop, and out from its foot to the ring road
    roads.push({ w: ROAD, p: line(INNER, 300, 40, r => spoke(e.a, r)) });
    roads.push({ w: ROAD, p: [spoke(e.start, FOOT), spoke(e.start, FOOT + 75), spoke(e.start, FOOT + 150)] });
  }
  // the ways into the tunnel
  for (const side of [-1, 1]) roads.push({ w: ROAD, p: [[CX + side * FOOT, CY], [CX + side * (FOOT + 75), CY], [CX + side * (FOOT + 150), CY]] });
  CITY.roads.push(...roads,
    // from the green countryside
    { w: 100, p: [[4400,150],[5000,150],[5350,40],[5650,0]] },
    { w: 90, p: [[4800,-500],[5300,-700],[5850,-1150],[6450,-1960]] });

  const flat = CITY.height;
  CITY.height = (x, y) => Math.max(flat(x, y), height(x, y));

  // too steep to drive or walk up
  const cliff = (x, y) => {
    const { r, a } = polar(x, y);
    if (r > FOOT || r < 280) return false;
    const h = height(x, y);
    if (h <= 0 || h >= HIGH) return false;
    const q = (FOOT - r) / PASS - lead(a), f = q - Math.round(q);
    return Math.abs(f) > FLAT + .04;
  };

  // ---------- the tunnel ----------
  // straight under the summit at ground level, from the west side of the ring road to the east side
  const HALF = 55, MOUTH = 2470, ROOF = 9; // half width and reach of the covered part (rug px), height (world units)
  const inTunnel = (x, y, room = 0) => Math.abs(y - CY) < HALF + room && Math.abs(x - CX) < FOOT + 60;
  const covered = (x, y) => inTunnel(x, y) && Math.abs(x - CX) < MOUTH;
  const tunnel = [[CX - FOOT - 150, CY], ...line(CX - FOOT, CX + FOOT, 150, x => [x, CY]), [CX + FOOT + 150, CY]];

  // cuts the ground away where it would block the way in: at is a ground sheet, cx and cz where its middle is
  function carve(sheet, cx, cz, wx, wz) {
    const p = sheet.attributes.position, index = sheet.index.array, keep = [];
    for (let i = 0; i < index.length; i += 3) {
      const tri = [index[i], index[i + 1], index[i + 2]];
      const x = cx + (p.getX(tri[0]) + p.getX(tri[1]) + p.getX(tri[2])) / 3, z = cz - (p.getY(tri[0]) + p.getY(tri[1]) + p.getY(tri[2])) / 3;
      const low = Math.min(...tri.map(v => p.getZ(v))), high = Math.max(...tri.map(v => p.getZ(v)));
      const inStrip = Math.abs(z - wz(CY)) < HALF / 10 + 1.8 && Math.abs(x - wx(CX)) < FOOT / 10 + 2;
      if (!(inStrip && high > .3 && low < ROOF + 1)) keep.push(...tri);
    }
    sheet.setIndex(keep);
  }

  // ---------- painting ----------
  const bands = [[0, [156,198,134]], [.25, [132,170,112]], [.45, [160,150,118]], [.65, [150,150,156]], [.8, [222,228,236]], [1, [244,247,252]]];
  const colour = t => {
    const i = Math.max(1, bands.findIndex(b => b[0] >= t)), [t0, c0] = bands[i - 1], [t1, c1] = bands[i];
    return c0.map((v, k) => v + (c1[k] - v) * clamp((t - t0) / (t1 - t0)));
  };
  let skin;
  function paint(ctx) {
    const R = FOOT + 40, step = 12;
    if (!skin) {
      skin = document.createElement('canvas');
      skin.width = skin.height = Math.ceil(R * 2 / step);
      const g = skin.getContext('2d'), img = g.createImageData(skin.width, skin.height);
      for (let j = 0; j < skin.height; j++) for (let i = 0; i < skin.width; i++) {
        const x = CX - R + (i + .5) * step, y = CY - R + (j + .5) * step, d = Math.hypot(x - CX, y - CY);
        if (d > R) continue;
        // banks are shaded, so that the levels stand out
        const shade = cliff(x, y) ? .78 : 1;
        img.data.set([...colour(height(x, y) / HIGH).map(v => v * shade), 255], (j * skin.width + i) * 4);
      }
      g.putImageData(img, 0, 0);
    }
    ctx.drawImage(skin, CX - R, CY - R, skin.width * step, skin.height * step);
  }

  // ---------- 3D ----------
  function build(k) {
    const { add, box, cyl, cone, ball, circle, house, pine, wx, wz } = k;
    const H = CITY.height;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0, tries = 0; i < 420 && tries < 4000; tries++) {
      const a = rnd() * Math.PI * 2, r = 450 + rnd() * (FOOT - 450), x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r;
      if (!cliff(x, y) || inTunnel(x, y, 90)) continue;
      i++;
      if (H(x, y) < HIGH * .65 && rnd() < .75) pine(x, y, .8 + rnd() * .7);
      else { const size = .7 + rnd() * 1.4; add(ball(size), H(x, y) > HIGH * .75 ? 0xe4e8f0 : 0x8f8a86, wx(x), H(x, y) + size * .2, wz(y)); }
    }
    // posts along the outer edge of the spiral roads
    for (const road of roads.slice(0, ARMS)) road.p.forEach(([x, y], i) => {
      if (i % 2) return;
      const d = Math.hypot(x - CX, y - CY), px = CX + (x - CX) * (d + 62) / d, py = CY + (y - CY) * (d + 62) / d;
      if (H(px, py) > 2 && d > 500) add(box(.5, 1.4, .5), i % 4 ? 0xf4f2ea : 0xd8483c, wx(px), H(px, py) + .6, wz(py));
    });
    // the tunnel: a floor, two walls, a roof, lamps and a frame round each mouth
    const flat = (w, h, d, color, x, y, z) => {
      const m = new THREE.Mesh(box(w, h, d), new THREE.MeshBasicMaterial({ color }));
      m.position.set(x, y, z); k.scene.add(m);
    };
    const mid = wx(CX), z = wz(CY), half = HALF / 10, long = (FOOT + 20) / 5, roofed = MOUTH / 5;
    flat(long, .1, half * 2 + 3, 0x55586a, mid, .02, z);
    for (let x = -long / 2 + 3; x < long / 2; x += 9) flat(4, .05, .35, 0xf4f4f4, mid + x, .1, z);
    for (const side of [-1, 1]) {
      flat(long, ROOF, 1.4, 0x6b6874, mid, ROOF / 2, z + side * (half + .7));
      flat(roofed, .25, .15, 0xf2c230, mid, 1.4, z + side * (half - .05));
    }
    flat(roofed, 1, half * 2 + 2.8, 0x4a4753, mid, ROOF + .5, z);
    for (let x = -roofed / 2 + 5; x < roofed / 2; x += 14) flat(2.4, .2, 1.2, 0xfff3b0, mid + x, ROOF - .1, z);
    for (const end of [-1, 1]) {
      const x = mid + end * roofed / 2;
      // a stone front with a pointed top, so that the way in can be seen from far off
      flat(1.6, 7, half * 2 + 18, 0x8f8b86, x, ROOF + 4, z);
      flat(1.8, 3, half * 2 + 4, 0x8f8b86, x, ROOF + 8.8, z);
      for (const side of [-1, 1]) flat(1.6, ROOF + .5, 7.5, 0x8f8b86, x, ROOF / 2, z + side * (half + 5.3));
      flat(2, 1.4, half * 2 + 6, 0xd9d5c8, x, ROOF + 1.2, z);
      for (const side of [-1, 1]) flat(2, ROOF, 1.8, 0xd9d5c8, x, ROOF / 2, z + side * (half + 1));
      flat(.2, .7, half * 2, 0xf2c230, x + end * .75, ROOF + .6, z);
    }
    // the summit: a lodge, a flag and a beacon
    const top = H(CX, CY);
    add(box(10, 5, 8), 0x8a5b43, wx(CX), top + 2.5, wz(CY));
    add(cone(8, 4, 4), 0xb8483a, wx(CX), top + 7, wz(CY)).rotation.y = Math.PI / 4;
    circle(CX, CY, 6.5);
    add(cyl(.2, .2, 14), 0xdddddd, wx(CX + 150), top + 7, wz(CY));
    add(box(5, 3, .2), 0xd8483c, wx(CX + 150) + 2.6, top + 12.5, wz(CY));
    // a few cabins at the foot
    for (const a of [.4, 1.3, 3.6, 5.5]) { const x = CX + Math.cos(a) * (FOOT + 320), y = CY + Math.sin(a) * (FOOT + 320); house(x, y, 0x8a5b43, 0xa85a48, 7, 6, 4); }
  }

  return { CX, CY, FOOT, HIGH, ROOF, HALF, MOUTH, roads, tunnel, height, cliff, inTunnel, covered, carve, paint, build };
})();
