const version='4074c125275dacc2'
const files=["index.html","manifest.webmanifest","icon-192.png","icon-512.png"]
const prefix='spaced:'+self.registration.scope+':'
const name=prefix+version
const urls=files.map(path=>new URL(path,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(cache=>cache.addAll(urls)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==name)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 const path=e.request.url.split('#')[0]
 const url=path===self.registration.scope?urls[0]:path
 if(url===urls[0]){e.respondWith(fetch(e.request).catch(()=>caches.open(name).then(cache=>cache.match(url))));return}
 if(urls.includes(url))e.respondWith(caches.open(name).then(async cache=>(await cache.match(url))||fetch(e.request)))
})
