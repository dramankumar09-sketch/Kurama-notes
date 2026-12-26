const CACHE_NAME='kurama-offline-v1';
const APP_SHELL=['./','./index.html','./manifest.webmanifest','./icon.svg'];
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_NAME);
  await cache.addAll(APP_SHELL);
  try{const pdfResponse=await fetch(new Request(PDFJS,{mode:'no-cors'}));if(pdfResponse.type==='opaque'||pdfResponse.ok)await cache.put(PDFJS,pdfResponse);}catch(error){console.warn('PDF.js will be cached on first successful load',error);}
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
 const isPdfJs=url.href===PDFJS;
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
