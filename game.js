(() => {
  const $ = id => document.getElementById(id);
  const store = {
    get: k => { try { return localStorage.getItem('toycity:' + k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem('toycity:' + k, v); } catch {} },
  };

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); }
  catch { LOADING.failed(I18N.t('noGl')); return; }
  let sharp = Math.min(devicePixelRatio, 2); renderer.setPixelRatio(sharp);
  // the paintings of the land are thrown away once the graphics chip has them, so should it lose them the game starts again, where one was
  $('view').addEventListener('webglcontextrestored', () => location.reload());
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfd9ea);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8a70, 1.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d8, 1.7);
  sun.position.set(-70, 140, 60);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 20, far: 340 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -.001;
  scene.add(sun, sun.target);

  // the ground: painted sheets over the first city and its countryside, raised where there are hills; those of the other cities are in cities.js
  const home = CITY.bounds, B = CITIES.bounds, spanX = B.x1 - B.x0, spanY = B.y1 - B.y0;
  const edge = { x0: MAP.wx(B.x0), x1: MAP.wx(B.x1), z0: MAP.wz(B.y0), z1: MAP.wz(B.y1) };
  const midX = MAP.wx((home.x0 + home.x1) / 2), midZ = MAP.wz((home.y0 + home.y1) / 2);
  CITY.level(MAP.roads); RIVER.raise();
  const ground = (x, z) => CITY.height(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2);
  // what is road (1) and what is water (2, and 4 and 8 for its kind, see map.js), a byte for every 4 by 4 pixels: one sheet for each of the cities, one for the rest
  const maskOf = ([x0, y0, x1, y1], paint) => {
    const c = document.createElement('canvas'), w = c.width = Math.ceil((x1 - x0) / 4), h = c.height = Math.ceil((y1 - y0) / 4), g = c.getContext('2d', { willReadFrequently: true }), data = new Uint8Array(w * h);
    g.scale(.25, .25); g.translate(-x0, -y0); paint(g);
    for (let y = 0; y < h; y += 256) { const n = Math.min(256, h - y), d = new Uint32Array(g.getImageData(0, y, w, n).data.buffer), k = y * w, end = w * n; for (let i = 0; i < end; i++) { const v = d[i]; data[k + i] = (v >> 7 & 1) | (v >> 14 & 2) | (v >> 21 & 4) | (v >> 19 & 8); } }
    c.width = c.height = 0;   // phones are short of room for pictures
    return { x0, y0, w, h, data };
  };
  const landMask = maskOf([home.x0, home.y0, home.x1, home.y1], MAP.mask), cityMasks = new Map(CITIES.list.map(c => [c, maskOf(c.region, g => CITIES.mask(g, c))]));
  const sample = (x, z, bit) => {
    const px = x * 10 + MAP.W / 2, py = z * 10 + MAP.H / 2, m = cityMasks.get(CITIES.at(px, py)) || landMask, i = Math.floor((px - m.x0) / 4), j = Math.floor((py - m.y0) / 4);
    return i >= 0 && j >= 0 && i < m.w && j < m.h ? (m.data[j * m.w + i] & bit) > 0 : bit === 2;      // further out there is only sea
  };
  // how deep the water is somewhere: 0 on land and at the shore, 1 where the deep begins
  WATER.chart(B, [landMask, ...cityMasks.values()]);
  const depthAt = (x, z) => sample(x, z, 2) ? Math.max(.02, WATER.depth(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2)) : 0;
  // painted sheets: the city in detail, the plainer countryside at half the resolution
  const limit = Math.min(renderer.capabilities.maxTextureSize, 4096);
  const rugs = [];
  for (const [x0, y0, x1, y1, detail] of [[-900, -900, 2900, 2700, 1.1], [-500, -4650, 5200, -900, .5], [-900, -1700, -500, -900, .5], [-2400, -3700, -900, -1800, 1], [-900, -3700, -500, -1700, 1], [2900, -900, 5200, 2700, .5], [-900, 2700, 5200, 4450, .5], [5200, -3200, 11500, 3200, .6], [5200, -5200, 8800, -3200, .5], [5200, 3200, 10000, 7600, .5], [-3700, -1800, -900, 2900, .8], CARNIVAL.SHEET, SPACE.SHEET]) {
    const w = x1 - x0, h = y1 - y0, scale = Math.min(detail, limit / w, limit / h);
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(w * scale); canvas.height = Math.floor(h * scale);
    const paint = canvas.getContext('2d');
    paint.scale(canvas.width / w, canvas.height / h); paint.translate(-x0, -y0); MAP.paint(paint);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace; texture.onUpdate = () => { canvas.width = canvas.height = 1; };   // many megabytes less to keep
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const sheet = new THREE.PlaneGeometry(w / 10, h / 10, Math.round(w / 20), Math.round(h / 20));
    const cx = MAP.wx((x0 + x1) / 2), cz = MAP.wz((y0 + y1) / 2), points = sheet.attributes.position;
    for (let i = 0; i < points.count; i++) { const x = cx + points.getX(i), z = cz - points.getY(i); const px = x * 10 + MAP.W / 2, py = z * 10 + MAP.H / 2; points.setZ(i, MOTO.sunk(px, py) ? -5 : ground(x, z) - (DIGGER.sunk(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2) ? 5 : 0)); }
    sheet.computeVertexNormals();
    if (x1 > MOUNTAIN.CX) MOUNTAIN.carve(sheet, cx, cz, MAP.wx, MAP.wz);
    const rug = new THREE.Mesh(sheet, new THREE.MeshLambertMaterial({ map: texture }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(cx, 0, cz); rug.receiveShadow = true; rug.userData.ground = true; scene.add(rug); rugs.push(rug);
  }
  const detail = DETAIL.make(scene, rugs, renderer.shadowMap);
  // open under the digging ground, so that the pits there stay dry
  const seaShape = new THREE.Shape([[-2700, -2700], [2700, -2700], [2700, 2700], [-2700, 2700]].map(p => new THREE.Vector2(...p))), { x0: digX, x1: digX1, y0: digY, y1: digY1 } = DIGGER.AREA;
  seaShape.holes.push(new THREE.Path([[digX, digY], [digX, digY1], [digX1, digY1], [digX1, digY]].map(([x, y]) => new THREE.Vector2(MAP.wx(x), -MAP.wz(y)))));
  const floor = new THREE.Mesh(new THREE.ShapeGeometry(seaShape), new THREE.MeshLambertMaterial({ map: WATER.open(B) })); // open sea beyond the painted sheets
  { const p = floor.geometry.attributes.position, uv = floor.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - edge.x0) / (edge.x1 - edge.x0), (p.getY(i) + edge.z1) / (edge.z1 - edge.z0)); }
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.3; scene.add(floor);

  const steep = (x, z) => MOUNTAIN.cliff(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2) || VOLCANO.cliff(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2);
  // anything in the air stays above this near the volcano; 0 elsewhere
  const heat = (x, z) => VOLCANO.ceiling(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2);
  // and planes this high over the towers of the other cities
  const towers = (x, z) => CITIES.clear(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2);
  // in the tunnel, at ground level: under the mountain and not on top of it
  const inTunnel = (x, z, y) => y < MOUNTAIN.ROOF && MOUNTAIN.inTunnel(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2);
  const covered = (x, z, y) => y < MOUNTAIN.ROOF && MOUNTAIN.covered(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2);
  const onRoad = (x, z) => sample(x, z, 1), inSea = (x, z) => sample(x, z, 2);

  const { solids, glow, animations } = MAP.build(scene);
  const cities = CITIES.make({ scene, height: ground, aniso: renderer.capabilities.getMaxAnisotropy(), lang: I18N.lang });
  solids.push(...cities.solids); glow.push(...cities.glow);
  const sky = DAYNIGHT.make(scene, sun, hemi, glow);
  // the game starts at 8 in the morning and remembers the time
  const saved = parseFloat(store.get('time'));
  let hour = saved >= 0 && saved < 24 ? saved : 8, day = Math.max(0, Math.min(1e6, Math.floor(+store.get('day')) || 0)), saveIn = 0;
  // `gone` hours later, or earlier; the day goes along
  const passTime = gone => { const all = Math.max(0, day * 24 + hour + gone); day = Math.floor(all / 24); hour = all % 24; };
  // where it snows instead of raining: the north, and high up
  const coldAt = (x, z, y = 0) => z * 10 + MAP.H / 2 < -1500 && !BASEBALL.warm(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2) || y > 45 ? 1 : 0;

  // how big things are drawn next to the buildings, and how much slower the smaller cars go
  const CAR = .6, MAN = .5, RAIL = .65, PLANE = .75, HELI = .7, LINER = .85, PACE = .75;

  // ---------- elevated roads ----------
  solids.push(...VIADUCT.build(scene, CARS.list.map(c => c.spot)));
  // the railway, with its pillars where nothing else stands or passes: no road, no parking space, no ship and no race
  const nearLine = (pts, px, py, d) => pts.some(([x, y], i) => { if (!i) return false; const [u, v] = pts[i - 1], a = x - u, b = y - v, t = Math.max(0, Math.min(1, ((px - u) * a + (py - v) * b) / (a * a + b * b || 1))); return Math.hypot(u + a * t - px, v + b * t - py) < d; });
  const overWater = (px, py) => !PORTS.lanes.some(lane => nearLine(lane, px, py, 78)) && !JETSKI.ROUTES.some(q => nearLine([...q.gates, q.gates[0]], px, py, 62)) && !CITIES.BRIDGES.some(b => Math.abs(px - b.x) < 90 && py > b.y0 && py < b.y1) && !CITY.piers.some(([x, y, w, h]) => px > x - 25 && px < x + w + 25 && py > y - 25 && py < y + h + 25);
  solids.push(...RAILWAY.build(scene, { ground, pillars: (px, py) => {
    const x = MAP.wx(px), z = MAP.wz(py);
    return overWater(px, py) && ![[0, 0], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]].some(([a, b]) => onRoad(x + a, z + b)) && !CARS.list.some(({ spot }) => Math.hypot(px - spot[0], py - spot[1]) < 90) && !(px > 480 && px < 1075 && py > 1590 && py < 2090)
      && !EXPRESS.STOPS.some(q => Math.hypot(px - q.door[0], py - q.door[1]) < 60) && !solids.some(s => s.r !== undefined ? Math.hypot(s.x - x, s.z - z) < s.r + 1.6 : Math.abs(s.x - x) < s.hx + 1.6 && Math.abs(s.z - z) < s.hz + 1.6);
  } }));
  solids.push(...AIRPORTS.build(scene));
  const lent = {
    scene, solids, sfx: SFX, t: I18N.t, hint: s => hint(s), store, me: () => NET.me, crew: () => crew.filter(f => f.here), clock: () => transit.clock, send: m => NET.send(m), get ethan() { return ethan; },
    riding: () => { clearKeys(); snap = true; },
    walkers: () => [ethan.mesh, ...crew.filter(f => f.here).map(bodyOf), quests.bud.mesh, ...quests.folk.filter(p => p.mesh && !NPCS.list[p.key].alien).map(p => p.mesh)].filter(Boolean),
  };
  lent.missions = () => quests.score;
  const space = SPACE.make(lent), fair = SPACE.join(CARNIVAL.make(lent), space);
  // the height of whatever stands in each 3 unit square
  const CELL = 3, cols = Math.ceil((edge.x1 - edge.x0) / CELL), tops = new Float32Array(cols * Math.ceil((edge.z1 - edge.z0) / CELL));
  {
    scene.updateMatrixWorld(true);
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], col = x => Math.floor((x - edge.x0) / CELL), row = z => Math.floor((z - edge.z0) / CELL);
    scene.traverse(m => {
      if (!m.isMesh || m.userData.ground) return;
      const at = m.geometry.attributes.position, index = m.geometry.index, n = index ? index.count : at.count;
      for (let i = 0; i + 2 < n; i += 3) {
        v.forEach((p, k) => p.fromBufferAttribute(at, index ? index.getX(i + k) : i + k).applyMatrix4(m.matrixWorld));
        const [a, b, c] = v, high = Math.max(a.y, b.y, c.y);
        if (high < 1) continue;
        for (let z = row(Math.min(a.z, b.z, c.z)); z <= row(Math.max(a.z, b.z, c.z)); z++)
          for (let x = col(Math.min(a.x, b.x, c.x)); x <= col(Math.max(a.x, b.x, c.x)); x++)
            if (x >= 0 && z >= 0 && x < cols && z * cols + x < tops.length) tops[z * cols + x] = Math.max(tops[z * cols + x], high);
      }
    });
    for (const [x0, x1, z0, z1, high] of cities.tops) for (let z = row(z0); z <= row(z1); z++) for (let x = col(x0); x <= col(x1); x++) if (x >= 0 && x < cols && tops[z * cols + x] < high) tops[z * cols + x] = high;
  }
  // the lowest a helicopter can come down around a spot
  const topAt = (x, z) => [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].reduce((h, [dx, dz]) =>
    Math.max(h, ground(x + dx, z + dz), tops[Math.floor((z + dz - edge.z0) / CELL) * cols + Math.floor((x + dx - edge.x0) / CELL)] || 0), 0);

  // is there nothing in the way between two places? As far as the heights of what stands there tell
  const inSight = (from, to) => { const n = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 3); for (let i = 1; i <= n; i++) { const f = i / n; if (topAt(from.x + (to.x - from.x) * f, from.z + (to.z - from.z) * f) > from.y + (to.y - from.y) * f) return false; } return true; };
  const fireworks = FIREWORKS.make({ scene, clear: inSight, sfx: SFX, greet: year => { hint(I18N.t('newYear', { year })); MISSIONS.note('newyear'); } });
  const rooms = INTERIORS.make({ scene, ground, solids, sfx: SFX, t: I18N.t });
  // what something at height `from` stands on: the highway if it is on it, the ground if not
  const onDeck = (x, z, from) => { const d = VIADUCT.deck(x, z); return d && Math.abs(d.h - from) < 2.5 && Math.abs(d.off) <= d.half + .3 ? d : null; };
  let platforms = null;   // those of the express, high over the water
  const surface = (x, z, from) => { if (from < -1000) return SPACE.floor(x, z); if (from < -80) return INTERIORS.Y; if (from < -30) return transit.DEEP; if (platforms && platforms.on(x, z, from)) return platforms.DECK; const halt = platforms && transit.aloft(x, z, from); if (halt) return halt.y + .12; const d = onDeck(x, z, from); return d ? d.h : inTunnel(x, z, from) ? 0 : ground(x, z); };
  // what stands near a place, looked up in squares of 24 units
  const SQ = 24, squares = new Map(), NONE = []; let counted = 0;
  function around(x, z) {
    for (; counted < solids.length; counted++) { const s = solids[counted], a = (s.r ?? s.hx) + 6, b = (s.r ?? s.hz) + 6; for (let i = Math.floor((s.x - a) / SQ); i <= Math.floor((s.x + a) / SQ); i++) for (let j = Math.floor((s.z - b) / SQ); j <= Math.floor((s.z + b) / SQ); j++) { const k = i * 4096 + j; (squares.get(k) || squares.set(k, []).get(k)).push(s); } }
    return squares.get(Math.floor(x / SQ) * 4096 + Math.floor(z / SQ)) || NONE;
  }
  // guard rails up there, and a solid wall beside the low part of a ramp
  function fence(o, width, reach) {
    if (inTunnel(o.x, o.z, o.y)) {
      const off = o.z - MAP.wz(MOUNTAIN.CY), room = MOUNTAIN.HALF / 10 - width;
      if (Math.abs(off) <= room) return false;
      o.z -= off - Math.sign(off) * room;
      return true;
    }
    const d = VIADUCT.deck(o.x, o.z);
    if (!d) return false;
    if (d.h > 1.2 && Math.abs(d.h - o.y) < 2.5 && Math.abs(d.off) < d.half + 1.5) {
      const room = d.half - width;
      if (Math.abs(d.off) <= room) return false;
      const by = d.off - Math.sign(d.off) * room; o.x -= by * d.nx; o.z -= by * d.nz;
      // a car that only grazes the rail is led along it
      if (o.info && Math.abs(o.v) > 2) { const way = o.yaw + (o.v < 0 ? Math.PI : 0), on = Math.sign(Math.sin(way) * d.nz - Math.cos(way) * d.nx) || 1, to = Math.atan2(d.nz * on, -d.nx * on), off = Math.atan2(Math.sin(to - way), Math.cos(to - way)); if (Math.abs(off) < .8) { o.yaw += off * .14; o.grazed = true; return false; } }
      return true;
    }
    if (d.h - o.y >= 2.5 && d.h < 4.2 && Math.abs(d.off) < d.half + reach) {
      const by = Math.sign(d.off || 1) * (d.half + reach) - d.off; o.x += by * d.nx; o.z += by * d.nz;
      return true;
    }
    return false;
  }

  // ---------- the trains ----------
  // the line they run on is in railway.js; distances along it are world units
  const trackLength = RAILWAY.long;
  const coupled = colors => colors.map((color, i) => {
    const g = new THREE.Group(), m = c => new THREE.MeshLambertMaterial({ color: c });
    const part = (geo, c, x, y, z) => { const o = new THREE.Mesh(geo, m(c)); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    part(new THREE.BoxGeometry(4, 1, 7), 0x33333d, 0, 1.3, 0);
    if (i === 0) {
      part(new THREE.CylinderGeometry(1.6, 1.6, 4.4, 14), color, 0, 3.3, 1).rotation.x = Math.PI / 2;
      part(new THREE.BoxGeometry(3.8, 3.8, 2.4), color, 0, 3.7, -2.2);
      part(new THREE.CylinderGeometry(.6, .45, 1.8, 10), 0x22222a, 0, 5.5, 2.2);
    } else part(new THREE.BoxGeometry(3.8, 2.8, 6.4), color, 0, 3.2, 0);
    for (const x of [-1.8, 1.8]) for (const z of [-2.3, 2.3]) part(new THREE.CylinderGeometry(.8, .8, .5, 12), 0x17171b, x, .8, z).rotation.z = Math.PI / 2;
    g.scale.setScalar(RAIL); scene.add(g);
    return g;
  });
  // the engine and the wagons of each train
  const LIVERY = [[0xc23b30, 0x3a7ac0, 0xf2b020, 0x4a9a68, 0x9a5ac0], [0x2f6fd0, 0xf08a24, 0xf4efe4, 0xd8483c, 0x2fa8a0], [0x2c7a4f, 0xf4efe4, 0xc23b30, 0xf2b020, 0x3a7ac0], [0xe8a41c, 0x2b3a52, 0x4a9a68, 0xf4efe4, 0xc23b30], [0x6a4aa8, 0xf2b020, 0x2fa8a0, 0xf08a24, 0xf4efe4], [0x1f8f96, 0xd8483c, 0xf4efe4, 0x2f6fd0, 0xf08a24], [0x2b3a52, 0xd8483c, 0xd8483c, 0xf4efe4, 0xf4efe4]];
  // d: how far along the line its front is; conductor: whether this device runs it; plan: where it is in its timetable
  const trains = Array.from({ length: RAILWAY.TRAINS }, (_, n) => ({ n, d: n * trackLength / RAILWAY.TRAINS, x: 0, y: 0, z: 0, yaw: 0, v: 0, waiting: false, conductor: true, byHand: false, plan: {}, circles: [], wagons: coupled(LIVERY[n % LIVERY.length]) }));
  const isTrain = q => trains.includes(q), trainCircles = [];
  const ahead = new THREE.Vector3(), back = new THREE.Vector3();
  const GAP = 8 * RAIL, TAIL = GAP * (trains[0].wagons.length - 1), BRAKE = 30, HAND = 56;
  const along = d => ((d % trackLength) + trackLength) % trackLength;
  // how far it is from the front of one train to the front of the next
  const follows = train => Math.min(...trains.map(q => q === train ? trackLength : along(q.d - train.d)));

  // how far the line is free, from either end of a train in direction `dir`, looking no further than `reach`
  function lineFree(train, dir, reach) {
    const from = dir > 0 ? train.d : train.d - TAIL;
    let free = Infinity;
    for (const o of trains) if (o !== train) free = Math.min(free, along(dir > 0 ? o.d - TAIL - from : from - o.d) - 4);
    RAILWAY.at(from, ahead);
    // whoever stands on a platform is out of its way
    const onFoot = [player === ethan && !pillion && ethan, ...afoot()].filter(o => o && transit.onPlatform(o) < 0);
    const others = fleet.concat(onFoot, transit.buses, traffic.cars).filter(o => Math.hypot(o.x - ahead.x, o.z - ahead.z) < reach + 6);
    if (others.length) for (let d = 4; d <= reach && d < free; d += 2) {
      RAILWAY.at(from + dir * d, ahead);
      const h = RAILWAY.high(from + dir * d);
      if (others.some(o => Math.abs(o.y - h) < 4 && Math.hypot(o.x - ahead.x, o.z - ahead.z) < 3.5)) return d;
    }
    return free;
  }

  // With friends, one device runs a train and the others follow: that of whoever got on first or, when it runs on its
  // own, the host's. If the line to the others goes quiet everyone carries on by themselves.
  function chooseConductor(train) {
    const riders = crew.filter(f => f.here && f.carried === 't' && f.train === train.n && !NET.quietOf(f.seat));
    if (!NET.on || NET.quiet) train.conductor = true;
    else if (player !== train) train.conductor = !riders.length && NET.hosting;
    // whoever runs it already goes on, unless a lower seat says the same; with nobody at it the lowest seat takes over
    else if (train.conductor) train.conductor = !riders.some(f => f.drives && f.seat < NET.me);
    else train.conductor = !riders.some(f => f.drives || f.seat < NET.me);
  }
  // what the device that runs it says about the train
  function followTrain(train, [d, v, waiting]) {
    if (train.conductor) return;
    const gap = ((d - train.d) % trackLength + trackLength * 1.5) % trackLength - trackLength / 2;
    train.d = along(train.d + (Math.abs(gap) > 40 ? gap : gap * .25));
    train.v = v; train.waiting = !!waiting;
  }

  // Whoever gets on is a passenger at first: the train goes on by itself, from platform to platform, until ▲ or ▼ is touched.
  let spread = false;
  function runTrains(dt) {
    if (!spread) { spread = true; trains.forEach((q, i) => { q.d = transit.railStarts[i]; }); }
    trainCircles.length = 0;
    for (const train of trains) runTrain(train, dt);
  }
  function runTrain(train, dt) {
    let auto = null;
    if (player !== train) train.byHand = false;
    chooseConductor(train);
    if (!train.conductor) {
      // it keeps the speed it was last told
    } else if (player === train && (train.byHand = train.byHand || keys.up || keys.down)) {
      transit.release(train.plan);
      // ridden: the arrows work the throttle and the brake, and the track does the steering; it slows down for the bends by itself
      if (keys.up) train.v += (train.v < 0 ? 24 : 9) * dt;
      else if (keys.down) train.v -= (train.v > 0 ? 24 : 7) * dt;
      else train.v -= Math.sign(train.v) * Math.min(Math.abs(train.v), 3 * dt);
      const most = Math.min(HAND, RAILWAY.top(train.d) * 1.25); if (train.v > most) train.v = Math.max(most, train.v - 40 * dt);
      train.v = Math.max(-10, train.v);
    } else {
      // on its own it also waits for Rethan beside it, so that he can climb aboard
      const near = [player === ethan && !pillion && ethan, ...afoot()].some(o => o && transit.onPlatform(o) < 0 && train.circles.some(c => Math.abs(c.y - o.y) < 4 && Math.hypot(o.x - c.x, o.z - c.z) < 6));
      if (near) { train.v = Math.max(0, train.v - BRAKE * 1.5 * dt); transit.release(train.plan); }
      else { const next = transit.drive(dt, train.plan, train.d, train.v, follows(train) / RAILWAY.FAST * 1.7); auto = next.s; train.v = next.v; }
    }
    if (train.conductor) {
      // it brakes for whatever is on the line, and stands still right before it
      const dir = train.v < 0 ? -1 : 1, free = lineFree(train, dir, 14 + train.v * train.v / (2 * BRAKE)), most = Math.sqrt(2 * BRAKE * Math.max(0, free - 9));
      train.waiting = free < 10;
      if (train.waiting) { train.v = 0; auto = null; transit.release(train.plan); }
      else if (Math.abs(train.v) > most) { train.v = dir * most; auto = null; }
    }
    train.d = auto !== null ? auto : along(train.d + train.v * dt);

    train.circles.length = 0;
    const seen = transit.near(train);
    train.wagons.forEach((w, i) => {
      const d = train.d - i * GAP;
      RAILWAY.at(d + 2.5 * RAIL, ahead); RAILWAY.at(d - 2.5 * RAIL, back);
      const up = RAILWAY.high(d + 2.5 * RAIL), low = RAILWAY.high(d - 2.5 * RAIL);
      w.position.addVectors(ahead, back).multiplyScalar(.5);
      w.position.y = (up + low) / 2;
      w.rotation.set(-Math.atan((up - low) / (5 * RAIL)), Math.atan2(ahead.x - back.x, ahead.z - back.z), 0, 'YXZ');
      w.visible = seen;
      train.circles.push({ x: ahead.x, y: up, z: ahead.z, r: 2 * RAIL, of: train }, { x: back.x, y: low, z: back.z, r: 2 * RAIL, of: train });
    });
    trainCircles.push(...train.circles);
    const engine = train.wagons[0];
    Object.assign(train, { x: engine.position.x, y: engine.position.y, z: engine.position.z, yaw: engine.rotation.y });
  }

  // barriers at the level crossings
  const crossings = CROSSINGS.make(scene, { ground, onRoad });
  solids.push(...crossings.posts);
  // ---------- platforms, buses and the subway ----------
  const transit = TRANSIT.make({
    scene, ground, surface, onRoad, inSea, solids, crossings, CAR, half: TAIL / 2, horn: q => { if (player && !transit.below(followed()) && Math.hypot(q.x - followed().x, q.z - followed().z) < 60) SFX.horn(); },
    pillars: overWater,
    close: q => { const o = player ? followed() : null; return !o || (view === 'bird' ? Math.hypot(q.x - o.x, q.z - o.z) < 400 : Math.hypot(q.x - o.x, q.z - o.z) < 230); },
  });
  solids.push(...transit.solids); platforms = transit.express;
  for (let s = 0; s < platforms.long; s += 3) for (const k of [-7, -3, 0, 3, 7]) { const q = platforms.at(s, k), i = Math.floor((q.z - edge.z0) / CELL) * cols + Math.floor((q.x - edge.x0) / CELL); tops[i] = Math.max(tops[i], platforms.high(s) + 6); }
  for (const [px, py, h] of RAILWAY.dots(3)) if (h > 2) for (const dx of [-3, 0, 3]) for (const dz of [-3, 0, 3]) { const i = Math.floor((MAP.wz(py) + dz - edge.z0) / CELL) * cols + Math.floor((MAP.wx(px) + dx - edge.x0) / CELL); tops[i] = Math.max(tops[i], h + 5); }
  for (const q of transit.towers) tops[Math.floor((q.z - edge.z0) / CELL) * cols + Math.floor((q.x - edge.x0) / CELL)] = 18;
  for (const w of transit.ways) for (const dx of [-3, 0, 3]) for (const dz of [-3, 0, 3]) { const i = Math.floor((w.z + dz - edge.z0) / CELL) * cols + Math.floor((w.x + dx - edge.x0) / CELL); tops[i] = Math.max(tops[i], 11); }
  // ---------- traffic lights and stop signs ----------
  const lights = ROADS.make({ scene, ground, onRoad, inSea, solids });
  solids.push(...lights.posts);
  const runBuses = dt => transit.runBuses(dt, leads(), [...fleet, player === ethan && !pillion && ethan, ...afoot(), ...planes.filter(q => q.y < 4), ...traffic.cars.filter(q => !(q.ghost > 0))].filter(Boolean));
  // ---------- traffic ----------
  // the height of the road, for whoever never goes below a bridge
  const roadway = (x, z) => { const d = RIVER.deck(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2); return d && Math.abs(d.off) < d.half ? d.h : ground(x, z); };
  const traffic = TRAFFIC.make({ scene, ground: roadway, crossings, clock: () => transit.clock, horn: q => { if (player && !transit.below(followed()) && Math.hypot(q.x - followed().x, q.z - followed().z) < 60) SFX.horn(q.info.name === 'truck' ? 'truck' : 'sedan'); } });
  const LONG = [-1.8, 1.8], BUS = [-3, 3];
  function runTraffic(dt) {
    const eyes = player ? [followed(), ...crew.filter(f => f.here)].filter(o => !transit.below(o)) : [];
    const who = [...fleet.map(q => ({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, v: q.v, half: q.info.bike ? .9 : 1.5, ends: q.info.bike ? null : LONG, player: q === player || !!driverOf(q) })),
      ...transit.buses.map(q => ({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, v: q.v, half: 1.4, ends: BUS })), ...planes.filter(q => q.y < 4),
      ...[player === ethan && !pillion && ethan, ...afoot()].filter(Boolean).map(o => ({ x: o.x, y: o.y, z: o.z, half: 1.2 })), ...[pet, ...crew.map(f => f.companion)].filter(o => o.body && o.body.visible && !o.seated).map(o => ({ x: o.pos.x, y: o.pos.y, z: o.pos.z, half: .8 }))];
    traffic.update(dt, leads(), who, eyes, hour, starChase.live ? .4 : 1);
  }
  let bellIn = 0;
  function runCrossings(dt) {
    const who = [...fleet, player === ethan && !pillion && ethan, ...afoot(), ...transit.buses, ...traffic.cars].filter(o => o && Math.abs(o.y) < 3);
    lights.update(transit.clock);
    crossings.update(dt, trains.map(q => ({ head: q.d, tail: TAIL, v: q.waiting ? 0 : q.v })), who);
    const near = player ? 1 - crossings.ringing(followed().x, followed().z) / 45 : 0;
    if ((bellIn -= dt) <= 0 && near > 0) { bellIn = .42; SFX.bell(near); }
  }

  // all ten cars and the motorbikes sit on their spots; the chosen one is driven, the rest are parked. After them come the race cars in the pit
  const fleet = [...CARS.list, ...CARS.racers].map((info, n) => {
    const mesh = CARS.make(info);
    mesh.scale.setScalar(CAR);
    scene.add(mesh);
    const [px, py, deg] = info.spot || MOUNTAIN.pit(n - CARS.list.length);
    const home = { x: MAP.wx(px), z: MAP.wz(py), yaw: Math.PI - deg * Math.PI / 180 };
    return { info, racer: !!info.racer, mesh, home, x: home.x, y: 0, z: home.z, yaw: home.yaw, v: 0, steer: 0 };
  });
  // sit on the ground, leaning with the slope
  // the same for somebody at this height, who may be on a bridge
  const wadeAt = (x, z, y) => y > -3 && y < 1 && !onDeck(x, z, y) ? depthAt(x, z) : 0;
  const place = c => {
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    c.y = surface(c.x, c.z, c.y);
    const at = (x, z) => surface(x, z, c.y);
    const f = 3 * CAR, s = 2 * CAR;
    const front = at(c.x + fx * f, c.z + fz * f), rear = at(c.x - fx * f, c.z - fz * f);
    const left = at(c.x + fz * s, c.z - fx * s), right = at(c.x - fz * s, c.z + fx * s);
    c.slope = (front - rear) / (2 * f);
    c.mesh.position.set(c.x, Math.max(c.y, (front + rear) / 2) - Math.min(.6, 1.1 * wadeAt(c.x, c.z, c.y)), c.z);
    c.mesh.rotation.set(-Math.atan(c.slope), c.yaw, Math.atan((left - right) / (2 * s)) - (c.info.bike ? c.steer * .5 * Math.min(1, Math.abs(c.v) / 14) : 0), 'YXZ');   // a bike leans into its bends
  };
  fleet.forEach(place);

  const ferry = PORTS.make(scene), boat = ferry.boat;

  const cranes = CRANES.make(scene, ferry.ports.slice(0, 6)), rider = cranes.rider;

  // ---------- planes and helicopters ----------
  const planes = [...AIRPORTS.planeHomes(), ...AIRPORTS.heliHomes()].map((home, i) => {
    const heli = i >= AIRPORTS.list.length, mesh = (heli ? AIRPORTS.helicopter : AIRPORTS.plane)([0xd8483c, 0x3a7ac0, 0xe0559a, 0x12908a, 0xf2b020, 0x3f9a70, 0x8a4fd0, 0xe0702c][i]);
    mesh.scale.setScalar(heli ? HELI : PLANE);
    scene.add(mesh);
    mesh.position.set(home.x, 0, home.z); mesh.rotation.set(0, home.yaw, 0, 'YXZ');
    return { plane: true, heli, landed: true, info: { speed: heli ? 30 : 75 }, mesh, home, x: home.x, y: 0, z: home.z, yaw: home.yaw, v: 0, steer: 0 };
  });
  const racers = AIRRACE.homes().map(home => {
    const mesh = AIRPORTS.plane(home.color); mesh.scale.setScalar(PLANE); scene.add(mesh);
    mesh.position.set(home.x, 0, home.z); mesh.rotation.set(0, home.yaw, 0, 'YXZ');
    return { plane: true, heli: false, landed: true, info: { speed: 75, name: home.name }, mesh, home: { x: home.x, z: home.z, yaw: home.yaw }, x: home.x, y: 0, z: home.z, yaw: home.yaw, v: 0, steer: 0 };
  });
  planes.push(...racers);
  {   // one more, at the airstrip of the carnival
    const { color, ...home } = CARNIVAL.planeHome(), mesh = AIRPORTS.plane(color); mesh.scale.setScalar(PLANE); scene.add(mesh); mesh.position.set(home.x, 0, home.z); mesh.rotation.set(0, home.yaw, 0, 'YXZ');
    planes.push({ plane: true, heli: false, landed: true, info: { speed: 75 }, mesh, home, ...home, y: 0, v: 0, steer: 0 });
  }
  // planes on the ground are in the way of everything else
  const site = DIGGER.make(scene, CAR), digger = site.q;
  solids.push(...site.solids);
  let moto = null, jets = null;   // the motocross course and the jet skis, made further down
  const planeCircles = [];
  function markPlanes() {
    planeCircles.length = 0;
    for (const q of planes) if (q.y - ground(q.x, q.z) < 4) planeCircles.push({ x: q.x, y: 0, z: q.z, r: 2.8 * PLANE, of: q });
    for (const liner of liners) if (liner.y < 4) for (const k of [-6, 0, 6]) planeCircles.push({ x: liner.x + Math.sin(liner.yaw) * k, y: 0, z: liner.z + Math.cos(liner.yaw) * k, r: 3 * LINER, of: liner });
    if (moto) for (const q of moto.bikes) if (q !== player) planeCircles.push({ x: q.x, y: q.y, z: q.z, r: .5, of: q });
    if (jets) for (const q of jets.skis) if (q !== player) planeCircles.push({ x: q.x, y: 0, z: q.z, r: 1, of: q });
    // the ships, for whoever is in the water
    for (const { mesh } of ferry.ports) if (mesh.visible) for (const k of [-8, -1, 6, 11]) planeCircles.push({ x: mesh.position.x + Math.sin(mesh.rotation.y) * k, y: 0, z: mesh.position.z + Math.cos(mesh.rotation.y) * k, r: k > 10 ? 3 : 5 });
    if (digger !== player) planeCircles.push({ x: digger.x, y: digger.y, z: digger.z, r: 2.8 * CAR, of: digger });
    for (const f of afoot()) planeCircles.push({ x: f.x, y: f.y, z: f.z, r: BODY, of: f });
  }
  const flying = () => player && player.plane && (player.heli ? !player.landed : player.y > ground(player.x, player.z) + .3);
  function park(q) {
    Object.assign(q, q.home, { y: 0, v: 0, steer: 0, landed: true });
    q.mesh.position.set(q.x, 0, q.z); q.mesh.rotation.set(0, q.yaw, 0);
  }
  let told = false;
  // the scheduled flight between the two airports
  const volcano = VOLCANO.make(scene);
  let rumbleIn = 0;
  // the city's clock says when it erupts, so everybody sees it together
  // ---------- the ticklish volcano ----------
  // Whoever climbs it, or runs a car into its foot, is sneezed away: on foot into a hot spring, by car back on to the road round it.
  let flung = null, tickled = false;
  const fromCrater = o => Math.hypot(o.x - volcano.x, o.z - volcano.z) * 10;
  function sneeze(o) {
    const walks = o === ethan, a = Math.atan2(o.z - volcano.z, o.x - volcano.x); let to = null;
    if (walks) to = VOLCANO.springs.map(([x, y]) => ({ x: MAP.wx(x), z: MAP.wz(y) })).sort((p, q) => Math.hypot(p.x - o.x, p.z - o.z) - Math.hypot(q.x - o.x, q.z - o.z))[0];
    else for (let i = 0; i < 40 && !to; i++) {
      const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .07, p = { ...o, x: volcano.x + Math.cos(b) * 138, z: volcano.z + Math.sin(b) * 138, y: 0, yaw: -b };
      if (!collide(p)) to = { x: volcano.x + Math.cos(b) * 138, z: volcano.z + Math.sin(b) * 138, yaw: -b };
    }
    if (!to) return;
    flung = { o, walks, t: -1, from: { x: o.x, y: o.y || 0, z: o.z }, to, last: { x: o.x, z: o.z } };
    o.v = 0; o.steer = 0; if (o.skew) o.skew = o.slick = 0; SFX.sniff();
  }
  // t runs from -1 to 0 while it draws its breath, then from 0 to 1 in the air
  function fling(dt) {
    if (flung.tow) return haul(dt);
    const { o, walks, from, to, last } = flung, m = o.mesh, was = flung.t;
    // put somewhere else in the meantime, by a game that starts or by the player
    if (Math.hypot(o.x - last.x, o.z - last.z) > .5) { flung = null; m.rotation.set(0, o.yaw, 0); return false; }
    flung.t += dt / (was < 0 ? 1 : 2.9);
    const t = flung.t, look = Math.atan2(volcano.x - o.x, volcano.z - o.z);
    volcano.watch(o, t < 0 && t > -.45);
    if (t < 0) {
      o.yaw += Math.atan2(Math.sin(look - o.yaw), Math.cos(look - o.yaw)) * (1 - Math.exp(-dt * 8));
      const shake = (1 + t) * .16; m.position.set(o.x + (Math.random() - .5) * shake, o.y + Math.random() * shake, o.z + (Math.random() - .5) * shake); m.rotation.set(0, o.yaw, 0);
      if (walks) ETHAN.pose(m, Math.sin(t * 30) * .5);
      return true;
    }
    if (was < 0) { if (walks) MISSIONS.note('sneeze'); SFX.achoo(); volcano.blast(from.x, from.y, from.z); hint(I18N.t('achoo')); NET.send({ t: 'achoo', p: [from.x, from.y, from.z].map(v => +v.toFixed(2)) }); }
    const k = Math.min(1, t), end = walks ? ground(to.x, to.z) : 0;
    o.x = last.x = from.x + (to.x - from.x) * k; o.z = last.z = from.z + (to.z - from.z) * k;
    o.y = from.y + (end - from.y) * k + 4 * 34 * k * (1 - k);
    // it keeps facing the volcano, and tumbles over and over
    const face = walks || k < .6 ? Math.atan2(volcano.x - o.x, volcano.z - o.z) : to.yaw; o.yaw += Math.atan2(Math.sin(face - o.yaw), Math.cos(face - o.yaw)) * (1 - Math.exp(-dt * 5));
    const lift = walks ? 1.2 : .6, over = -Math.PI * 2 * (walks ? 3 : 2) * k * k * (3 - 2 * k), up = new THREE.Vector3(0, lift, 0);
    m.rotation.set(over, o.yaw, 0, 'YXZ'); up.applyQuaternion(m.quaternion); m.position.set(o.x - up.x, o.y + lift - up.y, o.z - up.z);
    if (walks) ETHAN.pose(m, Math.sin(t * 60) * 1.4);
    if ((flung.puff = (flung.puff || 0) + dt) > .05) { flung.puff = 0; volcano.puff(o.x, o.y + 1, o.z, .7); }
    if (k < 1) return true;
    flung = null; o.v = 0; volcano.watch(null);
    if (walks) { ethan.stride = ethan.swing = 0; ETHAN.pose(m, 0); bump(ethan); placeEthan(); SFX.splash(1); jets.splash(o.x, o.z, 40, 9, .8); for (let i = 0; i < 6; i++) volcano.puff(o.x, .8, o.z, .45, 3); }
    else { o.yaw = to.yaw; o.y = 0; place(o); SFX.bump(1); for (let i = 0; i < 10; i++) volcano.puff(o.x, .5, o.z, .8, 5); }
    snap = false; hint(I18N.t(walks ? 'blessYou' : 'blessCar'));
    return true;
  }
  // ---------- into the deep by car ----------
  function spray(car, wet, dt) {
    const v = Math.abs(car.v); if (v < 1) return; car.spray = (car.spray || 0) + v * dt; if (!car.soaked) { car.soaked = true; SFX.splash(Math.min(.8, v / 30)); } if (car.spray < 1.2) return; car.spray = 0;
    const a = Math.sin(car.yaw), b = Math.cos(car.yaw), s = Math.sign(car.v) * 1.6, w = wide(car) * .9; for (const k of [-w, w]) jets.splash(car.x + a * s + b * k, car.z + b * s - a * k, 1, 2.5 + v * .12, .35 + wet * .25); jets.splash(car.x - a * s, car.z - b * s, 1, 0, 1.1);
    if (Math.random() < .3) SFX.paddle();
  }
  const towing = WATER.tow({ scene, sfx: SFX, ground, near: o => !!player && Math.hypot(followed().x - o.x, followed().z - o.z) < 90 });
  const dryLand = (x, z, room) => !inSea(x, z) && [[room, 0], [-room, 0], [0, room], [0, -room]].every(([a, b]) => !inSea(x + a, z + b)) && !steep(x, z) && !solids.some(o => o.r !== undefined ? Math.hypot(o.x - x, o.z - z) < o.r + room : Math.abs(o.x - x) < o.hx + room && Math.abs(o.z - z) < o.hz + room);
  function sink(car) {
    const way = car.yaw + (car.v < 0 ? Math.PI : 0), from = { x: car.x, z: car.z, yaw: car.yaw }; let at = car.dry;
    // it has never been on dry land, or not near here: the nearest shore
    if (!at || Math.hypot(at.x - car.x, at.z - car.z) > 45) { at = null; for (let d = 3; d < 140 && !at; d += 3) for (let i = 0; i < 20 && !at; i++) { const a = way + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .314, x = car.x + Math.sin(a) * d, z = car.z + Math.cos(a) * d; if (dryLand(x, z, 3)) at = { x, z, y: surface(x, z, 0) }; } }
    if (!at) at = { x: car.home.x, z: car.home.z, y: 0 };
    // the truck stands further inland, wherever there is room for it
    const back = Math.atan2(at.x - car.x, at.z - car.z); let yaw = back; for (const a of [0, .3, -.3, .6, -.6, .95, -.95, 1.3, -1.3]) if (dryLand(at.x + Math.sin(back + a) * 9.5, at.z + Math.cos(back + a) * 9.5, 1.6)) { yaw = back + a; break; }
    const spot = { x: at.x + Math.sin(yaw) * 9.5, z: at.z + Math.cos(yaw) * 9.5, yaw };
    flung = { o: car, tow: true, t: 0, from, down: { x: car.x + Math.sin(way) * 2.6, z: car.z + Math.cos(way) * 2.6 }, over: car.v < 0 ? -1 : 1, to: { x: at.x, z: at.z, y: at.y || 0, yaw }, last: { x: car.x, z: car.z } };
    car.v = 0; car.steer = 0; car.skew = car.slick = 0; SFX.splash(1); jets.splash(car.x + Math.sin(way) * 1.5, car.z + Math.cos(way) * 1.5, 34, 8, .8);
    towing.call('me', spot, () => flung && flung.tow ? car.mesh : null); hint(I18N.t('tooDeep')); MISSIONS.note('tow'); NET.send({ t: 'tow', p: [spot.x, spot.z, spot.yaw].map(v => +v.toFixed(2)) });
  }
  // down it goes, and out again on the rope
  function haul(dt) {
    const f = flung, { o, from, down, to, last } = f, m = o.mesh; if (Math.hypot(o.x - last.x, o.z - last.z) > .5) { flung = null; towing.drop('me'); m.rotation.set(0, o.yaw, 0); return false; }
    f.t += dt; const t = f.t, ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, a = Math.min(1, t / 1.5), k = ease((t - towing.PULLS) / (towing.OUT - towing.PULLS)), turned = from.yaw + Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw)) * ease(k * 2.2);
    const fell = ease(a), deep = -.6 - 4.2 * a * a, x = from.x + (down.x - from.x) * fell, z = from.z + (down.z - from.z) * fell;
    o.x = last.x = x + (to.x - x) * k; o.z = last.z = z + (to.z - z) * k; o.yaw = turned; o.y = 0; const wet = wadeAt(o.x, o.z, 0), high = wet ? -Math.min(4.6, 1.2 * wet + 2.6 * Math.max(0, wet - .9)) : surface(o.x, o.z, to.y);
    m.position.set(o.x, k ? Math.max(deep, high) : deep, o.z); m.rotation.set(k ? -.35 * Math.sin(Math.min(1, k * 1.3) * Math.PI) : f.over * .75 * Math.sin(Math.min(1, a * 1.15) * Math.PI / 2), turned, k ? 0 : Math.sin(t * 5) * .08, 'YXZ');
    if ((f.drip = (f.drip || 0) + dt) > .09) { f.drip = 0; if (k < .98 && (wet || k < .2)) jets.splash(o.x, o.z, k ? 2 : 1, k ? 3 : t < 2.6 ? 1.6 : 0, k ? .5 : .7); } if (k > 0 && !f.pulled) { f.pulled = true; SFX.splash(.7); }
    if (k < 1) return true;
    flung = null; Object.assign(o, { x: to.x, z: to.z, y: to.y, yaw: to.yaw, v: 0, soaked: false }); collide(o); place(o); return true;
  }
  function tickle() {
    if (chute.on) return;
    const r = player === ethan && !pillion && (ethan.y || 0) > -1 && !transit.below(ethan) ? fromCrater(ethan) : 1e9;
    if (flung || r > 1e8) { if (!flung && tickled) { tickled = false; volcano.watch(null); } return; }
    if (r < VOLCANO.SNEEZE) return sneeze(ethan);
    if (r < VOLCANO.TICKLE && !tickled) { tickled = true; SFX.giggle(); hint(I18N.t('tickles')); }
    if (r > VOLCANO.TICKLE + 100 && tickled) { tickled = false; volcano.watch(null); }
    if (tickled) volcano.watch(ethan);
  }

  function runVolcano(dt) {
    const begins = volcano.update(dt, hour);
    if (!player) return;
    const me = pillion || (cable.riding ? cable.rider : ferry.sailing ? boat : player), away = Math.hypot(me.x - volcano.x, me.z - volcano.z);
    if (begins && away < 420) hint(I18N.t('eruption'));
    if (volcano.erupting && away < 500 && (rumbleIn -= dt) <= 0) { rumbleIn = 1.1 + Math.random(); SFX.rumble(Math.min(1, (500 - away) / 300)); }
  }

  const liners = AIRPORTS.flights(), isLiner = q => liners.includes(q), carriers = [...liners, ...transit.list], isRide = q => carriers.includes(q);
  for (const q of liners) { q.info = { speed: 190 }; q.mesh.scale.setScalar(LINER); scene.add(q.mesh); }
  function runFlights() {
    for (const q of liners.update(transit.clock)) if (player && !pillion && !player.plane && !transit.below(player) && Math.hypot(player.x - q.x, player.z - q.z) < 160) inGame() || racing() || hint(I18N.t('departing', { name: I18N.airports[q.to] }));
  }
  // a helicopter either goes up and down, or forwards and backwards, never both at once
  function hover(q, dt) {
    const lift = keys.climb ? 1 : keys.dive ? -1 : 0;
    const sea = inSea(q.x, q.z), floor = Math.max(sea ? Math.max(3, topAt(q.x, q.z)) : topAt(q.x, q.z), heat(q.x, q.z));
    const landed = !sea && !heat(q.x, q.z) && q.y <= floor + .3 && lift <= 0;
    const go = lift || landed ? 0 : keys.up ? 28 : keys.down ? -16 : 0;
    if (landed && (keys.up || keys.down) && !told) { told = true; hint(I18N.t('liftFirst')); }
    q.v += Math.sign(go - q.v) * Math.min(Math.abs(go - q.v), 26 * dt);
    if (lift || landed) q.v = 0;
    q.y = Math.max(floor, Math.min(230, q.y + lift * 18 * dt));
    const want = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    q.steer += (want - q.steer) * (1 - Math.exp(-dt * 8));
    if (!landed) q.yaw += q.steer * 1.4 * dt;
    if (q.v) {
      const x = q.x + Math.sin(q.yaw) * q.v * dt, z = q.z + Math.cos(q.yaw) * q.v * dt, need = Math.max(topAt(x, z), heat(x, z));
      // something taller ahead: it rises over it before going on
      if (need > q.y + .5) q.y = Math.min(need, q.y + 30 * dt);
      else { q.x = Math.max(edge.x0 + 3, Math.min(edge.x1 - 3, x)); q.z = Math.max(edge.z0 + 3, Math.min(edge.z1 - 3, z)); }
    }
    // it only counts as landed, so that Rethan can step out, on open ground
    q.landed = !inSea(q.x, q.z) && q.y <= topAt(q.x, q.z) + .3 && q.y - ground(q.x, q.z) < 1.5;
    q.mesh.position.set(q.x, q.y, q.z);
    q.mesh.rotation.set(q.landed ? 0 : q.v * .007, q.yaw, q.landed ? 0 : -q.steer * .18, 'YXZ');
    if (!q.landed || lift) { q.mesh.userData.prop.rotation.y += 22 * dt; q.mesh.userData.tail.rotation.x += 30 * dt; }
  }
  function fly(q, dt) {
    const air = q.y > ground(q.x, q.z) + .3;
    if (keys.up) q.v += 17 * dt;
    else if (keys.down) q.v -= 22 * dt;
    else if (!air) q.v -= Math.sign(q.v) * Math.min(Math.abs(q.v), 7 * dt);
    // a ring in a race gives a push, which wears off again
    if (q.boost > 0) q.v += 30 * dt;
    q.v = Math.max(air ? 30 : -8, Math.min(q.boost > 0 ? q.info.speed * 1.25 : Math.max(q.info.speed, q.fast - 25 * dt || 0), q.v)); q.fast = q.v;
    const want = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    q.steer += (want - q.steer) * (1 - Math.exp(-dt * 6));
    q.yaw += q.steer * (air ? .95 : 1.4 * Math.max(-1, Math.min(1, q.v / 12))) * dt;
    const wasX = q.x, wasZ = q.z;
    q.x += Math.sin(q.yaw) * q.v * dt;
    q.z += Math.cos(q.yaw) * q.v * dt;
    const lift = keys.climb ? 1 : keys.dive ? -1 : 0, climb = lift > 0 && q.v < 30 ? 0 : lift * 16;
    const base = ground(q.x, q.z);
    // clear of the towers, and of the mountain both underneath and just ahead
    const floor = Math.max(AIRPORTS.floor(q.x, q.z), ...[0, 30, 60].map(d => { const h = ground(q.x + Math.sin(q.yaw) * d, q.z + Math.cos(q.yaw) * d); return h > 8 ? h + 22 : 0; }), ...[0, 30, 60, 90, 120].map(d => Math.max(heat(q.x + Math.sin(q.yaw) * d, q.z + Math.cos(q.yaw) * d), towers(q.x + Math.sin(q.yaw) * d, q.z + Math.cos(q.yaw) * d))));
    let y = air ? q.y + climb * dt : base + Math.max(0, climb) * dt * 2;
    // away from an airport a plane in the air is eased up until it clears everything
    if (air || climb > 0) {
      if (y < floor) {
        y = Math.min(floor, y + 40 * dt);
        if (lift < 0 && !told) { told = true; hint(I18N.t('findRunway')); }
      }
    }
    q.y = Math.max(base, Math.min(230, y));
    if (q.y > base + .3) {
      q.x = Math.max(edge.x0 + 3, Math.min(edge.x1 - 3, q.x));
      q.z = Math.max(edge.z0 + 3, Math.min(edge.z1 - 3, q.z));
    } else {
      q.y = base;
      const hit = collide(q);
      if (hit && !q.touching && Math.abs(q.v) > 6) SFX.bump(Math.min(1, Math.abs(q.v) / 40));
      q.touching = hit;
      if (hit) q.v *= Math.exp(-dt * 8);
      if (inSea(q.x + Math.sin(q.yaw) * 4, q.z + Math.cos(q.yaw) * 4)) { q.x = wasX; q.z = wasZ; q.v = 0; }
    }
    const up = q.y > base + .3;
    if (up) q.aloft = (q.aloft || 0) + dt; else { if (q.aloft > 4 && !q.touching) MISSIONS.note('landing'); q.aloft = 0; }
    q.mesh.position.set(q.x, q.y, q.z);
    q.mesh.rotation.set(up ? -climb * .018 : 0, q.yaw, up ? -q.steer * .5 : 0, 'YXZ');
    q.mesh.userData.prop.rotation.z += (8 + Math.abs(q.v)) * dt;
  }

  // ---------- the cable car ----------
  const cableClear = (x, z) => !inSea(x, z) && !RIVER.near(x * 10 + 980, z * 10 + 946.5, 30) && !solids.some(o => Math.hypot(o.x - x, o.z - z) < 1.5 + (o.r || Math.max(o.hx, o.hz)))
    && RAILWAY.off(x * 10 + 980, z * 10 + 946.5) > 120 && !onRoad(x, z) && !onRoad(x + 3.6, z) && !onRoad(x - 3.6, z) && !onRoad(x, z + 3.6) && !onRoad(x, z - 3.6);
  const cable = WEST.cable(scene, cableClear);
  solids.push(...cable.solids);

  // ---------- cameras ----------
  const chase = new THREE.PerspectiveCamera(62, 1, .5, 900);
  const bird = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600);
  bird.up.set(0, 0, -1);
  let view = store.get('view') === 'bird' ? 'bird' : 'chase';
  // zoom steps: bird view scale, and how much ground the minimap shows (rug pixels)
  const zooms = [.45, .7, 1, 1.5, 2.3], spans = [500, 850, 1400, 2500, 4600];
  let zoomBird = 2, zoomMini = 2;
  const eye = new THREE.Vector3(), look = new THREE.Vector3();
  let snap = true;

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    chase.aspect = innerWidth / innerHeight;
    chase.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // dragging the picture looks around: it swings the 3D camera, or slides the bird view
  const lean = { x: 0, y: 0 };
  let swing = 0, tilt = 0, panX = 0, panZ = 0, drag = null, dragged = false;
  const view3d = $('view');
  view3d.addEventListener('pointerdown', e => {
    if (drag || !player) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, fromX: e.clientX, fromY: e.clientY };
    dragged = false;
    try { view3d.setPointerCapture(e.pointerId); } catch {}
  });
  view3d.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    // a small wobble is still a tap
    if (!dragged && Math.hypot(e.clientX - drag.fromX, e.clientY - drag.fromY) <= 10) return;
    dragged = true;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    if (view === 'chase') {
      swing -= dx * .007;
      tilt = Math.max(-.45, Math.min(1, tilt + dy * .004));
    } else {
      const perPixel = (bird.right - bird.left) / innerWidth;
      panX -= dx * perPixel; panZ -= dy * perPixel;
    }
  });
  for (const type of ['pointerup', 'pointercancel']) view3d.addEventListener(type, e => { if (drag && e.pointerId === drag.id) drag = null; });
  // once you move on, the camera drifts back to its usual place
  function recentre(dt) {
    if (strolling()) { if (!drag && ethan.going) { const k = Math.exp(-dt * 2.5); panX *= k; panZ *= k; } return; }   // on foot the camera looks where it was turned to
    if (drag || !(keys.up || keys.down || keys.climb || keys.dive)) return;
    const k = Math.exp(-dt * 2.5);
    swing = Math.atan2(Math.sin(swing), Math.cos(swing)) * k; tilt *= k; panX *= k; panZ *= k;
  }

  // the camera sits closer to Rethan than to a car
  let gaze = 0;   // 0..1: during the fireworks the camera sinks, to look up at the sky
  function aim(who, dt) {
    gaze += ((FIREWORKS.showing(hour) && !racing() && !inGame() ? 1 : 0) - gaze) * (1 - Math.exp(-dt * 1.4));
    if (soccer.playing) { snap = true; return soccer.camera(chase); }
    if (park1.playing) { snap = true; return park1.camera(chase); }
    if (chase.far !== 900) { chase.far = 900; chase.near = .5; chase.updateProjectionMatrix(); }   // as it was before the baseball
    { const wide = 62 + 10 * blaze, by = (wide - chase.fov) * (1 - Math.exp(-dt * 5)); if (Math.abs(by) > .01 || chase.fov !== 62 && !blaze) { chase.fov = Math.abs(wide - chase.fov) < .05 ? wide : chase.fov + by; chase.updateProjectionMatrix(); } }   // the world rushes by
    if (fair.riding) { if (snap) swing = tilt = 0; snap = false; const cam = fair.camera(chase, dt, swing, tilt); eye.copy(cam.position); return cam; }
    if (SPACE.up(who)) { if (snap) swing = tilt = panX = panZ = 0; const cam = space.walk(chase, dt, who, swing, tilt, snap); snap = false; return cam; }
    if (transit.below(who)) {
      if (snap) swing = tilt = panX = panZ = 0;
      (rooms.inside(who) ? rooms : transit).camera(who, snap ? 1 : 1 - Math.exp(-dt * (drag ? 16 : 6)), eye, look, swing); snap = false;
      chase.position.copy(eye); chase.lookAt(look); return chase;
    }
    const car = who, walking = who === ethan, riding = isTrain(who), sailing = who === boat || who === cable.rider, lifted = who === rider, flying = isLiner(who), swift = who.kind === 'express', winged = !!who.plane || flying;
    if (snap) swing = tilt = panX = panZ = 0;
    if (view === 'chase') {
      const fx = Math.sin(car.yaw + swing), fz = Math.cos(car.yaw + swing);
      // under a bridge the camera ducks, so that the deck does not hide what it follows
      // ...and under a cable car station, so that its roof does not hide it either
      let low = false; const under = !sailing && !lifted && (cable.spots.some(q => Math.hypot(q.x - car.x, q.z - car.z) < 16) || [0, .35, .7, 1].some(f => {
        const x = car.x - fx * 20 * f, z = car.z - fz * 20 * f, d = VIADUCT.deck(x, z);
        if (d && d.river && d.h - car.y > 2.5 && Math.abs(d.off) < d.half + 2) return low = true;
        return (d && d.h - car.y > 4 && Math.abs(d.off) < d.half + 2) || VIADUCT.over(x, z) - car.y > 4;
      }));
      const inside = !winged && [-10, 0, 14, 26].some(d => covered(car.x + fx * d, car.z + fz * d, car.y));
      const roofed = walking && !tickled && transit.onPlatform(car) >= 0;   // below the roof of a platform
      const tossed = !!flung && flung.o === who && (flung.tow || flung.t > 0), back = tossed ? 15 : flying ? 34 : swift ? 21 : winged ? (who.heli ? 14 : 18) : inside ? 11 : roofed ? 4.8 : chute.on && walking ? (chute.state === 1 ? 8 : 12) : walking ? 5.5 : who === digger ? 9 : under ? 9 : riding ? 16 : sailing ? 28 : lifted ? 24 : 11.5, ahead = walking ? 2.5 : 6;
      // dragging up and down raises or lowers the camera on an arc round what it follows
      const height = tossed ? 4 : flying ? 13 : swift ? 9.5 : winged ? 6.5 : inside ? 5 : roofed ? 2.3 : under ? low ? 3 : 4.5 : chute.on && walking ? 6.5 : walking ? (tickled ? 2.6 : 4.2) : who === digger ? 12.5 : riding ? 13 : sailing || lifted ? 17 : 8;
      const far = Math.hypot(back, height), lean = tilt - .36 * gaze, angle = Math.max(.08, Math.min(1.4, Math.atan2(height, back) + lean));
      const ex = car.x - fx * far * Math.cos(angle);
      let ez = car.z - fz * far * Math.cos(angle);
      const deep = inside && MOUNTAIN.inTunnel(ex * 10 + MAP.W / 2, car.z * 10 + MAP.H / 2);
      if (deep) ez = Math.max(MAP.wz(MOUNTAIN.CY) - 3.5, Math.min(MAP.wz(MOUNTAIN.CY) + 3.5, ez));
      const want = new THREE.Vector3(ex, deep ? Math.min(MOUNTAIN.ROOF - 1.2, car.y + far * Math.sin(angle)) : Math.max(car.y + far * Math.sin(angle), ground(ex, ez) + (lean < 0 || walking && tickled ? 1.5 : roofed ? 2.2 : 3)), ez);
      const at = new THREE.Vector3(car.x + fx * ahead, car.y + (walking ? 1.3 : .8) + (walking && tickled && !tossed ? 3 : 0), car.z + fz * ahead);
      const k = snap ? 1 : 1 - Math.exp(-dt * (drag || tossed || swift ? 16 : 6));
      eye.lerp(want, k); look.lerp(at, k); snap = false;
      chase.position.copy(eye); chase.lookAt(look);
      return chase;
    }
    const a = innerWidth / innerHeight;
    let x = car.x, z = car.z;
    const short = (walking ? 28 : winged ? 120 : 55) * zooms[zoomBird];
    const w = a < 1 ? short : short * a, h = w / a;
    // stop at the edge of the island
    const clamp = (v, lim) => lim <= 0 ? 0 : Math.max(-lim, Math.min(lim, v)), mx = (edge.x0 + edge.x1) / 2, mz = (edge.z0 + edge.z1) / 2;
    const inX = v => mx + clamp(v - mx, spanX / 20 - w / 2 + 8), inZ = v => mz + clamp(v - mz, spanY / 20 - h / 2 + 18);
    const baseX = inX(x), baseZ = inZ(z);
    x = inX(baseX + panX); z = inZ(baseZ + panZ);
    panX = x - baseX; panZ = z - baseZ;
    Object.assign(bird, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 });
    bird.updateProjectionMatrix();
    bird.position.set(x, 300, z); bird.lookAt(x, 0, z);
    snap = false;
    return bird;
  }

  // ---------- driving ----------
  const keys = { up: false, down: false, left: false, right: false, climb: false, dive: false };
  const clearKeys = () => {
    for (const k in keys) keys[k] = false;
    held.clear(); lean.x = lean.y = 0;
    document.querySelectorAll('[data-k]').forEach(b => b.classList.remove('on'));
  };
  const held = new Set();
  const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'climb', ShiftLeft: 'dive', ShiftRight: 'dive' };
  addEventListener('keydown', e => {
    if (!player) { if (e.code === 'Escape' && !e.repeat && e.target.tagName !== 'INPUT') closeMenu(); return; }
    // with the map open the keys belong to it
    if (chart.open) { if (e.code === 'Escape' || e.code === 'KeyM') closeChart(); return; }
    if (e.code === 'Escape') extras(false);
    if (e.code === 'KeyM' && !e.repeat) openChart();
    else if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
    else if (e.code === 'KeyC' && !e.repeat) toggleView();
    else if (e.code === 'KeyR') reset();
    else if (e.code === 'KeyE' && !e.repeat) { if ($('fun').hidden) useDoor(); else $('fun').click(); }
    else if (e.code === 'KeyF' && !e.repeat) setSail();
    else if ((e.code === 'KeyT' || e.code === 'KeyY') && !e.repeat) rideCable(e.code === 'KeyT' ? 1 : -1);
    else if (e.code === 'KeyG' && !e.repeat) takeLift();
    else if (e.code === 'KeyB' && !e.repeat) buyTicket();
    else if (e.code === 'KeyX' && !e.repeat) { if (plaything) $('toy').click(); else dig(); }
    else if (e.code === 'KeyH' && !e.repeat) $('horn').click();
  });
  addEventListener('keyup', e => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
  addEventListener('blur', () => clearKeys());
  addEventListener('contextmenu', e => e.preventDefault());
  for (const b of document.querySelectorAll('[data-k]')) {
    const set = on => { keys[b.dataset.k] = on; b.classList.toggle('on', on); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); set(true); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => set(false));
  }

  // On foot one pushes a stick instead: the further, the quicker. Up is away from the camera, which does not turn by itself.
  // `lean` is how far it is pushed, x to the right and y up, both -1 to 1.
  const strolling = () => player === ethan && !pillion && !cable.riding && !ferry.sailing && !cranes.riding && !soccer.playing && !park1.playing && !fair.riding;
  {
    const pad = $('stick'), knob = $('stickKnob'); let thumb = null, midX = 0, midY = 0;
    const show = () => { knob.style.transform = `translate(${lean.x * 42}px,${-lean.y * 42}px)`; };
    const move = e => {
      const r = 46, x = (e.clientX - midX) / r, y = (midY - e.clientY) / r, far = Math.hypot(x, y), k = far > 1 ? 1 / far : 1;
      lean.x = x * k; lean.y = y * k; show();
    };
    const drop = () => { thumb = null; lean.x = lean.y = 0; pad.classList.remove('on'); show(); };
    pad.addEventListener('pointerdown', e => {
      e.preventDefault(); if (thumb !== null) return; thumb = e.pointerId; try { pad.setPointerCapture(thumb); } catch {}
      const b = pad.getBoundingClientRect(); midX = b.left + b.width / 2; midY = b.top + b.height / 2; pad.classList.add('on'); move(e);
    });
    pad.addEventListener('pointermove', e => { if (e.pointerId === thumb) move(e); });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(k, e => { if (e.pointerId === thumb) drop(); });
    addEventListener('blur', drop);
  }
  // which way, and how hard: by the stick, or else by the keys
  function pushed() {
    if (quests.held) return null;   // busy with a question, or at the start of a race
    const x = lean.x || lean.y ? lean.x : (keys.right ? 1 : 0) - (keys.left ? 1 : 0), y = lean.x || lean.y ? lean.y : (keys.up ? 1 : 0) - (keys.down ? 1 : 0), far = Math.hypot(x, y);
    return far < .14 ? null : { turn: Math.atan2(-x, y), force: Math.min(1, far) };
  }

  // the car is treated as two circles, front and back
  const inward = (s, o) => (o.x - s.x) * s.out[0] + (o.z - s.z) * s.out[1] < 0;   // a barrier stops nobody who is on their way out
  const wide = c => c.info.bike ? 1.2 * CAR : RAD;   // half as wide as it is, for a car or a bike
  const RAD = 2.3 * CAR, ENDS = [2.4 * CAR, -2.4 * CAR];
  function collide(car) {
    let hit = fence(car, 2.4 * CAR, 2.4 * CAR);
    car.rubbing = !!car.grazed; car.grazed = false;
    for (const end of ENDS) {
      const cx = car.x + Math.sin(car.yaw) * end, cz = car.z + Math.cos(car.yaw) * end;
      const push = (px, pz, min) => {
        const dx = cx - px, dz = cz - pz, d = Math.hypot(dx, dz);
        if (d >= min || d === 0) return;
        car.x += dx / d * (min - d); car.z += dz / d * (min - d); hit = true;
      };
      const tip = { x: cx, z: cz, y: car.y }; if (fair.keepOut(tip, wide(car))) { car.x += tip.x - cx; car.z += tip.z - cz; hit = true; }
      const aloft = (car.y > 4 && onDeck(car.x, car.z, car.y)) || covered(car.x, car.z, car.y);
      for (const s of around(cx, cz).concat(trainCircles, planeCircles, crossings.circles, transit.circles, traffic.circles, homes.circles, folkCircles, space.circles)) {
        if (s.of === car || (s.out && inward(s, car))) continue;
        if (s.y === undefined ? aloft : Math.abs(s.y - car.y) > 4) continue;
        if (s.r !== undefined) push(s.x, s.z, s.r + wide(car));
        else push(Math.max(s.x - s.hx, Math.min(cx, s.x + s.hx)), Math.max(s.z - s.hz, Math.min(cz, s.z + s.hz)), wide(car));
      }
      for (const o of fleet) if (o !== car && Math.abs(o.y - car.y) < 4)
        for (const oe of ENDS) {
          const was = hit;
          push(o.x + Math.sin(o.yaw) * oe, o.z + Math.cos(o.yaw) * oe, wide(car) + wide(o) - .2 * CAR);
          // rubbing against a friend who is on the move is no crash
          if (hit && !was && (driverOf(o) || o.rival) && Math.abs(o.v) > 4 && car.v > 0) { hit = false; car.rubbing = true; }
        }
    }
    car.x = Math.max(edge.x0 + 3, Math.min(edge.x1 - 3, car.x));
    car.z = Math.max(edge.z0 + 3, Math.min(edge.z1 - 3, car.z));
    return hit;
  }

  // oil and rocks, out on the course while a race is on
  const hazards = HAZARDS.make(scene, ground, n => NET.send({ t: 'race', s: 'rock', id: duel.id, n }));
  const endsOf = car => ENDS.map(e => [car.x + Math.sin(car.yaw) * e, car.z + Math.cos(car.yaw) * e]);
  function drive(car, dt) {
    if (hazards.held) { car.v = 0; place(car); return; }   // stuck behind a rock until that gives way
    const i = starChase.playing ? { ...CARS.EVEN, bike: car.info.bike } : car.info, hot = burn(car, dt), max = i.speed * PACE * (1 + .5 * hot) * (onRoad(car.x, car.z) || inTunnel(car.x, car.z, car.y) || onDeck(car.x, car.z, car.y) ? 1 : i.rough || .5);
    const before = car.v;
    if (keys.up || hot) car.v += i.accel * PACE * (1 + 1.4 * hot) * (car.v < 0 ? 2.5 : 1) * dt;
    else if (keys.down) car.v -= i.accel * PACE * (car.v > 0 ? i.brake || 2.5 : .7) * dt;
    else car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), 14 * (i.coast || 1) * dt);
    // water holds it back more with every metre; whatever is good on rough ground does a little better there
    const wet = wadeAt(car.x, car.z, car.y), most = max * (1 - Math.min(1, wet * 2.2) * (.84 - .16 * (i.rough || .5)));
    if (wet) spray(car, wet, dt);
    if (car.v > most) car.v = Math.max(most, car.v - 50 * dt);
    car.v = Math.max(car.v, -max * .4);
    if (keys.up || keys.down || hot || Math.abs(car.v) > .5) car.v -= (car.slope || 0) * 12 * (i.climb ?? 1) * dt;
    // on oil neither the engine nor the brakes do much
    if (car.slick > 0) { car.slick -= dt; car.v = before + (car.v - before) * .15; }
    const want = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    car.steer += (want - car.steer) * (1 - Math.exp(-dt * 12));
    car.yaw += car.steer * i.turn * Math.max(-1, Math.min(1, car.v / 11)) * (1 - .3 * Math.abs(car.v) / i.speed) * dt;
    // the way the car really goes: where it points, except that on oil it slides on the way it was going
    if (car.slick > 0) {
      car.yaw += (car.steer * .9 + Math.sin(car.slick * 8) * 1.7) * Math.min(1, Math.abs(car.v) / 15) * dt;
      car.skew = Math.max(-1.2, Math.min(1.2, (car.skew || 0) + Math.atan2(Math.sin(car.yaw - car.pointed), Math.cos(car.yaw - car.pointed)))) * Math.exp(-dt * .6);
    } else if (car.skew) { car.skew *= Math.exp(-dt * 7); if (Math.abs(car.skew) < .005) car.skew = 0; }
    car.pointed = car.yaw;
    const course = car.yaw - (car.skew || 0);
    const wasX = car.x, wasZ = car.z;
    car.x += Math.sin(course) * car.v * dt;
    car.z += Math.cos(course) * car.v * dt;
    const met = hazards.touch(endsOf(car), wide(car));
    if (met === 'rock') { SFX.bump(Math.min(1, Math.abs(car.v) / 25)); Object.assign(car, { x: wasX, z: wasZ, v: 0, slick: 0, skew: 0 }); }
    else if (met === 'oil' && Math.abs(car.v) > 5) { if (!(car.slick > 0)) SFX.skid(); car.slick = 1.1; }
    const hit = collide(car);
    if (hit && !car.touching && Math.abs(car.v) > 6) SFX.bump(Math.min(1, Math.abs(car.v) / 40));
    car.touching = hit;
    if (hit) car.v *= Math.exp(-dt * (i.heavy ? 3 : 8)); else if (car.rubbing) car.v *= Math.exp(-dt * .5);
    // the barriers of the race course: scraping along them costs speed, running straight into them more
    const rail = !inTunnel(car.x, car.z, car.y) && MOUNTAIN.barrier(car.x * 10 + MAP.W / 2, car.z * 10 + MAP.H / 2, i.bike ? 13 : 22);
    if (rail) {
      const ox = MAP.wx(rail[0]) - car.x, oz = MAP.wz(rail[1]) - car.z, d = Math.hypot(ox, oz) || 1;
      const into = Math.abs(Math.sin(course) * ox + Math.cos(course) * oz) / d;
      if (!car.scraping && into * Math.abs(car.v) > 5) SFX.bump(Math.min(1, into * Math.abs(car.v) / 25));
      car.x += ox; car.z += oz; car.v *= Math.exp(-dt * (1 + into * 9));
    }
    car.scraping = !!rail;
    // no driving on the wild mountainside
    const fwd = car.v < 0 ? -2 : 2;
    const nx = car.x + Math.sin(course) * fwd, nz = car.z + Math.cos(course) * fwd;
    if (!inTunnel(nx, nz, car.y) && steep(nx, nz)) { car.x = wasX; car.z = wasZ; car.v = 0; if (Math.abs(before) > 5 && !flung && VOLCANO.cliff(nx * 10 + MAP.W / 2, nz * 10 + MAP.H / 2)) sneeze(car); }
    // the shallows are hard going, and the deep is like a hole
    const nose = car.v < 0 ? -2.5 * CAR : 2.5 * CAR;
    if (!flung && wadeAt(car.x + Math.sin(car.yaw) * nose, car.z + Math.cos(car.yaw) * nose, car.y) >= 1) sink(car);
    else if (!wet && (!car.dry || Math.hypot(car.x - car.dry.x, car.z - car.dry.z) > 2) && !onDeck(car.x, car.z, car.y) && [-1, 1].every(k => !inSea(car.x + Math.sin(car.yaw) * 5 * CAR * k, car.z + Math.cos(car.yaw) * 5 * CAR * k))) car.dry = { x: car.x, z: car.z, y: car.y, yaw: car.yaw };
    place(car);
    const u = car.mesh.userData;
    for (const w of u.wheels) w.rotation.x += car.v * dt / (1.05 * CAR);
    for (const p of u.front) p.rotation.y = car.steer * .45;
  }

  // ---------- laps of the race course ----------
  const race = { along: null, gone: 0, time: 0, timing: false, off: 0, last: 0, best: +store.get('lap') || 0 };
  const clockText = s => Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60).toFixed(1);
  function timeLap(car, dt) {
    const along = inTunnel(car.x, car.z, car.y) ? null : MOUNTAIN.lap(car.x * 10 + MAP.W / 2, car.z * 10 + MAP.H / 2);
    // leaving the course for more than a moment gives the lap up
    if (along === null) { if ((race.off += dt) > 2) stopLap(); }
    else {
      race.off = 0;
      const step = race.along === null ? 0 : ((along - race.along) % 1 + 1.5) % 1 - .5;
      // a jump, as from a reset, is no driving
      if (Math.abs(step) > .03) stopLap();
      else if (step > 0 && along < race.along) {
        // over the line, the right way round
        if (race.timing && race.gone + step > .97) {
          race.last = race.time;
          const best = !race.best || race.time < race.best;
          if (best) { race.best = race.time; store.set('lap', race.time.toFixed(3)); }
          hint(I18N.t(best ? 'lapBest' : 'lapDone', { time: clockText(race.time) })); MISSIONS.note('lap');
        }
        Object.assign(race, { timing: true, gone: 0, time: 0 }); SFX.chime();
      } else race.gone += step;
      race.along = along;
    }
    if (race.timing) race.time += dt;
    showLap(along !== null || race.timing);
  }
  function stopLap() { Object.assign(race, { along: null, timing: false, gone: 0, time: 0 }); }
  function showLap(on) {
    if (racing()) return;   // the race has the clock
    if (inGame()) on = false;
    $('lap').hidden = !on;
    if (!on) return;
    const text = '🏁 ' + (race.timing ? clockText(race.time) : I18N.t('lapReady')) + (race.best ? '\n' + I18N.t('lapRecord', { time: clockText(race.best) }) : '');
    if ($('lap').textContent !== text) $('lap').textContent = text;
  }

  // ---------- racing friends ----------
  // Whoever is parked at the meeting point can start, for everyone parked there; the host counts down for them all. The
  // computer's cars can join in, or be the only opponents of someone playing alone. Each device follows its own car
  // round and tells the others its time; the shortest wins. Everyone else sees the race go by.
  const COUNTDOWN = 4;
  // live: there is a race on the course, whether or not this player is in it, or its result is still being read
  // foes: the friends in it, { seat, name, time, gone, at }
  const duel = { phase: 'idle', live: false, id: 0, laps: 1, go: 0, total: 0, along: 0, foes: [], mine: 0, shown: true, called: 0, said: '', versus: false, over: false, order: 0 };
  // the host has the say in what all share; so does whoever is left without one
  const leads = () => !NET.on || NET.hosting;
  const cpu = RIVALS.make({ hazards, place, CAR, struck: n => { if (duel.versus) NET.send({ t: 'race', s: 'rock', id: duel.id, n }); } });
  let rivals = store.get('rivals') === null ? 2 : Math.max(0, Math.min(3, +store.get('rivals') || 0)), level = [0, 1, 2].includes(+store.get('level')) && store.get('level') !== null ? +store.get('level') : 1, cpuIn = 0;
  const racing = () => duel.phase === 'count' || duel.phase === 'run';
  const atMeet = o => !!o && Math.hypot(o.x - MAP.wx(MOUNTAIN.meet.x), o.z - MAP.wz(MOUNTAIN.meet.y)) < MOUNTAIN.meet.r / 10;
  const parked = q => fleet.includes(q) && !q.racer && atMeet(q);
  // the friends who are ready at the meeting point
  const gathered = () => crew.filter(f => f.here && !NET.quietOf(f.seat) && parked(f.ride));
  const alone = () => !NET.on && !duel.live && !starChase.live && parked(player);
  const bothReady = () => NET.on && !NET.quiet && !duel.live && !starChase.live && parked(player) && gathered().length > 0;
  const active = f => !f.time && !f.gone;

  const inUse = q => q === player || taken(q);
  // who: the seats of those racing, in the order of the grid
  const racerOf = seat => fleet[CARS.list.length + seat], toPit = q => putAt(q, [q.home.x, 0, q.home.z, q.home.yaw]);
  // out of the race car again and back into one's own, which has been waiting at the meeting point
  function giveBack() {
    const { own, racer } = duel; duel.own = duel.racer = null;
    if (!own) return;
    if (player === racer) {
      player.v = 0;
      if (taken(own)) { stepOut(own); player = ethan; ethan.mesh.visible = true; } else { player = own; own.v = own.steer = 0; place(own); }
      snap = true; updateDoor();
    }
    toPit(racer);
  }
  function startDuel(id, laps, left, cars, lv, who) {
    giveBack(); tidyUp();
    const order = who.indexOf(NET.me), inIt = order >= 0 && fleet.includes(player);
    Object.assign(duel, { phase: inIt ? 'count' : 'idle', live: true, id, laps, go: performance.now() + left * 1000, total: 0, mine: 0, shown: false, said: '', repeat: 0, versus: NET.on, over: false, order, who, cars, level: lv,
      foes: who.filter(n => n !== NET.me && crew[n].linked).map(n => ({ seat: n, order: who.indexOf(n), name: nameOf(crew[n]), time: 0, gone: false, at: -1 })) });
    // nothing left standing on the track
    for (const q of fleet) if (!inUse(q) && MOUNTAIN.lap(q.x * 10 + MAP.W / 2, q.z * 10 + MAP.H / 2) !== null) putAt(q, [q.home.x, 0, q.home.z, q.home.yaw]);
    // the number of the race decides what lies on the course
    hazards.lay(id);
    // two by two behind the line, the computer's cars behind the players
    const grid = [...Array(7)].map((_, n) => [-.0035 - .005 * Math.floor(n / 2), n % 2 ? -30 : 30]);
    cpu.start(cars.map(n => fleet[n]).filter(q => q && !inUse(q)), lv, grid.slice(who.length));
    if (!inIt) { if (order >= 0) NET.send({ t: 'race', s: 'quit', id }); return; }
    $('result').hidden = true; closeChart(); clearKeys(); stopLap();
    // everybody races in the same sort of car: seat by seat, one of those from the pit
    player.v = 0; duel.own = player; player = duel.racer = racerOf(NET.me);
    toTrack(...grid[order]);
    duel.along = MOUNTAIN.lap(player.x * 10 + MAP.W / 2, player.z * 10 + MAP.H / 2);
    duel.total = duel.along - 1;
  }
  function toTrack(along, off = 0) {
    const p = MOUNTAIN.spot(along, off);
    Object.assign(player, { x: MAP.wx(p.x), z: MAP.wz(p.y), y: p.h, yaw: p.yaw, v: 0, steer: 0, slick: 0, skew: 0 });
    place(player); snap = true;
  }
  // from: the seat of whoever pressed the button
  function askDuel(laps, count = rivals, lv = level, from = NET.me) {
    const solo = alone();
    if (NET.on && !NET.hosting) { if (bothReady()) NET.send({ t: 'race', s: 'ask', laps, cpu: count, level: lv }, 0); return; }
    const who = [...(parked(player) ? [NET.me] : []), ...gathered().map(f => f.seat)];
    if (!solo && (!NET.on || duel.live || starChase.live || who.length < 2 || !who.includes(from))) return;
    // the race cars that are not kept for a player
    const free = fleet.filter(q => q.racer && !inUse(q)).map(q => fleet.indexOf(q)).filter(n => n >= CARS.list.length + NET.SEATS).sort(() => Math.random() - .5);
    startDuel(1 + Math.floor(Math.random() * 1e9), laps, COUNTDOWN, free.slice(0, solo ? Math.max(1, count) : count), lv, who);
  }
  // nobody is racing any more
  function tidyUp() { cpu.clear(); hazards.clear(); duel.live = false; }
  // this player has seen enough; the course is cleared once everyone has finished
  function leaveResult() {
    if (duel.phase !== 'done') return;
    duel.phase = 'idle';
    if (!duel.versus || duel.over) tidyUp();
  }
  // gives the race up; the others are told
  function quitDuel() {
    if (!racing()) return;
    duel.phase = 'idle';
    if (duel.versus) NET.send({ t: 'race', s: 'quit', id: duel.id }); else tidyUp();
    showDuel();
  }
  function hearDuel(m, from) {
    const laps = m.laps === 3 ? 3 : 1;
    if (m.s === 'ask') { if (NET.hosting) askDuel(laps, [0, 1, 2, 3].includes(m.cpu) ? m.cpu : 0, [0, 1, 2].includes(m.level) ? m.level : 1, from); return; }
    if (!Number.isInteger(m.id)) return;
    if (m.s === 'go') {
      if (from !== 0 || !Number.isFinite(m.left) || m.left > COUNTDOWN || !Array.isArray(m.who)) return;
      // the host repeats it: the word that took the least time on its way is the truest
      if (m.id === duel.id) { if (performance.now() < duel.go) duel.go = Math.min(duel.go, performance.now() + m.left * 1000); return; }
      const who = [...new Set(m.who)].filter(n => Number.isInteger(n) && n >= 0 && n < NET.SEATS);
      startDuel(m.id, laps, m.left, Array.isArray(m.cars) ? [...new Set(m.cars)].filter(n => Number.isInteger(n) && fleet[n]).slice(0, 3) : [], m.level, who);
      return;
    }
    if (m.id !== duel.id || !duel.live) return;
    const foe = duel.foes.find(f => f.seat === from);
    if (m.s === 'rock') return hazards.hit(m.n);
    if (m.s === 'cpu') { if (from === 0) cpu.hear(m.all); return; }
    if (m.s === 'over') { if (from === 0) raceOver(); return; }
    if (m.s === 'end' && foe && Number.isFinite(m.time) && m.time > 0 && !foe.time) {
      foe.time = m.time;
      if (duel.phase === 'run') hint(I18N.t('theyDone', { name: foe.name }));
    }
    if (m.s === 'quit') foeQuit(from);
    if (duel.phase === 'done') showResult();
  }
  function foeQuit(seat) {
    const foe = duel.foes.find(f => f.seat === seat);
    if (!foe || foe.time) return;
    foe.gone = true;
    // alone on the track: the race is won, unless the computer is still in it
    if (racing() && !cpu.list.length && duel.foes.every(f => f.gone)) { duel.phase = 'done'; duel.endedAt = 0; }
    if (duel.phase === 'done') showResult();
  }
  // everyone is in: the course is cleared, as soon as the result has been read
  function raceOver() {
    duel.over = true;
    if (duel.phase === 'idle') tidyUp();
  }
  function showResult() {
    if (!duel.shown) return;
    // who, their time, what to say without one, and who comes first should two be equal
    const lines = [[I18N.t('you'), duel.mine, '', duel.order]];
    for (const f of duel.foes) lines.push([f.name, f.time, I18N.t(f.gone ? 'leftRace' : 'stillRacing'), f.order]);
    for (const c of cpu.list) lines.push(['🤖 ' + c.car.info.name, c.time, I18N.t('stillRacing'), 9]);
    const me = lines[0];
    lines.sort((a, b) => (a[1] || 1e9) - (b[1] || 1e9) || a[3] - b[3]);
    const won = lines[0] === me || !lines[0][1];
    if (won) lines.sort((a, b) => (b === me) - (a === me));
    write('resultTitle', I18N.t(won ? 'youWin' : 'theyWin', { name: lines[0][0] }));
    write('resultTimes', lines.map(([who, t, or], n) => `${['🥇', '🥈', '🥉'][n] || n + 1 + '.'} ${who}  ${t ? clockText(t) : or}`).join('\n'));
    return won;
  }
  function runRivals(dt, now) {
    for (const f of crew) if (f.ride && f.ride.rival) cpu.drop(f.ride);
    if (player && player.rival) cpu.drop(player);
    if (!duel.live || now < duel.go) return;
    if (leads()) {
      // the players as the computer's drivers see them
      const people = [player, ...crew.map(f => f.ride)].filter(q => q && fleet.includes(q)).map(q => { const l = MOUNTAIN.lane(q.x * 10 + MAP.W / 2, q.z * 10 + MAP.H / 2); return l && { ...l, v: q.v }; }).filter(Boolean);
      const totals = [duel.phase === 'run' && duel.total, ...duel.foes.map(f => active(f) && f.at > -.5 && f.at)].filter(v => v !== false);
      cpu.step(dt, people, totals.length ? Math.max(...totals) : null);
      for (const c of cpu.list) if (!c.time && c.total >= duel.laps) { c.time = (now - duel.go) / 1000; c.ended = now; if (duel.phase === 'run') hint(I18N.t('theyDone', { name: c.car.info.name })); }
      if (duel.versus && cpu.list.length && now > cpuIn) { cpuIn = now + 90; NET.send({ t: 'race', s: 'cpu', id: duel.id, all: cpu.tell() }); }
      if (duel.versus && !duel.over && !racing() && !duel.foes.some(active) && cpu.list.every(c => c.time)) { NET.send({ t: 'race', s: 'over', id: duel.id }); raceOver(); }
    } else cpu.follow(dt);
    if (duel.phase === 'done') showResult();
  }
  function runDuel(dt) {
    const now = performance.now();
    if (racing() && !fleet.includes(player)) quitDuel();
    if (duel.own && (duel.phase === 'idle' || player !== duel.racer)) giveBack();
    if (duel.live && duel.versus && NET.hosting && now < duel.go && now > duel.repeat) {
      duel.repeat = now + 200;
      NET.send({ t: 'race', s: 'go', id: duel.id, laps: duel.laps, cars: duel.cars, level: duel.level, who: duel.who, left: +((duel.go - now) / 1000).toFixed(4) });
    }
    if (duel.phase === 'count' && now >= duel.go) duel.phase = 'run';
    if (duel.phase === 'run') {
      const along = inTunnel(player.x, player.z, player.y) ? null : MOUNTAIN.lap(player.x * 10 + MAP.W / 2, player.z * 10 + MAP.H / 2);
      if (along !== null) {
        let step = ((along - duel.along) % 1 + 1.5) % 1 - .5;
        // rejoining further on, by way of the ring road, counts as being that much further back
        if (step > .04) step -= 1;
        duel.total += step; duel.along = along;
      }
      if (duel.total >= duel.laps) {
        duel.mine = (now - duel.go) / 1000; duel.phase = 'done'; duel.endedAt = now;
        if (duel.versus) NET.send({ t: 'race', s: 'end', id: duel.id, time: duel.mine });
      }
    }
    runRivals(dt, now);
    // a moment's wait, in case somebody else's time is still on its way
    if (duel.phase === 'done' && !duel.shown && (!duel.foes.some(active) || now - duel.endedAt > 700)) {
      duel.shown = true; $('result').hidden = false;
      const won = showResult(); if (won) SFX.fanfare(); else SFX.chime();
      if (won && duel.foes.length + cpu.list.length) { MISSIONS.note('lap'); MISSIONS.note('race', cpu.list.length ? duel.level : 0); if (duel.foes.length) MISSIONS.note('versus'); }
    }
    showDuel();
  }
  const write = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
  function showDuel() {
    const now = performance.now(), left = (duel.go - now) / 1000;
    // the countdown in the middle of the screen
    const word = duel.phase === 'count' ? (left > 3 ? I18N.t('duelSet') : String(Math.max(1, Math.ceil(left)))) : duel.phase === 'run' && left > -1 ? I18N.t('duelGo') : '';
    if (word !== duel.said) {
      duel.said = word;
      if (word && left <= 3) SFX.beep(duel.phase === 'run');
      $('count').className = duel.phase === 'run' ? 'go' : left > 3 ? 'word' : '';
    }
    $('count').hidden = !word; write('count', word);
    $('duelQuit').hidden = !racing();
    if (racing()) {
      const far = +duel.total.toFixed(4);   // as exactly as the others are told it
      const nth = 1 + duel.foes.filter(f => f.time || (!f.gone && (f.at > far || (f.at === far && f.order < duel.order)))).length + cpu.list.filter(c => c.time || c.total > duel.total).length;
      $('lap').hidden = false;
      write('lap', I18N.t('duelHud', { place: duel.phase === 'count' ? '🏁' : nth < 4 ? I18N.t(['first', 'second', 'place3'][nth - 1]) : I18N.t('placeN', { n: nth }), lap: Math.max(1, Math.min(duel.laps, Math.floor(duel.total) + 1)), laps: duel.laps }) + '\n' + clockText(Math.max(0, -left)));
    }
    // who is here, at the meeting point
    const here = !!player && !racing() && $('result').hidden && !pillion && atMeet(player) && (player === ethan || fleet.includes(player));
    $('duel').hidden = !here;
    if (here) {
      const ready = bothReady() || alone(), there = gathered();
      write('duelSays', I18N.t('duelPlace') + '\n' + I18N.t('raceCar') + '\n' + (player === ethan ? I18N.t('duelOnFoot') : duel.live ? I18N.t('duelBusy') : !NET.on ? I18N.t('duelAlone')
        : ['✅ ' + I18N.t('you'), ...crew.filter(f => f.linked).map(f => there.includes(f) ? '✅ ' + nameOf(f) : I18N.t('duelWait', { name: nameOf(f) }))].join('\n')));
      $('duelStart').hidden = $('duelRivals').hidden = !ready;
      write('rivalCount', I18N.t('rivals', { n: NET.on ? rivals : Math.max(1, rivals) })); write('rivalLevel', I18N.t('level' + level));
      $('rivalLevel').disabled = NET.on && !rivals;
    }
    // a word to those who are elsewhere
    const callers = NET.on && !duel.live ? gathered() : [];
    if (callers.length > duel.called && player && !atMeet(player)) hint(I18N.t('theyCalled', { name: nameOf(callers[callers.length - 1]) }));
    duel.called = callers.length;
  }
  $('race1').textContent = I18N.t('duelLap1'); $('race3').textContent = I18N.t('duelLaps', { n: 3 });
  $('rivalCount').onclick = () => { rivals = ((NET.on ? rivals : Math.max(1, rivals)) + 1) % 4 || (NET.on ? 0 : 1); store.set('rivals', rivals); showDuel(); };
  $('rivalLevel').onclick = () => { level = (level + 1) % 3; store.set('level', level); showDuel(); };
  $('race1').onclick = () => askDuel(1);
  $('race3').onclick = () => askDuel(3);
  $('duelQuit').onclick = quitDuel;
  $('resultOk').onclick = () => { $('result').hidden = true; leaveResult(); };

  // ---------- star chase ----------
  const inYard = q => fleet.includes(q) && starChase.atYard(q);
  const starChase = STARS.make({
    scene, fleet, place, ground, solids, CAR, get crew() { return crew; }, t: I18N.t, hint: s => hint(s), sfx: SFX, name: f => nameOf(f), inUse, write: (id, text) => write(id, text),
    player: () => player, me: () => NET.me, online: () => NET.on, leads, racing: () => duel.live, send: (m, seat) => NET.send(m, seat),
    yard: () => [...(inYard(player) ? [NET.me] : []), ...crew.filter(f => f.here && !NET.quietOf(f.seat) && inYard(f.ride)).map(f => f.seat)],
    linked: () => crew.filter(f => f.linked), obstacles: () => trainCircles.concat(crossings.circles, transit.circles, traffic.circles),
    sendHome: q => putAt(q, [q.home.x, 0, q.home.z, q.home.yaw]), mayStart: () => $('result').hidden && !pillion && (player === ethan || fleet.includes(player)),
    ready() { $('result').hidden = true; closeChart(); clearKeys(); stopLap(); showLap(false); snap = true; },
    hide(id, on) { if ($(id).hidden !== on) $(id).hidden = on; },
    count(word) { $('count').className = ''; $('count').hidden = false; write('count', word); },
    result(title, lines) { write('resultTitle', title); write('resultTimes', lines); $('result').hidden = false; },
  });
  for (const n of [3, 5, 7]) { $('chase' + n).textContent = I18N.t('starRounds', { n }); $('chase' + n).onclick = () => starChase.ask(n); }
  $('chaseCount').onclick = () => starChase.cycle('count'); $('chaseLevel').onclick = () => starChase.cycle('level');
  $('starQuit').onclick = () => starChase.quit();

  // ---------- motocross ----------
  moto = MOTO.make({
    scene, solids, CAR, get crew() { return crew; }, t: I18N.t, hint: s => hint(s), sfx: SFX, name: f => nameOf(f), inUse, write: (id, text) => write(id, text),
    player: () => player, me: () => NET.me, online: () => NET.on, leads, send: (m, seat) => NET.send(m, seat),
    yard: () => [...(player && player.moto && moto.atYard(player) ? [NET.me] : []), ...crew.filter(f => f.here && !NET.quietOf(f.seat) && f.ride && f.ride.moto && moto.atYard(f.ride)).map(f => f.seat)],
    linked: () => crew.filter(f => f.linked), busy: () => racing() || inGame(), mayStart: () => $('result').hidden && !pillion && (player === ethan || !!player.moto),
    ready() { $('result').hidden = true; closeChart(); clearKeys(); snap = true; },
    hide(id, on) { if ($(id).hidden !== on) $(id).hidden = on; },
    count(word, look) { $('count').className = look; $('count').hidden = false; write('count', word); },
    result(title, lines, open) { write('resultTitle', title); write('resultTimes', lines); if (open) $('result').hidden = false; },
    // somebody to sit on the computer's bikes
    rider: n => walker('moto' + n, [1, 3, 0][n % 3], 3 - n % 3), mount: (m, q) => mount(m, q, false),
    anyoneNear: (q, d) => [player, ...crew.filter(f => f.here)].some(o => o && Math.hypot(o.x - q.x, o.z - q.z) < d),
    parked: q => { if (NET.on) NET.send({ t: 'park', n: vehicles.indexOf(q), p: poseOf(q) }); },
  });
  const inGame = () => starChase.playing || moto.playing || soccer.playing || park1.playing || air.playing || jets.playing || !!fair.riding, roving = () => !!space.riding && space.riding.key === 'rover';

  // ---------- plane races ----------
  const air = AIRRACE.make({
    scene, planes: racers, ground, park, get crew() { return crew; }, t: I18N.t, hint: s => hint(s), sfx: SFX, name: f => nameOf(f), inUse, write: (id, text) => write(id, text),
    player: () => player, me: () => NET.me, online: () => NET.on, leads, send: (m, seat) => NET.send(m, seat),
    yard: () => [...(player && player.plane && !player.heli && air.atYard(player) ? [NET.me] : []), ...crew.filter(f => f.here && !NET.quietOf(f.seat) && f.ride && f.ride.plane && !f.ride.heli && air.atYard(f.ride)).map(f => f.seat)],
    linked: () => crew.filter(f => f.linked), busy: () => racing() || inGame(), mayStart: () => $('result').hidden && !pillion && (player === ethan || (!!player.plane && !player.heli)),
    ready() { $('result').hidden = true; closeChart(); clearKeys(); told = true; snap = true; },
    hide(id, on) { if ($(id).hidden !== on) $(id).hidden = on; },
    count(word, look) { $('count').className = look; $('count').hidden = false; write('count', word); },
    result(title, lines, open) { write('resultTitle', title); write('resultTimes', lines); if (open) $('result').hidden = false; },
    point(turn, up) { $('airWay').style.transform = `rotate(${turn}rad)`; write('airUp', up); },
    anyoneNear: (q, d) => [player, ...crew.filter(f => f.here)].some(o => o && Math.hypot(o.x - q.x, o.z - q.z) < d),
    parked: q => { if (NET.on) NET.send({ t: 'park', n: vehicles.indexOf(q), p: poseOf(q) }); },
  });
  $('air1').textContent = I18N.t('duelLap1'); $('air3').textContent = I18N.t('duelLaps', { n: 3 });
  for (const n of [1, 3]) $('air' + n).onclick = () => air.ask(n);
  $('airRoute').onclick = () => air.cycle('route'); $('airCount').onclick = () => air.cycle('count'); $('airLevel').onclick = () => air.cycle('level'); $('airQuit').onclick = () => air.quit();

  // ---------- jet skis ----------
  jets = JETSKI.make({
    scene, solids, CAR, wet: inSea, push: q => bump(q), get crew() { return crew; }, t: I18N.t, hint: s => hint(s), sfx: SFX, name: f => nameOf(f), inUse, write: (id, text) => write(id, text),
    player: () => player, me: () => NET.me, online: () => NET.on, leads, send: (m, seat) => NET.send(m, seat),
    yard: () => [...(player && player.jet && jets.atYard(player) ? [NET.me] : []), ...crew.filter(f => f.here && !NET.quietOf(f.seat) && f.ride && f.ride.jet && jets.atYard(f.ride)).map(f => f.seat)],
    linked: () => crew.filter(f => f.linked), busy: () => racing() || inGame(), mayStart: () => $('result').hidden && !pillion && (player === ethan || !!player.jet),
    ready() { $('result').hidden = true; closeChart(); clearKeys(); snap = true; },
    hide(id, on) { if ($(id).hidden !== on) $(id).hidden = on; },
    count(word, look) { $('count').className = look; $('count').hidden = false; write('count', word); },
    result(title, lines, open) { write('resultTitle', title); write('resultTimes', lines); if (open) $('result').hidden = false; },
    point(turn) { $('jetWay').style.transform = `rotate(${turn}rad)`; },
    rider: n => walker('jet' + n, [1, 3, 0][n % 3], 3 - n % 3), mount: (m, q) => mount(m, q, false),
    near: (x, z) => !!player && Math.hypot(followed().x - x, followed().z - z) < 170,
    anyoneNear: (q, d) => [player, ...crew.filter(f => f.here)].some(o => o && Math.hypot(o.x - q.x, o.z - q.z) < d),
    parked: q => { if (NET.on) NET.send({ t: 'park', n: vehicles.indexOf(q), p: poseOf(q) }); },
  });
  $('jet1').textContent = I18N.t('duelLap1'); $('jet3').textContent = I18N.t('duelLaps', { n: 3 });
  for (const n of [1, 3]) $('jet' + n).onclick = () => jets.ask(n);
  $('jetRoute').onclick = () => jets.cycle('route'); $('jetCount').onclick = () => jets.cycle('count'); $('jetLevel').onclick = () => jets.cycle('level'); $('jetQuit').onclick = () => jets.quit();

  // ---------- penalties ----------
  let kickHeld = false, kicker = null;
  const onPitch = o => Math.hypot(o.x - MAP.wx(FOOTBALL.MEET.x), o.z - MAP.wz(FOOTBALL.MEET.y)) < FOOTBALL.MEET.r;
  const soccer = FOOTBALL.make({
    scene, get crew() { return crew; }, t: I18N.t, hint: s => hint(s), sfx: SFX, name: f => nameOf(f), write: (id, text) => write(id, text),
    player: () => player, walker: () => ethan, me: () => NET.me, online: () => NET.on, leads, send: (m, seat) => NET.send(m, seat),
    yard: () => [...(player === ethan && !pillion && !cable.riding && !ferry.sailing && !cranes.riding && onPitch(ethan) ? [NET.me] : []), ...crew.filter(f => f.here && !NET.quietOf(f.seat) && !f.ride && !f.carried && !f.aboard && onPitch(f)).map(f => f.seat)],
    linked: () => crew.filter(f => f.linked), busy: () => racing() || inGame(), mayStart: () => $('result').hidden && !pillion,
    ready() { $('result').hidden = true; closeChart(); clearKeys(); kickHeld = false; snap = true; },
    held: () => kickHeld, hold(on) { kickHeld = on; }, near: (x, z) => !!player && Math.hypot(player.x - x, player.z - z) < 60,
    hide(id, on) { if ($(id).hidden !== on) $(id).hidden = on; },
    count(word) { $('count').className = 'word'; $('count').hidden = false; write('count', word); },
    bar(v) { $('powerNow').style.left = v * 100 + '%'; },
    result(title, lines) { write('resultTitle', title); write('resultTimes', lines); $('result').hidden = false; },
    body: i => walker('pen' + i, [1, 3, 0, 1][i], 3), myBody: () => ethan.mesh,
    pose(m, swing, reach) { ETHAN.pose(m, swing); if (reach) for (const a of m.userData.arms) a.rotation.x = -2.7; },
    place(p) {
      Object.assign(ethan, { x: p.x, y: 0, z: p.z, yaw: p.yaw, swing: 0 }); placeEthan();
      ethan.mesh.position.y = p.y; ethan.mesh.rotation.set(0, p.yaw, 0, 'YXZ'); if (p.roll) ethan.mesh.rotateZ(p.roll * (Math.cos(p.yaw - Math.PI / 2) > 0 ? -1 : 1));
    },
  });
  for (const n of [3, 5]) { $('pen' + n).textContent = I18N.t('penRounds', { n }); $('pen' + n).onclick = () => soccer.ask(n); }
  $('penLevel').onclick = () => soccer.cycle(); $('penQuit').onclick = () => soccer.quit();
  $('kick').addEventListener('pointerdown', e => { e.preventDefault(); kicker = e.pointerId; kickHeld = true; });
  for (const kind of ['pointerup', 'pointercancel']) addEventListener(kind, e => { if (e.pointerId === kicker) { kicker = null; kickHeld = false; } });
  addEventListener('keydown', e => { if (e.code === 'Space' && soccer.playing) { e.preventDefault(); if (!e.repeat) kickHeld = true; } });
  addEventListener('keyup', e => { if (e.code === 'Space' && kickHeld) { e.preventDefault(); kickHeld = false; } });
  addEventListener('blur', () => { kicker = null; kickHeld = false; });
  for (const n of [3, 5]) { $('moto' + n).textContent = I18N.t('duelLaps', { n }); $('moto' + n).onclick = () => moto.ask(n); }
  $('motoCount').onclick = () => moto.cycle('count'); $('motoLevel').onclick = () => moto.cycle('level');
  $('motoQuit').onclick = () => moto.quit();

  // ---------- one million baseball ----------
  const park1 = BASEBALL.make({
    scene, ground, top: (x, z) => Math.max(ground(x, z), topAt(x, z)), wet: inSea, road: onRoad, cold: (x, z) => coldAt(x, z) > 0, solids, get crew() { return crew; }, t: I18N.t, lang: I18N.lang, hint: s => hint(s), sfx: SFX, name: f => nameOf(f), write: (id, text) => write(id, text),
    load: () => store.get('baseball'), save: v => store.set('baseball', v), night: () => hour < DAYNIGHT.DAWN || hour > DAYNIGHT.DUSK,
    player: () => player, walker: () => ethan, send: m => { if (NET.on) NET.send(m); }, busy: () => racing() || inGame(), mayStart: () => $('result').hidden && !pillion,
    ready() { $('result').hidden = true; closeChart(); clearKeys(); snap = true; detail.ready(); }, open: () => !$('result').hidden, pet: () => petPicked >= 0,
    near: (x, z, r) => !!player && Math.hypot(player.x - x, player.z - z) < r,
    hide(id, on) { if ($(id).hidden !== on) $(id).hidden = on; }, able(id, on) { $(id).disabled = !on; }, glow(id, on) { $(id).classList.toggle('glow', on); },
    result(title, lines) { write('resultTitle', title); write('resultTimes', lines); $('result').hidden = false; },
    place(p) { Object.assign(ethan, { x: p.x, y: 0, z: p.z, yaw: p.yaw, swing: 0 }); placeEthan(); return ethan.mesh; },
    // both arms forward and the hands together, as round a bat; without x they hang as before
    arms(m, x) { ETHAN.pose(m, 0); const { arms, hand, shoulder } = m.userData; arms.forEach((a, i) => { const side = i ? 1 : -1; a.userData.hang ??= a.rotation.z; if (x !== undefined) a.rotation.x = x; a.rotation.z = x === undefined ? a.userData.hang : -side * Math.asin((shoulder - .09) / hand); }); },
    away(p) { Object.assign(ethan, { x: p.x, z: p.z, yaw: p.yaw }); placeEthan(); snap = true; },
    free() { ethan.yaw = BASEBALL.FACE; placeEthan(); this.arms(ethan.mesh); clearKeys(); snap = true; },
  });
  $('batGo').textContent = I18N.t('batGo'); $('batGo').onclick = () => park1.start(); $('batChange').onclick = () => park1.change(); $('batQuit').onclick = () => park1.quit(); $('batLeave').onclick = $('batAway').onclick = () => park1.leave();
  BASEBALL.UPS.forEach((u, i) => { $('batUp' + i).onclick = () => park1.buy(i); });
  $('swing').addEventListener('pointerdown', e => { e.preventDefault(); park1.strike(); });
  addEventListener('keydown', e => { if (e.code === 'Space' && park1.playing) { e.preventDefault(); if (!e.repeat) park1.strike(); } });
  // the mouse points and clicks; a finger drags the ring
  { let at = null; const v = $('view');
    v.addEventListener('pointerdown', e => { if (!park1.playing) return; at = { x: e.clientX, y: e.clientY }; if (e.pointerType === 'mouse') park1.strike(); });
    addEventListener('pointermove', e => { if (!park1.batting || e.target !== v) return; if (e.pointerType === 'mouse') park1.point(e.clientX, e.clientY, chase); else if (at) { park1.drag(e.clientX - at.x, e.clientY - at.y); at = { x: e.clientX, y: e.clientY }; } }); }

  // ---------- on foot ----------
  // ---------- riding along ----------
  // The first one in a car or on a bike drives; friends who get on after that are passengers, until the driver leaves
  // and the first of them has the wheel. A car takes everybody, a bike two.
  let pillion = null, hostSeat = -1;
  const driverOf = q => crew.find(f => f.here && f.ride === q), aboard = q => crew.filter(f => f.here && f.aboard === q);
  const taken = q => !!q && (!!driverOf(q) || aboard(q).length > 0);
  const full = q => !!q && !!q.info.bike && aboard(q).length + !!driverOf(q) > 1;
  const hostOf = q => driverOf(q) || aboard(q)[0];
  function board(q) {
    const f = hostOf(q);
    pillion = q; hostSeat = f ? f.seat : -1; player = ethan; ethan.mesh.visible = false; follow();
    clearKeys(); $('reset').hidden = true; $('flight').hidden = true; snap = true;
    hint(I18N.t('passengerCar', { name: f ? nameOf(f) : '…' }));
  }
  function follow() { Object.assign(ethan, { x: pillion.x, y: pillion.y, z: pillion.z, yaw: pillion.yaw }); }
  function ridePillion() {
    if (isLiner(pillion)) return rideLiner();
    if (isRide(pillion)) return rideAlong();
    // whoever drives gets into a race car, or out of one again: their passengers go with them
    const host = driverOf(pillion) || crew.find(f => f.here && f.seat === hostSeat);
    if (host) { hostSeat = host.seat; if (host.ride && host.ride !== pillion && fleet.includes(host.ride) && (host.ride.racer || pillion.racer)) { pillion = host.ride; snap = true; return follow(); } }
    if (pillion.racer && !driverOf(pillion)) { const q = pillion; pillion = null; stepOut(q); $('reset').hidden = false; snap = true; return; }
    const before = aboard(pillion).filter(f => f.seat < NET.me && !NET.quietOf(f.seat));
    if (driverOf(pillion)) {
      // two got on the back of a bike at the same moment
      if (pillion.info.bike && before.length) { const q = pillion; pillion = null; stepOut(q); $('reset').hidden = false; snap = true; return hint(I18N.t('bikeFull')); }
      return follow();
    }
    if (before.length) return follow();   // the wheel is theirs
    player = pillion; pillion = null; player.v = 0; player.steer = 0;
    place(player); store.set('car', fleet.indexOf(player));
    $('reset').hidden = false; hint(I18N.t('yourTurn'));
  }
  // on a bike people can be seen
  const turnBy = new THREE.Vector3();
  function mount(m, q, behind) {
    const at = q.mesh.userData.seats[behind ? 'pillion' : 'rider'];
    m.position.copy(q.mesh.position).add(turnBy.set(...at).multiplyScalar(CAR).applyQuaternion(q.mesh.quaternion));
    // short legs: up on the saddle all the same
    if (m.userData.hip) m.position.addScaledVector(turnBy.set(0, 1, 0).applyQuaternion(q.mesh.quaternion), 1.85 * MAN - m.userData.hip * m.scale.y);
    m.quaternion.copy(q.mesh.quaternion); ETHAN.sit(m, behind); m.visible = true;
  }
  function seatPeople() {
    const on = q => q && q.info.bike;
    const mine = pillion || (fleet.includes(player) || (player && (player.moto || player.jet)) ? player : null);
    if (on(mine)) mount(ethan.mesh, mine, !!pillion);
    else if (mine || !player) ethan.mesh.visible = false;
    for (const f of crew) { const q = f.here && (f.aboard || f.ride); if (q && on(q)) mount(bodyOf(f), q, !!f.aboard); }
  }

  // whoever walks: Rethan, Rustin, Yaya, Gerliviry or Ciela, as picked on the first screen. `ethan` stands for any of them.
  // Each has clothes of their own and three spare sets, made when first needed. Those on the friends are copies of these.
  const wardrobe = new Map();
  function walker(seat, n, look) {
    const key = [seat, n, look].join('/');
    if (!wardrobe.has(key)) { const m = FUSE.group(ETHAN.make(ETHAN.people[n], look)); m.scale.setScalar(MAN * ETHAN.people[n].tall); m.visible = false; scene.add(m); wardrobe.set(key, m); }
    return wardrobe.get(key);
  }
  let picked = 0;
  const ethan = { mesh: walker('me', 0, 0), look: 0, x: 0, y: 0, z: 0, yaw: 0, stride: 0, swing: 0 };
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.1, 28), new THREE.MeshBasicMaterial({ color: 0xffcf33, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .15;
  function setWalker(n, look = 0) {
    const was = ethan.mesh, now = walker('me', n, look);
    picked = n; ethan.look = look;
    if (was !== now) {
      now.visible = was.visible; was.visible = false;
      now.position.copy(was.position); now.rotation.copy(was.rotation);
      ethan.mesh = now;
    }
    now.add(ring);
    ring.scale.setScalar(.8 / ethan.mesh.scale.x);   // still easy to spot from above
    store.set('walker', n);
  }
  setWalker(ETHAN.people[store.get('walker')] ? +store.get('walker') : 0);
  // whoever is not being played is at home
  const folkCircles = [];   // the people of the missions who are about
  const homes = HOMES.make({ scene, ground, fleet, fuse: o => FUSE.group(o), scale: MAN }); solids.push(...homes.solids);
  const out = new Set(), whoIsOut = () => { out.clear(); if (player) out.add(picked); for (const f of crew) if (f.here) out.add(f.who); if (quests.out >= 0) out.add(quests.out); return out; };
  let lastCar = null;

  const BODY = .9 * MAN;
  // pushes a walker out of everything solid; says whether it touched anything
  function bump(o) {
    if (SPACE.up(o)) return space.keep(o, BODY);
    if (transit.below(o) || platforms.up(o) || transit.aloft(o.x, o.z, o.y || 0)) return (rooms.inside(o) ? rooms : transit).keep(o);
    let hit = false;
    const push = (px, pz, min) => {
      const dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz);
      if (d >= min || d === 0) return;
      o.x += dx / d * (min - d); o.z += dz / d * (min - d); hit = true;
    };
    if (fence(o, BODY, BODY)) hit = true;
    if (fair.keepOut(o, BODY)) hit = true;
    const aloft = (o.y > 4 && onDeck(o.x, o.z, o.y)) || covered(o.x, o.z, o.y);
    for (const s of around(o.x, o.z).concat(trainCircles, planeCircles, crossings.circles, transit.circles, traffic.circles, homes.circles, folkCircles, space.circles)) {
      if (s.out && inward(s, o)) continue;
      if (s.y === undefined ? aloft : Math.abs(s.y - o.y) > 4) continue;
      if (s.r !== undefined) push(s.x, s.z, s.r + BODY);
      else push(Math.max(s.x - s.hx, Math.min(o.x, s.x + s.hx)), Math.max(s.z - s.hz, Math.min(o.z, s.z + s.hz)), BODY);
    }
    for (const c of fleet) if (Math.abs(c.y - o.y) < 4) for (const e of ENDS) push(c.x + Math.sin(c.yaw) * e, c.z + Math.cos(c.yaw) * e, wide(c) + BODY);
    const x = Math.max(edge.x0 + 1, Math.min(edge.x1 - 1, o.x)), z = Math.max(edge.z0 + 1, Math.min(edge.z1 - 1, o.z));
    if (x !== o.x || z !== o.z) hit = true;
    o.x = x; o.z = z;
    return hit;
  }
  // Whoever walks into the sea, a river or a lake swims. `lay` goes from 0, upright and treading water, to 1, the crawl.
  // The mesh hangs below the surface with only the head and shoulders out; ethan.y stays that of the water.
  // In the shallows one wades: the feet are on the bottom, and the water comes up to the chest before it gets deep.
  const inWater = o => o.y > -3 && o.y < 1 && wadeAt(o.x, o.z, o.y) >= (o.swims ? .92 : 1), wading = (o, neck) => Math.min(1, wadeAt(o.x, o.z, o.y)) * neck * .6;
  const placeEthan = () => {
    ethan.y = surface(ethan.x, ethan.z, ethan.y);
    const m = ethan.mesh; ethan.swims = inWater(ethan);
    const neck = 4.1 * m.scale.y, low = ethan.y > -3 ? wading(ethan, neck) : 0; if (!ethan.swims) { ethan.floats = 0; m.position.set(ethan.x, ethan.y - low, ethan.z); m.rotation.set(0, ethan.yaw, 0); return; }
    const lay = (ethan.lay || 0) * (ethan.floats ?? 1), tilt = .15 * (ethan.floats ?? 1) + 1.2 * lay, back = neck * .5 * Math.sin(tilt), bob = Math.sin(performance.now() / 420) * .05;
    m.position.set(ethan.x - Math.sin(ethan.yaw) * back, ethan.y + (.38 - .2 * lay + bob - neck * Math.cos(tilt)) * (ethan.floats ?? 1) - low * (1 - (ethan.floats ?? 1)), ethan.z - Math.cos(ethan.yaw) * back);
    m.rotation.set(tilt, ethan.yaw, 0, 'YXZ');
  };

  // Running, and swimming fast, for as long as the breath lasts: about eight seconds. It comes back quickest standing still.
  let swamBefore = false, stamina = 1, sprint = false, winded = false, wasTired = false;
  // only while the button is held, as with Shift
  const setSprint = on => { sprint = on; };
  $('sprint').addEventListener('pointerdown', e => { e.preventDefault(); try { $('sprint').setPointerCapture(e.pointerId); } catch {} setSprint(true); if (winded && strolling()) hint(I18N.t('outOfBreath')); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('sprint').addEventListener(t, () => setSprint(false));
  addEventListener('blur', () => setSprint(false));
  function breathe(dt, busy, moving) {
    stamina = Math.max(0, Math.min(1, stamina + (busy ? -dt / (ethan.swims ? 7 : 8) : moving ? dt / 9 : dt / 5)));
    if (stamina === 0 && !winded) { winded = true; if (!wasTired) { wasTired = true; hint(I18N.t('outOfBreath')); } }
    if (winded && stamina > .35) winded = false;
  }
  // Nitro: what whoever has done all hundred missions gets for their cars. It works like the breath of a walker: for as long as the
  // button is held and there is some left. Races stay fair, there nobody has any.
  let nitro = 1, spent = false, blaze = 0;
  const fuelled = () => quests.complete && !pillion && fleet.includes(player) && !racing() && !inGame();
  function burn(car, dt) {
    const on = fuelled() && (sprint || keys.dive) && !spent && !keys.down;
    if (on && !blaze) SFX.nitro(); nitro = Math.max(0, Math.min(1, nitro + (on ? -dt / 4.5 : dt / 9))); blaze = on ? 1 : 0;
    if (!nitro) spent = true; else if (spent && nitro > .35) spent = false;
    return blaze;
  }
  // the flames at the back of a car, one for a bike and two for the others
  const jetsOf = new Map(), flameLook = [0xff8a1e, 0xbfe6ff].map(color => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), flameShape = new THREE.ConeGeometry(.42, 2.6, 10, 1, true).translate(0, 1.3, 0).rotateX(-Math.PI / 2);
  function flames(car, on) {
    let f = jetsOf.get(car); if (!f && !on) return;
    if (!f) {
      const box = new THREE.Box3(), one = new THREE.Box3(), back = new THREE.Matrix4(); car.mesh.updateMatrixWorld(true); back.copy(car.mesh.matrixWorld).invert();
      car.mesh.traverse(m => { if (!m.isMesh) return; m.geometry.computeBoundingBox(); box.union(one.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).applyMatrix4(back)); });
      f = new THREE.Group(); for (const x of car.info.bike ? [0] : [-1, 1]) for (const [n, look] of flameLook.entries()) { const m = new THREE.Mesh(flameShape, look); m.scale.setScalar(n ? .55 : 1); m.position.set(x * box.max.x * .5, car.info.bike ? .9 : .95, box.min.z + .1); f.add(m); }
      car.mesh.add(f); jetsOf.set(car, f);
    }
    f.visible = on; if (on) for (const m of f.children) m.scale.z = (m.material === flameLook[1] ? .55 : 1) * (.75 + Math.random() * .6);
  }
  const showFlames = () => { for (const c of fleet) flames(c, c === player ? blaze > 0 : crew.some(f => f.here && f.hot && f.ride === c)); };
  function showSprint() {
    const on = strolling(), hot = !on && fuelled(), b = $('sprint'), air = on && chute.on;
    if ($('stick').hidden === on) { $('stick').hidden = !on; $('hud').classList.toggle('afoot', on); lean.x = lean.y = 0; if (on && !store.get('strolled')) { store.set('strolled', 1); hint(I18N.t('howToWalk')); } }
    if (!hot) blaze = 0; showFlames();
    if (b.hidden === (on || hot)) { b.hidden = !(on || hot); if (b.hidden) setSprint(false); }
    if (b.hidden) return;
    const named = I18N.t(hot ? 'nitro' : air ? 'sinkFast' : 'run'); if (b.title !== named) { b.title = named; b.setAttribute('aria-label', named); }
    write('sprint', hot ? '🔥' : air ? '⏬' : ethan.swims ? '🏊' : '🏃'); const left = Math.round((hot ? nitro : stamina) * 100) + '%'; if (b.dataset.left !== left) { b.dataset.left = left; b.style.setProperty('--left', left); }
    b.classList.toggle('on', sprint); b.classList.toggle('tired', hot ? spent : winded);
  }
  function walk(dt) {
    const push = pushed(), go = push ? push.force : 0, swam = ethan.swims, fast = go > .5 && (sprint || keys.dive) && !winded, wet = swam ? 0 : Math.min(1, wadeAt(ethan.x, ethan.z, ethan.y)), pace = swam ? (fast ? 7 : 4) : (fast ? 10 : 5.5) * (1 - .5 * wet);
    breathe(dt, fast, !!go); ethan.going = !!go;
    if (push) {
      // from above up is north, otherwise it is where the camera looks; the camera stays as it is while the walker turns
      const way = (view === 'bird' && !transit.below(ethan) ? Math.PI : ethan.yaw + swing) + push.turn, off = Math.atan2(Math.sin(way - ethan.yaw), Math.cos(way - ethan.yaw)), by = off * (1 - Math.exp(-dt * 13));
      ethan.yaw += by; swing -= by;
      ethan.x += Math.sin(way) * go * pace * dt; ethan.z += Math.cos(way) * go * pace * dt;
    }
    bump(ethan);
    if (go) ethan.stride += dt * (swam ? 4.6 : 11) * (fast ? 1.45 : 1) * Math.max(.45, go);
    ethan.beat = (ethan.beat || 0) + dt * (fast ? 1.6 : 1);
    ethan.lay = (ethan.lay || 0) + ((swam && go > 0 ? 1 : 0) - (ethan.lay || 0)) * (1 - Math.exp(-dt * 6));
    ethan.swing += ((go ? Math.sin(ethan.stride) * (fast && !swam ? 1.45 : 1) : 0) - ethan.swing) * (1 - Math.exp(-dt * 14));
    ethan.floats = Math.min(1, (ethan.floats || 0) + dt * 3.5); placeEthan(); if (SPACE.up(ethan)) return space.hop(ethan, dt, go, fast);
    if (ethan.swims !== swam) { jets.splash(ethan.x, ethan.z, 6, 3, .45); if (ethan.swims) SFX.splash(.4); else SFX.paddle(); }
    if (!ethan.swims) {
      // rings round the legs, and drops from whoever runs
      if (wet > .04 && go && (ethan.rings = (ethan.rings || 0) + dt * (fast ? 7 : 4)) > 1) { ethan.rings = 0; jets.splash(ethan.x, ethan.z, 1, 0, .4 + wet * .35); if (fast) jets.splash(ethan.x, ethan.z, 3, 3.5, .35); }
      return ETHAN.pose(ethan.mesh, ethan.swing * (1 - .35 * wet));
    }
    ETHAN.swim(ethan.mesh, ethan.beat, go > 0);
    if (go && Math.random() < dt * (fast ? 16 : 7)) jets.splash(ethan.x - Math.sin(ethan.yaw) * .8, ethan.z - Math.cos(ethan.yaw) * .8, 1, 2, .35);
    if (!swamBefore) { swamBefore = true; hint(I18N.t('howToSwim')); }
  }

  // the car or train Rethan is standing next to, if any
  function nearRide() {
    if (rooms.inside(ethan) || SPACE.up(ethan)) return null;
    const carrier = transit.ride(ethan); if (carrier || transit.below(ethan) || platforms.up(ethan)) return carrier;
    const halt = transit.onPlatform(ethan); const stood = halt >= 0 && trains.find(q => transit.trainAt(q.d, q.v) === halt); if (stood) return stood;
    let best = null, gap = RAD + BODY + 1.6;
    for (const c of fleet) if (Math.abs(c.y - ethan.y) < 4 && !(driverOf(c) && Math.abs(c.v) > 4) && !(c.rival && starChase.live) && !c.racer && !full(c)) for (const e of ENDS) {
      const d = Math.hypot(ethan.x - c.x - Math.sin(c.yaw) * e, ethan.z - c.z - Math.cos(c.yaw) * e);
      if (d < gap) { gap = d; best = c; }
    }
    for (const c of trainCircles) {
      if (Math.abs(c.y - ethan.y) > 4) continue;
      const d = Math.hypot(ethan.x - c.x, ethan.z - c.z);
      if (d < gap) { gap = d; best = c.of; }
    }
    for (const q of [...planes, digger, ...moto.bikes, ...jets.skis]) {
      if (q.rival) continue;
      if (driverOf(q)) continue;
      const d = Math.hypot(ethan.x - q.x, ethan.z - q.z) - 1.5;
      if (q.y - ground(q.x, q.z) < 4 && d < gap) { gap = d; best = q; }
    }
    return best;
  }

  // Rethan gets out on the left if there is room, otherwise on another side
  function stepOut(car) {
    const f = [Math.sin(car.yaw), Math.cos(car.yaw)], left = [f[1], -f[0]];
    const sides = [[left, 4], [left.map(v => -v), 4], [f.map(v => -v), 7.5], [f, 7.5], [left, 7], [left.map(v => -v), 7]];
    const k = car.plane ? PLANE : isTrain(car) ? RAIL : CAR;
    const spots = sides.map(([d, n]) => ({ x: car.x + d[0] * n * k, y: car.y, z: car.z + d[1] * n * k }));
    const free = spots.find(s => !inSea(s.x, s.z) && !bump({ ...s }));
    const spot = free || spots[0];
    if (!free) bump(spot);
    Object.assign(ethan, spot, { y: car.y, yaw: car.yaw, stride: 0, swing: 0 });
    ETHAN.pose(ethan.mesh, 0); placeEthan();
    ethan.mesh.visible = true;
  }

  // one button: get off while nearly stopped, get on when beside a car or the train
  let offer = null, wasWaiting = false;
  // a passenger can get off while the car stands, but not at sea or in the air
  function mayLeave(q) {
    if (isRide(q)) return q.waiting;
    const f = driverOf(q);
    return !f || NET.quietOf(f.seat) || (Math.abs(q.v) < 4 && !ferry.others.has(f.seat) && !cranes.others.has(f.seat));
  }
  // a round button shows only the picture its text begins with; the words are for screen readers
  const ICONS = { bus: '🚌', suv: '🚙', truck: '🛻', racer: '🏎', sports: '🏎', sedan: '🚓', scooter: '🛵' };
  function face(id, text) {
    const b = $(id); if (b.textContent === text) return;
    const cut = text.indexOf(' '), icon = document.createElement('i'), say = document.createElement('span');
    icon.textContent = cut < 0 ? text : text.slice(0, cut); say.textContent = cut < 0 ? '' : text.slice(cut); b.replaceChildren(icon, say); b.title = say.textContent.trim();
  }
  face('swing', I18N.t('batSwing')); face('lift', I18N.t('crane')); face('level', I18N.t('level')); face('kick', I18N.t('kick'));
  // ---------- the parachute ----------
  const chute = PARACHUTE.make({ scene, surface, top: topAt, heat, volcano, edge, sfx: SFX, landed(force) {
    ethan.swims = false; ethan.stride = ethan.swing = ethan.lay = 0; ETHAN.pose(ethan.mesh, 0); bump(ethan); ethan.y = surface(ethan.x, ethan.z, ethan.y); placeEthan(); MISSIONS.note('jumped');
    if (wadeAt(ethan.x, ethan.z, ethan.y) > .05) { SFX.splash(.9); jets.splash(ethan.x, ethan.z, 30, 7, .7); } else { SFX.bump(Math.min(.6, force / 30)); for (let i = 0; i < 6; i++) volcano.puff(ethan.x, ethan.y + .2, ethan.z, .35, 3); }
  } });
  let deserted = null, taught = false;   // the plane that somebody has just jumped out of, on its way home
  // what one could jump out of right now: high enough, and with a parachute
  function jumpFrom() {
    if (!player || flung || racing() || inGame() || chute.on || quests.score < PARACHUTE.NEED) return null;
    const q = pillion ? (pillion.plane || isLiner(pillion) ? pillion : null) : cable.riding ? cable.rider : player.plane ? player : null;
    return q && q.y - Math.max(topAt(q.x, q.z), heat(q.x, q.z)) > PARACHUTE.LEAST ? q : null;
  }
  function jump() {
    const q = jumpFrom(); if (!q) return;
    const a = Math.sin(q.yaw), b = Math.cos(q.yaw), v = isLiner(q) ? 30 : q.v || 0, side = cable.riding ? 4.5 : q.heli ? 3.4 : 5;
    Object.assign(ethan, { x: q.x + b * side, y: q.y - 2, z: q.z - a * side, yaw: q.yaw, alt: undefined, stride: 0, swing: 0, lay: 0, swims: false });
    if (cable.riding) cable.finish(); else if (pillion) { pillion = null; ticket = -1; } else { const from = { x: q.x, y: q.y, z: q.z, yaw: q.yaw, v: Math.max(v, 16) }; park(q); deserted = { q, ...from, t: 0 }; }
    player = ethan; ethan.mesh.visible = true; $('flight').hidden = true; $('reset').hidden = false; clearKeys(); snap = true;
    chute.leap(ethan, a * v * .6, b * v * .6); hint(I18N.t('howToGlide')); updateDoor();
  }
  function glide(dt) {
    const push = pushed(), fast = sprint || keys.dive; let to = null;
    if (push) to = { way: (view === 'bird' ? Math.PI : ethan.yaw + swing) + push.turn, force: push.force };
    const was = ethan.yaw, down = chute.step(ethan, dt, to, fast); if (push) swing -= Math.atan2(Math.sin(ethan.yaw - was), Math.cos(ethan.yaw - was)); else if (!drag) swing *= Math.exp(-dt * .8);
    if (down) { updateDoor(); return; } chute.place(ethan, performance.now() / 1000);
  }
  // nobody is in it: it flies on for a little and is home again
  function flyHome(dt) {
    const d = deserted; if (!d) return; d.t += dt; if (d.t > 6 || d.q === player || driverOf(d.q)) { deserted = null; if (d.t > 6 && d.q !== player) park(d.q); return; }
    d.x += Math.sin(d.yaw) * d.v * dt; d.z += Math.cos(d.yaw) * d.v * dt; d.y += dt * 5; d.v += dt * 6; const m = d.q.mesh; m.position.set(d.x, d.y, d.z); m.rotation.set(d.q.heli ? .1 : -.12, d.yaw, 0, 'YXZ'); if (d.q.heli) m.userData.prop.rotation.y += 22 * dt; else m.userData.prop.rotation.z += 40 * dt;
  }
  function updateDoor() {
    if (chute.on) {   // nothing to do up there but to open it
      for (const id of ['stairs', 'ticket', 'sail', 'lift', 'cable', 'cableBack', 'toy', 'swap', 'dig', 'level']) if ($(id)) $(id).hidden = true;
      offer = null; $('door').hidden = chute.state !== 1; face('door', I18N.t('pullChute')); return;
    }
    updateSail(); updateLift(); updateCable(); updateTicket(); updateDig(); updateStop();
    const ride = !player || flung || racing() || inGame() || ferry.sailing || cranes.riding || cable.riding ? null : pillion ? (mayLeave(pillion) ? pillion : null) : player === ethan ? nearRide() : Math.abs(player.v) < 4 && !(isTrain(player) && player.y > 1 && transit.besideHalt(player.d, player.v) < 0) && !flying() && !(player === digger && site.busy) && !player.air ? player : null;
    const text = !ride ? '' : player !== ethan || pillion ? I18N.t('getOff') : isRide(ride) ? ride.kind === 'express' ? I18N.t('getOnExpress', { name: platforms.nextOf(ride) }) : (ride.kind === 'bus' ? ride.line.icon + ' ' : '') + I18N.t(ride.kind === 'bus' ? 'getOnBus' : 'getOnSub', { n: ride.kind === 'bus' ? ride.line.tag : '' }) : taken(ride) ? I18N.t('rideWith', { name: nameOf(hostOf(ride)) })
      : ride === digger ? I18N.t('getOnDigger') : isTrain(ride) ? I18N.t('getOnTrain') : ride.heli ? I18N.t('getOnHeli') : ride.plane ? I18N.t('getOnPlane') : I18N.t(ride.jet ? 'getOnJet' : ride.info.bike ? 'getOnBike' : 'getOn', { name: ride.info.name });
    offer = ride;
    face('door', player === ethan && !pillion && ride && ICONS[ride.info && ride.info.kind] && !taken(ride) ? text.replace(/^\S+/, ICONS[ride.info.kind]) : text);
    $('door').hidden = !ride;
    if (!ride && jumpFrom()) { face('door', I18N.t('jumpOut')); $('door').hidden = false; if (!taught) { taught = true; hint(I18N.t('mayJump')); } }
  }
  function useDoor() {
    if (chute.on) { chute.pull(); return updateDoor(); }
    updateDoor(); if (!offer && jumpFrom()) return jump();
    if (!offer) return;
    SFX.door(); if (isTrain(offer) && player === ethan) { SFX.whistle(); const f = crew.find(o => o.here && o.carried === 't' && o.train === offer.n); if (f) hint(I18N.t('passenger', { name: nameOf(f) })); }
    if (isLiner(pillion)) return leaveLiner();
    if (isRide(pillion)) return alight();
    if (player === ethan && isRide(offer)) return getAboard(offer);
    if (isTrain(offer) && player === ethan) hint(I18N.t('trainRide'));
    if (pillion) { const q = pillion; pillion = null; stepOut(q); lastCar = lastCar || q; }
    else if (player === ethan && taken(offer)) return board(offer);
    else if (player === ethan) {
      player = offer; ethan.mesh.visible = false;
      if (fleet.includes(player)) store.set('car', fleet.indexOf(player));
      if (player === digger) hint(I18N.t('howToDig'));
      if (player.plane) { told = false; air.atYard(player) || hint(I18N.t(player.heli ? 'howToHover' : 'howToFly')); }
    } else {
      player.v = 0;
      if (player === digger || player.moto || player.jet) player.steer = 0;
      else if (!isTrain(player)) {
        lastCar = player; player.steer = 0;
        for (const p of player.mesh.userData.front) p.rotation.y = 0;
      }
      const halt = isTrain(player) && transit.offTrain(player.d, player.v);
      if (halt) { Object.assign(ethan, halt, { stride: 0, swing: 0 }); ETHAN.pose(ethan.mesh, 0); placeEthan(); ethan.mesh.visible = true; } else stepOut(player);
      player = ethan;
    }
    $('reset').hidden = isTrain(player);
    $('flight').hidden = !player.plane;
    snap = true; updateDoor();
  }
  $('door').onclick = useDoor;

  // ---------- the excavator ----------
  function updateDig() {
    const on = player === digger;
    $('dig').hidden = $('level').hidden = !on;
    if (!on) return;
    $('dig').disabled = site.busy;
    face('dig', I18N.t(site.full ? 'tip' : 'dig'));
  }
  function dig() {
    if (player !== digger || site.busy) return;
    const [x, z] = site.bucketAt(), way = site.full ? 1 : -1;
    if (!site.canDig(x, z)) return hint(I18N.t('digEdge'));
    if ([...afoot(), ...planes].some(o => Math.hypot(o.x - x, o.z - z) < (o.plane ? 5 : 2.4) && o.y < 5)) return hint(I18N.t('digBusy'));
    digger.v = 0; site.begin(x, z, way); MISSIONS.note('dig'); SFX.scoop(way);
    NET.send({ t: 'dig', d: [+x.toFixed(3), +z.toFixed(3), way] });
    updateDoor();
  }
  function levelSite() {
    if (player !== digger || site.busy) return;
    site.level(); SFX.scoop(1); NET.send({ t: 'level' }); updateDoor();
  }
  $('dig').onclick = dig; $('level').onclick = levelSite;
  // something the machine would run into: only going nearer to it is stopped
  const digStop = (x, z, wasX, wasZ) => planeCircles.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 2.6 * CAR && Math.hypot(o.x - x, o.z - z) < Math.hypot(o.x - wasX, o.z - wasZ));

  // ---------- ferries ----------
  let dock = -1;
  function updateSail() {
    dock = !player || isTrain(player) || player.plane || player.jet || ferry.sailing || cranes.riding || cable.riding || pillion ? -1 : ferry.ports.findIndex(q => Math.hypot(player.x - q.x, player.z - q.z) < 11);
    if (dock >= 0 && [...ferry.others.values()].some(o => o.from === dock)) dock = -1;   // a friend is out with this ship
    $('sail').hidden = dock < 0;
    if (dock < 0) return;
    const text = I18N.t('sail', { name: I18N.ports[ferry.next(dock)] });
    face('sail', text);
  }
  // carries whoever is playing, and their car with them
  function standOnDeck() {
    Object.assign(player, { x: boat.x, z: boat.z, yaw: boat.yaw, y: PORTS.DECK });
    player.mesh.position.set(boat.x, PORTS.DECK, boat.z);
    player.mesh.rotation.set(0, boat.yaw, 0);
  }
  function land(port) {
    Object.assign(player, { x: port.x, z: port.z, yaw: port.yaw });
    if (player === ethan) { ETHAN.pose(ethan.mesh, 0); placeEthan(); } else place(player);
    $('reset').hidden = false; snap = true;
  }
  function setSail() {
    updateSail();
    if (dock < 0) return;
    clearKeys();
    if (player !== ethan) { player.v = 0; player.steer = 0; for (const p of player.mesh.userData.front) p.rotation.y = 0; } else ETHAN.pose(ethan.mesh, 0);
    ferry.sail(dock); standOnDeck(); SFX.ship();
    $('reset').hidden = true; snap = true; updateDoor();
  }
  $('sail').onclick = setSail;

  // ---------- riding the cable car ----------
  let stop = -1;
  function updateCable() {
    stop = !player || isTrain(player) || player.plane || player.jet || ferry.sailing || cranes.riding || cable.riding || pillion || (player !== ethan && Math.abs(player.v) > 6) ? -1
      : cable.spots.findIndex(q => Math.hypot(player.x - q.x, player.z - q.z) < 8);
    // the ends of the line lead one way, the stations between lead both
    for (const [id, dir] of [['cable', 1], ['cableBack', -1]]) {
      const b = $(id), to = stop + dir;
      b.hidden = stop < 0 || to < 0 || to >= cable.spots.length;
      if (b.hidden) continue;
      b.disabled = !cable.waiting(stop, dir);   // only a cabin standing there can be boarded
      const text = I18N.t('cable', { name: I18N.stations[to] });
      face(id, text);
    }
  }
  // only Rethan rides: someone driving leaves the car at the station
  function rideCable(dir) {
    updateCable();
    const from = stop, to = stop + dir;
    if (stop < 0 || to < 0 || to >= cable.spots.length || !cable.waiting(from, dir)) return;
    clearKeys();
    if (player !== ethan) {
      player.v = 0; player.steer = 0; lastCar = player;
      for (const p of player.mesh.userData.front) p.rotation.y = 0;
      stepOut(player); player = ethan;
    }
    ethan.mesh.visible = false; cable.ride(from, dir); SFX.door();
    $('reset').hidden = true; snap = true; updateDoor();
  }
  function leaveCable(to) {
    Object.assign(ethan, cable.spots[to], { y: 0, stride: 0, swing: 0 });
    ethan.x += 2.4; bump(ethan); // beside, not inside, anything parked there
    ETHAN.pose(ethan.mesh, 0); placeEthan(); ethan.mesh.visible = true;
    $('reset').hidden = false; snap = true; SFX.chime();
  }
  $('cable').onclick = () => rideCable(1);
  $('cableBack').onclick = () => rideCable(-1);

  // ---------- cranes ----------
  let lift = -1;
  function updateLift() {
    lift = !player || isTrain(player) || player.plane || player.jet || ferry.sailing || cranes.riding || cable.riding || pillion || (player !== ethan && Math.abs(player.v) > 6) ? -1
      : cranes.cranes.findIndex((c, i) => ![...cranes.others.values()].some(o => o.i === i) && Math.hypot(player.x - c.spot.x, player.z - c.spot.z) < 6);
    $('lift').hidden = lift < 0;
  }
  // hangs whoever is playing from the hook
  function hang() {
    player.mesh.position.set(rider.x, rider.y, rider.z);
    player.mesh.rotation.set(0, rider.yaw + rider.spin, 0);
  }
  function putDown() {
    Object.assign(player, { x: rider.x, z: rider.z, yaw: rider.yaw });
    if (player === ethan) placeEthan(); else place(player);
    $('reset').hidden = false; SFX.bump(0);
  }
  function takeLift() {
    updateLift();
    if (lift < 0) return;
    const spot = cranes.cranes[lift].spot;
    clearKeys();
    Object.assign(player, { x: spot.x, z: spot.z });
    if (player === ethan) ETHAN.pose(ethan.mesh, 0);
    else { player.v = 0; player.steer = 0; for (const p of player.mesh.userData.front) p.rotation.y = 0; }
    cranes.start(lift, player.yaw); hang(); SFX.crane();
    $('reset').hidden = true; updateDoor();
  }
  $('lift').onclick = takeLift;

  // ---------- flying as a passenger ----------
  // Every route has its own desk at the airport, and a ticket is bought there on foot. When the airliner next stands at its gate
  // the holder gets on, and gets off at the other end. `ticket` is the number of the desk it was bought at.
  let ticket = -1, desk = -1, called = false;
  const NEAR = 45;
  const other = n => I18N.airports[AIRPORTS.desks[n].to];
  function updateTicket() {
    const away = !player || isTrain(player) || player.plane || player.jet || ferry.sailing || cranes.riding || cable.riding || pillion || racing() || inGame();
    desk = away || (player !== ethan && Math.abs(player.v) > 6) ? -1 : AIRPORTS.desks.findIndex(q => Math.hypot(player.x - q.x, player.z - q.z) < (player === ethan ? 3 : 7));
    if (ticket >= 0 && player && !pillion) {
      const q = AIRPORTS.desks[ticket], here = liners.here(q), near = Math.hypot(player.x - q.x, player.z - q.z) < NEAR;
      if (here && near && player === ethan && !away) return boardLiner(here);
      if (here && !called) { called = true; hint(I18N.t(near ? 'planeOnFoot' : 'planeHere')); }
      if (!here) called = false;
    }
    const shown = !away && (ticket >= 0 || desk >= 0);
    $('ticket').hidden = !shown; $('ticket').disabled = ticket >= 0;
    if (!shown) return;
    const left = ticket < 0 ? 0 : Math.ceil(liners.eta(AIRPORTS.desks[ticket], transit.clock));
    face('ticket', ticket < 0 ? I18N.t('ticket', { name: other(desk) }) : left ? I18N.t('planeIn', { time: Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') }) : I18N.t('planeNow'));
  }
  function buyTicket() {
    updateTicket();
    if (desk < 0 || ticket >= 0) return;
    if (player !== ethan) {   // out of the car first
      player.v = 0; player.steer = 0; lastCar = player;
      for (const p of player.mesh.userData.front) p.rotation.y = 0;
      stepOut(player); player = ethan;
    }
    ticket = desk; called = false; SFX.chime();
    hint(I18N.t('ticketBought', { name: other(ticket) }));
    updateDoor();
  }
  function boardLiner(liner) {
    pillion = liner; ethan.mesh.visible = false; follow(); clearKeys();
    $('ticket').hidden = true; $('reset').hidden = true; snap = true; SFX.door();
    hint(I18N.t('welcome', { name: other(ticket) }));
  }
  function rideLiner() {
    const liner = pillion;
    if (liner.waiting && liner.at !== AIRPORTS.desks[ticket].airport) { const name = I18N.airports[liner.at]; leaveLiner(); MISSIONS.note('liner'); return hint(I18N.t('landed', { name })); }
    follow();
  }
  // off at the gate, and over to the desk there
  function leaveLiner() {
    const q = AIRPORTS.desks.find(d => d.route === pillion.route && d.airport === pillion.at);
    pillion = null; ticket = -1;
    Object.assign(ethan, { x: q.x + 4, y: 0, z: q.z, yaw: q.yaw, stride: 0, swing: 0 }); bump(ethan);
    ETHAN.pose(ethan.mesh, 0); placeEthan(); ethan.mesh.visible = true;
    $('reset').hidden = false; snap = true; SFX.chime(); updateDoor();
  }
  $('ticket').onclick = buyTicket;

  // ---------- by bus and by subway ----------
  let stairs = null, plaything = null, neighbour = null, called4 = '';
  // on as somebody else, from where they live; whoever it was goes home
  $('swap').onclick = () => {
    updateStop(); if (!neighbour) return;
    const p = neighbour; dress(p.n); Object.assign(ethan, { x: p.x, z: p.z, yaw: p.yaw, stride: 0, swing: 0 }); lastCar = taken(p.car) ? null : p.car;
    homes.update(0, ethan, whoIsOut()); bump(ethan); ETHAN.pose(ethan.mesh, 0); placeEthan(); ethan.mesh.visible = true; clearKeys(); snap = true; SFX.chime(); updateDoor();
  };
  $('toy').onclick = () => {
    updateStop(); if (!plaything) return;
    const { n, on } = plaything; rooms.use(n, !on); MISSIONS.note('toy:' + plaything.key); NET.send({ t: 'toy', n, on: !on }); updateStop();
  };
  function updateStop() {
    const walking = player === ethan && !pillion && !cable.riding && !ferry.sailing && !cranes.riding && !racing() && !inGame() && $('result').hidden;
    const home = rooms.inside(ethan);
    stairs = !walking ? null : rooms.way(ethan) || (home ? null : transit.way(ethan));
    $('stairs').hidden = !stairs; if (stairs) face('stairs', stairs.room ? I18N.t(stairs.out ? 'goOut' : 'goIn', { name: stairs.room.name() }) : stairs.express ? I18N.t(stairs.down ? 'fromExpress' : 'toExpress', { name: TRANSIT.name(stairs.express.key) }) : stairs.halt ? I18N.t(stairs.down ? 'fromTrain' : 'toTrain', { name: TRANSIT.name(stairs.halt.key) }) : I18N.t(transit.below(ethan) ? 'goUp' : 'goDown', { n: 'AB'[stairs.n] }));
    neighbour = walking && !home ? homes.near(ethan) : null; $('swap').hidden = !neighbour; if (neighbour) face('swap', I18N.t('swap', { name: ETHAN.people[neighbour.n].name }));
    plaything = walking ? rooms.toyNear(ethan) : null; $('toy').hidden = !plaything; if (plaything) face('toy', plaything.toyIcon + ' ' + I18N.t('toy_' + plaything.key + (plaything.on && !plaything.toy.pulse ? '_off' : '')));
    $('hud').classList.toggle('along', pillion ? pillion !== player : !!fair.riding && !fair.riding.steers);
    const offered = fair.riding || (walking && !home) ? fair.text(ethan, walking) : ''; $('fun').hidden = !offered; if (offered) face('fun', offered);
    const text = fair.riding ? fair.notice(ethan) : !walking ? '' : home ? rooms.roomOf(ethan).icon + ' ' + rooms.roomOf(ethan).name() : fair.notice(ethan) || transit.notice(ethan, trains); $('board').hidden = !text; if (text) write('board', text);
  }
  let wentDown = null;   // the stairs to the subway taken last: up the other ones, one has gone under the street
  $('stairs').onclick = () => {
    updateStop(); if (!stairs) return;
    if (stairs.hall !== undefined) { if (!transit.below(ethan)) wentDown = stairs; else if (wentDown && wentDown.hall === stairs.hall && wentDown.n !== stairs.n) { wentDown = null; MISSIONS.note('under'); } }
    Object.assign(ethan, stairs.room ? rooms.take(stairs) : transit.take(ethan, stairs), { stride: 0, swing: 0 }); bump(ethan); placeEthan(); clearKeys(); snap = true; SFX.door(); updateDoor();
  };
  // off a ride of the carnival, on to one's own feet
  function leaveFair() {
    const to = fair.exit(); Object.assign(ethan, to, { y: SPACE.up(to) ? to.y : 0, alt: undefined, stride: 0, swing: 0, lay: 0, swims: false }); bump(ethan);
    ETHAN.pose(ethan.mesh, 0); placeEthan(); clearKeys(); snap = true; updateDoor();
  }
  $('fun').onclick = () => { updateStop(); if (fair.riding) { if (fair.mayLeave()) { SFX.door(); leaveFair(); } } else if (fair.offer && !$('fun').hidden) fair.board(); updateDoor(); };
  function getAboard(q) {
    pillion = q; ethan.mesh.visible = false; follow(); clearKeys(); called4 = transit.placeOf(q); if (q.kind === 'express') MISSIONS.note('express', q.stop);
    $('reset').hidden = true; snap = true; hint(I18N.t({ bus: 'onBus', sub: 'onSub', express: 'onExpress' }[q.kind])); updateDoor();
  }
  function rideAlong() {
    follow();
    if (!pillion.waiting) { called4 = ''; return; }
    const at = transit.placeOf(pillion); if (at !== called4) { called4 = at; MISSIONS.note(pillion.kind, pillion.kind === 'express' ? pillion.stop : 1); SFX.chime(); hint({ bus: '🚏 ', sub: '🚇 ', express: '🚄 ' }[pillion.kind] + at); }
  }
  // what happens on the rails: every platform called at counts, and a stop made with one's own hand
  let calledAt = -1, rolled = false;
  function watchRails() {
    if (!isTrain(player)) { calledAt = -1; rolled = false; return; }
    const at = transit.trainAt(player.d, player.v);
    if (at < 0) { calledAt = -1; if (player.byHand && Math.abs(player.v) > 3) rolled = true; return; }
    if (at === calledAt) return;
    calledAt = at; MISSIONS.note('halt', at); if (rolled && player.byHand) MISSIONS.note('trainstop'); rolled = false;
  }
  function alight() {
    const at = transit.off(pillion); pillion = null;
    Object.assign(ethan, at, { stride: 0, swing: 0 }); bump(ethan);
    ETHAN.pose(ethan.mesh, 0); placeEthan(); ethan.mesh.visible = true; $('reset').hidden = false; snap = true; updateDoor();
  }

  const marker = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.6, 24), new THREE.MeshBasicMaterial({ color: 0xffcf33, side: THREE.DoubleSide, depthTest: false }));
  marker.rotation.x = -Math.PI / 2; marker.renderOrder = 9; marker.visible = false; scene.add(marker);

  // ---------- missions ----------
  const ofCity = city => NETWORK.METROS.filter(m => m.city === city).flatMap(m => m.stations.flatMap(q => q.in));
  const mapped = list => list.map(q => rug(q.x, q.z)), homeOf = q => q.home || q;
  const quests = QUESTS.make({
    scene, store, sfx: SFX, t: I18N.t, lang: I18N.lang, rooms, ethan, top: topAt, bump, surface, ground, clearKeys, hint: s => hint(s), hush: () => { $('hint').hidden = true; }, face, walker: n => walker('bud', n, 0), setTarget: p => setTarget(p),
    circles: folkCircles, folk(key) { const m = FUSE.group(NPCS.make(key)); m.scale.setScalar(MAN * NPCS.tall(key)); scene.add(m); return m; },
    followed: () => followed(), gaming: () => racing() || (inGame() && !roving()), quiet: () => racing() || (inGame() && !fair.riding) || !$('result').hidden,
    // on what one is under way: '' while something else does the going
    how: () => roving() ? 'rover' : pillion || cable.riding || ferry.sailing || cranes.riding || fair.riding || flung || chute.on ? '' : player === ethan ? 'foot' : isTrain(player) ? 'train' : player.heli ? 'heli' : player.plane ? 'plane' : player.moto ? 'moto' : player.jet ? 'jet' : player === digger ? '' : player.info.bike ? 'bike' : 'car',
    wade: wadeAt, wades: () => player === ethan && !pillion && wadeAt(ethan.x, ethan.z, ethan.y) > .3, wet: inSea, road: onRoad, deck: (x, z) => (VIADUCT.deck(x, z) || { h: ground(x, z) }).h, swims: () => player === ethan && !pillion && !!ethan.swims, erupting: () => volcano.erupting, homes: () => homes.people,
    // room for a walker or a car, clear of everything that stands there or comes by
    clear: (x, z, r) => x > edge.x0 + 4 && x < edge.x1 - 4 && z > edge.z0 + 4 && z < edge.z1 - 4 && !steep(x, z) && !covered(x, z, 0) && RAILWAY.off(...rug(x, z)) > 50 + r * 10 && !VIADUCT.deck(x, z)
      && !around(x, z).some(s => s.r !== undefined ? Math.hypot(s.x - x, s.z - z) < s.r + r : Math.hypot(Math.max(0, Math.abs(s.x - x) - s.hx), Math.max(0, Math.abs(s.z - z) - s.hz)) < r)
      && ![...fleet, ...planes, ...moto.bikes, ...jets.skis].some(q => Math.hypot(homeOf(q).x - x, homeOf(q).z - z) < r + 3),
    near: key => key === 'bus' ? transit.busStops : key === 'sub' ? ofCity('toy') : key === 'subyork' ? ofCity('snow') : key === 'express' ? transit.express.halls.map(h => [h.px, h.py]) : key === 'rail' ? transit.halts.map(h => [h.px, h.py])
      : mapped(key === 'crane' ? cranes.cranes.map(c => c.spot) : key === 'moto' ? moto.bikes.map(homeOf) : key === 'plane' ? planes.filter(q => !q.heli && !racers.includes(q)).map(homeOf) : key === 'heli' ? planes.filter(q => q.heli).map(homeOf) : key === 'desk' ? AIRPORTS.desks : ferry.ports),
    moon: { wet: () => false, road: () => false, clear: space.clear, ground: SPACE.floor, top: SPACE.floor }, pad: [SPACE.PAD.x + 110, SPACE.PAD.y - 60], up: SPACE.up,
    wayLong(a, b) { const way = NAV.route(...a, ...b); let sum = 0; for (let i = 1; i < way.length; i++) sum += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]); return sum / 10; },
    lead(p) { if (!p && !led) return; setTarget(p); led = !!p; },
    // whoever comes along: 'seen' on the back of a bike or beside you on the big wheel, 'inside' where nobody is to be seen, false on foot
    seat(m) {
      if (fair.riding) return fair.beside1(m) ? 'seen' : 'inside';
      if (player === ethan && !pillion && !cable.riding && !ferry.sailing && !cranes.riding) return flung || chute.on ? 'inside' : false;
      if (fleet.includes(player) && player.info.bike && !crew.some(f => f.aboard === player)) { mount(m, player, true); return 'seen'; }
      return 'inside';
    },
    front() { swing = .6; tilt = 0; },   // from a little aside, so as to see whom one is talking to
    busyOnes: () => new Set([picked, ...crew.filter(f => f.here).map(f => f.who)]),
    count(word, look = '') { $('count').className = look; $('count').hidden = !word; write('count', word || ''); },
    result(title, text) { write('resultTitle', title); write('resultTimes', text); $('result').hidden = false; },
    // what goes on round the walker, for those missions that only need it to happen
    around1: () => { const o = followed(), w = weather.now, out = !transit.below(o) && !inTunnel(o.x, o.z, o.y); return { pet: petPicked >= 0, wet: out && w.wet > .3 && coldAt(o.x, o.z, o.y) <= .5, storm: out && w.storm > .6, midnight: hour > 23.5 || hour < .5, friend: crew.some(f => f.here), shared: !!(pillion && !isRide(pillion)) || crew.some(f => f.here && f.aboard && f.aboard === player), volcano: Math.hypot(o.x - volcano.x, o.z - volcano.z) < 260 }; },
  });

  // ---------- minimap, map screen and route ----------
  let led = false, target = null, path = [], reroute = 0, drawMini = 0;
  const routeMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xe0218a, side: THREE.DoubleSide }));
  const pin = new THREE.Mesh(new THREE.ConeGeometry(2.4, 7, 12), new THREE.MeshBasicMaterial({ color: 0xe0218a }));
  pin.rotation.x = Math.PI; routeMesh.frustumCulled = false; routeMesh.visible = pin.visible = false; scene.add(routeMesh, pin);
  const rug = (x, z) => [x * 10 + MAP.W / 2, z * 10 + MAP.H / 2];

  function ribbon() {
    const v = [];
    for (let i = 0; i < path.length - 1; i++) {
      const ax = MAP.wx(path[i][0]), az = MAP.wz(path[i][1]), bx = MAP.wx(path[i + 1][0]), bz = MAP.wz(path[i + 1][1]);
      const len = Math.hypot(bx - ax, bz - az) || 1, ox = -(bz - az) / len * .6, oz = (bx - ax) / len * .6;
      const through = [path[i], path[i + 1]].every(([x, y]) => y === MOUNTAIN.CY && Math.abs(x - MOUNTAIN.CX) <= MOUNTAIN.FOOT + 40);
      const ay = (through ? 0 : ground(ax, az)) + .35, by = (through ? 0 : ground(bx, bz)) + .35;
      v.push(ax + ox, ay, az + oz, ax - ox, ay, az - oz, bx + ox, by, bz + oz, bx + ox, by, bz + oz, ax - ox, ay, az - oz, bx - ox, by, bz - oz);
    }
    routeMesh.geometry.dispose();
    routeMesh.geometry = new THREE.BufferGeometry();
    routeMesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  }
  function setTarget(point) {
    target = point; led = false; path = []; reroute = 0;
    routeMesh.visible = pin.visible = !!point;
    $('clear').hidden = $('chartClear').hidden = !point;
    if (point) pin.position.set(MAP.wx(point[0]), ground(MAP.wx(point[0]), MAP.wz(point[1])) + 7, MAP.wz(point[1]));
  }
  // the name of the place under the small map, for a few seconds after coming into it
  let where, whereFor = 0;
  function nameLand(px, py, dt, up) {
    const c = up ? SPACE.LANDS.moon : CITIES.at(px, py) || SPACE.land(px, py) || null;
    if (c !== where) { const first = where === undefined; where = c; whereFor = first ? 0 : 4; $('where').textContent = c ? c.icon + ' ' + (c.names[I18N.lang] || c.names.en) : '🏠 Toy City'; }
    else whereFor = Math.max(0, whereFor - dt);
    $('where').hidden = !whereFor;
  }
  function navigate(who, dt) {
    if (target && !SPACE.up(who)) {
      if (Math.hypot(who.x - MAP.wx(target[0]), who.z - MAP.wz(target[1])) < 9 && !led) { setTarget(null); SFX.chime(); hint(I18N.t('arrived')); }
      else if ((reroute -= dt) <= 0) { reroute = 1; path = NAV.route(...rug(who.x, who.z), ...target); ribbon(); }
    }
    if ((drawMini -= dt) > 0) return;
    drawMini = .1;
    const [cx, cy] = rug(who.x, who.z), mini = $('mini');
    const world = space.where(who); if (world === 'space') { $('where').hidden = true; return; }
    nameLand(cx, cy, dt, world === 'moon');
    if (world === 'moon') return space.map(mini, who, { marks: quests.moonMarks(), friends: crew.filter(f => f.here && SPACE.up(f)) });
    if (chart.open) drawChart(who);
    else NAV.draw(mini, { cx, cy, k: mini.width / spans[zoomMini], who, path, target, star: starChase.mark || air.mark || jets.mark, friends: crew.filter(f => f.here), places: quests.marks() });
  }
  // the + and - on the driving screen: the bird view while in it, otherwise the minimap
  function zoomBy(step) {
    const clampStep = v => Math.max(0, Math.min(4, v + step));
    if (view === 'chase') zoomMini = clampStep(zoomMini); else zoomBird = clampStep(zoomBird);
    drawMini = 0;
  }
  // the buttons one seldom needs are behind ☰ where there is no room for all of them
  const extras = open => { $('extras').classList.toggle('open', open); $('more').setAttribute('aria-expanded', open); };
  $('more').onclick = () => extras(!$('extras').classList.contains('open'));
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') document.body.classList.add('touch');
    if (!e.target.closest || !e.target.closest('#extras,#more')) extras(false);
  }, true);
  $('extras').addEventListener('click', e => { if (['cam', 'reset', 'full'].includes(e.target.id)) extras(false); });
  // the arrows on the screen stay away where there is a mouse, and so a keyboard, until somebody touches the screen
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) document.body.classList.add('touch');
  $('in').onclick = () => zoomBy(-1);
  $('out').onclick = () => zoomBy(1);
  $('clear').onclick = $('chartClear').onclick = () => setTarget(null);
  $('mute').onclick = () => { SFX.toggle(); $('mute').textContent = SFX.muted ? '🔇' : '🔊'; };
  $('mute').textContent = SFX.muted ? '🔇' : '🔊';
  $('horn').onclick = () => { if (isTrain(player)) SFX.whistle(); else if (player && player !== ethan) { SFX.horn(player.info.kind); NET.send({ t: 'horn' }); } };

  // ---------- the map screen: a flat map to look around and pick a destination on ----------
  const chart = { open: false, cx: 0, cy: 0, k: .1 }, sheet = $('chart'), paper = $('chartPaper');
  // the most important first (see nav.js): what takes one from city to city, then what there is to do
  const places = [
    ...AIRPORTS.list.map(a => [(a.area[0] + a.area[2]) / 2, (a.area[1] + a.area[3]) / 2, '✈']), ...transit.express.halls.map(h => [h.px, h.py, '🚄']),
    ...AIRPORTS.desks.filter(q => !q.n).map(q => [...rug(q.x, q.z), '🎫']),
    ...ferry.ports.map(q => [...rug(q.x, q.z), '⚓']),
    [MOUNTAIN.CX, MOUNTAIN.CY + 2230, '🏁'], [MOUNTAIN.meet.x, MOUNTAIN.meet.y, '🚦'], [STARS.MEET.x, STARS.MEET.y, '⭐'], [MOTO.AREA.x1 + 60, MOTO.AREA.y0 + MOTO.GATE * 10, '🏍'], [FOOTBALL.MEET.x, FOOTBALL.MEET.y, '⚽'], [BASEBALL.HOME.x, BASEBALL.HOME.y, '⚾'], [(AIRRACE.YARD.x0 + AIRRACE.YARD.x1) / 2, (AIRRACE.YARD.y0 + AIRRACE.YARD.y1) / 2, '🛩'], [JETSKI.JETTY.x, JETSKI.JETTY.y1 - 60, '🚤'], [...VOLCANO.view, '🌋'],
    [(DIGGER.AREA.x0 + DIGGER.AREA.x1) / 2, (DIGGER.AREA.y0 + DIGGER.AREA.y1) / 2, '🚧'], ...rooms.places,
    ...WEST.stations.map(([x, y]) => [x, y, '🚡']), ...CARNIVAL.places, ...SPACE.places, ...homes.places, ...transit.places, ...CITIES.places,
  ];
  const towns = [[-300, 500, 'Toy City'], ...CITIES.list.map(c => [(c.land[0].reduce((s, q) => s + q[0], 0)) / c.land[0].length, (c.land[0].reduce((s, q) => s + q[1], 0)) / c.land[0].length, c.names[I18N.lang] || c.names.en])];
  const net = { lines: transit.busWays, stops: transit.busStops, metros: transit.metroWays, express: transit.express.pts, rail: RAILWAY.dots(5), sea: ferry.ports.map(q => q.route.getSpacedPoints(60).map(v => rug(v.x, v.z))), air: liners.ways };
  const dpr = () => Math.min(devicePixelRatio || 1, 2);
  const fit = () => Math.min(innerWidth / (B.x1 - B.x0), innerHeight / (B.y1 - B.y0));
  function settle() {
    chart.k = Math.max(fit(), Math.min(1, chart.k));
    chart.cx = Math.max(B.x0, Math.min(B.x1, chart.cx));
    chart.cy = Math.max(B.y0, Math.min(B.y1, chart.cy));
    drawMini = 0;
  }
  const followed = () => pillion || (cable.riding ? cable.rider : ferry.sailing ? boat : cranes.riding ? rider : player);
  function drawChart(who) {
    const w = Math.round(innerWidth * dpr()), h = Math.round(innerHeight * dpr());
    if (paper.width !== w || paper.height !== h) { paper.width = w; paper.height = h; }
    NAV.draw(paper, { cx: chart.cx, cy: chart.cy, k: chart.k * dpr(), who, path, target, star: starChase.mark || air.mark || jets.mark, friends: crew.filter(f => f.here), places: places.concat(quests.todo()), towns, net, dot: dpr() });
  }
  function centre() { [chart.cx, chart.cy] = rug(followed().x, followed().z); settle(); }
  function openChart() {
    if (!player || SPACE.up(followed())) return;
    clearKeys(); chart.open = true; sheet.hidden = false;
    chart.k = innerWidth / 2400; centre(); drawChart(followed());
  }
  function closeChart() { chart.open = false; sheet.hidden = true; drawMini = 0; }
  // zooms about a point on the screen, so that what is there stays there
  function zoomChart(factor, x = innerWidth / 2, y = innerHeight / 2) {
    const before = chart.k;
    chart.k = Math.max(fit(), Math.min(1, chart.k * factor));
    chart.cx += (x - innerWidth / 2) * (1 / before - 1 / chart.k);
    chart.cy += (y - innerHeight / 2) * (1 / before - 1 / chart.k);
    settle();
  }
  $('mapButton').onclick = $('mini').onclick = openChart;
  $('chartClose').onclick = closeChart;
  $('chartIn').onclick = () => zoomChart(1.5);
  $('chartOut').onclick = () => zoomChart(1 / 1.5);
  $('chartHome').onclick = centre;
  paper.addEventListener('wheel', e => { e.preventDefault(); zoomChart(Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); }, { passive: false });
  // one finger drags, two pinch, and a tap picks a destination
  const fingers = new Map();
  let travelled = 0;
  paper.addEventListener('pointerdown', e => {
    if (!fingers.size) travelled = 0; else travelled = Infinity;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    try { paper.setPointerCapture(e.pointerId); } catch {}
  });
  paper.addEventListener('pointermove', e => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const now = [e.clientX, e.clientY], other = [...fingers].find(([id]) => id !== e.pointerId);
    fingers.set(e.pointerId, now);
    travelled += Math.hypot(now[0] - was[0], now[1] - was[1]);
    if (other) {
      const [ox, oy] = other[1];
      const apart = Math.hypot(was[0] - ox, was[1] - oy), spread = Math.hypot(now[0] - ox, now[1] - oy);
      if (apart > 10) zoomChart(spread / apart, (now[0] + ox) / 2, (now[1] + oy) / 2);
    }
    const share = other ? 2 : 1;
    chart.cx -= (now[0] - was[0]) / share / chart.k; chart.cy -= (now[1] - was[1]) / share / chart.k;
    settle(); drawChart(followed());
  });
  paper.addEventListener('pointerup', e => {
    if (!fingers.delete(e.pointerId) || fingers.size || travelled > 10) return;
    setTarget([chart.cx + (e.clientX - innerWidth / 2) / chart.k, chart.cy + (e.clientY - innerHeight / 2) / chart.k]);
    hint(I18N.t('routing'));
  });
  paper.addEventListener('pointercancel', e => fingers.delete(e.pointerId));

  // ---------- sounds that depend on what is going on ----------
  let chuffIn = 0, whistleIn = 6, stepSide = 0;
  function sounds(dt) {
    const driving = pillion && !isRide(pillion) ? pillion : (!pillion && player && player !== ethan && !isTrain(player) && !ferry.sailing && player);
    SFX.engine(driving ? Math.min(1, Math.abs(driving.v) / driving.info.speed) : 0, driving ? 1 : 0);
    if (!player) return;
    const me = ferry.sailing ? boat : player, far = q => Math.hypot(me.x - q.x, me.z - q.z), train = isTrain(player) ? player : trains.reduce((b, q) => far(q) < far(b) ? q : b), near = Math.max(0, 1 - far(train) / 70);
    if (near > 0 && Math.abs(train.v) > 1) {
      if ((chuffIn -= dt) <= 0) { chuffIn = 4 / Math.abs(train.v); SFX.chuff(isTrain(player) ? 1 : near); }
      if (!isTrain(player) && (whistleIn -= dt) <= 0) { whistleIn = 9; SFX.whistle(near); }
    }
    if (player === ethan && !pillion) {
      const side = Math.sign(Math.sin(ethan.stride));
      if (ethan.going && side !== stepSide) SFX[ethan.swims || wadeAt(ethan.x, ethan.z, ethan.y) > .05 ? 'paddle' : 'step']();
      stepSide = side;
    }
  }

  // ---------- playing together ----------
  // Everybody has a seat, 0 for the host and 1 to 3 for the guests, and `crew` holds the friends by their seat; one's own
  // place in it stays empty. A friend's car or plane is the very same one that stands in this city, moved by what they send.
  // On foot it is a character of their own; in the train, a cabin or a car only the name tag shows.
  // carried: 't' in the train, 'c' in the cable car, 'p' a passenger in `aboard`, 'a' in the airliner; drives: they run the train
  const NOBODY = { here: false, walking: false, ride: null, aboard: null, carried: '', drives: false, fun: null, pet: -1, to: null, who: -1 };
  const COLORS = ['#35d0ff', '#8be04e', '#ff9bd2', '#ffa63d'];
  const crew = COLORS.map((color, seat) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 256; c.height = 80;
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    // the same size however far away, and seen through buildings
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, sizeAttenuation: false, depthTest: false, transparent: true }));
    s.scale.set(.16, .05, 1); s.renderOrder = 10; s.visible = false; scene.add(s);
    let said = '';
    const write = name => {
      if (name === said) return;
      said = name; g.clearRect(0, 0, 256, 80);
      g.fillStyle = color; g.beginPath(); g.roundRect ? g.roundRect(8, 8, 240, 64, 32) : g.rect(8, 8, 240, 64); g.fill();
      g.fillStyle = '#14233a'; g.font = '800 38px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 128, 42, 224);
      map.needsUpdate = true;
    };
    return { ...NOBODY, seat, color, linked: false, x: 0, y: 0, z: 0, yaw: 0, tag: s, write, shown: null };
  });
  const afoot = () => crew.filter(f => f.walking);
  // several have picked the same character or pet: those on the higher seats change clothes, the same on every screen
  const nth = (seat, key, value) => (seat > NET.me && (key === 'who' ? picked : petPicked) === value ? 1 : 0) + crew.filter(f => f.linked && f.seat < seat && f[key] === value).length;
  const lookOf = f => nth(f.seat, 'who', f.who);
  const nameOf = f => { const p = ETHAN.people[f.who], look = p ? lookOf(f) : 0; return p ? p.name + (look ? ' ' + (look + 1) : '') : '…'; };
  const bodyOf = f => walker(f.seat, f.who, lookOf(f));
  let mark = () => {};
  function dress(n = picked) {
    picked = n; setWalker(n, nth(NET.me, 'who', n)); mark();
  }
  const vehicles = [...fleet, ...planes, digger, ...moto.bikes, ...jets.skis];
  const poseOf = o => [o.x, o.y, o.z, o.yaw].map(v => +v.toFixed(3));
  // what arrives comes from outside, so only sound numbers get through
  const sound = (list, n) => Array.isArray(list) && list.length === n && list.every(v => Number.isFinite(v) && Math.abs(v) < 5000);
  const vehicle = n => Number.isInteger(n) ? vehicles[n] : undefined;
  function putAt(q, [x, y, z, yaw]) {
    Object.assign(q, { x, y, z, yaw, v: 0, steer: 0 });
    if (q === digger) return site.settle();
    if (q.moto) return moto.settle(q);
    if (q.jet) return jets.settle(q);
    if (!q.plane) return place(q);
    q.landed = true;
    q.mesh.position.set(x, y, z); q.mesh.rotation.set(0, yaw, 0, 'YXZ');
  }

  let mine = null, sendIn = 0;
  let tick = 0;
  function tellFriend(dt) {
    const now = vehicles.includes(player) ? player : null;
    // whatever was left behind stays exactly where it was left
    if (mine && mine !== now && !driverOf(mine)) NET.send({ t: 'park', n: vehicles.indexOf(mine), p: poseOf(mine) });
    if (mine !== now) sendIn = 0;
    mine = now;
    if (!NET.on || (sendIn -= dt) > 0) return;
    sendIn = 1 / 15;
    // what runs on its own: the host keeps the time, the cable car, the cranes and the airliner, and the train is told by whoever runs it
    if (NET.hosting || trains.some(q => q.conductor)) NET.send({ t: 'lines', ...(NET.hosting && { cable: +cable.clock.toFixed(3), hour: +hour.toFixed(5), day, cranes: cranes.clocks, sub: +transit.clock.toFixed(3), buses: transit.state(), ...((tick = (tick + 1) % 3) || { cars: traffic.state() }) }), trains: trains.map(q => q.conductor ? [+q.d.toFixed(3), +q.v.toFixed(3), +q.waiting] : 0) });
    const who = picked;
    if (!player) return NET.send({ t: 'at', w: who, b: petPicked, n: -2 });
    const carried = pillion || (cable.riding ? cable.rider : isTrain(player) ? player : null), m = now ? now.mesh : ethan.mesh;
    const p = carried ? [carried.x, carried.y, carried.z, 0, carried.yaw, 0] : [m.position.x, m.position.y, m.position.z, m.rotation.x, m.rotation.y, m.rotation.z];
    const still = carried || ferry.sailing || cranes.riding;
    NET.send({ t: 'at', w: who, b: petPicked, ...(park1.playing && { bt: 1 }), ...(blaze && { hot: 1 }), ...(chute.on && { pc: chute.state }), n: now ? vehicles.indexOf(now) : -1, p: p.map(v => +v.toFixed(3)), c: pillion ? (isRide(pillion) ? 'a' : 'p') : cable.riding ? 'c' : isTrain(player) ? 't' : '', ...(isRide(pillion) && { l: carriers.indexOf(pillion) }), ...(pillion && !isRide(pillion) && { q: vehicles.indexOf(pillion) }), ...(isTrain(player) && { tr: player.n, ...(player.conductor && { d: 1 }) }),
      ...(duel.phase === 'run' && { r: +duel.total.toFixed(4) }), ...(fair.riding && { fun: fair.word() }), ...(ferry.trip && { sail: [ferry.trip.from, +ferry.trip.t.toFixed(4)] }), ...(cranes.ride && { lift: [cranes.ride.i, +cranes.ride.t.toFixed(3), +cranes.ride.yaw.toFixed(3)] }),
      // height it stands at, speed, steering, stride
      s: [now ? now.y : p[1], still || !now ? 0 : now.v, now ? now.steer : 0, carried ? 0 : ethan.swing].map(v => +v.toFixed(3)) });
  }

  function friendGone(f) {
    // their car stays where it was last seen
    if (f.ride && f.ride !== player) putAt(f.ride, f.ride.plane || f.ride.racer ? [f.ride.home.x, 0, f.ride.home.z, f.ride.home.yaw] : poseOf(f.ride));
    Object.assign(f, NOBODY, { linked: false });
    ferry.follow(f.seat, null); cranes.follow(f.seat, null);
    dress(); showCrew();
  }
  function showCrew() {
    const seen = new Set();
    for (const f of crew) {
      const q = f.aboard || f.ride;
      if (f.here && (f.walking || (q && q.info.bike))) seen.add(bodyOf(f));
      f.tag.visible = f.here;
      if (f.here) f.write(nameOf(f));
    }
    for (const [key, m] of wardrobe) if (!key.startsWith('me')) m.visible = seen.has(m);
    [...$('cars').children].forEach((b, n) => b.classList.toggle('shared', n < CARS.list.length && taken(fleet[n])));
  }
  function hearFriend(m, from) {
    const f = crew[from];
    if (!f) return;
    if (m.t === 'horn') { if (f.here && player && Math.hypot(player.x - f.x, player.z - f.z) < 90) SFX.horn(f.ride && f.ride.info.kind); return; }
    if (m.t === 'park') { const q = vehicle(m.n), d = q && driverOf(q); if (q && q !== player && (!d || d === f) && sound(m.p, 4)) putAt(q, m.p); return; }
    if (m.t === 'city') {   // where the host's cars and planes stand
      if (from === 0 && Array.isArray(m.all)) m.all.forEach((p, n) => { const q = vehicle(n); if (q && q !== player && sound(p, 4)) putAt(q, p); });
      return;
    }
    // only whoever sits in the excavator digs
    if (m.t === 'dig') { if (f.ride === digger && sound(m.d, 3) && Math.abs(m.d[2]) === 1 && site.canDig(m.d[0], m.d[1])) { site.begin(...m.d); if (player && Math.hypot(player.x - m.d[0], player.z - m.d[1]) < 60) SFX.scoop(m.d[2]); } return; }
    if (m.t === 'level') { if (f.ride === digger) site.level(); return; }
    if (m.t === 'soil') { if (from === 0) site.state = m.s; return; }
    if (m.t === 'tow') { if (sound(m.p, 3)) towing.call(f.seat, { x: m.p[0], z: m.p[1], yaw: m.p[2] }, () => f.here && f.ride && !f.ride.plane ? f.ride.mesh : null); return; }
    if (m.t === 'achoo') { if (sound(m.p, 3) && player) { volcano.blast(...m.p); if (Math.hypot(followed().x - m.p[0], followed().z - m.p[2]) < 200) SFX.achoo(); } return; }
    if (m.t === 'fun') { fair.follow(from, m.cars); return; }
    if (m.t === 'toy') { if (Number.isInteger(m.n) && m.n >= 0 && m.n < rooms.rooms.length) rooms.use(m.n, !!m.on); return; }
    if (m.t === 'air') return air.hear(m, from);
    if (m.t === 'jet') return jets.hear(m, from);
    if (m.t === 'pen') return soccer.hear(m, from);
    if (m.t === 'bat') return park1.hear(m, from);
    if (m.t === 'moto') return moto.hear(m, from);
    if (m.t === 'star') return starChase.hear(m, from);
    if (m.t === 'race') return hearDuel(m, from);
    if (m.t === 'lines') {
      if (from === 0) {
        if (sound([m.cable], 1)) cable.follow(m.cable);
        if (sound(m.cranes, cranes.cranes.length)) cranes.followClocks(m.cranes);
        transit.follow(m.sub, m.buses);
        if (m.cars) traffic.follow(m.cars);
        if (sound([m.hour, m.day], 2) && m.hour >= 0 && m.hour < 24 && m.day >= 0 && m.day <= 1e6) { const gap = (Math.floor(m.day) - day) * 24 + m.hour - hour; passTime(Math.abs(gap) > .1 ? gap : gap * .2); }
      }
      if (Array.isArray(m.trains)) trains.forEach((q, i) => { const l = m.trains[i]; if (sound(l, 3) && Math.abs(l[1]) <= 60) followTrain(q, l); });
      return;
    }
    if (m.t !== 'at' || !ETHAN.people[m.w]) return;
    const here = m.n !== -2;
    if (here && !(sound(m.p, 6) && sound(m.s, 4))) return;
    let ride = here && vehicle(m.n) || null;
    // both got into the same one at the same moment: the lower seat drives, and in a car the other rides along
    const beaten = ride && ride === player;
    if (beaten) {
      if (NET.me < from) return;
      if (ride.plane || ride === digger || ride.moto || ride.jet) { player = null; choose(); say('carTaken'); }
    }
    const carried = here && !ride && (m.c === 't' || m.c === 'c' || m.c === 'a' || (m.c === 'p' && fleet.includes(vehicle(m.q)))) ? m.c : '', on = carried === 'p' ? vehicle(m.q) : carried === 'a' ? carriers[m.l] || carriers[0] : null;
    if (f.ride && f.ride.racer && f.ride !== ride && f.ride !== player && !f.ride.rival) toPit(f.ride);
    const wore = f.who, fresh = !f.here || f.ride !== ride || f.aboard !== on, changed = fresh || wore !== m.w || f.carried !== carried;
    Object.assign(f, { linked: true, here, hot: m.hot === 1, bats: m.bt === 1 && here && !ride && !carried, walking: here && !ride && !carried, ride, aboard: on, carried, train: Number.isInteger(m.tr) && trains[m.tr] ? m.tr : 0, drives: carried === 't' && m.d === 1, fun: here && !ride && !carried ? fair.sound(m.fun) : null, who: m.w, pet: PETS.list[m.b] ? m.b : -1 });
    if (here) {
      f.to = { x: m.p[0], y: m.p[1], z: m.p[2], rx: m.p[3], yaw: m.p[4], rz: m.p[5], base: m.s[0], v: m.s[1], steer: m.s[2], swing: m.s[3] };
      if (fresh) f.jump = true;
    }
    f.falls = here && (m.pc === 1 || m.pc === 2) ? m.pc : 0;
    const foe = duel.foes.find(o => o.seat === from);
    if (foe && here && Number.isFinite(m.r)) foe.at = m.r;
    // the ship or the crane that has them
    const at = (list, n, count, most) => here && sound(list, n) && Number.isInteger(list[0]) && list[0] >= 0 && list[0] < count && list[1] >= 0 && list[1] <= most;
    if (at(m.sail, 2, ferry.ports.length, 1)) {
      if (ferry.follow(from, ...m.sail) && player && Math.hypot(player.x - m.p[0], player.z - m.p[2]) < 120) SFX.ship();
    } else ferry.follow(from, null);
    if (at(m.lift, 3, cranes.cranes.length, 11)) cranes.follow(from, ...m.lift); else cranes.follow(from, null);
    if (beaten && !ride.plane && ride !== digger && !ride.moto && !ride.jet) { quitDuel(); board(ride); }
    if (f.who !== wore) dress();
    if (changed) showCrew();
  }
  const nearer = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  // drivers first, so that their passengers find the car where it is now
  function moveCrew(dt) {
    for (const f of crew) if (!f.aboard) moveFriend(f, dt);
    for (const f of crew) if (f.aboard) moveFriend(f, dt);
  }
  function moveFriend(f, dt) {
    const to = f.to;
    if (!f.here || !to) return;
    if (f.carried === 't') { const q = trains[f.train]; Object.assign(to, { x: q.x, y: q.y + 1.5, z: q.z, yaw: q.yaw }); }   // where the train is on this screen
    if (f.aboard) { const q = f.aboard; Object.assign(to, { x: q.x, y: q.y, z: q.z, yaw: q.yaw }); }
    // likewise the ship and the hook
    const sail = ferry.others.get(f.seat), boatOf = sail && sail.boat, hold = !sail && cranes.others.get(f.seat), hook = hold && hold.rider;
    if (boatOf) Object.assign(to, { x: boatOf.x, y: PORTS.DECK, z: boatOf.z, yaw: boatOf.yaw });
    if (hook) Object.assign(to, { x: hook.x, y: hook.y, z: hook.z, yaw: hook.yaw + hook.spin });
    const q = f.ride, m = q ? q.mesh : bodyOf(f);
    // carry on along the last known course until the next word, unless none comes
    if (!NET.quietOf(f.seat)) { to.x += Math.sin(to.yaw) * to.v * dt; to.z += Math.cos(to.yaw) * to.v * dt; }
    if (m !== f.shown) { f.shown = m; f.jump = true; }
    const k = f.jump || Math.hypot(to.x - m.position.x, to.z - m.position.z) > 40 ? 1 : 1 - Math.exp(-dt * 12);
    f.jump = !!(f.carried === 't' || f.aboard || boatOf || hook);
    const p = m.position, r = m.rotation;
    p.set(p.x + (to.x - p.x) * k, p.y + (to.y - p.y) * k, p.z + (to.z - p.z) * k);
    r.set(nearer(r.x, to.rx, k), nearer(r.y, to.yaw, k), nearer(r.z, to.rz, k), 'YXZ');
    Object.assign(f, { x: p.x, y: p.y, z: p.z, yaw: r.y });
    if (q) {
      Object.assign(q, { x: p.x, y: to.base, z: p.z, yaw: r.y, v: to.v, steer: to.steer });
      const u = q.mesh.userData;
      if (!q.plane) {
        for (const w of u.wheels) w.rotation.x += to.v * dt / (1.05 * CAR);
        for (const o of u.front) o.rotation.y = to.steer * .45;
      } else if (q.heli) { if (to.y > ground(p.x, p.z) + .3) { u.prop.rotation.y += 22 * dt; u.tail.rotation.x += 30 * dt; } }
      else u.prop.rotation.z += (8 + Math.abs(to.v)) * dt;
    } else if (f.walking && to.y < -.1 && to.y > -30 && inWater({ x: p.x, y: 0, z: p.z, swims: true })) ETHAN.swim(m, performance.now() / 1000 + f.seat, to.rx > .7);
    else if (f.falls && f.walking) ETHAN.fly(m, f.falls, performance.now() / 1000 + f.seat);
    else ETHAN.pose(m, to.swing);
    if (f.unseen && !f.fun) { f.unseen = false; m.visible = !!f.walking; }
    if (f.fun) { f.unseen = f.fun[0] === 8; fair.place(m, f.seat, f.fun); Object.assign(f, { x: p.x, y: p.y, z: p.z }); f.jump = true; }   // where their ride is on this screen
    // one above the other over those who sit together
    const above = f.aboard ? 1 + aboard(f.aboard).indexOf(f) : f.carried === 't' ? crew.filter(o => o.here && o.carried === 't' && o.train === f.train && o.seat < f.seat).length : 0;
    f.tag.position.set(p.x, p.y + (q && q.plane || isLiner(f.aboard) ? 7 : q || f.aboard ? 4.5 : 3.6) + above * 1.7, p.z);
  }

  // ---------- pets ----------
  // each device moves all the pets by itself; all the others need to be told is which one came along
  const petWorld = { push: bump, wet: (x, z, y) => !(y < -1000) && inSea(x, z), height: (x, z, y) => { const h = surface(x, z, y); return h - (h < 1 && h > -30 ? Math.min(.5, 1.4 * wadeAt(x, z, h)) : 0); } };
  const pet = PETS.companion(scene, petWorld);
  for (const f of crew) f.companion = PETS.companion(scene, petWorld);
  let petPicked = PETS.list[store.get('pet')] ? +store.get('pet') : -1, markPets = () => {};
  function pickPet(n) { petPicked = n; store.set('pet', n); markPets(); }
  const roofs = new Map();
  // On the roof of a car, behind the cockpit of a plane, on a skid of the helicopter. Those with several pets aboard share
  // the roof between them, or the ends of a bike. seat: whose pet it is.
  function petSeat(q, seat) {
    const own = { seat: NET.me, pet: petPicked };
    const people = [driverOf(q) || (player === q ? own : null), ...[...aboard(q), ...(pillion === q ? [own] : [])].sort((a, b) => a.seat - b.seat)].filter(Boolean);
    if (q.info.bike) return { mesh: q.mesh, at: q.mesh.userData.seats[people.length < 2 ? 'pet' : people[0].seat === seat ? 'front' : 'rack'] };
    if (!roofs.has(q)) roofs.set(q, q === digger ? [1, 4.95, .4] : q.heli ? [2.1, .28, .6] : q.plane ? [0, 2.95, -1.1] : PETS.roof(q.mesh));
    const [x, y, z] = roofs.get(q), pets = people.filter(o => o.pet >= 0), n = pets.findIndex(o => o.seat === seat);
    return { mesh: q.mesh, at: pets.length < 2 ? [x, y, z] : [n % 2 ? -.75 : .75, y, z + (pets.length > 2 ? (n < 2 ? .8 : -.8) : 0)] };
  }
  // of someone on foot: next to them on a ship's deck, in their arms on a crane's hook
  const besides = m => ({ mesh: m, at: [2.6, 0, -.6] }), carriedIn = m => ({ mesh: m, at: [0, 1.9, 1.3] });
  const onWagon = (seat, train) => ({ mesh: train.wagons[1 + seat], at: [0, 4.6, 0] });
  const onRover = n => ({ mesh: space.buggies[n].mesh, at: [0, 1.5, -1.5] });
  function movePets(dt) {
    let mine = null;
    if (player && !cable.riding && (!fair.riding || roving()) && !isRide(pillion)) {   // in the cabin or the airliner it is out of sight, like its owner
      const seat = roving() ? onRover(space.riding.n) : pillion ? petSeat(pillion, NET.me) : isTrain(player) ? onWagon(NET.me, player) : player !== ethan ? petSeat(player, NET.me) : ferry.sailing ? besides(ethan.mesh) : cranes.riding ? carriedIn(ethan.mesh) : null;
      mine = { x: player.x, y: player.y, z: player.z, yaw: player.yaw, seat, post: park1.playing ? park1.post() : null };
    }
    pet.update(dt, petPicked, petPicked < 0 ? 0 : nth(NET.me, 'pet', petPicked), mine);
    for (const f of crew) {
      let theirs = null;
      if (f.here && f.to && f.carried !== 'c' && f.carried !== 'a' && (!f.fun || f.fun[0] === 7) && !(f.bats && park1.playing)) {
        const q = f.aboard || f.ride, seat = f.fun ? onRover(f.fun[1]) : q ? petSeat(q, f.seat) : f.carried === 't' ? onWagon(f.seat, trains[f.train]) : ferry.others.has(f.seat) ? besides(bodyOf(f)) : cranes.others.has(f.seat) ? carriedIn(bodyOf(f)) : null;
        theirs = { x: f.x, y: f.y, z: f.z, yaw: f.yaw, seat, post: f.bats ? park1.post(crew.filter(o => o.bats && o.seat < f.seat).length) : null };
      }
      f.companion.update(dt, f.here ? f.pet : -1, f.pet < 0 ? 0 : nth(f.seat, 'pet', f.pet), theirs);
    }
  }

  // the room on the first screen
  let trouble = '';
  const say = key => { trouble = key; showRoom(); hint(I18N.t(key)); };
  function showRoom() {
    const s = NET.status, off = s === 'off';
    $('roomSays').textContent = [trouble && I18N.t(trouble, { n: NET.LENGTH }), off ? !trouble && I18N.t('roomHow') : I18N.t(s === 'on' ? 'friendOn' : s, { code: NET.code, n: NET.players })].filter(Boolean).join(' ');
    $('roomStart').hidden = !off; $('roomLeave').hidden = off;
    // more can come in until all four are there
    const open = NET.hosting && (s === 'waiting' || (s === 'on' && NET.players < NET.SEATS));
    $('roomOpen').hidden = !open;
    if (open && $('roomCode').textContent !== NET.code) { $('roomCode').textContent = NET.code; $('roomQr').src = NET.qr(); }
  }
  function openRoom(show) { $('room').hidden = !show; $('together').setAttribute('aria-expanded', show); showRoom(); }
  NET.onchange = why => { trouble = why; showRoom(); };
  NET.onopen = seat => {
    crew[seat].linked = true;
    hint(I18N.t('friendIn')); SFX.chime();
    if (NET.hosting) { NET.send({ t: 'city', all: vehicles.map(poseOf) }, seat); NET.send({ t: 'soil', s: site.state }, seat); }
    dress(); sendIn = 0;
  };
  NET.onclose = seat => { const f = crew[seat], name = nameOf(f); foeQuit(seat); starChase.lost(seat); moto.lost(seat); soccer.lost(seat); f.batBest = 0; park1.refresh(); air.lost(seat); jets.lost(seat); friendGone(f); hint(I18N.t('friendLost', { name })); };
  NET.onmessage = hearFriend;
  $('together').onclick = () => openRoom($('room').hidden);
  $('roomHost').onclick = () => NET.host();
  $('roomLeave').onclick = () => NET.leave();
  $('roomInput').maxLength = NET.LENGTH;
  function joinRoom() {
    const code = NET.clean($('roomInput').value);
    if (code.length === NET.LENGTH) { $('roomInput').blur(); NET.join(code); } else { trouble = 'shortCode'; showRoom(); }
  }
  $('roomForm').onsubmit = e => { e.preventDefault(); joinRoom(); };

  // ---------- screens ----------
  // what the menu will start with, and whether whoever opened it was on foot and has not picked anything else since
  let player = null, chosen = 0, onFoot = false;

  function labels() {
    $('cam').textContent = I18N.t(view === 'chase' ? 'bird' : 'three');
  }
  function toggleView() { view = view === 'chase' ? 'bird' : 'chase'; store.set('view', view); snap = true; labels(); }
  function reset() {
    if (!player || isTrain(player) || ferry.sailing || cranes.riding || cable.riding || pillion) return;
    if (fair.riding) { if (fair.mayLeave() || !space.riding) leaveFair(); return; }
    if (SPACE.up(ethan) && player === ethan) { Object.assign(ethan, space.GATE, { y: SPACE.Y, alt: undefined }); bump(ethan); placeEthan(); snap = true; return; }   // back to the spaceship
    if (racing()) { if (duel.phase === 'run') toTrack(duel.along); return; }   // back on to the track, where it was left
    if (starChase.playing) starChase.rescue(player);
    else if (player.moto) moto.rescue(player);
    else if (player.jet) jets.rescue(player);
    else if (air.playing) air.rescue(player);
    else if (player === ethan) { if (chute.on) { chute.stop(); ETHAN.pose(ethan.mesh, 0); } stepOut(lastCar); }
    else if (player.plane) park(player);
    else if (player === digger) { if (!site.busy) putAt(digger, [digger.home.x, 0, digger.home.z, digger.home.yaw]); }
    else { Object.assign(player, player.home, { v: 0, steer: 0, y: 0 }); place(player); }
    snap = true;
  }
  function start(n) {
    const count = CARS.list.length, shared = n < count && taken(fleet[n]);
    if (shared && full(fleet[n])) return say('bikeFull');
    if (n < count) player = fleet[n];
    else {
      const free = planes.slice(0, AIRPORTS.list.length * 2).filter(q => q.heli === (n !== count)).find(q => !driverOf(q));
      if (!free) return say('carTaken');
      player = free; park(player); told = false; air.atYard(player) || hint(I18N.t(player.heli ? 'howToHover' : 'howToFly'));
    }
    $('flight').hidden = !player.plane; ethan.mesh.visible = false; store.set('car', n); $('reset').hidden = false; clearKeys(); snap = true;
    $('select').hidden = true; $('hud').hidden = false; labels();
    if (shared) board(fleet[n]);
  }
  // ---------- where one was, for the next visit ----------
  // Only a place one can simply appear in again is kept: roaming freely, on the ground, by oneself. During anything else the last such
  // place stays. Inside a building it is the spot before its door.
  function saveSpot() {
    const two = v => +v.toFixed(2);
    if (player === ethan && SPACE.up(ethan) && !pillion && $('result').hidden && (!fair.riding || roving())) {   // on the Moon, by the spaceship if the spot itself is no good
      const q = space.clear(ethan.x, ethan.z, 1) && !roving() ? ethan : space.GATE;
      return store.set('spot', JSON.stringify({ moon: true, foot: true, at: [two(q.x), two(q.z), two(q.yaw)], car: -1, park: null }));
    }
    if (!player || pillion || flung || racing() || inGame() || !$('result').hidden || cable.riding || ferry.sailing || cranes.riding) return;
    const foot = player === ethan;
    if (!foot && (!fleet.includes(player) || player.racer)) return;
    const room = foot && rooms.inside(player), at = room ? rooms.take({ room: rooms.roomOf(player), out: true }) : player;
    if (!safeSpot(at, foot) || (!room && Math.abs(at.y - ground(at.x, at.z)) > .6)) return;
    const car = foot ? lastCar : player, near = car && fleet.includes(car) && !car.racer && !taken(car) && safeSpot(car) && Math.abs(car.y - ground(car.x, car.z)) < .6 ? car : null, r = v => +v.toFixed(2);
    store.set('spot', JSON.stringify({ foot, at: [r(at.x), r(at.z), r(at.yaw)], car: car && fleet.includes(car) && !car.racer ? fleet.indexOf(car) : -1, park: near ? [r(near.x), r(near.z), r(near.yaw)] : null }));
  }
  function safeSpot(o, foot) {
    const size = foot ? BODY : 1.7;
    return o.x > edge.x0 + 2 && o.x < edge.x1 - 2 && o.z > edge.z0 + 2 && o.z < edge.z1 - 2 && !inSea(o.x, o.z) && Math.hypot(o.x - volcano.x, o.z - volcano.z) * 10 > VOLCANO.TICKLE + 100 && !solids.some(s => (s.y === undefined || s.y < 3) && (s.r !== undefined
      ? Math.hypot(s.x - o.x, s.z - o.z) < s.r + size : Math.hypot(Math.max(0, Math.abs(o.x - s.x) - s.hx), Math.max(0, Math.abs(o.z - s.z) - s.hz)) < size));
  }
  // what was kept, or null if there is nothing or it no longer fits this city
  function readSpot() {
    try {
      const s = JSON.parse(store.get('spot')), good = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite), pose = p => ({ x: p[0], z: p[1], yaw: p[2] });
      if (!s || !good(s.at) || !Number.isInteger(s.car) || s.car >= CARS.list.length || (!s.foot && s.car < 0) || !(s.moon ? space.clear(s.at[0], s.at[1], .5) : safeSpot(pose(s.at), !!s.foot))) return null;
      return { moon: !!s.moon, foot: !!s.foot, at: pose(s.at), car: s.car, park: good(s.park) && safeSpot(pose(s.park)) ? pose(s.park) : null };
    } catch { return null; }
  }
  let resume = null, helped = false;
  const resuming = () => !!resume && picked === resumeWho && (onFoot ? resume.foot : !resume.foot && chosen === resume.car);
  function comeBack() {
    const { foot, at, car, park: left, moon } = resume, q = fleet[car], stand = foot ? left : at;
    if (q && stand && !taken(q) && !fleet.some(o => o !== q && Math.hypot(o.x - stand.x, o.z - stand.z) < 3.6)) { Object.assign(q, stand, { v: 0, steer: 0, y: ground(stand.x, stand.z) }); place(q); }
    if (foot) { Object.assign(ethan, at, { y: moon ? SPACE.floor(at.x, at.z) : ground(at.x, at.z), alt: undefined, stride: 0, swing: 0 }); lastCar = q || null; }
  }
  for (const [o, k] of [[window, 'pagehide'], [document, 'visibilitychange']]) o.addEventListener(k, () => { if (k === 'pagehide' || document.hidden) saveSpot(); });

  // the weather of the coming day, on a tap on the clock
  function showForecast() {
    const o = player || { x: 0, z: 0, y: 0 };
    $('forecastList').innerHTML = WEATHER.forecast(day * 24 + hour, coldAt(o.x, o.z, o.y)).map((f, i) => `<li${f.wet ? ' class="wet"' : ''}><span>${i ? String(f.hour).padStart(2, '0') + ':00' : I18N.t('now')}</span><i>${f.icon}</i><b>${f.chance}%</b></li>`).join('');
  }
  $('clock').onclick = $('forecast').onclick = () => { const open = $('forecast').hidden; if (open) showForecast(); $('forecast').hidden = !open; $('clock').setAttribute('aria-expanded', open); };

  // a tap on a card only picks it; the close button starts the game
  let byHand = false, movingIn = false, resumeWho = picked;
  function pickRide(n, hand = true) { chosen = n; onFoot = false; if (hand) { byHand = true; movingIn = false; } markRide(); $('close').textContent = I18N.t(resuming() ? 'resume' : 'play'); }
  // somebody else is played from their own home, with what is parked there, unless another ride has been picked
  function pickWho(n) {
    const other = n !== picked; dress(n); if (!other || byHand) return;
    movingIn = true; pickRide(HOMES.list[n].car, false); const b = $('cars').children[chosen]; if (b) b.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  const markRide = () => [...$('cars').children].forEach((b, n) => { const on = n === chosen && !onFoot; b.classList.toggle('last', on); b.setAttribute('aria-pressed', on); });
  function closeMenu() {
    if ($('select').hidden) return;
    if (resuming()) comeBack();
    if (!helped) { helped = true; $('keysHelp').hidden = false; setTimeout(() => { $('keysHelp').hidden = true; }, 40000); }
    const house = movingIn && homes.people[picked], ride = house && fleet[HOMES.list[picked].car];
    if (house && taken(ride)) { onFoot = true; Object.assign(ethan, { x: house.x, z: house.z, yaw: house.yaw, y: 0, stride: 0, swing: 0 }); lastCar = null; }   // a friend has it
    else if (house) putAt(ride, [ride.home.x, 0, ride.home.z, ride.home.yaw]);
    movingIn = byHand = false;
    if (!onFoot) {
      start(chosen);
      if (!player) { openRoom(true); $('select').scrollTop = 0; }   // somebody has it: the reason is at the top
      else resume = null;
      return;
    }
    resume = null; player = ethan; ethan.mesh.visible = true; bump(ethan); placeEthan();
    $('flight').hidden = true; clearKeys(); snap = true;
    $('select').hidden = true; $('hud').hidden = false; labels(); updateDoor();
  }
  $('close').onclick = closeMenu;
  function choose() {
    const riding = !!pillion;
    quitDuel(); starChase.quit(); moto.quit(); soccer.quit(); park1.quit(); air.quit(); jets.quit(); quests.quit(); quests.shut(); if (player && fair.riding) leaveFair(); $('result').hidden = true; leaveResult();
    if (player && cranes.riding) { cranes.finish(); putDown(); }
    if (player && cable.riding) leaveCable(cable.finish());
    if (player && ferry.sailing) land(ferry.finish());
    if (flying()) park(player);
    if (chute.on) { chute.stop(); ETHAN.pose(ethan.mesh, 0); ethan.y = surface(ethan.x, ethan.z, 0); bump(ethan); }
    pillion = null; ticket = -1;
    onFoot = player === ethan && !riding;   // back to the same spot, if nothing else is picked
    if (player) { $('close').textContent = I18N.t('close'); player.v = 0; player = null; }
    ethan.mesh.visible = false; updateDoor(); closeChart();
    clearKeys(); byHand = movingIn = false;
    const last = parseInt(store.get('car'), 10);
    chosen = last >= 0 && last < $('cars').children.length ? last : 0; markRide();
    $('select').hidden = false; $('hud').hidden = true;
  }
  $('cam').onclick = toggleView;
  $('reset').onclick = reset;
  $('back').onclick = choose;

  // iPhone Safari has no fullscreen for web pages, so there the button explains the way around it
  const root = document.documentElement;
  const enter = root.requestFullscreen || root.webkitRequestFullscreen;
  const current = () => document.fullscreenElement || document.webkitFullscreenElement;
  let hintTimer;
  function hint(text) {
    if (park1.playing) return;   // nothing pops up over somebody at bat
    $('hint').textContent = text; $('hint').hidden = false;
    clearTimeout(hintTimer); hintTimer = setTimeout(() => { $('hint').hidden = true; }, 5000);
  }
  const noFull = () => hint(I18N.t('noFull'));
  $('full').onclick = async () => {
    try {
      if (current()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else if (enter) await enter.call(root);
      else noFull();
    } catch { noFull(); }
  };
  // opened from the home screen it already fills the screen
  $('full').hidden = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

  // car cards, each with a picture rendered from its own model
  {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setSize(320, 240, false);
    const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 4 / 3, 1, 100);
    s.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2.2));
    const l = new THREE.DirectionalLight(0xffffff, 1.6); l.position.set(3, 8, 6); s.add(l);
    cam.position.set(16, 11, 17); cam.lookAt(0, 1.8, 0);
    CARS.list.forEach((info, n) => {
      const m = CARS.make(info); s.add(m); r.render(s, cam); s.remove(m);
      const b = document.createElement('button'), img = new Image(), name = document.createElement('span');
      img.src = r.domElement.toDataURL(); img.alt = ''; name.textContent = info.name;
      const best = document.createElement('em'), bars = document.createElement('div'); best.textContent = info.icon + ' ' + I18N.t('best_' + info.kind); bars.className = 'stats';
      for (const [icon, key, v] of [['🏁', 'statSpeed', (info.speed - 25) / 33], ['⚡', 'statAccel', info.accel / 38], ['↩️', 'statTurn', (info.turn - 1.2) / 2.3], ['🌲', 'statRough', info.rough]]) {
        const i = document.createElement('i'), bar = document.createElement('b'); bar.style.setProperty('--v', Math.round(Math.max(.08, Math.min(1, v)) * 100) + '%'); i.append(icon, bar); i.title = I18N.t(key); bars.append(i);
      }
      const lives = document.createElement('small'); lives.className = 'lives'; lives.textContent = '📍 ' + TRANSIT.name(info.live);
      b.append(img, name, lives, best, bars); b.onclick = () => pickRide(n); $('cars').append(b);
    });
    [[AIRPORTS.plane(0xd8483c), 'plane'], [AIRPORTS.helicopter(0xf2b020), 'heli']].forEach(([m, key], k) => {
      s.add(m); r.render(s, cam); s.remove(m);
      const b = document.createElement('button'), img = new Image(), name = document.createElement('span');
      img.src = r.domElement.toDataURL(); img.alt = ''; name.textContent = I18N.t(key);
      b.append(img, name); b.onclick = () => pickRide(CARS.list.length + k); $('cars').append(b);
    });
    // the characters, all from the same distance so that the taller one looks it
    cam.position.set(2.5, 3.4, 11); cam.lookAt(0, 2.6, 0);
    mark = () => [...$('people').children].forEach((b, n) => {
      const on = n === picked, src = b.looks[on ? ethan.look : 0];
      b.setAttribute('aria-pressed', on);
      if (b.firstChild.src !== src) b.firstChild.src = src;
    });
    ETHAN.people.forEach((who, n) => {
      const looks = [0, 1, 2, 3].map(look => {
        const m = ETHAN.make(who, look); m.scale.setScalar(who.tall); s.add(m); r.render(s, cam); s.remove(m);
        return r.domElement.toDataURL();
      });
      const b = document.createElement('button'), img = new Image(), name = document.createElement('span');
      b.looks = looks; img.alt = ''; name.textContent = who.name;
      const lives = document.createElement('small'); lives.className = 'lives'; lives.textContent = '🏠 ' + TRANSIT.name(CARS.list[HOMES.list[n].car].live);
      b.append(img, name, lives); b.onclick = () => pickWho(n); $('people').append(b);
    });
    mark();
    // the pets, and going without one
    cam.position.set(2.6, 2.6, 5.4); cam.lookAt(0, 1, .1);
    for (let n = -1; n < PETS.list.length; n++) {
      const b = document.createElement('button'), name = document.createElement('span');
      name.textContent = n < 0 ? I18N.t('petNone') : PETS.list[n].name;
      if (n >= 0) {
        const m = PETS.make(n), img = new Image();
        s.add(m); r.render(s, cam); s.remove(m);
        img.src = r.domElement.toDataURL(); img.alt = ''; b.append(img);
      }
      b.append(name); b.onclick = () => pickPet(n); $('pets').append(b);
    }
    markPets = () => [...$('pets').children].forEach((b, n) => b.setAttribute('aria-pressed', n - 1 === petPicked));
    markPets();
    r.dispose(); r.forceContextLoss();
  }
  $('close').textContent = I18N.t('play');
  choose();
  if ((resume = readSpot())) {
    if (resume.foot) onFoot = true; else chosen = resume.car;
    markRide(); $('close').textContent = I18N.t(resuming() ? 'resume' : 'play');
  }
  // opened from the other device's QR code
  {
    const room = NET.clean(new URLSearchParams(location.search).get('room') || '');
    if (room) { history.replaceState(null, '', location.pathname); $('roomInput').value = room; openRoom(true); joinRoom(); }
  }

  // behind the menu the camera circles the city
  let prev = performance.now(), spin = 0, frames = 0;
  // everything is in its place now: what will not move by itself becomes one piece
  for (const o of [...scene.children]) if (o.visible && !o.isMesh && !o.isLight && !o.userData.whole) FUSE.group(o);
  space.attach();   // what moves, and the Moon, have not been measured with the buildings
  const weather = WEATHER.make(scene, sun, hemi);   // after the city has been measured, or the clouds would count as buildings
  // a device that cannot keep up for some seconds gets a slightly less sharp picture, in steps, never below one dot per point
  let pace = 1 / 60, slowFor = 0;
  const easeOff = real => {
    if (sharp <= 1 || real > .9 || frames < 2) return; pace += (real - pace) * .03; slowFor = pace > 1 / 27 ? slowFor + real : 0;
    if (slowFor > 3) { sharp = Math.max(1, sharp - .34); renderer.setPixelRatio(sharp); pace = 1 / 60; slowFor = 0; }
  };
  renderer.setAnimationLoop(now => {
    const real = Math.max(0, Math.min(1, (now - prev) / 1000)), dt = Math.min(.05, real); prev = now; easeOff(real);
    // the clock follows real time even when frames are slow
    passTime(real / 60);
    if ((saveIn -= real) < 0) { saveIn = 2; store.set('time', hour.toFixed(3)); store.set('day', String(day)); saveSpot(); }
    runTrains(dt); runCrossings(dt); runBuses(dt); runTraffic(dt);
    const followed = pillion || (cable.riding ? cable.rider : ferry.sailing ? boat : cranes.riding ? rider : player);
    homes.update(dt, player ? followed : null, whoIsOut()); transit.update(Math.min(.25, real), player && !rooms.inside(followed) ? followed : null); fair.update(dt, followed); rooms.update(dt, player ? followed : null); runVolcano(real);
    const under = !!player && transit.below(followed), skyNow = { time: day * 24 + hour, dt, below: under, menu: !player, cold: player ? coldAt(followed.x, followed.z, followed.y) : 0, sheltered: !!player && inTunnel(followed.x, followed.z, followed.y), flying: !!player && (!!followed.plane || isLiner(followed)), sfx: SFX };
    const silent = !player || player === ethan; if ($('horn').hidden !== silent) $('horn').hidden = silent;   // nothing to hoot with on foot
    const world = player ? space.where(followed) : '', bare = under && world !== 'moon'; $('hud').classList.toggle('aloft', world === 'moon' || world === 'space'); $('hud').classList.toggle('soaring', !!player && !!space.riding && !roving()); if ($('mini').hidden !== bare) $('mini').hidden = bare;   // the street map says nothing about a room under the ground
    const label = WEATHER.text(skyNow.time, skyNow.cold, under && (world ? world === 'moon' ? '🌙' : '🚀' : rooms.inside(followed) ? rooms.roomOf(followed).icon : '🚇'));
    if ($('clock').textContent !== label) { $('clock').textContent = label; if (!$('forecast').hidden) showForecast(); }
    sky.apply(under ? 12 : hour, pillion ? (isRide(pillion) ? null : pillion) : player && player !== ethan && !player.plane && !ferry.sailing && !cranes.riding ? player : null, dt, under ? 0 : WEATHER.at(skyNow.time).grey * .55 - .1);
    weather.apply(skyNow); space.light(sun, hemi, player ? followed : null);
    // tell the rider why the train will not move
    const stuck = isTrain(player) && player.conductor && player.waiting && (keys.up || keys.down);
    if (stuck && !wasWaiting) hint(I18N.t('blocked'));
    wasWaiting = stuck;
    // shadows are drawn around whoever is being followed, so they stay sharp in a big city
    if (player && pillion) ridePillion();
    const focus = followed || null;
    const reach = focus ? 100 : 520, cx = focus ? focus.x : midX, cz = focus ? focus.z : midZ;
    if (sun.shadow.camera.right !== reach) {
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach });
      sun.shadow.camera.updateProjectionMatrix();
    }
    sun.position.x += cx; sun.position.z += cz; const cy = focus ? focus.y || 0 : 0;
    sun.position.y += cy; sun.target.position.set(cx, cy, cz);
    for (const f of animations) f(dt);
    cities.update(focus || { x: midX, y: 0, z: MAP.wz(-100) }, dt);
    sounds(dt);
    cranes.update(dt); site.update(dt); towing.update(dt);
    cable.update(dt);
    runFlights();
    ferry.update(dt);
    moveCrew(dt);
    for (const f of crew) { const quiet = NET.quietOf(f.seat); if (quiet !== !!f.quiet) { f.quiet = quiet; if (quiet) hint(I18N.t('friendAway', { name: nameOf(f) })); } }
    markPlanes();
    if (player) {
      if (pillion) {
        // a friend drives
      } else if (cable.riding) {
        // the line never stops, not even while the map is open
        const to = cable.step();
        if (to !== null) { leaveCable(to); MISSIONS.note('cable'); }
      } else if (fair.riding) {
        if (fair.step(dt, keys, chart.open || quests.open)) leaveFair();
      } else if (chart.open || quests.open) {
        // you are reading the map: whatever you drive holds still
      } else if (cranes.riding) {
        const done = cranes.step(dt);
        if (done) { putDown(); MISSIONS.note('crane'); } else hang();
      } else if (ferry.sailing) {
        const port = ferry.step(dt);
        if (port) { land(port); MISSIONS.note('ferry'); } else standOnDeck();
      } else if (flung && flung.o === player && fling(dt)) {
        // on the way through the air
      } else if (player === ethan) { if (chute.on) glide(dt); else if (soccer.playing) soccer.drive(dt, keys); else if (park1.playing) park1.drive(Math.min(.2, real), keys);   // real time, so that a slow device does not slow the ball down
         else walk(dt); } else if (player.heli) hover(player, dt); else if (player.plane) { if (!air.hold(player, dt)) fly(player, dt); } else if (player === digger) site.drive(dt, keys, digStop); else if (player.moto) moto.drive(dt, keys); else if (player.jet) jets.drive(dt, keys); else if (!isTrain(player)) {
        // on the grid nobody moves until the count is over
        if (duel.phase !== 'count') drive(player, dt);
        timeLap(player, dt);
      }
      if (!fleet.includes(player) && !$('lap').hidden) { stopLap(); showLap(false); }
      runDuel(dt); starChase.update(dt); moto.update(dt); soccer.update(dt); air.update(dt); jets.update(dt); hazards.update(dt);
      chute.show(NET.me || 0, chute.state, ethan.mesh, dt); flyHome(dt); for (const f of crew) chute.show(f.seat, f.here && f.falls || 0, f.here ? bodyOf(f) : null, dt);
      if (flung && flung.o !== player) { if (flung.tow) { const q = flung.o, to = flung.to; Object.assign(q, { x: to.x, z: to.z, y: to.y, yaw: to.yaw, v: 0 }); if (!driverOf(q)) place(q); towing.drop('me'); } flung = null; }
      tickle(); updateDoor(); showSprint();
      seatPeople(); movePets(dt);
      tellFriend(dt); watchRails();
      recentre(dt);
      navigate(followed, dt);
      ring.visible = view === 'bird';
      marker.visible = view === 'bird' && (covered(followed.x, followed.z, followed.y || 0) || (followed === ethan && ethan.swims));
      if (marker.visible) marker.position.set(followed.x, 1, followed.z);
      if (!chart.open) { const cam = aim(followed, dt); quests.update(quests.open ? 0 : dt, real, cam); weather.place(cam, view === 'bird' && cam === bird ? { x: followed.x, y: (followed.y || 0) + 12, z: followed.z, wide: Math.max(bird.right - bird.left, bird.top - bird.bottom) + 10 } : { x: cam.position.x * .5 + followed.x * .5, y: cam.position.y, z: cam.position.z * .5 + followed.z * .5 }, skyNow); space.sky(cam, followed); park1.update(dt); detail.trim(cam); detail.show(chase, park1.playing && cam === chase ? cam.position.y : 0); if (park1.playing) for (const f of crew) if (f.here && f.walking && Math.hypot(f.x - MAP.wx(BASEBALL.HOME.x), f.z - MAP.wz(BASEBALL.HOME.y)) < 3.5) bodyOf(f).visible = f.tag.visible = false; fireworks.update(cam, { day, hour, party: park1.party, under: transit.below(followed) || covered(followed.x, followed.z, followed.y || 0) }); renderer.render(scene, cam); }
    } else {
      quests.update(0, real, null);
      runDuel(dt); starChase.update(dt); moto.update(dt); soccer.update(dt); air.update(dt); jets.update(dt); hazards.update(dt);   // the others may be racing
      seatPeople(); movePets(dt);
      tellFriend(dt);
      spin += dt * .08;
      chase.position.set(midX + Math.sin(spin) * 260, 170, MAP.wz(-100) + Math.cos(spin) * 260); chase.lookAt(midX, 0, MAP.wz(-100));
      weather.place(chase, chase.position, skyNow); space.sky(chase, null); fireworks.update(chase, { day, hour, quiet: true }); renderer.render(scene, chase);
    }
    // the first picture takes the longest; once a second one is there, everything answers
    if (frames < 2 && ++frames === 2) LOADING.ready();
  });

  // keeps the game installable and playable offline (not possible from a file:// page)
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});

  window.toycity = { quests, space, chute, homes, detail, cities, onRoad, inSea, depthAt, towing, get flung() { return flung; }, topAt, renderer, scene, get sharp() { return sharp; }, baseball: park1, fireworks, fair, rooms, traffic, get stamina() { return stamina; }, set stamina(v) { stamina = v; }, get nitro() { return nitro; }, set nitro(v) { nitro = v; }, get blaze() { return blaze; }, weather, get day() { return day; }, set day(d) { day = d; }, transit, trains, get byHand() { return trains.some(q => q.byHand); }, volcano, site, moto, soccer, air, jets, chase: starChase, get hour() { return hour; }, set hour(h) { hour = h; }, get ticket() { return ticket; }, cpu, crossings, get pillion() { return pillion; }, hazards, keys, pet, crew, get friend() { return crew.find(f => f.linked) || crew[1]; }, get friendPet() { return this.friend.companion; }, bodyOf, nameOf, lookOf, duel, race, cable, chart, get camera() { return { swing, tilt, panX, panZ }; }, liners, topAt, scene, planes, surface, cranes, setTarget, get path() { return path; }, ferry, train: trains[0], get trainD() { return trains[0].d; }, get conductor() { return trains[0].conductor; }, setTrain: f => { trains.forEach((q, i) => { q.d = along(f * trackLength + i * trackLength / trains.length); }); }, get player() { return player; }, inSea, ground, wagons: trains[0].wagons, get hour() { return hour; }, setTime: h => { hour = h; }, fleet, ethan, solids, onRoad };
})();
