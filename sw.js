const CACHE='kadikoy40-'+self.registration.scope+'-v1'
const resources=['index.html','game.webmanifest','icon-180.png','icon-192.png','icon-512.png'].map(name=>new URL(name,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(resources))))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 let u=new URL(e.request.url)
 if(e.request.method!=='GET')return
 if(u.href===self.registration.scope)u=new URL(resources[0])
 if(!resources.includes(u.href))return
 e.respondWith(fetch(e.request).catch(()=>caches.open(CACHE).then(c=>c.match(u.href))))
})
