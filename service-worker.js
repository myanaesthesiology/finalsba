const CACHE_NAME = "final-sbas-pwa-v12-7-scroll-comments-icon";
const APP_SHELL = ["./index.html", "./manifest.webmanifest", "./icons/icon-fr-192.png", "./icons/icon-fr-512.png"];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(Promise.all([
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))),
    self.clients.claim()
  ]));
});
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Firebase remains network-only; the question bank itself is offline-capable.
  if (url.hostname === "www.gstatic.com" || url.hostname.endsWith("googleapis.com") || url.hostname.endsWith("firebaseio.com")) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then((response) => {
      const copy=response.clone(); caches.open(CACHE_NAME).then((cache)=>cache.put("./index.html",copy)); return response;
    }).catch(()=>caches.match("./index.html")));
    return;
  }
  if (url.origin === self.location.origin) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response)=>{if(response.ok){const copy=response.clone();caches.open(CACHE_NAME).then((cache)=>cache.put(request,copy));}return response;})));
  }
});
