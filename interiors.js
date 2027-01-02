// Buildings to walk into. Each room is a closed box far below the city, straight under its own building, so that the map keeps
// showing the right place. `Y` is its floor; the subway is less deep. Every room has one thing in it to play with.
const INTERIORS = (() => {
  const Y = -100, wx = px => MAP.wx(px), wz = py => MAP.wz(py), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // at: the building; door: from there to where one stands outside, in world units; size: width, depth and height of the room
  const ROOMS = [
    { key: 'home', icon: '🏠', at: [1120, 100], door: [0, 4.7], size: [16, 11, 5], walls: 0xf3dfc0, floor: 0xb98a5a, toy: { icon: '📺', at: [5.2, -2.4] } },
    { key: 'school', icon: '🏫', at: [100, 775], turn: .45, door: [0, 4.8], size: [18, 13, 5.4], walls: 0xcfe3f2, floor: 0xc9a878, toy: { icon: '🔔', at: [6.6, -4.2] }, front: 3.5 },
    { key: 'hospital', icon: '🏥', at: [330, -265], turn: Math.PI, door: [0, 5], size: [18, 12, 5], walls: 0xeaf5f2, floor: 0xc6d8d8, toy: { icon: '🩻', at: [6.2, -3.6] }, front: 3.5 },
    { key: 'police', icon: '🚓', at: [560, -265], turn: Math.PI, door: [0, 5], size: [18, 12, 5], walls: 0xc6d2ea, floor: 0x8a90a4, toy: { icon: '🔑', at: [1.6, -1.6] }, front: 3.5 },
    { key: 'fire', icon: '🚒', at: [1280, -265], turn: Math.PI, door: [0, 5], size: [20, 14, 6.4], walls: 0xf0d2c4, floor: 0x9a9ca6, toy: { icon: '🚨', at: [7.4, -2] }, front: 3.5 },
    { key: 'barn', icon: '🐮', at: [60, 2270], door: [0, 5.4], size: [18, 13, 6.4], walls: 0xb5673f, floor: 0xd9b860, toy: { icon: '🐮', at: [-3.4, -1.6] } },
    { key: 'igloo', icon: '🧊', at: [1690, -2170], door: [0, 6.6], size: [12, 11, 5], walls: 0xdcecf8, floor: 0xeef5fb, toy: { icon: '🔥', at: [0, 1.4] } },
    { key: 'circus', icon: '🎪', at: [505, 1230], turn: -1.35, door: [0, 14], size: [24, 18, 9], walls: 0xf4efe6, floor: 0xd9b27a, toy: { icon: '🎉', at: [0, 1.2] } },
  ];
  const doors = ROOMS.map(r => {
    const c = Math.cos(r.turn || 0), s = Math.sin(r.turn || 0), [a, b] = r.door;
    return { x: wx(r.at[0]) + a * c + b * s, z: wz(r.at[1]) - a * s + b * c, yaw: r.turn || 0 };
  });

  function make(g) {
    const { scene, ground, solids, sfx } = g, mats = new Map(), mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c), lit = c => new THREE.MeshBasicMaterial({ color: c });
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rod = (r, h, n = 14, t = r) => new THREE.CylinderGeometry(t, r, h, n), ball = r => new THREE.SphereGeometry(r, 16, 12);
    const canvasOf = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: m }); };
    const icon = (e, back, w = 128) => canvasOf(w, 128, k => { k.fillStyle = back; k.fillRect(0, 0, w, 128); k.font = '84px system-ui, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(e, w / 2, 70); });
    const under = new THREE.Group(); under.visible = false; scene.add(under);
    under.add(new THREE.Mesh(new THREE.SphereGeometry(70, 20, 14), new THREE.MeshBasicMaterial({ color: 0x0b0d14, side: THREE.BackSide, fog: false })));

    // ---------- what is in each room ----------
    // put(shape, colour, x, y, z) sets something down, block(x, z, half width, half depth) keeps people off it. What comes back
    // is the toy: act(on) when it is used, tick(dt, on) while somebody is in the room.
    const furnish = {
      home({ put, block }) {
        // the living room on the right, the bed on the left, a kitchen along the back
        put(box(4.4, .06, 3.4), 0xc9573f, 5, .04, -1.4); put(box(3.6, .8, 1.3), 0x4a7fb8, 5, .5, .9); put(box(3.6, 1, .4), 0x4a7fb8, 5, 1.2, 1.5); for (const x of [3.1, 6.9]) put(box(.45, 1.2, 1.4), 0x3d6da3, x, .6, .95); block(5, 1.1, 2.1, .85);
        put(box(3.4, .8, .8), 0x8a5a36, 5, .4, -4.8); put(box(3.2, 1.9, .16), 0x23252e, 5, 1.95, -4.85); block(5, -4.8, 1.8, .5);
        const off = lit(0x3a4152), show = canvasOf(256, 144, k => { k.fillStyle = '#7cc8f2'; k.fillRect(0, 0, 256, 144); k.fillStyle = '#6fbf5a'; k.fillRect(0, 96, 256, 48); k.fillStyle = '#ffe066'; k.beginPath(); k.arc(210, 34, 18, 0, 7); k.fill(); k.font = '64px system-ui'; k.fillText('🏎', 86, 116); }), screen = put(new THREE.PlaneGeometry(2.9, 1.6), off, 5, 1.95, -4.76);
        put(box(3, .6, 4.6), 0x9a6a3c, -5.9, .4, 1.6); put(box(2.8, .45, 4.4), 0xf6f4ee, -5.9, .85, 1.6); put(box(2.85, .5, 2.8), 0xe0a13a, -5.9, .87, 2.3); put(box(2, .35, .9), 0xffffff, -5.9, 1.2, -.2); put(box(3, 1.7, .25), 0x8a5a36, -5.9, .85, -.75); block(-5.9, 1.5, 1.6, 2.4);
        put(box(6, 1.5, 1.2), 0xf0ebe0, -3.6, .75, -4.8); put(box(6.1, .14, 1.3), 0x6a6f7f, -3.6, 1.55, -4.8); put(box(1.5, 3.3, 1.3), 0xe9edf2, .5, 1.65, -4.75); put(box(.1, 1, .1), 0x8a8f9f, 1.05, 2, -4.05); block(-2.9, -4.8, 4.1, .75);
        for (const x of [-5, -4.2]) put(rod(.28, .04), 0x23252e, x, 1.64, -4.8); put(rod(.32, .5), 0xc23b30, -4.2, 1.9, -4.8);
        put(rod(.8, .12, 20), 0x9a6a3c, -1.4, 1.1, -1.6); put(rod(.1, 1.1), 0x8a5a36, -1.4, .55, -1.6); put(ball(.22), 0xd8362c, -1.6, 1.35, -1.6); put(ball(.2), 0xf0a030, -1.2, 1.33, -1.4); block(-1.4, -1.6, .75, .75);
        put(rod(.08, 2.6), 0x4a4d5a, 7.4, 1.3, -3.2); put(rod(.6, .7, 14, .3), lit(0xffe9a8), 7.4, 2.8, -3.2);
        return { act(on) { screen.material = on ? show : off; sfx.beep(on); } };
      },
      school({ put, block, o }) {
        const board = canvasOf(512, 160, (k, w, h) => { k.fillStyle = '#2f6b4a'; k.fillRect(0, 0, w, h); k.fillStyle = '#f4f4ee'; k.font = '700 52px system-ui'; k.fillText('A B C   1 + 2 = 3', 34, 70); k.font = '56px system-ui'; k.fillText('🌍  🚗  🐱  ⭐', 60, 138); });
        put(box(7.6, 2.7, .12), 0x9a6a3c, 0, 2.6, -6.4); put(new THREE.PlaneGeometry(7.2, 2.3), board, 0, 2.6, -6.3);
        put(box(3, .12, 1.3), 0x9a6a3c, 0, 1.5, -4.2); for (const x of [-1.3, 1.3]) put(box(.15, 1.5, 1.1), 0x6b4d38, x, .75, -4.2); put(ball(.2), 0xd8362c, .9, 1.75, -4.2); block(0, -4.2, 1.6, .75);
        for (const z of [-1, 1.8]) for (const x of [-5.4, -1.9, 1.9, 5.4]) { put(box(1.7, .1, 1), 0xd9a86a, x, 1.2, z); for (const s of [-.75, .75]) put(rod(.05, 1.2), 0x6a6f7f, x + s, .6, z); put(box(.8, .1, .8), 0x3f7fc4, x, .7, z + 1.1); put(box(.8, .9, .1), 0x3f7fc4, x, 1.2, z + 1.5); put(box(.5, .04, .4), [0xffffff, 0xffd24a, 0x9ad07a, 0xf28a7a][(x > 0 ? 2 : 0) + (z > 0 ? 1 : 0)], x, 1.28, z); block(x, z + .5, .95, 1.1); }
        put(box(4, 3, .8), 0x9a6a3c, -6.6, 1.5, -5.9); for (let i = 0; i < 14; i++) put(box(.2, .7, .5), [0xd8362c, 0x3f7fc4, 0x5fae5a, 0xf0a030][i % 4], -8.2 + (i % 7) * .5, i < 7 ? 1 : 2.1, -5.65); block(-6.6, -5.9, 2.1, .6);
        const bell = new THREE.Group(); bell.position.set(6.6, 3.7, -5.6); o.add(bell); put(rod(.65, .8, 16, .25), 0xf2c94c, 0, -.5, 0, bell); put(ball(.16), 0x8a5a36, 0, -1, 0, bell); put(box(.2, .2, 1.6), 0x6b4d38, 6.6, 3.75, -5.9);
        put(rod(.05, 1.2), 0x6b4d38, 6.6, 1.2, -5.6); put(ball(.55), 0x4a90d8, 6.6, 2, -5.6); block(6.6, -5.7, .6, .6);
        return { pulse: 2.2, act() { sfx.bell(1); setTimeout(() => sfx.bell(1), 450); setTimeout(() => sfx.bell(1), 900); }, tick(dt, on, t) { bell.rotation.x = on ? Math.sin(t * 13) * .5 : 0; } };
      },
      hospital({ put, block }) {
        for (const x of [-6.6, -2.4]) { put(box(2.2, .3, 4.2), 0x9fb4c4, x, .7, -3.4); put(box(2.1, .35, 4.1), 0xffffff, x, 1, -3.4); put(box(2.15, .4, 2.4), 0x8fd0c0, x, 1.02, -2.6); put(box(1.4, .25, .8), 0xf2f6ff, x, 1.3, -4.9); put(box(2.2, 1.6, .15), 0xc6d2dc, x, 1, -5.5); for (const s of [-1, 1]) for (const z of [-5.2, -1.6]) put(rod(.07, .7), 0x6a6f7f, x + s, .35, z); block(x, -3.5, 1.25, 2.2); put(rod(.04, 3), 0xb4b8c4, x + 1.5, 1.5, -4.9); put(box(.4, .6, .1), 0xd8e8ff, x + 1.5, 2.8, -4.9); }
        put(box(4, 1.5, 1.2), 0xffffff, -5, .75, 3); put(box(4.1, .12, 1.3), 0x7fc4b4, -5, 1.55, 3); put(box(.9, .6, .08), 0x23252e, -4.4, 1.95, 3); block(-5, 3, 2.1, .7);
        put(box(1.8, .5, .12), 0xd8362c, 0, 3.6, -5.9); put(box(.5, 1.8, .12), 0xd8362c, 0, 3.6, -5.9);
        for (const x of [4.4, 5.8, 7.2]) { put(box(1.1, .12, 1), 0x3f9a8a, x, .75, 3.6); put(box(1.1, 1, .12), 0x3f9a8a, x, 1.3, 4.05); put(rod(.08, .7), 0x6a6f7f, x, .35, 3.6); } block(5.8, 3.7, 2.1, .7);
        const plate = canvasOf(192, 256, (k, w, h) => { k.fillStyle = '#dff6ff'; k.fillRect(0, 0, w, h); k.strokeStyle = '#1c3f58'; k.lineWidth = 9; k.beginPath(); k.arc(96, 48, 27, 0, 7); k.moveTo(96, 76); k.lineTo(96, 196); for (let i = 0; i < 4; i++) { k.moveTo(46 + i * 4, 100 + i * 22); k.quadraticCurveTo(96, 84 + i * 22, 146 - i * 4, 100 + i * 22); } k.moveTo(96, 196); k.lineTo(66, 246); k.moveTo(96, 196); k.lineTo(126, 246); k.stroke(); }), dark = lit(0x34404e);
        put(box(2.4, 3.1, .2), 0x6a6f7f, 6.2, 2.4, -5.85); const film = put(new THREE.PlaneGeometry(2, 2.7), dark, 6.2, 2.4, -5.7);
        return { act(on) { film.material = on ? plate : dark; sfx.beep(on); } };
      },
      police({ put, block, o, walls }) {
        put(box(4.4, 1.5, 1.3), 0x6b4d38, -5, .75, -1.6); put(box(4.6, .12, 1.5), 0x9a6a3c, -5, 1.55, -1.6); put(box(1, .7, .08), 0x23252e, -5.8, 2, -1.6); put(rod(.12, .3), 0x3f7fc4, -4, 1.75, -1.5); block(-5, -1.6, 2.3, .8); put(box(1, .12, 1), 0x23252e, -5, .8, -3.2); put(box(1, 1.2, .12), 0x23252e, -5, 1.4, -3.7); block(-5, -3.3, .5, .5);
        put(new THREE.PlaneGeometry(3.4, 2.2), canvasOf(256, 160, (k, w, h) => { k.fillStyle = '#d9b27a'; k.fillRect(0, 0, w, h); for (const [x, y, e] of [[12, 14, '🐱'], [98, 26, '🦝'], [180, 12, '🐭']]) { k.fillStyle = '#fff'; k.fillRect(x, y, 66, 84); k.font = '46px system-ui'; k.fillText(e, x + 4, y + 58); } k.fillStyle = '#c23b30'; k.font = '800 30px system-ui'; k.fillText('? ? ?', 88, 146); }), -5, 2.9, -5.92);
        // the cell, with a door that opens
        for (let x = 3; x <= 8.8; x += .5) if (x < 4 || x > 6) put(rod(.07, 4.4, 8), 0x4a4d5a, x, 2.2, -1); for (let z = -5.8; z <= -1; z += .5) put(rod(.07, 4.4, 8), 0x4a4d5a, 3, 2.2, z); for (const y of [.3, 4.2]) { put(box(6, .12, .12), 0x4a4d5a, 6, y, -1); put(box(.12, .12, 5), 0x4a4d5a, 3, y, -3.5); }
        block(3, -3.5, .1, 2.5); block(3.5, -1, .55, .1); block(7.6, -1, 1.45, .1); put(box(3.4, .2, 1.3), 0x8a8f9f, 6.6, .9, -5.1); put(box(1, .22, 1.2), 0xffffff, 7.8, 1.1, -5.1); block(6.6, -5.1, 1.8, .7);
        const door = new THREE.Group(); door.position.set(4, 0, -1); o.add(door); for (let x = .1; x <= 2; x += .47) put(rod(.07, 4, 8), 0x5a5e6c, x, 2.15, 0, door); for (const y of [.35, 2, 4]) put(box(2, .12, .12), 0x5a5e6c, 1, y, 0, door);
        const bar = { x: 5, z: -1, hx: 1, hz: .1 }; walls.push(bar); let open = 0;
        put(rod(.05, 1.5), 0x9a6a3c, 1.6, .75, -1.6); put(ball(.2), 0xf2c94c, 1.6, 1.6, -1.6);
        return { act(on) { bar.off = on; sfx.door(); }, tick(dt, on) { open += ((on ? 1 : 0) - open) * (1 - Math.exp(-dt * 6)); door.rotation.y = open * 1.9; } };
      },
      fire({ put, block, o }) {
        const engine = CARS.make({ kind: 'truck', body: 0xd8362c, trim: 0xf4f4f4 }); engine.scale.setScalar(.85); engine.position.set(-4.5, 0, -1.4); o.add(engine); for (const s of [-.45, .45]) put(box(.12, .14, 6.4), 0xd5d9de, -4.5 + s, 4.05, -1.8); for (let i = 0; i < 9; i++) put(box(.9, .1, .12), 0xd5d9de, -4.5, 4.05, -4.7 + i * .72); block(-4.5, -1.4, 1.9, 4);
        put(rod(.12, 6.4), 0xf2c94c, 3, 3.2, -4.6); put(rod(1, .06, 20), 0x3a3f55, 3, .05, -4.6); block(3, -4.6, .2, .2);
        for (let i = 0; i < 4; i++) { const x = 4.6 + i * 1.3; put(box(1.1, 2.6, .5), 0xb8402f, x, 1.5, -6.6); put(box(.8, 1.1, .3), 0xffb020, x, 1.5, -6.25); put(ball(.32), 0xffd24a, x, 3.1, -6.5); } block(6.6, -6.6, 2.7, .6);
        put(box(3, .15, 1), 0x9a6a3c, 6.4, .8, 3.4); for (const x of [5.2, 7.6]) put(box(.15, .8, .8), 0x6b4d38, x, .4, 3.4); block(6.4, 3.4, 1.5, .5);
        put(rod(.55, .35, 20), 0xd8362c, 9.7, 2.2, 1.6).rotation.z = Math.PI / 2; for (const z of [2.7, 3.6]) put(rod(.28, 1.1), 0xd8362c, 9.4, .55, z); block(9.4, 3.1, .4, .8);
        put(box(.6, 1.4, .6), 0x3a3f55, 7.4, .7, -2); const lamp = new THREE.Group(); lamp.position.set(7.4, 1.6, -2); o.add(lamp); const off = mat(0x7a2a24), hot = lit(0xff4a3a), dome = put(ball(.42), off, 0, 0, 0, lamp);
        const beam = new THREE.Mesh(new THREE.ConeGeometry(1.3, 6, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide })); beam.rotation.z = Math.PI / 2; beam.position.x = 3; const sweep = new THREE.Group(); sweep.add(beam); sweep.position.y = .15; lamp.add(sweep); block(7.4, -2, .4, .4);
        return { pulse: 5, act() { sfx.siren(); }, tick(dt, on) { dome.material = on ? hot : off; sweep.visible = on; sweep.rotation.y += dt * 4; } };
      },
      barn({ put, block, o }) {
        for (const x of [-9, -5.9, -2.8]) put(box(.16, 1.4, 4.6), 0x8a5a36, x, .7, -4.2); for (const y of [.6, 1.2]) put(box(6.2, .16, .14), 0x8a5a36, -5.9, y, -1.95); block(-5.9, -4.2, 3.2, 2.4);
        const heads = [-7.4, -4.3].map((x, i) => {
          const c = new THREE.Group(); c.position.set(x, 0, -4.2); o.add(c); put(box(1.5, 1.4, 2.8), i ? 0x8a5a36 : 0xffffff, 0, 1.7, 0, c); if (!i) for (const [a, b, d] of [[.76, 1.9, .5], [-.76, 1.6, -.4], [.76, 1.5, -.8]]) put(box(.04, .7, .9), 0x23252e, a, b, d, c); for (const a of [-.5, .5]) for (const b of [-1, 1]) put(box(.3, 1.1, .3), i ? 0x6b4d38 : 0xe9e4da, a, .55, b, c); put(ball(.3), 0xf2a8b4, 0, 1, -.6, c);
          const h = new THREE.Group(); h.position.set(0, 2.3, 1.5); c.add(h); put(box(.9, .9, 1), i ? 0x9a6a46 : 0xffffff, 0, .2, .3, h); put(box(.8, .45, .35), 0xf2b8b8, 0, 0, .85, h); for (const s of [-1, 1]) { put(ball(.08), 0x17171b, s * .28, .4, .82, h); put(rod(.08, .4, 8, .03), 0xe9e0c8, s * .32, .8, .1, h); put(box(.4, .16, .1), i ? 0x6b4d38 : 0x23252e, s * .62, .45, .1, h); } return h;
        });
        for (const [x, y, z] of [[6, .7, -5], [7.7, .7, -5], [6.8, 2.1, -5], [7.6, .7, -3.4]]) { put(rod(.7, 1.5, 18), 0xe6c04e, x, y, z).rotation.z = Math.PI / 2; } block(6.9, -4.5, 1.8, 1.8);
        put(box(1.6, .7, .9), 0x6a6f7f, -4.2, .35, -1.2); put(box(1.4, .1, .7), 0xe6c04e, -4.2, .68, -1.2); block(-4.2, -1.2, .85, .5);
        const hens = [[2, -4], [3.4, -2.6], [1, -2.2]].map(([x, z], i) => { const h = new THREE.Group(); h.position.set(x, 0, z); h.userData = { x, z }; o.add(h); put(ball(.42), [0xffffff, 0xd98a3a, 0xf4efe4][i], 0, .6, 0, h); put(ball(.24), [0xffffff, 0xd98a3a, 0xf4efe4][i], 0, 1.1, .3, h); put(box(.08, .2, .24), 0xd8362c, 0, 1.36, .3, h); put(new THREE.ConeGeometry(.07, .22, 8), 0xf2b02c, 0, 1.08, .6, h).rotation.x = Math.PI / 2; for (const s of [-.14, .14]) put(rod(.03, .3, 6), 0xf2b02c, s, .15, 0, h); return h; });
        for (const x of [-6, 0, 6]) { put(box(.35, .35, 13), 0x8a5a36, x, 6.1, 0); }
        return { pulse: 2.4, act() { sfx.moo(); }, tick(dt, on, t) { heads.forEach((h, i) => { h.rotation.x = on ? -.35 : Math.sin(t * .9 + i * 2) * .12; }); hens.forEach((h, i) => { const a = t * .35 + i * 2.1; h.position.set(h.userData.x + Math.sin(a) * .7, on ? Math.abs(Math.sin(t * 9 + i)) * .5 : 0, h.userData.z + Math.cos(a) * .7); h.rotation.y = a + Math.PI / 2; h.rotation.x = on ? 0 : Math.max(0, Math.sin(t * 2.3 + i * 3)) * .5; }); } };
      },
      igloo({ put, block, o }) {
        for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; put(ball(.34), 0x8a8f9f, Math.sin(a) * .95, .2, -.8 + Math.cos(a) * .95); } for (const a of [.4, 1.5, 2.6]) { const l = put(rod(.14, 1.6, 8), 0x6b4d38, 0, .3, -.8); l.rotation.z = Math.PI / 2; l.rotation.y = a; } block(0, -.8, 1.05, 1.05);
        const fire = new THREE.Group(); fire.position.set(0, .3, -.8); o.add(fire); const tongues = [[0xff7a2a, .55, 1.6, 0, 0], [0xffb02a, .4, 1.2, .3, .1], [0xffe06a, .28, .9, -.2, .15]].map(([c, r, h, x, z]) => put(new THREE.ConeGeometry(r, h, 10), lit(c), x, h / 2, z, fire));
        put(box(2.6, .4, 3.6), 0xf4efe4, -4.2, .2, -2.6); put(box(2.5, .25, 2.3), 0xc9573f, -4.2, .5, -2); put(ball(.5), 0xffffff, -4.2, .6, -3.9).scale.y = .5; block(-4.2, -2.6, 1.4, 1.9);
        const p = new THREE.Group(); p.position.set(3.8, 0, -3); p.rotation.y = -.5; o.add(p); put(ball(.8), 0x23252e, 0, .95, 0, p).scale.y = 1.25; put(ball(.62), 0xffffff, 0, .9, .32, p).scale.y = 1.2; put(ball(.5), 0x23252e, 0, 2.05, 0, p); for (const s of [-1, 1]) { put(ball(.1), 0xffffff, s * .2, 2.15, .42, p); put(ball(.05), 0x17171b, s * .2, 2.15, .5, p); put(box(.5, .12, .6), 0xf2a02c, s * .32, .06, .4, p); } put(new THREE.ConeGeometry(.13, .4, 8), 0xf2a02c, 0, 1.98, .6, p).rotation.x = Math.PI / 2; const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .75, 1.5, 0); p.add(w); put(box(.14, 1.1, .5), 0x23252e, s * .05, -.5, 0, w); return w; }); block(3.8, -3, .8, .8);
        put(rod(.05, 3.2, 8), 0x9a6a3c, 5.4, 1.6, -.6).rotation.x = .2; for (const [x, z] of [[4.6, 1.4], [5.2, 1.9]]) put(box(.7, .35, 1.6), 0x8fb8d8, x, .2, z).rotation.y = .3; block(4.9, 1.6, .7, .9);
        return { on: true, act(on) { sfx[on ? 'door' : 'paddle'](); }, tick(dt, on, t) { fire.visible = on; tongues.forEach((m, i) => { m.scale.set(1, .85 + .25 * Math.sin(t * 9 + i * 2), 1); }); wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (.15 + .25 * Math.max(0, Math.sin(t * 5)) * Math.max(0, Math.sin(t * .7))); }); } };
      },
      circus({ put, block, o }) {
        const ring = put(new THREE.TorusGeometry(5.4, .35, 10, 40), 0xc23b30, 0, .25, -1.6); ring.rotation.x = Math.PI / 2; put(new THREE.CircleGeometry(5.2, 40), 0xe8cf98, 0, .03, -1.6).rotation.x = -Math.PI / 2;
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { put(box(1.5, .7 * (i + 1), 10), i % 2 ? 0x3f7fc4 : 0xffcf33, s * (8 + i * 1.5), .35 * (i + 1), -2.5); if (!i) block(s * 9.6, -2.5, 2.5, 5.1); for (let k = 0; k < 4; k++) { const y = .7 * (i + 1), z = -6.4 + k * 2.6 + i * .4; put(rod(.42, 1.1, 12, .3), [0xd8362c, 0x5fae5a, 0x8a5ad0, 0xf0a030][(k + i) % 4], s * (8 + i * 1.5), y + .55, z); put(ball(.36), [0xe8b48c, 0x8a5a3a, 0xf2c8a0][(k + i * 2) % 3], s * (8 + i * 1.5), y + 1.4, z); } }
        const bear = new THREE.Group(); bear.position.set(0, 1.5, -2.6); o.add(bear); put(ball(.75), 0x3f7fc4, 0, -.75, 0, bear); put(box(1.52, .2, 1.52), 0xffcf33, 0, -.75, 0, bear); put(ball(.65), 0x8a5a36, 0, .65, 0, bear); put(ball(.5), 0x8a5a36, 0, 1.6, 0, bear); put(ball(.24), 0xd9b27a, 0, 1.5, .4, bear); put(ball(.08), 0x17171b, 0, 1.58, .62, bear); for (const s of [-1, 1]) { put(ball(.18), 0x8a5a36, s * .36, 2, 0, bear); put(ball(.06), 0x17171b, s * .18, 1.72, .44, bear); } put(new THREE.ConeGeometry(.3, .7, 12), 0xd8362c, 0, 2.35, 0, bear); block(0, -2.6, .9, .9);
        const bunting = [0xd8362c, 0xffcf33, 0x3f7fc4, 0x5fae5a]; for (let i = 0; i < 20; i++) put(new THREE.ConeGeometry(.35, .8, 3), bunting[i % 4], -11 + i * 1.16, 6.6 - Math.sin(i / 19 * Math.PI) * 1.2, -4).rotation.x = Math.PI;
        const N = 90, bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(.28, .2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N), d = new THREE.Object3D(), c = new THREE.Color(), seed = Array.from({ length: N }, (_, i) => { bits.setColorAt(i, c.setHex(bunting[i % 4])); return [(Math.random() - .5) * 10, Math.random() * 5, (Math.random() - .5) * 8, Math.random() * 6]; }); bits.frustumCulled = false; o.add(bits); let since = 9;
        return { pulse: 5, act() { since = 0; sfx.fanfare(); }, tick(dt, on, t) { since += dt; bits.visible = since < 5; bear.position.y = 1.5 + (on ? Math.abs(Math.sin(t * 6)) * .7 : 0); bear.rotation.y = on ? t * 3 : Math.sin(t) * .3; bear.rotation.z = Math.sin(t * 2) * .06; if (bits.visible) { seed.forEach(([x, y, z, a], i) => { d.position.set(x + Math.sin(t * 2 + a) * .4, 8 + y - since * 2.4, z - 1.6); d.rotation.set(t * 3 + a, a, t * 2); d.scale.setScalar(d.position.y > .1 ? 1 : 0); d.updateMatrix(); bits.setMatrixAt(i, d.matrix); }); bits.instanceMatrix.needsUpdate = true; } } };
      },
    };

    const rooms = ROOMS.map((r, n) => {
      const o = new THREE.Group(), [w, d, h] = r.size, walls = []; o.position.set(wx(r.at[0]), Y, wz(r.at[1])); under.add(o);
      const put = (geo, m, x, y, z, to = o) => { const k = new THREE.Mesh(geo, typeof m === 'number' ? mat(m) : m); k.position.set(x, y, z); k.castShadow = false; to.add(k); return k; };
      const face = c => new THREE.MeshLambertMaterial({ color: c, side: THREE.BackSide }), side = face(r.walls);
      if (r.key === 'circus') { const m = canvasOf(512, 64, (k, w, h) => { for (let i = 0; i < 16; i++) { k.fillStyle = i % 2 ? '#f4efe6' : '#cc4a40'; k.fillRect(i * 32, 0, 32, h); } }).map; side.color.setHex(0xffffff); side.map = m; }
      if (r.key === 'igloo') { const dome = put(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), side, 0, 0, 0); dome.scale.set(w / 2 + .6, h, d / 2 + .6); put(new THREE.CircleGeometry(1, 32), r.floor, 0, 0, 0).rotation.x = -Math.PI / 2; o.children[1].scale.set(w / 2 + .6, d / 2 + .6, 1); }
      else { const room = put(box(w, h, d), [side, side, face(0xf6f4ee), face(r.floor), side, side], 0, h / 2, 0); room.receiveShadow = false; if (r.key !== 'circus') for (const s of [-1, 1]) { put(box(.1, .35, d), 0xf6f4ee, s * (w / 2 - .05), .18, 0); put(box(w, .35, .1), 0xf6f4ee, 0, .18, s * (d / 2 - .05)); const day = lit(0xcfeafc); for (const z of [-d / 4, d / 4]) { const pane = put(new THREE.PlaneGeometry(1.9, 1.4), day, s * (w / 2 - .06), h * .58, z); pane.rotation.y = -s * Math.PI / 2; } } }
      // the way out: a door in the front wall and a mat before it
      const out = put(new THREE.PlaneGeometry(2.2, 3.4), 0x6a3b2a, 0, 1.7, d / 2 - .06); out.rotation.y = Math.PI; const exit = put(new THREE.PlaneGeometry(1.5, .75), icon('🚪', '#1c8a4a', 256), 0, 3.95, d / 2 - .07); exit.rotation.y = Math.PI; put(box(2.6, .05, 1.4), 0x3f9a6a, 0, .04, d / 2 - 1);
      const toy = { ...furnish[r.key]({ put, o, walls, block: (x, z, hx, hz) => walls.push({ x, z, hx, hz }) }) }; if (r.toy) { const spot = put(new THREE.RingGeometry(.55, .75, 24), lit(0xffcf33), r.toy.at[0], .05, r.toy.at[1]); spot.rotation.x = -Math.PI / 2; }

      // outside: a sign beside the door, and a door where the building has none
      const p = doors[n], y = ground(p.x, p.z), s = new THREE.Group(); s.position.set(p.x, y, p.z); s.rotation.y = p.yaw; scene.add(s);
      put(box(2.2, .06, 1.3), 0x3f9a6a, 0, .04, -.2, s); put(rod(.08, 2.8), 0xe9e9ee, 1.7, 1.4, -.6, s); const plate = icon(r.icon, '#ffffff'), rim = mat(0x3f9a6a); put(box(1.3, 1.3, .14), [rim, rim, rim, rim, plate, plate], 1.7, 3.2, -.6, s); solids.push({ x: p.x + 1.7 * Math.cos(p.yaw) - .6 * Math.sin(p.yaw), z: p.z - 1.7 * Math.sin(p.yaw) - .6 * Math.cos(p.yaw), r: .15 });
      if (r.front) { const back = r.front - r.door[1]; put(box(1.7, 3, .3), 0x6a3b2a, 0, 1.5, back, s); put(ball(.1), 0xf2c94c, .55, 1.45, back + .18, s); }
      return { ...r, spot: r.toy.at, toyIcon: r.toy.icon, n, o, x: o.position.x, z: o.position.z, w, d, h, walls, toy, on: !!toy.on, left: 0, name: () => g.t('room_' + r.key) };
    });

    const inside = o => !!o && (o.y || 0) < -80 && o.y > -1000, roomOf = o => rooms.reduce((b, r) => Math.hypot(r.x - o.x, r.z - o.z) < Math.hypot(b.x - o.x, b.z - o.z) ? r : b);
    // within the walls and off the furniture; true if it had to be moved
    function keep(o) {
      const r = roomOf(o), BODY = .45, wasX = o.x, wasZ = o.z; let a = o.x - r.x, b = o.z - r.z;
      for (const f of r.walls) {
        if (f.off) continue;
        const nx = clamp(a, f.x - f.hx, f.x + f.hx), nz = clamp(b, f.z - f.hz, f.z + f.hz), dx = a - nx, dz = b - nz, far = Math.hypot(dx, dz);
        if (far >= BODY) continue;
        if (far > 0) { a = nx + dx / far * BODY; b = nz + dz / far * BODY; }
        else { const [m, x, z] = [[a - f.x + f.hx, f.x - f.hx - BODY, b], [f.x + f.hx - a, f.x + f.hx + BODY, b], [b - f.z + f.hz, a, f.z - f.hz - BODY], [f.z + f.hz - b, a, f.z + f.hz + BODY]].reduce((p, q) => q[0] < p[0] ? q : p); a = x; b = z; }
      }
      a = clamp(a, -r.w / 2 + .6, r.w / 2 - .6); b = clamp(b, -r.d / 2 + .6, r.d / 2 - .6);
      if (r.key === 'igloo') { const e = Math.hypot(a / (r.w / 2 - .4), b / (r.d / 2 - .4)); if (e > 1) { a /= e; b /= e; } }
      o.x = r.x + a; o.z = r.z + b; return Math.abs(o.x - wasX) + Math.abs(o.z - wasZ) > 1e-6;
    }
    // the door somebody stands at: { room, out }
    function way(o) {
      if (inside(o)) { const r = roomOf(o); return Math.abs(o.x - r.x) < 1.7 && o.z - r.z > r.d / 2 - 2.1 ? { room: r, out: true } : null; }
      const n = o.y > -3 ? doors.findIndex(p => Math.hypot(p.x - o.x, p.z - o.z) < 1.9) : -1; return n < 0 ? null : { room: rooms[n], out: false };
    }
    // coming out one looks back at the house: the camera is behind, and would be in the wall the other way round
    function take(w) { const { room: r, out } = w, p = doors[r.n]; return out ? { x: p.x, y: ground(p.x, p.z), z: p.z, yaw: p.yaw + Math.PI } : { x: r.x, y: Y, z: r.z + r.d / 2 - 1.5, yaw: Math.PI }; }
    // the thing to play with, if it is within reach
    const toyNear = o => { if (!inside(o)) return null; const r = roomOf(o); return Math.hypot(o.x - r.x - r.spot[0], o.z - r.z - r.spot[1]) < 1.7 ? r : null; };
    let where = null, time = 0;
    function use(n, on, loud = true) { const r = rooms[n]; if (!r) return; r.on = r.toy.pulse ? true : on; r.left = r.toy.pulse || 0; if (loud && where === r) r.toy.act(r.on); else if (!r.toy.pulse) r.stale = true; }
    function camera(q, k, eye, look, swing) {
      const fx = Math.sin(q.yaw + swing), fz = Math.cos(q.yaw + swing), r = roomOf(q), top = Y + Math.min(3.9, r.h - .7);
      eye.lerp(new THREE.Vector3(q.x - fx * 5.4, top, q.z - fz * 5.4), k); look.lerp(new THREE.Vector3(q.x + fx * 2.6, Y + 1.3, q.z + fz * 2.6), k);
    }
    function update(dt, seen) {
      const now = inside(seen) ? roomOf(seen) : null; time += dt;
      if (now !== where) { where = now; under.visible = !!now; rooms.forEach(r => { r.o.visible = r === now; }); if (now) under.children[0].position.set(now.x, Y, now.z); }
      for (const r of rooms) if (r.toy.pulse && r.on && (r.left -= dt) <= 0) r.on = false;
      if (now) { if (now.stale) { now.stale = false; now.toy.act(now.on); } now.toy.tick && now.toy.tick(dt, now.on, time); }
    }
    return { rooms, doors, inside, roomOf, keep, way, take, toyNear, use, camera, update, Y, places: ROOMS.map(r => [r.at[0], r.at[1], r.icon]) };
  }
  return { Y, ROOMS, doors, make };
})();
