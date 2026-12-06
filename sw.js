const CACHE_NAME = 'micro-arena-v2';
const ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './manifest.webmanifest',
  './icons/icon.svg',
  './js/rng.js',
  './js/audio.js',
  './js/storage.js',
  './js/arenas.js',
  './js/data/packs.js',
  './js/games/reflex.js',
  './js/games/stroop.js',
  './js/games/flashGrid.js',
  './js/games/speedMath.js',
  './js/games/oddOneOut.js',
  './js/games/perfectStop.js',
  './js/games/numberRush.js',
  './js/games/aimTrainer.js',
  './js/games/shadeHunter.js',
  './js/games/pitchMatch.js',
  './js/games/penaltyFlick.js',
  './js/games/quizArena.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
