// Network first, so an update shows up at once; the saved copy is only used offline.
const CACHE = 'toycity';
const FILES = ['./', 'style.css', 'city.js', 'stars.js', 'motocross.js', 'football.js', 'baseball.js', 'detail.js', 'fuse.js', 'airrace.js', 'jetski.js', 'transit.js', 'interiors.js', 'country.js', 'mountain.js', 'ferry.js', 'volcano.js', 'cranes.js', 'viaduct.js', 'westside.js', 'river.js', 'airports.js', 'sfx.js', 'net.js', 'nav.js', 'carnival.js', 'map.js', 'digger.js', 'roads.js', 'traffic.js', 'cars.js', 'ethan.js', 'pets.js', 'hazards.js', 'crossings.js', 'rivals.js', 'i18n.js', 'daynight.js', 'weather.js', 'fireworks.js', 'game.js', 'version.js', 'version.json', 'vendor/three.min.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

// one saved copy per file, whatever its ?v= number
const key = url => url.split(/[?#]/)[0];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(async f => {
    const res = await fetch(f, { cache: 'reload' });
    if (!res.ok) throw new Error(f + ' ' + res.status);
    await c.put(key(new URL(f, location).href), res);
  }))));
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(req.url, { cache: 'no-cache' });
      if (res.ok) await cache.put(key(req.url), res.clone()).catch(() => {});
      return res;
    } catch (err) {
      const saved = await cache.match(key(req.url));
      if (saved) return saved;
      throw err;
    }
  })());
});
