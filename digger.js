// The building ground south of the harbour road: the one place where the ground can be dug, and the excavator that does it.
// The machine never leaves its fence. Positions are "rug pixels" outside and world units (10 px = 1) inside.
const DIGGER = (() => {
  const AREA = { x0: 2060, y0: 2370, x1: 2340, y1: 2670 };
  const STEP = .7, DEEP = -2.8, HIGH = 3, SCOOP = .95, WIDE = 2.1;   // of the grid; the limits; what one scoop takes, and how wide it is
  const EDGE = 2.6;                                                  // no digging this close to the fence
  const REACH = 4.7, LASTS = 1.3;                                    // where the bucket comes down, and how long a scoop takes
  const wx = x => MAP.wx(x), wz = y => MAP.wz(y);
  const long = (AREA.x1 - AREA.x0) / 10, deep = (AREA.y1 - AREA.y0) / 10, COLS = Math.round(long / STEP) + 1, ROWS = Math.round(deep / STEP) + 1;
  const soil = new Float32Array(COLS * ROWS);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = v => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };

  // the height of the soil at a spot, from the corners of its square
  function height(px, py) {
    const gx = (px - AREA.x0) / 10 / long * (COLS - 1), gy = (py - AREA.y0) / 10 / deep * (ROWS - 1), i = Math.floor(gx), j = Math.floor(gy);
    if (i < 0 || j < 0 || i >= COLS - 1 || j >= ROWS - 1) return 0;
    const u = gx - i, v = gy - j, at = j * COLS + i;
    return (soil[at] * (1 - u) + soil[at + 1] * u) * (1 - v) + (soil[at + COLS] * (1 - u) + soil[at + COLS + 1] * u) * v;
  }
  const flat = CITY.height;
  CITY.height = (x, y) => flat(x, y) + height(x, y);
  // well inside the fence, where the big ground sheet is sunk out of the way of the holes
  const sunk = (px, py) => px > AREA.x0 + 5 && px < AREA.x1 - 5 && py > AREA.y0 + 5 && py < AREA.y1 - 5;
  const drawn = MAP.paint;
  const paint = ctx => { ctx.fillStyle = '#d8c39a'; ctx.fillRect(AREA.x0 - 14, AREA.y0 - 14, AREA.x1 - AREA.x0 + 28, AREA.y1 - AREA.y0 + 28); };
  MAP.paint = (ctx, flat) => { drawn(ctx, flat); paint(ctx); };

  function make(scene, CAR) {
    const left = wx(AREA.x0), top = wz(AREA.y0), right = left + long, bottom = top + deep;
    // ---------- the soil ----------
    const geo = new THREE.PlaneGeometry(long, deep, COLS - 1, ROWS - 1); geo.rotateX(-Math.PI / 2);
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(COLS * ROWS * 3), 3));
    const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
    ground.position.set(left + long / 2, .02, top + deep / 2); ground.receiveShadow = true; ground.userData.ground = true; scene.add(ground);
    // sand round it, under the fence, where the big sheet is on its way down
    for (const [x, z, w, d] of [[left - 1.2, top + deep / 2, 2.4, deep + 4.8], [right + 1.2, top + deep / 2, 2.4, deep + 4.8], [left + long / 2, top - 1.2, long, 2.4], [left + long / 2, bottom + 1.2, long, 2.4]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color: 0xd8c39a }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, .02, z); m.receiveShadow = true; m.userData.ground = true; scene.add(m);
    }
    const sand = new THREE.Color(0xd8c39a), earth = new THREE.Color(0x8a6140), clay = new THREE.Color(0x5e3f2b), heap = new THREE.Color(0xa87c52), mix = new THREE.Color();
    function redraw() {
      const p = geo.attributes.position, c = geo.attributes.color;
      for (let i = 0; i < soil.length; i++) {
        const h = soil[i], grain = ((i * 7919) % 13) / 13 * .08 - .04;
        p.setY(i, h);
        mix.copy(sand); if (h > .05) mix.lerp(heap, ease(h / .5)); else if (h < -.05) mix.lerp(earth, ease(-h / .4)).lerp(clay, ease((-h - .8) / 1.8));
        mix.offsetHSL(0, 0, grain); c.setXYZ(i, mix.r, mix.g, mix.b);
      }
      p.needsUpdate = c.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
    }
    // takes a scoop out (way -1) or puts one down (way 1)
    function work(x, z, way) {
      for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
        const px = left + i * long / (COLS - 1), pz = top + j * deep / (ROWS - 1), d = Math.hypot(px - x, pz - z) / WIDE;
        if (d >= 1) continue;
        const rim = Math.min(px - left, right - px, pz - top, bottom - pz), at = j * COLS + i;
        soil[at] = clamp(soil[at] + way * SCOOP * (1 - d * d) * (1 - d * d) * 1.5 * ease((rim - .7) / 1.6), DEEP, HIGH);
      }
      // loose soil slides down until no side is too steep to walk or drive on
      const most = STEP * 1.05;
      for (let round = 0; round < 30; round++) {
        let moved = false;
        for (let j = 1; j < ROWS - 1; j++) for (let i = 1; i < COLS - 1; i++) for (const step of [1, COLS]) {
          const a = j * COLS + i, b = a + step, gap = soil[a] - soil[b], over = Math.abs(gap) - most;
          if (over < .02 || (step === 1 ? i + 1 >= COLS - 1 : j + 1 >= ROWS - 1)) continue;
          const by = Math.sign(gap) * over / 2; soil[a] -= by; soil[b] += by; moved = true;
        }
        if (!moved) break;
      }
      redraw();
    }
    const level = () => { soil.fill(0); redraw(); };
    const canDig = (x, z) => x > left + EDGE && x < right - EDGE && z > top + EDGE && z < bottom - EDGE;
    redraw();

    // ---------- the fence, with a gap that only somebody on foot fits through ----------
    const mats = new Map(), mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
    const part = (parent, g, color, x, y, z) => { const m = new THREE.Mesh(g, mat(color)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
    const still = new THREE.Group(); scene.add(still);
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const solids = [], out = 1, gate = { x: left - out, z: top + 5.5 };
    const fence = (ax, az, bx, bz) => {
      const n = Math.round(Math.hypot(bx - ax, bz - az) / 2.4), turn = Math.atan2(bx - ax, bz - az), piece = Math.hypot(bx - ax, bz - az) / n;
      for (let i = 0; i < n; i++) {
        const x = ax + (bx - ax) * (i + .5) / n, z = az + (bz - az) * (i + .5) / n;
        for (const y of [.75, 1.45]) part(still, box(.14, .42, piece), (i + (y > 1)) % 2 ? 0xd8483c : 0xf4f2ea, x, y, z).rotation.y = turn;
      }
      for (let i = 0; i <= n; i++) part(still, box(.26, 1.8, .26), 0x55586a, ax + (bx - ax) * i / n, .9, az + (bz - az) * i / n);
      const m = Math.ceil(n * piece / .9);
      for (let i = 0; i <= m; i++) solids.push({ x: ax + (bx - ax) * i / m, z: az + (bz - az) * i / m, r: .3 });
    };
    fence(left - out, top - out, right + out, top - out); fence(right + out, top - out, right + out, bottom + out); fence(right + out, bottom + out, left - out, bottom + out);
    fence(left - out, bottom + out, left - out, gate.z + .9); fence(left - out, gate.z - .9, left - out, top - out);
    // the sign at the gap
    for (const s of [-.8, .8]) part(still, box(.16, 3, .16), 0x55586a, gate.x - .3, 1.5, gate.z - 3 + s);
    const board = part(still, box(.14, 1.6, 2.1), 0xffcf33, gate.x - .35, 2.7, gate.z - 3);
    part(still, box(.1, .9, .16), 0x23232e, board.position.x - .1, 2.6, gate.z - 3.2).rotation.x = .7; part(still, box(.1, .5, .62), 0x23232e, board.position.x - .1, 2.95, gate.z - 2.85).rotation.x = .7;

    // ---------- the machine ----------
    const mesh = new THREE.Group(); mesh.scale.setScalar(CAR); scene.add(mesh);
    const YELLOW = 0xf2b020, DARK = 0x2c2c34;
    for (const s of [-1, 1]) {
      part(mesh, box(1.3, 1.1, 5.4), DARK, s * 1.9, .8, 0);
      for (const z of [-2.7, 2.7]) part(mesh, new THREE.CylinderGeometry(.55, .55, 1.3, 12), DARK, s * 1.9, .8, z).rotation.z = Math.PI / 2;
      for (const z of [-2, -.7, .7, 2]) part(mesh, new THREE.CylinderGeometry(.42, .42, 1.42, 10), 0x7b7f8c, s * 1.9, .75, z).rotation.z = Math.PI / 2;
    }
    const wheels = [];
    part(mesh, box(2.8, .6, 3), 0x55586a, 0, 1.1, 0);
    part(mesh, box(4, 1.5, 4.4), YELLOW, 0, 2.2, -.7); part(mesh, box(4.1, 1.3, 1), 0x55586a, 0, 2.1, -3);
    part(mesh, box(1.9, 2.3, 2.3), YELLOW, 1, 3.6, .5); part(mesh, box(1.96, 1.3, 1.9), 0x9fd3ee, 1, 3.9, .5); part(mesh, box(1.6, 1.5, 2.36), 0x9fd3ee, 1, 3.8, .5);
    part(mesh, box(2.1, .25, 2.5), YELLOW, 1, 4.8, .5); part(mesh, new THREE.CylinderGeometry(.16, .16, 1, 8), DARK, -1.2, 3.4, -2);
    const boom = new THREE.Group(); boom.position.set(-.5, 2.6, 1.3); mesh.add(boom);
    part(boom, box(.8, .95, 5.2), YELLOW, 0, 0, 2.6); part(boom, new THREE.CylinderGeometry(.16, .16, 3.4, 8), 0xc9ced6, 0, -.75, 1.9).rotation.x = Math.PI / 2 - .12;
    const stick = new THREE.Group(); stick.position.z = 5.2; boom.add(stick);
    part(stick, box(.62, .7, 4.2), YELLOW, 0, 0, 2); part(stick, new THREE.CylinderGeometry(.42, .42, .9, 10), DARK, 0, 0, 0).rotation.z = Math.PI / 2;
    const bucket = new THREE.Group(); bucket.position.z = 4.2; stick.add(bucket);
    part(bucket, box(2, .25, 1.7), DARK, 0, -.75, .6); part(bucket, box(2, 1.6, .25), DARK, 0, 0, -.2);
    for (const s of [-1, 1]) part(bucket, box(.2, 1.5, 1.6), DARK, s, -.05, .55);
    for (const s of [-.75, -.25, .25, .75]) part(bucket, box(.22, .2, .6), 0xc9ced6, s, -.75, 1.6);
    const load = part(bucket, new THREE.DodecahedronGeometry(.95), 0x8a6140, 0, .1, .65); load.scale.set(1, .8, .9); load.visible = false;
    mesh.userData = { wheels, front: [] };

    // boom, stick and bucket angles: carrying, down in the ground, held out to tip
    const REST = [-.95, 1.75, -.5], DOWN = [-.3, 1.5, -.35], CURL = [-.42, 1.45, -1.2], TIP = [-.62, 1.3, 1.05];
    const pose = a => { boom.rotation.x = a[0]; stick.rotation.x = a[1]; bucket.rotation.x = a[2]; };
    const mid = (a, b, t) => a.map((v, i) => v + (b[i] - v) * ease(t));
    pose(REST);

    const home = { x: left + long / 2, y: 0, z: top + 9, yaw: 0 };
    const q = { mesh, digger: true, info: { name: 'Excavator', speed: 6 }, ...home, home, v: 0, steer: 0 };
    let act = null, full = false;
    const bucketAt = () => [q.x + Math.sin(q.yaw) * REACH, q.z + Math.cos(q.yaw) * REACH];
    // begins a scoop or a tip at a spot; `mine` is false for what a friend does
    function begin(x, z, way) { if (act) land(); act = { x, z, way, t: 0, done: false }; }
    function land() { if (!act.done) { act.done = true; work(act.x, act.z, act.way); full = act.way < 0; load.visible = full; } }
    function settle() {   // on the soil, leaning with it
      const s = Math.sin(q.yaw), c = Math.cos(q.yaw), h = (f, l) => CITY.height((q.x + s * f + c * l) * 10 + MAP.W / 2, (q.z + c * f - s * l) * 10 + MAP.H / 2);
      const a = h(1.5, .9), b = h(1.5, -.9), d = h(-1.5, .9), e = h(-1.5, -.9);
      q.y = (a + b + d + e) / 4;
      mesh.position.set(q.x, q.y, q.z); mesh.rotation.set(-Math.atan2(a + b - d - e, 6), q.yaw, Math.atan2(a + d - b - e, 3.6), 'YXZ');
    }
    // driven like a tracked machine: it turns on the spot, and stands still while the arm works
    function drive(dt, keys, inWay) {
      const go = act ? 0 : keys.up ? 6 : keys.down ? -4 : 0, want = act ? 0 : (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
      q.v += Math.sign(go - q.v) * Math.min(Math.abs(go - q.v), 14 * dt);
      q.steer += (want - q.steer) * (1 - Math.exp(-dt * 8)); q.yaw += q.steer * 1.15 * dt;
      const wasX = q.x, wasZ = q.z;
      q.x = clamp(q.x + Math.sin(q.yaw) * q.v * dt, left + 2.3, right - 2.3); q.z = clamp(q.z + Math.cos(q.yaw) * q.v * dt, top + 2.3, bottom - 2.3);
      if (inWay(q.x, q.z, wasX, wasZ)) { q.x = wasX; q.z = wasZ; q.v = 0; }
      settle();
    }
    function update(dt) {
      if (!act) return;
      act.t += dt / LASTS;
      const t = act.t, end = act.way < 0 ? [DOWN, CURL] : [TIP, TIP];
      if (t < .45) pose(mid(REST, end[0], t / .45)); else if (t < .62) pose(mid(end[0], end[1], (t - .45) / .17)); else pose(mid(end[1], REST, (t - .62) / .38));
      if (t >= .55) land();
      if (t >= 1) { act = null; pose(REST); }
    }
    settle();
    return {
      q, solids, gate, begin, update, drive, settle, bucketAt, canDig,
      level() { act = null; full = false; load.visible = false; pose(REST); level(); },
      get busy() { return !!act; }, get full() { return full; },
      // the state of the ground for somebody who joins, in twentieths of a unit
      get state() { return [full ? 1 : 0, ...Array.from(soil, v => Math.round(v * 20))]; },
      set state(list) {
        if (!Array.isArray(list) || list.length !== soil.length + 1 || !list.every(v => Number.isInteger(v) && v >= DEEP * 20 - 1 && v <= HIGH * 20 + 1)) return;
        act = null; pose(REST); full = !!list[0]; load.visible = full; for (let i = 0; i < soil.length; i++) soil[i] = list[i + 1] / 20;
        redraw();
      },
    };
  }

  return { AREA, sunk, make };
})();
