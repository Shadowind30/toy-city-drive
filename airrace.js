// Plane races through rings in the sky, on one of several routes. The racing planes stand beside the southern runway;
// a race starts in the air, so nobody has to wait for the runway. Positions are "rug pixels", heights world units.
const AIRRACE = (() => {
  const YARD = { x0: 1880, y0: 3895, x1: 2800, y1: 4090 }, PLANES = 7, RING = 13, WIDE = 120, MISS = 3;   // seconds for a ring that was missed
  const ROUTES = [
    { key: 'city', icon: '🏙', gates: [[1700,3450,58],[150,3150,66],[-1300,2500,74],[-2300,1300,62],[-2150,-150,80],[-1100,-1150,66],[450,-1450,84],[2000,-1050,66],[3000,150,76],[3250,1700,62],[2750,2950,70]] },
    { key: 'snow', icon: '❄️', gates: [[2500,-4200,46],[4400,-4500,72],[6400,-4950,60],[8300,-5050,86],[9750,-4650,66],[10500,-3500,88],[9750,-2350,72],[7900,-2450,94],[6000,-2700,66],[4400,-1900,92],[2700,-1450,68],[1100,-1450,86],[-350,-1750,62],[-1150,-2850,74],[-350,-3950,66],[1000,-4300,58]] },
    { key: 'fire', icon: '🌋', gates: [[7300,2850,66],[9250,3500,84],[10000,4900,62],[9200,6500,90],[7400,7100,64],[5650,6100,88],[5650,4400,62],[6900,3200,80],[8900,3000,64],[10750,1900,92],[11500,0,66],[10700,-2000,100],[8500,-3050,70],[6250,-2350,96],[5150,-300,64],[5700,1700,84]] },
    { key: 'tour', icon: '🏝', gates: [[2400,3800,40],[800,3500,62],[-900,3000,78],[-2500,2100,62],[-2700,400,86],[-1500,-900,64],[200,-1400,88],[1000,-2900,62],[2700,-4050,44],[4700,-4400,76],[6700,-4900,62],[8700,-4600,92],[10400,-3000,64],[11350,-900,96],[11200,1300,62],[10300,3100,88],[10100,5000,62],[9100,6600,94],[7300,7050,62],[5700,5900,84],[4800,4400,60],[3700,3850,48]] },
  ];
  CITY.roads.push({ quiet: 1, w: 60, p: [[2340,3800],[2340,3870],[2340,3940]] });
  const wx = px => MAP.wx(px), wz = py => MAP.wz(py), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function paint(ctx) {
    const { x0, y0, x1, y1 } = YARD, w = x1 - x0, h = y1 - y0;
    ctx.setLineDash([]); ctx.fillStyle = '#8d909c'; ctx.fillRect(x0, y0, w, h); ctx.strokeStyle = '#ffcf33'; ctx.lineWidth = 8; ctx.strokeRect(x0 + 8, y0 + 8, w - 16, h - 16);
    for (let i = 0; i * 20 < w - 40; i++) for (const r of [0, 1]) { ctx.fillStyle = (i + r) % 2 ? '#17171b' : '#f4f4f4'; ctx.fillRect(x0 + 20 + i * 20, y0 + 20 + r * 12, 20, 12); }
    ctx.strokeStyle = '#f4f4f4'; ctx.lineWidth = 4; for (let i = 0; i <= PLANES; i++) { ctx.beginPath(); ctx.moveTo(x0 + 80 + i * 110, y0 + 60); ctx.lineTo(x0 + 80 + i * 110, y1 - 20); ctx.stroke(); }
  }
  const COLORS = [[0xe8762c, 'Comet'], [0x35b0c4, 'Swift'], [0xf2cc1c, 'Hornet'], [0x9a5ac0, 'Storm'], [0x35c43a, 'Breeze'], [0xe0218a, 'Spark'], [0x23232b, 'Raven']];
  const homes = () => COLORS.map(([color, name], i) => ({ color, name, x: wx(YARD.x0 + 135 + i * 110), z: wz((YARD.y0 + YARD.y1) / 2 + 25), yaw: Math.PI }));

  function make(g) {
    const { scene, t, hint, sfx, name, planes } = g, BOT = 10, COUNT = 4, LEVELS = [62, 74, 84];
    const NONE = { id: 0, phase: 'idle', route: 0, laps: 1, who: [], times: [], gone: [] };
    // every route as a closed line through its rings, lifted wherever the ground below asks for it
    const tracks = ROUTES.map(r => {
      const pts = r.gates.map(([x, y, h]) => {
        let low = 0; for (let dx = -400; dx <= 400; dx += 200) for (let dy = -400; dy <= 400; dy += 200) { const v = CITY.height(x + dx, y + dy); low = Math.max(low, v > 8 ? v + 32 : 0, VOLCANO.ceiling(x + dx, y + dy) + 10); }
        return new THREE.Vector3(wx(x), Math.max(h, low, AIRPORTS.floor(wx(x), wz(y)) + 2), wz(y));
      });
      const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); curve.arcLengthDivisions = 1200;
      const n = pts.length, gates = pts.map((p, i) => { const d = curve.getTangent(i / n), l = Math.hypot(d.x, d.z), q = pts[(i + n - 1) % n]; return { p, nx: d.x / l, nz: d.z / l, gap: Math.hypot(p.x - q.x, p.z - q.z) }; });
      return { curve, gates, n, long: curve.getLength() };
    });
    const now = () => performance.now(), live = () => st.phase === 'on';
    let st = NONE, own = false, go = 0, repeat = 0, passed = 0, side = -1, missed = 0, far = {}, cars = [], level = 1, chosen = 1, rivals = 2, route = 0, said = '', called = 0, toldAt = 0, cpuAt = 0, shown = false, firstIn = 0, tidyAt = 0, flash = 0, green = 0;
    const me = () => st.who.indexOf(g.me()), playing = () => live() && me() >= 0 && !st.gone.includes(me()) && !st.times[me()], track = () => tracks[st.route];
    const planeOf = key => planes[key - BOT], nameOf = key => key >= BOT ? '🤖 ' + planeOf(key).info.name : key === g.me() ? t('you') : name(g.crew[key]);
    const atYard = o => !!o && (o.y || 0) < 4 && o.x > wx(YARD.x0) && o.x < wx(YARD.x1) && o.z > wz(YARD.y0) && o.z < wz(YARD.y1);
    const tell = () => { if (g.online()) g.send({ t: 'air', s: 'now', ...st, left: +((go - now()) / 1000).toFixed(3) }); repeat = now() + 500; };
    const put = next => { change({ ...st, ...next }); tell(); };

    // ---------- the rings ----------
    const paintOf = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
    const gold = paintOf(0xffc21f, 1), next2 = paintOf(0xffffff, .75), pale = paintOf(0x8fd3ff, .35), hit = paintOf(0x5be36f, 1);
    const shape = new THREE.TorusGeometry(RING, .8, 10, 40), rings = Array.from({ length: Math.max(...ROUTES.map(r => r.gates.length)) }, () => { const m = new THREE.Mesh(shape, pale); m.visible = false; scene.add(m); return m; });
    function showRings() {
      const on = live(), tr = track(), k = passed % tr.n, mine = playing();
      rings.forEach((m, i) => {
        m.visible = on && i < tr.n; if (!m.visible) return;
        const q = tr.gates[i]; m.position.copy(q.p); m.rotation.y = Math.atan2(q.nx, q.nz);
        const last = passed >= st.laps * tr.n, just = now() < green && i === (k + tr.n - 1) % tr.n;
        m.material = !mine ? pale : just ? hit : i === k ? gold : i === (k + 1) % tr.n && !last ? next2 : pale;
        m.scale.setScalar(mine && i === k ? 1 + .05 * Math.sin(now() / 160) : 1);
      });
    }

    // ---------- where things are ----------
    const spot = new THREE.Vector3(), way = new THREE.Vector3(), later = new THREE.Vector3();
    // u goes up by one with every lap, evenly along the way; the second number is counted in rings
    const wrap = u => ((u % 1) + 1) % 1, ringsAt = u => { const f = Math.floor(u); return (f + track().curve.getUtoTmapping(u - f)) * track().n; };
    function onLine(q, u, off, dt) {
      const { curve } = track(); curve.getPointAt(wrap(u), spot); curve.getTangentAt(wrap(u), way); curve.getTangentAt(wrap(u + .012), later);
      const yaw = Math.atan2(way.x, way.z), turn = Math.atan2(later.x, later.z) - yaw, bend = Math.atan2(Math.sin(turn), Math.cos(turn)), l = Math.hypot(way.x, way.z);
      Object.assign(q, { x: spot.x + way.z / l * off, y: Math.max(spot.y - 1, g.ground(spot.x, spot.z) + 6), z: spot.z - way.x / l * off, yaw, landed: false });
      q.steer += (clamp(bend * 3.5, -1, 1) - q.steer) * (dt ? 1 - Math.exp(-dt * 4) : 1); show(q, -way.y, dt);
    }
    function show(q, pitch, dt) { q.mesh.position.set(q.x, q.y, q.z); q.mesh.rotation.set(pitch, q.yaw, -q.steer * .5, 'YXZ'); q.mesh.userData.prop.rotation.z += 60 * dt; }
    const sendHome = q => g.park(q);
    const gridAt = n => ({ u: -(50 + Math.floor(n / 3) * 16) / track().long, off: [0, 11, -11][n % 3] });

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
        if (key >= BOT) { const q = planeOf(key); q.rival = true; q.v = 0; q.steer = 0; cars.push({ key, q, u, off, lane: [0, 7, -7][cars.length % 3], v: 40, trim: 1 - cars.length * .025 }); onLine(q, u, off, 0); }
        else if (key === g.me() && !st.gone.includes(n) && !st.times[n]) { const q = g.player(); if (!mayFly(q)) return; q.v = 45; q.steer = 0; q.boost = 0; onLine(q, u, off, 0); g.ready(); hint(t('airReady')); }
      });
      if (playing() && !mayFly(g.player())) quit();
    }
    const mayFly = q => !!q && !!q.plane && !q.heli;
    function drop() { for (const c of cars) { c.q.rival = false; if (!g.inUse(c.q)) sendHome(c.q); } cars = []; }
    function open(which, laps, count, lv, from) {
      if (live()) return;
      const who = g.yard(); if (!who.includes(from)) return;
      who.push(...planes.map((q, n) => n).filter(n => !g.inUse(planes[n])).sort(() => Math.random() - .5).slice(0, count).map(n => n + BOT));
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
    function soar(c, dt) {   // the computer's pilots keep to the line, each at a pace of their own
      const want = LEVELS[level] * c.trim * (1 + .06 * Math.sin(now() / 2600 + c.key * 2)); c.v += clamp(want - c.v, -20 * dt, 17 * dt);
      c.off += clamp(c.lane - c.off, -4 * dt, 4 * dt); c.u += c.v * dt / track().long;
    }

    const whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, lapsOk = v => v === 1 || v === 3;
    function hear(m, from) {
      if (m.s === 'ask') { if (g.leads() && whole(m.route, 0, ROUTES.length - 1) && lapsOk(m.laps) && whole(m.cpu, 0, 3) && whole(m.level, 0, 2)) open(m.route, m.laps, m.cpu, m.level, from); return; }
      if (m.s === 'now') {
        const n = Array.isArray(m.who) ? m.who.length : 0;
        if (from !== 0 || !whole(m.id, 1, 1e9) || !['on', 'done'].includes(m.phase) || !whole(m.route, 0, ROUTES.length - 1) || !lapsOk(m.laps) || !Number.isFinite(m.left) || n < 2 || n > PLANES || !m.who.every(k => whole(k, 0, 3) || whole(k, BOT, BOT + PLANES - 1))) return;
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
      else { g.send({ t: 'air', s: 'quit', id: st.id }); st = { ...st, gone: [...st.gone, i] }; }
      showAll();
    }
    function lost(seat) { if (!live()) return; if (own) leaves(seat); else if (seat === 0) stop(); }
    function stop() { drop(); st = NONE; }

    // ---------- this player's own plane ----------
    const measure = (q, gate) => { const dx = q.x - gate.p.x, dy = q.y + 1 - gate.p.y, dz = q.z - gate.p.z, d = dx * gate.nx + dz * gate.nz; return { d, off: Math.hypot(dx - d * gate.nx, dz - d * gate.nz, dy), far: Math.hypot(dx, dz) }; };
    function total() { const tr = track(), k = passed % tr.n; return passed - 1 + 1 - clamp(measure(g.player(), tr.gates[k]).far / tr.gates[k].gap, 0, .99); }
    function mine(dt) {
      const q = g.player(), tr = track(), gate = tr.gates[passed % tr.n], { d, off } = measure(q, gate);
      if (q.boost > 0) q.boost -= dt;
      if (d < 0) side = -1;
      else if (side < 0 && off < WIDE) {
        side = 1; passed++;
        if (off < RING + 1) { q.boost = 1.6; green = now() + 700; sfx.beep(passed > st.laps * tr.n); }
        else if (passed > 1) { missed++; flash = now() + 1100; sfx.bump(.3); }
        side = measure(q, tr.gates[passed % tr.n]).d < 0 ? -1 : 1;
        if (passed > st.laps * tr.n) {
          const time = (now() - go) / 1000 + missed * MISS; q.boost = 0;
          if (own) finished(g.me(), time); else { st = { ...st, times: st.times.map((v, n) => n === me() ? time : v) }; }
          const won = result(); shown = true; if (won) sfx.fanfare(); else sfx.chime();
          if (won && st.who.length > 1) { MISSIONS.note('air'); if (st.who.some(k => k < BOT && k !== g.me())) MISSIONS.note('versus'); } if (!missed) MISSIONS.note('airclean');
        }
      } else side = 1;
    }
    // back into the air before the next ring
    function rescue(q) {
      if (now() < go) return;
      const tr = track(), k = passed % tr.n, u = tr.curve.getUtoTmapping ? near(k) : 0; q.steer = 0; q.boost = 0; onLine(q, u - 60 / tr.long, 0, 0); q.v = 45; side = -1;
    }
    function near(k) { const tr = track(); let best = 0, least = Infinity; for (let i = 0; i < 400; i++) { tr.curve.getPointAt(i / 400, spot); const d = spot.distanceTo(tr.gates[k].p); if (d < least) { least = d; best = i / 400; } } return best; }

    // ---------- on the screen ----------
    const clock = s => Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0');
    const how = key => key >= BOT ? ringsAt((cars.find(c => c.key === key) || { u: 0 }).u) : key === g.me() ? (playing() ? total() : 0) : far[key] ?? -1;
    const ranking = () => st.who.map((key, i) => ({ key, i, time: st.times[i], gone: st.gone.includes(i), far: live() ? how(key) : 0 })).sort((a, b) => a.gone - b.gone || (a.time || 1e9) - (b.time || 1e9) || b.far - a.far);
    function result() {
      const list = ranking(), won = list[0].key === g.me();
      g.result(t(won ? 'youWin' : 'theyWin', { name: nameOf(list[0].key) }), list.map((o, n) => `${['🥇', '🥈', '🥉'][n] || n + 1 + '.'} ${nameOf(o.key)}  ${o.gone ? t('leftRace') : o.time ? clock(o.time) : t(live() ? 'stillRacing' : 'motoOut')}`).join('\n') + (missed ? '\n' + t('airMissed', { n: missed, s: missed * MISS }) : ''), !shown);
      return won;
    }
    const routeName = i => ROUTES[i].icon + ' ' + t('air_' + ROUTES[i].key);
    function showAll() {
      const on = playing(), p = g.player(), wait = (go - now()) / 1000;
      g.hide('airHud', !on); g.hide('airArrow', !on || wait > 0);
      if (on) {
        const n = track().n, gate = track().gates[passed % n], a = Math.atan2(gate.p.x - p.x, gate.p.z - p.z) - p.yaw, turn = Math.atan2(Math.sin(a), Math.cos(a)), up = gate.p.y - p.y - 1;
        g.write('airLap', t('airLap', { n: clamp(Math.floor((passed - 1) / n) + 1, 1, st.laps), of: st.laps, r: passed % n || (passed ? n : 0), all: n })); g.write('airTime', clock(Math.max(0, -wait)) + (missed ? ` +${missed * MISS}` : ''));
        g.write('airScore', ranking().map((o, i) => `${i + 1}. ${nameOf(o.key)}`).join('\n'));
        g.point(-turn, up > 7 ? '⤒' : up < -7 ? '⤓' : '');
      }
      const word = !on ? '' : wait > 3 ? t('duelSet') : wait > 0 ? String(Math.ceil(wait)) : wait > -1 ? t('duelGo') : now() < flash ? `+${MISS} s` : '';
      if (word !== said) { said = word; if (word && wait <= 3 && wait > -1) sfx.beep(wait <= 0); }
      if (word) g.count(word, wait > 3 || wait < -1 ? 'word' : wait <= 0 ? 'go' : '');
      const here = !on && !!p && atYard(p) && g.mayStart(); g.hide('air', !here);
      const there = g.yard(), others = g.linked();
      if (here) {
        const seated = mayFly(p), busy = live(), cpus = g.online() ? rivals : Math.max(1, rivals), off = !seated || busy;
        g.write('airSays', t('airPlace') + '\n' + (!seated ? t('airOnFoot') : busy ? t('duelBusy') : g.online() ? ['✅ ' + t('you'), ...others.map(f => there.includes(f.seat) ? '✅ ' + name(f) : t('duelWait', { name: name(f) }))].join('\n') : t('airAlone')));
        g.hide('airRoutes', off); g.hide('airRivals', off); g.hide('airStart', off || there.length + cpus < 2);
        g.write('airRoute', '🗺 ' + routeName(route)); g.write('airCount', t('airRivals', { n: cpus })); g.write('airLevel', t('level' + chosen));
      }
      const calls = others.filter(f => there.includes(f.seat));
      if (!live() && calls.length > called && p && !atYard(p) && !g.busy()) hint(t('airCalled', { name: name(calls[calls.length - 1]) }));
      called = calls.length;
    }
    function ask(laps) { const cpus = g.online() ? rivals : Math.max(1, rivals); if (g.leads()) open(route, laps, cpus, chosen, g.me()); else g.send({ t: 'air', s: 'ask', route, laps, cpu: rivals, level: chosen }, 0); }

    // called before the plane is moved: true while everybody hangs in the air waiting for the start
    function hold(q, dt) { if (!playing() || now() >= go) return false; show(q, 0, dt); return true; }
    function update(dt) {
      if (live() && !own && !g.online()) stop();
      if (live()) {
        if (playing() && !mayFly(g.player())) quit();
        if (own && live()) lead();
        if (live() && playing() && now() >= go) {
          mine(dt); if (playing() && g.online() && now() > toldAt) { toldAt = now() + 200; g.send({ t: 'air', s: 'p', id: st.id, v: +total().toFixed(3) }); }
        }
        const i = me();   // told again until the host has it
        if (live() && !own && i >= 0 && st.times[i] && now() > toldAt) { toldAt = now() + 400; g.send({ t: 'air', s: 'end', id: st.id, time: +st.times[i].toFixed(3) }); }
      }
      if (live()) {
        if (own) for (const c of [...cars]) if (g.inUse(c.q)) { cars = cars.filter(o => o !== c); c.q.rival = false; leaves(c.key); }
        for (const c of cars) {
          if (now() >= go) { if (own) soar(c, dt); else { c.u += c.v * dt / track().long; c.off += clamp(c.lane - c.off, -4 * dt, 4 * dt); if (c.told !== undefined) { c.told += c.v * dt / track().long; c.u += (c.told - c.u) * (1 - Math.exp(-dt * 5)); } } }
          c.q.v = c.v; onLine(c.q, c.u, c.off, dt);
        }
        if (own && g.online() && cars.length && now() > cpuAt) { cpuAt = now() + 150; g.send({ t: 'air', s: 'cpu', id: st.id, all: cars.map(c => [c.key, +c.u.toFixed(5), +c.v.toFixed(1), c.lane]) }); }
      }
      // racing planes left somewhere go back when nobody is near
      if (g.leads() && now() > tidyAt) { tidyAt = now() + 2000; for (const q of planes) if (!g.inUse(q) && !q.rival && Math.hypot(q.x - q.home.x, q.z - q.home.z) > 4 && !g.anyoneNear(q, 40)) { sendHome(q); g.parked(q); } }
      showRings(); showAll();
    }
    return {
      update, hold, hear, quit, lost, rescue, ask, atYard, tracks,
      cycle(kind) { if (kind === 'route') route = (route + 1) % ROUTES.length; else if (kind === 'count') rivals = (rivals + 1) % 4 || (g.online() ? 0 : 1); else chosen = (chosen + 1) % 3; },
      get mark() { if (!playing()) return null; const { p } = track().gates[passed % track().n]; return [p.x * 10 + MAP.W / 2, p.z * 10 + MAP.H / 2]; },
      get live() { return live(); }, get playing() { return playing(); }, get state() { return st; }, get cars() { return cars; }, get passed() { return passed; }, set passed(v) { passed = v; side = -1; }, get missed() { return missed; }, get go() { return (go - now()) / 1000; }, set go(s) { go = now() + s * 1000; },
    };
  }
  return { YARD, ROUTES, homes, paint, make };
})();
