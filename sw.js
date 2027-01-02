/* Communiverse Demo PWA cache. Asset names are versioned by the GitHub Pages deployment. */
const CACHE = 'communiverse-demo-pwa-6d6b2a4fd3';
const PRECACHE = [
  './', './index.html', './app.css', './tema.css', './aplikasi.js', './app.js', './demo.js', './demo-events.js',
  './brand/icon-192.png', './brand/icon-512.png', './brand/icon-maskable-512.png', './brand/icon-180.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
