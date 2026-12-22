/* Normal-forest loot is rolled once in Supabase. Only delivery into the
 * legacy inventory is local, until inventory transactions are migrated. */
(()=>{
'use strict';
const endpoint='https://nizbpetjrupbiguovhnn.supabase.co/rest/v1/rpc/reborn_forest_reward';
const apikey='sb_publishable_IZyQwP0YNjK74C90I0kx2A_rsrmaORI';
const kinds=new Set(['wolf','boar','bandit','spirit','golem','spider','bear','leprechaun','thorn','bog','crypt','cinder','crystal','wraith','knight','sentinel']);
const deviceKey='reborn.forest.reward.device.v1';
let device=null,busy=false;
function uuid(){
 if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
 const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;
 const h=Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');
 return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
}
function deviceId(){
 if(device)return device;try{
  device=localStorage.getItem(deviceKey);
  if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(device||'')){device=uuid();localStorage.setItem(deviceKey,device)}
  return device;
 }catch{return null}
}
function context(){
 let token;try{token=JSON.parse(localStorage.getItem('ashreborn.session.v1')||'null')?.token}catch{}
 const id=String(window.rebornCharacterId||''),d=deviceId();
 return id&&token&&d&&document.body.classList.contains('reborn-playing')?{id,token,device:d}:null;
}
function current(c){const now=context();return now?.id===c.id&&now.token===c.token&&now.device===c.device}
function supports(e){return !!(e&&!e.ash&&!e.liveSummon&&(kinds.has(e.kind)||window.rebornForestCatalog?.definition?.(e.kind)?.enabled===true)&&typeof e.id==='string'&&new RegExp('^'+e.kind+'-(live-)?[0-9]{1,3}$').test(e.id)&&deviceId())}
async function rpc(c,action,extra={},retry=true){
 const body=JSON.stringify({p_token:c.token,p_character_id:c.id,p_device_id:c.device,p_action:action,...extra});
 let error;
 for(let i=0;i<(retry?4:1);i++){
  if(i)await new Promise(r=>setTimeout(r,[0,750,1800,6500][i]));
  if(!current(c))throw Error('character_changed');
  try{
   const r=await fetch(endpoint,{method:'POST',headers:{apikey,'Content-Type':'application/json'},body,signal:AbortSignal.timeout(8000)});
   let data;try{data=await r.json()}catch{throw Error('invalid_response')}
   if(!r.ok||data.error){const err=Error(data.error||data.message||'HTTP '+r.status);err.permanent=!(r.status>=500||r.status===429||data.error==='rate_limited');throw err}
   return data;
  }catch(e){error=e;if(e.permanent)throw e}
 }
 throw error;
}
async function deliver(c,receipt){
 if(!receipt||!current(c))return;
 if(window.rebornApplyForestReceipt?.(c.id,receipt)){
  // Never acknowledge a reward before the inventory write has reached the server.
  const deadline=Date.now()+12000;
  while(current(c)&&Date.now()<deadline){
   if(window.rebornInventorySyncState==='synced')break;
   if(['error','conflict'].includes(window.rebornInventorySyncState))throw Error('inventory_not_saved');
   await new Promise(r=>setTimeout(r,180));
  }
  if(!current(c)||window.rebornInventorySyncState!=='synced')throw Error('inventory_sync_timeout');
  await rpc(c,'ack',{p_claim_id:receipt.claim},false);
  window.rebornAckForestReceipt?.(c.id,receipt.claim);
 }
}
async function claim(e){
 const c=context();if(!c||!supports(e))throw Error('no_session');
 const id=uuid(),mobId=e.id;
 const data=await rpc(c,'kill',{p_claim_id:id,p_mob_id:mobId});
 if(Number.isSafeInteger(Number(data.gold)))window.rebornApplyServerGold?.(c.id,Number(data.gold));
 deliver(c,data.receipt).catch(e=>console.warn('Forest receipt delivery:',e.message));
 return data;
}
async function reconcile(){
 if(busy)return;const c=context();if(!c)return;busy=true;
 try{const data=await rpc(c,'pending',{},false);for(const r of data.receipts||[])if(current(c))await deliver(c,r)}
 catch(e){console.warn('Forest receipt recovery:',e.message)}
 finally{busy=false}
}
window.rebornForestRewards={supports,claim,reconcile,deviceId,newId:uuid,receive:(id,receipt)=>{const c=context();if(c?.id===id)deliver(c,receipt).catch(e=>console.warn('Shared loot delivery:',e.message))}};
setInterval(reconcile,15000);
window.addEventListener('online',reconcile);
setTimeout(reconcile,2500);
setTimeout(reconcile,8500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)reconcile()});
})();
