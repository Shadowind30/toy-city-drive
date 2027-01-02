// The sea round the island, the eight docks and the ferries. Positions are "rug pixels" (10 px = 1 world unit).
const PORTS = (() => {
  CITY.bounds = { x0: -4200, y0: -5900, x1: 12200, y1: 4900 };

  // the coastline, clockwise from the north west; everything outside it is sea
  CITY.coast = [[-430,-3150],[400,-3280],[1300,-3250],[1500,-3400],[1600,-4350],[3000,-4450],[4550,-4380],[4600,-3150],[5000,-2900],[5250,-3400],[5150,-4300],[5400,-4900],[6600,-5080],[7800,-4900],[8450,-4300],[8650,-3500],[9500,-3100],[11100,-2000],
    [11400,-300],[11400,300],[11100,2000],[9500,3100],[7000,3150],[5300,2900],[4800,2820],[4200,2760],[3500,2840],[3600,4150],[2500,4300],[1300,4200],[1200,3000],[1500,2520],[900,2580],
    [500,2500],[0,2540],[-330,2450],[-1500,2750],[-2600,2600],[-3100,2050],[-3190,900],[-3150,-300],[-2650,-1300],[-1500,-1600],[-500,-1500],
    [-430,-2200],[-520,-2900]];

  // berth = where the ship ties up, shore = where you step off; the first six have a crane as well (see cranes.js)
  const list = [
    { berth: [-3430,900], shore: [-3270,900], heading: [1,0] },    // city harbour
    { berth: [1050,-3640], shore: [1050,-3480], heading: [0,1] }, // snow
    { berth: [11650,0], shore: [11470,0], heading: [-1,0] },    // the mountain
    { berth: [3800,3180], shore: [3800,3020], heading: [0,-1] },  // desert
    { berth: [900,2950], shore: [900,2790], heading: [0,-1] },    // south beach
    { berth: [-4430,1100], shore: [-4590,1100], heading: [-1,0] }, // carnival island
    { berth: [3720,-6855], shore: [3560,-6855], heading: [-1,0] }, // Snow York, its east pier
    { berth: [1000,5180], shore: [1000,5340], heading: [0,1] },    // Coral Bay, under the express
  ];
  // the order the ferry visits them in
  const ORDER = [0, 1, 6, 2, 3, 4, 7, 5], next = i => ORDER[(ORDER.indexOf(i) + 1) % ORDER.length];
  // open-water points between each dock and the one after it
  const lanes = [
    [[-3750,0],[-3500,-1500],[-3130,-3000],[-2050,-4080],[-200,-3950]],
    [[1150,-4250],[1600,-4850],[2900,-5150],[3750,-5700],[4050,-6300],[3850,-6650]],
    [[11900,1200],[11200,2900],[10300,4300],[10150,5700],[9300,6950],[7500,7300],[5900,6800],[5150,5500],[4900,4300],[4500,3500]],
    [[3950,4000],[3700,4550],[2500,4650],[1100,4500],[950,3600]],
    [[880,3500],[900,4150],[1200,4720],[1330,5100]],
    [[-4200,700],[-3850,500],[-3600,640]],
    [[3850,-6550],[4250,-6050],[5100,-5620],[6400,-5500],[7900,-5450],[9250,-4600],[11200,-2900],[11900,-1200]],
    [[700,5050],[150,4350],[-450,4020],[-1500,4050],[-2700,3900],[-3600,3150],[-3960,2400],[-4000,1700]],
  ];

  CITY.piers.splice(1, 1, [-3360,863,370,75]);
  CITY.piers.push([1012,-3560,75,330], [11200,-38,360,75], [3762,2780,75,330], [862,2540,75,330]);
  CITY.roads.push(
    { quiet: 1, w: 70, p: [[1050,-2520],[1050,-2900],[1050,-3260]] },
    { quiet: 1, w: 70, p: [[11150,0],[11350,0],[11500,0]] },
    { kind: 'highway', w: 210, p: [[3900,100],[4150,140],[4400,150]] },
    { quiet: 1, w: 70, p: [[3800,2500],[3800,2660],[3800,2800]] },
    { quiet: 1, w: 70, p: [[900,2325],[900,2450],[900,2560]] },
  );

  function ship() {
    const g = new THREE.Group();
    const put = (geo, color, x, y, z) => {
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }));
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
    };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    // flat deck to park on, a pointed bow and the bridge at the stern
    put(box(10, 1.6, 20), 0x2f4a80, 0, .2, -1);
    put(new THREE.CylinderGeometry(5, 5, 1.6, 3), 0x2f4a80, 0, .2, 11.4).scale.z = .9;
    put(box(9.4, .2, 19.4), 0xc9a878, 0, 1.05, -1);
    for (const x of [-4.8, 4.8]) put(box(.4, 1.2, 19), 0xf4f2ea, x, 1.7, -1);
    put(box(8, 4, 4), 0xf4f2ea, 0, 3.2, -8.6);
    put(box(8.2, 1, .2), 0x2b3a52, 0, 4.2, -6.55);
    put(new THREE.CylinderGeometry(1, 1.2, 3.4, 12), 0xd8483c, 0, 6.8, -9);
    return g;
  }

  // the sign of a dock, at the side of its pier
  let anchor;
  function post(scene, { x, z, yaw }) {
    if (!anchor) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; g.fillStyle = '#14507a'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(7, 7, 114, 114); g.fillStyle = '#fff'; g.font = '800 84px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⚓', 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; anchor = { look: new THREE.MeshLambertMaterial({ map: t }), side: new THREE.MeshLambertMaterial({ color: 0x14507a }), pole: new THREE.MeshLambertMaterial({ color: 0xf4f6fa }) }; }
    const g = new THREE.Group(), { look, side, pole } = anchor; g.position.set(x + Math.cos(yaw) * 3.4, 0, z - Math.sin(yaw) * 3.4); g.rotation.y = yaw;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, 4.4, 8), pole), plate = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.3, .16), [side, side, side, side, look, look]); rod.position.y = 2.2; plate.position.y = 5.2; rod.castShadow = plate.castShadow = true; g.add(rod, plate); scene.add(g);
  }
  const DECK = 1.15, SECONDS = 7;
  const way = i => { const c = new THREE.CatmullRomCurve3([list[i].berth, ...lanes[i], list[next(i)].berth].map(([x, y]) => new THREE.Vector3(x, 0, y)), false, 'centripetal'); return c.getPoints(80).map(p => [p.x, p.z]); };
  function make(scene) {
    const wx = x => MAP.wx(x), wz = y => MAP.wz(y), v = ([x, y]) => new THREE.Vector3(wx(x), 0, wz(y));
    const ports = list.map((p, i) => {
      const to = list[next(i)];
      const route = new THREE.CatmullRomCurve3([p.berth, ...lanes[i], to.berth].map(v), false, 'centripetal');
      route.arcLengthDivisions = 600;
      const mesh = ship(), moored = v(p.berth);
      // tied up broadside to the pier, bow pointing the way it will leave
      const off = route.getTangentAt(.02), side = [p.heading[1], -p.heading[0]];
      const sign = off.x * side[0] + off.z * side[1] < 0 ? -1 : 1;
      const angle = Math.atan2(side[0] * sign, side[1] * sign);
      scene.add(mesh);
      const port = {
        x: wx(p.shore[0]), z: wz(p.shore[1]), yaw: Math.atan2(p.heading[0], p.heading[1]), route, mesh,
        moor() { mesh.position.copy(moored); mesh.rotation.y = angle; mesh.visible = true; },
      };
      port.moor();
      post(scene, port);
      return port;
    });

    const at = new THREE.Vector3(), dir = new THREE.Vector3();
    // several may be under way at once: one's own and the friends', each on the ship of the port it left
    const boat = { x: 0, y: DECK, z: 0, yaw: 0 }, others = new Map();   // by the friend's seat: { from, t, boat }
    let trip = null;
    // puts every ship where it belongs
    function draw() {
      ports.forEach((port, i) => {
        port.moor();
        // the ship on its way here takes the berth
        port.mesh.visible = ![trip, ...others.values()].some(t => t && next(t.from) === i);
      });
      for (const [t, b] of [...[...others.values()].map(o => [o, o.boat]), [trip, boat]]) {
        if (!t) continue;
        const { route, mesh } = ports[t.from], u = t.t * t.t * (3 - 2 * t.t);
        route.getPointAt(u, at); route.getTangentAt(u, dir);
        Object.assign(b, { x: at.x, z: at.z, yaw: Math.atan2(dir.x, dir.z) });
        mesh.position.copy(at); mesh.rotation.y = b.yaw; mesh.visible = true;
      }
    }
    function sail(from) { trip = { from, t: 0 }; draw(); }
    // moves the ship; returns the port reached, or null while still at sea
    function step(dt) {
      trip.t = Math.min(1, trip.t + dt / SECONDS);
      const reached = trip.t < 1 ? null : ports[next(trip.from)];
      if (reached) trip = null;
      draw();
      return reached;
    }
    return {
      ports, boat, others, next, sail, step, finish: () => trip && step(SECONDS),
      get sailing() { return !!trip; }, get trip() { return trip; },
      // a friend's trip as they tell it, or null when they are not sailing; true when it has just begun
      follow(who, from, t) {
        const other = others.get(who);
        if (from === null) { if (others.delete(who)) draw(); return false; }
        const fresh = !other || other.from !== from;
        if (fresh) others.set(who, { from, t, boat: { ...boat } }); else other.t += (t - other.t) * (Math.abs(t - other.t) > .1 ? 1 : .2);
        draw();
        return fresh;
      },
      update(dt) { for (const o of others.values()) o.t = Math.min(1, o.t + dt / SECONDS); if (others.size) draw(); },
    };
  }

  // the ways the ships go, for whoever wants to build something across the sea
  return { make, DECK, lanes: list.map((p, i) => way(i)) };
})();
