// English or Spanish, following the browser's first preferred language.
const I18N = (() => {
  const texts = {
    en: {
      newVersion: 'New version available', update: 'Update',
      who: 'Pick your character', pick: 'Pick your car', cars: '🚗 Cars', map: '🗺 Map', bird: '🎥 Bird view', three: '🎥 3D view',
      getOff: '🚶 Get off', getOn: '🚗 Get on {name}', getOnTrain: '🚂 Get on the train', blocked: 'Something is on the track.', sail: '⛴ Sail to {name}', plane: 'Plane', heli: 'Helicopter', getOnHeli: '🚁 Get on the helicopter', departing: '✈ A flight is about to leave.', liftFirst: 'Lift off with ⤒ first.',
      howToHover: '⤒ ⤓ go up and down, ▲ ▼ forwards and back. Land on open ground to get off.', getOnPlane: '✈ Get on the plane', climb: 'Climb', dive: 'Descend',
      howToFly: 'Speed up with ▲, then hold ⤒ to take off. Land on a runway.', findRunway: 'You can only come down at an airport.', crane: '🏗 Crane ride', cable: '🚡 Cable car to {name}',
      openMap: 'Open the map', mapScreen: 'Map of the island', closeMap: 'Close the map', centre: 'Show where I am', tapMap: 'Tap to set a route', zoomIn: 'Zoom in', zoomOut: 'Zoom out', sound: 'Sound on or off', horn: 'Horn', clearRoute: 'Cancel the route',
      routing: 'Route set. Follow the pink line.', arrived: 'You have arrived.',
      reset: 'Put the car back at its start', full: 'Fullscreen', time: 'Time in the city',
      left: 'Steer left', right: 'Steer right', down: 'Brake and reverse', up: 'Accelerate',
      view: 'Toy city seen from the game camera',
      noFull: 'This browser has no fullscreen. On iPhone: Share → Add to Home Screen, then open the game from there.',
      noGl: 'This browser could not start 3D graphics (WebGL).',
    },
    es: {
      newVersion: 'Hay una versión nueva', update: 'Actualizar',
      who: 'Elige tu personaje', pick: 'Elige tu carro', cars: '🚗 Carros', map: '🗺 Mapa', bird: '🎥 Vista aérea', three: '🎥 Vista 3D',
      getOff: '🚶 Bajar', getOn: '🚗 Subir: {name}', getOnTrain: '🚂 Subir al tren', blocked: 'Hay algo en la vía.', sail: '⛴ Navegar a {name}', plane: 'Avión', heli: 'Helicóptero', getOnHeli: '🚁 Subir al helicóptero', departing: '✈ Un vuelo está por salir.', liftFirst: 'Primero despega con ⤒.',
      howToHover: '⤒ ⤓ para subir y bajar, ▲ ▼ para avanzar y retroceder. Aterriza en terreno libre para bajarte.', getOnPlane: '✈ Subir al avión', climb: 'Subir', dive: 'Bajar',
      howToFly: 'Acelera con ▲ y mantén ⤒ para despegar. Aterriza en una pista.', findRunway: 'Solo puedes bajar en un aeropuerto.', crane: '🏗 Paseo en grúa', cable: '🚡 Teleférico a {name}',
      openMap: 'Abrir el mapa', mapScreen: 'Mapa de la isla', closeMap: 'Cerrar el mapa', centre: 'Mostrar dónde estoy', tapMap: 'Toca para trazar una ruta', zoomIn: 'Acercar', zoomOut: 'Alejar', sound: 'Activar o quitar el sonido', horn: 'Bocina', clearRoute: 'Cancelar la ruta',
      routing: 'Ruta lista. Sigue la línea rosada.', arrived: 'Llegaste.',
      reset: 'Devolver el carro a su puesto', full: 'Pantalla completa', time: 'Hora en la ciudad',
      left: 'Girar a la izquierda', right: 'Girar a la derecha', down: 'Frenar y retroceder', up: 'Acelerar',
      view: 'Ciudad de juguete vista desde la cámara del juego',
      noFull: 'Este navegador no tiene pantalla completa. En iPhone: Compartir → Agregar a inicio, y abre el juego desde ahí.',
      noGl: 'Este navegador no pudo iniciar los gráficos 3D (WebGL).',
    },
  };
  const carNames = {
    es: ['Cometa Blanco', 'Bus Naranja', 'Camioneta Roja', 'Llama Azul', 'Fantasma Plateado', 'Patrulla Negra',
      'Camión Mostaza', 'Rayo Verde', 'Centella Azul', 'Avispa Amarilla'],
  };

  const stationNames = {
    en: ['Central', 'East Village', 'North Heights', 'West End', 'South Shore'],
    es: ['Central', 'Villa Este', 'Lomas del Norte', 'Barrio Oeste', 'Costa Sur'],
  };
  const portNames = {
    en: ['City harbour', 'Snow dock', 'Mountain dock', 'Desert dock', 'South beach'],
    es: ['Puerto de la ciudad', 'Muelle nevado', 'Muelle de la montaña', 'Muelle del desierto', 'Playa sur'],
  };

  const preferred = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
  const lang = /^es\b/i.test(preferred) ? 'es' : 'en';
  const t = (key, vars = {}) => texts[lang][key].replace(/\{(\w+)\}/g, (_, v) => vars[v]);

  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));
  if (carNames[lang]) CARS.list.forEach((car, n) => { car.name = carNames[lang][n]; });

  return { lang, t, ports: portNames[lang], stations: stationNames[lang] };
})();
