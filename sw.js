const CACHE_NAME='kurama-offline-v1';
const APP_SHELL=['./','./index.html','./manifest.webmanifest','./icon.svg'];
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFJS_WORKER='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  await cache.addAll(APP_SHELL);
  for(const asset of [PDFJS,PDFJS_WORKER]){try{const response=await fetch(new Request(asset,{mode:'no-cors'}));if(response.type==='opaque'||response.ok)await cache.put(asset,response);}catch(error){console.warn('KURAMA engine asset will be cached on first successful load',asset,error);}}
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
 const isPdfJs=url.href===PDFJS||url.href===PDFJS_WORKER;
 const isSameOrigin=url.origin===self.location.origin;
 if(!isPdfJs&&!isSameOrigin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE_NAME);
  const cached=await cache.match(request,{ignoreSearch:false})||(isSameOrigin?await cache.match(url.pathname.endsWith('/')?'./index.html':request):null);
  if(cached)return cached;
  try{
   const response=await fetch(request);
   if(response&&(response.ok||response.type==='opaque'))cache.put(request,response.clone()).catch(()=>{});
   return response;
  }catch(error){
   if(isSameOrigin){const fallback=await cache.match('./index.html');if(fallback)return fallback;}
   throw error;
  }
 })());
});
