(() => {
  const $ = id => document.getElementById(id);
  const store = {
    get: k => { try { return localStorage.getItem('toycity:' + k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem('toycity:' + k, v); } catch {} },
  };

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true }); }
  catch { document.querySelector('#select > p').textContent = I18N.t('noGl'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfd9ea);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8a70, 1.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d8, 1.7);
  sun.position.set(-70, 140, 60);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 20, far: 340 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -.001;
  scene.add(sun, sun.target);

  // the ground: one painted sheet over the whole city, raised where there are hills
  const B = CITY.bounds, spanX = B.x1 - B.x0, spanY = B.y1 - B.y0;
  const edge = { x0: MAP.wx(B.x0), x1: MAP.wx(B.x1), z0: MAP.wz(B.y0), z1: MAP.wz(B.y1) };
  const midX = (edge.x0 + edge.x1) / 2, midZ = (edge.z0 + edge.z1) / 2, halfW = spanX / 20, halfH = spanY / 20;
  const ground = (x, z) => CITY.height(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2);
  // painted sheets: the city in detail, the plainer countryside at half the resolution
  const limit = Math.min(renderer.capabilities.maxTextureSize, 4096);
  for (const [x0, y0, x1, y1, detail] of [[-900, -900, 2900, 2700, 1.1], [-900, -4650, 5200, -900, .5], [2900, -900, 5200, 2700, .5], [-900, 2700, 5200, 4450, .5], [5200, -3200, 11500, 3200, .6], [-3700, -1800, -900, 2900, .8]]) {
    const w = x1 - x0, h = y1 - y0, scale = Math.min(detail, limit / w, limit / h);
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(w * scale); canvas.height = Math.floor(h * scale);
    const paint = canvas.getContext('2d');
    paint.scale(canvas.width / w, canvas.height / h); paint.translate(-x0, -y0); MAP.paint(paint);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const sheet = new THREE.PlaneGeometry(w / 10, h / 10, Math.round(w / 20), Math.round(h / 20));
    const cx = MAP.wx((x0 + x1) / 2), cz = MAP.wz((y0 + y1) / 2), points = sheet.attributes.position;
    for (let i = 0; i < points.count; i++) points.setZ(i, ground(cx + points.getX(i), cz - points.getY(i)));
    sheet.computeVertexNormals();
    if (x1 > MOUNTAIN.CX) MOUNTAIN.carve(sheet, cx, cz, MAP.wx, MAP.wz);
    const rug = new THREE.Mesh(sheet, new THREE.MeshLambertMaterial({ map: texture }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(cx, 0, cz); rug.receiveShadow = true; rug.userData.ground = true; scene.add(rug);
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshLambertMaterial({ color: 0xa9cbe0 })); // open sea beyond the painted sheets
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.3; scene.add(floor);

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = spanX / 4; maskCanvas.height = spanY / 4;
  const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  mctx.scale(.25, .25); mctx.translate(-B.x0, -B.y0); MAP.mask(mctx);
  const maskData = mctx.getImageData(0, 0, maskCanvas.width, maskCanvas.height).data;
  const sample = (x, z, channel) => {
    const i = Math.floor((x * 10 + MAP.W / 2 - B.x0) / 4), j = Math.floor((z * 10 + MAP.H / 2 - B.y0) / 4);
    return i >= 0 && j >= 0 && i < maskCanvas.width && j < maskCanvas.height && maskData[(j * maskCanvas.width + i) * 4 + channel] > 127;
  };
  const steep = (x, z) => MOUNTAIN.cliff(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2);
  // in the tunnel, at ground level: under the mountain and not on top of it
  const inTunnel = (x, z, y) => y < MOUNTAIN.ROOF && MOUNTAIN.inTunnel(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2);
  const covered = (x, z, y) => y < MOUNTAIN.ROOF && MOUNTAIN.covered(x * 10 + MAP.W / 2, z * 10 + MAP.H / 2);
  const onRoad = (x, z) => sample(x, z, 0), inSea = (x, z) => sample(x, z, 1);

  const { solids, glow, animations } = MAP.build(scene);
  const sky = DAYNIGHT.make(scene, sun, hemi, glow);
  // the game starts at 8 in the morning and remembers the time
  const saved = parseFloat(store.get('time'));
  let hour = saved >= 0 && saved < 24 ? saved : 8, saveIn = 0;

  // how big things are drawn next to the buildings, and how much slower the smaller cars go
  const CAR = .6, MAN = .5, RAIL = .65, PLANE = .75, HELI = .7, LINER = .85, PACE = .75;

  // ---------- elevated roads ----------
  solids.push(...VIADUCT.build(scene, CARS.list.map(c => c.spot)));
  solids.push(...AIRPORTS.build(scene));
  // the height of whatever stands in each 3 unit square
  const CELL = 3, cols = Math.ceil((edge.x1 - edge.x0) / CELL), tops = new Float32Array(cols * Math.ceil((edge.z1 - edge.z0) / CELL));
  {
    scene.updateMatrixWorld(true);
    const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], col = x => Math.floor((x - edge.x0) / CELL), row = z => Math.floor((z - edge.z0) / CELL);
    scene.traverse(m => {
      if (!m.isMesh || m.userData.ground) return;
      const at = m.geometry.attributes.position, index = m.geometry.index, n = index ? index.count : at.count;
      for (let i = 0; i + 2 < n; i += 3) {
        v.forEach((p, k) => p.fromBufferAttribute(at, index ? index.getX(i + k) : i + k).applyMatrix4(m.matrixWorld));
        const [a, b, c] = v, high = Math.max(a.y, b.y, c.y);
        if (high < 1) continue;
        for (let z = row(Math.min(a.z, b.z, c.z)); z <= row(Math.max(a.z, b.z, c.z)); z++)
          for (let x = col(Math.min(a.x, b.x, c.x)); x <= col(Math.max(a.x, b.x, c.x)); x++)
            if (x >= 0 && z >= 0 && x < cols && z * cols + x < tops.length) tops[z * cols + x] = Math.max(tops[z * cols + x], high);
      }
    });
  }
  // the lowest a helicopter can come down around a spot
  const topAt = (x, z) => [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].reduce((h, [dx, dz]) =>
    Math.max(h, ground(x + dx, z + dz), tops[Math.floor((z + dz - edge.z0) / CELL) * cols + Math.floor((x + dx - edge.x0) / CELL)] || 0), 0);

  // what something at height `from` stands on: the highway if it is on it, the ground if not
  const onDeck = (x, z, from) => { const d = VIADUCT.deck(x, z); return d && Math.abs(d.h - from) < 2.5 && Math.abs(d.off) <= d.half + .3 ? d : null; };
  const surface = (x, z, from) => { const d = onDeck(x, z, from); return d ? d.h : inTunnel(x, z, from) ? 0 : ground(x, z); };
  // guard rails up there, and a solid wall beside the low part of a ramp
  function fence(o, width, reach) {
    if (inTunnel(o.x, o.z, o.y)) {
      const off = o.z - MAP.wz(MOUNTAIN.CY), room = MOUNTAIN.HALF / 10 - width;
      if (Math.abs(off) <= room) return false;
      o.z -= off - Math.sign(off) * room;
      return true;
    }
    const d = VIADUCT.deck(o.x, o.z);
    if (!d) return false;
    if (d.h > 1.2 && Math.abs(d.h - o.y) < 2.5 && Math.abs(d.off) < d.half + 1.5) {
      const room = d.half - width;
      if (Math.abs(d.off) <= room) return false;
      o.z -= d.off - Math.sign(d.off) * room;
      return true;
    }
    if (d.h - o.y >= 2.5 && d.h < 6.5 && Math.abs(d.off) < d.half + reach) {
      o.z += Math.sign(d.off || 1) * (d.half + reach) - d.off;
      return true;
    }
    return false;
  }

  // ---------- the train ----------
  // measured in world units (the painted track uses rug pixels, ten to a unit)
  const track = new THREE.CatmullRomCurve3(CITY.rail.map(([x, y]) => new THREE.Vector3(MAP.wx(x), 0, MAP.wz(y))), true, 'centripetal');
  track.arcLengthDivisions = 1000;
  const trackLength = track.getLength();
  const trainAt = (d, out) => {
    return track.getPointAt(((d % trackLength) + trackLength) % trackLength / trackLength, out);
  };
  const wagons = [0xc23b30, 0x3a7ac0, 0xf2b020, 0x4a9a68, 0x9a5ac0].map((color, i) => {
    const g = new THREE.Group(), m = c => new THREE.MeshLambertMaterial({ color: c });
    const part = (geo, c, x, y, z) => { const o = new THREE.Mesh(geo, m(c)); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    part(new THREE.BoxGeometry(4, 1, 7), 0x33333d, 0, 1.3, 0);
    if (i === 0) {
      part(new THREE.CylinderGeometry(1.6, 1.6, 4.4, 14), color, 0, 3.3, 1).rotation.x = Math.PI / 2;
      part(new THREE.BoxGeometry(3.8, 3.8, 2.4), color, 0, 3.7, -2.2);
      part(new THREE.CylinderGeometry(.6, .45, 1.8, 10), 0x22222a, 0, 5.5, 2.2);
    } else part(new THREE.BoxGeometry(3.8, 2.8, 6.4), color, 0, 3.2, 0);
    for (const x of [-1.8, 1.8]) for (const z of [-2.3, 2.3]) part(new THREE.CylinderGeometry(.8, .8, .5, 12), 0x17171b, x, .8, z).rotation.z = Math.PI / 2;
    g.scale.setScalar(RAIL); scene.add(g);
    return g;
  });
  let trainD = 0;
  const train = { x: 0, y: 0, z: 0, yaw: 0, v: 0, waiting: false };
  const trainCircles = [];
  const ahead = new THREE.Vector3(), back = new THREE.Vector3();
  const GAP = 8 * RAIL, TAIL = GAP * (wagons.length - 1);

  const trackHeight = p => VIADUCT.railHeight(p.x * 10 + MAP.W / 2, p.z * 10 + MAP.H / 2);

  // is a car or Rethan on the line, from the distance `from` onwards in direction `dir`?
  function lineBlocked(from, dir, reach) {
    const others = fleet.concat(player === ethan && !pillion ? [ethan] : [], friend.walking ? [friend] : []);
    for (let d = 4; d <= reach; d += 2) {
      trainAt(from + dir * d, ahead);
      const h = trackHeight(ahead);
      if (others.some(o => Math.abs(o.y - h) < 4 && Math.hypot(o.x - ahead.x, o.z - ahead.z) < 3.5)) return true;
    }
    return false;
  }

  // With a friend, one device runs the train and the other follows: whoever is aboard, the first of the two if both
  // are, and the host's when it runs on its own. If that device goes quiet the other carries on by itself.
  let conductor = true;
  function chooseConductor() {
    const me = player === train, they = friend.here && friend.carried === 't';
    if (!NET.on || NET.quiet) conductor = true;
    else if (me !== they) conductor = me;
    else if (!me) conductor = NET.hosting;
  }
  // what the device that runs it says about the train
  function followTrain([d, v, waiting]) {
    // both got on at the same moment: the host drives
    if (conductor && player === train && friend.carried === 't' && !NET.hosting) conductor = false;
    if (conductor) return;
    const gap = ((d - trainD) % trackLength + trackLength * 1.5) % trackLength - trackLength / 2;
    trainD = (trainD + (Math.abs(gap) > 25 ? gap : gap * .25) + trackLength) % trackLength;
    train.v = v; train.waiting = !!waiting;
  }

  function runTrain(dt) {
    chooseConductor();
    if (!conductor) {
      // it keeps the speed it was last told
    } else if (player === train) {
      // ridden: the arrows work the throttle and the brake, and the track does the steering
      if (keys.up) train.v += (train.v < 0 ? 24 : 9) * dt;
      else if (keys.down) train.v -= (train.v > 0 ? 24 : 7) * dt;
      else train.v -= Math.sign(train.v) * Math.min(Math.abs(train.v), 3 * dt);
      train.v = Math.max(-10, Math.min(28, train.v));
    } else {
      // on its own it also waits for Rethan beside it, so that he can climb aboard
      const near = [player === ethan && !pillion && ethan, friend.walking && friend].some(o => o && trainCircles.some(c => Math.abs(c.y - o.y) < 4 && Math.hypot(o.x - c.x, o.z - c.z) < 6));
      train.v = near ? 0 : 13;
    }
    if (conductor) {
      const dir = train.v < 0 ? -1 : 1;
      train.waiting = lineBlocked(dir > 0 ? trainD : trainD - TAIL, dir, 12 + Math.abs(train.v) * .4);
      if (train.waiting) train.v = 0;
    }
    trainD = (trainD + train.v * dt + trackLength) % trackLength;

    trainCircles.length = 0;
    wagons.forEach((w, i) => {
      const d = trainD - i * GAP;
      trainAt(d + 2.5 * RAIL, ahead); trainAt(d - 2.5 * RAIL, back);
      const up = trackHeight(ahead), low = trackHeight(back);
      w.position.addVectors(ahead, back).multiplyScalar(.5);
      w.position.y = (up + low) / 2;
      w.rotation.set(-Math.atan((up - low) / (5 * RAIL)), Math.atan2(ahead.x - back.x, ahead.z - back.z), 0, 'YXZ');
      trainCircles.push({ x: ahead.x, y: up, z: ahead.z, r: 2 * RAIL }, { x: back.x, y: low, z: back.z, r: 2 * RAIL });
    });
    const engine = wagons[0];
    Object.assign(train, { x: engine.position.x, y: engine.position.y, z: engine.position.z, yaw: engine.rotation.y });
  }

  // barriers at the level crossings
  const crossings = CROSSINGS.make(scene, { track, length: trackLength, height: trackHeight, ground, onRoad });
  solids.push(...crossings.posts);
  let bellIn = 0;
  function runCrossings(dt) {
    const who = [...fleet, player === ethan && !pillion && ethan, friend.walking && friend].filter(o => o && o.y < 3);
    crossings.update(dt, trainD, TAIL, train.waiting ? 0 : train.v, who);
    const near = player ? 1 - crossings.ringing(followed().x, followed().z) / 45 : 0;
    if ((bellIn -= dt) <= 0 && near > 0) { bellIn = .42; SFX.bell(near); }
  }

  // all ten cars and the motorbikes sit on their spots; the chosen one is driven, the rest are parked
  const fleet = CARS.list.map(info => {
    const mesh = CARS.make(info);
    mesh.scale.setScalar(CAR);
    scene.add(mesh);
    const [px, py, deg] = info.spot;
    const home = { x: MAP.wx(px), z: MAP.wz(py), yaw: Math.PI - deg * Math.PI / 180 };
    return { info, mesh, home, x: home.x, y: 0, z: home.z, yaw: home.yaw, v: 0, steer: 0 };
  });
  // sit on the ground, leaning with the slope
  const place = c => {
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    c.y = surface(c.x, c.z, c.y);
    const at = (x, z) => surface(x, z, c.y);
    const f = 3 * CAR, s = 2 * CAR;
    const front = at(c.x + fx * f, c.z + fz * f), rear = at(c.x - fx * f, c.z - fz * f);
    const left = at(c.x + fz * s, c.z - fx * s), right = at(c.x - fz * s, c.z + fx * s);
    c.slope = (front - rear) / (2 * f);
    c.mesh.position.set(c.x, Math.max(c.y, (front + rear) / 2), c.z);
    c.mesh.rotation.set(-Math.atan(c.slope), c.yaw, Math.atan((left - right) / (2 * s)) - (c.info.bike ? c.steer * .5 * Math.min(1, Math.abs(c.v) / 14) : 0), 'YXZ');   // a bike leans into its bends
  };
  fleet.forEach(place);

  const ferry = PORTS.make(scene), boat = ferry.boat;

  const cranes = CRANES.make(scene, ferry.ports), rider = cranes.rider;

  // ---------- planes and helicopters ----------
  const planes = [...AIRPORTS.planeHomes(), ...AIRPORTS.heliHomes()].map((home, i) => {
    const heli = i >= 2, mesh = (heli ? AIRPORTS.helicopter : AIRPORTS.plane)([0xd8483c, 0x3a7ac0, 0xf2b020, 0x3f9a70][i]);
    mesh.scale.setScalar(heli ? HELI : PLANE);
    scene.add(mesh);
    mesh.position.set(home.x, 0, home.z); mesh.rotation.set(0, home.yaw, 0, 'YXZ');
    return { plane: true, heli, landed: true, info: { speed: heli ? 30 : 75 }, mesh, home, x: home.x, y: 0, z: home.z, yaw: home.yaw, v: 0, steer: 0 };
  });
  // planes on the ground are in the way of everything else
  const planeCircles = [];
  function markPlanes() {
    planeCircles.length = 0;
    for (const q of planes) if (q.y - ground(q.x, q.z) < 4) planeCircles.push({ x: q.x, y: 0, z: q.z, r: 2.8 * PLANE, of: q });
    if (liner.y < 4) for (const k of [-6, 0, 6]) planeCircles.push({ x: liner.x + Math.sin(liner.yaw) * k, y: 0, z: liner.z + Math.cos(liner.yaw) * k, r: 3 * LINER, of: liner });
    if (friend.walking) planeCircles.push({ x: friend.x, y: friend.y, z: friend.z, r: BODY, of: friend });
  }
  const flying = () => player && player.plane && (player.heli ? !player.landed : player.y > ground(player.x, player.z) + .3);
  function park(q) {
    Object.assign(q, q.home, { y: 0, v: 0, steer: 0, landed: true });
    q.mesh.position.set(q.x, 0, q.z); q.mesh.rotation.set(0, q.yaw, 0);
  }
  let told = false;
  // the scheduled flight between the two airports
  const liner = AIRPORTS.flights();
  liner.mesh.scale.setScalar(LINER);
  scene.add(liner.mesh);
  function runFlights(dt) {
    const near = (x, z) => [player, friend.walking && friend, ...fleet, ...planes].some(o => o && o !== liner && (o.y || 0) < 4 && Math.hypot(o.x - x, o.z - z) < 11);
    // the host sees to it that nothing is in the way, for both
    if (liner.update(dt, NET.on && !NET.hosting && !NET.quiet ? () => false : near) && player && Math.hypot(player.x - liner.x, player.z - liner.z) < 160) hint(I18N.t('departing'));
  }
  // a helicopter either goes up and down, or forwards and backwards, never both at once
  function hover(q, dt) {
    const lift = keys.climb ? 1 : keys.dive ? -1 : 0;
    const sea = inSea(q.x, q.z), floor = sea ? 3 : topAt(q.x, q.z);
    const landed = !sea && q.y <= floor + .3 && lift <= 0;
    const go = lift || landed ? 0 : keys.up ? 28 : keys.down ? -16 : 0;
    if (landed && (keys.up || keys.down) && !told) { told = true; hint(I18N.t('liftFirst')); }
    q.v += Math.sign(go - q.v) * Math.min(Math.abs(go - q.v), 26 * dt);
    if (lift || landed) q.v = 0;
    q.y = Math.max(floor, Math.min(230, q.y + lift * 18 * dt));
    const want = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    q.steer += (want - q.steer) * (1 - Math.exp(-dt * 8));
    if (!landed) q.yaw += q.steer * 1.4 * dt;
    if (q.v) {
      const x = q.x + Math.sin(q.yaw) * q.v * dt, z = q.z + Math.cos(q.yaw) * q.v * dt, need = topAt(x, z);
      // something taller ahead: it rises over it before going on
      if (need > q.y + .5) q.y = Math.min(need, q.y + 30 * dt);
      else { q.x = Math.max(edge.x0 + 3, Math.min(edge.x1 - 3, x)); q.z = Math.max(edge.z0 + 3, Math.min(edge.z1 - 3, z)); }
    }
    // it only counts as landed, so that Rethan can step out, on open ground
    q.landed = !inSea(q.x, q.z) && q.y <= topAt(q.x, q.z) + .3 && q.y - ground(q.x, q.z) < 1.5;
    q.mesh.position.set(q.x, q.y, q.z);
    q.mesh.rotation.set(q.landed ? 0 : q.v * .007, q.yaw, q.landed ? 0 : -q.steer * .18, 'YXZ');
    if (!q.landed || lift) { q.mesh.userData.prop.rotation.y += 22 * dt; q.mesh.userData.tail.rotation.x += 30 * dt; }
  }
  function fly(q, dt) {
    const air = q.y > ground(q.x, q.z) + .3;
    if (keys.up) q.v += 17 * dt;
    else if (keys.down) q.v -= 22 * dt;
    else if (!air) q.v -= Math.sign(q.v) * Math.min(Math.abs(q.v), 7 * dt);
    q.v = Math.max(air ? 30 : -8, Math.min(q.info.speed, q.v));
    const want = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    q.steer += (want - q.steer) * (1 - Math.exp(-dt * 6));
    q.yaw += q.steer * (air ? .95 : 1.4 * Math.max(-1, Math.min(1, q.v / 12))) * dt;
    const wasX = q.x, wasZ = q.z;
    q.x += Math.sin(q.yaw) * q.v * dt;
    q.z += Math.cos(q.yaw) * q.v * dt;
    const lift = keys.climb ? 1 : keys.dive ? -1 : 0, climb = lift > 0 && q.v < 30 ? 0 : lift * 16;
    const base = ground(q.x, q.z);
    // clear of the towers, and of the mountain both underneath and just ahead
    const floor = Math.max(AIRPORTS.floor(q.x, q.z), ...[0, 30, 60].map(d => { const h = ground(q.x + Math.sin(q.yaw) * d, q.z + Math.cos(q.yaw) * d); return h > 8 ? h + 22 : 0; }));
    let y = air ? q.y + climb * dt : base + Math.max(0, climb) * dt * 2;
    // away from an airport a plane in the air is eased up until it clears everything
    if (air || climb > 0) {
      if (y < floor) {
        y = Math.min(floor, y + 40 * dt);
        if (lift < 0 && !told) { told = true; hint(I18N.t('findRunway')); }
      }
    }
    q.y = Math.max(base, Math.min(230, y));
    if (q.y > base + .3) {
      q.x = Math.max(edge.x0 + 3, Math.min(edge.x1 - 3, q.x));
      q.z = Math.max(edge.z0 + 3, Math.min(edge.z1 - 3, q.z));
    } else {
      q.y = base;
      const hit = collide(q);
      if (hit && !q.touching && Math.abs(q.v) > 6) SFX.bump(Math.min(1, Math.abs(q.v) / 40));
      q.touching = hit;
      if (hit) q.v *= Math.exp(-dt * 8);
      if (inSea(q.x + Math.sin(q.yaw) * 4, q.z + Math.cos(q.yaw) * 4)) { q.x = wasX; q.z = wasZ; q.v = 0; }
    }
    const up = q.y > base + .3;
    q.mesh.position.set(q.x, q.y, q.z);
    q.mesh.rotation.set(up ? -climb * .018 : 0, q.yaw, up ? -q.steer * .5 : 0, 'YXZ');
    q.mesh.userData.prop.rotation.z += (8 + Math.abs(q.v)) * dt;
  }

  // ---------- the cable car ----------
  const cableClear = (x, z) => !inSea(x, z) && !RIVER.near(x * 10 + 980, z * 10 + 946.5, 30) && !solids.some(o => Math.hypot(o.x - x, o.z - z) < 1.5 + (o.r || Math.max(o.hx, o.hz)))
    && !CITY.rail.some(([px, py]) => Math.hypot(px - x * 10 - 980, py - z * 10 - 946.5) < 120) && !onRoad(x, z) && !onRoad(x + 3.6, z) && !onRoad(x - 3.6, z) && !onRoad(x, z + 3.6) && !onRoad(x, z - 3.6);
  const cable = WEST.cable(scene, cableClear);
  solids.push(...cable.solids);

  // ---------- cameras ----------
  const chase = new THREE.PerspectiveCamera(62, 1, .5, 900);
  const bird = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600);
  bird.up.set(0, 0, -1);
  let view = store.get('view') === 'bird' ? 'bird' : 'chase';
  // zoom steps: bird view scale, and how much ground the minimap shows (rug pixels)
  const zooms = [.45, .7, 1, 1.5, 2.3], spans = [500, 850, 1400, 2500, 4600];
  let zoomBird = 2, zoomMini = 2;
  const eye = new THREE.Vector3(), look = new THREE.Vector3();
  let snap = true;

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    chase.aspect = innerWidth / innerHeight;
    chase.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // dragging the picture looks around: it swings the 3D camera, or slides the bird view
  let swing = 0, tilt = 0, panX = 0, panZ = 0, drag = null, dragged = false;
  const view3d = $('view');
  view3d.addEventListener('pointerdown', e => {
    if (drag || !player) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, fromX: e.clientX, fromY: e.clientY };
    dragged = false;
    try { view3d.setPointerCapture(e.pointerId); } catch {}
  });
  view3d.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    // a small wobble is still a tap
    if (!dragged && Math.hypot(e.clientX - drag.fromX, e.clientY - drag.fromY) <= 10) return;
    dragged = true;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    if (view === 'chase') {
      swing -= dx * .007;
      tilt = Math.max(-.45, Math.min(1, tilt + dy * .004));
    } else {
      const perPixel = (bird.right - bird.left) / innerWidth;
      panX -= dx * perPixel; panZ -= dy * perPixel;
    }
  });
  for (const type of ['pointerup', 'pointercancel']) view3d.addEventListener(type, e => { if (drag && e.pointerId === drag.id) drag = null; });
  // once you move on, the camera drifts back to its usual place
  function recentre(dt) {
    if (drag || !(keys.up || keys.down || keys.climb || keys.dive)) return;
    const k = Math.exp(-dt * 2.5);
    swing = Math.atan2(Math.sin(swing), Math.cos(swing)) * k; tilt *= k; panX *= k; panZ *= k;
  }

  // the camera sits closer to Rethan than to a car
  function aim(who, dt) {
    const car = who, walking = who === ethan, riding = who === train, sailing = who === boat || who === cable.rider, lifted = who === rider, winged = !!who.plane;
    if (snap) swing = tilt = panX = panZ = 0;
    if (view === 'chase') {
      const fx = Math.sin(car.yaw + swing), fz = Math.cos(car.yaw + swing);
      // under a bridge the camera ducks, so that the deck does not hide what it follows
      // ...and under a cable car station, so that its roof does not hide it either
      const under = !sailing && !lifted && (cable.spots.some(q => Math.hypot(q.x - car.x, q.z - car.z) < 16) || [0, .35, .7, 1].some(f => {
        const x = car.x - fx * 20 * f, z = car.z - fz * 20 * f, d = VIADUCT.deck(x, z);
        return (d && d.h - car.y > 4 && Math.abs(d.off) < d.half + 2) || VIADUCT.over(x, z) - car.y > 4;
      }));
      const inside = !winged && [-10, 0, 14, 26].some(d => covered(car.x + fx * d, car.z + fz * d, car.y));
      const back = winged ? (who.heli ? 14 : 18) : inside ? 11 : walking ? 5.5 : under ? 9 : riding ? 16 : sailing ? 28 : lifted ? 24 : 11.5, ahead = walking ? 2.5 : 6;
      // dragging up and down raises or lowers the camera on an arc round what it follows
      const height = winged ? 6.5 : inside ? 5 : under ? 4.5 : walking ? 4.2 : riding ? 13 : sailing || lifted ? 17 : 8;
      const far = Math.hypot(back, height), angle = Math.max(.08, Math.min(1.4, Math.atan2(height, back) + tilt));
      const ex = car.x - fx * far * Math.cos(angle);
      let ez = car.z - fz * far * Math.cos(angle);
      const deep = inside && MOUNTAIN.inTunnel(ex * 10 + MAP.W / 2, car.z * 10 + MAP.H / 2);
      if (deep) ez = Math.max(MAP.wz(MOUNTAIN.CY) - 3.5, Math.min(MAP.wz(MOUNTAIN.CY) + 3.5, ez));
      const want = new THREE.Vector3(ex, deep ? Math.min(MOUNTAIN.ROOF - 1.2, car.y + far * Math.sin(angle)) : Math.max(car.y + far * Math.sin(angle), ground(ex, ez) + (tilt < 0 ? 1.5 : 3)), ez);
      const at = new THREE.Vector3(car.x + fx * ahead, car.y + (walking ? 1.3 : .8), car.z + fz * ahead);
      const k = snap ? 1 : 1 - Math.exp(-dt * (drag ? 16 : 6));
      eye.lerp(want, k); look.lerp(at, k); snap = false;
      chase.position.copy(eye); chase.lookAt(look);
      return chase;
    }
    const a = innerWidth / innerHeight;
    let x = car.x, z = car.z;
    const short = (walking ? 28 : winged ? 120 : 55) * zooms[zoomBird];
    const w = a < 1 ? short : short * a, h = w / a;
    // stop at the edge of the island
    const clamp = (v, lim) => lim <= 0 ? 0 : Math.max(-lim, Math.min(lim, v));
    const inX = v => midX + clamp(v - midX, halfW - w / 2 + 8), inZ = v => midZ + clamp(v - midZ, halfH - h / 2 + 18);
    const baseX = inX(x), baseZ = inZ(z);
    x = inX(baseX + panX); z = inZ(baseZ + panZ);
    panX = x - baseX; panZ = z - baseZ;
    Object.assign(bird, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 });
    bird.updateProjectionMatrix();
    bird.position.set(x, 300, z); bird.lookAt(x, 0, z);
    snap = false;
    return bird;
  }

  // ---------- driving ----------
  const keys = { up: false, down: false, left: false, right: false, climb: false, dive: false };
  const clearKeys = () => {
    for (const k in keys) keys[k] = false;
    held.clear();
    document.querySelectorAll('[data-k]').forEach(b => b.classList.remove('on'));
  };
  const held = new Set();
  const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'climb', ShiftLeft: 'dive', ShiftRight: 'dive' };
  addEventListener('keydown', e => {
    if (!player) return;
    // with the map open the keys belong to it
    if (chart.open) { if (e.code === 'Escape' || e.code === 'KeyM') closeChart(); return; }
    if (e.code === 'KeyM' && !e.repeat) openChart();
    else if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
    else if (e.code === 'KeyC' && !e.repeat) toggleView();
    else if (e.code === 'KeyR') reset();
    else if (e.code === 'KeyE' && !e.repeat) useDoor();
    else if (e.code === 'KeyF' && !e.repeat) setSail();
    else if ((e.code === 'KeyT' || e.code === 'KeyY') && !e.repeat) rideCable(e.code === 'KeyT' ? 1 : -1);
    else if (e.code === 'KeyG' && !e.repeat) takeLift();
    else if (e.code === 'KeyH' && !e.repeat) $('horn').click();
  });
  addEventListener('keyup', e => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
  addEventListener('blur', () => clearKeys());
  addEventListener('contextmenu', e => e.preventDefault());
  for (const b of document.querySelectorAll('[data-k]')) {
    const set = on => { keys[b.dataset.k] = on; b.classList.toggle('on', on); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); set(true); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => set(false));
  }

  // the car is treated as two circles, front and back
  const inward = (s, o) => (o.x - s.x) * s.out[0] + (o.z - s.z) * s.out[1] < 0;   // a barrier stops nobody who is on their way out
  const wide = c => c.info.bike ? 1.2 * CAR : RAD;   // half as wide as it is, for a car or a bike
  const RAD = 2.3 * CAR, ENDS = [2.4 * CAR, -2.4 * CAR];
  function collide(car) {
    let hit = fence(car, 2.4 * CAR, 2.4 * CAR);
    car.rubbing = false;
    for (const end of ENDS) {
      const cx = car.x + Math.sin(car.yaw) * end, cz = car.z + Math.cos(car.yaw) * end;
      const push = (px, pz, min) => {
        const dx = cx - px, dz = cz - pz, d = Math.hypot(dx, dz);
        if (d >= min || d === 0) return;
        car.x += dx / d * (min - d); car.z += dz / d * (min - d); hit = true;
      };
      const aloft = (car.y > 4 && onDeck(car.x, car.z, car.y)) || covered(car.x, car.z, car.y);
      for (const s of solids.concat(trainCircles, planeCircles, crossings.circles)) {
        if (s.of === car || (s.out && inward(s, car))) continue;
        if (s.y === undefined ? aloft : Math.abs(s.y - car.y) > 4) continue;
        if (s.r !== undefined) push(s.x, s.z, s.r + wide(car));
        else push(Math.max(s.x - s.hx, Math.min(cx, s.x + s.hx)), Math.max(s.z - s.hz, Math.min(cz, s.z + s.hz)), wide(car));
      }
      for (const o of fleet) if (o !== car && Math.abs(o.y - car.y) < 4)
        for (const oe of ENDS) {
          const was = hit;
          push(o.x + Math.sin(o.yaw) * oe, o.z + Math.cos(o.yaw) * oe, wide(car) + wide(o) - .2 * CAR);
          // rubbing against a friend who is on the move is no crash
          if (hit && !was && (o === friend.ride || o.rival) && Math.abs(o.v) > 4 && car.v > 0) { hit = false; car.rubbing = true; }
        }
    }
    car.x = Math.max(edge.x0 + 3, Math.min(edge.x1 - 3, car.x));
    car.z = Math.max(edge.z0 + 3, Math.min(edge.z1 - 3, car.z));
    return hit;
  }

  // oil and rocks, out on the course while a race is on
  const hazards = HAZARDS.make(scene, ground, n => NET.send({ t: 'race', s: 'rock', id: duel.id, n }));
  const endsOf = car => ENDS.map(e => [car.x + Math.sin(car.yaw) * e, car.z + Math.cos(car.yaw) * e]);
  function drive(car, dt) {
    if (hazards.held) { car.v = 0; place(car); return; }   // stuck behind a rock until that gives way
    const i = car.info, max = i.speed * PACE * (onRoad(car.x, car.z) || inTunnel(car.x, car.z, car.y) || onDeck(car.x, car.z, car.y) ? 1 : i.rough || .5);
    const before = car.v;
    if (keys.up) car.v += i.accel * PACE * (car.v < 0 ? 2.5 : 1) * dt;
    else if (keys.down) car.v -= i.accel * PACE * (car.v > 0 ? 2.5 : .7) * dt;
    else car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), 14 * dt);
    if (car.v > max) car.v = Math.max(max, car.v - 50 * dt);
    car.v = Math.max(car.v, -max * .4);
    if (keys.up || keys.down || Math.abs(car.v) > .5) car.v -= (car.slope || 0) * 12 * dt;
    // on oil neither the engine nor the brakes do much
    if (car.slick > 0) { car.slick -= dt; car.v = before + (car.v - before) * .15; }
    const want = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    car.steer += (want - car.steer) * (1 - Math.exp(-dt * 12));
    car.yaw += car.steer * i.turn * Math.max(-1, Math.min(1, car.v / 11)) * (1 - .3 * Math.abs(car.v) / i.speed) * dt;
    // the way the car really goes: where it points, except that on oil it slides on the way it was going
    if (car.slick > 0) {
      car.yaw += (car.steer * .9 + Math.sin(car.slick * 8) * 1.7) * Math.min(1, Math.abs(car.v) / 15) * dt;
      car.skew = Math.max(-1.2, Math.min(1.2, (car.skew || 0) + Math.atan2(Math.sin(car.yaw - car.pointed), Math.cos(car.yaw - car.pointed)))) * Math.exp(-dt * .6);
    } else if (car.skew) { car.skew *= Math.exp(-dt * 7); if (Math.abs(car.skew) < .005) car.skew = 0; }
    car.pointed = car.yaw;
    const course = car.yaw - (car.skew || 0);
    const wasX = car.x, wasZ = car.z;
    car.x += Math.sin(course) * car.v * dt;
    car.z += Math.cos(course) * car.v * dt;
    const met = hazards.touch(endsOf(car), wide(car));
    if (met === 'rock') { SFX.bump(Math.min(1, Math.abs(car.v) / 25)); Object.assign(car, { x: wasX, z: wasZ, v: 0, slick: 0, skew: 0 }); }
    else if (met === 'oil' && Math.abs(car.v) > 5) { if (!(car.slick > 0)) SFX.skid(); car.slick = 1.1; }
    const hit = collide(car);
    if (hit && !car.touching && Math.abs(car.v) > 6) SFX.bump(Math.min(1, Math.abs(car.v) / 40));
    car.touching = hit;
    if (hit) car.v *= Math.exp(-dt * 8); else if (car.rubbing) car.v *= Math.exp(-dt * .5);
    // the barriers of the race course: scraping along them costs speed, running straight into them more
    const rail = !inTunnel(car.x, car.z, car.y) && MOUNTAIN.barrier(car.x * 10 + MAP.W / 2, car.z * 10 + MAP.H / 2, i.bike ? 13 : 22);
    if (rail) {
      const ox = MAP.wx(rail[0]) - car.x, oz = MAP.wz(rail[1]) - car.z, d = Math.hypot(ox, oz) || 1;
      const into = Math.abs(Math.sin(course) * ox + Math.cos(course) * oz) / d;
      if (!car.scraping && into * Math.abs(car.v) > 5) SFX.bump(Math.min(1, into * Math.abs(car.v) / 25));
      car.x += ox; car.z += oz; car.v *= Math.exp(-dt * (1 + into * 9));
    }
    car.scraping = !!rail;
    // no driving on the wild mountainside
    const fwd = car.v < 0 ? -2 : 2;
    const nx = car.x + Math.sin(course) * fwd, nz = car.z + Math.cos(course) * fwd;
    if (!inTunnel(nx, nz, car.y) && steep(nx, nz)) { car.x = wasX; car.z = wasZ; car.v = 0; }
    // the nose may not go into the sea
    const nose = car.v < 0 ? -4 * CAR : 4 * CAR;
    if (inSea(car.x + Math.sin(car.yaw) * nose, car.z + Math.cos(car.yaw) * nose)) { car.x = wasX; car.z = wasZ; car.v = 0; }
    place(car);
    const u = car.mesh.userData;
    for (const w of u.wheels) w.rotation.x += car.v * dt / (1.05 * CAR);
    for (const p of u.front) p.rotation.y = car.steer * .45;
  }

  // ---------- laps of the race course ----------
  const race = { along: null, gone: 0, time: 0, timing: false, off: 0, last: 0, best: +store.get('lap') || 0 };
  const clockText = s => Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60).toFixed(1);
  function timeLap(car, dt) {
    const along = inTunnel(car.x, car.z, car.y) ? null : MOUNTAIN.lap(car.x * 10 + MAP.W / 2, car.z * 10 + MAP.H / 2);
    // leaving the course for more than a moment gives the lap up
    if (along === null) { if ((race.off += dt) > 2) stopLap(); }
    else {
      race.off = 0;
      const step = race.along === null ? 0 : ((along - race.along) % 1 + 1.5) % 1 - .5;
      // a jump, as from a reset, is no driving
      if (Math.abs(step) > .03) stopLap();
      else if (step > 0 && along < race.along) {
        // over the line, the right way round
        if (race.timing && race.gone + step > .97) {
          race.last = race.time;
          const best = !race.best || race.time < race.best;
          if (best) { race.best = race.time; store.set('lap', race.time.toFixed(3)); }
          hint(I18N.t(best ? 'lapBest' : 'lapDone', { time: clockText(race.time) }));
        }
        Object.assign(race, { timing: true, gone: 0, time: 0 }); SFX.chime();
      } else race.gone += step;
      race.along = along;
    }
    if (race.timing) race.time += dt;
    showLap(along !== null || race.timing);
  }
  function stopLap() { Object.assign(race, { along: null, timing: false, gone: 0, time: 0 }); }
  function showLap(on) {
    if (racing()) return;   // the race has the clock
    $('lap').hidden = !on;
    if (!on) return;
    const text = '🏁 ' + (race.timing ? clockText(race.time) : I18N.t('lapReady')) + (race.best ? '\n' + I18N.t('lapRecord', { time: clockText(race.best) }) : '');
    if ($('lap').textContent !== text) $('lap').textContent = text;
  }

  // ---------- racing a friend ----------
  // Both park at the meeting point, either one starts, and the host counts down for the two of them. The computer's
  // cars can join in, or be the only opponents of someone playing alone.
  // Each device follows its own car round and tells the other its time; the shorter one wins.
  const COUNTDOWN = 4;
  const duel = { phase: 'idle', id: 0, laps: 1, go: 0, total: 0, along: 0, at: 0, mine: 0, theirs: 0, gone: false, name: '', shown: true, called: 0, said: '', versus: false, tidy: false };
  // the host has the say in what both share; so does whoever races without a friend
  const leads = () => !duel.versus || duel.gone || NET.hosting;
  const cpu = RIVALS.make({ hazards, place, CAR, struck: n => { if (duel.versus) NET.send({ t: 'race', s: 'rock', id: duel.id, n }); } });
  let rivals = store.get('rivals') === null ? 2 : Math.max(0, Math.min(3, +store.get('rivals') || 0)), level = [0, 1, 2].includes(+store.get('level')) && store.get('level') !== null ? +store.get('level') : 1, cpuIn = 0;
  const racing = () => duel.phase === 'count' || duel.phase === 'run';
  const atMeet = o => !!o && Math.hypot(o.x - MAP.wx(MOUNTAIN.meet.x), o.z - MAP.wz(MOUNTAIN.meet.y)) < MOUNTAIN.meet.r / 10;
  const bothReady = () => NET.on && !NET.quiet && !racing() && fleet.includes(player) && atMeet(player) && fleet.includes(friend.ride) && atMeet(friend.ride);
  const friendName = () => ETHAN.people[friend.who] ? ETHAN.people[friend.who].name : '…';

  const alone = () => !NET.on && !racing() && fleet.includes(player) && atMeet(player);
  function startDuel(id, laps, left, cars = [], lv = 1) {
    cpu.clear();
    Object.assign(duel, { phase: 'count', id, laps, go: performance.now() + left * 1000, total: 0, at: -1, mine: 0, theirs: 0, gone: false, ours: false, name: friendName(), shown: false, said: '', repeat: 0, versus: NET.on, tidy: false });
    $('result').hidden = true; closeChart(); clearKeys(); stopLap();
    // nothing left standing on the track
    for (const q of fleet) if (q !== player && q !== friend.ride && MOUNTAIN.lap(q.x * 10 + MAP.W / 2, q.z * 10 + MAP.H / 2) !== null) putAt(q, [q.home.x, 0, q.home.z, q.home.yaw]);
    // the number of the race decides what lies on the course
    hazards.lay(id);
    // side by side behind the line, the host on the left
    toTrack(-.0035, leads() ? 30 : -30);
    // the computer's cars behind them, or one alongside someone alone
    const grid = [[-.0085, 0], [-.0085, 55], [-.0085, -55]];
    if (!duel.versus) grid.unshift([-.0035, -30]);
    cpu.start(cars.map(n => fleet[n]).filter(q => q && q !== player && q !== friend.ride), lv, grid);
    duel.cars = cars; duel.level = lv;
    duel.along = MOUNTAIN.lap(player.x * 10 + MAP.W / 2, player.z * 10 + MAP.H / 2);
    duel.total = duel.along - 1;
  }
  function toTrack(along, off = 0) {
    const p = MOUNTAIN.spot(along, off);
    Object.assign(player, { x: MAP.wx(p.x), z: MAP.wz(p.y), y: p.h, yaw: p.yaw, v: 0, steer: 0, slick: 0, skew: 0 });
    place(player); snap = true;
  }
  function askDuel(laps, count = rivals, lv = level) {
    const solo = alone();
    if (!solo && !bothReady()) return;
    if (!solo && !NET.hosting) return NET.send({ t: 'race', s: 'ask', laps, cpu: count, level: lv });
    // any cars that nobody is using, but no bikes, which would have no rider
    const free = fleet.filter(q => !q.info.bike && q !== player && q !== friend.ride).map(q => fleet.indexOf(q)).sort(() => Math.random() - .5);
    startDuel(1 + Math.floor(Math.random() * 1e9), laps, COUNTDOWN, free.slice(0, solo ? Math.max(1, count) : count), lv);
  }
  // nobody is racing any more
  function tidyUp() { cpu.clear(); hazards.clear(); duel.tidy = false; }
  // this player has seen enough; the computer's cars go on for as long as the friend is still racing them
  function leaveResult() {
    if (duel.phase !== 'done') return;
    duel.phase = 'idle';
    if (duel.versus && NET.hosting && !duel.theirs && !duel.gone && cpu.list.length) duel.tidy = true; else tidyUp();
  }
  // gives the race up; the other one is told
  function quitDuel() {
    if (!racing()) return;
    duel.phase = 'idle'; tidyUp();
    if (duel.versus) NET.send({ t: 'race', s: 'quit', id: duel.id });
    showDuel();
  }
  function hearDuel(m) {
    const laps = m.laps === 3 ? 3 : 1;
    if (m.s === 'ask') { if (NET.hosting) askDuel(laps, [0, 1, 2, 3].includes(m.cpu) ? m.cpu : 0, [0, 1, 2].includes(m.level) ? m.level : 1); return; }
    if (!Number.isInteger(m.id)) return;
    if (m.s === 'go' && !NET.hosting && Number.isFinite(m.left) && m.left <= COUNTDOWN) {
      // the host repeats it: the word that took the least time on its way is the truest
      if (m.id === duel.id) { if (duel.phase === 'count') duel.go = Math.min(duel.go, performance.now() + m.left * 1000); }
      else if (fleet.includes(player) && !racing()) startDuel(m.id, laps, m.left, Array.isArray(m.cars) ? [...new Set(m.cars)].filter(n => Number.isInteger(n) && fleet[n]).slice(0, 3) : [], m.level);
      else { duel.id = m.id; NET.send({ t: 'race', s: 'quit', id: m.id }); }
      return;
    }
    if (m.id !== duel.id) return;
    if (m.s === 'rock') return hazards.hit(m.n);
    if (m.s === 'cpu') { if (!leads()) cpu.hear(m.all); return; }
    if (m.s === 'yours') { duel.ours = true; return; }   // the host has gone; the computer's cars are run here now
    if (m.s === 'end' && Number.isFinite(m.time) && m.time > 0 && !duel.theirs) {
      duel.theirs = m.time;
      if (duel.phase === 'run') hint(I18N.t('theyDone', { name: duel.name }));
    }
    if (m.s === 'quit') friendQuit();
    if (duel.phase === 'done') showResult();
  }
  function friendQuit() {
    if (duel.theirs) return;
    duel.gone = true;
    if (duel.phase === 'idle') return;
    // alone on the track: the race is won, unless the computer is still in it
    if (racing() && !cpu.list.length) { duel.phase = 'done'; duel.endedAt = 0; }
  }
  function showResult() {
    if (!duel.shown) return;
    const time = v => v ? clockText(v) : '';
    // who, their time, what to say without one, and who comes first should two be equal
    const lines = [[I18N.t('you'), duel.mine, '', leads() ? 0 : 1]];
    if (duel.versus) lines.push([duel.name, duel.theirs, I18N.t(duel.gone ? 'leftRace' : 'stillRacing'), leads() ? 1 : 0]);
    for (const c of cpu.list) lines.push(['🤖 ' + c.car.info.name, c.time, I18N.t('stillRacing'), 2]);
    lines.sort((a, b) => (a[1] || 1e9) - (b[1] || 1e9) || a[3] - b[3]);
    const won = lines[0][0] === I18N.t('you') || !lines[0][1];
    if (won) lines.sort((a, b) => (b[0] === I18N.t('you')) - (a[0] === I18N.t('you')));
    write('resultTitle', I18N.t(won ? 'youWin' : 'theyWin', { name: lines[0][0] }));
    write('resultTimes', lines.map(([who, t, or], n) => `${['🥇', '🥈', '🥉'][n] || n + 1 + '.'} ${who}  ${t ? time(t) : or}`).join('\n'));
    return won;
  }
  function runRivals(dt, now) {
    if (friend.ride && friend.ride.rival) cpu.drop(friend.ride);
    if (player && player.rival) cpu.drop(player);
    if (!cpu.list.length || duel.phase === 'count') return;
    if (leads() || duel.ours) {
      // the players as the computer's drivers see them
      const people = [player, friend.ride].filter(q => q && fleet.includes(q)).map(q => { const l = MOUNTAIN.lane(q.x * 10 + MAP.W / 2, q.z * 10 + MAP.H / 2); return l && { ...l, v: q.v }; }).filter(Boolean);
      const totals = [duel.phase === 'run' && duel.total, duel.versus && !duel.gone && !duel.theirs && duel.at > -.5 && duel.at].filter(v => v !== false);
      cpu.step(dt, people, totals.length ? Math.max(...totals) : null);
      for (const c of cpu.list) if (!c.time && c.total >= duel.laps) { c.time = (now - duel.go) / 1000; c.ended = now; if (duel.phase === 'run') hint(I18N.t('theyDone', { name: c.car.info.name })); }
      if (duel.versus && !duel.gone && now > cpuIn) { cpuIn = now + 90; NET.send({ t: 'race', s: 'cpu', id: duel.id, all: cpu.tell() }); }
    } else cpu.follow(dt);
    if (duel.phase === 'done') showResult();
    if (duel.tidy && (duel.theirs || duel.gone)) tidyUp();
  }
  function runDuel(dt) {
    const now = performance.now();
    if (racing() && !fleet.includes(player)) quitDuel();
    if (duel.phase === 'count') {
      const left = (duel.go - now) / 1000;
      if (duel.versus && NET.hosting && now > duel.repeat) { duel.repeat = now + 200; NET.send({ t: 'race', s: 'go', id: duel.id, laps: duel.laps, cars: duel.cars, level: duel.level, left: +left.toFixed(4) }); }
      if (left <= 0) duel.phase = 'run';
    }
    if (duel.phase === 'run') {
      const along = inTunnel(player.x, player.z, player.y) ? null : MOUNTAIN.lap(player.x * 10 + MAP.W / 2, player.z * 10 + MAP.H / 2);
      if (along !== null) {
        let step = ((along - duel.along) % 1 + 1.5) % 1 - .5;
        // rejoining further on, by way of the ring road, counts as being that much further back
        if (step > .04) step -= 1;
        duel.total += step; duel.along = along;
      }
      if (duel.total >= duel.laps) {
        duel.mine = (now - duel.go) / 1000; duel.phase = 'done'; duel.endedAt = now;
        if (duel.versus) NET.send({ t: 'race', s: 'end', id: duel.id, time: duel.mine });
      }
    }
    runRivals(dt, now);
    // a moment's wait, in case the other one's time is still on its way
    if (duel.phase === 'done' && !duel.shown && (!duel.versus || duel.theirs || duel.gone || now - duel.endedAt > 700)) {
      duel.shown = true; $('result').hidden = false;
      if (showResult()) SFX.fanfare(); else SFX.chime();
    }
    showDuel();
  }
  const write = (id, text) => { if ($(id).textContent !== text) $(id).textContent = text; };
  function showDuel() {
    const now = performance.now(), left = (duel.go - now) / 1000;
    // the countdown in the middle of the screen
    const word = duel.phase === 'count' ? (left > 3 ? I18N.t('duelSet') : String(Math.max(1, Math.ceil(left)))) : duel.phase === 'run' && left > -1 ? I18N.t('duelGo') : '';
    if (word !== duel.said) {
      duel.said = word;
      if (word && left <= 3) SFX.beep(duel.phase === 'run');
      $('count').className = duel.phase === 'run' ? 'go' : left > 3 ? 'word' : '';
    }
    $('count').hidden = !word; write('count', word);
    $('duelQuit').hidden = !racing();
    if (racing()) {
      const friendly = duel.versus && (duel.theirs || (!duel.gone && (duel.at > duel.total || (duel.at === duel.total && !NET.hosting)))) ? 1 : 0;
      const nth = 1 + friendly + cpu.list.filter(c => c.time || c.total > duel.total).length;
      $('lap').hidden = false;
      write('lap', I18N.t('duelHud', { place: duel.phase === 'count' ? '🏁' : I18N.t(['first', 'second', 'place3', 'place4', 'place5'][nth - 1]), lap: Math.max(1, Math.min(duel.laps, Math.floor(duel.total) + 1)), laps: duel.laps }) + '\n' + clockText(Math.max(0, -left)));
    }
    // who is here, at the meeting point
    const here = !!player && !racing() && $('result').hidden && !pillion && atMeet(player) && (player === ethan || fleet.includes(player));
    $('duel').hidden = !here;
    if (here) {
      const ready = bothReady() || alone(), name = friendName();
      write('duelSays', I18N.t('duelPlace') + '\n' + (player === ethan ? I18N.t('duelOnFoot') : !NET.on ? I18N.t('duelAlone') : I18N.t(ready ? 'duelReady' : 'duelWait', { name })));
      $('duelStart').hidden = $('duelRivals').hidden = !ready;
      write('rivalCount', I18N.t('rivals', { n: NET.on ? rivals : Math.max(1, rivals) })); write('rivalLevel', I18N.t('level' + level));
      $('rivalLevel').disabled = NET.on && !rivals;
    }
    // a word to the one who is elsewhere
    const called = NET.on && !racing() && fleet.includes(friend.ride) && atMeet(friend.ride);
    if (called && !duel.called && player && !atMeet(player)) hint(I18N.t('theyCalled', { name: friendName() }));
    duel.called = called;
  }
  $('race1').textContent = I18N.t('duelLap1'); $('race3').textContent = I18N.t('duelLaps', { n: 3 });
  $('rivalCount').onclick = () => { rivals = ((NET.on ? rivals : Math.max(1, rivals)) + 1) % 4 || (NET.on ? 0 : 1); store.set('rivals', rivals); showDuel(); };
  $('rivalLevel').onclick = () => { level = (level + 1) % 3; store.set('level', level); showDuel(); };
  $('race1').onclick = () => askDuel(1);
  $('race3').onclick = () => askDuel(3);
  $('duelQuit').onclick = quitDuel;
  $('resultOk').onclick = () => { $('result').hidden = true; leaveResult(); };

  // ---------- on foot ----------
  // ---------- riding along ----------
  // The first one in a car or on a bike drives; a friend who gets on after that is a passenger, until the driver
  // leaves and the wheel is theirs.
  let pillion = null;
  function board(q) {
    pillion = q; player = ethan; ethan.mesh.visible = false; follow();
    clearKeys(); $('reset').hidden = true; $('flight').hidden = true; snap = true;
    hint(I18N.t('passengerCar', { name: friendName() }));
  }
  function follow() { Object.assign(ethan, { x: pillion.x, y: pillion.y, z: pillion.z, yaw: pillion.yaw }); }
  function ridePillion() {
    if (friend.ride === pillion) return follow();
    player = pillion; pillion = null; player.v = 0; player.steer = 0;
    place(player); store.set('car', fleet.indexOf(player));
    $('reset').hidden = false; hint(I18N.t('yourTurn'));
  }
  // on a bike people can be seen
  const turnBy = new THREE.Vector3();
  function mount(m, q, behind) {
    const at = q.mesh.userData.seats[behind ? 'pillion' : 'rider'];
    m.position.copy(q.mesh.position).add(turnBy.set(...at).multiplyScalar(CAR).applyQuaternion(q.mesh.quaternion));
    // short legs: up on the saddle all the same
    if (m.userData.hip) m.position.addScaledVector(turnBy.set(0, 1, 0).applyQuaternion(q.mesh.quaternion), 1.85 * MAN - m.userData.hip * m.scale.y);
    m.quaternion.copy(q.mesh.quaternion); ETHAN.sit(m, behind); m.visible = true;
  }
  function seatPeople() {
    const on = q => q && q.info.bike;
    const mine = pillion || (fleet.includes(player) ? player : null);
    if (on(mine)) mount(ethan.mesh, mine, !!pillion);
    else if (mine || !player) ethan.mesh.visible = false;
    if (!friend.here) return;
    const theirs = friend.carried === 'p' ? player : friend.ride;
    if (theirs && fleet.includes(theirs) && on(theirs)) mount(friendBody(), theirs, friend.carried === 'p');
  }

  // whoever walks: Rethan, Rustin, Yaya, Gerliviry or Ciela, as picked on the first screen. `ethan` stands for any of them.
  const walkers = [false, true].map(spare => ETHAN.people.map(who => ETHAN.make(who, spare)));   // in their own clothes, and in the spare ones
  let picked = 0;
  const ethan = { mesh: walkers[0][0], x: 0, y: 0, z: 0, yaw: 0, stride: 0, swing: 0 };
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.1, 28), new THREE.MeshBasicMaterial({ color: 0xffcf33, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .15;
  for (const set of walkers) set.forEach((m, n) => { m.visible = false; m.scale.setScalar(MAN * ETHAN.people[n].tall); scene.add(m); });
  function setWalker(n, spare = false) {
    const was = ethan.mesh, now = walkers[+spare][n];
    picked = n;
    if (was !== now) {
      now.visible = was.visible; was.visible = false;
      now.position.copy(was.position); now.rotation.copy(was.rotation);
      ethan.mesh = now;
    }
    now.add(ring);
    ring.scale.setScalar(.8 / ethan.mesh.scale.x);   // still easy to spot from above
    store.set('walker', n);
  }
  setWalker(ETHAN.people[store.get('walker')] ? +store.get('walker') : 0);
  let lastCar = null;

  const BODY = .9 * MAN;
  // pushes a walker out of everything solid; says whether it touched anything
  function bump(o) {
    let hit = false;
    const push = (px, pz, min) => {
      const dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz);
      if (d >= min || d === 0) return;
      o.x += dx / d * (min - d); o.z += dz / d * (min - d); hit = true;
    };
    if (fence(o, BODY, BODY)) hit = true;
    const aloft = (o.y > 4 && onDeck(o.x, o.z, o.y)) || covered(o.x, o.z, o.y);
    for (const s of solids.concat(trainCircles, planeCircles, crossings.circles)) {
      if (s.out && inward(s, o)) continue;
      if (s.y === undefined ? aloft : Math.abs(s.y - o.y) > 4) continue;
      if (s.r !== undefined) push(s.x, s.z, s.r + BODY);
      else push(Math.max(s.x - s.hx, Math.min(o.x, s.x + s.hx)), Math.max(s.z - s.hz, Math.min(o.z, s.z + s.hz)), BODY);
    }
    for (const c of fleet) if (Math.abs(c.y - o.y) < 4) for (const e of ENDS) push(c.x + Math.sin(c.yaw) * e, c.z + Math.cos(c.yaw) * e, wide(c) + BODY);
    const x = Math.max(edge.x0 + 1, Math.min(edge.x1 - 1, o.x)), z = Math.max(edge.z0 + 1, Math.min(edge.z1 - 1, o.z));
    if (x !== o.x || z !== o.z) hit = true;
    o.x = x; o.z = z;
    return hit;
  }
  const placeEthan = () => { ethan.y = surface(ethan.x, ethan.z, ethan.y); ethan.mesh.position.set(ethan.x, ethan.y, ethan.z); ethan.mesh.rotation.set(0, ethan.yaw, 0); };

  function walk(dt) {
    const go = keys.up ? 1 : keys.down ? -.6 : 0, turn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    ethan.yaw += turn * 2.8 * dt;
    const wasX = ethan.x, wasZ = ethan.z;
    ethan.x += Math.sin(ethan.yaw) * go * 5.5 * dt;
    ethan.z += Math.cos(ethan.yaw) * go * 5.5 * dt;
    bump(ethan);
    if (inSea(ethan.x, ethan.z)) { ethan.x = wasX; ethan.z = wasZ; }
    if (go) ethan.stride += dt * 11 * go;
    ethan.swing += ((go ? Math.sin(ethan.stride) : 0) - ethan.swing) * (1 - Math.exp(-dt * 14));
    ETHAN.pose(ethan.mesh, ethan.swing);
    placeEthan();
  }

  // the car or train Rethan is standing next to, if any
  function nearRide() {
    let best = null, gap = RAD + BODY + 1.6;
    for (const c of fleet) if (Math.abs(c.y - ethan.y) < 4 && !(c === friend.ride && Math.abs(c.v) > 4)) for (const e of ENDS) {
      const d = Math.hypot(ethan.x - c.x - Math.sin(c.yaw) * e, ethan.z - c.z - Math.cos(c.yaw) * e);
      if (d < gap) { gap = d; best = c; }
    }
    for (const c of trainCircles) {
      if (Math.abs(c.y - ethan.y) > 4) continue;
      const d = Math.hypot(ethan.x - c.x, ethan.z - c.z);
      if (d < gap) { gap = d; best = train; }
    }
    for (const q of planes) {
      if (q === friend.ride) continue;
      const d = Math.hypot(ethan.x - q.x, ethan.z - q.z) - 1.5;
      if (q.y - ground(q.x, q.z) < 4 && d < gap) { gap = d; best = q; }
    }
    return best;
  }

  // Rethan gets out on the left if there is room, otherwise on another side
  function stepOut(car) {
    const f = [Math.sin(car.yaw), Math.cos(car.yaw)], left = [f[1], -f[0]];
    const sides = [[left, 4], [left.map(v => -v), 4], [f.map(v => -v), 7.5], [f, 7.5], [left, 7], [left.map(v => -v), 7]];
    const k = car.plane ? PLANE : car === train ? RAIL : CAR;
    const spots = sides.map(([d, n]) => ({ x: car.x + d[0] * n * k, y: car.y, z: car.z + d[1] * n * k }));
    const free = spots.find(s => !inSea(s.x, s.z) && !bump({ ...s }));
    const spot = free || spots[0];
    if (!free) bump(spot);
    Object.assign(ethan, spot, { y: car.y, yaw: car.yaw, stride: 0, swing: 0 });
    ETHAN.pose(ethan.mesh, 0); placeEthan();
    ethan.mesh.visible = true;
  }

  // one button: get off while nearly stopped, get on when beside a car or the train
  let offer = null, wasWaiting = false;
  function updateDoor() {
    updateSail(); updateLift(); updateCable();
    const ride = !player || racing() || ferry.sailing || cranes.riding || cable.riding ? null : pillion ? ((Math.abs(pillion.v) < 4 || NET.quiet) && !ferry.other && !cranes.other ? pillion : null) : player === ethan ? nearRide() : Math.abs(player.v) < 4 && !(player === train && train.y > 1) && !flying() ? player : null;
    const text = !ride ? '' : player !== ethan || pillion ? I18N.t('getOff') : ride === friend.ride ? I18N.t('rideWith', { name: friendName() })
      : ride === train ? I18N.t('getOnTrain') : ride.heli ? I18N.t('getOnHeli') : ride.plane ? I18N.t('getOnPlane') : I18N.t(ride.info.bike ? 'getOnBike' : 'getOn', { name: ride.info.name });
    offer = ride;
    if ($('door').textContent !== text) $('door').textContent = text;
    $('door').hidden = !ride;
  }
  function useDoor() {
    updateDoor();
    if (!offer) return;
    SFX.door(); if (offer === train && player === ethan) { SFX.whistle(); if (friend.carried === 't') hint(I18N.t('passenger')); }
    if (pillion) { const q = pillion; pillion = null; stepOut(q); lastCar = lastCar || q; }
    else if (offer === friend.ride) return board(offer);
    else if (player === ethan) {
      player = offer; ethan.mesh.visible = false;
      if (fleet.includes(player)) store.set('car', fleet.indexOf(player));
      if (player.plane) { told = false; hint(I18N.t(player.heli ? 'howToHover' : 'howToFly')); }
    } else {
      player.v = 0;
      if (player !== train) {
        lastCar = player; player.steer = 0;
        for (const p of player.mesh.userData.front) p.rotation.y = 0;
      }
      stepOut(player); player = ethan;
    }
    $('reset').hidden = player === train;
    $('flight').hidden = !player.plane;
    snap = true; updateDoor();
  }
  $('door').onclick = useDoor;

  // ---------- ferries ----------
  let dock = -1;
  function updateSail() {
    dock = !player || player === train || player.plane || ferry.sailing || cranes.riding || cable.riding || pillion ? -1 : ferry.ports.findIndex(q => Math.hypot(player.x - q.x, player.z - q.z) < 11);
    if (dock >= 0 && ferry.other && ferry.other.from === dock) dock = -1;   // the friend is out with this ship
    $('sail').hidden = dock < 0;
    if (dock < 0) return;
    const text = I18N.t('sail', { name: I18N.ports[(dock + 1) % ferry.ports.length] });
    if ($('sail').textContent !== text) $('sail').textContent = text;
  }
  // carries whoever is playing, and their car with them
  function aboard() {
    Object.assign(player, { x: boat.x, z: boat.z, yaw: boat.yaw, y: PORTS.DECK });
    player.mesh.position.set(boat.x, PORTS.DECK, boat.z);
    player.mesh.rotation.set(0, boat.yaw, 0);
  }
  function land(port) {
    Object.assign(player, { x: port.x, z: port.z, yaw: port.yaw });
    if (player === ethan) { ETHAN.pose(ethan.mesh, 0); placeEthan(); } else place(player);
    $('reset').hidden = false; snap = true;
  }
  function setSail() {
    updateSail();
    if (dock < 0) return;
    clearKeys();
    if (player !== ethan) { player.v = 0; player.steer = 0; for (const p of player.mesh.userData.front) p.rotation.y = 0; }
    ferry.sail(dock); aboard(); SFX.ship();
    $('reset').hidden = true; snap = true; updateDoor();
  }
  $('sail').onclick = setSail;

  // ---------- riding the cable car ----------
  let stop = -1;
  function updateCable() {
    stop = !player || player === train || player.plane || ferry.sailing || cranes.riding || cable.riding || pillion || (player !== ethan && Math.abs(player.v) > 6) ? -1
      : cable.spots.findIndex(q => Math.hypot(player.x - q.x, player.z - q.z) < 8);
    // the ends of the line lead one way, the stations between lead both
    for (const [id, dir] of [['cable', 1], ['cableBack', -1]]) {
      const b = $(id), to = stop + dir;
      b.hidden = stop < 0 || to < 0 || to >= cable.spots.length;
      if (b.hidden) continue;
      b.disabled = !cable.waiting(stop, dir);   // only a cabin standing there can be boarded
      const text = I18N.t('cable', { name: I18N.stations[to] });
      if (b.textContent !== text) b.textContent = text;
    }
  }
  // only Rethan rides: someone driving leaves the car at the station
  function rideCable(dir) {
    updateCable();
    const from = stop, to = stop + dir;
    if (stop < 0 || to < 0 || to >= cable.spots.length || !cable.waiting(from, dir)) return;
    clearKeys();
    if (player !== ethan) {
      player.v = 0; player.steer = 0; lastCar = player;
      for (const p of player.mesh.userData.front) p.rotation.y = 0;
      stepOut(player); player = ethan;
    }
    ethan.mesh.visible = false; cable.ride(from, dir); SFX.door();
    $('reset').hidden = true; snap = true; updateDoor();
  }
  function leaveCable(to) {
    Object.assign(ethan, cable.spots[to], { y: 0, stride: 0, swing: 0 });
    ethan.x += 2.4; bump(ethan); // beside, not inside, anything parked there
    ETHAN.pose(ethan.mesh, 0); placeEthan(); ethan.mesh.visible = true;
    $('reset').hidden = false; snap = true; SFX.chime();
  }
  $('cable').onclick = () => rideCable(1);
  $('cableBack').onclick = () => rideCable(-1);

  // ---------- cranes ----------
  let lift = -1;
  function updateLift() {
    lift = !player || player === train || player.plane || ferry.sailing || cranes.riding || cable.riding || pillion || (player !== ethan && Math.abs(player.v) > 6) ? -1
      : cranes.cranes.findIndex((c, i) => !(cranes.other && cranes.other.i === i) && Math.hypot(player.x - c.spot.x, player.z - c.spot.z) < 6);
    $('lift').hidden = lift < 0;
  }
  // hangs whoever is playing from the hook
  function hang() {
    player.mesh.position.set(rider.x, rider.y, rider.z);
    player.mesh.rotation.set(0, rider.yaw + rider.spin, 0);
  }
  function putDown() {
    Object.assign(player, { x: rider.x, z: rider.z, yaw: rider.yaw });
    if (player === ethan) placeEthan(); else place(player);
    $('reset').hidden = false; SFX.bump(0);
  }
  function takeLift() {
    updateLift();
    if (lift < 0) return;
    const spot = cranes.cranes[lift].spot;
    clearKeys();
    Object.assign(player, { x: spot.x, z: spot.z });
    if (player === ethan) ETHAN.pose(ethan.mesh, 0);
    else { player.v = 0; player.steer = 0; for (const p of player.mesh.userData.front) p.rotation.y = 0; }
    cranes.start(lift, player.yaw); hang(); SFX.crane();
    $('reset').hidden = true; updateDoor();
  }
  $('lift').onclick = takeLift;

  const marker = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.6, 24), new THREE.MeshBasicMaterial({ color: 0xffcf33, side: THREE.DoubleSide, depthTest: false }));
  marker.rotation.x = -Math.PI / 2; marker.renderOrder = 9; marker.visible = false; scene.add(marker);

  // ---------- minimap, map screen and route ----------
  let target = null, path = [], reroute = 0, drawMini = 0;
  const routeMesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xe0218a, side: THREE.DoubleSide }));
  const pin = new THREE.Mesh(new THREE.ConeGeometry(2.4, 7, 12), new THREE.MeshBasicMaterial({ color: 0xe0218a }));
  pin.rotation.x = Math.PI; routeMesh.frustumCulled = false; routeMesh.visible = pin.visible = false; scene.add(routeMesh, pin);
  const rug = (x, z) => [x * 10 + MAP.W / 2, z * 10 + MAP.H / 2];

  function ribbon() {
    const v = [];
    for (let i = 0; i < path.length - 1; i++) {
      const ax = MAP.wx(path[i][0]), az = MAP.wz(path[i][1]), bx = MAP.wx(path[i + 1][0]), bz = MAP.wz(path[i + 1][1]);
      const len = Math.hypot(bx - ax, bz - az) || 1, ox = -(bz - az) / len * .6, oz = (bx - ax) / len * .6;
      const through = [path[i], path[i + 1]].every(([x, y]) => y === MOUNTAIN.CY && Math.abs(x - MOUNTAIN.CX) <= MOUNTAIN.FOOT + 40);
      const ay = (through ? 0 : ground(ax, az)) + .35, by = (through ? 0 : ground(bx, bz)) + .35;
      v.push(ax + ox, ay, az + oz, ax - ox, ay, az - oz, bx + ox, by, bz + oz, bx + ox, by, bz + oz, ax - ox, ay, az - oz, bx - ox, by, bz - oz);
    }
    routeMesh.geometry.dispose();
    routeMesh.geometry = new THREE.BufferGeometry();
    routeMesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  }
  function setTarget(point) {
    target = point; path = []; reroute = 0;
    routeMesh.visible = pin.visible = !!point;
    $('clear').hidden = $('chartClear').hidden = !point;
    if (point) pin.position.set(MAP.wx(point[0]), ground(MAP.wx(point[0]), MAP.wz(point[1])) + 7, MAP.wz(point[1]));
  }
  function navigate(who, dt) {
    if (target) {
      if (Math.hypot(who.x - MAP.wx(target[0]), who.z - MAP.wz(target[1])) < 9) { setTarget(null); SFX.chime(); hint(I18N.t('arrived')); }
      else if ((reroute -= dt) <= 0) { reroute = 1; path = NAV.route(...rug(who.x, who.z), ...target); ribbon(); }
    }
    if ((drawMini -= dt) > 0) return;
    drawMini = .1;
    const [cx, cy] = rug(who.x, who.z), mini = $('mini');
    if (chart.open) drawChart(who);
    else NAV.draw(mini, { cx, cy, k: mini.width / spans[zoomMini], who, path, target, friend: friend.here && friend });
  }
  // the + and - on the driving screen: the bird view while in it, otherwise the minimap
  function zoomBy(step) {
    const clampStep = v => Math.max(0, Math.min(4, v + step));
    if (view === 'chase') zoomMini = clampStep(zoomMini); else zoomBird = clampStep(zoomBird);
    drawMini = 0;
  }
  $('in').onclick = () => zoomBy(-1);
  $('out').onclick = () => zoomBy(1);
  $('clear').onclick = $('chartClear').onclick = () => setTarget(null);
  $('mute').onclick = () => { SFX.toggle(); $('mute').textContent = SFX.muted ? '🔇' : '🔊'; };
  $('mute').textContent = SFX.muted ? '🔇' : '🔊';
  $('horn').onclick = () => { if (player === train) SFX.whistle(); else if (player && player !== ethan) { SFX.horn(); NET.send({ t: 'horn' }); } };

  // ---------- the map screen: a flat map to look around and pick a destination on ----------
  const chart = { open: false, cx: 0, cy: 0, k: .1 }, sheet = $('chart'), paper = $('chartPaper');
  const places = [
    ...AIRPORTS.list.map(a => [(a.area[0] + a.area[2]) / 2, (a.area[1] + a.area[3]) / 2, '✈']),
    ...ferry.ports.map(q => [...rug(q.x, q.z), '⚓']),
    [MOUNTAIN.CX, MOUNTAIN.CY + 2230, '🏁'], [MOUNTAIN.meet.x, MOUNTAIN.meet.y, '🚦'],
    ...WEST.stations.map(([x, y]) => [x, y, '🚡']),
  ];
  const dpr = () => Math.min(devicePixelRatio || 1, 2);
  const fit = () => Math.min(innerWidth / (B.x1 - B.x0), innerHeight / (B.y1 - B.y0));
  function settle() {
    chart.k = Math.max(fit(), Math.min(1, chart.k));
    chart.cx = Math.max(B.x0, Math.min(B.x1, chart.cx));
    chart.cy = Math.max(B.y0, Math.min(B.y1, chart.cy));
    drawMini = 0;
  }
  const followed = () => pillion || (cable.riding ? cable.rider : ferry.sailing ? boat : cranes.riding ? rider : player);
  function drawChart(who) {
    const w = Math.round(innerWidth * dpr()), h = Math.round(innerHeight * dpr());
    if (paper.width !== w || paper.height !== h) { paper.width = w; paper.height = h; }
    NAV.draw(paper, { cx: chart.cx, cy: chart.cy, k: chart.k * dpr(), who, path, target, friend: friend.here && friend, places, dot: dpr() });
  }
  function centre() { [chart.cx, chart.cy] = rug(followed().x, followed().z); settle(); }
  function openChart() {
    if (!player) return;
    clearKeys(); chart.open = true; sheet.hidden = false;
    chart.k = innerWidth / 2400; centre(); drawChart(followed());
  }
  function closeChart() { chart.open = false; sheet.hidden = true; drawMini = 0; }
  // zooms about a point on the screen, so that what is there stays there
  function zoomChart(factor, x = innerWidth / 2, y = innerHeight / 2) {
    const before = chart.k;
    chart.k = Math.max(fit(), Math.min(1, chart.k * factor));
    chart.cx += (x - innerWidth / 2) * (1 / before - 1 / chart.k);
    chart.cy += (y - innerHeight / 2) * (1 / before - 1 / chart.k);
    settle();
  }
  $('mapButton').onclick = $('mini').onclick = openChart;
  $('chartClose').onclick = closeChart;
  $('chartIn').onclick = () => zoomChart(1.5);
  $('chartOut').onclick = () => zoomChart(1 / 1.5);
  $('chartHome').onclick = centre;
  paper.addEventListener('wheel', e => { e.preventDefault(); zoomChart(Math.exp(-e.deltaY * .0015), e.clientX, e.clientY); }, { passive: false });
  // one finger drags, two pinch, and a tap picks a destination
  const fingers = new Map();
  let travelled = 0;
  paper.addEventListener('pointerdown', e => {
    if (!fingers.size) travelled = 0; else travelled = Infinity;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    try { paper.setPointerCapture(e.pointerId); } catch {}
  });
  paper.addEventListener('pointermove', e => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const now = [e.clientX, e.clientY], other = [...fingers].find(([id]) => id !== e.pointerId);
    fingers.set(e.pointerId, now);
    travelled += Math.hypot(now[0] - was[0], now[1] - was[1]);
    if (other) {
      const [ox, oy] = other[1];
      const apart = Math.hypot(was[0] - ox, was[1] - oy), spread = Math.hypot(now[0] - ox, now[1] - oy);
      if (apart > 10) zoomChart(spread / apart, (now[0] + ox) / 2, (now[1] + oy) / 2);
    }
    const share = other ? 2 : 1;
    chart.cx -= (now[0] - was[0]) / share / chart.k; chart.cy -= (now[1] - was[1]) / share / chart.k;
    settle(); drawChart(followed());
  });
  paper.addEventListener('pointerup', e => {
    if (!fingers.delete(e.pointerId) || fingers.size || travelled > 10) return;
    setTarget([chart.cx + (e.clientX - innerWidth / 2) / chart.k, chart.cy + (e.clientY - innerHeight / 2) / chart.k]);
    hint(I18N.t('routing'));
  });
  paper.addEventListener('pointercancel', e => fingers.delete(e.pointerId));

  // ---------- sounds that depend on what is going on ----------
  let chuffIn = 0, whistleIn = 6, stepSide = 0;
  function sounds(dt) {
    const driving = pillion || (player && player !== ethan && player !== train && !ferry.sailing && player);
    SFX.engine(driving ? Math.min(1, Math.abs(driving.v) / driving.info.speed) : 0, driving ? 1 : 0);
    if (!player) return;
    const me = ferry.sailing ? boat : player, near = Math.max(0, 1 - Math.hypot(me.x - train.x, me.z - train.z) / 70);
    if (near > 0 && Math.abs(train.v) > 1) {
      if ((chuffIn -= dt) <= 0) { chuffIn = 4 / Math.abs(train.v); SFX.chuff(player === train ? 1 : near); }
      if (player !== train && (whistleIn -= dt) <= 0) { whistleIn = 9; SFX.whistle(near); }
    }
    if (player === ethan && !pillion) {
      const side = Math.sign(Math.sin(ethan.stride));
      if ((keys.up || keys.down) && side !== stepSide) SFX.step();
      stepSide = side;
    }
  }

  // ---------- playing together ----------
  // The friend's car or plane is the very same one that stands in this city, moved by what they send.
  // On foot it is a character of their own; in the train or a cabin only the name tag shows.
  const friend = { here: false, walking: false, ride: null, carried: '', pet: -1, x: 0, y: 0, z: 0, yaw: 0, to: null, who: -1, bodies: [false, true].map(spare => ETHAN.people.map(who => {
    const m = ETHAN.make(who, spare); m.scale.setScalar(MAN * who.tall); m.visible = false; scene.add(m); return m;
  })), tags: ETHAN.people.map(who => {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 256; c.height = 80;
    g.fillStyle = '#35d0ff'; g.beginPath(); g.roundRect ? g.roundRect(8, 8, 240, 64, 32) : g.rect(8, 8, 240, 64); g.fill();
    g.fillStyle = '#14233a'; g.font = '800 40px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(who.name, 128, 42);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    // the same size however far away, and seen through buildings
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, sizeAttenuation: false, depthTest: false, transparent: true }));
    s.scale.set(.16, .05, 1); s.renderOrder = 10; s.visible = false; scene.add(s); return s;
  }) };
  // both picked the same character: the guest is the one who changes clothes, on both screens
  const twins = () => NET.on && friend.who === picked;
  const friendBody = () => friend.bodies[+(twins() && NET.hosting)][friend.who];
  let mark = () => {};
  function dress(n = picked) {
    picked = n; setWalker(n, twins() && !NET.hosting); mark();
  }
  const vehicles = [...fleet, ...planes];
  const poseOf = o => [o.x, o.y, o.z, o.yaw].map(v => +v.toFixed(3));
  // what arrives comes from outside, so only sound numbers get through
  const sound = (list, n) => Array.isArray(list) && list.length === n && list.every(v => Number.isFinite(v) && Math.abs(v) < 5000);
  const vehicle = n => Number.isInteger(n) ? vehicles[n] : undefined;
  function putAt(q, [x, y, z, yaw]) {
    Object.assign(q, { x, y, z, yaw, v: 0, steer: 0 });
    if (!q.plane) return place(q);
    q.landed = true;
    q.mesh.position.set(x, y, z); q.mesh.rotation.set(0, yaw, 0, 'YXZ');
  }

  let mine = null, sendIn = 0;
  function tellFriend(dt) {
    const now = vehicles.includes(player) ? player : null;
    // whatever was left behind stays exactly where it was left
    if (mine && mine !== now && mine !== friend.ride) NET.send({ t: 'park', n: vehicles.indexOf(mine), p: poseOf(mine) });
    if (mine !== now) sendIn = 0;
    mine = now;
    if (!NET.on || (sendIn -= dt) > 0) return;
    sendIn = 1 / 15;
    // what runs on its own: the host keeps the time, the cable car, the cranes and the airliner, and the train is told by whoever runs it
    if (NET.hosting || conductor) NET.send({ t: 'lines', ...(NET.hosting && { cable: +cable.clock.toFixed(3), hour: +hour.toFixed(5), cranes: cranes.clocks, liner: liner.state }), ...(conductor && { train: [+trainD.toFixed(3), +train.v.toFixed(3), +train.waiting] }) });
    const who = picked;
    if (!player) return NET.send({ t: 'at', w: who, b: petPicked, n: -2 });
    const carried = pillion || (cable.riding ? cable.rider : player === train ? train : null), m = now ? now.mesh : ethan.mesh;
    const p = carried ? [carried.x, carried.y, carried.z, 0, carried.yaw, 0] : [m.position.x, m.position.y, m.position.z, m.rotation.x, m.rotation.y, m.rotation.z];
    const still = carried || ferry.sailing || cranes.riding;
    NET.send({ t: 'at', w: who, b: petPicked, n: now ? vehicles.indexOf(now) : -1, p: p.map(v => +v.toFixed(3)), c: pillion ? 'p' : cable.riding ? 'c' : player === train ? 't' : '',
      ...(duel.phase === 'run' && { r: +duel.total.toFixed(4) }), ...(ferry.trip && { sail: [ferry.trip.from, +ferry.trip.t.toFixed(4)] }), ...(cranes.ride && { lift: [cranes.ride.i, +cranes.ride.t.toFixed(3), +cranes.ride.yaw.toFixed(3)] }),
      // height it stands at, speed, steering, stride
      s: [now ? now.y : p[1], still || !now ? 0 : now.v, now ? now.steer : 0, carried ? 0 : ethan.swing].map(v => +v.toFixed(3)) });
  }

  function friendGone() {
    // their car stays where it was last seen
    if (friend.ride && friend.ride !== player) putAt(friend.ride, friend.ride.plane ? [friend.ride.home.x, 0, friend.ride.home.z, friend.ride.home.yaw] : poseOf(friend.ride));
    Object.assign(friend, { here: false, walking: false, ride: null, carried: '', to: null, who: -1 });
    ferry.follow(null); cranes.follow(null);
    dress(); showFriend();
  }
  function showFriend() {
    const rides = friend.carried === 'p' ? player : friend.ride, seen = friend.walking || (fleet.includes(rides) && rides.info.bike);
    for (const m of friend.bodies.flat()) m.visible = !!seen && m === friendBody();
    friend.tags.forEach((m, n) => { m.visible = friend.here && n === friend.who; });
    [...$('cars').children].forEach((b, n) => b.classList.toggle('shared', n < fleet.length && fleet[n] === friend.ride));
  }
  function hearFriend(m) {
    if (m.t === 'horn') { if (friend.here && player && Math.hypot(player.x - friend.x, player.z - friend.z) < 90) SFX.horn(); return; }
    if (m.t === 'park') { const q = vehicle(m.n); if (q && q !== player && sound(m.p, 4)) putAt(q, m.p); return; }
    if (m.t === 'city') {   // where the host's cars and planes stand
      if (!NET.hosting && Array.isArray(m.all)) m.all.forEach((p, n) => { const q = vehicle(n); if (q && q !== player && sound(p, 4)) putAt(q, p); });
      return;
    }
    if (m.t === 'race') return hearDuel(m);
    if (m.t === 'lines') {
      if (!NET.hosting) {
        if (sound([m.cable], 1)) cable.follow(m.cable);
        if (sound(m.cranes, cranes.cranes.length)) cranes.followClocks(m.cranes);
        if (sound(m.liner, 5) && (m.liner[0] === 0 || m.liner[0] === 1)) liner.follow(m.liner);
        if (sound([m.hour], 1)) { const gap = ((m.hour - hour) % 24 + 36) % 24 - 12; hour = (hour + (Math.abs(gap) > .1 ? gap : gap * .2) + 24) % 24; }
      }
      if (sound(m.train, 3) && Math.abs(m.train[1]) <= 28) followTrain(m.train);
      return;
    }
    if (m.t !== 'at' || !ETHAN.people[m.w]) return;
    const here = m.n !== -2;
    if (here && !(sound(m.p, 6) && sound(m.s, 4))) return;
    let ride = here && vehicle(m.n) || null;
    // both got into the same one at the same moment: the host drives, and in a car the other rides along
    const beaten = ride && ride === player;
    if (beaten) {
      if (NET.hosting) return;
      if (ride.plane) { player = null; choose(); say('carTaken'); }
    }
    const wore = friend.who, fresh = !friend.here || friend.ride !== ride;
    const carried = here && !ride && (m.c === 't' || m.c === 'c' || m.c === 'p') ? m.c : '';
    Object.assign(friend, { here, walking: here && !ride && !carried, ride, carried, who: m.w, pet: PETS.list[m.b] ? m.b : -1 });
    if (here) {
      friend.to = { x: m.p[0], y: m.p[1], z: m.p[2], rx: m.p[3], yaw: m.p[4], rz: m.p[5], base: m.s[0], v: m.s[1], steer: m.s[2], swing: m.s[3] };
      if (fresh) friend.jump = true;
    }
    if (here && Number.isFinite(m.r)) duel.at = m.r;
    // the ship or the crane that has them
    const at = (list, n, count, most) => here && sound(list, n) && Number.isInteger(list[0]) && list[0] >= 0 && list[0] < count && list[1] >= 0 && list[1] <= most;
    if (at(m.sail, 2, ferry.ports.length, 1)) {
      if (ferry.follow(...m.sail) && player && Math.hypot(player.x - m.p[0], player.z - m.p[2]) < 120) SFX.ship();
    } else ferry.follow(null);
    if (at(m.lift, 3, cranes.cranes.length, 11)) cranes.follow(...m.lift); else cranes.follow(null);
    if (beaten && !ride.plane) { quitDuel(); board(ride); }
    if (friend.who !== wore) dress();
    showFriend();
  }
  const nearer = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  function moveFriend(dt) {
    const to = friend.to;
    if (!friend.here || !to) return;
    if (friend.carried === 't') Object.assign(to, { x: train.x, y: train.y + 1.5, z: train.z, yaw: train.yaw });   // where the train is on this screen
    if (friend.carried === 'p' && fleet.includes(player)) Object.assign(to, { x: player.x, y: player.y, z: player.z, yaw: player.yaw });
    // likewise the ship and the hook
    const boatOf = ferry.other && ferry.otherBoat, hook = !boatOf && cranes.other && cranes.otherRider;
    if (boatOf) Object.assign(to, { x: boatOf.x, y: PORTS.DECK, z: boatOf.z, yaw: boatOf.yaw });
    if (hook) Object.assign(to, { x: hook.x, y: hook.y, z: hook.z, yaw: hook.yaw + hook.spin });
    const q = friend.ride, m = q ? q.mesh : friendBody();
    // carry on along the last known course until the next word, unless none comes
    if (!NET.quiet) { to.x += Math.sin(to.yaw) * to.v * dt; to.z += Math.cos(to.yaw) * to.v * dt; }
    if (m !== friend.shown) { friend.shown = m; friend.jump = true; }
    const k = friend.jump || Math.hypot(to.x - m.position.x, to.z - m.position.z) > 40 ? 1 : 1 - Math.exp(-dt * 12);
    friend.jump = !!(friend.carried === 't' || friend.carried === 'p' || boatOf || hook);
    const p = m.position, r = m.rotation;
    p.set(p.x + (to.x - p.x) * k, p.y + (to.y - p.y) * k, p.z + (to.z - p.z) * k);
    r.set(nearer(r.x, to.rx, k), nearer(r.y, to.yaw, k), nearer(r.z, to.rz, k), 'YXZ');
    Object.assign(friend, { x: p.x, y: p.y, z: p.z, yaw: r.y });
    if (q) {
      Object.assign(q, { x: p.x, y: to.base, z: p.z, yaw: r.y, v: to.v, steer: to.steer });
      const u = q.mesh.userData;
      if (!q.plane) {
        for (const w of u.wheels) w.rotation.x += to.v * dt / (1.05 * CAR);
        for (const f of u.front) f.rotation.y = to.steer * .45;
      } else if (q.heli) { if (to.y > ground(p.x, p.z) + .3) { u.prop.rotation.y += 22 * dt; u.tail.rotation.x += 30 * dt; } }
      else u.prop.rotation.z += (8 + Math.abs(to.v)) * dt;
    } else ETHAN.pose(m, to.swing);
    friend.tags[friend.who].position.set(p.x, p.y + (q ? q.plane ? 6 : 4.5 : 3.6), p.z);
  }

  // ---------- pets ----------
  // each device moves both pets by itself; all the other one needs to be told is which one came along
  const petWorld = { push: bump, wet: inSea, height: surface };
  const pet = PETS.companion(scene, petWorld), friendPet = PETS.companion(scene, petWorld);
  let petPicked = PETS.list[store.get('pet')] ? +store.get('pet') : -1, markPets = () => {};
  function pickPet(n) { petPicked = n; store.set('pet', n); markPets(); }
  const roofs = new Map();
  // on the roof of a car, behind the cockpit of a plane, on a skid of the helicopter
  // with two pets aboard they share the roof, or the ends of a bike
  function petSeat(q, second = false) {
    const two = friend.here && friend.pet >= 0 && petPicked >= 0 && (friend.carried === 'p' ? q === player : q === pillion);
    if (q.info.bike) return { mesh: q.mesh, at: q.mesh.userData.seats[second ? 'rack' : friend.carried === 'p' && q === player || q === pillion ? 'front' : 'pet'] };
    if (!roofs.has(q)) roofs.set(q, q.heli ? [2.1, .28, .6] : q.plane ? [0, 2.95, -1.1] : PETS.roof(q.mesh));
    const [x, y, z] = roofs.get(q);
    return { mesh: q.mesh, at: [two ? second ? -.75 : .75 : x, y, z] };
  }
  // of someone on foot: next to them on a ship's deck, in their arms on a crane's hook
  const besides = m => ({ mesh: m, at: [2.6, 0, -.6] }), carriedIn = m => ({ mesh: m, at: [0, 1.9, 1.3] });
  const onWagon = n => ({ mesh: wagons[n], at: [0, 4.6, 0] });
  function movePets(dt) {
    const twin = NET.on && friend.here && friend.pet === petPicked;
    let mine = null, theirs = null;
    if (player && !cable.riding) {   // in the cabin it is out of sight, like its owner
      const seat = pillion ? petSeat(pillion, true) : player === train ? onWagon(1) : player !== ethan ? petSeat(player) : ferry.sailing ? besides(ethan.mesh) : cranes.riding ? carriedIn(ethan.mesh) : null;
      mine = { x: player.x, y: player.y, z: player.z, yaw: player.yaw, seat };
    }
    if (friend.here && friend.to && friend.carried !== 'c') {
      const m = friendBody(), seat = friend.carried === 'p' ? fleet.includes(player) ? petSeat(player, true) : null : friend.carried === 't' ? onWagon(2) : friend.ride ? petSeat(friend.ride) : ferry.other ? besides(m) : cranes.other ? carriedIn(m) : null;
      theirs = { x: friend.x, y: friend.y, z: friend.z, yaw: friend.yaw, seat };
    }
    pet.update(dt, petPicked, twin && !NET.hosting, mine);
    friendPet.update(dt, friend.here ? friend.pet : -1, twin && NET.hosting, theirs);
  }

  // the room on the first screen
  let trouble = '', wasQuiet = false;
  const say = key => { trouble = key; showRoom(); hint(I18N.t(key)); };
  function showRoom() {
    const s = NET.status, off = s === 'off';
    $('roomSays').textContent = [trouble && I18N.t(trouble, { n: NET.LENGTH }), off ? !trouble && I18N.t('roomHow') : I18N.t(s === 'on' ? 'friendOn' : s, { code: NET.code })].filter(Boolean).join(' ');
    $('roomStart').hidden = !off; $('roomLeave').hidden = off;
    $('roomOpen').hidden = s !== 'waiting';
    if (s === 'waiting' && $('roomCode').textContent !== NET.code) { $('roomCode').textContent = NET.code; $('roomQr').src = NET.qr(); }
  }
  function openRoom(show) { $('room').hidden = !show; $('together').setAttribute('aria-expanded', show); showRoom(); }
  NET.onchange = why => { trouble = why; showRoom(); };
  NET.onopen = () => {
    hint(I18N.t('friendIn')); SFX.chime();
    if (NET.hosting) NET.send({ t: 'city', all: vehicles.map(poseOf) });
    sendIn = 0;
  };
  NET.onclose = () => { friendQuit(); friendGone(); hint(I18N.t('friendLost')); };
  NET.onmessage = hearFriend;
  $('together').onclick = () => openRoom($('room').hidden);
  $('roomHost').onclick = () => NET.host();
  $('roomLeave').onclick = () => NET.leave();
  $('roomInput').maxLength = NET.LENGTH;
  function joinRoom() {
    const code = NET.clean($('roomInput').value);
    if (code.length === NET.LENGTH) { $('roomInput').blur(); NET.join(code); } else { trouble = 'shortCode'; showRoom(); }
  }
  $('roomForm').onsubmit = e => { e.preventDefault(); joinRoom(); };

  // ---------- screens ----------
  let player = null;

  function labels() {
    $('cam').textContent = I18N.t(view === 'chase' ? 'bird' : 'three');
  }
  function toggleView() { view = view === 'chase' ? 'bird' : 'chase'; store.set('view', view); snap = true; labels(); }
  function reset() {
    if (!player || player === train || ferry.sailing || cranes.riding || cable.riding || pillion) return;
    if (racing()) { if (duel.phase === 'run') toTrack(duel.along); return; }   // back on to the track, where it was left
    if (player === ethan) stepOut(lastCar);
    else if (player.plane) park(player);
    else { Object.assign(player, player.home, { v: 0, steer: 0, y: 0 }); place(player); }
    snap = true;
  }
  function start(n) {
    const shared = n < fleet.length && fleet[n] === friend.ride;
    if (n < fleet.length) player = fleet[n];
    else { player = planes.slice(n === fleet.length ? 0 : 2).find(q => q !== friend.ride); park(player); told = false; hint(I18N.t(player.heli ? 'howToHover' : 'howToFly')); }
    $('flight').hidden = !player.plane; ethan.mesh.visible = false; store.set('car', n); $('reset').hidden = false; clearKeys(); snap = true;
    $('select').hidden = true; $('hud').hidden = false; labels();
    if (shared) board(fleet[n]);
  }
  function choose() {
    quitDuel(); $('result').hidden = true; leaveResult();
    // nothing runs behind the menu, so the friend's device takes over the computer's cars
    if (duel.tidy) NET.send({ t: 'race', s: 'yours', id: duel.id });
    tidyUp();
    if (player && cranes.riding) { cranes.finish(); putDown(); }
    if (player && cable.riding) leaveCable(cable.finish());
    if (player && ferry.sailing) land(ferry.finish());
    if (flying()) park(player);
    pillion = null;
    if (player) { player.v = 0; player = null; }
    ethan.mesh.visible = false; updateDoor(); closeChart();
    clearKeys();
    const last = store.get('car');
    [...$('cars').children].forEach((b, n) => b.classList.toggle('last', String(n) === last));
    $('select').hidden = false; $('hud').hidden = true;
  }
  $('cam').onclick = toggleView;
  $('reset').onclick = reset;
  $('back').onclick = choose;

  // iPhone Safari has no fullscreen for web pages, so there the button explains the way around it
  const root = document.documentElement;
  const enter = root.requestFullscreen || root.webkitRequestFullscreen;
  const current = () => document.fullscreenElement || document.webkitFullscreenElement;
  let hintTimer;
  function hint(text) {
    $('hint').textContent = text; $('hint').hidden = false;
    clearTimeout(hintTimer); hintTimer = setTimeout(() => { $('hint').hidden = true; }, 5000);
  }
  const noFull = () => hint(I18N.t('noFull'));
  $('full').onclick = async () => {
    try {
      if (current()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else if (enter) await enter.call(root);
      else noFull();
    } catch { noFull(); }
  };
  // opened from the home screen it already fills the screen
  $('full').hidden = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

  // car cards, each with a picture rendered from its own model
  {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setSize(320, 240, false);
    const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 4 / 3, 1, 100);
    s.add(new THREE.HemisphereLight(0xffffff, 0x777777, 2.2));
    const l = new THREE.DirectionalLight(0xffffff, 1.6); l.position.set(3, 8, 6); s.add(l);
    cam.position.set(16, 11, 17); cam.lookAt(0, 1.8, 0);
    CARS.list.forEach((info, n) => {
      const m = CARS.make(info); s.add(m); r.render(s, cam); s.remove(m);
      const b = document.createElement('button'), img = new Image(), name = document.createElement('span');
      img.src = r.domElement.toDataURL(); img.alt = ''; name.textContent = info.name;
      b.append(img, name); b.onclick = () => start(n); $('cars').append(b);
    });
    [[AIRPORTS.plane(0xd8483c), 'plane'], [AIRPORTS.helicopter(0xf2b020), 'heli']].forEach(([m, key], k) => {
      s.add(m); r.render(s, cam); s.remove(m);
      const b = document.createElement('button'), img = new Image(), name = document.createElement('span');
      img.src = r.domElement.toDataURL(); img.alt = ''; name.textContent = I18N.t(key);
      b.append(img, name); b.onclick = () => start(CARS.list.length + k); $('cars').append(b);
    });
    // the characters, all from the same distance so that the taller one looks it
    cam.position.set(2.5, 3.4, 11); cam.lookAt(0, 2.6, 0);
    mark = () => [...$('people').children].forEach((b, n) => {
      const on = n === picked, src = b.looks[+(on && ethan.mesh === walkers[1][n])];
      b.setAttribute('aria-pressed', on);
      if (b.firstChild.src !== src) b.firstChild.src = src;
    });
    ETHAN.people.forEach((who, n) => {
      const looks = [false, true].map(spare => {
        const m = ETHAN.make(who, spare); m.scale.setScalar(who.tall); s.add(m); r.render(s, cam); s.remove(m);
        return r.domElement.toDataURL();
      });
      const b = document.createElement('button'), img = new Image(), name = document.createElement('span');
      b.looks = looks; img.alt = ''; name.textContent = who.name;
      b.append(img, name); b.onclick = () => dress(n); $('people').append(b);
    });
    mark();
    // the pets, and going without one
    cam.position.set(2.6, 2.6, 5.4); cam.lookAt(0, 1, .1);
    for (let n = -1; n < PETS.list.length; n++) {
      const b = document.createElement('button'), name = document.createElement('span');
      name.textContent = n < 0 ? I18N.t('petNone') : PETS.list[n].name;
      if (n >= 0) {
        const m = PETS.make(n), img = new Image();
        s.add(m); r.render(s, cam); s.remove(m);
        img.src = r.domElement.toDataURL(); img.alt = ''; b.append(img);
      }
      b.append(name); b.onclick = () => pickPet(n); $('pets').append(b);
    }
    markPets = () => [...$('pets').children].forEach((b, n) => b.setAttribute('aria-pressed', n - 1 === petPicked));
    markPets();
    r.dispose(); r.forceContextLoss();
  }
  choose();
  // opened from the other device's QR code
  {
    const room = NET.clean(new URLSearchParams(location.search).get('room') || '');
    if (room) { history.replaceState(null, '', location.pathname); $('roomInput').value = room; openRoom(true); joinRoom(); }
  }

  // behind the menu the camera circles the city
  let prev = performance.now(), spin = 0;
  renderer.setAnimationLoop(now => {
    const real = Math.max(0, Math.min(1, (now - prev) / 1000)), dt = Math.min(.05, real); prev = now;
    // the clock follows real time even when frames are slow
    hour = (hour + real / 60) % 24;
    if ((saveIn -= real) < 0) { saveIn = 2; store.set('time', hour.toFixed(3)); }
    const label = DAYNIGHT.text(hour);
    if ($('clock').textContent !== label) $('clock').textContent = label;
    runTrain(dt); runCrossings(dt);
    sky.apply(hour, pillion || player && player !== ethan && !player.plane && !ferry.sailing && !cranes.riding ? player : null, dt);
    // tell the rider why the train will not move
    const stuck = player === train && conductor && train.waiting && (keys.up || keys.down);
    if (stuck && !wasWaiting) hint(I18N.t('blocked'));
    wasWaiting = stuck;
    // shadows are drawn around whoever is being followed, so they stay sharp in a big city
    if (player && pillion) ridePillion();
    const followed = pillion || (cable.riding ? cable.rider : ferry.sailing ? boat : cranes.riding ? rider : player);
    const focus = followed || null;
    const reach = focus ? 100 : 520, cx = focus ? focus.x : midX, cz = focus ? focus.z : midZ;
    if (sun.shadow.camera.right !== reach) {
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach });
      sun.shadow.camera.updateProjectionMatrix();
    }
    sun.position.x += cx; sun.position.z += cz; const cy = focus ? focus.y || 0 : 0;
    sun.position.y += cy; sun.target.position.set(cx, cy, cz);
    for (const f of animations) f(dt);
    sounds(dt);
    cranes.update(dt);
    cable.update(dt);
    runFlights(dt);
    ferry.update(dt);
    moveFriend(dt);
    if (NET.quiet !== wasQuiet) { wasQuiet = NET.quiet; if (wasQuiet) hint(I18N.t('friendAway')); }
    markPlanes();
    if (player) {
      if (pillion) {
        // the friend drives
      } else if (cable.riding) {
        // the line never stops, not even while the map is open
        const to = cable.step();
        if (to !== null) leaveCable(to);
      } else if (chart.open) {
        // you are reading the map: whatever you drive holds still
      } else if (cranes.riding) {
        const done = cranes.step(dt);
        if (done) putDown(); else hang();
      } else if (ferry.sailing) {
        const port = ferry.step(dt);
        if (port) land(port); else aboard();
      } else if (player === ethan) walk(dt); else if (player.heli) hover(player, dt); else if (player.plane) fly(player, dt); else if (player !== train) {
        // on the grid nobody moves until the count is over
        if (duel.phase !== 'count') drive(player, dt);
        timeLap(player, dt);
      }
      if (!fleet.includes(player) && !$('lap').hidden) { stopLap(); showLap(false); }
      runDuel(dt); hazards.update(dt);
      updateDoor();
      seatPeople(); movePets(dt);
      tellFriend(dt);
      recentre(dt);
      navigate(followed, dt);
      ring.visible = view === 'bird';
      marker.visible = view === 'bird' && covered(followed.x, followed.z, followed.y || 0);
      if (marker.visible) marker.position.set(followed.x, 1, followed.z);
      if (!chart.open) renderer.render(scene, aim(followed, dt));
    } else {
      seatPeople(); movePets(dt);
      tellFriend(dt);
      spin += dt * .08;
      chase.position.set(midX + Math.sin(spin) * 260, 170, midZ + Math.cos(spin) * 260); chase.lookAt(midX, 0, midZ);
      renderer.render(scene, chase);
    }
  });

  // keeps the game installable and playable offline (not possible from a file:// page)
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});

  window.toycity = { cpu, crossings, get pillion() { return pillion; }, hazards, keys, pet, friendPet, duel, race, friend, cable, chart, get camera() { return { swing, tilt, panX, panZ }; }, liner, topAt, scene, planes, surface, cranes, setTarget, get path() { return path; }, ferry, get trainD() { return trainD; }, get conductor() { return conductor; }, setTrain: f => { trainD = f * trackLength; }, train, get player() { return player; }, inSea, ground, wagons, get hour() { return hour; }, setTime: h => { hour = h; }, fleet, ethan, solids, onRoad };
})();
