// The western blocks, the neighbourhoods round the city and the cable car that links them. Positions are "rug pixels" (10 px = 1 world unit).
const WEST = (() => {
  const xs = [-2500, -1600, -700, -60], ys = [-380, 450, 1250, 1990];
  CITY.roads.push(
    { kind: 'avenue', w: 170, p: [[-60,-380],[-1300,-380],[-2500,-380]] },
    { kind: 'avenue', w: 170, p: [[-60,450],[-1300,450],[-2500,450]] },
    { w: 90, p: [[-60,1250],[-1300,1250],[-2500,1250]] },
    { kind: 'avenue', w: 170, p: [[80,1990],[-1200,1990],[-2500,1990]] },
    ...xs.slice(0, 3).map((x, i) => ({ ...(i ? { w: 90 } : { kind: 'avenue', w: 170 }), p: [[x,-380],[x,450],[x,1250],[x,1990]] })),
    { w: 80, p: [[-2500,900],[-2950,900],[-3300,900]] },   // to the harbour
  );

  // residential streets to the north, along the south coast and out east
  const streets = [
    // North Heights
    { w: 80, p: [[-1600,-1100],[-900,-1100],[-200,-1100]] },
    { w: 80, p: [[-1600,-1450],[-900,-1450],[-200,-1450]] },
    ...[-1600, -900, -200].map(x => ({ w: 80, p: [[x,-1450],[x,-1275],[x,-1100]] })),
    { w: 80, p: [[-200,-1100],[0,-850],[250,-700]] },
    { w: 80, p: [[-1600,-1100],[-1400,-750],[-1300,-380]] },
    // South Shore
    { w: 80, p: [[-2300,2420],[-1200,2420],[-900,2420]] },
    { w: 80, p: [[-1200,1990],[-1200,2200],[-1200,2420]] },
    // East Village
    { w: 80, p: [[5000,150],[5100,150],[5100,-100],[5100,-380],[5300,-380],[5677,-380]] },
    { w: 80, p: [[5100,150],[5100,330],[5100,480],[5300,480],[5692,480]] },
  ];
  CITY.roads.push(...streets);

  // where houses go, in groups; nothing else is planted inside these
  const hoods = [
    { x0: -1750, x1: -50, y0: -1610, y1: -940, rows: [-1580, -1340, -1220, -980], step: 160 },
    { x0: -2350, x1: -850, y0: 2350, y1: 2640, rows: [2545], step: 150 },
    { x0: 4950, x1: 5620, y0: -540, y1: 640, rows: [-500, -270, 320, 600], step: 160 },
  ];
  const inside = (x, y, room = 0) => hoods.some(h => x > h.x0 - room && x < h.x1 + room && y > h.y0 - room && y < h.y1 + room);

  // the cable car line from one end to the other; cabins run both ways, side by side
  const stations = [[-1600,2545], [-2050,40], [-600,-1275], [-380,40], [5320,-150]];
  const LOW = 8, HIGH = 52, RISE = 40, HANG = 7, SIDE = 3.2;   // cable heights, the distance it takes to climb, cabin below cable

  // what goes on each western block, mixed so that no one kind has a side to itself
  const kinds = [['old', 'park', 'business'], ['business', 'garden', 'old'], ['park', 'business', 'garden']];
  const blocks = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) blocks.push({ x0: xs[i], x1: xs[i + 1], y0: ys[j], y1: ys[j + 1], kind: kinds[i][j] });

  function paint(ctx) {
    const ground = { old: '#d6c7ae', business: '#c3c2cc', garden: '#b4d19c', park: '#a3c98c' };
    for (const b of blocks) { ctx.fillStyle = ground[b.kind]; ctx.fillRect(b.x0 + 80, b.y0 + 80, b.x1 - b.x0 - 160, b.y1 - b.y0 - 160); }
    for (const [x, y] of stations) { ctx.fillStyle = '#e8e4da'; ctx.fillRect(x - 80, y - 80, 160, 160); }
  }
  // the cable, as it shows on the map
  const line = stations;

  const mats = new Map();
  const mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
  const part = (parent, geo, color, x, y, z) => {
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
  };

  function build(k) {
    const { add, box, cyl, cone, ball, circle, house, tree, wx, wz, glowMat } = k;
    const rail = CITY.rail;
    const nearRail = (x, y) => rail.some(([ax, ay], i) => {
      const [bx, by] = rail[(i + 1) % rail.length], dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(x - ax - dx * t, y - ay - dy * t) < 130;
    });
    const nearRoad = (x, y, room) => CITY.roads.some(r => r.p.some(([ax, ay], i) => {
      if (!i) return false;
      const [px, py] = r.p[i - 1], dx = ax - px, dy = ay - py;
      const t = Math.max(0, Math.min(1, ((x - px) * dx + (y - py) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - px - dx * t, y - py - dy * t) < r.w / 2 + room;
    }));
    const free = (x, y) => !nearRail(x, y) && !stations.some(([sx, sy]) => Math.hypot(x - sx, y - sy) < 190);
    const windows = glowMat(new THREE.MeshLambertMaterial({ color: 0xd8ecfa, emissive: 0xffffff, emissiveIntensity: 0 }));
    let n = 0;
    const walls = [0xe9d8b4, 0xd98a6a, 0x9ab8a0, 0xf0e6d2, 0xc9a0b8], roofs = [0xb8483a, 0x6a4a3a, 0x3a62b0, 0x4a7a5a];
    for (const b of blocks) {
      const step = b.kind === 'business' ? 210 : b.kind === 'old' ? 150 : b.kind === 'park' ? 130 : 200;
      for (let x = b.x0 + 158; x <= b.x1 - 138; x += step) for (let y = b.y0 + 158; y <= b.y1 - 138; y += step) {
        n++;
        if (!free(x, y)) continue;
        if (b.kind === 'old') house(x, y, walls[n % 5], roofs[n % 4], 8 + n % 3, 7, 4 + n % 3);
        else if (b.kind === 'business') {
          const w = 10 + n % 4, d = 10 + (n * 3) % 4, h = 14 + (n * 7) % 17;
          add(box(w, h, d), [0x7d8fb0, 0x8aa79a, 0xc9b48a, 0x9a86a8][n % 4], wx(x), h / 2, wz(y));
          for (let f = 3; f < h - 1; f += 3.5) add(box(w + .2, 1.3, d + .2), windows, wx(x), f, wz(y));
          add(box(w * .6, .8, d * .6), 0x66687a, wx(x), h + .4, wz(y));
          k.solids.push({ x: wx(x), z: wz(y), hx: w / 2, hz: d / 2 });
        } else if (b.kind === 'garden' && n % 3) { house(x, y, walls[n % 5], roofs[n % 4], 8, 6, 4); tree(x + 80, y + 40, 2.6, 0x5a9a80); }
        else for (const [dx, dy] of [[-40,-30],[40,20],[-10,55]]) tree(x + dx, y + dy, 3.2);
      }
    }
    // the neighbourhoods: rows of houses, each with a tree in the yard now and then
    for (const h of hoods) for (const y of h.rows) for (let x = h.x0 + 80; x <= h.x1 - 60; x += h.step) {
      n++;
      if (!free(x, y) || nearRoad(x, y, 75) || RIVER.near(x, y, 80)) continue;
      house(x, y, walls[n % 5], roofs[(n * 3) % 4], 8 + n % 3, 7, 4 + n % 2);
      if (n % 3 === 0 && !nearRoad(x + 75, y, 40) && !nearRail(x + 75, y)) tree(x + 75, y, 2.4, 0x5a9a80);
    }
    for (const [x, y] of stations) {
      const X = wx(x), Z = wz(y);
      add(box(14, .3, 14), 0xb8b4aa, X, .15, Z);
      for (const dx of [-6.2, 6.2]) for (const dz of [-6.2, 6.2]) {
        add(box(.8, LOW + 1, .8), 0x55586a, X + dx, (LOW + 1) / 2, Z + dz);
        k.solids.push({ x: X + dx, z: Z + dz, r: .6 });
      }
      add(box(14, .8, 14), 0xd8483c, X, LOW + 1.4, Z);
    }
  }

  // the cable climbs away from one station and comes down to the next
  const height = (t, length) => {
    const e = Math.max(0, Math.min(1, Math.min(t, 1 - t) * length / RISE));
    return LOW + (HIGH - LOW) * e * e * (3 - 2 * e);
  };
  // the middle of the line between two stations: where it is a fraction t of the way along
  function span(i) {
    const [ax, ay] = stations[i], [bx, by] = stations[i + 1];
    const a = { x: MAP.wx(ax), z: MAP.wz(ay) }, b = { x: MAP.wx(bx), z: MAP.wz(by) };
    const length = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z);
    const at = t => ({ x: a.x + (b.x - a.x) * t, y: height(t, length), z: a.z + (b.z - a.z) * t, yaw });
    return { length, yaw, at };
  }

  function cabin(color) {
    const g = new THREE.Group();
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    part(g, box(3.6, .4, 4.6), color, 0, 0, 0);
    part(g, box(3.4, 1.6, 4.4), color, 0, 1, 0);
    part(g, box(3.5, 1.4, 3.6), 0x2b3a52, 0, 2.4, 0);
    part(g, box(3.8, .4, 4.8), color, 0, 3.3, 0);
    part(g, box(.3, HANG - 3.4, .3), 0x333340, 0, (HANG + 3.4) / 2, 0);
    return g;
  }

  // draws the two cables and their pylons, and sets the cabins going
  function cable(scene, clear) {
    const spans = stations.slice(1).map((_, i) => span(i)), still = new THREE.Group(), solids = [];
    // Each direction keeps to its own right. Where the line bends, a lane turns its corner level with the station,
    // so the two stay the same distance apart all the way and never cross.
    const corner = (n, dir) => {
      const p = n ? spans[n - 1].at(1) : spans[0].at(0), a = (spans[n - 1] || spans[n]).yaw, b = (spans[n] || spans[n - 1]).yaw;
      const nx = Math.cos(a) + Math.cos(b), nz = -Math.sin(a) - Math.sin(b), k = 2 * SIDE * dir / (nx * nx + nz * nz);
      return { x: p.x + nx * k, z: p.z + nz * k };
    };
    // one direction of one span, with where it is a fraction t of the way along
    const leg = (i, dir) => {
      const from = dir > 0 ? i : i + 1, a = corner(from, dir), b = corner(from + dir, dir);
      const length = Math.hypot(b.x - a.x, b.z - a.z), yaw = Math.atan2(b.x - a.x, b.z - a.z);
      return { from, dir, length, at: t => ({ x: a.x + (b.x - a.x) * t, y: height(t, length), z: a.z + (b.z - a.z) * t, yaw }) };
    };
    // one round trip: out to the far end, then back again
    const legs = [...spans.map((_, i) => leg(i, 1)), ...spans.map((_, i) => leg(i, -1)).reverse()];
    for (const l of legs) {
      const n = Math.ceil(l.length / 6);
      for (let i = 0; i < n; i++) {
        const a = l.at(i / n), b = l.at((i + 1) / n), run = Math.hypot(b.x - a.x, b.z - a.z);
        const m = part(still, new THREE.BoxGeometry(.22, .22, Math.hypot(run, b.y - a.y)), 0x222229, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
        m.rotation.set(-Math.atan2(b.y - a.y, run), a.yaw, 0, 'YXZ');
      }
    }
    for (const s of spans) {
      // both cables are at full height by the first mast, even the one on the inside of a bend
      for (let d = RISE + 8; d < s.length - RISE - 7; d += 55) {
        const p = s.at(d / s.length);
        if (!clear(p.x, p.z)) continue;
        // a mast between the two cables, with an arm out to each
        part(still, new THREE.BoxGeometry(.9, p.y + 1, .9), 0x8a8f99, p.x, (p.y + 1) / 2, p.z);
        part(still, new THREE.BoxGeometry(SIDE * 2 + .6, .5, .6), 0x8a8f99, p.x, p.y + .5, p.z).rotation.y = p.yaw;
        solids.push({ x: p.x, z: p.z, r: .7 });
      }
    }
    MAP.merge(still, scene);

    // Every cabin runs off the one clock: round and round the line, evenly spaced, stopping at each station.
    // Nothing else moves a cabin, so they can never drift apart or overtake, ridden or not.
    const SPEED = 24, ACCEL = 2, SWING = 1.5, DWELL = 5, CABINS = 16;
    let period = 0;
    for (const l of legs) {
      l.run = l.length / SPEED + ACCEL;   // seconds under way, speeding up and slowing down included
      l.start = period;
      period += SWING + DWELL + l.run;
    }
    // how far along its leg a cabin is, t seconds after pulling out
    const gone = (l, t) => t < ACCEL ? SPEED * t * t / (2 * ACCEL)
      : t > l.run - ACCEL ? l.length - SPEED * (l.run - t) ** 2 / (2 * ACCEL) : SPEED * (t - ACCEL / 2);
    // where a cabin is at a moment of its round trip, and whether it is standing at a station
    function where(time) {
      const t = ((time % period) + period) % period;
      let n = legs.length - 1;
      while (legs[n].start > t) n--;
      const l = legs[n], u = t - l.start;
      if (u < SWING) {   // just in: it turns to face the way it leaves
        const a = legs[(n + legs.length - 1) % legs.length].at(1), b = l.at(0), e = u / SWING, k = e * e * (3 - 2 * e);
        const turn = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
        return { leg: n, stopped: false, turning: true, x: a.x + (b.x - a.x) * k, y: a.y, z: a.z + (b.z - a.z) * k, yaw: a.yaw + turn * k };
      }
      const stopped = u < SWING + DWELL;
      return { leg: n, stopped, ...l.at(stopped ? 0 : gone(l, u - SWING - DWELL) / l.length) };
    }

    const cabins = Array.from({ length: CABINS }, (_, i) => {
      const mesh = cabin([0xf2b020, 0x3a7ac0, 0xd8483c, 0x4a9a60][i % 4]);
      scene.add(mesh);
      return { mesh, offset: i * period / CABINS };
    });
    const rider = { x: 0, y: 0, z: 0, yaw: 0 };
    let clock = 0, ride = null;
    function place() {
      for (const c of cabins) {
        const p = c.now = where(clock + c.offset);
        c.mesh.position.set(p.x, p.y - HANG, p.z); c.mesh.rotation.y = p.yaw;
      }
      if (!ride) return;
      const p = ride.cabin.now;
      Object.assign(rider, { x: p.x, y: p.y - HANG, z: p.z, yaw: p.yaw });
      // the ride is over once the cabin stands at the next station, or has been moved past it
      if (p.leg !== ride.leg && !p.turning) ride.over = true;
    }
    // the cabin standing at a station and about to leave that way, if there is one
    const standing = (from, dir) => {
      const leg = dir > 0 ? from : 2 * spans.length - from;
      return cabins.find(c => c.now.stopped && c.now.leg === leg);
    };
    place();
    return {
      solids, rider, cabins,
      spots: stations.map(([x, y]) => ({ x: MAP.wx(x), z: MAP.wz(y) })),
      // dir is 1 towards the far end of the line and -1 back again
      waiting: (from, dir) => !!standing(from, dir),
      // gets into the cabin that is standing there; false if there is none
      ride(from, dir) {
        const c = standing(from, dir);
        if (!c) return false;
        ride = { cabin: c, leg: c.now.leg, to: from + dir, over: false };
        place();
        return true;
      },
      // the station reached, once the ride is over
      step() { return ride && ride.over ? this.finish() : null; },
      // gets out at the station being made for, without touching the cabins
      finish() {
        if (!ride) return null;
        const to = ride.to;
        ride = null;
        return to;
      },
      get riding() { return !!ride; },
      update(dt) { clock += dt; place(); },
      get clock() { return clock % period; },
      // follows another device's clock: small differences are eased away, large ones made up at once
      follow(time) {
        const gap = (((time - clock) % period) + period * 1.5) % period - period / 2;
        clock += Math.abs(gap) > 2 ? gap : gap * .15;
      },
    };
  }

  return { stations, line, inside, paint, build, cable };
})();
