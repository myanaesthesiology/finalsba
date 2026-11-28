const CACHE_NAME="final-sbas-pwa-v13-3-typography";
const APP_SHELL=["./index.html","./manifest.webmanifest","./icons/icon-fr-192.png","./icons/icon-fr-512.png",
"./assets/app.css","./assets/reader.css","./assets/contrast.css","./assets/bootstrap.js","./assets/source-typography.js","./assets/core-app.js","./assets/study-enhancements.js",
"./assets/mobile-navigation.js","./assets/firebase-config.js","./assets/discussions.js","./assets/reader.js","./assets/pwa.js",
"./data/bank-index.json","./data/book-1.json","./data/book-2.json","./data/book-3.json","./data/book-4.json","./data/book-5.json","./data/figures.json"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("final-sbas-pwa-")&&k!==CACHE_NAME).map(k=>caches.delete(k)))),self.clients.claim()])));
self.addEventListener("message",event=>{
 if(event.data?.type==="SKIP_WAITING")self.skipWaiting();
 if(event.data?.type==="CACHE_FIGURES")event.waitUntil((async()=>{
 const urls=[...new Set(Array.isArray(event.data.urls)?event.data.urls:[])].slice(0,100);const cache=await caches.open(CACHE_NAME);let cached=0,failed=0;
 for(const url of urls){if(!/^https:\/\/u\.cubeupload\.com\//.test(url)){failed++;continue;}try{const res=await fetch(new Request(url,{mode:"no-cors"}));if(res.ok||res.type==="opaque"){await cache.put(url,res.clone());cached++;}else failed++;}catch{failed++;}}
 event.source?.postMessage({type:"CACHE_FIGURES_RESULT",cached,failed,total:urls.length});
 })());
});
self.addEventListener("fetch",event=>{
 const req=event.request;if(req.method!=="GET")return;const url=new URL(req.url);
 if(url.hostname.endsWith("googleapis.com")||url.hostname.endsWith("firebaseio.com")||url.hostname==="www.gstatic.com")return;
 if(url.hostname==="u.cubeupload.com"){event.respondWith(caches.open(CACHE_NAME).then(async cache=>{const cached=await cache.match(req,{ignoreVary:true});if(cached)return cached;const response=await fetch(req);if(response.ok||response.type==="opaque")event.waitUntil(cache.put(req,response.clone()));return response;}).catch(()=>caches.match(req)));return;}
 if(url.origin!==self.location.origin)return;
 if(req.mode==="navigate"){event.respondWith(fetch(req).then(res=>{if(res.ok){const copy=res.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put("./index.html",copy)));}return res;}).catch(()=>caches.match("./index.html")));return;}
 event.respondWith(caches.match(req,{ignoreSearch:true}).then(cached=>cached||fetch(req).then(res=>{if(res.ok){const copy=res.clone();event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(req,copy)));}return res;})));
});