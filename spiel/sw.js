/* Buko Games – offline cache (pages/code: network-first; images, audio, fonts: cache-first per version) */
const C='buko-v66';
const STATIC=/\.(?:webp|png|jpe?g|gif|svg|mp3|ogg|m4a|wav|woff2?|ttf|glb|gltf|bin)$/i;
const BASE=['./','index.html','offline-files.json','manifest.webmanifest','icon-192.png','buko-core.js','buko-ui.js','buko-nozoom.js','buko.svg','buko.webp','buko-mini.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(BASE.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('buko-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET'||new URL(r.url).origin!==location.origin||r.headers.has('range'))return;
  /* v65: resimler, sesler, yazı tipleri, 3B modeller önce önbellekten (hızlı açılış); sayfa ve kod her zaman önce ağdan */
  if(STATIC.test(new URL(r.url).pathname)){e.respondWith(caches.open(C).then(c=>c.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok&&res.status===200)c.put(r,res.clone()).catch(()=>{});return res}).catch(()=>c.match(r,{ignoreSearch:true}).then(m2=>m2||Response.error())))).catch(()=>fetch(r)));return}
  e.respondWith(fetch(r).then(res=>{if(res.ok&&res.status===200){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res})
   .catch(()=>caches.open(C).then(c=>c.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?c.match(new URL(r.url).pathname.endsWith('/')?r.url+'index.html':r.url,{ignoreSearch:true}).then(m2=>m2||c.match('index.html')):undefined)))));
});
