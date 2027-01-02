// The parachute: whoever has done 30 missions may jump out of a plane, a helicopter, the airliner or a cabin of the cable car.
// First one falls, face down; then the canopy opens, by the button or in good time by itself, and one glides to wherever one likes.
const PARACHUTE = (() => {
  const NEED = 30, LEAST = 16;   // missions; and how high above everything one has to be to jump
  const FALL = 34, SINK = 6, DIVE = 13, SAFE = 36;   // units a second; it opens by itself this far above the ground
  const SUITS = [[0xe8402c, 0xfff4e0], [0x2f6fd0, 0xffd23e], [0x2fa866, 0xffffff], [0x8a4fd0, 0xff9a3c]];

  function canopy([a, b]) {
    const g = new THREE.Group(), R = 3.5, gores = 10, top = .47 * Math.PI, mats = [a, b].map(color => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
    for (let i = 0; i < gores; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(R, 4, 7, i / gores * Math.PI * 2, Math.PI * 2 / gores, .1, top - .1), mats[i % 2]); m.scale.y = .72; m.castShadow = true; g.add(m); }
    const p = []; for (let i = 0; i < gores; i++) { const t = i / gores * Math.PI * 2, s = Math.cos(t) > 0 ? .3 : -.3; p.push(-R * Math.cos(t) * Math.sin(top), R * .72 * Math.cos(top), R * Math.sin(t) * Math.sin(top), -s, -4.3, 0); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xf4f4f4 })));
    g.userData.whole = true; g.visible = false; return g;
  }

  // the shortest way off a roof that does not lead up a taller wall
  function wayOff(roof, x, z, h, yaw) {
    for (let d = 2; d < 80; d += 2) for (let i = 0; i < 24; i++) {
      const a = yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12, at = k => roof(x + Math.sin(a) * k, z + Math.cos(a) * k); if (at(d) > h - 2) continue;
      let clear = true; for (let k = 2; k < d && clear; k += 2) clear = at(k) < h + .4; if (clear) return a;
    }
    return yaw + .01;
  }

  // g: { scene, man, surface(x, z, y), top(x, z), heat(x, z), volcano, edge, sfx, landed(force) }
  function make(g) {
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turned = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), held = new Map();
    let jump = null;
    // the canopy over somebody: state 0 none, 1 falling, 2 open
    function show(key, state, m, dt) {
      let c = held.get(key); if (!c) { if (state !== 2) return; c = { mesh: canopy(SUITS[key % SUITS.length]), full: 0 }; g.scene.add(c.mesh); held.set(key, c); }
      if (state === 2) c.full = Math.min(1, c.full + dt * 1.7); else c.full = Math.max(0, c.full - dt * 1.4);   // it collapses when one is down
      c.mesh.visible = c.full > 0; if (!c.full) return;
      const k = c.full * c.full * (3 - 2 * c.full), down = state !== 2;
      if (!down) { c.mesh.position.set(m.position.x, m.position.y + 3.3 * m.scale.y / .5 * .55 + 4.6, m.position.z); c.mesh.rotation.set(m.rotation.x * .8, m.rotation.y, m.rotation.z, 'YXZ'); c.mesh.scale.set(.15 + .85 * k, 1.35 - .35 * k, .15 + .85 * k); }
      else { c.mesh.position.y -= dt * 7 * (1 - c.full * .5); c.mesh.position.x -= Math.sin(c.mesh.rotation.y) * dt * 2; c.mesh.position.z -= Math.cos(c.mesh.rotation.y) * dt * 2; c.mesh.rotation.x -= dt * .6; c.mesh.scale.set(.6 + .5 * k, .1 + .9 * k, .6 + .5 * k); }
    }
    // how somebody hangs there
    function hang(mesh, state, t, turn = 0) { ETHAN.fly(mesh, state, t); if (state === 1) mesh.rotation.z = Math.sin(t * 1.7) * .12 - turn * .5; }
    return {
      NEED, show, hang,
      get on() { return !!jump; }, get state() { return !jump ? 0 : jump.open ? 2 : 1; }, get turn() { return jump ? jump.turn : 0; },
      leap(o, vx, vz) { jump = { vx, vz, vy: 2, t: 0, open: false, turn: 0, last: { x: o.x, z: o.z } }; g.sfx.whoosh(.5); },
      pull() { if (jump && !jump.open) { jump.open = true; jump.at = jump.t; g.sfx.canopy(); } },
      stop() { jump = null; },
      // push: { way, force } or null, which way the player wants to go; fast: down quickly. Returns true once on the ground
      step(o, dt, push, fast) {
        const j = jump; if (Math.hypot(o.x - j.last.x, o.z - j.last.z) > 8) { jump = null; return true; }   // put somewhere else in the meantime
        j.t += dt; const land = g.surface(o.x, o.z, o.y), up = o.y - land;
        if (!j.open && up < SAFE && j.t > .35) this.pull();
        const open = j.open ? Math.min(1, (j.t - j.at) * 1.4) : 0, sink = j.open ? fast ? DIVE : SINK : FALL;
        j.vy += (-sink - j.vy) * (1 - Math.exp(-dt * (j.open ? .6 + 3.2 * open : .75)));
        // while falling one drifts where one leans; below the canopy one always glides on a little
        if (push) { const by = turned(o.yaw, push.way) * (1 - Math.exp(-dt * (j.open ? 1.7 : 2.6))); o.yaw += by; j.turn += (clamp(by / dt, -1, 1) - j.turn) * (1 - Math.exp(-dt * 4)); } else j.turn *= Math.exp(-dt * 3);
        const go = j.open ? 5 + (push ? 6 * push.force : 0) : push ? 17 * push.force : 0, k = 1 - Math.exp(-dt * (j.open ? 1.6 : .7));
        j.vx += (Math.sin(o.yaw) * go - j.vx) * k; j.vz += (Math.cos(o.yaw) * go - j.vz) * k;
        // roofs and the lid over the crater: one slips off at the side, and never into a wall
        const roof = (x, z) => Math.max(g.top(x, z), g.heat(x, z)), was = roof(o.x, o.z); let x = clamp(o.x + j.vx * dt, g.edge.x0 + 4, g.edge.x1 - 4), z = clamp(o.z + j.vz * dt, g.edge.z0 + 4, g.edge.z1 - 4);
        const next = roof(x, z); if (next > o.y + .4 && next > was + .2) { if (roof(o.x, z) <= Math.max(was, o.y)) x = o.x; else if (roof(x, o.z) <= Math.max(was, o.y)) z = o.z; else { x = o.x; z = o.z; } j.vx *= .6; j.vz *= .6; j.way = null; j.stuck = .8; }
        let y = o.y + j.vy * dt; o.x = j.last.x = x; o.z = j.last.z = z; const floor = g.surface(x, z, o.y), over = roof(x, z); j.roofed = false;
        if (over > floor + 1.3 && y < over && o.y >= over - .6) {
          y = over; j.vy = 0; j.roofed = true; const hot = g.heat(x, z) > floor + 1.3, free = !j.way && !hot ? wayOff(roof, x, z, over, o.yaw) : j.way, way = hot ? Math.atan2(x - g.volcano.x, z - g.volcano.z) : push && !(j.stuck > 0) ? o.yaw : (j.way = free, free), v = Math.hypot(j.vx, j.vz) < 7 || hot || !push ? 9 : 0; if (v) { j.vx = Math.sin(way) * v; j.vz = Math.cos(way) * v; }
          if (!j.open) this.pull();
        }
        if (j.stuck > 0) j.stuck -= dt; if (!j.roofed) j.way = null;
        o.y = y; if (y > floor + .02) return false;
        o.y = floor; const force = -j.vy; jump = null; g.landed(force); return true;
      },
      // where the body is, for the picture
      place(o, t) {
        const m = o.mesh, h = 4.6 * m.scale.y; if (!jump) return;
        if (!jump.open) { const tilt = Math.min(1.4, jump.t * 3); m.rotation.set(tilt, o.yaw, 0, 'YXZ'); hang(m, 1, t, jump.turn); const back = Math.sin(tilt) * h / 2; m.position.set(o.x - Math.sin(o.yaw) * back, o.y + .6, o.z - Math.cos(o.yaw) * back); }
        else { const k = Math.min(1, (jump.t - jump.at) * 2.4); m.rotation.set(1.4 * (1 - k) + .1 * k, o.yaw, -jump.turn * .32 + Math.sin(t * 1.3) * .05, 'YXZ'); if (jump.roofed) ETHAN.pose(m, Math.sin(t * 12)); else hang(m, 2, t); m.position.set(o.x, o.y, o.z); }
      },
    };
  }
  return { NEED, LEAST, make };
})();
