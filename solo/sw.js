// Scope is /solo/ only. Never cache online API requests or mutate online clients.
const CACHE='ashrealm-solo-shell-v21';
const ASSETS=[
 './index.html','./world.html','./solo-storage.js','./solo-world.js',
 './solo-combat.js','./solo-forest.js','./solo-bandit-model.js','./solo-spirit.js','./solo-golem.js','./solo-spider-model.js','./solo-bear-leprechaun.js','./solo-late-forest.js','./solo-dungeon.js','./solo-newcomer.js','./solo-achievements.js','./solo-inventory.js','./solo-crafting.js',
 '../legacy-mage.js','../reborn-warrior.js','../reborn-archer.js','../reborn-necromancer.js',
 './manifest.webmanifest','./icon.svg'
];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  // Fail installation rather than claim offline readiness with missing required modules.
  await cache.addAll(ASSETS.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('ashrealm-solo-shell-')&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin)return;
 // Only assets explicitly listed in the offline bundle; no Supabase or online endpoints.
 const allowed=new Set(ASSETS.map(path=>new URL(path,self.registration.scope).href));
 const path=url.pathname;
 const scope=new URL(self.registration.scope).pathname;
 const worldRoutes=new Set([scope+'world',scope+'world.html']);
 const homeRoutes=new Set([scope,scope+'index',scope+'index.html']);
 if(request.mode==='navigate'&&(worldRoutes.has(path)||homeRoutes.has(path))){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   const target=new URL(worldRoutes.has(path)?'./world.html':'./index.html',self.registration.scope);
   // Navigation must refresh too, otherwise old HTML can keep loading outdated modules.
   try{
    const response=await fetch(target.href,{cache:'no-store'});
    if(response.ok){await cache.put(target.href,response.clone());return response;}
    const fallback=await cache.match(target.href);
    return fallback||response;
   }catch(error){
    const fallback=await cache.match(target.href);
    if(fallback)return fallback;
    throw error;
   }
  })());
  return;
 }
 if(!allowed.has(url.href))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  // Refresh changed game modules while online; preserve cached files for offline play.
  try{
   const response=await fetch(request,{cache:'no-store'});
   if(response.ok){await cache.put(request,response.clone());return response;}
   const fallback=await cache.match(request,{ignoreSearch:true});
   return fallback||response;
  }catch(error){
   const fallback=await cache.match(request,{ignoreSearch:true});
   if(fallback)return fallback;
   throw error;
  }
 })());
});
