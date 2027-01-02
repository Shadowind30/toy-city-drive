// Star chase: everyone starts from the star yard, a star appears somewhere on the roads, and whoever drives into it
// first has the point. The host (or a player on their own) decides everything and tells the others how things stand.
const STARS = (() => {
  const MEET = { x: 1680, y: 2830, r: 130 };           // rug pixels
  const FIRST = 30, BREAK = 15, LIMIT = 90, LOST = 3;  // seconds before the first star, before the others, to find one; stars missed in a row until it ends
  const NEAR = 4;                                      // how close a car has to get, in units
  const BOT = 10;                                      // players are known by their seat, the computer's cars by 10 + their number in the fleet
  CITY.roads.push({ quiet: 1, w: MEET.r * 2, p: [[MEET.x - 5, MEET.y], [MEET.x, MEET.y], [MEET.x + 5, MEET.y]] }, { quiet: 1, w: 80, p: [[MEET.x + 120, MEET.y], [1900, 2838], [2010, 2850]] });

  const points = (r, inner) => Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, q = i % 2 ? inner : r; return [Math.sin(a) * q, Math.cos(a) * q]; });
  function paint(ctx) {
    ctx.save(); ctx.translate(MEET.x, MEET.y);
    ctx.beginPath(); ctx.arc(0, 0, MEET.r - 4, 0, 7); ctx.fillStyle = '#2b3a72'; ctx.fill();
    ctx.lineWidth = 9; ctx.strokeStyle = '#ffcf33'; ctx.beginPath(); ctx.arc(0, 0, MEET.r - 12, 0, 7); ctx.stroke();
    ctx.beginPath(); points(88, 38).forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, -y)); ctx.closePath(); ctx.fillStyle = '#ffcf33'; ctx.fill();
    ctx.restore();
  }
  function starShape(r) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(points(r, r * .45).map(p => new THREE.Vector2(...p))), { depth: r * .3, bevelEnabled: true, bevelThickness: r * .1, bevelSize: r * .08, bevelSegments: 2 });
    g.translate(0, 0, -r * .15); return g;
  }
  function build({ add, box, cyl, circle, wx, wz }) {
    // a gate where the lane comes in, with a star on top, and posts with small stars round the rest
    for (const s of [-1, 1]) { add(box(.9, 7, .9), 0x2b3a72, wx(MEET.x + 142), 3.5, wz(MEET.y + s * 55)); circle(MEET.x + 142, MEET.y + s * 55, .7); }
    add(box(.9, 1.2, 12), 0x2b3a72, wx(MEET.x + 142), 7.2, wz(MEET.y));
    add(starShape(2), 0xffcf33, wx(MEET.x + 142), 9.8, wz(MEET.y)).rotation.y = Math.PI / 2;
    for (let n = 0; n < 9; n++) {
      const a = .75 + n / 8 * (Math.PI * 2 - 1.5), x = MEET.x + Math.cos(a) * (MEET.r + 14), y = MEET.y + Math.sin(a) * (MEET.r + 14);
      add(cyl(.14, .14, 4), 0xdddddd, wx(x), 2, wz(y)); add(starShape(.8), 0xffcf33, wx(x), 4.6, wz(y)).rotation.y = Math.PI / 2 - a; circle(x, y, .3);
    }
  }

  // g is what the game lends: its cars, its players and its ways of telling them things
  function make(g) {
    const { scene, fleet, place, ground, t, hint, sfx, name } = g;
    const now = () => performance.now(), rug = (x, z) => [x * 10 + MAP.W / 2, z * 10 + MAP.H / 2];
    const atYard = o => !!o && Math.hypot(o.x - MAP.wx(MEET.x), o.z - MAP.wz(MEET.y)) < MEET.r / 10;

    // ---------- the star itself ----------
    const star = new THREE.Group(); star.visible = false; scene.add(star);
    const gold = new THREE.Mesh(starShape(2.1), new THREE.MeshLambertMaterial({ color: 0xffd23c, emissive: 0xb87a00 })); gold.position.y = 3.2; gold.castShadow = true; star.add(gold);
    const beams = [[1.1, .5], [2.6, .22]].map(([r, o]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 190, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe06a, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.y = 95; star.add(m); return m; });
    const halo = new THREE.Mesh(new THREE.RingGeometry(3, 4, 40), new THREE.MeshBasicMaterial({ color: 0xffcf33, side: THREE.DoubleSide })); halo.rotation.x = -Math.PI / 2; halo.position.y = .16; star.add(halo);

    // ---------- where it may appear ----------
    let spots = null;
    function allSpots() {
      if (spots) return spots;
      const solids = g.solids;
      return spots = NAV.nodes().filter(n => !n.shut && !CITIES.at(n.x, n.y) && n.x > -4200 && n.w > 60 && Math.hypot(n.x - MEET.x, n.y - MEET.y) > 300 && Math.abs(CITY.height(n.x, n.y)) < 2
        && MOUNTAIN.lap(n.x, n.y) === null && !AIRPORTS.inside(n.x, n.y, 40) && RAILWAY.off(n.x, n.y) > 90
        && !solids.some(s => Math.hypot(s.x - MAP.wx(n.x), s.z - MAP.wz(n.y)) < 3 + (s.r || Math.max(s.hx, s.hz))));
    }
    // about as far by road for everybody who is after it; neither next door nor at the other end of the island
    function pickSpot() {
      const from = st.in.filter(i => !st.gone.includes(i)).map(i => where(st.who[i])).filter(Boolean).map(o => NAV.reach(...rug(o.x, o.z)));
      let best = null, least = Infinity;
      for (const n of allSpots()) {
        const far = from.map(m => (m.get(n) ?? Infinity) / 10), max = Math.max(...far, 0), min = Math.min(...far, 1e9);
        if (max === Infinity) continue;
        const again = st.star ? Math.max(0, 200 - Math.hypot(n.x - st.star[0], n.y - st.star[1]) / 10) : 0;
        const cost = (max - min) * 2.5 + Math.max(0, 180 - min) * 6 + Math.max(0, max - 750) + again + Math.random() * 50;
        if (cost < least) { least = cost; best = n; }
      }
      return best ? [Math.round(best.x), Math.round(best.y)] : [900, 890];
    }

    // ---------- how things stand ----------
    const NONE = { id: 0, phase: 'idle', rounds: 5, round: 0, who: [], score: [], gone: [], in: [], star: null, serial: 0, sudden: false, last: -1, left: 0 };
    let own = false, st = NONE, until = 0, repeat = 0, missed = 0, level = 1, cars = [], sentAt = 0, cpuIn = 0, said = '', called = 0;
    const live = () => st.phase === 'prep' || st.phase === 'star';
    const me = () => st.who.indexOf(g.me()), playing = () => live() && me() >= 0 && !st.gone.includes(me());
    const leads = () => g.leads();
    const carOf = key => key >= BOT ? fleet[key - BOT] : null;
    const where = key => key >= BOT ? carOf(key) : key === g.me() ? g.player() : g.crew[key] && g.crew[key].here ? g.crew[key] : null;
    const nameFor = key => key >= BOT ? '🤖 ' + carOf(key).info.name : key === g.me() ? t('you') : name(g.crew[key]);
    const tell = () => { if (g.online()) g.send({ t: 'star', s: 'now', ...st, left: +((until - now()) / 1000).toFixed(3) }); repeat = now() + 500; };

    // everything that changes passes through here, on every device
    function change(next, left) {
      const was = st, fresh = next.id !== was.id;
      st = next;
      if (fresh || next.phase !== was.phase || next.serial !== was.serial || next.round !== was.round) until = now() + left * 1000; else until = Math.min(until, now() + left * 1000);
      if (fresh) begin();
      const mine = me() >= 0 && !st.gone.includes(me());
      star.visible = st.phase === 'star';
      if (st.star) star.position.set(MAP.wx(st.star[0]), ground(MAP.wx(st.star[0]), MAP.wz(st.star[1])), MAP.wz(st.star[1]));
      if (mine && !fresh) {
        const scored = st.score.findIndex((v, i) => v > was.score[i]);
        if (scored >= 0) { if (scored === me()) sfx.fanfare(); else sfx.chime(); }
        const who = scored >= 0 ? t(scored === me() ? 'starMine' : 'starTheirs', { name: nameFor(st.who[scored]) }) + ' ' : '';
        if (st.sudden && !was.sudden) hint(who + t(st.in.includes(me()) ? 'starSudden' : 'starWatch'));
        else if (st.phase === 'star' && st.serial !== was.serial) { sfx.chime(); hint(t(was.phase === 'star' ? 'starMoved' : 'starHere')); }
        else if (who && live()) hint(who + t('starNext'));
      }
      if (st.phase === 'done' && was.phase !== 'done') { drop(); if (mine) result(); }
    }
    function begin() {
      drop(); said = '';
      if (!live()) return;
      // everyone lines up in the yard; anything else standing there goes home
      for (const q of fleet) if (atYard(q) && !g.inUse(q)) g.sendHome(q);
      st.who.forEach((key, n) => {
        const q = st.gone.includes(n) ? null : key >= BOT ? carOf(key) : key === g.me() ? g.player() : null;
        if (!q || !fleet.includes(q)) return;
        Object.assign(q, { x: MAP.wx(MEET.x) + (n < 4 ? 4 : -4), z: MAP.wz(MEET.y) + (n < 4 ? n * 4 - 6 : (n - 4) * 4 - 4), y: 0, yaw: Math.PI / 2, v: 0, steer: 0, slick: 0, skew: 0 }); place(q);
        if (key >= BOT) { q.rival = true; cars.push({ key, q, path: [], i: 0, wait: 0, stuck: 0, free: 0, goal: '' }); }
      });
      if (me() < 0 || st.gone.includes(me())) return;
      if (!fleet.includes(g.player())) return quit();
      g.ready(); hint(t('starPrep', { n: FIRST }));
    }
    // the computer's cars go back to where they are parked
    function drop() { for (const c of cars) { c.q.rival = false; if (!g.inUse(c.q)) g.sendHome(c.q); } cars = []; }

    // ---------- the one in charge ----------
    const active = () => st.who.map((_, i) => i).filter(i => !st.gone.includes(i));
    function open(rounds, count, lv, from) {
      if (live() || g.racing()) return;
      const who = g.yard();
      if (!who.includes(from)) return;
      const free = fleet.filter(q => !q.info.bike && !q.racer && !g.inUse(q)).map(q => fleet.indexOf(q)).sort(() => Math.random() - .5).slice(0, count);
      who.push(...free.map(n => n + BOT));
      if (who.length < 2) return;
      own = true; level = lv; missed = 0;
      change({ ...NONE, id: 1 + Math.floor(Math.random() * 1e9), phase: 'prep', rounds, round: 1, who, score: who.map(() => 0), in: who.map((_, i) => i) }, FIRST); tell();
    }
    const put = (next, left) => { change({ ...st, ...next }, left); tell(); };
    function appear() { put({ phase: 'star', star: pickSpot(), serial: st.serial + 1 }, LIMIT); }
    const finish = () => put({ phase: 'done' }, 0);
    // after a point, or after somebody has left: go on, play off a tie, or stop
    function goOn(score) {
      const point = !!score, now_ = score || st.score, end = () => put({ phase: 'done', score: now_ }, 0);
      const on = active(), best = on.length ? Math.max(...on.map(i => now_[i])) : 0, top = on.filter(i => now_[i] === best);
      if (on.length < 2) return end();
      if (st.sudden) { if (point || st.in.filter(i => on.includes(i)).length < 2) end(); return; }
      if (!point) return;
      const second = Math.max(...on.filter(i => i !== top[0]).map(i => now_[i])), togo = st.rounds - st.round;
      if (best - second > togo) return end();
      if (!togo) return put({ phase: 'prep', score: now_, sudden: true, in: top }, BREAK);
      put({ phase: 'prep', score: now_, round: st.round + 1 }, BREAK);
    }
    function award(i) {
      if (st.phase !== 'star' || !st.in.includes(i) || st.gone.includes(i)) return;
      missed = 0;
      goOn(st.score.map((v, n) => v + (n === i)));
    }
    function leaves(key) {
      const i = st.who.indexOf(key);
      if (!live() || i < 0 || st.gone.includes(i)) return;
      put({ gone: [...st.gone, i] }, (until - now()) / 1000);
      goOn(null);
    }
    function lead() {
      if (now() >= until) {
        if (st.phase === 'prep') appear();
        else if (++missed >= LOST) return finish();
        else appear();
      }
      if (now() > repeat) tell();
      for (const key of st.who) if (key < BOT && key !== g.me() && !st.gone.includes(st.who.indexOf(key)) && !g.crew[key].linked) { leaves(key); if (!live()) return; }
      for (const c of [...cars]) if (g.inUse(c.q)) { cars = cars.filter(o => o !== c); c.q.rival = false; leaves(c.key); if (!live()) return; }
      if (st.phase === 'star') for (const c of cars) if (touches(c.q)) { award(st.who.indexOf(c.key)); break; }
    }
    const touches = q => Math.hypot(q.x - star.position.x, q.z - star.position.z) < NEAR && Math.abs(q.y - star.position.y) < 4;

    // ---------- the computer's drivers ----------
    const LEVELS = [{ pace: .6, late: 3 }, { pace: .76, late: 1.5 }, { pace: .92, late: .4 }];
    function plan(c, x, y) {
      const p = NAV.route(...rug(c.q.x, c.q.z), x, y).map(([a, b]) => [MAP.wx(a), MAP.wz(b)]);
      // where two roads are joined the way has a kink: smoothed out, and moved over to the right-hand lane
      const even = p.map((_, i) => { let a = 0, b = 0, n = 0; for (let k = Math.max(0, i - 2); k <= Math.min(p.length - 1, i + 2); k++) { a += p[k][0]; b += p[k][1]; n++; } return [a / n, b / n]; });
      c.path = even.map(([a, b], i) => { const u = even[Math.max(0, i - 1)], v = even[Math.min(even.length - 1, i + 1)], d = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [a - (v[1] - u[1]) / d * 2, b + (v[0] - u[0]) / d * 2]; });
      c.path.push([MAP.wx(x), MAP.wz(y)]); c.i = 0;
    }
    function drive(c, dt) {
      const { q } = c, lv = LEVELS[level], goal = st.phase + st.serial + st.round + st.sudden;
      if (goal !== c.goal) { c.goal = goal; c.wait = st.phase === 'star' ? lv.late * (.6 + Math.random() * .8) : Math.random() * 1.5; c.fresh = true; if (!st.in.includes(st.who.indexOf(c.key))) { c.fresh = false; c.path = []; } }
      if (c.fresh && (c.wait -= dt) <= 0) {
        c.fresh = false;
        if (st.phase === 'star') plan(c, ...st.star);
        else { const list = allSpots(), near = list.filter(n => { const d = Math.hypot(MAP.wx(n.x) - q.x, MAP.wz(n.y) - q.z); return d > 80 && d < 260; }), n = (near.length ? near : list)[Math.floor(Math.random() * (near.length || list.length))]; plan(c, n.x, n.y); }
      }
      const reach = 5 + q.v * .22;
      while (c.i < c.path.length - 1 && Math.hypot(c.path[c.i][0] - q.x, c.path[c.i][1] - q.z) < reach) c.i++;
      const to = c.path[c.i], turnTo = p => { const a = Math.atan2(p[0] - q.x, p[1] - q.z) - q.yaw; return Math.atan2(Math.sin(a), Math.cos(a)); };
      let want = 0, a = 0;
      if (to) {
        a = turnTo(to);
        const later = Math.abs(turnTo(c.path[Math.min(c.path.length - 1, c.i + 5)])), left = Math.hypot(c.path[c.path.length - 1][0] - q.x, c.path[c.path.length - 1][1] - q.z);
        want = 34 * lv.pace * Math.max(.22, 1 - Math.max(Math.abs(a), later) * .85);
        if (st.phase !== 'star') want = Math.min(want, left < 4 ? 0 : 6 + left);   // waits at the end of its way
        // stops for the train, for barriers and for other cars, though not for ever
        const s = Math.sin(q.yaw), k = Math.cos(q.yaw);
        const ahead = o => { const dx = o.x - q.x, dz = o.z - q.z, f = dx * s + dz * k, side = Math.abs(dx * k - dz * s); return f > 0 && f < 5 + q.v * .35 && side < 1.6 + (o.r || 1.4) && Math.abs((o.y || 0) - q.y) < 4; };
        if (c.free > 0) c.free -= dt;
        else if (g.obstacles().some(ahead) || fleet.some(o => o !== q && Math.abs(o.v) < q.v + 1 && ahead(o))) { want = 0; if ((c.stuck += dt) > 4) { c.stuck = 0; c.free = 2; } } else c.stuck = 0;
      }
      q.v += Math.max(-26 * dt, Math.min(15 * dt, want - q.v));
      const bend = Math.max(-1, Math.min(1, a * 2.2)); q.steer += (bend - q.steer) * (1 - Math.exp(-dt * 9));
      q.yaw += Math.max(-2.6 * dt, Math.min(2.6 * dt, a * Math.min(1, dt * 7))) * Math.min(1, q.v / 5);
      q.x += Math.sin(q.yaw) * q.v * dt; q.z += Math.cos(q.yaw) * q.v * dt;
      roll(q, dt);
    }
    function roll(q, dt) { place(q); for (const w of q.mesh.userData.wheels) w.rotation.x += q.v * dt / (1.05 * g.CAR); for (const f of q.mesh.userData.front) f.rotation.y = q.steer * .45; }
    // on the other devices they follow what they are told, and roll on in between
    function follow(c, dt) {
      const { q, told } = c;
      if (g.inUse(q) || !told) return;
      told[0] += Math.sin(told[3]) * told[4] * dt; told[2] += Math.cos(told[3]) * told[4] * dt;
      const k = Math.hypot(told[0] - q.x, told[2] - q.z) > 25 ? 1 : 1 - Math.exp(-dt * 10);
      q.x += (told[0] - q.x) * k; q.z += (told[2] - q.z) * k; if (k === 1 || Math.abs(told[1] - q.y) > 3) q.y = told[1];
      q.yaw += Math.atan2(Math.sin(told[3] - q.yaw), Math.cos(told[3] - q.yaw)) * k; q.v = told[4]; q.steer = told[5];
      roll(q, dt);
    }

    // ---------- between the devices ----------
    const whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
    function hear(m, from) {
      if (m.s === 'ask') { if (g.leads() && [3, 5, 7].includes(m.rounds) && whole(m.cpu, 0, 3) && whole(m.level, 0, 2)) open(m.rounds, m.cpu, m.level, from); return; }
      if (m.s === 'now') {
        if (from !== 0 || !whole(m.id, 1, 1e9) || !['prep', 'star', 'done'].includes(m.phase) || ![3, 5, 7].includes(m.rounds) || !whole(m.round, 1, 7) || !Number.isFinite(m.left) || !whole(m.serial, 0, 1e4)) return;
        const n = Array.isArray(m.who) ? m.who.length : 0, list = v => Array.isArray(v) && v.length <= n && v.every(i => whole(i, 0, n - 1));
        if (n < 2 || n > 7 || !m.who.every(k => whole(k, 0, 3) || (whole(k, BOT, BOT + fleet.length - 1))) || !Array.isArray(m.score) || m.score.length !== n || !m.score.every(v => whole(v, 0, 9)) || !list(m.gone) || !list(m.in)) return;
        if (m.star !== null && !(Array.isArray(m.star) && m.star.length === 2 && m.star.every(v => Number.isFinite(v) && Math.abs(v) < 2e4))) return;
        if (m.phase === 'star' && !m.star) return;
        if (m.phase === 'done' && m.id !== st.id) return;   // one that this device never saw
        const { id, phase, rounds, round, who, score, gone, star: at, serial } = m; own = false;
        return change({ id, phase, rounds, round, who, score, gone, in: m.in, star: at, serial, sudden: !!m.sudden, last: -1, left: 0 }, m.left);
      }
      if (m.id !== st.id || !live()) return;
      if (m.s === 'cpu') { if (from === 0 && Array.isArray(m.all) && m.all.length <= 3) for (const d of m.all) if (Array.isArray(d) && d.length === 7 && d.every(v => Number.isFinite(v) && Math.abs(v) < 5000)) { const c = cars.find(o => o.key === d[6]); if (c) c.told = d.slice(0, 6); } return; }
      if (!own) return;
      if (m.s === 'quit') return leaves(from);
      if (m.s === 'got' && m.serial === st.serial) { const f = g.crew[from]; if (f && f.here && Math.hypot(f.x - star.position.x, f.z - star.position.z) < 30) award(st.who.indexOf(from)); }
    }
    function quit() {
      if (!playing()) return;
      if (own) { if (g.online() && active().length > 2) { leaves(g.me()); } else finishAlone(); }
      else { g.send({ t: 'star', s: 'quit', id: st.id }); st = { ...st, gone: [...st.gone, me()] }; }
      show();
    }
    // left without anybody to play against: no result to show for somebody who has just walked out
    function finishAlone() { st = { ...st, gone: [...st.gone, me()] }; finish(); }
    // the connection has gone: a guest's game goes with it
    function lost(seat) { if (!live()) return; if (own) leaves(seat); else if (seat === 0) stop(); }
    function stop() { drop(); star.visible = false; st = NONE; }

    // ---------- on the screen ----------
    const ranking = () => st.who.map((key, i) => ({ key, i, score: st.score[i], gone: st.gone.includes(i) })).sort((a, b) => a.gone - b.gone || b.score - a.score || (b.i === me()) - (a.i === me()));
    function result() {
      const list = ranking(), best = list[0].score, top = list.filter(o => !o.gone && o.score === best), won = top.some(o => o.i === me());
      g.result(t(top.length > 1 ? 'starTie' : won ? 'youWin' : 'theyWin', { name: nameFor(list[0].key) }), list.map((o, n) => `${['🥇', '🥈', '🥉'][list.findIndex(q => q.score === o.score && q.gone === o.gone)] || n + 1 + '.'} ${nameFor(o.key)}  ${o.gone ? t('starLeft') : '⭐ ' + o.score}`).join('\n'));
      if (won) sfx.fanfare(); else sfx.chime();
      if (won && list.length > 1) { MISSIONS.note('star'); if (list.some(o => o.key < BOT && o.i !== me())) MISSIONS.note('versus'); }
    }
    const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    let rivals = 2;
    function show() {
      const on = playing(), left = Math.max(0, (until - now()) / 1000);
      g.hide('starHud', !on);
      if (on) {
        const p = g.player(), far = st.star && Math.round(Math.hypot(p.x - star.position.x, p.z - star.position.z));
        g.write('starRound', st.sudden ? t('starExtra') : t('starRound', { n: st.round, of: st.rounds }));
        g.write('starTime', st.phase === 'prep' ? t('starIn', { time: clock(Math.ceil(left)) }) : t('starFar', { n: far, time: clock(Math.ceil(left)) }));
        g.write('starScore', ranking().map(o => `${nameFor(o.key)}  ${o.gone ? '–' : o.score}`).join('\n'));
        const word = st.phase === 'prep' && left < 3 ? String(Math.max(1, Math.ceil(left))) : '';
        if (word !== said) { said = word; if (word) sfx.beep(false); }
        if (word) g.count(word);
      }
      const p = g.player(), here = !on && !g.racing() && !!p && atYard(p) && g.mayStart();
      g.hide('chase', !here);
      const there = g.yard(), others = g.linked();
      if (here) {
        const driving = fleet.includes(p), busy = live(), enough = there.length + rivals > 1;
        g.write('chaseSays', t('starPlace') + '\n' + (!driving ? t('duelOnFoot') : busy ? t('starBusy') : g.online() ? ['✅ ' + t('you'), ...others.map(f => there.includes(f.seat) ? '✅ ' + name(f) : t('duelWait', { name: name(f) }))].join('\n') : t('starAlone')));
        g.hide('chaseRivals', !driving || busy); g.hide('chaseStart', !driving || busy || !enough);
        g.write('chaseCount', t('rivals', { n: rivals })); g.write('chaseLevel', t('level' + chosen));
      }
      // a word to those who are elsewhere
      const calls = others.filter(f => there.includes(f.seat));
      if (!live() && calls.length > called && p && !atYard(p)) hint(t('starCalled', { name: name(calls[calls.length - 1]) }));
      called = calls.length;
    }
    let chosen = 1;
    function ask(rounds) { const least = g.online() ? rivals : Math.max(1, rivals); if (leads()) open(rounds, least, chosen, g.me()); else g.send({ t: 'star', s: 'ask', rounds, cpu: rivals, level: chosen }, 0); }

    function update(dt) {
      if (live() && !own && !g.online()) stop();
      if (live()) {
        if (playing() && !fleet.includes(g.player())) quit();
        if (own && live()) lead();
        if (live()) {
          if (own) {
            for (const c of cars) drive(c, dt);
            if (g.online() && cars.length && now() > cpuIn) { cpuIn = now() + 100; g.send({ t: 'star', s: 'cpu', id: st.id, all: cars.map(({ key, q }) => [...[q.x, q.y, q.z, q.yaw, q.v, q.steer].map(v => +v.toFixed(2)), key]) }); }
          } else for (const c of cars) follow(c, dt);
          // this player's own car
          if (st.phase === 'star' && playing() && st.in.includes(me()) && touches(g.player())) {
            if (own) award(me()); else if (now() > sentAt) { sentAt = now() + 250; g.send({ t: 'star', s: 'got', id: st.id, serial: st.serial }); }
          }
        }
        gold.rotation.y += dt * 2; gold.position.y = 3.2 + Math.sin(now() / 350) * .35; beams[1].material.opacity = .2 + .07 * Math.sin(now() / 250);
      }
      show();
    }
    // back on to the road, for a car that has got stuck
    function rescue(q) {
      const [x, y] = rug(q.x, q.z), n = NAV.nodes().filter(o => !o.shut).reduce((a, b) => Math.hypot(a.x - x, a.y - y) < Math.hypot(b.x - x, b.y - y) ? a : b), next = n.near[0] || n;
      Object.assign(q, { x: MAP.wx(n.x), z: MAP.wz(n.y), y: 0, v: 0, steer: 0, slick: 0, skew: 0, yaw: next === n ? q.yaw : Math.atan2(next.x - n.x, next.y - n.y) }); place(q);
    }
    return {
      update, hear, quit, lost, rescue, ask, atYard, star,
      cycle(what) { if (what === 'count') rivals = (rivals + 1) % 4 || (g.online() ? 0 : 1); else chosen = (chosen + 1) % 3; show(); },
      get live() { return live(); }, get playing() { return playing(); }, get state() { return st; }, get cars() { return cars; }, get left() { return (until - now()) / 1000; }, set left(s) { until = now() + s * 1000; },
      get mark() { return st.phase === 'star' ? st.star : null; }, spots: allSpots, pickSpot,
    };
  }
  return { MEET, paint, build, make };
})();
