// The ten cars and the four motorbikes, each with a place of its own somewhere on the map. spot = [rug x, rug y, heading in
// degrees clockwise from north]; live: the name of that place (see TRANSIT.name).
const CARS = (() => {
  const list = [
    { name: 'White Comet',   kind: 'concept', body: 0xf2f4f6, trim: 0x1f9a6a, spot: [900,366,40], live: 'garden' },
    { name: 'Orange Bus',    kind: 'bus',     body: 0xf08434, trim: 0xf6f2ea, spot: [-1240,-6610,0], live: 'snowyork' },
    { name: 'Red Ranger',    kind: 'suv',     body: 0xd8362c, trim: 0xf4f4f4, spot: [9090,-9040,247.5], live: 'pinepass' },
    { name: 'Blue Flame',    kind: 'racer',   body: 0x2255c8, trim: 0xf07a20, spot: [5620,1025,180], live: 'race' },
    { name: 'Silver Ghost',  kind: 'coupe',   body: 0xd5d9de, trim: 0x8b93a0, spot: [5,-7990,180], live: 'snowyork' },
    { name: 'Black Patrol',  kind: 'sedan',   body: 0x1c1d24, trim: 0xd8362c, spot: [515,-10,180], live: 'downtown' },
    { name: 'Mustard Hauler',kind: 'truck',   body: 0xd99a22, trim: 0x8a8f99, spot: [4935,9060,315], live: 'mesa' },
    { name: 'Green Sprint',  kind: 'sports',  body: 0x35c43a, trim: 0x17301c, spot: [-2685,680,90], live: 'westcoast' },
    { name: 'Blue Bolt',     kind: 'bubble',  body: 0x1c43b0, trim: 0x25c3d8, spot: [625,-2345,0], live: 'snow' },
    { name: 'Yellow Wasp',   kind: 'racer',   body: 0xf2cc1c, trim: 0x22232a, spot: [2780,7295,247.5], live: 'coral' },
    { name: 'Mint Scooter',  kind: 'scooter', bike: true, body: 0x7fd6bd, trim: 0xfff4de, spot: [2780,8335,247.5], live: 'coral' },
    { name: 'Street Rocket', kind: 'street',  bike: true, body: 0xd8262c, trim: 0xf4f4f4, spot: [1935,-9115,270], live: 'snowyork' },
    { name: 'Iron Cruiser',  kind: 'cruiser', bike: true, body: 0x23232b, trim: 0xe08a2a, spot: [7530,11255,0], live: 'mesa' },
    { name: 'Mud Hopper',    kind: 'cross',   bike: true, body: 0x3fae3a, trim: 0xf6f23a, spot: [6835,4165,292.5], live: 'volcano' },
  ];

  // What each type is good at. rough: how much of its speed it keeps off the road; climb: how much a hill slows it; brake:
  // how hard it stops; coast: how soon it stops by itself; heavy: a bump hardly slows it. icon: its best side.
  const TYPES = {
    concept: { speed: 47, accel: 38, turn: 2.3, rough: .45, icon: '⚡' },
    bus:     { speed: 32, accel: 12, turn: 1.7, rough: .45, brake: 2, heavy: true, icon: '🐘' },
    suv:     { speed: 40, accel: 21, turn: 2.2, rough: .9, climb: .3, icon: '🌲' },
    racer:   { speed: 56, accel: 29, turn: 2.4, rough: .3, icon: '🚀' },
    coupe:   { speed: 45, accel: 25, turn: 2.6, rough: .45, brake: 4.5, icon: '🛑' },
    sedan:   { speed: 48, accel: 26, turn: 2.4, rough: .6, icon: '🚨' },
    truck:   { speed: 36, accel: 15, turn: 1.9, rough: .8, climb: 0, heavy: true, icon: '💪' },
    sports:  { speed: 51, accel: 33, turn: 2.6, rough: .4, icon: '✨' },
    bubble:  { speed: 41, accel: 27, turn: 3.3, rough: .5, icon: '🌀' },
    scooter: { speed: 33, accel: 22, turn: 3.5, rough: .5, icon: '🌀' },
    street:  { speed: 58, accel: 36, turn: 2.3, rough: .25, icon: '🚀' },
    cruiser: { speed: 44, accel: 21, turn: 2.1, rough: .55, coast: .3, icon: '😎' },
    cross:   { speed: 40, accel: 30, turn: 2.9, rough: 1, climb: .4, icon: '🌲' },
  };
  for (const car of list) Object.assign(car, TYPES[car.kind]);
  // The cars of the mountain race differ in nothing but their colour. In a star chase, too, everybody drives with these.
  const EVEN = { speed: 46, accel: 26, turn: 2.4, rough: .5 };
  const racers = [['Red', 0xe0362c, 0xffffff], ['Blue', 0x2464d8, 0xffd24a], ['Yellow', 0xf6c81c, 0x22232a], ['Green', 0x2fa84a, 0xffffff], ['Purple', 0x8a4ad0, 0xffd24a], ['White', 0xf4f4f4, 0xe0362c], ['Orange', 0xf5822a, 0x22232a]]
    .map(([name, body, trim]) => ({ name: name + ' Racer', kind: 'racer', racer: true, body, trim, ...EVEN }));

  // Side outlines as [forward, up] points; the car is about 9 long and faces +z.
  const SHAPES = {
    concept: { w: 4.4, body: [[-4.4,.8],[4.6,.8],[4.6,1.3],[2.6,2],[-1,2.3],[-4.4,2]], cab: [[-2,2],[1.8,2],[.4,3],[-1,3]] },
    racer:   { w: 4.3, body: [[-4.4,.8],[4.5,.8],[4.4,1.4],[1.5,2.1],[-3,2.2],[-4.4,2.5]], cab: [[-2.2,2],[1,2],[-.2,3.1],[-1.6,3]] },
    sports:  { w: 4.4, body: [[-4.3,.8],[4.3,.8],[4.3,1.7],[1.8,2.4],[-4.3,2.5]], cab: [[-2.8,2.3],[1.7,2.3],[.2,3.6],[-1.6,3.6]] },
    coupe:   { w: 4.2, body: [[-4.3,.8],[4.3,.8],[4.3,1.9],[2,2.4],[-4.3,2.5]], cab: [[-3,2.3],[1.8,2.3],[.5,3.7],[-1.8,3.7]] },
    sedan:   { w: 4.2, body: [[-4.4,.8],[4.4,.8],[4.4,2.2],[-4.4,2.4]], cab: [[-2.6,2.2],[2,2.2],[1,3.8],[-1.8,3.8]] },
    suv:     { w: 4.3, body: [[-4.3,.9],[4.3,.9],[4.3,2.6],[-4.3,2.6]], cab: [[-3.8,2.5],[1.8,2.5],[1,4.3],[-3.6,4.3]] },
    truck:   { w: 4.6, body: [[-4.5,1],[4.5,1],[4.5,2.6],[-4.5,2.6]], cab: [[.2,2.5],[3.6,2.5],[3,4.7],[.4,4.7]] },
    bus:     { w: 4.2, body: [[-4.9,.9],[4.9,.9],[4.9,2.6],[-4.9,2.6]], cab: [[-4.8,2.5],[4.8,2.5],[4.5,4.8],[-4.8,4.8]] },
    bubble:  { w: 4.4, body: [[-4,.8],[4,.8],[4.3,1.6],[2.5,2.4],[-3.5,2.6]], cab: [[-2.2,2.3],[2,2.3],[1,3.6],[-.6,3.9],[-1.8,3.4]] },
  };

  // Motorbikes, about 6 long. Whoever rides sits over z = -.4 with the hands at z = .75, a passenger behind.
  const SEATS = { rider: [0, .75, -.4], pillion: [0, .85, -1.5], pet: [0, 2.35, -1.55], front: [0, 2.35, .55], rack: [0, 2.3, -2.6] };
  function bike(car) {
    const g = new THREE.Group(), wheels = [], front = [], kind = car.kind;
    const mat = (c, shine = 60) => new THREE.MeshPhongMaterial({ color: c, shininess: shine });
    const body = mat(car.body, 90), trim = mat(car.trim), black = mat(0x17171b, 10), chrome = mat(0xc9ced6, 110), seat = mat(0x3a2a24, 20);
    const put = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
    const box = (w, h, d, m, x, y, z, parent) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z, parent);
    const ball = (r, m, x, y, z, sx, sy, sz, parent) => { const o = put(new THREE.SphereGeometry(r, 16, 12), m, x, y, z, parent); o.scale.set(sx, sy, sz); return o; };
    // a tube from one point to another
    const bar = (a, b, r, m, parent) => {
      const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), o = put(new THREE.CylinderGeometry(r, r, p.distanceTo(q), 10), m, 0, 0, 0, parent);
      o.position.copy(p).add(q).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize());
      return o;
    };
    const small = kind === 'scooter', cross = kind === 'cross', R = small ? .8 : cross ? 1.1 : 1.05, zf = small ? 2 : kind === 'cruiser' ? 2.55 : 2.2, zr = small ? -1.8 : -2.1;
    // everything that turns with the handlebar hangs from one pivot over the front wheel
    const fork = new THREE.Group(); fork.position.set(0, 0, zf); g.add(fork); front.push(fork);
    const wheel = (parent, z) => {
      const spin = new THREE.Group(); spin.position.set(0, R, z); parent.add(spin); wheels.push(spin);
      const wide = cross ? .2 : small ? .22 : .27;
      put(new THREE.TorusGeometry(R - wide * .8, wide, 10, 24), black, 0, 0, 0, spin).rotation.y = Math.PI / 2;
      put(new THREE.CylinderGeometry(.24, .24, .4, 12), chrome, 0, 0, 0, spin).rotation.z = Math.PI / 2;
      for (let i = 0; i < 5; i++) { const s = box(.08, (R - .2) * 2, .1, chrome, 0, 0, 0, spin); s.rotation.x = i * Math.PI / 5; }
      if (cross) for (let i = 0; i < 14; i++) { const k = box(.4, .14, .16, black, 0, Math.cos(i * .4488) * R, Math.sin(i * .4488) * R, spin); k.rotation.x = i * .4488; }
    };
    wheel(fork, 0); wheel(g, zr);
    const hy = 3.05, hz = .8 - zf;      // the handlebar, seen from the pivot
    for (const s of [-1, 1]) {
      bar([s * .32, R, 0], [s * .3, hy - .2, hz + .1], .09, chrome, fork);
      bar([s * .25, hy - .1, hz], [s * .95, hy, hz - .1], .07, chrome, fork);
      bar([s * .75, hy - .02, hz - .07], [s * 1.12, hy + .02, hz - .13], .12, black, fork);
      if (kind !== 'cross') { bar([s * .6, hy, hz], [s * .85, hy + .55, hz + .1], .035, black, fork); ball(.2, black, s * .88, hy + .62, hz + .1, 1.1, .8, .3, fork); }
    }
    const lamp = (y, z, r) => { ball(r, black, 0, y, z, 1, 1, .7, fork); put(new THREE.CylinderGeometry(r * .8, r * .8, .1, 14), new THREE.MeshBasicMaterial({ color: 0xfff6c0 }), 0, y, z + r * .7, fork).rotation.x = Math.PI / 2; };
    const tail = (y, z) => box(.5, .2, .12, new THREE.MeshBasicMaterial({ color: 0xe0362c }), 0, y, z);

    if (small) {
      ball(.95, body, 0, 1.6, -1.6, .72, .72, 1.25); box(1.3, .2, 2.2, body, 0, .8, .2);               // the rounded back and the footboard
      const shield = box(1.5, 1.9, .16, body, 0, 1.75, 1.05); shield.rotation.x = -.25; box(.25, 1.7, .06, trim, 0, 1.75, 1.16).rotation.x = -.25;
      ball(.9, trim, 0, 2.2, -1, .6, .22, 1.35); ball(.62, body, 0, R + .35, 0, .5, .75, 1.2, fork);
      lamp(2.7, hz + .5, .3); tail(1.7, -2.75); box(.9, .08, .8, chrome, 0, 2.15, -2.55);
    } else {
      box(.8, .8, 1.3, chrome, 0, 1.15, -.1); for (const y of [.95, 1.2, 1.45]) box(.95, .08, 1.1, black, 0, y, -.05);      // the engine
      bar([0, 2.3, 1.2], [0, .8, .7], .1, cross ? body : black); bar([0, .75, .7], [0, .75, -1], .1, black);
      for (const s of [-1, 1]) { bar([s * .28, 1, -.9], [s * .3, R, zr], .1, cross ? chrome : black); bar([s * .4, 1, -.1], [s * .85, 1, -.1], .06, black); }
      if (kind === 'street') {
        ball(.8, body, 0, 2.2, .45, .6, .6, 1.05); ball(.8, body, 0, 1.75, 1.5, .62, .95, .9); box(.16, .5, 1.6, trim, 0, 2.55, .45);
        const glass = ball(.55, mat(0x2b3a52, 120), 0, 2.65, 1.55, .75, .7, .8); glass.rotation.x = -.4;
        ball(.7, seat, 0, 2.05, -.75, .5, .25, 1.1); const end = ball(.7, body, 0, 2.3, -2, .45, .3, 1.3); end.rotation.x = .25;
        box(.5, .5, 2.6, trim, 0, 1.15, .1); bar([.55, .75, -.6], [.6, 1.4, -2.6], .16, chrome); tail(2.55, -2.85); lamp(2, .35, .26);
        ball(.6, body, 0, R + .5, .05, .45, .7, 1.25, fork);
      } else if (kind === 'cruiser') {
        ball(.8, trim, 0, 2.15, .4, .62, .55, 1.2); ball(.9, seat, 0, 1.95, -.7, .75, .3, 1); ball(.7, seat, 0, 2.15, -1.7, .6, .28, .9);
        for (const s of [-1, 1]) { bar([s * .55, .75, .3], [s * .6, .7, -2.9], .15, chrome); box(.45, .85, 1.3, seat, s * .68, 1.5, -2); }
        const guard = ball(1.2, body, 0, 1.25, zr, .36, .95, 1.1); guard.position.y = 1.35; ball(1.15, body, 0, R + .2, 0, .32, .95, 1.05, fork);
        lamp(2.5, hz + .75, .36); tail(1.9, -3.35);
      } else {
        ball(.75, body, 0, 2.25, .5, .5, .5, 1.05); const long = box(.55, .22, 3, black, 0, 2.35, -1.1); long.rotation.x = .06;
        for (const s of [-1, 1]) { const side = box(.08, .9, 1.3, trim, s * .48, 1.95, .75); side.rotation.x = .3; box(.08, .7, 1.1, body, s * .36, 1.95, -1.75); }
        const fender = box(.5, .1, 1.9, body, 0, R + 1.35, .35, fork); fender.rotation.x = .12; const back = box(.45, .1, 1.5, body, 0, 2.55, -2.9); back.rotation.x = .3;
        box(.75, .85, .1, trim, 0, 2.75, hz + .55, fork); bar([.45, 1.1, .2], [.5, 1.9, -2.6], .13, chrome); tail(2.55, -3.6);
      }
    }
    g.userData = { wheels, front, seats: SEATS };
    return FUSE.group(g);
  }

  function make(car) {
    if (car.bike) return bike(car);
    const s = SHAPES[car.kind], g = new THREE.Group(), wheels = [], front = [];
    const mat = (c, shine = 60) => new THREE.MeshPhongMaterial({ color: c, shininess: shine });
    const body = mat(car.body), trim = mat(car.trim), glass = mat(0x2b3a52, 120), black = mat(0x17171b, 10), chrome = mat(0xc9ced6, 100);
    const put = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
    const box = (w, h, d, m, x, y, z) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z);
    function slab(points, width, m) {
      const geo = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(p => new THREE.Vector2(p[0], p[1]))),
        { depth: width - .5, bevelEnabled: true, bevelSize: .2, bevelThickness: .25, bevelSegments: 2 });
      const o = put(geo, m, 0, 0, 0); geo.translate(0, 0, -(width - .5) / 2); o.rotation.y = -Math.PI / 2; return o;
    }
    slab(s.body, s.w, body);
    const glassy = car.kind !== 'bus';
    slab(s.cab, s.w - 1, glassy ? glass : body);

    // roof
    const top = Math.max(...s.cab.map(p => p[1])), roof = s.cab.filter(p => p[1] > top - .5).map(p => p[0]);
    const r0 = Math.min(...roof), r1 = Math.max(...roof), rm = (r0 + r1) / 2;
    if (['coupe', 'sedan', 'suv', 'truck', 'sports'].includes(car.kind)) box(s.w - .9, .3, r1 - r0 + .2, body, 0, top + .2, rm);

    switch (car.kind) {
      case 'bus':
        for (let z = -3.8; z <= 3; z += 1.35) for (const x of [-1, 1]) {
          box(.15, 1.3, 1, glass, x * (s.w / 2 - .45), 3.7, z); box(.9, .15, 1, black, x * .75, 5.05, z);
        }
        box(s.w - 1.2, 1.4, .15, glass, 0, 3.7, 5.05); box(s.w - .6, .5, 1.2, trim, 0, 5.1, 4);
        break;
      case 'concept':
        box(.5, .15, 3.6, trim, -1.5, 2.35, -1.6); box(.5, .15, 3.6, trim, 1.5, 2.35, -1.6);
        for (const x of [-1.7, 1.7]) box(.7, .9, 2.4, body, x, 2.1, 3);
        box(1.4, .2, 1.6, trim, 0, 3.1, -.3);
        break;
      case 'racer':
        box(1.2, .2, 4, trim, 0, 2.15, 2); box(.9, .5, 1.8, trim, 0, 2.7, -2.8);
        for (const x of [-1.7, 1.7]) box(.3, 1, .5, body, x, 2.7, -4);
        box(4.6, .25, 1.2, body, 0, 3.3, -4.1);
        break;
      case 'sports':
        box(4.5, .25, 1, body, 0, 3.3, -4);
        for (const x of [-1.6, 1.6]) box(.3, .8, .4, trim, x, 2.8, -4);
        box(1.6, .12, 1, trim, 0, 2.55, 2.4);
        break;
      case 'coupe':
        box(1.8, .3, 1.4, trim, 0, 2.5, 2.8); box(1.4, .1, 1.4, black, 0, top + .4, rm);
        break;
      case 'sedan':
        box(1.2, .5, .7, mat(0xd8362c), -.65, top + .55, rm); box(1.2, .5, .7, mat(0x2f6fe0), .65, top + .55, rm);
        for (const x of [-s.w / 2, s.w / 2]) box(.12, 1, 2.8, mat(0xf4f4f4), x, 1.65, 0);
        break;
      case 'suv':
        for (let x = -1.2; x <= 1.3; x += .8) box(.4, .35, .4, trim, x, top + .5, 1);
        box(s.w - .4, .5, .5, chrome, 0, 1.2, 4.5);
        break;
      case 'truck':
        for (const x of [-2.1, 2.1]) box(.3, .8, 4.4, body, x, 2.9, -2.3);
        box(4.4, .8, .3, body, 0, 2.9, -4.4); box(3.4, .7, 1.6, trim, 0, 2.9, -2.8);
        box(1.6, .2, 1.4, black, 0, top + .4, rm);
        break;
      case 'bubble':
        for (const x of [-.6, .6]) put(new THREE.CylinderGeometry(.35, .35, 3, 10), chrome, x, 2.9, -2.6).rotation.x = Math.PI / 2;
        box(4.5, .5, 2, trim, 0, 1.9, 2.4);
        break;
    }

    // lights
    const len = Math.max(...s.body.map(p => p[0]));
    for (const x of [-1.3, 1.3]) {
      box(.8, .35, .2, new THREE.MeshBasicMaterial({ color: 0xfff6c0 }), x, 1.35, len + .2);
      box(.8, .35, .2, new THREE.MeshBasicMaterial({ color: 0xe0362c }), x, 1.7, -len - .2);
    }

    const tire = new THREE.CylinderGeometry(1.05, 1.05, .8, 16), hub = new THREE.CylinderGeometry(.5, .5, .86, 8);
    for (const z of [2.8, -2.8]) for (const x of [-1, 1]) {
      const pivot = new THREE.Group(), spin = new THREE.Group();
      pivot.position.set(x * (s.w / 2), 1.05, z); g.add(pivot); pivot.add(spin);
      put(tire, black, 0, 0, 0, spin).rotation.z = Math.PI / 2;
      put(hub, chrome, 0, 0, 0, spin).rotation.z = Math.PI / 2;
      put(new THREE.BoxGeometry(.9, .2, .8), black, 0, 0, 0, spin);
      wheels.push(spin); if (z > 0) front.push(pivot);
    }
    g.userData = { wheels, front };
    return FUSE.group(g);
  }

  return { list, racers, EVEN, make };
})();
