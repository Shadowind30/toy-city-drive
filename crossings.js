// Barriers where the railway crosses a road on the level: on either side of the track two arms close the whole road
// between them. They come down, with lights and a bell, while the train is near, and lift for whoever is still inside.
const CROSSINGS = (() => {
  const POST = 1.5, SECS = 1.3;     // how high the arm hangs, how long it takes to move

  function make(scene, { ground, onRoad }) {
    const length = RAILWAY.long, dots = RAILWAY.dots(1).map(([x, y, h]) => ({ x: MAP.wx(x), z: MAP.wz(y), h })), N = dots.length;
    // where roads and railway meet
    const meets = [];
    for (const r of MAP.roads) for (let i = 0; i < r.p.length - 1; i++) {
      const [ax, az] = [MAP.wx(r.p[i][0]), MAP.wz(r.p[i][1])], [bx, bz] = [MAP.wx(r.p[i + 1][0]), MAP.wz(r.p[i + 1][1])];
      const rx = bx - ax, rz = bz - az, len = Math.hypot(rx, rz);
      const some = new Set(), bits = Math.ceil(len / 20);
      for (let j = 0; j <= bits; j++) { const q = RAILWAY.near(r.p[i][0] + (r.p[i + 1][0] - r.p[i][0]) * j / bits, r.p[i][1] + (r.p[i + 1][1] - r.p[i][1]) * j / bits); if (q) for (let k = q.i - 60; k <= q.i + 60; k++) some.add((k + N) % N); }
      for (const k of some) {
        const p = dots[k], q = dots[(k + 1) % N], tx = q.x - p.x, tz = q.z - p.z, det = tx * rz - tz * rx;
        if (!det) continue;
        const t = ((ax - p.x) * rz - (az - p.z) * rx) / det, u = ((ax - p.x) * tz - (az - p.z) * tx) / det;
        if (t < 0 || t >= 1 || u < 0 || u >= 1 || p.h > .6) continue;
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
    const onRail = (x, z, room) => RAILWAY.off(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2) < room * 10;
    for (const c of meets) {
      c.sides = [1, -1].map(s => {
        // whoever comes from this side drives along (fx, fz), over the track
        const fx = -c.rx * s, fz = -c.rz * s, side = { down: 0, arms: [], lamps: [], circles: [], out: [-fx, -fz] };
        // Both arms stand level with one another, or a car could weave between them: as near the track as they can without the
        // posts being on another road, or a post or its arm in the way of the train.
        const spot = (hand, away, wider) => [c.x - fx * away - fz * hand * (c.half + .9 + wider), c.z - fz * away + fx * hand * (c.half + .9 + wider)];
        const clear = (hand, away, wider, roads) => {
          const [x, z] = spot(hand, away, wider);
          if ((roads && onRoad(x, z)) || onRail(x, z, 3.5)) return false;
          for (let i = 1; i <= c.half + .8 + wider; i++) if (onRail(x + fz * hand * i, z - fx * hand * i, 2.7)) return false;
          return true;
        };
        const wide = (hand, away, roads) => [0, 1, 2, 3, 4, 5].find(w => clear(hand, away, w, roads));
        const backs = Array.from({ length: 34 }, (_, i) => 4.6 / c.skew + i / 2), fits = roads => backs.find(b => wide(1, b, roads) !== undefined && wide(-1, b, roads) !== undefined);
        const strict = fits(true), away = strict ?? fits(false) ?? backs[0]; side.back = away;
        for (const hand of [1, -1]) {
          const ox = -fz * hand, oz = fx * hand;       // from the middle of the road to this post
          const wider = wide(hand, away, strict !== undefined) ?? 0, [px, pz] = spot(hand, away, wider), y = ground(px, pz);
          const g = new THREE.Group(); g.position.set(px, y, pz); g.rotation.y = Math.atan2(-fx, -fz); scene.add(g);
          put(g, new THREE.CylinderGeometry(.16, .2, 4.4, 10), white, 0, 2.2, 0);
          put(g, box(.8, 1, .7), dark, 0, .5, 0);
          for (const tilt of [-1, 1]) put(g, box(2.2, .3, .08), white, 0, 4.1, .22).rotation.z = tilt * .6;
          put(g, box(1.5, .55, .12), dark, 0, 3, .2);
          for (const x of [-.42, .42]) { const l = put(g, new THREE.CylinderGeometry(.2, .2, .12, 12), off, x, 3, .3); l.rotation.x = Math.PI / 2; l.userData.moves = true; side.lamps.push(l); }
          // the arm, as far as the middle of the road
          const arm = new THREE.Group(), reach = c.half + .8 + wider;
          arm.position.set(px, y + POST, pz); arm.rotation.y = Math.atan2(oz, -ox); scene.add(arm);
          const parts = 7;
          for (let i = 0; i < parts; i++) put(arm, box(reach / parts, .24, .16), i % 2 ? white : red, (i + .5) * reach / parts, 0, 0);
          put(arm, box(.9, .5, .4), dark, -.6, 0, 0); put(arm, new THREE.SphereGeometry(.13, 8, 6), on, reach, .16, 0);
          side.arms.push(arm); posts.push({ x: px, z: pz, r: .4 });
          for (let i = .5; i < reach + .5; i++) { const t = Math.min(i, reach - .2); side.circles.push({ x: px - ox * t, y, z: pz - oz * t, r: .25, out: side.out }); }
        }
        return side;
      });
      c.shut = false;
    }

    const circles = [];
    let clock = 0;
    // trains: how far along the line the front of each is (head), its length (tail) and its speed (v); who: everybody who could be
    // in the way, for no arm comes down on anyone, and those between the arms are let out.
    function update(dt, trains, who) {
      clock += dt; circles.length = 0;
      const round = a => ((a % length) + length) % length;
      for (const c of meets) {
        // from the front on to the crossing, and from the crossing on to the rear
        c.shut = trains.some(({ head, tail, v }) => {
          const before = round(c.d - head), after = round(head - c.d), soon = Math.max(v ? 40 : 22, Math.abs(v) * 4);
          return after < tail + 5 || (v >= 0 && before < soon) || (v <= 0 && after < tail + soon);
        });
        const near = c.shut ? who.filter(o => Math.hypot(o.x - c.x, o.z - c.z) < c.half + 24) : [];
        const flash = Math.floor(clock * 2.6) % 2;
        for (const g of c.sides) {
          const away = o => g.circles.reduce((d, q) => Math.min(d, Math.hypot(o.x - q.x, o.z - q.z)), Infinity);
          const inside = o => (o.x - g.circles[0].x) * g.out[0] + (o.z - g.circles[0].z) * g.out[1] < 0 && (o.x - c.x) * g.out[0] + (o.z - c.z) * g.out[1] > -1;
          const leaving = near.some(o => inside(o) && away(o) < g.back + 1.5), under = g.down < 1 && near.some(o => away(o) < 3);
          const want = c.shut && !leaving ? 1 : 0;
          if (!(want && under)) g.down = Math.max(0, Math.min(1, g.down + (want ? dt : -dt) / SECS));
          for (const a of g.arms) a.rotation.z = (1 - g.down) * 1.4;
          g.lamps.forEach((l, i) => { l.material = c.shut && i % 2 === flash ? on : off; });
          if (g.down > .8) circles.push(...g.circles);
        }
      }
    }
    // how near the nearest crossing with its bell ringing is
    const ringing = (x, z) => meets.reduce((d, c) => c.shut ? Math.min(d, Math.hypot(c.x - x, c.z - z)) : d, Infinity);
    return { update, circles, posts, ringing, list: meets };
  }

  return { make };
})();
