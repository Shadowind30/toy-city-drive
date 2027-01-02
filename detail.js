// Less to draw from high up: a long baseball hit is watched from above, with the whole map in the picture. The higher the camera, the
// fewer of the small things are drawn, those that would only be a few pixels wide, and flat land is made of large pieces. Nothing in the
// game itself changes: things stay where they are, only this camera does not look at them.
const DETAIL = (() => {
  // from this height up, things with a smaller radius than this are left out
  const STEPS = [[260, .6], [460, 1.1], [720, 1.8]];
  const levelAt = y => { let n = 0; while (n < STEPS.length && y > STEPS[n][0]) n++; return n; };

  // the same sheet of land from fewer triangles: a square of 16, 8, 4 or 2 cells becomes one where it is flat to within `slack`
  function coarse(sheet, slack = .12) {
    const { widthSegments: w, heightSegments: h } = sheet.parameters, z = sheet.attributes.position, row = w + 1, index = [], old = sheet.index.array, first = new Int32Array(w * h).fill(-1), second = new Int32Array(w * h).fill(-1);
    // which cells have their two triangles: where a tunnel goes in, some are cut out
    for (let i = 0; i < old.length; i += 3) { const a = Math.min(old[i], old[i + 1], old[i + 2]), v = Math.max(old[i], old[i + 1], old[i + 2]), y = Math.floor(a / row), x = Math.min(a % row, v % row, old[i + 1] % row, old[i] % row), at = x + w * y; if (first[at] < 0) first[at] = i; else second[at] = i; }
    const quad = (x, y, s) => { const a = x + row * y, b = x + row * (y + s), c = b + s, d = a + s; index.push(a, b, d, b, c, d); };
    const flat = (x, y, s) => {
      if (x + s > w || y + s > h) return false;
      const a = z.getZ(x + row * y), b = z.getZ(x + row * (y + s)), c = z.getZ(x + s + row * (y + s)), d = z.getZ(x + s + row * y);
      for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (second[x + i + w * (y + j)] < 0) return false;
      for (let j = 0; j <= s; j++) for (let i = 0; i <= s; i++) { const u = i / s, v = j / s, at = u + v <= 1 ? a + (d - a) * u + (b - a) * v : c + (b - c) * (1 - u) + (d - c) * (1 - v); if (Math.abs(z.getZ(x + i + row * (y + j)) - at) > slack) return false; }
      return true;
    };
    const split = (x, y, s) => { if (x >= w || y >= h) return; if (s === 1) { for (const i of [first[x + w * y], second[x + w * y]]) if (i >= 0) index.push(old[i], old[i + 1], old[i + 2]); return; } if (flat(x, y, s)) return quad(x, y, s); const k = s / 2; split(x, y, k); split(x + k, y, k); split(x, y + k, k); split(x + k, y + k, k); };
    for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) split(x, y, 16);
    const g = new THREE.BufferGeometry(); for (const name in sheet.attributes) g.setAttribute(name, sheet.attributes[name]); g.setIndex(index); sheet.computeBoundingSphere(); g.boundingSphere = sheet.boundingSphere; return g;
  }

  // sheets: the large sheets of land; shadows: the renderer's shadow map
  function make(scene, sheets, shadows) {
    let level = 0, plain = null; const at = new THREE.Sphere();
    // Everything stays on layer 0, which all other cameras see; what is large enough for a height is on the layer of that number too.
    function ready() {
      plain ??= sheets.map(m => ({ m, fine: m.geometry, coarse: coarse(m.geometry) }));
      scene.traverse(o => {
        let r = Infinity;
        if (o.isMesh && !o.isInstancedMesh && !o.userData.always) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); r = at.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld).radius; }
        STEPS.forEach((s, i) => { if (r >= s[1]) o.layers.enable(i + 1); else o.layers.disable(i + 1); });
      });
    }
    function show(cam, high) {   // high: the camera's height, or 0 for everything
      const n = plain ? levelAt(high) : 0; if (n === level) return; level = n;
      cam.layers.set(n); shadows.autoUpdate = !n; if (plain) for (const p of plain) p.m.geometry = n ? p.coarse : p.fine;
    }
    // On the ground: what is so far away for its size that it would be a dot of a few pixels is left out. A part of the list is looked at
    // in each frame; all of it after a jump. Seen from straight above (the map view) everything is there.
    const FAR = 240, BIT = 20, was = new THREE.Vector3(Infinity, 0, 0); let list = [], next = 0, turn = 0, whole = true, again = 0;
    function trim(cam) {
      if (cam.isOrthographicCamera) { if (!whole) { for (const o of list) o.layers.enable(0); whole = true; was.x = Infinity; } return; }
      const p = cam.position, jump = whole || p.distanceToSquared(was) > 900, all = jump || again > 0; was.copy(p); whole = false;
      // whoever jumped along is to be seen where they are now, and who only follows a frame later as well
      if (jump) again = 2; else if (again) again--; if (all) scene.updateMatrixWorld();
      if (all || next >= list.length) { next = 0; if (all || ++turn % 4 === 0) { list = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.frustumCulled && !o.userData.always) list.push(o); }); } }
      const end = all ? list.length : Math.min(list.length, next + Math.ceil(list.length / BIT));
      for (; next < end; next++) {
        const o = list[next]; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        at.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
        if (at.center.distanceToSquared(p) > (at.radius * FAR) ** 2) o.layers.disable(0); else o.layers.enable(0);
      }
    }
    return { ready, show, trim, get level() { return level; }, get sheets() { return plain; } };
  }
  return { make, coarse, levelAt, STEPS };
})();
