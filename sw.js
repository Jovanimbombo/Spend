// Augmentez VERSION à chaque mise en ligne pour que les téléphones reçoivent la mise à jour.
const VERSION = 'spend-v1.3.0';
const FILES = [
  './', './index.html', './manifest.json', './css/styles.css',
  './js/theme.js', './js/i18n.js', './js/i18n-install.js', './js/storage.js', './js/charts.js', './js/vendor/chart.umd.min.js', './js/app.js',
  './assets/logo.png', './assets/logo.svg',
  './assets/icons/icon-192.png', './assets/icons/icon-512.png',
  './assets/icons/maskable-512.png', './assets/icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('spend-') && k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  event.respondWith(
    caches.open(VERSION)
      .then(cache => cache.match(req, { ignoreSearch: true })
        .then(hit => hit || fetch(req).catch(() =>
          req.mode === 'navigate' ? cache.match('./index.html') : Response.error())))
  );
});
