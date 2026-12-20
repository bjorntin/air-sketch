const prefix = 'air-sketch-' + self.registration.scope + '-';
const version = prefix + 'v5';
const files = [
  './', './index.html', './styles.css', './title.svg', './app.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png',
  './src/audio.js', './src/canvas.js', './src/filters.js', './src/game.js',
  './src/gesture.js', './src/tracker.js', './src/words.js',
  './mediapipe/vision_bundle.mjs', './mediapipe/hand_landmarker.task',
  './mediapipe/wasm/vision_wasm_internal.js',
  './mediapipe/wasm/vision_wasm_internal.wasm',
  './mediapipe/wasm/vision_wasm_module_internal.js',
  './mediapipe/wasm/vision_wasm_module_internal.wasm',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== version) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    return await cache.match(request, { ignoreSearch: true }) || fetch(request);
  })());
});
