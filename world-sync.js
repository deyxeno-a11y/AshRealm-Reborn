(()=>{'use strict';const endpoint='https://nizbpetjrupbiguovhnn.supabase.co/rest/v1/rpc/reborn_world_sync',apikey='sb_publishable_IZyQwP0YNjK74C90I0kx2A_rsrmaORI';const remotes=new Map();window.rebornRemoteActors=[];let busy=false,activeId='',lastZone='';async function sync(){const id=String(window.rebornCharacterId||''),local=window.rebornWorldLocal;if(!document.body.classList.contains('reborn-playing')||(document.hidden&&!window.rebornAutoBattle)||!id||!local){remotes.clear();window.rebornRemoteActors=[];return}if(busy)return;let session;try{session=JSON.parse(localStorage.getItem('ashreborn.session.v1')||'null')}catch{return}if(!session?.token)return;busy=true;try{const r=await fetch(endpoint,{method:'POST',headers:{apikey,'Content-Type':'application/json','Content-Profile':'public','Accept-Profile':'public'},signal:AbortSignal.timeout(7000),body:JSON.stringify({p_token:session.token,p_character_id:id,p_zone:local.zone,p_x:local.x,p_y:local.y,p_dir:local.dir,p_moving:local.moving})});if(!r.ok){let detail='HTTP '+r.status;try{const err=await r.json();detail=err.message||err.code||detail}catch{}throw Error(detail)}const data=await r.json();if(data.error)throw Error(data.error);if(id!==window.rebornCharacterId||local.zone!==window.rebornWorldLocal?.zone)return;window.rebornWorldSyncError='';if(id!==activeId||lastZone!==local.zone){remotes.clear();activeId=id;lastZone=local.zone}const seen=new Set();for(const p of data.players||[]){if(!p||p.id===id||!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;seen.add(p.id);const previous=remotes.get(p.id);remotes.set(p.id,{...p,x:previous?.x??p.x,y:previous?.y??p.y,goalX:p.x,goalY:p.y})}for(const key of remotes.keys())if(!seen.has(key))remotes.delete(key)}catch(e){console.warn('World sync:',e.message);window.rebornWorldSyncError=e.message}finally{busy=false}}setInterval(sync,1500);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});window.addEventListener('online',sync);let previous=performance.now();function animate(now){const dt=Math.min((now-previous)/1000,.05);previous=now;const arr=[];for(const p of remotes.values()){const factor=Math.min(1,dt*9);p.x+=(p.goalX-p.x)*factor;p.y+=(p.goalY-p.y)*factor;arr.push(p)}window.rebornRemoteActors=arr;requestAnimationFrame(animate)}requestAnimationFrame(animate);})();

/* Revision-checked server checkpoint; this is not a server combat simulator.
 * Client combat remains unchanged until a server worker can own the full fight. */
(()=>{
'use strict';
const url='https://nizbpetjrupbiguovhnn.supabase.co/rest/v1/rpc/reborn_farm_checkpoint';
const apikey='sb_publishable_IZyQwP0YNjK74C90I0kx2A_rsrmaORI';
let context=null,busy=false;
const token=()=>{try{return JSON.parse(localStorage.getItem('ashreborn.session.v1')||'null')?.token}catch{return null}};
async function rpc(c,extra={}){
 const r=await fetch(url,{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({p_token:c.token,p_character_id:c.id,...extra}),keepalive:true,signal:AbortSignal.timeout(7000)});
 const data=await r.json();
 if(!r.ok)throw Error(data.message||'HTTP '+r.status);
 return data;
}
function snapshot(id){
 if(!window.rebornAutoBattle||document.getElementById('rhDeath')?.hidden===false)return null;
 window.rebornSaveFarmSession?.();
 let saved;try{saved=JSON.parse(localStorage.getItem('reborn.farmSession.v1.'+id)||'null')}catch{return null}
 const local=window.rebornWorldLocal;
 if(!saved||saved.characterId!==id||!saved.active||!local||!Number.isFinite(saved.hp)||saved.hp<=0||!Number.isFinite(saved.mp)||!Number.isFinite(saved.x)||!Number.isFinite(saved.y))return null;
 const r=Number(window.rebornFarmRadius||30);
 return {zone:String(local.zone||'road'),x:saved.x,y:saved.y,hp:saved.hp,mp:saved.mp,radius:Number.isFinite(r)?r:100000,unlimited:!Number.isFinite(r),targetId:saved.targetId??null,questStage:saved.questStage,questKills:saved.questKills,background:document.hidden};
}
async function save(){
 if(busy)return;
 const id=String(window.rebornCharacterId||''),t=token(),playing=document.body.classList.contains('reborn-playing');
 busy=true;
 try{
  if(context&&(!playing||context.id!==id||context.token!==t)){
   const prior=context;context=null;
   if(prior.revision!==null&&prior.active&&!prior.blocked)await rpc(prior,{p_expected_revision:prior.revision,p_active:false,p_state:{}});
  }
  if(!playing||!id||!t)return;
  if(!context)context={id,token:t,revision:null,active:false,blocked:false};
  const c=context;
  if(c.blocked)return;
  if(c.revision===null){
   const data=await rpc(c);
   if(!data.ok)throw Error(data.error||'checkpoint_load');
   c.revision=data.session?.revision??0;c.active=!!data.session?.active;
   if(data.session?.owner_mode==='server'){c.blocked=true;return}
  }
  if(!document.body.classList.contains('reborn-playing')||window.rebornCharacterId!==c.id||token()!==c.token)return;
  const state=snapshot(id),active=!!state;
  if(!active&&!c.active)return;
  const data=await rpc(c,{p_expected_revision:c.revision,p_active:active,p_state:state||{}});
  if(data.error==='revision_conflict'||data.error==='server_owned'){c.blocked=true;window.rebornFarmCheckpointStatus=data.error;return}
  if(!data.ok)throw Error(data.error||'checkpoint_save');
  c.revision=data.session.revision;c.active=data.session.active;
  window.rebornFarmCheckpointStatus='synced';
 }catch(e){window.rebornFarmCheckpointStatus=e.message;console.warn('Farm checkpoint:',e.message)}
 finally{busy=false}
}
setInterval(save,5000);
document.addEventListener('visibilitychange',save);
window.addEventListener('pagehide',save);
window.addEventListener('online',save);
// Capture explicit controls immediately; periodic sync also handles scripted changes.
document.addEventListener('click',()=>setTimeout(()=>{if(context&&context.active!==!!window.rebornAutoBattle)save()},0));
})();
