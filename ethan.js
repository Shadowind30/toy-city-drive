// The walking characters: Rethan, Rustin, Gerliviry, Yaya, a plush kitten, and Ciela, a toddler. Rethan is about 4.6 units tall; all face +z.
const ETHAN = (() => {
  // `spares` are what the second, third and fourth wear when several players pick the same character
  const people = [
    { name: 'Rethan', tall: 1, skin: 0x8a5136, lip: 0x6e3328, hair: 0x24140f, shirt: 0x33208a, stripe: '#1fb0e0', pants: 0x86bde6, crown: true,
      spares: [{ shirt: 0xb3261e, stripe: '#ffc94a', pants: 0x59616e },
        { shirt: 0x1f7a4a, stripe: '#e9f5d0', pants: 0xc8a878 }, { shirt: 0xe07a1c, stripe: '#3a2410', pants: 0x2b3a5c }] },
    { name: 'Rustin', tall: 1.1, skin: 0xf0c4a2, lip: 0xc0705f, hair: 0x5c3520, shirt: 0x44474d, pants: 0x17171a, summer: true, slippers: 0x2b2d33,
      spares: [{ shirt: 0x2f6fd0, pants: 0xd9c79a, slippers: 0x8a4a2a },
        { shirt: 0xc23a34, pants: 0x2f4a78, slippers: 0xe8e2d4 }, { shirt: 0xf0c53c, pants: 0x4f7a4a, slippers: 0x27355c }] },
    { name: 'Yaya', tall: 1, plush: true, fur: 0x4b4560, cream: 0xf6efe0, dress: 0x1f1c2e, trim: 0xb79be8, dots: '#e9dcff',
      spares: [{ fur: 0x9a93a6, dress: 0x6b2347, trim: 0xf7b6cf, dots: '#ffe3ee' },
        { fur: 0xc98f5a, dress: 0x1f5a5a, trim: 0x9fe0cf, dots: '#dcfff4' }, { fur: 0xe8dcc8, dress: 0x27407a, trim: 0xf5d76a, dots: '#fff3c0' }] },
    { name: 'Gerliviry', tall: 1.1, skin: 0x4a2c1d, lip: 0x7a4038, hair: 0x21130d, buzz: true, shirt: 0xf07a1c, pants: 0x17171a, summer: true, hoodie: true, crocs: 0xf4f2ec,
      spares: [{ shirt: 0x1f9a94, pants: 0x4a4f5c, crocs: 0xf2c230 },
        { shirt: 0x7a3fc0, pants: 0x2a3350, crocs: 0x58c44a }, { shirt: 0xc92f3c, pants: 0xb8b0a0, crocs: 0x2f7fe0 }] },
    { name: 'Ciela', tall: .72, toddler: true, skin: 0xd9a27c, lip: 0xb85f5a, hair: 0x3a2118, shirt: 0x2a2440, trim: 0xb79be8, wings: ['#c9b0ff', '#8fd0ff', '#ffb3d9'], pants: 0xc9ccd2, crocs: [0x2f7fe0, 0x8a4fd0],
      spares: [{ shirt: 0xf3dbe8, trim: 0xe883b4, wings: ['#8a4fd0', '#2f8fd8', '#e0559a'], pants: 0xa9b4c6 },
        { shirt: 0x1f6a62, trim: 0xf5d76a, wings: ['#ffe28a', '#ffb38a', '#c8f5e0'], pants: 0xd8d2c4 }, { shirt: 0xf6edc8, trim: 0xf08a4a, wings: ['#e0552a', '#2f9a6a', '#3a6fd0'], pants: 0x9fb8a8 }] },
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

  // a stuffed kitten in a dotted dress, on the same frame as the others
  function kitten(who) {
    const g = new THREE.Group(), mat = c => new THREE.MeshLambertMaterial({ color: c });
    const fur = mat(who.fur), cream = mat(who.cream), dress = mat(who.dress), trim = mat(who.trim),
      dark = mat(0x15121c), amber = mat(0xf4c84a), white = mat(0xffffff), pink = mat(0xf08fb0);
    const put = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
    const cyl = (rt, rb, h, n = 18) => new THREE.CylinderGeometry(rt, rb, h, n), ball = r => new THREE.SphereGeometry(r, 16, 12);
    const pivot = (x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p); return p; };
    // polka dots
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const p = c.getContext('2d');
    p.fillStyle = '#' + who.dress.toString(16).padStart(6, '0'); p.fillRect(0, 0, 256, 64);
    p.fillStyle = who.dots;
    for (let i = 0; i < 16; i++) { p.beginPath(); p.arc(8 + i * 16, i % 2 ? 18 : 46, 3.4, 0, 7); p.fill(); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const dotted = new THREE.MeshLambertMaterial({ map });

    const legs = [-1, 1].map(side => {
      const leg = pivot(side * .3, 1.55);
      put(cyl(.2, .22, 1.2), fur, 0, -.6, 0, leg);
      put(ball(.3), cream, 0, -1.33, .1, leg).scale.set(.95, .72, 1.3);
      return leg;
    });
    // the dress: a bodice, a wide skirt and a ruffle under it
    put(cyl(.42, .52, .95), dress, 0, 2.9, 0).scale.z = .8;
    put(cyl(.52, 1.02, 1), [dotted, dress, dress], 0, 1.98, 0).scale.z = .85;
    put(cyl(1, 1.12, .2), trim, 0, 1.42, 0).scale.z = .85;
    put(cyl(.53, .53, .12), trim, 0, 2.46, 0).scale.z = .82;
    const bow = (x, y, z, size, parent) => {
      const b = new THREE.Group(); b.position.set(x, y, z); (parent || g).add(b);
      for (const side of [-1, 1]) { const loop = put(new THREE.ConeGeometry(.2 * size, .4 * size, 12), trim, side * .2 * size, 0, 0, b); loop.rotation.z = side * Math.PI / 2; loop.scale.z = .6; }
      put(ball(.1 * size), white, 0, 0, .04, b);
      return b;
    };
    bow(0, 3.1, .42, 1);
    const arms = [-1, 1].map(side => {
      const arm = pivot(side * .52, 3.25);
      put(ball(.24), dress, 0, -.05, 0, arm);
      put(cyl(.17, .18, 1), fur, 0, -.55, 0, arm);
      put(ball(.23), cream, 0, -1.1, 0, arm);
      arm.rotation.z = side * .28;
      return arm;
    });
    // a tail curling up behind
    const tail = new THREE.CatmullRomCurve3([[0, 1.9, -.7], [.2, 1.7, -1.2], [.55, 2, -1.55], [.6, 2.6, -1.5]].map(v => new THREE.Vector3(...v)));
    put(new THREE.TubeGeometry(tail, 16, .12, 8), fur, 0, 0, 0); put(ball(.17), cream, .6, 2.65, -1.5);

    // a big round head, the chin and cheeks lighter
    put(ball(.82), fur, 0, 4.02, 0).scale.set(1.08, .86, .92);
    put(ball(.4), cream, 0, 3.77, .47).scale.set(1.35, .75, .8);
    for (const side of [-1, 1]) {
      const ear = put(new THREE.ConeGeometry(.32, .62, 4), fur, side * .52, 4.72, 0); ear.rotation.set(0, Math.PI / 4, -side * .3, 'ZYX'); ear.scale.z = .7;
      const inner = put(new THREE.ConeGeometry(.19, .4, 4), trim, side * .52, 4.69, .13); inner.rotation.set(0, Math.PI / 4, -side * .3, 'ZYX'); inner.scale.z = .7;
      put(ball(.17), amber, side * .36, 4.17, .63).scale.set(.85, 1.1, .5);
      put(ball(.11), dark, side * .35, 4.17, .7).scale.set(.7, 1.2, .5);
      put(ball(.04), white, side * .35 + .04, 4.24, .755);
      for (const k of [-1, 1]) { const w = put(new THREE.BoxGeometry(.42, .025, .025), white, side * .66, 3.8 + k * .05, .62); w.rotation.z = side * k * .14; w.rotation.y = side * .5; }
      put(ball(.09), pink, side * .5, 3.86, .66).scale.z = .35;
    }
    put(ball(.075), pink, 0, 3.9, .79).scale.set(1.3, .8, .8);
    bow(-.42, 4.72, .28, 1.35).rotation.z = .35;
    g.userData = { legs, arms, hand: 1.1, shoulder: .52 };
    return g;
  }

  // roomy clogs with holes in the top and a strap behind the heel; `y` is the height of the ankle over the leg's pivot
  function croc(put, leg, y, clog, dark) {
    const ball = r => new THREE.SphereGeometry(r, 14, 10);
    put(new THREE.BoxGeometry(.5, .16, .92), clog, 0, y - .19, .12, leg);
    const top = put(ball(.3), clog, 0, y - .1, .3, leg); top.scale.set(.84, .75, 1.05);
    for (const [x, up, z] of [[0, .215, .3], [-.12, .19, .34], [.12, .19, .34], [-.06, .17, .46], [.06, .17, .46], [0, .2, .4]]) put(ball(.032), dark, x, y - .1 + up, z, leg);
    const strap = put(new THREE.TorusGeometry(.24, .04, 6, 14, Math.PI), clog, 0, y, -.06, leg); strap.rotation.set(-Math.PI / 2, 0, 0); strap.scale.y = 1.15;
    for (const s of [-1, 1]) put(ball(.05), dark, s * .25, y - .02, .02, leg);
  }

  // a little girl: big head, short limbs, a flared butterfly shirt with ruffles over pajama trousers
  function toddler(who) {
    const g = new THREE.Group(), mat = c => new THREE.MeshLambertMaterial({ color: c });
    const skin = mat(who.skin), hair = mat(who.hair), shirt = mat(who.shirt), trim = mat(who.trim), pants = mat(who.pants), lip = mat(who.lip),
      dark = mat(0x1a0f0c), white = mat(0xffffff), blush = mat(0xe58f80);
    const put = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
    const cyl = (rt, rb, h, n = 20) => new THREE.CylinderGeometry(rt, rb, h, n), ball = r => new THREE.SphereGeometry(r, 18, 14);
    const pivot = (x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p); return p; };
    // butterflies all the way round
    const c = document.createElement('canvas'); c.width = 768; c.height = 224;
    const p = c.getContext('2d');
    p.fillStyle = '#' + who.shirt.toString(16).padStart(6, '0'); p.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 16; i++) {
      p.save(); p.translate(24 + i * 48, [52, 150, 96, 190][i % 4]); p.rotate([-.35, .3, .15, -.2][i % 4]);
      p.fillStyle = who.wings[i % 3];
      for (const s of [-1, 1]) {
        p.beginPath(); p.ellipse(s * 12, -8, 13, 10, s * -.6, 0, 7); p.fill();
        p.beginPath(); p.ellipse(s * 9, 9, 9, 8, s * .6, 0, 7); p.fill();
      }
      p.fillStyle = p.strokeStyle = who.shirt < 0x800000 ? '#fff6d8' : '#4a3550';
      p.beginPath(); p.ellipse(0, 0, 2.6, 12, 0, 0, 7); p.fill();
      p.lineWidth = 1.6; for (const s of [-1, 1]) { p.beginPath(); p.moveTo(0, -11); p.lineTo(s * 6, -20); p.stroke(); }
      p.restore();
    }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const winged = new THREE.MeshLambertMaterial({ map });

    const legs = [-1, 1].map((side, i) => {
      const leg = pivot(side * .3, 1.3);
      put(cyl(.3, .31, .92), pants, 0, -.4, 0, leg);
      put(cyl(.25, .22, .12), pants, 0, -.9, 0, leg);     // gathered at the ankle
      put(cyl(.15, .15, .2), skin, 0, -1.02, 0, leg);
      croc(put, leg, -1.03, mat(who.crocs[1 - i]), dark);
      return leg;
    });
    put(cyl(.5, .52, .4), pants, 0, 1.4, 0).scale.z = .8;
    put(cyl(.42, .8, 1.25), [winged, shirt, shirt], 0, 2.05, 0).scale.z = .82;
    put(cyl(.79, .9, .16), trim, 0, 1.4, 0).scale.z = .82;
    put(cyl(.4, .5, .14), trim, 0, 2.66, 0).scale.z = .85;
    const bow = (x, y, z, size) => {
      const b = new THREE.Group(); b.position.set(x, y, z); g.add(b);
      for (const side of [-1, 1]) { const loop = put(new THREE.ConeGeometry(.2 * size, .4 * size, 12), trim, side * .2 * size, 0, 0, b); loop.rotation.z = side * Math.PI / 2; loop.scale.z = .6; }
      put(ball(.1 * size), white, 0, 0, .04, b);
      return b;
    };
    const arms = [-1, 1].map(side => {
      const arm = pivot(side * .48, 2.5);
      put(ball(.25), shirt, 0, -.05, 0, arm);
      put(cyl(.23, .27, .1), trim, 0, -.22, 0, arm);
      put(cyl(.15, .13, .72), skin, 0, -.5, 0, arm);
      put(ball(.16), skin, 0, -.9, 0, arm);
      arm.rotation.z = side * .3;
      return arm;
    });

    // the head, round in the cheeks
    put(ball(.78), skin, 0, 3.4, 0).scale.set(1.02, .95, .95);
    for (const side of [-1, 1]) {
      put(ball(.14), skin, side * .78, 3.3, 0);
      put(ball(.13), white, side * .28, 3.38, .665).scale.set(.9, 1.1, .5);
      put(ball(.095), dark, side * .275, 3.38, .715).scale.set(.9, 1.1, .5);
      put(ball(.03), white, side * .275 + .035, 3.43, .765);
      const brow = put(new THREE.BoxGeometry(.18, .035, .04), hair, side * .28, 3.62, .68); brow.rotation.z = side * -.12;
      put(ball(.12), blush, side * .47, 3.16, .56).scale.set(1, .7, .3);
    }
    put(ball(.075), skin, 0, 3.23, .74);
    const smile = put(new THREE.TorusGeometry(.12, .025, 6, 12, Math.PI * .8), lip, 0, 3.12, .69); smile.rotation.z = Math.PI * 1.1;
    // hair back off the forehead, and two curly bunches with a bow each
    const cap = new THREE.SphereGeometry(.82, 26, 16, 0, Math.PI * 2, 0, Math.PI * .52); cap.rotateX(-.55);
    put(cap, hair, 0, 3.42, -.02).scale.set(1.02, .96, .96);
    for (const side of [-1, 1]) {
      for (const [x, y, z, r] of [[.74, 3.86, -.12, .24], [.93, 3.78, -.14, .23], [1.03, 3.58, -.12, .2], [.92, 3.55, -.2, .19], [1.02, 3.38, -.14, .14]]) put(ball(r), hair, side * x, y, z);
      bow(side * .72, 4.02, .3, 1.05).rotation.z = side * -.35;
    }
    g.userData = { legs, arms, hip: 1.3, hand: .9, shoulder: .48 };
    return g;
  }

  function make(who = people[0], look = 0) {
    if (look) who = { ...who, ...who.spares[look - 1] };
    if (who.plush) return kitten(who);
    if (who.toddler) return toddler(who);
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
        if (who.crocs) {
          croc(put, leg, -1.58, mat(who.crocs), dark);
          return leg;
        }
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
      if (who.hoodie) {   // long, loose sleeves with a cuff
        put(cyl(.23, .19, 1.25), shirt, 0, -.58, 0, arm); put(cyl(.17, .17, .14), shirt, 0, -1.23, 0, arm);
      } else if (who.summer) {   // short sleeves
        put(cyl(.23, .22, .6), shirt, 0, -.25, 0, arm);
        put(cyl(.16, .13, .9), skin, 0, -.9, 0, arm);
      } else put(cyl(.2, .14, 1.35), [sleeve, shirt, shirt], 0, -.62, 0, arm);
      put(ball(.15), skin, 0, -1.4, 0, arm);
      arm.rotation.z = side * .13;
      return arm;
    });

    if (who.hoodie) {   // the hood up over the head and open round the face, a pouch in front and two strings
      const cloth = new THREE.MeshLambertMaterial({ color: who.shirt, side: THREE.DoubleSide });
      const hood = put(new THREE.SphereGeometry(.83, 26, 18, 0, Math.PI * 2, 0, Math.PI * .63), cloth, 0, 4.2, -.02);
      hood.rotation.x = -Math.PI / 2 + .12; hood.scale.set(.97, 1.04, 1.06);
      const rim = put(new THREE.TorusGeometry(.735, .075, 10, 32), cloth, 0, 4.16, .34); rim.rotation.x = -.12; rim.scale.set(.98, 1.07, 1);
      put(cyl(.5, .6, .4), shirt, 0, 3.42, -.04).scale.z = .75;
      put(box(.72, .42, .12), shirt, 0, 2.35, .36); for (const s of [-1, 1]) { const slit = put(box(.03, .34, .02), dark, s * .33, 2.37, .425); slit.rotation.z = s * .25; put(cyl(.022, .022, .42), white, s * .13, 3.14, .385); }
      put(cyl(.58, .57, .14), shirt, 0, 2.02, 0).scale.z = .67;
    }
    put(cyl(.2, .22, .3), skin, 0, 3.55, 0);
    put(ball(.66), skin, 0, 4.12, 0).scale.set(.95, 1.05, .95);
    for (const x of [-.63, .63]) put(ball(.15), skin, x, 4.08, 0);
    for (const x of [-.23, .23]) {
      put(ball(.085), white, x, 4.14, .57); put(ball(.055), dark, x, 4.14, .635);
      put(box(.2, .045, .05), dark, x, 4.32, .59);
    }
    put(ball(.09), skin, 0, 3.97, .63);
    put(box(.26, .065, .06), lip, 0, 3.8, .575);
    if (who.buzz) {   // shaved right down: no more than a shadow, with a straight line over the forehead
      const crown = new THREE.SphereGeometry(.673, 30, 18, 0, Math.PI * 2, 0, Math.PI * .5); crown.rotateX(-.5);
      put(crown, hair, 0, 4.12, 0).scale.set(.95, 1.05, .95);   // the shape of the head itself
      g.userData = { legs, arms, hand: 1.4, shoulder: .66 };
      return g;
    }
    // short curls: a cap tipped back off the forehead, then small bumps over it
    const cap = put(new THREE.SphereGeometry(.69, 18, 10, 0, Math.PI * 2, 0, Math.PI * .5), hair, 0, 4.17, -.03);
    cap.rotation.x = -.45;
    for (let i = 0; i < 70; i++) {
      const up = 1 - (i + .5) / 70, r = Math.sqrt(1 - up * up), a = i * 2.4;
      const v = new THREE.Vector3(Math.cos(a) * r * .66, up * .7, Math.sin(a) * r * .66).applyEuler(cap.rotation);
      put(ball(.13), hair, v.x, 4.19 + v.y, -.03 + v.z);
    }

    g.userData = { legs, arms, hand: 1.4, shoulder: .66 };
    return g;
  }

  // astride a motorbike: legs forward and apart, hands on the bar, or round the one in front
  function sit(mesh, behind = false) {
    const { legs, arms } = mesh.userData;
    legs.forEach((l, i) => { l.rotation.x = -.85; l.rotation.z = (i ? 1 : -1) * .3; });
    arms.forEach(a => { a.rotation.x = behind ? -1.05 : -1.2; });
  }

  // swing is -1..1 through a stride, 0 when standing
  function pose(mesh, swing) {
    const { legs, arms } = mesh.userData; if (mesh.userData.flew) { mesh.userData.flew = false; arms.forEach((a, i) => { a.rotation.z = mesh.userData.hung[i]; }); }
    legs.forEach((l, i) => { l.rotation.x = (i ? -1 : 1) * swing * .6; l.rotation.z = 0; });
    arms.forEach((a, i) => { a.rotation.x = (i ? 1 : -1) * swing * .7 - Math.max(0, Math.abs(swing) - 1) * .8; });
  }

  // in the water: `t` is a clock in seconds; the crawl when going somewhere, otherwise treading water
  function swim(mesh, t, going) {
    const { legs, arms } = mesh.userData;
    legs.forEach((l, i) => { l.rotation.x = Math.sin(t * (going ? 11 : 4.5) + i * Math.PI) * (going ? .3 : .45); l.rotation.z = 0; });
    arms.forEach((a, i) => { a.rotation.x = going ? -(t * 4.6 + i * Math.PI) % (Math.PI * 2) : -.9 + Math.sin(t * 3 + i * Math.PI) * .35; });
  }

  // in the air: 1 falling face down with arms and legs spread, 2 hanging below a parachute
  function fly(mesh, state, t) {
    const d = mesh.userData, { legs, arms } = d; d.hung ||= arms.map(a => a.rotation.z); d.flew = true;
    legs.forEach((l, i) => { const s = i ? 1 : -1; l.rotation.x = state === 1 ? .35 + Math.sin(t * 9 + i * 2) * .07 : Math.sin(t * 1.6 + i * 1.4) * .16 - .1; l.rotation.z = state === 1 ? s * .42 : 0; });
    arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.x = state === 1 ? -.25 + Math.sin(t * 8 + i) * .06 : -2.85; a.rotation.z = state === 1 ? s * 1.5 : s * .22; });
  }

  return { people, make, pose, sit, swim, fly };
})();
