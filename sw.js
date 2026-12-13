const CACHE_NAME = "solo-system-reference-match-v13";
const APP_FILES = ["./","./index.html","./styles.css","./app.js","./manifest.webmanifest","./solo-hero.svg","./solo-hero-part-1.txt","./solo-hero-part-2.txt","./solo-hero-part-3.txt","./solo-hero-part-4.txt","./solo-portraits.svg","./solo-hero-image-1.txt","./solo-hero-image-2.txt","./solo-hero-image-3.txt","./solo-hero-image-4.txt","./character-images/IMG_07d840bb-466e-431f-8c66-8c92f4f65e81.jpg","./character-images/IMG_8ab22d29-4f57-4b1c-9185-b727623590e5.jpg","./character-images/IMG_9330184c-6d35-405a-b9f6-d8afe8c958d6.jpg","./character-images/IMG_de40598d-a171-45f5-a697-09152865d3aa.jpg"];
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