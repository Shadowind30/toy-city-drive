// The launch site on an island of its own off Coral Bay, the spaceship on its rocket, and the Moon. A trip is worked out from
// nothing but the seconds since somebody got in, so that it looks the same on every screen; whoever gets in before lift-off comes
// along. The Moon and the way there lie far below the land, where nobody can see them from up here. Positions on the island are "rug
// pixels", those on the Moon units from its middle.
const SPACE = (() => {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  // ---------- the island ----------
  const COAST = [[-4200,6540],[-4780,6540],[-4990,6330],[-5000,5900],[-5080,4950],[-5400,4580],[-6100,4440],[-6900,4500],[-7330,4820],[-7430,5600],[-7440,6500],[-7440,7180],[-7200,7390],[-5400,7400],[-5010,7260],[-4960,6900],[-4780,6760],[-4200,6760]];
  CITY.islands.push(COAST);
  const SHEET = [-7560, 4320, -4500, 7520, .7];
  const PAD = { x: -6900, y: 5300, r: 24 }, HALL = { x: -5760, y: 5300, hx: 18, hz: 14, h: 38 }, CONTROL = { x: -5760, y: 5960, hx: 9, hz: 6 }, RUNWAY = { x0: -7300, x1: -5150, y: 7130 }, HANGAR = { x: -5330, y: 6840, hx: 11, hz: 12 }, STAND = { x: -6330, y: 5720 };
  AIRPORTS.strips.push([-7400, 7000, -5050, 7260]);
  CITY.roads.push(
    { quiet: 1, w: 120, p: [[-4200,6650],[-5200,6650],[-6100,6650]] },
    { quiet: 1, w: 120, p: [[-6100,7130],[-6100,6300],[-6100,5300]] },
    { quiet: 1, w: 190, p: [[-5950,5300],[-6300,5300],[-6680,5300]] },
    { quiet: 1, w: 150, p: [[RUNWAY.x0,RUNWAY.y],[RUNWAY.x1,RUNWAY.y]] },
    { quiet: 1, w: 120, p: [[HANGAR.x,7130],[HANGAR.x,7050],[HANGAR.x,6980]] },
    { quiet: 1, w: 150, p: [[-6100,5960],[-6000,5960],[-5910,5960]] },
  );
  function paint(ctx) {
    const disc = (x, y, r, c) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = c; ctx.fill(); };
    disc(PAD.x, PAD.y, PAD.r * 10 + 12, '#8d8f99'); disc(PAD.x, PAD.y, PAD.r * 10, '#b9bac2');
    ctx.strokeStyle = '#f2b81e'; ctx.lineWidth = 9; ctx.setLineDash([34, 22]); ctx.beginPath(); ctx.arc(PAD.x, PAD.y, PAD.r * 10 - 26, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#5b5d68'; ctx.fillRect(PAD.x - 230, PAD.y - 26, 170, 52);   // where the flames go
    // the two tracks the rocket rolls on
    for (const k of [-46, 46]) { ctx.fillStyle = '#c9b48c'; ctx.fillRect(PAD.x + 110, PAD.y + k - 20, HALL.x - 180 - PAD.x - 110, 40); }
    // parking by the control centre, and the numbers of the runway
    ctx.strokeStyle = '#eef'; ctx.lineWidth = 5; for (let i = 0; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(-6050 + i * 28, 5895); ctx.lineTo(-6050 + i * 28, 5935); ctx.stroke(); }
    ctx.fillStyle = '#eef'; for (const x of [RUNWAY.x0 + 30, RUNWAY.x1 - 110]) for (let k = -3; k <= 3; k++) ctx.fillRect(x, RUNWAY.y + k * 18 - 5, 80, 10);
  }
  function mask(ctx) { ctx.beginPath(); ctx.arc(PAD.x, PAD.y, PAD.r * 10, 0, 7); ctx.fillStyle = '#f00'; ctx.fill(); }

  // ---------- the Moon ----------
  const Y = -2000, VOYAGE = -3500, R = 146, G = 3.2, mx = () => MAP.wx(-6200), mz = () => MAP.wz(5900);
  const CRATERS = [[-42,-74,34,9],[62,46,22,6],[-88,-28,16,5],[16,90,18,5],[98,-60,20,6],[-26,52,10,3],[30,-96,12,3.5],[-108,74,18,5],[120,18,13,4],[-66,108,12,3],[70,-112,14,4],[-128,-12,9,2.5],[40,122,9,2.5],[-14,-28,5,1.3],[24,30,5,1.4],[-64,6,6,1.6],[-34,84,6,1.5],[78,-4,5,1.3],[-8,-124,10,3],[112,62,7,2],[-20,24,4,1],[52,-74,6,1.6],[-98,-86,10,3]];
  const PEAK = { x: -102, z: 24, r: 15, h: 19 }, FLATS = [[0,0,15,0],[46,-26,24,.6],[-50,36,7,.3],[88,88,10,.8]];   // the landing pad, the base, the first lander, the village
  const DISH = { x: 78, z: -28 }, VILLAGE = { x: 88, z: 88 }, LANDER = { x: -50, z: 36 }, BASE = { x: 46, z: -26 };
  function shape(x, z) {
    let h = 1.1 * Math.sin(x * .045 + 1) * Math.cos(z * .05) + .6 * Math.sin(x * .11 + z * .07);
    for (const [cx, cz, r, deep] of CRATERS) { const q = Math.hypot(x - cx, z - cz) / r; if (q < 1.8) h += -deep * Math.max(0, 1 - q * q) + deep * .3 * Math.exp(-(((q - 1.03) / .2) ** 2)); }
    h += PEAK.h * Math.exp(-((x - PEAK.x) ** 2 + (z - PEAK.z) ** 2) / (2 * PEAK.r * PEAK.r));
    for (const [cx, cz, r, level] of FLATS) h = mix(h, level, 1 - ease(r, r * 1.45, Math.hypot(x - cx, z - cz)));
    const far = Math.hypot(x, z), a = Math.atan2(z, x);
    return h + ease(R - 4, R + 46, far) * (34 + 9 * Math.sin(a * 7) + 6 * Math.sin(a * 13 + 2));   // the rim all round, too high for anybody
  }
  const HALF = 210, CELLS = 150, CELL = HALF * 2 / CELLS; let heights;
  const grid = () => { if (heights) return heights; heights = new Float32Array((CELLS + 1) ** 2); for (let j = 0; j <= CELLS; j++) for (let i = 0; i <= CELLS; i++) heights[j * (CELLS + 1) + i] = shape(i * CELL - HALF, j * CELL - HALF); return heights; };
  // as high as the ground is drawn, which is in triangles
  function floor(x, z) {
    const h = grid(), u = clamp((x - mx() + HALF) / CELL, 0, CELLS - .001), v = clamp((z - mz() + HALF) / CELL, 0, CELLS - .001), i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j, at = (a, b) => h[(j + b) * (CELLS + 1) + i + a];
    return Y + (fx + fz <= 1 ? at(0, 0) + fx * (at(1, 0) - at(0, 0)) + fz * (at(0, 1) - at(0, 0)) : at(1, 1) + (1 - fx) * (at(0, 1) - at(1, 1)) + (1 - fz) * (at(1, 0) - at(1, 1)));
  }
  const up = o => !!o && o.y < -1000;

  // ---------- a trip, second by second ----------
  const COUNT = [10, 6], CLIMB = 14.5, CRUISE = 9.5, LAND = 9, LIFT = 7.5, DOWN = 12, V0 = 46;   // COUNT: until lift-off, here and up there
  const TOUCH = () => MAP.wx(-7080), REST = () => MAP.wx(-5640), ROLL = () => 2 * (REST() - TOUCH()) / V0;   // on the runway
  const whole = dir => dir ? COUNT[1] + LIFT + CRUISE + DOWN + ROLL() : COUNT[0] + CLIMB + CRUISE + LAND;
  const WAIT = 16, TAXI = 8, NEXT = 24, OUT = 24;   // the ship waits on the runway and rolls to its hangar; the next rocket leaves the hall after NEXT seconds and is on its way for OUT
  const AWAY = [7, 11.5], FOOT = 4, SEAT = [0, 12.5, -1.9];   // when the boosters and the tank let go; the height of the stand; where the ship hangs on the tank
  const X = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  const NOSEUP = new THREE.Quaternion().setFromAxisAngle(X, -Math.PI / 2), EAST = new THREE.Quaternion().setFromAxisAngle(UP, -Math.PI / 2), q1 = new THREE.Quaternion(), v1 = new THREE.Vector3(), eul = new THREE.Euler();
  // where the rocket is s seconds after lift-off: straight up, then leaning out over the sea
  function climbAt(s, pos, quat) {
    const side = Math.max(0, s - 3); s = Math.max(0, s); pos.set(MAP.wx(PAD.x) - 3.2 * side * side, FOOT + 4.5 * s * s, MAP.wz(PAD.y));
    return quat.setFromAxisAngle(Z, s ? Math.atan2(6.4 * side, 9 * s) : 0).multiply(EAST);
  }
  const blank = () => ({ scene: '', stage: '', p: new THREE.Vector3(), q: new THREE.Quaternion(), main: 0, belly: 0, heat: 0, chute: 0, gear: true, stack: false, sp: new THREE.Vector3(), sq: new THREE.Quaternion(), s: 0, veil: 0, left: 0 });
  function at(dir, t, o) {
    Object.assign(o, { scene: '', stage: '', main: 0, belly: 0, heat: 0, chute: 0, gear: true, stack: false, s: 0, veil: 0, left: COUNT[dir] - t });
    const cuts = dir ? [COUNT[1] + LIFT, COUNT[1] + LIFT + CRUISE] : [COUNT[0] + CLIMB, COUNT[0] + CLIMB + CRUISE]; o.veil = Math.max(...cuts.map(c => 1 - Math.abs(t - c) / .5), 0);
    const X0 = mx(), Z0 = mz();
    if (!dir) {
      const s = o.s = t - COUNT[0];
      if (s < CLIMB) {
        o.scene = 'earth'; o.stage = s < 0 ? 'count' : 'climb'; o.gear = false; o.stack = true; climbAt(s, o.sp, o.sq);
        if (s > -1 && s < .4) o.sp.y += Math.random() * .08;
        o.p.set(...SEAT).applyQuaternion(o.sq).add(o.sp); o.q.copy(o.sq).multiply(NOSEUP); o.main = s < -1.2 ? 0 : s < AWAY[1] ? .7 : 1;
      } else if (s < CLIMB + CRUISE) { o.scene = 'space'; o.stage = 'cruise'; o.gear = false; cruise(o, (s - CLIMB) / CRUISE); }
      else landAt(o, s - CLIMB - CRUISE);
      return o;
    }
    const s = o.s = t - COUNT[1];
    if (s < LIFT) {   // straight up on the jets below, nose up, and off
      const u = Math.max(0, s), f = Math.max(0, u - 2), a = .75 * ease(2, 4, u), way = 10 * f * f; o.scene = 'moon'; o.stage = s < 0 ? 'count' : 'lift'; o.gear = u < 1.6;
      o.p.set(X0, Y + .2 + 9 * ease(0, 2.6, u) + Math.sin(a) * way, Z0 + Math.cos(a) * way); o.q.setFromAxisAngle(X, -a); o.belly = s < -.8 ? 0 : 1 - ease(2.5, 4, u); o.main = f > 0 ? 1 : 0;
    } else if (s < LIFT + CRUISE) { o.scene = 'space'; o.stage = 'cruise'; o.gear = false; cruise(o, (s - LIFT) / CRUISE); }
    else {
      const e = s - LIFT - CRUISE - DOWN, back = Math.max(0, -e), east = UP; o.scene = 'earth'; o.stage = e < 0 ? 'glide' : 'roll';
      const long = ROLL(), r = clamp(e, 0, long), high = 3.1 * back * back, flare = .16 * ease(4, 1, back) * (1 - ease(.2, 1.4, e)), dive = Math.atan2(6.2 * back, V0 + 7 * back) * .75;
      let x = e < 0 ? TOUCH() - V0 * back - 3.5 * back * back : TOUCH() + V0 * r - V0 / long * r * r / 2, z = MAP.wz(RUNWAY.y), yaw = Math.PI / 2;
      if (e > long) {   // and later to its hangar: along the runway, a quarter turn, and in
        o.stage = 'rest'; const d = clamp((e - long - WAIT) / TAXI) * 53, bend = MAP.wx(HANGAR.x) - 10 - REST(), turn = clamp((d - bend) / 15.7) * Math.PI / 2;
        x = REST() + Math.min(d, bend) + Math.sin(turn) * 10; z -= 10 - Math.cos(turn) * 10 + Math.max(0, d - bend - 15.7); yaw += turn;
      }
      o.p.set(x, high, z); o.q.setFromEuler(eul.set(dive - flare, yaw, Math.sin(back * .7) * .22 * ease(1.5, 4, back), 'YXZ'));
      o.heat = back > 8 ? ease(8, 9, back) : 0; o.chute = e > .6 && e < long - .6 ? 1 : 0; o.gear = back < 4.5;
    }
    return o;
  }
  function cruise(o, c) { o.p.set(0, Math.sin(c * 7) * .5, 0); o.q.setFromEuler(eul.set(Math.sin(c * 5) * .06, 0, Math.sin(c * 4) * .3, 'YXZ')); o.main = .8; }
  // down on the landing pad of the Moon; the ships that come for somebody else do the same
  function landAt(o, l) {
    const far = 1 - ease(0, 6, l); o.scene = 'moon'; o.stage = 'land'; o.p.set(mx(), Y + .2 + 9 * (1 - ease(4.6, LAND - .8, l)) + 52 * far * far, mz() - 110 * far);
    o.q.setFromAxisAngle(X, .18 * Math.sin(Math.PI * clamp(l / 6))); o.belly = l > LAND - .7 ? 0 : 1; o.main = l < 2 ? .5 : 0; o.gear = l > 2;
  }

  // ---------- models ----------
  const mats = new Map(), mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c), lit = new Map(), glow = c => lit.get(c) || lit.set(c, new THREE.MeshBasicMaterial({ color: c })).get(c);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, n = 16) => new THREE.SphereGeometry(r, n, Math.round(n * .7));
  const put = (parent, geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, c.isMaterial ? c : mat(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const fire = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), HOT = fire(0xff7a1a, .8), CORE = fire(0xfff0b0, .95), BLUE = fire(0x5ab4ff, .8), WHITE = fire(0xe6f6ff, .95), PLASMA = fire(0xff6a2a, .34);
  // a flame that points along -y from where it is put
  function flame(parent, r, long, x, y, z, cold = false) {
    const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
    for (const [k, m] of [[1, cold ? BLUE : HOT], [.55, cold ? WHITE : CORE]]) { const o = new THREE.Mesh(new THREE.ConeGeometry(r * k, long * (k < 1 ? .7 : 1), 12, 1, true).rotateX(Math.PI).translate(0, -long * (k < 1 ? .35 : .5), 0), m); g.add(o); }
    g.visible = false; return g;
  }
  const burn = (g, v) => { g.visible = v > 0; if (v > 0) g.scale.set(1, v * (.85 + Math.random() * .3), 1); };
  const plate = (pts, thick) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: thick, bevelEnabled: false });
  // the spaceship: nose along +z, standing on its wheels at y = 0
  function ship() {
    const g = new THREE.Group(), W = 0xf6f5f0, D = 0x2b3346, O = 0xf07a1c;
    put(g, cyl(1.7, 1.7, 11.5, 18).rotateX(Math.PI / 2), W, 0, 2.4, -.6); put(g, ball(1.7, 18), W, 0, 2.4, 5.1).scale.z = 1.9; put(g, ball(.9), D, 0, 2.15, 7.45).scale.set(1, .85, 1.1);
    put(g, cyl(1.73, 1.73, .8, 18).rotateX(Math.PI / 2), O, 0, 2.4, 2.9); put(g, cyl(1.73, 1.73, .35, 18).rotateX(Math.PI / 2), D, 0, 2.4, 2.1); put(g, box(3, .7, 12.4), D, 0, .95, -.4);
    for (const x of [-.75, 0, .75]) put(g, box(.62, .55, .2), 0x53c7f0, x, 3.62 - Math.abs(x) * .18, 5.7).rotation.x = -.75;
    put(g, box(.1, 1.5, 1), 0xcfd3da, 1.72, 2.5, 4); put(g, ball(.28, 10), 0x53c7f0, 1.7, 2.9, 4); for (const x of [-1, 1]) put(g, box(.14, .5, 3.4), O, 1.7 * x, 2.5, -2);
    const wing = plate([[1.2, 3.4], [1.2, -6.2], [6.4, -6.2], [6.4, -4.4], [3, -1]], .34).rotateX(Math.PI / 2); put(g, wing, W, 0, 1.5, 0); const other = put(g, wing, W, 0, 1.5, 0); other.scale.x = -1;
    for (const x of [-1, 1]) { put(g, box(3.3, .3, .9), O, 4.6 * x, 1.33, -5.9); put(g, box(.24, .9, 2), O, 6.4 * x, 1.6, -5.3); }
    const fin = put(g, plate([[-2.6, 0], [-6.9, 0], [-7.5, 4.4], [-5.9, 4.4]], .34).rotateY(-Math.PI / 2), W, .17, 3.9, 0); fin.castShadow = true; put(g, box(.4, 1, 1.7), O, 0, 7.8, -6.7);
    for (const [x, y] of [[0, 3.2], [-.8, 1.95], [.8, 1.95]]) put(g, cyl(.42, .72, 1.2, 12).rotateX(Math.PI / 2), 0x4b5060, x, y, -6.9);
    const gear = new THREE.Group(); g.add(gear); for (const [x, z] of [[0, 4.6], [-1.9, -3], [1.9, -3]]) { put(gear, cyl(.13, .13, 1, 8), 0xb4b8c2, x, .8, z); put(gear, cyl(.42, .42, .5, 12).rotateZ(Math.PI / 2), 0x1c1e26, x, .42, z); }
    const main = new THREE.Group(); main.rotation.x = Math.PI / 2; main.position.set(0, 2.4, -7.4); g.add(main); const mains = [[0, .8], [-.8, -.45], [.8, -.45]].map(([x, y]) => flame(main, .62, 5, x, 0, -y, true));
    const belly = [[-1.6, 3.4], [1.6, 3.4], [-1.9, -4], [1.9, -4]].map(([x, z]) => flame(g, .42, 2.6, x, .75, z, true));
    const heat = new THREE.Mesh(ball(1, 18), PLASMA); heat.scale.set(4.6, 2.6, 11); heat.position.set(0, 1.2, .8); heat.visible = false; g.add(heat);
    const chute = new THREE.Group(); chute.visible = false; g.add(chute); const top = put(chute, new THREE.SphereGeometry(3, 16, 7, 0, TAU, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: O, side: THREE.DoubleSide }), 0, 3.4, -17); top.rotation.x = -Math.PI / 2; top.scale.y = .7;
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, from = new THREE.Vector3(0, 3.4, -7), to = new THREE.Vector3(Math.cos(a) * 2.9, 3.4 + Math.sin(a) * 2.9, -17), l = put(chute, cyl(.035, .035, from.distanceTo(to), 4), 0xf4f4f4); l.position.copy(from).lerp(to, .5); l.quaternion.setFromUnitVectors(UP, to.sub(from).normalize()); }
    FUSE.group(g); g.traverse(m => { if (m.isMesh) m.frustumCulled = true; });
    g.userData = { gear, mains, belly, heat, chute, jets: main }; return g;
  }
  // the rocket it hangs on: the tank in the middle, which goes last, and two boosters. Bottom at y = 0
  function rocket() {
    const g = new THREE.Group(), tank = new THREE.Group(), O = 0xd9742a, W = 0xf6f5f0; g.add(tank);
    put(tank, cyl(2.2, 2.2, 21, 22), O, 0, 13, 0); put(tank, ball(2.2, 20), O, 0, 23.5, 0).scale.y = 2; put(tank, cyl(.1, .1, 2, 6), W, 0, 28.3, 0); for (const y of [4, 9, 17.5, 22.5]) put(tank, cyl(2.25, 2.25, .5, 22), y === 9 ? W : 0xb85c1c, 0, y, 0);
    put(tank, cyl(1.5, 2.1, 2, 16), 0x3a3f4e, 0, 1.6, 0); put(tank, box(1, .5, .9), 0x3a3f4e, 0, 8, -2.3); put(tank, box(1, .5, .9), 0x3a3f4e, 0, 16.5, -2.3);
    const roar = flame(tank, 1.9, 13, 0, .8, 0), sides = [-1, 1].map(x => {
      const b = new THREE.Group(); b.position.x = 3.5 * x; g.add(b); put(b, cyl(1.15, 1.15, 17, 16), W, 0, 10.2, 0); put(b, new THREE.ConeGeometry(1.15, 3.2, 16), 0xd8342c, 0, 20.3, 0); for (const y of [3.2, 14.5]) put(b, cyl(1.19, 1.19, 1, 16), 0xd8342c, 0, y, 0); put(b, cyl(.8, 1.25, 1.6, 14), 0x3a3f4e, 0, 1, 0);
      const f = flame(b, 1.3, 11, 0, .3, 0); b.userData.f = f; return b;
    });
    FUSE.group(g); g.userData = { tank, roar, sides }; return g;
  }
  function rover() {
    const g = new THREE.Group(), GOLD = 0xe2b04a, wheels = []; put(g, box(2.1, .22, 4), 0xd6d9e0, 0, .95, 0); put(g, box(1.9, .5, .9), GOLD, 0, 1.25, -1.5); put(g, box(.9, .16, .8), 0xf07a1c, 0, 1.15, -.2); put(g, box(.9, .9, .16), 0xf07a1c, 0, 1.6, -.65); put(g, box(.12, .8, .12), 0x3a3f4e, 0, 1.4, .9).rotation.x = -.4; put(g, box(.7, .1, .1), 0x3a3f4e, 0, 1.75, .75);
    put(g, cyl(.05, .05, 2, 6), 0xf4f4f4, .8, 2, 1.6); const d = put(g, new THREE.SphereGeometry(.7, 14, 6, 0, TAU, 0, 1), new THREE.MeshLambertMaterial({ color: GOLD, side: THREE.DoubleSide }), .8, 3.5, 1.6); d.rotation.x = 2.5;
    put(g, box(1.7, .5, .2), 0x3a3f4e, 0, 1.05, 2.05); for (const x of [-.6, .6]) put(g, cyl(.17, .17, .12, 10).rotateX(Math.PI / 2), glow(0xfff6c8), x, 1.1, 2.2);
    for (const x of [-1.25, 1.25]) for (const z of [-1.45, 0, 1.45]) { const w = new THREE.Group(); w.position.set(x, .55, z); g.add(w); put(w, cyl(.55, .55, .42, 14).rotateZ(Math.PI / 2), 0x6a6f7c); put(w, cyl(.25, .25, .46, 8).rotateZ(Math.PI / 2), 0xe8eaf0); for (let i = 0; i < 6; i++) put(w, box(.46, .1, .12), 0x3a3f4e, 0, Math.cos(i / 6 * TAU) * .55, Math.sin(i / 6 * TAU) * .55).rotation.x = i / 6 * TAU; FUSE.group(w); wheels.push(w); }
    FUSE.group(g); g.userData = { wheels }; return g;
  }
  // over whatever somebody wears: white from head to foot, a pack on the back and a globe of glass round the head
  const GLASS = new THREE.MeshPhongMaterial({ color: 0xbfe2ff, transparent: true, opacity: .26, shininess: 120, depthWrite: false });
  function dress(m) {
    const u = m.userData, kid = u.hip === 1.3, plush = u.hand === 1.1, out = [], W = 0xf4f5f7, GREY = 0xb9bec9, O = 0xf07a1c, neck = kid ? 2.75 : plush ? 3.28 : 3.4, hip = kid ? 1.3 : plush ? 1.5 : 1.85, wide = plush || kid ? .82 : .74, shoulder = u.shoulder || .66;
    const add = (parent, geo, c, x, y, z) => { const o = put(parent, geo, c, x, y, z); out.push(o); return o; };
    add(m, cyl(wide, wide * 1.06, neck - hip + .2, 16), W, 0, (neck + hip) / 2, 0).scale.z = .82; add(m, cyl(wide * 1.07, wide * 1.07, .16, 16), O, 0, hip + .25, 0).scale.z = .84;
    add(m, new THREE.TorusGeometry(.62, .12, 8, 20).rotateX(Math.PI / 2), GREY, 0, neck + .05, 0); add(m, box(wide * 1.5, (neck - hip) * .95, .55), GREY, 0, (neck + hip) / 2 + .15, -wide * .95); add(m, box(.5, .34, .14), O, 0, (neck + hip) / 2 + .2, wide * .86);
    const head = kid ? 3.42 : plush ? 4.1 : 4.12, r = kid ? .98 : plush ? 1.16 : 1.02, globe = add(m, ball(r, 24), GLASS, 0, head, 0); globe.castShadow = false; globe.renderOrder = 2;
    for (const a of u.arms) { const long = u.hand; add(a, cyl(.25, .23, long * .86, 10), W, 0, -long * .46, 0); add(a, ball(.25, 10), O, 0, -long * .97, 0); }
    for (const l of u.legs) { const long = kid ? 1.15 : plush ? 1.25 : 1.6; add(l, cyl(.34, .33, long * .84, 10), W, 0, -long * .45, 0); add(l, box(.62, .42, .92), GREY, 0, -long + .1, .12); }
    return out;
  }
  const suit = (m, on) => { let s = m.userData.suit; if (!s) { if (!on) return; s = m.userData.suit = dress(m); s.on = true; } if (s.on !== on) { s.on = on; for (const o of s) o.visible = on; } };

  // ---------- pictures of both worlds ----------
  let earthMap, moonMap;
  function earthPicture() {
    if (earthMap) return earthMap; const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const k = c.getContext('2d'), B = CITIES.bounds, s = Math.min(560 / (B.x1 - B.x0), 380 / (B.y1 - B.y0)), r = MASON.dice(7);
    k.fillStyle = '#2f86d6'; k.fillRect(0, 0, 1024, 512); k.fillStyle = '#f4f8ff'; k.fillRect(0, 0, 1024, 26); k.fillRect(0, 484, 1024, 28);
    for (const off of [0, 512]) { k.save(); k.translate(256 + off, 256); k.scale(s, s); k.translate(-(B.x0 + B.x1) / 2, -(B.y0 + B.y1) / 2); k.lineJoin = 'round'; for (const [pts, c] of [...[CITY.coast, ...CITY.islands].map(p => [p, '#6fbf5a']), ...CITIES.list.flatMap(c => c.land.map(p => [p, c.cold ? '#eef4f8' : c.key === 'mesa' ? '#e0b56a' : '#7fc766']))]) { k.beginPath(); pts.forEach((q, i) => i ? k.lineTo(...q) : k.moveTo(...q)); k.closePath(); k.fillStyle = c; k.fill(); k.strokeStyle = c; k.lineWidth = 160; k.stroke(); } k.restore(); }
    k.fillStyle = '#ffffffb0'; for (let i = 0; i < 34; i++) { const x = r.in(0, 1024), y = r.in(50, 460); for (let n = 0; n < 5; n++) { k.beginPath(); k.ellipse(x + n * 15, y + r.in(-6, 6), r.in(10, 24), r.in(5, 10), 0, 0, 7); k.fill(); } }
    earthMap = new THREE.CanvasTexture(c); earthMap.colorSpace = THREE.SRGBColorSpace; return earthMap;
  }
  function moonPicture() {
    if (moonMap) return moonMap; const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const k = c.getContext('2d'), r = MASON.dice(11); k.fillStyle = '#c3c4cb'; k.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 12; i++) { k.beginPath(); k.ellipse(r.in(0, 1024), r.in(120, 400), r.in(40, 120), r.in(25, 60), 0, 0, 7); k.fillStyle = '#a7a9b366'; k.fill(); }
    for (let i = 0; i < 150; i++) { const x = r.in(0, 1024), y = r.in(20, 490), q = r.in(3, i < 14 ? 34 : 13), w = 1 / Math.max(.35, Math.sin(y / 512 * Math.PI)); for (const [d, c] of [[0, '#e6e7ec'], [1.5, '#8f919d'], [3, '#a9abb5']]) { if (q - d <= 0) continue; k.beginPath(); k.ellipse(x + d * .5, y + d * .5, (q - d) * w, q - d, 0, 0, 7); k.fillStyle = c; k.fill(); } }
    moonMap = new THREE.CanvasTexture(c); moonMap.colorSpace = THREE.SRGBColorSpace; return moonMap;
  }

  // what moves, and the Moon, wait until the heights of all the buildings have been taken (attach)
  // g: { scene, solids, sfx, t, hint, lang, me(), crew(), send, ethan, walkers(), riding() }
  function make(g) {
    const { scene, solids, sfx, t, hint } = g, wx = MAP.wx, wz = MAP.wz, still = new THREE.Group(), late = [], later = { add: (...o) => { late.push(...o); } }, PX = wx(PAD.x), PZ = wz(PAD.y), MX = mx(), MZ = mz(), me = () => g.me();
    const add = (geo, c, x, y, z, parent = still) => put(parent, geo, c, x, y, z), wall = (x, z, hx, hz) => solids.push({ x, z, hx, hz }), post = (x, z, r) => solids.push({ x, z, r });
    const beam = (a, b, r, c, parent = still) => { const m = put(parent, cyl(r, r, a.distanceTo(b), 6), c); m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); return m; }, V = (x, y, z) => new THREE.Vector3(x, y, z);
    const sign = (text, w, h, colour, back, x, y, z, yaw = 0) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const k = c.getContext('2d'); k.fillStyle = back; k.fillRect(0, 0, c.width, c.height); k.fillStyle = colour; k.font = `900 ${c.height * .62}px system-ui, sans-serif`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, 256, c.height * .54, 480); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map })); m.position.set(x, y, z); m.rotation.y = yaw; scene.add(m); return m; };

    // ---------- the gate: shut until somebody has done enough missions ----------
    const BARX = wx(-4560), BARZ = wz(6650), HALFROAD = 6.4, booms = [], bars = [-5.2, -2.6, 0, 2.6, 5.2].map(k => ({ x: BARX, y: 0, z: BARZ + k, r: 1.5 })), locked = () => !!g.missions && g.missions() < NEED;
    for (const s of [-1, 1]) {
      const z = BARZ + s * (HALFROAD + .9); add(box(1.5, 2.3, 1.5), 0xf2b81e, BARX, 1.15, z); add(box(1.7, .3, 1.7), 0x2b2d36, BARX, 2.4, z); post(BARX, z, 1.1);
      for (let k = 0; k < 3; k++) { const a = z + s * (1.4 + k * 1.5); for (const y of [.5, 1.3, 2.1, 2.9]) add(box(.08, .08, 1.5), 0xb9c0cc, BARX, y, a); add(box(.18, 3.3, .18), 0x8a8d98, BARX, 1.65, a + s * .75); } wall(BARX, z + s * 2.9, .5, 2.4);
      const boom = new THREE.Group(); boom.position.set(BARX, 2, z); later.add(boom); for (let k = 0; k < 5; k++) put(boom, box(.3, .42, 1.35), k % 2 ? 0xf4f4f4 : 0xe0362c, 0, 0, -s * (.95 + k * 1.35)); put(boom, box(.7, .8, 1.1), 0x2b2d36, 0, 0, s * .5); booms.push([boom, s]);
    }
    add(box(4, 3.4, 3.4), 0xf4f4f4, BARX - 5, 1.7, BARZ - 8.8); add(box(4.6, .4, 4), 0xf07a1c, BARX - 5, 3.6, BARZ - 8.8); add(box(4.06, 1.2, 2.6), 0x2b3a55, BARX - 5, 2.2, BARZ - 8.8); wall(BARX - 5, BARZ - 8.8, 2.1, 1.8);
    const lockText = document.createElement('canvas'); lockText.width = 512; lockText.height = 160; const lockMap = new THREE.CanvasTexture(lockText); lockMap.colorSpace = THREE.SRGBColorSpace; let lockSays = '', lift = 0, warned = false;
    add(box(.3, 5.4, .3), 0x8a8d98, BARX + .3, 2.7, BARZ + 8.1); add(box(.3, 2.3, 6.8), 0x1f2a44, BARX + .3, 6.3, BARZ + 8.1); const lockSign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2), new THREE.MeshBasicMaterial({ map: lockMap })); lockSign.position.set(BARX + .48, 6.3, BARZ + 8.1); lockSign.rotation.y = Math.PI / 2; later.add(lockSign);
    function guard(dt, seen) {
      const shut = locked(), says = shut ? `🔒 ${g.missions()}/${NEED} 📋` : '🚀 🌙'; if (says !== lockSays) { lockSays = says; const k = lockText.getContext('2d'); k.fillStyle = '#1f2a44'; k.fillRect(0, 0, 512, 160); k.fillStyle = shut ? '#ffcf33' : '#7dffb0'; k.font = '900 92px system-ui, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(says, 256, 86, 490); lockMap.needsUpdate = true; }
      lift = clamp(lift + (shut ? -dt : dt) * .7); const a = ease(0, 1, lift) * 1.35; for (const [b, s] of booms) b.rotation.x = s * a; if (lift < .6) circles.push(...bars);
      const near = seen && !up(seen) && Math.abs(seen.y || 0) < 4 ? Math.hypot(seen.x - BARX, seen.z - BARZ) : 999; if (shut && near < 15 && !warned) { warned = true; hint(t('siteShut', { n: NEED, of: g.missions() })); } else if (near > 45) warned = false;
    }

    // ---------- the pad ----------
    add(box(11, FOOT, 9), 0x8a8d98, PX, FOOT / 2, PZ); add(box(12, .5, 10), 0xf2b81e, PX, FOOT - .4, PZ); wall(PX, PZ, 6, 5); add(box(5, 2.4, 5.4), 0x2b2d36, PX - 5.6, 1.2, PZ);
    const TX = PX + 1, TZ = PZ - 10, TALL = 36; for (const dx of [-2.2, 2.2]) for (const dz of [-2.2, 2.2]) add(box(.5, TALL, .5), 0xd8503a, TX + dx, TALL / 2, TZ + dz);
    for (let y = 4; y <= TALL; y += 4) { add(box(5, .35, 5), 0xc23b30, TX, y, TZ); for (const s of [-2.2, 2.2]) { beam(V(TX - 2.2, y - 4, TZ + s), V(TX + 2.2, y, TZ + s), .14, 0xe8a090); beam(V(TX + s, y - 4, TZ - 2.2), V(TX + s, y, TZ + 2.2), .14, 0xe8a090); } }
    add(box(2.4, TALL - 2, 2.4), 0xe9ebf0, TX, TALL / 2, TZ); add(cyl(.12, .2, 9, 6), 0xf4f4f4, TX, TALL + 4.5, TZ); add(ball(.5, 10), 0xe0362c, TX, TALL + 9, TZ); add(box(1.7, 2.6, .2), 0x53c7f0, TX + 2.55, 1.4, TZ).rotation.y = Math.PI / 2; wall(TX, TZ, 2.6, 2.6);
    const arm = new THREE.Group(); arm.position.set(TX + 2, 20.5, TZ + 2.4); scene.add(arm); put(arm, box(1.6, 1.9, 7.4), 0xeef0f4, .9, 0, 3.6); put(arm, box(1.75, .4, 7.5), 0xe0362c, .9, 1, 3.6); put(arm, box(2.1, 2.2, 1.2), 0xf4f4f4, 1, 0, 7.2); FUSE.group(arm);
    for (const [dx, dz] of [[-20, -16], [-20, 16], [17, -19]]) { add(cyl(.25, .7, 44, 8), 0xdfe3ea, PX + dx, 22, PZ + dz); add(cyl(.05, .25, 7, 6), 0xf2b81e, PX + dx, 47, PZ + dz); post(PX + dx, PZ + dz, .9); }
    for (const a of [.5, 1.3, 2.4, 3.4, 4.9, 5.8]) { const x = PX + Math.cos(a) * 21, z = PZ + Math.sin(a) * 21; add(cyl(.16, .22, 7, 6), 0x6a6f7c, x, 3.5, z); add(box(1.6, 1, .5), glow(0xfff6d0), x, 7.2, z).lookAt(PX, 12, PZ); post(x, z, .4); }
    // a fence round it, open where the rocket comes in
    for (let i = 0; i < 92; i++) { const a = i / 92 * TAU, x = PX + Math.cos(a) * 30, z = PZ + Math.sin(a) * 30; if (Math.cos(a) > 0 && Math.abs(z - PZ) < 10.5) continue; post(x, z, 1.05); if (i % 2) continue; add(box(.16, 2.2, .16), 0xaab0bc, x, 1.1, z); const b = a + TAU / 46, x2 = PX + Math.cos(b) * 30, z2 = PZ + Math.sin(b) * 30; if (Math.cos(b) > 0 && Math.abs(z2 - PZ) < 10.5) continue; for (const y of [.7, 1.4, 2.1]) beam(V(x, y, z), V(x2, y, z2), .05, 0xd5d9e2); }
    add(cyl(4.5, 4.5, 5, 18), 0xf4f5f7, PX + 40, 14, PZ - 33); add(ball(4.5, 18), 0xf4f5f7, PX + 40, 16.5, PZ - 33); add(cyl(.9, 1.3, 12, 10), 0xe2e5ec, PX + 40, 6, PZ - 33); add(cyl(4.55, 4.55, 1, 18), 0x2f6fd0, PX + 40, 14, PZ - 33); post(PX + 40, PZ - 33, 1.6);   // the water tower
    for (const k of [0, 1]) { add(ball(4.2, 18), 0xffffff, PX - 14 + k * 11, 5.2, PZ + 46); add(cyl(3, 3.4, 1.6, 14), 0x8a8d98, PX - 14 + k * 11, .8, PZ + 46); post(PX - 14 + k * 11, PZ + 46, 4); }

    // ---------- the hall, the control centre, the hangar and what visitors look at ----------
    { const x = wx(HALL.x), z = wz(HALL.y), { hx, hz, h } = HALL; add(box(hx * 2, h, hz * 2), 0xeef0f4, x, h / 2, z); add(box(hx * 2 + .8, 1.4, hz * 2 + .8), 0x6a7080, x, h, z); add(box(hx * 1.1, h * .55, hz * 2 + .5), 0xc9cfda, x + 3, h * .275, z); add(box(.5, h - 5, 13), 0x4a5060, x - hx - .1, (h - 5) / 2, z); for (let i = 1; i < 6; i++) add(box(.7, .35, 13.2), 0x8a92a4, x - hx - .1, i * 5.3, z);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(box(.3, h - 7, 1), i === 1 ? 0xf4f4f4 : 0xf07a1c, x - hx - .1, h / 2, z + s * (8.2 + i * 1.6)); wall(x, z, hx, hz);
      sign('TOY SPACE', 24, 5, '#ffffff', '#1f3a7a', x, h - 8, z + hz + .35); sign('TOY SPACE', 20, 4, '#ffffff', '#1f3a7a', x, h - 8, z - hz - .35, Math.PI); add(cyl(.1, .14, 8, 6), 0xf4f4f4, x + 12, h + 4, z); }
    const dishes = []; const dish = (x, y, z, r, parent = scene) => { const o = new THREE.Group(); o.position.set(x, y, z); const bowl = put(o, new THREE.SphereGeometry(r, 18, 8, 0, TAU, 0, 1.05), new THREE.MeshLambertMaterial({ color: 0xf4f5f7, side: THREE.DoubleSide }), 0, r * 1.15, 0); bowl.rotation.x = Math.PI + .7; put(o, cyl(.08, .08, r * 1.1, 6), 0x8a8d98, 0, r * .8, r * .55).rotation.x = .7; put(o, cyl(r * .12, r * .22, r * .5, 8), 0x8a8d98, 0, r * .1, 0); parent.add(FUSE.group(o)); dishes.push(o); return o; };
    { const x = wx(CONTROL.x), z = wz(CONTROL.y), { hx, hz } = CONTROL; add(box(hx * 2, 7, hz * 2), 0xf2efe6, x, 3.5, z); add(box(hx * 2 + .2, 1.7, hz * 2 + .2), 0x2b3a52, x, 4.6, z); add(box(hx * 2 + 1, .6, hz * 2 + 1), 0xf07a1c, x, 7.2, z); add(box(.3, 2.8, 2.2), 0x53c7f0, x - hx - .05, 1.4, z); wall(x, z, hx, hz); dish(x + 4, 7.5, z, 2.6); add(cyl(.1, .1, 7, 6), 0xe0362c, x - 6, 11, z - 3); add(cyl(.1, .1, 5, 6), 0xf4f4f4, x - 4, 10, z - 3); sign('MISSION CONTROL', 11, 1.5, '#ffcf33', '#1f2a44', x - hx - .25, 6.3, z, -Math.PI / 2); }
    { const x = wx(HANGAR.x), z = wz(HANGAR.y), { hx, hz } = HANGAR; add(box(hx * 2, 9, hz * 2), 0xdfe3ea, x, 4.5, z); const roof = add(cyl(hx, hx, hz * 2, 24), 0x2f6fd0, x, 9, z); roof.rotation.x = Math.PI / 2; roof.scale.z = .32; add(box(16, 8.6, .3), 0x2b2f3a, x, 4.3, z + hz); wall(x, z, hx, hz); }
    for (const [px, py, r] of [[-5350, 4850, 5.5], [-5560, 4700, 4]]) { const x = wx(px), z = wz(py); add(cyl(r * .35, r * .5, r * .9, 10), 0xb9bec9, x, r * .45, z); post(x, z, r * .5); dish(x, r * .9, z, r); }
    // three old rockets on the lawn
    const old = (px, py, h, r, c, d, fins) => { const x = wx(px), z = wz(py); add(cyl(r * 2.4, r * 2.6, .5, 16), 0xb9bac2, x, .25, z); add(cyl(r, r, h * .7, 14), c, x, h * .35 + .9, z); add(new THREE.ConeGeometry(r, h * .3, 14), d, x, h * .85 + .9, z); add(cyl(r * 1.02, r * 1.02, h * .08, 14), d, x, h * .4 + .9, z); for (let i = 0; i < fins; i++) { const a = i / fins * TAU; add(box(.2, h * .2, r * 1.3), d, x + Math.cos(a) * r * 1.4, h * .1 + .9, z + Math.sin(a) * r * 1.4).rotation.y = Math.PI / 2 - a; } post(x, z, r * 2); };
    old(-5480, 6420, 13, 1.1, 0xf6f5f0, 0x23262f, 4); old(-5340, 6360, 9, .8, 0xd8342c, 0xf6f5f0, 3); old(-5210, 6440, 16, 1.3, 0xf2c230, 0x2f6fd0, 4);
    // the way in goes under the sign
    sign('TOY SPACE CENTER', 17, 2.6, '#ffffff', '#1f3a7a', wx(-5010), 8, wz(6650), Math.PI / 2); add(box(.3, 2.9, 17.4), 0xf07a1c, wx(-5010) - .2, 8, wz(6650)); for (const k of [-8.4, 8.4]) { add(box(.7, 9.6, .7), 0xf4f4f4, wx(-5010) - .2, 4.8, wz(6650) + k); post(wx(-5010) - .2, wz(6650) + k, .5); }
    // benches to watch from, and the clock they all look at
    const SX = wx(STAND.x), SZ = wz(STAND.y); { const o = new THREE.Group(); o.position.set(SX, 0, SZ + 14); o.rotation.y = Math.PI - .55; still.add(o); for (let i = 0; i < 4; i++) { put(o, box(13, .5, 1.5), 0xf07a1c, 0, .7 + i * .8, -i * 1.5); put(o, box(13, .7 + i * .8, .5), 0xb9bec9, 0, (.7 + i * .8) / 2 - .2, -i * 1.5 - .4); } for (let i = -5; i <= 5; i += 1) { const row = Math.abs(i * 7) % 4, c = [0xe0362c, 0x2f8fe0, 0xf6c81c, 0x35b85a, 0xe0559a][Math.abs(i * 3) % 5]; put(o, cyl(.34, .42, 1.1, 8), c, i * 1.15, 1.45 + row * .8, -row * 1.5); put(o, ball(.34, 10), [0xf2cdb0, 0xa26a45, 0x7a4a30][Math.abs(i) % 3], i * 1.15, 2.3 + row * .8, -row * 1.5); } for (const a of [-4, 0, 4]) post(SX + Math.cos(.55) * a, SZ + 15.5 - Math.sin(.55) * a * 0, 2.6); }
    const face = document.createElement('canvas'); face.width = 256; face.height = 96; const faceMap = new THREE.CanvasTexture(face); faceMap.colorSpace = THREE.SRGBColorSpace; const clockBoard = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.4), new THREE.MeshBasicMaterial({ map: faceMap })); clockBoard.position.set(SX - 7, 4, SZ + 2); clockBoard.rotation.y = .55; scene.add(clockBoard); add(box(9.6, 4, .3), 0x1a1d26, SX - 7 - .12, 4, SZ + 2 - .2).rotation.y = .55; for (const s of [-3.4, 3.4]) { const x = SX - 7 + Math.cos(.55) * s, z = SZ + 1.8 - Math.sin(.55) * s; add(cyl(.18, .18, 2.4, 6), 0x6a6f7c, x, 1.2, z); post(x, z, .4); }
    let faced = null; function tellClock(text) { if (text === faced) return; faced = text; const k = face.getContext('2d'); k.fillStyle = '#14161d'; k.fillRect(0, 0, 256, 96); k.fillStyle = '#ffcf33'; k.font = '900 60px ui-monospace, monospace'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, 128, 52, 240); faceMap.needsUpdate = true; }
    // palms along the shore
    { const r = MASON.dice(23); for (const [px, py] of [[-4880,6480],[-5080,6820],[-5090,6180],[-5060,5650],[-5180,5160],[-5160,6960],[-7330,6050],[-7340,6420],[-7300,6820],[-6950,6820],[-6600,6860],[-6620,6480],[-6400,6300],[-7050,6200],[-6760,6080],[-7240,5760],[-5700,4620],[-6050,4560],[-6480,4590],[-7160,4760],[-5420,5560],[-5230,5420],[-5860,6420],[-5760,6300],[-5620,6850],[-5900,6840],[-6330,6880],[-7120,6560],[-5180,5900]]) {
      const x = wx(px), z = wz(py), h = r.in(4.6, 7), lean = r.in(-.5, .5); beam(V(x, 0, z), V(x + lean, h, z + lean * .6), .22, 0x9a7448); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + lean, l = add(box(.7, .12, 3), i % 2 ? 0x3f9a4c : 0x4fb05c, x + lean + Math.sin(a) * 1.3, h - .2, z + lean * .6 + Math.cos(a) * 1.3); l.rotation.set(.42, a, 0, 'YXZ'); } post(x, z, .4); } }
    MAP.merge(still, scene);

    // ---------- up there ----------
    const moon = new THREE.Group(); moon.position.set(MX, Y, MZ); moon.visible = false; moon.userData.whole = true; later.add(moon); const rocks = [];   // solid things, in world units
    const stone = (x, z, r) => rocks.push({ x: MX + x, z: MZ + z, r }), level = (x, z) => floor(MX + x, MZ + z) - Y;
    {
      const geo = new THREE.PlaneGeometry(HALF * 2, HALF * 2, CELLS, CELLS).rotateX(-Math.PI / 2), p = geo.attributes.position, h = grid(), col = new Float32Array(p.count * 3), r = MASON.dice(5), c = new THREE.Color();
      for (let i = 0; i < p.count; i++) { p.setY(i, h[i]); const x = p.getX(i), z = p.getZ(i); let v = .6 + r.in(-.035, .035); for (const [cx, cz, cr] of CRATERS) { const q = Math.hypot(x - cx, z - cz) / cr; if (q < .8) v -= .1 * (1 - q); else if (q < 1.25) v += .07; } c.setRGB(v, v * 1.005, v * 1.04).toArray(col, i * 3); }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); const land = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); land.receiveShadow = true; moon.add(land);
      // stones, more than anybody can count
      const many = 260, pile = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), mat(0x8f919b), many), M = new THREE.Matrix4(), s = new THREE.Vector3(), q = new THREE.Quaternion(); pile.castShadow = pile.receiveShadow = true; let n = 0;
      for (let i = 0; n < many && i < 2000; i++) { const a = r.in(0, TAU), d = Math.sqrt(r.in(.01, 1)) * 176, x = Math.cos(a) * d, z = Math.sin(a) * d, big = r.in(0, 1) ** 4 * 2.6 + .25; if (FLATS.some(([fx, fz, fr]) => Math.hypot(x - fx, z - fz) < fr + 4) || Math.hypot(x - 26, z - 12) < 12 || Math.hypot(x - PEAK.x, z - PEAK.z) < 9) continue; M.compose(v1.set(x, level(x, z) + big * .25, z), q.setFromEuler(eul.set(r.in(0, 6), r.in(0, 6), 0)), s.set(big, big * .75, big)); pile.setMatrixAt(n++, M); if (big > .7 && d < R) stone(x, z, big * .9); }
      pile.count = n; moon.add(pile);
    }
    const there = new THREE.Group(); moon.add(there); const on = (geo, c, x, y, z, parent = there) => put(parent, geo, c, x, y, z);
    // the landing pad
    on(cyl(13, 13.6, .3, 40), 0x9fa3af, 0, .05, 0); on(new THREE.RingGeometry(10.6, 11.4, 48).rotateX(-Math.PI / 2), 0xf2b81e, 0, .23, 0); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; on(ball(.28, 8), glow(i % 2 ? 0x53e0ff : 0xffcf33), Math.cos(a) * 12.6, .35, Math.sin(a) * 12.6); }
    // the base: three domes, one of them a garden, tubes between them and panels for the sun
    const DOME = new THREE.MeshPhongMaterial({ color: 0xa9e6ff, transparent: true, opacity: .32, shininess: 100, depthWrite: false, side: THREE.DoubleSide }), b = BASE, by = .6, half = (r, c, x, z) => { const m = on(new THREE.SphereGeometry(r, 26, 12, 0, TAU, 0, Math.PI / 2), c, x, by, z); on(cyl(r * 1.04, r * 1.08, .9, 26), 0xf07a1c, x, by + .3, z); stone(x, z, r * 1.06); return m; };
    half(8, 0xf0f2f6, b.x, b.z - 4); half(5.5, 0xf0f2f6, b.x - 13, b.z + 6); half(6.5, DOME, b.x + 13, b.z + 7); for (const [x, z, to] of [[b.x - 7, b.z + 1.5, -13], [b.x + 7, b.z + 2, 13]]) { const a = V(b.x + to * .3, by + 1.4, b.z - 1), c = V(b.x + to * .72, by + 1.4, b.z + 5); beam(a, c, 1.5, 0xd5d9e2, there); stone(x, z, 2); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; on(box(.9, .05, 5), 0x8a92a4, b.x + Math.sin(a) * 5.6, by + 5.3, b.z - 4 + Math.cos(a) * 5.6).rotation.set(.75, a, 0, 'YXZ'); } on(box(3, 3.6, 1), 0x3a3f4e, b.x, by + 1.8, b.z + 3.6); on(box(2.2, 2.9, .3), 0x53c7f0, b.x, by + 1.5, b.z + 4.2); stone(b.x, b.z + 3.2, 1.8);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 1 + i * .45, x = b.x + 13 + Math.cos(a) * d, z = b.z + 7 + Math.sin(a) * d; on(cyl(.1, .14, 1.4, 6), 0x7a5230, x, by + .9, z); on(ball(.85, 10), [0x4fb05c, 0x3f9a4c, 0x7fc766][i % 3], x, by + 2, z); on(ball(.2, 6), [0xe0362c, 0xf6c81c, 0xe0559a][i % 3], x + .5, by + 2.4, z + .4); }
    for (let i = 0; i < 4; i++) { const x = b.x - 8 + i * 6, z = b.z - 20, y = level(x, z); on(cyl(.12, .12, 2, 6), 0x8a8d98, x, y + 1, z); on(box(5, .14, 3), 0x24459c, x, y + 2.3, z).rotation.x = .55; on(box(5.2, .1, .2), 0xe8eaf0, x, y + 2.42, z).rotation.x = .55; stone(x, z, 1.6); }
    const big = dish(DISH.x, level(DISH.x, DISH.z), DISH.z, 5, moon); on(cyl(1.6, 2.2, 1.4, 12), 0x8a8d98, DISH.x, level(DISH.x, DISH.z) + .4, DISH.z); stone(DISH.x, DISH.z, 2.4);
    // the lander of the very first visitors, their flag and their prints
    { const o = new THREE.Group(), y = level(LANDER.x, LANDER.z); o.position.set(LANDER.x, y, LANDER.z); there.add(o); put(o, cyl(1.9, 1.9, 1.3, 8), 0xe2b04a, 0, 2, 0); put(o, ball(1.5, 10), 0xcfd3da, 0, 3.4, 0).scale.y = .8; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .785; beam(V(Math.cos(a) * 1.5, 1.8, Math.sin(a) * 1.5), V(Math.cos(a) * 3, .1, Math.sin(a) * 3), .11, 0xe2b04a, o); put(o, cyl(.5, .5, .12, 10), 0xe2b04a, Math.cos(a) * 3, .06, Math.sin(a) * 3); } put(o, box(.1, 1.8, .8), 0x8a8d98, 1.9, 1, 0).rotation.z = .5; stone(LANDER.x, LANDER.z, 2.9);
      const fx = LANDER.x + 7, fz = LANDER.z - 3, fy = level(fx, fz); on(cyl(.06, .06, 3.6, 6), 0xf4f4f4, fx, fy + 1.8, fz); on(box(2, 1.2, .06), 0x1f3a7a, fx + 1, fy + 3, fz); on(ball(.3, 10), 0xffcf33, fx + 1, fy + 3, fz); for (let i = 0; i < 14; i++) { const x = mix(LANDER.x + 2.6, fx - .8, i / 13) + (i % 2 ? .16 : -.16), z = mix(LANDER.z + .4, fz + .8, i / 13); on(box(.3, .02, .16), 0x777984, x, level(x, z) + .03, z); } }
    // on the peak, which seems to be made of cheese
    { const y = level(PEAK.x, PEAK.z); on(cyl(.07, .07, 4, 6), 0xf4f4f4, PEAK.x - 2.2, y + 1.9, PEAK.z); on(box(1.9, 1.1, .06), 0xf07a1c, PEAK.x - 1.2, y + 3.3, PEAK.z); const ch = on(new THREE.CylinderGeometry(2, 2, 1.3, 3), 0xffd24a, PEAK.x + 4, level(PEAK.x + 4, PEAK.z + 3) + .5, PEAK.z + 3); ch.rotation.y = .6; for (const [dx, dy, dz, q] of [[.5, .45, .9, .32], [-.6, .6, .4, .28], [.1, .2, 1.1, .22]]) on(ball(q, 8), 0xe0a81c, PEAK.x + 4 + dx, level(PEAK.x + 4, PEAK.z + 3) + .5 + dy, PEAK.z + 3 + dz); stone(PEAK.x + 4, PEAK.z + 3, 1.7); }
    // where the green ones live: round huts and a saucer
    { const { x, z } = VILLAGE, y = .8; for (const [dx, dz, r, c] of [[-9, -2, 3, 0x8a5ad0], [-3, 10, 2.5, 0x2fa8a0], [9, 7, 3.2, 0xe0559a]]) { on(new THREE.SphereGeometry(r, 18, 10, 0, TAU, 0, Math.PI / 2), c, x + dx, level(x + dx, z + dz), z + dz).scale.y = 1.25; on(ball(r * .22, 8), glow(0xfff6a0), x + dx - r * .55, level(x + dx, z + dz) + r * .8, z + dz - r * .55); on(ball(r * .22, 8), glow(0xfff6a0), x + dx + r * .1, level(x + dx, z + dz) + r * .95, z + dz - r * .72); on(box(r * .6, r * .8, .4), 0x3a3050, x + dx, level(x + dx, z + dz) + r * .4, z + dz - r * .92); stone(x + dx, z + dz, r); }
      const u = new THREE.Group(); u.position.set(x + 7, y + 2.1, z - 8); u.rotation.z = .08; there.add(u); put(u, ball(3.6, 24), 0xcfd3da).scale.y = .26; put(u, ball(1.7, 18), DOME, 0, .7, 0); put(u, ball(.5, 10), 0x6fd05a, 0, .9, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; put(u, ball(.26, 8), glow([0xff5a5a, 0xffd23a, 0x5ae0ff][i % 3]), Math.cos(a) * 3.1, .2, Math.sin(a) * 3.1); } for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; beam(V(Math.cos(a) * 1.8, -.5, Math.sin(a) * 1.8), V(Math.cos(a) * 2.6, -2.2, Math.sin(a) * 2.6), .1, 0x8a8d98, u); } stone(x + 7, z - 8, 3.2); }
    // blue crystals at the bottom of the large crater
    { const r = MASON.dice(3), ICE = new THREE.MeshPhongMaterial({ color: 0x8fdcff, emissive: 0x1a5a8a, shininess: 90, flatShading: true }); for (let i = 0; i < 16; i++) { const a = r.in(0, TAU), d = r.in(3, 13), x = -42 + Math.cos(a) * d, z = -74 + Math.sin(a) * d, h = r.in(1.2, 3.6), m = on(new THREE.ConeGeometry(h * .26, h, 5), ICE, x, level(x, z) + h * .4, z); m.rotation.set(r.in(-.3, .3), a, r.in(-.3, .3)); stone(x, z, h * .28); } }
    FUSE.group(there);

    // ---------- the sky up there, and the way ----------
    const heaven = new THREE.Group(); heaven.visible = false; heaven.userData.whole = true; later.add(heaven); const r0 = MASON.dice(77), dots = new Float32Array(1500 * 3), tints = new Float32Array(1500 * 3);
    for (let i = 0; i < 1500; i++) { const a = r0.in(0, TAU), y = r0.in(-1, 1), s = Math.sqrt(1 - y * y), v = r0.in(.35, 1); dots.set([Math.cos(a) * s * 780, y * 780, Math.sin(a) * s * 780], i * 3); tints.set([v, v * r0.in(.85, 1), v * r0.in(.9, 1.1)], i * 3); }
    const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(dots, 3)); starGeo.setAttribute('color', new THREE.BufferAttribute(tints, 3)); const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false })); stars.frustumCulled = false; stars.renderOrder = -6; heaven.add(stars);
    const globe = (r, map, parent) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.MeshLambertMaterial({ map, fog: false, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .16 })); parent.add(m); return m; };
    const hung = globe(52, earthPicture(), heaven), halo = new THREE.Mesh(new THREE.SphereGeometry(55, 32, 20), new THREE.MeshBasicMaterial({ color: 0x6ab8ff, transparent: true, opacity: .16, depthWrite: false, fog: false, side: THREE.BackSide })); hung.position.set(-150, 190, -560); hung.rotation.set(.3, 2.4, .2); halo.position.copy(hung.position); heaven.add(halo);
    const blaze = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfffbe8, fog: false })); blaze.position.set(520, 460, 330); heaven.add(blaze);
    const voyage = new THREE.Group(); voyage.position.set(0, VOYAGE, 0); voyage.visible = false; voyage.userData.whole = true; later.add(voyage); const earth = globe(95, earthPicture(), voyage), luna = globe(70, moonPicture(), voyage), air = new THREE.Mesh(new THREE.SphereGeometry(99, 40, 24), halo.material); voyage.add(air); earth.rotation.set(.25, -.6, 0); luna.rotation.y = 1;

    // ---------- ships and rockets ----------
    const fleet = new Map(), trips = new Map(), pose = blank(), mine = blank(), spare = blank();
    const craft = n => { if (!fleet.has(n)) { const c = { ship: ship(), rocket: rocket() }; c.ship.visible = c.rocket.visible = false; scene.add(c.ship, c.rocket); fleet.set(n, c); } return fleet.get(n); };
    function draw(c, o, shown, offset) {
      c.ship.visible = shown; c.rocket.visible = shown && o.stack; if (!shown) return;
      const u = c.ship.userData; c.ship.position.copy(o.p); if (o.scene === 'space') c.ship.position.add(offset); c.ship.quaternion.copy(o.q); u.gear.visible = o.gear; u.heat.visible = o.heat > 0; u.heat.scale.x = 4.6 + Math.random() * .4; PLASMA.opacity = .34 * (o.heat || 1); u.chute.visible = o.chute > 0; for (const f of u.mains) burn(f, o.main); for (const f of u.belly) burn(f, o.belly);
      if (!o.stack) return;
      const k = c.rocket.userData, s = o.s; c.rocket.position.set(0, 0, 0); c.rocket.quaternion.identity();
      // each part falls behind from where it let go
      const part = (m, x, from, gone, side) => { const u = Math.max(0, s - from), base = climbAt(Math.min(s, from), v1, q1); m.visible = u < gone; m.position.set(x, 0, 0).applyQuaternion(base).add(v1); if (u) { const a = Math.max(0, from - 3); m.position.x -= 6.4 * a * u; m.position.y += 9 * from * u - 8 * u * u; m.position.z += (side || -.9) * 8 * u; } m.quaternion.copy(base); if (u) m.quaternion.premultiply(q2.setFromAxisAngle(side ? X : Z, u * .8 * (side || -1))); };
      part(k.tank, 0, AWAY[1], 9, 0); k.sides.forEach((m, i) => part(m, i ? 3.5 : -3.5, AWAY[0], 7, i ? 1 : -1));
      burn(k.roar, s > -1 && s < AWAY[1] ? 1 : 0); for (const m of k.sides) burn(m.userData.f, s > -.3 && s < AWAY[0] ? 1 : 0);
    }
    const q2 = new THREE.Quaternion();
    // the one that waits for the next passengers, here on its stand and up there on the landing pad
    const stand = { ship: ship(), rocket: rocket() }, parked = ship(), crawler = new THREE.Group(); later.add(stand.ship, stand.rocket, parked, crawler); put(crawler, box(11.4, 1.6, 13), 0x6a6f7c, 0, 2.6, 0); put(crawler, box(12, .5, 13.6), 0xf2b81e, 0, 3.5, 0); for (const x of [-4, 4]) for (const z of [-5, 5]) put(crawler, box(3.4, 1.8, 2.2), 0x2b2d36, x, .9, z); FUSE.group(crawler);
    for (const u of [stand.ship.userData, parked.userData]) { u.heat.visible = u.chute.visible = false; } stand.ship.userData.gear.visible = false;
    const rollout = () => { let r = 1, hide = false; for (const q of trips.values()) if (!q.dir) { if (q.t < NEXT) { r = 0; hide = true; } else r = Math.min(r, clamp((q.t - NEXT) / OUT)); } return hide ? -1 : r; };
    const ready = () => rollout() === 1, landing = () => { for (const q of trips.values()) { if (!q.dir && q.t > whole(0) - LAND - 9 && q.t < whole(0)) return 'in'; if (q.dir && q.t < COUNT[1] + LIFT + LAND + 3) return 'out'; } return ''; };
    const wait = dir => { let w = 0; for (const q of trips.values()) if (q.dir === dir) w = Math.max(w, dir ? COUNT[1] + LIFT + LAND + 3 - q.t : NEXT + OUT - q.t); return Math.ceil(w); };
    const circles = [];
    function park() {
      circles.length = 0; const r = rollout(), shown = r >= 0, x = mix(wx(HALL.x), PX, r < 0 ? 0 : r); stand.ship.visible = stand.rocket.visible = shown; crawler.visible = shown && r < 1;
      if (shown) { climbAt(0, v1, q1); v1.x = x; stand.rocket.position.copy(v1); stand.rocket.quaternion.copy(q1); stand.ship.position.set(...SEAT).applyQuaternion(q1).add(v1); stand.ship.quaternion.copy(q1).multiply(NOSEUP); crawler.position.set(x, 0, PZ); if (r < 1) circles.push({ x, y: 0, z: PZ, r: 8 }); }
      // somebody else's ship comes down: the old one makes room for it. Somebody took this one: another comes for those who stay
      let where = true; for (const q of trips.values()) {
        if (!q.dir) { const u = q.t - (whole(0) - LAND - 9); if (u > 0 && q.t < whole(0)) { where = u < 7 ? null : false; if (where === null) at(1, COUNT[1] - .8 + u, spare); } }
        else if (q.t < COUNT[1] + LIFT + LAND + 3) { const u = q.t - COUNT[1] - LIFT - 2; where = u > 0 ? null : false; if (where === null) landAt(Object.assign(spare, blank()), u); }
      }
      parked.visible = where !== false && moon.visible; if (where === true) { parked.position.set(MX, Y + .2, MZ); parked.quaternion.identity(); } else if (where === null) { parked.position.copy(spare.p); parked.quaternion.copy(spare.q); }
      const u = parked.userData; u.gear.visible = where !== null || spare.gear; for (const f of u.mains) burn(f, where === null ? spare.main : 0); for (const f of u.belly) burn(f, where === null ? spare.belly : 0);
      for (const q of trips.values()) if (q.dir && q.t > whole(1) - ROLL() && q.t < whole(1) + WAIT + TAXI) { at(1, q.t, spare); if (spare.stage !== 'rest') continue; for (const k of [-5, 0, 5]) circles.push({ x: spare.p.x + Math.sin(Math.PI / 2) * k, y: 0, z: spare.p.z, r: 2.6 }); }
      const open = [...trips.values()].find(q => !q.dir && q.t < NEXT), s = open ? open.t - COUNT[0] : -9; arm.rotation.y = open ? 1.25 * ease(-6, -2, s) : r < 1 ? 1.25 : Math.max(0, arm.rotation.y - .01);
      tellClock(open && s < 0 ? 'T-' + String(Math.ceil(-s)).padStart(2, '0') : open ? 'T+' + String(Math.floor(s)).padStart(2, '0') : r < 1 ? '🚀 ' + Math.ceil((1 - r) * OUT) : '🚀 🌙');
    }

    // ---------- smoke and dust ----------
    const MANY = 150, smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), MANY), puffs = [], M4 = new THREE.Matrix4(), tint = new THREE.Color(); smoke.frustumCulled = false; smoke.count = 0; smoke.setColorAt(0, tint); later.add(smoke); smoke.userData.moves = true;
    const puff = (x, y, z, vx, vy, vz, size, life, grey, grow = 1) => { if (puffs.length >= MANY) puffs.shift(); puffs.push({ x, y, z, vx, vy, vz, size, life, age: 0, grey, grow }); };
    function blow(dt) {
      for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.age += dt; if (p.age >= p.life) { puffs.splice(i, 1); continue; } const k = Math.exp(-dt * 1.1); p.vx *= k; p.vy *= k; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
      smoke.count = puffs.length; if (!puffs.length) return;
      puffs.forEach((p, i) => { const u = p.age / p.life, s = p.size * (.5 + u * 1.5 * p.grow) * Math.sin(Math.min(1, (1 - u) * 1.6) * Math.PI / 2); M4.makeScale(s, s, s).setPosition(p.x, p.y, p.z); smoke.setMatrixAt(i, M4); smoke.setColorAt(i, tint.setScalar(p.grey)); }); smoke.instanceMatrix.needsUpdate = true; smoke.instanceColor.needsUpdate = true;
    }
    let puffIn = 0, roarIn = 0, said = -1;
    const any = (a, b) => a + Math.random() * (b - a);
    function steam(dt, o) {
      const s = o.s; if (o.scene === 'earth' && o.stack) {
        if (s > -1.4 && s < 5) for (let i = 0; i < (s < 0 ? 1 : 3); i++) { const a = Math.random() < .5 ? Math.PI + any(-.5, .5) : any(0, TAU), v = any(8, 26); puff(PX + Math.cos(a) * 6, any(.6, 2.4), PZ + Math.sin(a) * 6, Math.cos(a) * v, any(.5, 3.5), Math.sin(a) * v, any(1.6, 3.4), any(2.4, 5), any(.78, 1), 1.3); }
        if (s > .3 && s < AWAY[1]) puff(o.sp.x + any(-1, 1), o.sp.y - 7, o.sp.z + any(-1, 1), any(-2, 2), -9, any(-2, 2), any(1.5, 2.6), 3.2, any(.85, 1), 1.2);
        if (Math.abs(s - AWAY[0]) < .2) for (const k of [-4, 4]) puff(o.sp.x, o.sp.y + any(4, 20), o.sp.z + k, 0, 30, k * 3, 1.5, .8, 1);
      } else if (o.scene === 'moon' && o.belly && o.p.y < Y + 11) for (let i = 0; i < 2; i++) { const a = any(0, TAU), v = any(8, 18); puff(o.p.x + Math.cos(a) * 4, Y + .5, o.p.z + Math.sin(a) * 4, Math.cos(a) * v, any(.2, 1.6), Math.sin(a) * v, any(.5, 1.1), any(.9, 1.8), .72); }
      else if (o.stage === 'roll' && s && Math.abs(o.p.x - TOUCH()) < 12) puff(o.p.x - 3, .3, o.p.z + any(-2, 2), any(-6, 0), 1, any(-4, 4), .9, 1.1, .8);
    }

    // ---------- getting in, on the way, and out again ----------
    let ride = null, offer = null, hintIn = 0;
    const DOOR = { x: PX + 7, z: PZ - 8 }, GATE = { x: MX + 8.5, z: MZ + 7.5 };
    const pads = [[21, 9, -1.2], [26, 13, -1.2]], buggies = pads.map(([x, z, yaw], i) => { const m = rover(); later.add(m); return { i, x: MX + x, z: MZ + z, yaw, v: 0, steer: 0, alt: floor(MX + x, MZ + z), vy: 0, pitch: 0, roll: 0, mesh: m }; });
    const busy = i => (ride && ride.key === 'rover' && ride.n === i) || g.crew().some(f => f.fun && f.fun[0] === 7 && f.fun[1] === i), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    const open = dir => [...trips.values()].find(q => q.dir === dir && q.t < COUNT[dir] - .8);   // one that can still be joined
    function find(o) {
      if (up(o)) { const c = buggies.filter(q => !busy(q.i) && dist(q, o) < 4).sort((a, b) => dist(a, o) - dist(b, o))[0]; if (c) return { key: 'rover', n: c.i }; if (Math.hypot(o.x - MX, o.z - MZ) > 13) return null; const q = open(1); return q || !landing() ? { key: 'ship', dir: 1, n: q ? q.n : me() } : null; }
      if (Math.abs(o.y || 0) > 3 || dist(o, DOOR) > 5 || locked()) return null; const q = open(0); return q || ready() ? { key: 'ship', dir: 0, n: q ? q.n : me() } : null;
    }
    const atShip = o => up(o) ? Math.hypot(o.x - MX, o.z - MZ) < 13 : Math.abs(o.y || 0) < 3 && dist(o, DOOR) < 14;
    const mayLeave = () => !!ride && (ride.key === 'rover' || ride.trip.t < COUNT[ride.trip.dir] - 1.5);
    const text = (o, free) => ride ? mayLeave() ? t('getOff') : '' : (offer = free ? find(o) : null) ? t(offer.key === 'rover' ? 'toRover' : offer.dir ? 'toEarth' : 'toMoon') : '';
    const secs = s => '0:' + String(Math.max(0, Math.ceil(s))).padStart(2, '0');
    function notice(o) {
      if (ride && ride.key === 'rover') return '';
      if (ride) { const { dir, t: now } = ride.trip, s = now - COUNT[dir]; if (s < 0) return `🚀 ${secs(-s)}`; if (mine.stage === 'climb') return s < AWAY[0] ? t('liftOff') : s < AWAY[1] ? t('boostersOff') : t('tankOff'); if (mine.stage === 'cruise') return dir ? '🌙 ➜ 🌍' : '🌍 ➜ 🌙'; return mine.stage === 'land' ? t('moonAhead') : mine.stage === 'glide' ? t(mine.heat ? 'hotAir' : 'runwayAhead') : ''; }
      if (!atShip(o)) return ''; const dir = up(o) ? 1 : 0; if (!dir && locked()) return t('siteLock', { n: NEED, of: g.missions() }); const w = wait(dir); return open(dir) ? `🚀 ${secs(COUNT[dir] - open(dir).t)}` : w > 0 ? t(dir ? 'shipSoon' : 'rocketSoon', { time: secs(w) }) : '';
    }
    function board() {
      if (ride || !offer) return; const o = g.ethan; sfx.door(); g.riding();
      if (offer.key === 'rover') { ride = { key: 'rover', n: offer.n, steers: true }; Object.assign(buggies[offer.n], { v: 0, steer: 0 }); hint(t('howRover')); }
      else { let q = trips.get(offer.n); if (!q || q.dir !== offer.dir || q.t > COUNT[offer.dir]) { q = { n: offer.n, dir: offer.dir, t: 0 }; trips.set(offer.n, q); } ride = { key: 'ship', n: offer.n, trip: q, steers: false }; if (!offer.dir) hint(t('howRocket')); }
      offer = null; o.mesh.visible = ride.key === 'rover'; step(0, {});
    }
    // where one stands afterwards
    function exit() {
      const q = ride; ride = null; veil(0); g.ethan.mesh.visible = true;
      if (q.key === 'rover') { const c = buggies[q.n]; c.v = 0; const o = { x: c.x + Math.cos(c.yaw) * 2.6, z: c.z - Math.sin(c.yaw) * 2.6, yaw: c.yaw }; keep(o); return { ...o, y: floor(o.x, o.z), lift: 0 }; }
      const { dir, t: now } = q.trip, over = now >= whole(dir);
      if (dir ? now < COUNT[1] : over) { const k = ((me() || 0) % 4) * 1.5, x = GATE.x + k, z = GATE.z - k; return { x, y: floor(x, z), z, yaw: .8, lift: 0 }; }   // friends side by side
      if (dir && over) return { x: REST() + 3.5, y: 0, z: wz(RUNWAY.y) - 6.5, yaw: Math.PI };
      return { x: DOOR.x, y: 0, z: DOOR.z, yaw: Math.PI / 2 };   // got out before it began, or back to the menu on the way
    }
    function drive(c, dt, keys) {
      const on = c.alt <= floor(c.x, c.z) + .06, was = c.alt; if (on) { if (keys.up) c.v += 11 * dt; else if (keys.down) c.v -= (c.v > 0 ? 20 : 8) * dt; else c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 5 * dt); }
      c.v = clamp(c.v, -6, 18); c.steer += ((keys.left ? 1 : 0) - (keys.right ? 1 : 0) - c.steer) * (1 - Math.exp(-dt * 9)); c.yaw += c.steer * 1.9 * clamp(c.v / 7, -1, 1) * dt * (on ? 1 : .35);
      const q = { x: c.x + Math.sin(c.yaw) * c.v * dt, z: c.z + Math.cos(c.yaw) * c.v * dt }; if (keep(q, 1.5, c)) { if (!c.touching && Math.abs(c.v) > 5) sfx.bump(Math.abs(c.v) / 25); c.v *= Math.exp(-dt * 7); c.touching = true; } else c.touching = false; c.x = q.x; c.z = q.z;
      const low = floor(c.x, c.z); if (on) { const rise = dt ? (low - was) / dt : 0; c.vy = low < was - .02 || rise < c.vy - 1 ? c.vy : clamp(rise, -3, 6); } c.vy -= G * dt; c.alt += c.vy * dt; if (c.alt <= low) { if (c.vy < -3) sfx.bump(.2); c.alt = low; c.vy = Math.max(c.vy, 0); }
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); if (c.alt < low + .3) { const k = 1 - Math.exp(-dt * 9); c.pitch += (-Math.atan2(floor(c.x + fx * 1.5, c.z + fz * 1.5) - floor(c.x - fx * 1.5, c.z - fz * 1.5), 3) - c.pitch) * k; c.roll += (Math.atan2(floor(c.x + fz * 1.2, c.z - fx * 1.2) - floor(c.x - fz * 1.2, c.z + fx * 1.2), 2.4) - c.roll) * k; }
      if (Math.abs(c.v) > 5 && on && Math.random() < dt * 14) puff(c.x - fx * 2 + any(-1, 1), c.alt + .2, c.z - fz * 2 + any(-1, 1), -fx * 3, any(.5, 2), -fz * 3, .5, 1.3, .7);
    }
    const sitIn = (m, c) => { c.mesh.updateMatrixWorld(); m.position.set(0, 1.25 - 1.87 * m.scale.y + .1, -.2).applyMatrix4(c.mesh.matrixWorld); m.quaternion.copy(c.mesh.quaternion); ETHAN.sit(m); };
    function show(c, dt) { c.mesh.position.set(c.x, c.alt, c.z); c.mesh.rotation.set(c.pitch, c.yaw, c.roll, 'YXZ'); for (const w of c.mesh.userData.wheels) w.rotation.x += c.v * dt / .55; }
    // moves whoever is on board on this device; `held` while the map is open
    function step(dt, keys, held) {
      const o = g.ethan;
      if (ride.key === 'rover') { const c = buggies[ride.n]; if (!held && dt) drive(c, dt, keys); show(c, dt); sitIn(o.mesh, c); Object.assign(o, { x: c.x, y: c.alt, z: c.z, yaw: c.yaw }); o.mesh.visible = true; return ''; }
      const { dir, t: now } = ride.trip; if (now >= whole(dir)) { MISSIONS.note(dir ? 'home' : 'moon'); sfx.fanfare(); if (!dir && !g.store.get('moonwalk')) { g.store.set('moonwalk', 1); hint(t('howMoon')); } return 'done'; }
      at(dir, now, mine); const p = mine.p; o.x = p.x; o.y = mine.scene === 'space' ? VOYAGE + p.y : p.y; o.z = p.z; o.yaw = mine.stage === 'glide' || mine.stage === 'roll' ? Math.PI / 2 : 0; o.mesh.position.set(o.x, o.y, o.z); o.mesh.visible = false; veil(mine.veil); return '';
    }
    const veilOf = document.getElementById('veil'); let dark = 0; function veil(v) { if (v !== dark) { dark = v; veilOf.style.opacity = v; } }

    // ---------- the picture ----------
    const eye = new THREE.Vector3(), look = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(); let fresh = true;
    const swung = (x, y, z, swing, tilt) => { const a = Math.atan2(x, z) + swing, flat = Math.hypot(x, z), d = Math.hypot(flat, y), e = clamp(Math.atan2(y, flat) + tilt, -.5, 1.45); return from.set(Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d); };
    function camera(cam, dt, swing, tilt) {
      if (ride && ride.key === 'rover') return behind(cam, dt, g.ethan, 8.5, 4.6, 5, swing, tilt, false);
      const o = mine, s = o.s, wide = innerWidth < innerHeight ? 1.25 : 1; cam.far = 4000; cam.near = .5; cam.updateProjectionMatrix(); fresh = true;
      if (o.scene === 'space') { const c = ease(0, 1, (ride.trip.t - COUNT[ride.trip.dir] - (ride.trip.dir ? LIFT : CLIMB)) / CRUISE), a = mix(.5, Math.PI + .38, c); swung(Math.sin(a) * 25 * wide, 6.5, Math.cos(a) * 25 * wide, swing, tilt); eye.set(0, VOYAGE, 0).add(from); look.set(0, VOYAGE + 1.5, 0); }
      else if (o.stage === 'count' && !ride.trip.dir || o.stage === 'climb') { const k = ease(0, 4, s), t0 = ride.trip.t; swung(mix(52 - Math.min(10, t0) * 1.1, 33, k) * wide, mix(11, 9, k), mix(34, 27, k) * wide, swing, tilt); to.copy(o.sp); to.y += mix(15, 12, k); eye.set(mix(PX, to.x, k), mix(0, to.y, k), mix(PZ, to.z, k)).add(from); eye.y = Math.max(1.5, eye.y); look.copy(to); if (s > -.8 && s < 7) { const q = .16 * (1 - s / 7); eye.x += any(-q, q); eye.y += any(-q, q); } }
      else if (o.scene === 'moon') { swung(24 * wide, 9, (o.stage === 'land' ? 30 : -26) * wide, swing, tilt); to.copy(o.p); to.y += 2; eye.set(mix(MX, to.x, .55), Y + mix(0, to.y - Y, .5), mix(MZ, to.z, .55)).add(from); eye.y = Math.max(eye.y, floor(eye.x, eye.z) + 1.5); look.copy(to); }
      else { const k = ease(-1.5, 2, s - LIFT - CRUISE - DOWN); swung(mix(-27, 15, k) * wide, mix(8.5, 6.5, k), mix(9, 27, k) * wide, swing, tilt); look.copy(o.p); look.y += 2.5; look.x += mix(6, -5, k);   /* round to the side before the parachute opens */ eye.copy(o.p).add(from); eye.y = Math.max(1.5, eye.y); }
      cam.position.copy(eye); cam.lookAt(look); return cam;
    }
    // behind somebody on the Moon
    function behind(cam, dt, o, back, high, ahead, swing, tilt, snap) {
      const a = o.yaw + swing, fx = Math.sin(a), fz = Math.cos(a), far = Math.hypot(back, high), e = clamp(Math.atan2(high, back) + tilt, .05, 1.4), y = o.y, x = o.x - fx * far * Math.cos(e), z = o.z - fz * far * Math.cos(e);
      from.set(x, Math.max(y + far * Math.sin(e), floor(x, z) + 1.4), z); to.set(o.x + fx * ahead, y + 1.5, o.z + fz * ahead); const k = snap || fresh ? 1 : 1 - Math.exp(-dt * 7); fresh = false; eye.lerp(from, k); look.lerp(to, k); cam.position.copy(eye); cam.lookAt(look); return cam;
    }
    const inSpace = o => ride && ride.key === 'ship' ? mine.scene : up(o) ? 'moon' : '', high = o => ride && ride.key === 'ship' && mine.scene === 'earth' ? ease(240, 640, o.y) : 0, BLACK = new THREE.Color(0x04050c);
    // after the light of the hour and the weather: up there it is always the same
    function light(sun, hemi, o) {
      const where = o ? inSpace(o) : ''; if (where === 'moon' || where === 'space') { scene.background.copy(BLACK); sun.color.setHex(0xfffaf0); sun.intensity = 1.9; sun.position.set(95, 84, 60); hemi.color.setHex(0xb8c8ff); hemi.intensity = 1.15; } else if (o) { const k = high(o); if (k) scene.background.lerp(BLACK, k); }
    }
    // once it is known where the picture is taken from
    function sky(cam, o) {
      const where = o ? inSpace(o) : '', k = where === 'moon' || where === 'space' ? 1 : o ? high(o) : 0; heaven.visible = k > 0; if (!k) return; heaven.position.copy(cam.position); stars.material.opacity = k; hung.visible = halo.visible = where === 'moon'; blaze.visible = where !== 'earth'; hung.rotation.y += .0004; air.visible = where === 'space';
      if (where === 'space') { const c = clamp((ride.trip.t - COUNT[ride.trip.dir] - (ride.trip.dir ? LIFT : CLIMB)) / CRUISE), [a, b] = ride.trip.dir ? [luna, earth] : [earth, luna]; a.position.set(-30, -25, -(a === earth ? 190 : 150) - 900 * c * c); b.position.set(30, 20, 1500 - (b === earth ? 1230 : 1290) * ease(0, 1.15, c)); air.position.copy(earth.position); earth.rotation.y += .0006; }
    }

    // ---------- every picture ----------
    function update(dt, seen) {
      for (const f of g.crew()) {
        const w = f.fun; if (!w) continue;
        if (w[0] === 8) { let q = trips.get(w[1]); if (!q || q.dir !== w[2] && !(ride && ride.trip === q)) { q = { n: w[1], dir: w[2], t: w[3] }; trips.set(w[1], q); } else if (q.dir === w[2] && f.heard !== w && w[1] !== me() && (f.seat === w[1] || !g.crew().some(c => c.seat === w[1] && c.fun && c.fun[0] === 8))) { const off = w[3] - q.t; q.t += Math.abs(off) > .7 ? off : off * .25; } f.heard = w; }
        if (w[0] === 7) { const c = buggies[w[1]]; if (ride && ride.key === 'rover' && ride.n === w[1]) continue; const k = 1 - Math.exp(-dt * 12); if (f.heard !== w) { f.heard = w; c.told = w.slice(2); } const s = c.told; s[0] += Math.sin(s[3]) * s[4] * dt; s[2] += Math.cos(s[3]) * s[4] * dt; c.x += (s[0] - c.x) * k; c.alt += (s[1] - c.alt) * k; c.z += (s[2] - c.z) * k; c.yaw += Math.atan2(Math.sin(s[3] - c.yaw), Math.cos(s[3] - c.yaw)) * k; c.v = s[4]; show(c, dt); }
      }
      for (const [n, q] of trips) { q.t += dt; if (q.t > whole(q.dir) + (q.dir ? WAIT + TAXI : 1) && !(ride && ride.trip === q) && (q.dir || q.t > NEXT + OUT)) { trips.delete(n); const c = fleet.get(n); if (c) c.ship.visible = c.rocket.visible = false; } }
      const here = up(seen), now = ride && ride.key === 'ship' ? ride.trip : null; if (now) at(now.dir, now.t, mine);
      const scenes = now ? mine.scene : here ? 'moon' : 'earth'; moon.visible = scenes === 'moon'; voyage.visible = scenes === 'space';
      for (const c of buggies) { c.mesh.visible = moon.visible; if (!busy(c.i)) show(c, 0); }
      for (const [n, q] of trips) { const c = craft(n); at(q.dir, q.t, pose); const shown = pose.scene === scenes && (scenes !== 'space' || q === now) && !(q.dir === 0 && q.t >= whole(0)) && seen; draw(c, pose, !!shown, voyage.position); if (shown && (puffIn -= dt) < 0) steam(dt, pose); sound(q, pose, seen, q === now); }
      if (puffIn < 0) puffIn = .03; park(); guard(dt, seen); blow(dt); if (seen && !here) for (const o of dishes) if (o !== big) o.rotation.y += dt * .12; if (here) big.rotation.y = Math.sin(performance.now() / 9000) * .6;
      for (const m of g.walkers()) suit(m, m.position.y < -1000);
      if (!ride && veilOf && dark) veil(0);
    }
    function sound(q, o, seen, own) {
      if (!seen || (!own && o.scene !== (up(seen) ? 'moon' : 'earth'))) return; const d = own ? 0 : Math.hypot(seen.x - o.p.x, seen.z - o.p.z), v = clamp(1 - d / 420); if (!v) return;
      const n = Math.ceil(COUNT[q.dir] - q.t); if (n !== q.said && n <= 5 && n >= 0 && d < 90) { q.said = n; sfx.beep(n === 0); }
      if ((roarIn -= 1 / 60) > 0) return; const s = o.s; roarIn = .9;
      if (o.stack && s > -1.2 && s < 11) { sfx.rumble(v * (s < 5 ? 1 : .6)); sfx.roar(v * .8); } else if (o.scene === 'moon' && (o.belly || o.main) && o.s > -1) sfx.roar(v * .25); else if (o.heat) sfx.roar(v * .5); else if (o.stage === 'cruise' && own) sfx.roar(.06); else if (o.stage === 'glide' || o.stage === 'roll') sfx.roar(v * .3); else roarIn = 0;
    }

    // ---------- on the surface ----------
    const keep = (o, r = .5, self = null) => {
      let hit = false; const push = (x, z, min) => { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (d >= min || !d) return; o.x += dx / d * (min - d); o.z += dz / d * (min - d); hit = true; };
      for (const s of rocks) if (Math.abs(s.x - o.x) < 12 && Math.abs(s.z - o.z) < 12) push(s.x, s.z, s.r + r);
      for (const c of buggies) if (c !== self && !(ride && ride.key === 'rover' && ride.n === c.i)) push(c.x, c.z, 1.7 + r); if (parked.visible && parked.position.y < Y + 3) for (const k of [-5, -1, 3]) push(MX, MZ + k, 2.1 + r);
      const d = Math.hypot(o.x - MX, o.z - MZ); if (d > R - 2) { o.x = MX + (o.x - MX) / d * (R - 2); o.z = MZ + (o.z - MZ) / d * (R - 2); hit = true; } return hit;
    };
    // with a sixth of the weight every step is a hop, and running a leap. o.lift: how far above the ground
    function hop(o, dt, go, fast) {
      const low = floor(o.x, o.z); if (o.alt === undefined || Math.abs(o.alt - low) > 60) { o.alt = low; o.vy = 0; o.leapt = null; }
      if (o.alt <= low + .01) { if (o.leapt) { const far = Math.hypot(o.x - o.leapt.x, o.z - o.leapt.z); if (far > 3) { MISSIONS.note('leap', Math.round(far)); if (far > 20) hint(t('leap', { n: Math.round(far) })); for (let i = 0; i < 5; i++) puff(o.x, low + .1, o.z, any(-3, 3), any(.3, 1.2), any(-3, 3), .3, .8, .72); } o.leapt = null; } o.alt = low; o.vy = 0; if (go) { o.vy = fast ? 4.4 : 2; o.leapt = { x: o.x, z: o.z }; } }
      o.alt += o.vy * dt; o.vy -= G * dt; if (o.alt < low) o.alt = low; o.lift = o.alt - low; o.y = o.mesh.position.y = o.alt; if (o.lift > .15) ETHAN.pose(o.mesh, fast ? .9 * Math.cos(clamp(o.vy / 4.4, -1, 1)) : .45);
    }

    // ---------- for friends, and for the small map ----------
    const word = () => ride.key === 'rover' ? [7, ride.n, ...[buggies[ride.n].x, buggies[ride.n].alt, buggies[ride.n].z, buggies[ride.n].yaw, buggies[ride.n].v].map(v => +v.toFixed(2))] : [8, ride.n, ride.trip.dir, +ride.trip.t.toFixed(3)];
    const sound1 = v => Array.isArray(v) && v.every(Number.isFinite) && Number.isInteger(v[1]) && v[1] >= 0 && (v[0] === 7 ? v.length === 7 && v[1] < buggies.length && Math.hypot(v[2] - MX, v[4] - MZ) < R + 5 && Math.abs(v[3] - Y) < 90 && Math.abs(v[6]) < 30 : v[0] === 8 && v.length === 4 && v[1] < 4 && (v[2] === 0 || v[2] === 1) && v[3] >= 0 && v[3] < 200) ? v : null;
    function place(m, seat, f) { if (f[0] === 7) { sitIn(m, buggies[f[1]]); m.visible = moon.visible; return; } m.visible = false; const q = trips.get(f[1]); if (q) { at(q.dir, q.t, pose); m.position.copy(pose.p); if (pose.scene === 'space') m.position.y = VOYAGE - 400; } }
    let chart; function map(canvas, who, { marks = [], friends = [] } = {}) {
      if (!chart) { chart = document.createElement('canvas'); chart.width = chart.height = CELLS + 1; const k = chart.getContext('2d'), img = k.createImageData(CELLS + 1, CELLS + 1), h = grid(), N = CELLS + 1; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = h[j * N + i] - h[Math.max(0, j - 1) * N + Math.max(0, i - 1)], v = clamp(168 + d * 34 + h[j * N + i] * 2, 60, 245), out = Math.hypot(i * CELL - HALF, j * CELL - HALF) > R ? .55 : 1; img.data.set([v * out, v * out, v * 1.04 * out, 255], (j * N + i) * 4); } k.putImageData(img, 0, 0); }
      const k = canvas.getContext('2d'), w = canvas.width, z = w / 120, X1 = x => w / 2 + (x - who.x) * z, Y1 = y => w / 2 + (y - who.z) * z; k.fillStyle = '#04050c'; k.fillRect(0, 0, w, w); k.drawImage(chart, X1(MX - HALF), Y1(MZ - HALF), HALF * 2 * z, HALF * 2 * z); k.textAlign = 'center'; k.textBaseline = 'middle';
      const spot = (x, y, icon, gold) => { const pad = 20, a = clamp(X1(x), pad, w - pad), b = clamp(Y1(y), pad, w - pad); k.beginPath(); k.arc(a, b, 17, 0, 7); k.fillStyle = '#fff'; k.fill(); if (gold) { k.lineWidth = 4; k.strokeStyle = '#ffb400'; k.stroke(); } k.font = '20px system-ui, sans-serif'; k.fillStyle = '#14233a'; k.fillText(icon, a, b + 1); };
      for (const c of buggies) if (!busy(c.i)) { k.beginPath(); k.arc(X1(c.x), Y1(c.z), 6, 0, 7); k.fillStyle = '#f07a1c'; k.fill(); } for (const m of marks) spot(m.x, m.z, m.icon, true); spot(MX, MZ, '🚀'); for (const f of friends) { k.beginPath(); k.arc(clamp(X1(f.x), 8, w - 8), clamp(Y1(f.z), 8, w - 8), 8, 0, 7); k.fillStyle = f.css || '#2f8fe0'; k.fill(); k.lineWidth = 3; k.strokeStyle = '#fff'; k.stroke(); }
      k.save(); k.translate(w / 2, w / 2); k.rotate(Math.PI - who.yaw); k.beginPath(); k.moveTo(0, -15); k.lineTo(10, 12); k.lineTo(0, 6); k.lineTo(-10, 12); k.closePath(); k.fillStyle = '#ffcf33'; k.fill(); k.lineWidth = 3; k.strokeStyle = '#14233a'; k.stroke(); k.restore();
    }
    const clear = (x, z, r) => Math.hypot(x - MX, z - MZ) < R - 6 && !rocks.some(s => Math.hypot(s.x - x, s.z - z) < s.r + r) && !pads.some(([a, b]) => Math.hypot(MX + a - x, MZ + b - z) < 3 + r) && !(Math.abs(x - MX) < 7 && Math.abs(z - MZ) < 9);
    const api = {
      attach() { scene.add(...late); later.add = (...o) => scene.add(...o); }, GATE: { ...GATE, yaw: .8 }, where: inSpace,
      get riding() { return ride; }, get offer() { return offer; }, get trips() { return trips; }, get mine() { return mine; }, get parked() { return parked; }, buggies, circles, pads, DOOR, text, notice, board, exit, step, mayLeave, camera, update, light, sky, keep, hop, word, sound: sound1, place, map, clear, rollout, ready, landing, wait, stand, moon, rocks, puffs,
      // for somebody on foot up there
      walk: (cam, dt, o, swing, tilt, snap) => { if (cam.far !== 900) { cam.far = 900; cam.updateProjectionMatrix(); } return behind(cam, dt, o, 5.5, 3.4, 2.5, swing, tilt, snap); },
      beside1(m) { if (!ride || ride.key !== 'rover') return false; m.visible = false; return false; },
    };
    return api;
  }

  // the rides of the carnival and these, as if they were one: whatever the game asks goes to whoever has the rider
  function join(fair, space) {
    const on = () => space.riding ? space : fair, far = f => f[0] >= 7;
    return {
      get riding() { return space.riding || fair.riding; }, get offer() { return space.offer || fair.offer; },
      text: (o, free) => space.riding ? space.text(o, free) : fair.riding ? fair.text(o, free) : space.text(o, free) || fair.text(o, free),
      notice: o => space.riding ? space.notice(o) : fair.riding ? fair.notice(o) : space.notice(o) || fair.notice(o),
      board: () => space.offer ? space.board() : fair.board(), step: (...a) => on().step(...a), exit: () => on().exit(), mayLeave: () => on().mayLeave(), camera: (...a) => on().camera(...a), word: () => on().word(), beside1: m => on().beside1(m),
      update(dt, seen) { fair.update(dt, seen); space.update(dt, seen); }, keepOut: fair.keepOut, follow: fair.follow, sound: v => Array.isArray(v) && far(v) ? space.sound(v) : fair.sound(v), place: (m, seat, f) => far(f) ? space.place(m, seat, f) : fair.place(m, seat, f),
    };
  }

  // the names of these places, for under the small map
  const LANDS = { moon: { icon: '🌙', names: { en: 'The Moon', es: 'La Luna' } }, site: { icon: '🚀', names: { en: 'Toy Space Center', es: 'Centro Espacial' } } }, land = (px, py) => px < -4500 && py > 4300 ? LANDS.site : null;
  const places = [[PAD.x, PAD.y, '🚀'], [CONTROL.x, CONTROL.y, '🛰️'], [-6700, RUNWAY.y, '🛬']];
  const NEED = 10;   // missions to be done before the gate opens
  return { NEED, LANDS, land, make, join, paint, mask, suit, up, floor, at, whole, blank, SHEET, COAST, PAD, HALL, CONTROL, RUNWAY, HANGAR, places, Y, R, mx, mz, COUNT, CRATERS, PEAK, FLATS, BASE, VILLAGE, LANDER, DISH };
})();
