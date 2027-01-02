// Builds whole cities quickly: shapes are written straight into a few large meshes, one per look and per square of land, and
// never exist as objects of their own. Around each thing one may bump into it also keeps what the game needs to know: where
// it stands (`solids`) and how high it is (`tops`). Lengths are world units, heights go from the bottom of a shape.
const MASON = (() => {
  const SQUARE = 240, FINE = 400;        // size of a square of land; from how far away the small things are still drawn
  const canvas = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const dice = seed => { let s = Math.abs(Math.floor(seed * 7919)) % 2147483646 + 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647; r(); r(); return { r, in: (a, b) => a + r() * (b - a), int: (a, b) => a + Math.floor(r() * (b - a + 1)), of: l => l[Math.floor(r() * l.length)], odds: p => r() < p }; };

  // ---------- walls with windows ----------
  // Eight windows across and eight floors up, on a light ground that takes the colour of the building. wide and high: one
  // window with the wall around it, in units. lit: the share of the windows with a light on at night.
  const WALLS = {
    brick:  { wide: 2.4, high: 2.9, lit: .42, face(g, x, y) { g.fillStyle = '#e9e4dc'; g.fillRect(x + 7, y + 5, 18, 22); g.fillStyle = '#56687e'; g.fillRect(x + 9, y + 7, 14, 17); g.fillStyle = '#8fa5bb'; g.fillRect(x + 9, y + 7, 14, 6); g.fillStyle = '#e9e4dc'; g.fillRect(x + 9, y + 14, 14, 2); g.fillStyle = '#cfc8bd'; g.fillRect(x + 5, y + 26, 22, 3); }, glow: [9, 7, 14, 17] },
    office: { wide: 2.6, high: 3, lit: .55, face(g, x, y) { g.fillStyle = '#4f6a86'; g.fillRect(x, y + 8, 32, 17); g.fillStyle = '#86a5c2'; g.fillRect(x, y + 8, 32, 6); g.fillStyle = '#dfe3e8'; g.fillRect(x, y + 8, 3, 17); }, glow: [3, 8, 29, 17] },
    glass:  { wide: 2.6, high: 3, lit: .5, face(g, x, y, r) { const l = 62 + r() * 16; g.fillStyle = `hsl(${203 + r() * 14},${46 + r() * 14}%,${l}%)`; g.fillRect(x, y, 32, 32); g.fillStyle = '#ffffff40'; g.beginPath(); g.moveTo(x + 6, y + 30); g.lineTo(x + 20, y + 3); g.lineTo(x + 27, y + 3); g.lineTo(x + 13, y + 30); g.fill(); g.fillStyle = '#f4f8fb'; g.fillRect(x, y, 2, 32); g.fillRect(x, y + 29, 32, 3); }, glow: [3, 3, 28, 25] },
    condo:  { wide: 3.4, high: 3, lit: .5, face(g, x, y) { g.fillStyle = '#5b89a8'; g.fillRect(x + 2, y + 4, 28, 18); g.fillStyle = '#a5cde2'; g.fillRect(x + 2, y + 4, 28, 6); g.fillStyle = '#fff'; g.fillRect(x + 15, y + 4, 2, 18); g.fillStyle = '#b9d6e4'; g.fillRect(x, y + 18, 32, 8); g.fillStyle = '#fff'; g.fillRect(x, y + 26, 32, 6); }, glow: [3, 5, 26, 13] },
    deco:   { wide: 3, high: 3, lit: .5, face(g, x, y) { g.fillStyle = '#ffffff'; g.fillRect(x, y + 3, 32, 3); g.fillStyle = '#4d7f9a'; g.fillRect(x + 6, y + 9, 20, 15); g.fillStyle = '#9ccfe0'; g.fillRect(x + 6, y + 9, 20, 5); g.fillStyle = '#fff'; g.fillRect(x + 15, y + 9, 2, 15); g.fillStyle = '#0000001c'; g.fillRect(x, y + 27, 32, 2); }, glow: [6, 9, 20, 15] },
    shop:   { wide: 5, high: 3.6, lit: .9, face(g, x, y, r) { g.fillStyle = '#2e3a4b'; g.fillRect(x + 1, y + 5, 30, 27); g.fillStyle = ['#ffe2a8', '#cfe9f4', '#ffd0c0', '#d8f0c8'][Math.floor(r() * 4)]; g.fillRect(x + 2, y + 7, 19, 20); g.fillStyle = '#7f95a8'; g.fillRect(x + 23, y + 7, 7, 25); g.fillStyle = '#ffffff90'; g.fillRect(x + 4, y + 9, 4, 12); for (let i = 0; i < 4; i++) { g.fillStyle = `hsl(${r() * 360},60%,55%)`; g.fillRect(x + 4 + i * 4, y + 20 + r() * 2, 3, 7 - r() * 3); } }, glow: [2, 7, 19, 20] },
  };
  function wall(name) {
    const q = WALLS[name], r = dice(name.length * 31 + name.charCodeAt(0)).r, all = f => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) f(i * 32, j * 32); };
    const map = canvas(256, 256, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); if (name === 'brick') { g.fillStyle = '#0000000f'; for (let y = 0; y < 256; y += 4) g.fillRect(0, y, 256, 1); } all((x, y) => q.face(g, x, y, r)); });
    const emissiveMap = canvas(256, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); const [a, b, w, h] = q.glow; all((x, y) => { if (r() > q.lit) return; g.fillStyle = `hsl(0,0%,${55 + r() * 45}%)`; g.fillRect(x + a, y + b, w, h); }); });
    for (const t of [map, emissiveMap]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshLambertMaterial({ map, emissiveMap, vertexColors: true });
  }

  function make() {
    const looks = { plain: new THREE.MeshLambertMaterial({ vertexColors: true }), fine: null, lamp: new THREE.MeshBasicMaterial({ vertexColors: true }), dot: null };
    looks.fine = looks.plain; looks.dot = looks.lamp;      // the same, for small things
    for (const k in WALLS) looks[k] = wall(k);
    const lots = new Map(), solids = [], tops = [], tint = new THREE.Color(), tints = new Map();
    const rgb = c => { let t = tints.get(c); if (!t) { tint.set(c); tints.set(c, t = [tint.r, tint.g, tint.b]); } return t; };
    let ox = 0, oy = 0, oz = 0, cs = 1, sn = 0, home = '', hushed = false;
    // where the shapes that follow are put: their own middle, and which way they are turned
    function at(x, y, z, yaw = 0) { ox = x; oy = y; oz = z; cs = Math.cos(yaw); sn = Math.sin(yaw); home = Math.floor(x / SQUARE) + ':' + Math.floor(z / SQUARE); hushed = false; return api; }
    // leaves out what is put down here, until the next place
    const hush = () => { hushed = true; return api; };
    const lot = look => { const key = look + ':' + home; let l = lots.get(key); if (!l) lots.set(key, l = { look, home, pos: [], nor: [], col: [], uv: [], idx: [], n: 0 }); return l; };
    function corner(l, x, y, z, nx, ny, nz, c, u, v) { l.pos.push(ox + x * cs + z * sn, oy + y, oz - x * sn + z * cs); l.nor.push(nx * cs + nz * sn, ny, nz * cs - nx * sn); l.col.push(c[0], c[1], c[2]); l.uv.push(u, v); return l.n++; }
    function face(l, c, p, n, uv) { const i = l.n; for (let k = 0; k < 4; k++) corner(l, p[k][0], p[k][1], p[k][2], n[0], n[1], n[2], c, uv ? uv[k][0] : 0, uv ? uv[k][1] : 0); l.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }

    // a box standing on y; on a wall with windows they come out whole, and every building begins somewhere else in the picture
    let shift = 0;
    function box(look, color, x, y, z, w, h, d, lid) {
      const l = lot(look), c = rgb(color), a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h, q = WALLS[look];
      const run = len => { if (!q) return null; const n = Math.max(1, Math.round(len / q.wide)) / 8, m = Math.max(1, Math.round(h / q.high)) / 8, u = (shift = (shift + 3) % 8) / 8, v = (shift * 5 % 8) / 8; return [[u, v], [u + n, v], [u + n, v + m], [u, v + m]]; };
      face(l, c, [[a, y, f], [b, y, f], [b, t, f], [a, t, f]], [0, 0, 1], run(w)); face(l, c, [[b, y, e], [a, y, e], [a, t, e], [b, t, e]], [0, 0, -1], run(w));
      face(l, c, [[b, y, f], [b, y, e], [b, t, e], [b, t, f]], [1, 0, 0], run(d)); face(l, c, [[a, y, e], [a, y, f], [a, t, f], [a, t, e]], [-1, 0, 0], run(d));
      const r = q ? lot('plain') : l; face(r, lid === undefined ? c : rgb(lid), [[a, t, f], [b, t, f], [b, t, e], [a, t, e]], [0, 1, 0]);
      if (y > .6) face(r, c, [[a, y, e], [b, y, e], [b, y, f], [a, y, f]], [0, -1, 0]);
      return api;
    }
    // a round or many-sided thing standing on y; r1 is its radius at the top
    function rod(look, color, x, y, z, r0, r1, h, n = 6, lid) {
      const l = lot(look), c = rgb(color), q = WALLS[look], slope = (r0 - r1) / (h || 1), k = Math.hypot(1, slope), m = q ? Math.max(1, Math.round(h / q.high)) / 8 : 1, step = q ? Math.max(1, Math.round(Math.PI * 2 * r0 / n / q.wide)) / 8 : 1;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, s = Math.sin(a), o = Math.cos(a), s2 = Math.sin(b), o2 = Math.cos(b), j = l.n, flat = n < 7, sm = Math.sin((a + b) / 2), om = Math.cos((a + b) / 2);
        const no = (x, z) => flat ? [sm / k, slope / k, om / k] : [x / k, slope / k, z / k], A = no(s, o), B = no(s2, o2);
        corner(l, x + s * r0, y, z + o * r0, ...A, c, i * step, 0); corner(l, x + s2 * r0, y, z + o2 * r0, ...B, c, (i + 1) * step, 0); corner(l, x + s2 * r1, y + h, z + o2 * r1, ...B, c, (i + 1) * step, m); corner(l, x + s * r1, y + h, z + o * r1, ...A, c, i * step, m);
        l.idx.push(j, j + 1, j + 2, j, j + 2, j + 3);
      }
      if (r1 > .05) { const t = q ? lot('plain') : l, v = lid === undefined ? c : rgb(lid), mid = corner(t, x, y + h, z, 0, 1, 0, v, 0, 0); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, j = corner(t, x + Math.sin(a) * r1, y + h, z + Math.cos(a) * r1, 0, 1, 0, v, 0, 0); if (i) t.idx.push(mid, j - 1, j); } }
      return api;
    }
    // a ball around (x, y, z); squash makes it flat or tall, from cuts it off below
    function ball(look, color, x, y, z, r, squash = 1, n = 8, from = -1) {
      const l = lot(look), c = rgb(color), m = Math.max(3, n >> 1), rows = [], low = Math.acos(Math.max(-1, Math.min(1, from)));
      for (let j = 0; j <= m; j++) { const v = Math.PI - low + low * j / m, s = Math.sin(v), o = -Math.cos(v); rows.push([]); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; rows[j].push(corner(l, x + Math.sin(a) * s * r, y + o * r * squash, z + Math.cos(a) * s * r, Math.sin(a) * s, o, Math.cos(a) * s, c, 0, 0)); } }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) l.idx.push(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j][i], rows[j + 1][i + 1], rows[j + 1][i]);
      return api;
    }
    // a roof with two slopes, its ridge along x, or a tent with four of them
    function gable(look, color, x, y, z, w, h, d, ends = color) {
      const l = lot(look), c = rgb(color), e = rgb(ends), a = x - w / 2, b = x + w / 2, f = z + d / 2, g = z - d / 2, t = y + h, k = Math.hypot(h, d / 2), ny = d / 2 / k, nz = h / k;
      face(l, c, [[a, y, f], [b, y, f], [b, t, z], [a, t, z]], [0, ny, nz]); face(l, c, [[b, y, g], [a, y, g], [a, t, z], [b, t, z]], [0, ny, -nz]);
      for (const [q, n, s] of [[b, 1, 1], [a, -1, -1]]) { const i = l.n; corner(l, q, y, z + s * d / 2, n, 0, 0, e, 0, 0); corner(l, q, y, z - s * d / 2, n, 0, 0, e, 0, 0); corner(l, q, t, z, n, 0, 0, e, 0, 0); l.idx.push(i, i + 1, i + 2); }
      return api;
    }
    const tent = (look, color, x, y, z, w, h, d) => { const l = lot(look), c = rgb(color), p = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]]; for (let i = 0; i < 4; i++) { const [a, b] = p[i], [e, f] = p[(i + 1) % 4], side = i % 2 ? w / 2 : d / 2, k = Math.hypot(h, side), n = i % 2 ? [Math.sign(a) * h / k, side / k, 0] : [0, side / k, Math.sign(b) * h / k], j = l.n; corner(l, x + a, y, z + b, ...n, c, 0, 0); corner(l, x + e, y, z + f, ...n, c, 0, 0); corner(l, x, y + h, z, ...n, c, 0, 0); l.idx.push(j, j + 1, j + 2); } return api; };
    // a thin rod from one place to another
    function beam(look, color, [x0, y0, z0], [x1, y1, z1], r, n = 4, r1 = r) {
      const l = lot(look), c = rgb(color), dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dx, dy, dz) || 1, t = [dx / len, dy / len, dz / len], up = Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
      let u = [up[1] * t[2] - up[2] * t[1], up[2] * t[0] - up[0] * t[2], up[0] * t[1] - up[1] * t[0]]; const ul = Math.hypot(...u); u = u.map(v => v / ul); const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], start = l.n;
      for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, s = Math.sin(a), o = Math.cos(a), q = [0, 1, 2].map(k => u[k] * o + v[k] * s); corner(l, x0 + q[0] * r, y0 + q[1] * r, z0 + q[2] * r, ...q, c, 0, 0); corner(l, x1 + q[0] * r1, y1 + q[1] * r1, z1 + q[2] * r1, ...q, c, 0, 0); if (i) { const j = start + i * 2; l.idx.push(j - 2, j, j + 1, j - 2, j + 1, j - 1); } }
      return api;
    }
    // a flat piece seen from both sides, as a leaf or a flag is
    function leaf(look, color, a, b, c, d) { const l = lot(look), k = rgb(color), n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])], m = Math.hypot(...n) || 1, u = n.map(v => v / m); face(l, k, [a, b, c, d], u); face(l, k, [d, c, b, a], [-u[0], Math.abs(u[1]), -u[2]]); return api; }
    // a picture from a sheet of them, facing +z (turn: a quarter turn each); uv: [x0, y0, x1, y1] of 0..1, from the top
    function panel(look, x, y, z, w, h, uv, turn = 0, color = 0xffffff) {
      const a = turn * Math.PI / 2, s = Math.sin(a), o = Math.cos(a), p = [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([u, v]) => [x + u * o, y + v, z - u * s]), [u0, v0, u1, v1] = uv;
      face(lot(look), rgb(color), p, [s, 0, o], [[u0, 1 - v1], [u1, 1 - v1], [u1, 1 - v0], [u0, 1 - v0]]); return api;
    }
    // a piece of road or ramp, from y0 at z0 to y1 at z1 on top, `thick` deep
    function slab(look, color, x0, x1, z0, y0, z1, y1, thick) {
      const l = lot(look), c = rgb(color), k = Math.hypot(z1 - z0, y1 - y0) || 1, ny = (z1 - z0) / k, nz = -(y1 - y0) / k, a = y0 - thick, b = y1 - thick;
      face(l, c, [[x0, y1, z1], [x1, y1, z1], [x1, y0, z0], [x0, y0, z0]], [0, ny, nz]); face(l, c, [[x0, a, z0], [x1, a, z0], [x1, b, z1], [x0, b, z1]], [0, -ny, -nz]);
      face(l, c, [[x1, b, z1], [x1, a, z0], [x1, y0, z0], [x1, y1, z1]], [1, 0, 0]); face(l, c, [[x0, a, z0], [x0, b, z1], [x0, y1, z1], [x0, y0, z0]], [-1, 0, 0]);
      face(l, c, [[x0, b, z1], [x1, b, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]); face(l, c, [[x1, a, z0], [x0, a, z0], [x0, y0, z0], [x1, y0, z0]], [0, 0, -1]); return api;
    }
    // nobody gets through a block of w by d, or into a circle; h is how high it is for whoever flies
    function solid(x, z, w, d, h, y) { const wx = ox + x * cs + z * sn, wz = oz - x * sn + z * cs, hx = (Math.abs(w * cs) + Math.abs(d * sn)) / 2, hz = (Math.abs(w * sn) + Math.abs(d * cs)) / 2; solids.push({ x: wx, z: wz, hx, hz, ...(y !== undefined && { y }) }); if (h) tops.push([wx - hx, wx + hx, wz - hz, wz + hz, oy + h]); return api; }
    function post(x, z, r, h) { if (hushed) return api; const wx = ox + x * cs + z * sn, wz = oz - x * sn + z * cs; solids.push({ x: wx, z: wz, r }); if (h) tops.push([wx - r, wx + r, wz - r, wz + r, oy + h]); return api; }
    const high = (x, z, w, d, h) => { solid(x, z, w, d, h); solids.pop(); return api; };

    // Things there are hundreds of, as trees and lamps, are made once: `stamp` describes one, `put` sets one down where `at` is.
    // far: from how far away they are still drawn.
    const stamps = new Map(), places = new Map();
    function stamp(name, far, build) {
      const keep = [ox, oy, oz, cs, sn, home]; at(0, 0, 0); home = '*' + name; build(); [ox, oy, oz, cs, sn, home] = keep;
      const parts = []; for (const [k, l] of lots) if (l.home === '*' + name) { parts.push([looks[l.look], shape(l)]); lots.delete(k); } stamps.set(name, { far, parts }); return api;
    }
    function put(name, x = 0, z = 0, size = 1, yaw = 0, color = 0xffffff, tall = size) {
      if (hushed) return api;
      const key = name + '|' + home; if (!places.has(key)) places.set(key, []); places.get(key).push([ox + x * cs + z * sn, oy, oz - x * sn + z * cs, Math.atan2(sn, cs) + yaw, size, tall, color]); return api;
    }
    function shape(l) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(l.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(l.nor), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(l.col), 3));
      if (looks[l.look].map) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(l.uv), 2)); g.setIndex(new THREE.BufferAttribute(l.n > 65535 ? new Uint32Array(l.idx) : new Uint16Array(l.idx), 1)); g.computeBoundingSphere(); return g;
    }

    // everything that was put down becomes meshes; returns how to draw fewer of them when they are far away
    function finish(scene) {
      const small = [];
      for (const l of lots.values()) {
        if (!l.n) continue;
        const m = new THREE.Mesh(shape(l), looks[l.look]), basic = looks[l.look].isMeshBasicMaterial; m.castShadow = m.receiveShadow = !basic; m.userData.ground = true; m.matrixAutoUpdate = false; scene.add(m);   // `ground`: its height is known already
        if (l.look === 'fine' || l.look === 'dot') { const [x, z] = l.home.split(':').map(v => (+v + .5) * SQUARE); m.visible = false; small.push([m, x, z, FINE]); }
      }
      lots.clear();
      const d = new THREE.Object3D(), c = new THREE.Color(); d.rotation.order = 'YXZ';
      for (const [key, all] of places) {
        const [name, where] = key.split('|'), [x, z] = where.split(':').map(v => (+v + .5) * SQUARE), { far, parts } = stamps.get(name);
        for (const [look, geo] of parts) {
          const m = new THREE.InstancedMesh(geo, look, all.length); all.forEach(([px, py, pz, yaw, size, tall, color], i) => { d.position.set(px, py, pz); d.rotation.y = yaw; d.scale.set(size, tall, size); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (!look.isMeshBasicMaterial) m.setColorAt(i, c.set(color)); });
          m.computeBoundingSphere(); m.castShadow = m.receiveShadow = !look.isMeshBasicMaterial; m.userData.ground = true; m.matrixAutoUpdate = false; m.visible = false; scene.add(m); small.push([m, x, z, far]);
        }
      }
      places.clear();
      return { small, near(o) { for (const [m, x, z, far] of small) m.visible = Math.max(Math.abs(o.x - x), Math.abs(o.z - z)) < SQUARE / 2 + far * .55 && (o.y || 0) < 160; } };
    }
    const api = { at, hush, box, rod, ball, gable, tent, beam, leaf, panel, slab, solid, post, high, stamp, put, parts: name => stamps.get(name).parts, finish, looks, solids, tops };
    return api;
  }
  return { make, dice, canvas, WALLS };
})();
