/* Приложение открывается и без сети. Страница: сначала сеть, потом память. Файлы с номером версии: сначала память. */
const V=location.search.replace(/\W/g,'')||'v0',C='scenario-'+V,Q=location.search;
const F=['three.min.js','config.js','engine.js','sample.js','photo.js','people.js','actors.js','acts.js','weather.js','stage.js','mp4mux.js','video.js','print.js','store.js','app.js','style.css','actors.css','print.css','video.css'].map(f=>f+Q).concat('./','face.js?v=3','manifest.json','icon.png');
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(F.map(f=>c.add(new Request(f,{cache:'reload'})).catch(()=>{})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('scenario-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!='GET'||u.origin!=location.origin||!u.pathname.startsWith(new URL('./',location).pathname))return;
  if(r.mode=='navigate')e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put('./',y))}return x}).catch(()=>caches.match('./')));
  else e.respondWith(caches.match(r).then(x=>x||fetch(r).then(y=>{if(y.ok){const z=y.clone();caches.open(C).then(c=>c.put(r,z))}return y})))});
