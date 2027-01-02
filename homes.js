// Where the characters live: each in another part of the land, with a letterbox and their own car or motorbike at the door.
// Whoever is not being played stands at home, and somebody on foot can go on as them from there.
const HOMES = (() => {
  // by character, in the order of ETHAN.people: the car of the fleet outside, and on which side of it the door is
  const list = [{ car: 0, side: 1 }, { car: 10, side: -1 }, { car: 8, side: 1 }, { car: 11, side: -1 }, { car: 2, side: 1 }];
  const NEAR = 3.4, SEEN = 130;
  function make({ scene, ground, fleet, walk, fuse, scale }) {
    const group = new THREE.Group(), solids = [], mats = new Map(), mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
    const put = (geo, m, x, y, z, o) => { const k = new THREE.Mesh(geo, typeof m === 'number' ? mat(m) : m); k.position.set(x, y, z); k.castShadow = true; k.receiveShadow = true; o.add(k); return k; }, box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const people = list.map(({ car, side }, n) => {
      const who = ETHAN.people[n], { x: cx, z: cz, yaw } = fleet[car].home, f = [Math.sin(yaw), Math.cos(yaw)], r = [-f[1] * side, f[0] * side];
      const at = (a, b) => [cx + r[0] * a + f[0] * b, cz + r[1] * a + f[1] * b], [x, z] = at(4, 0), [bx, bz] = at(4.4, 2.1), h = ground(x, z);
      // a mat to stand on, and the letterbox with the name
      const o = new THREE.Group(); o.position.set(x, h, z); o.rotation.y = yaw; group.add(o);
      const color = who.plush ? who.trim : who.shirt ?? who.dress ?? 0xffcf33;
      put(box(1.9, .06, 1.5), color, 0, .05, 0, o).castShadow = false; put(box(1.6, .07, 1.2), 0xf4efe4, 0, .05, 0, o).castShadow = false;
      const b = new THREE.Group(); b.position.set(bx, h, bz); b.rotation.y = yaw; scene.add(b);
      const c = document.createElement('canvas'); c.width = 192; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#14233a'; g.fillRect(0, 0, 192, 64); g.fillStyle = '#fff'; g.font = '800 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(who.name, 96, 34, 176);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const plate = new THREE.MeshBasicMaterial({ map: t });
      put(box(.14, 1.3, .14), 0x8a5a34, 0, .65, 0, b); put(box(.7, .55, .95), color, 0, 1.55, 0, b); put(new THREE.CylinderGeometry(.35, .35, .95, 12, 1, false, 0, Math.PI), color, 0, 1.82, 0, b).rotation.set(Math.PI / 2, 0, Math.PI / 2, 'ZYX');
      put(box(.06, .5, .12), 0xd8342c, .4, 2, -.2, b); put(box(1.9, .62, .1), [mat(0x14233a), mat(0x14233a), mat(0x14233a), mat(0x14233a), plate, plate], 0, 2.65, 0, b);
      solids.push({ x: bx, z: bz, r: .3 });
      const mesh = fuse(ETHAN.make(who, 0)); mesh.scale.setScalar(scale * who.tall); mesh.visible = false; scene.add(mesh);
      return { n, x, z, y: h, yaw, home: yaw, mesh, sway: n * 1.7, px: x * 10 + MAP.W / 2, py: z * 10 + MAP.H / 2, car: fleet[car] };
    });
    MAP.merge(group, scene);
    const circles = []; let away = new Set();
    return {
      people, solids, circles,
      // those who are out: the one being played, and the friends'
      update(dt, seen, out) {
        away = out; circles.length = 0;
        for (const p of people) {
          const d = seen ? Math.hypot(seen.x - p.x, seen.z - p.z) : 1e9, here = !out.has(p.n); p.mesh.visible = here && (d < SEEN || !seen); if (!p.mesh.visible || d > SEEN) continue;
          circles.push({ x: p.x, y: p.y, z: p.z, r: .5 });
          // looks at whoever comes close, and waves
          p.sway += dt; const near = d < 14, want = near ? Math.atan2(seen.x - p.x, seen.z - p.z) : p.home, turn = Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)); p.yaw += turn * (1 - Math.exp(-dt * 5));
          p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotation.y = p.yaw; ETHAN.pose(p.mesh, Math.sin(p.sway * 1.6) * .07);
          p.wave = (p.wave || 0) + ((near && d > 2 ? 1 : 0) - (p.wave || 0)) * (1 - Math.exp(-dt * 6));
          const arm = p.mesh.userData.arms[1]; if (p.wave > .02) arm.rotation.x = -2.75 * p.wave + Math.sin(p.sway * 9) * .28 * p.wave;
        }
      },
      near: o => people.find(p => !away.has(p.n) && Math.hypot(o.x - p.x, o.z - p.z) < NEAR && Math.abs((o.y || 0) - p.y) < 2) || null,
      places: people.map(p => [p.px, p.py, '🏠']),
    };
  }
  return { list, make };
})();
