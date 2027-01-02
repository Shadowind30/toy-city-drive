// A winding river from the north east coast, between the snowy peaks, to the south coast, split round an island, with a tributary from the lake.
// Positions are "rug pixels" (10 px = 1 world unit). Wherever a road crosses it, the road climbs on to a bridge, and boats pass underneath.
const RIVER = (() => {
  const branches = [
    { w: 190, p: [[4800,-3520],[4400,-3480],[3900,-3330],[3400,-3290],[3120,-3130],[3100,-2700],[3160,-2450],[3290,-2130],[3210,-1800],[3340,-1400],[3050,-950],[2770,-600],[2760,-250],[2930,0],[2960,350],[3010,700],[3050,1000]] },
    { w: 150, p: [[3050,1000],[2860,1180],[2775,1450],[2780,1740],[2950,1905],[3220,1890],[3475,1830]] },             // west of the island
    { w: 150, p: [[3050,1000],[3270,1150],[3345,1420],[3390,1750],[3610,2080]] },                                      // east of the island
    { w: 190, p: [[3540,1960],[3640,2110],[3650,2330],[3540,2600],[3545,2900],[3620,3120]] },
    { w: 130, p: [[4420,480],[4180,700],[3850,740],[3600,800],[3400,930],[3050,1000]] },               // from the green lake
  ];

  // each branch as closely spaced dots, along the same smooth curve that is painted
  const curve = p => {
    const path = new THREE.Path();
    path.moveTo(...p[0]);
    for (let i = 1; i < p.length - 1; i++) path.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
    path.lineTo(...p[p.length - 1]);
    return path;
  };
  let dots;
  const samples = () => dots ||= branches.flatMap(b => {
    const path = curve(b.p);
    const list = path.getSpacedPoints(Math.ceil(path.getLength() / 20));
    return list.map((v, i) => { const a = list[Math.max(0, i - 1)], c = list[Math.min(list.length - 1, i + 1)], l = Math.hypot(c.x - a.x, c.y - a.y) || 1; return [v.x, v.y, b.w / 2, (c.x - a.x) / l, (c.y - a.y) / l]; });
  });
  // how far it is to the water's edge: below 0 in the water
  const bank = (x, y) => { let least = Infinity; for (const [sx, sy, half] of samples()) { const d = Math.hypot(x - sx, y - sy) - half; if (d < least) least = d; } return least; };

  // ---------- the bridges ----------
  // HIGH: the deck above the water; FLAT: how far beyond the water it stays that high (px), CLIMB: how long the way up is (px)
  const HIGH = 5, FLAT = 45, CLIMB = 330, SHORE = 40;
  let list;
  // each: { half, dots: [[x, y], ...] of its deck, one every 10 px, x, y: its middle, room: half its length, box }
  const bridges = () => list ||= MAP.roads.filter(r => !r.city).flatMap(r => {
    const path = curve(r.p), all = path.getSpacedPoints(Math.ceil(path.getLength() / 10)).map(v => [v.x, v.y]), half = r.w / 2, out = [];
    const over = (i, room) => { const [x, y] = all[i], a = all[Math.max(0, i - 1)], b = all[Math.min(all.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; return near(x, y, room) || [-1, -.5, .5, 1].some(k => near(x + nx * half * k, y + ny * half * k, room)); };
    for (let i = 0; i < all.length; i++) {
      if (!near(...all[i], half + 40) || !over(i, SHORE)) continue; let j = i; while (j + 1 < all.length && over(j + 1, SHORE)) j++;
      const own = all.slice(i, j + 1); if (own.some(([x, y]) => near(x, y))) { const m = own[own.length >> 1], xs = own.map(p => p[0]), ys = own.map(p => p[1]), g = half + 30; out.push({ road: r, half, dots: own, x: m[0], y: m[1], room: own.length * 5, box: [Math.min(...xs) - g, Math.min(...ys) - g, Math.max(...xs) + g, Math.max(...ys) + g] }); }
      i = j;
    }
    // between two that are near each other the road stays up
    out.forEach((b, n) => { const q = out[n + 1]; if (q && Math.hypot(q.x - b.x, q.y - b.y) < 2 * CLIMB + 100) b.next = q; });
    return out;
  });
  // how much higher than the land the roads are, near a bridge
  function rise(x, y) {
    let most = 0;
    for (const b of bridges()) {
      const q = b.next, dx = q ? q.x - b.x : 0, dy = q ? q.y - b.y : 0, t = q ? Math.max(0, Math.min(1, ((x - b.x) * dx + (y - b.y) * dy) / (dx * dx + dy * dy))) : 0;
      const k = Math.max(0, Math.min(1, 1 - (Math.hypot(x - b.x - dx * t, y - b.y - dy * t) - b.room - FLAT) / CLIMB)); most = Math.max(most, HIGH * k * k * (3 - 2 * k));
    }
    return most;
  }
  // the deck above or below a spot (rug pixels), in the same words as VIADUCT.deck
  function deck(px, py) {
    for (const b of bridges()) {
      const [x0, y0, x1, y1] = b.box; if (px < x0 || px > x1 || py < y0 || py > y1) continue;
      let at = -1, least = Infinity; b.dots.forEach(([x, y], i) => { const d = (px - x) ** 2 + (py - y) ** 2; if (d < least) { least = d; at = i; } });
      const a = b.dots[Math.max(0, at - 1)], c = b.dots[Math.min(b.dots.length - 1, at + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / l, uy = (c[1] - a[1]) / l, rx = px - b.dots[at][0], ry = py - b.dots[at][1];
      if ((at === 0 || at === b.dots.length - 1) && Math.abs(rx * ux + ry * uy) > 6) continue;
      const off = -rx * uy + ry * ux; if (Math.abs(off) > b.half + 30) continue;
      return { h: HIGH + .05, off: off / 10, half: b.half / 10, nx: -uy, nz: ux, river: true };
    }
    return null;
  }
  // from here on the decks count as raised roads
  function raise() { const before = VIADUCT.deck; VIADUCT.deck = (x, z) => deck(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2) || before(x, z); }
  const strip = (ctx, b, half) => { const side = s => b.dots.map(([x, y], i) => { const a = b.dots[Math.max(0, i - 1)], c = b.dots[Math.min(b.dots.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [x - (c[1] - a[1]) / l * half * s, y + (c[0] - a[0]) / l * half * s]; }), all = [...side(1), ...side(-1).reverse()]; ctx.beginPath(); all.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); };
  // below a bridge there is a river, and no road
  function cut(ctx) {
    for (const b of bridges()) {
      const [x0, y0, x1, y1] = b.box, c = document.createElement('canvas'); c.width = Math.ceil(x1 - x0); c.height = Math.ceil(y1 - y0); const g = c.getContext('2d'); g.translate(-x0, -y0);
      g.fillStyle = '#b9ac90'; g.fillRect(x0, y0, x1 - x0, y1 - y0); draw(g, 60, '#e9d9a6'); draw(g, 0, '#7fb6dd'); draw(g, -70, '#93c3e6'); WATER.shade(g, b.box);
      ctx.save(); strip(ctx, b, b.half + 9); ctx.clip(); ctx.drawImage(c, x0, y0, c.width, c.height); ctx.restore(); c.width = c.height = 0;
    }
  }
  function cutMask(ctx) { for (const b of bridges()) { ctx.save(); strip(ctx, b, b.half + 9); ctx.clip(); ctx.fillStyle = '#000'; ctx.fillRect(b.box[0], b.box[1], b.box[2] - b.box[0], b.box[3] - b.box[1]); draw(ctx, 0, '#00ff80'); ctx.restore(); } }
  // is a spot in the river, or within `room` of its bank
  const near = (x, y, room = 0) => samples().some(([sx, sy, half]) => Math.abs(x - sx) < half + room && Math.abs(y - sy) < half + room && Math.hypot(x - sx, y - sy) < half + room);

  function draw(ctx, grow, color) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color;
    for (const b of branches) { ctx.lineWidth = b.w + grow; ctx.stroke(new Path2D(svg(b.p))); }
  }
  const svg = p => `M${p[0]}` + p.slice(1, -1).map((q, i) => `Q${q} ${[(q[0] + p[i + 2][0]) / 2, (q[1] + p[i + 2][1]) / 2]}`).join('') + `L${p[p.length - 1]}`;
  // its banks stop where it meets the lake or the sea
  const paint = ctx => { draw(ctx, 60, '#e9d9a6'); CITY.paintSea(ctx); COUNTRY.paintLakes(ctx); draw(ctx, 0, '#7fb6dd'); draw(ctx, -70, '#93c3e6'); };
  const paintWater = ctx => draw(ctx, 0, '#00ff80');

  const mats = new Map();
  const mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);

  function build(k) {
    const { add, box, cyl, wx, wz, solids } = k, all = bridges(), RED = 0xc23b30, STONE = 0xa9a6a0, WALL = 0x8f8c88;
    for (const b of all) {
      const { dots, half } = b, side = dots.map(([x, y], i) => { const a = dots[Math.max(0, i - 1)], c = dots[Math.min(dots.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; });
      const spot = (i, off) => [dots[i][0] + side[i][0] * off, dots[i][1] + side[i][1] * off], W = half + 6, [x0, y0, x1, y1] = b.box;
      // the road itself, with everything that is painted on it
      const c = document.createElement('canvas'), fine = 1.5; c.width = (x1 - x0) * fine; c.height = (y1 - y0) * fine; const g = c.getContext('2d'); g.fillStyle = '#9598a8'; g.fillRect(0, 0, c.width, c.height); g.scale(fine, fine); g.translate(-x0, -y0); MAP.paintRoads(g);
      const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.onUpdate = () => { c.width = c.height = 1; };
      const p = [], uv = [], under = [], n = dots.length, T = HIGH + .06, B = HIGH - .55, put = (q, h, to = p) => to.push(wx(q[0]), h, wz(q[1]));
      for (let i = 0; i < n - 1; i++) {
        const l0 = spot(i, -W), r0 = spot(i, W), l1 = spot(i + 1, -W), r1 = spot(i + 1, W);
        for (const q of [l0, r0, r1, l0, r1, l1]) { put(q, T); uv.push((q[0] - x0) / (x1 - x0), 1 - (q[1] - y0) / (y1 - y0)); }
        for (const q of [l0, r1, r0, l0, l1, r1]) put(q, B, under);
        for (const [a, d] of [[r0, r1], [l1, l0]]) for (const [q, h] of [[a, T], [a, B], [d, B], [a, T], [d, B], [d, T]]) put(q, h, under);
      }
      const shape = (v, t) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); if (t) o.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); o.computeVertexNormals(); return o; };
      const top = new THREE.Mesh(shape(p, uv), new THREE.MeshLambertMaterial({ map })); top.receiveShadow = true; top.userData.ground = true; top.userData.whole = true; k.scene.add(top);
      add(shape(under), STONE, 0, 0, 0);
      // railings, and over them an arch along each side
      const high = Math.min(5, 1.5 + n * .09);
      for (const s of [-1, 1]) {
        let last = null;
        for (let i = 0; i < n; i += 3) {
          const [px, py] = spot(Math.min(n - 1, i), (half + 4) * s), x = wx(px), z = wz(py), y = HIGH + 1.2 + high * Math.sin(Math.PI * i / (n - 1)); add(box(.4, y - HIGH, .4), 0xf4f2ea, x, (y + HIGH) / 2, z);
          if (last) { const dx = x - last.x, dz = z - last.z, flat = Math.hypot(dx, dz); for (const [a, c, w] of [[y, last.y, .55], [HIGH + 1.2, HIGH + 1.2, .35]]) { const m = add(box(w, w, Math.hypot(flat, a - c) + .15), RED, (x + last.x) / 2, (a + c) / 2, (z + last.z) / 2); m.rotation.set(-Math.atan2(a - c, flat), Math.atan2(dx, dz), 0, 'YXZ'); } }
          last = { x, y, z };
        }
      }
      // a wall at either bank holds up the land
      const inside = (x, y, room) => { const d = deck(x, y); return d && Math.abs(d.off) * 10 < half + room; };
      for (const [x, y, r, tx, ty] of samples()) for (const s of [-1, 1]) {
        const px = x - ty * (r + 7) * s, py = y + tx * (r + 7) * s; if (px < x0 || px > x1 || py < y0 || py > y1 || bank(px, py) < 3 || !inside(px, py, 12)) continue;
        const m = add(box(.7, HIGH - .5, 2.7), WALL, wx(px), (HIGH - .5) / 2, wz(py)); m.rotation.y = Math.atan2(tx, ty); solids.push({ x: wx(px), y: 0, z: wz(py), r: .9 });
      }
      // two rows of pillars stand in the water, with a wide way through between them
      for (const off of [-.72, 0, .72]) {
        const found = new Map(); for (let i = 0; i < n; i++) { const [x, y] = spot(i, off * half); let best = null, least = Infinity; for (const q of samples()) { const d = Math.hypot(x - q[0], y - q[1]); if (d < least) { least = d; best = q; } } if (best[2] < 70) continue; const way = Math.sign(-(x - best[0]) * best[4] + (y - best[1]) * best[3]), miss = Math.abs(least - best[2] * .56); if (miss < 9 && (!found.has(way) || found.get(way).miss > miss)) found.set(way, { x, y, miss }); }
        for (const { x, y } of found.values()) { add(cyl(.75, .9, HIGH - .5, 12), STONE, wx(x), (HIGH - .5) / 2, wz(y)); add(cyl(1.25, 1.25, .5, 12), WALL, wx(x), .2, wz(y)); add(cyl(1.5, .8, .7, 12), STONE, wx(x), HIGH - .85, wz(y)); solids.push({ x: wx(x), y: 0, z: wz(y), r: 1.25 }); }
      }
    }

    // rowing boats drifting downstream
    const boats = branches.map((b, i) => {
      const path = curve(b.p), g = new THREE.Group();
      const hull = new THREE.Mesh(box(1.6, .7, 3.6), mat([0xa8462f, 0x2f4a80, 0xf2b020][i % 3]));
      const seat = new THREE.Mesh(box(1.2, .3, .5), mat(0xc9a878));
      hull.position.y = .35; seat.position.y = .85; g.add(hull, seat); k.scene.add(g);
      return { g, path, length: path.getLength(), at: i * .23 % 1 };
    });
    k.animate(dt => {
      for (const b of boats) {
        b.at = (b.at + dt * 30 / b.length) % 1;
        const p = b.path.getPointAt(b.at), t = b.path.getTangentAt(b.at);
        b.g.position.set(wx(p.x), 0, wz(p.y)); b.g.rotation.y = Math.atan2(t.x, t.y);
      }
    });
    return all.length;
  }

  return { HIGH, CLIMB, branches, samples, near, bank, bridges, rise, deck, raise, cut, cutMask, paint, paintWater, build };
})();
