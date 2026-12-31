'use strict';
const CACHE='theorymaster-offline-v28';
const BASE=new URL('./',self.location.href);
const assets=['./','./index.html','./flashcards-v2.css','./flashcards-v2.js','./study-tools.js','./pdf-qb-data.js','./pdf-qb.js','./mcq-bank.js','./mcq.js','./mcq.css','./manifest.webmanifest','./theorymaster-192.png','./theorymaster-512.png'].map(s=>new URL(s,BASE).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==BASE.origin||!url.pathname.startsWith(BASE.pathname))return;
 e.respondWith(fetch(e.request,{cache:"no-store"}).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy)).catch(()=>{});}return r;}).catch(async()=>{const cached=await caches.match(e.request,{cacheName:CACHE});if(cached)return cached;if(e.request.mode==='navigate')return caches.match(new URL('./',BASE).href,{cacheName:CACHE});return Response.error();}));
});
