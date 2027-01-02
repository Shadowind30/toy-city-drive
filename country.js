// The countryside beyond the city: green farmland to the east, desert to the south east, snow to the north.
// Positions are in the same "rug pixels" as map.js. It adds its roads and hills to CITY's.
const COUNTRY = (() => {
  CITY.bounds = { x0: -900, y0: -2900, x1: 4900, y1: 2700 };

  // ---------- biomes ----------
  const clamp = v => Math.max(0, Math.min(1, v)), ease = v => { const t = clamp(v); return t * t * (3 - 2 * t); };
  // smooth noise from a fixed hash, so the patches are the same every time
  const hash = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); };
  function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j);
    const a = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u, b = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u;
    return a + (b - a) * v;
  }
  // 0..1 of how snowy and how dry a spot is; in between the two ends the ground breaks into patches
  function biome(x, y) {
    const n = noise(x / 230, y / 230) * .65 + noise(x / 80, y / 80) * .35 - .5;
    const patchy = w => clamp(w + n * 2.2 * w * (1 - w));
    return {
      snow: patchy(ease((-850 - y) / 950)),
      desert: patchy(ease((x - 2550) / 850) * ease((y - 450) / 1150)),
    };
  }
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // two steps with a colour of its own in the middle: tundra before snow, savanna before desert
  const through = (from, middle, to, t) => t < .5 ? mix(from, middle, t * 2) : mix(middle, to, t * 2 - 1);
  const CITY_GREEN = rgb('#a9c99a'), GREEN = rgb('#9cc686'), SAVANNA = rgb('#cbc47c'), DESERT = rgb('#e6c98a'),
    TUNDRA = rgb('#bcc8ad'), SNOW = rgb('#eef3fa'), ASH = rgb('#7d7472');
  function colour(x, y) {
    const b = biome(x, y);
    let c = mix(CITY_GREEN, GREEN, Math.max(ease((x - 2300) / 700), ease((-600 - y) / 600)));
    c = through(c, SAVANNA, DESERT, b.desert);
    if (y > 2900) c = mix(c, ASH, VOLCANO.ash(x, y));
    return through(c, TUNDRA, SNOW, b.snow);
  }

  const lakes = [
    { x: 4450, y: 450, rx: 270, ry: 190 },   // green
    { x: 3950, y: 1960, rx: 0, ry: 0 },
    { x: 4700, y: 1350, rx: 120, ry: 90 },   // oasis
  ].filter(l => l.rx);
  const ice = { x: 1250, y: -2080, rx: 380, ry: 220 };

  const roads = [
    // north, into the snow
    { kind: 'highway', w: 210, p: [[2250,-360],[2340,-650],[2350,-900],[2200,-1350],[1600,-1680],[900,-1620],[650,-1650],[180,-1900],[230,-2400],[700,-2550],[1700,-2480],[2000,-2200],[2800,-1750],[3400,-1900],[3800,-1650],[3850,-1200],[3900,-600],[3900,0],[3900,300]] },
    { w: 90, p: [[650,-700],[650,-900],[650,-1300],[650,-1650]] },
    // green countryside
    { kind: 'highway', w: 210, p: [[2310,250],[2600,190],[2950,190],[3400,80],[3900,100]] },
    { kind: 'highway', w: 210, p: [[3900,300],[3820,800],[3650,1150],[3600,1500]] },
    { w: 80, p: [[3900,0],[4300,-60],[4600,-200],[4800,-500]] },
    // the desert loop
    { kind: 'highway', w: 210, p: [[2310,1600],[2600,1500],[2950,1450],[3600,1500],[4250,1650],[4550,2000],[4400,2450],[3800,2500],[3350,2250],[3200,1850],[2950,1450]] },
  ];
  CITY.roads.push(...roads);

  const hills = [
    { x: 150, y: -2180, r: 0, top: 0, h: 0 },
    { x: 1150, y: -1250, r: 380, top: 60, h: 10 },
    { x: 2750, y: -2350, r: 420, top: 50, h: 16 },
    { x: 4500, y: -1300, r: 380, top: 30, h: 14 },
    { x: 3250, y: -350, r: 360, top: 90, h: 7 },
    { x: 4450, y: -480, r: 340, top: 120, h: 8 },
    { x: 3920, y: 1960, r: 270, top: 150, h: 13, tint: '#c98a58' },  // mesa
    { x: 3000, y: 2150, r: 180, top: 80, h: 9, tint: '#c98a58' },
  ].filter(q => q.r);
  for (const q of hills) q.tint ||= '#' + colour(q.x, q.y).map(v => Math.round(v * .93).toString(16).padStart(2, '0')).join('');
  CITY.hills.push(...hills);

  const oval = (ctx, l, grow, color) => { ctx.beginPath(); ctx.ellipse(l.x, l.y, l.rx + grow, l.ry + grow, 0, 0, 7); ctx.fillStyle = color; ctx.fill(); };

  let soil;
  function blend(bb) {
    // the blended ground is worked out coarsely and stretched smooth
    const step = 20, soil = document.createElement('canvas');
    soil.width = (bb.x1 - bb.x0) / step; soil.height = (bb.y1 - bb.y0) / step;
    const g = soil.getContext('2d'), img = g.createImageData(soil.width, soil.height);
    for (let j = 0; j < soil.height; j++) for (let i = 0; i < soil.width; i++) {
      const c = colour(bb.x0 + (i + .5) * step, bb.y0 + (j + .5) * step);
      img.data.set([c[0], c[1], c[2], 255], (j * soil.width + i) * 4);
    }
    g.putImageData(img, 0, 0);
    return soil;
  }
  function paint(ctx) {
    const bb = CITY.bounds;
    soil ||= blend(bb);
    ctx.drawImage(soil, bb.x0, bb.y0, bb.x1 - bb.x0, bb.y1 - bb.y0);
    // patchwork fields
    fields.forEach(([c, x, y]) => { ctx.fillStyle = c; ctx.fillRect(x, y, 300, 220); ctx.fillStyle = '#00000018'; for (let i = 20; i < 220; i += 40) ctx.fillRect(x, y + i, 300, 10); });
    for (const q of hills) for (const [k, a] of [[1, '66'], [.7, 'aa'], [.45, 'ff']]) { ctx.beginPath(); ctx.arc(q.x, q.y, q.r * k, 0, 7); ctx.fillStyle = q.tint + a; ctx.fill(); }
    for (const l of lakes) { oval(ctx, l, 40, '#e9d9a6'); } paintLakes(ctx);
    oval(ctx, ice, 20, '#d5e6f5'); oval(ctx, ice, 0, '#bfe0f4');
  }
  const fields = [['#c9c46a',3050,450],['#8db45e',3400,500],['#d8b45c',3050,720],['#7fae66',4150,800],['#c9c46a',4480,780],['#8db45e',3000,-750],['#d8b45c',4150,-800]];   // each 300 by 220
  const paintLakes = ctx => { for (const l of lakes) oval(ctx, l, 0, '#8ec1e0'); };
  const paintWater = ctx => { for (const l of lakes) oval(ctx, l, 0, '#00ff80'); };

  // ---------- 3D ----------
  function build(k) {
    const { add, box, cyl, cone, ball, circle, wx, wz, house, tree, pine, solids, scene } = k;
    const H = CITY.height;

    // nothing may stand on a road or in a lake
    const samples = [];
    for (const r of CITY.roads) {
      for (let i = 0; i < r.p.length - 1; i++) {
        const [ax, ay] = r.p[i], [bx, by] = r.p[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 30);
        for (let j = 0; j <= n; j++) samples.push([ax + (bx - ax) * j / n, ay + (by - ay) * j / n, r.w / 2]);
      }
    }
    const CELL = 300, near = new Map();
    for (const q of samples) { const key = Math.floor(q[0] / CELL) + ',' + Math.floor(q[1] / CELL); (near.get(key) || near.set(key, []).get(key)).push(q); }
    const offRoad = (x, y, room) => {
      const reach = Math.ceil((room + 160) / CELL), i = Math.floor(x / CELL), j = Math.floor(y / CELL);
      for (let a = i - reach; a <= i + reach; a++) for (let b = j - reach; b <= j + reach; b++)
        for (const [sx, sy, half] of near.get(a + ',' + b) || []) if (Math.hypot(x - sx, y - sy) <= half + room) return false;
      return true;
    };
    const clear = (x, y, room) => !MOTO.inside(x, y, room + 30) && !AIRPORTS.inside(x, y, 30) && !WEST.inside(x, y, 30) && !RIVER.near(x, y, room + 25) && offRoad(x, y, room)
      && lakes.every(l => Math.hypot((x - l.x) / (l.rx + room), (y - l.y) / (l.ry + room)) > 1);
    let seed = 41;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    function scatter(count, x0, y0, x1, y1, room, place) {
      for (let i = 0, tries = 0; i < count && tries < count * 20; tries++) {
        const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0);
        if (clear(x, y, room)) { place(x, y, i); i++; }
      }
    }
    const on = (px, py) => H(px, py);

    // ----- plants and rocks, following the biomes -----
    const capped = (x, y, s, cap) => { // a pine carrying this much snow
      const at = pine(x, y, s);
      if (!at) return;
      [x, y] = at;
      add(cone(1.05 * s * cap, 1.7 * s * cap), 0xf4f7fc, wx(x), H(x, y) + (6.2 - .8 * cap) * s, wz(y));
    };
    const rock = (x, y, r, color) => { add(ball(r), color, wx(x), H(x, y) + r * .3, wz(y)); circle(x, y, r); };
    const cactus = (x, y) => {
      const g = H(x, y), h = 3.5 + rnd() * 3;
      add(cyl(.6, .7, h), 0x4f8a4a, wx(x), g + h / 2, wz(y));
      for (const s of [-1, 1]) { add(box(1.4, .6, .6), 0x4f8a4a, wx(x) + s, g + h * (s > 0 ? .6 : .45), wz(y)); add(cyl(.35, .35, 1.8), 0x4f8a4a, wx(x) + s * 1.6, g + h * (s > 0 ? .6 : .45) + .8, wz(y)); }
      circle(x, y, 1);
    };
    const bush = (x, y, color) => { add(ball(.9 + rnd() * .7), color, wx(x), H(x, y) + .5, wz(y)); circle(x, y, 1); };
    const acacia = (x, y) => {
      const g = H(x, y);
      add(cyl(.35, .55, 4.4), 0x7a5a36, wx(x), g + 2.2, wz(y));
      add(cyl(3.6, 2.6, 1.1, 10), 0x8a9a48, wx(x), g + 4.9, wz(y));
      circle(x, y, .8);
    };
    const open = (x, y) => Math.hypot((x - ice.x) / (ice.rx + 60), (y - ice.y) / (ice.ry + 60)) > 1;
    function plant(x, y) {
      const { snow, desert } = biome(x, y), pick = rnd();
      if (!open(x, y)) return;
      // nothing wild among the crops; the draw it would have taken still counts, or everything after it would stand elsewhere
      if (fields.some(([, a, b]) => x > a - 25 && x < a + 325 && y > b - 25 && y < b + 245)) { if (!(desert > .7 ? pick >= .65 : desert > .25 && pick < .3)) rnd(); return; }
      if (desert > .7) { if (pick < .45) cactus(x, y); else if (pick < .65) rock(x, y, 1 + rnd() * 2, 0xb08060); }
      else if (desert > .25) {
        if (pick < .3) acacia(x, y); else if (pick < .7) bush(x, y, 0x9a9a50); else if (pick < .8) cactus(x, y); else rock(x, y, .8 + rnd(), 0xa89070);
      } else if (snow > .75) capped(x, y, 1 + rnd() * .7, 1);
      else if (snow > .2) {
        if (pick < snow) capped(x, y, 1 + rnd() * .6, .35 + snow * .6); else if (pick < .85) pine(x, y, .9 + rnd() * .6); else rock(x, y, .8 + rnd(), 0x9a9ea4);
      } else if (pick < .65) tree(x, y, 2.6 + rnd() * 2, pick < .3 ? 0x3f7f4c : 0x5a9a50);
      else pine(x, y, 1 + rnd() * .6);
    }
    scatter(110, 2950, -850, 4850, 850, 70, plant);      // east
    scatter(120, 2950, 850, 4850, 2580, 70, plant);      // south east
    scatter(200, -300, -2850, 4850, -880, 70, plant);    scatter(60, 4900, -2900, 5700, 2700, 70, plant);    // towards the mountain
    // north
    scatter(60, 1600, -4350, 4550, -3200, 70, plant);    // the northern cape
    scatter(70, 5250, -4800, 8450, -2950, 70, plant);    // round the motocross course
    scatter(30, 1300, 2700, 3550, 4150, 70, plant);      // the southern cape

    for (const [x, y] of [[3050,-80],[3220,-100],[3380,-60],[3100,330],[4100,-260],[4230,230]]) if (clear(x, y, 50)) house(x, y, 0xf0ebe0, 0xa85a48, 7, 5.5, 4);
    scatter(16, 3050, 450, 3700, 900, 40, (x, y) => { // cows
      const g = on(x, y);
      add(box(2.6, 1.5, 1.4), 0xf6f3ea, wx(x), g + 1.5, wz(y)); add(box(1, 1, 1), 0x2c2a2a, wx(x) + 1.7, g + 2.1, wz(y));
      for (const dx of [-.9, .9]) add(box(.4, 1, 1), 0x2c2a2a, wx(x) + dx, g + .5, wz(y));
      circle(x, y, 1.4);
    });
    // windmill, which turns
    add(cyl(2.2, 3.4, 14), 0xf0ebe0, wx(3650), 7, wz(-250)); add(cone(2.8, 3.5), 0x9a4a40, wx(3650), 15.5, wz(-250)); circle(3650, -250, 3.4);
    const sails = new THREE.Group(); sails.position.set(wx(3650), 13, wz(-250) + 3.2); scene.add(sails);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group(), blade = new THREE.Mesh(box(1.6, 8, .2), new THREE.MeshLambertMaterial({ color: 0xc08a50 }));
      blade.position.y = 4.6; arm.add(blade); arm.rotation.z = i * Math.PI / 2; sails.add(arm);
    }
    k.animate(dt => { sails.rotation.z += dt * .7; });

    // ----- desert -----
    for (const [x, y, s] of [[4960,1980,1.3],[3950,1200,.8]]) { add(new THREE.ConeGeometry(13 * s, 14 * s, 4), 0xd8ab62, wx(x), 7 * s, wz(y)).rotation.y = Math.PI / 4; circle(x, y, 9 * s); }
    for (const [x, y] of [[4540,1330],[4620,1490],[4780,1210],[4830,1440]]) { // palms round the oasis
      add(cyl(.4, .7, 8), 0x8a6a40, wx(x), 4, wz(y));
      for (let i = 0; i < 6; i++) { const leaf = add(box(5, .2, 1.2), 0x3f8a48, wx(x) + Math.cos(i) * 2.2, 8, wz(y) - Math.sin(i) * 2.2); leaf.rotation.set(0, i, -.3, 'YXZ'); }
      circle(x, y, .8);
    }

    // ----- snow -----
    for (const [x, y] of [[850,-1850],[2450,-1650],[400,-2150],[3650,-1550],[1900,-1900]]) { // snowmen
      const g = on(x, y);
      add(ball(1.7), 0xfafcff, wx(x), g + 1.5, wz(y)); add(ball(1.2), 0xfafcff, wx(x), g + 3.8, wz(y)); add(ball(.85), 0xfafcff, wx(x), g + 5.4, wz(y));
      add(cone(.25, 1.1), 0xf08030, wx(x), g + 5.4, wz(y) + 1.2).rotation.x = Math.PI / 2;
      add(cyl(.6, .6, 1), 0x2c2a35, wx(x), g + 6.5, wz(y));
      circle(x, y, 1.7);
    }
    for (const [x, y] of [[1690,-2170],[520,-1980]]) { // igloos
      add(new THREE.SphereGeometry(5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xf2f8ff, wx(x), on(x, y), wz(y));
      add(box(2.4, 2.4, 2.6), 0xe4eefa, wx(x), on(x, y) + 1.2, wz(y) + 5); add(box(1.4, 1.6, .2), 0x2b3a52, wx(x), on(x, y) + .8, wz(y) + 6.3);
      circle(x, y, 5.5);
    }
    for (const [x, y] of [[3050,-1600],[3250,-2150],[900,-2300],[1450,-1480]]) if (clear(x, y, 50)) house(x, y, 0x8a5b43, 0xf4f7fc, 8, 6, 4.2);
    for (const [x, y, r, h] of [[785,-2880,19,26],[1450,-2800,18,26],[3600,-2650,42,52],[4400,-2400,30,38],[4600,-2850,36,44]]) { // peaks
      add(cone(r, h, 9), 0x8a94a8, wx(x), h / 2, wz(y)); add(cone(r * .42, h * .42, 9), 0xf6f9fd, wx(x), h * .8, wz(y));
      circle(x, y, r * .85);
    }
  }

  return { paint, paintLakes, paintWater, build };
})();
