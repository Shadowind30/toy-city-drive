// Shallow and deep water. Along every shore there is a strip one can wade through, and that vehicles struggle through; then the
// bottom drops away: walkers swim there, and a car sinks like a stone until the tow truck pulls it out (see `haul` in game.js).
// Everything here comes from one chart of depths, made from the masks that tell water from land, so that what looks shallow is.
// Depths are 0 at the shore, 1 where it gets deep, and grow on from there. Positions are "rug pixels" (10 px = 1 world unit).
const WATER = (() => {
  const CELL = 20, BASE = '#a9cbe0', DEEP = '#4f93c4', MOST = 250 / 60;
  // how many world units it is from the shore to the deep: a good walk at the sea, a few steps in rivers and lakes, one in a pool
  const SEA = 11, INLAND = 5, POOL = 1.3;
  let X0 = 0, Y0 = 0, nx = 0, ny = 0, field = null;

  // B: the whole world; sheets: { x0, y0, w, h, data } with a byte for every 4 by 4 pixels, later ones on top of earlier ones
  function chart(B, sheets) {
    X0 = B.x0; Y0 = B.y0; nx = Math.ceil((B.x1 - B.x0) / CELL); ny = Math.ceil((B.y1 - B.y0) / CELL);
    const n = nx * ny, kind = new Uint8Array(n).fill(1), d = new Float32Array(n), mouth = new Float32Array(n);   // 0 land, 1 sea, 2 inland, 3 pool, 4 a pier, which stands in deep water
    for (const s of sheets) {
      const i0 = Math.max(0, Math.round((s.x0 - X0) / CELL)), i1 = Math.min(nx, Math.round((s.x0 + s.w * 4 - X0) / CELL)), j0 = Math.max(0, Math.round((s.y0 - Y0) / CELL)), j1 = Math.min(ny, Math.round((s.y0 + s.h * 4 - Y0) / CELL));
      for (let j = j0; j < j1; j++) { const row = Math.min(s.h - 1, Math.max(0, Math.floor((Y0 + (j + .5) * CELL - s.y0) / 4))) * s.w; for (let i = i0; i < i1; i++) { const v = s.data[row + Math.min(s.w - 1, Math.max(0, Math.floor((X0 + (i + .5) * CELL - s.x0) / 4)))]; kind[j * nx + i] = v & 2 ? v & 4 ? v & 8 ? 3 : 2 : 1 : v & 4 ? 4 : 0; } }
    }
    for (let k = 0; k < n; k++) { d[k] = kind[k] ? 1e4 : 0; mouth[k] = kind[k] === 2 ? 0 : 1e4; }
    spread(d); spread(mouth); field = new Uint8Array(n);
    for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) {
      const what = kind[k]; if (!what) continue;
      // the beach is not equally wide everywhere, and narrows towards the mouth of a river
      const wide = SEA * (1 + .28 * Math.sin(i * .11 + Math.sin(j * .07) * 2) * Math.cos(j * .09)), reach = what === 3 ? POOL : what === 2 ? INLAND : INLAND + (wide - INLAND) * Math.min(1, mouth[k] / 9);
      field[k] = Math.min(250, Math.max(.05, (d[k] * CELL / 10 - 1) / reach) * 60);
    }
    // smoother edges where the strips are narrow
    const own = field.slice(); for (let j = 1; j < ny - 1; j++) for (let i = 1, k = j * nx + 1; i < nx - 1; i++, k++) if (kind[k] === 2) field[k] = (own[k] * 4 + (own[k - 1] + own[k + 1] + own[k - nx] + own[k + nx]) * 2 + own[k - nx - 1] + own[k - nx + 1] + own[k + nx - 1] + own[k + nx + 1]) / 16;
  }
  // how many cells it is to the nearest one that holds 0
  function spread(d) {
    const D = Math.SQRT2;
    for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) { let v = d[k]; if (!v) continue; if (i && d[k - 1] + 1 < v) v = d[k - 1] + 1; if (j) { const u = k - nx; if (d[u] + 1 < v) v = d[u] + 1; if (i && d[u - 1] + D < v) v = d[u - 1] + D; if (i < nx - 1 && d[u + 1] + D < v) v = d[u + 1] + D; } d[k] = v; }
    for (let j = ny - 1, k = nx * ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--, k--) { let v = d[k]; if (!v) continue; if (i < nx - 1 && d[k + 1] + 1 < v) v = d[k + 1] + 1; if (j < ny - 1) { const u = k + nx; if (d[u] + 1 < v) v = d[u] + 1; if (i && d[u - 1] + D < v) v = d[u - 1] + D; if (i < nx - 1 && d[u + 1] + D < v) v = d[u + 1] + D; } d[k] = v; }
  }
  const cell = (i, j) => i < 0 || j < 0 || i >= nx || j >= ny ? MOST : field[j * nx + i] / 60;
  function depth(px, py) {
    if (!field) return 0;
    const u = (px - X0) / CELL - .5, v = (py - Y0) / CELL - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    return (cell(i, j) * (1 - a) + cell(i + 1, j) * a) * (1 - b) + (cell(i, j + 1) * (1 - a) + cell(i + 1, j + 1) * a) * b;
  }

  // ---------- painting ----------
  // depth, colour and how much it covers what is painted below; the step at 1 is the edge of the deep
  const WARM = [[0, 168, 230, 222, 0], [.12, 160, 230, 222, .5], [.5, 134, 218, 220, .8], [.92, 116, 204, 218, .88], [1.14, 92, 166, 208, .94], [2.1, 79, 147, 196, 1]];
  const COLD = WARM.map(([f, r, g, b, a]) => f < 1 ? [f, r + 22, g - 2, b + 18, a] : [f, r, g, b, a]);
  const inks = [WARM, COLD].map(steps => { const ink = new Uint8ClampedArray(251 * 4); for (let n = 0; n <= 250; n++) { const f = n / 60, k = Math.max(1, steps.findIndex(s => s[0] >= f)), q = f >= steps[5][0] ? steps[5] : steps[k], p = f >= steps[5][0] ? steps[5] : steps[k - 1], t = q === p ? 0 : (f - p[0]) / (q[0] - p[0]); for (let c = 0; c < 4; c++) ink[n * 4 + c] = (p[c + 1] + (q[c + 1] - p[c + 1]) * t) * (c === 3 ? 255 : 1); } return ink; });
  // over what has been painted of the box [x0, y0, x1, y1]
  function shade(ctx, [x0, y0, x1, y1], cold = false) {
    if (!field) return;
    const i0 = Math.floor((x0 - X0) / CELL) - 1, j0 = Math.floor((y0 - Y0) / CELL) - 1, w = Math.ceil((x1 - X0) / CELL) + 1 - i0, h = Math.ceil((y1 - Y0) / CELL) + 1 - j0, c = document.createElement('canvas'), ink = inks[cold ? 1 : 0]; c.width = w; c.height = h;
    const k = c.getContext('2d'), img = k.createImageData(w, h), out = img.data;
    for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 4) { const a = i + i0, b = j + j0, n = (a < 0 || b < 0 || a >= nx || b >= ny ? 250 : field[b * nx + a]) * 4; out[o] = ink[n]; out[o + 1] = ink[n + 1]; out[o + 2] = ink[n + 2]; out[o + 3] = ink[n + 3]; }
    k.putImageData(img, 0, 0); ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c, X0 + i0 * CELL, Y0 + j0 * CELL, w * CELL, h * CELL); ctx.restore(); c.width = c.height = 0;
  }
  // the open sea round the painted sheets, in the same colours, so that nobody sees where they end
  function open(B) {
    const c = document.createElement('canvas'), w = B.x1 - B.x0, h = B.y1 - B.y0, k = 1 / 32; c.width = Math.round(w * k); c.height = Math.round(h * k);
    const g = c.getContext('2d'); g.fillStyle = BASE; g.fillRect(0, 0, c.width, c.height); g.scale(c.width / w, c.height / h); g.translate(-B.x0, -B.y0); shade(g, [B.x0, B.y0, B.x1, B.y1]);
    g.lineWidth = 200; g.strokeStyle = DEEP; g.strokeRect(B.x0, B.y0, w, h);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; map.onUpdate = () => { c.width = c.height = 1; }; return map;
  }

  // ---------- the tow truck ----------
  // g: { scene, ground(x, z), sfx, near(o) }. Times are in seconds after the car went under.
  const COMES = .7, THERE = 2, PULLS = 2.4, OUT = 4.8, GONE = 7.6, AWAY = 20;
  function tow(g) {
    const trucks = new Map(), ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, mat = (color, glow) => new THREE.MeshLambertMaterial({ color, ...(glow && { emissive: glow }) }), yellow = mat(0xffb81c), white = mat(0xf4f4f4), dark = mat(0x2b2d36), pane = mat(0x6fb6d8), A = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    function build() {
      const m = new THREE.Group(), box = (w, h, l, c, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), c); b.position.set(x, y, z); b.castShadow = true; m.add(b); return b; };
      box(2.5, .5, 5.8, dark, 0, .75, 0); box(2.5, 1.1, 3, yellow, 0, 1.4, -1.3); box(2.5, .28, 3.02, white, 0, 1.5, -1.3); box(2.5, 1.1, 1, yellow, 0, 1.4, 2.4); box(2.4, 1.9, 1.7, yellow, 0, 1.85, 1.1); box(2.45, .75, 1.2, pane, 0, 2.3, 1.15); box(2.1, .7, .1, pane, 0, 2.3, 1.97);
      const boom = box(.35, .35, 4, dark, 0, 2.9, -2); boom.rotation.x = .45; box(.4, 1.5, .4, dark, 0, 2.4, -.9);
      const lamp = box(1.5, .28, .35, new THREE.MeshBasicMaterial({ color: 0xff9a1f }), 0, 2.95, 1.1), wheels = []; for (const x of [-1.2, 1.2]) for (const z of [-1.8, 1.9]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .45, 14).rotateZ(Math.PI / 2), dark); w.position.set(x, .62, z); m.add(w); wheels.push(w); }
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1, 6), new THREE.MeshLambertMaterial({ color: 0x3a3d48 })), hook = new THREE.Mesh(new THREE.TorusGeometry(.22, .08, 6, 12), dark);
      m.userData = { whole: true, lamp, wheels, rope, hook }; rope.visible = hook.visible = m.visible = false; g.scene.add(m, rope, hook); return m;
    }
    return {
      OUT, PULLS,
      // at: where it stands, { x, z, yaw }, looking away from the water; car(): the mesh it pulls, or null
      call(key, at, car) { let q = trucks.get(key); if (!q) { q = { mesh: build() }; trucks.set(key, q); } Object.assign(q, { t: 0, at, car, beeped: 0, far: 0 }); },
      drop(key) { const q = trucks.get(key); if (q && q.t < OUT) q.t = OUT; },
      busy: key => trucks.has(key) && trucks.get(key).t < OUT,
      update(dt) {
        for (const q of trucks.values()) {
          const m = q.mesh, u = m.userData; if (q.t > GONE) { m.visible = u.rope.visible = u.hook.visible = false; continue; }
          q.t += dt; const t = q.t, { x, z, yaw } = q.at;
          // it backs in, stands while it pulls, and drives off
          const far = t < THERE ? AWAY * (1 - ease((t - COMES) / (THERE - COMES))) : t > OUT ? 46 * ((t - OUT) / (GONE - OUT)) ** 2 : 0, px = x + Math.sin(yaw) * far, pz = z + Math.cos(yaw) * far;
          m.visible = t > COMES; m.position.set(px, g.ground(px, pz) + (t > PULLS && t < OUT ? Math.random() * .04 : 0), pz); m.rotation.set(0, yaw, 0); m.scale.setScalar(Math.min(1, (t - COMES) * 4, (GONE - t) * 3) || .01);
          for (const w of u.wheels) w.rotation.x += (far - q.far) / .62; q.far = far; u.lamp.visible = Math.floor(t * 5) % 2 === 0;
          if (t > COMES && t < THERE && t - q.beeped > .38 && g.near(q.at)) { q.beeped = t; g.sfx.beep(false); }
          const car = t > THERE && t < OUT && q.car(); u.rope.visible = u.hook.visible = !!car;
          if (car) {
            A.set(0, 3.7, -3.8).applyMatrix4(m.matrixWorld.compose(m.position, m.quaternion, m.scale)); Z.set(Math.sin(car.rotation.y) * 1.9, .7, Math.cos(car.rotation.y) * 1.9).add(car.position); const slack = Math.min(1, (t - THERE) / (PULLS - THERE)); Z.lerpVectors(A, Z, slack);
            u.hook.position.copy(Z); u.rope.position.copy(A).lerp(Z, .5); u.rope.scale.y = Math.max(.01, A.distanceTo(Z)); u.rope.quaternion.setFromUnitVectors(UP, Z.sub(A).normalize());
          }
        }
      },
    };
  }
  return { BASE, DEEP, chart, depth, shade, open, tow };
})();
