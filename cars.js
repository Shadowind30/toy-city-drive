// The ten cars. spot = [rug x, rug y, heading in degrees clockwise from north].
const CARS = (() => {
  const list = [
    { name: 'White Comet',   kind: 'concept', body: 0xf2f4f6, trim: 0x1f9a6a, spot: [900,366,40],   speed: 46, accel: 26, turn: 2.3 },
    { name: 'Orange Bus',    kind: 'bus',     body: 0xf08434, trim: 0xf6f2ea, spot: [428,1003,62],  speed: 32, accel: 16, turn: 1.9 },
    { name: 'Red Ranger',    kind: 'suv',     body: 0xd8362c, trim: 0xf4f4f4, spot: [1168,1010,-8], speed: 38, accel: 22, turn: 2.2 },
    { name: 'Blue Flame',    kind: 'racer',   body: 0x2255c8, trim: 0xf07a20, spot: [670,1562,2],   speed: 47, accel: 27, turn: 2.4 },
    { name: 'Silver Ghost',  kind: 'coupe',   body: 0xd5d9de, trim: 0x8b93a0, spot: [725,1552,0],   speed: 42, accel: 24, turn: 2.3 },
    { name: 'Black Patrol',  kind: 'sedan',   body: 0x1c1d24, trim: 0xd8362c, spot: [812,1538,2],   speed: 42, accel: 24, turn: 2.2 },
    { name: 'Mustard Hauler',kind: 'truck',   body: 0xd99a22, trim: 0x8a8f99, spot: [1272,1678,14], speed: 36, accel: 19, turn: 2.0 },
    { name: 'Green Sprint',  kind: 'sports',  body: 0x35c43a, trim: 0x17301c, spot: [1352,1704,11], speed: 45, accel: 26, turn: 2.4 },
    { name: 'Blue Bolt',     kind: 'bubble',  body: 0x1c43b0, trim: 0x25c3d8, spot: [1452,1731,6],  speed: 44, accel: 27, turn: 2.6 },
    { name: 'Yellow Wasp',   kind: 'racer',   body: 0xf2cc1c, trim: 0x22232a, spot: [1545,1746,2],  speed: 47, accel: 25, turn: 2.3 },
  ];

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

  function make(car) {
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
    return g;
  }

  return { list, make };
})();
