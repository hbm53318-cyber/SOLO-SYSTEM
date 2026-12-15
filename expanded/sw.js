const CACHE_NAME = "solo-system-v9-mentor-roster";
const APP_FILES = ["./","./index.html","./styles.css","./app.js","./manifest.webmanifest","./camera.js","./trainer3d.js","../character-images/IMG_07d840bb-466e-431f-8c66-8c92f4f65e81.jpg","../character-images/IMG_9330184c-6d35-405a-b9f6-d8afe8c958d6.jpg","../character-images/IMG_45c851d6-5396-4d09-a769-99e745f13930.jpg","../character-images/IMG_0802c1df-a8e5-49c5-82cf-abf026e81e5e.jpg","../character-images/IMG_9cbee220-a5cc-4245-bc86-b907dc9f2e91.jpg","../character-images/IMG_4f838015-5b02-4270-b013-d54f27500c81.jpg","../character-images/IMG_de40598d-a171-45f5-a697-09152865d3aa.jpg","../character-images/IMG_8ab22d29-4f57-4b1c-9185-b727623590e5.jpg","../character-images/solo-roster-zoro.svg","../character-images/solo-roster-nami.svg","../character-images/solo-roster-kakashi.svg","../character-images/solo-roster-vegeta.svg","../character-images/solo-roster-yamato.svg"];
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