const V="ms-v2",SHELL=["./","index.html","style.css","app.js","manifest.webmanifest","config.js","logo.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=="GET"||r.headers.has("range")||/\.mp3$/i.test(u.pathname))return;
 if(u.origin!==location.origin&&!/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))return;
 if(r.mode==="navigate"){
  e.respondWith(fetch(r).then(x=>{const c=x.clone();caches.open(V).then(h=>h.put("index.html",c));return x;}).catch(()=>caches.match("index.html")));
  return;
 }
 e.respondWith(caches.match(r).then(h=>{
  const n=fetch(r).then(x=>{if(x&&x.status===200){const c=x.clone();caches.open(V).then(h2=>h2.put(r,c));}return x;}).catch(()=>h);
  return h||n;
 }));
});
