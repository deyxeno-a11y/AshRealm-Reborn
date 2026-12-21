/* AshRealm local gameplay telemetry. No character-state mutation. */
(()=>{
'use strict';
if(window.rebornMetrics)return;
const key=()=> 'ashrealm.metrics.v1.'+String(window.rebornCharacterId||'guest');
const blank=()=>({deaths:0,kills:0,quests:0,damageDealt:0,damageTaken:0,firstSeen:new Date().toISOString(),lastSeen:null,byEnemy:{},recent:[]});
function read(){try{const v=JSON.parse(localStorage.getItem(key())||'null');return v&&typeof v==='object'?{...blank(),...v}:blank()}catch{return blank()}}
function record(type,detail={}){
 if(!['death','kill','quest','damageDealt','damageTaken'].includes(type))return;
 const v=read();
 if(type==='death')v.deaths++;
 if(type==='kill'){v.kills++;const name=String(detail.kind||'unknown').slice(0,64);v.byEnemy[name]=(Number(v.byEnemy[name])||0)+1}
 if(type==='quest')v.quests++;
 if(type==='damageDealt'||type==='damageTaken')v[type]+=Math.max(0,Number(detail.amount)||0);
 v.lastSeen=new Date().toISOString();
 if(type!=='damageDealt'&&type!=='damageTaken'){v.recent.unshift({type,time:v.lastSeen,kind:detail.kind||null,stage:detail.stage??null});v.recent=v.recent.slice(0,30)}
 try{localStorage.setItem(key(),JSON.stringify(v))}catch(e){console.warn('[Metrics] Save failed',e)}
 window.dispatchEvent(new CustomEvent('ashrealm:metrics',{detail:v}));
 return v;
}
window.rebornMetrics={read,record,key};
})();
