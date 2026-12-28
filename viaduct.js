// Elevated infrastructure: a highway over the south of the rug and a viaduct for the train.
// Positions are "rug pixels" (10 px = 1 world unit), heights are world units.
const VIADUCT = (() => {
  const clamp = v => Math.max(0, Math.min(1, v));
  const road = { y: 1650, from: 75, to: 1925, ramp: 450, half: 55, height: 10 };
  const rail = { from: 150, to: 1850, ramp: 330, height: 9, south: 2080 };

  // the ground roads that lead onto the two ramps
  CITY.roads.push(
    { w: 100, p: [[-60,1650],[10,1650],[90,1650]] },
    { w: 100, p: [[1915,1650],[2120,1650],[2310,1600]] },
  );

  const roadHeight = px => road.height * clamp(Math.min(px - road.from, road.to - px) / road.ramp);
  const railHeight = (px, py) => py > rail.south ? rail.height * clamp(Math.min(px - rail.from, rail.to - px) / rail.ramp) : 0;

  // the highway above a spot (world units), or null
  function deck(x, z) {
    const px = x * 10 + MAP.W / 2, py = z * 10 + MAP.H / 2;
    if (px < road.from || px > road.to || Math.abs(py - road.y) > road.half + 30) return null;
    return { h: roadHeight(px), off: (py - road.y) / 10, half: road.half / 10 };
  }

  // the raised stretches of track, in world units, filled in by build
  const spans = [];
  // height of the viaduct directly above a spot, or 0
  const over = (x, z) => spans.reduce((h, s) => Math.hypot(x - s.x, z - s.z) < 4.5 ? Math.max(h, s.h) : h, 0);

  function build(scene, spots) {
    const group = new THREE.Group();
    const mats = new Map();
    const mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
    const add = (w, h, d, color, x, y, z, tilt = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
      m.position.set(x, y, z); m.rotation.z = tilt; group.add(m);
    };
    const solids = [];
    const roadPoints = [];
    for (const r of CITY.roads) for (let i = 0; i < r.p.length - 1; i++) {
      const [ax, ay] = r.p[i], [bx, by] = r.p[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 20);
      for (let j = 0; j <= n; j++) roadPoints.push([ax + (bx - ax) * j / n, ay + (by - ay) * j / n, r.w / 2]);
    }
    // a pillar never lands on a road, a parking space or the pitch
    const free = (px, py) => !roadPoints.some(([x, y, h]) => Math.hypot(px - x, py - y) < h + 18)
      && !spots.some(([x, y]) => Math.hypot(px - x, py - y) < 90) && !(px > 570 && px < 1050 && py > 1600);
    function pillar(px, py, h) {
      if (h < 4 || !free(px, py)) return;
      add(2, h - .8, 2, 0x8f929e, MAP.wx(px), (h - .8) / 2, MAP.wz(py));
      solids.push({ x: MAP.wx(px), z: MAP.wz(py), r: 1.3 });
    }

    // ----- highway -----
    const STEP = 50, z = MAP.wz(road.y), half = road.half / 10;
    for (let px = road.from; px < road.to; px += STEP) {
      const a = roadHeight(px), b = roadHeight(px + STEP), x = MAP.wx(px + STEP / 2), y = (a + b) / 2;
      const tilt = Math.atan((b - a) / (STEP / 10)), len = Math.hypot(STEP / 10, b - a) + .06;
      add(len, .8, half * 2, 0x9598a8, x, y - .4, z, tilt);
      if ((px - road.from) % 100 === 0) add(2.6, .06, .5, 0xe8e8ee, x, y + .04, z, tilt);
      for (const side of [-1, 1]) if (y > 1) add(len, 1.1, .4, 0x6f7283, x, y + .5, z + side * (half + .1), tilt);
    }
    for (let px = road.from + 100; px < road.to; px += 160) pillar(px, road.y, roadHeight(px));

    // ----- rail viaduct, following the same curve as the train -----
    const curve = MAP.railCurve();
    curve.arcLengthDivisions = 1500;
    const count = Math.ceil(curve.getLength() / 24), pts = curve.getSpacedPoints(count);
    for (let i = 0, since = 0; i < count; i++) {
      const p = pts[i], q = pts[i + 1], a = railHeight(p.x, p.z), b = railHeight(q.x, q.z);
      if (a < .15 && b < .15) continue;
      const dx = (q.x - p.x) / 10, dz = (q.z - p.z) / 10, run = Math.hypot(dx, dz);
      const seg = new THREE.Group();
      spans.push({ x: MAP.wx((p.x + q.x) / 2), z: MAP.wz((p.z + q.z) / 2), h: (a + b) / 2 });
      seg.position.set(MAP.wx((p.x + q.x) / 2), (a + b) / 2, MAP.wz((p.z + q.z) / 2));
      seg.rotation.set(0, Math.atan2(dx, dz), 0);
      const inner = new THREE.Group(); inner.rotation.x = -Math.atan((b - a) / run); seg.add(inner); group.add(seg);
      const len = Math.hypot(run, b - a) + .08;
      const part = (w, h, d, color, x, y, at = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); m.position.set(x, y, at); inner.add(m); };
      part(7, .8, len, 0x9a9486, 0, -.4);
      part(5.6, .15, .7, 0x6b6772, 0, .08);
      for (const s of [-1.8, 1.8]) part(.3, .3, len, 0x4d4a57, s, .2);
      for (const s of [-3.3, 3.3]) part(.35, .7, len, 0x7a766c, s, .3);
      if ((since += 24) >= 150) { since = 0; pillar(p.x, p.z, a); }
    }
    MAP.merge(group, scene);
    return solids;
  }

  // the highway as a line, for routes and the minimap
  const line = [];
  for (let px = road.from; px <= road.to; px += 50) line.push([px, road.y]);

  return { deck, over, roadHeight, railHeight, build, line };
})();
