'use strict';

// These placeholders are replaced by tools/pages-shell.cjs at publish time.
const VERSION='667c9614c7af4b1b3de7bcb52cac2f93f084b6428cc9ca82013768e439ba9597';
const FILES={"manifest.webmanifest":"4b5292740f1cab7cbe7571c856d0e9e59c54e1cfee3c3e2a2ad6d0c14e002589","apple-touch-icon.png":"347ddf7934c37b079bb25b5ba9858762f19b747a7636e2ca9816641b97782f05","icon-192.png":"33a6240ff9b3134a1eeab34e440a074a66e06832fd7dcdc22922e941c6f09ea5","icon-512.png":"667782d27b83bf07815eaf19bf076d4457db5a7f62bebb978e84b73a914001c4","icon-maskable-512.png":"8ac977cdf36ef01f77b07f973214c6887a93fca13cd32eca77fe4f2e16389d57","media/KaTeX_AMS-Regular-0cdd387c9590.woff2":"0cdd387c9590a1a9f9794560022dbb59654a7d86f187aa0c81495ad42d3a7308","media/KaTeX_Caligraphic-Bold-de7701e42cf1.woff2":"de7701e42cf1f4cf0b766c03fb27977207eee2f4fd5d76fa82188406da43ea4c","media/KaTeX_Caligraphic-Regular-5d53e70ad607.woff2":"5d53e70ad607c2352162dec9e0923fb54ecdafaccbf604cd8dcf7d00facb989b","media/KaTeX_Fraktur-Bold-74444efd593c.woff2":"74444efd593c005e3f4573b44524704c0af0a937fe911cca9e94068d0d140d3f","media/KaTeX_Fraktur-Regular-51814d270d06.woff2":"51814d270d06ff0255dba0799994fa4d8c84d11f09951d47595f4abb1f3602dc","media/KaTeX_Main-Bold-0f60d1b89793.woff2":"0f60d1b897938ec918c8ce073092411baf9438f6739465693ff18b0f9d20b021","media/KaTeX_Main-BoldItalic-99cd42a3c072.woff2":"99cd42a3c072d918f2f44984a807cf7aa16e13545fd0875fc07c6c65f99e715b","media/KaTeX_Main-Italic-97479ca6cce9.woff2":"97479ca6cce906abc961ecac96faa5f9ca2e61b8e7670d475826bcdee9a7c267","media/KaTeX_Main-Regular-c2342cd8b869.woff2":"c2342cd8b869e01752a9321dc17213fc40d4d04c79688c1d43f2cf316abd7866","media/KaTeX_Math-BoldItalic-dc47344dbb6c.woff2":"dc47344dbb6cb5b655c8460d561f4df5f501b90c804ad3c6cec65fe322351ab1","media/KaTeX_Math-Italic-7af58c5ec8f1.woff2":"7af58c5ec8f132a2ddde9027c6d7814decce4d3b822a11192a42a20e2e973264","media/KaTeX_SansSerif-Bold-e99ae51144bf.woff2":"e99ae51144bf1232efcc1bfe5add36262c6866b0faab24fa75740e1b98577a62","media/KaTeX_SansSerif-Italic-00b26ac825e2.woff2":"00b26ac825e2095056396e0553b8ac26d3f8ad158c3826e28b4c45b385c4714a","media/KaTeX_SansSerif-Regular-68e8c73ef42a.woff2":"68e8c73ef42afd3ccec58bf0fba302cce448938e7fc020a5e31f8a952eee1342","media/KaTeX_Script-Regular-036d4e95149b.woff2":"036d4e95149b69ff9bcc0cd55771efeb25ffa3947293e69acd78d5ac328c684b","media/KaTeX_Size1-Regular-6b47c40166b6.woff2":"6b47c40166b6dbe21a5dfca7718413f2147fd2399be1ba605d8ad39cedf25dfe","media/KaTeX_Size2-Regular-d04c54219f9e.woff2":"d04c54219f9eaec6d4d4fd42dfb28785975a4794d6b2fc71e566b9cd6db842dd","media/KaTeX_Size3-Regular-73d591271b16.woff2":"73d591271b1604960cb10bb90fee021670af7297017e0e98480b332d11f51995","media/KaTeX_Size4-Regular-a4af7d414440.woff2":"a4af7d414440a1c1790825cfb700cf9cf43b0f2c4b04f0ebc523011ad9853ec0","media/KaTeX_Typewriter-Regular-71d517d67827.woff2":"71d517d67827787cfabdf186914cc3358eda539e37931941f2b2fd4a21f68c0b","media/avatar0-ecc465fd5df6.webp":"ecc465fd5df6dad0511e9653dfc2151704ff5d7f554b898971880340c5e945d5","media/avatar1-630f1b5c935e.webp":"630f1b5c935e32f36769677b817ee46e868b27c523e00c806b7c009d4a33841c","media/avatar2-83bfde53ff67.webp":"83bfde53ff672c2acb4183a40cf30ebf9dc4cd1cd604dee86300f4eb98eaa1bf","media/avatar3-9bf4865552fd.webp":"9bf4865552fdaef0ff3e386c9f6ea4691733569be4795c40a458ce65733773df","media/avatar4-6118fc99837d.webp":"6118fc99837debd47dae1e441b25c75f0ca7b13f312d35c370156d225872c934","media/avatar5-deb1b09d61b1.webp":"deb1b09d61b11e30d14b0eff564dfa78d168a256b4d0eb1b8dc352644d64fc4e","media/avatar6-a8c88653f457.webp":"a8c88653f45777f9b103948fb101ccacc1e1e1c0b99c08c73ba609cbe1c606fc","media/avatar7-e8247f078f57.webp":"e8247f078f570d9019a6c6f4cc17762fe4b19b7551f10dd9569029ae019f1213","media/avatar8-912001a17ce9.webp":"912001a17ce9a573dd78f5739e0397a465cfbd05051dc5a7f5337adeaf81b429","media/hero-89e4ff960d5c.webp":"89e4ff960d5c5b237ee658d0a45992e69b86b8d24eafacf0c1287e6dd21dfd04","media/land1-ceb3fcfe762a.webp":"ceb3fcfe762ad79a75ecbe9acc50e23aed6a90c85c507d0e9b810bba9c027dc2","media/land2-42a5aebf21d9.webp":"42a5aebf21d936b37a8d237d9fd140be7d24a56be26bdc86fa3619c3c4c0d6e1","media/land3-5dbb18f0bf3d.webp":"5dbb18f0bf3d50b19b48553d3f33af92cd70121a28d93eecffb1cb594d9d35f2","media/land4-bd05449345c3.webp":"bd05449345c3b9c40dcbf89d9a188a062830967079afc2f5b4619f23ae9ec60a","media/land5-871ac9cc6d2d.webp":"871ac9cc6d2d27c14f8ad21bf73d54bd0a93639b67cf5549b1e7ba7d2428239f","media/land6-a96abaa155a6.webp":"a96abaa155a6abcf962ae3c7d01038649910b0b25a7d7a9703529b8fe4013a79","media/land7-7b5337cff326.webp":"7b5337cff32658b493bdc45c947ab9b7ac45e1f380c42655238251d0ac1c1e57","media/land8-c2267ff5b784.webp":"c2267ff5b7847aa17af099f0f556ab47e0dbd069106a9996b44559a54764fa99"};
const SHELL=new URL('./',self.registration.scope).pathname;
const PREFIX='math-journey:shell:'+encodeURIComponent(SHELL)+':';
const CACHE=PREFIX+VERSION;
const ASSET_CACHE=PREFIX+'public-assets';
const assets=new Map(Object.entries(FILES).map(([name,hash])=>[SHELL+name,hash]));
const pending=new Map();

const mime={
  webmanifest:/^application\/(?:manifest\+)?json\b/i,
  png:/^image\/png\b/i,
  webp:/^image\/webp\b/i,
  woff2:/^(?:font\/woff2|application\/(?:font-woff2|octet-stream))\b/i
};

function isPage(path){
  return path===SHELL || path===SHELL+'index.html';
}

async function verified(key,response){
  if(response.status!==200 || response.redirected) throw Error('unexpected response');
  const type=response.headers.get('Content-Type')||'';
  const html=key===SHELL;
  const format=html?/^text\/html\b/i:mime[key.split('.').pop()];
  if(!format || !format.test(type)) throw Error('unexpected content type');
  // Verify the complete decoded body, including after a 200 with a dropped
  // connection. A CDN can serve a previous build during a rolling deployment.
  const bytes=await response.clone().arrayBuffer();
  if(html && !new TextDecoder().decode(bytes).includes('<meta name="journey-app" content="v1">')){
    throw Error('not the public app');
  }
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  return hash===(html?VERSION:assets.get(key));
}

async function download(key){
  // Reuse the browser's first visit, avoiding a second full download. Only
  // retry when the browser returned complete but out-of-date public bytes.
  for(const cache of ['force-cache','reload']){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),key===SHELL?60000:25000);
    try{
      let response;
      try{
        response=await fetch(key,{cache,signal:controller.signal,redirect:'error',credentials:'omit'});
      }catch(error){
        // WebKit raises a page error when an offline optional font or image
        // receives Response.error(). Let the browser use its inline fallback.
        if(key!==SHELL)return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}});
        throw error;
      }
      if(!response.ok)return response;
      if(await verified(key,response))return response;
    }finally{clearTimeout(timer);}
  }
  throw Error('different release');
}

async function load(key,installing=false){
  const cacheName=key===SHELL?CACHE:ASSET_CACHE;
  try{
    const saved=await caches.match(key,{cacheName,ignoreVary:true});
    if(saved && await verified(key,saved))return saved;
  }catch{
    // A missing entry, an evicted cache or a failed read can use the network.
  }
  const response=await download(key);
  if(response.status===200){
    try{
      const cache=await caches.open(cacheName);
      await cache.put(key,response.clone());
    }catch(error){
      // Never replace a working worker unless this build is actually stored.
      if(installing)throw error;
    }
  }
  return response;
}

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const response=await load(SHELL,true);
    if(response.status!==200)throw Error('无法缓存完整的公开首页');
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    await self.clients.claim();
    // Keep commonly used assets across releases. Never wait on network here.
    const keys=await caches.keys();
    await Promise.allSettled(keys.filter(name=>name.startsWith(PREFIX)&&name!==CACHE&&name!==ASSET_CACHE)
      .map(name=>caches.delete(name)));
    if(keys.includes(ASSET_CACHE)){
      const cache=await caches.open(ASSET_CACHE);
      const obsolete=(await cache.keys()).filter(req=>!assets.has(new URL(req.url).pathname));
      await Promise.allSettled(obsolete.map(req=>cache.delete(req)));
    }
  })());
});

function get(key){
  if(!pending.has(key))pending.set(key,load(key).finally(()=>pending.delete(key)));
  return pending.get(key).then(response=>response.clone());
}

function fallback(key){
  if(key!==SHELL)return Response.error();
  return new Response('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>数境奇旅</title><h1>暂时无法打开数境奇旅</h1><p>本机还没有可用的离线首页。请检查网络后重新加载。</p><a href="./">重新加载</a></html>',
    {status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET'||request.headers.has('authorization')||request.headers.has('range'))return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin || url.search || url.hash)return;
  const key=request.mode==='navigate'&&isPage(url.pathname)?SHELL:url.pathname;
  if(key===SHELL?request.mode!=='navigate':!assets.has(key))return;
  event.respondWith(get(key).catch(()=>fallback(key)));
});

// Only the app may supply a list of assets already used during first paint.
// All URLs are resolved against this worker's scope and checked against the
// release manifest. Simultaneous messages share one two-slot background queue.
const warm=new Map();
let workers=0;
function drain(){
  while(workers<2 && warm.size){
    const [key,resolve]=warm.entries().next().value;
    warm.delete(key);
    workers++;
    get(key).catch(()=>{}).finally(()=>{workers--;resolve();drain();});
  }
}
self.addEventListener('message',event=>{
  const data=event.data;
  if(data?.type!=='journey-cache'||!Array.isArray(data.paths)||!event.source?.url)return;
  const from=new URL(event.source.url);
  if(from.origin!==self.location.origin||!isPage(from.pathname))return;
  const jobs=[];
  for(const raw of data.paths.slice(0,128)){
    if(typeof raw!=='string'||raw.length>1024)continue;
    let url;
    try{url=new URL(raw,self.registration.scope);}catch{continue;}
    const key=url.pathname;
    if(url.origin!==self.location.origin||url.username||url.password||url.search||url.hash||
       !assets.has(key)||pending.has(key)||warm.has(key))continue;
    jobs.push(new Promise(resolve=>warm.set(key,resolve)));
  }
  if(jobs.length){
    event.waitUntil(Promise.all(jobs));
    drain();
  }
});
