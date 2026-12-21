/* Canonical forest metadata and population. Only the server creates spawn IDs. */
(()=>{
'use strict';
const endpoint='https://nizbpetjrupbiguovhnn.supabase.co/rest/v1/rpc/reborn_forest_catalog',apikey='sb_publishable_IZyQwP0YNjK74C90I0kx2A_rsrmaORI';
let revision=null,defs=new Map(),spawns=new Map(),busy=false,last=0,forcePending=false;
function validate(data){
 if(!Number.isSafeInteger(data.revision)||!Array.isArray(data.defs)||!Array.isArray(data.spawns))throw Error('invalid_catalog');
 const d=new Map(),s=new Map();
 for(const row of data.defs){if(!row||!(/^[a-z]{1,32}$/).test(row.kind)||!Number.isInteger(row.index)||row.index!==d.size||!Number.isInteger(row.count)||row.count<0||row.count>100||!Number.isFinite(row.hp)||row.hp<1||!Number.isFinite(row.x)||!Number.isFinite(row.y)||typeof row.name!=='string'||d.has(row.kind))throw Error('invalid_definition');d.set(row.kind,row)}
 for(const row of data.spawns){const def=d.get(row.kind),match=String(row.id).match(/^([a-z]+)-(\d{1,2})$/);if(!def||!match||match[1]!==row.kind||Number(match[2])>=def.count||!Number.isFinite(row.x)||!Number.isFinite(row.y)||!Number.isFinite(row.maxHp)||!Number.isFinite(row.hp)||!Number.isFinite(row.generation)||!Number.isFinite(row.revision)||s.has(row.id))throw Error('invalid_spawn');s.set(row.id,row)}
 if(s.size!==[...d.values()].reduce((n,row)=>n+row.count,0))throw Error('incomplete_population');return {d,s};
}
async function refresh(force=false){
 if(force===true)forcePending=true;
 if(busy||Date.now()-last<300)return;busy=true;last=Date.now();const forced=forcePending;forcePending=false;
 try{
  const r=await fetch(endpoint,{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({p_revision:forced?null:revision}),signal:AbortSignal.timeout(7000)});const data=await r.json();
  if(!r.ok||!data.ok)throw Error(data.error||'HTTP '+r.status);
  if(data.unchanged)return;
  if(revision!==null&&data.revision<revision)return;
  const {d,s}=validate(data);
  // Apply the full definition and spawn list together before exposing membership.
  if(typeof window.rebornApplyForestCatalog!=='function')throw Error('catalog_client_not_ready');
  window.rebornApplyForestCatalog(data.defs,data.spawns);
  defs=d;spawns=s;revision=data.revision;window.rebornForestCatalogStatus='synced';
  window.rebornSharedCombat?.refresh?.();
 }catch(e){if(forced)forcePending=true;window.rebornForestCatalogStatus=e.message}
 finally{busy=false}
}
window.rebornForestCatalog={refresh,ready:()=>revision!==null,definition:k=>defs.get(k),list:()=>[...defs.values()],hasSpawn:(id,kind)=>spawns.get(id)?.kind===kind,spawn:id=>spawns.get(id)};
setInterval(refresh,4000);window.addEventListener('online',()=>refresh(true));document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});refresh();
})();