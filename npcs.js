// The people who live in the land and have something to do for you: the teacher, the cook, the farmer and all the others who stand
// where a mission begins (`npc` in missions.js). Nobody plays them. They are built on the same frame as the characters of ethan.js.
const NPCS = (() => {
  const SKIN = [0xf2cdb0, 0xe0ab84, 0xc98d64, 0xa26a45, 0x7a4a30, 0x4f2f20], DARK = 0x21140f, BROWN = 0x5a3620, GREY = 0xc9c7c3, RED = 0xa8452a, BLOND = 0xd9ab55;
  // name, job and what they say, in English and Spanish; then what they look like:
  //   skin, hair (its colour), cut (short, curls, bob, long, bun, tail, puffs, mohawk, bald), beard, glasses, tall, wide, kid
  //   shirt, pants or skirt, shoes, coat, apron, vest, bib, scarf, tie, hat and its colour (top), hold: something in the hand
  const list = {
    marta: { name: 'Marta', job: ['maths teacher', 'profe de mates'], says: ['Four sums, no peeking!', '¡Cuatro cuentas, sin copiar!'], skin: 1, hair: DARK, cut: 'bun', glasses: 0x23304a, shirt: 0xf4efe4, skirt: 0x2f5a8a, coat: 0x8a3f5a, hold: 'board' },
    nico: { name: 'Nico', job: ['language teacher', 'profe de idiomas'], says: ['Hello, hola! Shall we learn some words?', '¡Hola, hello! ¿Aprendemos palabras?'], skin: 3, hair: DARK, cut: 'curls', beard: DARK, shirt: 0x2f8a7a, pants: 0x3a3f4f, tie: 0xffcf33, hold: 'board' },
    abril: { name: 'Abril', job: ['nurse', 'enfermera'], says: ['Quick, hand me what I ask for!', '¡Rápido, pásame lo que te pida!'], skin: 2, hair: BROWN, cut: 'tail', shirt: 0x58b8c9, pants: 0x58b8c9, hat: 'nurse', top: 0xffffff },
    bruno: { name: 'Bruno', job: ['firefighter', 'bombero'], says: ['Smoke in three houses! Can you drive?', '¡Humo en tres casas! ¿Manejas tú?'], skin: 3, hair: DARK, tall: 1.14, wide: true, shirt: 0xc8862a, pants: 0xc8862a, vest: 0xe8d23c, beard: DARK, hat: 'fire', top: 0xd8342c },
    lola: { name: 'Lola', job: ['police officer', 'policía'], says: ['Somebody took the cake… and left prints!', 'Alguien se llevó el pastel… ¡y dejó huellas!'], skin: 1, hair: RED, cut: 'tail', shirt: 0x4f7fc0, pants: 0x1f2a44, tie: 0x1f2a44, hat: 'police', top: 0x1f2a44 },
    pipo: { name: 'Pipo', job: ['clown', 'payaso'], says: ['Juggling is easy. Falling is easier!', 'Hacer malabares es fácil. ¡Caerse, más!'], skin: 0, hair: 0xe0452a, cut: 'puffs', clown: true, wide: true, shirt: 0xffcf33, pants: 0x3a7fd0, bib: 0x3a7fd0, shoes: 0xd8342c, hat: 'cone', top: 0x8a4fd0 },
    rosa: { name: 'Rosa', job: ['farmer', 'granjera'], says: ['The cows are waiting. Gently!', 'Las vacas esperan. ¡Con cariño!'], skin: 2, hair: DARK, cut: 'long', shirt: 0xd8584a, pants: 0x3f6aa8, bib: 0x3f6aa8, shoes: 0x3a5a3a, hat: 'straw', top: 0xe8cf86 },
    ramon: { name: 'Ramón', job: ['farmer', 'granjero'], says: ['My hens lay eggs everywhere but at home.', 'Mis gallinas ponen en todos lados menos en casa.'], skin: 3, hair: GREY, cut: 'bald', beard: GREY, wide: true, shirt: 0x7a9a4a, pants: 0x5a4632, bib: 0x5a4632, hat: 'straw', top: 0xd9ba6a },
    ines: { name: 'Inés', job: ['grandmother', 'abuela'], says: ['With eight apples I bake you a pie!', '¡Con ocho manzanas te hago una tarta!'], skin: 1, hair: GREY, cut: 'bun', glasses: 0x8a5a34, tall: .92, shirt: 0xb79be8, skirt: 0x6a5a8a, apron: 0xf6efe0 },
    iris: { name: 'Iris', job: ['gardener', 'jardinera'], says: ['Tulips for Yaya? She will love them.', '¿Tulipanes para Yaya? Le van a encantar.'], skin: 4, hair: DARK, cut: 'curls', shirt: 0xf08fb0, pants: 0x4f7a4a, bib: 0x4f7a4a, hat: 'straw', top: 0xf0dc9a },
    gino: { name: 'Gino', job: ['pizza cook', 'pizzero'], says: ['Three pizzas, still steaming. Hurry!', 'Tres pizzas, recién salidas. ¡Corre!'], skin: 1, hair: DARK, moustache: DARK, wide: true, shirt: 0xffffff, pants: 0x3a3f4f, apron: 0xd8342c, hat: 'chef', top: 0xffffff, hold: 'pizza' },
    otto: { name: 'Otto', job: ['driving examiner', 'examinador de manejo'], says: ['Belt on, mirrors… and off we go.', 'Cinturón, espejos… y arrancamos.'], skin: 0, hair: BLOND, moustache: BLOND, glasses: 0x23304a, shirt: 0xf4efe4, pants: 0x6a6f7a, tie: 0xb3261e, vest: 0x5a6a4a, hold: 'board' },
    tito: { name: 'Tito', job: ['loves ducks', 'fan de los patitos'], says: ['My ducks swam away! All six of them!', '¡Mis patitos se fueron nadando! ¡Los seis!'], skin: 2, hair: BROWN, kid: true, shirt: 0xffe04a, pants: 0x2f7fe0, shoes: 0xe0559a, hat: 'cap', top: 0x2f7fe0 },
    vulca: { name: 'Vulca', job: ['volcano scientist', 'vulcanóloga'], says: ['Stay a while. It rumbles every three minutes!', 'Quédate un rato. ¡Ruge cada tres minutos!'], skin: 4, hair: DARK, cut: 'puffs', glasses: 0xe0452a, shirt: 0xe07a1c, pants: 0x4a4f5c, coat: 0xf2f2ee, hold: 'board' },
    paco: { name: 'Paco', job: ['cowhand', 'vaquero'], says: ['Five calves on the run. Saddle up!', 'Cinco terneros sueltos. ¡A por ellos!'], skin: 2, hair: BROWN, moustache: BROWN, shirt: 0xc23a34, pants: 0x2f4a78, vest: 0x6a452a, shoes: 0x6a452a, scarf: 0xffcf33, hat: 'cowboy', top: 0x8a5a34 },
    lumi: { name: 'Lumi', job: ['snow kid', 'peque de la nieve'], says: ['Help me build the biggest snowman!', '¡Ayúdame a hacer el muñeco más grande!'], skin: 0, hair: BLOND, cut: 'long', kid: true, shirt: 0xe0559a, pants: 0x6a4fd0, scarf: 0x58c8e0, hat: 'beanie', top: 0x58c8e0 },
    sam: { name: 'Sam', job: ['hiker', 'excursionista'], says: ['Down here! My foot!', '¡Aquí abajo! ¡Mi pie!'], skin: 1, hair: RED, beard: RED, shirt: 0xd8342c, pants: 0x6a6048, scarf: 0x2f8a7a, hat: 'beanie', top: 0xffcf33 },
    petra: { name: 'Petra', job: ['bone digger', 'paleontóloga'], says: ['Something huge is buried here…', 'Aquí hay algo enorme enterrado…'], skin: 2, hair: GREY, cut: 'bob', glasses: 0x3a2a1a, shirt: 0xd9c79a, pants: 0x9a8258, vest: 0x8a7448, shoes: 0x5a4632, hat: 'ranger', top: 0xc8b078 },
    lulu: { name: 'Lulú', job: ['runs the ring toss', 'la de los aros'], says: ['Five rings, one prize. Step up!', 'Cinco aros, un premio. ¡Pase, pase!'], skin: 3, hair: 0xe0559a, cut: 'bob', shirt: 0xf4efe4, skirt: 0xd8342c, vest: 0xd8342c, tie: 0xffcf33, hat: 'tophat', top: 0x23304a },
    poppy: { name: 'Poppy', job: ['popcorn seller', 'vendedora de palomitas'], says: ['So many orders! Can you remember them?', '¡Cuántos pedidos! ¿Te los sabes?'], skin: 0, hair: 0xe07a1c, cut: 'puffs', shirt: 0xffffff, pants: 0xd8342c, apron: 0xf2c230, hat: 'cap', top: 0xd8342c },
    jay: { name: 'Jay', job: ['streetball player', 'crack del barrio'], says: ['Five in the net and you are on my team.', 'Cinco adentro y estás en mi equipo.'], skin: 5, hair: DARK, tall: 1.2, shirt: 0xe0552a, pants: 0x1a1d26, shorts: true, hat: 'band', top: 0xffffff, hold: 'ball' },
    max: { name: 'Max', job: ['runs the taxis', 'jefe de los taxis'], says: ['People are waiting all over town!', '¡Hay gente esperando por toda la ciudad!'], skin: 2, hair: DARK, moustache: DARK, wide: true, shirt: 0xf2c230, pants: 0x23304a, vest: 0x1a1d26, hat: 'cap', top: 0xf2c230, hold: 'board' },
    edgar: { name: 'Edgar', job: ['museum guide', 'guía del museo'], says: ['Did you hear the bones rattle too?', '¿Tú también oíste crujir los huesos?'], skin: 4, hair: GREY, cut: 'bald', glasses: 0xd9b24a, shirt: 0xf4efe4, pants: 0x2b2f3c, coat: 0x2f4a3a, tie: 0xb3261e },
    tomas: { name: 'Tomás', job: ['bell ringer', 'campanero'], says: ['Listen first. Then ring!', 'Primero escucha. ¡Luego toca!'], skin: 1, hair: BROWN, cut: 'bob', shirt: 0x8a7a5a, pants: 0x4a3a2a, coat: 0x6a5238, scarf: 0xb3261e },
    hazel: { name: 'Hazel', job: ['park ranger', 'guardaparques'], says: ['The squirrels are behind with their nuts.', 'Las ardillas van atrasadas con las nueces.'], skin: 3, hair: RED, cut: 'tail', shirt: 0x9a8a5a, pants: 0x4a5a34, hat: 'ranger', top: 0x5a6a3a },
    pilar: { name: 'Pilar', job: ['market trader', 'vendedora del mercado'], says: ['Fresh fish! And do not forget the cheese.', '¡Pescado fresco! Y no olvides el queso.'], skin: 2, hair: DARK, cut: 'bun', wide: true, shirt: 0x3f8a5a, skirt: 0x7a3f5a, apron: 0xf0e2c0, scarf: 0xe0552a },
    roxy: { name: 'Roxy', job: ['rock star', 'estrella de rock'], says: ['The crowd wants a solo. Yours!', 'El público quiere un solo. ¡El tuyo!'], skin: 0, hair: 0x8a3fd0, cut: 'mohawk', shirt: 0x1a1d26, pants: 0x1a1d26, vest: 0x3a3a44, shoes: 0xd8342c, hold: 'guitar' },
    bjorn: { name: 'Björn', job: ['woodcutter', 'leñador'], says: ['The lodge is cold. Six logs will do.', 'Hace frío en la cabaña. Con seis troncos basta.'], skin: 0, hair: RED, beard: RED, tall: 1.18, wide: true, shirt: 0xb3261e, pants: 0x3a4f78, braces: 0x3a2a1a, hat: 'beanie', top: 0x3a5a3a },
    kiki: { name: 'Kiki', job: ['rally driver', 'piloto de rally'], says: ['Brakes are for later. Go, go, go!', 'Los frenos, para después. ¡Dale, dale!'], skin: 1, hair: DARK, cut: 'long', shirt: 0x2f6fd0, pants: 0x2f6fd0, hat: 'helmet', top: 0xffffff },
    dolly: { name: 'Dolly', job: ['runs the breakfast room', 'la del desayuno'], says: ['Two pancakes, one egg… or was it the other way?', 'Dos panqueques, un huevo… ¿o era al revés?'], skin: 1, hair: BLOND, cut: 'bun', shirt: 0x8fd0c8, skirt: 0x8fd0c8, apron: 0xffffff, glasses: 0xe0559a },
    jack: { name: 'Jack', job: ['pumpkin farmer', 'el de las calabazas'], says: ['They grow faster than I can carry!', '¡Crecen más rápido de lo que cargo!'], skin: 4, hair: GREY, beard: GREY, shirt: 0xe07a1c, pants: 0x3f5a8a, bib: 0x3f5a8a, hat: 'straw', top: 0xd9ba6a },
    zoe: { name: 'Zoe', job: ['skater', 'skater'], says: ['Do as I do. Helmet hair does not matter.', 'Haz lo mismo que yo. ¡Sin miedo!'], skin: 3, hair: 0x2f8fd8, cut: 'long', shirt: 0x58c44a, pants: 0x3a3f4f, shorts: true, shoes: 0xffffff, hat: 'cap', top: 0x1a1d26 },
    nereo: { name: 'Nereo', job: ['looks after the fish', 'cuida a los peces'], says: ['My fish have four questions for you.', 'Mis peces tienen cuatro preguntas para ti.'], skin: 4, hair: GREY, beard: GREY, shirt: 0x14507a, pants: 0x14507a, hat: 'captain', top: 0xffffff },
    bella: { name: 'Bella', job: ['off to the beach', 'de camino a la playa'], says: ['I packed nothing! Help me shop?', '¡No traje nada! ¿Me ayudas a comprar?'], skin: 2, hair: DARK, cut: 'long', glasses: 0xe0452a, shirt: 0xff8fb0, skirt: 0xffcf33, hat: 'straw', top: 0xffffff },
    stella: { name: 'Stella', job: ['astronomer', 'astrónoma'], says: ['Ask me about the moon. No, I ask you!', 'Pregúntame por la luna. No, ¡pregunto yo!'], skin: 5, hair: DARK, cut: 'puffs', glasses: 0xffcf33, shirt: 0x2a2450, skirt: 0x2a2450, coat: 0x4a3f8a },
    dina: { name: 'Dina', job: ['donut baker', 'la de las donas'], says: ['Sugar on top, and off you go!', '¡Azúcar por encima y a repartir!'], skin: 1, hair: 0xe883b4, cut: 'bun', shirt: 0xf7b6cf, pants: 0x6a4a3a, apron: 0xffffff, hat: 'chef', top: 0xf7b6cf },
    marina: { name: 'Marina', job: ['lifeguard', 'guardavidas'], says: ['Three out there are tired. Swim with me!', 'Hay tres sin fuerzas. ¡Al agua!'], skin: 3, hair: BLOND, cut: 'tail', shirt: 0xe0362c, pants: 0xe0362c, shorts: true, hat: 'cap', top: 0xffffff },
    zorp: { name: 'Zorp', job: ['not from here', 'no es de por aquí'], says: ['Blip. Blop. You say it now.', 'Blip. Blop. Ahora dilo tú.'], alien: true, shirt: 0xb8c4d0, pants: 0x8a96a8 },
    olga: { name: 'Olga', job: ['mechanic', 'mecánica'], says: ['Seven parts and the old truck runs again.', 'Siete piezas y la vieja camioneta revive.'], skin: 1, hair: DARK, cut: 'bun', shirt: 0x6a7a8a, pants: 0x3a5a8a, bib: 0x3a5a8a, shoes: 0x3a2a1a, scarf: 0xd8342c, hold: 'wrench' },
    coco: { name: 'Coco', job: ['fruit seller', 'vendedor de fruta'], says: ['You do the change, I do the smiling.', 'Tú das el vuelto, yo sonrío.'], skin: 5, hair: DARK, cut: 'curls', shirt: 0x58c44a, pants: 0xd9c79a, shorts: true, apron: 0xf08a24, hat: 'straw', top: 0xe8cf86 },
    ada: { name: 'Ada', job: ['needs a taxi', 'espera un taxi'], says: ['Taxi!', '¡Taxi!'], skin: 1, hair: GREY, cut: 'bob', shirt: 0x8a4fd0, skirt: 0x3a3f4f, coat: 0xb39a78, scarf: 0xffcf33, glasses: 0x23304a },
    hugo: { name: 'Hugo', job: ['needs a taxi', 'espera un taxi'], says: ['Taxi!', '¡Taxi!'], skin: 4, hair: DARK, beard: DARK, tall: 1.12, shirt: 0xf4efe4, pants: 0x2b2f3c, coat: 0x2b2f3c, tie: 0x2f8a7a },
    mei: { name: 'Mei', job: ['needs a taxi', 'espera un taxi'], says: ['Taxi!', '¡Taxi!'], skin: 0, hair: DARK, cut: 'long', shirt: 0xe0452a, pants: 0x3a5a8a, scarf: 0xf4efe4, hat: 'beanie', top: 0xe0452a },
    // at the space center and on the Moon
    stella: { name: 'Stella', job: ['pilot of the spaceship', 'piloto de la nave'], says: ['The rocket is fuelled. Walk up to the tower and get in!', 'El cohete está listo. ¡Ve a la torre y sube!'], skin: 3, hair: DARK, cut: 'puffs', shirt: 0xf07a1c, pants: 0xf07a1c, scarf: 0xf4f4f4, shoes: 0x2b2f3a },
    cosmo: { name: 'Cosmo', job: ['moon geologist', 'geólogo lunar'], says: ['These rocks are older than the dinosaurs!', '¡Estas rocas son más viejas que los dinosaurios!'], skin: 1, hair: GREY, beard: GREY, glasses: 0x3a3f4f, shirt: 0x4f7fc0, pants: 0x3a3f4f },
    dusty: { name: 'Dusty', job: ['rover mechanic', 'mecánica lunar'], says: ['Take a rover and show me what you can do!', '¡Toma un vehículo y muéstrame qué sabes hacer!'], skin: 2, hair: RED, cut: 'tail', shirt: 0xd8342c, pants: 0x3f6aa8 },
    vega: { name: 'Vega', job: ['astronomer', 'astrónoma'], says: ['So many stars. Do you know them?', 'Cuántas estrellas. ¿Las conoces?'], skin: 4, hair: DARK, cut: 'bun', glasses: 0xffcf33, shirt: 0x6a4fd0, pants: 0x2b2f3a },
    zib: { name: 'Zib', job: ['one of the green ones', 'de la gente verde'], says: ['Bip bop? Bip bop!', '¿Bip bop? ¡Bip bop!'], alien: true, skin: 0, tall: .8, shirt: 0x8a5ad0, pants: 0x4a3a8a, shoes: 0xffcf33 },
  };

  function make(key) {
    const who = list[key], g = new THREE.Group(), made = new Map(), mat = c => made.get(c) || made.set(c, new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })).get(c);
    const green = 0x7fd06a, skin = mat(who.alien ? green : SKIN[who.skin]), shirt = mat(who.shirt), pants = mat(who.pants ?? who.skirt), shoe = mat(who.shoes ?? 0x3a2f2a), dark = mat(0x1a0f0c), white = mat(0xffffff), hair = mat(who.hair ?? DARK);
    const put = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, typeof m === 'number' ? mat(m) : m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
    const cyl = (rt, rb, h, n = 16) => new THREE.CylinderGeometry(rt, rb, h, n), ball = r => new THREE.SphereGeometry(r, 16, 12), box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    // part of a tube: `from` and `long` in radians, 0 is the front
    const wrap = (rt, rb, h, from, long) => new THREE.CylinderGeometry(rt, rb, h, 20, 1, true, from, long), dome = (r, part = .5) => new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI * part);
    const pivot = (x, y) => { const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p); return p; }, W = who.wide ? 1.22 : 1;

    const legs = [-1, 1].map(side => {
      const leg = pivot(side * .3 * W, 1.85), bare = who.skirt || who.shorts;
      if (who.shorts) put(cyl(.3, .29, .85), pants, 0, -.4, 0, leg);
      if (bare) put(cyl(.18, .14, 1.5), skin, 0, -.9, 0, leg); else put(cyl(.29 * W, .22, 1.55), pants, 0, -.74, 0, leg);
      put(box(who.clown ? .6 : .44, .24, who.clown ? 1.25 : .78), shoe, 0, -1.72, who.clown ? .3 : .12, leg); return leg;
    });
    put(cyl(.56 * W, .52 * W, .35), pants, 0, 1.87, 0).scale.z = .68;
    if (who.skirt) put(cyl(.56 * W, .88 * W, 1.05), pants, 0, 1.6, 0).scale.z = .8;
    put(cyl(.55 * W, .58 * W, 1.45), shirt, 0, 2.72, 0).scale.z = who.wide ? .8 : .64;
    const deep = who.wide ? .8 : .66, round = (rt, rb, h, y, color, from, long) => { const o = put(wrap(rt * W, rb * W, h, from, long), color, 0, y, 0); o.scale.z = deep; return o; };
    if (who.coat) round(.62, .74, 2.1, 2.42, who.coat, .42, Math.PI * 2 - .84);
    if (who.vest) { round(.61, .63, 1.2, 2.84, who.vest, .32, Math.PI * 2 - .64); if (key === 'bruno') round(.625, .64, .14, 2.6, 0xf4f4f4, .32, Math.PI * 2 - .64); }
    if (who.apron) { round(.6, who.skirt ? 1.02 : .76, 1.75, 2.2, who.apron, -.75, 1.5).scale.z = who.skirt ? .86 : deep; round(.6, .6, .1, 2.35, who.apron, 0, Math.PI * 2); }
    if (who.bib) round(.6, .62, .95, 2.45, who.bib, -.8, 1.6);
    for (const c of [who.bib ?? who.braces]) if (c !== undefined) for (const s of [-1, 1]) for (const z of [1, -1]) put(box(.11, 1.15, .05), c, s * .27, 2.9, z * .58 * deep * W * .97);
    if (who.clown) for (const y of [2.5, 2.8, 3.1]) put(ball(.09), 0xd8342c, 0, y, .6 * deep * W);
    if (who.tie) put(box(.15, .8, .04), who.tie, 0, 2.86, .6 * deep * W);
    if (who.scarf) { const o = put(new THREE.TorusGeometry(.3, .13, 8, 18), who.scarf, 0, 3.46, 0); o.rotation.x = Math.PI / 2; put(box(.2, .62, .08), who.scarf, .2, 3.1, .46 * W); }
    const sleeve = mat(who.coat ?? who.shirt), short = who.shorts || who.apron || who.hat === 'nurse';
    const arms = [-1, 1].map(side => {
      const arm = pivot(side * .66 * (who.wide ? 1.15 : 1), 3.3);
      if (short) { put(cyl(.23, .22, .6), sleeve, 0, -.25, 0, arm); put(cyl(.16, .13, .9), skin, 0, -.9, 0, arm); } else put(cyl(.22, .16, 1.35), sleeve, 0, -.62, 0, arm);
      put(ball(.16), skin, 0, -1.4, 0, arm); arm.rotation.z = side * .13; return arm;
    });
    // in the hand that does not wave
    const hand = arms[0];
    if (who.hold === 'board') { put(box(.6, .78, .05), 0x8a5a34, 0, -1.35, .28, hand); put(box(.5, .64, .02), white, 0, -1.37, .315, hand); }
    if (who.hold === 'ball') put(ball(.36), 0xe07a1c, -.1, -1.55, .3, hand);
    if (who.hold === 'pizza') put(box(1, .14, 1), 0xd9b98a, -.1, -1.45, .55, hand);
    if (who.hold === 'wrench') { put(box(.11, .8, .07), 0xb8bec8, 0, -1.55, .2, hand); put(new THREE.TorusGeometry(.14, .05, 6, 12, Math.PI * 1.5), 0xb8bec8, 0, -2.05, .2, hand); }
    if (who.hold === 'guitar') { const b = new THREE.Group(); b.position.set(.1, 2.35, .62); b.rotation.z = -.95; g.add(b); put(cyl(.42, .42, .16), 0xd8342c, 0, -.35, 0, b).rotation.x = Math.PI / 2; put(cyl(.32, .32, .16), 0xd8342c, 0, .15, 0, b).rotation.x = Math.PI / 2; put(box(.11, 1.3, .08), 0x3a2418, 0, .9, .04, b); put(box(.2, .28, .08), dark, 0, 1.6, .04, b); }

    // the head turns as one piece, and is bigger on a child
    const head = new THREE.Group(); head.position.y = 3.5; if (who.kid) head.scale.setScalar(1.22); g.add(head);
    const on = (geo, m, x, y, z) => put(geo, m, x, y - 3.5, z, head);
    put(cyl(.2, .22, .3), skin, 0, 3.52, 0);
    if (who.alien) {
      on(ball(.8), skin, 0, 4.25, 0).scale.set(1.1, .95, .9); for (const s of [-1, 1]) { const eye = on(ball(.26), dark, s * .36, 4.28, .6); eye.scale.set(.8, 1.15, .5); eye.rotation.z = s * .35; on(ball(.06), white, s * .33, 4.42, .73); const a = on(cyl(.03, .03, .7, 6), green, s * .35, 5.2, 0); a.rotation.z = -s * .3; on(ball(.12), 0xffcf33, s * .46, 5.58, 0); }
      on(new THREE.TorusGeometry(.14, .03, 6, 12, Math.PI * .8), dark, 0, 3.92, .68).rotation.z = Math.PI * 1.1;
    } else {
      on(ball(.66), skin, 0, 4.12, 0).scale.set(.95, 1.05, .95); for (const x of [-.63, .63]) on(ball(.14), skin, x, 4.08, 0);
      for (const s of [-1, 1]) { on(ball(.095), white, s * .23, 4.16, .57); on(ball(.062), dark, s * .23, 4.16, .635); on(box(.2, .045, .05), who.cut === 'bald' ? GREY : hair, s * .23, 4.34, .59).rotation.z = -s * .1; }
      on(ball(who.clown ? .17 : .09), who.clown ? 0xe0362c : skin, 0, 3.98, .64);
      const mouth = on(new THREE.TorusGeometry(who.clown ? .17 : .13, who.clown ? .045 : .028, 6, 12, Math.PI * .8), who.clown ? 0xd8342c : who.skin > 3 ? 0x8a4a40 : 0xa8493f, 0, 3.88, .575); mouth.rotation.z = Math.PI * 1.1;
      if (who.glasses) { for (const s of [-1, 1]) on(new THREE.TorusGeometry(.15, .028, 6, 18), who.glasses, s * .23, 4.16, .67); on(box(.14, .03, .03), who.glasses, 0, 4.18, .68); for (const s of [-1, 1]) on(box(.03, .03, .6), who.glasses, s * .46, 4.18, .38).rotation.y = -s * .25; }
      if (who.beard) { const o = on(new THREE.SphereGeometry(.6, 18, 12, 0, Math.PI * 2, Math.PI * .5, Math.PI * .5), who.beard, 0, 3.98, .1); o.scale.set(1, 1.05, .98); const lip = on(box(.3, .07, .08), who.beard, 0, 3.93, .645); lip.castShadow = false; mouth.position.z = .7; mouth.position.y -= .04; }
      if (who.moustache) for (const s of [-1, 1]) on(ball(.1), who.moustache, s * .11, 3.9, .63).scale.set(1.5, .6, .6);
    }
    // hair: a cap tipped back off the forehead, and what hangs down or stands up
    const cut = who.alien ? '' : who.cut || 'short', lid = who.hat && who.hat !== 'band' && who.hat !== 'nurse';
    if (cut && cut !== 'bald' && cut !== 'mohawk') on(dome(.71, .52), hair, 0, 4.16, -.03).rotation.x = -.42;
    if (cut === 'bald') on(new THREE.SphereGeometry(.69, 20, 8, Math.PI * 1.02, Math.PI * .96, Math.PI * .42, Math.PI * .26), hair, 0, 4.12, 0);
    if (cut === 'bob' || cut === 'long') { const h = cut === 'bob' ? .9 : 1.6, o = on(wrap(.7, cut === 'bob' ? .76 : .66, h, Math.PI * .42, Math.PI * 1.16), hair, 0, 4.2 - h / 2, -.02); o.scale.z = .95; }
    if (cut === 'bun') on(ball(.3), hair, 0, lid ? 4.1 : 4.78, lid ? -.72 : -.42);
    if (cut === 'tail') { on(ball(.2), hair, 0, 4.3, -.72); const o = on(ball(.24), hair, 0, 3.85, -.86); o.scale.set(.8, 2, .8); o.rotation.x = .15; }
    if (cut === 'puffs') for (const s of [-1, 1]) on(ball(.36), hair, s * .7, lid ? 4.25 : 4.55, -.1);
    if (cut === 'curls') for (let i = 0; i < 34; i++) { const up = 1 - (i + .5) / 34, r = Math.sqrt(1 - up * up), a = i * 2.4, v = new THREE.Vector3(Math.cos(a) * r * .68, up * .7, Math.sin(a) * r * .68).applyAxisAngle(new THREE.Vector3(1, 0, 0), -.42); if (!lid || v.y < .25) on(ball(.17), hair, v.x, 4.18 + v.y, v.z - .03); }
    if (cut === 'mohawk') for (let i = 0; i < 7; i++) { const a = -.5 + i * .36, o = on(new THREE.ConeGeometry(.16, .62, 8), hair, 0, 4.14 + Math.cos(a) * .88, -Math.sin(a) * .84); o.rotation.x = -a; }
    const top = who.top, hat = who.hat;
    if (hat === 'cap') { on(dome(.75), top, 0, 4.3, -.02); const o = on(cyl(.5, .5, .07), top, 0, 4.34, .62); o.scale.z = .9; }
    if (hat === 'chef') { on(cyl(.62, .62, .5), top, 0, 4.72, -.05); on(ball(.72), top, 0, 5.15, -.05).scale.y = .62; }
    if (hat === 'straw') { on(cyl(1.2, 1.24, .07, 24), top, 0, 4.52, -.04); on(cyl(.58, .68, .5), top, 0, 4.76, -.04); on(cyl(.69, .7, .12), 0xb3503a, 0, 4.6, -.04); }
    if (hat === 'cowboy') { on(cyl(1.12, 1.12, .08, 24), top, 0, 4.52, -.02).scale.z = .88; on(cyl(.48, .68, .66), top, 0, 4.86, -.04); on(cyl(.69, .69, .11), 0x3a2418, 0, 4.6, -.04); for (const s of [-1, 1]) { const o = on(box(.1, .1, 1.3), top, s * 1.02, 4.62, -.02); o.rotation.z = s * .6; } }
    if (hat === 'fire') { on(dome(.76), top, 0, 4.36, -.02); on(cyl(.94, 1, .07, 24), top, 0, 4.38, -.08).scale.z = 1.12; on(box(.3, .36, .08), 0xffcf33, 0, 4.66, .68).rotation.x = -.3; on(box(.1, .14, 1.3), 0xffcf33, 0, 5.1, -.02).scale.z = .6; }
    if (hat === 'police' || hat === 'captain') { on(cyl(.7, .7, .22), hat === 'captain' ? 0x1f2a44 : top, 0, 4.52, -.02); on(cyl(.92, .74, .26, 24), top, 0, 4.76, -.02); const o = on(cyl(.5, .5, .06), 0x15181f, 0, 4.44, .5); o.rotation.x = .2; on(ball(.12), 0xffcf33, 0, 4.66, .78).scale.z = .5; }
    if (hat === 'beanie') { on(dome(.76), top, 0, 4.3, -.04); const o = on(new THREE.TorusGeometry(.7, .11, 8, 24), white, 0, 4.36, -.04); o.rotation.x = Math.PI / 2; on(ball(.2), white, 0, 5.14, -.04); }
    if (hat === 'tophat') { on(cyl(1, 1, .07, 24), top, 0, 4.6, -.02); on(cyl(.62, .6, .9), top, 0, 5.04, -.02); on(cyl(.63, .63, .14), 0xd8342c, 0, 4.72, -.02); }
    if (hat === 'ranger') { on(cyl(1.1, 1.14, .07, 24), top, 0, 4.5, -.02); on(cyl(.36, .66, .58), top, 0, 4.8, -.04); on(cyl(.68, .68, .1), 0x3a2418, 0, 4.57, -.04); }
    if (hat === 'helmet') { on(dome(.84, .62), top, 0, 4.16, -.08).rotation.x = -.62; const s = on(wrap(.855, .855, .2, Math.PI * .5, Math.PI), 0xd8342c, 0, 4.16, -.08); s.rotation.x = -.1; const v = on(wrap(.84, .8, .2, -1, 2), 0x23304a, 0, 4.66, .06); v.rotation.x = -.5; }
    if (hat === 'nurse') { on(box(.72, .34, .12), top, 0, 4.78, .26).rotation.x = -.35; on(box(.07, .2, .03), 0xd8342c, 0, 4.8, .34).rotation.x = -.35; on(box(.2, .07, .03), 0xd8342c, 0, 4.8, .34).rotation.x = -.35; }
    if (hat === 'cone') { const o = on(new THREE.ConeGeometry(.3, .7, 14), top, .2, 5.02, 0); o.rotation.z = -.25; on(ball(.13), 0xffcf33, .3, 5.4, 0); }
    if (hat === 'band') on(wrap(.7, .69, .2, 0, Math.PI * 2), top, 0, 4.42, 0).scale.z = .95;
    g.userData = { legs, arms, hand: 1.4, shoulder: .66 };
    return g;
  }
  return { list, make, tall: key => list[key].tall || (list[key].kid ? .72 : 1) };
})();
