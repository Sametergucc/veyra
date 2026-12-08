const CACHE="veyra-shell-v2";
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(["/","/icon.svg"]))));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key))))));
self.addEventListener("fetch",event=>{const request=event.request,url=new URL(request.url);if(request.method!=="GET"||url.origin!==location.origin||url.pathname.startsWith("/api/")||url.pathname.includes("_next"))return;if(request.mode==="navigate"){event.respondWith(fetch(request).catch(()=>caches.match("/")));return;}if(url.pathname==="/icon.svg")event.respondWith(caches.match(request).then(hit=>hit||fetch(request)));});
