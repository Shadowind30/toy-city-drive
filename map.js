// The original rug in the middle of the city, plus the shared drawing and building tools. All positions are in "rug pixels" (1960 x 1893); 10 px = 1 world unit.
const MAP = (() => {
  const W = 1960, H = 1893;
  const wx = px => (px - W / 2) / 10, wz = py => (py - H / 2) / 10;

  const roads = [
    ...CITY.roads,
    // the lighthouse loop
    { w: 100, p: [[900,-60],[935,150],[905,350],[800,500],[640,590],[440,612],[260,560],[140,450],[105,310],[150,180],[270,98],[420,82],[550,145],[625,270],[655,400],[680,520]] },
    { w: 100, p: [[700,580],[735,700],[765,840],[800,980],[825,1130],[850,1180]] },
    // school streets
    { w: 100, p: [[660,610],[595,760],[500,880],[400,975],[250,1085],[100,1170],[-60,1250]] },
    { w: 90, p: [[-60,850],[130,950],[300,990],[420,965],[600,935],[780,975]] },
    // the two long roads to the east
    { w: 105, p: [[780,975],[900,890],[1060,850],[1250,800],[1450,750],[1700,690],[2020,575]] },
    { w: 110, p: [[825,1130],[940,1240],[1100,1300],[1300,1345],[1460,1430],[1650,1500],[2020,1575]] },
    // circus loop
    { w: 90, p: [[850,1150],[760,1210],[710,1330],[610,1460],[440,1545],[280,1520],[210,1410],[200,1300],[245,1180],[350,1070],[460,985]] },
    // around the middle island
    { w: 95, p: [[900,890],[840,1010],[860,1140],[940,1240]] },
    { w: 95, p: [[1060,850],[1150,940],[1195,1060],[1180,1190],[1100,1300]] },
    { w: 90, p: [[1180,1190],[1320,1110],[1430,990],[1530,880],[1640,720]] },
    // cul-de-sac around the apple tree
    { w: 55, p: [[975,870],[945,720],[975,600],[1065,560],[1150,610],[1170,720],[1140,820]] },
    // car park entrance
    { w: 85, p: [[1230,1340],[1215,1450],[1180,1600]] },
  ];
  const lot = [[1175,1555],[1610,1650],[1580,1840],[1350,1820],[1110,1680]];

  const path = [[1520,1140],[1620,1110],[1690,1090],[1750,1140],[1780,1230],[1700,1270],[1560,1250],[1505,1190],[1520,1140]];
  const path2 = [[1750,1230],[1870,1250],[1940,1330],[2000,1380]];

  function curve(ctx, p) {
    ctx.beginPath();
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length - 1; i++) {
      const [x, y] = p[i], [nx, ny] = p[i + 1];
      ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
    }
    ctx.lineTo(...p[p.length - 1]);
  }
  const stroke = (ctx, p, w, color, dash = []) => {
    curve(ctx, p); ctx.lineWidth = w; ctx.strokeStyle = color; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
  };
  const poly = (ctx, p, color) => {
    ctx.beginPath(); p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  };
  const disc = (ctx, x, y, r, color) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = color; ctx.fill(); };

  function paint(ctx) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const b = CITY.bounds;
    ctx.fillStyle = '#a9c99a'; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    (ctx => { COUNTRY.paint(ctx); MOUNTAIN.paint(ctx); VOLCANO.paint(ctx); BASEBALL.paintLand(ctx); })(ctx);
    CITY.paintGround(ctx);
    WEST.paint(ctx);
    RIVER.paint(ctx);
    // sea
    poly(ctx, [[0,0],[985,0],[975,230],[860,470],[620,620],[330,640],[150,520],[0,660]], '#a9cbe0');
    // fixed speckle, so the carpet has some weave
    let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 30000; i++) { ctx.fillStyle = rnd() < .5 ? '#ffffff22' : '#00000012'; ctx.fillRect(b.x0 + rnd() * (b.x1 - b.x0), b.y0 + rnd() * (b.y1 - b.y0), 5, 3); }
    // yards
    disc(ctx, 505, 1270, 190, '#c4dba8'); disc(ctx, 375, 370, 140, '#cfe0c2'); disc(ctx, 207, 880, 45, '#c4dba8');

    // park paths
    stroke(ctx, path, 22, '#a8624a'); stroke(ctx, path2, 22, '#a8624a');

    CITY.paintPiers(ctx);
    const roads = MAP.roads.filter(r => !r.city);
    for (const r of roads) stroke(ctx, r.p, r.w + 12, '#6f7283');
    poly(ctx, lot, '#9598a8');
    for (const r of roads) stroke(ctx, r.p, r.w, '#9598a8');
    for (const r of roads) if (r.quiet && r.w > 60) stroke(ctx, r.p, 6, '#e8e8ee', [30, 36]);
    ROADS.paint(ctx, e => !e.line.r.city);
    MOUNTAIN.paintTrack(ctx); STARS.paint(ctx); MOTO.paint(ctx); AIRRACE.paint(ctx); CARNIVAL.paint(ctx);

    // railway, drawn over the roads as level crossings
    const track = railCurve().getPoints(500).map(v => [v.x, v.z]);
    track.push(track[0]);
    const line = (w, color, dash = []) => {
      // nothing is painted on the ground where the train runs on the viaduct
      ctx.beginPath();
      track.forEach(([x, y], i) => i && VIADUCT.railHeight(x, y) < .6 ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.lineWidth = w; ctx.strokeStyle = color; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
    };
    line(52, '#4d4a57'); line(40, '#b8c3a8');
    ctx.lineCap = 'butt'; line(84, '#6b6772', [7, 27]); ctx.lineCap = 'round';

    // parking bays
    ctx.strokeStyle = '#eef'; ctx.lineWidth = 5;
    for (let i = 0; i <= 5; i++) { const x = 1140 + i * 95, y = 1640 + i * 22; ctx.beginPath(); ctx.moveTo(x + 22, y - 75); ctx.lineTo(x - 12, y + 80); ctx.stroke(); }
    for (let x = 640; x <= 905; x += 53) { ctx.beginPath(); ctx.moveTo(x, 1500); ctx.lineTo(x, 1605); ctx.stroke(); }

    FOOTBALL.paint(ctx); BASEBALL.paint(ctx);
  }

  // the train follows the same curve that the track is painted from
  const railCurve = () => new THREE.CatmullRomCurve3(CITY.rail.map(([x, y]) => new THREE.Vector3(x, 0, y)), true, 'centripetal');

  // red channel = drivable at full speed, green channel = sea (which nobody can enter)
  function mask(ctx) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const b = CITY.bounds;
    ctx.fillStyle = '#000'; ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    CITY.seaPath(ctx); ctx.fillStyle = '#0f0'; ctx.fill('evenodd');
    CITY.paintBeach(ctx, '#000');     // the sand is land, on both sides of the coast line
    poly(ctx, [[0,0],[985,0],[975,230],[860,470],[620,620],[330,640],[150,520],[0,660]], '#0f0');
    COUNTRY.paintWater(ctx);
    RIVER.paintWater(ctx);
    disc(ctx, 375, 370, 140, '#000');                                   // lighthouse island
    for (const [x, y, w, h] of CITY.piers) { ctx.fillStyle = '#000'; ctx.fillRect(x, y, w, h); }
    poly(ctx, lot, '#f00');
    for (const r of roads) if (!r.city) stroke(ctx, r.p, r.w + 12, '#f00');
    CARNIVAL.mask(ctx);
  }

  // ---------- 3D scenery ----------
  // one mesh per kind of material and per square of 160 units, instead of one per part, keeps phones fast
  function merge(group, scene) {
    group.updateMatrixWorld(true);
    const lots = new Map(), at = new THREE.Vector3();
    group.traverse(o => {
      if (!o.isMesh) return;
      if (Array.isArray(o.material)) throw new Error('scenery takes one material per part');
      o.getWorldPosition(at); const bare = FUSE.plain(o.material), material = bare ? FUSE.coloured(o.material) : o.material;
      const key = material.uuid + ':' + Math.floor(at.x / 160) + ':' + Math.floor(at.z / 160);
      (lots.get(key) || lots.set(key, { material, bare, parts: [] }).get(key)).parts.push([o.geometry, o.matrixWorld, o.material]); if (window.FUSED && bare) window.FUSED.push(o);
    });
    for (const { material, bare, parts } of lots.values()) {
      const mesh = new THREE.Mesh(FUSE.weld(parts, bare, !bare), material);
      mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
    }
  }

  function build(world) {
    const scene = new THREE.Group(); // collected here, then merged into the world
    const solids = []; // {x,z,r} circles or {x,z,hx,hz} boxes, in world units
    const animations = [], extraGlow = [];
    const mats = new Map();
    const mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
    const add = (geo, color, x, y, z, parent = scene) => {
      const m = new THREE.Mesh(geo, color.isMaterial ? color : mat(color));
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const cyl = (rt, rb, h, n = 14) => new THREE.CylinderGeometry(rt, rb, h, n);
    const cone = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
    const ball = r => new THREE.SphereGeometry(r, 12, 9);
    const circle = (px, py, r) => solids.push({ x: wx(px), z: wz(py), r });

    function house(px, py, wall, roof, w = 6, d = 5, h = 4, turn = 0) {
      h *= 1.3;
      const g = new THREE.Group(); g.position.set(wx(px), CITY.height(px, py), wz(py)); g.rotation.y = turn; scene.add(g);
      add(box(w, h, d), wall, 0, h / 2, 0, g);
      const shape = new THREE.Shape([new THREE.Vector2(-w / 2 - .5, 0), new THREE.Vector2(w / 2 + .5, 0), new THREE.Vector2(0, h * .7)]);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: d + .8, bevelEnabled: false });
      add(geo, roof, 0, h, -(d + .8) / 2, g);
      add(box(1.5, 3, .2), 0x6a3b2a, 0, 1.5, d / 2, g);
      for (const x of [-w / 3, w / 3]) add(box(1, 1, .2), 0xdff0ff, x, h * .65, d / 2, g);
      const quarter = Math.abs(Math.sin(turn)) > .7;
      solids.push({ x: g.position.x, z: g.position.z, hx: (quarter ? d : w) / 2, hz: (quarter ? w : d) / 2 });
    }
    // every road, the track and the highway as dots with the half-width nothing may grow in
    const taken = [];
    for (const road of roads) if (!road.city) {
      // the same smoothed curve the road is painted with
      const p = road.p, path = new THREE.Path();
      path.moveTo(...p[0]);
      for (let i = 1; i < p.length - 1; i++) path.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      path.lineTo(...p[p.length - 1]);
      for (const v of path.getSpacedPoints(Math.ceil(path.getLength() / 12) || 1)) taken.push([v.x, v.y, road.w / 2]);
    }
    for (const v of railCurve().getSpacedPoints(1200)) taken.push([v.x, v.z, 42]);
    for (const [x, y] of VIADUCT.line) taken.push([x, y, 60]);
    // by squares, so that only the ones nearby have to be looked at
    const SQUARE = 200, squares = new Map(), widest = Math.max(...taken.map(q => q[2])), square = (i, j) => i * 4096 + j;
    for (const q of taken) { const k = square(Math.floor(q[0] / SQUARE), Math.floor(q[1] / SQUARE)); if (squares.has(k)) squares.get(k).push(q); else squares.set(k, [q]); }
    const clear = (px, py, room) => {
      const r = widest + room, x1 = Math.floor((px + r) / SQUARE), y1 = Math.floor((py + r) / SQUARE);
      for (let i = Math.floor((px - r) / SQUARE); i <= x1; i++) for (let j = Math.floor((py - r) / SQUARE); j <= y1; j++) { const all = squares.get(square(i, j)); if (all) for (const [x, y, half] of all) if (Math.hypot(px - x, py - y) <= half + room) return false; }
      return true;
    };
    const open = (px, py, room) => !AIRPORTS.inside(px, py, room) && !WEST.inside(px, py, room) && clear(px, py, room) && !RIVER.near(px, py, room + 25);
    // where a plant of this size can grow: where it was meant to be, or the nearest clear ground
    function plot(px, py, room) {
      for (let d = 0; d <= 120; d += 10) {
        for (let a = 0; a < (d ? 16 : 1); a++) {
          const x = px + Math.cos(a * Math.PI / 8) * d, y = py + Math.sin(a * Math.PI / 8) * d;
          const hit = d && solids.some(s => Math.abs(wx(x) - s.x) < (s.r ?? s.hx) + 1.5 && Math.abs(wz(y) - s.z) < (s.r ?? s.hz) + 1.5);
          if (!hit && open(x, y, room)) return [x, y];
        }
      }
      return null;
    }
    function tree(px, py, r = 3.2, color = 0x3f7f6c) {
      const at = plot(px, py, r * 8);
      if (!at) return false;
      [px, py] = at;
      const base = CITY.height(px, py);
      add(cyl(.5, .7, 3), 0x7a4a36, wx(px), base + 1.5, wz(py));
      add(ball(r), color, wx(px), base + 2.6 + r * .8, wz(py));
      circle(px, py, .9);
    }
    function pine(px, py, s = 1) {
      const at = plot(px, py, s * 15);
      if (!at) return null;
      [px, py] = at;
      const base = CITY.height(px, py);
      add(cyl(.3 * s, .4 * s, 1.4 * s), 0x6a4a36, wx(px), base + .7 * s, wz(py));
      add(cone(1.8 * s, 4 * s), 0x2f6b5c, wx(px), base + 3 * s, wz(py));
      add(cone(1.3 * s, 3 * s), 0x377867, wx(px), base + 4.6 * s, wz(py));
      circle(px, py, .8 * s);
      return at;
    }
    function flag(px, py) {
      add(cyl(.15, .15, 7, 6), 0xdddddd, wx(px), 3.5, wz(py));
      add(box(3, 1.8, .15), 0xd8483c, wx(px) + 1.5, 6, wz(py));
      circle(px, py, .3);
    }
    function fence(a, b) {
      const x1 = wx(a[0]), z1 = wz(a[1]), x2 = wx(b[0]), z2 = wz(b[1]);
      const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 3));
      for (let i = 0; i <= n; i++) add(box(.4, 2, .4), 0x8a5b43, x1 + (x2 - x1) * i / n, 1, z1 + (z2 - z1) * i / n);
      for (const y of [.8, 1.6]) add(box(len, .25, .2), 0x8a5b43, (x1 + x2) / 2, y, (z1 + z2) / 2).rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      const m = Math.ceil(len / 1.2);
      for (let i = 0; i <= m; i++) solids.push({ x: x1 + (x2 - x1) * i / m, z: z1 + (z2 - z1) * i / m, r: .4 });
    }

    // lighthouse
    const lx = wx(375), lz = wz(300);
    add(cyl(8.5, 9, 2, 28), 0x6e93b8, lx, 1, lz);
    for (let i = 0; i < 5; i++) add(cyl(5.3 - (i + 1) * .35, 5.3 - i * .35, 3.6, 24), i % 2 ? 0xf2eee6 : 0xc9483d, lx, 3.8 + i * 3.6, lz);
    add(cyl(3.4, 3.4, 3, 12), 0xfff3b0, lx, 21.3, lz);
    add(new THREE.SphereGeometry(4.2, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xc9483d, lx, 22.8, lz);
    circle(375, 300, 9);

    // sailboat
    add(box(8, 1.2, 2.6), 0xa8462f, wx(690), .6, wz(65));
    add(cyl(.2, .2, 7, 6), 0x555555, wx(690), 4, wz(65));
    add(cone(2.6, 6, 3), 0xf6f3ea, wx(690) - 1.4, 4.6, wz(65)).scale.z = .15;
    circle(690, 65, 3.5);

    // farm
    house(1120, 100, 0xc4503f, 0xd9a066, 8, 7, 5);
    house(1265, 85, 0xb8483a, 0xe0b676, 9, 7, 5);
    tree(1345, 40, 4.5, 0x2f6b5c);
    fence([1195,240],[1345,150]); fence([1345,150],[1440,170]); fence([1440,170],[1300,305]); fence([1300,305],[1195,240]);
    fence([1080,280],[1150,245]); fence([1415,265],[1485,285]); fence([1355,335],[1435,365]);
    for (let y = 30; y <= 420; y += 55) pine(1018 - (y > 250 ? (y - 250) / 6 : 0), y, .85);

    // village around the apple tree
    const walls = [0x6e93c0, 0xc4503f, 0xf0ebe0, 0xa85a48, 0xd9a066];
    [[940,528],[1022,492],[1108,485],[1178,525],[1232,590],[1262,660],[885,652],[885,718],[885,784]]
      .forEach(([x, y], i) => house(x, y, walls[i % 5], walls[(i + 4) % 5], 5.4, 4.6, 3.6, i > 5 ? Math.PI / 2 : 0));
    tree(1060, 690, 4.6, 0x2f6b5c);

    // middle island
    house(1025, 1055, 0xf0ebe0, 0xd9a066, 5.4, 4.6, 3.6);
    house(1075, 1150, 0xf0ebe0, 0x6e93c0, 6, 5, 3.6);
    tree(1050, 970, 3, 0x5a9a80); tree(1262, 1250);
    house(1375, 890, 0xf0ebe0, 0xd9b977, 9, 5, 3.4);
    flag(1488, 835);

    // school
    for (const [px, py, turn] of [[100,775,.45],[295,755,-.25]]) {
      const g = new THREE.Group(); g.position.set(wx(px), 0, wz(py)); g.rotation.y = turn; scene.add(g);
      add(box(15, 9, 7), 0xeef0f4, 0, 4.5, 0, g);
      add(box(15.6, .8, 7.6), 0x6e93c0, 0, 9.4, 0, g);
      add(box(2.4, 9, 7.2), 0x6e93c0, -6.4, 4.5, 0, g);
      for (let x = -3.5; x <= 5.5; x += 2.2) for (const y of [3, 6.5]) add(box(1.2, 1.5, .2), 0x4a6f9a, x, y, 3.5, g);
      for (const x of [-4.5, 0, 4.5]) solids.push({ x: wx(px) + x * Math.cos(turn), z: wz(py) - x * Math.sin(turn), r: 3.8 });
    }
    flag(350, 905); flag(412, 862); flag(472, 815);
    pine(207, 870, 1.1);

    // circus
    const cx = wx(505), cz = wz(1230);
    for (let i = 0; i < 16; i++) {
      const c = i % 2 ? 0xf4efe6 : 0xcc4a40, a = i * Math.PI / 8, da = Math.PI / 8;
      add(new THREE.CylinderGeometry(12.5, 12.5, 5, 3, 1, true, a, da), c, cx, 2.5, cz);
      add(new THREE.ConeGeometry(13.5, 9, 3, 1, true, a, da), c, cx, 9.5, cz);
    }
    add(box(4, 3.6, .6), 0x333a55, cx + Math.sin(-1.35) * 12.4, 1.8, cz + Math.cos(-1.35) * 12.4).rotation.y = -1.35;   // the way in, from the loop road
    add(cyl(.2, .2, 4, 6), 0x555555, cx, 15.5, cz); add(box(2.6, 1.4, .1), 0xcc4a40, cx + 1.3, 16.6, cz);
    circle(505, 1230, 12.8);
    add(box(7, 4, 5), 0xeeeeee, wx(312), 2.4, wz(1368));
    for (const dx of [-2, 2]) add(cyl(.9, .9, 5.4), 0x333333, wx(312) + dx, .9, wz(1368)).rotation.x = Math.PI / 2;
    solids.push({ x: wx(312), z: wz(1368), hx: 3.5, hz: 2.7 });
    for (const [x, y] of [[405,1440],[465,1435],[550,1405]]) flag(x, y);
    pine(580, 1025); pine(628, 1005, 1.2); pine(668, 1052, .9);

    // tulips
    for (const [x, y] of [[40,1610],[130,1625],[200,1600],[230,1665],[110,1710],[365,1800],[50,1540],[1765,1735],[1895,1770],[1940,1865],[1710,1860],[1700,465],[1740,440],[1860,450],[1910,440],[1885,490],[1760,505],[1890,545],[940,880],[975,910]]) for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + x, r = 4 + i * 4, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r, base = CITY.height(px, py);
      if (!open(px, py, 8)) continue;
      const h = 1 + (i * 7 + x) % 5 * .08;
      add(cyl(.05, .06, h, 5), 0x3f7a50, wx(px), base + h / 2, wz(py));
      add(new THREE.SphereGeometry(.26, 7, 5), [0xd8584a, 0xe8703c, 0xf2b84a][(x + i) % 3], wx(px), base + h + .12, wz(py)).scale.y = 1.35;
      for (const s of [-1, 1]) add(cone(.09, .7, 4), 0x4f8f58, wx(px) + s * .16, base + .34, wz(py)).rotation.z = -s * .35;
    }

    FOOTBALL.build({ add, box, cyl, ball, solids, circle });

    // trees by the car park and in the park
    for (const [x, y] of [[1305,1478],[1395,1452],[1482,1500]]) tree(x, y, 4.3, 0x2f6b5c);
    [[1580,990],[1662,1055],[1505,1075],[1830,1125],[1592,1190],[1698,1158],[1925,1185],[1792,1305]]
      .forEach(([x, y], i) => tree(x, y, 3.6, i % 3 === 0 ? 0x5a9a80 : 0x3f7f6c));
    for (const [x, y] of [[50,1700],[95,1850],[165,1785],[290,1735]]) tree(x, y, 4.2, 0x7fb8a4);

    // pines along the railway and on the eastern hill
    for (const [x, y] of [[1438,598],[1448,532],[1463,465],[1482,398],[1502,333],[1530,280],[1568,225]]) pine(x, y, .85);
    pine(1795, 390, 1.5); pine(1915, 360, 1.6); pine(1815, 500, 1.3); pine(1945, 500, 1.1);
    house(1835, 790, 0xf0ebe0, 0x77758a, 16, 9, 6, -.2);

    // tunnel hill
    const hill = add(new THREE.SphereGeometry(13, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), 0x8f9a8c, wx(1870), 0, wz(30));
    hill.scale.y = .8;
    circle(1870, 30, 12.8);
    const mouth = add(new THREE.CircleGeometry(5.5, 20, 0, Math.PI), 0x23232e, wx(1777), 0, wz(123));
    mouth.material = new THREE.MeshBasicMaterial({ color: 0x23232e, side: THREE.DoubleSide });
    mouth.rotation.y = -Math.PI / 4; mouth.scale.y = 1.15;
    add(new THREE.TorusGeometry(5.8, .9, 8, 20, Math.PI), 0x66636f, wx(1777), 0, wz(123)).rotation.y = -Math.PI / 4;
    circle(1777, 123, 4);
    // a pine on top, as a bare dome reads as a ball from above
    add(cyl(.3, .4, 1.4), 0x6a4a36, wx(1850), 10.7, wz(20)); add(cone(1.8, 4), 0x2f6b5c, wx(1850), 13, wz(20)); add(cone(1.3, 3), 0x377867, wx(1850), 14.6, wz(20));

    // the far side of the tunnel
    add(new THREE.TorusGeometry(5.8, .9, 8, 20, Math.PI), 0x66636f, wx(1762), 0, wz(-42)).rotation.y = 1;

    const kit = {
      add, box, cyl, cone, ball, circle, house, tree, pine, solids, wx, wz, scene: world,
      glowMat: m => { m.userData.live = true; extraGlow.push(m); return m; },
      animate: f => animations.push(f),
    };
    CITY.build(kit);
    BASEBALL.build(kit);
    MOUNTAIN.build(kit); STARS.build(kit);
    VOLCANO.build(kit);
    COUNTRY.build(kit);
    WEST.build(kit);
    RIVER.build(kit);
    // materials that light up after dark: windows and the lighthouse lantern
    const glow = [0xdff0ff, 0x4a6f9a, 0xfff3b0].map(mat).concat(extraGlow); for (const m of glow) m.userData.live = true;
    merge(scene, world);
    return { solids, animations, glow };
  }

  return { W, H, wx, wz, paint, mask, build, railCurve, roads, merge };
})();
