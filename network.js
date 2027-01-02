// The public transport of the whole land, as plain lists. Urban lines stay within one city: buses, the beach trolley, the
// metros, and the old railway round Toy City. Interstate lines go from city to city: the coaches round the whole land, the
// express on its own track, the flights and the ferries. What runs on them is in transit.js, express.js, airports.js and ferry.js. Positions are
// "rug pixels" (10 px = 1 world unit).
const NETWORK = (() => {
  // the names of the places, in English and Spanish
  const PLACES = {
    beach: ['City Beach', 'Playa de la ciudad'], southshore: ['South Shore', 'Costa Sur'], westcoast: ['West Coast', 'Costa Oeste'], hills: ['North Hills', 'Lomas del Norte'], downtown: ['Downtown', 'Centro'], garden: ['Garden Park', 'Parque Jardín'],
    airport: ['City Airport', 'Aeropuerto Ciudad'], harbour: ['Harbour', 'Puerto'], westend: ['West End', 'Barrio Oeste'], snow: ['Snow Village', 'Villa Nevada'], race: ['Race Mountain', 'Montaña de carreras'], volcano: ['Volcano', 'Volcán'],
    hillst: ['Hill Street', 'Calle Loma'], sunset: ['Sunset Avenue', 'Avenida Ocaso'], market: ['Market Street', 'Calle Mercado'], parkrow: ['Park Row', 'Paseo del Parque'], east: ['East Road', 'Camino Este'], lookout: ['Lookout', 'Mirador'], old: ['Old Town', 'Casco Antiguo'], football: ['Football Ground', 'Campo de fútbol'],
    river: ['River Bridge', 'Puente del río'], farm: ['Farmland', 'Granjas'], lake: ['East Village', 'Villa Este'], southring: ['Mountain South', 'Montaña Sur'], desert: ['Desert', 'Desierto'], oasis: ['Oasis', 'Oasis'], snowair: ['Snow Village Airport', 'Aeropuerto Villa Nevada'], pine: ['Pine Hill', 'Loma de los Pinos'], north: ['North Avenue', 'Avenida Norte'],
    // Snow York
    grand: ['Grand Station', 'Estación Grande'], lights: ['Light Square', 'Plaza de las Luces'], museum: ['Museum', 'Museo'], park: ['Winter Park', 'Parque de Invierno'], piers: ['Old Piers', 'Muelles Viejos'], uptown: ['Uptown', 'Barrio Alto'], church: ['Church Street', 'Calle de la Iglesia'], arena: ['Arena', 'Arena'], winter: ['Winter Market', 'Mercado de Invierno'], northrow: ['North Row', 'Paseo Norte'], eastside: ['East Side', 'Lado Este'], bridge: ['Bridge Gate', 'Puerta del Puente'],
    // Coral Bay
    quay: ['North Quay', 'Muelle Norte'], fountain: ['Fountain Square', 'Plaza de la Fuente'], walk: ['Beach Walk', 'Paseo de la Playa'], marina: ['Marina', 'Marina'], grove: ['Orange Grove', 'Naranjal'], hillside: ['Hillside', 'La Colina'], mall: ['Palm Mall', 'Centro Las Palmas'], skate: ['Skate Park', 'Skatepark'], lighthouse: ['South Beach', 'Playa Sur'], dunes: ['North Beach', 'Playa Norte'],
    // the country
    moose: ['Moose Corner', 'Rincón del Alce'], pinestop: ['Pine Stop', 'Parada del Pino'], lakeside: ['Mountain Road', 'Camino de Montaña'], mesastop: ['Desert Stop', 'Parada del Desierto'], dino: ['Dino Park', 'Parque Dino'], camp: ['Campground', 'Campamento'],
  };
  // a place by its name; a whole region by that of its city
  const REGIONS = { snowyork: 'snow', coral: 'coral', pinepass: 'pine', mesa: 'mesa' }, es = () => I18N.lang === 'es';
  const name = key => REGIONS[key] ? CITIES.list.find(c => c.key === REGIONS[key]).names[es() ? 'es' : 'en'] : PLACES[key][es() ? 1 : 0];

  // ---------- urban: the old railway round Toy City ----------
  // how far along the line the middle of each platform is, and on which side
  const HALTS = [{ d: 131, side: 1, key: 'garden' }, { d: 484, side: 1, key: 'beach' }, { d: 630, side: -1, key: 'southshore' }, { d: 900, side: -1, key: 'westcoast' }, { d: 1082, side: -1, key: 'hills' }, { d: 1343, side: -1, key: 'downtown' }];

  // ---------- urban: the metros, one in every city ----------
  // the two ways in of each station stand on either side of a street; `slim` ones fit on the pavements of the new cities
  const METROS = [
    { city: 'toy', color: 0x2f6fd0, trains: 4, stations: [
      { key: 'airport', in: [[2000,3250],[2240,3205]] }, { key: 'harbour', in: [[465,2425],[600,2425]] }, { key: 'westend', in: [[-1695,1345],[-1695,1135]] }, { key: 'hills', in: [[-1540,-765],[-1300,-765]] },
      { key: 'downtown', in: [[900,-810],[900,-570]] }, { key: 'snow', in: [[955,-2700],[925,-2385]] }, { key: 'race', in: [[5475,1020],[5595,810]] }, { key: 'volcano', in: [[6510,3700],[6366,3962]] },
    ] },
    { city: 'snow', color: 0xd8482c, trains: 3, slim: true, stations: [
      { key: 'grand', in: [[-915,-6886],[-696,-6936]] }, { key: 'piers', in: [[-2200,-7960],[-2200,-8300]] }, { key: 'uptown', in: [[-907,-9340],[-90,-9364]] }, { key: 'church', in: [[1905,-9133],[2386,-9133]] }, { key: 'museum', in: [[1215,-8566],[1087,-8675]] }, { key: 'lights', in: [[636,-7386],[395,-7416]] },
    ] },
    { city: 'coral', color: 0x12908a, trains: 3, slim: true, stations: [
      { key: 'quay', in: [[-540,5914],[-344,5914]] }, { key: 'fountain', in: [[60,7074],[32,7314]] }, { key: 'walk', in: [[2750,7284],[2750,7496]] }, { key: 'marina', in: [[618,8914],[238,8914]] }, { key: 'grove', in: [[-1590,7344],[-1716,7576]] }, { key: 'hillside', in: [[-2190,7044],[-2320,6900]] },
    ] },
  ];

  // ---------- the lines along the roads: the way round, and the stops near these places in this order ----------
  const bus = (city, tag, color, way, stops, more) => ({ city, level: 'urban', look: 'bus', icon: '🚌', tag, color, count: 3, fast: 21, way, stops, ...more });
  const LINES = [
    bus('toy', '1', 0xd8362c, [[-60,-380],[-1300,-380],[-2560,-380],[-2560,800],[-2560,1990],[-1300,1990],[-60,1800],[-60,1270],[-900,1270],[-900,470],[-60,470]],
      [[-700,-380,'north'],[-1900,-380,'hillst'],[-2500,350,'westcoast'],[-2500,1500,'sunset'],[-1700,1990,'southshore'],[-500,1990,'old'],[-500,1255,'market'],[-500,456,'parkrow']]),
    bus('toy', '2', 0x2f6fd0, [[900,-380],[2250,-360],[2300,700],[2270,1800],[1600,2000],[1510,2200],[1950,3300],[1510,2200],[500,1995],[-60,1650],[-60,400],[-60,-380]],
      [[1300,-380,'downtown'],[2310,300,'east'],[2300,1250,'lookout'],[2100,3150,'airport'],[1150,1990,'football'],[300,1990,'harbour'],[-60,900,'market']]),
    bus('toy', '3', 0xf08a24, [[2300,1550],[3800,100],[5300,-400],[5700,900],[8400,2750],[7900,3500],[6400,3950],[4500,2000]],
      [[3000,1470,'river'],[3820,800,'farm'],[4700,-300,'lake'],[5650,900,'race'],[7000,2450,'southring'],[7877,3450,'volcano'],[5400,3100,'desert'],[4200,2300,'oasis']]),
    bus('toy', '4', 0x2c9a5a, [[640,-380],[640,-1600],[200,-2200],[1000,-2500],[2100,-3400],[1700,-2450],[3700,-1700],[3900,0],[2300,250],[2000,-640]],
      [[650,-1000,'north'],[1000,-2520,'snow'],[2100,-3250,'snowair'],[2700,-1900,'pine'],[3850,-900,'river'],[3100,130,'farm'],[2310,-50,'east'],[1300,-640,'downtown']]),
    bus('snow', '5', 0x8a4fd0, [[-800,-6750],[-800,-8400],[-800,-9500],[500,-9500],[1800,-9500],[1800,-8400],[1800,-6750],[500,-6750]],
      [[-760,-7100,'grand'],[-760,-8650,'uptown'],[-300,-9460,'park'],[1300,-9460,'church'],[1760,-8700,'museum'],[1760,-7100,'eastside'],[900,-6790,'lights'],[-400,-6790,'arena']]),
    bus('snow', '6', 0xe0559a, [[500,-6150],[500,-6750],[500,-7850],[-800,-7850],[-2100,-7850],[-2100,-8950],[-2100,-10050],[-150,-10050],[1150,-10050],[3100,-10050],[3100,-7850],[3100,-6150],[1800,-6150]],
      [[540,-6400,'bridge'],[540,-7300,'lights'],[-400,-7890,'park'],[-2060,-8600,'piers'],[-1450,-10010,'northrow'],[1500,-10010,'uptown'],[3060,-9000,'church'],[3060,-6950,'winter'],[1500,-6190,'eastside']]),
    bus('coral', '7', 0xe0702c, [[-450,6600],[-450,7200],[-1650,7200],[-2250,7200],[-2250,8400],[-1050,8400],[-450,8400],[-450,9000],[750,9000],[1350,9000],[1350,7800],[1350,6600],[750,6000],[-450,6000]],
      [[-900,7160,'fountain'],[-2290,7500,'hillside'],[-1600,8440,'grove'],[-150,9040,'skate'],[950,9040,'marina'],[1390,8100,'mall'],[1390,6900,'fountain'],[100,5960,'quay']]),
    bus('coral', '8', 0xf2c230, [[2650,5900],[2650,7200],[2650,8400],[2650,9600],[2250,9600],[2250,8400],[750,8400],[750,7200],[2250,7200],[2250,5900]],
      [[2610,6300,'dunes'],[2610,7600,'walk'],[2610,9000,'lighthouse'],[2290,9000,'lighthouse'],[1100,8360,'mall'],[710,7600,'fountain'],[2290,6300,'dunes']], { look: 'trolley', icon: '🚋' }),
  ];
  // ---------- interstate: the coaches, one line each way round ----------
  {
    const way = [[500,-6150],[500,-6750],[-800,-6750],[-800,-7850],[500,-7850],[3100,-7850],[5000,-7950],[5900,-8900],[7500,-8850],[7700,-7300],[7700,-5500],[7700,-4150],[7750,6330],[7750,7200],[7750,8500],[9200,9250],[9200,10600],[7700,11100],[5450,10750],[4600,10150],[2650,9600],[2650,8400],[2650,7200],[750,7200],[-450,7200],[-450,6000],[-450,4000],[-450,1990],[-60,1800],[-60,470],[-60,-380],[640,-380],[640,-1600],[200,-2200],[500,-2530],[500,-4500]];
    const stops = [[-800,-7200,'grand'],[1500,-7850,'eastside'],[4250,-7850,'moose'],[6070,-8900,'pinestop'],[8000,-2400,'lakeside'],[7900,3200,'volcano'],[9200,9760,'camp'],[6340,11100,'dino'],[2650,7700,'walk'],[100,7200,'fountain'],[-60,1000,'market'],[640,-900,'downtown'],[500,-2530,'snow']];
    const coach = (tag, color, way, stops) => ({ city: '', level: 'interstate', look: 'coach', icon: '🚍', tag, color, count: 7, fast: 34, way, stops });
    LINES.push(coach('A', 0x14507a, way, stops), coach('B', 0x7a2450, way.slice().reverse(), stops.slice().reverse()));
  }

  // the small things on the pavements stay clear of the ways into the metro
  const ways = METROS.filter(m => m.slim).flatMap(m => m.stations.flatMap(q => q.in));
  const clear = (px, py) => !ways.some(([x, y]) => Math.abs(px - x) < 26 && py > y - 42 && py < y + 56);
  return { PLACES, HALTS, METROS, LINES, name, clear };
})();
