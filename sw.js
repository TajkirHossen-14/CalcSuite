/**
 * sw.js — cache-first service worker so CalcSuite is installable and works offline.
 * Tool modules are cached lazily the first time each route is visited.
 */
// Bump this whenever a shell file changes. The activate handler deletes every
// cache that is not the current name, which is what forces an already-installed
// copy to pick up a new logo or stylesheet instead of serving the old one.
const CACHE = 'calcsuite-v12';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './css/variables.css',
  './css/base.css',
  './css/components.css',
  './css/themes.css',
  './js/main.js',
  './js/router.js',
  './js/tools.js',
  './Assets/Favicon/favicon.ico',
  './Assets/Favicon/favicon.svg',
  './Assets/Favicon/favicon-96x96.png',
  './Assets/Favicon/apple-touch-icon.png',
  './Assets/Favicon/icon-192x192.png',
  './Assets/Favicon/icon-512x512.png',
  './Assets/Favicon/web-app-manifest-192x192.png',
  './Assets/Favicon/web-app-manifest-512x512.png',
  './Assets/Logo/CalcSuite_Logo_256.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Never cache exchange-rate responses — the app caches those in localStorage itself.
  if (url.hostname.includes('exchangerate') || url.hostname.includes('frankfurter')) {
    event.respondWith(fetch(request).catch(() => new Response('{}', { headers: { 'Content-Type': 'application/json' } })));
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok && url.origin === location.origin) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
