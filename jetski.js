// Jet skis: they lie at a jetty on the south beach, go wherever there is open water, and race through floating arches on
// one of several routes. Positions are "rug pixels" (10 px = 1 world unit).
const JETSKI = (() => {
  const JETTY = { x: -1000, y0: 2570, y1: 2860, half: 32 }, YARD = { x0: -1350, y0: 2540, x1: -650, y1: 3060 }, SKIS = 7, GATE = 9, WIDE = 70, MISS = 3;   // seconds for an arch that was missed
  const ROUTES = [
    { key: 'bay', icon: '🏖', gates: [[-1000,3200],[-250,2850],[350,2900],[780,3350],[850,4000],[950,4700],[250,4850],[-450,4300],[-1100,3950],[-1850,4300],[-2550,3800],[-2250,3200],[-1650,3050]] },
    { key: 'west', icon: '🌅', gates: [[-1000,3200],[-2000,3150],[-2950,2850],[-3550,2300],[-3750,1500],[-3780,600],[-3650,-350],[-3250,-1250],[-2750,-1750],[-2680,-2350],[-2700,-3050],[-2280,-3740],[-1450,-3900],[-1250,-4300],[-2000,-4400],[-2900,-3800],[-3500,-2700],[-3950,-1000],[-4080,200],[-4080,1500],[-3950,2500],[-3450,3350],[-2600,3950],[-1500,4100],[-700,3750]] },
    { key: 'fire', icon: '🌋', gates: [[5150,3650],[5400,4800],[5650,5800],[6350,6750],[7450,7050],[8700,6950],[9650,6300],[10050,5200],[10150,4100],[10700,3350],[11350,3700],[11300,4900],[10850,6050],[10000,6950],[8800,7350],[7300,7400],[5850,7050],[4950,6150],[4500,5000],[4350,4000]] },
    { key: 'island', icon: '🏝', gates: [[-1000,3200],[-2000,3150],[-3000,2850],[-3600,2100],[-3780,900],[-3680,-400],[-3100,-1550],[-2680,-2250],[-2700,-3080],[-2200,-3780],[-900,-3900],[50,-3850],[950,-4150],[1250,-4700],[2200,-4850],[3400,-4900],[4600,-5100],[5700,-5400],[7000,-5450],[8200,-5250],[8950,-4400],[9300,-3650],[10350,-3000],[11400,-2250],[11850,-1000],[11980,150],[11800,1300],[11250,2450],[10500,3150],[10150,4200],[10050,5300],[9600,6350],[8700,6950],[7400,7050],[6200,6650],[5550,5700],[5350,4600],[5050,3700],[4350,3550],[3950,3950],[3700,4600],[2500,4750],[1250,4650],[850,3900],[100,3200]] },
  ];
  CITY.piers.push([JETTY.x - JETTY.half, JETTY.y0, JETTY.half * 2, JETTY.y1 - JETTY.y0]);
  CITY.roads.push({ quiet: 1, w: 70, p: [[-1000,2420],[-1000,2490],[-1000,2560]] });
  const wx = px => MAP.wx(px), wz = py => MAP.wz(py), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const COLORS = [[0xe0362c, 'Marlin'], [0x2f7fd6, 'Dolphin'], [0xf2cc1c, 'Stingray'], [0x35b85a, 'Turtle'], [0xe0218a, 'Coral'], [0x23232b, 'Orca'], [0xf08a24, 'Piranha']];
  // three on either side of the jetty and one at its end, all pointing out to sea
  const homes = () => COLORS.map(([color, name], i) => ({ color, name, x: wx(i < 6 ? JETTY.x + (i % 2 ? 1 : -1) * 48 : JETTY.x), z: wz(i < 6 ? 2700 + (i >> 1) * 62 : JETTY.y1 + 28), yaw: 0 }));

  const mats = new Map(), mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
  function ski(color) {
    const g = new THREE.Group(), put = (geo, c, x, y, z, tilt = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.rotation.x = tilt; m.castShadow = true; g.add(m); return m; };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    // the hull runs to a point at the front and is partly under water
    const plan = (w, l, nose) => { const s = new THREE.Shape(); s.moveTo(-w, -l); s.lineTo(w, -l); s.lineTo(w, nose); s.quadraticCurveTo(w * .8, l * .8, 0, l); s.quadraticCurveTo(-w * .8, l * .8, -w, nose); return s; };
    const slab = (w, l, nose, h, c, y) => { const geo = new THREE.ExtrudeGeometry(plan(w, l, nose), { depth: h, bevelEnabled: false }); geo.rotateX(Math.PI / 2); return put(geo, c, 0, y, 0); };
    slab(1.05, 3, .9, 1.1, 0xf4f2ea, .55); slab(1.15, 3.1, 1, .28, color, .72); slab(.62, 2.5, .9, .5, color, 1.15);
    put(box(.8, .45, 2.4), 0x23232b, 0, 1.35, -1); put(box(.7, .35, .9), 0x35353f, 0, 1.62, -1.75);
    put(box(.9, .75, 1.1), color, 0, 1.4, .95, .5); put(box(.75, .5, .08), 0x9fd4ee, 0, 2.15, .95, -.5);
    put(new THREE.CylinderGeometry(.08, .08, 1.7, 8), 0x23232b, 0, 2.02, .55).rotation.z = Math.PI / 2; put(box(.16, .8, .16), 0x23232b, 0, 1.75, .65, -.3);
    for (const x of [-.85, .85]) put(box(.35, .06, 2.6), 0x55586a, x, .74, -.9);
    g.userData = { wheels: [], front: [], seats: { rider: [0, .4, -.75], pillion: [0, .4, -1.7], pet: [0, 1.82, -1.9], front: [0, 1.95, 1.1], rack: [0, 1.82, -1.9] } };
    return g;
  }
  function scenery(scene, solids) {
    const add = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.castShadow = true; scene.add(m); return m; };
    for (const y of [2640, 2750, 2850]) for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.22, .26, 1.5, 8), 0x6b4d38, wx(JETTY.x + s * 30), .4, wz(y));
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const k = c.getContext('2d'); k.fillStyle = '#1f8fb8'; k.fillRect(0, 0, 512, 128); k.fillStyle = '#fff'; k.font = '900 italic 78px system-ui, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('JET SKI', 256, 68);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const face = new THREE.MeshLambertMaterial({ map }), side = mat(0x1f8fb8);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(8, 2, .2), [side, side, side, side, face, face]); sign.position.set(wx(JETTY.x), 6.2, wz(2575)); sign.castShadow = true; scene.add(sign);
    for (const s of [-1, 1]) { const x = wx(JETTY.x) + s * 4.2, z = wz(2575); add(new THREE.CylinderGeometry(.18, .18, 7.2, 8), 0xf4f2ea, x, 3.6, z); solids.push({ x, z, r: .3 }); }
    // parasols and towels on the beach
    for (const [x, y, a, b] of [[-1190,2640,0xe0362c,0xffcf33], [-1290,2668,0x2f7fd6,0xf4f2ea], [-820,2540,0x35b85a,0xffcf33], [-710,2515,0xe0218a,0x9fd4ee]]) {
      add(new THREE.CylinderGeometry(.07, .07, 3.4, 6), 0xf4f2ea, wx(x), 1.7, wz(y)); add(new THREE.ConeGeometry(2, .9, 10), a, wx(x), 3.5, wz(y)); add(new THREE.BoxGeometry(1.2, .06, 2.6), b, wx(x) + 1.6, .05, wz(y)); solids.push({ x: wx(x), z: wz(y), r: .2 });
    }
  }

  function make(g) {
    const { scene, t, hint, sfx, name } = g, BOT = 10, COUNT = 4, TOP = 30, LEVELS = [25, 29.5, 33.5];
    const NONE = { id: 0, phase: 'idle', route: 0, laps: 1, who: [], times: [], gone: [] };
    scenery(scene, g.solids);
    const skis = homes().map(({ color, name, ...home }) => {
      const mesh = ski(color); mesh.scale.setScalar(g.CAR); scene.add(mesh);
      return { jet: true, info: { speed: TOP, name, bike: true }, mesh, home, ...home, y: 0, v: 0, steer: 0, boost: 0 };
    });
    // every route as a closed line through its arches
    const tracks = ROUTES.map(r => {
      const pts = r.gates.map(([x, y]) => new THREE.Vector3(wx(x), 0, wz(y)));
      const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); curve.arcLengthDivisions = 1200;
      const n = pts.length, gates = pts.map((p, i) => { const d = curve.getTangent(i / n), l = Math.hypot(d.x, d.z), q = pts[(i + n - 1) % n]; return { p, nx: d.x / l, nz: d.z / l, gap: Math.hypot(p.x - q.x, p.z - q.z) }; });
      return { curve, gates, n, long: curve.getLength() };
    });
    const now = () => performance.now(), live = () => st.phase === 'on';
    let st = NONE, own = false, go = 0, repeat = 0, passed = 0, side = -1, missed = 0, far = {}, cars = [], level = 1, chosen = 1, rivals = 2, route = 0, said = '', called = 0, toldAt = 0, cpuAt = 0, shown = false, firstIn = 0, tidyAt = 0, flash = 0, green = 0;
    const me = () => st.who.indexOf(g.me()), playing = () => live() && me() >= 0 && !st.gone.includes(me()) && !st.times[me()], track = () => tracks[st.route];
    const skiOf = key => skis[key - BOT], nameOf = key => key >= BOT ? '🤖 ' + skiOf(key).info.name : key === g.me() ? t('you') : name(g.crew[key]);
    const atYard = o => !!o && Math.abs(o.y || 0) < 9 && o.x > wx(YARD.x0) && o.x < wx(YARD.x1) && o.z > wz(YARD.y0) && o.z < wz(YARD.y1);
    const tell = () => { if (g.online()) g.send({ t: 'jet', s: 'now', ...st, left: +((go - now()) / 1000).toFixed(3) }); repeat = now() + 500; };
    const put = next => { change({ ...st, ...next }); tell(); };

    // ---------- the arches ----------
    const paintOf = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
    const gold = paintOf(0xffc21f, 1), next2 = paintOf(0xffffff, .75), pale = paintOf(0x8fd3ff, .35), hit = paintOf(0x5be36f, 1);
    const shape = new THREE.TorusGeometry(GATE, .6, 10, 32, Math.PI), foot = new THREE.CylinderGeometry(1.1, 1.3, 1.6, 12);
    const rings = Array.from({ length: Math.max(...ROUTES.map(r => r.gates.length)) }, () => { const m = new THREE.Mesh(shape, pale); for (const s of [-1, 1]) { const b = new THREE.Mesh(foot, mat(0xf0602c)); b.position.set(s * GATE, .3, 0); m.add(b); } m.visible = false; scene.add(m); return m; });
    // ---------- ramps ----------
    // Floating ones, on the line of every route where it runs straight enough to land on. In a race only those of its route are
    // out; otherwise all that are not too close together, wherever one likes to ride.
    const LONG = 13, HIGH = 3.4, HALF = 3.6, FALL = 13, wedge = (() => {
      const shape = new THREE.Shape(); shape.moveTo(0, -.6); shape.lineTo(LONG, -.6); shape.lineTo(LONG, HIGH); shape.lineTo(0, 0); shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: HALF * 2, bevelEnabled: false }); geo.translate(0, 0, -HALF); geo.rotateY(-Math.PI / 2); return geo;
    })();
    const deck = (() => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 256; const k = c.getContext('2d'); k.fillStyle = '#f0602c'; k.fillRect(0, 0, 128, 256); k.fillStyle = '#fff'; k.fillRect(0, 0, 8, 256); k.fillRect(120, 0, 8, 256);
      k.lineWidth = 16; k.strokeStyle = '#fff'; for (const y of [60, 140, 220]) { k.beginPath(); k.moveTo(28, y); k.lineTo(64, y - 36); k.lineTo(100, y); k.stroke(); }
      const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({ map });
    })();
    const all = [], wrap = u => ((u % 1) + 1) % 1;
    tracks.forEach((tr, route) => {
      const at = tr.gates.map((_, k) => { let best = 0, least = Infinity; for (let i = 0; i < 1200; i++) { const d = tr.curve.getPointAt(i / 1200).distanceToSquared(tr.gates[k].p); if (d < least) { least = d; best = i / 1200; } } return best; });
      const dir = u => { const d = tr.curve.getTangentAt(wrap(u)); return Math.atan2(d.x, d.z); }, off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
      tr.ramps = [];
      for (let k = 1; k < tr.n - 1; k++) {
        const a = at[k], gap = wrap(at[k + 1] - a);
        for (const f of [.5, .4, .3, .6]) {
          const u = wrap(a + gap * f), p = tr.curve.getPointAt(u), yaw = dir(u), last = tr.ramps[tr.ramps.length - 1];
          if (gap * tr.long * f < 20 || (last && wrap(u - last.u) * tr.long < 110)) continue;
          if ([-14, 14, 28, 42].some(d => off(dir(u + d / tr.long), yaw) > .5)) continue;
          // open water behind it, and all the way to where the longest jump comes down
          let clear = true; for (let d = -20; d <= 75; d += 5) for (const l of [-9, 0, 9]) if (!g.wet(p.x + Math.sin(yaw) * d + Math.cos(yaw) * l, p.z + Math.cos(yaw) * d - Math.sin(yaw) * l)) clear = false;
          if (!clear) continue;
          const ramp = { route, u, x: p.x, z: p.z, yaw, sin: Math.sin(yaw), cos: Math.cos(yaw) };
          ramp.free = !all.some(o => o.free && Math.hypot(o.x - p.x, o.z - p.z) < 70);
          const m = ramp.mesh = new THREE.Group(), body = new THREE.Mesh(wedge, mat(0xf4f2ea)), top = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, Math.hypot(LONG, HIGH)), deck);
          top.rotation.x = -Math.PI / 2 - Math.atan2(HIGH, LONG); top.rotation.z = Math.PI; top.position.set(0, HIGH / 2 + .04, LONG / 2); body.castShadow = true; m.add(body, top);
          m.position.set(p.x, 0, p.z); m.rotation.y = yaw; m.visible = false; scene.add(m); tr.ramps.push(ramp); all.push(ramp);
          break;
        }
      }
    });
    let out = [];
    function showRamps() { const on = live(); out = all.filter(o => o.mesh.visible = on ? o.route === st.route : o.free); }
    // how high the ramp is here, 0 where there is none; `slack` keeps the hull off its sides
    function rampAt(x, z, slack = 0) {
      for (const o of out) {
        const dx = x - o.x, dz = z - o.z; if (Math.abs(dx) > 20 || Math.abs(dz) > 20) continue;
        const along = dx * o.sin + dz * o.cos, side = dx * o.cos - dz * o.sin;
        if (along > 0 && along < LONG && Math.abs(side) < HALF + slack) return along / LONG * HIGH;
      }
      return 0;
    }
    // up a ramp, off its end and down on to the water again; true on the frame it lands
    function lift(q, dt) {
      const h = rampAt(q.x, q.z), was = q.y;
      if (!q.aloft && h > 0) { q.y = h; q.rise = Math.max(0, q.v) * HIGH / LONG; return false; }
      if (!q.aloft && was > .3) { q.aloft = true; q.vy = q.rise || 0; q.fromX = q.x; q.fromZ = q.z; q.flying = 0; }
      if (!q.aloft) { q.y = 0; return false; }
      q.vy -= FALL * dt; q.y = was + q.vy * dt; q.flying += dt;
      if (q.y > h) return false;
      q.y = h; q.aloft = false; q.vy = 0;
      if (h > 0) return false;
      if (g.near(q.x, q.z)) splash(q.x, q.z, 16, 7, .6);
      return true;
    }

    function showRings() {
      const on = live(), tr = track(), k = passed % tr.n, mine = playing();
      rings.forEach((m, i) => {
        m.visible = on && i < tr.n; if (!m.visible) return;
        const q = tr.gates[i]; m.position.copy(q.p); m.rotation.y = Math.atan2(q.nx, q.nz);
        const last = passed >= st.laps * tr.n, just = now() < green && i === (k + tr.n - 1) % tr.n;
        m.material = !mine ? pale : just ? hit : i === k ? gold : i === (k + 1) % tr.n && !last ? next2 : pale;
        m.position.y = .12 * Math.sin(now() / 700 + i);
      });
    }

    // ---------- where things are ----------
    const spot = new THREE.Vector3(), way = new THREE.Vector3(), later = new THREE.Vector3();
    // u goes up by one with every lap, evenly along the way; the second number is counted in arches
    const ringsAt = u => { const f = Math.floor(u); return (f + track().curve.getUtoTmapping(u - f)) * track().n; };
    function onLine(q, u, off, dt) {
      const { curve } = track(); curve.getPointAt(wrap(u), spot); curve.getTangentAt(wrap(u), way); curve.getTangentAt(wrap(u + 14 / track().long), later);
      const yaw = Math.atan2(way.x, way.z), turn = Math.atan2(later.x, later.z) - yaw, bend = Math.atan2(Math.sin(turn), Math.cos(turn)), l = Math.hypot(way.x, way.z);
      Object.assign(q, { x: spot.x + way.z / l * off, z: spot.z - way.x / l * off, yaw });
      if (dt) lift(q, dt); else Object.assign(q, { y: 0, aloft: false, vy: 0 });
      q.steer += (clamp(bend * 2, -1, 1) - q.steer) * (dt ? 1 - Math.exp(-dt * 4) : 1); show(q);
    }
    // rides the swell, nose up when fast, and leans into the bends
    function show(q) {
      const fast = clamp(q.v / TOP, -.3, 1.2), s = now() / 1000;
      const y = q.y || 0, calm = y > .3 ? 0 : 1;
      const nose = q.aloft ? clamp(-(q.vy || 0) * .045, -.32, .3) : y > 0 && !calm ? -Math.atan2(HIGH, LONG) : -.09 * fast;
      q.pitch = (q.pitch || 0) + (nose - (q.pitch || 0)) * .25;
      q.mesh.position.set(q.x, y + .1 + calm * .1 * Math.sin(s * 1.9 + q.x * .3) + calm * .08 * Math.abs(Math.sin(s * 9 + q.z * .2)) * Math.max(0, fast), q.z);
      q.mesh.rotation.set(q.pitch + calm * .03 * Math.sin(s * 1.6 + q.z * .3), q.yaw, -q.steer * .42 * Math.abs(fast) + .03 * Math.sin(s * 1.3 + q.x), 'YXZ');
    }
    const settle = q => { Object.assign(q, { y: 0, v: 0, steer: 0, boost: 0, aloft: false, vy: 0 }); show(q); };
    const sendHome = q => { Object.assign(q, q.home); settle(q); };
    const gridAt = n => ({ u: -(10 + Math.floor(n / 3) * 7) / track().long, off: [0, 4.5, -4.5][n % 3] });

    function change(next, left) {
      const was = st, fresh = next.id !== was.id; st = next;
      if (left !== undefined) go = fresh ? now() + left * 1000 : now() < go ? Math.min(go, now() + left * 1000) : go;
      if (fresh && live()) begin();
      if (me() >= 0 && !st.gone.includes(me())) {
        if (shown) result();
        else if (st.phase === 'done' && was.phase === 'on') { result(); shown = true; sfx.fanfare(); }
      }
      if (st.phase === 'done' && was.phase !== 'done') drop();
    }
    function begin() {
      drop(); far = {}; said = ''; shown = false; firstIn = 0; passed = 0; missed = 0; side = -1;
      st.who.forEach((key, n) => {
        const { u, off } = gridAt(n);
        if (key >= BOT) { const q = skiOf(key); q.rival = true; q.v = 0; q.steer = 0; cars.push({ key, q, u, off, lane: [0, 4, -4][cars.length % 3], v: 0, trim: 1 - cars.length * .025, rider: g.rider(cars.length) }); onLine(q, u, off, 0); }
        else if (key === g.me() && !st.gone.includes(n) && !st.times[n]) { const q = g.player(); if (!afloat(q)) return; q.v = 0; q.steer = 0; q.boost = 0; onLine(q, u, off, 0); g.ready(); hint(t('jetReady')); }
      });
      if (playing() && !afloat(g.player())) quit();
    }
    const afloat = q => !!q && !!q.jet;
    function drop() { for (const c of cars) { c.q.rival = false; c.rider.visible = false; if (!g.inUse(c.q)) sendHome(c.q); } cars = []; }
    function open(which, laps, count, lv, from) {
      if (live()) return;
      const who = g.yard(); if (!who.includes(from)) return;
      who.push(...skis.map((q, n) => n).filter(n => !g.inUse(skis[n])).sort(() => Math.random() - .5).slice(0, count).map(n => n + BOT));
      if (who.length < 2) return;
      own = true; level = lv; change({ id: 1 + Math.floor(Math.random() * 1e9), phase: 'on', route: which, laps, who, times: who.map(() => 0), gone: [] }, COUNT); tell();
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
      if (live() && firstIn && now() - firstIn > 90000) end();
      if (!live() || now() < go) return;
      for (const c of cars) if (!st.times[st.who.indexOf(c.key)] && c.u >= st.laps) finished(c.key, (now() - go) / 1000);
    }
    function sail(c, dt) {   // the computer's riders keep to the line, each at a pace of their own, and slow down for the bends
      const want = LEVELS[level] * c.trim * (1 + .06 * Math.sin(now() / 2600 + c.key * 2)) * (1 - .22 * Math.min(1, Math.abs(c.q.steer))); c.v += clamp(want - c.v, -16 * dt, 13 * dt);
      // every other rider takes the ramps, the rest go round them
      const ramp = track().ramps.find(o => { const d = (wrap(o.u - c.u + .5) - .5) * track().long; return d < 70 && d > -LONG - 6; });
      const lane = !ramp ? c.lane : c.key % 2 ? 0 : 8.5; c.off += clamp(lane - c.off, -7 * dt, 7 * dt); c.u += c.v * dt / track().long;
    }

    const whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, lapsOk = v => v === 1 || v === 3;
    function hear(m, from) {
      if (m.s === 'ask') { if (g.leads() && whole(m.route, 0, ROUTES.length - 1) && lapsOk(m.laps) && whole(m.cpu, 0, 3) && whole(m.level, 0, 2)) open(m.route, m.laps, m.cpu, m.level, from); return; }
      if (m.s === 'now') {
        const n = Array.isArray(m.who) ? m.who.length : 0;
        if (from !== 0 || !whole(m.id, 1, 1e9) || !['on', 'done'].includes(m.phase) || !whole(m.route, 0, ROUTES.length - 1) || !lapsOk(m.laps) || !Number.isFinite(m.left) || n < 2 || n > SKIS || !m.who.every(k => whole(k, 0, 3) || whole(k, BOT, BOT + SKIS - 1))) return;
        if (!Array.isArray(m.times) || m.times.length !== n || !m.times.every(v => Number.isFinite(v) && v >= 0 && v < 1e4) || !Array.isArray(m.gone) || !m.gone.every(i => whole(i, 0, n - 1)) || (m.phase === 'done' && m.id !== st.id)) return;
        own = false; const mine = me(), same = m.id === st.id && mine >= 0, times = [...m.times], gone = [...m.gone];
        if (same && st.times[mine] && !times[mine]) times[mine] = st.times[mine];   // not yet arrived there
        if (same && st.gone.includes(mine) && !gone.includes(mine)) gone.push(mine);
        return change({ id: m.id, phase: m.phase, route: m.route, laps: m.laps, who: m.who, times, gone }, m.left);
      }
      if (m.id !== st.id || !live()) return;
      if (m.s === 'p' && Number.isFinite(m.v)) { far[from] = m.v; return; }
      if (m.s === 'cpu') { if (from === 0 && Array.isArray(m.all) && m.all.length <= 3) for (const d of m.all) if (Array.isArray(d) && d.length === 4 && d.every(v => Number.isFinite(v) && Math.abs(v) < 500)) { const c = cars.find(o => o.key === d[0]); if (c) { c.told = d[1]; c.v = d[2]; c.lane = d[3]; } } return; }
      if (!own) return;
      if (m.s === 'quit') leaves(from);
      if (m.s === 'end' && Number.isFinite(m.time) && m.time > 5) finished(from, m.time);
    }
    function quit() {
      if (!playing()) return;
      const i = me();
      if (own) { leaves(g.me()); if (live() && !st.who.some((k, n) => k < BOT && k !== g.me() && !st.gone.includes(n))) end(); }
      else { g.send({ t: 'jet', s: 'quit', id: st.id }); st = { ...st, gone: [...st.gone, i] }; }
      showAll();
    }
    function lost(seat) { if (!live()) return; if (own) leaves(seat); else if (seat === 0) stop(); }
    function stop() { drop(); st = NONE; }

    // ---------- this player's own jet ski ----------
    const measure = (q, gate) => { const dx = q.x - gate.p.x, dz = q.z - gate.p.z, d = dx * gate.nx + dz * gate.nz; return { d, off: Math.hypot(dx - d * gate.nx, dz - d * gate.nz), far: Math.hypot(dx, dz) }; };
    function total() { const tr = track(), k = passed % tr.n; return passed - 1 + 1 - clamp(measure(g.player(), tr.gates[k]).far / tr.gates[k].gap, 0, .99); }
    function mine(dt) {
      const q = g.player(), tr = track(), gate = tr.gates[passed % tr.n], { d, off } = measure(q, gate);
      if (q.boost > 0) q.boost -= dt;
      if (d < 0) side = -1;
      else if (side < 0 && off < WIDE) {
        side = 1; passed++;
        if (off < GATE) { q.boost = 1.4; green = now() + 700; sfx.beep(passed > st.laps * tr.n); }
        else if (passed > 1) { missed++; flash = now() + 1100; sfx.bump(.3); }
        side = measure(q, tr.gates[passed % tr.n]).d < 0 ? -1 : 1;
        if (passed > st.laps * tr.n) {
          const time = (now() - go) / 1000 + missed * MISS; q.boost = 0;
          if (own) finished(g.me(), time); else { st = { ...st, times: st.times.map((v, n) => n === me() ? time : v) }; }
          const won = result(); shown = true; if (won) sfx.fanfare(); else sfx.chime();
          if (won && st.who.length > 1) { MISSIONS.note('jet'); if (st.who.some(k => k < BOT && k !== g.me())) MISSIONS.note('versus'); }
        }
      } else side = 1;
    }
    // back on to the route before the next arch
    function rescue(q) {
      if (!playing()) return sendHome(q);
      if (now() < go) return;
      const tr = track(), k = passed % tr.n, u = tr.curve.getUtoTmapping ? near(k) : 0; q.steer = 0; q.boost = 0; onLine(q, u - 25 / tr.long, 0, 0); q.v = 0; side = -1;
    }
    function near(k) { const tr = track(); let best = 0, least = Infinity; for (let i = 0; i < 400; i++) { tr.curve.getPointAt(i / 400, spot); const d = spot.distanceTo(tr.gates[k].p); if (d < least) { least = d; best = i / 400; } } return best; }

    // ---------- on the screen ----------
    const clock = s => Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0');
    const how = key => key >= BOT ? ringsAt((cars.find(c => c.key === key) || { u: 0 }).u) : key === g.me() ? (playing() ? total() : 0) : far[key] ?? -1;
    const ranking = () => st.who.map((key, i) => ({ key, i, time: st.times[i], gone: st.gone.includes(i), far: live() ? how(key) : 0 })).sort((a, b) => a.gone - b.gone || (a.time || 1e9) - (b.time || 1e9) || b.far - a.far);
    function result() {
      const list = ranking(), won = list[0].key === g.me();
      g.result(t(won ? 'youWin' : 'theyWin', { name: nameOf(list[0].key) }), list.map((o, n) => `${['🥇', '🥈', '🥉'][n] || n + 1 + '.'} ${nameOf(o.key)}  ${o.gone ? t('leftRace') : o.time ? clock(o.time) : t(live() ? 'stillRacing' : 'motoOut')}`).join('\n') + (missed ? '\n' + t('jetMissed', { n: missed, s: missed * MISS }) : ''), !shown);
      return won;
    }
    const routeName = i => ROUTES[i].icon + ' ' + t('jet_' + ROUTES[i].key);
    function showAll() {
      const on = playing(), p = g.player(), wait = (go - now()) / 1000;
      g.hide('jetHud', !on); g.hide('jetArrow', !on || wait > 0);
      if (on) {
        const n = track().n, gate = track().gates[passed % n], a = Math.atan2(gate.p.x - p.x, gate.p.z - p.z) - p.yaw, turn = Math.atan2(Math.sin(a), Math.cos(a));
        g.write('jetLap', t('jetLap', { n: clamp(Math.floor((passed - 1) / n) + 1, 1, st.laps), of: st.laps, r: passed % n || (passed ? n : 0), all: n })); g.write('jetTime', clock(Math.max(0, -wait)) + (missed ? ` +${missed * MISS}` : ''));
        g.write('jetScore', ranking().map((o, i) => `${i + 1}. ${nameOf(o.key)}`).join('\n'));
        g.point(-turn);
      }
      const word = !on ? '' : wait > 3 ? t('duelSet') : wait > 0 ? String(Math.ceil(wait)) : wait > -1 ? t('duelGo') : now() < flash ? `+${MISS} s` : '';
      if (word !== said) { said = word; if (word && wait <= 3 && wait > -1) sfx.beep(wait <= 0); }
      if (word) g.count(word, wait > 3 || wait < -1 ? 'word' : wait <= 0 ? 'go' : '');
      // out of the way of whoever is riding about, swimming or lying on the beach
      const here = !on && !!p && atYard(p) && g.mayStart() && (afloat(p) ? Math.abs(p.v) < 5 : !p.swims && Math.abs(p.x - wx(JETTY.x)) < 6); g.hide('jet', !here);
      const there = g.yard(), others = g.linked();
      if (here) {
        const seated = afloat(p), busy = live(), cpus = g.online() ? rivals : Math.max(1, rivals), off = !seated || busy;
        g.write('jetSays', t('jetPlace') + '\n' + (!seated ? t('jetOnFoot') : busy ? t('duelBusy') : g.online() ? ['✅ ' + t('you'), ...others.map(f => there.includes(f.seat) ? '✅ ' + name(f) : t('duelWait', { name: name(f) }))].join('\n') : t('jetAlone')));
        g.hide('jetRoutes', off); g.hide('jetRivals', off); g.hide('jetStart', off || there.length + cpus < 2);
        g.write('jetRoute', '🗺 ' + routeName(route)); g.write('jetCount', t('jetRivals', { n: cpus })); g.write('jetLevel', t('level' + chosen));
      }
      const calls = others.filter(f => there.includes(f.seat));
      if (!live() && calls.length > called && p && !atYard(p) && !g.busy()) hint(t('jetCalled', { name: name(calls[calls.length - 1]) }));
      called = calls.length;
    }
    function ask(laps) { const cpus = g.online() ? rivals : Math.max(1, rivals); if (g.leads()) open(route, laps, cpus, chosen, g.me()); else g.send({ t: 'jet', s: 'ask', route, laps, cpu: rivals, level: chosen }, 0); }

    // ---------- riding ----------
    // the hull has to stay in the water: nose, stern and both sides
    const floats = (x, z, yaw) => { const a = Math.sin(yaw), b = Math.cos(yaw); return [[1.7, 0], [-1.6, 0], [0, .7], [0, -.7]].every(([f, l]) => g.wet(x + a * f + b * l, z + b * f - a * l)); };
    let told = false, longest = 0;
    function drive(dt, keys) {
      const q = g.player();
      if (playing() && now() < go) { q.v = 0; return show(q); }
      if (!playing() && q.boost > 0) q.boost = 0;
      const top = q.boost > 0 ? TOP * 1.25 : TOP, turn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
      if (q.aloft) q.v -= Math.sign(q.v) * dt; else if (keys.up) q.v = Math.max(q.v, Math.min(top, q.v + (q.v < 0 || q.boost > 0 ? 24 : 14) * dt)); else if (keys.down) q.v -= (q.v > 0 ? 22 : 8) * dt; else q.v -= Math.sign(q.v) * Math.min(Math.abs(q.v), 7 * dt);
      if (q.v > top) q.v = Math.max(top, q.v - 14 * dt);
      q.v = Math.max(-7, q.v);
      q.steer += (turn - q.steer) * (1 - Math.exp(-dt * 7));
      const yaw = q.yaw + q.steer * 1.9 * (keys.up ? clamp(q.v / 8, .45, 1) : clamp(q.v / 8, -1, 1)) * (q.aloft ? .4 : 1) * (1 - .3 * Math.abs(q.v) / TOP) * dt;
      // on water it slides on a little the way it was going
      q.slip = clamp((q.slip || 0) + yaw - q.yaw, -.7, .7) * Math.exp(-dt * 2.6);
      const can = (x, z, yaw) => floats(x, z, yaw) && (rampAt(q.x, q.z) > 0 || rampAt(x, z, .5) < q.y + .7);
      const course = yaw - q.slip, wasX = q.x, wasZ = q.z, dx = Math.sin(course) * q.v * dt, dz = Math.cos(course) * q.v * dt;
      if (floats(q.x, q.z, yaw) || !floats(q.x, q.z, q.yaw)) q.yaw = yaw;
      // along the shore rather than on to it
      const way = [[dx, dz], [dx, 0], [0, dz]].find(([a, b]) => can(q.x + a, q.z + b, q.yaw));
      let hit = !way || way[0] !== dx || way[1] !== dz;
      if (way) { q.x += way[0]; q.z += way[1]; }
      if (g.push(q)) { hit = true; if (!floats(q.x, q.z, q.yaw)) { q.x = wasX; q.z = wasZ; } }
      for (const o of skis) if (o !== q && Math.abs((o.y || 0) - q.y) < 2) { const ox = q.x - o.x, oz = q.z - o.z, d = Math.hypot(ox, oz); if (d > 0 && d < 2.2 && g.wet(q.x + ox / d, q.z + oz / d)) { q.x += ox / d * (2.2 - d); q.z += oz / d * (2.2 - d); if (Math.abs(o.v) < 4) hit = true; } }
      if (hit && !q.touching && Math.abs(q.v) > 6) sfx.bump(Math.min(1, Math.abs(q.v) / 40));
      q.touching = hit; if (hit) q.v *= Math.exp(-dt * 5);
      if (lift(q, dt)) {
        sfx.splash(Math.min(1, q.flying / 1.6));
        const far = Math.round(Math.hypot(q.x - q.fromX, q.z - q.fromZ)); if (far > 9) { MISSIONS.note('jetjump'); const record = far > longest; if (record) longest = far; if (!playing() || record) hint(t(record && far > 20 ? 'motoBest' : 'motoJump', { n: far })); }
      }
      if (!told && Math.abs(q.v) > 8) { told = true; if (!playing()) hint(t('howToJet')); }
      show(q);
    }

    // ---------- foam ----------
    const BITS = 220, foam = new THREE.InstancedMesh(new THREE.CircleGeometry(.5, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf6fbff, transparent: true, opacity: .75, depthWrite: false }), BITS), bits = Array.from({ length: BITS }, () => ({ life: 0 })), dummy = new THREE.Object3D(); foam.frustumCulled = false; scene.add(foam);
    let next = 0, foaming = true;
    // up > 0 throws drops into the air, 0 leaves a patch on the water
    function splash(x, z, n = 1, up = 0, size = 1) { for (let i = 0; i < n; i++) Object.assign(bits[next = (next + 1) % BITS], { x: x + (Math.random() - .5) * .7, y: .06, z: z + (Math.random() - .5) * .7, vx: up ? (Math.random() - .5) * up : 0, vy: up * (.4 + Math.random() * .6), vz: up ? (Math.random() - .5) * up : 0, life: 1, up: !!up, size: size * (.7 + Math.random() * .6) }); }
    function runFoam(dt) {
      for (const q of skis) {
        const fast = Math.abs(q.v); if (fast < 3 || q.y > .3 || !g.near(q.x, q.z)) continue;
        q.trail = (q.trail || 0) + fast * dt; if (q.trail < 1.1) continue; q.trail = 0;
        const a = Math.sin(q.yaw), b = Math.cos(q.yaw);
        splash(q.x - a * 2, q.z - b * 2, 1, 0, 1.4); if (fast > 12) splash(q.x - a * 1.8, q.z - b * 1.8, 1, 3 + fast * .08, .45);
      }
      const any = bits.some(o => o.life > 0); if (!any && !foaming) return; foaming = any;
      bits.forEach((o, i) => {
        if (o.life > 0) { o.life -= dt * (o.up ? 1.5 : .65); if (o.up) { o.vy -= 11 * dt; o.x += o.vx * dt; o.y = Math.max(.06, o.y + o.vy * dt); o.z += o.vz * dt; } }
        dummy.position.set(o.x || 0, o.y || 0, o.z || 0); dummy.scale.setScalar(o.life > 0 ? o.size * (o.up ? o.life : (1.9 - o.life) * Math.min(1, o.life * 2.5)) : 0); dummy.updateMatrix(); foam.setMatrixAt(i, dummy.matrix);
      });
      foam.instanceMatrix.needsUpdate = true;
    }
    function update(dt) {
      if (live() && !own && !g.online()) stop();
      if (live()) {
        if (playing() && !afloat(g.player())) quit();
        if (own && live()) lead();
        if (live() && playing() && now() >= go) {
          mine(dt); if (playing() && g.online() && now() > toldAt) { toldAt = now() + 200; g.send({ t: 'jet', s: 'p', id: st.id, v: +total().toFixed(3) }); }
        }
        const i = me();   // told again until the host has it
        if (live() && !own && i >= 0 && st.times[i] && now() > toldAt) { toldAt = now() + 400; g.send({ t: 'jet', s: 'end', id: st.id, time: +st.times[i].toFixed(3) }); }
      }
      if (live()) {
        if (own) for (const c of [...cars]) if (g.inUse(c.q)) { cars = cars.filter(o => o !== c); c.q.rival = false; c.rider.visible = false; leaves(c.key); }
        for (const c of cars) {
          if (now() >= go) { if (own) sail(c, dt); else { c.u += c.v * dt / track().long; c.off += clamp(c.lane - c.off, -4 * dt, 4 * dt); if (c.told !== undefined) { c.told += c.v * dt / track().long; c.u += (c.told - c.u) * (1 - Math.exp(-dt * 5)); } } }
          c.q.v = c.v; onLine(c.q, c.u, c.off, dt); g.mount(c.rider, c.q);
        }
        if (own && g.online() && cars.length && now() > cpuAt) { cpuAt = now() + 150; g.send({ t: 'jet', s: 'cpu', id: st.id, all: cars.map(c => [c.key, +c.u.toFixed(5), +c.v.toFixed(1), c.lane]) }); }
      }
      // jet skis left somewhere go back when nobody is near
      if (g.leads() && now() > tidyAt) { tidyAt = now() + 2000; for (const q of skis) if (!g.inUse(q) && !q.rival && Math.hypot(q.x - q.home.x, q.z - q.home.z) > 4 && !g.anyoneNear(q, 60)) { sendHome(q); g.parked(q); } }
      // the ones nobody rides bob where they lie
      for (const q of skis) if (!g.inUse(q) && !q.rival) { q.v = 0; show(q); }
      runFoam(dt); showRamps(); showRings(); showAll();
    }
    return {
      skis, update, drive, get ramps() { return out; }, settle, splash, hear, quit, lost, rescue, ask, atYard, tracks,
      cycle(kind) { if (kind === 'route') route = (route + 1) % ROUTES.length; else if (kind === 'count') rivals = (rivals + 1) % 4 || (g.online() ? 0 : 1); else chosen = (chosen + 1) % 3; },
      get mark() { if (!playing()) return null; const { p } = track().gates[passed % track().n]; return [p.x * 10 + MAP.W / 2, p.z * 10 + MAP.H / 2]; },
      get live() { return live(); }, get playing() { return playing(); }, get state() { return st; }, get cars() { return cars; }, get passed() { return passed; }, set passed(v) { passed = v; side = -1; }, get missed() { return missed; }, get go() { return (go - now()) / 1000; }, set go(s) { go = now() + s * 1000; },
    };
  }
  return { JETTY, YARD, ROUTES, homes, make };
})();
