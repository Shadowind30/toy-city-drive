// The clock and the light that follows it. One real second is one game minute, so a day lasts 24 minutes.
const DAYNIGHT = (() => {
  // [hour, sky, sun colour, sun strength, ambient sky colour, ambient strength]
  const KEYS = [
    [0,    0x0b1430, 0x8fa8ff, .45, 0x5a70b0, .75],
    [4.75, 0x131d40, 0x8fa8ff, .4,  0x5a70b0, .75],
    [6,    0xf0a27a, 0xffb070, .45, 0xd8b8c0, 1.1],
    [7.5,  0xbfd9ea, 0xffe6c0, 1.4, 0xf4f4ff, 1.7],
    [10,   0xbfd9ea, 0xfff2d8, 1.7, 0xffffff, 1.9],
    [16,   0xbfd9ea, 0xfff2d8, 1.7, 0xffffff, 1.9],
    [17.75,0xf3c58c, 0xffbc6a, 1.3, 0xffe0c8, 1.5],
    [19,   0xc8607a, 0xff8a55, .4,  0xa890c0, 1.05],
    [20.5, 0x131d40, 0x8fa8ff, .4,  0x5a70b0, .75],
    [24,   0x0b1430, 0x8fa8ff, .45, 0x5a70b0, .75],
  ];
  const DAWN = 6, DUSK = 19;

  function make(scene, sun, hemi, glow) {
    const a = new THREE.Color(), b = new THREE.Color();
    const mix = (target, from, to, t) => target.copy(a.setHex(from)).lerp(b.setHex(to), t);
    const num = (from, to, t) => from + (to - from) * t;

    const lamp = new THREE.SpotLight(0xfff0c0, 0, 55, .55, .6, 0);
    scene.add(lamp, lamp.target);

    // the lighthouse sweeps two soft beams after dark
    const beam = new THREE.Group();
    beam.position.set(MAP.wx(375), 21.3, MAP.wz(300));
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    for (const side of [-1, 1]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(5, 45, 16, 1, true), beamMat);
      cone.rotation.z = side * Math.PI / 2; cone.position.x = side * 22.5; beam.add(cone);
    }
    scene.add(beam);

    // hour is 0..24; car is the one being driven, or null
    function apply(hour, car, dt, gloom = 0) {
      let i = 0;
      while (hour >= KEYS[i + 1][0]) i++;
      const p = KEYS[i], q = KEYS[i + 1], t = (hour - p[0]) / (q[0] - p[0]);
      mix(scene.background, p[1], q[1], t);
      mix(sun.color, p[2], q[2], t); sun.intensity = num(p[3], q[3], t);
      mix(hemi.color, p[4], q[4], t); hemi.intensity = num(p[5], q[5], t);

      // the sun crosses from east to west; after dark the same light is the moon
      if (hour >= DAWN && hour < DUSK) {
        const d = (hour - DAWN) / (DUSK - DAWN) * Math.PI;
        sun.position.set(Math.cos(d) * 130, 35 + Math.sin(d) * 115, 60);
      } else {
        const d = ((hour - DUSK + 24) % 24) / (24 - DUSK + DAWN) * Math.PI;
        sun.position.set(Math.cos(d) * 110, 60 + Math.sin(d) * 85, 50);
      }
      // the light dips while one takes over from the other
      sun.intensity *= Math.min(1, .15 + 2.5 * Math.min(Math.abs(hour - DAWN), Math.abs(hour - DUSK)));

      // 0 by day, 1 at night, fading over dawn and dusk; under heavy clouds the lamps come on too
      const night = Math.max(0, gloom, Math.min(1, hour < 12 ? (6.75 - hour) / 1.25 : (hour - 18) / 1.5));
      for (const m of glow) m.emissive.setHex(m.userData.glow || 0xffc860).multiplyScalar(night);
      beam.visible = night > 0; beamMat.opacity = .16 * night; beam.rotation.y += dt * .9;

      lamp.intensity = car ? 4 * night : 0;
      if (car) {
        const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
        lamp.position.set(car.x + fx * 2.4, car.y + 2.6, car.z + fz * 2.4);
        lamp.target.position.set(car.x + fx * 26, car.y, car.z + fz * 26);
      }
    }
    return { apply };
  }

  return { make, DAWN, DUSK };
})();
