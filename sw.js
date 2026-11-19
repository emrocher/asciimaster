// aquarium.ascii service worker: the game opens fast and works offline.
// Pages: network first (always the latest version), cache as a fallback.
// Scripts, styles, icons, fonts: served from cache, refreshed in the background.
// The server (/api) is never cached.
const CACHE = 'aquarium-v16';
const CORE = ['/', '/index.html', '/style.css', '/data.js', '/fish.js', '/deco.js', '/styles.js', '/game.js', '/account.js', '/onboard.js', '/server.js', '/journal.js', '/tanks.js', '/species-man3.js', '/audio.js', '/market.js', '/pwa.js', '/manifest.webmanifest', '/favicon.ico', '/icons/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.pathname.startsWith('/api/') || url.pathname.startsWith('/.netlify/')) return;
  const sameSite = url.origin === location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameSite && !font) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put('/', copy)); return r; }).catch(() => caches.match('/')));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(req);
    const net = fetch(req).then((r) => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
