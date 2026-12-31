// The mountain east of the countryside, a race course from its foot to its summit and back. One closed circuit runs
// over it on its own terrace, with a public ring road round the foot and a tunnel straight through underneath.
// Positions are "rug pixels" (10 px = 1 world unit).
const MOUNTAIN = (() => {
  const CX = 8400, CY = 0;
  const FOOT = 2600, CREST = 700, HIGH = 110; // foot radius, radius where full height is reached, height (world units)
  const ROAD = 180, EDGE = 135;               // width of the track, three lanes, and how far from its middle the barriers stand
  const BANK = 140;                           // how wide the slope beside the track is
  const LINK = 90, LINKEDGE = 72;             // the same for the lanes between the ring road and the track
  const clamp = v => Math.max(0, Math.min(1, v)), ease = v => { const t = clamp(v); return t * t * (3 - 2 * t); };

  // ---------- the circuit ----------
  // corner by corner from the finish line: [east of the middle, south of it, height]
  const corners = [[0,2230,8],[700,2230,8],[1250,2030,9],[1720,1560,13],[1930,1000,17],[2210,450,20],[2210,-150,23],[2010,-660,26],[1850,-1200,27],[1350,-1750,28],[700,-2130,30],
    [120,-2230,33],[-220,-2040,37],[-150,-1720,43],[250,-1560,49],[850,-1400,56],[1330,-980,63],[1510,-450,70],[1440,-60,76],[1120,-80,81],[950,-420,86],[720,-780,91],[250,-1020,95],[-330,-980,98],
    [-760,-650,101],[-820,-120,104],[-660,280,107],[-300,350,109],[-70,110,110],[20,-190,110],[230,-400,110],[490,-270,110],[560,130,109],[430,570,105],[50,890,99],[-470,1010,92],
    [-1010,800,85],[-1290,350,78],[-1330,-150,72],[-1230,-680,66],[-1040,-1120,59],[-980,-1500,52],[-1230,-1720,46],[-1610,-1500,40],[-1800,-1000,35],[-1760,-480,31],[-2010,0,27],[-1980,500,23],
    [-1760,980,19],[-1690,1470,14],[-1270,1940,10],[-700,2230,8]];
  const loop = new THREE.CatmullRomCurve3(corners.map(([x, y, h]) => new THREE.Vector3(CX + x, h * 10, CY + y)), true, 'centripetal');
  loop.arcLengthDivisions = 2000;
  const LENGTH = loop.getLength(), COUNT = Math.round(LENGTH / 12);
  // evenly spaced points along the middle of the track: x, y, height and the way it runs
  const track = loop.getSpacedPoints(COUNT).slice(0, COUNT).map(v => ({ x: v.x, y: v.z, h: v.y / 10, edge: EDGE }));
  track.forEach((p, i) => {
    const a = track[(i + COUNT - 4) % COUNT], b = track[(i + 4) % COUNT];
    p.yaw = Math.atan2(b.x - a.x, b.y - a.y);
  });
  // how sharply it bends: positive to the left; one over the radius
  track.forEach((p, i) => {
    const a = track[(i + COUNT - 6) % COUNT].yaw, b = track[(i + 6) % COUNT].yaw;
    p.bend = Math.atan2(Math.sin(b - a), Math.cos(b - a)) / (12 * 12);
  });

  // the lanes in and out, either end of the finishing straight
  const links = [-1, 1].map(side => {
    const lane = new THREE.CatmullRomCurve3([[640,2230,8],[1010,2320,5],[1230,2400,1],[1375,2470,0]].map(([x, y, h]) => new THREE.Vector3(CX + side * x, h * 10, CY + y)));
    return lane.getSpacedPoints(70).map(v => ({ x: v.x, y: v.z, h: Math.max(0, v.y / 10), edge: LINKEDGE }));
  });

  // ---------- the lie of the land ----------
  // a plain cone with some lumps in it, cut and filled so that every road lies on a flat terrace
  const wild = (x, y) => {
    const t = HIGH * clamp((FOOT - Math.hypot(x - CX, y - CY)) / (FOOT - CREST));
    return t + Math.sin(x / 190) * Math.cos(y / 230) * 5 * clamp((t - 25) / 30);
  };
  // For each point of a grid: which bit of road is nearest, and how far outside its barriers the point is.
  const STEP = 20, REACH = 2660, N = REACH * 2 / STEP + 1;
  const beyond = new Float32Array(N * N).fill(1e6), nearest = new Int32Array(N * N).fill(-1), land = new Float32Array(N * N);
  const all = [...track, ...links.flat()];
  all.forEach((p, k) => {
    const gx = (p.x - CX + REACH) / STEP, gy = (p.y - CY + REACH) / STEP, far = 16;
    for (let j = Math.max(0, Math.ceil(gy - far)); j <= Math.min(N - 1, gy + far); j++) for (let i = Math.max(0, Math.ceil(gx - far)); i <= Math.min(N - 1, gx + far); i++) {
      const d = Math.hypot(i - gx, j - gy) * STEP - p.edge, at = j * N + i;
      if (d < beyond[at]) { beyond[at] = d; nearest[at] = k; }
    }
  });
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const at = j * N + i, h = wild(CX - REACH + i * STEP, CY - REACH + j * STEP);
    land[at] = nearest[at] < 0 ? h : all[nearest[at]].h + (h - all[nearest[at]].h) * ease((beyond[at] - 15) / BANK);
  }
  function height(x, y) {
    const gx = (x - CX + REACH) / STEP, gy = (y - CY + REACH) / STEP, i = Math.floor(gx), j = Math.floor(gy);
    if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return 0;
    const u = gx - i, v = gy - j, at = j * N + i;
    return (land[at] * (1 - u) + land[at + 1] * u) * (1 - v) + (land[at + N] * (1 - u) + land[at + N + 1] * u) * v;
  }
  // the nearest bit of road and how far outside its barriers a point is; null in the wild
  function road(x, y) {
    const i = Math.round((x - CX + REACH) / STEP), j = Math.round((y - CY + REACH) / STEP);
    if (i < 0 || j < 0 || i >= N || j >= N || nearest[j * N + i] < 0) return null;
    let best = null, out = Infinity;
    const k = nearest[j * N + i];
    for (let n = -4; n <= 4; n++) {
      const m = k < COUNT ? (k + n + COUNT) % COUNT : Math.max(COUNT, Math.min(all.length - 1, k + n)), p = all[m];
      const d = Math.hypot(x - p.x, y - p.y) - p.edge;
      if (d < out) { out = d; best = m; }
    }
    return { p: all[best], out, along: best < COUNT ? best / COUNT : null };
  }

  // a place on the circuit: how far round it (0 to 1) and how far to the left of its middle
  const spot = (along, off = 0) => {
    const p = track[((Math.round(along * COUNT) % COUNT) + COUNT) % COUNT];
    return { x: p.x + Math.cos(p.yaw) * off, y: p.y - Math.sin(p.yaw) * off, h: p.h, yaw: p.yaw };
  };

  // the same, but exactly there and not at the nearest sample; with how sharply the track bends
  const path = (along, off = 0) => {
    const at = along * COUNT, i = Math.floor(at), k = at - i, a = track[((i % COUNT) + COUNT) % COUNT], b = track[(((i + 1) % COUNT) + COUNT) % COUNT];
    const yaw = a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * k;
    return { x: a.x + (b.x - a.x) * k + Math.cos(yaw) * off, y: a.y + (b.y - a.y) * k - Math.sin(yaw) * off, h: a.h + (b.h - a.h) * k, yaw, bend: a.bend + (b.bend - a.bend) * k };
  };
  // where on the circuit a point is: how far round, and how far to the left of its middle; null off it
  function lane(x, y) {
    const r = road(x, y);
    if (!r || r.along === null || r.out > 0) return null;
    return { along: r.along, off: (x - r.p.x) * Math.cos(r.p.yaw) - (y - r.p.y) * Math.sin(r.p.yaw) };
  }

  // ---------- the meeting point ----------
  // a round yard outside the ring road, on the side of the city, where two players meet before a race
  const OUT = 156 * Math.PI / 180, from = r => [CX + Math.cos(OUT) * r, CY + Math.sin(OUT) * r];
  const meet = { x: from(3040)[0], y: from(3040)[1], r: 150 };

  // the pit beside it, where the seven race cars stand: [x, y, heading]
  const pit = n => [meet.x - 135 + n * 45, meet.y + 232, 0];

  // ---------- roads ----------
  const smooth = (list, every) => list.filter((_, i) => i % every === 0).map(p => [p.x, p.y]);
  const circuit = { quiet: 1, w: ROAD, p: [...smooth(track, 5), [track[0].x, track[0].y]] };
  const ringRoad = { kind: 'highway', w: 200, p: Array.from({ length: 133 }, (_, i) => { const a = i / 132 * Math.PI * 2, r = FOOT + 150; return [CX + Math.cos(a) * r, CY + Math.sin(a) * r]; }) };
  const roads = [circuit, ringRoad, ...links.map(l => ({ quiet: 1, w: LINK, p: [...smooth(l, 5), [l[70].x, l[70].y]] })),
    { quiet: 1, w: 100, p: [from(2750), from(2850), from(2950)] }, { quiet: 1, w: meet.r * 2, p: [from(3035), from(3040), from(3045)] },
    // the ways into the tunnel
    ...[-1, 1].map(side => ({ quiet: 1, w: 100, p: [[CX + side * FOOT, CY], [CX + side * (FOOT + 75), CY], [CX + side * (FOOT + 150), CY]] }))];
  CITY.roads.push(...roads,
    // from the green countryside
    { kind: 'highway', w: 210, p: [[4400,150],[5000,150],[5350,90],[5650,0]] },
    { w: 90, p: [[4800,-500],[5250,-640],[5550,-800],[5802,-900]] });

  const flat = CITY.height;
  CITY.height = (x, y) => Math.max(flat(x, y), height(x, y));

  // the wild side of the barriers: no driving there
  const cliff = (x, y) => {
    if (Math.hypot(x - CX, y - CY) > FOOT) return false;
    const r = road(x, y);
    return !r || r.out > 35;
  };
  // where a car `half` wide that has reached a barrier is put back to, or null if it has not
  function barrier(x, y, half) {
    if (Math.hypot(x - CX, y - CY) > FOOT) return null;
    const r = road(x, y);
    if (!r || r.out <= -half || r.out > 60) return null;
    const { p } = r, d = Math.hypot(x - p.x, y - p.y), k = (p.edge - half) / d;
    return [p.x + (x - p.x) * k, p.y + (y - p.y) * k];
  }
  // how far round the circuit a point on it is, 0 to 1 from the finish line; null anywhere else
  function lap(x, y) {
    const r = road(x, y);
    return r && r.out < 0 ? r.along : null;
  }

  // ---------- the tunnel ----------
  // straight under the summit at ground level, from the west side of the ring road to the east side
  const HALF = 55, MOUTH = 2400, ROOF = 9; // half width and reach of the covered part (rug px), height (world units)
  const inTunnel = (x, y, room = 0) => Math.abs(y - CY) < HALF + room && Math.abs(x - CX) < FOOT + 60;
  const covered = (x, y) => inTunnel(x, y) && Math.abs(x - CX) < MOUTH;
  const tunnel = [[CX - FOOT - 150, CY], ...Array.from({ length: 36 }, (_, i) => [CX - FOOT + i * FOOT * 2 / 35, CY]), [CX + FOOT + 150, CY]];

  // cuts the ground away where it would block the way in: at is a ground sheet, cx and cz where its middle is
  function carve(sheet, cx, cz, wx, wz) {
    const p = sheet.attributes.position, index = sheet.index.array, keep = [];
    for (let i = 0; i < index.length; i += 3) {
      const tri = [index[i], index[i + 1], index[i + 2]];
      const x = cx + (p.getX(tri[0]) + p.getX(tri[1]) + p.getX(tri[2])) / 3, z = cz - (p.getY(tri[0]) + p.getY(tri[1]) + p.getY(tri[2])) / 3;
      const low = Math.min(...tri.map(v => p.getZ(v))), high = Math.max(...tri.map(v => p.getZ(v)));
      const inStrip = Math.abs(z - wz(CY)) < HALF / 10 + 1.8 && Math.abs(x - wx(CX)) < FOOT / 10 + 2;
      if (!(inStrip && high > .3 && low < ROOF + 1)) keep.push(...tri);
    }
    sheet.setIndex(keep);
  }

  // ---------- painting ----------
  const bands = [[0, [156,198,134]], [.25, [132,170,112]], [.45, [160,150,118]], [.65, [150,150,156]], [.8, [222,228,236]], [1, [244,247,252]]];
  const colour = height => {
    const t = clamp(height);
    const i = Math.max(1, bands.findIndex(b => b[0] >= t)), [t0, c0] = bands[i - 1], [t1, c1] = bands[i];
    return c0.map((v, k) => v + (c1[k] - v) * clamp((t - t0) / (t1 - t0)));
  };
  let skin;
  function paint(ctx) {
    const R = FOOT + 40, step = 12;
    if (!skin) {
      skin = document.createElement('canvas');
      skin.width = skin.height = Math.ceil(R * 2 / step);
      const g = skin.getContext('2d'), img = g.createImageData(skin.width, skin.height);
      for (let j = 0; j < skin.height; j++) for (let i = 0; i < skin.width; i++) {
        const x = CX - R + (i + .5) * step, y = CY - R + (j + .5) * step, d = Math.hypot(x - CX, y - CY);
        if (d > R) continue;
        // steep ground is shaded, so that the levels stand out
        const shade = 1 - Math.min(.3, Math.hypot(height(x + 15, y) - height(x - 15, y), height(x, y + 15) - height(x, y - 15)) * .11);
        img.data.set([...colour(height(x, y) / HIGH).map(v => v * shade), 255], (j * skin.width + i) * 4);
      }
      g.putImageData(img, 0, 0);
    }
    ctx.drawImage(skin, CX - R, CY - R, skin.width * step, skin.height * step);
  }

  // painted over the ordinary tarmac: kerbs, a darker surface, the grid and the finish line
  function paintTrack(ctx) {
    const line = (off, from = 0, to = COUNT) => {
      ctx.beginPath();
      for (let i = from; i <= to; i++) { const p = track[(i + COUNT) % COUNT]; ctx.lineTo(p.x + Math.cos(p.yaw) * off, p.y - Math.sin(p.yaw) * off); }
    };
    ctx.save();
    ctx.lineCap = 'butt'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
    ctx.strokeStyle = '#54576a'; ctx.lineWidth = ROAD; line(0); ctx.stroke();
    ctx.strokeStyle = '#f4f4f4'; ctx.lineWidth = 5;
    for (const side of [-1, 1]) { line(side * (ROAD / 2 - 5)); ctx.stroke(); }
    // the three lanes, but for the starting grid
    ctx.strokeStyle = '#ffffff66'; ctx.lineWidth = 4; ctx.setLineDash([40, 50]);
    for (const side of [-1, 1]) { line(side * ROAD / 6, 12, COUNT - 45); ctx.stroke(); }
    ctx.setLineDash([]);
    // red and white kerbs on both sides of every corner
    for (let i = 0; i < COUNT; i++) {
      if (Math.abs(track[i].bend) < 1 / 700) continue;
      let to = i;
      while (to < COUNT && Math.abs(track[to].bend) >= 1 / 700) to++;
      for (const side of [-1, 1]) {
        ctx.lineWidth = 16; line(side * (ROAD / 2 + 4), i - 2, to + 2);
        ctx.strokeStyle = '#f4f2ea'; ctx.stroke(); ctx.strokeStyle = '#d8483c'; ctx.setLineDash([28, 28]); ctx.stroke(); ctx.setLineDash([]);
      }
      i = to;
    }
    const at = (i, off, draw) => { const p = track[(i + COUNT) % COUNT]; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(-p.yaw); ctx.translate(off, 0); draw(); ctx.restore(); };
    // now and then an arrow the way the race goes
    ctx.fillStyle = '#ffffff70';
    for (let i = 40; i < COUNT - 30; i += 90) at(i, 0, () => { ctx.beginPath(); ctx.moveTo(0, 42); ctx.lineTo(20, 8); ctx.lineTo(7, 8); ctx.lineTo(7, -36); ctx.lineTo(-7, -36); ctx.lineTo(-7, 8); ctx.lineTo(-20, 8); ctx.fill(); });
    ctx.fillStyle = '#f4f4f4';
    for (let n = 0; n < 8; n++) at(-4 - n * 4, n % 2 ? 28 : -28, () => { ctx.fillRect(-20, 0, 40, 4); ctx.fillRect(-20, -22, 4, 24); ctx.fillRect(16, -22, 4, 24); });
    // the meeting point: a chequered rim and a bay for each player
    ctx.save(); ctx.translate(meet.x, meet.y);
    ctx.fillStyle = '#54576a'; ctx.fillRect(-170, 182, 340, 100); ctx.fillStyle = '#f4f4f4'; for (let n = 0; n <= 7; n++) ctx.fillRect(-160 + n * 45, 192, 4, 80);
    for (let i = 0; i < 34; i++) for (const k of [0, 1]) { ctx.fillStyle = (i + k) % 2 ? '#17171b' : '#f4f4f4'; ctx.fillRect(-170 + i * 10, 282 + k * 8, 10, 8); }
    ctx.rotate(OUT);
    ctx.beginPath(); ctx.arc(0, 0, meet.r - 4, 0, 7); ctx.fillStyle = '#54576a'; ctx.fill();
    for (const [r, shift] of [[meet.r - 10, 0], [meet.r - 22, 1]]) for (let i = 0; i < 60; i++) {
      ctx.beginPath(); ctx.arc(0, 0, r, i * Math.PI / 30, (i + 1) * Math.PI / 30);
      ctx.strokeStyle = (i + shift) % 2 ? '#17171b' : '#f4f4f4'; ctx.lineWidth = 12; ctx.stroke();
    }
    for (const [side, color] of [[-1, '#ffcf33'], [1, '#35d0ff']]) {
      ctx.fillStyle = color + '55'; ctx.fillRect(-62, side * 48 - 32, 124, 64);
      ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.strokeRect(-62, side * 48 - 32, 124, 64);
    }
    ctx.restore();
    at(0, 0, () => { for (let c = -8; c < 8; c++) for (let r = 0; r < 3; r++) { ctx.fillStyle = (c + r) % 2 ? '#17171b' : '#f4f4f4'; ctx.fillRect(c * 11, r * 11, 11, 11); } });
    ctx.restore();
  }

  // ---------- 3D ----------
  function build(k) {
    const { add, box, cyl, cone, ball, circle, house, pine, wx, wz } = k;
    const H = CITY.height;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0, tries = 0; i < 420 && tries < 4000; tries++) {
      const a = rnd() * Math.PI * 2, r = rnd() * FOOT, x = CX + Math.cos(a) * r, y = CY + Math.sin(a) * r;
      const near = road(x, y);
      if (near && near.out < 45 || inTunnel(x, y, 90) || H(x, y) < 1 || Math.abs(x - CX) < 900 && y > CY + 1950) continue;
      i++;
      if (H(x, y) < HIGH * .65 && rnd() < .75) pine(x, y, .8 + rnd() * .7);
      else { const size = .7 + rnd() * 1.4; add(ball(size), H(x, y) > HIGH * .75 ? 0xe4e8f0 : 0x8f8a86, wx(x), H(x, y) + size * .2, wz(y)); }
    }
    // ---------- the race course ----------
    // a point beside the track: i along it, off to the left (rug pixels)
    const beside = (i, off) => { const p = track[(i + COUNT * 2) % COUNT]; return { x: p.x + Math.cos(p.yaw) * off, y: p.y - Math.sin(p.yaw) * off, h: p.h, yaw: p.yaw }; };
    const put = (geo, color, q, up, yaw = q.yaw || 0) => { const m = add(geo, color, wx(q.x), up, wz(q.y)); m.rotation.y = yaw; return m; };
    // barriers down both sides, left out where a lane joins
    for (const list of [track, ...links]) for (let i = 0; i < list.length - (list === track ? 0 : 5); i += 5) for (const side of [-1, 1]) {
      const a = list[i], b = list[(i + 5) % list.length], yaw = Math.atan2(b.x - a.x, b.y - a.y), off = side * (a.edge + 5);
      const x = (a.x + b.x) / 2 + Math.cos(yaw) * off, y = (a.y + b.y) / 2 - Math.sin(yaw) * off, near = road(x, y);
      if (near && near.out < -2 || Math.hypot(x - CX, y - CY) > FOOT) continue;
      const m = add(box(.6, 1.1, Math.hypot(b.x - a.x, b.y - a.y) / 10 * (1 + side * Math.abs(a.bend || 0) * 60) + .3), i % 10 ? 0xf4f2ea : 0xd8483c, wx(x), H(x, y) + .5, wz(y));
      m.rotation.y = yaw;
    }
    // arrow boards round the outside of the tight corners
    for (let i = 0; i < COUNT; i += 9) {
      const { bend } = track[i];
      if (Math.abs(bend) < 1 / 330) continue;
      const q = beside(i, -Math.sign(bend) * (EDGE + 22)), y = H(q.x, q.y);
      put(box(.4, 1.9, 4.6), 0x23232e, q, y + 2.6);
      for (const s of [-1.7, 1.7]) put(box(.25, 3, .25), 0x55586a, { x: q.x + Math.sin(q.yaw) * s * 10, y: q.y + Math.cos(q.yaw) * s * 10 }, y + .9, q.yaw);
      for (const s of [-1.3, 0, 1.3]) for (const half of [-1, 1]) {
        const m = put(box(.5, .95, .5), 0xffcf33, { x: q.x + Math.sin(q.yaw) * s * 10, y: q.y + Math.cos(q.yaw) * s * 10 }, y + 2.6 + half * .36, q.yaw);
        m.rotation.set(half * .75, q.yaw, 0, 'YXZ');
      }
    }
    // the start: a gantry with a chequered beam and lights, stands on either side and the pits
    const start = beside(0, 0), top0 = start.h + 9;
    for (const side of [-1, 1]) put(box(1, 10, 1), 0x33333d, beside(0, side * (EDGE + 14)), start.h + 4.5);
    for (let n = -7; n < 7; n++) for (const row of [0, 1]) put(box(2.15, 1, .8), (n + row) % 2 ? 0x17171b : 0xf4f2ea, beside(0, (n + .5) * 21.3), top0 + row);
    for (let n = -2; n <= 2; n++) put(ball(.5), 0xd8483c, beside(0, n * 18), top0 - .8);
    const crowd = [0xd8483c, 0xf2b020, 0x3a7ac0, 0xf4f2ea, 0x4a9a68, 0x9a5ac0];
    for (const [from, side] of [[-45, 1], [-18, 1], [12, 1], [-30, -1], [6, -1]]) for (let step = 0; step < 4; step++) {
      const q = beside(from, side * (EDGE + 45 + step * 16)), y = Math.max(start.h + 1.2 + step * 1.3, H(q.x, q.y) + 1);   // set into the hillside where there is one
      put(box(1.8, y + 6 - start.h, 24), 0xa9adb8, q, y - (y + 6 - start.h) / 2);
      for (let n = -7; n <= 7; n++) if ((n * 7 + step * 5 + from + 90) % 4) {
        const s = { x: q.x + Math.sin(q.yaw) * n * 15, y: q.y + Math.cos(q.yaw) * n * 15 };
        put(box(.8, 1.1, .8), crowd[(n * 5 + step * 3 + from + 100) % 6], s, y + .55, q.yaw); put(ball(.38), [0xf0c4a2, 0x8a5136, 0xc68a62][(n + step + 90) % 3], s, y + 1.4);
      }
      if (step === 3) put(box(8, .4, 25), side > 0 ? 0xd8483c : 0x3a7ac0, beside(from, side * (EDGE + 70)), y + 5);
      if (step === 3) for (const n of [-11, 0, 11]) put(box(.4, 6, .4), 0x55586a, { x: q.x + Math.sin(q.yaw) * n * 10 + Math.cos(q.yaw) * side * 10, y: q.y + Math.cos(q.yaw) * n * 10 - Math.sin(q.yaw) * side * 10 }, y + 2, q.yaw);
    }
    // flags along the finishing straight
    for (let i = -60; i <= 40; i += 10) for (const side of [-1, 1]) {
      const q = beside(i, side * (EDGE + 16));
      if ((road(q.x, q.y) || { out: 0 }).out < 5) continue;
      put(cyl(.1, .1, 5), 0xdddddd, q, start.h + 2.5);
      put(box(.1, 1.1, 1.8), crowd[(i + 60) / 10 % 6], { x: q.x + Math.sin(q.yaw) * 9, y: q.y + Math.cos(q.yaw) * 9 }, start.h + 4.4, q.yaw);
    }
    // the tunnel: a floor, two walls, a roof, lamps and a frame round each mouth
    const flat = (w, h, d, color, x, y, z) => {
      const m = new THREE.Mesh(box(w, h, d), new THREE.MeshBasicMaterial({ color }));
      m.position.set(x, y, z); k.scene.add(m);
    };
    const mid = wx(CX), z = wz(CY), half = HALF / 10, long = (FOOT + 20) / 5, roofed = MOUTH / 5;
    flat(long, .1, half * 2 + 3, 0x55586a, mid, .02, z);
    for (let x = -long / 2 + 3; x < long / 2; x += 9) flat(4, .05, .35, 0xf4f4f4, mid + x, .1, z);
    for (const side of [-1, 1]) {
      flat(long, ROOF, 1.4, 0x6b6874, mid, ROOF / 2, z + side * (half + .7));
      flat(roofed, .25, .15, 0xf2c230, mid, 1.4, z + side * (half - .05));
    }
    flat(roofed, 1, half * 2 + 2.8, 0x4a4753, mid, ROOF + .5, z);
    for (let x = -roofed / 2 + 5; x < roofed / 2; x += 14) flat(2.4, .2, 1.2, 0xfff3b0, mid + x, ROOF - .1, z);
    for (const end of [-1, 1]) {
      const x = mid + end * roofed / 2;
      // a stone front with a pointed top, so that the way in can be seen from far off
      flat(1.6, 7, half * 2 + 18, 0x8f8b86, x, ROOF + 4, z);
      flat(1.8, 3, half * 2 + 4, 0x8f8b86, x, ROOF + 8.8, z);
      for (const side of [-1, 1]) flat(1.6, ROOF + .5, 7.5, 0x8f8b86, x, ROOF / 2, z + side * (half + 5.3));
      flat(2, 1.4, half * 2 + 6, 0xd9d5c8, x, ROOF + 1.2, z);
      for (const side of [-1, 1]) flat(2, ROOF, 1.8, 0xd9d5c8, x, ROOF / 2, z + side * (half + 1));
      flat(.2, .7, half * 2, 0xf2c230, x + end * .75, ROOF + .6, z);
    }
    // the meeting point: a gate where the lane comes in, and flags round the rest of it
    const yard = (r, a) => ({ x: meet.x + Math.cos(OUT + a) * r, y: meet.y + Math.sin(OUT + a) * r, yaw: -OUT });
    for (const side of [-1, 1]) {
      const q = { x: from(2892)[0] - Math.sin(OUT) * side * 68, y: from(2892)[1] + Math.cos(OUT) * side * 68 };
      put(box(.9, 8, .9), 0x33333d, q, 4, -OUT); circle(q.x, q.y, .7);
    }
    for (let n = -4; n < 4; n++) for (const row of [0, 1]) put(box(.7, 1, 1.8), (n + row) % 2 ? 0x17171b : 0xf4f2ea,
      { x: from(2892)[0] - Math.sin(OUT) * (n + .5) * 18, y: from(2892)[1] + Math.cos(OUT) * (n + .5) * 18 }, 7.5 + row, -OUT);
    for (let n = 0; n <= 10; n++) {
      const q = yard(meet.r + 14, (n / 10 - .5) * 4.4);
      put(cyl(.12, .12, 6), 0xdddddd, q, 3); put(box(1.9, 1.2, .1), crowd[n % 6], { x: q.x + 10, y: q.y }, 5.3, 0); circle(q.x, q.y, .3);
    }
    // the summit: a lodge and a flag, in the widest space the track leaves there
    let sx = CX, sy = CY, room = 0;
    for (let x = CX - 500; x <= CX + 500; x += 20) for (let y = CY - 500; y <= CY + 500; y += 20) {
      const r = road(x, y), out = r ? r.out : 0;
      if (out > room && out < 400) { room = out; sx = x; sy = y; }
    }
    const top = H(sx, sy);
    add(box(10, 6, 8), 0x8a5b43, wx(sx), top + 2, wz(sy));
    add(cone(8, 4, 4), 0xb8483a, wx(sx), top + 7, wz(sy)).rotation.y = Math.PI / 4;
    circle(sx, sy, 6.5);
    add(cyl(.2, .2, 12), 0xdddddd, wx(sx), top + 13, wz(sy));
    add(box(5, 3, .2), 0xd8483c, wx(sx) + 2.6, top + 17.5, wz(sy));
    // a few cabins at the foot
    for (const a of [.4, 1.3, 3.6, 5.5]) { const x = CX + Math.cos(a) * (FOOT + 320), y = CY + Math.sin(a) * (FOOT + 320); house(x, y, 0x8a5b43, 0xa85a48, 7, 6, 4); }
  }

  return { CX, CY, FOOT, HIGH, ROOF, HALF, MOUTH, roads, tunnel, height, cliff, ROAD, LAP: LENGTH / 10, barrier, lap, lane, path, spot, meet, pit, inTunnel, covered, carve, paint, paintTrack, build };
})();
