// One Million Baseball: a stadium on the north west shore and a game to play in it. Every hit adds its feet to a store, the feet are
// changed for money and the money makes the batter better, until a ball flies a million feet. Positions are "rug pixels".
const BASEBALL = (() => {
  const HOME = { x: -1500, y: -3020, r: 5 }, FACE = Math.PI / 4, FEET = 3.3, MOUND = 60.5 / FEET;   // feet to a world unit; what stands in the park is in true proportion
  // how far the fence is, in units, at an angle from the middle: 411 feet in centre field and 330 at the poles
  const fence = a => (330 + 81 * Math.max(0, Math.cos(2 * a))) / FEET;
  // The park is laid out as if it faced south, x to the east and z to the south of home plate, and then turned by FACE: it looks south east, over the city.
  const SIN = Math.sin(FACE), COS = Math.cos(FACE), turned = (x, z) => [x * COS + z * SIN, z * COS - x * SIN];
  const wx = px => MAP.wx(px), wz = py => MAP.wz(py), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, f) => a + (b - a) * f;

  // the land it stands on: the shore bulges out into what was a bay
  const from = CITY.coast.findIndex(([x, y]) => x === -1500 && y === -1600);
  CITY.coast.splice(from, 4, [-2160,-1420], [-2270,-2200], [-2330,-2950], [-2030,-3480], [-1050,-3580], [-620,-3500]);
  CITY.roads.push({ quiet: 1, w: 70, p: [[-1600,-1450],[-1820,-1640],[-1990,-2100],[-2060,-2650],[-2030,-3020],[-1870,-3230]] });
  const GRASS = [[-2550,-1640],[-2550,-3650],[-1050,-3750],[-200,-3600],[-130,-2700],[-300,-2150],[-480,-1640]];
  const warm = (x, y) => x > -2550 && x < -130 && y > -3700 && y < -1500;

  // the scoreboard stands to one side, so that the batter sees the city; it is turned towards home plate
  const BOARD = { a: .5, x: Math.sin(.5) * (fence(.5) + 8), z: Math.cos(.5) * (fence(.5) + 8) };

  // ---------- the rules ----------
  const UPS = [
    { key: 'power', icon: '💪', max: 20, cost: 8, grow: 1.72 },
    { key: 'bat', icon: '🪵', max: 7, cost: 60, grow: 5.6 },
    { key: 'eye', icon: '👁', max: 6, cost: 40, grow: 5.5 },
    { key: 'fans', icon: '📣', max: 6, cost: 45, grow: 5.5 },
  ];
  // how long a hit is in the air: as gravity has it, as long as that is not too long to wait for
  const highOf = (angle, mph) => Math.pow(mph * 1.467 * Math.sin(Math.max(8, angle) * Math.PI / 180), 2) / 64.4;   // feet up at its highest
  const airtime = (feet, angle, mph) => angle < 8 ? Math.min(3.2, 1 + feet / 160) : Math.min(2 * mph * 1.467 * Math.sin(angle * Math.PI / 180) / 32.2, 3.4 + .8 * Math.max(0, Math.log10(Math.max(feet, highOf(angle, mph) * 7) / 400)));
  // how it spins, in turns a minute, + for backspin: a ball hit from below spins backwards, one hit from above forwards
  const spinOf = (angle, mph) => Math.round(clamp((angle - 6) * 75, -1800, 3600) * clamp(mph / 90, .5, 1.6) / 10) * 10;
  // What the ground does to a ball. bounce: how much of its speed down comes back up; grip: how hard it holds on to a sliding ball,
  // which is what turns spin into speed and back; drag: how fast it slows one that rolls; bumps: how far it kicks it aside
  const LAND = {
    grass: { bounce: .42, grip: .38, drag: 4.2, bumps: .07 }, dirt: { bounce: .5, grip: .5, drag: 3, bumps: .12 }, road: { bounce: .62, grip: .34, drag: 2, bumps: .01 },
    roof: { bounce: .56, grip: .4, drag: 2.4, bumps: .02 }, sand: { bounce: .1, grip: .8, drag: 15, bumps: .1 }, snow: { bounce: .14, grip: .45, drag: 9, bumps: .05 },
  };
  // what the ground of the park itself is at a place measured from home plate; null outside it
  function parkLand(x, z) {
    const r = Math.hypot(x, z), a = Math.atan2(x, z); if (r < 6.2 || Math.hypot(x, z - MOUND) < 3.2) return 'dirt'; if (Math.abs(a) > Math.PI / 4 + .06) return r < 21 ? 'grass' : null;
    if (r > fence(a)) return null; if (r > fence(a) - 4.5) return 'dirt'; const u = (z + x) * Math.SQRT1_2, v = (z - x) * Math.SQRT1_2; return r < 39.5 && !(u > 3 && v > 3 && u < 24.3 && v < 24.3) ? 'dirt' : 'grass';
  }
  const GOAL = 1e6, price = (i, level) => Math.round(UPS[i].cost * Math.pow(UPS[i].grow, level));
  const strength = lv => 90 * Math.pow(1.36, lv.power) * Math.pow(1.62, lv.bat), rate = lv => .1 * Math.pow(1.3, lv.fans);
  const skill = lv => ({ window: .23 + .02 * lv.eye, reach: 1 + .08 * lv.eye, time: .68 + .05 * lv.eye });
  const BEST = 29;   // degrees: the angle that carries furthest here
  // off: seconds too early (-) or late (+); dx, dy: how far to the side of the ball and above it the bat came.
  // The bat turns as it comes round: early it has turned too far and lifts the ball to the left, late it is still behind and keeps it low to the right.
  // Under the ball sends it up high, over it sends it along the ground; the further from the middle of the bat, the less of the strength gets through.
  function swing(lv, off, dx, dy) {
    const miss = Math.hypot(dx, dy), s = skill(lv), a = 1 - Math.abs(off) / s.window, b = 1 - miss / s.reach; if (a <= 0 || b <= 0) return null;
    const perfect = a > .75 && b > .65, angle = Math.round(clamp(BEST - dy / s.reach * (dy < 0 ? 61 : 48) - off / s.window * 9, -25, 90));
    // only the way over the ground counts: one that goes steeper goes higher but less far, and one straight up goes nowhere
    const carry = angle > BEST ? Math.cos((angle - BEST) / (90 - BEST) * Math.PI / 2) : 1 - .5 * clamp((BEST - angle - 14) / 40, 0, 1), force = strength(lv) * (.15 + .85 * a) * (.15 + .85 * b) * (perfect ? 1.5 : 1), feet = Math.round(force * carry);
    return { feet, perfect, angle, barrel: Math.round(b * 100), mph: Math.round(Math.sqrt(force * 32.2 / Math.sin(2 * BEST * Math.PI / 180)) / 1.467), turn: clamp(off / s.window, -1, 1) * .42 };
  }

  // ---------- the ground ----------
  const path = (ctx, p) => { ctx.beginPath(); p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); };
  function paintLand(ctx) {   // a green corner between the snow and the sea; the sea and the beach are painted over it
    ctx.lineJoin = 'round'; ctx.setLineDash([]); path(ctx, GRASS);
    ctx.strokeStyle = '#a3c98c2a'; for (let w = 260; w > 0; w -= 26) { ctx.lineWidth = w; ctx.stroke(); }
    ctx.fillStyle = '#a3c98c'; ctx.fill();
  }
  function paint(ctx) {
    const { x, y } = HOME, q = Math.PI / 4, dot = (a, b, r, color) => { ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.fillStyle = color; ctx.fill(); };
    // the field, as far as the fence and a little more
    const field = more => { ctx.beginPath(); ctx.moveTo(x, y + 150); for (let i = -22; i <= 22; i++) { const a = i / 20 * q, r = fence(a) * 10 + more; ctx.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); } ctx.closePath(); };
    ctx.setLineDash([]); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    dot(-1840, -3270, 105, '#9598a8');                     // where cars stop
    ctx.beginPath(); ctx.moveTo(-1770, -3240); ctx.quadraticCurveTo(-1690, -3210, x - 95, y - 95); ctx.strokeStyle = '#d9cdb4'; ctx.lineWidth = 70; ctx.stroke();
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI - FACE); ctx.translate(-x, -y);   // drawn looking north, then turned to face the city
    dot(x, y, 215, '#5a9a5a');
    ctx.save(); field(6); ctx.clip();
    for (let r = 1330, i = 0; r > 0; r -= 70, i++) dot(x, y, r, i % 2 ? '#569c55' : '#62aa60');
    field(0); ctx.strokeStyle = '#b98a5e'; ctx.lineWidth = 90; ctx.stroke();   // bare earth in front of the fence
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 395, -3 * q, -q); ctx.closePath(); ctx.fillStyle = '#c08e60'; ctx.fill();
    ctx.save(); ctx.translate(x, y); ctx.rotate(-q); ctx.fillStyle = '#62aa60'; ctx.fillRect(30, -243, 213, 213); ctx.restore();   // the grass between the bases, 90 feet apart
    dot(x, y, 62, '#c08e60'); dot(x, y - MOUND * 10, 32, '#c08e60');
    ctx.strokeStyle = '#f6f8f4'; ctx.lineWidth = 4; ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(x, y); ctx.lineTo(x + s * fence(q) * 10 * Math.SQRT1_2, y - fence(q) * 10 * Math.SQRT1_2); } ctx.stroke();
    ctx.lineWidth = 3.4; for (const s of [-1, 1]) ctx.strokeRect(x + s * 13 - 7, y - 12, 14, 24);
    ctx.fillStyle = '#fff'; for (const [a, b] of [[x + 193, y - 193], [x, y - 386], [x - 193, y - 193]]) { ctx.save(); ctx.translate(a, b); ctx.rotate(q); ctx.fillRect(-7, -7, 14, 14); ctx.restore(); }
    path(ctx, [[x - 5, y - 5], [x + 5, y - 5], [x + 5, y + 1], [x, y + 6], [x - 5, y + 1]]); ctx.fill();
    ctx.strokeStyle = '#ffcf33'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, HOME.r * 10, 0, 7); ctx.stroke(); ctx.restore();
  }

  function build({ add: put, box, cyl, solids, circle: ring, tree, scene }) {
    const park = new THREE.Group(); park.position.set(wx(HOME.x), 0, wz(HOME.y)); park.rotation.y = FACE; scene.add(park);
    const add = (geo, color, x, y, z, to = park) => put(geo, color, x, y, z, to), circle = (x, y, r) => { const [a, b] = turned(x - HOME.x, y - HOME.y); ring(HOME.x + a, HOME.y + b, r); };
    const X = 0, Z = 0, d = Math.SQRT1_2, q = Math.PI / 4;
    const label = (text, w, h, size, back) => { const c = document.createElement('canvas'); c.width = Math.round(w / h * 160); c.height = 160; const k = c.getContext('2d'); k.fillStyle = back; k.fillRect(0, 0, c.width, 160); k.fillStyle = '#ffcf33'; k.font = `italic 900 ${size}px system-ui, sans-serif`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, c.width / 2, 86, c.width - 20); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const m = add(new THREE.PlaneGeometry(w, h), 0xffffff, 0, 0, 0); m.material = new THREE.MeshBasicMaterial({ map }); return m; };
    // the fence round the outfield, piece by piece from pole to pole
    const n = 48, at = i => { const a = (i / n * 2 - 1) * q, r = fence(a); return [Math.sin(a) * r, Math.cos(a) * r]; };
    for (let i = 0; i < n; i++) {
      const [ax, az] = at(i), [bx, bz] = at(i + 1), w = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax), x = X + (ax + bx) / 2, z = Z + (az + bz) / 2, ix = -Math.sin(turn), iz = -Math.cos(turn);   // i: towards home plate
      add(box(w + .1, 3.4, .5), 0x2f6b4a, x, 1.7, z).rotation.y = turn; add(box(w + .1, .25, .6), 0xffcf33, x, 3.5, z).rotation.y = turn;
      if (i % 5 === 1) add(box(w * .9, 2, .1), [0xe0362c, 0x2f6fd0, 0xf4f2ea, 0xe8762c][i % 4], x + ix * .32, 1.7, z + iz * .32).rotation.y = turn;
      for (const f of [.25, .75]) circle(HOME.x + mix(ax, bx, f) * 10, HOME.y + mix(az, bz, f) * 10, 1);
    }
    for (const [a, text] of [[0, '411'], [-q * .94, '330'], [q * .94, '330']]) { const r = fence(a) - .7, m = label(text, 6.4, 2.6, 130, '#24573b'); m.position.set(X + Math.sin(a) * r, 1.75, Z + Math.cos(a) * r); m.rotation.y = a + Math.PI + Math.atan(162 * Math.sin(2 * a) / FEET / fence(a)); }   // flat against the fence
    for (const s of [-1, 1]) {
      add(cyl(.2, .2, 20, 8), 0xffcf33, X + s * d * fence(q), 10, Z + d * fence(q));
      // a stand along each side, turned to face the field
      const g = new THREE.Group(), long = 60, rows = 10, deep = 1.45; g.position.set(X + s * d * 56, 0, Z + d * 28); g.rotation.y = s * Math.PI * .75; park.add(g);   // its rows go back along +z
      for (let r = 0; r < rows; r++) {
        const h = .8 * (r + 1); add(box(long, h, deep), r % 2 ? 0x8a8f99 : 0x9aa0ab, 0, h / 2, deep * r, g);
        for (let k = 0; k < 47; k++) { if ((k * 7 + r * 5) % 5 === 0) continue; const x = -long / 2 + .8 + k * 1.25 + r % 2 * .3; add(box(.7, 1, .6), [0xd8362c, 0x2255c8, 0xf2cc1c, 0xf4f2ea, 0x35c43a, 0xe8762c][(k * 5 + r * 3) % 6], x, h + .5, deep * r, g); add(box(.5, .5, .5), [0xf0c8a0, 0x8a5a3c, 0xc98d62, 0x5a3b28][(k * 3 + r) % 4], x, h + 1.28, deep * r, g); }
      }
      add(box(long + 1, .5, 9), 0x2f6fd0, 0, 13.6, deep * rows - 4, g); for (let i = 0; i < 6; i++) add(cyl(.25, .25, 13.5, 6), 0xf4f2ea, -long / 2 + i * long / 5, 6.75, deep * rows - .3, g);
      add(box(long, 1.1, .3), 0x2f6b4a, 0, .55, -1.2, g);
      const e = s * Math.PI * .75; for (let a = -long / 2 + 1; a <= long / 2 - 1; a += 2.2) for (const c of [.4, 4, 7.6, 11.2]) { const [x, z] = turned(g.position.x + a * Math.cos(e) + c * Math.sin(e), g.position.z - a * Math.sin(e) + c * Math.cos(e)); solids.push({ x: x + park.position.x, z: z + park.position.z, r: 1.8 }); }
      // floodlights
      for (const [u, v] of [[10, 33], [76, 31]]) { const x = X + s * d * (u + v), z = Z + d * (u - v); add(cyl(.35, .6, 28), 0x8f929e, x, 14, z); add(box(7.5, 4.4, .7), 0xf6f2d8, x, 29, z).rotation.y = s * Math.PI * .75; circle(HOME.x + (x - X) * 10, HOME.y + (z - Z) * 10, .7); }
      // the way in
      add(box(1.4, 9, 1.4), 0xe0362c, X + s * 7, 4.5, Z - 20); circle(HOME.x + s * 70, HOME.y - 200, 1.1);
    }
    add(box(17, 2.9, .8), 0x14233a, X, 9.6, Z - 20); const sign = label('⚾ 1 MILLION ⚾', 16.4, 2.5, 96, '#14233a'); sign.position.set(X, 9.6, Z - 20.43); sign.rotation.y = Math.PI;
    for (const [x, y] of [[-1400,-1740],[-1700,-1730],[-560,-1740],[-700,-1760],[-1150,-1790],[-900,-1900],[-2130,-2150],[-2160,-2450],[-2190,-2900],[-2080,-3230],[-1960,-3390],[-1500,-3440],[-1000,-3480],[-800,-3440],[-330,-3080],[-1850,-1900],[-430,-1950],[-330,-2350]]) tree(x, y, 3 + (x * 7 + y) % 3 * .4, y % 20 ? 0x5a9a50 : 0x3f7f4c);
    // what holds up the scoreboard
    for (const s of [-1, 1]) { const x = BOARD.x + s * 15 * Math.cos(BOARD.a), z = BOARD.z - s * 15 * Math.sin(BOARD.a); add(box(1.3, 13, 1.3), 0x5f6672, X + x, 6.5, Z + z); circle(HOME.x + x * 10, HOME.y + z * 10, 1.1); }
    add(box(42, 15.8, 1.2), 0x14233a, X + BOARD.x, 19, Z + BOARD.z).rotation.y = BOARD.a;
    // the pitcher is a machine; it stands on the mound
    circle(HOME.x, HOME.y + MOUND * 10 + 9, 1.3);
  }

  // ---------- the game ----------
  function make(g) {
    const { scene, t, sfx } = g, X = wx(HOME.x), Z = wz(HOME.y), now = () => performance.now(), num = v => Math.floor(v).toLocaleString(g.lang), mat = (color, more) => new THREE.MeshLambertMaterial({ color, ...more });
    // `park` turns with the stadium: what is put into it, and what goes through out(), is measured from home plate as if it faced south
    const park = new THREE.Group(); park.position.set(X, 0, Z); park.rotation.y = FACE; scene.add(park);
    const out = v => { const [x, z] = turned(v.x, v.z); v.x = X + x; v.z = Z + z; return v; };
    const me = { bank: 0, cash: 0, best: 0, lv: { power: 0, bat: 0, eye: 0, fans: 0 } };
    try { const s = JSON.parse(g.load()) || {}, ok = v => Number.isFinite(v) && v >= 0; for (const k of ['bank', 'cash', 'best']) if (ok(s[k])) me[k] = s[k]; for (const u of UPS) if (ok(s.lv && s.lv[u.key])) me.lv[u.key] = Math.min(u.max, Math.floor(s.lv[u.key])); } catch {}
    const save = () => g.save(JSON.stringify(me));

    // the machine on the mound
    const robot = new THREE.Group(), part = (geo, color, x, y, z, to = robot) => { const m = new THREE.Mesh(geo, mat(color)); m.position.set(x, y, z); m.castShadow = true; to.add(m); return m; };
    part(new THREE.CylinderGeometry(1.5, 2, .4, 20), 0xc08e60, 0, .2, 0); part(new THREE.BoxGeometry(1.3, 1.5, 1.1), 0x2f6fd0, 0, 1.2, 0); part(new THREE.BoxGeometry(1.1, .8, .9), 0xf4f2ea, 0, 2.45, 0);
    for (const s of [-1, 1]) { part(new THREE.SphereGeometry(.13, 10, 8), 0x14233a, s * .25, 2.55, .46); part(new THREE.CylinderGeometry(.35, .35, .3, 14), 0x333a48, s * .7, .5, .1).rotation.z = Math.PI / 2; }
    part(new THREE.CylinderGeometry(.55, .55, .12, 16), 0xe0362c, 0, 2.92, 0); part(new THREE.BoxGeometry(.7, .08, .5), 0xe0362c, 0, 2.88, .6);
    const arm = new THREE.Group(); arm.position.set(.8, 1.8, 0); robot.add(arm); part(new THREE.CylinderGeometry(.13, .13, 1.2, 8), 0x8f929e, 0, .55, 0, arm); part(new THREE.SphereGeometry(.24, 10, 8), 0xffcf33, 0, 1.15, 0, arm);
    robot.scale.setScalar(1.3); const robot3 = out(new THREE.Vector3(0, 0, MOUND + .9)); robot.position.set(0, 0, MOUND + .9); robot.rotation.y = Math.PI; park.add(robot);

    const stitched = () => { const o = new THREE.Group(); o.add(new THREE.Mesh(new THREE.SphereGeometry(.2, 18, 14), mat(0xffffff))); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.TorusGeometry(.17, .014, 6, 20), mat(0xe0362c)); m.position.x = s * .1; m.rotation.y = Math.PI / 2; o.add(m); } return o; };
    const ball = stitched(); ball.visible = false; ball.traverse(o => { o.castShadow = true; }); scene.add(ball);
    const bat = new THREE.Group(), wood = mat(0xc98d52); { const m = new THREE.Mesh(new THREE.CylinderGeometry(.11, .05, 1.5, 12), wood); m.position.y = .85; m.castShadow = true; bat.add(m); } bat.visible = false; park.add(bat);
    const BATS = [0xc98d52, 0x8a5a3c, 0xb8c0ca, 0x2f6fd0, 0xe0362c, 0xb48aff, 0xffcf33, 0x5be3ff];

    // the scoreboard, with this player's own numbers
    const paper = document.createElement('canvas'); paper.width = 768; paper.height = 280; const ink = paper.getContext('2d'), picture = c => { const p = new THREE.CanvasTexture(c); p.colorSpace = THREE.SRGBColorSpace; return p; }, sheet = picture(paper); let wrote = '';
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(40.5, 14.8), new THREE.MeshBasicMaterial({ map: sheet })); m.position.set(BOARD.x - Math.sin(BOARD.a) * .65, 19, BOARD.z - Math.cos(BOARD.a) * .65); m.rotation.y = BOARD.a + Math.PI; park.add(m); }
    function score() {
      const s = [t('batBest'), num(me.best) + ' ft', t('batGoal')].join('|'); if (s === wrote) return; wrote = s; const [a, b, c] = s.split('|');
      ink.fillStyle = '#0e1a2b'; ink.fillRect(0, 0, 768, 280); ink.textAlign = 'center'; ink.textBaseline = 'middle';
      ink.fillStyle = '#8fd3ff'; ink.font = '800 44px system-ui, sans-serif'; ink.fillText(a, 384, 44, 740); ink.fillStyle = '#ffcf33'; ink.font = '900 112px system-ui, sans-serif'; ink.fillText(b, 384, 138, 740); ink.fillStyle = '#fff'; ink.font = '700 36px system-ui, sans-serif'; ink.fillText(c, 384, 238, 740); sheet.needsUpdate = true;
    }

    // ---------- high above it all: what a long ball flies through ----------
    const trip = (() => {
      const space = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .1, 4000), R = 900; space.background = new THREE.Color();
      const hemi = new THREE.HemisphereLight(0xffffff, 0x8899aa, .8), sun = new THREE.DirectionalLight(0xffffff, .9); sun.position.set(3, 6, 4); space.add(hemi, sun);
      const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const k = c.getContext('2d'); k.fillStyle = '#3f8cc6'; k.fillRect(0, 0, 1024, 512);
      let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < 130; i++) { let x = rnd() * 1024, y = 40 + rnd() * 430; const col = ['#8cc07c', '#7ab06c', '#dcc890'][i % 3]; for (let q = 0; q < 7; q++) { k.beginPath(); k.ellipse(x, y, 5 + rnd() * 15, 4 + rnd() * 9, 0, 0, 7); k.fillStyle = col; k.fill(); x += (rnd() - .5) * 26; y += (rnd() - .5) * 16; } }
      const earth = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.MeshBasicMaterial({ map: picture(c) })); earth.rotation.order = 'XYZ'; space.add(earth);
      const dots = new Float32Array(1500 * 3); for (let i = 0; i < 1500; i++) { const a = rnd() * 6.283, h = rnd() * 1.6 - .6, w = Math.sqrt(Math.max(0, 1 - h * h)); dots.set([Math.cos(a) * w * 3000, h * 3000, Math.sin(a) * w * 3000], i * 3); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(dots, 3)); const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true })); space.add(stars);
      const it = stitched(); it.scale.setScalar(2.4); space.add(it);
      // the tail behind it
      const tail = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(.44 * (1 - i / 13), 10, 8), new THREE.MeshBasicMaterial({ color: i < 4 ? 0xffe27a : 0xff8a3c, transparent: true, opacity: .55 * (1 - i / 12) })); space.add(m); return m; });
      // things that go by, by how high it is (feet)
      const BANDS = [[2500, ['☁️', '🐦', '🎈', '🪁']], [12000, ['☁️', '🦅', '🎈', '🚁']], [60000, ['☁️', '✈️', '🛩️', '☁️']], [Infinity, ['🛰️', '🚀', '🛸', '⭐', '🪐', '☄️', '👨‍🚀', '🌙']]], faces = new Map();
      const faceOf = e => { if (!faces.has(e)) { const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'); k.font = '100px system-ui, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(e, 64, 72); faces.set(e, new THREE.SpriteMaterial({ map: picture(c), transparent: true })); } return faces.get(e); };
      const things = Array.from({ length: 16 }, (_, i) => { const s = new THREE.Sprite(); s.position.z = 50 + i; space.add(s); return s; });
      const day = [[0, 0x9fd3f2], [15000, 0x6fb2ea], [50000, 0x2f62b4], [110000, 0x101a48], [200000, 0x05060f]], a = new THREE.Color(), b = new THREE.Color();
      function put(s, h, z) { const band = BANDS.find(q => h < q[0])[1]; s.material = faceOf(band[Math.floor(Math.random() * band.length)]); const side = Math.random() < .5 ? -1 : 1; s.position.set(side * (5 + Math.random() * 34), -10 + Math.random() * 34, z); s.scale.setScalar(4 + Math.random() * 6); }
      function start(h) { things.forEach((s, i) => put(s, h, -20 - i * 20)); }
      // u: 0..1 along the way; h: feet up
      function update(dt, u, h, night) {
        const alt = 48 * Math.log10(1 + h / 300), fast = 70 + 80 * Math.min(1, h / 60000);
        let i = 1; while (i < day.length - 1 && h > day[i][0]) i++; const f = clamp((h - day[i - 1][0]) / (day[i][0] - day[i - 1][0]), 0, 1);
        space.background.copy(a.setHex(day[i - 1][1]).lerp(b.setHex(day[i][1]), f)); if (night) space.background.multiplyScalar(.3); hemi.intensity = night ? .45 : .8; earth.material.color.setScalar(night ? .4 : 1);
        stars.material.opacity = Math.max(night ? .8 : 0, clamp((h - 60000) / 60000, 0, 1)); stars.visible = stars.material.opacity > .01;
        earth.position.y = -R - .45 - alt; earth.rotation.x += fast * dt / R * (h > 60000 ? .35 : 1);
        for (const s of things) { s.position.z += fast * dt; if (s.position.z > 14) put(s, h, -290 - Math.random() * 40); s.visible = s.position.z < 10 && s.position.y > -alt - .4 + s.scale.y / 2; }
        it.rotation.x -= dt * 14;
        tail.forEach((m, i) => { m.position.set(-.13 * (i + 2) + Math.sin(now() / 60 + i) * .02 * i, (-.3 + .5 * u) * (i + 1.5) - .1, .22 * (i + 1)); });
        cam.aspect = innerWidth / innerHeight; const back = cam.aspect < 1 ? 10 : 8; cam.position.set(Math.sin(now() / 1500) * .8, 2.4, back); cam.lookAt(0, .6 - Math.min(5, alt * .06), -14); cam.updateProjectionMatrix();
      }
      return { scene: space, cam, start, update };
    })();

    // ---------- a turn at bat ----------
    // whoever catches: the pet, behind the plate; friends' pets each have their own place there
    const CATCH = .1, post = (nth = 0) => out({ x: nth * 1.3, z: -2.4, yaw: FACE });
    const grip = new THREE.Vector3(), held = new THREE.Vector3();
    const flood = new THREE.HemisphereLight(0xfff6df, 0x9a9a88, 0); scene.add(flood);   // the floodlights, for whoever bats at night
    let on = false, phase = 'wait', clock = 0, pitch = null, aim = { x: 0, y: 1.5 }, hit = null, swung = -1, landed = false, word = '', sub = '', high = false, ghost = null, pressed = false, camAt = new THREE.Vector3(), camTo = new THREE.Vector3(), fresh = true, dirty = true, party = -1, since = 0;
    const rise = angle => Math.tan(clamp(angle, 12, 78) * Math.PI / 180) / 4, peak = h => h.feet >= GOAL ? 330000 * clamp(rise(h.angle) / rise(BEST), .8, 1.4) : Math.min(h.high, 45000);   // only a million feet reaches space
    const next = () => { phase = 'wait'; clock = 0; swung = -1; hit = null; high = false; word = ''; ball.visible = false; fresh = true; pressed = false; pitch = { x: +(Math.random() * 1.3 - .65).toFixed(2), y: +(.85 + Math.random() * 1.15).toFixed(2), time: skill(me.lv).time * (.92 + Math.random() * .16) }; };
    function start() { if (on || !atPlate()) return; on = true; aim = { x: 0, y: 1.4 }; next(); wood.color.setHex(BATS[me.lv.bat]); sub = ''; g.ready(); }
    function quit() { if (!on) return; if (hit && !landed) land(); on = false; party = -1; ball.visible = bat.visible = false; high = false; dirty = true; g.free(); showAll(); }
    function strike() {
      if (!on || phase !== 'fly' || swung >= 0) return;
      const off = clock - pitch.time, r = swing(me.lv, off, aim.x - pitch.x, aim.y - pitch.y); if (clock < .15) return;   // hardly thrown yet
      swung = 0; sfx.swish();
      if (!r) { sub = t(Math.abs(off) >= skill(me.lv).window ? off < 0 ? 'batEarly' : 'batLate' : 'batWide'); return; }
      sfx.crack(r.perfect ? 1 : .6); hit = send({ ...r, night: g.night() }); landed = false; phase = 'hit'; clock = 0; ball.visible = true; word = '';
      hit.feet = hit.carry + Math.round(hit.roll * FEET);   // what it hops and rolls counts too
      g.send({ t: 'bat', feet: hit.feet, carry: r.feet, mph: r.mph, turn: +r.turn.toFixed(2), angle: r.angle });
    }
    const trail = h => { const a = h.turn - FACE; h.dx = -Math.sin(a); h.dz = Math.cos(a); h.long = h.carry / FEET; h.high = highOf(h.angle, h.mph); h.top = h.high / FEET; h.arc = h.view = undefined; };
    // ---------- on the ground ----------
    const landAt = (x, z) => {
      if (g.wet(x, z)) return 'water'; if (g.top(x, z) > g.ground(x, z) + .8) return 'roof'; if (g.road(x, z)) return 'road';
      const a = x - X, b = z - Z, own = parkLand(a * COS - b * SIN, a * SIN + b * COS); if (own) return own;
      if ([[8, 0], [-8, 0], [0, 8], [0, -8]].some(([i, j]) => g.wet(x + i, z + j))) return 'sand'; return g.cold(x, z) ? 'snow' : 'grass';
    };
    // Where a ball goes that meets the ground at p, going `along` (dx, dz) and `up` units a second, turning `spin` radians a second (+: backwards).
    // Every touch depends on how it comes in, how it spins and what it falls on. Worked out in one go: one place for each 60th of a second.
    const STEP = 1 / 60, G = 32.2 / FEET, SIZE = .12 / FEET;
    function bounce(p, dx, dz, along, up, spin) {
      const ox = dx, oz = dz; let { x, y, z } = p, far = 0,   // far: how much further on it got, the way it was hit; what it comes back does not count
        rolling = false, low = g.top(x, z); const way = [[x, y, z, dx, dz, spin]], touches = [], things = g.solids.filter(s => Math.hypot(s.x - x, s.z - z) < 260 && Math.hypot(s.x - robot3.x, s.z - robot3.z) > 1.5);
      const wall = (nx, nz, keep) => {   // off something upright that faces (nx, nz)
        let a = dx * along, b = dz * along; const into = a * nx + b * nz; if (into >= 0) return; a -= (1 + keep) * into * nx; b -= (1 + keep) * into * nz; along = Math.hypot(a, b) * .85; if (along > .01) { dx = a / (along / .85); dz = b / (along / .85); } spin *= -.4; touches.push([way.length, 'wall', -into]);
      };
      for (let n = 0; n < 480; n++) {
        const a = x + dx * along * STEP, b = z + dz * along * STEP, h = g.top(a, b);
        if (h > y + .5 && h > low + .5) { const ex = g.top(a, z) > y + .5, ez = g.top(x, b) > y + .5; wall(ex || !ez ? -Math.sign(dx * along) : 0, ez && !ex ? -Math.sign(dz * along) : 0, .4); }
        else {
          const s = y - low < 3 && things.find(s => Math.hypot(a - s.x, b - s.z) < s.r + .2 && Math.hypot(x - s.x, z - s.z) >= Math.hypot(a - s.x, b - s.z));
          if (s) { const d = Math.hypot(x - s.x, z - s.z) || 1; wall((x - s.x) / d, (z - s.z) / d, .4); } else { x = a; z = b; far = Math.max(far, (x - p.x) * ox + (z - p.z) * oz); if (rolling && h < low - .4) { rolling = false; up = 0; } low = h; }
        }
        if (!rolling) { up -= G * STEP; y += up * STEP; }
        if (rolling || y <= low + .2) {
          const kind = landAt(x, z); y = low + .2;
          if (kind === 'water') { touches.push([way.length, kind, Math.abs(up)]); way.push([x, y - .6, z, dx, dz, 0]); break; }
          const land = LAND[kind];
          if (!rolling) {
            const down = Math.max(0, -up); up = down * land.bounce * (1 - Math.min(.4, down / 110)); touches.push([way.length, kind, down]);
            const slip = along + spin * SIZE, change = Math.sign(slip) * Math.min(land.grip * (down + up), Math.abs(slip) * 2 / 7); along -= change; spin -= change * 2.5 / SIZE;   // the ground holds on to the ball until it no longer slides
            const chance = Math.sin(x * 12.99 + z * 78.23) * 43758.5, kick = (chance - Math.floor(chance) - .5) * 2 * land.bumps * Math.min(1, down / 12), c = Math.cos(kick), s = Math.sin(kick);[dx, dz] = [dx * c - dz * s, dz * c + dx * s];
            if (up < .9) { rolling = true; up = 0; }
          } else {
            const slip = along + spin * SIZE; if (Math.abs(slip) > .3) { const change = Math.sign(slip) * Math.min(land.grip * G * STEP, Math.abs(slip) * 2 / 7); along -= change; spin -= change * 2.5 / SIZE; } else spin = -along / SIZE;
            const slow = land.drag * STEP * (1 + n / 110); if (Math.abs(along) <= slow) { way.push([x, y, z, dx, dz, 0]); break; } along -= Math.sign(along) * slow;
          }
        }
        way.push([x, y, z, dx, dz, spin]);
      }
      return { way, touches, far };
    }
    // everything about a hit that follows from how it left the bat: { feet, angle, turn, mph }
    function send(h) {
      h.spin = spinOf(h.angle, h.mph); h.carry = h.feet; h.time = airtime(h.feet, h.angle, h.mph); trail(h); aimFor(h); const spin = h.spin / 60 * Math.PI * 2; let r;
      h.low = h.angle < 8 && !tall(h);   // along the ground, or nearly: it meets the ground all the way
      const v = Math.min(75, h.mph * 1.467 / FEET), a = h.angle * Math.PI / 180;
      if (h.low) { h.carry = h.time = 0; r = bounce({ x: X, y: 1.3, z: Z }, h.dx, h.dz, v * Math.cos(a), v * Math.sin(a), spin); }
      else if (tall(h)) r = bounce({ x: h.x, y: g.top(h.x, h.z) + .2, z: h.z }, h.dx, h.dz, h.fast, -34, spin * .7);
      else { const x = X + h.dx * h.long, z = Z + h.dz * h.long; r = bounce({ x, y: g.top(x, z) + .2, z }, h.dx, h.dz, Math.min(45, v * .7 * Math.cos(a)), -Math.min(45, v * .8 * Math.sin(a)), spin * .8); }
      h.way = r.way; h.touches = r.touches; h.roll = r.far; h.run = (r.way.length - 1) * STEP; return h;
    }
    const gone = (h, c) => { const u = Math.min(1, c / (fall(h) || 1)); return tall(h) ? u : u * (1.3 - .3 * u); };   // how much of the way through the air it has come
    const ran = (h, c) => { const i = Math.floor(clamp((c - fall(h)) / STEP, 0, h.way.length - 1)); if (!h.sum) { h.sum = [0]; for (let k = 1; k < h.way.length; k++) h.sum[k] = Math.max(h.sum[k - 1], (h.way[k][0] - h.way[0][0]) * h.dx + (h.way[k][2] - h.way[0][2]) * h.dz); } return h.sum[i]; };
    // Up to FAR units away and HIGH feet up a ball really flies there. Anything more climbs for UP seconds, passes over the city, and drops in DOWN seconds;
    // from SKY feet up it leaves the city below and goes through the sky in between
    const FAR = 700, HIGH = 800, SKY = 3000, UP = 3, DOWN = 1.6, tall = h => h.long > FAR || h.high > HIGH, fall = h => h.time + (tall(h) ? UP + DOWN : 0), whole = h => fall(h) + h.run, partOf = (h, c) => c >= fall(h) ? 'roll' : !tall(h) ? 'real' : c < UP ? 'up' : c < UP + h.time ? aloft(h) ? 'sky' : 'over' : 'down';
    // How far away a ball lands, in units, by the feet it flew: true to scale as far as FAR, then drawn together, so that further is always
    // further, up to the far shore at END for ROUND feet. Anything longer goes round the world and comes down on the city.
    const END = 1300, ROUND = 22000, reach = long => long <= FAR ? long : FAR + (END - FAR) * Math.log(long / FAR) / Math.log(ROUND / FEET / FAR), round = h => h.carry > ROUND, aloft = h => h.high > SKY || round(h);
    function aimFor(h) {
      if (!tall(h)) return; h.fast = 22 * Math.cos(h.angle * Math.PI / 180) / Math.cos(BEST * Math.PI / 180); const good = (x, z) => !g.wet(x, z) && g.top(x, z) < g.ground(x, z) + 1;
      if (round(h)) { for (let i = 0; i < 40; i++) { const d = 280 + Math.random() * 160, a = h.turn - FACE + (Math.random() - .5) * .3 * (i / 10); h.x = X - Math.sin(a) * d; h.z = Z + Math.cos(a) * d; if (good(h.x, h.z)) return; } return; }
      const d = reach(h.long), to = a => { h.dx = -Math.sin(a); h.dz = Math.cos(a); h.x = X + h.dx * d; h.z = Z + h.dz * d; }, a = h.turn - FACE;
      if (h.long > FAR) for (let k = 0; k <= 20; k++) for (const s of [1, -1]) { to(a + s * k * .01); if (good(h.x, h.z)) return; }   // a few degrees aside, if that keeps it dry
      to(a);
    }
    // one smooth arc from the bat to where it lands, as high as it takes to pass over what stands in its way
    const alongOf = u => u * (1.3 - .3 * u), place = (h, u, to) => {
      const d = h.long * alongOf(u), x = X + h.dx * d, z = Z + h.dz * d;
      if (h.arc === undefined) { h.end = g.top(X + h.dx * h.long, Z + h.dz * h.long) + .2; h.arc = h.top; for (let v = .06; v < .9; v += .01) { const w = h.long * alongOf(v), high = g.top(X + h.dx * w, Z + h.dz * w) + 1; if (high > 2) h.arc = Math.max(h.arc, (high - mix(1.3, h.end, v)) / (4 * v * (1 - v))); } }
      return to.set(x, Math.max(g.ground(x, z) + .2, mix(1.3, h.end, u) + 4 * h.arc * u * (1 - u)), z);
    };
    // where the ball is, c seconds after it was hit
    function where(h, c, to) {
      const part = partOf(h, c);
      if (part === 'roll') { const at = clamp((c - fall(h)) / STEP, 0, h.way.length - 1), n = Math.floor(at), a = h.way[n], b = h.way[Math.min(n + 1, h.way.length - 1)], f = at - n; return to.set(mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f)); }
      if (part === 'real') return place(h, Math.min(1, c / h.time), to);
      if (part === 'up' || part === 'over') {   // up, and high over the city to where it starts to drop, slowing down evenly to the speed it drops with
        const back = h.fast * DOWN, ex = h.x - h.dx * back, ez = h.z - h.dz * back, top = clamp(h.high / FEET * .55, 130, 210), s = Math.min(1, c / UP), v = clamp((c - UP) / h.time, 0, 1), way = Math.hypot(ex - X, ez - Z), all = UP + h.time, k = clamp(1 - h.fast * all / Math.max(1, way), -1, 1), q = clamp(c / all, 0, 1), f = q * (1 + k - k * q);
        const drop = g.top(h.x, h.z) + .2 + 34 * DOWN + 10 * DOWN * DOWN; return to.set(mix(X, ex, f), part === 'up' ? 1.3 + top * s * (1.6 - .6 * s) : mix(top + 1.3, drop, v * v) + 90 * v * (1 - v), mix(Z, ez, f));
      }
      const s = 1 - Math.min(1, (c - UP - h.time) / DOWN), low = g.top(h.x, h.z) + .2, left = s * DOWN; return to.set(h.x - h.dx * h.fast * left, low + 34 * left + 10 * left * left, h.z - h.dz * h.fast * left);
    }
    function land() {
      landed = true; const before = me.best; me.bank += hit.feet; me.best = Math.max(me.best, hit.feet); save(); dirty = true; score();
      word = (hit.feet > before ? '🏆 ' : '') + num(hit.feet) + ' ft'; sub = `📐 ${hit.angle}°  🎯 ${hit.barrel}%\n💨 ${num(hit.mph)} mph\n🌀 ${num(Math.abs(hit.spin))} · 🌱 +${num(hit.roll * FEET)} ft`;
      if (hit.feet >= GOAL) { sfx.fanfare(); sfx.cheer(); party = 0; }
      else if (hit.feet >= 400 || hit.feet > before) sfx.cheer(); else sfx.bump(.3);
    }
    // it spins as it was hit while it flies, and on the ground it turns as fast as it goes
    const axle = new THREE.Vector3(), stepOf = (h, c) => Math.floor(Math.max(0, c - fall(h)) / STEP);
    const heard = (h, c, dt) => { if (c < fall(h)) return; for (const [n, kind, hard] of h.touches) if (n <= stepOf(h, c) && (n > stepOf(h, c - dt) || c - dt < fall(h))) if (kind === 'water') sfx.splash(.4); else if (hard > 1.5) sfx.bump(Math.min(.5, hard / 60) * (LAND[kind] ? .5 + LAND[kind].bounce : 1)); };
    function turnBall(h, c, dt) {
      if (c >= whole(h)) return; const now = c >= fall(h) ? h.way[Math.min(stepOf(h, c), h.way.length - 1)] : [0, 0, 0, h.dx, h.dz, h.spin / 60 * 6.283];
      axle.set(now[4], 0, -now[3]); ball.rotateOnWorldAxis(axle, -dt * clamp(now[5] * .18, -40, 40));   // about a fifth of its real spin: a real one is too fast to be seen
    }
    const at = new THREE.Vector3(), want = new THREE.Vector3(), aimAt = new THREE.Vector3();
    function drive(dt, keys) {   // this player's own turn
      clock += dt; since += dt; const s = skill(me.lv);
      if (keys.left) aim.x -= 3 * dt; if (keys.right) aim.x += 3 * dt; if (keys.up) aim.y += 3 * dt; if (keys.down) aim.y -= 3 * dt; aim.x = clamp(aim.x, -1.1, 1.1); aim.y = clamp(aim.y, .4, 2.5);
      if (phase === 'wait') { arm.rotation.x = -clock * 3; if (clock > 1.15) { phase = 'fly'; clock = 0; arm.rotation.x = 1.2; sfx.swish(); ball.visible = true; } }
      if (phase === 'fly') {
        const u = clock / pitch.time; { const past = clamp((clock - pitch.time) / CATCH, 0, 1), v = Math.min(1, u); ball.position.set(-mix(mix(1.04, pitch.x, v), 0, past), mix(mix(3.2, pitch.y, v) + 1.6 * v * (1 - v), .85, past), mix(MOUND, 0, v) - past * 1.9); out(ball.position); } ball.rotation.x += dt * 12;
        if (clock > pitch.time + s.window + .05 && swung < 0) { swung = 9; sub = t('batLate'); }
        if (clock > pitch.time + CATCH && ball.visible) { ball.visible = false; if (g.pet()) sfx.bump(.35); }   // into the mitt
        if (clock > pitch.time + 1.3) next();
      }
      if (phase === 'hit') {
        const all = whole(hit), sky = partOf(hit, clock) === 'sky'; if (sky !== high) { high = sky; if (sky) trip.start(0); else fresh = true; }
        where(hit, Math.min(clock, all), ball.position); turnBall(hit, clock, dt); heard(hit, clock, dt);
        if (sky) { const u = mix(.09, .95, (clock - UP) / hit.time); trip.update(dt, u, peak(hit) * 4 * u * (1 - u), hit.night); }
        if (clock >= all) { if (!landed) land(); }
        if (clock > all + (hit.feet >= GOAL ? 4.5 : 2.3) && !g.open()) next();
      }
      if (party >= 0 && (party += dt) > 12) party = -1;
      if (swung >= 0) swung += dt;
      // the batter stands to the left of the plate as one looks at the city, turned towards it
      const w = swung < 0 || swung >= 9 ? 0 : clamp(swung / .16, 0, 1), tw = swung >= 0 && swung < 9 ? Math.sin(w * Math.PI / 2) : 0;
      const m = g.place(out({ x: 1.5 - aim.x * .8, z: -.15, yaw: FACE - Math.PI / 2 + tw * .7 }));
      // held in both hands up over the shoulder, moved with the aim, for there is nothing else to see it by; then level and round in front
      g.arms(m, -1.35 - (aim.y - 1.4) * .35 * (1 - tw)); m.updateMatrixWorld(true); grip.set(0, 0, 0); for (const a of m.userData.arms) grip.add(held.set(0, -m.userData.hand, 0).applyMatrix4(a.matrixWorld)); park.worldToLocal(grip.multiplyScalar(.5));
      const size = clamp(m.scale.y * 2, .8, 1.1), level = Math.asin(clamp((aim.y - grip.y) / 1.3, -.9, .9)); bat.visible = true; bat.scale.setScalar(size);
      bat.rotation.set(0, Math.PI + mix(-2.2, 1.2, tw), mix(-.5, level - Math.PI / 2, Math.min(1, w * 2)), 'YXZ');
      bat.position.copy(held.set(0, -.3 * size, 0).applyEuler(bat.rotation)).add(grip);
    }
    // friends see each other's hits when they stand near
    function hear(m, seat) {
      if (!Number.isFinite(m.feet) || m.feet < 0 || m.feet > 5e6 || !Number.isFinite(m.turn) || Math.abs(m.turn) > .7 || !Number.isFinite(m.angle) || Math.abs(m.angle) > 90) return;
      const ok = v => Number.isFinite(v) && v >= 0 && v <= 5e6, far = ok(m.carry) ? m.carry : m.feet;
      const f = g.crew[seat]; f.batBest = Math.max(f.batBest || 0, Math.round(m.feet)); dirty = true;
      if (!on && g.near(X, Z, 170)) { ghost = send({ feet: far, turn: m.turn, angle: m.angle, mph: ok(m.mph) ? m.mph : Math.sqrt(far * 32.2) / 1.467 }); ghost.t = 0; sfx.crack(.4); }
    }
    const atPlate = () => { const p = g.player(); return !!p && p === g.walker() && Math.hypot(p.x - X, p.z - Z) < HOME.r; };
    function update(dt) {
      if (ghost) { ghost.t += dt; if (ghost.t >= whole(ghost) + 1 || on || partOf(ghost, ghost.t) === 'sky') { ghost = null; if (!on) ball.visible = false; } else { ball.visible = true; where(ghost, Math.min(ghost.t, whole(ghost)), ball.position); turnBall(ghost, ghost.t, dt); } }
      flood.intensity = on && g.night() ? .75 : 0; showAll();
    }
    // What the camera must do on the way, worked out once for each hit and smoothed, so that it never has to jump: how much higher it has to
    // go to pass over what is under it, and when a building behind the ball makes it look down from above instead. One value every TICK seconds.
    const TICK = .05;
    function viewOf(h) {
      if (h.view) return h.view; const n = Math.ceil(whole(h) / TICK) + 2, p = new THREE.Vector3(), lift = [], shut = [];
      for (let i = 0; i < n; i++) {
        const c = Math.min(i * TICK, whole(h)), part = partOf(h, c); where(h, c, p); const tops = [.35, .7, 1].map(f => g.top(p.x - h.dx * 9 * f, p.z - h.dz * 9 * f)), down = part === 'roll' || part === 'down' && c > fall(h) - .6;
        shut.push(down && Math.max(...tops) > p.y + 2.6 ? 1 : 0); lift.push(part === 'sky' || down ? 0 : Math.max(0, ...tops.map(t => t + 2.4 - p.y - 3.2)));
      }
      const widest = (a, k) => a.map((_, i) => { let m = 0; for (let j = Math.max(0, i - k); j <= Math.min(n - 1, i + k); j++) m = Math.max(m, a[j]); return m; });
      const soft = (a, k) => a.map((_, i) => { let m = 0; for (let j = i - k; j <= i + k; j++) m += a[clamp(j, 0, n - 1)]; return m / (2 * k + 1); });
      // where it is awaited when it comes out of the sky: behind the landing, on the lowest spot there, for up on a roof the ball would whizz past
      const stand = new THREE.Vector3(0, 1e9, 0), way = Math.atan2(h.dx, h.dz);
      for (const d of [15, 11, 19]) for (const a of [0, .3, -.3, .6, -.6, .9, -.9, 1.2, -1.2]) { const x = h.x - Math.sin(way + a) * d, z = h.z - Math.cos(way + a) * d, y = Math.max(g.top(x, z), g.top(x + 1.5, z), g.top(x - 1.5, z), g.top(x, z + 1.5), g.top(x, z - 1.5)) + 6; if (y < stand.y - 1) stand.set(x, y, z); }
      return h.view = { stand, lift: soft(soft(widest(lift, 16), 8), 8), shut: soft(soft(widest(shut, 12), 6), 6) };
    }
    const seen = (a, c) => { const t = clamp(c / TICK, 0, a.length - 1), i = Math.floor(t); return mix(a[i], a[Math.min(i + 1, a.length - 1)], t - i); };
    // it hangs on the ball by a spring that keeps up with its speed and softens every knock
    const rig = new THREE.Vector3(), speed = new THREE.Vector3(), was = new THREE.Vector3(), from = new THREE.Vector3(), fromTo = new THREE.Vector3(), knock = new THREE.Vector3(), PULL = 12;
    const smooth = v => { const u = clamp(v, 0, 1); return u * u * (3 - 2 * u); };
    function camera(cam) {
      const narrow = cam.aspect < 1;
      if (phase !== 'hit') {
        out(want.set(narrow ? .45 : .1, narrow ? 2.6 : 2.35, narrow ? -5.9 : -4.6)); out(aimAt.set(narrow ? .35 : 0, narrow ? .7 : 1.9, 8));
        const k = fresh ? 1 : .2; camAt.lerp(want, k); camTo.lerp(aimAt, k); from.copy(camAt); fromTo.copy(camTo); fresh = false; since = 0; rig.set(0, -99, 0);
      } else {
        if (!hit.view) fresh = true; const v = viewOf(hit), part = partOf(hit, clock); where(hit, Math.min(clock, whole(hit)), at);
        if (fresh || rig.y < -50) { rig.copy(at); was.copy(at); speed.set(0, 0, 0); fresh = false; }
        if (since > 0) {
          knock.copy(at).sub(was).divideScalar(since); const steps = Math.ceil(since / .009), dt = since / steps;   // how fast the ball goes
          for (let i = 1; i <= steps; i++) for (const k of ['x', 'y', 'z']) { const goal = mix(was[k], at[k], i / steps); speed[k] += ((goal - rig[k]) * PULL * PULL + (knock[k] - speed[k]) * 2 * PULL) * dt; rig[k] += speed[k] * dt; }
          was.copy(at); since = 0;
        }
        // behind the ball; once that is high over the city, just above it and looking down
        const shut = smooth(seen(v.shut, clock)), over = Math.max(shut, part === 'up' ? smooth((clock - 1) / 1.4) : part === 'over' ? 1 : part === 'down' && !aloft(hit) ? smooth((fall(hit) - clock) / 1.1) : 0);
        want.set(rig.x - hit.dx * mix(9, 1.6, over), rig.y + mix(3.2, 6.5 + 4 * shut, over) + seen(v.lift, clock) * (1 - over), rig.z - hit.dz * mix(9, 1.6, over)); want.y = Math.max(want.y, g.ground(want.x, want.z) + 1.2); aimAt.lerpVectors(rig, at, .4);
        if (clock < 1.1 && part !== 'sky') { const k = smooth(clock / 1.1); want.lerpVectors(from, want, k); aimAt.lerpVectors(fromTo, aimAt, smooth(clock / .35)); }
        // out of the sky it is seen from where it will land
        if (aloft(hit) && tall(hit) && clock > UP + hit.time) {
          const k = Math.max(shut, smooth((clock - fall(hit)) / 1.2)); knock.copy(v.stand); want.lerpVectors(knock, want, k);
        }
        camAt.copy(want); camTo.copy(aimAt);
      }
      cam.position.copy(camAt); cam.lookAt(camTo); return cam;
    }
    // pointing at it: with a mouse the ring follows the pointer, a finger drags it
    function point(x, y, cam) {
      const v = park.worldToLocal(at.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, .5).unproject(cam)), eye = park.worldToLocal(want.copy(cam.position)), f = -eye.z / (v.z - eye.z);
      if (f > 0) { aim.x = clamp(-eye.x - (v.x - eye.x) * f, -1.1, 1.1); aim.y = clamp(eye.y + (v.y - eye.y) * f, .4, 2.5); }
    }
    const drag = (dx, dy) => { const k = 7 / innerHeight; aim.x = clamp(aim.x + dx * k, -1.1, 1.1); aim.y = clamp(aim.y - dy * k, .4, 2.5); };

    // ---------- money ----------
    const worth = () => Math.floor(me.bank * rate(me.lv));
    function change() { const v = worth(); if (v < 1) return; me.cash += v; me.bank = 0; save(); dirty = true; sfx.chime(); }
    function buy(i) { const u = UPS[i], l = me.lv[u.key]; if (l >= u.max || me.cash < price(i, l)) return; me.cash -= price(i, l); me.lv[u.key]++; save(); dirty = true; sfx.fanfare(); wood.color.setHex(BATS[me.lv.bat]); }
    const canBuy = () => UPS.some((u, i) => me.lv[u.key] < u.max && me.cash + worth() >= price(i, me.lv[u.key]));

    let panel = false;
    function showAll() {
      g.hide('batHud', !on); g.hide('swing', !on || phase === 'hit');
      const flying = on && phase === 'hit'; g.hide('batFt', !(on && (flying || word))); robot.visible = !(flying && clock > .3);
      if (on) { g.write('batFt', flying && !landed ? num(Math.min(hit.feet, hit.carry * gone(hit, clock) + ran(hit, clock) * FEET)) + ' ft' : word); g.write('batWord', sub); }
      const here = !on && atPlate() && g.mayStart(); g.hide('bat', !here); if (here !== panel) { panel = here; dirty = true; }
      if (!dirty) return; dirty = false; score();
      const rows = g.crew.filter(f => f.linked && f.batBest).map(f => `${g.name(f)}: ${num(f.batBest)} ft`);
      g.write('batRole', t('batSaved', { feet: num(me.bank) })); g.write('batTime', '💵 $' + num(me.cash)); g.write('batScore', ['🏆 ' + num(me.best) + ' ft', ...rows].join('\n'));
      g.write('batQuit', t('batShop')); g.glow('batQuit', canBuy());
      g.write('batSays', t('batPlace') + '\n' + t('batHow') + '\n🏆 ' + num(me.best) + ' ft · 💵 $' + num(me.cash));
      g.write('batChange', t('batChange', { feet: num(me.bank), cash: num(worth()) })); g.able('batChange', worth() > 0);
      UPS.forEach((u, i) => { const l = me.lv[u.key], full = l >= u.max; g.write('batUp' + i, `${u.icon} ${t('up_' + u.key)} ${l}/${u.max}\n${full ? t('batFull') : '$' + num(price(i, l))}`); g.able('batUp' + i, !full && me.cash >= price(i, l)); });
    }
    score();
    return {
      update, drive, camera, post, bounce, landAt, send, reach, start, quit, strike, hear, change, buy, point, drag, me, trip, ball, get playing() { return on; }, get batting() { return on && phase !== 'hit'; }, get sky() { return on && high; }, get white() { return on && phase === 'hit' && tall(hit) && aloft(hit) ? Math.max(0, 1 - Math.min(Math.abs(clock - UP), Math.abs(clock - UP - hit.time)) / .3) : 0; }, get party() { return party; }, get flown() { return hit ? whole(hit) : 0; },
      get phase() { return phase; }, get pitch() { return pitch; }, get aim() { return aim; }, set aim(v) { aim = v; }, get clock() { return clock; }, set clock(v) { clock = v; }, get hit() { return hit; }, get landed() { return landed; }, refresh() { dirty = true; },
    };
  }
  return { HOME, FACE, turned, LAND, UPS, GOAL, warm, paintLand, paint, build, make, swing, strength, rate, price, skill };
})();
