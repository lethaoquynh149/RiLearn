// App shell for offline learning after the first successful visit.
const CACHE='rilearn-shell-1.2.0';
const FILES=['./','./index.html','./style.css','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png','./data/index.js','./data/unit1.js','./data/unit2.js','./data/unit3.js','./data/unit4.js','./data/unit5-145.js','./data/course.js','./data/curated.js','./data/exercises/unit1.js','./data/exercises/unit2.js','./data/exercises/unit3.js','./data/exercises/unit4.js','./js/app.js','./js/progress.js','./js/audio.js','./js/study.js','./js/story.js','./js/flashcard.js','./js/quiz.js','./js/exercises.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rilearn-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
  if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('./index.html')));return;}
  // Only cache known app assets. Network first avoids stale content after deployment.
  const relative=e.request.url.slice(self.registration.scope.length);
  const known=FILES.some(p=>new URL(p,self.registration.scope).href===e.request.url)||/^data\/exercises\/unit\d+\.js$/.test(relative)||/^assets\/exercises\/\d+-\d+\.webp$/.test(relative);
  if(!known)return;
  e.respondWith(fetch(e.request).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return res;}).catch(()=>caches.match(e.request)));
});
