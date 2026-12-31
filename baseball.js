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
  const airtime = (feet, angle, mph) => angle < 8 ? Math.min(3.2, 1 + feet / 160) : Math.min(2 * mph * 1.467 * Math.sin(angle * Math.PI / 180) / 32.2, 3.4 + .8 * Math.max(0, Math.log10(feet / 400)));
  const GOAL = 1e6, price = (i, level) => Math.round(UPS[i].cost * Math.pow(UPS[i].grow, level));
  const strength = lv => 90 * Math.pow(1.36, lv.power) * Math.pow(1.62, lv.bat), rate = lv => .1 * Math.pow(1.3, lv.fans);
  const skill = lv => ({ window: .23 + .02 * lv.eye, reach: 1 + .08 * lv.eye, time: .68 + .05 * lv.eye });
  const BEST = 29;   // degrees: the angle that carries furthest here
  // off: seconds too early (-) or late (+); dx, dy: how far to the side of the ball and above it the bat came.
  // The bat turns as it comes round: early it has turned too far and lifts the ball to the left, late it is still behind and keeps it low to the right.
  // Under the ball sends it up high, over it sends it along the ground; the further from the middle of the bat, the less of the strength gets through.
  function swing(lv, off, dx, dy) {
    const miss = Math.hypot(dx, dy), s = skill(lv), a = 1 - Math.abs(off) / s.window, b = 1 - miss / s.reach; if (a <= 0 || b <= 0) return null;
    const perfect = a > .75 && b > .65, angle = Math.round(clamp(BEST - dy / s.reach * 48 - off / s.window * 9, -25, 82));
    const carry = 1 - .5 * clamp((Math.abs(angle - BEST) - 14) / 40, 0, 1), feet = Math.max(5, Math.round(strength(lv) * (.15 + .85 * a) * (.15 + .85 * b) * carry * (perfect ? 1.5 : 1)));
    return { feet, perfect, angle, barrel: Math.round(b * 100), mph: Math.round(Math.sqrt(feet * 32.2 / Math.max(.3, Math.sin(2 * Math.max(8, angle) * Math.PI / 180))) / 1.467), turn: clamp(off / s.window, -1, 1) * .42 };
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
    robot.scale.setScalar(1.3); robot.position.set(0, 0, MOUND + .9); robot.rotation.y = Math.PI; park.add(robot);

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
    const flood = new THREE.HemisphereLight(0xfff6df, 0x9a9a88, 0); scene.add(flood);   // the floodlights, for whoever bats at night
    let on = false, phase = 'wait', clock = 0, pitch = null, aim = { x: 0, y: 1.5 }, hit = null, swung = -1, landed = false, word = '', sub = '', high = false, ghost = null, pressed = false, camAt = new THREE.Vector3(), camTo = new THREE.Vector3(), fresh = true, dirty = true, party = -1;
    const rise = angle => Math.tan(clamp(angle, 12, 78) * Math.PI / 180) / 4, peak = h => h.feet >= GOAL ? 330000 * clamp(rise(h.angle) / rise(BEST), .8, 1.4) : Math.min(h.feet * rise(h.angle), 45000);   // only a million feet reaches space
    const next = () => { phase = 'wait'; clock = 0; swung = -1; hit = null; high = false; word = ''; ball.visible = false; fresh = true; pressed = false; pitch = { x: +(Math.random() * 1.3 - .65).toFixed(2), y: +(.85 + Math.random() * 1.15).toFixed(2), time: skill(me.lv).time * (.92 + Math.random() * .16) }; };
    function start() { if (on || !atPlate()) return; on = true; aim = { x: 0, y: 1.4 }; next(); wood.color.setHex(BATS[me.lv.bat]); sub = ''; g.ready(); }
    function quit() { if (!on) return; if (hit && !landed) land(); on = false; party = -1; ball.visible = bat.visible = false; high = false; dirty = true; g.free(); showAll(); }
    function strike() {
      if (!on || phase !== 'fly' || swung >= 0) return;
      const off = clock - pitch.time, r = swing(me.lv, off, aim.x - pitch.x, aim.y - pitch.y); if (clock < .15) return;   // hardly thrown yet
      swung = 0; sfx.swish();
      if (!r) { sub = t(Math.abs(off) >= skill(me.lv).window ? off < 0 ? 'batEarly' : 'batLate' : 'batWide'); return; }
      sfx.crack(r.perfect ? 1 : .6); hit = { ...r, time: airtime(r.feet, r.angle, r.mph), night: g.night() }; landed = false; phase = 'hit'; clock = 0; ball.visible = true; word = '';
      trail(hit); aimFor(hit); g.send({ t: 'bat', feet: r.feet, turn: +r.turn.toFixed(2), angle: r.angle });
    }
    const trail = h => { const a = h.turn - FACE; h.dx = -Math.sin(a); h.dz = Math.cos(a); h.long = h.feet / FEET; h.top = h.angle < 8 ? 0 : Math.min(h.long * Math.tan(h.angle * Math.PI / 180) / 4, 70 + h.long * .05); };
    // Up to FAR units a ball really flies there. Anything longer leaves the picture after UP seconds, goes through the sky, and drops back on the city in DOWN seconds
    const FAR = 430, UP = .8, DOWN = 1.5, tall = h => h.long > FAR, whole = h => h.time + (tall(h) ? UP + DOWN : 0), partOf = (h, c) => !tall(h) ? 'real' : c < UP ? 'up' : c < UP + h.time ? 'sky' : 'down';
    function aimFor(h) {   // somewhere dry in the city, roughly the way it went
      if (!tall(h)) return; for (let i = 0; i < 40; i++) { const d = 250 + Math.random() * 175, a = h.turn - FACE + (Math.random() - .5) * .3 * (i / 10), x = X - Math.sin(a) * d, z = Z + Math.cos(a) * d; h.x = x; h.z = z; if (!g.wet(x, z) && g.top(x, z) < 1) break; }
    }
    const place = (h, u, to) => { const d = h.long * (1 - Math.pow(1 - u, h.top ? 1.25 : 2)), x = X + h.dx * d, z = Z + h.dz * d; to.set(x, Math.max(g.top(x, z) + .2, h.top ? 1.3 * (1 - u) + 4 * h.top * u * (1 - u) : g.ground(x, z) + .2 + Math.abs(Math.cos(Math.sqrt(u) * 14)) * 1.2 * (1 - u) * (1 - u)), z); return to; };   // low ones bounce along
    // where the ball is, c seconds after it was hit
    function where(h, c, to) {
      const part = partOf(h, c); if (part === 'real') return place(h, Math.min(1, c / h.time), to);
      if (part !== 'down') { const s = Math.min(1, c / UP); return to.set(X + h.dx * 130 * s, 1.3 + (h.angle < 8 ? 40 : 75) * s, Z + h.dz * 130 * s); }
      const s = 1 - Math.min(1, (c - UP - h.time) / DOWN), low = g.top(h.x, h.z) + .2; return to.set(h.x - h.dx * 70 * s, low + 85 * s * (2 - s) * .8, h.z - h.dz * 70 * s);
    }
    function land() {
      landed = true; const before = me.best; me.bank += hit.feet; me.best = Math.max(me.best, hit.feet); save(); dirty = true; score();
      word = (hit.feet > before ? '🏆 ' : '') + num(hit.feet) + ' ft'; sub = `📐 ${hit.angle}°  🎯 ${hit.barrel}%\n💨 ${num(hit.mph)} mph`;
      if (hit.feet >= GOAL) { sfx.fanfare(); sfx.cheer(); party = 0; }
      else if (hit.feet >= 400 || hit.feet > before) sfx.cheer(); else sfx.bump(.3);
    }
    const at = new THREE.Vector3(), want = new THREE.Vector3(), aimAt = new THREE.Vector3();
    function drive(dt, keys) {   // this player's own turn
      clock += dt; const s = skill(me.lv);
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
        where(hit, Math.min(clock, all), ball.position); ball.rotation.x += dt * (landed ? 0 : 16);
        if (sky) { const u = mix(.03, .97, (clock - UP) / hit.time); trip.update(dt, u, peak(hit) * 4 * u * (1 - u), hit.night); }
        if (clock >= all) { if (!landed) land(); ball.position.y += Math.abs(Math.sin((clock - all) * 6)) * .8 * Math.max(0, 1 - (clock - all)); }
        if (clock > all + (hit.feet >= GOAL ? 4.5 : 2.3) && !g.open()) next();
      }
      if (party >= 0 && (party += dt) > 12) party = -1;
      if (swung >= 0) swung += dt;
      // the batter stands to the left of the plate as one looks at the city, turned towards it
      const w = swung < 0 || swung >= 9 ? 0 : clamp(swung / .16, 0, 1), tw = swung >= 0 && swung < 9 ? Math.sin(w * Math.PI / 2) : 0;
      const m = g.place(out({ x: 1.5 - aim.x * .8, z: -.15, yaw: FACE - Math.PI / 2 + tw * .7 }));
      bat.visible = true; bat.position.set(1.0 - aim.x * .8 - tw * .15, mix(1.55 + (aim.y - 1.4) * .45, aim.y, tw), -.3 + tw * .35);   // the bat is held where one aims: there is nothing else to see it by
      bat.rotation.set(0, 0, 0, 'YXZ');
      // held up over the shoulder, then level and round in front
      bat.rotation.y = Math.PI + mix(-2.2, 1.2, tw); bat.rotation.x = 0; bat.rotation.z = mix(-.5, -1.5, Math.min(1, w * 2)) ;
      g.arms(m, -1.35, tw);
    }
    // friends see each other's hits when they stand near
    function hear(m, seat) {
      if (!Number.isFinite(m.feet) || m.feet < 1 || m.feet > 5e6 || !Number.isFinite(m.turn) || Math.abs(m.turn) > .7 || !Number.isFinite(m.angle) || Math.abs(m.angle) > 90) return;
      const f = g.crew[seat]; f.batBest = Math.max(f.batBest || 0, Math.round(m.feet)); dirty = true;
      if (!on && g.near(X, Z, 170)) { ghost = { feet: m.feet, turn: m.turn, angle: m.angle, time: airtime(m.feet, m.angle, Math.sqrt(m.feet * 32.2 / Math.max(.3, Math.sin(2 * Math.max(8, m.angle) * Math.PI / 180))) / 1.467), t: 0 }; trail(ghost); sfx.crack(.4); }
    }
    const atPlate = () => { const p = g.player(); return !!p && p === g.walker() && Math.hypot(p.x - X, p.z - Z) < HOME.r; };
    function update(dt) {
      if (ghost) { ghost.t += dt; if (ghost.t >= ghost.time || on || partOf(ghost, ghost.t) === 'sky') { ghost = null; if (!on) ball.visible = false; } else { ball.visible = true; where(ghost, ghost.t, ball.position); } }
      flood.intensity = on && g.night() ? .75 : 0; showAll();
    }
    function camera(cam) {
      const narrow = cam.aspect < 1;
      if (phase !== 'hit') { out(want.set(narrow ? .45 : .1, narrow ? 2.6 : 2.35, narrow ? -5.9 : -4.6)); out(aimAt.set(narrow ? .35 : 0, narrow ? .7 : 1.9, 8)); }
      else {
        where(hit, clock, at); aimAt.copy(at);
        // coming back down it is seen from where it will land
        if (partOf(hit, clock) === 'down') { want.set(hit.x - hit.dx * 15, 0, hit.z - hit.dz * 15); want.y = g.top(want.x, want.z) + 6; } else { want.set(at.x - hit.dx * 9, at.y + 3.2, at.z - hit.dz * 9); want.y = Math.max(want.y, g.top(want.x, want.z) + 1.8); }
      }
      const k = fresh ? 1 : phase === 'hit' ? Math.min(.35, .1 + clock * .4) : .2; fresh = false; camAt.lerp(want, k); camTo.lerp(aimAt, phase === 'hit' ? Math.min(1, .3 + clock * 2) : k * 1.6); cam.position.copy(camAt); cam.lookAt(camTo); return cam;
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
      if (on) { g.write('batFt', flying && !landed ? num(hit.feet * Math.min(1, clock / whole(hit))) + ' ft' : word); g.write('batWord', sub); }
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
      update, drive, camera, post, start, quit, strike, hear, change, buy, point, drag, me, trip, ball, get playing() { return on; }, get batting() { return on && phase !== 'hit'; }, get sky() { return on && high; }, get white() { return on && phase === 'hit' && tall(hit) ? Math.max(0, 1 - Math.min(Math.abs(clock - UP), Math.abs(clock - UP - hit.time)) / .3) : 0; }, get party() { return party; }, get flown() { return hit ? whole(hit) : 0; },
      get phase() { return phase; }, get pitch() { return pitch; }, get aim() { return aim; }, set aim(v) { aim = v; }, get clock() { return clock; }, set clock(v) { clock = v; }, get hit() { return hit; }, get landed() { return landed; }, refresh() { dirty = true; },
    };
  }
  return { HOME, FACE, turned, UPS, GOAL, warm, paintLand, paint, build, make, swing, strength, rate, price, skill };
})();
