// The volcanic land south of the mountain: ash fields and a volcano that erupts from time to time. It is all show: the
// lava stays on the upper slopes, which nobody can climb, land on or fly through, and nothing that is thrown out reaches
// the road round the foot. Positions are "rug pixels" (10 px = 1 world unit).
const VOLCANO = (() => {
  const CX = 7750, CY = 4950;
  const FOOT = 1150, RIM = 170, HIGH = 78;     // foot and crater radius, height of the rim (world units)
  const WALL = 1010;                           // nobody gets any closer than this
  const TICKLE = 1040, SNEEZE = 900;           // on foot: where it starts to giggle, and where it sneezes whoever is there away
  const LAVA = 760;                            // how far from the middle the lava gets
  const EVERY = 3, LASTS = .5;               // hours of the city's day from one eruption to the next, and what it lasts
  const clamp = v => Math.max(0, Math.min(1, v)), ease = v => { const t = clamp(v); return t * t * (3 - 2 * t); };

  // the land bulges out into the sea for it
  CITY.bounds.y1 = 7600;
  CITY.coast.splice(CITY.coast.findIndex(([x, y]) => x === 9500 && y === 3100), 3,
    [9900,2950],[9750,3350],[9650,4200],[9600,5200],[9200,6150],[8400,6650],[7300,6700],[6300,6250],[5800,5400],[5650,4400],[5500,3500],[5200,3050]);

  CITY.roads.push(
    { kind: 'highway', w: 210, p: Array.from({ length: 61 }, (_, i) => { const a = i / 60 * Math.PI * 2; return [CX + Math.cos(a) * 1380, CY + Math.sin(a) * 1380]; }) },
    { kind: 'highway', w: 210, p: [[8400,2750],[8350,3050],[8180,3320],[7990,3591]] },                 // from the ring road of the mountain
    { kind: 'highway', w: 210, p: [[4550,2000],[4800,2350],[5150,2750],[5700,3300],[6200,3700],[6774,3974]] },   // from the desert
    { quiet: 1, w: 170, p: [[9080,4990],[9180,5000],[9280,5000]] },                             // the viewpoint
  );

  const slope = (x, y) => {
    const r = Math.hypot(x - CX, y - CY);
    if (r > FOOT) return 0;
    const a = Math.atan2(y - CY, x - CX), t = 1 - r / FOOT;
    // steeper towards the top, with ribs running down it
    const h = HIGH * 1.18 * Math.pow(t, 1.45) * (1 + .05 * Math.sin(a * 9 + r / 160) * ease((r - RIM) / 200) * ease((FOOT - r) / 300));
    const rim = HIGH * 1.18 * Math.pow(1 - RIM / FOOT, 1.45);
    return r < RIM ? rim - 16 * ease((RIM - r) / 90) : h;
  };
  const flat = CITY.height;
  CITY.height = (x, y) => Math.max(flat(x, y), slope(x, y));
  const cliff = (x, y) => Math.hypot(x - CX, y - CY) < WALL;
  // how high anything in the air has to be: well over the crater and what comes out of it
  const ceiling = (x, y) => { const r = Math.hypot(x - CX, y - CY); return r > FOOT + 60 ? 0 : slope(x, y) + 10 + 72 * ease((1150 - r) / 700); };

  // how far into the ash a spot is, 0 to 1
  const ash = (x, y) => ease((2300 - Math.hypot(x - CX, y - CY)) / 700) * ease((y - 2950) / 350);

  // the streams of lava: from the rim down the slope, winding a little
  const streams = [.35, 1.55, 2.5, 3.7, 4.55, 5.5].map((a, n) => ({ a, long: LAVA - [0, 130, 40, 170, 80, 150][n], w: [34, 24, 30, 22, 30, 24][n] }));
  const along = (s, r) => { const a = s.a + Math.sin(r / 95 + s.a * 7) * .07 * ease((r - RIM) / 200); return [CX + Math.cos(a) * r, CY + Math.sin(a) * r]; };

  function paint(ctx) {
    const disc = (r, color) => { ctx.beginPath(); ctx.arc(CX, CY, r, 0, 7); ctx.fillStyle = color; ctx.fill(); };
    disc(FOOT + 40, '#5a525588'); disc(FOOT, '#5a5255'); disc(900, '#4b4447'); disc(600, '#403a3d'); disc(330, '#352f32');
    // cooled flows, and the beds of the living ones
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < 14; i++) {
      const s = { a: i * .449 + .15 }; ctx.beginPath();
      for (let r = RIM + 40; r < 850 + (i * 53) % 260; r += 40) ctx.lineTo(...along(s, r));
      ctx.strokeStyle = '#2f2a2d'; ctx.lineWidth = 30; ctx.stroke();
    }
    for (const s of streams) { ctx.beginPath(); for (let r = RIM; r <= s.long + 25; r += 20) ctx.lineTo(...along(s, r)); ctx.strokeStyle = '#231d1f'; ctx.lineWidth = s.w + 26; ctx.stroke(); }
    disc(RIM - 20, '#231d1f');
    // cracks and dark patches in the ash
    let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) {
      const a = rnd() * 7, r = 1500 + rnd() * 750, x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r;
      if (ash(x, y) < .8) continue;
      ctx.beginPath(); ctx.ellipse(x, y, 30 + rnd() * 80, 15 + rnd() * 40, rnd() * 3, 0, 7); ctx.fillStyle = rnd() < .5 ? '#4b444733' : '#9a8f8a33'; ctx.fill();
    }
    for (const [x, y, r] of springs) { for (const [k, c] of [[1.5, '#d9a24a'], [1.25, '#e8d27a'], [1, '#4fc3c7'], [.6, '#2f9fb0']]) { ctx.beginPath(); ctx.arc(x, y, r * k, 0, 7); ctx.fillStyle = c; ctx.fill(); } }
  }
  // hot springs beside the road, with steam over them
  const springs = [[6150,5350,60],[6050,5550,40],[7300,6500,45],[9230,4250,50],[6900,3500,45]];

  function build(k) {
    const { add, box, cyl, cone, ball, circle, wx, wz, solids, house } = k, H = CITY.height;
    let seed = 23; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const near = [];
    for (const r of CITY.roads) for (let i = 0; i < r.p.length - 1; i++) {
      const [ax, ay] = r.p[i], [bx, by] = r.p[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 30);
      if (Math.max(ay, by) < 2900) continue;
      for (let j = 0; j <= n; j++) near.push([ax + (bx - ax) * j / n, ay + (by - ay) * j / n, r.w / 2]);
    }
    for (const [list, half] of [[RAILWAY.dots(3), 45], [RAILWAY.yards, 85]]) for (const [x, y] of list) if (y > 2900) near.push([x, y, half]);
    const clear = (x, y, room) => near.every(([a, b, half]) => Math.hypot(x - a, y - b) > half + room) && springs.every(([a, b, r]) => Math.hypot(x - a, y - b) > r * 1.6 + room);
    for (let i = 0, tries = 0; i < 190 && tries < 6000; tries++) {
      const a = rnd() * 7, r = 1030 + rnd() * 1150, x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r;
      if (ash(x, y) < .75 || !clear(x, y, 60) || r > 1750 && Math.abs(Math.atan2(y - CY, x - CX)) < 2.6 && r > 1650) continue;
      i++;
      const pick = rnd(), h = H(x, y);
      if (pick < .5) { const s = .7 + rnd() * 1.9; add(new THREE.DodecahedronGeometry(s), [0x4a4346, 0x5c5356, 0x39333a][i % 3], wx(x), h + s * .35, wz(y)).rotation.set(rnd() * 3, rnd() * 3, 0); circle(x, y, s * .9); }
      else if (pick < .78) {   // a charred tree
        const t = 3 + rnd() * 3; add(cyl(.16, .4, t, 7), 0x2b2526, wx(x), h + t / 2, wz(y));
        for (const s of [-1, 1, .4]) { const b = add(cyl(.07, .15, t * .5, 5), 0x2b2526, wx(x) + s * .7, h + t * (.6 + .1 * s), wz(y) + (s === .4 ? .6 : 0)); b.rotation.z = -s * .9; }
        circle(x, y, .5);
      } else if (pick < .9) for (const [dx, dz, t] of [[0, 0, 4], [.9, .3, 2.6], [-.7, .6, 3], [.1, -.9, 2]]) { const c = add(cyl(.5, .55, t + rnd(), 6), 0x4d4850, wx(x) + dx, h + t / 2 - .2, wz(y) + dz); if (!dx) circle(x, y, 1.5); }   // basalt columns
      else { const t = 2 + rnd() * 2; add(cone(.7, t, 5), 0x231d2b, wx(x), h + t * .4, wz(y)).rotation.z = rnd() * .5 - .25; circle(x, y, .7); }   // obsidian
    }
    // the viewpoint: an observatory, a rail and a sign with a little volcano on it
    const vx = 9330, vy = 5180;
    add(cyl(4.2, 4.6, 5, 18), 0xe9e4d8, wx(vx), 2.5, wz(vy)); add(new THREE.SphereGeometry(4.3, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x8fa3b8, wx(vx), 5, wz(vy));
    const slit = add(box(3.4, 1.1, 1.1), 0x2b3a52, wx(vx) - 3, 7.2, wz(vy)); slit.rotation.z = -.5; add(box(.2, 2.4, 1.4), 0x5b4636, wx(vx) - 4.4, 1.2, wz(vy)); circle(vx, vy, 5);
    for (let i = 0; i <= 8; i++) add(box(.3, 1.3, .3), 0x8a5b43, wx(9170 + i * 25), .65, wz(4855)); add(box(20.4, .25, .25), 0x8a5b43, wx(9270), 1.25, wz(4855));
    solids.push({ x: wx(9270), z: wz(4855), hx: 10.2, hz: .3 });
    for (const s of [-1, 1]) add(box(.3, 3.4, .3), 0x5b4636, wx(9330) + s * 1.8, 1.7, wz(4905)); add(box(5, 2.4, .2), 0xf4f2ea, wx(9330), 3.2, wz(4905));
    add(cone(1.1, 1.5, 12), 0x5a5255, wx(9330), 3.1, wz(4905) + .2).scale.z = .1; add(cone(.45, .62, 12), 0xff5a1f, wx(9330), 3.55, wz(4905) + .26).scale.z = .1; circle(9330, 4905, 1);
  }

  // ---------- what moves ----------
  // `hour` is the city's clock, which is the same for everybody, so that all see the same eruption
  const phase = hour => { const p = ((hour % EVERY) + EVERY) % EVERY; return p < LASTS ? p / LASTS : -1; };
  function make(scene) {
    const wx = MAP.wx, wz = MAP.wz, H = CITY.height, x0 = wx(CX), z0 = wz(CY), top = slope(CX, CY), rim = slope(CX + RIM + 1, CY);
    const group = new THREE.Group(); scene.add(group);
    // the streams, as ribbons lying on the slope; the picture on them slides downhill
    const c = document.createElement('canvas'); c.width = 32; c.height = 128;
    const g = c.getContext('2d'); g.fillStyle = '#ff7a1f'; g.fillRect(0, 0, 32, 128);
    for (let i = 0; i < 26; i++) { g.fillStyle = ['#ffd24a', '#ff4a14', '#c92a0c', '#ffb02e'][i % 4]; g.beginPath(); g.ellipse((i * 13) % 32, (i * 37) % 128, 3 + i % 5, 6 + (i * 5) % 9, 0, 0, 7); g.fill(); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping;
    const hot = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }), dim = new THREE.Color(0x8a4a3a), full = new THREE.Color(0xffffff);
    for (const s of streams) {
      const pos = [], uv = [], index = [], steps = Math.ceil((s.long - RIM + 30) / 14);
      for (let i = 0; i <= steps; i++) {
        const r = RIM - 30 + (s.long - RIM + 30) * i / steps, [x, y] = along(s, r), [nx, ny] = along(s, r + 6), d = Math.hypot(nx - x, ny - y), w = s.w / 2 * (i > steps - 4 ? (steps - i + 1) / 5 : 1) * (.8 + .3 * Math.sin(i * .9));
        for (const side of [-1, 1]) {
          const px = x - (ny - y) / d * w * side, py = y + (nx - x) / d * w * side;
          pos.push(wx(px), Math.max(H(px, py), H(x, y)) + .7, wz(py)); uv.push((side + 1) / 2, -r / 130);
        }
        if (i) { const n = i * 2; index.push(n - 2, n - 1, n, n - 1, n + 1, n); }
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(index);
      group.add(new THREE.Mesh(geo, hot));
    }
    const lake = new THREE.Mesh(new THREE.CircleGeometry(RIM / 10 - 1, 30), hot); lake.rotation.x = -Math.PI / 2; lake.userData.moves = true; group.add(lake);

    // glowing rocks thrown up from the crater; each flies the same arc again and again
    const ROCKS = 110, rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), ROCKS);
    const shade = [0xffd24a, 0xff8a24, 0xff4a14, 0xffb02e].map(v => new THREE.Color(v)), dummy = new THREE.Object3D();
    const hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
    // the way out and the time in the air are chosen so that it comes down inside the lava's reach
    const arcs = Array.from({ length: ROCKS }, (_, i) => ({ a: hash(i + 1) * Math.PI * 2, far: 2 + hash(i + 50) * (LAVA / 10 - 26), up: 24 + hash(i + 90) * 30, wait: hash(i + 130), size: .5 + hash(i + 170) * 1.1 }));
    arcs.forEach((_, i) => rocks.setColorAt(i, shade[i % 4])); rocks.frustumCulled = false; rocks.visible = false; group.add(rocks);
    // smoke: always a little, much more during an eruption
    const PUFFS = 26, smoke = new THREE.MeshLambertMaterial({ color: 0x6a6468, transparent: true, opacity: .62, depthWrite: false }), puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), smoke, PUFFS);
    puffs.frustumCulled = false; group.add(puffs);
    // steam over the hot springs
    const steam = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .3, depthWrite: false }), springs.length * 4);
    steam.frustumCulled = false; group.add(steam);

    // It is ticklish. Two big eyes come out on the side where somebody climbs, and follow them.
    const face = new THREE.Group(), white = new THREE.MeshBasicMaterial({ color: 0xf4f4f4 }), black = new THREE.MeshBasicMaterial({ color: 0x17141a }), lid = new THREE.MeshLambertMaterial({ color: 0x5a5255 });
    const eyes = [-1, 1].map(side => {
      const o = new THREE.Group(), ball = new THREE.SphereGeometry(2.6, 22, 16); o.position.x = side * 3.1; face.add(o);
      o.add(new THREE.Mesh(ball, white)); const p = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 12), black); o.add(p);
      const l = new THREE.Mesh(new THREE.SphereGeometry(2.75, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), lid); o.add(l); p.userData.moves = l.userData.moves = true; return { p, l };
    });
    face.visible = false; group.add(face);
    const puffMat = new THREE.MeshLambertMaterial({ color: 0xe9e4e2, transparent: true, opacity: .75, depthWrite: false }), BITS = 90, clouds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), puffMat, BITS);
    const bits = Array.from({ length: BITS }, () => ({ left: 0 })); let next = 0; clouds.frustumCulled = false; clouds.visible = false; group.add(clouds);
    function puff(x, y, z, size = 1, speed = 0) {
      const a = Math.random() * Math.PI * 2, b = Math.random() * 2 - .4;
      Object.assign(bits[next = (next + 1) % BITS], { x, y, z, vx: Math.cos(a) * speed, vy: b * speed * .6 + 1, vz: Math.sin(a) * speed, size: size * (.7 + Math.random() * .6), left: 1 });
    }
    let watched = null, awake = 0, shut = 0;
    // who: whom it looks at, or nothing; cross: about to sneeze, with its eyes screwed up
    const watch = (who, cross) => { watched = who; if (cross) shut = .5; };
    function blast(x, y, z) { for (let i = 0; i < 34; i++) puff(x, y + 1, z, 1.6, 9); shut = .9; }
    function pull(dt) {
      awake += ((watched ? 1 : 0) - awake) * (1 - Math.exp(-dt * (watched ? 9 : 3))); shut = Math.max(0, shut - dt);
      face.visible = awake > .03;
      if (watched) {
        const a = Math.atan2(watched.z - z0, watched.x - x0), r = Math.max(790, Math.min(900, Math.hypot(watched.z - z0, watched.x - x0) * 10 - 105)), x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r;
        face.position.set(wx(x), slope(x, y) + 1.6, wz(y)); face.rotation.y = Math.PI / 2 - a;
        const d = Math.hypot(watched.x - face.position.x, watched.z - face.position.z), up = Math.atan2((watched.y || 0) + 1 - face.position.y, d);
        for (const { p } of eyes) p.position.set(Math.sin(clock * 5) * .12, Math.sin(up) * 1.75, Math.cos(up) * 1.75);
      }
      face.scale.setScalar(Math.max(.01, awake * (1 + .08 * Math.sin(clock * 14) * awake)));
      const want = shut > 0 ? Math.PI / 2 : -1.1 + .2 * Math.sin(clock * 3); for (const { l } of eyes) l.rotation.x += (want - l.rotation.x) * (1 - Math.exp(-dt * 16));
      clouds.visible = bits.some(b => b.left > 0);
      if (!clouds.visible) return;
      bits.forEach((b, i) => {
        if (b.left > 0) { b.left -= dt / 1.4; const k = Math.exp(-dt * 2); b.vx *= k; b.vy *= k; b.vz *= k; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; }
        dummy.position.set(b.x || 0, b.y || 0, b.z || 0); dummy.rotation.set(i, i * 2, 0); dummy.scale.setScalar(b.left > 0 ? b.size * Math.sin(Math.min(1, b.left * 1.1) * Math.PI * .55) * (1.6 - b.left * .8) : .0001); dummy.updateMatrix(); clouds.setMatrixAt(i, dummy.matrix);
      });
      clouds.instanceMatrix.needsUpdate = true;
    }

    let clock = 0, force = 0, was = false;
    // returns true at the moment an eruption begins
    function update(dt, hour) {
      clock += dt; pull(dt);
      const p = phase(hour), on = p >= 0, want = on ? Math.min(1, p * 8, (1 - p) * 5) : 0;
      force += (want - force) * (1 - Math.exp(-dt * 2));
      map.offset.y = (map.offset.y + dt * (.05 + .3 * force)) % 1;
      hot.color.copy(dim).lerp(full, .25 + .1 * Math.sin(clock * 1.7) + .65 * force);
      lake.position.set(x0, top + .8 + 7 * force, z0);
      rocks.visible = force > .02;
      if (rocks.visible) {
        arcs.forEach((q, i) => {
          const t = (clock / 3.4 + q.wait) % 1, r = 1 + q.far * t, y = rim - 6 + q.up * 4 * t * (1 - t) * (.6 + .4 * force);
          // gone once it has come down on the slope
          const x = x0 + Math.cos(q.a) * r, z = z0 + Math.sin(q.a) * r, land = r > RIM / 10 ? slope(CX + Math.cos(q.a) * r * 10, CY + Math.sin(q.a) * r * 10) : top;
          const h = t < .5 ? y : y - (t - .5) * 2 * (rim - 6 - slope(CX + Math.cos(q.a) * (1 + q.far) * 10, CY + Math.sin(q.a) * (1 + q.far) * 10)) * (t - .5) * 2;
          dummy.position.set(x, Math.max(h, land), z); dummy.rotation.set(clock * 3 + i, i, 0); dummy.scale.setScalar(q.size * force * (h < land - 1 ? .5 : 1)); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix);
        });
        rocks.instanceMatrix.needsUpdate = true;
      }
      for (let i = 0; i < PUFFS; i++) {
        const t = (clock / (15 - 5 * force) + i / PUFFS) % 1, grow = Math.sin(Math.min(1, t * 5) * Math.PI / 2) * (1 - t * t), a = i * 2.4;
        dummy.position.set(x0 + Math.cos(a) * (3 + 9 * t) + t * 34, rim + 2 + t * (40 + 34 * force), z0 + Math.sin(a) * (3 + 9 * t) - t * 12);
        dummy.rotation.set(0, a + clock * .2, 0); dummy.scale.setScalar(Math.max(.01, grow * (3.4 + t * 8) * (.55 + .75 * force))); dummy.updateMatrix(); puffs.setMatrixAt(i, dummy.matrix);
      }
      puffs.instanceMatrix.needsUpdate = true;
      springs.forEach(([x, y, r], n) => { for (let i = 0; i < 4; i++) {
        const t = (clock / 5 + i / 4 + n * .17) % 1;
        dummy.position.set(wx(x) + Math.sin(i * 3 + clock * .5) * r / 30, .5 + t * 6, wz(y) + Math.cos(i * 2) * r / 30); dummy.scale.setScalar(Math.max(.01, Math.sin(t * Math.PI) * (1 + r / 45))); dummy.updateMatrix(); steam.setMatrixAt(n * 4 + i, dummy.matrix);
      } });
      steam.instanceMatrix.needsUpdate = true;
      const begins = on && !was; was = on;
      return begins;
    }
    return { x: x0, z: z0, update, watch, puff, blast, rocks, get force() { return force; }, get erupting() { return was; } };
  }

  return { CX, CY, FOOT, WALL, TICKLE, SNEEZE, LAVA, EVERY, LASTS, phase, cliff, ceiling, slope, ash, paint, build, make, view: [9200, 5000], springs };
})();
