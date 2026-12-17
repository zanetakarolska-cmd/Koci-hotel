/* Koci hotel: działa offline. Zmień VERSION po każdej aktualizacji plików. */
const VERSION = 'koci-hotel-v41';
const FILES = [
  './', 'index.html', 'ankieta.html', 'rezerwacja/index.html', 'pakiety.js', 'manifest.webmanifest',
  'fonts/fonts.css', 'fonts/fredoka-latin.woff2', 'fonts/fredoka-latin-ext.woff2',
  'fonts/nunito-latin.woff2', 'fonts/nunito-latin-ext.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* Najpierw z pamięci (szybko i bez internetu), w tle pobierz nowszą wersję. */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  /* Strony: najpierw internet (max 3 s), żeby od razu była najnowsza wersja; bez internetu z pamięci. */
  if (req.mode === 'navigate') {
    const path = new URL(req.url).pathname, page = path.includes('/rezerwacja/') ? 'rezerwacja/index.html' : path.endsWith('ankieta.html') ? 'ankieta.html' : 'index.html';
    e.respondWith(caches.open(VERSION).then(async cache => {
      const net = fetch(req, {cache: 'no-store'}).then(res => { if (res.ok) cache.put(page, res.clone()); return res; });
      const timeout = new Promise(r => setTimeout(r, 3000));
      try { const res = await Promise.race([net, timeout]); if (res) return res; } catch (err) {}
      return (await cache.match(page)) || net;
    }));
    return;
  }
  /* Cennik (pakiety.js): też najpierw internet, żeby ceny i opisy były zawsze aktualne. */
  if (new URL(req.url).pathname.endsWith('/pakiety.js')) {
    e.respondWith(caches.open(VERSION).then(async cache => {
      const net = fetch(req, {cache: 'no-store'}).then(res => { if (res.ok) cache.put('pakiety.js', res.clone()); return res; });
      const timeout = new Promise(r => setTimeout(r, 3000));
      try { const res = await Promise.race([net, timeout]); if (res) return res; } catch (err) {}
      return (await cache.match('pakiety.js')) || net;
    }));
    return;
  }
  const key = req.mode === 'navigate' ? 'index.html' : req;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(key, {ignoreSearch: true});
    const net = fetch(req).then(res => { if (res.ok) cache.put(key, res.clone()); return res; }).catch(() => hit || Response.error());
    if (hit) { e.waitUntil(net); return hit; }
    return net;
  }));
});
