// LearnMax service worker - network-first so the app always shows the latest website.
// HTML/pages: always try the network first (never stale prices or wording);
// cached copy is used ONLY if the network fails (offline).
// Icons/manifest: cache-first. Everything else (Calendly, WhatsApp, fonts): untouched.
const CACHE = 'learnmax-v10';
const CORE = ['/offline.html', '/manifest.webmanifest', '/favicon.png', '/apple-touch-icon.png', '/icon-512.svg', '/icon-maskable-512.svg'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Calendly/WhatsApp/Google: straight to network
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match('/offline.html')))
    );
    return;
  }
  if (/\.(png|svg|ico|webmanifest)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    })));
  }
  // All other same-origin requests: network only, no caching.
});
