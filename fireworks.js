// New Year's fireworks: on the first of January, as told by the date on the player's own device, there is a show each time the
// clock of the game strikes midnight. What goes up, and when, follows from that clock, so friends see the same show; where it goes
// up is worked out for each camera, so that everybody can see it, wherever they are.
const FIREWORKS = (() => {
  const SHOW = 48, RISE = .9, BURN = 2.5, SPARKS = 110, TAIL = 10, ROOM = 14;   // seconds; sparks to a shell; shells in the air at once
  const COLORS = [0xff4d4d, 0xffd24a, 0x5ab8ff, 0x6bf08a, 0xff6ad5, 0xffa040, 0xb48aff, 0xf6f4ff];
  const isDay = d => d.getMonth() === 0 && d.getDate() === 1;
  const showing = (hour, now = new Date()) => hour * 60 < SHOW && isDay(now);
  const chance = n => { let h = Math.imul(n ^ 0x3c6ef372, 0x27d4eb2d); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
  // when each shell goes up: one at a time to begin with, a great many at the end
  const plan = []; for (let t = 0, i = 0; t < SHOW - RISE - BURN; i++) { plan.push(t); t += t > SHOW - 13 ? .32 : .75 + chance(i) * .75; }

  // g: { scene, clear(from, to), sfx, greet(year) }
  function make(g) {
    const c = document.createElement('canvas'); c.width = c.height = 32; const k = c.getContext('2d'), glow = k.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, '#fff'); glow.addColorStop(.35, '#ffffffcc'); glow.addColorStop(1, '#fff0'); k.fillStyle = glow; k.fillRect(0, 0, 32, 32);
    const map = new THREE.CanvasTexture(c), N = ROOM * (SPARKS + TAIL);
    // far off in the sky, behind whatever stands before it; and close by, in front of everything, for those who have no sky above them
    const layers = [true, false].map(depthTest => {
      const geo = new THREE.BufferGeometry(); for (const name of ['position', 'color']) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      const o = new THREE.Points(geo, new THREE.PointsMaterial({ map, size: 1.7, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest, fog: false }));
      o.frustumCulled = false; o.visible = false; o.renderOrder = 12; g.scene.add(o); return o;
    });
    const live = new Map(), dir = new THREE.Vector3(), spot = new THREE.Vector3(), tint = new THREE.Color(); let greeted = -1, look = '';

    // a place in the picture for a shell to burst: { x, y, z, size, near }
    function aim(cam, o) {
      if (cam.isOrthographicCamera) {   // seen from above
        const w = cam.right - cam.left, h = cam.top - cam.bottom;
        return { x: cam.position.x + (Math.random() - .5) * w * .75, y: cam.position.y - 60, z: cam.position.z + (Math.random() - .5) * h * .65, size: Math.min(w, h) * .17, near: true, flat: true };
      }
      const ray = () => dir.set((Math.random() - .5) * 1.5, Math.random() * .7, .5).unproject(cam).sub(cam.position).normalize();
      if (!o.under) for (let i = 0; i < 24; i++) {
        ray(); if (dir.y < .06) continue;
        spot.copy(cam.position).addScaledVector(dir, 85 + Math.random() * 60);
        if (g.clear(cam.position, spot)) return { x: spot.x, y: spot.y, z: spot.z, size: 17 + Math.random() * 11, near: false };
      }
      dir.set((Math.random() - .5) * 1.4, .3 + Math.random() * .5, .5).unproject(cam).sub(cam.position).normalize(); spot.copy(cam.position).addScaledVector(dir, 14); return { x: spot.x, y: spot.y, z: spot.z, size: 1.8 + Math.random() * 1.1, near: true };
    }

    // o: { day, hour, under: no sky above, quiet: nobody is playing yet }
    function update(cam, o, now = new Date()) {
      const own = o.party >= 0, time = own ? SHOW - 14 + o.party : o.hour * 60, on = own ? time < SHOW : showing(o.hour, now);   // a party of one's own has the end of the show
      if (!on) { if (live.size) live.clear(); for (const l of layers) l.visible = false; return; }
      if (!own && !o.quiet && greeted !== o.day) { greeted = o.day; g.greet(now.getFullYear()); }
      const kind = cam.isOrthographicCamera ? 'above' : o.under ? 'under' : 'open'; if (kind !== look) { live.clear(); look = kind; }
      const n = [0, 0];
      plan.forEach((start, i) => {
        const age = time - start; if (age < 0 || age > RISE + BURN) { live.delete(i); return; }
        let s = live.get(i);
        if (!s) { if (live.size >= ROOM) return; live.set(i, s = { ...aim(cam, o), burst: age > RISE + .3 }); if (!o.quiet && age < .3) g.sfx.rocket(o.under ? .3 : 1); }
        const seed = o.day * 131 + i * 7, l = s.near ? 1 : 0, pos = layers[l].geometry.attributes.position.array, col = layers[l].geometry.attributes.color.array;
        const main = COLORS[Math.floor(chance(seed) * 8)], other = COLORS[Math.floor(chance(seed + 1) * 8)], shape = Math.floor(chance(seed + 2) * 4);   // ball, ring, willow, two colours
        const put = (x, y, z, color, light) => { if (n[l] >= N) return; const j = n[l]++ * 3; tint.setHex(color); pos[j] = x; pos[j + 1] = y; pos[j + 2] = z; col[j] = tint.r * light; col[j + 1] = tint.g * light; col[j + 2] = tint.b * light; };
        if (age < RISE) { const up = s.flat ? 'z' : 'y', far = s.size * 2.4; for (let q = 0; q < TAIL; q++) { const u = Math.max(0, age / RISE - q * .025), drop = (1 - u) * (1 - u) * far; put(s.x, s.y - (up === 'y' ? drop : 0), s.z + (up === 'z' ? drop : 0), 0xffe0a0, 1 - q / TAIL); } return; }
        if (!s.burst) { s.burst = true; if (!o.quiet) g.sfx.firework(o.under ? .35 : 1); }
        const t = age - RISE, u = t / BURN, open = 1 - Math.exp(-t * (shape === 2 ? 2.2 : 3.4)), fade = Math.pow(1 - u, 1.3), sink = t * t * s.size * (shape === 2 ? .085 : .045), a = chance(seed + 3) * 6.3, b = chance(seed + 4) * 1.2;
        for (let q = 0; q < SPARKS; q++) {
          // spread evenly over a ball, or over a tilted ring
          const h = 1 - 2 * (q + .5) / SPARKS, w = Math.sqrt(1 - h * h), v = q * 2.39996; let x = Math.cos(v) * w, y = h, z = Math.sin(v) * w;
          if (shape === 1) { const e = q / SPARKS * 6.2832, r = q % 4 ? 1 : .5; x = Math.cos(e) * r; const m = Math.sin(e) * r; y = m * Math.cos(b); z = m * Math.sin(b); }
          const x2 = x * Math.cos(a) - z * Math.sin(a), z2 = x * Math.sin(a) + z * Math.cos(a), r = s.size * open * (shape === 1 ? 1 : .86 + chance(q + seed) * .2);
          const spark = u > .55 && (q + Math.floor(t * 14)) % 3 === 0 ? 1.5 : 1;
          put(s.x + x2 * r, s.y + y * r - (s.flat ? 0 : sink), s.z + z2 * r + (s.flat ? sink * .5 : 0), t < .12 ? 0xffffff : shape === 2 ? 0xffc864 : shape === 3 && q % 2 ? other : main, Math.min(1.5, fade * spark));
        }
      });
      layers.forEach((l, i) => { l.visible = n[i] > 0; l.geometry.setDrawRange(0, n[i]); l.geometry.attributes.position.needsUpdate = l.geometry.attributes.color.needsUpdate = true; });
      layers[1].material.size = cam.isOrthographicCamera ? 9 : .24;
    }
    return { update, live, layers };
  }

  return { make, showing, isDay, SHOW, plan };
})();
