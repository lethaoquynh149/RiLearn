// App shell for offline learning after the first successful visit.
const CACHE='rilearn-shell-2.4';
const FILES=['./','./index.html','./style.css','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png','./data/index.js','./data/vocab-extra.js','./data/grammar.js','./js/grammar.js','./data/unit1.js','./data/unit2.js','./data/unit3.js','./data/unit4.js','./data/unit5-145.js','./data/course.js','./data/curated.js','./data/dictionary/core.js','./data/dictionary/pack-ad.js','./data/dictionary/pack-eh.js','./data/dictionary/pack-il.js','./data/dictionary/pack-mp.js','./data/dictionary/pack-qt.js','./data/dictionary/pack-uz.js','./js/dictionary.js','./data/exercise-packs/pack-001-005.js','./js/app.js','./js/supabase-config.js','./js/sync.js','./js/account.js','./js/admin.js','./js/progress.js','./js/audio.js','./js/study.js','./js/flashcard.js','./js/quiz.js','./js/exercises.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rilearn-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
  if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).catch(()=>caches.match('./index.html')));return;}
  // Only cache known app assets. Network first avoids stale content after deployment.
  const relative=e.request.url.slice(self.registration.scope.length);
  const known=FILES.some(p=>new URL(p,self.registration.scope).href===e.request.url)||/^data\/exercise-packs\/pack-\d{3}-\d{3}\.js$/.test(relative);
  if(!known)return;
  e.respondWith(fetch(e.request).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return res;}).catch(()=>caches.match(e.request)));
});
