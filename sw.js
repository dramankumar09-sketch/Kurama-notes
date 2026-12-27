const CACHE_NAME='kurama-offline-v10';
const APP_SHELL=['./','./index.html','./manifest.webmanifest','./icon.svg?v=5','./apple-touch-icon.png?v=7'];
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFJS_WORKER='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const FREEHAND_ENGINE='https://cdn.jsdelivr.net/npm/perfect-freehand@1.2.3/+esm';

self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  await cache.addAll(APP_SHELL);
  // Cache the PDF engine during installation so opening the reader works offline.
  for(const asset of [PDFJS,PDFJS_WORKER,FREEHAND_ENGINE]){
   try{
    const response=await fetch(asset,{mode:'cors'});
    if(response.ok)await cache.put(asset,response);
   }catch(error){
    // If the CDN is temporarily unavailable, the normal online first launch can cache it later.
    console.warn('KURAMA: PDF engine will be cached after a successful online load.',error);
   }
  }
  await self.skipWaiting();
 })());
});

self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('kurama-offline-')&&key!==CACHE_NAME).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});

self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 const isPdfEngine=url.href===PDFJS||url.href===PDFJS_WORKER;
 const isFreehandEngine=url.href===FREEHAND_ENGINE;
 const sameOrigin=url.origin===self.location.origin;
 if(!sameOrigin&&!isPdfEngine&&!isFreehandEngine)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE_NAME);
  const cached=await cache.match(request);
  if(cached)return cached;
  try{
   const response=await fetch(request);
   if(response&&(response.ok||response.type==='opaque'))cache.put(request,response.clone()).catch(()=>{});
   return response;
  }catch(error){
   if(sameOrigin){
    const fallback=await cache.match('./index.html');
    if(fallback)return fallback;
   }
   throw error;
  }
 })());
});