// The computer's drivers. They run along the middle line of the race course with a sideways offset, brake for the
// bends, go round oil and rocks when they notice them, and round each other and the players.
const RIVALS = (() => {
  // how fast they are, and how often they notice what lies ahead
  const LEVELS = [{ pace: .76, eye: .55 }, { pace: .88, eye: .8 }, { pace: .99, eye: .95 }];
  const TOP = 34.5, GRIP = 27, BRAKE = 15, ROOM = MOUNTAIN.ROAD / 2 - 20;   // units a second; rug pixels
  const { LAP } = MOUNTAIN;

  // the highest speed at each place, slowing down in time for what comes next
  const N = 1200, limit = new Float32Array(N).fill(TOP);
  for (let i = 0; i < N; i++) limit[i] = Math.min(TOP, Math.sqrt(GRIP / Math.max(1e-4, Math.abs(MOUNTAIN.path(i / N).bend) * 10)));
  for (let k = N * 2; k > 0; k--) { const i = k % N, next = limit[(i + 1) % N]; limit[i] = Math.min(limit[i], Math.sqrt(next * next + 2 * BRAKE * LAP / N)); }

  // `place` sets a car down on the road; `struck` is told the number of a rock that one of them has run into
  function make({ hazards, place, CAR, struck }) {
    let list = [], level = LEVELS[1];
    function start(cars, lv, grid) {
      clear(); level = LEVELS[lv] || LEVELS[1];
      list = cars.map((car, i) => ({ car, total: grid[i][0], off: grid[i][1], want: grid[i][1], v: 0, stuck: -1, slip: 0, time: 0, seen: {}, trim: 1 + (i - 1) * .018, lane: [0, 55, -55][i] }));
      for (const c of list) { c.car.rival = true; set(c, 0, 0); }
    }
    function set(c, side, dt) {
      const p = MOUNTAIN.path(((c.total % 1) + 1) % 1, c.off), { car } = c;
      Object.assign(car, { x: MAP.wx(p.x), z: MAP.wz(p.y), y: p.h, v: c.v, slick: 0, skew: 0 });
      car.steer = Math.max(-1, Math.min(1, side * .12 + p.bend * 500));
      car.yaw = p.yaw + Math.atan2(side, Math.max(8, c.v)) + (c.slip > 0 ? Math.sin(c.slip * 9) * .5 : 0);
      place(car);
      for (const w of car.mesh.userData.wheels) w.rotation.x += c.v * dt / (1.05 * CAR);
      for (const f of car.mesh.userData.front) f.rotation.y = car.steer * .45;
    }
    // ahead of a, along the lap, in units: -half a lap to half a lap
    const gap = (a, b) => (((b - a) % 1 + 1.5) % 1 - .5) * LAP;

    // people: where the players are on the lap, as { along, off, v }. `lead` is how far the first of them has got.
    function step(dt, people, lead) {
      for (const c of list) {
        const along = ((c.total % 1) + 1) % 1;
        if (c.stuck >= 0) {
          c.v = 0;
          const h = hazards.list[c.stuck];
          if (!h || h.state === 'breaking' || h.state === 'gone') c.stuck = -1;
          set(c, 0, dt); continue;
        }
        let top = limit[Math.floor(along * N) % N] * level.pace * c.trim, want = c.lane;
        // never far out of sight of the players: a little slower when well ahead, a little faster when well behind
        if (lead !== null && !c.time) { const far = (c.total - lead) * LAP; top *= far > 70 ? .92 : far < -90 ? 1.06 : 1; }
        hazards.list.forEach((h, n) => {
          if (h.state === 'gone' || h.state === 'breaking') return;
          const d = gap(along, h.along), beside = Math.abs(h.off - c.off);
          if (d > 45 || d < -4) return;
          if (!(n in c.seen)) c.seen[n] = Math.random() < level.eye;
          if (c.seen[n] && Math.abs(h.off - want) < 44) want = h.off + (h.off > 0 ? -46 : 46);
          if (Math.abs(d) < (h.kind === 'rock' ? 3 : 2.5) && beside < 26) {
            if (h.kind === 'rock') { c.stuck = n; if (h.state === 'whole') { hazards.hit(n); struck(n); } }
            else if (c.slip <= 0) { c.slip = 1; c.v *= .7; }
          }
        });
        for (const o of [...people, ...list.filter(o => o !== c).map(o => ({ along: ((o.total % 1) + 1) % 1, off: o.off, v: o.v }))]) {
          const d = gap(along, o.along);
          if (d < 0 || d > 16 || Math.abs(o.off - c.off) > 34) continue;
          if (o.v < c.v + 3) want = o.off + (o.off > 0 ? -42 : 42);
          if (d < 7 && Math.abs(o.off - c.off) < 26) top = Math.min(top, Math.max(4, o.v - 1));
        }
        want = Math.max(-ROOM, Math.min(ROOM, want));
        if (c.time) top = Math.max(0, 26 - (performance.now() - c.ended) / 90);    // over the line: rolls to a stop
        if (c.slip > 0) { c.slip -= dt; top *= .8; }
        c.v += Math.max(-24 * dt, Math.min(17 * dt, top - c.v));
        const most = Math.min(9, c.v * .3) * 10 * dt, was = c.off;
        c.off += Math.max(-most, Math.min(most, (want - c.off) * Math.min(1, dt * 3)));
        c.total += c.v * dt / LAP;
        set(c, dt ? (c.off - was) / 10 / dt : 0, dt);
      }
    }
    // on the other device they only follow what they are told, and roll on in between
    function follow(dt) {
      for (const c of list) {
        const was = c.off;
        if (c.told) { const k = 1 - Math.exp(-dt * 8); c.told.total += c.told.v * dt / LAP; const far = c.told.total - c.total; c.total += Math.abs(far) > .01 ? far : c.v * dt / LAP + (far - c.v * dt / LAP) * k; c.off += (c.told.off - c.off) * k; c.v = c.told.v; }
        set(c, dt ? (c.off - was) / 10 / dt : 0, dt);
      }
    }
    const tell = () => list.map(c => [+c.total.toFixed(5), +c.off.toFixed(1), +c.v.toFixed(2), +c.time.toFixed(3)]);
    function hear(all) {
      if (!Array.isArray(all) || all.length !== list.length) return;
      all.forEach((d, i) => {
        if (!Array.isArray(d) || d.length !== 4 || !d.every(Number.isFinite) || Math.abs(d[0]) > 9 || Math.abs(d[1]) > 100 || d[2] < 0 || d[2] > 60 || d[3] < 0) return;
        list[i].told = { total: d[0], off: d[1], v: d[2] }; if (d[3] && !list[i].time) { list[i].time = d[3]; list[i].ended = performance.now(); }
      });
    }
    // back to where they are parked
    function clear() {
      for (const c of list) { const { car } = c; car.rival = false; Object.assign(car, { x: car.home.x, y: 0, z: car.home.z, yaw: car.home.yaw, v: 0, steer: 0 }); place(car); }
      list = [];
    }
    // one that a player has got into is no longer the computer's
    function drop(car) { list = list.filter(c => c.car !== car || (car.rival = false)); }
    return { start, step, follow, tell, hear, clear, drop, get list() { return list; } };
  }

  return { make, LEVELS };
})();
