const key='qdh-gis-v2-'+self.registration.scope;
const assets=['./','index.html','manifest.webmanifest','icons/toa-do-gis.svg','icons/toa-do-gis-180.png','icons/toa-do-gis-192.png','icons/toa-do-gis-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('qdh-gis-v')&&k.endsWith(self.registration.scope)&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&assets.some(a=>new URL(a,self.registration.scope).href===e.request.url)){
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){let copy=r.clone();caches.open(key).then(c=>c.put(e.request,copy));}return r;}).catch(()=>caches.open(key).then(c=>c.match(e.request))));
 }
});
