// The motocross course: a fenced dirt track in the snow north of the race mountain, with ramps, whoops and piles of mud.
// Its bikes stay on it and really fly: off a ramp they keep the speed they had, up as well as forward, until they land.
// Outside this file positions are "rug pixels"; in here they are units from the course's north-west corner.
const MOTO = (() => {
  const AREA = { x0: 5500, y0: -4600, x1: 7550, y1: -3440 }, LONG = (AREA.x1 - AREA.x0) / 10, DEEP = (AREA.y1 - AREA.y0) / 10;
  const HALF = 4.6, STEP = .8, GATE = 60, YARD = { x: 190, y: 58, r: 12.5 }, STAND = { x: 78, y: 91 };   // half the track; the grid of the ground; the way in, on the east side; the paddock; the people watching
  const COLS = Math.round(LONG / STEP) + 1, ROWS = Math.round(DEEP / STEP) + 1;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = v => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };
  const inside = (x, y, room = 0) => x > AREA.x0 - room && x < AREA.x1 + room && y > AREA.y0 - room && y < AREA.y1 + room;
  CITY.roads.push({ quiet: 1, w: 90, p: [[8000,-2760],[7960,-3000],[7880,-3300],[7820,-3650],[7760,-4000]] }, { quiet: 1, w: 170, p: [[7690,-4090],[7690,-4000],[7690,-3910]] });

  // ---------- the track ----------
  const line = [[132,104],[112,104],[92,104],[72,104],[52,104],[32,104],[16,101],[9,90],[16,79],[32,76],[52,76],[72,76],[92,76],[112,76],[128,73],[135,62],[128,51],[112,48],[92,48],[72,48],[52,48],[32,48],[16,45],[9,32],[16,19],[32,16],[56,16],[80,16],[104,16],[128,16],[150,17],[164,23],[169,36],[168,54],[168,72],[166,88],[156,100],[145,104]];
  const curve = new THREE.CatmullRomCurve3(line.map(([x, y]) => new THREE.Vector3(x, 0, y)), true, 'centripetal');
  curve.arcLengthDivisions = 1500;
  const N = 1000, LAP = curve.getLength(), path = curve.getSpacedPoints(N).slice(0, N).map(p => ({ x: p.x, y: p.z }));
  path.forEach((p, i) => { const a = path[(i + N - 2) % N], b = path[(i + 2) % N], d = Math.hypot(b.x - a.x, b.y - a.y); p.fx = (b.x - a.x) / d; p.fy = (b.y - a.y) / d; });
  path.forEach((p, i) => { const a = path[(i + N - 5) % N], b = path[(i + 5) % N]; p.bend = Math.atan2(a.fx * b.fy - a.fy * b.fx, a.fx * b.fx + a.fy * b.fy) / (10 * LAP / N); });   // positive: to the right
  const at = i => path[((Math.round(i) % N) + N) % N];
  function nearest(x, y, from = 0, count = N) {
    let best = 0, least = Infinity;
    if (count === N) {   // all the way round: roughly first, then closely
      for (let i = 0; i < N; i += 5) { const d = (path[i].x - x) ** 2 + (path[i].y - y) ** 2; if (d < least) { least = d; best = i; } }
      from = best - 5; count = 11; least = Infinity;
    }
    for (let k = 0; k < count; k++) { const i = ((from + k) % N + N) % N, d = (path[i].x - x) ** 2 + (path[i].y - y) ** 2; if (d < least) { least = d; best = i; } }
    const p = path[best]; return { i: best, off: (x - p.x) * -p.fy + (y - p.y) * p.fx, far: Math.sqrt(least) };   // off: to the right of the middle
  }
  const from = (x, y) => nearest(x, y).i * LAP / N;

  // ---------- what is on it ----------
  // ramps: where the lip is, how high, how long the way up. Behind some of them a slope to come down on.
  const ramps = [[100,104,3.3,9.5,24], [84,76,2.4,7.5,20], [98,48,3.6,10,26], [52,16,2.7,8,22], [104,16,3.3,9.5,24], [168,50,1.7,6,17]].map(([x, y, h, up, down]) => ({ s: from(x, y), h, up, down }));
  const whoops = { s: from(31, 76), n: 6, wave: 5, h: 1 };
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const piles = [];
  const heap = (i, off, h, r) => { const p = at(i); piles.push({ x: p.x - p.fy * off, y: p.y + p.fx * off, h, r }); };
  // lots of mud: lumps on the track where nobody lands, singly and in rows, and big heaps beside it
  for (const [x, y, x1, y1, n] of [[58,104,28,104,11], [58,48,28,48,11], [22,17,40,16,4], [150,102,138,104,3], [133,69,133,55,4]]) { const a = nearest(x, y).i, b = nearest(x1, y1).i; for (let k = 0; k < n; k++) heap(a + (b - a) * (k + .5) / n, (k % 3 - 1) * 2.9 + (rnd() - .5) * 1.4, .75 + rnd() * .5, 1.5 + rnd() * .5); }
  for (let k = 0, tries = 0; k < 48 && tries < 2500; tries++) {
    const x = 5 + rnd() * (LONG - 10), y = 5 + rnd() * (DEEP - 10), r = 2.4 + rnd() * 1.8;
    if (nearest(x, y).far < HALF + r + 1 || Math.hypot(x - YARD.x, y - YARD.y) < YARD.r + r + 4 || (x > YARD.x && Math.abs(y - GATE) < 7) || (Math.abs(x - STAND.x) < 14 + r && Math.abs(y - STAND.y) < 5 + r) || piles.some(p => Math.hypot(p.x - x, p.y - y) < p.r + r)) continue;
    piles.push({ x, y, r, h: 1.6 + rnd() * 1.3 }); k++;
  }
  const pools = [[40,106,2.4], [44,46,2.6], [168,78,2.4], [12,84,2.4], [10,38,2.4], [150,18,2.4]].map(([x, y, r]) => ({ x, y, r }));

  function bump(s) {   // the shape of the track along its middle
    let h = 0;
    for (const r of ramps) {
      const d = ((s - r.s + LAP * 1.5) % LAP) - LAP / 2;
      if (d > -r.up && d <= 0) h = Math.max(h, r.h * Math.pow((d + r.up) / r.up, 1.75));
      else if (d > 0 && d < 2.4) h = Math.max(h, r.h * (1 - ease(d / 2.4)));
      if (r.down && d > r.down - 5 && d < r.down + 8) h = Math.max(h, r.h * .55 * (d < r.down ? ease((d - r.down + 5) / 5) : 1 - ease((d - r.down) / 8)));
    }
    const w = ((s - whoops.s + LAP * 1.5) % LAP) - LAP / 2;
    if (w > 0 && w < whoops.n * whoops.wave) h = Math.max(h, whoops.h * (.5 - .5 * Math.cos(w / whoops.wave * Math.PI * 2)));
    return h;
  }
  const soil = new Float32Array(COLS * ROWS), kind = new Uint8Array(COLS * ROWS);   // 0 beside the track, 1 track, 2 mud, 3 the face of a ramp
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const x = i * LONG / (COLS - 1), y = j * DEEP / (ROWS - 1), n = nearest(x, y), k = j * COLS + i, s = n.i * LAP / N, off = Math.abs(n.off), p = path[n.i];
    let h = 0;
    if (n.far < HALF + 4) {
      const b = bump(s); h = b * (1 - ease((n.far - HALF + .4) / 1.8));
      h += .35 * Math.exp(-((off - HALF - .7) ** 2) / .5);
      if (Math.abs(p.bend) > .03 && n.off * p.bend < 0) h += Math.min(1.5, Math.abs(p.bend) * 16) * Math.exp(-((off - HALF - .6) ** 2) / 1.6);   // banked on the outside
      if (n.far < HALF) kind[k] = b > .25 ? 3 : 1;
    }
    for (const q of piles) { const d = Math.hypot(x - q.x, y - q.y) / q.r; if (d < 1.6) { h = Math.max(h, h * .5 + q.h * Math.exp(-d * d * 1.9)); if (d < 1.05) kind[k] = 2; } }
    for (const q of pools) if (Math.hypot(x - q.x, y - q.y) < q.r) kind[k] = 2;
    const rim = Math.min(x, y, LONG - x, DEEP - y); soil[k] = h * ease((rim - .3) / 2);
  }
  function height(x, y) {
    const gx = x / LONG * (COLS - 1), gy = y / DEEP * (ROWS - 1), i = Math.floor(gx), j = Math.floor(gy);
    if (i < 0 || j < 0 || i >= COLS - 1 || j >= ROWS - 1) return 0;
    const u = gx - i, v = gy - j, a = j * COLS + i;
    return (soil[a] * (1 - u) + soil[a + 1] * u) * (1 - v) + (soil[a + COLS] * (1 - u) + soil[a + COLS + 1] * u) * v;
  }
  const what = (x, y) => kind[clamp(Math.round(y / STEP), 0, ROWS - 1) * COLS + clamp(Math.round(x / STEP), 0, COLS - 1)];
  const flat = CITY.height;
  CITY.height = (x, y) => inside(x, y) ? height((x - AREA.x0) / 10, (y - AREA.y0) / 10) : flat(x, y);
  // where the big ground sheet is sunk, out of the way of the course's own
  const sunk = (x, y) => inside(x, y, -5);

  function paint(ctx) {
    ctx.fillStyle = '#a98a62'; ctx.fillRect(AREA.x0 - 14, AREA.y0 - 14, AREA.x1 - AREA.x0 + 28, AREA.y1 - AREA.y0 + 28);
    ctx.save(); ctx.translate(AREA.x0, AREA.y0); ctx.scale(10, 10);
    ctx.beginPath(); path.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.strokeStyle = '#7d4f2f'; ctx.lineWidth = HALF * 2; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = '#4a3020'; for (const p of piles) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * .8, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#e8762c'; ctx.beginPath(); ctx.arc(YARD.x, YARD.y, YARD.r, 0, 7); ctx.fill();
    ctx.restore();
  }

  // ---------- 3D ----------
  const X = x => MAP.wx(AREA.x0) + x, Z = y => MAP.wz(AREA.y0) + y;
  const blocks = [];   // what a bike cannot ride through
  function scenery(scene, solids) {
    const geo = new THREE.PlaneGeometry(LONG, DEEP, COLS - 1, ROWS - 1); geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position, c = new Float32Array(p.count * 3), col = new THREE.Color(), tone = [0xa98a62, 0x85552f, 0x4a2f1e, 0x9c6637].map(v => new THREE.Color(v));
    for (let i = 0; i < p.count; i++) {
      p.setY(i, soil[i]); col.copy(tone[kind[i]]);
      const x = i % COLS * STEP, y = Math.floor(i / COLS) * STEP;
      if (!kind[i] && Math.hypot(x - YARD.x, y - YARD.y) < YARD.r) col.setHex(Math.hypot(x - YARD.x, y - YARD.y) > YARD.r - 1.2 ? 0xf4f2ea : 0xd8702c);
      if (kind[i] === 1 && Math.abs(nearest(x, y).off) % 2.2 < .5) col.offsetHSL(0, 0, -.035);   // ruts
      col.offsetHSL(0, 0, ((i * 7919) % 17) / 17 * .05 - .025); c.set([col.r, col.g, col.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); ground.position.set(X(LONG / 2), .02, Z(DEEP / 2)); ground.receiveShadow = ground.castShadow = true; ground.userData.ground = true; scene.add(ground);
    // the big sheet is on its way down just inside and outside the edge
    const world = new THREE.Group(), mats = new Map(), mat = v => mats.get(v) || mats.set(v, new THREE.MeshLambertMaterial({ color: v })).get(v);
    const add = (g, color, x, y, z, turn = 0) => { const m = new THREE.Mesh(g, mat(color)); m.position.set(X(x), y, Z(z)); m.rotation.y = turn; m.castShadow = m.receiveShadow = true; world.add(m); return m; };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (r, h) => new THREE.CylinderGeometry(r, r, h, 10);
    for (const [x, z, w, d] of [[-1.2, DEEP / 2, 2.4, DEEP + 4.8], [LONG + 1.2, DEEP / 2, 2.4, DEEP + 4.8], [LONG / 2, -1.2, LONG, 2.4], [LONG / 2, DEEP + 1.2, LONG, 2.4]]) { const m = add(box(w, .04, d), 0xa98a62, x, 0, z); m.castShadow = false; m.userData.ground = true; }
    // the fence: tyres below, a rail above; only somebody on foot fits through the gap
    const wall = (ax, az, bx, bz) => {
      const long = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(long / 8)), turn = Math.atan2(bx - ax, bz - az);
      for (let i = 0; i < n; i++) {
        const x = ax + (bx - ax) * (i + .5) / n, z = az + (bz - az) * (i + .5) / n, d = long / n;
        add(box(.5, .7, d), 0x26262c, x, .35, z, turn); add(box(.16, .4, d), i % 2 ? 0xe8762c : 0xf4f2ea, x, 1.4, z, turn);
        add(box(.24, 1.8, .24), 0x55586a, ax + (bx - ax) * i / n, .9, az + (bz - az) * i / n);
        solids.push({ x: X(x), z: Z(z), hx: ax === bx ? .3 : d / 2, hz: ax === bx ? d / 2 : .3 });
      }
    };
    wall(-1, -1, LONG + 1, -1); wall(-1, DEEP + 1, LONG + 1, DEEP + 1); wall(-1, -1, -1, DEEP + 1); wall(LONG + 1, -1, LONG + 1, GATE - .65); wall(LONG + 1, GATE + .65, LONG + 1, DEEP + 1);
    // the way in
    for (const s of [-1, 1]) { add(box(.5, 6, .5), 0x26262c, LONG + 1, 3, GATE + s * 2.2); }
    const sign = (text, w, h, color) => { const k = document.createElement('canvas'); k.width = 512; k.height = Math.round(512 * h / w); const g = k.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 512, k.height); g.fillStyle = '#fff'; g.font = `900 italic ${k.height * .62}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, k.height * .54, 480); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); };
    const over = sign('MOTOCROSS', 5.6, 1.4, '#e8762c'); over.position.set(X(LONG + 1), 5.6, Z(GATE)); over.rotation.y = Math.PI / 2; world.add(over);
    // the start: a gantry across the track and a chequered line
    const s0 = path[0], yaw = Math.atan2(s0.fx, s0.fy), across = [-s0.fy, s0.fx];
    for (const s of [-1, 1]) { const x = s0.x + across[0] * s * (HALF + 1.6), z = s0.y + across[1] * s * (HALF + 1.6); add(box(.6, 8, .6), 0x26262c, x, 4, z); solids.push({ x: X(x), z: Z(z), r: .5 }); blocks.push({ x, y: z, hx: .4, hy: .4 }); }
    add(box((HALF + 1.6) * 2, .5, .5), 0x26262c, s0.x, 8, s0.y, yaw);
    const start = sign('START', 7, 1.6, '#17171b'); start.position.set(X(s0.x), 7, Z(s0.y)); start.rotation.y = yaw + Math.PI; world.add(start);
    for (let i = 0; i < 12; i++) for (const r of [0, 1]) { const off = (i - 5.5) * HALF / 6; const m = add(box(HALF / 6, .02, .7), (i + r) % 2 ? 0x17171b : 0xf4f4f4, s0.x + across[0] * off + s0.fx * r * .7, .06, s0.y + across[1] * off + s0.fy * r * .7, yaw); m.castShadow = false; }
    // a flag at each side of every lip
    for (const r of ramps) { const q = at(r.s / LAP * N); for (const s of [-1, 1]) { const x = q.x - q.fy * s * (HALF + 1.1), z = q.y + q.fx * s * (HALF + 1.1); add(cyl(.07, 3.4), 0xdddddd, x, 1.7 + r.h * .3, z); add(box(.05, .8, 1.3), r.h > 2.5 ? 0xe0362c : 0xffcf33, x, 3 + r.h * .3, z + .65, .5); } }
    // straw bales round the tight bends
    for (const [x, y] of [[9,90],[135,62],[9,32],[167,28],[162,95]]) { const n = nearest(x, y).i; for (let k = -3; k <= 3; k++) { const q = at(n + k * 6), side = q.bend > 0 ? -1 : 1, off = HALF + 3; const bx = q.x - q.fy * side * off, bz = q.y + q.fx * side * off; if (nearest(bx, bz).far > HALF + 1.5 && bx > 1 && bz > 1 && bx < LONG - 1 && bz < DEEP - 1) add(box(1, .9, 1.8), 0xe2c25a, bx, .45 + height(bx, bz), bz, Math.atan2(q.fx, q.fy)), blocks.push({ x: bx, y: bz, hx: .9, hy: .9 }); } }
    // a stand with people in the middle
    for (let r = 0; r < 4; r++) { add(box(26, .9 * (r + 1), 1.6), 0x8a8f99, STAND.x, .45 * (r + 1), STAND.y + 2.4 - r * 1.6); for (let k = 0; k < 15; k++) { if ((k * 7 + r * 5) % 4 === 0) continue; const x = STAND.x - 11.5 + k * 1.65 + r % 2 * .5; add(box(.7, 1, .5), [0xd8362c, 0x2255c8, 0x35c43a, 0xf2cc1c, 0xf4f2ea, 0x9a5ac0][(k * 5 + r) % 6], x, .9 * (r + 1) + .5, STAND.y + 2.4 - r * 1.6); add(new THREE.SphereGeometry(.3, 8, 6), [0xf0c8a0, 0x8a5a3c, 0xc98d62][(k + r) % 3], x, .9 * (r + 1) + 1.3, STAND.y + 2.4 - r * 1.6); } }
    solids.push({ x: X(STAND.x), z: Z(STAND.y), hx: 13, hz: 3.2 }); blocks.push({ x: STAND.x, y: STAND.y, hx: 13, hy: 3.2 });
    MAP.merge(world, scene);
  }

  // ---------- the bikes and how they ride ----------
  const TOP = 23, ROUGH = 11, G = 17, TICK = 1 / 120, BIKES = 7;
  const COLORS = [[0xe8762c,0x17171b,'Blaze'], [0x2255c8,0xf4f2ea,'Thunder'], [0x35c43a,0x17171b,'Frog'], [0xf2cc1c,0x2255c8,'Hornet'], [0xd8262c,0xf4f2ea,'Rocket'], [0x9a5ac0,0xf2cc1c,'Viper'], [0xf4f2ea,0xd8262c,'Ghost']];

  function make(g) {
    const { scene, t, hint, sfx, name, CAR } = g;
    scenery(scene, g.solids);
    const bikes = COLORS.slice(0, BIKES).map(([body, trim, title], n) => {
      const info = { name: title, kind: 'cross', bike: true, body, trim, speed: TOP, accel: 15, turn: 2.6 }, mesh = CARS.make(info); mesh.scale.setScalar(CAR); scene.add(mesh);
      const home = { x: X(YARD.x - 8 + n * 2.6), z: Z(YARD.y + 6 - Math.abs(n - 3) * .5), yaw: Math.PI };
      const q = { mesh, moto: true, info, home, x: home.x, y: 0, z: home.z, yaw: home.yaw, v: 0, steer: 0, vy: 0, air: false, pitch: 0 };
      return q;
    });
    const lx = q => q.x - X(0), ly = q => q.z - Z(0);
    const H = (x, z) => height(x - X(0), z - Z(0));
    const slopeAt = (q, d) => (H(q.x + Math.sin(q.yaw) * d, q.z + Math.cos(q.yaw) * d) - H(q.x - Math.sin(q.yaw) * d, q.z - Math.cos(q.yaw) * d)) / (2 * d);
    function settle(q) { q.y = H(q.x, q.z); q.vy = 0; q.air = false; q.pitch = Math.atan(slopeAt(q, 1.2)); show(q, 0); }
    function show(q, dt) {
      q.mesh.position.set(q.x, q.y, q.z); q.mesh.rotation.set(-q.pitch, q.yaw, -q.steer * .5 * Math.min(1, Math.abs(q.v) / 10), 'YXZ');
      const u = q.mesh.userData; for (const w of u.wheels) w.rotation.x += q.v * dt / (1.05 * CAR); for (const f of u.front) f.rotation.y = q.steer * .3;
    }
    // one frame: go is 1, 0 or -1, turn from -1 to 1. Always worked out in the same small steps, so that a jump is as long on every device
    function ride(q, dt, go, turn) {
      q.left = Math.min(.1, (q.left || 0) + dt);
      let landed = 0;
      while (q.left >= TICK) { q.left -= TICK; landed = Math.max(landed, tick(q, go, turn)); }
      show(q, dt); return landed;
    }
    function tick(q, go, turn) {
      const h = TICK; let landed = 0;
      q.steer += (turn - q.steer) * (1 - Math.exp(-h * 11));
      if (!q.air) {
        const s = clamp(slopeAt(q, .4), -1.2, 1.2), k = what(lx(q), ly(q)), top = k === 0 ? ROUGH : k === 2 ? 14 : TOP;
        q.mud = k === 2;
        if (go > 0) q.v += (q.v < 0 ? 30 : 15) * h; else if (go < 0) q.v -= (q.v > 0 ? 30 : 10) * h; else q.v -= Math.sign(q.v) * Math.min(Math.abs(q.v), 7 * h);
        q.v -= s * 5 * h;
        if (q.v > top) q.v = Math.max(top, q.v - (k === 1 || k === 3 ? 8 : 24) * h);
        q.v = Math.max(q.v, -5);
        q.yaw += q.steer * 2.6 * clamp(q.v / 7, -1, 1) * (1 - .25 * Math.abs(q.v) / TOP) * h;
        q.hv = q.v / Math.sqrt(1 + s * s);
      } else { q.vy -= G * h; q.yaw += q.steer * .7 * h; }   // little to steer with up there
      const was = q.y; q.x += Math.sin(q.yaw) * q.hv * h; q.z += Math.cos(q.yaw) * q.hv * h;
      const x = clamp(q.x, X(.6), X(LONG - .6)), z = clamp(q.z, Z(.6), Z(DEEP - .6));
      if (x !== q.x || z !== q.z) { q.x = x; q.z = z; q.v *= .96; q.hv *= .96; }
      if (q.y < 5) for (const b of blocks) {   // out by the nearest side
        const dx = lx(q) - b.x, dy = ly(q) - b.y, ox = b.hx + .5 - Math.abs(dx), oy = b.hy + .5 - Math.abs(dy); if (ox <= 0 || oy <= 0) continue;
        if (ox < oy) q.x += Math.sign(dx) * ox; else q.z += Math.sign(dy) * oy; q.v *= .97; q.hv *= .97;
      }
      const floor = H(q.x, q.z);
      if (q.air) {
        q.y += q.vy * h; q.airTime += h;
        const flight = Math.atan2(q.vy, Math.max(6, q.hv)); q.pitch += (flight * .75 + .08 - q.pitch) * (1 - Math.exp(-h * 4));
        if (q.y <= floor) {
          const s = clamp(slopeAt(q, .5), -1.2, 1.2), hit = s * q.hv - q.vy;   // how hard it comes down on the slope there
          q.y = floor; q.air = false; q.vy = s * q.hv; q.v = q.hv * Math.sqrt(1 + s * s) * clamp(1.06 - hit * .014, .72, 1);
          landed = Math.max(.01, hit); q.jump = { time: q.airTime, far: Math.hypot(q.x - q.fromX, q.z - q.fromZ) };
        }
      } else {
        const free = was + q.vy * h - G * h * h / 2;
        if (q.vy > 1 && q.v > 6 && free > floor && was + q.vy * .07 - G * .00245 > H(q.x + Math.sin(q.yaw) * q.hv * .07, q.z + Math.cos(q.yaw) * q.hv * .07) + .12) { q.air = true; q.y = free; q.airTime = 0; q.fromX = q.x; q.fromZ = q.z; }
        else {
          q.y = floor; const now = (floor - was) / h; q.vy += (clamp(now, -14, 14) - q.vy) * .3;
          q.pitch += (Math.atan(slopeAt(q, 1.2)) - q.pitch) * (1 - Math.exp(-h * 22));
        }
      }
      return landed;
    }
    // bikes nudge each other aside
    function nudge(q) { for (const o of bikes) { if (o === q || Math.abs(o.y - q.y) > 1.4) continue; const dx = q.x - o.x, dz = q.z - o.z, d = Math.hypot(dx, dz); if (d < 1.3 && d > 0) { q.x += dx / d * (1.3 - d); q.z += dz / d * (1.3 - d); if (!g.inUse(o) && !o.rival) q.v *= .97; } } }

    // ---------- flying mud ----------
    const BITS = 90, bits = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.16), new THREE.MeshLambertMaterial({ color: 0x5a3b26 }), BITS), dirt = Array.from({ length: BITS }, () => ({ life: 0 })), dummy = new THREE.Object3D(); bits.frustumCulled = false; scene.add(bits);
    let next = 0, flying = true;
    function splash(q, n, up) { for (let i = 0; i < n; i++) Object.assign(dirt[next = (next + 1) % BITS], { x: q.x - Math.sin(q.yaw) * 1.1, y: q.y + .2, z: q.z - Math.cos(q.yaw) * 1.1, vx: -Math.sin(q.yaw) * q.v * .15 + (Math.random() - .5) * 5, vy: up * (.5 + Math.random()), vz: -Math.cos(q.yaw) * q.v * .15 + (Math.random() - .5) * 5, life: .9 }); }
    function runDirt(dt) {
      const any = dirt.some(o => o.life > 0); if (!any && !flying) return; flying = any;
      dirt.forEach((o, i) => { if (o.life > 0) { o.life -= dt; o.vy -= 14 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; } dummy.position.set(o.x || 0, o.y || 0, o.z || 0); dummy.scale.setScalar(o.life > 0 ? Math.min(1.3, o.life * 2.4) : 0); dummy.updateMatrix(); bits.setMatrixAt(i, dummy.matrix); });
      bits.instanceMatrix.needsUpdate = true;
    }
    function dust(q, landed) {
      if (landed > 5) splash(q, Math.min(14, 3 + Math.round(landed)), 4);
      else if (!q.air && Math.abs(q.v) > 6 && Math.random() < (q.mud ? .7 : .12)) splash(q, q.mud ? 2 : 1, q.mud ? 5 : 2.5);
    }

    // ---------- the race ----------
    const BOT = 10, COUNT = 4, NONE = { id: 0, phase: 'idle', laps: 3, who: [], times: [], gone: [] }, LEVELS = [{ pace: .74, grip: 15 }, { pace: .86, grip: 20 }, { pace: .97, grip: 25 }];
    const now = () => performance.now(), live = () => st.phase === 'on';
    let st = NONE, own = false, go = 0, repeat = 0, total = 0, far = {}, cars = [], level = 1, chosen = 1, rivals = 2, said = '', called = 0, toldAt = 0, cpuAt = 0, shown = false, firstIn = 0, tidyAt = 0, best = 0, told = false;
    const me = () => st.who.indexOf(g.me()), playing = () => live() && me() >= 0 && !st.gone.includes(me()) && !st.times[me()];
    const bikeOf = key => bikes[key - BOT], nameOf = key => key >= BOT ? '🤖 ' + bikeOf(key).info.name : key === g.me() ? t('you') : name(g.crew[key]);
    const atYard = o => !!o && Math.hypot(lx(o) - YARD.x, ly(o) - YARD.y) < YARD.r;
    const tell = () => { if (g.online()) g.send({ t: 'moto', s: 'now', ...st, left: +((go - now()) / 1000).toFixed(3) }); repeat = now() + 500; };
    const put = next => { change({ ...st, ...next }); tell(); };
    function toTrack(q, along, off = 0) { const p = at(along * N); Object.assign(q, { x: X(p.x - p.fy * off), z: Z(p.y + p.fx * off), yaw: Math.atan2(p.fx, p.fy), v: 0, steer: 0, hv: 0 }); settle(q); }
    const sendHome = q => { Object.assign(q, q.home, { v: 0, steer: 0 }); settle(q); };
    // how far round somebody is; a short cut does not count, one has to come back to where the track was left
    function onwards(q, was) { const i = Math.round(((was % 1) + 1) % 1 * N), n = nearest(lx(q), ly(q), i - 12, 60); if (n.far > HALF + 3) return was; let d = (n.i - i + N * 1.5) % N - N / 2; return was + d / N; }

    function change(next, left) {
      const was = st, fresh = next.id !== was.id; st = next;
      if (left !== undefined) go = fresh ? now() + left * 1000 : now() < go ? Math.min(go, now() + left * 1000) : go;
      if (fresh && live()) begin();
      if (me() >= 0 && !st.gone.includes(me())) {
        if (shown) result();
        else if (st.phase === 'done' && was.phase === 'on') { result(); shown = true; sfx.fanfare(); }   // everybody else has left
      }
      if (st.phase === 'done' && was.phase !== 'done') drop();
    }
    function begin() {
      drop(); far = {}; said = ''; shown = false; firstIn = 0;
      for (const q of bikes) if (!g.inUse(q)) sendHome(q);
      st.who.forEach((key, n) => {
        const along = -(3 + Math.floor(n / 2) * 3.2) / LAP, off = n % 2 ? -2 : 2;
        if (key >= BOT) { const q = bikeOf(key); q.rival = true; toTrack(q, along, off); cars.push({ key, q, total: along, off, lane: [0, 2.2, -2.2][cars.length % 3], trim: 1 + (cars.length - 1) * .02, stuck: 0, rider: g.rider(cars.length) }); }
        else if (key === g.me() && !st.gone.includes(n) && !st.times[n]) { if (!bikes.includes(g.player())) return; total = along; toTrack(g.player(), along, off); g.ready(); hint(t('motoReady')); }
      });
      if (playing() && !bikes.includes(g.player())) quit();
    }
    function drop() { for (const c of cars) { c.q.rival = false; c.rider.visible = false; if (!g.inUse(c.q)) sendHome(c.q); } cars = []; }
    function open(laps, count, lv, from) {
      if (live()) return;
      const who = g.yard(); if (!who.includes(from)) return;
      who.push(...bikes.map((q, n) => n).filter(n => !g.inUse(bikes[n])).sort(() => Math.random() - .5).slice(0, count).map(n => n + BOT));
      if (who.length < 2) return;
      own = true; level = lv; change({ id: 1 + Math.floor(Math.random() * 1e9), phase: 'on', laps, who, times: who.map(() => 0), gone: [] }, COUNT); tell();
    }
    function finished(key, time) {
      const i = st.who.indexOf(key); if (!live() || i < 0 || st.times[i] || st.gone.includes(i)) return;
      if (playing() && key !== g.me()) hint(t('theyDone', { name: nameOf(key) }));
      firstIn = firstIn || now(); put({ times: st.times.map((v, n) => n === i ? +time.toFixed(3) : v) }); check();
    }
    function leaves(key) { const i = st.who.indexOf(key); if (!live() || i < 0 || st.gone.includes(i) || st.times[i]) return; put({ gone: [...st.gone, i] }); check(); }
    function check() {
      const on = st.who.map((key, i) => ({ key, i })).filter(o => !st.gone.includes(o.i)), people = on.filter(o => o.key < BOT);
      if (on.length < 2 || !people.length || on.every(o => st.times[o.i])) end();
    }
    const end = () => put({ phase: 'done' });
    function lead() {
      if (now() > repeat) tell();
      for (const key of st.who) if (key < BOT && key !== g.me() && !g.crew[key].linked) leaves(key);
      if (!live()) return;
      if (firstIn && now() - firstIn > 60000) return end();
      if (now() < go) return;
      for (const c of cars) if (!st.times[st.who.indexOf(c.key)] && c.total >= st.laps) finished(c.key, (now() - go) / 1000);
    }
    // the computer's riders see the track ahead and brake for its bends
    function drive(c, dt) {
      const { q } = c, i = Math.round(((c.total % 1) + 1) % 1 * N), lv = LEVELS[level], ahead = 3.5 + Math.abs(q.v) * .3, p = at(i + ahead / LAP * N);
      let want = c.lane; for (const o of bikes) if (o !== q) { const dx = lx(o) - lx(q), dy = ly(o) - ly(q), f = dx * Math.sin(q.yaw) + dy * Math.cos(q.yaw); if (f > .5 && f < 6 && Math.abs(dx * Math.cos(q.yaw) - dy * Math.sin(q.yaw)) < 1.4 && Math.abs(o.v) < q.v + 1) want = c.off > 0 ? -2.8 : 2.8; }
      c.off += clamp(want - c.off, -3 * dt, 3 * dt);
      const a = Math.atan2(X(p.x - p.fy * c.off) - q.x, Z(p.y + p.fx * c.off) - q.z) - q.yaw, turn = Math.atan2(Math.sin(a), Math.cos(a));
      let top = TOP * lv.pace * c.trim; for (let k = 0; k < 7; k++) { const d = k * 3, b = Math.abs(at(i + d / LAP * N).bend); top = Math.min(top, Math.sqrt(lv.grip / Math.max(.004, b) + 2 * 16 * d)); }
      const over = st.times[st.who.indexOf(c.key)] ? 0 : top;
      dust(q, ride(q, dt, q.v < over ? 1 : q.v > over + 1.5 ? -1 : 0, clamp(turn * 2.6, -1, 1))); nudge(q);
      if (over === 0 && q.v < 0) q.v = 0;
      const was = c.total; c.total = onwards(q, c.total); c.stuck = Math.abs(c.total - was) < 1e-6 && over ? c.stuck + dt : 0;
      if (c.stuck > 3) { c.stuck = 0; toTrack(q, c.total, 0); }
    }
    function follow(c, dt) {
      const { q, told } = c; if (g.inUse(q) || !told) return;
      told[0] += Math.sin(told[3]) * told[4] * dt; told[2] += Math.cos(told[3]) * told[4] * dt;
      const k = Math.hypot(told[0] - q.x, told[2] - q.z) > 15 ? 1 : 1 - Math.exp(-dt * 11);
      q.x += (told[0] - q.x) * k; q.y += (told[1] - q.y) * k; q.z += (told[2] - q.z) * k; q.yaw += Math.atan2(Math.sin(told[3] - q.yaw), Math.cos(told[3] - q.yaw)) * k; q.v = told[4]; q.steer = told[5]; q.pitch += (told[6] - q.pitch) * k; show(q, dt);
    }

    const whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
    function hear(m, from) {
      if (m.s === 'ask') { if (g.leads() && [3, 5].includes(m.laps) && whole(m.cpu, 0, 3) && whole(m.level, 0, 2)) open(m.laps, m.cpu, m.level, from); return; }
      if (m.s === 'now') {
        const n = Array.isArray(m.who) ? m.who.length : 0;
        if (from !== 0 || !whole(m.id, 1, 1e9) || !['on', 'done'].includes(m.phase) || ![3, 5].includes(m.laps) || !Number.isFinite(m.left) || n < 2 || n > BIKES || !m.who.every(k => whole(k, 0, 3) || whole(k, BOT, BOT + BIKES - 1))) return;
        if (!Array.isArray(m.times) || m.times.length !== n || !m.times.every(v => Number.isFinite(v) && v >= 0 && v < 1e4) || !Array.isArray(m.gone) || !m.gone.every(i => whole(i, 0, n - 1)) || (m.phase === 'done' && m.id !== st.id)) return;
        own = false; const mine = me(), had = m.id === st.id && mine >= 0 ? st.times[mine] : 0, times = [...m.times]; if (had && !times[mine]) times[mine] = had;   // not yet arrived there
        return change({ id: m.id, phase: m.phase, laps: m.laps, who: m.who, times, gone: m.gone }, m.left);
      }
      if (m.id !== st.id || !live()) return;
      if (m.s === 'p' && Number.isFinite(m.v)) { far[from] = m.v; return; }
      if (m.s === 'cpu') { if (from === 0 && Array.isArray(m.all) && m.all.length <= 3) for (const d of m.all) if (Array.isArray(d) && d.length === 9 && d.every(v => Number.isFinite(v) && Math.abs(v) < 5000)) { const c = cars.find(o => o.key === d[7]); if (c) { c.told = d.slice(0, 7); c.total = d[8]; } } return; }
      if (!own) return;
      if (m.s === 'quit') leaves(from);
      if (m.s === 'end' && Number.isFinite(m.time) && m.time > 5) finished(from, m.time);
    }
    function quit() {
      if (!playing()) return;
      const i = me();
      if (own) { leaves(g.me()); if (live() && !st.who.some((k, n) => k < BOT && k !== g.me() && !st.gone.includes(n))) end(); }
      else { g.send({ t: 'moto', s: 'quit', id: st.id }); st = { ...st, gone: [...st.gone, i] }; }
    }
    function lost(seat) { if (!live()) return; if (own) leaves(seat); else if (seat === 0) stop(); }
    function stop() { drop(); st = NONE; }

    // ---------- on the screen ----------
    const clock = s => Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0');
    const how = (key, i) => key >= BOT ? (cars.find(c => c.key === key) || { total: 0 }).total : key === g.me() ? total : far[key] ?? -1;
    const ranking = () => st.who.map((key, i) => ({ key, i, time: st.times[i], gone: st.gone.includes(i), far: how(key, i) })).sort((a, b) => a.gone - b.gone || (a.time || 1e9) - (b.time || 1e9) || b.far - a.far);
    function result() {
      const list = ranking(), won = list[0].key === g.me();
      g.result(t(won ? 'youWin' : 'theyWin', { name: nameOf(list[0].key) }), list.map((o, n) => `${['🥇', '🥈', '🥉'][n] || n + 1 + '.'} ${nameOf(o.key)}  ${o.gone ? t('leftRace') : o.time ? clock(o.time) : t(live() ? 'stillRacing' : 'motoOut')}`).join('\n'), !shown);
      return won;
    }
    function showAll() {
      const on = playing(), p = g.player(), wait = (go - now()) / 1000;
      g.hide('motoHud', !on);
      if (on) {
        g.write('motoLap', t('motoLap', { n: clamp(Math.floor(total) + 1, 1, st.laps), of: st.laps })); g.write('motoTime', clock(Math.max(0, -wait)));
        g.write('motoScore', ranking().map((o, n) => `${n + 1}. ${nameOf(o.key)}`).join('\n'));
      }
      const word = !on ? '' : wait > 3 ? t('duelSet') : wait > 0 ? String(Math.ceil(wait)) : wait > -1 ? t('duelGo') : '';
      if (word !== said) { said = word; if (word && wait <= 3) sfx.beep(wait <= 0); }
      if (word) g.count(word, wait <= 0 ? 'go' : wait > 3 ? 'word' : '');
      const here = !on && !!p && atYard(p) && g.mayStart(); g.hide('moto', !here);
      const there = g.yard(), others = g.linked();
      if (here) {
        const riding = bikes.includes(p), busy = live(), enough = there.length + (g.online() ? rivals : Math.max(1, rivals)) > 1;
        g.write('motoSays', t('motoPlace') + '\n' + (!riding ? t('motoOnFoot') : busy ? t('duelBusy') : g.online() ? ['✅ ' + t('you'), ...others.map(f => there.includes(f.seat) ? '✅ ' + name(f) : t('duelWait', { name: name(f) }))].join('\n') : t('motoAlone')));
        g.hide('motoRivals', !riding || busy); g.hide('motoStart', !riding || busy || !enough);
        g.write('motoCount', t('motoRivals', { n: g.online() ? rivals : Math.max(1, rivals) })); g.write('motoLevel', t('level' + chosen));
      }
      const calls = others.filter(f => there.includes(f.seat));
      if (!live() && calls.length > called && p && !atYard(p) && !g.busy()) hint(t('motoCalled', { name: name(calls[calls.length - 1]) }));
      called = calls.length;
    }
    function ask(laps) { if (g.leads()) open(laps, g.online() ? rivals : Math.max(1, rivals), chosen, g.me()); else g.send({ t: 'moto', s: 'ask', laps, cpu: rivals, level: chosen }, 0); }

    // this player's own bike
    function drivePlayer(dt, keys) {
      const q = g.player(), held = live() && playing() && now() < go;
      if (held) { q.v = 0; show(q, 0); return; }
      const landed = ride(q, dt, keys.up ? 1 : keys.down ? -1 : 0, (keys.left ? 1 : 0) - (keys.right ? 1 : 0)); nudge(q); dust(q, landed);
      if (!told && !live() && !atYard(q)) { told = true; hint(t('howToMoto')); }
      if (landed > 4) sfx.bump(Math.min(1, landed / 22));
      if (landed && q.jump.time > .75) { const m = Math.round(q.jump.far); MISSIONS.note('motojump', m); const record = m > best; if (record) best = m; if (!playing() || record) hint(t(record && m > 12 ? 'motoBest' : 'motoJump', { n: m })); }
      if (playing()) {
        total = onwards(q, total);
        if (g.online() && now() > toldAt) { toldAt = now() + 200; g.send({ t: 'moto', s: 'p', id: st.id, v: +total.toFixed(4) }); }
        if (total >= st.laps) {
          const time = (now() - go) / 1000;
          if (own) finished(g.me(), time); else { st = { ...st, times: st.times.map((v, n) => n === me() ? time : v) }; }
          const won = result(); shown = true; if (won) sfx.fanfare(); else sfx.chime();
          if (won && st.who.length > 1) { MISSIONS.note('moto'); if (st.who.some(k => k < BOT && k !== g.me())) MISSIONS.note('versus'); }
        }
      }
    }
    function update(dt) {
      if (live() && !own && !g.online()) stop();
      if (live()) {
        if (playing() && !bikes.includes(g.player())) quit();
        if (own) lead();
        const i = me();   // told again until the host has it
        if (live() && !own && i >= 0 && st.times[i] && now() > toldAt) { toldAt = now() + 400; g.send({ t: 'moto', s: 'end', id: st.id, time: st.times[i] }); }
      }
      if (live()) {
        if (own) {
          for (const c of [...cars]) if (g.inUse(c.q)) { cars = cars.filter(o => o !== c); c.q.rival = false; c.rider.visible = false; leaves(c.key); }
          if (now() >= go) for (const c of cars) drive(c, dt);
          if (g.online() && cars.length && now() > cpuAt) { cpuAt = now() + 80; g.send({ t: 'moto', s: 'cpu', id: st.id, all: cars.map(({ key, q, total }) => [...[q.x, q.y, q.z, q.yaw, q.v, q.steer, q.pitch].map(v => +v.toFixed(2)), key, +total.toFixed(4)]) }); }
        } else for (const c of cars) follow(c, dt);
      }
      for (const c of cars) g.mount(c.rider, c.q);
      // bikes left lying about go back to the paddock when nobody is near
      if (g.leads() && now() > tidyAt) { tidyAt = now() + 2000; for (const q of bikes) if (!g.inUse(q) && !q.rival && Math.hypot(q.x - q.home.x, q.z - q.home.z) > 6 && !g.anyoneNear(q, 14)) { sendHome(q); g.parked(q); } }
      runDirt(dt); showAll();
    }
    function rescue(q) { if (playing()) toTrack(q, total); else toTrack(q, nearest(lx(q), ly(q)).i / N); }
    for (const q of bikes) settle(q);
    return {
      bikes, update, drive: drivePlayer, settle, rescue, hear, quit, lost, ask, atYard, ride, toTrack,
      cycle(kind) { if (kind === 'count') rivals = ((g.online() ? rivals : Math.max(1, rivals)) + 1) % 4 || (g.online() ? 0 : 1); else chosen = (chosen + 1) % 3; },
      get live() { return live(); }, get playing() { return playing(); }, get state() { return st; }, get cars() { return cars; }, get total() { return total; }, set total(v) { total = v; }, get go() { return (go - now()) / 1000; }, set go(s) { go = now() + s * 1000; }, get best() { return best; },
    };
  }
  return { AREA, LAP, N, YARD, GATE, inside, sunk, paint, height, make, X, Z, path, ramps, piles, nearest, what };
})();
