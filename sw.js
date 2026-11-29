const CACHE_VERSION = 'v3.0.6';
const CACHE_NAME = `iam-futur-${CACHE_VERSION}`;

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './styles/app.css',
  './js/state.js',
  './js/catalog.js',
  './js/analytics.js',
  './js/views.js',
  './js/main.js',
  './manifest.json',
  './repdb_catalog.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/iam-futur-icono-oscuro.svg',
  './icons/iam-futur-icono-lima.svg',
  './icons/iam-futur-logo-claro.svg',
  './icons/iam-futur-logo-oscuro.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith('iam-futur-') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

function isStaticAsset(url) {
  const path = url.pathname;
  return (
    path.endsWith('/') ||
    path.endsWith('/index.html') ||
    path.endsWith('/manifest.json') ||
    path.endsWith('/repdb_catalog.js') ||
    path.includes('/styles/') ||
    path.includes('/js/') ||
    path.includes('/media_repdb/') ||
    path.includes('/icons/')
  );
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never cache API endpoints (/api/*)
  if (url.origin === self.location.origin && url.pathname.startsWith('/api/')) {
    return;
  }

  // Navigation requests: network-first with offline fallback to cached index.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put('./index.html', copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Same-origin static assets (including media_repdb/*): cache-first
  if (url.origin === self.location.origin && isStaticAsset(url)) {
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
  }
});

