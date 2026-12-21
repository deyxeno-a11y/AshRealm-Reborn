const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
(async()=>{
 const timers=[],events={},calls=[];
 let rev=0,active=false,conflict=false,playing=true;
 const localStorage={getItem:key=>key==='ashreborn.session.v1'?JSON.stringify({token:'test'}):JSON.stringify({characterId:'hero',active:true,hp:100,mp:50,x:123,y:456,targetId:'wolf',questStage:3,questKills:1})};
 const window={rebornCharacterId:'hero',rebornWorldLocal:{zone:'forest',x:123,y:456,dir:1,moving:false},rebornAutoBattle:true,rebornFarmRadius:Infinity,rebornSaveFarmSession(){},addEventListener(){}};
 const document={hidden:false,body:{classList:{contains:()=>playing}},getElementById:()=>({hidden:true}),addEventListener:(name,fn)=>{events[name]=fn}};
 const fetch=async(url,opts)=>{
  const b=JSON.parse(opts.body);calls.push(b);
  if(url.endsWith('reborn_world_sync'))return {ok:true,json:async()=>({players:[]})};
  if(b.p_expected_revision===undefined)return {ok:true,json:async()=>({ok:true,session:rev?{revision:rev,active,owner_mode:'client'}:null})};
  if(conflict)return {ok:true,json:async()=>({error:'revision_conflict'})};
  assert.equal(b.p_expected_revision,rev);active=b.p_active;rev++;
  return {ok:true,json:async()=>({ok:true,session:{revision:rev,active}})};
 };
 vm.runInNewContext(fs.readFileSync(process.argv[2]||'world-sync.js','utf8'),{window,document,localStorage,fetch,AbortSignal,performance:{now:()=>1},requestAnimationFrame(){},setInterval:fn=>timers.push(fn),setTimeout,console});
 const tick=timers[1]; await tick();
 assert.equal(active,true);assert.equal(calls.at(-1).p_state.unlimited,true);assert.equal(calls.at(-1).p_state.hp,100);
 window.rebornAutoBattle=false;await tick();assert.equal(active,false);
 window.rebornAutoBattle=true;await tick();assert.equal(active,true);
 conflict=true;await tick();assert.equal(window.rebornFarmCheckpointStatus,'revision_conflict');
 let count=calls.length;await tick();assert.equal(calls.length,count);
 playing=false;await tick();assert.equal(calls.length,count);
 console.log('farm checkpoint client tests passed');
})().catch(e=>{console.error(e);process.exit(1)});
