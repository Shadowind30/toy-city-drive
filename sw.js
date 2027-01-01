// Plays from the saved copy, so it opens at once with no internet or a bad one. Only the page itself is asked for
// each time, and not for long; a new page brings new ?v= numbers, and with them new files.
const CACHE = 'toycity-2', PAGE = new URL('./', location).href, PATIENCE = 2000;
// what the page does not name itself; the scripts and the style sheet are read from it
const ALSO = ['vendor/peerjs.min.js', 'vendor/qrcode.js', 'icons/icon-512.png'];

const get = url => fetch(url, { cache: 'no-cache' }).then(res => { if (!res.ok) throw new Error(url + ' ' + res.status); return res; });

// Saves a whole build: the files first and the page last, so what is saved always fits together.
let saving = Promise.resolve();
const save = page => saving = saving.catch(() => {}).then(async () => {
  const cache = await caches.open(CACHE), html = await page.clone().text(), before = await cache.match(PAGE);
  if (before && await before.text() === html) return;
  const named = [...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^":]+)"/g)].map(m => m[1]);
  const files = [...new Set([...named, ...ALSO])].map(f => new URL(f, PAGE).href);
  await Promise.all(files.map(async url => { if (!url.includes('?v=') || !await cache.match(url)) await cache.put(url, await get(url)); }));
  // another build published in the meantime: leave it for the next time
  const now = (await (await get(new URL('version.json', PAGE).href)).json()).v;
  if (!html.includes('game.js?v=' + now + '"')) throw new Error('mixed builds');
  await cache.put(PAGE, page);
  for (const req of await cache.keys()) if (req.url !== PAGE && !files.includes(req.url)) await cache.delete(req);
});

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(get(PAGE).then(save));
});

self.addEventListener('activate', e => e.waitUntil(caches.delete('toycity').then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  const bare = url.origin + url.pathname;
  if (bare === PAGE || bare === PAGE + 'index.html') {
    const saved = caches.open(CACHE).then(c => c.match(PAGE));
    if (!navigator.onLine) { e.respondWith(saved.then(res => res || fetch(PAGE))); return; }
    const fresh = get(PAGE);
    e.waitUntil(fresh.then(res => save(res.clone())).catch(() => {}));
    e.respondWith(saved.then(old => {
      const copy = fresh.then(res => res.clone());
      if (!old) return copy;
      // ?u= comes from the Update button: whoever pressed it wants the new one, and waits longer for it
      const late = new Promise(ok => setTimeout(ok, url.searchParams.has('u') ? 15000 : PATIENCE, old));
      return Promise.race([copy.catch(() => old), late]);
    }));
    return;
  }
  if (url.pathname.endsWith('/version.json')) return;   // always the newest, or nothing
  e.respondWith(caches.open(CACHE).then(c => c.match(req.url)).then(res => res || fetch(req)));
});
