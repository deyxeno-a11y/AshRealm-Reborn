/* Shared HP for ordinary forest/sanctuary mobs, including the original wolves. */
(()=>{
'use strict';
const url='https://nizbpetjrupbiguovhnn.supabase.co/rest/v1/rpc/reborn_shared_forest',apikey='sb_publishable_IZyQwP0YNjK74C90I0kx2A_rsrmaORI';
const states=new Map();const pendingHits=new Map();const announcedDeaths=new Set();const seenOaths=new Set(),seenImpacts=new Set();let oathPollUntil=0;let visibleIds=new Set();let owner='',ready=false,disabledKinds=new Set(),busy=false,refreshQueued=false,lastRefresh=0,lastErrorNotice=0;
const counts={wolf:32,boar:28,bandit:26,spirit:24,golem:22,spider:24,bear:22,leprechaun:22,thorn:18,bog:18,crypt:16,cinder:16,crystal:16,wraith:16,knight:14,sentinel:14};
const zoneOk=()=>['forest','sanctuary'].includes(window.rebornWorldLocal?.zone);
const token=()=>{try{return JSON.parse(localStorage.getItem('ashreborn.session.v1')||'null')?.token}catch{return null}};
function context(){const id=String(window.rebornCharacterId||''),t=token(),device=window.rebornForestRewards?.deviceId?.();return id&&t&&device&&document.body.classList.contains('reborn-playing')?{id,t,device}:null}
function same(c){const a=context();return a?.id===c.id&&a.t===c.t&&a.device===c.device}
function managed(e){if(!e||e.ash||e.liveSummon||disabledKinds.has(e.kind))return false;const config=window.rebornLiveUpdates?.get?.('world.monsters');if(config?.mobs?.[e.kind]?.hp!==undefined||config?.spots?.[e.kind]?.count!==undefined)return false;if(window.rebornForestCatalog?.ready?.())return window.rebornForestCatalog.hasSpawn(e.id,e.kind);if(!Object.prototype.hasOwnProperty.call(counts,e.kind))return false;const m=typeof e.id==='string'&&e.id.match(/^([a-z]+)-(\d{1,2})$/);return !!(m&&m[1]===e.kind&&Number(m[2])<counts[e.kind])}
function setState(row){
 if(!row||typeof row.id!=='string'||!Number.isFinite(row.hp)||!Number.isFinite(row.generation)||!Number.isFinite(row.revision))return;
 const prev=states.get(row.id);
 if(prev&&(row.generation<prev.generation||(row.generation===prev.generation&&row.revision<prev.revision)))return;
 // Motion snapshots can arrive out of order independently of combat revisions.
 // Never discard a newer HP revision just because its movement timestamp is older.
 if(prev&&row.generation===prev.generation&&Number.isFinite(row.motionAt)&&Number.isFinite(prev.motionAt)&&row.motionAt<prev.motionAt){row={...row,motionAt:prev.motionAt,x:prev.x,y:prev.y,dir:prev.dir,shadow:prev.shadow};}
 // Hit responses carry HP, not the latest motion snapshot. Retain shadow only within the same living generation.
 if(prev&&row.hp>0&&prev.generation===row.generation&&!Number.isFinite(row.motionAt)){row={...row,motionAt:prev.motionAt,x:prev.x,y:prev.y,dir:prev.dir,shadow:prev.shadow};}
 // Server movement is authoritative between snapshots. Without a hold window the
 // local AI restarts its wander on every teleport, fighting the server positions.
 if(Number.isFinite(row.motionAt)&&Number.isFinite(row.x)&&Number.isFinite(row.y))row={...row,pullMs:1250};
 states.set(row.id,row);if(!pendingHits.has(row.id))window.rebornApplySharedMob?.(row);
}
async function rpc(c,action,extra={},retry=false){
 const calculated=action==='damage', snapshot=action==='snapshot', endpoint=snapshot?url.replace('reborn_shared_forest','reborn_forest_motion_snapshot'):calculated?url+'_damage':url;
 const body=JSON.stringify({p_token:c.t,p_character_id:c.id,p_device_id:c.device,...(calculated||snapshot?{}:{p_action:action}),...extra});
 let error;
 for(let i=0;i<(retry?3:1);i++){
  if(i)await new Promise(r=>setTimeout(r,500*i));if(!same(c))throw Error('character_changed');
  try{const r=await fetch(endpoint,{method:'POST',headers:{apikey,'Content-Type':'application/json','Content-Profile':'public','Accept-Profile':'public'},body,signal:AbortSignal.timeout(5000)});const data=await r.json();if(!r.ok||data.error){const e=Error(data.error||'HTTP '+r.status+(data.code?' '+data.code:''));e.permanent=r.ok&&data.error!=='rate_limited';throw e}return data}catch(e){error=e;if(e.permanent)throw e}
 }throw error;
}
async function refresh(urgent=false){
 const c=context();if(!c||!zoneOk()){ready=false;return}
 if(c.id!==owner){owner=c.id;pendingHits.clear();announcedDeaths.clear();states.clear();seenOaths.clear();seenImpacts.clear();oathPollUntil=0;visibleIds.clear();ready=false;disabledKinds.clear();refreshQueued=false;lastRefresh=0}
 if(busy){if(urgent)refreshQueued=true;return}
 if(Date.now()-lastRefresh<300){if(urgent)refreshQueued=true;return;}
 busy=true;lastRefresh=Date.now();
 try{let r;try{r=await rpc(c,'snapshot')}catch(err){if(!/HTTP 404|PGRST202/i.test(err.message))throw err;r=await rpc(c,'snapshot_legacy',{p_action:'snapshot',p_mob_id:null,p_generation:null,p_hit_id:null,p_damage:null});}if(!same(c))return;disabledKinds=new Set(r.disabledKinds||[]);visibleIds=new Set((r.mobs||[]).map(row=>row.id));for(const impact of r.ascensionHits||[])applyImpact(c,impact);for(const row of r.mobs||[])setState(row);ready=true;window.rebornSharedCombatStatus='synced'}
 catch(e){if(same(c)){ready=false;window.rebornSharedCombatStatus=e.message}}
 finally{busy=false;if(refreshQueued){refreshQueued=false;const wait=Math.max(0,300-(Date.now()-lastRefresh));setTimeout(()=>{if(context()&&zoneOk())refresh(false)},wait)}}
}
function hitState(e){return states.get(e.id)||window.rebornForestCatalog?.spawn?.(e.id)}
function canHit(e){const c=context(),r=hitState(e);return managed(e)&&c&&c.id===owner&&r?.hp>0&&Number.isFinite(r.generation)}
function combatError(message){window.rebornSharedCombatStatus=message;const now=Date.now();if(now-lastErrorNotice>8000){lastErrorNotice=now;window.rebornCombatText?.('miss',0);console.warn('Forest hit rejected:',message)}}
function announceDeath(mob,reward,x,y){
 if(reward?.ok&&Number.isSafeInteger(reward.gold))window.rebornApplyServerGold?.(window.rebornCharacterId,reward.gold);
 if(!mob||typeof mob.id!=='string'||!Number.isFinite(mob.generation))return;
 const key=mob.id+':'+mob.generation;
 if(announcedDeaths.has(key))return;
 announcedDeaths.add(key);
 if(announcedDeaths.size>2048)announcedDeaths.delete(announcedDeaths.values().next().value);
 window.rebornSharedMobKilled?.({id:mob.id,kind:mob.kind,hp:0,x,y,deathAt:performance.now()},reward);
}
function applyImpact(c,impact){
 if(!same(c)||!impact?.accepted||!impact.mob||typeof impact.id!=='string'||seenImpacts.has(impact.id))return;
 seenImpacts.add(impact.id);if(seenImpacts.size>1024)seenImpacts.delete(seenImpacts.values().next().value);
 setState(impact.mob);
 if(impact.killed){announceDeath(impact.mob,impact.reward,impact.x,impact.y);window.rebornForestRewards.receive?.(c.id,impact.reward?.receipt)}
 if(zoneOk())window.rebornCombatText?.('damage',impact.damage,impact.x,impact.y);
}
function applyOath(c,proc){
 if(!proc||typeof proc.id!=='string'||seenOaths.has(proc.id)||!same(c)||!Array.isArray(proc.hits))return;
 seenOaths.add(proc.id);if(seenOaths.size>256)seenOaths.delete(seenOaths.values().next().value);
 for(const impact of proc.hits){
  setState(impact.mob);
  if(impact.accepted&&impact.killed&&impact.mob){announceDeath(impact.mob,impact.reward,impact.x,impact.y);window.rebornForestRewards.receive?.(c.id,impact.reward?.receipt)}
 }
 if(proc.queued){oathPollUntil=Date.now()+3200;refresh();if(zoneOk())window.rebornPlayAscensionCombatFX?.(proc.class,proc.x,proc.y,proc.tx,proc.ty);return;}
 if(!zoneOk()||!proc.hits.length)return;
 window.rebornPlayAscensionCombatFX?.(proc.class,proc.x,proc.y,proc.tx,proc.ty);
 const delay=proc.class==='mage'?1850:proc.class==='necromancer'?500:200;
 for(const impact of proc.hits)setTimeout(()=>{if(same(c)&&zoneOk())window.rebornCombatText?.('damage',impact.damage,impact.x,impact.y)},delay+((impact.wave||1)-1)*480);
}
function hit(e,d,proof){
 if(!canHit(e)){refresh();combatError('server_mob_not_ready');return false}if(!Number.isFinite(d)||d<=0)return false;
 const c=context(),row=hitState(e),id=e.id,damage=Math.min(10000000,Math.max(1,Math.round(d))),hitId=window.rebornForestRewards.newId();
 const x=e.x,y=e.y;
 // Never predict HP locally: a rejected/stale server hit otherwise looks like instant healing.
 pendingHits.set(id,(pendingHits.get(id)||0)+1);
 const calculated=proof&&Number.isFinite(proof.raw)&&Number.isFinite(proof.power);
 rpc(c,calculated?'damage':'hit',{p_mob_id:id,p_generation:row.generation,p_hit_id:hitId,...(calculated?{p_hit:proof}:{p_damage:damage})},true).then(data=>{
  if(calculated&&same(c))window.rebornServerDamageStatus=data.calculatedDamage===damage?'matched':'corrected';
  if(!same(c))return;
  if(data.mob)setState(data.mob);if(data.accepted)lastRefresh=0;
  if(!data.accepted){combatError(data.error||data.reason||'stale_generation');refresh(true)}
  if(data.accepted&&calculated)window.rebornCombatText?.(data.miss?'miss':proof.critical?'critical':'damage',data.miss?0:(data.calculatedDamage??damage),e.x,e.y);
  if(data.accepted&&data.killed){
   announceDeath(data.mob||{id,kind:e.kind,generation:row.generation},data.reward,x,y);
   // Always forward server receipts: receipt IDs, not animation dedupe, control item delivery.
   window.rebornForestRewards.receive?.(c.id,data.reward?.receipt);
  }
  applyOath(c,data.ascension);
 }).catch(err=>{if(same(c)){combatError(err.message);refresh(true)}}).finally(()=>{if(!same(c))return;pendingHits.set(id,Math.max(0,(pendingHits.get(id)||1)-1));if(!pendingHits.get(id)){pendingHits.delete(id);const latest=states.get(id);if(latest)window.rebornApplySharedMob?.(latest)}})
 return true;
}
function shadowRows(){if(!ready||!zoneOk()||context()?.id!==owner)return [];return [...states.values()].filter(r=>visibleIds.has(r.id)&&r.hp>0&&r.shadow&&Number.isFinite(r.shadow.x)&&Number.isFinite(r.shadow.y)).map(r=>({id:r.id,kind:r.kind,generation:r.generation,...r.shadow}));}
window.rebornSharedCombat={managed,canHit,hit,refresh:()=>refresh(true),shadowRows};
if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('server-combat-test')==='1'){
 window.rebornServerCombatDebug=true;
 const panel=document.createElement('section');panel.style.cssText='position:fixed;left:8px;top:120px;z-index:99998;width:min(280px,calc(100vw - 16px));max-height:35vh;overflow:auto;white-space:pre-line;background:#152027ed;color:#f4e7d0;padding:9px;border:1px solid #9f8459;border-radius:7px;font:13px/1.4 Arial;pointer-events:none';panel.hidden=true;document.body.append(panel);
 setInterval(()=>{panel.hidden=!context()||!zoneOk();if(panel.hidden)return;const rows=shadowRows(),mine=rows.filter(r=>r.targetSelf);panel.textContent='Серверный бой · сравнение\nАктивных монстров: '+rows.length+' · Преследуют вас: '+mine.length+'\nHP игрока не изменяется этим тестом.\n'+mine.slice(0,8).map(r=>r.id+' · '+({chase:'Погоня',combat:'Бой',windup:'Замах',returning:'Возврат',blocked:'Препятствие'}[r.phase]||r.phase)+'\n'+Math.round(r.x)+', '+Math.round(r.y)+' · Атак: '+r.sequence+(r.damage==null?'':' · расчёт урона: '+r.damage)).join('\n')},500);
}
/* Adaptive near-real-time snapshots: foreground combat updates faster; background farming keeps syncing without a busy request loop. */
setInterval(()=>{const interval=document.hidden?1800:window.rebornRealtimeCombatConnected?2500:700;if(!busy&&(Date.now()<oathPollUntil||Date.now()-lastRefresh>=interval))refresh()},200);
window.addEventListener('online',refresh);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
})();