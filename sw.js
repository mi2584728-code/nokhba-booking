/* Service worker: keeps the app usable with no connection.
   Pages are fetched from the network first, so a new deploy shows up
   immediately. Files are served from the cache and refreshed in the
   background. Bump CACHE_NAME with every deploy. */

const CACHE_NAME = 'nokhba-v22';

const SHELL = [
  'index.html',
  'admin.html',
  'card.html',
  'report.html',
  'quiz.html',
  'weekly.html',
  'receipt.html',
  'monthly.html',
  'teacher.html',
  'offline.html',
  'style.css',
  'admin.css',
  'card.css',
  'report.css',
  'quiz.css',
  'store.js',
  'script.js',
  'admin.js',
  'card.js',
  'report.js',
  'quiz.js',
  'weekly.js',
  'receipt.js',
  'monthly.js',
  'teacher.js',
  'qr.js',
  'i18n.js',
  'csv.js',
  'theme.js',
  'pwa.js',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          return key === CACHE_NAME ? null : caches.delete(key);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

function fromCacheOrNetwork(request) {
  return caches.match(request).then(function (cached) {
    const network = fetch(request).then(function (response) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
      return response;
    });

    return cached || network;
  });
}

self.addEventListener('fetch', function (event) {
  const request = event.request;

  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
          return response;
        })
        .catch(function () {
          return caches.match(request).then(function (cached) {
            return cached || caches.match('offline.html');
          });
        })
    );
    return;
  }

  event.respondWith(fromCacheOrNetwork(request));
});
