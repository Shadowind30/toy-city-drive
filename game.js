(() => {
  const $ = id => document.getElementById(id);
  const store = {
    get: k => { try { return localStorage.getItem('toycity:' + k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem('toycity:' + k, v); } catch {} },
  };

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true }); }
  catch { document.querySelector('#select p').textContent = 'This browser could not start 3D graphics (WebGL).'; return; }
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
  scene.add(sun);

  // the rug
  const scale = renderer.capabilities.maxTextureSize >= 4096 ? 2 : 1;
  const paintCanvas = document.createElement('canvas');
  paintCanvas.width = MAP.W * scale; paintCanvas.height = MAP.H * scale;
  const paint = paintCanvas.getContext('2d');
  paint.scale(scale, scale); MAP.paint(paint);
  const texture = new THREE.CanvasTexture(paintCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const halfW = MAP.W / 20, halfH = MAP.H / 20;
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, halfH * 2), new THREE.MeshLambertMaterial({ map: texture }));
  rug.rotation.x = -Math.PI / 2; rug.receiveShadow = true; scene.add(rug);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshLambertMaterial({ color: 0x9a7a5c }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.3; scene.add(floor);

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = MAP.W / 4; maskCanvas.height = Math.ceil(MAP.H / 4);
  const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
  mctx.scale(.25, .25); MAP.mask(mctx);
  const maskData = mctx.getImageData(0, 0, maskCanvas.width, maskCanvas.height).data;
  const onRoad = (x, z) => {
    const i = Math.floor((x * 10 + MAP.W / 2) / 4), j = Math.floor((z * 10 + MAP.H / 2) / 4);
    return i >= 0 && j >= 0 && i < maskCanvas.width && j < maskCanvas.height && maskData[(j * maskCanvas.width + i) * 4] > 127;
  };

  const { solids, glow } = MAP.build(scene);
  const sky = DAYNIGHT.make(scene, sun, hemi, glow);
  // the game starts at 8 in the morning and remembers the time
  const saved = parseFloat(store.get('time'));
  let hour = saved >= 0 && saved < 24 ? saved : 8, saveIn = 0;

  // all ten cars sit on their spots; the chosen one is driven, the rest are parked
  const fleet = CARS.list.map(info => {
    const mesh = CARS.make(info);
    scene.add(mesh);
    const [px, py, deg] = info.spot;
    const home = { x: MAP.wx(px), z: MAP.wz(py), yaw: Math.PI - deg * Math.PI / 180 };
    return { info, mesh, home, x: home.x, z: home.z, yaw: home.yaw, v: 0, steer: 0 };
  });
  const place = c => { c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.yaw; };
  fleet.forEach(place);

  // ---------- cameras ----------
  const chase = new THREE.PerspectiveCamera(62, 1, .5, 900);
  const bird = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600);
  bird.up.set(0, 0, -1);
  let view = store.get('view') === 'bird' ? 'bird' : 'chase';
  let whole = store.get('whole') === '1';
  const eye = new THREE.Vector3(), look = new THREE.Vector3();
  let snap = true;

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    chase.aspect = innerWidth / innerHeight;
    chase.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  // the camera sits closer to Ethan than to a car
  function aim(who, dt) {
    const car = who, walking = who === ethan;
    if (view === 'chase') {
      const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
      const back = walking ? 11 : 20, ahead = walking ? 4 : 9;
      const want = new THREE.Vector3(car.x - fx * back, walking ? 9 : 15, car.z - fz * back);
      const at = new THREE.Vector3(car.x + fx * ahead, walking ? 2.5 : 1, car.z + fz * ahead);
      const k = snap ? 1 : 1 - Math.exp(-dt * 6);
      eye.lerp(want, k); look.lerp(at, k); snap = false;
      chase.position.copy(eye); chase.lookAt(look);
      return chase;
    }
    const a = innerWidth / innerHeight;
    let w, h, x = car.x, z = car.z;
    if (whole) {
      // keep the rug clear of the buttons
      h = Math.max(halfH * 2 * 1.3, halfW * 2 * 1.04 / a); w = h * a; x = 0; z = 0;
    } else {
      const short = walking ? 48 : 90;
      w = a < 1 ? short : short * a; h = w / a;
      // stop at the edge of the rug
      const clamp = (v, lim) => lim <= 0 ? 0 : Math.max(-lim, Math.min(lim, v));
      x = clamp(x, halfW - w / 2 + 8); z = clamp(z, halfH - h / 2 + 18);
    }
    Object.assign(bird, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 });
    bird.updateProjectionMatrix();
    bird.position.set(x, 300, z); bird.lookAt(x, 0, z);
    return bird;
  }

  // ---------- driving ----------
  const keys = { up: false, down: false, left: false, right: false };
  const clearKeys = () => {
    for (const k in keys) keys[k] = false;
    held.clear();
    document.querySelectorAll('[data-k]').forEach(b => b.classList.remove('on'));
  };
  const held = new Set();
  const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  addEventListener('keydown', e => {
    if (!player) return;
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
    else if (e.code === 'KeyC' && !e.repeat) toggleView();
    else if (e.code === 'KeyR') reset();
    else if (e.code === 'KeyE' && !e.repeat) useDoor();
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
  const RAD = 2.3, ENDS = [2.4, -2.4];
  function collide(car) {
    let hit = false;
    for (const end of ENDS) {
      const cx = car.x + Math.sin(car.yaw) * end, cz = car.z + Math.cos(car.yaw) * end;
      const push = (px, pz, min) => {
        const dx = cx - px, dz = cz - pz, d = Math.hypot(dx, dz);
        if (d >= min || d === 0) return;
        car.x += dx / d * (min - d); car.z += dz / d * (min - d); hit = true;
      };
      for (const s of solids) {
        if (s.r !== undefined) push(s.x, s.z, s.r + RAD);
        else push(Math.max(s.x - s.hx, Math.min(cx, s.x + s.hx)), Math.max(s.z - s.hz, Math.min(cz, s.z + s.hz)), RAD);
      }
      for (const o of fleet) if (o !== car)
        for (const oe of ENDS) push(o.x + Math.sin(o.yaw) * oe, o.z + Math.cos(o.yaw) * oe, RAD + 2.1);
    }
    car.x = Math.max(-halfW + 3, Math.min(halfW - 3, car.x));
    car.z = Math.max(-halfH + 3, Math.min(halfH - 3, car.z));
    return hit;
  }

  function drive(car, dt) {
    const i = car.info, max = i.speed * (onRoad(car.x, car.z) ? 1 : .5);
    if (keys.up) car.v += i.accel * (car.v < 0 ? 2.5 : 1) * dt;
    else if (keys.down) car.v -= i.accel * (car.v > 0 ? 2.5 : .7) * dt;
    else car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), 14 * dt);
    if (car.v > max) car.v = Math.max(max, car.v - 50 * dt);
    car.v = Math.max(car.v, -max * .4);
    const want = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    car.steer += (want - car.steer) * (1 - Math.exp(-dt * 12));
    car.yaw += car.steer * i.turn * Math.max(-1, Math.min(1, car.v / 16)) * (1 - .3 * Math.abs(car.v) / i.speed) * dt;
    car.x += Math.sin(car.yaw) * car.v * dt;
    car.z += Math.cos(car.yaw) * car.v * dt;
    if (collide(car)) car.v *= Math.exp(-dt * 8);
    place(car);
    const u = car.mesh.userData;
    for (const w of u.wheels) w.rotation.x += car.v * dt / 1.05;
    for (const p of u.front) p.rotation.y = car.steer * .45;
  }

  // ---------- on foot ----------
  const ethan = { mesh: ETHAN.make(), x: 0, z: 0, yaw: 0, stride: 0, swing: 0 };
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.1, 28), new THREE.MeshBasicMaterial({ color: 0xffcf33, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .15; ethan.mesh.add(ring);
  ethan.mesh.visible = false; scene.add(ethan.mesh);
  let lastCar = null;

  const BODY = .9;
  // pushes a walker out of everything solid; says whether it touched anything
  function bump(o) {
    let hit = false;
    const push = (px, pz, min) => {
      const dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz);
      if (d >= min || d === 0) return;
      o.x += dx / d * (min - d); o.z += dz / d * (min - d); hit = true;
    };
    for (const s of solids) {
      if (s.r !== undefined) push(s.x, s.z, s.r + BODY);
      else push(Math.max(s.x - s.hx, Math.min(o.x, s.x + s.hx)), Math.max(s.z - s.hz, Math.min(o.z, s.z + s.hz)), BODY);
    }
    for (const c of fleet) for (const e of ENDS) push(c.x + Math.sin(c.yaw) * e, c.z + Math.cos(c.yaw) * e, RAD + BODY);
    const x = Math.max(-halfW + 1, Math.min(halfW - 1, o.x)), z = Math.max(-halfH + 1, Math.min(halfH - 1, o.z));
    if (x !== o.x || z !== o.z) hit = true;
    o.x = x; o.z = z;
    return hit;
  }
  const placeEthan = () => { ethan.mesh.position.set(ethan.x, 0, ethan.z); ethan.mesh.rotation.y = ethan.yaw; };

  function walk(dt) {
    const go = keys.up ? 1 : keys.down ? -.6 : 0, turn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    ethan.yaw += turn * 2.8 * dt;
    ethan.x += Math.sin(ethan.yaw) * go * 10 * dt;
    ethan.z += Math.cos(ethan.yaw) * go * 10 * dt;
    bump(ethan);
    if (go) ethan.stride += dt * 10 * go;
    ethan.swing += ((go ? Math.sin(ethan.stride) : 0) - ethan.swing) * (1 - Math.exp(-dt * 14));
    ETHAN.pose(ethan.mesh, ethan.swing);
    placeEthan();
  }

  // the car Ethan is standing next to, if any
  function nearCar() {
    let best = null, gap = RAD + BODY + 2.2;
    for (const c of fleet) for (const e of ENDS) {
      const d = Math.hypot(ethan.x - c.x - Math.sin(c.yaw) * e, ethan.z - c.z - Math.cos(c.yaw) * e);
      if (d < gap) { gap = d; best = c; }
    }
    return best;
  }

  // Ethan gets out on the left if there is room, otherwise on another side
  function stepOut(car) {
    const f = [Math.sin(car.yaw), Math.cos(car.yaw)], left = [f[1], -f[0]];
    const sides = [[left, 4], [left.map(v => -v), 4], [f.map(v => -v), 7.5], [f, 7.5], [left, 7], [left.map(v => -v), 7]];
    const spots = sides.map(([d, n]) => ({ x: car.x + d[0] * n, z: car.z + d[1] * n }));
    const free = spots.find(s => !bump({ ...s }));
    const spot = free || spots[0];
    if (!free) bump(spot);
    Object.assign(ethan, spot, { yaw: car.yaw, stride: 0, swing: 0 });
    ETHAN.pose(ethan.mesh, 0); placeEthan();
    ethan.mesh.visible = true;
  }

  // one button: get off while nearly stopped, get on when beside a car
  let offer = null;
  function updateDoor() {
    const car = !player ? null : player === ethan ? nearCar() : Math.abs(player.v) < 4 ? player : null;
    const text = !car ? '' : player === ethan ? '🚗 Get on ' + car.info.name : '🚶 Get off';
    offer = car;
    if ($('door').textContent !== text) $('door').textContent = text;
    $('door').hidden = !car;
  }
  function useDoor() {
    updateDoor();
    if (!offer) return;
    if (player === ethan) {
      player = offer; ethan.mesh.visible = false; store.set('car', fleet.indexOf(player));
    } else {
      lastCar = player; player.v = 0; player.steer = 0;
      for (const p of player.mesh.userData.front) p.rotation.y = 0;
      stepOut(player); player = ethan;
    }
    snap = true; updateDoor();
  }
  $('door').onclick = useDoor;

  // ---------- screens ----------
  let player = null;

  function labels() {
    $('cam').textContent = view === 'chase' ? '🎥 Bird view' : '🎥 3D view';
    $('zoom').hidden = view === 'chase';
    $('zoom').textContent = whole ? '🔍 Car' : '🗺 Map';
  }
  function toggleView() { view = view === 'chase' ? 'bird' : 'chase'; store.set('view', view); snap = true; labels(); }
  function reset() {
    if (!player) return;
    if (player === ethan) stepOut(lastCar);
    else { Object.assign(player, player.home, { v: 0, steer: 0 }); place(player); }
    snap = true;
  }
  function start(n) {
    player = fleet[n]; ethan.mesh.visible = false; store.set('car', n); clearKeys(); snap = true;
    $('select').hidden = true; $('hud').hidden = false; labels();
  }
  function choose() {
    if (player) { player.v = 0; player = null; }
    ethan.mesh.visible = false; updateDoor();
    clearKeys();
    const last = store.get('car');
    [...$('cars').children].forEach((b, n) => b.classList.toggle('last', String(n) === last));
    $('select').hidden = false; $('hud').hidden = true;
  }
  $('cam').onclick = toggleView;
  $('zoom').onclick = () => { whole = !whole; store.set('whole', whole ? '1' : '0'); labels(); };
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
  const noFull = () => hint('This browser has no fullscreen. On iPhone: Share → Add to Home Screen, then open the game from there.');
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
    r.dispose(); r.forceContextLoss();
  }
  choose();

  // behind the menu the camera circles the city
  let prev = performance.now(), spin = 0;
  renderer.setAnimationLoop(now => {
    const real = Math.max(0, Math.min(1, (now - prev) / 1000)), dt = Math.min(.05, real); prev = now;
    // the clock follows real time even when frames are slow
    hour = (hour + real / 60) % 24;
    if ((saveIn -= real) < 0) { saveIn = 2; store.set('time', hour.toFixed(3)); }
    const label = DAYNIGHT.text(hour);
    if ($('clock').textContent !== label) $('clock').textContent = label;
    sky.apply(hour, player && player !== ethan ? player : null, dt);
    if (player) {
      if (player === ethan) walk(dt); else drive(player, dt);
      updateDoor();
      ring.visible = view === 'bird';
      renderer.render(scene, aim(player, dt));
    } else {
      spin += dt * .08;
      chase.position.set(Math.sin(spin) * 140, 95, Math.cos(spin) * 140); chase.lookAt(0, 0, 0);
      renderer.render(scene, chase);
    }
  });

  // keeps the game installable and playable offline (not possible from a file:// page)
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});

  window.toycity = { setTime: h => { hour = h; }, fleet, ethan, solids, onRoad };
})();
