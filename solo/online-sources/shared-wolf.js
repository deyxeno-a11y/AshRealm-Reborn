/* Shared wolf hit/HP pilot; no local respawn or reward for managed wolves. */
(()=>{
'use strict';
const url='https://nizbpetjrupbiguovhnn.supabase.co/rest/v1/rpc/reborn_shared_wolf',apikey='sb_publishable_IZyQwP0YNjK74C90I0kx2A_rsrmaORI';
const states=new Map();let owner='',ready=false,disabled=false,busy=false,lastRefresh=0;
const token=()=>{try{return JSON.parse(localStorage.getItem('ashreborn.session.v1')||'null')?.token}catch{return null}};
function context(){const id=String(window.rebornCharacterId||''),t=token(),device=window.rebornForestRewards?.deviceId?.();return id&&t&&device&&document.body.classList.contains('reborn-playing')?{id,t,device}:null}
function same(c){const a=context();return a?.id===c.id&&a.t===c.t&&a.device===c.device}
function managed(e){return !disabled&&e?.kind==='wolf'&&!e.ash&&!e.liveSummon&&/^wolf-(?:[0-9]|[12][0-9]|3[01])$/.test(e.id)}
function setState(row){
 if(!row||typeof row.id!=='string'||!Number.isFinite(row.hp)||!Number.isFinite(row.generation)||!Number.isFinite(row.revision))return;
 const prev=states.get(row.id);
 if(prev&&row.revision<prev.revision)return;
 states.set(row.id,row);window.rebornApplySharedWolf?.(row);
}
async function rpc(c,action,extra={},retry=false){
 const body=JSON.stringify({p_token:c.t,p_character_id:c.id,p_device_id:c.device,p_action:action,...extra});
 let error;
 for(let i=0;i<(retry?3:1);i++){
  if(i)await new Promise(r=>setTimeout(r,500*i));if(!same(c))throw Error('character_changed');
  try{const r=await fetch(url,{method:'POST',headers:{apikey,'Content-Type':'application/json'},body,signal:AbortSignal.timeout(5000)});const data=await r.json();if(!r.ok||data.error){const e=Error(data.error||'HTTP '+r.status);e.permanent=r.ok&&data.error!=='rate_limited';throw e}return data}catch(e){error=e;if(e.permanent)throw e}
 }throw error;
}
async function refresh(){
 const c=context();if(!c||window.rebornWorldLocal?.zone!=='forest'){ready=false;return}
 if(c.id!==owner){owner=c.id;states.clear();ready=false;disabled=false;lastRefresh=0}
 if(busy||Date.now()-lastRefresh<300)return;
 busy=true;lastRefresh=Date.now();
 try{const r=await rpc(c,'snapshot');if(!same(c))return;disabled=false;for(const row of r.mobs||[])setState(row);ready=true;window.rebornSharedCombatStatus='synced'}
 catch(e){if(same(c)){ready=false;disabled=e.message==='wolf_config_override';window.rebornSharedCombatStatus=e.message}}
 finally{busy=false}
}
function canHit(e){const c=context();return managed(e)&&ready&&c?.id===owner&&states.get(e.id)?.hp>0}
function hit(e,d){
 if(!canHit(e)||!Number.isFinite(d)||d<=0)return false;
 const c=context(),row=states.get(e.id),id=e.id,damage=Math.min(10000000,Math.max(1,Math.round(d))),hitId=window.rebornForestRewards.newId();
 const x=e.x,y=e.y;
 // Predict the immediate hit for existing class procs and animations. The next
 // server revision always wins and no rewards depend on predicted death.
 e.hp=Math.max(0,e.hp-damage);if(!e.hp)e.deathAt=performance.now();
 rpc(c,'hit',{p_mob_id:id,p_generation:row.generation,p_hit_id:hitId,p_damage:damage},true).then(data=>{
  if(!same(c))return;
  setState(data.mob);
  if(data.accepted&&data.killed){
   window.rebornSharedWolfKilled?.({id,kind:'wolf',hp:0,x,y,deathAt:performance.now()},data.reward);
   window.rebornForestRewards.receive?.(c.id,data.reward?.receipt);
  }
 }).catch(err=>{if(same(c)){window.rebornSharedCombatStatus=err.message;const latest=states.get(id);if(latest)window.rebornApplySharedWolf?.(latest);refresh()}})
 return true;
}
window.rebornSharedCombat={managed,canHit,hit,refresh};
setInterval(refresh,1000);
window.addEventListener('online',refresh);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
})();