// What lies on the race course during a race: oil that makes a car slide, and rocks that stop it dead and then break
// away. The same number always gives the same layout, so two devices only have to agree on that.
const HAZARDS = (() => {
  const EACH = 8;                     // of either kind
  const OIL = 2.7, ROCK = 1.7;        // how big they are
  const CRACK = .7;                   // how long a rock holds a car before it gives way

  function layout(seed) {
    let s = seed >>> 0;
    const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const kinds = Array.from({ length: EACH * 2 }, (_, i) => i % 2 ? 'rock' : 'oil');
    for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    // spread round the lap, clear of the start; in any of the lanes
    return kinds.map((kind, i) => ({ kind, along: .05 + (i + .15 + rnd() * .7) / kinds.length * .91, off: (rnd() * 2 - 1) * (MOUNTAIN.ROAD / 2 - 22), turn: rnd() * 6.3 }));
  }

  // `told` is called with the number of each rock that this device's car has run into
  function make(scene, height, told) {
    const oily = new THREE.MeshPhongMaterial({ color: 0x0d0b14, specular: 0x8a7ad0, shininess: 90, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const sheen = new THREE.MeshBasicMaterial({ color: 0x6a4fc0, transparent: true, opacity: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
    const stone = new THREE.MeshLambertMaterial({ color: 0xa89a86, flatShading: true }), darker = new THREE.MeshLambertMaterial({ color: 0x7d7264, flatShading: true });
    let list = [], held = -1;

    // a puddle that lies along the slope of the road
    function puddle(h, size, m, up) {
      const v = [], ring = i => { const a = i / 28 * Math.PI * 2, r = size * (.82 + .13 * Math.sin(a * 3 + h.turn) + .09 * Math.sin(a * 5 + h.turn * 2)); return [h.x + Math.cos(a) * r, h.z + Math.sin(a) * r]; };
      const at = ([x, z]) => v.push(x, height(x, z) + up, z);
      for (let i = 0; i < 28; i++) { const a = ring(i), b = ring(i + 1), mid = p => [(p[0] + h.x) / 2, (p[1] + h.z) / 2]; at([h.x, h.z]); at(mid(b)); at(mid(a)); at(mid(a)); at(mid(b)); at(b); at(mid(a)); at(b); at(a); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, m); mesh.receiveShadow = true;
      return mesh;
    }
    function boulder(h) {
      const g = new THREE.Group(); g.position.set(h.x, height(h.x, h.z), h.z); g.rotation.y = h.turn;
      h.bits = [];
      // several lumps in a heap, which fly apart later
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = i ? .95 : 0, size = i ? .55 + (i % 3) * .17 : 1.25;
        const bit = new THREE.Mesh(new THREE.DodecahedronGeometry(size), i % 3 === 1 ? darker : stone);
        bit.position.set(Math.cos(a) * r, i ? .45 + (i % 4) * .36 : 1, Math.sin(a) * r); bit.rotation.set(i, i * 2, i * 3); bit.castShadow = true;
        g.add(bit); h.bits.push({ bit, vx: Math.cos(a) * (3 + i % 3 * 2), vy: 5 + i % 4 * 1.6, vz: Math.sin(a) * (3 + i % 2 * 3) });
      }
      return g;
    }

    function clear() {
      for (const h of list) for (const m of h.meshes) { scene.remove(m); m.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
      list = []; held = -1;
    }
    function lay(seed) {
      clear();
      list = layout(seed).map(h => {
        const p = MOUNTAIN.spot(h.along, h.off);
        Object.assign(h, { x: MAP.wx(p.x), z: MAP.wz(p.y), state: 'whole', t: 0 });
        h.meshes = h.kind === 'oil' ? [puddle(h, OIL, oily, .1), puddle(h, OIL * .6, sheen, .14)] : [boulder(h)];
        scene.add(...h.meshes);
        return h;
      });
    }
    // rock n has been run into, here or on the other device
    function hit(n) {
      const h = list[n];
      if (h && h.kind === 'rock' && h.state === 'whole') { h.state = 'cracking'; h.t = 0; }
    }
    function update(dt) {
      list.forEach((h, n) => {
        if (h.kind !== 'rock' || h.state === 'whole' || h.state === 'gone') return;
        h.t += dt;
        const g = h.meshes[0];
        if (h.state === 'cracking') {
          g.position.x = h.x + Math.sin(h.t * 70) * .09 * h.t / CRACK;
          if (h.t < CRACK) return;
          h.state = 'breaking'; h.t = 0; if (held === n) held = -1;
          SFX.crumble();
        } else {
          for (const b of h.bits) { b.vy -= 22 * dt; b.bit.position.x += b.vx * dt; b.bit.position.z += b.vz * dt; b.bit.position.y = Math.max(.1, b.bit.position.y + b.vy * dt); b.bit.rotation.x += 6 * dt; b.bit.scale.setScalar(Math.max(.01, 1 - h.t / 1.1)); }
          if (h.t > 1.1) { h.state = 'gone'; g.visible = false; }
        }
      });
    }
    // what a car's circles (centres, radius) touch: 'oil', 'rock' or nothing
    function touch(spots, r) {
      let oil = false;
      for (let n = 0; n < list.length; n++) {
        const h = list[n], near = d => spots.some(([x, z]) => Math.hypot(x - h.x, z - h.z) < d);
        if (h.kind === 'oil') oil = oil || near(OIL * .85 + r * .5);
        else if ((h.state === 'whole' || h.state === 'cracking') && near(ROCK * .9 + r)) {
          if (h.state === 'whole') { hit(n); told(n); }
          held = n;
          return 'rock';
        }
      }
      return oil ? 'oil' : null;
    }
    return { lay, clear, update, touch, hit, get list() { return list; }, get held() { return held >= 0; } };
  }

  return { layout, make };
})();
