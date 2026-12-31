// A crane at every dock. Left alone it shifts a container between a barge and a stack;
// park on the yellow ring and it will lift you and your car for a swing over the sea.
const CRANES = (() => {
  const REACH = 9, TOP = 20, DOWN = 2.4, UP = 13, PERIOD = 14;
  const ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * ease(Math.max(0, Math.min(1, t)));
  // the short way round from one angle to another
  const turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * ease(Math.max(0, Math.min(1, t)));

  function make(scene, ports) {
    const mats = new Map();
    const mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
    const part = (parent, w, h, d, color, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
    };

    const cranes = ports.map((port, i) => {
      const inX = Math.sin(port.yaw), inZ = Math.cos(port.yaw);        // towards land
      let sideX = inZ, sideZ = -inX;
      if (i === 0 && sideZ > 0) { sideX = -sideX; sideZ = -sideZ; }    // the harbour crane stands north of its pier
      const spot = { x: port.x + inX * 14, z: port.z + inZ * 14 };
      const x = spot.x + sideX * REACH, z = spot.z + sideZ * REACH;
      const toBarge = Math.atan2(sideX, sideZ), toPier = toBarge + Math.PI, toStack = Math.atan2(inX, inZ);

      part(scene, 5, 1.4, 5, 0x6b6772, x, .3, z);                      // footing
      part(scene, 1.6, TOP, 1.6, 0xf2b020, x, TOP / 2, z);
      part(scene, 7, .8, 4.5, 0x2f4a80, x + sideX * REACH, .2, z + sideZ * REACH).rotation.y = toBarge + Math.PI / 2; // barge
      part(scene, 5, .9, 5, 0x86654a, x + inX * REACH, .1, z + inZ * REACH);                                   // stack
      part(scene, 3.4, 1.8, 2, 0x3a7ac0, x + inX * REACH, 1.5, z + inZ * REACH);
      const ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.4, 32), new THREE.MeshBasicMaterial({ color: 0xffcf33, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(spot.x, .12, spot.z); scene.add(ring);

      const jib = new THREE.Group(); jib.position.set(x, TOP, z); scene.add(jib);
      part(jib, 2.4, 2, 2.4, 0xf4f2ea, 0, .6, 0);                      // cab
      part(jib, .9, .9, REACH + 3, 0xf2b020, 0, 1.6, (REACH + 3) / 2);
      part(jib, .9, .9, 5, 0xf2b020, 0, 1.6, -2.5);
      part(jib, 2.2, 1.8, 2, 0x55555f, 0, 1.2, -5);                    // counterweight
      const cable = part(jib, .18, 1, .18, 0x222229, 0, 0, REACH); cable.userData.moves = true;
      const hook = part(jib, 1.2, .6, 1.2, 0x222229, 0, 0, REACH); hook.userData.moves = true;
      const load = new THREE.Group(); scene.add(load);
      part(load, 3.4, 1.8, 2, [0xd8483c, 0x4a9a68, 0xe0a030, 0x9a5ac0, 0x3a7ac0, 0xe0218a][i], 0, 0, 0);

      return { x, z, spot, angle: toBarge, height: UP, toBarge, toPier, toStack, jib, cable, hook, load, clock: i * 2.7 };
    });

    // puts the jib and hook where the crane says they are
    function pose(c) {
      c.jib.rotation.y = c.angle;
      const top = c.height + .3, length = Math.max(.2, TOP + 1.2 - top);
      c.cable.scale.y = length; c.cable.position.y = 1.2 - length / 2;
      c.hook.position.y = c.height - TOP + .3;
    }
    const at = c => ({ x: c.x + Math.sin(c.angle) * REACH, z: c.z + Math.cos(c.angle) * REACH });

    // the everyday job: the container goes to the stack, then back to the barge, and so on
    function work(c, dt) {
      c.clock = (c.clock + dt) % (PERIOD * 2);
      const back = c.clock >= PERIOD, t = c.clock % PERIOD;
      const from = back ? c.toStack : c.toBarge, to = back ? c.toBarge : c.toStack;
      const rest = a => a === c.toBarge ? 1.5 : 3.3;                   // the stack is a box higher
      let carrying = false;
      if (t < 2) c.height = mix(UP, rest(from), t / 2);
      else if (t < 4) { carrying = true; c.height = mix(rest(from), UP, (t - 2) / 2); }
      else if (t < 7) { carrying = true; c.angle = turn(from, to, (t - 4) / 3); }
      else if (t < 9) { carrying = true; c.height = mix(UP, rest(to), (t - 7) / 2); }
      else if (t < 11) c.height = mix(rest(to), UP, (t - 9) / 2);
      if (t < 4) c.angle = from;
      if (t >= 9) c.angle = to;
      pose(c);
      // where the box is: on the hook, or waiting at whichever end it was left
      const a = carrying ? c.angle : t < 2 ? from : to;
      c.load.position.set(c.x + Math.sin(a) * REACH, carrying ? c.height - .9 : rest(a) - .9, c.z + Math.cos(a) * REACH);
      c.load.rotation.y = a + Math.PI / 2;
    }

    // ---------- the ride ----------
    const LASTS = 10.8;
    let ride = null;
    const others = new Map();   // the friends' rides by their seat, never two on the same crane
    const rider = { x: 0, y: 0, z: 0, yaw: 0, spin: 0 };
    const begin = (i, yaw, t = 0) => {
      const c = cranes[i];
      c.load.visible = false;
      return { c, i, t, from: c.angle, height: c.height, yaw };
    };
    const end = r => { r.c.load.visible = true; r.c.clock = 11; };
    // puts crane and rider where they are at this moment of the ride
    function swing(r, out) {
      const { c, t } = r;
      let y = 0, angle = c.toPier;
      if (t < 1.8) { c.angle = turn(r.from, c.toPier, t / 1.2); c.height = mix(r.height, DOWN + .7, (t - .6) / 1.2); }
      else {
        if (t < 3.6) y = mix(0, UP - 2, (t - 1.8) / 1.8);
        else if (t < 9) { y = UP - 2; angle = c.toPier + Math.PI * 2 * ease((t - 3.6) / 5.4); }
        else y = mix(UP - 2, 0, (t - 9) / 1.8);
        c.angle = angle; c.height = y + DOWN + .7;
      }
      pose(c);
      Object.assign(out, at({ x: c.x, z: c.z, angle }), { y, yaw: r.yaw, spin: angle - c.toPier });
    }
    function start(i, yaw) { ride = begin(i, yaw); swing(ride, rider); }
    // returns true once the rider is back on the ground
    function step(dt) {
      ride.t += dt;
      swing(ride, rider);
      if (ride.t < LASTS) return false;
      end(ride); ride = null;
      return true;
    }
    const busy = c => (ride && ride.c === c) || [...others.values()].some(o => o.c === c);

    return {
      cranes, rider, others, start, step,
      finish: () => ride && step(99),
      get riding() { return !!ride; },
      get ride() { return ride; },
      get riderYaw() { return ride && ride.yaw; },
      // a friend's ride as they tell it, or null when they are not on a crane
      follow(who, i, t, yaw) {
        let other = others.get(who);
        if (other && other.i !== i) { end(other); others.delete(who); other = null; }
        if (i === null || (!other && busy(cranes[i]))) return;
        if (!other) others.set(who, other = Object.assign(begin(i, yaw, t), { rider: { ...rider } })); else other.t += (t - other.t) * (Math.abs(t - other.t) > .7 ? 1 : .2);
        swing(other, other.rider);
      },
      get clocks() { return cranes.map(c => +c.clock.toFixed(3)); },
      // follows the everyday work on another device
      followClocks(list) {
        cranes.forEach((c, i) => {
          if (busy(c)) return;
          const round = PERIOD * 2, gap = (((list[i] - c.clock) % round) + round * 1.5) % round - round / 2;
          c.clock = (c.clock + (Math.abs(gap) > 1 ? gap : gap * .15) + round) % round;
        });
      },
      update(dt) {
        for (const c of cranes) if (!busy(c)) work(c, dt);
        for (const o of others.values()) { o.t = Math.min(LASTS, o.t + dt); swing(o, o.rider); }
      },
    };
  }

  return { make };
})();
