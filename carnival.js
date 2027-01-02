// Carnival Island, out at sea west of the city: a high bridge, a dock and an airstrip lead to it, and everything on it can be
// ridden. The big wheel and the roller coaster follow the clock that all players share. Positions are "rug pixels".
const CARNIVAL = (() => {
  CITY.bounds.x0 = -7600;
  const COAST = [[-4690,900],[-4640,1650],[-4680,2450],[-4850,2900],[-5300,3100],[-6800,3100],[-7200,2850],[-7380,2200],[-7400,1300],[-7300,500],[-6900,50],[-6200,-100],[-5300,-50],[-4850,300]];
  CITY.islands.push(COAST);
  const SHEET = [-7480, -200, -4580, 3200, .8];

  // ---------- getting there ----------
  const BRIDGE = { y: 1650, x0: -5350, x1: -2590, ramp: 450, half: 55, height: 11, pylons: [-4230, -3370] };
  const RUNWAY = { x0: -6950, x1: -5000, y: 2720 }, STRIP = [-7350, 2560, -4700, 3150], PAD = { x: -5480, y: 2590 };
  AIRPORTS.strips.push(STRIP);
  CITY.piers.push([-4870, 1063, 370, 75]);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
  const deckHeight = px => BRIDGE.height * clamp(Math.min(px - BRIDGE.x0, BRIDGE.x1 - px) / BRIDGE.ramp);
  const highway = VIADUCT.deck;
  VIADUCT.deck = (x, z) => {
    const px = x * 10 + MAP.W / 2, py = z * 10 + MAP.H / 2;
    if (px < BRIDGE.x0 || px > BRIDGE.x1 || Math.abs(py - BRIDGE.y) > BRIDGE.half + 30) return highway(x, z);
    return { h: deckHeight(px), off: (py - BRIDGE.y) / 10, half: BRIDGE.half / 10, nx: 0, nz: 1 };
  };
  const line = []; for (let x = BRIDGE.x0; x <= BRIDGE.x1; x += 46) line.push([x, BRIDGE.y]);
  VIADUCT.more.push(line);

  // the lanes of the park, for cars and feet
  CITY.roads.push(
    { quiet: 1, w: 100, p: [[-2500,1650],[-2550,1650],[-2610,1650]] },
    { quiet: 1, w: 100, p: [[-5330,1650],[-5500,1650],[-5700,1650]] },
    { quiet: 1, w: 100, p: [[-5700,380],[-5700,1100],[-5700,1650],[-5700,2200],[-5700,2590]] },
    { quiet: 1, w: 80, p: [[-5700,1100],[-5300,1100],[-4840,1100]] },
    { quiet: 1, w: 80, p: [[-5700,380],[-5500,300],[-5250,260]] },
    { quiet: 1, w: 150, p: [[RUNWAY.x0,RUNWAY.y],[RUNWAY.x1,RUNWAY.y]] },
    { quiet: 1, w: 120, p: [[-5780,2600],[-5600,2600],[-5380,2600]] },
  );

  // ---------- where the rides are ----------
  const WHEEL = { x: -5130, y: 640, r: 17, up: 20, cabins: 12, turn: 2.4, stop: 2.4 };
  const DODGEMS = { x: -5400, y: 1370, hx: 13, hz: 8.5, cars: 8 };
  const POOL = { x0: -5240, y0: 2080, x1: -4800, y1: 2420 }, TOWER = { x: -5440, y: 1920, h: 12 };
  const TRACK = [[-6000,1400],[-6500,1330],[-6980,1400],[-7080,1750],[-6850,1930],[-6600,1720],[-6360,1760],[-6370,2030],[-6700,2170],[-6620,2380],[-6150,2380],[-5930,2200],[-5900,1800]];
  const KART = { half: 5, wide: .9, spots: 4, others: 4, top: 21 };
  const STATION = { x: -6300, y: 1000 };
  const SLIDES = [
    { color: 0x2f8fe0, p: [[-5428,1917,11.7],[-5290,1880,10.4],[-5130,1870,8.6],[-5050,1960,6.6],[-5110,2050,4.4],[-5140,2120,1.6],[-5130,2190,.7]] },
    { color: 0xf2b41c, p: [[-5440,1934,11.7],[-5510,2060,9.9],[-5430,2160,8],[-5500,2270,6],[-5410,2350,3.9],[-5300,2330,1.8],[-5200,2300,.7]] },
  ];
  const closed = p => new THREE.CatmullRomCurve3(p.map(([x, y]) => new THREE.Vector3(x, 0, y)), true, 'centripetal');
  let trackDots; const trackLine = () => trackDots ||= closed(TRACK).getSpacedPoints(300).map(v => [v.x, v.z]);
  const rounded = (ctx, q, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(q.x0, q.y0, q.x1 - q.x0, q.y1 - q.y0, r) : ctx.rect(q.x0, q.y0, q.x1 - q.x0, q.y1 - q.y0); };
  const grown = (q, n) => ({ x0: q.x0 - n, y0: q.y0 - n, x1: q.x1 + n, y1: q.y1 + n });
  function loop(ctx, width, color, dash = []) { ctx.beginPath(); trackLine().forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]); }
  function paint(ctx) {
    ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    const pave = (x, y, w, h) => { rounded(ctx, { x0: x, y0: y, x1: x + w, y1: y + h }, 40); ctx.fillStyle = '#e8cfa8'; ctx.fill(); };
    pave(-5330, 430, 400, 420); pave(-5600, 1240, 400, 260); pave(-5560, 1780, 830, 720);
    pave(-6500, 1015, 750, 70); pave(-5890, 1650, 150, 330);
    ctx.fillStyle = '#c4dba8'; ctx.beginPath(); ctx.ellipse(-5130, 640, 90, 90, 0, 0, 7); ctx.fill();
    // go-karts
    loop(ctx, 116, '#f4f4f4'); loop(ctx, 116, '#d8483c', [26, 26]); loop(ctx, 100, '#6f7283');
    const [ax, ay] = trackLine()[0], [bx, by] = trackLine()[1], l = Math.hypot(bx - ax, by - ay), tx = (bx - ax) / l, ty = (by - ay) / l;
    for (let i = 0; i < 10; i++) for (let k = 0; k < 2; k++) { ctx.fillStyle = (i + k) % 2 ? '#fff' : '#222'; ctx.save(); ctx.translate(ax + tx * k * 10 - ty * (i - 5) * 10, ay + ty * k * 10 + tx * (i - 5) * 10); ctx.rotate(Math.atan2(ty, tx)); ctx.fillRect(0, 0, 10, 10); ctx.restore(); }
    // the pool
    rounded(ctx, grown(POOL, 22), 80); ctx.fillStyle = '#f4f2ea'; ctx.fill(); rounded(ctx, POOL, 60); ctx.fillStyle = '#4fc3e8'; ctx.fill();
    rounded(ctx, grown(POOL, -60), 40); ctx.fillStyle = '#3fb2dc'; ctx.fill();
    ctx.lineCap = 'round';
  }
  function mask(ctx) { loop(ctx, 116, '#f00'); rounded(ctx, POOL, 60); ctx.fillStyle = '#00ffc0'; ctx.fill(); }

  const mats = new Map(), mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
  const glows = new Map(), bulb = c => glows.get(c) || glows.set(c, new THREE.MeshBasicMaterial({ color: c })).get(c);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
  const BRIGHT = [0xe0362c, 0xf6c81c, 0x2f8fe0, 0x35b85a, 0xe0218a, 0xf08a24, 0x8a4ad0, 0x22b8b0];

  function make(g) {
    const { scene, solids, sfx, t, hint } = g, wx = MAP.wx, wz = MAP.wz, still = new THREE.Group(), UP = new THREE.Vector3(0, 1, 0);
    const add = (geo, c, x, y, z, parent = still) => { const m = new THREE.Mesh(geo, c.isMaterial ? c : mat(c)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
    const beam = (a, b, r, c, parent = still) => { const m = add(cyl(r, r, a.distanceTo(b), 6), c, 0, 0, 0, parent); m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); return m; };
    const V = (px, py, h) => new THREE.Vector3(wx(px), h, wz(py));
    const wall = (px, py, hx, hz) => solids.push({ x: wx(px), z: wz(py), hx, hz }), post = (px, py, r) => solids.push({ x: wx(px), z: wz(py), r });
    const board = (text, px, py, up, wide, back, yaw = 0, small = 64) => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 112; const k = c.getContext('2d'); k.fillStyle = back; k.fillRect(0, 0, 512, 112); k.fillStyle = '#fff'; k.font = `900 ${small}px system-ui, sans-serif`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, 256, 60, 490);
      const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const face = new THREE.MeshBasicMaterial({ map }), side = mat(0x3a2a4a);
      const m = new THREE.Mesh(box(wide, wide * .22, .25), [side, side, side, side, face, face]); m.position.set(wx(px), up, wz(py)); m.rotation.y = yaw; scene.add(m);
    };

    // ---------- the bridge ----------
    {
      const Z = wz(BRIDGE.y), H = BRIDGE.half / 10, step = 30, xs = []; for (let x = BRIDGE.x0; x < BRIDGE.x1; x += step) xs.push(x);
      for (const px of xs) {
        const end = Math.min(BRIDGE.x1, px + step), a = deckHeight(px), b = deckHeight(end), run = (end - px) / 10, long = Math.hypot(run, b - a) + .06, tilt = Math.atan2(b - a, run), x = wx((px + end) / 2), y = (a + b) / 2;
        add(box(long, .8, H * 2), 0x9598a8, x, y - .4, Z).rotation.z = tilt;
        if (y > .6) for (const s of [-1, 1]) add(box(long, 1.1, .35), 0xe8e4da, x, y + .5, Z + s * (H + .1)).rotation.z = tilt;
        if (((px - BRIDGE.x0) / step) % 2 === 0) add(box(long * .85, .05, .4), 0xf4f4f4, x, y + .05, Z).rotation.z = tilt;
      }
      const pillar = px => { const h = deckHeight(px); if (h < 4) return; add(box(1.8, h, 7), 0xb4b0a8, wx(px), h / 2 - .8, Z); wall(px, BRIDGE.y, .9, 3.5); };
      for (const px of [-5120, -4960, -4800, -4600, -4420, -3190, -3000]) pillar(px);
      for (const px of BRIDGE.pylons) {
        for (const s of [-1, 1]) { add(box(1.8, 32, 1.4), 0xe0362c, wx(px), 16, Z + s * 7.4); post(px, BRIDGE.y + s * 74, 1.2); add(new THREE.SphereGeometry(.8, 10, 8), bulb(0xffe08a), wx(px), 32.6, Z + s * 7.4); }
        for (const h of [9.4, 24, 30]) add(box(1.4, 1.2, 14.8), h < 10 ? 0xb4b0a8 : 0xe0362c, wx(px), h, Z);
        for (const s of [-1, 1]) for (const side of [-1, 1]) for (let i = 1; i < 6; i++) beam(new THREE.Vector3(wx(px), 31 - i * 1.2, Z + s * 7.2), new THREE.Vector3(wx(px + side * i * 82), 11.4, Z + s * 5.7), .09, 0xf4efe4);
      }
      // the gate at the end of it
      for (const s of [-1, 1]) { add(cyl(.9, 1.1, 9), s < 0 ? 0xe0218a : 0x2f8fe0, wx(-5400), 4.5, Z + s * 7.2); add(new THREE.ConeGeometry(1.6, 2.6, 10), 0xf6c81c, wx(-5400), 10.3, Z + s * 7.2); post(-5400, BRIDGE.y + s * 72, 1.1); }
      board(t('carnival'), -5400, BRIDGE.y, 9, 14, '#8a4ad0', Math.PI / 2);
    }

    // ---------- the airstrip ----------
    const flat = (x0, x1, y, w, c, top) => { add(box((x1 - x0) / 10, .1, w / 10), c, wx((x0 + x1) / 2), top - .05, wz(y)).castShadow = false; };
    flat(RUNWAY.x0, RUNWAY.x1, RUNWAY.y, 154, 0x4a4d5a, .12);
    for (let x = RUNWAY.x0 + 200; x < RUNWAY.x1 - 220; x += 130) flat(x, x + 65, RUNWAY.y, 9, 0xf4f4f4, .16);
    for (const x of [RUNWAY.x0 + 30, RUNWAY.x1 - 130]) for (let k = -60; k <= 60; k += 20) flat(x, x + 100, RUNWAY.y + k, 9, 0xf4f4f4, .16);
    beam(V(-5320, 2500, 0), V(-5320, 2500, 6), .12, 0xf4f2ea); add(new THREE.ConeGeometry(.7, 3, 10, 1, true), 0xf08a24, wx(-5320) + 1.5, 5.6, wz(2500)).rotation.z = Math.PI / 2; post(-5320, 2500, .2);

    // ---------- the big wheel ----------
    const wheel = new THREE.Group(), cabins = []; wheel.position.copy(V(WHEEL.x, WHEEL.y, WHEEL.up)); scene.add(wheel);
    {
      const ring = new THREE.Group();
      for (const z of [-1.5, 1.5]) { const o = add(new THREE.TorusGeometry(WHEEL.r, .28, 8, 60), 0xf4f2ea, 0, 0, z, ring); o.castShadow = true; add(new THREE.TorusGeometry(WHEEL.r * .55, .18, 6, 40), 0xe0218a, 0, 0, z, ring); }
      add(cyl(1.2, 1.2, 4.6, 16), 0xf6c81c, 0, 0, 0, ring).rotation.x = Math.PI / 2;
      for (let i = 0; i < WHEEL.cabins; i++) {
        const a = i / WHEEL.cabins * TAU, x = Math.sin(a) * WHEEL.r, y = -Math.cos(a) * WHEEL.r;
        for (const z of [-1.5, 1.5]) beam(new THREE.Vector3(0, 0, z), new THREE.Vector3(x, y, z), .12, 0xf4f2ea, ring);
        beam(new THREE.Vector3(x, y, -1.5), new THREE.Vector3(x, y, 1.5), .14, 0x55586a, ring);
        for (const z of [-1.75, 1.75]) add(new THREE.SphereGeometry(.34, 8, 6), bulb(BRIGHT[i % 8]), x, y, z, ring);
      }
      MAP.merge(ring, wheel);
      for (let i = 0; i < WHEEL.cabins; i++) {
        const c = new THREE.Group(), k = BRIGHT[i % 8], parts = new THREE.Group(); scene.add(c);
        add(box(3, 1.1, 2.5), k, 0, -2.3, 0, parts); add(box(2.8, .3, 1), 0xf4f2ea, 0, -1.9, 0, parts); add(new THREE.ConeGeometry(2.2, 1, 8), k, 0, .3, 0, parts);
        for (const x of [-1.3, 1.3]) for (const z of [-1.05, 1.05]) add(box(.1, 2, .1), 0xf4f2ea, x, -.9, z, parts);
        MAP.merge(parts, c); cabins.push(c);
      }
      for (const z of [-2.8, 2.8]) for (const s of [-1, 1]) { beam(V(WHEEL.x + s * 85, WHEEL.y + z * 14, 0), V(WHEEL.x, WHEEL.y + z * 10, WHEEL.up), .42, 0x2f8fe0); post(WHEEL.x + s * 85, WHEEL.y + z * 14, .7); }
      add(box(7, .5, 6), 0xb98a5a, wx(WHEEL.x), .1, wz(WHEEL.y));
      board(t('wheel'), WHEEL.x, WHEEL.y + 75, 5.6, 7, '#e0218a'); for (const s of [-1, 1]) { beam(V(WHEEL.x + s * 38, WHEEL.y + 75, 0), V(WHEEL.x + s * 38, WHEEL.y + 75, 6.4), .14, 0xf4f2ea); post(WHEEL.x + s * 38, WHEEL.y + 75, .2); }
    }
    const beat = WHEEL.turn + WHEEL.stop;
    // one cabin after the other comes down, stops, and goes on
    function wheelAt(clock) { const n = Math.floor(clock / beat), f = clock / beat - n, u = clamp((f * beat - WHEEL.stop) / WHEEL.turn); return { n, stopped: f * beat < WHEEL.stop, left: WHEEL.stop - f * beat, turned: n + u * u * (3 - 2 * u) }; }
    const down = n => ((-n % WHEEL.cabins) + WHEEL.cabins) % WHEEL.cabins;
    function cabinAt(i, clock, out) { const a = (i + wheelAt(clock).turned) / WHEEL.cabins * TAU; return out.set(wheel.position.x + Math.sin(a) * WHEEL.r, WHEEL.up - Math.cos(a) * WHEEL.r, wheel.position.z); }

    // ---------- the roller coaster ----------
    const coaster = (() => {
      const R = 5.4, L = [-6330, 620, 3], turn = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU; turn.push([L[0] - Math.sin(a) * R * 10 - i * 1.2, L[1] - i * 4.4, L[2] + R * (1 - Math.cos(a))]); }
      const P = [[-6000,1000,1.6],[-6180,1000,1.6],[-6400,1000,1.6],[-6620,1000,1.7],[-6880,960,2],[-7050,840,4],[-7090,680,10],[-7090,520,17],[-7080,370,23],[-7010,230,25.5],[-6850,160,25],[-6680,150,20],[-6500,155,9],[-6330,165,3.5],[-6150,180,8],[-5980,220,13.5],[-5860,330,13.5],[-5840,470,9],[-5910,580,4.5],[-6080,625,3.1],[-6220,621,3],
        ...turn, [-6470,574,3],[-6640,560,5],[-6820,540,9],[-6940,600,9.6],[-6950,720,7],[-6850,800,4],[-6680,815,4],[-6520,800,7],[-6360,790,4],[-6200,800,3],[-6040,790,4.5],[-5900,800,4.5],[-5840,890,3],[-5890,980,1.8]];
      const curve = new THREE.CatmullRomCurve3(P.map(p => V(...p)), true, 'centripetal'); curve.arcLengthDivisions = 3000;
      const long = curve.getLength(), N = 900, at = [], tan = [], up = [], v = [], when = [0], top = 26, G = 11, STOP = 11, HEAD = 26;   // HEAD: how far along the front stands at the platform
      for (let i = 0; i < N; i++) { at.push(curve.getPointAt(i / N)); tan.push(curve.getTangentAt(i / N)); }
      const ds = long / N, startI = Math.round(HEAD / ds); let peak = 0; at.forEach((p, i) => { if (p.y > at[peak].y) peak = i; });
      // how fast it goes at each place, counted from the platform
      const speed = k => { const i = (startI + k) % N, gone = k * ds, rest = long - gone; let s = i < peak && i > startI - 1 ? Math.min(7.5, 1 + gone * .8) : Math.sqrt(Math.max(42, 56 + 2 * G * (at[peak].y - at[i].y) * .8)); return Math.max(.6, Math.min(s, Math.sqrt(2 * 9 * Math.max(0, rest - .2)) + .6)); };
      for (let k = 0; k < N; k++) { const s = speed(k); v[(startI + k) % N] = s; when.push(when[k] + ds / s); }
      // the seat leans the way one is pressed into it: level at rest, sideways in a bend, head down at the top of the loop
      for (let i = 0; i < N; i++) {
        const a = tan[(i + N - 6) % N], b = tan[(i + 6) % N], push = b.clone().sub(a).multiplyScalar(v[i] * v[i] / (12 * ds)), p = at[i];
        const inLoop = Math.abs(p.x - wx(L[0] - 6)) < R + 1.5 && Math.abs(p.z - wz(L[1] - 22)) < 3.6 && p.y > 3.6;
        if (!inLoop) push.y = Math.max(push.y, -G * .5);
        push.multiplyScalar(inLoop ? 1 : .7); push.y += G; push.addScaledVector(tan[i], -push.dot(tan[i])); up.push(push.normalize());
      }
      for (let round = 0; round < 6; round++) { const was = up.map(u => u.clone()); up.forEach((u, i) => { u.add(was[(i + 1) % N]).add(was[(i + N - 1) % N]); u.addScaledVector(tan[i], -u.dot(tan[i])).normalize(); }); }
      const run = when[N], period = run + STOP;
      // rails and sleepers
      const side = i => tan[i].clone().cross(up[i]).normalize(), rail = off => { const pts = at.map((p, i) => p.clone().addScaledVector(side(i), off)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.filter((_, i) => i % 3 === 0), true), 600, .13, 5, true); };
      for (const s of [-.75, .75]) add(rail(s), 0xe0362c, 0, 0, 0); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(at.map((p, i) => p.clone().addScaledVector(up[i], -.55)).filter((_, i) => i % 3 === 0), true), 600, .26, 6, true), 0xf6c81c, 0, 0, 0);
      const m = new THREE.Matrix4(); for (let i = 0; i < N; i += 3) { const o = add(box(1.7, .1, .22), 0xf4f2ea, 0, 0, 0); o.position.copy(at[i]).addScaledVector(up[i], -.12); o.quaternion.setFromRotationMatrix(m.makeBasis(side(i).negate(), up[i], tan[i])); }
      // posts, but none through a lower stretch of track
      for (let i = 0; i < N; i += 11) {
        const p = at[i]; if (p.y < 2.4 || up[i].y < .55 || at.some(q => q.y < p.y - 1.8 && Math.hypot(q.x - p.x, q.z - p.z) < 1.9)) continue;
        add(cyl(.22, .3, p.y - .7, 7), 0xf4f2ea, p.x, (p.y - .7) / 2, p.z); solids.push({ x: p.x, z: p.z, r: .4 });
      }
      // the platform
      const X = STATION.x, Y = STATION.y;
      add(box(34, 1.2, 3.4), 0xb98a5a, wx(X), .3, wz(Y + 34)); for (const s of [-1, 1]) for (const z of [-22, 46]) add(cyl(.2, .2, 6.4), 0xf4f2ea, wx(X + s * 160), 3.2, wz(Y + z)); add(box(36, .5, 9.4), 0x2f8fe0, wx(X), 6.6, wz(Y + 12));
      for (const s of [-1, 1]) for (const z of [-22, 46]) post(X + s * 160, Y + z, .3);
      board(t('coaster'), X, Y + 62, 8.2, 11, '#e0362c');
      const trains = [0, 1].map(n => [0, 1, 2, 3].map(c => {
        const o = new THREE.Group(), parts = new THREE.Group(), k = n ? 0x35b85a : 0x2f8fe0; scene.add(o);
        add(box(1.9, .5, 2.5), k, 0, .3, 0, parts); add(box(1.9, .8, .25), k, 0, .85, -1.1, parts); add(box(1.7, .25, .8), 0x23232b, 0, .62, -.45, parts); add(box(1.9, .35, .3), 0xf6c81c, 0, .7, 1.05, parts);
        if (!c) { const nose = add(new THREE.ConeGeometry(.95, 1.4, 8), k, 0, .45, 1.8, parts); nose.rotation.x = Math.PI / 2; for (const x of [-.45, .45]) add(new THREE.SphereGeometry(.18, 8, 6), bulb(0xfff6c0), x, .75, 1.35, parts); }
        MAP.merge(parts, o); return o;
      }));
      // where train n is at a moment: seconds since it left, or how long it still stands there
      function state(n, clock) { const c = ((clock + n * period / 2) % period + period) % period; if (c < STOP) return { waiting: true, left: STOP - c, s: 0 }; const go = c - STOP; let lo = 0, hi = N; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (when[mid] <= go) lo = mid; else hi = mid; } return { waiting: false, home: period - c, s: (lo + (go - when[lo]) / Math.max(1e-6, when[lo + 1] - when[lo])) * ds, v: v[(startI + lo) % N] }; }
      const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
      function pose(n, car, clock, pos, quat) {
        const f = (((HEAD + state(n, clock).s - car * 2.75) / ds) % N + N) % N, i = Math.floor(f), j = (i + 1) % N, k = f - i;
        A.copy(tan[i]).lerp(tan[j], k).normalize(); B.copy(up[i]).lerp(up[j], k).normalize(); C.copy(B).cross(A).normalize(); B.copy(A).cross(C);
        pos.copy(at[i]).lerp(at[j], k); quat.setFromRotationMatrix(m.makeBasis(C, B, A));
      }
      const draw = clock => trains.forEach((cars, n) => cars.forEach((o, c) => pose(n, c, clock, o.position, o.quaternion)));
      const soon = clock => Math.min(...[0, 1].map(n => { const q = state(n, clock); return q.waiting ? 0 : q.home; }));
      return { state, pose, draw, soon, trains, at, up, tan, period, long, waiting: clock => [0, 1].find(n => state(n, clock).waiting && state(n, clock).left > .4) };
    })();

    // ---------- the water slides ----------
    const slides = SLIDES.map(({ color, p }) => {
      const curve = new THREE.CatmullRomCurve3(p.map(q => V(...q)), false, 'centripetal'), n = 70, verts = [], trough = [];
      for (let i = 0; i <= n; i++) { const c = curve.getPointAt(i / n), d = curve.getTangentAt(i / n), s = new THREE.Vector3(d.z, 0, -d.x).normalize(); trough.push([-1.25, -1.05, -.6, 0, .6, 1.05, 1.25].map((o, k) => c.clone().addScaledVector(s, o).add(new THREE.Vector3(0, [.95, .35, .05, -.05, .05, .35, .95][k], 0)))); }
      for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const [a, b, c, d] = [trough[i][k], trough[i + 1][k], trough[i + 1][k + 1], trough[i][k + 1]]; for (const q of [a, b, c, a, c, d]) verts.push(q.x, q.y, q.z); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); geo.computeVertexNormals();
      const skin = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); skin.castShadow = true; scene.add(skin);
      for (let i = 1; i < 9; i++) { const c = curve.getPointAt(i / 9); if (c.y > 1.6) { add(cyl(.2, .26, c.y, 7), 0xf4f2ea, c.x, c.y / 2 - .1, c.z); solids.push({ x: c.x, z: c.z, r: .35 }); } }
      return { curve, long: curve.getLength() };
    });
    {
      const { x, y, h } = TOWER; for (const a of [-1, 1]) for (const b of [-1, 1]) add(cyl(.3, .36, h + 3, 8), 0xf4f2ea, wx(x) + a * 2.2, (h + 3) / 2, wz(y) + b * 2.2);
      wall(x, y, 2.6, 2.6); add(box(5.4, .4, 5.4), 0xb98a5a, wx(x), h - .5, wz(y)); add(new THREE.ConeGeometry(4.4, 2.6, 4), 0xe0218a, wx(x), h + 4.2, wz(y)).rotation.y = Math.PI / 4;
      for (let i = 0; i < 24; i++) { const a = i * .55; add(box(1.6, .2, .7), 0xf6c81c, wx(x) + Math.sin(a) * 1.3, .4 + i * .46, wz(y) + Math.cos(a) * 1.3).rotation.y = a; }
      board(t('slides'), x, y + 34, 4.6, 6.4, '#1f8fb8');
      for (const [px, py, c] of [[-4790,1850,0xe0362c],[-4900,1840,0x35b85a],[-5000,2470,0xf6c81c],[-4880,2475,0xe0218a],[-5130,2470,0x2f8fe0]]) { add(cyl(.07, .07, 3.4, 6), 0xf4f2ea, wx(px), 1.7, wz(py)); add(new THREE.ConeGeometry(2, .9, 10), c, wx(px), 3.5, wz(py)); add(box(1.2, .3, 2.6), 0xf4f2ea, wx(px) + 1.6, .2, wz(py)); post(px, py, .2); }
      // a mushroom that rains into the pool
      add(cyl(.4, .5, 5, 10), 0xf4f2ea, wx(-4930), 2.3, wz(2250)); add(new THREE.SphereGeometry(2.6, 16, 8, 0, TAU, 0, Math.PI / 2), 0xe0362c, wx(-4930), 4.6, wz(2250)); post(-4930, 2250, .6);
      add(new THREE.CylinderGeometry(2.4, 2.5, 4.4, 20, 1, true), new THREE.MeshLambertMaterial({ color: 0xbfe9fa, transparent: true, opacity: .45, side: THREE.DoubleSide }), wx(-4930), 2.4, wz(2250), scene).castShadow = false;
    }

    // ---------- go-karts ----------
    const lap = closed(TRACK), lapLong = lap.getLength() / 10, dots = trackLine().slice(0, -1).map(([x, y]) => [wx(x), wz(y)]), D = dots.length;
    // the nearest place on the middle line of the track: [how far off it, which piece, across x, across z]
    function onLap(x, z) { let best = 1e9, i = 0; dots.forEach(([a, b], k) => { const d = (a - x) ** 2 + (b - z) ** 2; if (d < best) { best = d; i = k; } }); const [ax, az] = dots[(i + D - 1) % D], [bx, bz] = dots[(i + 1) % D], l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l, nz = (bx - ax) / l; return { i, nx, nz, off: (x - dots[i][0]) * nx + (z - dots[i][1]) * nz }; }
    const kart = c => {
      const o = new THREE.Group(), parts = new THREE.Group(), wheels = [];
      add(box(1.5, .3, 2.7), c, 0, .42, 0, parts); add(box(1.7, .35, .4), 0xf4f2ea, 0, .45, 1.35, parts); add(box(.9, .9, .25), 0x23232b, 0, .95, -.75, parts); add(box(.9, .2, .8), 0x23232b, 0, .6, -.35, parts); add(box(.9, .5, .5), 0x55586a, 0, .7, -1.2, parts);
      beam(new THREE.Vector3(0, .6, .8), new THREE.Vector3(0, 1.15, .35), .05, 0x23232b, parts); add(new THREE.TorusGeometry(.26, .05, 6, 12), 0x23232b, 0, 1.18, .33, parts).rotation.x = -.6;
      for (const x of [-.95, .95]) for (const z of [-.9, .95]) add(cyl(.36, .36, .36, 12), 0x17171b, x, .36, z, parts).rotation.z = Math.PI / 2;
      MAP.merge(parts, o); scene.add(o); return o;
    };
    const pads = [0, 1, 2, 3].map(i => ({ x: wx(-5815), z: wz(1700 + i * 62), yaw: -Math.PI / 2 }));
    const karts = pads.map((p, i) => ({ ...p, v: 0, steer: 0, mesh: kart([0xe0362c, 0x2f8fe0, 0x35b85a, 0xf6c81c][i]) })), rivals = [0xf08a24, 0x8a4ad0, 0xe0218a, 0x23232b].map(kart);
    const dolls = rivals.map((o, i) => doll(o, BRIGHT[(i * 3 + 1) % 8]));
    function doll(parent, c) { const p = new THREE.Group(); add(cyl(.3, .36, .8, 8), c, 0, 1.1, -.35, p); add(new THREE.SphereGeometry(.34, 10, 8), 0xf0c49a, 0, 1.75, -.35, p); add(new THREE.SphereGeometry(.38, 10, 6, 0, TAU, 0, 1.7), c, 0, 1.8, -.35, p); parent.add(p); return p; }
    const spotOn = new THREE.Vector3(), nextOn = new THREE.Vector3(), way = u => ((u % 1) + 1) % 1;
    // the park's own drivers go round by the shared clock, so they are in the same place for everybody
    function rivalAt(i, clock) {
      const pace = 15.2 + i * .7, u = way(clock * pace / lapLong + i * .23), side = Math.sin(clock * .23 + i * 1.9) * 2.1 + (i % 2 ? 1 : -1) * 1.1;
      lap.getPointAt(u, spotOn); lap.getTangentAt(u, nextOn); const l = Math.hypot(nextOn.x, nextOn.z), a = nextOn.x / l, b = nextOn.z / l;
      return { x: wx(spotOn.x) - b * side, z: wz(spotOn.z) + a * side, yaw: Math.atan2(a, b), v: pace };
    }
    board(t('karts'), -5785, 1655, 5.6, 7.5, '#23232b', Math.PI / 2, 60); for (const s of [-1, 1]) { beam(V(-5785, 1655 + s * 36, 0), V(-5785, 1655 + s * 36, 6.2), .14, 0xf4f2ea); post(-5785, 1655 + s * 36, .2); }
    trackLine().forEach(([x, y], i) => { if (i % 6) return; const q = onLap(wx(x), wz(y)); for (const s of [-1, 1]) for (const k of [0, 1]) add(cyl(.5, .5, .45, 10), (i / 6 + k) % 2 ? 0xf4f2ea : 0x23232b, wx(x) + q.nx * s * 6.7, .22 + k * .45, wz(y) + q.nz * s * 6.7); });
    lap.arcLengthDivisions = 600;
    // nobody but the karts gets on to the track: whoever comes close is moved out of it
    function keepOut(o, size) {
      if (o.x > wx(-5840) || o.x < wx(-7160) || o.z < wz(1240) || o.z > wz(2460) || o.y > 3) return false;
      const q = onLap(o.x, o.z), room = 6.9 + size; if (Math.abs(q.off) >= room || Math.hypot(o.x - dots[q.i][0], o.z - dots[q.i][1]) > room + 2) return false;
      const by = (q.off < 0 ? -room : room) - q.off; o.x += q.nx * by; o.z += q.nz * by; return true;
    }

    // ---------- bumper cars ----------
    const CX = wx(DODGEMS.x), CZ = wz(DODGEMS.y), HX = DODGEMS.hx, HZ = DODGEMS.hz, ROUND = 1.25;
    add(box(HX * 2 + 1.4, .3, HZ * 2 + 1.4), 0x3a3f55, CX, .1, CZ); for (const s of [-1, 1]) { add(box(HX * 2 + 1.4, .8, .7), 0xf6c81c, CX, .6, CZ + s * (HZ + .35)); add(box(.7, .8, HZ * 2), 0xf6c81c, CX + s * (HX + .35), .6, CZ); }
    solids.push({ x: CX, z: CZ, hx: HX + .7, hz: HZ + .7 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) add(cyl(.35, .35, 6.4, 10), 0xe0218a, CX + a * (HX + .35), 3.2, CZ + b * (HZ + .35));
    for (const a of [-1, 1]) add(box(HX * 2 + 2.4, 1.3, .5), 0xe0218a, CX, 6.6, CZ + a * (HZ + .5)); for (const a of [-1, 1]) add(box(.5, 1.3, HZ * 2 + 1.4), 0xe0218a, CX + a * (HX + .9), 6.6, CZ);
    for (let i = 0; i < 14; i++) for (const s of [-1, 1]) add(new THREE.SphereGeometry(.24, 8, 6), bulb(BRIGHT[i % 8]), CX - HX + i * HX * 2 / 13, 6.6, CZ + s * (HZ + .85));
    board(t('bumpers'), DODGEMS.x, DODGEMS.y + 95, 8.4, 11, '#2f8fe0', 0, 60);
    const homeOf = i => ({ x: CX - HX + 3 + (i % 4) * 6.6, z: CZ + (i < 4 ? HZ - 2.4 : 2.4 - HZ), yaw: i < 4 ? Math.PI : 0 });
    const dodgems = Array.from({ length: DODGEMS.cars }, (_, i) => {
      const o = new THREE.Group(), parts = new THREE.Group(), c = BRIGHT[i];
      add(cyl(1.25, 1.25, .45, 18), 0x23232b, 0, .3, 0, parts); add(cyl(1, 1.12, .6, 18), c, 0, .7, 0, parts); add(box(.9, .9, .3), c, 0, 1.2, -.75, parts); add(box(.8, .2, .7), 0x23232b, 0, 1.05, -.3, parts); beam(new THREE.Vector3(0, .8, -.95), new THREE.Vector3(0, 5.6, -1.1), .04, 0xc8ccd4, parts);
      for (const x of [-.4, .4]) add(new THREE.SphereGeometry(.16, 8, 6), bulb(0xfff6c0), x, .8, 1, parts);
      MAP.merge(parts, o); scene.add(o); return { ...homeOf(i), vx: 0, vz: 0, i, mesh: o, doll: doll(o, BRIGHT[(i + 3) % 8]), told: null };
    });

    // ---------- the rest of the fair ----------
    const stall = (px, py, yaw, c) => { const o = new THREE.Group(); o.position.set(wx(px), 0, wz(py)); o.rotation.y = yaw; still.add(o); add(box(4.4, 1.3, 2.4), 0xb98a5a, 0, .65, 0, o); for (const x of [-2, 2]) add(cyl(.1, .1, 3.4, 6), 0xf4f2ea, x, 1.7, 1, o); add(box(4.2, 3, .2), 0xf4efe4, 0, 1.6, -1.1, o); for (let i = 0; i < 6; i++) add(box(.8, .2, 3.2), i % 2 ? 0xf4f2ea : c, -2 + i * .8, 3.5, .1, o).rotation.x = .18; post(px, py, 2.3); };
    for (const [x, y, a, c] of [[-5610,560,-Math.PI / 2,0xe0362c],[-5610,680,-Math.PI / 2,0x2f8fe0],[-5610,800,-Math.PI / 2,0xf6c81c],[-5790,1180,Math.PI / 2,0xe0218a],[-5790,1290,Math.PI / 2,0x35b85a],[-5620,2080,-Math.PI / 2,0xf08a24],[-5620,2200,-Math.PI / 2,0x8a4ad0],[-5130,1180,0,0x2f8fe0],[-5000,1180,0,0xe0362c]]) stall(x, y, a, c);
    for (const [x, y] of [[-5785,500],[-5785,900],[-5615,1000],[-5615,1540],[-5785,1540],[-5300,1035],[-5000,1035],[-5785,2280],[-5615,2380],[-5450,420],[-4950,420]]) {   // balloons
      const c = V(x, y, 0); for (let i = 0; i < 4; i++) { const top = c.clone().add(new THREE.Vector3(Math.sin(i * 1.6) * .9, 4.4 + i * .55, Math.cos(i * 1.6) * .9)); beam(c, top, .025, 0xf4f2ea); add(new THREE.SphereGeometry(.55, 10, 8), BRIGHT[(i * 3 + Math.abs(x)) % 8], top.x, top.y + .5, top.z); }
    }
    const tree = (x, y, s) => { add(cyl(.35 * s, .5 * s, 3 * s, 7), 0x7a5236, wx(x), 1.5 * s, wz(y)); add(new THREE.SphereGeometry(2 * s, 10, 8), 0x5fa35a, wx(x), 4.2 * s, wz(y)); add(new THREE.SphereGeometry(1.4 * s, 10, 8), 0x74b56a, wx(x) + 1.1 * s, 5.1 * s, wz(y)); post(x, y, .5 * s); };
    for (const [x, y, s] of [[-4790,520,1],[-4800,760,1.2],[-4960,260,1],[-5420,60,1.1],[-5700,60,1.2],[-5900,40,1],[-6300,30,1.1],[-6700,20,1],[-7180,560,1],[-7240,900,1.2],[-7280,1200,1],[-7250,2060,1.1],[-7230,2350,1],[-6780,1580,1.1],[-6250,1560,1],[-6150,2050,1.2],[-6480,2260,.9],[-7000,2150,1],[-4800,1480,1],[-4900,1420,1.1],[-5000,1320,.9],[-6480,380,1],[-6250,360,1.2],[-6700,680,1],[-6800,330,.9],[-4900,3000,1],[-6000,3000,1.1],[-6500,2990,1],[-7050,2520,1]]) tree(x, y, s);
    MAP.merge(still, scene);

    // ---------- riding ----------
    // ride: { key, n, ... }. What the others need to know of it goes out with every message as a short list.
    const KEYS = ['wheel', 'coaster', 'slide', 'kart', 'bumper'], ICON = { wheel: '🎡', coaster: '🎢', slide: '🛝', kart: '🏎', bumper: '💥' };
    let ride = null, offer = null, shown = '', hits = 0, sendIn = 0;
    const clock = () => g.clock(), me = () => g.me(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), spin = new THREE.Quaternion(), off = new THREE.Vector3(), eul = new THREE.Euler();
    const busyWith = (key, n) => g.crew().some(f => f.fun && f.fun[0] === KEYS.indexOf(key) && f.fun[1] === n);
    const seatAt = (m, up) => up - (m.userData.hip || 1.85) * m.scale.y;
    // puts somebody on their seat; f is what is known of their ride: [which, number, ...]
    function put(m, seat, [k, n, a, b, c]) {
      const key = KEYS[k];
      if (key === 'wheel') { cabinAt(n, clock(), pos); m.position.set(pos.x + [-.8, .8, -.8, .8][seat], pos.y + seatAt(m, -1.7), pos.z + [.25, .25, -.4, -.4][seat]); m.rotation.set(0, Math.PI / 2, 0); }
      else if (key === 'coaster') { coaster.pose(n, seat, clock(), pos, quat); off.set(0, seatAt(m, .85), -.4).applyQuaternion(quat); m.position.copy(pos).add(off); m.quaternion.copy(quat); }
      else if (key === 'slide') { const s = slides[n], u = clamp(a); s.curve.getPointAt(u, pos); s.curve.getTangentAt(u, off); const yaw = Math.atan2(off.x, off.z), tilt = Math.atan2(-off.y, Math.hypot(off.x, off.z)); m.rotation.set(tilt, yaw, 0, 'YXZ'); m.position.set(pos.x, pos.y + seatAt(m, .25), pos.z); }
      else { const o = key === 'kart' ? karts[n] : dodgems[n]; m.position.set(o.x - Math.sin(o.yaw) * .35, seatAt(m, key === 'kart' ? .72 : 1.15), o.z - Math.cos(o.yaw) * .35); m.rotation.set(0, o.yaw, 0, 'YXZ'); }
      ETHAN.sit(m);
    }
    const word = () => !ride ? null : ride.key === 'slide' ? [2, ride.n, +ride.u.toFixed(3)] : ride.key === 'kart' ? [3, ride.n, ...told(karts[ride.n])] : ride.key === 'bumper' ? [4, ride.n, ...told(dodgems[ride.n])] : [KEYS.indexOf(ride.key), ride.n];
    const told = o => [o.x, o.z, o.yaw, o.v || 0].map(v => +v.toFixed(2));
    const MOST = [WHEEL.cabins, 2, SLIDES.length, KART.spots, DODGEMS.cars];
    const sound = f => Array.isArray(f) && f.length <= 6 && f.every(Number.isFinite) && Number.isInteger(f[0]) && f[0] >= 0 && f[0] < 5 && Number.isInteger(f[1]) && f[1] >= 0 && f[1] < MOST[f[0]] && f.length === [2, 2, 3, 6, 6][f[0]] ? f : null;

    // what is on offer to somebody standing here
    const near = (o, px, py, r) => Math.hypot(o.x - wx(px), o.z - wz(py)) < r, atPlatform = o => Math.abs(o.x - wx(STATION.x)) < 18 && o.z > wz(STATION.y) && o.z < wz(STATION.y + 85);
    const beside = o => o.x < wx(-4600) && o.y < 3 ? near(o, WHEEL.x, WHEEL.y, 8) ? 'wheel' : atPlatform(o) ? 'coaster' : Math.hypot(Math.max(0, Math.abs(o.x - CX) - HX), Math.max(0, Math.abs(o.z - CZ) - HZ)) < 4 ? 'bumper' : pads.some(p => Math.hypot(o.x - p.x, o.z - p.z) < 5) ? 'kart' : near(o, TOWER.x, TOWER.y, 8.5) ? 'slide' : '' : '';
    function find(o) {
      const key = beside(o), now = clock(); if (!key) return null;
      if (key === 'wheel') { const w = wheelAt(now); return w.stopped && w.left > .15 ? { key, n: down(w.n) } : null; }
      if (key === 'coaster') { const n = coaster.waiting(now); return n === undefined ? null : { key, n }; }
      if (key === 'slide') return { key, n: o.x + o.z > wx(TOWER.x) + wz(TOWER.y) ? 0 : 1 };
      const list = key === 'kart' ? karts : dodgems, free = list.map((_, n) => n).filter(n => !busyWith(key, n)); if (!free.length) return null;
      return { key, n: free.includes(me()) ? me() : free[0] };
    }
    const mayLeave = () => { if (!ride) return false; const now = clock(); if (ride.key === 'wheel') { const w = wheelAt(now); return w.stopped && down(w.n) === ride.n && ride.time > 4; } if (ride.key === 'coaster') return coaster.state(ride.n, now).waiting; return ride.key !== 'slide'; };
    const text = (o, free) => ride ? mayLeave() ? t('getOff') : '' : (offer = free ? find(o) : null) ? ICON[offer.key] + ' ' + t('fun_' + offer.key) : '';
    const secs = s => '0:' + String(Math.max(0, Math.ceil(s))).padStart(2, '0'), lapTime = s => Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60).toFixed(1);
    // the line at the bottom: when the next one comes, or how it is going
    function notice(o) {
      const key = ride ? ride.key : beside(o), now = clock(); if (!key) return '';
      if (!ride) return key === 'coaster' ? `🎢 ${t('coaster')} · ${coaster.waiting(now) !== undefined ? t('nowHere') : secs(coaster.soon(now))}` : ICON[key] + ' ' + t({ wheel: 'wheel', slide: 'slides', kart: 'karts', bumper: 'bumpers' }[key]);
      if (key === 'kart') return `🏁 ${ride.lap === null ? t('lapReady') : lapTime(ride.lap)}${best ? ' · ' + t('lapRecord', { time: lapTime(best) }) : ''}`;
      if (key === 'bumper') return `💥 ${hits}`;
      if (key === 'wheel') { const w = wheelAt(now), left = ((ride.n + w.n) % WHEEL.cabins + WHEEL.cabins) % WHEEL.cabins; return left ? `🎡 ${secs((WHEEL.cabins - left) * beat - (now % beat))}` : ''; }
      return '';
    }
    let best = +g.store.get('kart') || 0;

    function board1() {
      if (ride || !offer) return;
      ride = { ...offer, time: 0, u: 0, steers: offer.key === 'kart' || offer.key === 'bumper' }; offer = null; sfx.door(); g.riding();
      if (ride.key === 'kart') { const k = karts[ride.n], [x, z] = dots[(D - 5 - ride.n * 2) % D], [a, b] = dots[(D - 4 - ride.n * 2) % D], l = Math.hypot(a - x, b - z), s = ride.n % 2 ? 2 : -2; Object.assign(k, { x: x - (b - z) / l * s, z: z + (a - x) / l * s, yaw: Math.atan2(a - x, b - z), v: 0, steer: 0 }); Object.assign(ride, { lap: null, gone: 0, along: null }); hint(t('howKart')); }
      if (ride.key === 'bumper') { hits = 0; Object.assign(dodgems[ride.n], { told: null }); hint(t('howBumper')); }
      if (ride.key === 'coaster' || ride.key === 'wheel') hint(t(ride.key === 'coaster' ? 'howCoaster' : 'howWheel'));
      step(0, {});
    }
    // where one stands afterwards
    function exit() {
      const q = ride; ride = null; shown = '';
      if (q.key === 'wheel') return { x: wx(WHEEL.x), z: wz(WHEEL.y + 62), yaw: 0 };
      if (q.key === 'coaster') return { x: wx(STATION.x + 60), z: wz(STATION.y + 72), yaw: 0 };
      if (q.key === 'slide') { slides[q.n].curve.getPointAt(1, pos); slides[q.n].curve.getTangentAt(1, off); const l = Math.hypot(off.x, off.z); return { x: pos.x + off.x / l * 2.6, z: pos.z + off.z / l * 2.6, yaw: Math.atan2(off.x, off.z) }; }
      if (q.key === 'kart') { Object.assign(karts[q.n], pads[q.n], { v: 0 }); return { x: pads[q.n].x + 3.4, z: pads[q.n].z, yaw: Math.PI / 2 }; }
      return { x: CX + (q.n % 4 - 1.5) * 5, z: CZ + HZ + 2.4, yaw: 0 };
    }

    // ---------- driving ----------
    function driveKart(k, dt, keys) {
      const top = KART.top; if (keys.up) k.v += 13 * dt; else if (keys.down) k.v -= (k.v > 0 ? 26 : 8) * dt; else k.v -= Math.sign(k.v) * Math.min(Math.abs(k.v), 6 * dt);
      k.v = clamp(k.v, -5, top); k.steer += ((keys.left ? 1 : 0) - (keys.right ? 1 : 0) - k.steer) * (1 - Math.exp(-dt * 11));
      k.yaw += k.steer * 2.5 * clamp(k.v / 7, -1, 1) * (1 - .25 * Math.abs(k.v) / top) * dt; k.x += Math.sin(k.yaw) * k.v * dt; k.z += Math.cos(k.yaw) * k.v * dt;
      const crash = (dx, dz, force) => { k.x += dx; k.z += dz; if (force > 4 && !k.touching) sfx.bump(Math.min(1, force / 22)); k.touching = .3; };
      for (const o of [...rivals.map((_, i) => rivalAt(i, clock())), ...karts.filter((q, i) => q !== k && busyWith('kart', i))]) { const dx = k.x - o.x, dz = k.z - o.z, d = Math.hypot(dx, dz); if (d > 0 && d < 2) { crash(dx / d * (2 - d), dz / d * (2 - d), Math.abs(k.v - o.v)); if (Math.sin(k.yaw) * dx + Math.cos(k.yaw) * dz < 0) k.v = Math.min(k.v, Math.max(3, o.v - 2)); } }
      const q = onLap(k.x, k.z), room = KART.half - KART.wide;
      if (Math.abs(q.off) > room) { const by = Math.sign(q.off) * room - q.off, into = Math.abs(Math.sin(k.yaw) * q.nx + Math.cos(k.yaw) * q.nz); crash(q.nx * by, q.nz * by, into * Math.abs(k.v)); k.v *= Math.exp(-dt * (1 + into * 12)); }
      if (k.touching) k.touching = Math.max(0, k.touching - dt);
      // laps count only when the whole way round was driven
      const u = q.i / D, before = ride.along; ride.along = u; if (ride.lap !== null) ride.lap += dt;
      if (before !== null) { const go = way(u - before + .5) - .5; ride.gone += go; if (go > 0 && u < before && before > .5) { if (ride.lap !== null && ride.gone > .9) { MISSIONS.note('kart'); const time = ride.lap; if (!best || time < best) { best = time; g.store.set('kart', time.toFixed(2)); hint(t('lapBest', { time: lapTime(time) })); } else hint(t('lapDone', { time: lapTime(time) })); } ride.lap = 0; ride.gone = 0; sfx.chime(); } }
    }
    // Bumper cars: people steer their own; the rest are run by the rider on the lowest seat, who tells everybody else.
    const drivers = () => [...(ride && ride.key === 'bumper' ? [[me(), ride.n]] : []), ...g.crew().filter(f => f.fun && f.fun[0] === 4).map(f => [f.seat, f.fun[1]])].sort((a, b) => a[0] - b[0]);
    function runBumpers(dt, keys) {
      const who = drivers(), lead = who.length && who[0][0] === me(), mine = ride && ride.key === 'bumper' ? dodgems[ride.n] : null;
      for (const c of dodgems) {
        const own = who.find(w => w[1] === c.i), run = c === mine || (!own && lead); c.doll.visible = !own; c.free = !own;
        if (!who.length) { const h = homeOf(c.i); c.x += (h.x - c.x) * (1 - Math.exp(-dt * 1.5)); c.z += (h.z - c.z) * (1 - Math.exp(-dt * 1.5)); c.yaw += Math.atan2(Math.sin(h.yaw - c.yaw), Math.cos(h.yaw - c.yaw)) * (1 - Math.exp(-dt * 2)); c.vx = c.vz = 0; c.told = null; continue; }
        if (!run) { if (c.told) { const k = 1 - Math.exp(-dt * 12), [x, z, yaw, v] = c.told; c.vx = Math.sin(yaw) * v; c.vz = Math.cos(yaw) * v; c.told[0] += c.vx * dt; c.told[1] += c.vz * dt; c.x += (x - c.x) * k; c.z += (z - c.z) * k; c.yaw += Math.atan2(Math.sin(yaw - c.yaw), Math.cos(yaw - c.yaw)) * k; } continue; }
        c.told = null; let go = 0, turn = 0;
        if (c === mine) { go = keys.up ? 1 : keys.down ? -.7 : 0; turn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0); }
        else {   // somebody else at the wheel: after one car for a while, then after another
          c.mind = (c.mind || 0) - dt; if (c.mind <= 0) { c.mind = 2 + Math.random() * 3; const others = dodgems.filter(o => o !== c); c.prey = Math.random() < .35 ? dodgems[who[Math.floor(Math.random() * who.length)][1]] : others[Math.floor(Math.random() * others.length)]; }
          const a = Math.atan2(c.prey.x - c.x, c.prey.z - c.z) - c.yaw; turn = clamp(Math.atan2(Math.sin(a), Math.cos(a)) * 2, -1, 1); go = .75;
          if (c.stuck > .7) { go = -.8; if ((c.stuck -= dt) < .75) c.stuck = 0; } else if (Math.hypot(c.vx, c.vz) < .8) c.stuck = (c.stuck || 0) + dt * .6; else c.stuck = 0;
          if (c.stuck > .7 && c.stuck < .75) c.stuck = 1.6;
        }
        c.yaw += turn * 2.7 * dt; const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), drag = Math.exp(-dt * 1.5), along = c.vx * fx + c.vz * fz, slide = Math.exp(-dt * 2.5);
        const sx = c.vx - along * fx, sz = c.vz - along * fz, v = along * drag + go * 13 * dt; c.vx = fx * v + sx * slide; c.vz = fz * v + sz * slide; c.x += c.vx * dt; c.z += c.vz * dt;
        for (const [p, s, mid, half] of [['x', 'vx', CX, HX], ['z', 'vz', CZ, HZ]]) { const d = c[p] - mid, room = half - ROUND; if (Math.abs(d) > room) { c[p] = mid + Math.sign(d) * room; if (c[s] * d > 0) { if (c === mine && Math.abs(c[s]) > 3) sfx.bump(Math.min(1, Math.abs(c[s]) / 14)); c[s] *= -.6; } } }
      }
      if (!who.length) return;
      for (const a of dodgems) for (const b of dodgems) if (a.i < b.i) {
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01; if (d >= ROUND * 2) continue;
        const nx = dx / d, nz = dz / d, into = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, ra = a === mine || (a.free && lead), rb = b === mine || (b.free && lead), over = ROUND * 2 - d;
        if (ra) { a.x -= nx * over * (rb ? .5 : 1); a.z -= nz * over * (rb ? .5 : 1); } if (rb) { b.x += nx * over * (ra ? .5 : 1); b.z += nz * over * (ra ? .5 : 1); }
        if (into <= 0) continue; const j = into * .95 + .8; if (ra) { a.vx -= nx * j; a.vz -= nz * j; } if (rb) { b.vx += nx * j; b.vz += nz * j; }
        if ((a === mine || b === mine) && into > 1.5) { sfx.bump(Math.min(1, into / 12)); hits++; MISSIONS.note('bump'); }
      }
      if (mine) mine.v = Math.hypot(mine.vx, mine.vz) * Math.sign(mine.vx * Math.sin(mine.yaw) + mine.vz * Math.cos(mine.yaw) || 1);
      if (lead && (sendIn -= dt) <= 0) { sendIn = 1 / 12; g.send({ t: 'fun', cars: dodgems.map(c => c.free ? [c.x, c.z, c.yaw, Math.hypot(c.vx, c.vz) * Math.sign(c.vx * Math.sin(c.yaw) + c.vz * Math.cos(c.yaw) || 1)].map(v => +v.toFixed(2)) : 0) }); }
    }
    // the cars as the one who runs them tells
    function follow(from, cars) {
      const who = drivers(); if (!Array.isArray(cars) || cars.length !== dodgems.length || (who.length && who[0][0] < from)) return;
      cars.forEach((q, i) => { if (Array.isArray(q) && q.length === 4 && q.every(Number.isFinite) && Math.abs(q[0] - CX) <= HX && Math.abs(q[1] - CZ) <= HZ && Math.abs(q[3]) < 40 && !(ride && ride.key === 'bumper' && ride.n === i)) dodgems[i].told = q; });
    }

    // moves whoever rides on this device; `held` while the map is open
    let keysNow = {};
    function step(dt, keys, held) {
      const o = g.ethan; ride.time += dt; keysNow = held ? {} : keys;
      if (ride.key === 'slide') { ride.u += dt * (5 + 9 * Math.min(1, ride.u * 3)) / slides[ride.n].long; if (ride.u >= 1) { sfx.splash(1); MISSIONS.note('slide', ride.n); return 'done'; } }
      if (ride.key === 'kart' && !held && dt) driveKart(karts[ride.n], dt, keys);
      put(o.mesh, me(), word()); const p = o.mesh.position; Object.assign(o, { x: p.x, y: p.y, z: p.z }); o.mesh.visible = true;
      if (ride.key === 'coaster') { const q = coaster.state(ride.n, clock()); coaster.pose(ride.n, 0, clock(), pos, quat); if (!q.waiting) ride.went = true; if (q.waiting && ride.went) { ride.went = false; hint(t('again')); MISSIONS.note('coaster'); } o.yaw = Math.atan2(off.set(0, 0, 1).applyQuaternion(quat).x, off.z); if (!q.waiting && (ride.click = (ride.click || 0) - dt) <= 0) { ride.click = q.v < 8 ? .28 : .16; sfx.chuff(q.v < 8 ? .35 : .5 + q.v / 40); } }
      else if (ride.key === 'wheel') { o.yaw = Math.PI / 2; if (!ride.round && mayLeave()) { ride.round = true; MISSIONS.note('wheel'); } } else if (ride.key === 'slide') o.yaw = o.mesh.rotation.y; else o.yaw = (ride.key === 'kart' ? karts : dodgems)[ride.n].yaw;
      return '';
    }
    const eye = new THREE.Vector3(), look = new THREE.Vector3(), want = new THREE.Vector3(), aimAt = new THREE.Vector3(); let last = '';
    function camera(cam, dt, swing, tilt) {
      const o = g.ethan, key = ride.key, fresh = last !== key + ride.n; last = key + ride.n;
      if (key === 'coaster') {   // just behind the seat, and turning with it
        coaster.pose(ride.n, me(), clock(), pos, quat); spin.setFromEuler(eul.set(0, swing, 0)); want.set(0, 3.3 + tilt * 3, -3.7).applyQuaternion(spin).applyQuaternion(quat).add(pos); aimAt.set(0, 1.4, 7).applyQuaternion(spin).applyQuaternion(quat).add(pos);
        cam.position.copy(want); cam.up.set(0, 1, 0).applyQuaternion(quat); cam.lookAt(aimAt); cam.up.set(0, 1, 0); return cam;
      }
      const [back, high, ahead] = { wheel: [9, 2.5, 6], slide: [6, 4, 4], kart: [6.4, 3.6, 5], bumper: [7, 5, 3] }[key], a = o.yaw + swing, fx = Math.sin(a), fz = Math.cos(a);
      want.set(o.x - fx * back, Math.max(1.2, o.y + high + tilt * 6), o.z - fz * back); aimAt.set(o.x + fx * ahead, o.y + 1.2, o.z + fz * ahead);
      const k = fresh ? 1 : 1 - Math.exp(-dt * (key === 'wheel' ? 20 : 7)); eye.lerp(want, k); look.lerp(aimAt, fresh ? 1 : 1 - Math.exp(-dt * 10)); cam.position.copy(eye); cam.lookAt(look); return cam;
    }

    let drawnFar = false;
    function update(dt, seen) {
      const now = clock(), close = seen && Math.abs(seen.x - wx(-6000)) < 420 && Math.abs(seen.z - wz(1500)) < 420;
      if (!ride) last = '';
      runBumpers(dt, keysNow);
      karts.forEach((k, i) => { const f = g.crew().find(q => q.fun && q.fun[0] === 3 && q.fun[1] === i); if (f) { const [, , x, z, yaw, v] = f.fun, e = 1 - Math.exp(-dt * 12), far = Math.hypot(x - k.x, z - k.z) > 20; f.fun[2] += Math.sin(yaw) * v * dt; f.fun[3] += Math.cos(yaw) * v * dt; k.x += (x - k.x) * (far ? 1 : e); k.z += (z - k.z) * (far ? 1 : e); k.yaw += Math.atan2(Math.sin(yaw - k.yaw), Math.cos(yaw - k.yaw)) * (far ? 1 : e); k.v = v; k.out = true; } else if (!(ride && ride.key === 'kart' && ride.n === i)) { if (k.out) Object.assign(k, pads[i], { v: 0 }); k.out = false; } });
      for (const f of g.crew()) if (f.fun && f.fun[0] === 4) { const c = dodgems[f.fun[1]]; if (!c.told || c.said !== f.fun) { c.told = f.fun.slice(2); c.said = f.fun; } } else if (f.fun && f.fun[0] === 2) f.fun[2] = Math.min(1, f.fun[2] + dt * 13 / slides[f.fun[1]].long);
      if (!close && drawnFar && (Math.floor(now * 4) === drawnFar)) return; drawnFar = Math.floor(now * 4) || 1;
      wheel.rotation.z = wheelAt(now).turned / WHEEL.cabins * TAU; cabins.forEach((c, i) => cabinAt(i, now, c.position));
      coaster.draw(now);
      rivals.forEach((o, i) => { const q = rivalAt(i, now); o.position.set(q.x, 0, q.z); o.rotation.y = q.yaw; });
      for (const k of karts) { k.mesh.position.set(k.x, 0, k.z); k.mesh.rotation.y = k.yaw; }
      for (const c of dodgems) { c.mesh.position.set(c.x, .2, c.z); c.mesh.rotation.y = c.yaw; }
    }

    return {
      get riding() { return ride; }, get offer() { return offer; }, text, notice, step, exit, board: board1, mayLeave, camera, update, keepOut, follow, word, sound, place: (m, seat, f) => put(m, seat, f), beside1(m) { if (!ride || (ride.key !== 'wheel' && ride.key !== 'coaster')) return false; put(m, (me() + 1) % 4, word()); return true; }, coaster, karts, dodgems, wheelAt, find, onLap, dots, beside,
    };
  }

  const places = [[WHEEL.x, WHEEL.y, '🎡'], [STATION.x, 560, '🎢'], [DODGEMS.x, DODGEMS.y, '💥'], [-6500, 1880, '🏎'], [-5020, 2150, '🛝'], [-6000, RUNWAY.y, '✈']];
  const planeHome = () => ({ x: MAP.wx(PAD.x), z: MAP.wz(PAD.y), yaw: -Math.PI / 2, color: 0xe0218a });
  return { paint, mask, make, SHEET, places, planeHome, WHEEL, STATION, DODGEMS, TOWER, POOL, COAST, BRIDGE };
})();
