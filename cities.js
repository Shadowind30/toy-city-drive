// The two other cities, each about as large as the first and across the water from it: Snow York in the north, all towers, and
// Coral Bay in the south, all beach. A bridge leads to either, and so does an interstate through open country: Pine Pass, woods
// and snow, between Snow York and the north east, and Sunset Mesa, a desert, between Coral Bay and the volcano. What stands on their blocks is in blocks.js. Positions are "rug
// pixels" (10 px = 1 world unit). Their ground is painted in squares, each only while somebody is near it.
const CITIES = (() => {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), KERB = 8;
  const line = (w, kind, ...p) => ({ w, ...(kind && { kind }), p }), street = (...p) => line(90, '', ...p), avenue = (...p) => line(170, 'avenue', ...p), lane = (w, ...p) => ({ quiet: 1, w, p });
  const list = [];
  // blocks between the roads of a grid. Every road is [where, width]; each block is [x0, y0, x1, y1] from kerb to kerb
  function blocks(xs, ys, type) {
    const out = [];
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
      const t = type(i, j); if (!t) continue; const [name, more] = Array.isArray(t) ? t : [t, {}];
      out.push({ t: name, i, j, x0: xs[i][0] + xs[i][1] / 2 + KERB, x1: xs[i + 1][0] - xs[i + 1][1] / 2 - KERB, y0: ys[j][0] + ys[j][1] / 2 + KERB, y1: ys[j + 1][0] - ys[j + 1][1] / 2 - KERB, ...more });
    }
    return out;
  }
  const N = 90, W = 170;

  // ---------- Snow York ----------
  {
    const xs = [[-2100,N],[-1450,N],[-800,W],[-150,N],[500,W],[1150,N],[1800,W],[2450,N],[3100,N]], ys = [[-10050,N],[-9500,W],[-8950,N],[-8400,N],[-7850,W],[-7300,N],[-6750,W],[-6150,N]];
    const x0 = -2100, x1 = 3100, top = -10050, low = -6150;
    // from the north to the south; the park takes six of them
    const plan = [
      ['ware', 'rows', 'mid', 'mid', 'mid', 'rows', 'rows', 'rows'],
      ['rows', 'playground', 'mid', null, null, 'rows', 'church', 'mid'],
      ['ware', 'mid', 'tower', null, null, 'museum', 'mid', 'rows'],
      ['mid', 'rows', 'mid', null, null, 'tower', 'mid', 'mid'],
      ['ware', 'mid', 'tower', 'tower', 'rink', 'tower', 'tower', 'mid'],
      ['mid', 'station', 'tower', 'square', 'square', 'tower', 'mid', 'market'],
      ['ware', 'arena', 'mid', 'tower', 'tower', 'tower', 'tower', 'mid'],
    ];
    list.push({
      key: 'snow', cold: true, region: [-3700, -11550, 3800, -5650], ground: '#cdd2dc', walk: '#dfe3ea', shore: ['#9aa1b2', 46],
      land: [[[-2330,-6100],[-2340,-10200],[-2050,-11000],[-1850,-11330],[2050,-11330],[2600,-10900],[3340,-10300],[3350,-6250],[3050,-5890],[-2050,-5880]], [[-3330,-7120],[-3120,-7220],[-2960,-7080],[-2990,-6900],[-3180,-6810],[-3340,-6930]], [[3200,-8150],[3900,-8150],[3900,-7550],[3200,-7550]]],
      hills: [],
      roads: [
        ...xs.map(([x, w]) => x === 500 ? null : line(w, w === W ? 'avenue' : '', [x, top], [x, (top + low) / 2], [x, low])).filter(Boolean),
        avenue([500,-7850],[500,-7000],[500,low]), avenue([500,top],[500,-9800],[500,-9500]),
        ...ys.filter(([y]) => y !== -8950 && y !== -8400).map(([y, w]) => line(w, w === W ? 'avenue' : '', [x0, y], [500, y], [x1, y])),
        ...[-8950, -8400].flatMap(y => [street([x0, y], [-1000, y], [-150, y]), street([1150, y], [2000, y], [x1, y])]),
        lane(110, [500,-5950], [500,-6050], [500,-6150]), lane(80, [-400,-6150], [-400,-6060], [-400,-5990]),   // and to the express
      ],
      blocks: [...blocks(xs, ys, (i, j) => plan[j][i]), { t: 'park', i: 3, j: 1, x0: -150 + 45 + KERB, x1: 1150 - 45 - KERB, y0: -9500 + 85 + KERB, y1: -7850 - 85 - KERB }],
      piers: [[-2760,-7560,460,130], [-2760,-8260,460,130], [-2760,-8960,460,130], [-2760,-9660,460,130], [3320,-9300,330,90], [3320,-6900,330,90]],
      names: { en: 'Snow York', es: 'Nieva York' }, icon: '🗽',
    });
  }

  // ---------- Coral Bay ----------
  {
    const DX = [[-450,W],[150,N],[750,W],[1350,N]], DY = [[6000,N],[6600,N],[7200,W],[7800,N],[8400,W],[9000,N]], UX = [[-2250,N],[-1650,N],[-1050,N],[-450,W]], UY = DY.slice(0, 5), BX = [[2250,N],[2650,W]], BY = [[5900,N],...DY,[9600,N]];
    const mid = [['shops', 'mid', 'glass'], ['glass', 'glass', 'hotel'], ['fountain', 'glass', 'glass'], ['mall', 'glass', 'mid'], ['skate', 'cinema', 'aquarium']];
    const suburb = [['homes', 'homes', 'shops'], ['homes', 'orchard', 'homes'], ['gas', 'homes', 'mid'], ['homes', 'homes', 'donut']];
    list.push({
      key: 'coral', region: [-4500, 5150, 3600, 10700], ground: '#b7d79b', walk: '#e9ddc8', shore: ['#f0dfae', 110],
      land: [[[-4150,6050],[-3700,5700],[-2600,5560],[-1400,5540],[-600,5500],[600,5560],[1480,5720],[1480,9050],[1250,9500],[600,9560],[-700,9560],[-1150,9950],[-2000,10120],[-4000,10080],[-4200,9300],[-4130,8500],[-4260,7600]], [[2060,5900],[2300,5620],[2800,5560],[3080,5800],[3150,6800],[3120,8000],[3160,9200],[3060,9800],[2700,10000],[2300,9920],[2060,9600]], [[-4800,6540],[-4080,6540],[-4080,6760],[-4800,6760]], [[2450,9600],[3040,9640],[3250,9840],[3750,9850],[3750,10450],[3000,10460],[2560,10350],[2380,9980]]],
      hills: [{ x: -3350, y: 6750, r: 760, top: 150, h: 17, tint: 1 }, { x: -3300, y: 7850, r: 560, top: 110, h: 10, tint: 1 }],
      roads: [
        ...DX.map(([x, w]) => line(w, w === W ? 'avenue' : '', [x, 6000], [x, 7500], [x, 9000])),
        ...UX.slice(0, 3).map(([x, w]) => line(w, '', [x, 6000], [x, 7200], [x, 8400])),
        street([-2250,6000],[-450,6000],[1350,6000]), street([-2250,7800],[-450,7800],[1350,7800]), street([-450,9000],[450,9000],[1350,9000]),
        street([-2250,6600],[0,6600],[2250,6600]), avenue([-2250,7200],[0,7200],[2650,7200]), avenue([-2250,8400],[0,8400],[2650,8400]),
        street([2250,5900],[2250,7700],[2250,9600]), avenue([2650,5900],[2650,7700],[2650,9600]),
        ...[5900, 6000, 6600, 7800, 9000, 9600].filter(y => y !== 6000).map(y => street([2250,y],[2450,y],[2650,y])),
        // round the hill, and up to the top of it
        street([-2250,7200],[-2500,7200],[-2750,7330],[-3200,7370],[-3800,7330],[-4010,6900],[-3960,6350],[-3650,6020],[-3150,5980],[-2700,6080],[-2450,6010],[-2250,6000]),
        lane(120, [-4000,6650],[-4250,6650],[-4700,6650]),   // to the launch site
        lane(80, [-3980,6800],[-3800,6850],[-3600,6800],[-3470,6780]),
        street([-2250,7800],[-2600,7800],[-2760,8000],[-2700,8250],[-2500,8400],[-2250,8400]),
        lane(110, [-450,5650], [-450,5850], [-450,6000]), lane(80, [150,6000], [175,5840], [300,5730], [300,5670]), lane(80, [1000,6000], [1000,5860], [1000,5720]),   // to the express and to the ferry
      ],
      blocks: [
        ...blocks(DX, DY, (i, j) => mid[j][i]), ...blocks(UX, UY, (i, j) => suburb[j][i]), ...blocks(BX, BY, (i, j) => j ? ['deco', { lush: j % 2 }] : null),
        { t: 'beach', x0: 2750, x1: 3080, y0: 5850, y1: 9750 }, { t: 'marina', x0: -350, x1: 1250, y0: 9060, y1: 9500 }, { t: 'quay', x0: 1400, x1: 1480, y0: 6050, y1: 8950 }, { t: 'quay', x0: 2070, x1: 2195, y0: 5980, y1: 9560 },
        { t: 'hill', x0: -4150, x1: -2340, y0: 5700, y1: 8500 }, { t: 'shore', x0: -2200, x1: 1400, y0: 5600, y1: 5940 }, { t: 'grove', x0: -2200, x1: -560, y0: 8500, y1: 8940 },
      ],
      piers: [[3060,7460,480,90], [962,5250,75,500], [-200,9530,60,420], [120,9530,60,420], [440,9530,60,420], [760,9530,60,420]],
      names: { en: 'Coral Bay', es: 'Bahía Coral' }, icon: '🌴',
    });
  }

  // ---------- the open country ----------
  // face: which way a place beside the road looks: n, e, s or w
  const highway = (...p) => line(210, 'highway', ...p), place = (t, x0, y0, x1, y1, face, more) => ({ t, x0, y0, x1, y1, face, ...more });
  list.push({
    key: 'pine', cold: true, wild: true, region: [3800, -11550, 10300, -5800], ground: '#e8eef5', shades: ['#dde7ef', '#f5f9fd', '#d3e0dc', '#eef3f8'], walk: '#dfe3ea', shore: ['#aab4c4', 60],
    land: [[[3700,-8150],[4000,-8300],[4150,-9200],[4150,-10200],[4600,-10900],[5800,-11100],[7200,-11000],[8600,-10900],[9600,-10400],[10000,-9400],[9950,-8200],[9500,-7100],[8700,-6700],[8000,-6250],[7450,-6200],[6800,-6700],[5800,-7000],[4800,-7200],[4200,-7450],[3700,-7550]]],
    ice: [[8420, -9230, 430, 290]], water: [[5250, -9500, 190, 130]],
    hills: [{ x: 7180, y: -9770, r: 470, top: 60, h: 36 }, { x: 6080, y: -9800, r: 430, top: 60, h: 27 }, { x: 8800, y: -8120, r: 540, top: 70, h: 40 }, { x: 6250, y: -7750, r: 560, top: 110, h: 24 }, { x: 4650, y: -8950, r: 300, top: 60, h: 12 }, { x: 9060, y: -10290, r: 265, top: 50, h: 15 }].map(h => ({ ...h, tint: 1 })), crest: ['#dfe8ef', '#eef4f9', '#ffffff'],
    roads: [
      highway([3100,-7850],[3500,-7850],[4000,-7850],[4500,-7850],[4950,-7950],[5150,-8400],[5450,-8850],[5900,-8900],[6400,-8900],[6950,-8900],[7500,-8850],[7700,-8400],[7700,-7900],[7700,-7600],[7700,-7300]),
      street([7700,-7300],[8200,-7300],[8700,-7250],[9300,-7500],[9650,-8100],[9700,-8800],[9500,-9500],[9450,-10050],[8900,-9900],[8500,-10350],[7800,-10420],[7100,-10400],[6300,-10420],[5500,-10450],[4800,-10250],[4500,-9800],[4480,-9400],[4750,-9380],[5000,-9050],[5000,-8700],[5190,-8480]),
      lane(110, [7700,-7300], [7700,-6700], [7700,-6190]), lane(80, [7700,-6780], [7860,-6680], [8060,-6560], [8110,-6440]),
    ],
    blocks: [
      place('rest', 3950, -7732, 4450, -7470, 'n'), place('moose', 3980, -8240, 4440, -7968, 's'), place('stop', 5780, -8782, 6360, -8430, 'n'), place('motel', 6380, -9370, 6880, -9018, 's'), place('farm', 7000, -8560, 7582, -7900, 'e'),
      place('mill', 7800, -7800, 8360, -7360, 's'), place('lodge', 8930, -9500, 9420, -8980, 'w'), place('lookout', 7100, -9850, 7260, -9690, 's'),
    ],
    piers: [[8800, -9260, 150, 46]], names: { en: 'Pine Pass', es: 'Paso Pinar' }, icon: '🌲',
  }, {
    key: 'mesa', wild: true, region: [3600, 7650, 11400, 12200], ground: '#e4c48c', shades: ['#ecd09c', '#d9b67c', '#e9ca94', '#dcb98a'], walk: '#dcc9a6', shore: ['#f0dfae', 110],
    land: [[[3500,9850],[3900,9550],[4250,8950],[4800,8350],[5700,8050],[6800,7930],[7750,7850],[9000,7930],[10100,8200],[10800,8900],[11000,10000],[10800,11200],[10000,11750],[8500,11900],[6500,11900],[5400,11650],[4700,10950],[4200,10500],[3500,10450]]],
    water: [[5560, 9700, 290, 180]], hills: [{ x: 10160, y: 8930, r: 430, top: 90, h: 16 }, { x: 10250, y: 10750, r: 520, top: 120, h: 21 }, { x: 5180, y: 11080, r: 235, top: 50, h: 9 }].map(h => ({ ...h, tint: 1 })), crest: ['#dcb77e', '#e6c68e', '#f0d8a4'],
    roads: [
      highway([2650,9600],[2650,9850],[2700,10120],[3050,10150],[3600,10150],[4100,10150],[4600,10150],[5100,10250],[5450,10750],[5800,11090],[6300,11100],[7000,11100],[7700,11100],[8400,11100],[8950,11050],[9200,10600],[9200,10100],[9200,9700],[9200,9250],[9050,8700],[8600,8500],[8150,8500],[7750,8500]),
      street([7750,8500],[7200,8500],[6800,8500],[6400,8500],[6000,8500],[5400,8620],[4850,8950],[4550,9450],[4500,9800],[4500,10150]),
      lane(110, [7750,8500], [7750,8200], [7750,7940]), lane(80, [8000,8500], [8030,8250], [8060,8030]),
    ],
    blocks: [
      place('fruit', 3880, 9800, 4280, 10032, 's'), place('stop', 6080, 10640, 6660, 10982, 's'), place('dino', 6120, 11218, 6560, 11560, 'n'), place('motel', 6980, 11218, 7480, 11570, 'n'), place('saucer', 7720, 10640, 8220, 10982, 's'),
      place('camp', 8600, 9500, 9082, 10020, 'e'), place('dish', 9318, 9420, 9840, 9960, 'w'), place('frontier', 6130, 8560, 6900, 8900, 'n'), place('scrap', 5000, 8930, 5440, 9330, 'n'), place('stall', 8150, 8618, 8560, 8860, 'n'),
    ],
    // the red rocks: where, how wide and how high
    rocks: [[6950,9720,210,34],[7420,9560,120,24],[8060,9500,170,42],[7700,10130,150,27],[8420,10260,120,20],[6420,10060,130,22],[6330,9350,90,30],[7350,9020,80,17],[8650,9050,90,24],[10400,9800,200,30],[9900,11350,130,19],[4650,8800,70,13],[7250,10350,60,16]], arch: [7230, 9960],
    mills: [[9900,10420],[10250,10480],[10600,10560],[10000,10780],[10380,10950],[10650,10900],[9700,10800]],
    piers: [], names: { en: 'Sunset Mesa', es: 'Mesa del Sol' }, icon: '🌵',
  });
  for (const c of list) { for (const r of c.roads) { r.city = c.key; CITY.roads.push(r); } CITY.hills.push(...c.hills); }

  // ---------- the bridges ----------
  // from north to south at one x; `y0` and `y1` are its two feet
  const RAMP = 450, HEIGHT = 11, HALF = 55;
  const BRIDGES = [{ key: 'snow', x: 500, y0: -5960, y1: -3000, towers: [-5150, -4480] }, { key: 'coral', x: -450, y0: 2330, y1: 5660, towers: [3420, 4620] }, { key: 'pine', x: 7700, y0: -6200, y1: -4800, towers: [] }, { key: 'mesa', x: 7750, y0: 6500, y1: 7950, towers: [] }];
  CITY.roads.push(lane(110, [500,-2530], [500,-2800], [500,-3010]), lane(110, [-450,1990], [-450,2200], [-450,2340]), lane(110, [7700,-4810], [7700,-4500], [7700,-4150]), lane(110, [7750,6330], [7750,6420], [7750,6510]));
  const heightOn = (b, py) => HEIGHT * clamp(Math.min(py - b.y0, b.y1 - py) / RAMP), before = VIADUCT.deck;
  VIADUCT.deck = (x, z) => {
    const px = x * 10 + MAP.W / 2, py = z * 10 + MAP.H / 2;
    for (const b of BRIDGES) if (Math.abs(px - b.x) < HALF + 30 && py > b.y0 && py < b.y1) return { h: heightOn(b, py), off: (px - b.x) / 10, half: HALF / 10, nx: 1, nz: 0 };
    return before(x, z);
  };
  for (const b of BRIDGES) { const l = []; for (let y = b.y0; y <= b.y1; y += 45) l.push([b.x, y]); l.push([b.x, b.y1]); VIADUCT.more.push(l); }

  // the whole world: the old bounds and both cities
  const bounds = list.reduce((o, { region: [x0, y0, x1, y1] }) => ({ x0: Math.min(o.x0, x0), y0: Math.min(o.y0, y0), x1: Math.max(o.x1, x1), y1: Math.max(o.y1, y1) }), { ...CITY.bounds });
  const at = (px, py) => list.find(({ region: [a, b, c, d] }) => px >= a && px < c && py >= b && py < d) || null;
  const town = (px, py) => { const c = at(px, py); return !!c && !c.wild && (c.key === 'snow' || px > -2600); };

  // ---------- painting ----------
  const trace = (ctx, p) => { ctx.beginPath(); p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); };
  function curve(ctx, p, w, color) { ctx.beginPath(); ctx.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); ctx.lineTo(...p[p.length - 1]); ctx.lineWidth = w; ctx.strokeStyle = color; ctx.stroke(); }
  // is a place on the land, and that far from its shore?
  const inside = (c, px, py, room = 0) => { const on = (x, y) => c.land.some(l => { let hit = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [ax, ay] = l[i], [bx, by] = l[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) hit = !hit; } return hit; }); return on(px, py) && (!room || [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => on(px + a * room, py + b * room))); };
  // the roads of the cities and the country that run through a region; some go from one into the next
  const crossing = c => MAP.roads.filter(r => r.city && overlaps({ x0: Math.min(...r.p.map(q => q[0])), x1: Math.max(...r.p.map(q => q[0])), y0: Math.min(...r.p.map(q => q[1])), y1: Math.max(...r.p.map(q => q[1])) }, c.region, r.w));
  const overlaps = (b, [x0, y0, x1, y1], room = 0) => b.x0 - room < x1 && b.x1 + room > x0 && b.y0 - room < y1 && b.y1 + room > y0;
  function paint(ctx, c, box = c.region) {
    const [x0, y0, x1, y1] = box; ctx.setLineDash([]); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = '#a9cbe0'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (const l of c.land) { trace(ctx, l); ctx.strokeStyle = c.cold ? '#bcd8e8' : '#9fdbe0'; ctx.lineWidth = c.shore[1] + 90; ctx.stroke(); }
    for (const l of c.land) { trace(ctx, l); ctx.fillStyle = c.ground; ctx.fill(); ctx.strokeStyle = c.shore[0]; ctx.lineWidth = c.shore[1]; }
    // no beach where one piece of land runs into the next
    for (const l of c.land) { ctx.save(); for (const o of c.land) if (o !== l) { trace(ctx, o); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip('evenodd'); } trace(ctx, l); ctx.stroke(); ctx.restore(); }
    if (c.shades) { const r = MASON.dice(c.region[0]); for (let i = 0; i < 420; i++) { const x = r.in(c.region[0], c.region[2]), y = r.in(c.region[1], c.region[3]), a = r.in(60, 260), h = r.in(30, 110), turn = r.in(-.4, .4), col = r.of(c.shades); if (!inside(c, x, y, a * .8 + 40) || !overlaps({ x0: x - a, x1: x + a, y0: y - a, y1: y + a }, box)) continue; ctx.beginPath(); ctx.ellipse(x, y, a, h, turn, 0, 7); ctx.fillStyle = col; ctx.fill(); } }
    for (const q of c.hills) for (const [k, col] of (c.crest || ['#a8cb8c', '#bcd69a', '#d3dfa6']).map((v, i) => [[1, .72, .42][i], v])) { ctx.beginPath(); ctx.arc(q.x, q.y, q.r * k, 0, 7); ctx.fillStyle = col; ctx.fill(); }
    for (const [x, y, a, b] of c.rocks || []) for (const [k, col] of [[1.5, '#d9a877'], [1.22, '#cc9163']]) { ctx.beginPath(); ctx.ellipse(x, y, a * k, a * k * .9, 0, 0, 7); ctx.fillStyle = col; ctx.fill(); }
    for (const [x, y, a, b] of c.water || []) for (const [k, col] of [[34, c.cold ? '#c7d3de' : '#cfd08a'], [14, c.cold ? '#aebccb' : '#f0dfae'], [0, c.cold ? '#8fc4dc' : '#58bfd8']]) { ctx.beginPath(); ctx.ellipse(x, y, a + k, b + k, 0, 0, 7); ctx.fillStyle = col; ctx.fill(); }
    for (const [x, y, a, b] of c.ice || []) { for (const [k, col] of [[22, '#c4d2de'], [0, '#bfe0f0'], [-40, '#cfe9f5']]) { ctx.beginPath(); ctx.ellipse(x, y, a + k, b + k, 0, 0, 7); ctx.fillStyle = col; ctx.fill(); } const r = MASON.dice(x); ctx.strokeStyle = '#ffffffc0'; ctx.lineWidth = 3; for (let i = 0; i < 16; i++) { const t = r.in(0, 6), u = r.in(.15, .8); ctx.beginPath(); ctx.arc(x + Math.cos(t) * a * u * .8, y + Math.sin(t) * b * u * .8, r.in(20, 70), t, t + r.in(.5, 1.8)); ctx.stroke(); } }
    WATER.shade(ctx, box, c.cold);
    for (const [x, y, w, h] of c.piers) { ctx.fillStyle = c.cold && !c.wild ? '#8f95a5' : '#b08a62'; ctx.fillRect(x, y, w, h); ctx.fillStyle = c.cold && !c.wild ? '#7d8495' : '#8f6d4c'; if (w > h) for (let i = x + 12; i < x + w; i += 28) ctx.fillRect(i, y, 6, h); else for (let i = y + 12; i < y + h; i += 28) ctx.fillRect(x, i, w, 6); }
    for (const b of c.blocks) if (overlaps(b, box, 40)) { ctx.save(); BLOCKS.paint(ctx, c, b); ctx.restore(); }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
    const roads = crossing(c);
    for (const r of roads) curve(ctx, r.p, r.w + 12, '#6f7283');
    for (const r of roads) curve(ctx, r.p, r.w, '#9598a8');
    ROADS.paint(ctx, e => e.line.r.city && overlaps({ x0: Math.min(...e.p.map(q => q[0])), x1: Math.max(...e.p.map(q => q[0])), y0: Math.min(...e.p.map(q => q[1])), y1: Math.max(...e.p.map(q => q[1])) }, box, 100));
    ctx.lineCap = 'butt'; ctx.setLineDash([30, 36]); for (const r of roads) if (r.quiet && r.w < 115) curve(ctx, r.p, 6, '#e8e8ee'); ctx.setLineDash([]);
    RAILWAY.paint(ctx, box);
    // some weave, as the rest of the rug has
    const q = MASON.dice(Math.abs(x0 * 3 + y0) + 1).r, n = Math.round((x1 - x0) * (y1 - y0) / 9000);
    for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? '#ffffff22' : '#00000010'; ctx.fillRect(x0 + q() * (x1 - x0), y0 + q() * (y1 - y0), 5, 3); }
  }
  // red: as good to drive on as a road; green: water
  function mask(ctx, c) {
    const [x0, y0, x1, y1] = c.region; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
    ctx.fillStyle = '#0f0'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (const l of c.land) { trace(ctx, l); ctx.fillStyle = ctx.strokeStyle = '#000'; ctx.fill(); ctx.lineWidth = c.shore[1]; ctx.stroke(); }
    for (const [x, y, a, b] of c.water || []) { ctx.beginPath(); ctx.ellipse(x, y, a, b, 0, 0, 7); ctx.fillStyle = '#00ff80'; ctx.fill(); }
    for (const [x, y, w, h] of c.piers) { ctx.fillStyle = '#000080'; ctx.fillRect(x, y, w, h); }
    for (const b of c.blocks) { ctx.save(); BLOCKS.mask(ctx, c, b); ctx.restore(); }
    for (const r of crossing(c)) curve(ctx, r.p, r.w + 12, '#f00');
  }
  const pictures = new Map(), SMALL = .18;
  // a small picture of the whole city, for the maps and for its ground as long as it is far away
  function picture(c) {
    if (pictures.has(c.key)) return pictures.get(c.key);
    const [x0, y0, x1, y1] = c.region, p = document.createElement('canvas'); p.width = (x1 - x0) * SMALL; p.height = (y1 - y0) * SMALL;
    const g = p.getContext('2d'); g.scale(SMALL, SMALL); g.translate(-x0, -y0); paint(g, c); pictures.set(c.key, p); return p;
  }

  // ---------- the ground ----------
  const NEAR = 250, GONE = 330, SHARP = .7, SIZE = 1700;
  function ground(scene, height, aniso) {
    const tiles = [];
    for (const c of list) {
      const [x0, y0, x1, y1] = c.region, nx = Math.ceil((x1 - x0) / SIZE), ny = Math.ceil((y1 - y0) / SIZE), w = (x1 - x0) / nx, h = (y1 - y0) / ny, far = new THREE.CanvasTexture(picture(c)); far.colorSpace = THREE.SRGBColorSpace;
      const plain = new THREE.MeshLambertMaterial({ map: far });
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const box = [x0 + i * w, y0 + j * h, x0 + (i + 1) * w, y0 + (j + 1) * h], cx = MAP.wx(box[0] + w / 2), cz = MAP.wz(box[1] + h / 2), steep = c.hills.some(q => overlaps({ x0: q.x - q.r - 130, x1: q.x + q.r + 130, y0: q.y - q.r - 130, y1: q.y + q.r + 130 }, box));
        const geo = new THREE.PlaneGeometry(w / 10, h / 10, steep ? Math.round(w / 25) : 1, steep ? Math.round(h / 25) : 1), p = geo.attributes.position, own = geo.attributes.uv, whole = own.clone();
        if (steep) { for (let k = 0; k < p.count; k++) p.setZ(k, height(cx + p.getX(k), cz - p.getY(k))); geo.computeVertexNormals(); }
        for (let k = 0; k < whole.count; k++) whole.setXY(k, (i + own.getX(k)) / nx, 1 - (j + 1 - own.getY(k)) / ny);
        const m = new THREE.Mesh(geo, plain); geo.setAttribute('uv', whole); m.rotation.x = -Math.PI / 2; m.position.set(cx, 0, cz); m.receiveShadow = true; m.userData.ground = true; scene.add(m);
        tiles.push({ c, box, m, own, whole, plain, cx, cz, hx: w / 20, hz: h / 20, fine: null });
      }
    }
    function sharpen(t) {
      const [x0, y0, x1, y1] = t.box, p = document.createElement('canvas'); p.width = Math.round((x1 - x0) * SHARP); p.height = Math.round((y1 - y0) * SHARP);
      const g = p.getContext('2d'); g.scale(p.width / (x1 - x0), p.height / (y1 - y0)); g.translate(-x0, -y0); paint(g, t.c, t.box);
      const map = new THREE.CanvasTexture(p); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso; map.onUpdate = () => { p.width = p.height = 1; };
      t.fine = new THREE.MeshLambertMaterial({ map }); t.m.material = t.fine; t.m.geometry.setAttribute('uv', t.own);
    }
    function blur(t) { t.m.material = t.plain; t.m.geometry.setAttribute('uv', t.whole); t.fine.map.dispose(); t.fine.dispose(); t.fine = null; }
    let rest = 0;
    // one square at a time; `now`: all that are near at once, where somebody appears in the middle of it all
    return { tiles, update(o, dt, now = false) {
      if ((rest -= dt) > 0 && !now) return; rest = .3; const high = (o.y || 0) > 150, away = t => Math.hypot(Math.max(0, Math.abs(o.x - t.cx) - t.hx), Math.max(0, Math.abs(o.z - t.cz) - t.hz)) + (high ? 1e4 : 0);
      for (const t of tiles) if (t.fine && away(t) > GONE && !high) blur(t);
      const next = tiles.filter(t => !t.fine && away(t) < NEAR).sort((a, b) => away(a) - away(b)); if (next.length) (now ? next : next.slice(0, 1)).forEach(sharpen);
    } };
  }

  // g: { scene, height, aniso, t, lang }; builds everything and returns what the game has to know about it
  function make(g) {
    const M = MASON.make(), rug = ground(g.scene, g.height, g.aniso), extra = BLOCKS.build(M, { ...g, list, inside, bridges: BRIDGES, heightOn, HALF }), view = M.finish(g.scene);
    let shown = null;
    return {
      solids: M.solids, tops: M.tops, glow: extra.glow, tiles: rug.tiles,
      update(o, dt) { const jump = !shown || Math.hypot(o.x - shown.x, o.z - shown.z) > 120; rug.update(o, dt, jump); if (jump || Math.hypot(o.x - shown.x, o.z - shown.z) > 12 || Math.abs((o.y || 0) - shown.y) > 20) { shown = { x: o.x, y: o.y || 0, z: o.z }; view.near(shown); } extra.update(dt, o); },
    };
  }
  // no lower than this over the towers
  const clear = (px, py) => { const c = at(px, py); return !c || c.wild ? 0 : c.key === 'snow' ? py > -10350 ? 114 : 0 : px > -900 && py < 9100 ? 82 : 0; };
  const places = [...list.map(c => { const q = { snow: [500, -6950], coral: [450, 6900], pine: [6070, -8600], mesa: [6370, 10810] }[c.key]; return [...q, c.icon]; }), [-50, -8600, '🌳'], [1470, -6950, '⛸'], [-3170, -7020, '🍦'], [2900, 7500, '🏖'], [-3350, 6750, '🔭'], [1250, 8700, '🐠'], [7180, -9770, '🔭'], [9180, -9240, '🛖'], [4210, -8100, '🫎'], [6340, 11390, '🦕'], [7970, 10810, '🛸'], [6510, 8730, '🤠'], [8840, 9760, '🚐']];
  return { list, bounds, at, town, inside, places, paint, mask, picture, SMALL, BRIDGES, heightOn, make, clear };
})();
