/* funciona offline: tenta a rede primeiro e usa a cópia salva se falhar */
const C='financas-v12',F=['./','index.html','style.css','core.js','views.js','modules.js','app.js','novo.js','config.js','nuvem.js','anim.js','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request)))});
