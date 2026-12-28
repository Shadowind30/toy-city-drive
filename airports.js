// Two airports and their planes. Positions are "rug pixels" (10 px = 1 world unit).
const AIRPORTS = (() => {
  // area = everything that belongs to the airport; runways run east to west
  const list = [
    { area: [2280, 950, 3580, 1380], runway: [2460, 3440, 1075], apron: [2680, 3180, 1200], buildings: 1335 },  // by the desert road
    { area: [1800, -3140, 3200, -2750], runway: [1850, 3150, -3060], apron: [2250, 2900, -2920], buildings: -2795 }, // in the snow
  ];
  CITY.roads.push(
    { w: 75, p: [[2950,1450],[2950,1320],[2950,1200]] },
    { w: 75, p: [[1700,-2480],[2050,-2720],[2350,-2920]] },
  );
  for (const a of list) {
    const [x0, x1, y] = a.runway, [p0, p1, py] = a.apron;
    CITY.roads.push({ w: 120, p: [[x0,y],[x1,y]] }, { w: 140, p: [[p0,py],[p1,py]] }, { w: 90, p: [[p0 + 40,py],[p0 + 40,y]] });
  }

  const SAFE = 58; // clear of the towers and mountains
  const inside = (px, py, room = 0) => list.some(({ area: [x0, y0, x1, y1] }) => px > x0 - room && px < x1 + room && py > y0 - room && py < y1 + room);
  // the lowest a plane may fly above a spot: nothing at an airport, sloping up to SAFE away from it
  const floor = (x, z) => {
    const px = x * 10 + MAP.W / 2, py = z * 10 + MAP.H / 2;
    const away = Math.min(...list.map(({ area: [x0, y0, x1, y1] }) => Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(y0 - py, 0, py - y1))));
    return Math.min(SAFE, away / 10 * .6);
  };

  const mats = new Map();
  const mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
  const part = (parent, geo, color, x, y, z) => {
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  function build(scene) {
    const group = new THREE.Group(), solids = [], wx = MAP.wx, wz = MAP.wz;
    const flat = (x0, x1, y, width, color, top) => part(group, box((x1 - x0) / 10, .1, width / 10), color, wx((x0 + x1) / 2), top - .05, wz(y)).castShadow = false;
    const house = (px, py, w, h, d, color) => {
      part(group, box(w, h, d), color, wx(px), h / 2, wz(py));
      solids.push({ x: wx(px), z: wz(py), hx: w / 2, hz: d / 2 });
    };
    for (const a of list) {
      const [x0, x1, y] = a.runway, [p0, p1, py] = a.apron, by = a.buildings;
      flat(x0, x1, y, 124, 0x4a4d5a, .12);
      flat(p0, p1, py, 144, 0x8d909c, .1);
      for (let x = x0 + 150; x < x1 - 180; x += 110) flat(x, x + 55, y, 7, 0xf4f4f4, .16);
      for (const x of [x0 + 20, x1 - 80]) for (let k = -45; k <= 45; k += 18) flat(x, x + 60, y + k, 8, 0xf4f4f4, .16);
      for (const k of [-56, 56]) flat(x0, x1, y + k, 4, 0xf2c230, .16);
      const left = p0 + 40;
      house(left + 110, by, 16, 6, 7, 0xe9e4d8);                                      // terminal
      part(group, box(16.4, 1.6, 7.2), 0x3a6a9a, wx(left + 110), 3.6, wz(by));
      house(p1 - 60, by, 12, 7, 8, 0x8a94a8);                                          // hangar
      part(group, box(9, 5, .3), 0x2b3a52, wx(p1 - 60), 2.5, wz(by) - 4.1);
      house(left + 10, by, 3, 15, 3, 0xe9e4d8);                                        // control tower
      part(group, box(6, 3, 6), 0x2b3a52, wx(left + 10), 16.5, wz(by));
      part(group, box(6.6, .6, 6.6), 0xd8483c, wx(left + 10), 18.3, wz(by));
      part(group, box(.3, 7, .3), 0xdddddd, wx(x1 + 10), 3.5, wz(y + 90));             // windsock
      part(group, new THREE.ConeGeometry(.9, 3.4, 8), 0xf08030, wx(x1 + 10) + 1.7, 6.6, wz(y + 90)).rotation.z = -Math.PI / 2;
    }
    MAP.merge(group, scene);
    return solids;
  }

  // a little propeller plane, nose towards +z
  function plane(color) {
    const g = new THREE.Group();
    part(g, new THREE.CylinderGeometry(1.2, .55, 8, 12), 0xf4f2ea, 0, 2.2, -.5).rotation.x = Math.PI / 2;
    part(g, new THREE.SphereGeometry(1.2, 12, 8), color, 0, 2.2, 3.5);
    part(g, box(12, .25, 2.2), color, 0, 2.5, 1);
    part(g, box(4.6, .2, 1.2), color, 0, 2.4, -3.9);
    part(g, box(.2, 2, 1.3), color, 0, 3.4, -4);
    part(g, box(1.3, .8, 1.8), 0x2b3a52, 0, 3.3, 1.2);
    const prop = part(g, box(3.6, .3, .12), 0x333340, 0, 2.2, 4.75);
    for (const [x, z] of [[-1.5, 1.4], [1.5, 1.4], [0, -3.4]]) {
      part(g, box(.18, 1.4, .18), 0x55555f, x, 1.1, z);
      part(g, new THREE.CylinderGeometry(.45, .45, .35, 10), 0x222229, x, .45, z).rotation.z = Math.PI / 2;
    }
    g.userData = { prop, front: [], wheels: [] };
    return g;
  }

  const homes = () => list.map(a => ({ x: MAP.wx(a.apron[1] - 110), z: MAP.wz(a.apron[2]), yaw: -Math.PI / 2 }));

  return { list, inside, floor, build, plane, homes, SAFE };
})();
