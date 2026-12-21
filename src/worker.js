const CACHE_NAME = 'fitball-shell-@@revision@@';
const APP_SHELL = [
  './stadium.webp',
  './link.js',
  './qrcode.js',
  './phone.html',
  './',
  './fonts/oswald_600.ttf',
  './fonts/plex_sans_400.ttf',
  './fonts/plex_sans_600.ttf',
  './fonts/oswald_700.ttf',
  './fonts/plex_sans_700.ttf',
  './fonts/plex_sans_500.ttf',

  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable.png',
  './apple-touch-icon.png',
  './logo-ball.png',
  './logo.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('fitball-shell-') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  // Only Fitball's own page is kept as the offline copy; other pages (a PDF, a write-up) pass straight through.
  const root = new URL('./', self.registration.scope);
  if (request.mode === 'navigate' && url.pathname !== root.pathname && url.pathname !== root.pathname + 'index.html') return;

  // Keep navigation fresh when online; fall back to the cached app shell offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async response => {
          if (!response.ok) return (await caches.match('./index.html')) || response;
          if (response.ok) {
            const copy = response.clone();
            try { await (await caches.open(CACHE_NAME)).put('./index.html',copy); } catch {}
          }
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Static same-origin app assets use cache-first, with network fill on a miss.
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
