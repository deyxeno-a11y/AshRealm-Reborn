/* Realtime hints are untrusted: read player data exclusively from the authenticated RPC.
 * On disconnect, return to the previous HTTP polling cadence. */
(()=>{
'use strict';
const root='https://nizbpetjrupbiguovhnn.supabase.co',apikey='sb_publishable_IZyQwP0YNjK74C90I0kx2A_rsrmaORI';
const remotes=new Map();window.rebornRemoteActors=[];
let busy=false,activeId='',activeToken='',lastZone='',lastWrite=0,lastRead=0,lastPosition=null,hint=true;
let ws=null,joined=new Map(),ref=0,retryAt=0,retryDelay=1000,lastHeartbeat=0,heartbeatRef=null,openedAt=0;
let lastConfig=0,configHint=false;
const token=()=>{try{return JSON.parse(localStorage.getItem('ashreborn.session.v1')||'null')?.token}catch{return null}};
const worldTopic=zone=>'realtime:reborn-world:'+zone,configTopic='realtime:reborn-live-config';
const channelReady=topic=>joined.get(topic)?.ready===true;
function send(topic,event,payload,joinRef=null){
 if(ws?.readyState!==1)return null;
 const r=String(++ref);ws.send(JSON.stringify({topic,event,payload,ref:r,join_ref:joinRef??(event==='phx_join'?r:null)}));return r;
}
function subscribe(topic){
 if(joined.has(topic))return;
 const r=send(topic,'phx_join',{config:{broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:[{event:'*',schema:'public',table:'reborn_realtime_hints',filter:'topic=eq.'+topic.slice('realtime:'.length)}],private:false}});
 if(r)joined.set(topic,{ref:r,ready:false,at:Date.now()});
}
function refreshTopics(zone){
 if(ws?.readyState!==1)return;
 const wanted=new Set([configTopic,worldTopic(zone)]);if(window.rebornForestCatalog)wanted.add('realtime:reborn-catalog');if(['forest','sanctuary'].includes(zone)&&window.rebornSharedCombat)wanted.add('realtime:reborn-combat:forest');
 for(const [topic,state] of joined)if(!wanted.has(topic)){send(topic,'phx_leave',{},state.ref);joined.delete(topic)}
 for(const topic of wanted)subscribe(topic);
}
function closeSocket(){
 const old=ws;ws=null;joined.clear();heartbeatRef=null;window.rebornRealtimeCombatConnected=false;
 if(old)try{old.close()}catch{}
 window.rebornRealtimeStatus='polling';
}
function connect(zone){
 if(typeof WebSocket==='undefined'||(typeof navigator!=='undefined'&&navigator.onLine===false))return;
 const now=Date.now();
 if(ws){
  if((ws.readyState===0&&now-openedAt>10000)||(heartbeatRef&&now-lastHeartbeat>10000)||[...joined.values()].some(s=>!s.ready&&now-s.at>10000)){closeSocket();retryAt=now+retryDelay;retryDelay=Math.min(30000,retryDelay*2);return}
  if(ws.readyState===1){
   refreshTopics(zone);
   if(!heartbeatRef&&now-lastHeartbeat>=20000){heartbeatRef=send('phoenix','heartbeat',{});lastHeartbeat=now}
  }
  return;
 }
 if(now<retryAt)return;
 try{
  const socket=new WebSocket(root.replace('https:','wss:')+'/realtime/v1/websocket?apikey='+encodeURIComponent(apikey)+'&vsn=1.0.0');
  ws=socket;openedAt=now;lastHeartbeat=now;
  socket.onopen=()=>{if(ws!==socket)return;refreshTopics(String(window.rebornWorldLocal?.zone||zone));hint=true};
  socket.onmessage=e=>{
   if(ws!==socket)return;let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.event==='phx_reply'){
    if(m.topic==='phoenix'&&m.ref===heartbeatRef){heartbeatRef=null;return}
    const state=joined.get(m.topic);
    if(state?.ref===m.ref){
     if(m.payload?.status==='ok'){state.acked=true}
     else{closeSocket();retryAt=Date.now()+retryDelay;retryDelay=Math.min(30000,retryDelay*2)}
    }
    return;
   }
   if(m.event==='phx_close'||m.event==='phx_error'){closeSocket();retryAt=Date.now()+retryDelay;retryDelay=Math.min(30000,retryDelay*2);return}
   if(m.event==='system'&&m.payload?.extension==='postgres_changes'){const state=joined.get(m.topic);if(!state)return;if(m.payload.status==='ok'){state.ready=true;retryDelay=1000;hint=true;window.rebornRealtimeStatus='connected';window.rebornRealtimeCombatConnected=channelReady('realtime:reborn-combat:forest');if(m.topic===configTopic)configHint=true}else{closeSocket();retryAt=Date.now()+retryDelay;retryDelay=Math.min(30000,retryDelay*2)}return}
   if(m.event!=='postgres_changes'||!channelReady(m.topic)||m.payload?.data?.table!=='reborn_realtime_hints'||m.payload?.data?.record?.topic!==m.topic.slice('realtime:'.length))return;
   if(m.topic===worldTopic(String(window.rebornWorldLocal?.zone||'')))hint=true;
   if(m.topic===configTopic)configHint=true;
   if(m.topic==='realtime:reborn-catalog')window.rebornForestCatalog?.refresh?.();
   if(m.topic==='realtime:reborn-combat:forest')window.rebornSharedCombat?.refresh?.();
  };
  socket.onerror=()=>{if(ws===socket)socket.close()};
  socket.onclose=()=>{if(ws!==socket)return;closeSocket();retryAt=Date.now()+retryDelay;retryDelay=Math.min(30000,retryDelay*2)};
 }catch{closeSocket();retryAt=now+retryDelay;retryDelay=Math.min(30000,retryDelay*2)}
}
function apply(data,id,zone){
 if(id!==String(window.rebornCharacterId||'')||zone!==String(window.rebornWorldLocal?.zone||'')||!document.body.classList.contains('reborn-playing'))return;
 const seen=new Set();
 for(const p of data.players||[]){
  if(!p||p.id===id||!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;
  seen.add(p.id);const previous=remotes.get(p.id);
  const now=performance.now();
  if(previous){
   const elapsed=Math.max(0.15,(now-(previous.sampleAt||now))/1000);
   const vx=(p.x-(previous.goalX??previous.x))/elapsed,vy=(p.y-(previous.goalY??previous.y))/elapsed;
   const speed=Math.hypot(vx,vy),limit=260;
   const scale=speed>limit?limit/speed:1;
   remotes.set(p.id,{...p,x:previous.x,y:previous.y,goalX:p.x,goalY:p.y,
    vx:p.moving?vx*scale:0,vy:p.moving?vy*scale:0,sampleAt:now});
  }else remotes.set(p.id,{...p,goalX:p.x,goalY:p.y,vx:0,vy:0,sampleAt:now});
 }
 for(const key of remotes.keys())if(!seen.has(key))remotes.delete(key);
 window.rebornWorldSyncError='';
}
async function tick(){
 const id=String(window.rebornCharacterId||''),local=window.rebornWorldLocal,t=token();
 if(!document.body.classList.contains('reborn-playing')||!id||!local||!t||(document.hidden&&!window.rebornAutoBattle)){
  remotes.clear();window.rebornRemoteActors=[];activeId='';activeToken='';lastZone='';lastPosition=null;closeSocket();return;
 }
 // Never publish the city spawn before the authenticated saved position is loaded.
 // On a failed restore the retry loop in index.html will unlock sync later.
 if(window.rebornPositionReadyId!==id)return;
 const zone=String(local.zone||'road'),now=Date.now();
 if(id!==activeId||t!==activeToken||zone!==lastZone){remotes.clear();window.rebornRemoteActors=[];activeId=id;activeToken=t;lastZone=zone;lastPosition=null;lastWrite=lastRead=0;hint=true}
 connect(zone);
 if(configHint&&!document.hidden&&now-lastConfig>=1000){configHint=false;lastConfig=now;window.rebornLiveUpdates?.refresh?.();window.rebornHotRuntime?.refresh?.()}
 if(busy)return;
 const live=channelReady(worldTopic(zone));window.rebornRealtimeCombatConnected=channelReady('realtime:reborn-combat:forest');
 const changed=!lastPosition||Math.hypot(local.x-lastPosition.x,local.y-lastPosition.y)>=5||local.dir!==lastPosition.dir||local.moving!==lastPosition.moving;
 const write=(!lastPosition&&now-lastWrite>=1500)||now-lastWrite>=(live?4000:1500)||(!!lastPosition&&changed&&now-lastWrite>=(live?400:750));
 // Poll the roster even when Realtime is unavailable (mobile networks, blocked WS).
 const read=(hint&&now-lastRead>=(live?400:1000))||now-lastRead>=(live?4000:2000);
 if(!write&&!read)return;
 const pos={x:local.x,y:local.y,dir:local.dir,moving:local.moving};if(write)lastWrite=now;lastRead=now;hint=false;busy=true;
 try{
  const body={p_token:t,p_character_id:id,p_zone:zone};
  if(write)Object.assign(body,{p_x:pos.x,p_y:pos.y,p_dir:pos.dir,p_moving:pos.moving});
  const r=await fetch(root+'/rest/v1/rpc/'+(write?'reborn_world_sync':'reborn_world_roster'),{method:'POST',headers:{apikey,'Content-Type':'application/json','Content-Profile':'public','Accept-Profile':'public'},body:JSON.stringify(body),signal:AbortSignal.timeout(7000)});
  const data=await r.json();if(!r.ok||data.error)throw Error(data.error||data.message||'HTTP '+r.status);
  if(id!==activeId||t!==activeToken||t!==token()||zone!==lastZone||id!==String(window.rebornCharacterId||'')||zone!==String(window.rebornWorldLocal?.zone||''))return;
  if(write)lastPosition=pos;
  apply(data,id,zone);
 }catch(e){window.rebornWorldSyncError=e.message;console.warn('World sync:',e.message)}
 finally{busy=false}
}
setInterval(tick,200);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){hint=true;tick()}});
window.addEventListener('online',()=>{retryAt=0;hint=true;tick()});
// Flush the final position before the browser suspends the page. A regular tick
// may not run again on mobile; keepalive allows the request to finish on unload.
function flushFinalPosition(){
 const id=String(window.rebornCharacterId||''),local=window.rebornWorldLocal,t=token();
 if(!id||!t||!local||window.rebornPositionReadyId!==id||!document.body.classList.contains('reborn-playing'))return;
 const x=Number(local.x),y=Number(local.y);
 if(!Number.isFinite(x)||!Number.isFinite(y))return;
 const body={p_token:t,p_character_id:id,p_zone:String(local.zone||'road'),
  p_x:x,p_y:y,p_dir:Number.isFinite(Number(local.dir))?Number(local.dir):0,
  p_moving:false};
 try{fetch(root+'/rest/v1/rpc/reborn_world_sync',{method:'POST',keepalive:true,
  headers:{apikey,'Content-Type':'application/json','Content-Profile':'public','Accept-Profile':'public'},
  body:JSON.stringify(body)}).catch(()=>{})}catch{}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushFinalPosition()});
window.addEventListener('pagehide',()=>{flushFinalPosition();closeSocket()});
let previous=performance.now();
function animate(now){
 const dt=Math.max(0,Math.min((now-previous)/1000,.05));previous=now;const arr=[];
 for(const p of remotes.values()){
  // Interpolate network snapshots, then predict at most 350 ms of movement.
  // Avoid snapping to each snapshot and standing still until the next poll.
  const age=Math.max(0,(now-(p.sampleAt||now))/1000);
  const lead=p.moving?Math.min(age,0.35):0;
  const tx=p.goalX+p.vx*lead,ty=p.goalY+p.vy*lead;
  const dx=tx-p.x,dy=ty-p.y,distance=Math.hypot(dx,dy);
  const maxStep=300*dt;
  const blend=1-Math.exp(-dt*7);
  const step=Math.min(distance*blend,maxStep);
  if(distance>0.01){p.x+=dx/distance*step;p.y+=dy/distance*step}
  arr.push(p);
 }
 window.rebornRemoteActors=arr;requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
})();

/* Revision-checked server checkpoint; this is not a server combat simulator.
 * Client combat remains unchanged until a server worker can own the full fight. */
(()=>{
'use strict';
const url='https://nizbpetjrupbiguovhnn.supabase.co/rest/v1/rpc/reborn_farm_checkpoint';
const apikey='sb_publishable_IZyQwP0YNjK74C90I0kx2A_rsrmaORI';
let context=null,busy=false;
const token=()=>{try{return JSON.parse(localStorage.getItem('ashreborn.session.v1')||'null')?.token}catch{return null}};
async function rpc(c,extra={}){
 const r=await fetch(url,{method:'POST',headers:{apikey,'Content-Type':'application/json','Content-Profile':'public','Accept-Profile':'public'},body:JSON.stringify({p_token:c.token,p_character_id:c.id,...extra}),keepalive:true,signal:AbortSignal.timeout(7000)});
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
