/* Shared HP for ordinary forest/sanctuary mobs, including the original wolves. */
(()=>{
'use strict';
const url='https://nizbpetjrupbiguovhnn.supabase.co/rest/v1/rpc/reborn_shared_forest',apikey='sb_publishable_IZyQwP0YNjK74C90I0kx2A_rsrmaORI';
const states=new Map();let owner='',ready=false,disabledKinds=new Set(),busy=false,lastRefresh=0;
const counts={wolf:32,boar:28,bandit:26,spirit:24,golem:22,spider:24,bear:22,leprechaun:22,thorn:18,bog:18,crypt:16,cinder:16,crystal:16,wraith:16,knight:14,sentinel:14};
const zoneOk=()=>['forest','sanctuary'].includes(window.rebornWorldLocal?.zone);
const token=()=>{try{return JSON.parse(localStorage.getItem('ashreborn.session.v1')||'null')?.token}catch{return null}};
function context(){const id=String(window.rebornCharacterId||''),t=token(),device=window.rebornForestRewards?.deviceId?.();return id&&t&&device&&document.body.classList.contains('reborn-playing')?{id,t,device}:null}
function same(c){const a=context();return a?.id===c.id&&a.t===c.t&&a.device===c.device}
function managed(e){if(!e||e.ash||e.liveSummon||disabledKinds.has(e.kind))return false;const config=window.rebornLiveUpdates?.get?.('world.monsters');if(config?.mobs?.[e.kind]?.hp!==undefined||config?.spots?.[e.kind]?.count!==undefined)return false;if(window.rebornForestCatalog?.ready?.())return window.rebornForestCatalog.hasSpawn(e.id,e.kind);if(!Object.prototype.hasOwnProperty.call(counts,e.kind))return false;const m=typeof e.id==='string'&&e.id.match(/^([a-z]+)-(\d{1,2})$/);return !!(m&&m[1]===e.kind&&Number(m[2])<counts[e.kind])}
function setState(row){
 if(!row||typeof row.id!=='string'||!Number.isFinite(row.hp)||!Number.isFinite(row.generation)||!Number.isFinite(row.revision))return;
 const prev=states.get(row.id);
 if(prev&&row.revision<prev.revision)return;
 if(prev&&row.generation===prev.generation&&Number.isFinite(row.motionAt)&&Number.isFinite(prev.motionAt)&&row.motionAt<prev.motionAt)return;
 states.set(row.id,row);window.rebornApplySharedMob?.(row);
}
async function rpc(c,action,extra={},retry=false){
 const calculated=action==='damage', snapshot=action==='snapshot', endpoint=snapshot?url.replace('reborn_shared_forest','reborn_forest_motion_snapshot'):calculated?url+'_damage':url;
 const body=JSON.stringify({p_token:c.t,p_character_id:c.id,p_device_id:c.device,...(calculated||snapshot?{}:{p_action:action}),...extra});
 let error;
 for(let i=0;i<(retry?3:1);i++){
  if(i)await new Promise(r=>setTimeout(r,500*i));if(!same(c))throw Error('character_changed');
  try{const r=await fetch(endpoint,{method:'POST',headers:{apikey,'Content-Type':'application/json'},body,signal:AbortSignal.timeout(5000)});const data=await r.json();if(!r.ok||data.error){const e=Error(data.error||'HTTP '+r.status);e.permanent=r.ok&&data.error!=='rate_limited';throw e}return data}catch(e){error=e;if(e.permanent)throw e}
 }throw error;
}
async function refresh(){
 const c=context();if(!c||!zoneOk()){ready=false;return}
 if(c.id!==owner){owner=c.id;states.clear();ready=false;disabledKinds.clear();lastRefresh=0}
 if(busy||Date.now()-lastRefresh<300)return;
 busy=true;lastRefresh=Date.now();
 try{const r=await rpc(c,'snapshot');if(!same(c))return;disabledKinds=new Set(r.disabledKinds||[]);for(const row of r.mobs||[])setState(row);ready=true;window.rebornSharedCombatStatus='synced'}
 catch(e){if(same(c)){ready=false;window.rebornSharedCombatStatus=e.message}}
 finally{busy=false}
}
function canHit(e){const c=context();return managed(e)&&ready&&c?.id===owner&&states.get(e.id)?.hp>0}
function hit(e,d,proof){
 if(!canHit(e)||!Number.isFinite(d)||d<=0)return false;
 const c=context(),row=states.get(e.id),id=e.id,damage=Math.min(10000000,Math.max(1,Math.round(d))),hitId=window.rebornForestRewards.newId();
 const x=e.x,y=e.y;
 // Predict the immediate hit for existing class procs and animations. The next
 // server revision always wins and no rewards depend on predicted death.
 e.hp=Math.max(0,e.hp-damage);if(!e.hp)e.deathAt=performance.now();
 const calculated=proof&&Number.isFinite(proof.raw)&&Number.isFinite(proof.power);
 rpc(c,calculated?'damage':'hit',{p_mob_id:id,p_generation:row.generation,p_hit_id:hitId,...(calculated?{p_hit:proof}:{p_damage:damage})},true).then(data=>{
  if(calculated&&same(c))window.rebornServerDamageStatus=data.calculatedDamage===damage?'matched':'corrected';
  if(!same(c))return;
  setState(data.mob);
  if(data.accepted&&data.killed){
   window.rebornSharedMobKilled?.({id,kind:e.kind,hp:0,x,y,deathAt:performance.now()},data.reward);
   window.rebornForestRewards.receive?.(c.id,data.reward?.receipt);
  }
 }).catch(err=>{if(same(c)){window.rebornSharedCombatStatus=err.message;const latest=states.get(id);if(latest)window.rebornApplySharedMob?.(latest);refresh()}})
 return true;
}
window.rebornSharedCombat={managed,canHit,hit,refresh};
setInterval(refresh,1000);
window.addEventListener('online',refresh);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
})();