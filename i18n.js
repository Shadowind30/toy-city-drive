// English or Spanish, following the browser's first preferred language.
const I18N = (() => {
  const texts = {
    en: {
      duelPlace: '🏁 Race meeting point', duelAlone: 'Race the computer. To race a friend, tap Cars, then Play together.', duelOnFoot: 'Get in a car to race.', duelWait: '⏳ {name} is not here yet', duelReady: '✅ You   ✅ {name}', duelLap1: '1 lap', duelLaps: '{n} laps', duelQuit: '✖ Leave the race',
      duelSet: 'Ready…', duelGo: 'GO!', duelHud: '{place}  Lap {lap}/{laps}', first: '🥇 1st', second: '🥈 2nd', you: 'You', youWin: '🏆 You win!', theyWin: '🏁 {name} wins!', stillRacing: 'still racing…', leftRace: 'left the race', theyDone: '{name} has finished! Keep going.', theyCalled: '{name} is at the race meeting point 🚦',
      lapReady: 'Cross the line', lapRecord: 'Best {time}', lapDone: '🏁 Lap: {time}', lapBest: '🏆 New best lap: {time}!',
      whoPet: 'Bring a pet, if you like', petNone: 'No pet',
      getOnBike: '🏍 Get on {name}', rideWith: '👥 Ride with {name}', passengerCar: '{name} is driving. Enjoy the ride!', yourTurn: 'You are driving now!',
      dig: '⛏ Dig', tip: '⬇ Tip it out', level: '🧹 Level the ground', getOnDigger: '🚜 Get on the excavator', howToDig: 'Turn with ◀ ▶, then tap Dig. Tip the soil out where you want a hill.', digEdge: 'Too close to the fence to dig here.', digBusy: 'Somebody is standing in the way.',
      starPlace: '⭐ Star chase', starAlone: 'Chase the stars against the computer. To play with friends, tap Cars, then Play together.', starBusy: 'A star chase is on. You can start the next one when it is over.', starRounds: '{n} rounds', starCalled: '{name} is at the star yard ⭐', starQuit: '✖ Leave the game',
      starPrep: 'Drive wherever you like! The first star appears in {n} seconds.', starHere: '🌟 The star is here! Look for the beam of light.', starMoved: 'Nobody got it. The star has moved!', starNext: 'Get ready for the next one.', starMine: '⭐ You got the star!', starTheirs: '⭐ {name} got the star.',
      starSudden: '⚡ It is a tie! The next star decides.', starWatch: '⚡ It is a tie! The leaders play for one last star.', starExtra: '⚡ Sudden death', starRound: '⭐ Round {n}/{of}', starIn: 'Star in {time}', starFar: '🌟 {n} m · {time}', starTie: '🤝 It is a tie!', starLeft: 'left the game',
      motoPlace: '🏍 Motocross', motoAlone: 'Race the computer over the jumps. To race friends, tap Cars, then Play together.', motoOnFoot: 'Get on one of the bikes to race or to ride around.', motoRivals: '🤖 CPU riders: {n}', motoCalled: '{name} is at the motocross course 🏍', motoReady: 'Full speed up the ramps!',
      howToMoto: 'Go fast up a ramp and you take off! Mud slows you down.', motoLap: '🏍 Lap {n}/{of}', motoJump: '🛫 Jump: {n} m', motoBest: '🏆 Longest jump yet: {n} m!', motoOut: 'did not finish',
      batPlace: '⚾ 1 Million Baseball', batAway: '✖ Leave', batWon: '🏆 You won!', batWonText: '{feet} ft with one swing!\nA new game starts from zero: money, upgrades and record.', batChange: '💱 Change {feet} ft for ${cash}', up_power: 'Power', up_bat: 'Bat', up_eye: 'Eye', up_fans: 'Fans', batFull: 'Full!', batGo: '⚾ Bat!', batSwing: '⚾ Swing',
      batHow: 'Watch the ball! Move the bat with the arrows to where it comes, and swing ⚾ just as it gets to you.', batSaved: '📦 {feet} ft', batShop: '🛒 Upgrades', batBest: 'LONGEST HIT', batGoal: 'GOAL: 1,000,000 FT', batEarly: 'Too early!', batLate: 'Too late!', batWide: 'Too far from the ball!',
      penPlace: '⚽ Penalties', pen1: 'You against the computer. Take turns kicking and keeping goal.', pen2: 'You two play against each other!', pen3: 'Two against two: the computer joins as the fourth.', pen4: 'Two against two!', penRounds: '{n} kicks each',
      penCalled: '{name} is waiting on the football pitch ⚽', cpuName: '🤖 CPU', kick: '⚽ Hold to kick', penKick: 'Your kick! Aim with the arrows, hold ⚽ and let go in the green.', penKeep: 'You are in goal! Dive with ◀ ▶. Add ▲ for high balls.', penWatch: '{name} takes the next one.',
      sudden: '⚡ Sudden death', roleKick: '⚽ You kick', roleKeep: '🧤 You keep', roleWatch: '👀 Cheer!', pen_goal: 'GOAL!', pen_save: 'SAVED!', pen_miss: 'MISSED!', penWin: '🏆 You win!', penLose: 'So close!',
      getOnJet: '🚤 Get on {name}', howToSwim: '🏊 You are swimming! Walk back on to land anywhere.', howToJet: 'Steer with ◀ ▶. You can go wherever there is open water. Go fast up a ramp to jump!', jetPlace: '🚤 Jet ski beach', jetAlone: 'Race through the arches against the computer. To race friends, tap Cars, then Play together.', jetOnFoot: 'Get on one of the jet skis at the jetty.', jetRivals: '🤖 CPU riders: {n}', jetCalled: '{name} is at the jet ski beach 🚤', jetReady: 'Through the golden arches! Each one gives you a boost.', jetLap: '🚤 Lap {n}/{of} · 🚩 {r}/{all}', jetMissed: 'Missed arches: {n} (+{s} s)', jet_bay: 'South bay', jet_west: 'Sunset coast', jet_fire: 'Round the volcano', jet_island: 'Whole island',
      goIn: '🚪 Go in: {name}', goOut: '🚪 Go out', run: 'Run', outOfBreath: '😮‍💨 Out of breath! Rest a moment.', room_home: 'House', room_school: 'School', room_hospital: 'Hospital', room_police: 'Police station', room_fire: 'Fire station', room_barn: 'Barn', room_igloo: 'Igloo', room_circus: 'Circus', toy_home: 'Turn on the TV', toy_home_off: 'Turn off the TV', toy_school: 'Ring the bell', toy_hospital: 'Look at the X-ray', toy_hospital_off: 'Switch off the X-ray', toy_police: 'Open the cell', toy_police_off: 'Close the cell', toy_fire: 'Sound the alarm', toy_barn: 'Say hello to the cows', toy_igloo: 'Light the fire', toy_igloo_off: 'Put out the fire', toy_circus: 'Start the show',
      raceCar: '🏎 Everybody gets the same kind of race car.', statSpeed: 'Top speed', statAccel: 'Acceleration', statTurn: 'Turning', statRough: 'Off road', best_concept: 'Fastest start', best_bus: 'Shrugs off bumps', best_suv: 'Goes anywhere', best_racer: 'Top speed', best_coupe: 'Best brakes', best_sedan: 'Siren on 📣', best_truck: 'Hills? What hills?', best_sports: 'Good at it all', best_bubble: 'Tight turns', best_scooter: 'Tightest turns', best_street: 'Fastest of all', best_cruiser: 'Rolls on and on', best_cross: 'King of the mud',
      airPlace: '🛩 Plane race', airAlone: 'Fly through the rings against the computer. To race friends, tap Cars, then Play together.', airOnFoot: 'Get in one of the racing planes.', airRivals: '🤖 CPU pilots: {n}', airCalled: '{name} is at the plane race 🛩', airReady: 'Through the golden rings! Each one gives you a boost.',
      airLap: '🛩 Lap {n}/{of} · ⭕ {r}/{all}', airMissed: 'Missed rings: {n} (+{s} s)', air_city: 'City sprint', air_snow: 'Snow run', air_fire: 'Fire and rock', air_tour: 'Grand island tour',
      goDown: '🚇 Go down to the subway', goUp: '⬆ Go up, exit {n}', getOnBus: '🚌 Get on bus {n}', getOnSub: '🚇 Get on the subway', onBus: 'The bus stops at every stop. Get off at any of them.', onSub: 'The subway stops at every station. Get off at any of them.', nowHere: 'now', trainRide: '🚂 The train stops at every platform. Touch ▲ or ▼ to drive it yourself.',
      newYear: '🎆 Happy New Year {year}!',
      carnival: 'CARNIVAL', wheel: 'Big wheel', coaster: 'Roller coaster', slides: 'Water slides', karts: 'Go-karts', bumpers: 'Bumper cars', fun_wheel: 'Get on the big wheel', fun_coaster: 'Get on the roller coaster', fun_slide: 'Go down the water slide', fun_kart: 'Get in a go-kart', fun_bumper: 'Get in a bumper car', howWheel: '🎡 Drag to look around. You can get off when your cabin is down again.', howCoaster: '🎢 Hold on tight!', howKart: '🏎 Drive round the track. Your best lap is kept!', howBumper: '💥 Bump into the others!', again: '🎢 Stay on for another ride, or get off.',
      tickles: '🌋 Hee hee! Stop, that tickles!', achoo: '🌋 Aah... aaah... ACHOO!', blessYou: '♨️ Splash! Bless you, volcano. Better not tickle it again!', blessCar: '🌋 Bless you, volcano! Cars make it sneeze.',
      eruption: '🌋 The volcano is erupting! Enjoy the show, it is safe from here.',
      ticket: '🎫 Buy a ticket to {name}', ticketBought: '🎫 You have a ticket to {name}. Wait near the desk: you get on when the plane comes.', planeIn: '🎫 Plane in {time}', planeNow: '🎫 The plane is here', planeHere: '🎫 Your plane is at the gate! Go to the ticket desk to get on.', planeOnFoot: '🎫 Your plane is here! Get off to board it.', welcome: '✈ Welcome aboard! Next stop: {name}.', landed: '✈ You have landed at {name}.',
      duelBusy: 'A race is on. You can start the next one when it is over.', bikeFull: 'There is only room for two on a bike.',
      rivals: '🤖 CPU cars: {n}', level0: 'Easy', level1: 'Medium', level2: 'Hard', place3: '🥉 3rd', placeN: '{n}th',
      newVersion: 'New version available', update: 'Update',
      together: '👥 Play together', roomHost: 'Host a game', roomJoin: 'Join', roomLeave: 'Leave', roomInput: 'Room code',
      roomHow: 'For two to four devices on the same Wi-Fi. One hosts, the others type the code.', opening: 'Opening a room…', waiting: 'Type this code on the other devices, or scan it with their cameras. You can start playing meanwhile.', joining: 'Joining {code}…',
      friendOn: 'You are playing together: {n} players. Pick a car!', friendIn: '👥 A friend has joined.', friendLost: '{name} is no longer connected.', passenger: '{name} is driving the train. Enjoy the ride!', friendAway: '{name} has paused.', carTaken: 'Somebody already has that one.',
      noRoom: 'There is no room with that code.', noLink: 'The devices could not reach each other. Check that both are on the same Wi-Fi.', offline: 'Could not reach the matchmaking service. Check the internet connection.', roomFull: 'That room already has four players.', versions: 'The two devices have different versions of the game. Reload it on both.', lost: 'The connection was lost. The same code still works while the host is there.', shortCode: 'The code has {n} characters.',
      play: '▶ Play', close: '✕ Close',
      who: 'Pick your character', pick: 'Pick your car or bike', cars: '🚗 Cars', map: '🗺 Map', bird: '🎥 Bird view', three: '🎥 3D view',
      getOff: '🚶 Get off', getOn: '🚗 Get on {name}', getOnTrain: '🚂 Get on the train', blocked: 'Something is on the track.', sail: '⛴ Sail to {name}', plane: 'Plane', heli: 'Helicopter', getOnHeli: '🚁 Get on the helicopter', departing: '✈ A flight is about to leave.', liftFirst: 'Lift off with ⤒ first.',
      howToHover: '⤒ ⤓ go up and down, ▲ ▼ forwards and back. Land on open ground to get off.', getOnPlane: '✈ Get on the plane', climb: 'Climb', dive: 'Descend',
      howToFly: 'Speed up with ▲, then hold ⤒ to take off. Land on a runway.', findRunway: 'You can only come down at an airport.', crane: '🏗 Crane ride', cable: '🚡 Cable car to {name}',
      openMap: 'Open the map', mapScreen: 'Map of the island', closeMap: 'Close the map', centre: 'Show where I am', tapMap: 'Tap to set a route', zoomIn: 'Zoom in', zoomOut: 'Zoom out', sound: 'Sound on or off', horn: 'Horn', clearRoute: 'Cancel the route',
      routing: 'Route set. Follow the pink line.', arrived: 'You have arrived.',
      reset: 'Put the car back at its start', full: 'Fullscreen', time: 'Time and weather in the city', forecast: 'Next 24 hours · chance of rain', resume: '▶ Continue', more: 'More buttons', keysHelp: '← ↑ ↓ → drive or walk · Shift run · E get on or off · H horn · C view · M map', now: 'Now',
      left: 'Steer left', right: 'Steer right', down: 'Brake and reverse', up: 'Accelerate',
      view: 'Toy city seen from the game camera',
      noFull: 'This browser has no fullscreen. On iPhone: Share → Add to Home Screen, then open the game from there.',
      noGl: 'This browser could not start 3D graphics (WebGL).',
    },
    es: {
      duelPlace: '🏁 Punto de carreras', duelAlone: 'Compite contra la computadora. Para competir con un amigo, toca Carros y luego Jugar juntos.', duelOnFoot: 'Súbete a un carro para competir.', duelWait: '⏳ {name} aún no llega', duelReady: '✅ Tú   ✅ {name}', duelLap1: '1 vuelta', duelLaps: '{n} vueltas', duelQuit: '✖ Salir de la carrera',
      duelSet: 'Listos…', duelGo: '¡YA!', duelHud: '{place}  Vuelta {lap}/{laps}', first: '🥇 1.º', second: '🥈 2.º', you: 'Tú', youWin: '🏆 ¡Ganaste!', theyWin: '🏁 ¡Ganó {name}!', stillRacing: 'aún en carrera…', leftRace: 'salió de la carrera', theyDone: '¡{name} ya llegó! Sigue hasta la meta.', theyCalled: '{name} está en el punto de encuentro de carreras 🚦',
      lapReady: 'Cruza la meta', lapRecord: 'Mejor {time}', lapDone: '🏁 Vuelta: {time}', lapBest: '🏆 ¡Nueva mejor vuelta: {time}!',
      whoPet: 'Lleva una mascota, si quieres', petNone: 'Sin mascota',
      getOnBike: '🏍 Subir: {name}', rideWith: '👥 Ir con {name}', passengerCar: '{name} conduce. ¡Disfruta el paseo!', yourTurn: '¡Ahora conduces tú!',
      dig: '⛏ Cavar', tip: '⬇ Descargar', level: '🧹 Aplanar el terreno', getOnDigger: '🚜 Subir a la excavadora', howToDig: 'Gira con ◀ ▶ y toca Cavar. Descarga la tierra donde quieras un montículo.', digEdge: 'Demasiado cerca de la valla para cavar aquí.', digBusy: 'Hay alguien en medio.',
      starPlace: '⭐ Caza de estrellas', starAlone: 'Caza estrellas contra la computadora. Para jugar con amigos, toca Carros y luego Jugar juntos.', starBusy: 'Hay una caza en curso. Podrás empezar la siguiente cuando termine.', starRounds: '{n} rondas', starCalled: '{name} está en el patio de estrellas ⭐', starQuit: '✖ Salir del juego',
      starPrep: '¡Conduce a donde quieras! La primera estrella aparece en {n} segundos.', starHere: '🌟 ¡La estrella está aquí! Busca el rayo de luz.', starMoved: 'Nadie la atrapó. ¡La estrella se movió!', starNext: 'Prepárate para la siguiente.', starMine: '⭐ ¡Atrapaste la estrella!', starTheirs: '⭐ {name} atrapó la estrella.',
      starSudden: '⚡ ¡Empate! La próxima estrella decide.', starWatch: '⚡ ¡Empate! Los líderes juegan por una última estrella.', starExtra: '⚡ Muerte súbita', starRound: '⭐ Ronda {n}/{of}', starIn: 'Estrella en {time}', starFar: '🌟 {n} m · {time}', starTie: '🤝 ¡Empate!', starLeft: 'salió del juego',
      motoPlace: '🏍 Motocross', motoAlone: 'Compite contra la computadora sobre los saltos. Para competir con amigos, toca Carros y luego Jugar juntos.', motoOnFoot: 'Súbete a una de las motos para competir o pasear.', motoRivals: '🤖 Pilotos CPU: {n}', motoCalled: '{name} está en la pista de motocross 🏍', motoReady: '¡A toda velocidad por las rampas!',
      howToMoto: '¡Sube rápido una rampa y saldrás volando! El lodo te frena.', motoLap: '🏍 Vuelta {n}/{of}', motoJump: '🛫 Salto: {n} m', motoBest: '🏆 ¡Tu salto más largo: {n} m!', motoOut: 'no terminó',
      batPlace: '⚾ Béisbol del Millón', batAway: '✖ Salir', batWon: '🏆 ¡Ganaste!', batWonText: '¡{feet} ft de un solo golpe!\nEl juego nuevo empieza de cero: dinero, mejoras y récord.', batChange: '💱 Cambiar {feet} ft por ${cash}', up_power: 'Fuerza', up_bat: 'Bate', up_eye: 'Vista', up_fans: 'Fans', batFull: '¡Máximo!', batGo: '⚾ ¡A batear!', batSwing: '⚾ Batear',
      batHow: '¡Mira la bola! Mueve el bate con las flechas hacia donde viene y batea ⚾ justo cuando llegue.', batSaved: '📦 {feet} ft', batShop: '🛒 Mejoras', batBest: 'GOLPE MÁS LARGO', batGoal: 'META: 1,000,000 FT', batEarly: '¡Muy pronto!', batLate: '¡Muy tarde!', batWide: '¡Lejos de la bola!',
      penPlace: '⚽ Penales', pen1: 'Tú contra la computadora. Se turnan para patear y atajar.', pen2: '¡Ustedes dos se enfrentan!', pen3: 'Dos contra dos: la computadora juega como cuarto.', pen4: '¡Dos contra dos!', penRounds: '{n} tiros cada uno',
      penCalled: '{name} espera en la cancha de fútbol ⚽', cpuName: '🤖 CPU', kick: '⚽ Mantén y patea', penKick: '¡Te toca patear! Apunta con las flechas, mantén ⚽ y suelta en lo verde.', penKeep: '¡Estás en el arco! Lánzate con ◀ ▶. Agrega ▲ para balones altos.', penWatch: '{name} patea el siguiente.',
      sudden: '⚡ Muerte súbita', roleKick: '⚽ Pateas tú', roleKeep: '🧤 Atajas tú', roleWatch: '👀 ¡Anima!', pen_goal: '¡GOL!', pen_save: '¡ATAJADA!', pen_miss: '¡FALLÓ!', penWin: '🏆 ¡Ganaste!', penLose: '¡Por poco!',
      getOnJet: '🚤 Subir: {name}', howToSwim: '🏊 ¡Estás nadando! Sal del agua por donde quieras.', howToJet: 'Gira con ◀ ▶. Puedes ir a cualquier parte con agua abierta. ¡Sube rápido una rampa para saltar!', jetPlace: '🚤 Playa de motos de agua', jetAlone: 'Compite por los arcos contra la computadora. Para competir con amigos, toca Carros y luego Jugar juntos.', jetOnFoot: 'Súbete a una de las motos de agua del muelle.', jetRivals: '🤖 Pilotos CPU: {n}', jetCalled: '{name} está en la playa de motos de agua 🚤', jetReady: '¡Por los arcos dorados! Cada uno te da un impulso.', jetLap: '🚤 Vuelta {n}/{of} · 🚩 {r}/{all}', jetMissed: 'Arcos fallados: {n} (+{s} s)', jet_bay: 'Bahía sur', jet_west: 'Costa del ocaso', jet_fire: 'Alrededor del volcán', jet_island: 'Toda la isla',
      goIn: '🚪 Entrar: {name}', goOut: '🚪 Salir', run: 'Correr', outOfBreath: '😮‍💨 ¡Sin aliento! Descansa un momento.', room_home: 'Casa', room_school: 'Escuela', room_hospital: 'Hospital', room_police: 'Comisaría', room_fire: 'Estación de bomberos', room_barn: 'Granero', room_igloo: 'Iglú', room_circus: 'Circo', toy_home: 'Encender la tele', toy_home_off: 'Apagar la tele', toy_school: 'Tocar la campana', toy_hospital: 'Ver la radiografía', toy_hospital_off: 'Apagar la radiografía', toy_police: 'Abrir la celda', toy_police_off: 'Cerrar la celda', toy_fire: 'Activar la alarma', toy_barn: 'Saludar a las vacas', toy_igloo: 'Encender el fuego', toy_igloo_off: 'Apagar el fuego', toy_circus: 'Empezar la función',
      raceCar: '🏎 Todos reciben el mismo tipo de coche de carreras.', statSpeed: 'Velocidad', statAccel: 'Aceleración', statTurn: 'Giro', statRough: 'Fuera de pista', best_concept: 'Arranca primero', best_bus: 'Ni nota los golpes', best_suv: 'Va a todas partes', best_racer: 'Gran velocidad', best_coupe: 'Frena mejor', best_sedan: 'Sirena con 📣', best_truck: '¿Qué cuestas?', best_sports: 'Bueno en todo', best_bubble: 'Giros cerrados', best_scooter: 'Gira en nada', best_street: 'El más rápido', best_cruiser: 'Rueda y rueda', best_cross: 'Rey del barro',
      airPlace: '🛩 Carrera de aviones', airAlone: 'Vuela por los aros contra la computadora. Para competir con amigos, toca Carros y luego Jugar juntos.', airOnFoot: 'Súbete a uno de los aviones de carreras.', airRivals: '🤖 Pilotos CPU: {n}', airCalled: '{name} está en la carrera de aviones 🛩', airReady: '¡Por los aros dorados! Cada uno te da un impulso.',
      airLap: '🛩 Vuelta {n}/{of} · ⭕ {r}/{all}', airMissed: 'Aros fallados: {n} (+{s} s)', air_city: 'Sprint por la ciudad', air_snow: 'Ruta de la nieve', air_fire: 'Fuego y roca', air_tour: 'Gran vuelta a la isla',
      goDown: '🚇 Bajar al metro', goUp: '⬆ Subir, salida {n}', getOnBus: '🚌 Subir al bus {n}', getOnSub: '🚇 Subir al metro', onBus: 'El bus para en todas las paradas. Baja en la que quieras.', onSub: 'El metro para en todas las estaciones. Baja en la que quieras.', nowHere: 'ahora', trainRide: '🚂 El tren para en todos los andenes. Toca ▲ o ▼ para conducirlo.',
      newYear: '🎆 ¡Feliz Año Nuevo {year}!',
      carnival: 'CARNAVAL', wheel: 'Noria', coaster: 'Montaña rusa', slides: 'Toboganes de agua', karts: 'Karts', bumpers: 'Autos chocones', fun_wheel: 'Subir a la noria', fun_coaster: 'Subir a la montaña rusa', fun_slide: 'Tirarse por el tobogán', fun_kart: 'Subir a un kart', fun_bumper: 'Subir a un auto chocón', howWheel: '🎡 Arrastra para mirar alrededor. Puedes bajar cuando tu cabina vuelva abajo.', howCoaster: '🎢 ¡Agárrate fuerte!', howKart: '🏎 Da vueltas a la pista. ¡Se guarda tu mejor vuelta!', howBumper: '💥 ¡Choca con los demás!', again: '🎢 Quédate para otra vuelta o baja.',
      tickles: '🌋 ¡Ji, ji! ¡Para, que me haces cosquillas!', achoo: '🌋 Aah... aaah... ¡ACHÍS!', blessYou: '♨️ ¡Splash! ¡Salud, volcán! Mejor no hacerle más cosquillas.', blessCar: '🌋 ¡Salud, volcán! Los coches lo hacen estornudar.',
      eruption: '🌋 ¡El volcán hace erupción! Disfruta, desde aquí no hay peligro.',
      ticket: '🎫 Comprar boleto: {name}', ticketBought: '🎫 Tienes boleto para {name}. Espera cerca del mostrador: subirás cuando llegue el avión.', planeIn: '🎫 Avión en {time}', planeNow: '🎫 El avión está aquí', planeHere: '🎫 ¡Tu avión está en la puerta! Ve al mostrador para subir.', planeOnFoot: '🎫 ¡Tu avión está aquí! Bájate para abordarlo.', welcome: '✈ ¡Bienvenido a bordo! Próxima parada: {name}.', landed: '✈ Aterrizaste en {name}.',
      duelBusy: 'Hay una carrera en curso. Podrás empezar la siguiente cuando termine.', bikeFull: 'En una moto solo caben dos.',
      rivals: '🤖 Autos CPU: {n}', level0: 'Fácil', level1: 'Medio', level2: 'Difícil', place3: '🥉 3.º', placeN: '{n}.º',
      newVersion: 'Hay una versión nueva', update: 'Actualizar',
      together: '👥 Jugar juntos', roomHost: 'Crear partida', roomJoin: 'Unirse', roomLeave: 'Salir', roomInput: 'Código de la sala',
      roomHow: 'Para dos a cuatro dispositivos en el mismo Wi-Fi. Uno crea la partida y los demás escriben el código.', opening: 'Abriendo una sala…', waiting: 'Escribe este código en los otros dispositivos o escanéalo con su cámara. Mientras tanto puedes empezar a jugar.', joining: 'Entrando a {code}…',
      friendOn: '¡Están jugando juntos: {n} jugadores! Elige un carro.', friendIn: '👥 Se unió un amigo.', friendLost: '{name} ya no está conectado.', passenger: '{name} conduce el tren. ¡Disfruta el paseo!', friendAway: '{name} está en pausa.', carTaken: 'Alguien ya tiene ese.',
      noRoom: 'No hay ninguna sala con ese código.', noLink: 'Los dispositivos no pudieron conectarse. Revisa que ambos estén en el mismo Wi-Fi.', offline: 'No se pudo contactar el servicio de salas. Revisa la conexión a internet.', roomFull: 'Esa sala ya tiene cuatro jugadores.', versions: 'Los dos dispositivos tienen versiones distintas del juego. Recárgalo en ambos.', lost: 'Se perdió la conexión. El mismo código sirve mientras siga quien creó la partida.', shortCode: 'El código tiene {n} caracteres.',
      play: '▶ Jugar', close: '✕ Cerrar',
      who: 'Elige tu personaje', pick: 'Elige tu carro o moto', cars: '🚗 Carros', map: '🗺 Mapa', bird: '🎥 Vista aérea', three: '🎥 Vista 3D',
      getOff: '🚶 Bajar', getOn: '🚗 Subir: {name}', getOnTrain: '🚂 Subir al tren', blocked: 'Hay algo en la vía.', sail: '⛴ Navegar a {name}', plane: 'Avión', heli: 'Helicóptero', getOnHeli: '🚁 Subir al helicóptero', departing: '✈ Un vuelo está por salir.', liftFirst: 'Primero despega con ⤒.',
      howToHover: '⤒ ⤓ para subir y bajar, ▲ ▼ para avanzar y retroceder. Aterriza en terreno libre para bajarte.', getOnPlane: '✈ Subir al avión', climb: 'Subir', dive: 'Bajar',
      howToFly: 'Acelera con ▲ y mantén ⤒ para despegar. Aterriza en una pista.', findRunway: 'Solo puedes bajar en un aeropuerto.', crane: '🏗 Paseo en grúa', cable: '🚡 Teleférico a {name}',
      openMap: 'Abrir el mapa', mapScreen: 'Mapa de la isla', closeMap: 'Cerrar el mapa', centre: 'Mostrar dónde estoy', tapMap: 'Toca para trazar una ruta', zoomIn: 'Acercar', zoomOut: 'Alejar', sound: 'Activar o quitar el sonido', horn: 'Bocina', clearRoute: 'Cancelar la ruta',
      routing: 'Ruta lista. Sigue la línea rosada.', arrived: 'Llegaste.',
      reset: 'Devolver el carro a su puesto', full: 'Pantalla completa', time: 'Hora y clima en la ciudad', forecast: 'Próximas 24 horas · posibilidad de lluvia', resume: '▶ Continuar', more: 'Más botones', keysHelp: '← ↑ ↓ → conducir o caminar · Shift correr · E subir o bajar · H bocina · C vista · M mapa', now: 'Ahora',
      left: 'Girar a la izquierda', right: 'Girar a la derecha', down: 'Frenar y retroceder', up: 'Acelerar',
      view: 'Ciudad de juguete vista desde la cámara del juego',
      noFull: 'Este navegador no tiene pantalla completa. En iPhone: Compartir → Agregar a inicio, y abre el juego desde ahí.',
      noGl: 'Este navegador no pudo iniciar los gráficos 3D (WebGL).',
    },
  };
  const carNames = {
    es: ['Cometa Blanco', 'Bus Naranja', 'Camioneta Roja', 'Llama Azul', 'Fantasma Plateado', 'Patrulla Negra',
      'Camión Mostaza', 'Rayo Verde', 'Centella Azul', 'Avispa Amarilla', 'Scooter Menta', 'Cohete Urbano', 'Crucero de Hierro', 'Saltabarros'],
  };

  const stationNames = {
    en: ['Central', 'East Village', 'North Heights', 'West End', 'South Shore'],
    es: ['Central', 'Villa Este', 'Lomas del Norte', 'Barrio Oeste', 'Costa Sur'],
  };
  const portNames = {
    en: ['City harbour', 'Snow dock', 'Mountain dock', 'Desert dock', 'South beach', 'Carnival Island'],
    es: ['Puerto de la ciudad', 'Muelle nevado', 'Muelle de la montaña', 'Muelle del desierto', 'Playa sur', 'Isla del Carnaval'],
  };

  const airportNames = { en: ['City Airport', 'Snow Airport'], es: ['Aeropuerto Ciudad', 'Aeropuerto Nevado'] };

  const preferred = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
  const lang = /^es\b/i.test(preferred) ? 'es' : 'en';
  const t = (key, vars = {}) => texts[lang][key].replace(/\{(\w+)\}/g, (_, v) => vars[v]);

  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));
  if (carNames[lang]) CARS.list.forEach((car, n) => { car.name = carNames[lang][n]; });
  if (lang === 'es') CARS.racers.forEach((car, n) => { car.name = 'Bólido ' + ['Rojo', 'Azul', 'Amarillo', 'Verde', 'Morado', 'Blanco', 'Naranja'][n]; });

  return { lang, t, airports: airportNames[lang], ports: portNames[lang], stations: stationNames[lang] };
})();
