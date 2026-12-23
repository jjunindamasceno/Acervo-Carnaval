// Rede primeiro, cópia local quando não há internet. Fotos dos exercícios ficam guardadas após a primeira visita.
const C='medida-v3',APP=['./','index.html','app.css','app.js','data.js','muscles.js','body3d.js','food.js','coach.js','photos.js','model/m.bin','model/f.bin','model/eye.webp','model/brow.webp','model/hair-m.webp','model/hair-f.webp','model/skin-m1.webp','model/skin-f1.webp','vendor/three.module.min.js','manifest.webmanifest','icons/192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(APP)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('medida-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  const photo=u.hostname==='raw.githubusercontent.com';if(u.origin!==location.origin&&!photo)return;
  const net=()=>fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r});
  e.respondWith(photo?caches.match(e.request).then(r=>r||net()):net().catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});
