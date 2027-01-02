// The weather, and what is up in the sky: sun, moon, stars, clouds and a rainbow. All of it follows from the day and the hour, which
// friends share, so everybody has the same sky without a word being sent about it. It is there to look at: nothing drives differently.
const WEATHER = (() => {
  const SLOT = 6, CHANGE = .15, DAYS = 4;   // the weather may change every six hours; how much of that the change takes; days planned at a time
  const KINDS = {   // cloud cover, how grey, rain, fog, thunder
    clear:  { icon: '',  cover: .22, grey: 0,   wet: 0,  fog: 0, storm: 0 },
    cloudy: { icon: '☁️', cover: .7,  grey: .4,  wet: 0,  fog: .1, storm: 0 },
    rain:   { icon: '🌧️', cover: .9,  grey: .7,  wet: .7, fog: .3, storm: 0 },
    storm:  { icon: '⛈️', cover: 1,   grey: 1,   wet: 1,  fog: .35, storm: 1 },
    fog:    { icon: '🌫️', cover: .45, grey: .55, wet: 0,  fog: 1, storm: 0 },
  };
  const MOONS = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
  const FIRST = ['clear', 'clear', 'cloudy', 'clear', 'clear', 'fog', 'clear', 'cloudy', 'cloudy', 'rain', 'clear', 'clear', 'clear', 'clear', 'cloudy', 'storm'];
  const BAG = ['clear', 'clear', 'clear', 'clear', 'clear', 'clear', 'clear', 'clear', 'clear', 'cloudy', 'cloudy', 'cloudy', 'cloudy', 'fog', 'rain', 'storm'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  const chance = n => { let h = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

  // four days together have some of everything, each time in another order: one spell of rain and one storm, never one after the other
  const plans = new Map();
  function plan(block) {
    if (block <= 0) return FIRST;
    if (!plans.has(block)) {
      if (plans.size > 8) plans.clear();
      const list = [...BAG], many = list.length, wet = k => k === 'rain' || k === 'storm';
      for (let turn = 0; turn < 20; turn++) {
        for (let i = many - 1; i > 0; i--) { const j = Math.floor(chance(block * 977 + turn * 31 + i) * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
        // dry at both ends as well, so that two plans in a row cannot join their rain up
        if (!wet(list[0]) && !wet(list[many - 1]) && !list.some((k, i) => i && wet(k) && wet(list[i - 1]))) break;
      }
      plans.set(block, list);
    }
    return plans.get(block);
  }
  const PLAN = DAYS * 24 / SLOT, kindOf = slot => plan(Math.floor(slot / PLAN))[((slot % PLAN) + PLAN) % PLAN];
  // `time` is hours since the beginning of day 0
  function at(time) {
    const slot = Math.floor(time / SLOT), f = time / SLOT - slot, was = kindOf(slot - 1), is = kindOf(slot), t = ease(f / CHANGE), a = KINDS[was], b = KINDS[is], hour = time % 24, out = { kind: t < .5 ? was : is };
    for (const k of ['cover', 'grey', 'wet', 'fog', 'storm']) out[k] = mix(a[k], b[k], t);
    // a rainbow when the sun comes out after the rain
    out.bow = a.wet > 0 && !b.wet && b.fog < .5 ? ease((f - .12) / .15) * ease((.8 - f) / .25) * ease((hour - 6.5) / 1) * ease((18.5 - hour) / 1) : 0;
    return out;
  }
  // a clear night is always a crescent: a full moon, a yellow disc, reads as a sun at this size
  const iconAt = (time, cold) => {
    const hour = time % 24, w = at(time);
    return cold && w.wet > .3 ? '🌨️' : KINDS[w.kind].icon || (hour >= DAYNIGHT.DAWN && hour < DAYNIGHT.DUSK ? '☀️' : '🌙');
  };
  // the next 24 hours, one entry every three hours: when, what it will look like and how likely rain (or snow) is
  function forecast(time, cold) {
    return Array.from({ length: 8 }, (_, i) => {
      const when = i ? Math.floor(time) + i * 3 : time, w = at(when), luck = chance(Math.floor(when / 3) * 13 + 5), near = at(when + 3).wet > .3 || at(Math.max(0, when - 3)).wet > .3;
      const wet = w.wet > .3, odds = wet ? (i ? 80 + luck * 15 : 100) : near ? 25 + luck * 20 : w.kind === 'cloudy' ? 10 + luck * 15 : luck * 6;
      return { hour: Math.floor(when) % 24, icon: iconAt(when, cold), chance: Math.round(odds / 5) * 5, wet };
    });
  }
  const moonOf = day => ((day + 4) % 8 + 8) % 8;   // full on the first night
  function text(time, cold, below) {
    const hour = time % 24, m = Math.floor(hour * 60) % 1440, icon = below || iconAt(time, cold);
    return icon + ' ' + String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }

  function make(scene, sun, hemi) {
    const FAR = 840, sky = new THREE.Group(); scene.add(sky);
    scene.fog = new THREE.Fog(0xbfd9ea, 700, 1500);
    const canvas = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; return m; };
    const sprite = (map, size, more = {}) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, ...more })); m.scale.setScalar(size); m.renderOrder = -5; sky.add(m); return m; };

    // ---------- sun and moon ----------
    const glowMap = canvas(128, 128, k => { const g = k.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, '#fff8d8cc'); g.addColorStop(.35, '#ffe9a055'); g.addColorStop(1, '#ffe9a000'); k.fillStyle = g; k.fillRect(0, 0, 128, 128); });
    const glow = sprite(glowMap, 330), disc = sprite(canvas(128, 128, k => { k.fillStyle = '#fff'; k.beginPath(); k.arc(64, 64, 60, 0, 7); k.fill(); }), 84), halo = sprite(glowMap, 190, { color: 0xb8ccff });
    // the lit part of the moon for each of its eight phases, with a few craters
    const faces = MOONS.map((_, n) => canvas(128, 128, k => {
      k.beginPath(); k.arc(64, 64, 58, 0, 7); k.fillStyle = '#39456e'; k.fill(); k.save(); k.clip();
      const lit = (1 - Math.cos(n / 8 * Math.PI * 2)) / 2, side = n <= 4 ? 1 : -1;
      if (n) { k.beginPath(); k.arc(64, 64, 59, -Math.PI / 2, Math.PI / 2, side < 0); k.ellipse(64, 64, Math.abs(1 - 2 * lit) * 59, 59, 0, Math.PI / 2, -Math.PI / 2, side > 0 ? lit < .5 : lit >= .5); k.fillStyle = '#f6f1d8'; k.fill(); }
      for (const [x, y, r] of [[45, 44, 11], [80, 38, 7], [76, 76, 13], [42, 82, 8], [98, 62, 6], [60, 104, 6]]) { k.beginPath(); k.arc(x, y, r, 0, 7); k.fillStyle = '#7a7a8a44'; k.fill(); }
      k.restore();
    }));
    const moon = sprite(faces[4], 74); let phase = 4;
    // up in the east, over the south, down in the west; low enough in the sky to be seen from behind the wheel
    const across = (m, d) => { const up = Math.sin(d) * .36 - .05, round = Math.cos(d); m.position.set(round, up, .75).normalize().multiplyScalar(FAR); };

    // ---------- stars ----------
    const many = 420, starAt = new Float32Array(many * 3), starColor = new Float32Array(many * 3), v = new THREE.Vector3(), c = new THREE.Color();
    for (let i = 0; i < many; i++) {
      const a = chance(i * 3 + 1) * Math.PI * 2, up = .03 + chance(i * 3 + 2) ** 1.7 * .97; v.set(Math.cos(a) * Math.sqrt(1 - up * up), up, Math.sin(a) * Math.sqrt(1 - up * up)).multiplyScalar(FAR + 25).toArray(starAt, i * 3);
      c.setHex([0xffffff, 0xfff0c8, 0xcfdcff][i % 3]).multiplyScalar(.45 + chance(i * 3 + 3) * .55).toArray(starColor, i * 3);
    }
    const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(starAt, 3)); starGeo.setAttribute('color', new THREE.BufferAttribute(starColor, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 2.6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); stars.frustumCulled = false; stars.renderOrder = -6; sky.add(stars);

    // ---------- rainbow ----------
    const bow = new THREE.Group(), bands = [0xff5a4a, 0xff9a3c, 0xffe14a, 0x5fd66a, 0x4aa8ff, 0x6a6af0, 0xb46af0].map((color, i) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(330 - i * 9, 339 - i * 9, 64, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.renderOrder = -4; bow.add(m); return m;
    }); bow.position.set(-160, -60, -740); bow.lookAt(0, -60, 0); sky.add(bow);

    // ---------- clouds ----------
    // Each is a heap of balls, drifting with the wind through a square of sky that goes along with the camera. Close to the camera
    // they dissolve, speck by speck, so that one can fly right through them; inside there is nothing but white mist.
    const CLOUDS = 64, PUFFS = 6, SPAN = 1500, fluff = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: .25, fog: false }), heap = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), fluff, CLOUDS * PUFFS), dummy = new THREE.Object3D(); heap.frustumCulled = false; scene.add(heap);
    const close = { value: new THREE.Vector2(30, 80) }, mist = { value: 0 }, haze = { value: new THREE.Color(0xffffff) };   // where they dissolve, how deep inside one the camera is, and the colour in there
    fluff.onBeforeCompile = s => {
      Object.assign(s.uniforms, { close, mist, haze });
      s.fragmentShader = 'uniform vec2 close; uniform float mist; uniform vec3 haze;\n' + s.fragmentShader
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat gap = length(vViewPosition); if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) > smoothstep(close.x, close.y, gap)) discard;')
        .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, haze, mist * smoothstep(6., 34., gap));\n#include <opaque_fragment>');
    };
    const wrap = (p, mid, span) => p - Math.floor((p - mid) / span + .5) * span;
    let deep = 0;
    function drift(time, cover, cam, flying, dt) {
      let inside = 0;
      for (let i = 0; i < CLOUDS; i++) {
        const r = n => chance(i * 17 + n + 900), x = wrap(r(1) * SPAN + time * 60 * 3.2, cam.x, SPAN), z = wrap(r(2) * SPAN + time * 60 * .8, cam.z, SPAN), y = 56 + r(3) * 46, away = Math.hypot(x - cam.x, z - cam.z);
        // more of them as it clouds over; they grow in and shrink away at the rim
        const size = ease(cover * (CLOUDS + 3) / 3 - i / 3) * ease((SPAN / 2 - away) / 60) * (.9 + r(4) * .8 + cover * .5), by = flying && size > .2 && away < 70;
        for (let k = 0; k < PUFFS; k++) {
          const s = n => chance(i * 97 + k * 7 + n), big = k ? .55 + s(1) * .45 : 1.15;
          dummy.position.set(x + (k ? (s(2) - .5) * 58 * size : 0), y + (k ? (s(3) - .6) * 7 * size : 0), z + (k ? (s(4) - .5) * 26 * size : 0)); dummy.scale.set(19 * big * size, 9.5 * big * size, 15 * big * size); dummy.updateMatrix(); heap.setMatrixAt(i * PUFFS + k, dummy.matrix);
          if (by) { const p = dummy.position, q = dummy.scale; inside = Math.max(inside, clamp((1.45 - Math.hypot((cam.x - p.x) / q.x, (cam.y - p.y) / q.y, (cam.z - p.z) / q.z)) / .5, 0, 1)); }
        }
      }
      heap.instanceMatrix.needsUpdate = true; deep += (inside - deep) * (1 - Math.exp(-dt * 9)); if (deep < .004) deep = 0;
      mist.value = deep; close.value.set(flying ? 3 : 30, flying ? 24 : 80);
    }

    // ---------- rain and snow ----------
    const DROPS = 1300, WIDE = 44, TALL = 26, at3 = Float32Array.from({ length: DROPS * 3 }, () => Math.random()), lines = new Float32Array(DROPS * 6), dots = new Float32Array(DROPS * 3);
    const lineGeo = new THREE.BufferGeometry(), dotGeo = new THREE.BufferGeometry(); lineGeo.setAttribute('position', new THREE.BufferAttribute(lines, 3)); dotGeo.setAttribute('position', new THREE.BufferAttribute(dots, 3));
    const rain = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0xdcebf5, transparent: true, opacity: .7, depthWrite: false })), snow = new THREE.Points(dotGeo, new THREE.PointsMaterial({ color: 0xffffff, map: canvas(32, 32, k => { k.fillStyle = '#fff'; k.beginPath(); k.arc(16, 16, 14, 0, 7); k.fill(); }), size: .38, transparent: true, depthWrite: false }));
    for (const m of [rain, snow]) { m.frustumCulled = false; m.visible = false; scene.add(m); }
    let fallen = 0, slid = 0;
    function fall(dt, mid, wet, cold) {
      const icy = cold > .5, n = Math.floor(DROPS * wet * (icy ? 1 : .9)), wide = mid.wide || WIDE; rain.visible = n > 0 && !icy; snow.visible = n > 0 && icy; if (!n) return;
      fallen += dt * (icy ? 4.2 : 40); slid += dt * (icy ? 1.2 : 5);
      for (let i = 0; i < n; i++) {
        const sway = icy ? Math.sin(fallen * .5 + i) * .6 : 0, x = wrap(at3[i * 3] * wide + slid + sway, mid.x, wide), y = wrap(at3[i * 3 + 1] * TALL - fallen * (.85 + .3 * at3[i * 3 + 2]), mid.y, TALL), z = wrap(at3[i * 3 + 2] * wide, mid.z, wide);
        if (icy) { dots[i * 3] = x; dots[i * 3 + 1] = y; dots[i * 3 + 2] = z; } else { const j = i * 6; lines[j] = x; lines[j + 1] = y; lines[j + 2] = z; lines[j + 3] = x - .18; lines[j + 4] = y + 1.5; lines[j + 5] = z; }
      }
      const g = icy ? dotGeo : lineGeo; g.setDrawRange(0, icy ? n : n * 2); g.attributes.position.needsUpdate = true;
    }

    // ---------- lightning ----------
    // at most one soft flash every eleven seconds, never a flicker
    const boltGeo = new THREE.BufferGeometry(), bolt = new THREE.Mesh(boltGeo, new THREE.MeshBasicMaterial({ color: 0xfff6c8, fog: false, side: THREE.DoubleSide, transparent: true })); bolt.visible = false; bolt.frustumCulled = false; sky.add(bolt);
    let last = null, flash = 0, boom = 0;
    function strike(n) {
      const p = [], a = chance(n * 5 + 2) * Math.PI * 2, X = Math.cos(a) * 560, Z = Math.sin(a) * 560, sx = -Math.sin(a), sz = Math.cos(a); let off = 0;
      const pts = Array.from({ length: 9 }, (_, i) => { off += i ? (chance(n * 13 + i) - .5) * 46 : 0; return [off, 150 - i * 19, 4.5 - i * .45]; });
      for (let i = 0; i < 8; i++) { const [a0, y0, w0] = pts[i], [a1, y1, w1] = pts[i + 1], q = (o, y) => p.push(X + sx * o, y, Z + sz * o); q(a0 - w0, y0); q(a0 + w0, y0); q(a1 + w1, y1); q(a0 - w0, y0); q(a1 + w1, y1); q(a1 - w1, y1); }
      boltGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); flash = 1; boom = .7 + chance(n * 5 + 3) * 1.6;
    }

    const dull = new THREE.Color(), pale = new THREE.Color();
    let now = at(8), rainbow = 0;
    // after the light of the hour is set: what the weather makes of it. `o`: { time, dt, below, cold, sheltered, sfx }
    function apply(o) {
      const { time, dt, below } = o, hour = time % 24; now = at(time);
      const night = clamp(hour < 12 ? (6.75 - hour) / 1.25 : (hour - 18) / 1.5, 0, 1);
      const count = Math.floor(time * 60 / 11); if (last !== null && count === last + 1 && now.storm > .6 && chance(count) < .65) strike(count); last = count;
      flash = Math.max(0, flash - dt * 2.6); bolt.visible = flash > .25; bolt.material.opacity = Math.min(1, flash * 1.4);
      if (boom > 0 && (boom -= dt) <= 0 && now.storm > .3) o.sfx.rumble(below ? .2 : .7);
      o.sfx.rain(o.cold > .5 ? 0 : now.wet * (below ? 0 : o.sheltered ? .35 : 1));
      if (below) return;
      // the day greys over, the night only gets darker
      const g = now.grey, lum = mix(.5, .07, night) * (1 - now.storm * .3), heat = clamp(1 - Math.abs(hour - 12.5) / 7, 0, 1);
      scene.background.lerp(dull.setRGB(lum * .86, lum * .93, lum), g * .9); if (now.fog > .4) scene.background.lerp(pale.setRGB(lum * 1.5, lum * 1.56, lum * 1.6), (now.fog - .4) * .8);
      sun.intensity *= 1 - g * .85; hemi.intensity *= 1 - g * mix(.42, .1, night); hemi.intensity += flash * .9;
      scene.background.lerp(pale.setHex(0xe8ecff), flash * .3);

      const day = (hour - DAYNIGHT.DAWN) / (DAYNIGHT.DUSK - DAYNIGHT.DAWN), dark = ((hour - DAYNIGHT.DUSK + 24) % 24) / (24 - DAYNIGHT.DUSK + DAYNIGHT.DAWN);
      const seen = clamp(1.15 - g * 1.3, 0, 1);
      disc.visible = glow.visible = day > -.03 && day < 1.03 && seen > 0; moon.visible = halo.visible = !disc.visible && seen > 0 || (dark > -.03 && dark < 1.03 && seen > 0 && night > .3);
      across(disc, day * Math.PI); glow.position.copy(disc.position); across(moon, clamp(dark, 0, 1) * Math.PI); halo.position.copy(moon.position);
      disc.material.color.setHex(0xff8a4a).lerp(pale.setHex(0xfff0a8), ease(heat * 2.2)); disc.material.opacity = seen; glow.material.opacity = seen * .9;
      const n = moonOf(Math.floor((time - 12) / 24)); if (n !== phase) { phase = n; moon.material.map = faces[n]; }
      moon.material.opacity = seen * ease(night * 1.5); halo.material.opacity = seen * night * .6 * (1 - Math.abs(n - 4) / 4);
      stars.material.opacity = ease(night * 2 - .8) * clamp(1 - g * 1.4, 0, 1) * (1 - now.cover * .3); stars.visible = stars.material.opacity > .01;
      rainbow = now.bow; bow.visible = rainbow > .01; for (const b of bands) b.material.opacity = rainbow * .42;
      fluff.color.setHex(0xffffff).lerp(pale.setHex(0x6d7687), g * .8); fluff.emissive.copy(scene.background); fluff.emissiveIntensity = .3 + flash * .35;
    }
    // once it is known where the picture is taken from
    function place(cam, mid, o) {
      const top = cam.isOrthographicCamera, open = !o.below && !top; sky.visible = open; heap.visible = open && !o.menu;
      scene.fog.color.copy(scene.background);
      const f = o.below || o.menu || top ? 0 : now.fog; scene.fog.near = f || open ? mix(620, 14, Math.min(1, f * 1.05)) : 1e5; scene.fog.far = f || open ? mix(1500, 190, f) : 2e5; if (o.menu) { scene.fog.near = 1e5; scene.fog.far = 2e5; }
      { const up = Math.max(0, cam.position.y - 220); if (open && up) { scene.fog.near += up; scene.fog.far += up * 2; } }   // the ground stays in sight from high above it
      if (open) { sky.position.copy(cam.position); if (heap.visible) drift(o.time, now.cover, cam.position, o.flying, o.dt); } else deep = 0;
      if (open && deep) {   // in a cloud: white all round, and only what is close can be made out
        const night = clamp(Math.abs(o.time % 24 - 12.5) / 1.5 - 4, 0, 1); haze.value.copy(scene.background).lerp(pale.setHex(0xffffff), mix(.62, .1, night) * (1 - now.grey * .5));
        scene.background.lerp(haze.value, deep); scene.fog.color.copy(scene.background); scene.fog.near = mix(scene.fog.near, 2, Math.sqrt(deep)); scene.fog.far = mix(scene.fog.far, 46, Math.sqrt(deep)); sky.visible = deep < .5;
      }
      fall(o.dt, mid, o.below || o.sheltered || o.menu ? 0 : now.wet, o.cold);
    }
    return { apply, place, get now() { return now; }, get sky() { return { disc, moon, stars, bow, heap, rain, snow, bolt }; }, get flash() { return flash; }, get mist() { return deep; } };
  }
  return { make, at, text, forecast, plan, moonOf, KINDS };
})();
