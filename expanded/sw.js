const CACHE_NAME = "solo-system-v13-cinematic-hud";
const APP_FILES = ["./","./index.html","./styles.css","./app.js","./manifest.webmanifest","./power-training.js","./power-training.css","./redesign.css","./camera.js","./trainer3d.js","./character-images/IMG_07d840bb-466e-431f-8c66-8c92f4f65e81.jpg","./character-images/IMG_9330184c-6d35-405a-b9f6-d8afe8c958d6.jpg","./character-images/IMG_45c851d6-5396-4d09-a769-99e745f13930.jpg","./character-images/IMG_0802c1df-a8e5-49c5-82cf-abf026e81e5e.jpg","./character-images/IMG_9cbee220-a5cc-4245-bc86-b907dc9f2e91.jpg","./character-images/IMG_4f838015-5b02-4270-b013-d54f27500c81.jpg","./character-images/IMG_de40598d-a171-45f5-a697-09152865d3aa.jpg","./character-images/IMG_21c391f2-7e15-443a-a001-23d1079cf42f.jpg","./character-images/IMG_41ef5933-6bef-4403-8abc-6e0e629571f8.jpg","./character-images/IMG_8aac6c5b-060d-4c1e-8640-06ee09ffad9c.jpg","./character-images/IMG_8ab22d29-4f57-4b1c-9185-b727623590e5.jpg"];
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES)));
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
    const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)); return response;
  })));
});