// The pets: Fifi and Lele, two dogs, and Miscko, a cat. Any of them can come along. All face +z, feet at 0.
// This file also moves them: beside whoever walks, and up on whatever they ride.
const PETS = (() => {
  // `spares` are the coats of the second, third and fourth when several players bring the same pet
  const list = [
    { name: 'Fifi', dog: true, bow: 0xf26fa5, coat: 0xf3dfbf, light: 0xfffaf0, extra: 0xd9b27c, collar: 0xf26fa5, spares: [
      { coat: 0xb9b4c4, light: 0xf4f2f8, extra: 0x8b849c, bow: 0xa06ae0, collar: 0xa06ae0 }, { coat: 0xd98f5c, light: 0xffe9d2, extra: 0xa8602f, bow: 0x3fa8d8, collar: 0x3fa8d8 }, { coat: 0x6a4a38, light: 0xc9a584, extra: 0x46301f, bow: 0xf2c230, collar: 0xf2c230 }] },
    { name: 'Lele', dog: true, patch: true, coat: 0xfaf6ee, light: 0xa8672f, extra: 0x8a5228, collar: 0x2f7fe0, spares: [
      { light: 0x4a4a52, extra: 0x34343c, collar: 0x4aa868 }, { light: 0xe0b04a, extra: 0xb8862a, collar: 0xd8483c }, { light: 0x8a98b0, extra: 0x64718a, collar: 0xf29a2e }] },
    { name: 'Miscko', coat: 0xfbf8f2, light: 0xffffff, extra: 0x2a2830, spot: 0x96602f, collar: 0xd8483c, spares: [
      { extra: 0x7d8594, collar: 0xf2b020 }, { extra: 0xd9863a, spot: 0x2a2830, collar: 0x3f9ad0 }, { coat: 0x3a3642, light: 0x4c4856, extra: 0xf4f0e8, spot: 0x96602f, collar: 0x58c44a }] },
  ];

  function make(n, nth = 0) {
    const kind = list[n], look = nth ? { ...kind, ...kind.spares[nth - 1] } : kind;
    const g = new THREE.Group(), mat = c => new THREE.MeshLambertMaterial({ color: c });
    const coat = mat(look.coat), light = mat(look.light), extra = mat(look.extra), collar = mat(look.collar), dark = mat(0x1c1820), white = mat(0xffffff), pink = mat(0xf08fb0);
    const put = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
    const ball = r => new THREE.SphereGeometry(r, 14, 10), cyl = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 12), cone = (r, h) => new THREE.ConeGeometry(r, h, 10);
    const pivot = (x, y, z, parent = g) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };
    const eyes = (head, x, y, z, r = .1) => { for (const s of [-1, 1]) { put(ball(r), dark, s * x, y, z, head); put(ball(r * .4), white, s * x + .03, y + r * .45, z + r * .75, head); } };
    let legs = [], head, tail;
    const paws = (x, z, h, r) => { legs = [[-x, z], [x, z], [-x, -z], [x, -z]].map(([px, pz]) => {
      const leg = pivot(px, h, pz);
      put(cyl(r, r * .9, h), coat, 0, -h / 2, 0, leg); put(ball(r * 1.15), light, 0, -h + r * .7, r * .3, leg).scale.y = .65;
      return leg;
    }); };

    if (kind.dog) {
      paws(.3, .55, .75, .15);
      put(ball(.6), coat, 0, 1.05, 0).scale.set(.8, .75, 1.4); put(ball(.4), light, 0, .92, .5).scale.set(.95, .9, .8);
      head = pivot(0, 1.75, .85);
      put(ball(.48), coat, 0, 0, 0, head); put(ball(.27), light, 0, -.13, .4, head).scale.set(1, .8, 1.15); put(ball(.1), dark, 0, -.02, .7, head);
      put(ball(.1), pink, 0, -.3, .58, head).scale.set(.9, .4, 1.2);
      eyes(head, .2, .12, .4);
      for (const s of [-1, 1]) { const ear = put(ball(.24), extra, s * .45, .02, -.05, head); ear.scale.set(.45, 1.35, .85); ear.rotation.z = s * .25; }
      if (look.patch) { put(ball(.4), light, .1, 1.17, -.32).scale.set(.95, .87, 1.1); put(ball(.27), light, .22, .16, .16, head); }   // Lele: brown on his back and round one eye
      if (look.bow) {   // Fifi: a bow between the ears, fluffy ends to her ears
        const m = mat(look.bow), bow = pivot(0, .5, .1, head);
        for (const s of [-1, 1]) { const loop = put(cone(.19, .36), m, s * .19, 0, 0, bow); loop.rotation.z = s * Math.PI / 2; loop.scale.z = .6; put(ball(.17), extra, s * .55, -.3, -.05, head); }
        put(ball(.1), m, 0, 0, .04, bow);
      }
      tail = pivot(0, 1.3, -.75); const t = put(cyl(.06, .12, .7), coat, 0, .25, -.15, tail); t.rotation.x = -.5; put(ball(.1), light, 0, .56, -.32, tail);
    } else {
      paws(.24, .48, .7, .12);
      put(ball(.52), coat, 0, .98, 0).scale.set(.75, .74, 1.4); put(ball(.32), light, 0, .9, .45);
      put(ball(.3), extra, .12, 1.13, -.4).scale.set(.95, .85, 1.1); put(ball(.2), mat(look.spot), -.22, 1.12, .12);   // black patches, and a single brown one
      head = pivot(0, 1.62, .72);
      put(ball(.46), coat, 0, 0, 0, head).scale.set(1.08, .92, .95); put(ball(.2), light, 0, -.14, .33, head).scale.set(1.3, .8, .8); put(ball(.055), pink, 0, -.05, .49, head);
      put(ball(.27), extra, .23, .17, .1, head).scale.set(.95, 1, 1.05);   // one over an eye, up to the ear
      eyes(head, .2, .08, .4);
      for (const s of [-1, 1]) { put(new THREE.ConeGeometry(.19, .42, 4), s > 0 ? extra : coat, s * .28, .45, 0, head).rotation.z = -s * .2; put(new THREE.ConeGeometry(.1, .25, 4), pink, s * .28, .42, .09, head).rotation.z = -s * .2; }
      tail = pivot(0, 1.15, -.65);
      put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0, .15, -.4], [0, .7, -.55], [0, 1.05, -.35]].map(v => new THREE.Vector3(...v))), 12, .09, 8), coat, 0, 0, 0, tail); put(ball(.12), extra, 0, 1.05, -.35, tail);
    }
    const [cy, cz, cr] = kind.dog ? [1.4, .62, .34] : [1.32, .52, .29];
    put(new THREE.TorusGeometry(cr, .07, 8, 20), collar, 0, cy, cz).rotation.x = Math.PI / 2 + .5;
    put(ball(.09), mat(0xf4c84a), 0, cy - cr * .75, cz + cr * .95);   // its tag
    g.userData = { legs, head, tail, dog: kind.dog };
    return FUSE.group(g);
  }

  // what a catcher wears: helmet and cage, chest protector, shin guards and a mitt
  function dress(g) {
    const { head, legs, dog } = g.userData, mat = c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }), blue = mat(0x24459c), red = mat(0xe0362c), steel = mat(0xcfd6de), tan = mat(0x9a5a2c), out = [];
    const put = (parent, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.visible = false; parent.add(o); out.push(o); return o; };
    const r = dog ? .56 : .53, deep = dog ? 1.5 : 1.2;
    put(head, new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI * .42), blue, 0, .04, -.03); put(head, new THREE.BoxGeometry(.5, .05, .3), blue, 0, .27, .55);
    for (const y of [-.32, -.1, .13]) { const o = put(head, new THREE.TorusGeometry(r, .035, 6, 18, Math.PI), steel, 0, y, 0); o.rotation.x = Math.PI / 2; o.scale.y = deep; }
    for (const x of [-.2, .2]) put(head, new THREE.CylinderGeometry(.03, .03, .5, 6), steel, x, -.1, r * deep * .93);
    const chest = put(g, new THREE.SphereGeometry(.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, 1.0, dog ? .52 : .42); chest.rotation.x = Math.PI / 2; chest.scale.set(1.02, .8, 1);
    for (const y of [-.12, .12]) put(g, new THREE.BoxGeometry(.62, .06, .06), blue, 0, 1.0 + y, dog ? .9 : .8);
    legs.forEach(l => put(l, new THREE.BoxGeometry(.3, .42, .1), red, 0, -.34, .16));
    const mitt = put(legs[1], new THREE.SphereGeometry(.34, 14, 10), tan, 0, -.78, .12); mitt.scale.set(1.1, .55, 1.1); put(legs[1], new THREE.TorusGeometry(.26, .08, 8, 16), tan, 0, -.92, .12).rotation.x = Math.PI / 2;
    return out;
  }

  const SIZE = .5, turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

  // One pet with its owner. `world` says how high the ground is and pushes things out of walls.
  // on the Moon they wear a glass ball over the head, like everybody else
  const glass = new THREE.MeshLambertMaterial({ color: 0xdcefff, transparent: true, opacity: .28, depthWrite: false });
  function bubble(body, on) {
    const u = body.userData; if (!u.glass && !on) return;
    if (!u.glass) {
      const head = u.head, turned = head.rotation.clone(), from = head.parent; head.rotation.set(0, 0, 0); from.remove(head); const at = head.position.clone(), size = head.scale.clone(); head.position.set(0, 0, 0); head.scale.set(1, 1, 1); head.updateMatrixWorld(true);
      const ball = new THREE.Box3().setFromObject(head).getBoundingSphere(new THREE.Sphere()); head.position.copy(at); head.scale.copy(size); head.rotation.copy(turned); from.add(head);
      u.glass = new THREE.Mesh(new THREE.SphereGeometry(ball.radius * .88, 18, 14), glass); u.glass.position.copy(ball.center); head.add(u.glass);
    }
    u.glass.visible = on;
  }
  function companion(scene, world) {
    const bodies = {}, pos = new THREE.Vector3(), from = new THREE.Vector3(), goal = new THREE.Vector3(), way = new THREE.Vector3();
    let body = null, on = null, hop = 1, shown = false, yaw = 0, stride = 0, swing = 0, clock = 0, trail = [], fresh = true;
    function wear(n, look) {
      const key = n + '/' + look;
      const next = n < 0 ? null : bodies[key] || (bodies[key] = (() => { const m = make(n, look); m.scale.setScalar(SIZE); m.rotation.order = 'YXZ'; m.visible = false; scene.add(m); return m; })());
      if (next === body) return;
      if (body) body.visible = false;
      if (!body) fresh = true;
      body = next;
    }
    // owner: null when there is nobody to be with, or { x, y, z, yaw, seat }, where seat is { mesh, at: [x, y, z] }; post: { x, z, yaw }, a place to catch balls at, if any
    // in that mesh's own measure while something carries them
    function update(dt, n, look, owner) {
      wear(n, look);
      if (!body) return;
      if (!owner) { body.visible = false; fresh = true; on = null; return; }
      clock += dt; bubble(body, owner.y < -1000);
      const seat = owner.seat || null, post = !seat && owner.post || null, key = seat ? seat.mesh.uuid : post ? 'post' : null;
      if (post || body.userData.gear) for (const o of body.userData.gear ||= dress(body)) o.visible = !!post;
      let moved = 0;
      if (key !== on || fresh) { from.copy(pos); hop = 0; on = key; trail = []; }
      if (seat) {
        way.set(...seat.at).multiplyScalar(seat.mesh.scale.x).applyQuaternion(seat.mesh.quaternion);
        goal.copy(seat.mesh.position).add(way);
      } else if (post) goal.set(post.x, world.height(post.x, post.z, owner.y), post.z);
      else {
        // where the owner has walked, a step behind and a little to the side
        const last = trail[trail.length - 1];
        if (last && Math.hypot(owner.x - last.x, owner.z - last.z) > 8) trail = [];
        if (!trail.length || Math.hypot(owner.x - last.x, owner.z - last.z) > .25) trail.push({ x: owner.x, y: owner.y, z: owner.z });
        while (trail.length > 1 && Math.hypot(owner.x - trail[1].x, owner.z - trail[1].z) > .5) trail.shift();
        const c = trail[0], heel = { x: c.x + Math.cos(owner.yaw) * 1.2, y: c.y, z: c.z - Math.sin(owner.yaw) * 1.2 };
        world.push(heel);
        const spot = (world.wet(heel.x, heel.z, owner.y) && !world.wet(owner.x, owner.z, owner.y)) || Math.hypot(heel.x - owner.x, heel.z - owner.z) > 4 ? c : heel;
        goal.set(spot.x, world.height(spot.x, spot.z, owner.y), spot.z);
      }
      if (hop < 1) {
        // up on to it or down from it, in one jump; from far away, or out of nowhere, it is simply there
        if (fresh || from.distanceTo(goal) > 25) hop = 1; else hop = Math.min(1, hop + dt / .5);
        pos.lerpVectors(from, goal, hop); pos.y += Math.sin(hop * Math.PI) * (1.5 + Math.abs(goal.y - from.y) * .3);
        if (hop < 1) yaw = turn(yaw, Math.hypot(goal.x - from.x, goal.z - from.z) > .3 ? Math.atan2(goal.x - from.x, goal.z - from.z) : owner.yaw, 1 - Math.exp(-dt * 14));
        else if (fresh) yaw = owner.yaw;
      } else if (seat) pos.copy(goal);
      else if (post) { pos.copy(goal); yaw = turn(yaw, post.yaw, 1 - Math.exp(-dt * 10)); }
      else {
        const dx = goal.x - pos.x, dz = goal.z - pos.z, d = Math.hypot(dx, dz);
        if (d > 15) { pos.copy(goal); yaw = owner.yaw; }
        else {
          moved = d > .15 ? Math.min(d, Math.min(10, d * 9) * dt) : 0;
          if (d > 0) { pos.x += dx / d * moved; pos.z += dz / d * moved; }
          pos.y = world.height(pos.x, pos.z, owner.y);
          // looks where it is going, and otherwise the way its owner does
          yaw = turn(yaw, moved > dt * .8 ? Math.atan2(dx, dz) : owner.yaw, 1 - Math.exp(-dt * 10));
        }
      }
      fresh = false;
      body.position.copy(pos);
      if (seat && hop === 1) { body.quaternion.copy(seat.mesh.quaternion); yaw = seat.mesh.rotation.y; } else body.rotation.set(0, yaw, 0);
      const { legs, head, tail, dog } = body.userData, speed = dt ? moved / dt : 0, going = Math.min(1, speed / 3);
      stride += moved * 4.5; swing += (going - swing) * (1 - Math.exp(-dt * 12));
      legs.forEach((l, i) => { l.rotation.x = hop < 1 ? (i < 2 ? -.8 : .8) : Math.sin(stride + (i === 0 || i === 3 ? 0 : Math.PI)) * .65 * swing; });
      tail.rotation.y = Math.sin(clock * (dog ? 13 : 3)) * (dog ? .6 : .3);
      head.rotation.y = Math.sin(clock * .9) * .3 * (1 - swing); head.rotation.x = Math.sin(clock * 2.1) * .05;
      // sat back on its hind legs, with the mitt up
      if (post && hop === 1) { body.rotation.x = -.5; body.position.y += .16; legs[0].rotation.x = -.2; legs[1].rotation.x = -1.15 + Math.sin(clock * 3) * .06; legs[2].rotation.x = legs[3].rotation.x = .5; head.rotation.x += .4; }
      body.visible = true;
    }
    return { update, get body() { return body; }, get pos() { return pos; }, get seated() { return !!on && hop === 1; }, get hopping() { return hop < 1; } };
  }

  // the highest flat place along the middle of a car, in the car's own measure
  function roof(mesh) {
    const was = [mesh.position.clone(), mesh.quaternion.clone(), mesh.scale.clone()], ray = new THREE.Raycaster();
    const masks = []; mesh.traverse(o => { masks.push(o.layers.mask); o.layers.enable(0); });   // it may be too far away to be drawn just now
    mesh.position.set(0, 0, 0); mesh.quaternion.identity(); mesh.scale.set(1, 1, 1); mesh.updateMatrixWorld(true);
    const high = [];
    for (let z = -2.4; z <= 2.4; z += .3) high.push([z, Math.max(...[-.35, 0, .35].map(x => { ray.set(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0)); const hit = ray.intersectObject(mesh, true)[0]; return hit ? hit.point.y : 0; }))]);
    mesh.position.copy(was[0]); mesh.quaternion.copy(was[1]); mesh.scale.copy(was[2]); mesh.updateMatrixWorld(true); mesh.traverse(o => { o.layers.mask = masks.shift(); });
    let best = null;
    for (let i = 2; i < high.length - 2; i++) {
      const five = high.slice(i - 2, i + 3).map(h => h[1]), top = Math.max(...five), rough = top - Math.min(...five);
      const score = top - rough * 2 - Math.abs(high[i][0] + .4) * .1;
      if (!best || score > best.score) best = { score, at: [0, top, high[i][0]] };
    }
    return best.at;
  }

  return { list, make, companion, roof };
})();
