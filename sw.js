const CACHE_NAME='kurama-offline-v15';
const APP_SHELL=['./','./index.html','./manifest.webmanifest','./icon.svg?v=5','./apple-touch-icon.png?v=7'];
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFJS_WORKER='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  await cache.addAll(APP_SHELL);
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
 const sameOrigin=url.origin===self.location.origin;
 const isPdfEngine=url.href===PDFJS||url.href===PDFJS_WORKER;
 if(!sameOrigin&&!isPdfEngine)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE_NAME);
  if(sameOrigin){
   try{
    const response=await fetch(request,{cache:'no-store'});
    if(response&&response.ok)cache.put(request,response.clone()).catch(()=>{});
    return response;
   }catch(error){
    const saved=await cache.match(request);
    if(saved)return saved;
    if(request.mode==='navigate'){
     const shell=await cache.match('./index.html');
     if(shell)return shell;
    }
    throw error;
   }
  }
  const cached=await cache.match(request);
  if(cached)return cached;
  const response=await fetch(request);
  if(response&&(response.ok||response.type==='opaque'))cache.put(request,response.clone()).catch(()=>{});
  return response;
 })());
});
