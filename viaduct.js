// Elevated infrastructure: a highway over the south of the rug.
// Positions are "rug pixels" (10 px = 1 world unit), heights are world units.
const VIADUCT = (() => {
  const clamp = v => Math.max(0, Math.min(1, v));
  const road = { y: 1650, from: 75, to: 1925, ramp: 450, half: 55, height: 10 };
  // it swings north in the middle, round the football ground
  const BEND = { a: 204, b: 700, c: 1000, d: 1500, far: 250 }, wave = v => (1 - Math.cos(Math.PI * clamp(v))) / 2;
  const roadY = px => road.y - BEND.far * (px < BEND.c ? wave((px - BEND.a) / (BEND.b - BEND.a)) : wave((BEND.d - px) / (BEND.d - BEND.c)));
  const lean = px => (roadY(px + 1) - roadY(px - 1)) / 2;
  // the nearest place on its middle line: how far along, how far off to the south side, and which way that is
  function beside(px, py) {
    let t = px;
    for (let i = 0; i < 5; i++) { const m = lean(t); t -= ((t - px) + (roadY(t) - py) * m) / (1 + m * m) * .9; }
    const m = lean(t), l = Math.hypot(1, m), nx = -m / l, nz = 1 / l;
    return { t, off: (px - t) * nx + (py - roadY(t)) * nz, nx, nz };
  }

  // the ground roads that lead onto the two ramps
  CITY.roads.push(
    { quiet: 1, w: 100, p: [[-60,1650],[10,1650],[90,1650]] },
    { quiet: 1, w: 100, p: [[1915,1650],[2120,1650],[2310,1600]] },
  );

  const roadHeight = px => road.height * clamp(Math.min(px - road.from, road.to - px) / road.ramp);

  // the highway above a spot (world units), or null
  function deck(x, z) {
    const px = x * 10 + MAP.W / 2, py = z * 10 + MAP.H / 2;
    if (px < road.from - 60 || px > road.to + 60 || py > road.y + road.half + 40 || py < road.y - BEND.far - road.half - 40) return null;
    const { t, off, nx, nz } = beside(px, py);
    if (t < road.from || t > road.to || Math.abs(off) > road.half + 30) return null;
    return { h: roadHeight(t), off: off / 10, half: road.half / 10, nx, nz };
  }

  // height of the raised railway directly above a spot, or 0
  const over = (x, z) => { const q = RAILWAY.near(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2); return q && q.off < 45 && q.h > .15 ? q.h : 0; };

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
    for (const r of MAP.roads) for (let i = 0; i < r.p.length - 1; i++) {
      const [ax, ay] = r.p[i], [bx, by] = r.p[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 20);
      for (let j = 0; j <= n; j++) roadPoints.push([ax + (bx - ax) * j / n, ay + (by - ay) * j / n, r.w / 2]);
    }
    // a pillar never lands on a road, a parking space or the pitch
    const free = (px, py) => !roadPoints.some(([x, y, h]) => Math.hypot(px - x, py - y) < h + 24)
      && !spots.some(([x, y]) => Math.hypot(px - x, py - y) < 90) && !(px > 480 && px < 1075 && py > 1590);
    function pillar(px, py, h) {
      if (h < 4 || !free(px, py)) return;
      add(2, h - .8, 2, 0x8f929e, MAP.wx(px), (h - .8) / 2, MAP.wz(py));
      solids.push({ x: MAP.wx(px), z: MAP.wz(py), r: 1.3 });
    }

    // ----- highway -----
    const half = road.half / 10;
    // one long strip with this outline, given as [off to the side, up], between two places along the road
    const strip = (from, to, step, outline, color) => {
      const rings = [], p = [];
      for (let i = 0, n = Math.ceil((to - from) / step); i <= n; i++) {
        const px = from + (to - from) * i / n, m = lean(px), l = Math.hypot(1, m), h = roadHeight(px);
        rings.push(outline.map(([o, up]) => [MAP.wx(px) - m / l * o, h + up, MAP.wz(roadY(px)) + o / l]));
      }
      const quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let i = 1; i < rings.length; i++) for (let k = 0; k < outline.length; k++) { const q = (k + 1) % outline.length; quad(rings[i - 1][k], rings[i][k], rings[i][q], rings[i - 1][q]); }
      const last = rings[rings.length - 1]; quad(...rings[0]); quad(last[3], last[2], last[1], last[0]);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); geo.computeVertexNormals();
      group.add(new THREE.Mesh(geo, mat(color)));
    };
    const slab = (a, b, lo, hi) => [[a, lo], [a, hi], [b, hi], [b, lo]];
    strip(road.from, road.to, 25, slab(-half, half, -.8, 0), 0x9598a8);
    for (let px = road.from + 12; px < road.to - 26; px += 60) strip(px, px + 26, 26, slab(-.25, .25, 0, .07), 0xe8e8ee);
    const low = road.from + road.ramp * .1;
    for (const side of [-1, 1]) strip(low, road.from + road.to - low, 25, slab(side * (half + .1) - .2, side * (half + .1) + .2, -.05, 1.05), 0x6f7283);
    for (let px = road.from + 100; px < road.to; px += 160) {   // a little to one side where something is in the way
      const at = [0, 25, -25, 50, -50, 75, -75].map(d => px + d).find(v => free(v, roadY(v))); if (at) pillar(at, roadY(at), roadHeight(at));
    }

    MAP.merge(group, scene);
    return solids;
  }

  // the highway as a line, for routes and the minimap
  const line = [];
  for (let px = road.from; px <= road.to; px += 50) line.push([px, roadY(px)]);

  const more = [];   // raised roads elsewhere, as lines
  return { more, deck, over, roadHeight, build, line };
})();
