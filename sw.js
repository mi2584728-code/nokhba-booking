/* Service worker: keeps the app usable with no connection.
   Pages are fetched from the network first, so a new deploy shows up
   immediately. Files are served from the cache and refreshed in the
   background. Bump CACHE_NAME with every deploy. */

const CACHE_NAME = 'nokhba-v39';

const SHELL = [
  'index.html',
  'admin.html',
  'card.html',
  'cards.html',
  'gate.html',
  'report.html',
  'compare.html',
  'file.html',
  'sheet.html',
  'manager.html',
  'monthly.html',
  'timetable.html',
  'quote.html',
  'referral.html',
  'archive.html',
  'teachers.html',
  'board.html',
  'attendance-report.html',
  'attendance-sheet.html',
  'parent.html',
  'import.html',
  'arrears.html',
  'settings.html',
  'cancel.html',
  'cancellations.html',
  'at-risk.html',
  'pricing.html',
  'balances.html',
  'late.html',
  'login.html',
  'messages.html',
  'weekly.html',
  'receipt.html',
  'quiz.html',
  'teacher.html',
  'faq.html',
  'privacy.html',
  'guide.html',
  'offline.html',
  'style.css',
  'admin.css',
  'card.css',
  'cards.css',
  'gate.css',
  'report.css',
  'quiz.css',
  'store.js',
  'script.js',
  'admin.js',
  'card.js',
  'cards.js',
  'gate.js',
  'report.js',
  'compare.js',
  'file.js',
  'sheet.js',
  'manager.js',
  'monthly.js',
  'timetable.js',
  'quote.js',
  'weekly.js',
  'receipt.js',
  'quiz.js',
  'teacher.js',
  'print.js',
  'qr.js',
  'cardpng.js',
  'attendance-sheet.js',
  'parent.js',
  'import.js',
  'arrears.js',
  'settings.js',
  'cancel.js',
  'cancellations.js',
  'at-risk.js',
  'pricing.js',
  'balances.js',
  'late.js',
  'login.js',
  'session-ui.js',
  'i18n.js',
  'csv.js',
  'theme.js',
  'pwa.js',
  'manifest.webmanifest',
  'icon-180.png',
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
