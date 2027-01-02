// Plays the missions of missions.js: what stands about in the land for them, whoever comes along, the lessons and games on the
// screen, and the sheet with the whole list. Everything stays on this device: in a game with friends each has a sheet of their own.
const QUESTS = (() => {
  const { all: MAIN, list: LIST, extras: EXTRAS, REGIONS } = MISSIONS, wx = MAP.wx, wz = MAP.wz, SEEN = 130, FRIENDS = 5;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.floor(Math.random() * a.length)], far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const shuffled = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const PANEL = ['quiz', 'memory', 'timing'], FOOT = [...PANEL, 'race', 'hide'];
  const onFoot = m => m.ride === 'foot' || FOOT.includes(m.k), begun = m => m.k !== 'event' && m.k !== 'visit' && m.k !== 'tour' || m.with !== undefined;

  // g is what the game lends: see where it is made in game.js
  function make(g) {
    const { scene, sfx, t, rooms } = g, L = g.lang === 'es' ? 1 : 0, $ = id => document.getElementById(id);
    const write = (id, text) => { const e = $(id); if (e.textContent !== text) e.textContent = text; }, hide = (id, on) => { const e = $(id); if (e.hidden !== on) e.hidden = on; };

    // ---------- what has been done ----------
    const done = new Set(), count = {}, seen = {}, known = new Set(LIST.map(m => m.id)); let dirty = false, saveIn = 0;
    try {
      const s = JSON.parse(g.store.get('missions')) || {};
      for (const id of s.done || []) if (known.has(id)) done.add(id);
      for (const [id, v] of Object.entries(s.count || {})) if (known.has(id) && Number.isFinite(v)) count[id] = v;
      for (const [id, v] of Object.entries(s.seen || {})) if (known.has(id) && Array.isArray(v)) seen[id] = v;
    } catch {}
    const save = () => { dirty = false; g.store.set('missions', JSON.stringify({ done: [...done], count, seen })); };
    const score = () => MAIN.filter(m => done.has(m.id)).length;
    const waiting = [];   // what was done while nothing may pop up
    let opened = score() >= SPACE.NEED, packed = score() >= PARACHUTE.NEED;   // the space center, and the parachute
    function finish(m) {
      if (done.has(m.id)) return;
      done.add(m.id); delete count[m.id]; delete seen[m.id]; save(); waiting.push(m); listing = true; if (m.end) g.hint(m.end[L]);
      if (run && run.m === m) { cheer(); end(true); } const p = m.npc && folkOf(m); if (p) p.hop = 2.4;
      paintButton();
    }
    function told(what, value) {
      for (const m of LIST) {
        if (m.k !== 'event' || m.on !== what || done.has(m.id) || (m.with !== undefined && !(run && run.m === m)) || (m.min !== undefined && !(value >= m.min))) continue;
        if (m.different) { const s = seen[m.id] ||= []; if (!s.includes(value)) { s.push(value); dirty = listing = true; } if (s.length >= m.need) finish(m); }
        else if (m.need) { count[m.id] = (count[m.id] || 0) + value; dirty = listing = true; if (count[m.id] >= m.need) finish(m); }
        else finish(m);
      }
    }
    MISSIONS.listen(told);
    const progress = m => m.k === 'tour' ? [(seen[m.id] || []).length, spotsOf(m).length] : m.k === 'event' && m.need ? [Math.floor(m.different ? (seen[m.id] || []).length : count[m.id] || 0), m.need] : null;

    // ---------- where it all is ----------
    const px = o => [o.x * 10 + MAP.W / 2, o.z * 10 + MAP.H / 2], roomOf = key => rooms.rooms.find(r => r.key === key), doorOf = r => rooms.doors[r.n];
    // the Moon has a ground, stones and no water of its own
    const up = o => g.up(o), W = m => m.moon ? g.moon : g;
    // the nearest place to the one that was meant where there is room: on land, off the street and clear of everything, or in the water, or in the street
    function settle(x0, y0, m = {}, room = m.streets ? 3 : onFoot(m) ? 1.5 : 2.6) {
      const a = wx(x0), b = wz(y0);
      for (let i = 0; i < 900; i++) {
        const d = .8 * Math.sqrt(i), x = a + Math.cos(i * 2.39996) * d, z = b + Math.sin(i * 2.39996) * d;
        const w = W(m); if ((m.wet ? w.wet(x, z) : !w.wet(x, z) && (m.lot || m.k === 'visit' || w.road(x, z) === !!m.streets)) && w.clear(x, z, room)) return { x, z, y: m.wet ? 0 : w.ground(x, z), off: d };
      }
      return { x: a, z: b, y: W(m).ground(a, b), off: 99 };
    }
    const places = new Map();
    const keep = (m, what, f) => { const k = m.id + what; if (!places.has(k)) places.set(k, f()); return places.get(k); };
    // inside a building: away from the furniture, the door, its own plaything and the other missions there
    function inside(m) {
      return keep(m, 'room', () => {
        const r = roomOf(m.room), taken = LIST.filter(o => o.room === m.room && places.has(o.id + 'room')).map(o => places.get(o.id + 'room'));
        for (let i = 0; i < 300; i++) {
          const d = .3 * Math.sqrt(i), o = { x: r.x + Math.cos(i * 2.4) * d, y: rooms.Y, z: r.z + Math.sin(i * 2.4) * d };
          if (Math.hypot(o.x - r.x - r.spot[0], o.z - r.z - r.spot[1]) < 2.8 || (Math.abs(o.x - r.x) < 2.4 && o.z - r.z > r.d / 2 - 3.2) || taken.some(q => far(q, o) < 3) || rooms.keep({ ...o })) continue;
          return o;
        }
        return { x: r.x, y: rooms.Y, z: r.z };
      });
    }
    const startOf = m => Array.isArray(m.at) ? keep(m, 'at', () => settle(m.at[0], m.at[1], m.k === 'collect' ? { ...m, wet: false } : m.k === 'visit' && !m.ride ? { ...m, ride: 'foot' } : m)) : nearest(m);
    // one that begins wherever there is a helicopter
    const nearest = m => { const me = g.followed(); if (!m.at || m.k === 'event' || !me) return null; const all = g.near(m.at).map(([x, y]) => ({ x: wx(x), z: wz(y) })), o = all.sort((a, b) => far(a, me) - far(b, me))[0]; return o ? { ...o, y: g.top(o.x, o.z), off: 0 } : null; };
    const spotsOf = m => keep(m, 'spots', () => {
      if (m.spots === 'homes') return g.homes().map(h => ({ x: h.x, z: h.z, y: h.y, off: 0 }));
      if (m.k === 'tour') return m.spots.map(([x, y]) => ({ x: wx(x), z: wz(y), y: g.ground(wx(x), wz(y)), off: 0 }));
      return (m.stops || m.course || m.spots || []).map(([x, y]) => m.deck ? { x: wx(x), z: wz(y), y: g.deck(wx(x), wz(y)), off: 0 } : settle(x, y, m));
    });
    const bringTo = m => keep(m, 'bring', () => settle(m.bring[0], m.bring[1], { ride: m.ride, moon: m.moon, lot: m.moon })), goalOf = m => keep(m, 'to', () => settle(m.to[0], m.to[1], { ride: 'foot' }));
    // where to go for it, in rug pixels; what there is several of, the nearest
    function wayTo(m) {
      const me = g.followed(), [x, y] = me ? px(me) : [980, 946]; if (m.moon) return g.pad;   // that way there
      if (Array.isArray(m.at)) return px(startOf(m));
      if (m.room) return px(doorOf(roomOf(m.room)));
      if (m.k === 'tour') { const s = seen[m.id] || [], left = spotsOf(m).filter((_, i) => !s.includes(i)); return left.length ? px(left.reduce((p, q) => Math.hypot(wx(x) - q.x, wz(y) - q.z) < Math.hypot(wx(x) - p.x, wz(y) - p.z) ? q : p)) : null; }
      const many = typeof m.at === 'string' ? g.near(m.at) : []; return many.length ? many.reduce((p, q) => Math.hypot(q[0] - x, q[1] - y) < Math.hypot(p[0] - x, p[1] - y) ? q : p) : null;
    }

    // ---------- what stands about ----------
    const faces = new Map(), shown = new Map(), spare = { mark: [], item: [] }, gold = new THREE.MeshBasicMaterial({ color: 0xffcf33, side: THREE.DoubleSide, transparent: true, opacity: .85 });
    const beamLook = new THREE.MeshBasicMaterial({ color: 0xffcf33, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false });
    const ringShape = new THREE.RingGeometry(1.15, 1.5, 28), beamShape = new THREE.CylinderGeometry(.55, .9, 46, 14, 1, true);
    function face(icon, disc) {
      const key = icon + disc; if (faces.has(key)) return faces.get(key);
      const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d');
      if (disc) { k.beginPath(); k.arc(64, 64, 58, 0, 7); k.fillStyle = '#fff'; k.fill(); k.lineWidth = 9; k.strokeStyle = '#ffcf33'; k.stroke(); }
      k.font = `${disc ? 66 : 96}px system-ui, sans-serif`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = '#14233a'; k.fillText(icon, 64, 70);
      const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.SpriteMaterial({ map, transparent: true, fog: false }); faces.set(key, m); return m;
    }
    function newMark(kind) {
      const o = new THREE.Group(), pic = new THREE.Sprite(face('⭐', true)), ring = new THREE.Mesh(ringShape, gold), beam = new THREE.Mesh(beamShape, beamLook);
      ring.rotation.x = -Math.PI / 2; ring.position.y = .12; beam.position.y = 23; o.add(pic, ring, beam); scene.add(o); return Object.assign(o, { pic, ring, beam, kind });
    }
    let time = 0, lookIn = 0;
    // one list of all there is to see: { key, icon, x, y, z, item, beam }
    function put(wanted) {
      const now = new Set();
      for (const w of wanted) {
        const kind = w.item ? 'item' : 'mark'; let o = shown.get(w.key); now.add(w.key);
        if (!o) { o = spare[kind].pop() || newMark(kind); o.visible = true; o.pic.material = face(w.icon, !w.item); shown.set(w.key, o); }
        o.at = w; o.beam.visible = !!w.beam; o.position.set(w.x, w.y, w.z); o.ring.scale.setScalar(w.item ? .6 : w.wide ? 2.2 : 1);
      }
      for (const [k, o] of shown) if (!now.has(k)) { o.visible = false; spare[o.kind].push(o); shown.delete(k); }
    }
    const eye = new THREE.Vector3();
    function dance(cam) {
      const wide = cam && cam.isOrthographicCamera;
      for (const o of shown.values()) {
        const w = o.at, d = cam ? eye.setFromMatrixPosition(cam.matrixWorld).distanceTo(o.position) : 20;
        const size = wide ? 4 : w.item ? clamp(d * .05, 1, 2.6) : clamp(d * .05, 1.1, 7);
        o.pic.scale.setScalar(size); o.pic.position.y = (w.item ? .9 : w.high || 3.1) + size * .5 - .5 + Math.sin(time * 2.4 + o.id) * .12; o.ring.rotation.z = time * .6;
      }
    }

    // ---------- whoever comes along ----------
    // `mode`: wait (at the start, waving), with (stays near you), stand (where it has been put), run (to `goal`), gone
    const bud = { n: -1, mode: 'gone', mesh: null, x: 0, y: 0, z: 0, yaw: 0, stride: 0, swing: 0, v: 0, goal: null, jig: null, hop: 0, stuck: 0, leave: 0 };
    const freeOne = n => { const busy = g.busyOnes(); for (let i = 0; i < FRIENDS; i++) if (!busy.has((n + i) % FRIENDS)) return (n + i) % FRIENDS; return n; };
    const castOf = m => run && run.m === m ? bud.n : freeOne(m.with), nameOf = n => ETHAN.people[n].name;
    const title = m => m.t[L].replace('{who}', () => m.with === undefined ? '' : nameOf(castOf(m))), textOf = m => m.d[L].replace('{who}', () => m.with === undefined ? '' : nameOf(castOf(m)));
    function cast(n, o, mode) {
      if (bud.n !== n || !bud.mesh) { if (bud.mesh) bud.mesh.visible = false; bud.n = n; bud.mesh = g.walker(n); }
      Object.assign(bud, { x: o.x, y: o.y, z: o.z, yaw: o.yaw ?? bud.yaw, mode, goal: null, jig: null, stuck: 0, leave: 0 }); bud.mesh.visible = true;
    }
    function away(puff = true) { if (bud.mode === 'gone') return; bud.mode = 'gone'; if (bud.mesh) { if (puff && bud.mesh.visible) toss('💨', bud, bud, 1.2, .6); bud.mesh.visible = false; } }
    const face2 = (o, to, k = 1) => { const a = Math.atan2(to.x - o.x, to.z - o.z) - o.yaw; o.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * k; };
    // somewhere beside o that is free
    function beside(o, gap, turn = 2.2) { for (const a of [turn, -turn, turn + 1, -turn - 1, Math.PI, 0, 1, -1]) { const q = { x: o.x + Math.sin(o.yaw + a) * gap, y: o.y, z: o.z + Math.cos(o.yaw + a) * gap }; if (!g.bump({ ...q })) return q; } return { x: o.x, y: o.y, z: o.z }; }
    function stepTo(goal, pace, dt, stop = .3) {
      const d = far(bud, goal); if (d < stop) return d;
      face2(bud, goal, 1 - Math.exp(-dt * 10)); const go = Math.min(d, pace * dt), a = Math.atan2(goal.x - bud.x, goal.z - bud.z); bud.x += Math.sin(a) * go; bud.z += Math.cos(a) * go; g.bump(bud);
      bud.v = pace; const left = far(bud, goal); bud.stuck = d - left < go * .3 ? bud.stuck + dt : 0; return left;
    }
    function moveBud(dt, me) {
      if (bud.mode === 'gone' || !bud.mesh) return;
      const m = bud.mesh; bud.v = 0;
      if (bud.leave > 0 && (bud.leave -= dt) <= 0) return away();
      if (bud.mode === 'with') {
        const ride = g.seat(m); m.visible = true;
        if (ride) { Object.assign(bud, { x: me.x, y: me.y, z: me.z, yaw: me.yaw }); m.visible = ride === 'seen'; return; }   // sits in or on whatever you are in
        const d = far(bud, me);
        if (d > 26 || Math.abs(bud.y - (me.y || 0)) > 12 || bud.stuck > 1.5) { Object.assign(bud, beside({ x: me.x, y: me.y || 0, z: me.z, yaw: me.yaw }, 2, Math.PI - .6)); bud.stuck = 0; }
        else if (bud.fetch) { if (stepTo(bud.fetch, 8, dt) < 1.4 || bud.stuck > 1) { const o = bud.fetch; bud.fetch = null; bud.stuck = 0; if (run && !o.got) grab(o, true); } }
        else if (d > 2.6) stepTo({ x: me.x - Math.sin(me.yaw) * 2 + Math.cos(me.yaw) * 1.4, z: me.z - Math.cos(me.yaw) * 2 - Math.sin(me.yaw) * 1.4 }, clamp(d * 2.2, 3, 12), dt, .5);
      } else if (bud.mode === 'run' && bud.goal) { stepTo(bud.goal, bud.pace, dt); if (bud.stuck > .8) { const a = Math.atan2(bud.goal.x - bud.x, bud.goal.z - bud.z); bud.x += Math.sin(a) * 3; bud.z += Math.cos(a) * 3; bud.stuck = 0; } }
      else if (me && (bud.mode === 'wait' || bud.look)) face2(bud, me, 1 - Math.exp(-dt * 5));
      bud.y = g.surface(bud.x, bud.z, bud.y); const wet = bud.y > -30 ? g.wade(bud.x, bud.z, bud.y) : 0, swims = wet >= 1;
      bud.stride += dt * bud.v * 1.6; bud.swing += ((bud.v ? Math.sin(bud.stride) * clamp(bud.v / 6, .6, 1.4) : 0) - bud.swing) * (1 - Math.exp(-dt * 14));
      if (bud.hop > 0) bud.hop = Math.max(0, bud.hop - dt);
      const lifted = bud.hop > 0 ? Math.abs(Math.sin(bud.hop * 8)) * .8 : up(bud) && bud.v ? Math.abs(Math.sin(bud.stride * .28)) * 1.5 : 0;
      if (swims) { m.position.set(bud.x, bud.y - 2.3 * m.scale.y * 1.2, bud.z); m.rotation.set(bud.v ? .9 : .15, bud.yaw, 0, 'YXZ'); ETHAN.swim(m, time, !!bud.v); return; }
      m.position.set(bud.x, bud.y + lifted - wet * 4.1 * m.scale.y * .6, bud.z); m.rotation.set(0, bud.yaw, 0); ETHAN.pose(m, bud.swing); jig(m, bud.jig, dt);
      const arm = m.userData.arms[0]; if (bud.mode === 'wait') arm.rotation.x = -2.5 + Math.sin(time * 7) * .35; else if (bud.hop > 0) for (const a of m.userData.arms) a.rotation.x = -2.6;
    }
    // a step of a dance: 0 left, 1 up, 2 down, 3 right
    function jig(m, j, dt) {
      if (!j) return; j.t += dt; const u = j.t / .45; if (u > 1) return; const s = Math.sin(u * Math.PI), side = j.n === 0 ? 1 : j.n === 3 ? -1 : 0, y = m.rotation.y;
      m.position.x += Math.cos(y) * side * s * .9; m.position.z -= Math.sin(y) * side * s * .9; m.position.y += j.n === 1 ? s * .9 : j.n === 2 ? -s * .25 : s * .25; for (const a of m.userData.arms) a.rotation.x = j.n === 1 ? -2.8 * s : -1.2 * s;
    }
    function cheer() { if (bud.mode === 'gone') return; bud.hop = 2.4; bud.look = true; bud.fetch = null; if (!g.seat(bud.mesh)) bud.mode = 'stand'; bud.leave = 4; }

    // ---------- the people who have something for you to do ----------
    // They stand beside the place where it begins, wave, and stay about when it is done. Riders wait at the stops of a drive.
    const freeBy = (o, d, near, ok) => { for (let i = 0; i < 60; i++) { const a = i * 2.4 + .8, r = d + (i / 60) * near, q = { x: o.x + Math.sin(a) * r, y: o.y, z: o.z + Math.cos(a) * r }; if (ok(q)) return q; } return { x: o.x + d, y: o.y, z: o.z }; };
    function postOf(m) {
      return keep(m, 'npc', () => {
        if (!m.room) { const o = startOf(m), q = freeBy(o, onFoot(m) || m.k === 'visit' ? 2.5 : 5.6, m.streets ? 16 : 5, q => !W(m).wet(q.x, q.z) && (m.lot || m.k === 'visit' || !W(m).road(q.x, q.z)) && W(m).clear(q.x, q.z, .8)); return { ...q, y: W(m).ground(q.x, q.z), to: o }; }
        const r = roomOf(m.room), all = LIST.filter(o => o.room === m.room && begun(o) && !Array.isArray(o.at)).map(inside), o = inside(m);
        return { ...freeBy(o, 2.5, 1.6, q => !rooms.keep({ ...q }) && !(Math.abs(q.x - r.x) < 2.2 && q.z - r.z > r.d / 2 - 3) && all.every(s => s === o || far(s, q) > 2.4)), to: o };
      });
    }
    const folk = [...LIST.filter(m => m.npc).map(m => ({ key: m.npc, m, at: () => postOf(m), on: () => true })),
      ...LIST.filter(m => m.riders).flatMap(m => m.riders.map((key, i) => ({ key, m, on: () => !!run && run.m === m && run.step <= i, at: () => keep(m, 'rider' + i, () => { const o = spotsOf(m)[i], q = freeBy(o, 5, 5, q => !g.wet(q.x, q.z) && !g.road(q.x, q.z) && g.clear(q.x, q.z, .8)); return { ...q, y: g.ground(q.x, q.z), to: o }; }) })))];
    const folkOf = m => folk.find(p => p.m === m && m.npc === p.key && p.spot);
    function moveFolk(dt, me) {
      g.circles.length = 0;
      for (const p of folk) {
        const far1 = !p.m.room && Array.isArray(p.m.at) && p.key === p.m.npc && distant(p.m, me), s = !far1 && p.on() ? p.at() : null, d = s ? far(s, me) : 1e9;
        if (d > 110 || ((me.y || 0) < -80) !== (s.y < -80) || up(me) !== up(s)) { if (p.mesh) p.mesh.visible = false; continue; }
        if (!p.spot) { p.spot = s; Object.assign(p, { x: s.x, y: s.y, z: s.z, sway: Math.random() * 9, wave: 0, hop: 0, yaw: Math.atan2(s.to.x - s.x, s.to.z - s.z) }); p.home = p.yaw; p.mesh = g.folk(p.key); }
        const m = p.mesh, near = d < 16; m.visible = true; g.circles.push({ x: p.x, y: p.y, z: p.z, r: .5 });
        p.sway += dt; const turn = (near ? Math.atan2(me.x - p.x, me.z - p.z) : p.home) - p.yaw; p.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 5)); p.hop = Math.max(0, p.hop - dt);
        const risen = p.hop ? Math.abs(Math.sin(p.hop * 8)) * .7 : 0; m.position.set(p.x, p.y + risen, p.z); m.rotation.set(0, p.yaw, 0); ETHAN.pose(m, Math.sin(p.sway * 1.6) * .07);
        // holds still what is in one hand, and waves with the other
        p.wave += ((d < 30 && d > 3.4 && !run && !done.has(p.m.id) || p.key !== p.m.npc ? 1 : 0) - p.wave) * (1 - Math.exp(-dt * 6)); const [left, right] = m.userData.arms; left.rotation.x = Math.sin(p.sway * 1.6) * .03;
        if (risen) left.rotation.x = right.rotation.x = -2.6; else if (p.wave > .02) right.rotation.x = -2.75 * p.wave + Math.sin(p.sway * 9) * .28 * p.wave; jig(m, p.jig, dt);
      }
    }

    // little pictures that fly through the air
    const flying = [], idle = [];
    function toss(icon, a, b, high = 3, secs = .7, big = 1.2) {
      const sp = idle.pop() || (() => { const s = new THREE.Sprite(face(icon, false)); scene.add(s); return s; })();
      sp.material = face(icon, false); sp.visible = true; sp.scale.setScalar(big); flying.push({ sp, a: { x: a.x, y: (a.y || 0) + 1.6, z: a.z }, b: { x: b.x, y: (b.y || 0) + 1.6, z: b.z }, high, secs, t: 0 });
    }
    function fly(dt) { for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i], u = Math.min(1, (f.t += dt) / f.secs); f.sp.position.set(f.a.x + (f.b.x - f.a.x) * u, f.a.y + (f.b.y - f.a.y) * u + Math.sin(u * Math.PI) * f.high, f.a.z + (f.b.z - f.a.z) * u); if (u >= 1) { f.sp.visible = false; idle.push(f.sp); flying.splice(i, 1); } } }

    // ---------- playing one of them ----------
    let run = null, offer = null, resting = 0, stays = {}, party = -1;
    // can it be done the way one is under way? how: foot, car, bike, heli, plane, moto, jet, train, or '' while something else has one
    const suits = (m, how) => !how ? false : m.ride === 'heli' || m.ride === 'rover' ? how === m.ride : m.ride === 'car' ? how === 'car' || how === 'bike' : onFoot(m) ? how === 'foot' : how !== 'train';
    const level = (o, me) => Math.abs((o.y || 0) - (me.y || 0)) < 5, near = (o, me, d) => far(o, me) < d && level(o, me);
    const distant = (m, me) => up(me) !== !!m.moon || Array.isArray(m.at) && Math.hypot(wx(m.at[0]) - me.x, wz(m.at[1]) - me.z) > (m.moon ? 400 : SEEN + 60);   // not worth looking for its exact place yet
    const startAt = m => m.room && !(m.k === 'visit' && m.with !== undefined) ? inside(m) : startOf(m);
    function begin(m) {
      const me = g.followed(); offer = null; stays = {};
      run = { m, age: 0, got: 0, step: 0, misses: 0 }; sfx.chime(); g.clearKeys();
      if (m.with !== undefined) { const n = freeOne(m.with), here = bud.mode === 'wait' && bud.n === n; cast(n, here ? bud : beside(me, 2.2), 'with'); bud.fetch = null; bud.look = false; run.help = 9; }
      if (m.k === 'collect') { run.items = spotsOf(m).map((o, i) => ({ ...o, i, icon: m.items ? m.items[i % m.items.length] : m.item, got: false })); }
      if (m.k === 'run') { run.stops = spotsOf(m); run.total = run.left = m.free ? Infinity : limit(m, startAt(m) || me, run.stops); lead(run.stops[0]); }
      if (m.k === 'visit' && m.to) lead(goalOf(m)); else if (m.k === 'visit' && m.room) lead({ ...doorOf(roomOf(m.room)), y: 0 });
      if (m.k === 'event' && m.with !== undefined) run.quiet = true;
      if (m.k === 'race') { run.course = spotsOf(m); run.wait = 3; run.said = -1; run.his = 0; const q = beside(g.ethan, 2, Math.PI / 2); cast(bud.n, { ...q, yaw: g.ethan.yaw }, 'stand'); }
      if (m.k === 'hide') hideAway();
      if (PANEL.includes(m.k)) openPanel();
      lookIn = 0; paintTask();
    }
    // as long as the way takes at an easy pace, and a while for each stop
    function limit(m, from, stops) { let sum = 0, at = from; for (const s of stops) { sum += m.ride === 'heli' ? far(at, s) * 1.1 / 20 + 22 : Math.max(far(at, s), m.moon ? 0 : g.wayLong(px(at), px(s))) / (m.ride === 'foot' ? 5 : m.moon ? 8 : 15) + 9; at = s; } return Math.round(sum + 12); }
    const markOf = (m, i) => m.last && i === m.stops.length - 1 ? m.last : m.mark;
    const lead = o => g.lead(o && !up(o) ? px(o) : null);
    function end(won) {
      if (!run) return; const m = run.m; run = null; resting = 1.2; lead(null); g.count(null); closePanel(); hide('task', true); lookIn = 0;
      if (!won) { bud.leave = .1; if (bud.mode !== 'gone') bud.mode = 'stand'; }
      if (won && PANEL.includes(m.k)) g.clearKeys();
    }
    function lose(text) { sfx.beep(false); end(false); g.hint(text); }
    const quit = () => { if (run) { sfx.door(); end(false); } };

    function grab(o, his = false) {
      const { m } = run; if (o.got) return; o.got = true; run.got++; sfx.note(Math.min(3, run.got % 4)); toss(o.icon, o, his ? bud : g.followed(), 2, .45); lookIn = 0;
      if (run.got < run.items.length) return;
      if (m.bring) { run.bring = bringTo(m); lead(run.bring); sfx.chime(); } else finish(m);
    }
    function hideAway() {
      const me = g.ethan, all = spotsOf(run.m), last = run.spot, choice = all.filter(o => o !== last && far(o, me) > 12);
      run.spot = pick(choice.length ? choice : all); toss('💨', bud, bud, 1.2, .6); cast(bud.n, { ...run.spot, yaw: Math.random() * 6 }, 'stand'); bud.look = false; run.since = 0;
    }
    const held = () => !!run && (PANEL.includes(run.m.k) || (run.m.k === 'race' && run.wait > 0));

    function play(dt, me, how) {
      const { m } = run; run.age += dt;
      const ok = m.k === 'visit' || (m.k === 'event') ? how !== null : suits(m, how);
      if (g.gaming() && !run.quiet) return end(false);
      if (m.k === 'collect') {
        const reach = how === 'foot' ? (m.wet ? 3 : 2.3) : 4.5;
        if (run.bring) { if (near(run.bring, me, how === 'foot' ? 4 : 8)) { toss(m.mark || m.i, me, run.bring, 3, .6, 2); finish(m); } return; }
        const open = m.trail ? run.items.filter(o => !o.got).slice(0, 1) : run.items;
        if (ok) for (const o of open) if (!o.got && near(o, me, reach)) { grab(o); if (!run) return; break; }
        if (m.with !== undefined && !bud.fetch && (run.help -= dt) < 0) { const left = run.items.filter(o => !o.got && far(o, me) > 7).sort((a, b) => far(a, bud) - far(b, bud))[0]; if (left && far(left, bud) < 45 && run.items.filter(o => !o.got).length > 1) bud.fetch = left; run.help = 7; }
      } else if (m.k === 'run') {
        if ((run.left -= dt) < 0) return lose(t('questLate'));
        const o = run.stops[run.step], low = m.ride !== 'heli' || (me.y || 0) - g.top(o.x, o.z) < 4;
        if (ok && low && far(o, me) < (m.reach || (how === 'foot' ? 5 : 9)) && (m.ride === 'heli' || Math.abs((me.y || 0) - o.y) < 8)) {
          toss(markOf(m, run.step), o, me, 3, .6, 2); sfx.chime(); lookIn = 0; if (++run.step >= run.stops.length) return finish(m); lead(run.stops[run.step]);
        }
      } else if (m.k === 'visit') {   // together with somebody
        const there = m.to ? near(goalOf(m), me, m.reach || 8) : rooms.inside(me) && rooms.roomOf(me).key === m.room;
        if (there) { if (m.to) lead(null); run.there = (run.there || 0) + dt; if (run.there >= m.stay) finish(m); }
      } else if (m.k === 'race') {
        if (run.wait > 0) { run.wait -= dt; const n = Math.ceil(run.wait); if (n !== run.said) { run.said = n; g.count(n > 0 ? String(n) : t('duelGo'), n > 0 ? '' : 'go word'); sfx.beep(n <= 0); } if (run.wait <= 0) { bud.mode = 'run'; bud.goal = run.course[0]; bud.pace = 6.6; setTimeout(() => g.count(null), 700); } return; }
        if (!ok) return end(false);
        const c = run.course, left = (o, i) => { let d = far(o, c[i]); for (let k = i; k < c.length - 1; k++) d += far(c[k], c[k + 1]); return d; };
        if (far(c[run.step], me) < 5) { sfx.note(run.step % 4); lookIn = 0; if (++run.step >= c.length) return finish(m); }
        if (far(c[run.his], bud) < 2) { if (++run.his >= c.length) return lose(t('questFaster', { name: nameOf(bud.n) })); bud.goal = c[run.his]; }
        run.ahead = left(bud, run.his) - left(me, run.step); bud.pace = run.ahead < -12 ? 5.4 : run.ahead > 14 ? 7.7 : 6.6;   // waits a little, or tries harder
      } else if (m.k === 'hide') {
        if (!ok && how !== null) return end(false);
        run.since += dt; run.heat = far(bud, me);
        if (run.since > .8 && run.heat < 3.2) { sfx.giggle(); run.got++; bud.hop = 1; if (run.got >= 3) return finish(m); run.show = 1.4; bud.look = true; run.since = -1.4; }
        if (run.show > 0 && (run.show -= dt) <= 0) hideAway();
      }
    }

    // ---------- those that need no start ----------
    function notice(dt, me, how) {
      offer = null; let best = 1e9;
      for (const m of LIST) {
        if (done.has(m.id) || m.k === 'event' && m.with === undefined || distant(m, me)) continue;
        if (begun(m)) { const o = startAt(m), d = o ? far(o, me) : 1e9; if (d < (how === 'foot' ? 2.8 : 7) && d < best && level(o, me) && suits(m, how)) { best = d; offer = m; } continue; }
        if (m.k === 'tour') { spotsOf(m).forEach((o, i) => { const s = seen[m.id] ||= []; if (how && !s.includes(i) && near(o, me, m.reach || 6)) { s.push(i); dirty = listing = true; toss(m.mark || m.i, me, o, 3, .6, 2); sfx.chime(); lookIn = 0; if (s.length >= spotsOf(m).length) finish(m); } }); continue; }
        const r = m.room && roomOf(m.room), o = r ? null : startOf(m);
        const there = r ? rooms.inside(me) && rooms.roomOf(me) === r : far(o, me) < (m.reach || 5) && Math.abs((me.y || 0) - o.y) < 8 && (m.ride ? suits(m, how) : how !== null) && (!m.wet || g.swims() || g.wades());
        if (!there || (m.when && !g[m.when]())) { delete stays[m.id]; continue; }
        if (m.act) { const d = far(o, me); if (d < best && how) { best = d; offer = m; } }
        else if (m.stay) { if ((stays[m.id] = (stays[m.id] || 0) + dt) >= m.stay) { delete stays[m.id]; finish(m); } }
        else finish(m);
      }
    }
    function press() {
      if (!offer) return; const m = offer;
      if (!m.act) return begin(m);
      sfx.snap(); $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on'); offer = null; finish(m);
    }

    // ---------- lessons and games on the screen ----------
    // held: the one on foot stands still while one of these is open
    let ask = null;
    const cards = () => [...$('askCards').children], lively = f => setTimeout(f, 650);
    function openPanel() {
      const { m } = run; ask = { round: 0, wait: 0, mine: 0, his: 0 }; $('askCards').replaceChildren(); $('askPanel').className = m.k; hide('askPanel', false); hide('askBar', m.k !== 'timing'); hide('askGo', m.k !== 'timing'); write('askTitle', m.i + ' ' + title(m));
      $('hud').classList.add('asking'); g.hush();
      if (bud.mode !== 'gone') { const q = beside(g.ethan, m.k === 'timing' && !m.versus ? 2.4 : m.versus ? 7 : 3.4, m.k === 'timing' && !m.versus ? Math.PI / 2 : 0); cast(bud.n, q, 'stand'); bud.look = true; if (m.versus || m.k === 'memory') { face2(g.ethan, bud); g.front(); } }
      else if (m.npc && m.k !== 'timing' && folkOf(m)) { face2(g.ethan, folkOf(m)); g.front(); }
      if (m.k === 'quiz') { ask.list = questions(m); nextQuestion(); }
      if (m.k === 'memory') {
        for (const [i, c] of m.cards.entries()) { const b = document.createElement('button'); b.textContent = c; b.onclick = () => tap(i); $('askCards').append(b); }
        nextRow();
      }
      if (m.k === 'timing') { write('askGo', m.item); ask.phase = 0; ask.pace = 2.1; aimBar(); write('askText', t(m.versus ? 'askVersus' : 'askTiming')); }
      showScore();
    }
    function closePanel() { if (!ask) return; ask = null; hide('askPanel', true); hide('askGo', true); $('hud').classList.remove('asking'); }
    function showScore() {
      const { m } = run; write('askScore', m.k === 'quiz' ? `${ask.round + 1}/${ask.list.length}` : m.k === 'memory' ? `${ask.round + 1}/${m.rounds.length}` : m.versus ? `${ask.mine} : ${ask.his}` : `${ask.mine}/${m.need}`);
    }
    // a question is { text, answers, right }
    function questions(m) {
      const out = [], used = new Set(), make = (text, right, wrong) => { const answers = shuffled([right, ...wrong]); return { text, answers, right: answers.indexOf(right) }; };
      const close = n => shuffled([n + 1, n - 1, n + 2, n - 2, n + 10, n + 3].filter(v => v >= 0 && v !== n)).slice(0, 2).map(String);
      if (m.questions) return shuffled(m.questions).slice(0, m.ask).map(q => make(q.ask[L], q.answers[0][L], q.answers.slice(1).map(a => a[L])));
      if (m.words) return shuffled(m.words).slice(0, m.ask).map(w => make(t('askWord', { icon: w[0], word: w[1 + L] }), w[2 - L], shuffled(m.words.filter(o => o !== w)).slice(0, 2).map(o => o[2 - L])));
      while (out.length < m.ask) {
        const n = out.length, a = 2 + Math.floor(Math.random() * 8), b = 2 + Math.floor(Math.random() * (n < 2 ? 8 : 4)); let text, right;
        if (m.change) { const pay = pick([5, 10, 20]), cost = 1 + Math.floor(Math.random() * (pay - 1)); text = t('askChange', { icon: m.change[n % m.change.length], cost, pay }); right = pay - cost; }
        else if (n === 0) { text = `${a} + ${b} = ?`; right = a + b; } else if (n === 1) { text = `${a + b} − ${b} = ?`; right = a; } else { text = `${a} × ${b} = ?`; right = a * b; }
        if (used.has(text)) continue; used.add(text); out.push(make(text, String(right), close(right)));
      }
      return out;
    }
    function nextQuestion() {
      const q = ask.list[ask.round]; write('askText', q.text); ask.wait = 0;
      $('askCards').replaceChildren(...q.answers.map((a, i) => { const b = document.createElement('button'); b.textContent = a; b.onclick = () => tap(i); return b; })); showScore();
    }
    function nextRow(again = false) {
      const { m } = run, n = m.rounds[ask.round];
      if (!again) { ask.row = []; while (ask.row.length < n) { const v = Math.floor(Math.random() * m.cards.length), l = ask.row.length; if (l > 1 && ask.row[l - 1] === v && ask.row[l - 2] === v) continue; ask.row.push(v); } }
      Object.assign(ask, { show: 0, clock: -.5, at: 0 }); write('askText', t('askWatch')); cards().forEach(b => { b.disabled = true; b.className = ''; }); showScore();
    }
    function light(i, look, secs = 380) { const b = cards()[i]; if (!b) return; b.className = look; setTimeout(() => { if (b.className === look) b.className = ''; }, secs); }
    function tap(i) {
      if (!run || !ask || ask.wait) return; const { m } = run, b = cards()[i]; if (!b || b.disabled) return;
      if (m.k === 'quiz') {
        const q = ask.list[ask.round];
        if (i !== q.right) { b.disabled = true; b.className = 'wrong'; sfx.beep(false); return; }
        b.className = 'right'; sfx.chime(); ask.wait = 1; const mine = ask; lively(() => { if (ask !== mine) return; if (++ask.round >= ask.list.length) finish(m); else nextQuestion(); }); return;
      }
      if (m.k !== 'memory' || ask.show < ask.row.length) return;
      sfx.note(i); if (m.with !== undefined) { ask.jig = { n: i, t: 0 }; bud.jig = { n: i, t: 0 }; }
      if (i !== ask.row[ask.at]) { light(i, 'wrong', 600); sfx.beep(false); ask.wait = 1; const mine = ask; lively(() => { if (ask === mine) { ask.wait = 0; nextRow(true); } }); return; }
      light(i, 'right', 260);
      if (++ask.at < ask.row.length) return;
      ask.wait = 1; sfx.chime(); bud.hop = .8; const mine = ask; lively(() => { if (ask !== mine) return; ask.wait = 0; if (++ask.round >= m.rounds.length) finish(m); else nextRow(); });
    }
    function aimBar() { ask.wide = clamp(.27 - ask.mine * .014, .17, .27); ask.zone = .15 + ask.wide / 2 + Math.random() * (.7 - ask.wide); const z = $('askZone').style; z.left = (ask.zone - ask.wide / 2) * 100 + '%'; z.width = ask.wide * 100 + '%'; }
    function strike() {
      if (!run || !ask || run.m.k !== 'timing' || ask.wait) return; const { m } = run, me = g.ethan, ahead = { x: me.x + Math.sin(me.yaw) * 7, y: me.y, z: me.z + Math.cos(me.yaw) * 7 }, at = .5 + .5 * Math.sin(ask.phase), hit = Math.abs(at - ask.zone) < ask.wide / 2 + .015, up = { ...me, y: me.y + .2 };
      const his = m.versus && bud.mode !== 'gone';
      if (hit) { ask.mine++; sfx.note(ask.mine % 4); toss(m.item, me, his ? bud : m.id === 'juggle' || m.id === 'milk' || m.id === 'campfire' ? up : ahead, 3.4, .7); if (his) lively(() => { bud.jig = { n: 2, t: 0 }; }); else if (bud.mode !== 'gone') bud.hop = .6; }
      else { sfx.beep(false); if (his) { ask.his++; toss(m.item, bud, me, 3, .7); } else toss(m.item, me, { ...ahead, x: ahead.x + 3 }, 2, .6); }
      $('askBar').className = hit ? 'right' : 'wrong'; ask.wait = 1; const mine = ask;
      showScore(); setTimeout(() => { if (ask !== mine) return; ask.wait = 0; $('askBar').className = ''; if (ask.mine >= m.need) return finish(m); if (ask.his >= m.need) return lose(t('questBeaten', { name: nameOf(bud.n) })); ask.pace = 2.1 + ask.mine * .16; aimBar(); }, hit ? 500 : 650);
    }
    function runPanel(dt) {
      const { m } = run;
      if (m.k === 'timing') { if (!ask.wait) ask.phase += dt * ask.pace; $('askNeedle').style.left = (.5 + .5 * Math.sin(ask.phase)) * 100 + '%'; }
      if (m.k === 'memory' && ask.show < ask.row.length && !ask.wait && (ask.clock += dt) > .62) {
        ask.clock = 0; const i = ask.row[ask.show++]; light(i, 'lit'); sfx.note(i); const p = m.with !== undefined ? bud : folkOf(m); if (p) p.jig = { n: i, t: 0 };
        if (ask.show >= ask.row.length) { const mine = ask; lively(() => { if (ask === mine && ask.show >= ask.row.length) { cards().forEach(b => { b.disabled = false; }); write('askText', t('askRepeat')); } }); }
      }
      if (ask && ask.jig) { const me = g.ethan.mesh; jig(me, ask.jig, dt); if (ask.jig.t > .45) ask.jig = null; }
    }

    // ---------- on the screen ----------
    const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    function paintTask() {
      const me = g.followed(), auto = !run && Object.keys(stays)[0], asks = !run && !auto && offer && offered > .25 && !g.gaming() ? offer : null, m = run ? run.m : auto ? LIST.find(q => q.id === auto) : asks; hide('task', !m || !!ask); $('task').classList.toggle('says', !!asks); if (!m || ask) return;
      hide('taskQuit', !run); if (asks) { const n = m.npc && NPCS.list[m.npc]; write('taskName', m.i + ' ' + (n ? n.name : title(m))); return write('taskText', n ? n.says[L] : textOf(m)); }
      write('taskName', m.i + ' ' + title(m)); let s = '';
      if (!run) s = `${Math.floor(stays[m.id])}/${m.stay} s`;
      else if (m.k === 'collect') { const left = run.items.filter(o => !o.got), o = run.bring || (m.trail ? left[0] : left.sort((a, b) => far(a, me) - far(b, me))[0]); s = (run.bring ? `${m.mark || '📍'} ${t('questBring')}` : `${run.got}/${run.items.length}`) + (o ? ` · ${Math.round(far(o, me))} m` : ''); }
      else if (m.k === 'run') s = `${markOf(m, run.step)} ${run.step}/${run.stops.length}` + (run.left < 1e9 ? ` · ⏱ ${clock(Math.max(0, run.left))}` : '') + ` · ${Math.round(far(run.stops[run.step], me))} m`;
      else if (m.k === 'race') s = run.wait > 0 ? `🚩 0/${run.course.length}` : `🚩 ${run.step}/${run.course.length} · ${run.ahead > 0 ? '🥇' : '🥈'}`;
      else if (m.k === 'hide') s = run.show > 0 ? '🎉' : `${run.heat > 35 ? '❄️ ' + t('cold') : run.heat > 15 ? '🌤 ' + t('warm') : '🔥 ' + t('hot')} · ${run.got}/3`;
      else if (m.k === 'visit') s = run.there ? `${Math.floor(run.there)}/${m.stay} s` : m.room ? `🚪 ${g.t('room_' + m.room)}` : `📍 ${Math.round(far(goalOf(m), me))} m`;
      else if (m.k === 'event') s = `${nameOf(bud.n)} 🤝`;
      write('taskText', s);
    }
    function paintButton() { write('questCount', `${score()}/${MAIN.length}`); }
    let toastIn = 0;
    function announce(dt) {
      if (toastIn > 0) { if ((toastIn -= dt) <= 0) hide('questDone', true); return; }
      if (!waiting.length || ask || open || g.quiet()) return;
      const m = waiting.shift(); if (!m.extra && score() >= SPACE.NEED && !opened) { opened = true; g.hint(t('siteOpen')); } if (!m.extra && score() >= PARACHUTE.NEED && !packed) { packed = true; g.hint(t('chuteOpen')); } toastIn = 3.6; sfx.fanfare(); write('questDoneText', `${m.i} ${title(m)}`); write('questDoneCount', m.extra ? '⭐ ' + t('questExtra') : `${score()}/${MAIN.length}`); hide('questDone', false);
      if (!m.extra && score() === MAIN.length && !waiting.some(o => !o.extra)) { toastIn = 5; party = 0; sfx.cheer(); g.result('🏆 ' + t('questAll'), t('questAllText', { n: MAIN.length })); }
    }

    // ---------- the sheet ----------
    let open = false, tab = '', listing = false;
    const regions = [...REGIONS.map(r => ({ ...r, name: r.names[L], list: MAIN.filter(m => m.r === r.key) })), { ...MISSIONS.MOON, name: MISSIONS.MOON.names[L], list: EXTRAS.filter(m => m.r === 'moon') }, { key: 'extra', icon: '⭐', name: t('questExtra'), list: EXTRAS.filter(m => m.r === 'extra') }];
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    function showTab(key) {
      tab = key; const r = regions.find(o => o.key === key) || regions[0];
      $('sheetTabs').replaceChildren(...regions.map(o => { const n = o.list.filter(m => done.has(m.id)).length, b = el('button', '', ''); b.append(el('i', '', o.icon), el('span', '', o.name), el('small', '', n === o.list.length ? '✓' : `${n}/${o.list.length}`)); b.setAttribute('aria-pressed', o === r); b.onclick = () => { showTab(o.key); $('sheetList').scrollTop = 0; }; return b; }));
      $('sheetList').replaceChildren(...r.list.map(m => {
        const li = el('li', done.has(m.id) ? 'done' : run && run.m === m ? 'now' : ''), what = el('div'), p = progress(m), b = el('b', '', `${m.extra ? '' : m.n + '. '}${title(m)}`); what.append(b, el('p', '', textOf(m))); const n = m.npc && NPCS.list[m.npc]; if (n) what.append(el('small', 'who', `${n.name}, ${n.job[L]}`));
        if (p && !done.has(m.id) && p[0]) what.append(el('small', '', `${p[0]}/${p[1]}`));
        li.append(el('i', '', m.i), what);
        if (done.has(m.id)) li.append(el('em', '', '✓')); else if ((m.at || m.room || m.moon || m.k === 'tour') && !up(g.followed())) { const go = el('button', '', '🧭'); go.title = t('questWay'); go.setAttribute('aria-label', t('questWay') + ': ' + title(m)); go.onclick = () => { const to = wayTo(m); shut(); if (to) g.setTarget(to); }; li.append(go); }
        return li;
      }));
      const n = score(); write('sheetSum', `${n}/${MAIN.length}`); write('sheetPrize', n < SPACE.NEED ? t(r.key === 'moon' ? 'siteShut' : 'prizeFirst', { n: SPACE.NEED, of: n, all: MAIN.length }) : n < PARACHUTE.NEED ? t('prizeChute', { n: PARACHUTE.NEED }) : t(n === MAIN.length ? 'prizeWon' : 'prize', { n: MAIN.length })); $('sheetBar').firstElementChild.style.transform = `scaleX(${n / MAIN.length})`; listing = false;
    }
    function show() {
      const me = g.followed(); if (!me || g.quiet()) return; g.clearKeys(); open = true; hide('sheet', false);
      const [x, y] = px(me), here = up(me) ? 'moon' : regionAt(x, y); showTab(tab || here); $('sheetList').scrollTop = 0; $('sheetClose').focus({ preventScroll: true });
    }
    const shut = () => { if (!open) return; open = false; hide('sheet', true); };
    const regionAt = (x, y) => { const c = CITIES.at(x, y); return c ? { snow: 'york', pine: 'pine', coral: 'coral', mesa: 'mesa' }[c.key] : x < -4300 && y > 4000 ? 'moon' : x < -4600 ? 'fair' : x > 3200 || y < -900 || y > 3000 ? 'land' : 'toy'; };
    $('questButton').onclick = show; $('sheetClose').onclick = shut; $('taskQuit').onclick = $('askQuit').onclick = quit;
    $('quest').onclick = press; $('askGo').addEventListener('pointerdown', e => { e.preventDefault(); strike(); });
    addEventListener('keydown', e => {
      if (open) { if (e.code === 'Escape' && !e.repeat) shut(); return; }
      if (!g.followed() || e.repeat || e.target.tagName === 'INPUT') return;
      if (ask && run.m.k === 'timing' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); strike(); }
      else if (ask && /^(Digit|Numpad)[1-6]$/.test(e.code)) tap(+e.code.slice(-1) - 1);
      else if (ask && e.code === 'Escape') quit(); else if (e.code === 'KeyQ' && !$('quest').hidden) press(); else if (e.code === 'KeyL') show();
    });
    paintButton();

    // all there is to see near somebody
    function look(me) {
      const out = [], within = rooms.inside(me), here = within ? rooms.roomOf(me) : null;
      const add = (key, icon, o, more = {}) => { if (o && far(o, me) < SEEN * (up(me) ? 2 : 1) && up(o) === up(me) && (!within ? o.y > -80 || up(o) : o.y < -80 && rooms.roomOf(o) === here)) out.push({ key, icon, x: o.x, y: o.y, z: o.z, ...more }); };
      if (g.gaming()) return out;
      if (run) {
        const { m } = run;
        if (run.bring) out.push({ key: 'bring', icon: m.mark || m.i, ...run.bring, beam: true });
        else if (run.items) { const left = run.items.filter(o => !o.got); for (const o of m.trail ? left.slice(0, 1) : left) add('item' + o.i, o.icon, m.wet ? { ...o, y: .3 } : o, { item: true, beam: !onFoot(m) }); }
        else if (run.stops) { const o = run.stops[run.step]; out.push({ key: 'stop' + run.step, icon: markOf(m, run.step), ...o, beam: true, wide: m.ride !== 'foot' }); }
        else if (run.course) { const o = run.course[run.step]; out.push({ key: 'flag' + run.step, icon: run.step === run.course.length - 1 ? '🏁' : '🚩', ...o, beam: true }); }
        else if (m.k === 'visit' && m.to) out.push({ key: 'to', icon: m.i, ...goalOf(m), beam: true });
        else if (m.k === 'visit' && m.room && !within) { const d = doorOf(roomOf(m.room)); add('to', m.i, { x: d.x, y: g.ground(d.x, d.z), z: d.z }, { beam: true, high: 4.4 }); }
        return out;
      }
      const doors = new Set();
      for (const m of LIST) {
        if (done.has(m.id) || distant(m, me)) continue;
        if (m.room && !(m.k === 'visit' && m.with !== undefined)) {
          if (within) { if (m.k !== 'event' && m.k !== 'visit') add(m.id, m.i, inside(m)); }
          else if (!doors.has(m.room)) { doors.add(m.room); const d = doorOf(roomOf(m.room)); add(m.id, m.i, { x: d.x, y: g.ground(d.x, d.z), z: d.z }, { high: 4.4 }); }
        } else if (m.k === 'tour') spotsOf(m).forEach((o, i) => { if (!(seen[m.id] || []).includes(i)) add(m.id + i, m.mark || m.i, o); });
        else if (m.k !== 'event' || m.with !== undefined) add(m.id, m.i, startOf(m), m.with !== undefined ? { high: 4.6 } : {});
      }
      return out;
    }

    // what only has to happen: where one is, who is about, and how far one has walked with a pet or in the rain
    const was = { x: 0, z: 0 }; let lookOut = 0, land = '';
    function witness(dt, real, me, how) {
      const d = far(me, was), o = (lookOut -= real) < 0 || how === 'foot' ? g.around1() : null; was.x = me.x; was.z = me.z;
      if (how === 'foot' && d > 0 && d < 1.5) { if (o.pet) told('pet', d); if (o.wet) told('rain', d); }
      if (lookOut >= 0) return; lookOut = .5;
      if (o.storm) told('storm'); if (o.friend) told('friend'); if (o.shared) told('shared'); if (o.midnight && g.swims()) told('moonswim');
      if ((me.y || 0) < -80) return; const key = o.volcano ? 'volcano' : regionAt(...px(me)); if (key !== land && key !== 'land' && key !== 'moon') { land = key; told('land', key); }
    }

    // each picture: dt of the game, real seconds
    let helper = null, taskIn = 0, offered = 0;
    function update(dt, real, cam) {
      time += dt; if (party >= 0 && (party += real) > 14) party = -1;
      if (dirty && (saveIn -= real) < 0) { saveIn = 3; save(); }
      const me = g.followed(); if (!me) { if (shown.size) put([]); if (bud.mode !== 'gone') away(false); if (run) end(false); for (const p of folk) if (p.mesh) p.mesh.visible = false; g.circles.length = 0; hide('quest', true); hide('task', true); hide('questDone', true); return; }
      const how = g.how(); witness(dt, real, me, how); resting = Math.max(0, resting - dt);
      if (run) { play(dt, me, how); if (run && ask) runPanel(dt); } else if (!g.gaming() && !resting) notice(dt, me, how); else { offer = null; stays = {}; }
      offered = offer ? offered + real : 0;
      if ((lookIn -= real) < 0) {
        lookIn = .4; put(look(me));
        // whoever is waiting for you nearby
        if (!run && bud.leave <= 0) {
          const next = g.gaming() ? null : LIST.filter(m => m.with !== undefined && !done.has(m.id) && !distant(m, me)).map(m => [m, far(startAt(m), me)]).filter(([m, d]) => d < SEEN * .8 && !rooms.inside(me)).sort((a, b) => a[1] - b[1])[0];
          helper = next ? next[0] : null; const n = helper ? freeOne(helper.with) : -1;
          if (!helper) away(false); else if (bud.mode !== 'wait' || bud.n !== n || bud.for !== helper.id) { const o = startAt(helper); cast(n, { ...beside({ ...o, yaw: 0 }, 1.9, 1.2) }, 'wait'); bud.for = helper.id; }
        }
      }
      moveBud(dt, me); moveFolk(dt, me); fly(dt); dance(cam); announce(real);
      const on = !run && !!offer && !g.gaming(); hide('quest', !on); hide('questButton', g.gaming() && how !== '' || !!ask); if (on) g.face('quest', offer.i + ' ' + (offer.act ? t('questAct') : t('questStart', { name: title(offer) })));
      if ((taskIn -= real) < 0) { taskIn = .1; paintTask(); } if (open && listing) showTab(tab);
    }
    return {
      update, quit, show, shut, done, begin, press, strike, tap, settle, startAt, spotsOf, bringTo, goalOf, wayTo, postOf, folk, inside, told, title, textOf, progress, near: near, finish,
      get complete() { return MAIN.every(m => done.has(m.id)); }, get run() { return run; }, get ask() { return ask; }, get offer() { return offer; }, get bud() { return bud; }, get shown() { return shown; }, get held() { return held(); }, get open() { return open; }, get party() { return party; }, get score() { return score(); },
      // which character is out in the land for a mission, so as not to be at home as well
      get out() { return bud.mode === 'gone' ? -1 : bud.n; },
      // for the maps: what is being looked for, and on the big one everything still to be done
      moonMarks: () => [...shown.values()].filter(o => up(o.at)).map(o => o.at),
      marks: () => g.gaming() ? [] : [...shown.values()].filter(o => o.at.y > -80).map(o => [...px(o.at), o.at.icon, false, true]),
      todo: () => LIST.filter(m => !done.has(m.id) && !m.moon && (Array.isArray(m.at) || m.room)).map(m => [...(Array.isArray(m.at) ? m.at : px(doorOf(roomOf(m.room)))), m.i, false, true]),
    };
  }
  return { make };
})();
