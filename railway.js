// The interstate railway: one long line through Toy City, Coral Bay, Sunset Mesa, past the volcano and the race mountain, through
// Pine Pass and round Snow York, and back. It runs on the ground in the country, and raised over the sea, the highways and
// along the water of the two big cities. Positions are "rug pixels" (10 px = 1 world unit); heights and distances along it are world units.
const RAILWAY = (() => {
  // once round, the way the trains go
  const WAY = [
    // Toy City: out of the tunnel, over the rug and along the south coast
    [1870,30],[1785,118],[1680,210],[1590,370],[1525,560],[1515,720],[1555,880],[1690,1000],[1860,1080],[2060,1180],[2150,1380],[2170,1700],[2100,1900],[1850,2140],[1300,2150],[700,2150],[0,2170],
    // over the sea to Coral Bay, along its north shore and down the channel behind the beach
    [-400,2190],[-640,2280],[-770,2480],[-840,2800],[-880,3300],[-900,4000],[-895,4700],[-890,5180],[-800,5480],[-620,5630],[-400,5665],[-180,5630],[30,5545],[250,5505],[600,5500],[1050,5500],[1350,5550],[1520,5720],[1570,6000],[1575,6400],[1575,7400],[1575,8400],[1580,9000],[1630,9450],[1790,9850],[2080,10170],[2500,10335],[3000,10355],
    // Sunset Mesa: over the highway, between the red rocks and past the old western town
    [3600,10350],[4150,10335],[4550,10260],[4850,10110],[5060,9880],[5150,9640],[5340,9450],[5700,9380],[6000,9230],[6300,9075],[6650,9010],[6930,8890],[7070,8680],[7100,8420],[7100,8050],
    // over the sea to the volcano, then between the farms and the race mountain
    [7100,7600],[7100,7100],[7070,6800],[6940,6560],[6690,6355],[6380,6070],[6100,5850],[5930,5600],[5880,5300],[5880,4900],[5890,4400],[5910,3900],[5930,3400],[5900,2850],[5740,2250],[5520,1750],[5360,1350],[5265,1000],[5110,640],[5010,250],[4985,-120],[4995,-520],[5060,-950],[5220,-1450],[5480,-1950],[5850,-2400],[6450,-2900],[7050,-3180],[7550,-3270],[7900,-3420],[8100,-3720],[8180,-4150],[8240,-4700],
    // over the sea to Pine Pass
    [8260,-5300],[8260,-5900],[8240,-6400],[8110,-6800],[7830,-7000],[7400,-7040],[6900,-6995],[6400,-7050],[5800,-7150],[5200,-7290],[4700,-7390],[4200,-7410],[3750,-7440],
    // round Snow York: up its east side, between the city and its airport, and down along the old piers
    [3450,-7520],[3290,-7720],[3240,-8000],[3240,-8600],[3240,-9300],[3225,-9850],[3080,-10150],[2780,-10255],[2200,-10260],[1200,-10260],[0,-10260],[-1200,-10260],[-1800,-10240],[-2120,-10110],[-2255,-9850],[-2275,-9400],[-2275,-8400],[-2275,-7400],[-2275,-6400],[-2275,-5600],
    // over the sea and home again, past the stadium and through the hills
    [-2275,-4600],[-2275,-3900],[-2260,-3300],[-2235,-2700],[-2190,-2200],[-2130,-1750],[-2000,-1350],[-1780,-1030],[-1450,-870],[-1000,-800],[-620,-660],[-430,-440],[-335,-265],[-170,-195],[30,-190],[450,-190],[1300,-190],[1650,-120],[1765,-42],
  ];
  // how high it runs, near these places in this order; an even slope between each and the next
  const HIGH = [
    [1850,2140,0],[1520,2150,9],[480,2155,9],[150,2165,0],                                    // over the south of the rug
    [-520,2220,0],[-860,3000,8],[-890,3700,10.5],[-900,4350,10.5],[-880,5050,8.5],             // higher where the ferries pass, lower under the express
    [4400,10300,8.5],[5080,9850,8.5],[5700,9380,0],                                            // down after the highway
    [7100,8340,0],[7100,7800,8.3],[7100,7560,8.3],[7100,7380,10.3],[7100,7080,10.3],[6420,6100,0],
    [5888,4450,0],[5925,3640,8.5],[5915,3000,8.5],[5740,2250,0],
    [8110,-3750,0],[8250,-5050,10.4],[8260,-5620,10.4],[8260,-5900,8.3],[8245,-6330,8.3],[8020,-6890,0],
    [5750,-7160,0],[4950,-7345,8.5],[2850,-10240,8.5],[2150,-10260,0],[-1150,-10260,0],[-2050,-10150,8.5],[-2275,-4750,8.5],[-2275,-4250,10.4],[-2275,-3750,10.4],[-2262,-3300,8.5],[-2240,-2750,8.5],[-2140,-1800,0],
  ];
  // the stations: where, on which side of the line (1: to the left of the way the trains go), and under what name
  const HALTS = [
    { at: [1826,1064], side: 1, key: 'garden' }, { at: [-215,2181], side: 1, key: 'beach' }, { at: [1575,8090], side: -1, key: 'coral' }, { at: [6560,9020], side: 1, key: 'mesa' },
    { at: [5880,4850], side: -1, key: 'volcano' }, { at: [5290,1090], side: -1, key: 'race' }, { at: [7000,-3160], side: 1, key: 'motocross' }, { at: [7200,-7030], side: -1, key: 'pinepass' }, { at: [300,-10260], side: 1, key: 'snowyork' }, { at: [-2275,-8130], side: 1, key: 'piers' },
    { at: [-2250,-3020], side: 1, key: 'stadium' }, { at: [-1150,-815], side: -1, key: 'hills' }, { at: [502,-190], side: -1, key: 'downtown' },
  ];
  const TRAINS = 7, FAST = 46, PULL = 6;

  // ---------- the line, measured ----------
  // once round at every unit of its length: where, how high, and how fast a train may go there
  const line = (() => {
    const curve = new THREE.CatmullRomCurve3(WAY.map(([x, y]) => new THREE.Vector3(x, 0, y)), true, 'centripetal'), rough = [], v = new THREE.Vector3(), M = WAY.length * 60; let far = 0;
    for (let i = 0; i <= M; i++) { curve.getPoint(i / M % 1, v); if (i) far += Math.hypot(v.x - rough[i - 1][0], v.z - rough[i - 1][1]); rough.push([v.x, v.z, far]); }
    const long = far / 10, N = Math.round(long), x = new Float32Array(N), y = new Float32Array(N), h = new Float32Array(N), top = new Float32Array(N);
    for (let i = 0, j = 0; i < N; i++) { const d = i / N * far; while (rough[j + 1][2] < d) j++; const a = rough[j], b = rough[j + 1], t = (d - a[2]) / (b[2] - a[2] || 1); x[i] = a[0] + (b[0] - a[0]) * t; y[i] = a[1] + (b[1] - a[1]) * t; }
    return { long, N, x, y, h, top };
  })();
  const { long, N, x: X, y: Y, h: H, top: T } = line, wrap = i => ((i % N) + N) % N;
  // the nearest place on the line, in units along it
  const nearest = ([px, py]) => { let best = 0, least = Infinity; for (let i = 0; i < N; i++) { const d = (X[i] - px) ** 2 + (Y[i] - py) ** 2; if (d < least) { least = d; best = i; } } return best; };
  {
    const marks = HIGH.map(q => [nearest(q), q[2]]), raw = new Float32Array(N);
    marks.forEach(([a, from], k) => { const [b, to] = marks[(k + 1) % marks.length], n = wrap(b - a); for (let i = 0; i <= n; i++) raw[wrap(a + i)] = from + (to - from) * i / (n || 1); });
    for (let i = 0; i < N; i++) { let sum = 0; for (let k = -7; k <= 7; k++) sum += raw[wrap(i + k)]; H[i] = sum / 15 < .05 ? 0 : sum / 15; }
    // slower in tight bends, and braking in time for them
    for (let i = 0; i < N; i++) { const a = wrap(i - 8), b = wrap(i + 8), one = Math.atan2(X[i] - X[a], Y[i] - Y[a]), two = Math.atan2(X[b] - X[i], Y[b] - Y[i]), bend = Math.abs(Math.atan2(Math.sin(two - one), Math.cos(two - one))) / 8; T[i] = Math.min(FAST, Math.max(16, Math.sqrt(13 / Math.max(bend, 1e-4)))); }
    for (let i = 2 * N; i > 0; i--) { const a = wrap(i - 1), b = wrap(i); T[a] = Math.min(T[a], Math.sqrt(T[b] ** 2 + 2 * PULL)); }
  }
  // somewhere between two of those places
  const mix = (A, d) => { const f = ((d / long) % 1 + 1) % 1 * N, i = Math.floor(f) % N, t = f - Math.floor(f); return A[i] + (A[(i + 1) % N] - A[i]) * t; };
  const high = d => mix(H, d), top = d => mix(T, d);
  // where the line is at a distance along it, in world units
  const at = (d, out = new THREE.Vector3()) => out.set(MAP.wx(mix(X, d)), 0, MAP.wz(mix(Y, d)));

  // ---------- what is near it ----------
  const SQUARE = 300, squares = new Map(), key = (i, j) => i * 4096 + j;
  for (let i = 0; i < N; i++) { const k = key(Math.floor(X[i] / SQUARE), Math.floor(Y[i] / SQUARE)); if (squares.has(k)) squares.get(k).push(i); else squares.set(k, [i]); }
  // the nearest place on the line within about 300 px: { i, off: how far it is, h: how high }, or null
  function near(px, py) {
    let best = -1, least = SQUARE * SQUARE; const a = Math.floor(px / SQUARE), b = Math.floor(py / SQUARE);
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const all = squares.get(key(i, j)); if (all) for (const k of all) { const d = (X[k] - px) ** 2 + (Y[k] - py) ** 2; if (d < least) { least = d; best = k; } } }
    return best < 0 ? null : { i: best, off: Math.sqrt(least), h: H[best] };
  }
  const off = (px, py) => { const q = near(px, py); return q ? q.off : Infinity; };
  const height = (px, py) => { const q = near(px, py); return q ? q.h : 0; };
  // the whole line as points [x, y, height], this many units apart
  const dots = (step = 1) => { const n = Math.round(long / step); return Array.from({ length: n }, (_, k) => { const i = Math.round(k * N / n) % N; return [X[i], Y[i], H[i]]; }); };
  // what stays clear of it: everything on the ground where it is low, and what would stand in its way where it is raised
  const clear = (px, py, room = 0) => off(px, py) > 42 + room;

  const halts = HALTS.map(q => ({ ...q, d: nearest(q.at) / N * long })), raised = h => high(h.d) > 2;
  // the line beside the platforms, where more room is wanted
  const yards = halts.flatMap(h => Array.from({ length: 11 }, (_, k) => { const d = h.d - 15 + k * 3; return [mix(X, d), mix(Y, d)]; }));

  // ---------- painting ----------
  // over the roads, as level crossings; nothing where it runs raised
  function paint(ctx, [x0, y0, x1, y1]) {
    const line = (w, color, dash = []) => {
      ctx.beginPath(); let on = false;
      for (let i = 0; i <= N; i += 2) { const k = i % N, x = X[k], y = Y[k]; if (H[k] >= .6 || x < x0 - 100 || x > x1 + 100 || y < y0 - 100 || y > y1 + 100) { on = false; continue; } if (on) ctx.lineTo(x, y); else ctx.moveTo(x, y); on = true; }
      ctx.lineWidth = w; ctx.strokeStyle = color; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
    };
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; line(52, '#4d4a57'); line(40, '#b8c3a8');
    ctx.lineCap = 'butt'; line(84, '#6b6772', [7, 27]); ctx.lineCap = 'round';
  }

  // ---------- the raised track ----------
  // pillars(px, py): may one stand there? ground(x, z): how high the ground is
  function build(scene, { pillars, ground }) {
    const mats = new Map(), mat = c => mats.get(c) || mats.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c), box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const wx = MAP.wx, wz = MAP.wz, dir = i => { const a = wrap(i - 2), b = wrap(i + 2), x = X[b] - X[a], z = Y[b] - Y[a], l = Math.hypot(x, z); return [x / l, z / l]; };
    const open = (i, side) => halts.some(h => h.side === -side && Math.abs(((i / N * long - h.d) % long + long * 1.5) % long - long / 2) < 12.5);   // no side wall at a platform
    const up = i => H[wrap(i)] > .12;
    // [two corners: to the right of the line and up], colour, and the side it belongs to
    const SHAPE = [[[-3.5,-.8],[-3.5,0],0x8f8a7e],[[-3.5,0],[3.5,0],0xa9a294],[[3.5,0],[3.5,-.8],0x8f8a7e],[[3.5,-.8],[-3.5,-.8],0x77736a],
      ...[-1.8, 1.8].flatMap(r => [[[r-.15,0],[r-.15,.35],0x3f3c48],[[r-.15,.35],[r+.15,.35],0x6a6676],[[r+.15,.35],[r+.15,0],0x3f3c48]]),
      ...[-1, 1].flatMap(s => [[[s*3.3-.18,0],[s*3.3-.18,.75],0x8c877b,s],[[s*3.3-.18,.75],[s*3.3+.18,.75],0xb4ae9f,s],[[s*3.3+.18,.75],[s*3.3+.18,0],0x8c877b,s]])];
    const look = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), tint = new THREE.Color(), PART = 90, STEP = 3;
    for (let k = 0; k < N; k += PART) {
      const pos = [], col = [], idx = [], rings = []; for (let i = k; i < Math.min(N, k + PART); i += STEP) rings.push([i, Math.min(N, Math.min(k + PART, i + STEP))]);
      for (const [a, b, c, side] of SHAPE) { tint.set(c); for (const [i, j] of rings) { if (!up(i) && !up(j)) continue; if (side && (open(i, side) || open(j, side))) continue; const from = pos.length / 3; for (const e of [i, j]) { const w = wrap(e), [dx, dz] = dir(e); for (const [o, h] of [a, b]) { pos.push(wx(X[w]) - dz * o, H[w] + h, wz(Y[w]) + dx * o); col.push(tint.r, tint.g, tint.b); } } idx.push(from, from + 2, from + 1, from + 1, from + 2, from + 3); } }
      if (!idx.length) continue;
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const o = new THREE.Mesh(geo, look); o.castShadow = o.receiveShadow = true; o.userData.moves = true; scene.add(o);
    }
    const m = new THREE.Matrix4(), turn = new THREE.Quaternion(), spot = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), euler = new THREE.Euler(0, 0, 0, 'YXZ');
    const many = (geo, c, list, put) => { if (!list.length) return; const AT = 120; for (let k = 0; k < list.length; k += AT) { const some = list.slice(k, k + AT), o = new THREE.InstancedMesh(geo, mat(c), some.length); some.forEach((q, i) => o.setMatrixAt(i, put(q))); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); scene.add(o); } };
    // the sleepers
    const beds = []; for (let i = 0; i < N; i += 3) if (up(i)) beds.push(i);
    many(box(5.4, .16, .7), 0x6b6772, beds, i => { const [dx, dz] = dir(i), a = H[wrap(i - 2)], b = H[wrap(i + 2)]; euler.set(-Math.atan((b - a) / 4), Math.atan2(dx, dz), 0); return m.compose(spot.set(wx(X[i]), H[i] + .06, wz(Y[i])), turn.setFromEuler(euler), one); });
    // pillars, where there is room for one
    const feet = []; let last = -99;
    for (let i = 0; i < N; i++) { if (H[i] < 3.5) { last = Math.min(last, i - 9); continue; } if (i - last < 20 || !pillars(X[i], Y[i])) continue; last = i; const x = wx(X[i]), z = wz(Y[i]), [dx, dz] = dir(i); feet.push({ x, z, yaw: Math.atan2(dx, dz), h: H[i], y: ground(x, z) - 1.5, r: 1.3 }); }
    many(box(2.2, 1, 1.7), 0x9a958a, feet, f => m.compose(spot.set(f.x, (f.y + f.h - .8) / 2, f.z), turn.setFromEuler(euler.set(0, f.yaw, 0)), one.clone().set(1, f.h - .8 - f.y, 1)));
    many(box(5.6, .9, 2), 0x8c877b, feet, f => m.compose(spot.set(f.x, f.h - 1.2, f.z), turn.setFromEuler(euler.set(0, f.yaw, 0)), one));
    return feet.map(f => ({ x: f.x, z: f.z, r: f.r }));
  }

  return { WAY, long, TRAINS, FAST, PULL, at, high, top, near, off, height, dots, clear, halts, yards, raised, paint, build };
})();
