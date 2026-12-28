// The countryside beyond the city: green farmland to the east, desert to the south east, snow to the north.
// Positions are in the same "rug pixels" as map.js. It adds its roads and hills to CITY's.
const COUNTRY = (() => {
  CITY.bounds = { x0: -900, y0: -2900, x1: 4900, y1: 2700 };

  CITY.sea.splice(0, 2, [-900, -2900], [-520, -2900], [-430, -2200], [-500, -1500], [-400, -900], [-390, -300]);
  CITY.sea.splice(CITY.sea.findIndex(p => p[0] === 2900 && p[1] === 2700), 1, [3150, 2700]);

  const lakes = [
    { x: 4450, y: 450, rx: 270, ry: 190 },   // green
    { x: 3950, y: 1960, rx: 0, ry: 0 },
    { x: 4700, y: 1350, rx: 120, ry: 90 },   // oasis
  ].filter(l => l.rx);
  const ice = { x: 1250, y: -2080, rx: 380, ry: 220 };

  const roads = [
    // north, into the snow
    { w: 100, p: [[2250,-360],[2340,-650],[2350,-900],[2200,-1350],[1600,-1680],[900,-1620],[650,-1650],[180,-1900],[230,-2400],[700,-2550],[1700,-2480],[2000,-2200],[2800,-1750],[3400,-1900],[3800,-1650],[3850,-1200],[3900,-600],[3900,0],[3900,300]] },
    { w: 90, p: [[650,-640],[650,-900],[650,-1300],[650,-1650]] },
    // green countryside
    { w: 100, p: [[2310,250],[2600,190],[2950,190],[3400,80],[3900,100]] },
    { w: 100, p: [[3900,300],[3820,800],[3650,1150],[3600,1500]] },
    { w: 80, p: [[3900,0],[4300,-60],[4600,-200],[4800,-500]] },
    // the desert loop
    { w: 100, p: [[2310,1600],[2600,1500],[2950,1450],[3600,1500],[4250,1650],[4550,2000],[4400,2450],[3800,2500],[3350,2250],[3200,1850],[2950,1450]] },
  ];
  CITY.roads.push(...roads);

  const hills = [
    { x: 150, y: -2180, r: 0, top: 0, h: 0 },
    { x: 1150, y: -1250, r: 380, top: 60, h: 10, tint: '#e2ebf5' },
    { x: 2750, y: -2350, r: 420, top: 50, h: 16, tint: '#dfe8f3' },
    { x: 4500, y: -1300, r: 380, top: 30, h: 14, tint: '#dfe8f3' },
    { x: 3250, y: -350, r: 360, top: 90, h: 7, tint: '#8fba78' },
    { x: 4450, y: -480, r: 340, top: 120, h: 8, tint: '#8fba78' },
    { x: 3920, y: 1960, r: 270, top: 150, h: 13, tint: '#c98a58' },  // mesa
    { x: 3000, y: 2150, r: 180, top: 80, h: 9, tint: '#c98a58' },
  ].filter(q => q.r);
  CITY.hills.push(...hills);

  const oval = (ctx, l, grow, color) => { ctx.beginPath(); ctx.ellipse(l.x, l.y, l.rx + grow, l.ry + grow, 0, 0, 7); ctx.fillStyle = color; ctx.fill(); };
  const poly = (ctx, p, color) => { ctx.beginPath(); p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); };

  function paint(ctx) {
    ctx.fillStyle = '#9cc686'; ctx.fillRect(2900, -900, 2000, 1800);
    // patchwork fields
    [['#c9c46a',3050,450],['#8db45e',3400,500],['#d8b45c',3050,720],['#7fae66',4150,800],['#c9c46a',4480,780],['#8db45e',3000,-750],['#d8b45c',4150,-800]]
      .forEach(([c, x, y]) => { ctx.fillStyle = c; ctx.fillRect(x, y, 300, 220); ctx.fillStyle = '#00000018'; for (let i = 20; i < 220; i += 40) ctx.fillRect(x, y + i, 300, 10); });
    poly(ctx, [[2900,950],[3200,900],[3700,1000],[4200,920],[4900,980],[4900,2700],[3100,2700],[2900,2560]], '#e6c98a');
    poly(ctx, [[-900,-2900],[4900,-2900],[4900,-930],[4200,-980],[3500,-880],[2900,-960],[2100,-900],[1200,-950],[300,-890],[-900,-950]], '#eef3fa');
    for (const q of hills) for (const [k, a] of [[1, '66'], [.7, 'aa'], [.45, 'ff']]) { ctx.beginPath(); ctx.arc(q.x, q.y, q.r * k, 0, 7); ctx.fillStyle = q.tint + a; ctx.fill(); }
    for (const l of lakes) { oval(ctx, l, 40, '#e9d9a6'); oval(ctx, l, 0, '#8ec1e0'); }
    oval(ctx, ice, 20, '#d5e6f5'); oval(ctx, ice, 0, '#bfe0f4');
  }
  const paintWater = ctx => { for (const l of lakes) oval(ctx, l, 0, '#0f0'); };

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
    const clear = (x, y, room) => samples.every(([sx, sy, half]) => Math.hypot(x - sx, y - sy) > half + room)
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

    // ----- green countryside -----
    scatter(70, 2950, -850, 4850, 850, 70, (x, y, i) => i % 3 ? tree(x, y, 2.6 + rnd() * 2, i % 2 ? 0x3f7f4c : 0x5a9a50) : pine(x, y, 1 + rnd() * .6));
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
    scatter(90, 2950, 1000, 4850, 2650, 70, (x, y, i) => {
      const g = on(x, y);
      if (i % 3 === 0) { add(ball(1 + rnd() * 2), 0xb08060, wx(x), g + .5, wz(y)); circle(x, y, 2); return; }
      const h = 3.5 + rnd() * 3;
      add(cyl(.6, .7, h), 0x4f8a4a, wx(x), g + h / 2, wz(y));
      for (const s of [-1, 1]) { add(box(1.4, .6, .6), 0x4f8a4a, wx(x) + s, g + h * (s > 0 ? .6 : .45), wz(y)); add(cyl(.35, .35, 1.8), 0x4f8a4a, wx(x) + s * 1.6, g + h * (s > 0 ? .6 : .45) + .8, wz(y)); }
      circle(x, y, 1);
    });
    for (const [x, y, s] of [[4700,2350,1.3],[3000,1100,.8]]) { add(new THREE.ConeGeometry(13 * s, 14 * s, 4), 0xd8ab62, wx(x), 7 * s, wz(y)).rotation.y = Math.PI / 4; circle(x, y, 9 * s); }
    for (const [x, y] of [[4540,1330],[4620,1490],[4780,1210],[4830,1440]]) { // palms round the oasis
      add(cyl(.4, .7, 8), 0x8a6a40, wx(x), 4, wz(y));
      for (let i = 0; i < 6; i++) { const leaf = add(box(5, .2, 1.2), 0x3f8a48, wx(x) + Math.cos(i) * 2.2, 8, wz(y) - Math.sin(i) * 2.2); leaf.rotation.set(0, i, -.3, 'YXZ'); }
      circle(x, y, .8);
    }

    // ----- snow -----
    function snowPine(x, y, s) {
      pine(x, y, s);
      const g = on(x, y);
      add(cone(1.05 * s, 1.7 * s), 0xf4f7fc, wx(x), g + 5.4 * s, wz(y));
    }
    scatter(120, -300, -2850, 4850, -1050, 80, (x, y) => { if (Math.hypot((x - ice.x) / (ice.rx + 60), (y - ice.y) / (ice.ry + 60)) > 1) snowPine(x, y, 1 + rnd() * .7); });
    for (const [x, y] of [[850,-1850],[2450,-1650],[400,-2150],[3250,-1650],[1900,-1900]]) { // snowmen
      const g = on(x, y);
      add(ball(1.7), 0xfafcff, wx(x), g + 1.5, wz(y)); add(ball(1.2), 0xfafcff, wx(x), g + 3.8, wz(y)); add(ball(.85), 0xfafcff, wx(x), g + 5.4, wz(y));
      add(cone(.25, 1.1), 0xf08030, wx(x), g + 5.4, wz(y) + 1.2).rotation.x = Math.PI / 2;
      add(cyl(.6, .6, 1), 0x2c2a35, wx(x), g + 6.5, wz(y));
      circle(x, y, 1.7);
    }
    for (const [x, y] of [[1750,-2250],[520,-1980]]) { // igloos
      add(new THREE.SphereGeometry(5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xf2f8ff, wx(x), on(x, y), wz(y));
      add(box(2.4, 2.4, 2.6), 0xe4eefa, wx(x), on(x, y) + 1.2, wz(y) + 5); add(box(1.4, 1.6, .2), 0x2b3a52, wx(x), on(x, y) + .8, wz(y) + 6.3);
      circle(x, y, 5.5);
    }
    for (const [x, y] of [[3050,-1600],[3250,-2150],[900,-2300],[1450,-1480]]) if (clear(x, y, 50)) house(x, y, 0x8a5b43, 0xf4f7fc, 8, 6, 4.2);
    for (const [x, y, r, h] of [[600,-2850,30,34],[1500,-2890,30,40],[3600,-2650,42,52],[4400,-2400,30,38],[4600,-2850,36,44]]) { // peaks
      add(cone(r, h, 9), 0x8a94a8, wx(x), h / 2, wz(y)); add(cone(r * .42, h * .42, 9), 0xf6f9fd, wx(x), h * .8, wz(y));
      circle(x, y, r * .85);
    }
  }

  return { paint, paintWater, build };
})();
