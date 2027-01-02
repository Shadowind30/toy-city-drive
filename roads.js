// How the roads hang together: kinds of road, junctions, the lines painted on them, traffic lights and stop signs.
// Roads come in three kinds: a street has a lane each way, an avenue two, and a highway two with a green strip between.
// Positions are "rug pixels" (10 px = 1 world unit). Everybody drives on the right.
const ROADS = (() => {
  const STEP = 20, MID = { avenue: 4, highway: 15, street: 0 };
  const TOWN = (x, y) => x > -2700 && x < 2450 && y > -900 && y < 2150 || CITIES.town(x, y);      // zebra crossings are for town

  // ---------- the lines the roads follow, as they are painted ----------
  function smooth(p, step = STEP) {
    const path = new THREE.Path(); path.moveTo(...p[0]);
    for (let i = 1; i < p.length - 1; i++) path.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
    path.lineTo(...p[p.length - 1]);
    return path.getSpacedPoints(Math.max(1, Math.ceil(path.getLength() / step))).map(v => [v.x, v.y]);
  }
  const lengths = p => { const far = [0]; for (let i = 1; i < p.length; i++) far.push(far[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return far; };
  function nearest(p, x, y, from = 0, to = p.length - 1) {     // [distance, point number with fraction]
    let best = [Infinity, 0];
    for (let i = from; i < to; i++) {
      const [ax, ay] = p[i], dx = p[i + 1][0] - ax, dy = p[i + 1][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(x - ax - dx * t, y - ay - dy * t); if (d < best[0]) best = [d, i + t];
    }
    return best;
  }

  // ---------- junctions and the pieces of road between them ----------
  let net = null;
  function network() {
    if (net) return net;
    const lines = MAP.roads.filter(r => !r.quiet).map(r => { const p = smooth(r.p), far = lengths(p), xs = p.map(q => q[0]), ys = p.map(q => q[1]); return { r, p, far, long: far[far.length - 1], box: [Math.min(...xs) - 150, Math.min(...ys) - 150, Math.max(...xs) + 150, Math.max(...ys) + 150] }; });
    const along = (l, f) => { const i = Math.min(l.p.length - 2, Math.floor(f)); return l.far[i] + (l.far[i + 1] - l.far[i]) * (f - i); };
    const meets = [];     // where two of them touch: { x, y, on: [[line, how far along], ...] }
    lines.forEach((a, i) => {
      for (let j = i; j < lines.length; j++) {
        const b = lines[j];
        if (a.box[0] > b.box[2] || b.box[0] > a.box[2] || a.box[1] > b.box[3] || b.box[1] > a.box[3]) continue;
        if (i !== j) for (let m = 0; m < a.p.length - 1; m++) for (let n = 0; n < b.p.length - 1; n++) {
          const [ax, ay] = a.p[m], [cx, cy] = b.p[n];
          if (Math.abs(ax - cx) > 45 || Math.abs(ay - cy) > 45) continue;
          const rx = a.p[m + 1][0] - ax, ry = a.p[m + 1][1] - ay, sx = b.p[n + 1][0] - cx, sy = b.p[n + 1][1] - cy, det = rx * sy - ry * sx;
          if (Math.abs(det) < 1e-6) continue;
          const t = ((cx - ax) * sy - (cy - ay) * sx) / det, u = ((cx - ax) * ry - (cy - ay) * rx) / det;
          if (t >= 0 && t <= 1 && u >= 0 && u <= 1) meets.push({ x: ax + rx * t, y: ay + ry * t, on: [[a, along(a, m + t)], [b, along(b, n + u)]] });
        }
        // an end that reaches the other road, or comes back to its own
        for (const [one, two] of i === j ? [[a, a]] : [[a, b], [b, a]]) for (const end of [0, one.p.length - 1]) {
          const [x, y] = one.p[end], same = one === two, skip = Math.ceil(300 / STEP);
          if (x < two.box[0] || y < two.box[1] || x > two.box[2] || y > two.box[3]) continue;
          const [d, f] = same ? (end ? nearest(two.p, x, y, 0, Math.max(0, two.p.length - skip)) : nearest(two.p, x, y, Math.min(two.p.length - 1, skip))) : nearest(two.p, x, y);
          if (d < two.r.w / 2 + 15) meets.push({ x, y, on: [[one, end ? one.long : 0], [two, along(two, f)]] });
        }
      }
    });
    // touches close to one another make one junction
    const nodes = [];
    for (const m of meets) {
      const reach = Math.max(70, Math.max(...m.on.map(([l]) => l.r.w)) * .62), near = nodes.filter(n => n.all.some(q => Math.hypot(q.x - m.x, q.y - m.y) < reach));
      const n = near[0] || nodes[nodes.push({ all: [], on: [] }) - 1];
      n.all.push(m); n.on.push(...m.on);
      for (const o of near.slice(1)) { n.all.push(...o.all); n.on.push(...o.on); nodes.splice(nodes.indexOf(o), 1); }
    }
    for (const n of nodes) { n.x = n.all.reduce((s, q) => s + q.x, 0) / n.all.length; n.y = n.all.reduce((s, q) => s + q.y, 0) / n.all.length; n.arms = []; }
    const edges = [];
    const piece = (l, s0, s1, a, b) => {
      const p = [], far = l.far, spot = s => { let i = 0; while (i < far.length - 2 && far[i + 1] < s) i++; const t = (s - far[i]) / (far[i + 1] - far[i] || 1); return [l.p[i][0] + (l.p[i + 1][0] - l.p[i][0]) * t, l.p[i][1] + (l.p[i + 1][1] - l.p[i][1]) * t]; };
      p.push(spot(s0)); far.forEach((d, i) => { if (d > s0 + 1 && d < s1 - 1) p.push(l.p[i]); }); p.push(spot(s1));
      const kind = l.r.kind || 'street', e = { id: edges.length, p, far: lengths(p), w: l.r.w, kind, lanes: kind === 'street' ? 1 : 2, ends: [a, b], trim: [0, 0], line: l };
      e.long = e.far[e.far.length - 1]; edges.push(e);
      a.arms.push({ e, dir: 1 }); b.arms.push({ e, dir: -1 });       // dir: 1 when the piece starts here
    };
    for (const l of lines) {
      const at = nodes.flatMap(n => n.on.filter(([q]) => q === l).map(([, s]) => [s, n])).sort((a, b) => a[0] - b[0]);
      // several touches at the same junction count as one
      const stops = []; for (const [s, n] of at) { const last = stops[stops.length - 1]; if (last && last.n === n && s - last.s1 < 350) last.s1 = s; else stops.push({ n, s0: s, s1: s }); }
      if (!stops.length) continue;
      const end = s => { const [x, y] = l.p[s ? l.p.length - 1 : 0], n = { x, y, arms: [], on: [], all: [], dead: true }; nodes.push(n); return n; };
      if (stops[0].s0 > 150) piece(l, 0, stops[0].s0, end(0), stops[0].n);
      for (let i = 1; i < stops.length; i++) if (stops[i].s0 - stops[i - 1].s1 > 40) piece(l, stops[i - 1].s1, stops[i].s0, stops[i - 1].n, stops[i].n);
      const last = stops[stops.length - 1]; if (l.long - last.s1 > 150) piece(l, last.s1, l.long, last.n, end(1));
    }
    // where each piece leaves the junction: where the roads no longer lie on one another
    for (const n of nodes) {
      const ways = n.arms.map(({ e, dir }) => { const p = dir > 0 ? e.p : e.p.slice().reverse(), q = p.slice(0, 24); const far = lengths(q), k = Math.max(1, far.findIndex(d => d > 90)); return { e, dir, p: q, far, ang: Math.atan2(q[k][1] - q[0][1], q[k][0] - q[0][0]) }; });
      ways.forEach((a, i) => {
        let out = 0;
        ways.forEach((b, j) => {
          if (i === j) return;
          const c = Math.cos(a.ang - b.ang);
          if (c < -.7 && ways.length > 2) return;      // straight on: nothing in the way
          let s = a.p.length - 1;
          for (let k = 0; k < a.p.length; k++) if (nearest(b.p, ...a.p[k])[0] >= b.e.w / 2 + Math.max(0, c) * a.e.w / 2 + 8 || (c < -.8 && ways.length < 3)) { s = k; break; }
          out = Math.max(out, a.far[s]);
        });
        n.arms[i].ang = a.ang; a.e.trim[a.dir > 0 ? 0 : 1] = Math.min(n.dead ? 0 : out + 6, 300);
      });
      const big = n.arms.filter(a => a.e.lanes > 1).length, deg = n.arms.length;
      n.rule = n.dead ? 'end' : deg < 3 ? 'none' : big > 2 ? 'lights' : 'give';
      const widest = Math.max(...n.arms.map(a => a.e.w * (a.e.lanes > 1 ? 10 : 1)));
      // the road that goes straight on has the right of way: the widest pair, and of those the straightest
      let best = [], least = Infinity;
      for (const a of n.arms) for (const b of n.arms) if (a !== b) { const bent = Math.PI - Math.abs(Math.atan2(Math.sin(a.ang - b.ang), Math.cos(a.ang - b.ang))), cost = bent + (widest * 2 - a.e.w * (a.e.lanes > 1 ? 10 : 1) - b.e.w * (b.e.lanes > 1 ? 10 : 1)) / 40; if (cost < least) { least = cost; best = [a, b]; } }
      for (const a of n.arms) { a.node = n; a.minor = n.rule === 'give' && !best.includes(a); a.axis = 0; }
      // with lights, arms opposite one another are green together
      if (n.rule === 'lights') {
        const rest = [...n.arms]; let k = 0; const ax = best[0];
        for (const a of rest) { const t = Math.abs(Math.cos(a.ang - ax.ang)); a.axis = best.includes(a) || t > .75 ? 0 : 1; k += a.axis; }
        if (!k) n.arms.forEach(a => { a.axis = best.includes(a) ? 0 : 1; });
      }
      n.zebra = deg > 2 && TOWN(n.x, n.y);
    }
    const rails = MAP.railCurve().getSpacedPoints(1500).map(v => [v.x, v.z]).filter(([x, y]) => VIADUCT.railHeight(x, y) < 3);
    nodes.forEach((n, i) => { n.id = i; n.late = (n.x * .013 + n.y * .007) % 26; });
    for (const e of edges) {
      const all = e.trim[0] + e.trim[1], room = e.long - 30; e.short = all > room - 60; if (all > room) { const k = Math.max(0, room) / all; e.trim = e.trim.map(t => t * k); }
      // where a car stops at either end, counted from that end
      e.stop = [0, 1].map(i => { const n = e.ends[i], arm = n.arms.find(a => a.e === e && a.dir === (i ? -1 : 1)); return e.trim[i] + (e.short ? 0 : n.zebra ? 40 : n.rule === 'lights' || (arm && arm.minor) ? 12 : 0); });
      // no crossing or stop line on the railway: back to where there is room behind it
      [0, 1].forEach(i => {
        if (e.ends[i].arms.length < 3 || e.line.r.city) return;   // the railway stays in the first city
        const near = s => { const [x, y] = middle(e, i ? e.long - s : s); return Math.min(...rails.map(([a, b]) => Math.hypot(a - x, b - y))); };
        for (let s = e.stop[i] - 40; s < Math.min(e.stop[i] + 60, e.long * .45); s += 10) if (s > 0 && near(s) < e.w / 2 + 20) { let k = s; while (k < e.long * .45 && near(k) < e.w / 2 + 45) k += 10; if (near(k) < e.w / 2 + 45) { e.bare ||= [0, 0]; e.bare[i] = 1; break; } const add = k + 45 - e.stop[i]; if (add > 0) { e.trim[i] += add; e.stop[i] += add; } break; }
      });
    }
    return net = { nodes, edges };
  }

  // ---------- places on a piece of road ----------
  // how far from the middle a lane runs; lane 0 is the outer one
  const offset = (e, lane) => { if (e.lanes === 1) return e.w / 4; const m = MID[e.kind], L = (e.w / 2 - m) / 2; return m + L * (lane ? .5 : 1.5); };
  // the middle line s pixels from its start, with the way it runs there
  function middle(e, s) {
    const { p, far } = e; let i = Math.min(p.length - 2, Math.max(0, Math.floor(s / e.long * (p.length - 1))));
    while (i > 0 && far[i] > s) i--; while (i < p.length - 2 && far[i + 1] < s) i++;
    const t = (s - far[i]) / (far[i + 1] - far[i] || 1), way = k => { const a = p[Math.max(0, k - 1)], b = p[Math.min(p.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const u = way(i), v = way(i + 1), dx = u[0] + (v[0] - u[0]) * t, dy = u[1] + (v[1] - u[1]) * t, l = Math.hypot(dx, dy) || 1;
    return [p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t, dx / l, dy / l];
  }
  // a place in a lane: s counts from where the traffic in that direction comes in; dir is 1 along the piece, -1 back
  function lane(e, dir, n, s) {
    const [x, y, dx, dy] = middle(e, dir > 0 ? s : e.long - s), off = offset(e, n);
    return [x - dy * dir * off, y + dx * dir * off, dx * dir, dy * dir];
  }
  // the outer lane beside a spot in the middle of a road, for the buses
  let wideOnes = null;
  function outer(x, y) {
    wideOnes ||= MAP.roads.filter(r => r.kind).map(r => { const p = smooth(r.p, 60), xs = p.map(q => q[0]), ys = p.map(q => q[1]); return { r, p, box: [Math.min(...xs) - 30, Math.min(...ys) - 30, Math.max(...xs) + 30, Math.max(...ys) + 30] }; });
    let best = null, d = Infinity; for (const { r, p, box } of wideOnes) { if (x < box[0] || y < box[1] || x > box[2] || y > box[3]) continue; const k = nearest(p, x, y)[0]; if (k < 30 && k < d) { d = k; best = r; } }
    return best ? offset({ w: best.w, kind: best.kind, lanes: 2 }, 0) : 21;
  }

  // ---------- paint ----------
  // `on` says which pieces of road are wanted
  function paint(ctx, on = () => true) {
    const { edges, nodes } = network();
    const line = (e, off, from, to, w, color, dash = []) => {
      if (to - from < 30) return;
      ctx.beginPath(); for (let s = from, i = 0; ; s = Math.min(to, s + 15), i++) { const [x, y, dx, dy] = middle(e, s); i ? ctx.lineTo(x - dy * off, y + dx * off) : ctx.moveTo(x - dy * off, y + dx * off); if (s >= to) break; }
      ctx.lineWidth = w; ctx.strokeStyle = color; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
    };
    ctx.lineCap = 'butt';
    for (const e of edges) {
      if (e.short || !on(e)) continue;
      const a = Math.max(e.stop[0], e.trim[0]), b = e.long - Math.max(e.stop[1], e.trim[1]), half = e.w / 2;
      if (e.kind === 'street') { if (e.w > 60) line(e, 0, a, b, 6, '#e8e8ee', [30, 36]); }
      else {
        const m = MID[e.kind], L = (half - m) / 2;
        if (e.kind === 'avenue') for (const k of [-4, 4]) line(e, k, a, b, 4, '#f2c230');
        else { line(e, 0, a, b, m * 2, '#dcdde4'); line(e, 0, a + 6, b - 6, m * 2 - 9, '#7fae66'); for (const k of [-1, 1]) line(e, k * (half - 7), a, b, 4, '#e8e8ee'); }
        for (const k of [-1, 1]) line(e, k * (m + L), a, b, 5, '#e8e8ee', [30, 36]);
      }
    }
    // zebra crossings and stop lines
    for (const n of nodes) for (const { e, dir, minor } of n.arms) {
      if (e.short || !on(e) || n.arms.length < 3 || (e.bare && e.bare[dir > 0 ? 0 : 1])) continue;
      const i = dir > 0 ? 0 : 1, half = e.w / 2 - 5, at = s => { const [x, y, dx, dy] = middle(e, dir > 0 ? s : e.long - s); return [x, y, dx * dir, dy * dir]; };
      const bar = (s, from, to, thick) => { const [x, y, dx, dy] = at(s); ctx.beginPath(); ctx.moveTo(x - dy * from, y + dx * from); ctx.lineTo(x - dy * to, y + dx * to); ctx.lineWidth = thick; ctx.strokeStyle = '#f2f3f7'; ctx.stroke(); };
      if (n.zebra) for (let o = -half + 5; o < half - 4; o += 18) bar(e.trim[i] + 15, o, o + 9, 24);
      // the traffic that comes in runs against this way, so it is on the left of it
      if (n.rule === 'lights' || minor) bar(e.stop[i] - 4, -half, -MID[e.kind] - 2, 7);
    }
    ctx.lineCap = 'round';
  }

  // ---------- traffic lights and signs ----------
  // Every junction with lights goes round the same way: one axis, then the other, with everything red in between.
  const GREEN = 10, AMBER = 2, CLEAR = 1.5, HALF = GREEN + AMBER + CLEAR;
  // 0 red, 1 amber, 2 green
  function light(node, axis, clock) {
    const t = ((((clock + node.late) % (HALF * 2)) + HALF * 2) % (HALF * 2)) - axis * HALF;
    return t < 0 || t >= GREEN + AMBER ? 0 : t < GREEN ? 2 : 1;
  }
  function make({ scene, ground, onRoad, inSea, solids }) {
    const { nodes } = network(), wx = MAP.wx, wz = MAP.wz, posts = [], poles = [], signs = [], rails = MAP.railCurve().getSpacedPoints(2400).map(v => ({ x: wx(v.x), z: wz(v.z) }));
    const free = (x, z) => !onRoad(x, z) && !inSea(x, z) && !rails.some(v => Math.hypot(v.x - x, v.z - z) < 3.2) && !solids.some(o => o.r ? Math.hypot(o.x - x, o.z - z) < o.r + .5 : Math.abs(o.x - x) < o.hx + .5 && Math.abs(o.z - z) < o.hz + .5);
    for (const n of nodes) for (const arm of n.arms) {
      const { e, dir, minor } = arm;
      if (e.short || !(n.rule === 'lights' || minor)) continue;
      const i = dir > 0 ? 0 : 1;
      let spot = null;
      for (const back of [0, 12, 24, 40]) for (const out of [14, 20, 28, 38]) {
        if (spot) continue;
        const [x, y, dx, dy] = middle(e, dir > 0 ? e.stop[0] + back : e.long - e.stop[1] - back), o = e.w / 2 + out;
        const px = wx(x + dy * dir * o), pz = wz(y - dx * dir * o);       // on the right of whoever comes in
        if (free(px, pz)) spot = { x: px, z: pz, y: ground(px, pz), yaw: Math.atan2(dx * dir, dy * dir), reach: (o - e.w / 8) / 10 };
      }
      if (!spot) continue;
      posts.push({ x: spot.x, z: spot.z, r: .3 }); (n.rule === 'lights' ? poles : signs).push({ ...spot, n, arm });
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), size = new THREE.Vector3(1, 1, 1);
    const many = (geo, mat, list, off) => {     // the same thing at every place, moved by `off` in the direction the place faces
      const k = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); k.count = list.length;
      list.forEach((p, i) => { q.setFromAxisAngle(up, p.yaw); const [x, y, z, len = 1] = off(p); at.set(x, y, z).applyQuaternion(q); k.setMatrixAt(i, m.compose(at.set(at.x + p.x, at.y + p.y, at.z + p.z), q, size.set(len, 1, 1))); });
      k.frustumCulled = false; k.castShadow = false; scene.add(k); return k;
    };
    const grey = new THREE.MeshLambertMaterial({ color: 0x4a4d5a }), black = new THREE.MeshLambertMaterial({ color: 0x23252e });
    // facing whoever comes in: +z looks at them, and their lanes are on the +x side of the pole
    many(new THREE.CylinderGeometry(.14, .18, 6, 8).translate(0, 3, 0), grey, poles, () => [0, 0, 0]);
    many(new THREE.BoxGeometry(1, .18, .18).translate(-.5, 0, 0), grey, poles, p => [0, 5.8, 0, p.reach]);
    const heads = poles.flatMap(p => [{ ...p, over: 0, high: 3.4 }, { ...p, over: -p.reach, high: 5.5 }]);
    many(new THREE.BoxGeometry(.8, 2.1, .5), black, heads, h => [h.over, h.high, .1]);
    const lamps = heads.flatMap(h => [0, 1, 2].map(c => ({ ...h, c })));
    const bulbs = many(new THREE.CircleGeometry(.28, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), lamps, l => [l.over, l.high + .65 - l.c * .65, .37]);
    const LIT = [0xff3b2a, 0xffc22a, 0x38e060].map(c => new THREE.Color(c)), DIM = [0x4a1512, 0x4a3a10, 0x123f1c].map(c => new THREE.Color(c));
    let shown = [];
    function update(clock) {
      let changed = false;
      lamps.forEach((l, i) => { const on = 2 - light(l.n, l.arm.axis, clock) === (l.c === 0 ? 2 : l.c === 1 ? 1 : 0); if (shown[i] !== on) { shown[i] = on; changed = true; bulbs.setColorAt(i, (on ? LIT : DIM)[l.c]); } });
      if (changed && bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
    }
    if (signs.length) {
      const face = document.createElement('canvas'); face.width = face.height = 96; const g = face.getContext('2d');
      g.translate(48, 48); g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; g.lineTo(Math.cos(a) * 47, Math.sin(a) * 47); } g.closePath(); g.fillStyle = '#d8342c'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke();
      g.fillStyle = '#fff'; g.font = '800 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 0, 2);
      const map = new THREE.CanvasTexture(face); map.colorSpace = THREE.SRGBColorSpace;
      many(new THREE.CylinderGeometry(.08, .08, 3, 6).translate(0, 1.5, 0), grey, signs, () => [0, 0, 0]);
      many(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshLambertMaterial({ map, transparent: true, alphaTest: .5, side: THREE.DoubleSide }), signs, () => [0, 3.1, .1]);
    }
    update(0);
    return { posts, poles, signs, update };
  }

  return { network, middle, lane, offset, outer, light, paint, make, MID };
})();
