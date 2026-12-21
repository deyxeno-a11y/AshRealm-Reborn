// Scope is /solo/ only. Never cache online API requests or mutate online clients.
const CACHE='ashrealm-solo-shell-v49';
const ASSETS=[
 './index.html','./world.html','./solo-storage.js','./solo-world.js','./solo-story.js','./solo-npc-portraits.js','./solo-reward-art.js','./solo-sanctuary.js','./solo-rift.js',
 './solo-combat.js','./solo-item-icons.js','./solo-skill-icons.js','./solo-original-skills.js','./solo-mage-buffs.js','./solo-warrior-skills.js','./solo-archer-skills.js','./solo-necromancer-skills.js','./solo-forest.js','./solo-forest-animals.js','./solo-terrain.js','./solo-map.js','./solo-minimap.js','./solo-zone-banner.js','./solo-bandit-model.js','./solo-spirit.js','./solo-golem.js','./solo-spider-model.js','./solo-bear-leprechaun.js','./solo-late-forest.js','./solo-dungeon.js','./solo-newcomer.js','./solo-achievements.js','./solo-inventory.js','./solo-recovery.js','./solo-crafting.js','./solo-collections.js',
 '../legacy-mage.js','../reborn-warrior.js','../reborn-archer.js','../reborn-necromancer.js',
 './manifest.webmanifest','./icon.svg','./ashgard-city.svg'
];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  // Fail installation rather than claim offline readiness with missing required modules.
  for(const path of ASSETS){
   const url=new URL(path,self.registration.scope);
   const response=await fetch(new Request(url,{cache:'reload'}));
   if(!response.ok)throw new Error('Offline asset failed: '+path+' ('+response.status+')');
   // Pages canonicalizes *.html to extensionless URLs with HTTP 308.
   // Cache a fresh, non-redirected Response: Chromium rejects redirected
   // responses when a Service Worker serves a navigation in manual mode.
   const clean=path.endsWith('.html')
    ?new Response(await response.blob(),{status:200,headers:response.headers})
    :response;
   await cache.put(url.href,clean);
  }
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
   // Cloudflare Pages redirects /solo/world.html to /solo/world (308).
   // Returning a redirected fetch response to a navigation with redirect mode
   // "manual" fails in Chromium. Serve the installed shell directly instead.
   const cached=await cache.match(target.href);
   if(cached)return cached;
   return fetch(request);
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
