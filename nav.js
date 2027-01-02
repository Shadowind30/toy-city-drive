// The minimap, the map screen, and a route along the roads to wherever the player taps on the map.
const NAV = (() => {
  // ---------- the road network ----------
  const STEP = 30, CELL = 120;
  const nodes = [];
  function network() {
    const grid = new Map();
    MAP.roads.concat(...[VIADUCT.line, ...VIADUCT.more].map(p => ({ w: 110, p, raised: true })), { w: 110, p: MOUNTAIN.tunnel, raised: true }).forEach((road, id) => {
      // the same smoothed curve the road is painted with
      const p = road.p, path = new THREE.Path();
      path.moveTo(...p[0]);
      for (let i = 1; i < p.length - 1; i++) path.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
      path.lineTo(...p[p.length - 1]);
      let last = null;
      const points = path.getSpacedPoints(Math.max(1, Math.ceil(path.getLength() / STEP)));
      for (const [i, v] of points.entries()) {
        // a raised road only meets the others at its two ends
        const n = { x: v.x, y: v.y, id, w: road.w, near: [], shut: road.raised && i > 0 && i < points.length - 1 };
        if (last) { n.near.push(last); last.near.push(n); }
        nodes.push(n); last = n;
      }
    });
    // join roads where their tarmac overlaps
    const key = (x, y) => x + ',' + y;
    for (const n of nodes) {
      const gx = Math.floor(n.x / CELL), gy = Math.floor(n.y / CELL);
      for (let x = gx - 1; x <= gx + 1; x++) for (let y = gy - 1; y <= gy + 1; y++) {
        for (const o of grid.get(key(x, y)) || []) {
          if (!o.shut && !n.shut && o.id !== n.id && Math.hypot(o.x - n.x, o.y - n.y) < (o.w + n.w) * .4) { n.near.push(o); o.near.push(n); }
        }
      }
      (grid.get(key(gx, gy)) || grid.set(key(gx, gy), []).get(key(gx, gy))).push(n);
    }
  }
  const closest = (x, y) => nodes.reduce((best, n) => Math.hypot(n.x - x, n.y - y) < Math.hypot(best.x - x, best.y - y) ? n : best);

  const all = () => { if (!nodes.length) network(); return nodes; };
  // how far it is by road from a point to every other place: from each piece of road to its distance in rug pixels
  function reach(x, y) { const far = new Map(); route(x, y, x, y, far); return far; }

  // shortest way from one point to another, as rug pixels; with `far` it goes on until everything has been reached
  function route(ax, ay, bx, by, far) {
    if (!nodes.length) network();
    const from = closest(ax, ay), to = closest(bx, by);
    const dist = far || new Map(); dist.set(from, 0);
    const prev = new Map(), heap = [[0, from]];
    const push = item => { heap.push(item); for (let i = heap.length - 1; i > 0;) { const up = (i - 1) >> 1; if (heap[up][0] <= heap[i][0]) break; [heap[up], heap[i]] = [heap[i], heap[up]]; i = up; } };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0;;) {
          let c = i * 2 + 1; if (c >= heap.length) break;
          if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
          if (heap[i][0] <= heap[c][0]) break;
          [heap[i], heap[c]] = [heap[c], heap[i]]; i = c;
        }
      }
      return top;
    };
    while (heap.length) {
      const [d, n] = pop();
      if (n === to && !far) break;
      if (d > dist.get(n)) continue;
      for (const m of n.near) {
        const next = d + Math.hypot(m.x - n.x, m.y - n.y);
        if (next < (dist.get(m) ?? Infinity)) { dist.set(m, next); prev.set(m, n); push([next, m]); }
      }
    }
    if (from !== to && !prev.has(to)) return [];
    const path = [];
    for (let n = to; n; n = prev.get(n)) path.unshift([n.x, n.y]);
    return path;
  }

  // ---------- drawing ----------
  const SCALE = .25; // picture pixels per rug pixel
  let picture;
  function island() {
    if (picture) return picture;
    const b = CITY.bounds;
    picture = document.createElement('canvas');
    picture.width = (b.x1 - b.x0) * SCALE; picture.height = (b.y1 - b.y0) * SCALE;
    const g = picture.getContext('2d');
    g.scale(SCALE, SCALE); g.translate(-b.x0, -b.y0); MAP.paint(g, true);
    g.beginPath(); for (const l of [VIADUCT.line, ...VIADUCT.more]) l.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.strokeStyle = '#5b5e70'; g.lineWidth = 110; g.stroke();
    g.beginPath(); MOUNTAIN.tunnel.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.strokeStyle = '#4a4d5a'; g.lineWidth = 80; g.setLineDash([120, 80]); g.stroke();
    // the railway where it runs raised, which the ground picture leaves out
    g.beginPath();
    RAILWAY.dots(3).forEach((v, i, all) => { if (i && v[2] >= .6) { g.moveTo(all[i - 1][0], all[i - 1][1]); g.lineTo(v[0], v[1]); } });
    g.strokeStyle = '#6b6e7c'; g.lineWidth = 34; g.setLineDash([]); g.stroke();
    g.strokeStyle = '#d5d6de'; g.lineWidth = 14; g.setLineDash([12, 18]); g.stroke(); g.setLineDash([]);
    g.beginPath(); WEST.line.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.strokeStyle = '#c23b30'; g.lineWidth = 22; g.stroke(); g.setLineDash([]);
    return picture;
  }
  // draws the island with rug pixel (cx, cy) in the middle, k screen pixels to a rug pixel
  function draw(canvas, { cx, cy, k, who, path, target, star, friends = [], places = [], towns = [], net, dot = 1 }) {
    const b = CITY.bounds, g = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
    const sx = x => w / 2 + (x - cx) * k, sy = y => h / 2 + (y - cy) * k;
    g.fillStyle = WATER.DEEP; g.fillRect(0, 0, w, h);
    g.drawImage(island(), sx(b.x0), sy(b.y0), (b.x1 - b.x0) * k, (b.y1 - b.y0) * k);
    for (const c of CITIES.list) { const [x0, y0, x1, y1] = c.region; if (sx(x0) < w && sx(x1) > 0 && sy(y0) < h && sy(y1) > 0) g.drawImage(CITIES.picture(c), sx(x0), sy(y0), (x1 - x0) * k, (y1 - y0) * k); }
    for (const q of CITIES.BRIDGES) { g.beginPath(); g.moveTo(sx(q.x), sy(q.y0)); g.lineTo(sx(q.x), sy(q.y1)); g.strokeStyle = '#5b5e70'; g.lineWidth = 110 * k; g.stroke(); }
    // public transport. From far away only what goes from one city to another is drawn, from nearby the lines inside the cities as well
    const wide = k / dot < .075, lane = (pts, colour, width, dash = [], shut = false, step = 1) => { g.beginPath(); for (let i = 0; i < pts.length; i += step) i ? g.lineTo(sx(pts[i][0]), sy(pts[i][1])) : g.moveTo(sx(pts[0][0]), sy(pts[0][1])); if (shut) g.closePath(); g.setLineDash(dash.map(v => v * dot)); g.strokeStyle = colour; g.lineWidth = width * dot; g.stroke(); g.setLineDash([]); };
    if (net) {
      g.lineJoin = 'round';
      for (const l of net.sea) lane(l, '#ffffff', 1.8, [5, 5]);
      for (const l of net.air) if (wide) lane(l.pts, l.css, 1.8, [2, 4]);
      g.globalAlpha = .8;
      if (!wide) for (const l of net.metros) { lane(l.pts, '#ffffff', 5, [], true); lane(l.pts, l.css, 3, [7, 3], true); }
      for (const l of net.lines) if (!wide || l.level === 'interstate') lane(l.pts, l.css, 2.5, [], true, 3);
      g.globalAlpha = 1;
      lane(net.rail, '#3d3a47', wide ? 4.5 : 6, [], true); lane(net.rail, '#f2b020', wide ? 1.8 : 2.4, [5, 4], true);
      lane(net.express, '#14507a', wide ? 5 : 7, [], true); lane(net.express, '#ffffff', wide ? 2 : 3, [], true);
      const small = k / dot < .12; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${11 * dot}px system-ui, sans-serif`;
      if (!wide) for (const [x, y, css, n] of net.stops) { g.beginPath(); g.arc(sx(x), sy(y), (small ? 4 : 9) * dot, 0, 7); g.fillStyle = css; g.fill(); g.lineWidth = 1.5 * dot; g.strokeStyle = '#fff'; g.stroke(); if (!small) { g.fillStyle = '#fff'; g.fillText(n, sx(x), sy(y) + dot); } }
    }
    if (path.length) {
      g.beginPath(); path.forEach(([x, y], i) => i ? g.lineTo(sx(x), sy(y)) : g.moveTo(sx(x), sy(y)));
      g.strokeStyle = '#e0218a'; g.lineWidth = 5 * dot; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke();
    }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${15 * dot}px system-ui, sans-serif`;
    // the first ones in the list matter most: a place that would cover one of those waits until the map is closer
    const shown = [];
    if (wide) {
      g.font = `800 ${13 * dot}px system-ui, sans-serif`; g.lineJoin = 'round';
      for (const [x, y, name] of towns) { const a = sx(x), b = sy(y), half = g.measureText(name).width / 2; g.lineWidth = 4 * dot; g.strokeStyle = '#14233a'; g.strokeText(name, a, b); g.fillStyle = '#fff'; g.fillText(name, a, b); for (let u = -half; u <= half; u += 9 * dot) shown.push([a + u, b]); }
      g.font = `${15 * dot}px system-ui, sans-serif`;
    }
    for (const [x, y, icon, urban, gold] of places) {
      if (wide && urban) continue;
      const a = sx(x), b = sy(y); if (a < -20 * dot || a > w + 20 * dot || b < -20 * dot || b > h + 20 * dot || shown.some(([u, v]) => Math.hypot(u - a, v - b) < 21 * dot)) continue;
      shown.push([a, b]); g.beginPath(); g.arc(a, b, 13 * dot, 0, 7); g.fillStyle = '#fff'; g.fill();
      if (gold) { g.lineWidth = 3 * dot; g.strokeStyle = '#ffb400'; g.stroke(); }
      g.fillStyle = '#14233a'; g.fillText(icon, a, b + dot);
    }
    if (target) { g.beginPath(); g.arc(sx(target[0]), sy(target[1]), 7 * dot, 0, 7); g.fillStyle = '#e0218a'; g.fill(); }
    // the star of a chase, held at the edge like the friends when it is further away
    if (star) {
      const m = 15 * dot, x = Math.max(m, Math.min(w - m, sx(star[0]))), y = Math.max(m, Math.min(h - m, sy(star[1])));
      g.beginPath(); g.arc(x, y, 14 * dot, 0, 7); g.fillStyle = '#14233a'; g.fill(); g.lineWidth = 3 * dot; g.strokeStyle = '#ffcf33'; g.stroke(); g.fillText('⭐', x, y + dot);
    }
    // the players: arrows pointing where they face, the friends' held at the edge when further away
    const arrow = (o, color, x, y) => {
      g.save();
      g.translate(x, y); g.rotate(Math.PI - o.yaw); g.scale(dot, dot);
      g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath();
      g.fillStyle = color; g.fill(); g.lineWidth = 2; g.strokeStyle = '#14233a'; g.stroke();
      g.restore();
    };
    const px = o => sx(o.x * 10 + MAP.W / 2), py = o => sy(o.z * 10 + MAP.H / 2), rim = 16 * dot;
    for (const friend of friends) arrow(friend, friend.color, Math.max(rim, Math.min(w - rim, px(friend))), Math.max(rim, Math.min(h - rim, py(friend))));
    arrow(who, '#ffcf33', px(who), py(who));
  }

  return { route, reach, nodes: all, draw };
})();
