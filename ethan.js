// The walking characters, Rethan and Rustin. Rethan is about 4.6 units tall; both face +z.
const ETHAN = (() => {
  // `spare` is what the second one wears when both players pick the same character
  const people = [
    { name: 'Rethan', tall: 1, skin: 0x8a5136, lip: 0x6e3328, hair: 0x24140f, shirt: 0x33208a, stripe: '#1fb0e0', pants: 0x86bde6, crown: true,
      spare: { shirt: 0xb3261e, stripe: '#ffc94a', pants: 0x59616e } },
    { name: 'Rustin', tall: 1.1, skin: 0xf0c4a2, lip: 0xc0705f, hair: 0x5c3520, shirt: 0x44474d, pants: 0x17171a, summer: true, slippers: 0x2b2d33,
      spare: { shirt: 0x2f6fd0, pants: 0xd9c79a, slippers: 0x8a4a2a } },
  ];

  // horizontal stripes, listed from the top: 'P' plain shirt, 'S' a thin-striped band
  function striped(bands, { shirt, stripe }) {
    const c = document.createElement('canvas'); c.width = 16; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#' + shirt.toString(16).padStart(6, '0'); g.fillRect(0, 0, 16, 256);
    let y = 0;
    const total = bands.reduce((a, [, n]) => a + n, 0);
    for (const [kind, n] of bands) {
      const h = n / total * 256;
      if (kind === 'S') for (let s = 0; s < h - 3; s += 9) { g.fillStyle = stripe; g.fillRect(0, y + s + 1, 16, 5); }
      y += h;
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshLambertMaterial({ map: t });
  }

  function make(who = people[0], spare = false) {
    if (spare) who = { ...who, ...who.spare };
    const g = new THREE.Group();
    const mat = c => new THREE.MeshLambertMaterial({ color: c });
    const skin = mat(who.skin), hair = mat(who.hair), shirt = mat(who.shirt), pants = mat(who.pants),
      sock = mat(0xe8e8e4), strap = mat(0x27355c), sole = mat(0x8d96a8), white = mat(0xffffff), dark = mat(0x1a0f0c), lip = mat(who.lip);
    const put = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
    const cyl = (rt, rb, h) => new THREE.CylinderGeometry(rt, rb, h, 14);
    const ball = r => new THREE.SphereGeometry(r, 14, 10);
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const pivot = (x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p); return p; };

    const legs = [-1, 1].map(side => {
      const leg = pivot(side * .3, 1.85);
      if (who.summer) {   // shorts, bare legs and plain slippers
        put(cyl(.29, .28, .8), pants, 0, -.37, 0, leg);
        put(cyl(.19, .14, .95), skin, 0, -1.2, 0, leg);
        const slipper = mat(who.slippers);
        put(box(.36, .17, .7), skin, 0, -1.66, .12, leg);
        put(box(.46, .1, .84), slipper, 0, -1.8, .12, leg);
        put(box(.44, .2, .3), slipper, 0, -1.65, .24, leg);   // the band over the foot
        return leg;
      }
      put(cyl(.29, .2, 1.5), pants, 0, -.72, 0, leg);
      put(cyl(.17, .17, .25), sock, 0, -1.55, 0, leg);
      put(box(.42, .2, .72), sock, 0, -1.66, .12, leg);
      put(box(.48, .14, .84), sole, 0, -1.78, .12, leg);
      for (const z of [.02, .34]) put(box(.47, .1, .13), strap, 0, -1.6, z, leg);
      return leg;
    });
    put(cyl(.56, .52, .35), pants, 0, 1.87, 0).scale.z = .65;
    if (who.crown) for (const [x, y] of [[.3, 1.55], [.36, 1.52], [.42, 1.56]]) put(box(.06, .09, .02), white, x, y, .25); // the little crown

    const jersey = who.summer ? shirt : striped([['S', 2], ['P', 2], ['S', 2], ['P', 2], ['S', 2], ['P', 2], ['S', 1]], who);
    put(cyl(.56, .58, 1.45), [jersey, shirt, shirt], 0, 2.72, 0).scale.z = .64;
    const sleeve = who.summer ? shirt : striped([['P', 3], ['S', 2], ['P', 2], ['S', 2], ['P', 2]], who);
    const arms = [-1, 1].map(side => {
      const arm = pivot(side * .66, 3.3);
      if (who.summer) {   // short sleeves
        put(cyl(.23, .22, .6), shirt, 0, -.25, 0, arm);
        put(cyl(.16, .13, .9), skin, 0, -.9, 0, arm);
      } else put(cyl(.2, .14, 1.35), [sleeve, shirt, shirt], 0, -.62, 0, arm);
      put(ball(.15), skin, 0, -1.4, 0, arm);
      arm.rotation.z = side * .13;
      return arm;
    });

    put(cyl(.2, .22, .3), skin, 0, 3.55, 0);
    put(ball(.66), skin, 0, 4.12, 0).scale.set(.95, 1.05, .95);
    for (const x of [-.63, .63]) put(ball(.15), skin, x, 4.08, 0);
    for (const x of [-.23, .23]) {
      put(ball(.085), white, x, 4.14, .57); put(ball(.055), dark, x, 4.14, .635);
      put(box(.2, .045, .05), dark, x, 4.32, .59);
    }
    put(ball(.09), skin, 0, 3.97, .63);
    put(box(.26, .065, .06), lip, 0, 3.8, .575);
    // short curls: a cap tipped back off the forehead, then small bumps over it
    const cap = put(new THREE.SphereGeometry(.69, 18, 10, 0, Math.PI * 2, 0, Math.PI * .5), hair, 0, 4.17, -.03);
    cap.rotation.x = -.45;
    for (let i = 0; i < 70; i++) {
      const up = 1 - (i + .5) / 70, r = Math.sqrt(1 - up * up), a = i * 2.4;
      const v = new THREE.Vector3(Math.cos(a) * r * .66, up * .7, Math.sin(a) * r * .66).applyEuler(cap.rotation);
      put(ball(.13), hair, v.x, 4.19 + v.y, -.03 + v.z);
    }

    g.userData = { legs, arms };
    return g;
  }

  // swing is -1..1 through a stride, 0 when standing
  function pose(mesh, swing) {
    const { legs, arms } = mesh.userData;
    legs.forEach((l, i) => { l.rotation.x = (i ? -1 : 1) * swing * .6; });
    arms.forEach((a, i) => { a.rotation.x = (i ? 1 : -1) * swing * .7; });
  }

  return { people, make, pose };
})();
