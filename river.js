// A winding river from the north coast to the south one, split round an island, with a tributary from the lake.
// Positions are "rug pixels" (10 px = 1 world unit). Wherever a road or the track crosses it, there is a bridge.
const RIVER = (() => {
  const branches = [
    { w: 150, p: [[3100,-3450],[3150,-2900],[3380,-2500],[3420,-2100],[3100,-1750],[3380,-1350],[3050,-950],[2750,-600],[2700,-250],[2950,100],[3000,400],[2980,700],[3050,1000]] },
    { w: 115, p: [[3050,1000],[2850,1180],[2760,1450],[2880,1750],[3200,1980],[3650,2120]] }, // west of the island
    { w: 115, p: [[3050,1000],[3320,1150],[3420,1420],[3430,1750],[3650,2120]] },             // east of the island
    { w: 160, p: [[3650,2120],[3650,2420],[3920,2330],[4150,2600],[4320,3100]] },
    { w: 90, p: [[4420,480],[4150,720],[3800,640],[3550,900],[3050,1000]] },               // from the green lake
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
    return path.getSpacedPoints(Math.ceil(path.getLength() / 20)).map(v => [v.x, v.y, b.w / 2]);
  });
  // is a spot in the river, or within `room` of its bank
  const near = (x, y, room = 0) => samples().some(([sx, sy, half]) => Math.abs(x - sx) < half + room && Math.abs(y - sy) < half + room && Math.hypot(x - sx, y - sy) < half + room);

  function draw(ctx, grow, color) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color;
    for (const b of branches) { ctx.lineWidth = b.w + grow; ctx.stroke(new Path2D(svg(b.p))); }
  }
  const svg = p => `M${p[0]}` + p.slice(1, -1).map((q, i) => `Q${q} ${[(q[0] + p[i + 2][0]) / 2, (q[1] + p[i + 2][1]) / 2]}`).join('') + `L${p[p.length - 1]}`;
  // its banks stop where it meets the lake or the sea
  const paint = ctx => { draw(ctx, 60, '#e9d9a6'); CITY.paintSea(ctx); COUNTRY.paintLakes(ctx); draw(ctx, 0, '#7fb6dd'); draw(ctx, -70, '#93c3e6'); };
  const paintWater = ctx => draw(ctx, 0, '#0f0');

  const mats = new Map();
  const mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);

  // railings and an arch along each side, wherever a way runs over the water
  function build(k) {
    const { add, box, cyl, wx, wz } = k;
    let bridges = 0;
    const decks = [];   // the parts of each crossing that are over the water
    function span(points, half, color) {
      // points: [x, y] dots along a road or the track, one every 10 px
      for (let i = 0; i < points.length; i++) {
        if (!near(...points[i])) continue;
        let j = i;
        while (j + 1 < points.length && near(...points[j + 1])) j++;
        for (let s = i; s <= j; s++) decks.push([...points[s], half]);
        const from = Math.max(0, i - 5), to = Math.min(points.length - 1, j + 5), n = to - from;
        if (j - i >= 4 && n > 1) {
          bridges++;
          const high = Math.min(5, 1.5 + n * .06);
          for (const side of [-1, 1]) {
            let last = null;
            for (let s = from; s <= to; s += 3) {
              const a = points[Math.max(0, s - 1)], b = points[Math.min(points.length - 1, s + 1)];
              const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
              const x = wx(points[s][0] - (b[1] - a[1]) / len * half * side), z = wz(points[s][1] + (b[0] - a[0]) / len * half * side);
              const y = 1.2 + high * Math.sin(Math.PI * (s - from) / n);
              add(box(.4, y, .4), 0xf4f2ea, x, y / 2, z);
              if (last) {
                const dx = x - last.x, dy = y - last.y, dz = z - last.z, flat = Math.hypot(dx, dz);
                for (const [py, qy, w] of [[y, last.y, .55], [1.2, 1.2, .35]]) {
                  const m = add(box(w, w, Math.hypot(flat, py - qy) + .15), color, (x + last.x) / 2, (py + qy) / 2, (z + last.z) / 2);
                  m.rotation.set(-Math.atan2(py - qy, flat), Math.atan2(dx, dz), 0, 'YXZ');
                }
              }
              last = { x, y, z };
            }
          }
        }
        i = j;
      }
    }
    for (const road of MAP.roads) {
      const path = curve(road.p);
      span(path.getSpacedPoints(Math.ceil(path.getLength() / 10)).map(v => [v.x, v.y]), road.w / 2 + 4, 0xc23b30);
    }
    const track = MAP.railCurve();
    track.arcLengthDivisions = 1500;
    span(track.getSpacedPoints(Math.ceil(track.getLength() / 10)).map(v => [v.x, v.z]), 40, 0x55586a);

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
        // out of sight while it passes under a bridge
        b.g.visible = !decks.some(([x, y, half]) => Math.hypot(p.x - x, p.y - y) < half + 18);
        b.g.position.set(wx(p.x), 0, wz(p.y)); b.g.rotation.y = Math.atan2(t.x, t.y);
      }
    });
    return bridges;
  }

  return { branches, near, paint, paintWater, build };
})();
