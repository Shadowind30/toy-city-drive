// The districts around the original rug: coasts, downtown, hills, and the south side.
// Positions are in the same "rug pixels" as map.js (10 px = 1 world unit).
const CITY = (() => {
  const bounds = { x0: -900, y0: -900, x1: 2900, y1: 2700 };

  // flat-topped hills: centre, foot radius, top radius, height (world units)
  const hills = [
    { x: 2580, y: 620, r: 340, top: 70, h: 11 },
    { x: 2620, y: 1900, r: 260, top: 40, h: 7 },
  ];
  function wild(px, py) {
    let h = 0;
    for (const q of hills) {
      const t = Math.max(0, Math.min(1, (q.r - Math.hypot(px - q.x, py - q.y)) / (q.r - q.top)));
      h = Math.max(h, q.h * t * t * (3 - 2 * t));
    }
    return h;
  }
  // Roads are cut into the hills: level from one side to the other, with a bank above and below. Nobody drives on a slant.
  // Near a bridge (see river.js) they climb on banks of earth in the same way, as far as the river, which stays where it is.
  const SQ = 80, VERGE = 16, BANK = 75, SHORE = 20, cuts = new Map(), wets = new Map();   // squares with the dots [x, y, half its width, height] of the roads near them, and with those of the river
  const note = (map, dot, reach) => { for (let a = Math.floor((dot[0] - reach) / SQ); a <= (dot[0] + reach) / SQ; a++) for (let b = Math.floor((dot[1] - reach) / SQ); b <= (dot[1] + reach) / SQ; b++) { const key = a * 1e4 + b; map.has(key) ? map.get(key).push(dot) : map.set(key, [dot]); } };
  function level(roads) {
    cuts.clear(); wets.clear(); for (const d of RIVER.samples()) note(wets, d, d[2] + SHORE);
    const high = [...hills, ...RIVER.bridges().map(b => ({ x: b.x, y: b.y, r: b.room + RIVER.CLIMB + 50 }))];
    for (const r of roads) {
      if (!high.some(q => r.p.some(([x, y], i) => i && segment(q, r.p[i - 1], r.p[i]) < q.r + 150))) continue;
      const path = new THREE.Path(), p = r.p; path.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) path.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); path.lineTo(...p[p.length - 1]);
      const dots = path.getSpacedPoints(Math.ceil(path.getLength() / 14)), own = dots.map(d => wild(d.x, d.y) + (r.city ? 0 : RIVER.rise(d.x, d.y))), reach = r.w / 2 + VERGE + BANK;
      dots.forEach((d, i) => {
        if (!high.some(q => Math.hypot(d.x - q.x, d.y - q.y) < q.r + 150) && !own[i]) return;
        let sum = 0, n = 0; for (let k = Math.max(0, i - 4); k <= Math.min(dots.length - 1, i + 4); k++) { sum += own[k]; n++; }   // small bumps along the way go too
        note(cuts, [d.x, d.y, r.w / 2, sum / n], reach);
      });
    }
  }
  function segment(q, [ax, ay], [bx, by]) { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((q.x - ax) * dx + (q.y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - q.x, ay + dy * t - q.y); }
  function height(px, py) {
    const key = Math.floor(px / SQ) * 1e4 + Math.floor(py / SQ), h = graded(px, py, key), wet = h > 0 && wets.get(key); if (!wet) return h;
    let gap = SHORE; for (const d of wet) gap = Math.min(gap, Math.hypot(px - d[0], py - d[1]) - d[2]);
    const t = Math.max(0, gap - 2) / (SHORE - 2); return h * t * t * (3 - 2 * t);
  }
  function graded(px, py, key) {
    const h = wild(px, py), near = cuts.get(key); if (!near) return h;
    let sum = 0, all = 0, most = 0;
    for (const [x, y, half, z] of near) {
      const d = Math.hypot(px - x, py - y), t = 1 - Math.max(0, Math.min(1, (d - half - VERGE) / BANK)); if (!t) continue;
      const w = 1 / (d * d / (half * half) + .15) ** 3; sum += z * w; all += w; if (t > most) most = t;
    }
    if (!all) return h; const k = most * most * (3 - 2 * most); return h + (sum / all - h) * k;
  }

  const roads = [
    // downtown: two avenues and the streets between them
    { kind: 'avenue', w: 170, p: [[-60,-380],[200,-404],[600,-410],[1400,-410],[2100,-410],[2250,-360]] },
    { w: 90, p: [[250,-700],[900,-700],[1600,-700],[2000,-700]] },
    ...[250, 650, 1100, 1550, 2000].map(x => ({ w: 80, p: [[x,-700],[x,-550],[x,-400]] })),
    { w: 100, p: [[900,-60],[900,-220],[900,-400]] },
    // the old coast road
    { kind: 'avenue', w: 170, p: [[-60,-380],[-70,0],[-60,400],[-60,850],[-60,1250],[-60,1650],[-40,1900],[80,1990]] },
    // east road
    { kind: 'avenue', w: 170, p: [[2250,-360],[2330,-100],[2310,250],[2280,575],[2290,900],[2325,1250],[2330,1600],[2300,1880],[2150,1990],[2000,1995]] },
    { w: 100, p: [[2000,575],[2130,575],[2260,575]] },
    { w: 100, p: [[2000,1575],[2150,1600],[2310,1600]] },
    // up to the lookout
    { w: 85, p: [[2270,900],[2500,940],[2720,840],[2780,620],[2700,450],[2560,440],[2480,540],[2540,620]] },
    { w: 80, p: [[2310,1600],[2450,1700],[2540,1840],[2620,1900]] },
    // south avenue and its turnings
    { kind: 'avenue', w: 170, p: [[80,1990],[500,1995],[1100,1990],[1600,2000],[2000,1995]] },
    { w: 85, p: [[1180,1600],[1120,1800],[1100,1990]] },
    { w: 80, p: [[500,1995],[490,2200],[500,2330]] },
    { w: 80, p: [[1500,1995],[1510,2200],[1500,2330]] },
    { w: 80, p: [[200,2330],[700,2320],[1200,2330],[1900,2325]] },
  ];

  const piers = [[-3420,560,300,70],[-3360,863,370,75],[-3400,1200,300,70]];

  // the sea is everything outside the coastline that ferry.js draws
  function seaPath(ctx) {
    const b = CITY.bounds;
    ctx.beginPath();
    ctx.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    for (const shore of [CITY.coast, ...CITY.islands]) { shore.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); }
  }

  function poly(ctx, p, color) {
    ctx.beginPath(); p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }

  function paintGround(ctx) {
    // beach first, so the sea covers its outer half
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    paintSea(ctx);
    ctx.fillStyle = '#c3c2cc'; ctx.fillRect(130, -900, 2030, 670);   // downtown pavement
    ctx.fillStyle = '#d8c39a'; ctx.fillRect(1640, 2380, 330, 120);   // construction site
    ctx.fillStyle = '#c4dba8'; ctx.fillRect(130, 2370, 300, 130);    // sheep field
    for (const q of hills) {
      if (q.tint) continue;
      for (const [k, c] of [[1, '#9dbd8c'], [.7, '#b2cf9c'], [.4, '#c6dcae']]) {
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r * k, 0, 7); ctx.fillStyle = c; ctx.fill();
      }
    }
  }
  // the strip of sand along the coast; the mask uses the same shape, so sand is always land
  function paintBeach(ctx, color) {
    ctx.beginPath(); for (const shore of [CITY.coast, ...CITY.islands]) { shore.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); }
    ctx.strokeStyle = color; ctx.lineWidth = 90; ctx.stroke();
  }
  const paintSea = ctx => { seaPath(ctx); ctx.fillStyle = '#a9cbe0'; ctx.fill('evenodd'); paintBeach(ctx, '#e9d9a6'); };
  const paintPiers = ctx => { for (const [x, y, w, h] of piers) { ctx.fillStyle = '#a5805c'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#86654a'; for (let i = x + 12; i < x + w; i += 28) ctx.fillRect(i, y, 6, h); } };

  // ---------- 3D ----------
  function build(k) {
    const { add, box, cyl, cone, ball, circle, wx, wz, house, tree, pine, scene, glowMat } = k;
    const solid = (px, py, w, d) => k.solids.push({ x: wx(px), z: wz(py), hx: w / 2, hz: d / 2 });

    // ----- downtown -----
    const facade = color => {
      const paintOn = (bg, win) => {
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 64, 64); g.fillStyle = win;
        for (let y = 6; y < 64; y += 16) for (let x = 6; x < 64; x += 15) g.fillRect(x, y, 9, 9);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
      };
      return glowMat(new THREE.MeshLambertMaterial({ map: paintOn(color, '#d8ecfa'), emissiveMap: paintOn('#000', '#fff') }));
    };
    const faces = ['#7d8fb0', '#b98a70', '#8aa79a', '#c9b48a', '#9a86a8'].map(facade);
    function tower(px, py, w, d, h, style) {
      const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
      // keep windows the same size on every building
      for (let i = 0; i < uv.count; i++) {
        const face = Math.floor(i / 4);
        uv.setXY(i, uv.getX(i) * (face < 2 ? d : w) / 8, uv.getY(i) * h / 8);
      }
      faces[style].map.wrapS = faces[style].map.wrapT = faces[style].emissiveMap.wrapS = faces[style].emissiveMap.wrapT = THREE.RepeatWrapping;
      add(geo, faces[style], wx(px), h / 2, wz(py));
      add(box(w * .6, .8, d * .6), 0x66687a, wx(px), h + .4, wz(py));
      solid(px, py, w, d);
    }
    let n = 0;
    for (const [x0, x1] of [[300,600],[700,850],[950,1050],[1150,1500],[1600,1950]]) {
      for (const py of [-576, -826]) {
        for (let px = x0 + 55; px <= x1 - 40; px += 135) {
          n++;
          tower(px, py, 9 + n % 3, 9 + (n * 7) % 4, 12 + (n * 13) % 22 + (py < -600 ? 8 : 0), n % faces.length);
        }
      }
    }
    for (const px of [2100, 2190]) tower(px, -826, 8, 9, 18, px % 5);

    // emergency services, marked by symbols so they read in any language: doors on the avenue, their backs to the railway
    function station(px, py, wall, mark) {
      add(box(14, 7, 7), wall, wx(px), 3.5, wz(py));
      add(box(14.6, .7, 7.6), 0xf2f0ea, wx(px), 7.3, wz(py));
      for (const dx of [-4, 4]) add(box(3.6, 3.8, .3), 0x3a3f55, wx(px) + dx, 1.9, wz(py) - 3.5);
      for (const dx of [-4.5, 0, 4.5]) add(box(2, 1.4, .2), 0x9fc4dc, wx(px) + dx, 4.4, wz(py) + 3.5);
      mark(wx(px), 5.3, wz(py) - 3.6);
      solid(px, py, 14, 7);
    }
    station(330, -265, 0xf4f4f4, (x, y, z) => { add(box(2.8, .9, .3), 0xd8362c, x, y, z); add(box(.9, 2.8, .3), 0xd8362c, x, y, z); });
    station(560, -265, 0x3a62b0, (x, y, z) => { add(cyl(1.4, 1.4, .3), 0xf2c94c, x, y, z).rotation.x = Math.PI / 2; });
    station(1280, -265, 0xc23b30, (x, y, z) => { add(cone(1.3, 2.8, 8), 0xffb020, x, y, z - .2); });

    // fountain plaza
    add(cyl(4.6, 5, 1.2, 28), 0xdadce4, wx(2118), .6, wz(-560));
    add(cyl(4, 4, .3, 28), 0x6fb7e0, wx(2118), 1.3, wz(-560));
    add(cyl(.8, 1.2, 4), 0xdadce4, wx(2118), 2.6, wz(-560));
    add(ball(1.4), 0x9fd4f0, wx(2118), 5, wz(-560));
    circle(2118, -560, 5);
    for (const px of [1420, 1540, 2020, 2120]) tree(px, -285, 3);

    // ----- harbour -----
    function boat(px, py, hull, big) {
      const s = big ? 1.8 : 1;
      add(box(9 * s, 1.8 * s, 3.4 * s), hull, wx(px), .9 * s, wz(py));
      add(box(3.5 * s, 2 * s, 2.6 * s), 0xf4f2ea, wx(px) - s, 2.8 * s, wz(py));
      add(cyl(.7 * s, .7 * s, 2 * s), 0xd8483c, wx(px) - s, 4.6 * s, wz(py));
    }
    boat(-3600, 1150, 0x2f4a80, true); boat(-3500, 1650, 0xa8462f); boat(-3550, 400, 0x2f4a80); boat(-3400, 2150, 0xa8462f);
    boat(700, 2655, 0x2f4a80); boat(560, 2960, 0xa8462f);
    const crate = [0xd8483c, 0x3a7ac0, 0xe0a030, 0x4a9a68];
    [[1010,0],[1045,1],[1010,2],[1330,3],[1365,0],[1660,1],[1695,2]].forEach(([py, c], i) => {
      add(box(7, 3.2, 3), crate[c], wx(-3040), 1.6 + (i === 2 ? 3.2 : 0), wz(i === 2 ? 1010 : py));
      if (i !== 2) solid(-3040, py, 7, 3);
    });

    // ----- south side -----
    house(60, 2270, 0xb8483a, 0x6a4a3a, 11, 8, 6);
    add(cyl(2.6, 2.6, 11), 0xc9ced6, wx(-50), 5.5, wz(2275)); add(cone(2.8, 3), 0xb8483a, wx(-50), 12.5, wz(2275)); circle(-50, 2275, 2.6);
    for (const [x, y] of [[170,2410],[260,2460],[330,2400],[390,2450],[200,2480]]) {
      add(ball(1.3), 0xf6f3ea, wx(x), 1.5, wz(y)); add(ball(.65), 0x2c2a2a, wx(x) + 1.3, 2, wz(y));
      circle(x, y, 1.2);
    }
    // construction site
    add(box(1.4, 24, 1.4), 0xf2b020, wx(1900), 12, wz(2420)); add(box(22, 1.1, 1.1), 0xf2b020, wx(1900) - 7, 24, wz(2420));
    add(box(.15, 9, .15), 0x333333, wx(1760), 19.5, wz(2420)); add(box(2, 1.5, 2), 0x8a8f99, wx(1760), 14.5, wz(2420));
    circle(1900, 2420, 1.2);
    for (const [dx, dz] of [[-5,-4],[5,-4],[-5,4],[5,4]]) add(box(.6, 9, .6), 0xc08a50, wx(1700) + dx, 4.5, wz(2430) + dz);
    for (const y of [4, 8.6]) add(box(11, .6, 9), 0xc08a50, wx(1700), y, wz(2430));
    solid(1700, 2430, 11, 9);
    // carousel
    add(cyl(7, 7, .8, 24), 0xe0a0b8, wx(720), .4, wz(2440)); add(cyl(.6, .6, 7), 0xf2f0ea, wx(720), 4, wz(2440));
    add(cone(8, 4, 16), 0xd8483c, wx(720), 9, wz(2440));
    for (let i = 0; i < 6; i++) {
      const x = wx(720) + Math.cos(i * 1.05) * 5.2, z = wz(2440) + Math.sin(i * 1.05) * 5.2;
      add(cyl(.15, .15, 6), 0xf2c94c, x, 4, z); add(box(1.8, 1.2, .9), [0xf2f4f6, 0x6e93c0, 0x4a9a68][i % 3], x, 2.6, z);
    }
    circle(720, 2440, 7);
    // big wheel, which turns
    const wheel = new THREE.Group(), hub = new THREE.Group();
    wheel.position.set(wx(1100), 16, wz(2450)); scene.add(wheel);
    const paintMat = c => new THREE.MeshLambertMaterial({ color: c });
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(13, .45, 8, 40), paintMat(0xd8362c)));
    const seats = [];
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, spoke = new THREE.Mesh(box(26, .3, .3), paintMat(0xf2f0ea));
      spoke.rotation.z = a; if (i < 4) wheel.add(spoke);
      const seat = new THREE.Mesh(box(2.6, 2, 2), paintMat([0xf2c94c, 0x3a7ac0, 0x4a9a68, 0x9a5ac0][i % 4])); seat.userData.moves = true;   // hangs upright
      seat.position.set(Math.cos(a) * 13, Math.sin(a) * 13, 0); wheel.add(seat); seats.push(seat);
    }
    for (const side of [-1, 1]) add(box(.8, 18, .8), 0x8a8f99, wx(1100) + side * 4, 8, wz(2450) + 1.6).rotation.z = side * .25;
    solid(1100, 2450, 12, 4);
    k.animate(dt => { wheel.rotation.z += dt * .25; for (const s of seats) s.rotation.z = -wheel.rotation.z; });

    // ----- houses, the lookout and trees -----
    const walls = [0x6e93c0, 0xc4503f, 0xf0ebe0, 0xa85a48, 0xd9a066];
    [[200,-80],[420,-60],[640,-70],[1120,-80],[1330,-70],[2110,150],[2130,800],[2120,1020],[700,2230],[900,2240],[1280,2240]]
      .forEach(([x, y], i) => house(x, y, walls[i % 5], walls[(i + 2) % 5], 6.5, 5.5, 4));
    // lookout tower on the big hill
    const top = height(2600, 660);
    add(cyl(2.2, 2.8, 12), 0xf0ebe0, wx(2610), top + 6, wz(690)); add(cone(3.6, 4), 0x9a4a40, wx(2610), top + 14, wz(690));
    add(box(1.4, 2, .3), 0x3a3f55, wx(2610), top + 8, wz(690) - 2.4);
    circle(2610, 690, 2.8);
    for (const [x, y] of [[2450,720],[2650,780],[2420,330],[2700,300],[2850,500],[2400,1080],[2520,1180],[2750,1100],[2850,900],
      [2500,1500],[2700,1550],[2450,2150],[2650,2200],[2800,1750],[2450,-150],[2600,-300],[2750,-100],[2550,-600],[2750,-500],[2600,80]]) pine(x, y, 1.3);
    for (const [x, y] of [[2500,-750],[2700,-750],[2450,2350],[2700,2380],[2150,2250],[900,2420],[1350,2430],[60,-700],[-200,-550],[-220,2150],[1960,-100]]) tree(x, y, 3.8, 0x5a9a80);
  }

  return { islands: [], paintBeach, paintSea, bounds, hills, height, level, roads, piers, seaPath, paintGround, paintPiers, build };
})();
