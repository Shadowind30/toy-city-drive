// The minimap, zoom, and a route along the roads to wherever the player taps on the bird view.
const NAV = (() => {
  // ---------- the road network ----------
  const STEP = 30, CELL = 120;
  const nodes = [];
  function network() {
    const grid = new Map();
    MAP.roads.concat({ w: 110, p: VIADUCT.line, raised: true }).forEach((road, id) => {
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

  // shortest way from one point to another, as rug pixels
  function route(ax, ay, bx, by) {
    if (!nodes.length) network();
    const from = closest(ax, ay), to = closest(bx, by);
    const dist = new Map([[from, 0]]), prev = new Map(), heap = [[0, from]];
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
      if (n === to) break;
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

  // ---------- the minimap ----------
  const SCALE = .16; // picture pixels per rug pixel
  let picture;
  function draw(canvas, who, path, target, span) {
    const b = CITY.bounds;
    if (!picture) {
      picture = document.createElement('canvas');
      picture.width = (b.x1 - b.x0) * SCALE; picture.height = (b.y1 - b.y0) * SCALE;
      const g = picture.getContext('2d');
      g.scale(SCALE, SCALE); g.translate(-b.x0, -b.y0); MAP.paint(g);
    }
    const g = canvas.getContext('2d'), size = canvas.width, k = size / span;
    const px = who.x * 10 + MAP.W / 2, py = who.z * 10 + MAP.H / 2;
    g.fillStyle = '#a9cbe0'; g.fillRect(0, 0, size, size);
    g.save();
    g.translate(size / 2, size / 2); g.scale(k, k); g.translate(-px, -py);
    g.drawImage(picture, b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    g.beginPath(); VIADUCT.line.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.strokeStyle = '#5b5e70'; g.lineWidth = 110; g.stroke();
    if (path.length) {
      g.beginPath(); path.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
      g.strokeStyle = '#e0218a'; g.lineWidth = 5 / k; g.lineJoin = 'round'; g.stroke();
    }
    if (target) { g.beginPath(); g.arc(target[0], target[1], 7 / k, 0, 7); g.fillStyle = '#e0218a'; g.fill(); }
    g.restore();
    // the player: an arrow pointing where they face
    g.translate(size / 2, size / 2); g.rotate(Math.PI - who.yaw);
    g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath();
    g.fillStyle = '#ffcf33'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#14233a'; g.stroke();
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { route, draw };
})();
