const version='ef816f78719b274e'
const files=["index.html","manifest.webmanifest","icon-192.png","icon-512.png"]
const prefix='spaced:'+self.registration.scope+':'
const name=prefix+version
const urls=files.map(path=>new URL(path,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(cache=>cache.addAll(urls))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==name)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 const url=e.request.url===self.registration.scope?urls[0]:e.request.url
 if(urls.includes(url))e.respondWith(caches.open(name).then(async cache=>(await cache.match(url))||fetch(e.request)))
})
