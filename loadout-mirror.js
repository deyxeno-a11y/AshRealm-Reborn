/* Per-device loadout mirror. Never used to grant gear, restore state, or run combat. */
(()=>{
'use strict';
const url='https://nizbpetjrupbiguovhnn.supabase.co/rest/v1/rpc/reborn_loadout_mirror',apikey='sb_publishable_IZyQwP0YNjK74C90I0kx2A_rsrmaORI';
let ctx=null,busy=false;
function context(){let t;try{t=JSON.parse(localStorage.getItem('ashreborn.session.v1')||'null')?.token}catch{}const id=String(window.rebornCharacterId||''),device=window.rebornForestRewards?.deviceId?.();return id&&t&&device&&document.body.classList.contains('reborn-playing')?{id,t,device}:null}
function same(a,b){return !!(a&&b&&a.id===b.id&&a.t===b.t&&a.device===b.device)}
async function rpc(c,extra={}){const r=await fetch(url,{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({p_token:c.t,p_character_id:c.id,p_device_id:c.device,...extra}),keepalive:true,signal:AbortSignal.timeout(7000)});const d=await r.json();if(!r.ok)throw Error(d.message||'HTTP '+r.status);return d}
async function tick(){
 const c=context();if(!c){ctx=null;window.rebornLoadoutMirrorStatus='idle';return}
 if(!same(ctx,c))ctx={...c,revision:null,last:null,pending:null,blocked:false};
 if(busy||ctx.blocked)return;const saved=ctx;busy=true;
 try{
  const snap=saved.pending||window.rebornCaptureLoadout?.();if(!snap)return;
  const json=JSON.stringify(snap);if(!saved.pending&&json===saved.last)return;
  if(saved.revision===null){const d=await rpc(c);if(!same(context(),saved)||ctx!==saved)return;if(!d.ok)throw Error(d.error||'loadout_read');saved.revision=d.revision}
  saved.pending=snap;const d=await rpc(c,{p_revision:saved.revision,p_snapshot:snap});if(!same(context(),saved)||ctx!==saved)return;
  if(d.error==='revision_conflict'){
   // A timed-out request may have committed on the server. Refresh the revision
   // before retrying; never permanently disable diagnostics for this device.
   saved.revision=null;saved.pending=snap;window.rebornLoadoutMirrorStatus='retry_pending';return
  }
  if(!d.ok)throw Error(d.error||'loadout_write');
  saved.revision=d.revision;saved.last=json;saved.pending=null;window.rebornLoadoutMirrorStatus=d.matches?'matched':'stats_mismatch';
 }catch(e){if(ctx===saved)window.rebornLoadoutMirrorStatus=e.message}
 finally{busy=false}
}
window.rebornLoadoutMirror={sync:tick};
setInterval(tick,2000);
window.addEventListener('online',tick);window.addEventListener('pagehide',tick);
document.addEventListener('visibilitychange',tick);
tick();
})();
