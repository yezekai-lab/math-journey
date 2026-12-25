'use strict';

// The bundled page contains only the app and built-in exercises. Account
// data always travels separately and must never pass through Cache Storage.
const SHELL=new URL('./',self.registration.scope).pathname;
const PREFIX='math-journey:shell:'+encodeURIComponent(SHELL)+':';
const CACHE=PREFIX+'14c0f58cbf33829506280a7ef1c7e8f66e49b44f8d43ec8e48f3eae4fdcbe567';
const ASSETS=new Set(["manifest.webmanifest","apple-touch-icon.png","icon-192.png","icon-512.png","icon-maskable-512.png"].map(name=>SHELL+name));

async function isShell(response){
  if(!response.ok || response.status!==200 || response.redirected) return false;
  const type=response.headers.get('content-type')||'';
  if(!/^text\/html\b/i.test(type)) return false;
  return (await response.clone().text()).includes('<meta name="journey-app" content="v1">');
}

function isAsset(response,path){
  if(response.status!==200 || response.redirected) return false;
  const type=response.headers.get('content-type')||'';
  return path.endsWith('.png') ? /^image\/png\b/i.test(type) :
    /^application\/(?:manifest\+)?json\b/i.test(type);
}

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const options={cache:'no-store',credentials:'same-origin',redirect:'error'};
    // Keep a working previous version if a login page or network failure
    // interrupts installation. Icons are optional for offline practice.
    const page=await fetch(SHELL,options);
    if(!await isShell(page)) throw new Error('数境奇旅离线页暂时不可用');
    const cache=await caches.open(CACHE);
    await cache.put(SHELL,page);
    await Promise.allSettled(Array.from(ASSETS,async path=>{
      const response=await fetch(path,options);
      if(isAsset(response,path)) await cache.put(path,response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});

async function load(request,key){
  let response;
  try {
    response=await fetch(request,{cache:'no-store'});
  } catch(error){
    // A network failure can use the shell. An HTTP rejection, a redirect
    // or a sign-in page must always reach the user, never the cached page.
    const offline=await caches.match(key,{cacheName:CACHE,ignoreVary:true});
    if(offline) return offline;
    throw error;
  }
  try {
    const cache=await caches.open(CACHE);
    if(key===SHELL){
      if(await isShell(response)){
        await cache.put(key,response.clone());
      }else if(response.status===401 || response.status===403 || response.status===200 ||
               response.redirected || response.type==='opaqueredirect'){
        await cache.delete(key,{ignoreVary:true});
      }
    }else if(isAsset(response,key)){
      await cache.put(key,response.clone());
    }
  } catch {
    // Quota or storage restrictions should never prevent online startup.
  }
  return response;
}

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET' || request.headers.has('authorization') || request.headers.has('range')) return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin || url.search) return;
  if(request.mode==='navigate' && (url.pathname===SHELL || url.pathname===SHELL+'index.html')){
    event.respondWith(load(request,SHELL));
  }else if(ASSETS.has(url.pathname)){
    event.respondWith(load(request,url.pathname));
  }
});
