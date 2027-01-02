// The football ground: a pitch with two stands, and penalty shoot-outs on it for one, two or four players.
// Outside this file positions are "rug pixels"; the goal that is shot at is the western one.
const FOOTBALL = (() => {
  const X0 = 600, X1 = 1035, Y0 = 1632, Y1 = 1836, CY = (Y0 + Y1) / 2, SPOT = 710, MEET = { x: 790, y: CY, r: 5 };
  const WIDE = 4.7, HIGH = 3.1, BALL = .3;       // half the goal and its height (world units)
  const wx = px => MAP.wx(px), wz = py => MAP.wz(py), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function paint(ctx) {
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#4a9468' : '#55a274'; ctx.fillRect(576 + i * 40, 1612, 40.5, 244); }
    ctx.strokeStyle = '#f2f8f2'; ctx.fillStyle = '#f2f8f2'; ctx.lineWidth = 4; ctx.setLineDash([]);
    ctx.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
    const mid = (X0 + X1) / 2; ctx.beginPath(); ctx.moveTo(mid, Y0); ctx.lineTo(mid, Y1); ctx.stroke();
    ctx.beginPath(); ctx.arc(mid, CY, 34, 0, 7); ctx.stroke();
    for (const [x, s] of [[X0, 1], [X1, -1]]) {
      ctx.strokeRect(s > 0 ? x : x - 140, CY - 84, 140, 168); ctx.strokeRect(s > 0 ? x : x - 55, CY - 62, 55, 124);
      ctx.beginPath(); ctx.arc(x + s * 110, CY, 4, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = '#ffcf33'; ctx.beginPath(); ctx.arc(MEET.x, MEET.y, MEET.r * 10, 0, 7); ctx.stroke();
  }

  function build({ add, box, cyl, ball, solids, circle }) {
    for (const [px, s] of [[X0, -1], [X1, 1]]) {
      const x = wx(px), z = wz(CY), post = (h, a, b, c) => add(cyl(.12, .12, h, 8), 0xffffff, a, b, c);
      for (const d of [-WIDE, WIDE]) { post(HIGH, x, HIGH / 2, z + d); post(HIGH * .8, x + s * 1.9, HIGH * .4, z + d); circle(px, CY + d * 10, .3); }
      add(box(.24, .24, WIDE * 2 + .24), 0xffffff, x, HIGH, z);
      // the net: thin cords
      const cord = (w, h, d, a, b, c, tilt = 0) => { const m = add(box(w, h, d), 0xdfe6ea, a, b, c); m.rotation.z = tilt; };
      const slope = Math.atan2(HIGH * .2, 1.9), long = Math.hypot(1.9, HIGH * .2);
      for (let k = 0; k <= 12; k++) { const c = z - WIDE + k * WIDE / 6; cord(.03, HIGH * .8, .03, x + s * 1.9, HIGH * .4, c); cord(long, .03, .03, x + s * .95, HIGH * .9, c, -s * slope); }
      for (let k = 1; k <= 5; k++) { const h = HIGH * .8 * k / 5; cord(.03, .03, WIDE * 2, x + s * 1.9, h, z); for (const d of [-WIDE, WIDE]) cord(1.9, .03, .03, x + s * .95, h, z + d); }
    }
    // the stands: one behind the goal, one along the side
    const stand = (cx, cy, long, rows, dx, dy) => {
      const along = dx ? 'z' : 'x', deep = 1.45;
      for (let r = 0; r < rows; r++) {
        const x = wx(cx) + dx * deep * r, z = wz(cy) + dy * deep * r, h = .8 * (r + 1);
        add(dx ? box(deep, h, long) : box(long, h, deep), r % 2 ? 0x8a8f99 : 0x9aa0ab, x, h / 2, z);
        for (let k = 0, n = Math.floor(long / 1.25); k < n; k++) {
          if ((k * 7 + r * 5) % 5 === 0) continue;
          const o = -long / 2 + .7 + k * 1.25 + r % 2 * .3, a = along === 'x' ? x + o : x, c = along === 'z' ? z + o : z;
          add(box(.7, 1, .6), [0xd8362c, 0x2255c8, 0xf2cc1c, 0xf4f2ea, 0x35c43a, 0xe8762c][(k * 5 + r * 3) % 6], a, h + .5, c);
          add(ball(.3), [0xf0c8a0, 0x8a5a3c, 0xc98d62, 0x5a3b28][(k * 3 + r) % 4], a, h + 1.28, c);
        }
      }
      const half = (rows - 1) * deep / 2; solids.push({ x: wx(cx) + dx * half, z: wz(cy) + dy * half, hx: dx ? half + deep / 2 : long / 2, hz: dx ? long / 2 : half + deep / 2 });
    };
    stand(558, CY, 22, 4, -1, 0); stand((X0 + X1) / 2, 1866, 40, 3, 0, 1);
    for (const [px, py] of [[572, 1604], [572, 1862], [1064, 1604], [1062, 1862]]) {   // floodlights
      add(cyl(.18, .25, 9), 0x8f929e, wx(px), 4.5, wz(py)); add(box(1, 1.3, 2.2), 0xf6f2d8, wx(px), 9.2, wz(py)); circle(px, py, .3);
    }
  }

  // how much of the goal a keeper covers who dived `since` seconds ago: way is 1 (towards the south), 0 or -1
  const REACH = 2.9, ease = v => { const t = clamp(v, 0, 1); return t * (2 - t); };
  const leap = (way, since) => way * REACH * ease(since / .36);
  function holds(u, y, way, up, since) {
    const mid = leap(way, since);
    return Math.abs(u - mid) < (way ? 1.25 : .75) + BALL && (way ? (up ? y > .8 : y < 2) : y < (up ? HIGH : 2.3));
  }
  const inGoal = s => Math.abs(s.u) < WIDE - BALL && s.y < HIGH - BALL;

  function make(g) {
    const { scene, t, hint, sfx, name, me: self } = g, GX = wx(X0), SX = wx(SPOT), MZ = wz(CY), FAR = SX - GX;
    const BOT = 10, NONE = { id: 0, phase: 'idle', n: 0, rounds: 5, who: [], kicks: [[], []], shot: null, last: '' };
    const now = () => performance.now();
    const mat = (color, more) => new THREE.MeshLambertMaterial({ color, ...more });
    const ball = new THREE.Group(); ball.add(new THREE.Mesh(new THREE.IcosahedronGeometry(BALL, 2), mat(0xffffff)));
    for (const v of new THREE.IcosahedronGeometry(BALL * .93, 0).attributes.position.array.reduce((o, c, i) => { i % 3 ? o[o.length - 1].push(c) : o.push([c]); return o; }, [])) { const d = new THREE.Mesh(new THREE.SphereGeometry(BALL * .26, 8, 6), mat(0x1c1d24)); d.position.set(...v); ball.add(d); }
    ball.traverse(o => { o.castShadow = true; }); FUSE.group(ball); scene.add(ball);
    const aim = new THREE.Group(); for (const [r, w, color] of [[.55, .1, 0xffcf33], [.12, .12, 0xe0218a]]) aim.add(new THREE.Mesh(new THREE.RingGeometry(r - w, r, 24), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, depthTest: false }))); aim.rotation.y = Math.PI / 2; aim.renderOrder = 9; aim.visible = false; scene.add(aim);

    let st = NONE, own = false, until = 0, repeat = 0, flew = 0, showed = 0, target = { u: 0, y: 1.2 }, power = -1, held = false, sent = -1, dive = null, told = -1, botAt = 0, level = 1, called = 0, said = '', bots = [], was = {};
    const live = () => ['aim', 'fly', 'show'].includes(st.phase), sideOf = i => i % 2, seat = () => st.who.indexOf(self()), playing = () => live() && seat() >= 0;
    const roles = (n = st.n, who = st.who) => { const size = who.length / 2, turn = Math.floor(n / 2) % size, a = n % 2; return { kick: a + 2 * turn, keep: 1 - a + 2 * turn }; };
    const mine = r => playing() && roles()[r] === seat(), nameOf = key => key >= BOT ? t('cpuName') : key === self() ? t('you') : name(g.crew[key]);
    const goals = side => st.kicks[side].filter(v => v).length, teamName = side => st.who.filter((k, i) => sideOf(i) === side).map(nameOf).join(' + ');
    const tell = () => { if (g.online()) g.send({ t: 'pen', s: 'now', ...st, left: +((until - now()) / 1000).toFixed(2) }); repeat = now() + 500; };

    function change(next, left) {
      const old = st, fresh = next.id !== old.id, turn = fresh || next.n !== old.n; st = next; until = now() + left * 1000;
      if (fresh && live()) {
        clearBots(); bots = st.who.map((k, i) => g.body(i)); was = {};
        if (playing()) g.ready();
      }
      if (turn && st.phase === 'aim') {
        target = { u: 0, y: 1.2 }; power = -1; held = g.held(); dive = null; botAt = now() + 1500 + Math.random() * 1500; put(SX, BALL, 0);
        if (playing()) hint(t(mine('kick') ? 'penKick' : mine('keep') ? 'penKeep' : 'penWatch', { name: nameOf(st.who[roles().kick]) }));
      }
      if (st.phase === 'fly' && (turn || old.phase !== 'fly')) { flew = now(); power = -1; if (g.near(SX, MZ)) sfx.bump(.5); }
      if (st.phase === 'show' && (turn || old.phase !== 'show')) {
        showed = now(); if (old.phase !== 'fly') flew = now() - st.shot.T * 1000;
        if (g.near(SX, MZ)) { if (st.last === 'goal') { sfx.cheer(); } else sfx.bump(.3); }
      }
      if (st.phase === 'done' && old.phase !== 'done' && !fresh) { if (seat() >= 0) finish(); clearBots(); put(SX, BALL, 0); }
    }
    function clearBots() { for (const b of bots) b.visible = false; bots = []; }
    const set = (next, left) => { change({ ...st, ...next }, left); tell(); };
    const nextTurn = n => set({ phase: 'aim', n, shot: null, last: '' }, 15);
    function open(rounds, lv, from) {
      if (live()) return;
      const who = g.yard().slice(0, 4); if (!who.includes(from)) return;
      if (who.length % 2) who.push(BOT + who.length);
      own = true; level = lv; change({ id: 1 + Math.floor(Math.random() * 1e9), phase: 'aim', n: 0, rounds, who, kicks: [[], []], shot: null, last: '' }, 15); tell();
    }
    function kicked(n, shot) {   // the host sends it on its way
      if (st.phase !== 'aim' || n !== st.n) return;
      const keep = st.who[roles().keep];
      if (keep >= BOT) {
        const right = Math.random() < [.35, .55, .75][level], w = Math.abs(shot.u) < 1.5 ? 0 : Math.sign(shot.u), other = [-1, 0, 1].filter(v => v !== w);
        shot.bot = [right ? w : other[Math.floor(Math.random() * 2)], shot.y > 1.95 ? 1 : 0];
      }
      set({ phase: 'fly', shot }, shot.T + 1.2);
    }
    function judged(n, saved) {
      if (st.phase !== 'fly' || n !== st.n) return;
      const last = !inGoal(st.shot) ? 'miss' : saved ? 'save' : 'goal', side = st.n % 2;
      set({ phase: 'show', last, kicks: st.kicks.map((k, i) => i === side ? [...k, last === 'goal' ? 1 : 0] : k) }, 2.4);
    }
    function decided() {
      const n = st.n + 1, a = goals(0), b = goals(1), r = st.rounds;
      return n < r * 2 ? a > b + r - Math.floor(n / 2) || b > a + r - Math.ceil(n / 2) : n % 2 === 0 && a !== b;
    }
    function lead() {
      if (now() > repeat) tell();
      for (const [i, key] of st.who.entries()) if (key < BOT && key !== self() && !g.crew[key].linked) stand(i);
      if (!live()) return;
      const over = now() > until, { kick } = roles();
      if (st.phase === 'aim') {
        if (st.who[kick] >= BOT && now() > botAt) {   // where the computer aims
          const e = [1.6, 1, .6][level], u = (Math.random() < .5 ? -1 : 1) * (1.4 + Math.random() * 2.6) + (Math.random() - .5) * e;
          kicked(st.n, { u: +u.toFixed(2), y: +(.4 + Math.random() * 2.2 + (Math.random() < .07 * (3 - level) ? 1.4 : 0)).toFixed(2), T: +(.95 - level * .1).toFixed(2) });
        } else if (now() > until + 3000) kicked(st.n, { u: 0, y: 1, T: 1 });
      } else if (st.phase === 'fly') {
        const s = st.shot; if (s.bot && now() - flew > s.T * 1000) judged(st.n, holds(s.u, s.y, s.bot[0], s.bot[1], s.T - .08)); else if (over) judged(st.n, false);
      } else if (over) { if (decided()) set({ phase: 'done' }, 0); else nextTurn(st.n + 1); }
    }
    // the computer takes the place of whoever leaves
    function stand(i) {
      const who = st.who.map((k, j) => j === i ? BOT + i : k); if (!who.some(k => k < BOT)) return set({ phase: 'done' }, 0);
      const left = (until - now()) / 1000; botAt = now() + 1500;
      // a keeper who left with the ball in the air
      const shot = st.shot && st.phase === 'fly' && roles().keep === i ? { ...st.shot, bot: [0, 0] } : st.shot; set({ who, shot }, left);
    }
    function finish() {
      const side = sideOf(seat()), a = goals(side), b = goals(1 - side), won = a > b;
      g.result(t(won ? 'penWin' : 'penLose'), `${teamName(side)}  ${a}\n${teamName(1 - side)}  ${b}`); if (won) sfx.fanfare(); else sfx.chime();
      if (won) { MISSIONS.note('pen'); if (st.who.some((k, i) => k < BOT && sideOf(i) !== side)) MISSIONS.note('versus'); }
    }

    const whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
    const fair = s => s && Number.isFinite(s.u) && Math.abs(s.u) < 12 && Number.isFinite(s.y) && s.y >= 0 && s.y < 12 && Number.isFinite(s.T) && s.T >= .5 && s.T <= 1.5 && (s.bot === undefined || (Array.isArray(s.bot) && whole(s.bot[0], -1, 1) && whole(s.bot[1], 0, 1)));
    function hear(m, from) {
      if (m.s === 'ask') { if (g.leads() && [3, 5].includes(m.rounds) && whole(m.level, 0, 2)) open(m.rounds, m.level, from); return; }
      if (m.s === 'now') {
        if (from !== 0 || !whole(m.id, 1, 1e9) || !['aim', 'fly', 'show', 'done'].includes(m.phase) || !whole(m.n, 0, 500) || ![3, 5].includes(m.rounds) || !Number.isFinite(m.left)) return;
        if (!Array.isArray(m.who) || ![2, 4].includes(m.who.length) || !m.who.every(k => whole(k, 0, 3) || whole(k, BOT, BOT + 3))) return;
        if (!Array.isArray(m.kicks) || m.kicks.length !== 2 || !m.kicks.every(k => Array.isArray(k) && k.length < 260 && k.every(v => v === 0 || v === 1))) return;
        if ((m.phase === 'fly' || m.phase === 'show') && !fair(m.shot) || !['', 'goal', 'save', 'miss'].includes(m.last) || (m.phase === 'done' && m.id !== st.id)) return;
        own = false; if (st.left === m.id) return;   // left it
        return change({ id: m.id, phase: m.phase, n: m.n, rounds: m.rounds, who: m.who, kicks: m.kicks, shot: m.shot, last: m.last }, m.left);
      }
      if (!own || m.id !== st.id || !live()) return;
      const i = st.who.indexOf(from), r = roles(); if (i < 0) return;
      if (m.s === 'quit') stand(i);
      if (m.s === 'kick' && i === r.kick && fair(m.shot)) kicked(m.n, { u: m.shot.u, y: m.shot.y, T: m.shot.T });
      if (m.s === 'save' && i === r.keep) judged(m.n, m.v === true);
    }
    function quit() {
      if (!playing()) return;
      const i = seat(), id = st.id; g.hold(false);
      if (own) { stand(i); } else { g.send({ t: 'pen', s: 'quit', id }); clearBots(); st = { ...NONE, left: id }; }
      showAll();
    }
    function lost(from) { if (!live()) return; if (own) { const i = st.who.indexOf(from); if (i >= 0) stand(i); } else if (from === 0) stop(); }
    function stop() { clearBots(); st = NONE; put(SX, BALL, 0); }

    // ---------- one frame ----------
    function put(x, y, u) { ball.position.set(x, y, MZ + u); }
    function fly() {
      const s = st.shot, a = (now() - flew) / 1000 / s.T;
      if (a < 1 || (st.phase === 'fly' && a < 1.12)) return put(SX - FAR * a, Math.max(BALL, BALL + (s.y - BALL) * a + (.5 + s.T * .7) * 4 * a * (1 - a) * .5), s.u * a);
      const b = st.phase === 'show' ? (now() - showed) / 1000 : 0;
      if (st.last === 'save') put(GX + .6 + Math.min(4, b * 5), Math.max(BALL, s.y + b * 2 - b * b * 9), s.u + Math.sign(s.u || 1) * b * 1.6);
      else if (st.last === 'miss') put(GX - 1.4 - Math.min(9, b * 9), Math.max(s.y > HIGH - BALL ? BALL + 3.6 : BALL, s.y + b - b * b * 6), s.u * (1 + b * .2));
      else put(GX - 1.55, Math.max(BALL, s.y - b * b * 9), s.u);
      ball.rotation.z += .1;
    }
    // where somebody stands and what they are doing
    function pose(i, m, d) {
      const r = roles(), swing = (v, side) => g.pose(m, v, side); let x, z, yaw = -Math.PI / 2, roll = 0, y = 0;
      if (i === r.keep) {
        x = GX + .35; z = MZ; yaw = Math.PI / 2;
        if (d) { const s = (now() - d.at) / 1000, k = ease(s / .36); z += leap(d.way, s); y = d.way ? (d.up ? 1.5 : .35) * Math.sin(Math.min(1, s / .5) * Math.PI * .75) : d.up ? 1.1 * Math.sin(Math.min(1, s / .5) * Math.PI) : 0; roll = -d.way * k * (d.up ? 1 : 1.35); g.pose(m, 0, true); } else swing(0);
      } else if (i === r.kick) {
        const s = st.phase === 'aim' ? -1 : (now() - flew) / 1000; x = SX + (s < 0 ? 1.7 : 1.7 - Math.min(1, s * 6) * 1); z = MZ + .5; swing(s >= 0 && s < .45 ? Math.sin(s / .45 * Math.PI) * 1.6 : 0);
      } else { x = wx(745); z = MZ + (sideOf(i) ? -8.4 : 8.4); yaw = -Math.PI / 2; const happy = st.phase === 'show' && (st.last === 'goal') === (sideOf(i) === st.n % 2); y = happy ? Math.abs(Math.sin(now() / 130)) * .5 : 0; swing(0); }
      return { x, y, z, yaw, roll };
    }
    function drive(dt, keys) {   // this player's own part in it
      const i = seat();
      if (mine('kick') && st.phase === 'aim' && sent !== st.id + st.n / 1000) {
        target.u = clamp(target.u + ((keys.left ? 1 : 0) - (keys.right ? 1 : 0)) * 5 * dt, -5.3, 5.3); target.y = clamp(target.y + ((keys.up ? 1 : 0) - (keys.down ? 1 : 0)) * 3 * dt, .3, 3.6);
        const down = g.held(), late = now() > until;
        if (!down) held = false;
        if (down && !held && power < 0) power = 0;
        if (power >= 0 && down) power += dt / 1.1;
        if ((power >= 0 && !down) || late) {
          const p = power < 0 ? .6 : strength(); sent = st.id + st.n / 1000;
          const wild = Math.max(0, p - .88), shot = { u: +(target.u + (Math.random() - .5) * (.3 + wild * 8)).toFixed(2), y: +Math.max(.3, target.y + (Math.random() - .5) * .2 + wild * 16).toFixed(2), T: +(1.25 - .6 * p).toFixed(3) };
          power = -1; if (own) kicked(st.n, shot); else g.send({ t: 'pen', s: 'kick', id: st.id, n: st.n, shot });
        }
      }
      if (mine('keep')) {
        const way = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
        if (dive && st.phase === 'aim' && now() - dive.at > 1300) dive = null;   // too early: up again
        if (!way && !keys.up) held = false;
        if (!dive && !held && (way || keys.up) && st.phase !== 'show') { dive = { way, up: keys.up, at: now() }; held = true; }
        else if (dive && now() - dive.at < 200) { dive.up ||= keys.up; dive.way ||= way; }
        if (st.phase === 'fly' && told !== st.id + st.n / 1000 && now() - flew > st.shot.T * 1000) {
          told = st.id + st.n / 1000; const s = st.shot, v = holds(s.u, s.y, dive ? dive.way : 0, dive ? dive.up : false, dive ? (now() - dive.at) / 1000 : 0);
          if (own) judged(st.n, v); else g.send({ t: 'pen', s: 'save', id: st.id, n: st.n, v });
        }
      }
      if (live()) g.place(pose(i, g.myBody(), mine('keep') ? dive : null));
    }
    const strength = () => { const v = power % 2; return v > 1 ? 2 - v : v; };
    function update(dt) {
      if (live() && !own && !g.online()) stop();
      if (live() && own) lead();
      if (live()) {
        if (st.phase !== 'aim') fly();
        st.who.forEach((key, i) => {
          const b = bots[i]; if (!b) return; b.visible = key >= BOT; if (key < BOT) return;
          const s = st.shot, d = s && s.bot ? { way: s.bot[0], up: !!s.bot[1], at: flew + 80 } : null, p = pose(i, b, d && now() > d.at ? d : null);
          b.position.set(p.x, p.y, p.z); b.rotation.set(0, p.yaw, 0, 'YXZ'); b.rotateZ(p.roll * (Math.cos(p.yaw - Math.PI / 2) > 0 ? -1 : 1));
        });
      }
      showAll();
    }
    // everybody looks at the goal from behind the ball
    function camera(cam) {
      const wide = Math.tan(cam.fov * Math.PI / 360) * cam.aspect, back = clamp(6.2 / wide, FAR + 5, 34);
      cam.position.set(GX + back, 3 + back * .085, MZ); cam.lookAt(GX, 1.9 - Math.max(0, back - 18) * .05, MZ); return cam;
    }

    // ---------- on the screen ----------
    function showAll() {
      const on = playing(), p = g.player(), kick = on && mine('kick') && st.phase === 'aim' && sent !== st.id + st.n / 1000;
      g.hide('penHud', !on); g.hide('kick', !kick); g.hide('power', !(kick && power >= 0)); aim.visible = kick;
      if (kick) { aim.position.set(GX + .1, target.y, MZ + target.u); if (power >= 0) g.bar(strength()); }
      if (on) {
        const row = side => { const n = Math.max(st.rounds, st.kicks[0].length, st.kicks[1].length), k = st.kicks[side].slice(-5), from = Math.max(0, st.kicks[side].length - 5); return `${teamName(side)}  ${goals(side)}\n${k.map(v => v ? '⚽' : '❌').join('')}${'▫️'.repeat(Math.max(0, Math.min(5, n - from) - k.length))}`; };
        g.write('penScore', row(sideOf(seat())) + '\n' + row(1 - sideOf(seat())));
        const left = Math.ceil((until - now()) / 1000); g.write('penTime', st.phase === 'aim' && st.who[roles().kick] < BOT ? '⏱ ' + Math.max(0, left) : '');
        g.write('penRole', t(mine('kick') ? 'roleKick' : mine('keep') ? 'roleKeep' : 'roleWatch') + (st.n >= st.rounds * 2 ? '\n' + t('sudden') : ''));
      }
      const word = on && st.phase === 'show' ? t('pen_' + st.last) : ''; if (word !== said) { said = word; } if (word) g.count(word);
      const here = !on && !!p && p === g.walker() && Math.hypot(p.x - wx(MEET.x), p.z - MZ) < MEET.r && g.mayStart(); g.hide('pen', !here);
      const there = g.yard(), others = g.linked();
      if (here) {
        const n = there.length, busy = live();
        g.write('penSays', t('penPlace') + '\n' + (busy ? t('duelBusy') : (g.online() ? ['✅ ' + t('you'), ...others.map(f => there.includes(f.seat) ? '✅ ' + name(f) : t('duelWait', { name: name(f) }))].join('\n') + '\n' : '') + t('pen' + Math.min(4, n))));
        g.hide('penRivals', busy || n % 2 === 0); g.hide('penStart', busy); g.write('penLevel', '🤖 ' + t('level' + level_));
      }
      const calls = others.filter(f => there.includes(f.seat));
      if (!live() && calls.length > called && p && !here && !g.busy()) hint(t('penCalled', { name: name(calls[calls.length - 1]) }));
      called = calls.length;
    }
    let level_ = 1;
    function ask(rounds) { if (g.leads()) open(rounds, level_, self()); else g.send({ t: 'pen', s: 'ask', rounds, level: level_ }, 0); }
    put(SX, BALL, 0);
    return {
      update, drive, camera, hear, quit, lost, ask, holds, ball, cycle() { level_ = (level_ + 1) % 3; },
      get live() { return live(); }, get playing() { return playing(); }, get state() { return st; }, get target() { return target; }, get kicking() { return mine('kick'); }, get keeping() { return mine('keep'); }, get power() { return power; }, get dive() { return dive; }, get left() { return (until - now()) / 1000; }, set left(v) { until = now() + v * 1000; },
    };
  }
  return { MEET, paint, build, make };
})();
