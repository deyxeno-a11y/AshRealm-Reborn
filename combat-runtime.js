/* Revision checked live combat runtime mirror, not a source of rewards or HP restores. */
(()=>{
'use strict';
const url='https://nizbpetjrupbiguovhnn.supabase.co/rest/v1/rpc/reborn_combat_runtime',apikey='sb_publishable_IZyQwP0YNjK74C90I0kx2A_rsrmaORI';
let writer=null,active=null,busy=false;
function context(){try{const token=JSON.parse(localStorage.getItem('ashreborn.session.v1')||'null')?.token,id=String(window.rebornCharacterId||''),device=window.rebornForestRewards?.deviceId?.();return token&&id&&device&&document.body.classList.contains('reborn-playing')?{token,id,device}:null}catch{return null}}
const same=(a,b)=>!!(a&&b&&a.id===b.id&&a.token===b.token&&a.device===b.device);
async function rpc(c,extra={}){const r=await fetch(url,{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({p_token:c.token,p_character_id:c.id,p_device_id:c.device,p_writer_id:writer,...extra}),keepalive:true,signal:AbortSignal.timeout(6000)});const d=await r.json();if(!r.ok)throw Error(d.message||'HTTP '+r.status);return d}
async function sync(){
 const c=context();
 if(!c){active=null;window.rebornCombatRuntimeStatus='idle';return}
 if(busy)return;
 if(!same(c,active))active={...c,revision:null,blocked:false};
 const a=active;if(a.blocked)return;busy=true;
 try{
  if(!writer)writer=crypto.randomUUID();
  if(a.revision===null){const d=await rpc(a);if(!same(a,context())||a!==active)return;if(!d.ok)throw Error(d.error||'runtime_read');if(d.writerBusy){window.rebornCombatRuntimeStatus='writer_busy';return}a.revision=d.revision;}
  const state=window.rebornCaptureCombatRuntime?.();if(!same(a,context())||a!==active||!state)return;
  const d=await rpc(a,{p_expected_revision:a.revision,p_state:state});
  if(!same(a,context())||a!==active)return;
  if(d.error==='server_owned'){a.blocked=true;window.rebornCombatRuntimeStatus=d.error;return}
  if(d.error==='revision_conflict'||d.error==='writer_busy'){a.revision=null;window.rebornCombatRuntimeStatus=d.error;return}
  if(!d.ok)throw Error(d.error||'runtime_write');
  a.revision=d.revision;window.rebornCombatRuntimeStatus=d.statsMatch?'synced_matching_stats':'synced_reported';window.rebornCombatRuntimeRevision=d.revision;
 }catch(e){if(same(a,context())&&a===active){a.revision=null;window.rebornCombatRuntimeStatus=e.message;}}
 finally{busy=false}
}

let handoffBusy=false;
async function handoff(){
 const c=context();if(!c||!document.hidden||handoffBusy)return;
 handoffBusy=true;
 try{
  await window.rebornLoadoutMirror?.sync?.();
  await sync();
  if(!same(c,context())||!document.hidden)return;
  const r=await fetch(url.replace('reborn_combat_runtime','reborn_server_farm_handoff'),{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({p_token:c.token,p_character_id:c.id,p_device_id:c.device}),keepalive:true});
  const d=await r.json();window.rebornFarmHandoffStatus=d.ok?'server_owned':(d.error||'handoff_rejected');
  if(d.ok&&active)active.blocked=true;
 }catch(e){window.rebornFarmHandoffStatus=String(e.message)}
 finally{handoffBusy=false}
}
window.rebornCombatRuntime={sync};
setInterval(sync,2000);window.addEventListener('online',sync);document.addEventListener('visibilitychange',()=>{sync();if(document.hidden)handoff()});window.addEventListener('pagehide',sync);
sync();
})();