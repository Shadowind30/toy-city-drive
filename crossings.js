// Barriers where the railway crosses a road on the level: one arm on each side, across the lane that leads on to the
// track. They come down, with lights and a bell, while the train is near.
const CROSSINGS = (() => {
  const POST = 1.5, SECS = 1.3;     // how high the arm hangs, how long it takes to move

  function make(scene, { track, length, height, ground, onRoad }) {
    const N = 3000, line = Array.from({ length: N + 1 }, (_, i) => track.getPointAt(i / N % 1));
    // where roads and railway meet
    const meets = [];
    for (const r of CITY.roads) for (let i = 0; i < r.p.length - 1; i++) {
      const [ax, az] = [MAP.wx(r.p[i][0]), MAP.wz(r.p[i][1])], [bx, bz] = [MAP.wx(r.p[i + 1][0]), MAP.wz(r.p[i + 1][1])];
      const rx = bx - ax, rz = bz - az, len = Math.hypot(rx, rz);
      for (let k = 0; k < N; k++) {
        const p = line[k], q = line[k + 1], tx = q.x - p.x, tz = q.z - p.z, det = tx * rz - tz * rx;
        if (!det) continue;
        const t = ((ax - p.x) * rz - (az - p.z) * rx) / det, u = ((ax - p.x) * tz - (az - p.z) * tx) / det;
        if (t < 0 || t >= 1 || u < 0 || u >= 1 || height(p) > .6) continue;
        const c = { x: p.x + tx * t, z: p.z + tz * t, rx: rx / len, rz: rz / len, half: r.w / 20, d: (k + t) / N * length, skew: Math.max(.5, Math.abs(det) / len / Math.hypot(tx, tz)) };
        // two roads that lie on one another make a single, wider crossing
        const same = meets.find(m => Math.hypot(m.x - c.x, m.z - c.z) < 8);
        if (!same) { meets.push(c); continue; }
        const apart = Math.hypot(same.x - c.x, same.z - c.z);
        Object.assign(same, { x: (same.x + c.x) / 2, z: (same.z + c.z) / 2, half: Math.max(same.half, c.half) + apart / 2 });
      }
    }

    const mat = c => new THREE.MeshLambertMaterial({ color: c }), red = mat(0xd8342c), white = mat(0xf6f4ee), dark = mat(0x2b2b33);
    const off = new THREE.MeshBasicMaterial({ color: 0x4a1512 }), on = new THREE.MeshBasicMaterial({ color: 0xff3b2a });
    const put = (g, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const posts = [];
    for (const c of meets) {
      c.gates = [1, -1].map(s => {
        // whoever comes from this side drives along (fx, fz), with the arm's post on their right
        const fx = -c.rx * s, fz = -c.rz * s, right = [-fz, fx];
        // further back where the usual place is in the way of another road
        const spot = away => [c.x - fx * away + right[0] * (c.half + .9), c.z - fz * away + right[1] * (c.half + .9)];
        const away = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => 4.6 / c.skew + n).find(a => !onRoad(...spot(a)));
        if (away === undefined) return null;
        const [px, pz] = spot(away), y = ground(px, pz);
        const g = new THREE.Group(); g.position.set(px, y, pz); g.rotation.y = Math.atan2(-fx, -fz); scene.add(g);
        put(g, new THREE.CylinderGeometry(.16, .2, 4.4, 10), white, 0, 2.2, 0);
        put(g, box(.8, 1, .7), dark, 0, .5, 0);
        for (const tilt of [-1, 1]) put(g, box(2.2, .3, .08), white, 0, 4.1, .22).rotation.z = tilt * .6;
        put(g, box(1.5, .55, .12), dark, 0, 3, .2);
        const lamps = [-.42, .42].map(x => put(g, new THREE.CylinderGeometry(.2, .2, .12, 12), off, x, 3, .3));
        for (const l of lamps) l.rotation.x = Math.PI / 2;
        // the arm: it reaches over its own half of the road
        const arm = new THREE.Group(), reach = c.half + .7, ax = -right[0], az = -right[1];
        arm.position.set(px, y + POST, pz); arm.rotation.y = Math.atan2(-az, ax); scene.add(arm);
        const parts = 7;
        for (let i = 0; i < parts; i++) put(arm, box(reach / parts, .24, .16), i % 2 ? white : red, (i + .5) * reach / parts, 0, 0);
        put(arm, box(.9, .5, .4), dark, -.6, 0, 0); put(arm, new THREE.SphereGeometry(.13, 8, 6), on, reach, .16, 0);
        posts.push({ x: px, z: pz, r: .4 });
        const circles = Array.from({ length: Math.ceil(reach) }, (_, i) => ({ x: px + ax * (i + .5), y, z: pz + az * (i + .5), r: .25 }));
        return { arm, lamps, circles };
      }).filter(Boolean);
      c.down = 0; c.shut = false;
    }

    const circles = [];
    let clock = 0;
    // head: how far along the line the train's front is; tail: its length; v: its speed. `inWay` says whether
    // something stands at a spot, for no arm comes down on anybody.
    function update(dt, head, tail, v, inWay) {
      clock += dt; circles.length = 0;
      const round = a => ((a % length) + length) % length, soon = Math.max(v ? 40 : 22, Math.abs(v) * 4);
      for (const c of meets) {
        // from the front on to the crossing, and from the crossing on to the rear
        const before = round(c.d - head), after = round(head - c.d);
        c.shut = after < tail + 5 || (v >= 0 && before < soon) || (v <= 0 && after < tail + soon);
        const clear = !c.shut || c.down >= 1 || !c.gates.some(g => g.circles.some(q => inWay(q.x, q.z)));
        if (clear) c.down = Math.max(0, Math.min(1, c.down + (c.shut ? dt : -dt) / SECS));
        const flash = c.shut && Math.floor(clock * 2.6) % 2;
        for (const g of c.gates) {
          g.arm.rotation.z = (1 - c.down) * 1.4;
          g.lamps.forEach((l, i) => { l.material = c.shut && (i === flash) ? on : off; });
          if (c.down > .8) circles.push(...g.circles);
        }
      }
    }
    // how near the nearest crossing with its bell ringing is
    const ringing = (x, z) => meets.reduce((d, c) => c.shut ? Math.min(d, Math.hypot(c.x - x, c.z - z)) : d, Infinity);
    return { update, circles, posts, ringing, list: meets };
  }

  return { make };
})();
