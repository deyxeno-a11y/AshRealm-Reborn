const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
(async()=>{
 let id='hero',playing=true,rev=0,mode='ok',calls=[],timers=[],busyResponse=false;
 const window={get rebornCharacterId(){return id},rebornForestRewards:{deviceId:()=> 'device'},rebornCaptureCombatRuntime:()=>({hp:70,mp:12,potionsUsed:1,buffs:{5:5000}}),addEventListener(){}};
 const document={body:{classList:{contains:()=>playing}},addEventListener(){}};
 const fetch=async(url,opt)=>{const b=JSON.parse(opt.body);calls.push(b);assert.ok(url.endsWith('reborn_combat_runtime'));assert.equal(b.p_writer_id,'writer');
 let d;if(b.p_expected_revision===undefined)d={ok:true,revision:rev,writerBusy:mode==='busy'};
 else if(mode==='conflict'){rev++;d={error:'revision_conflict',revision:rev};}
 else if(mode==='server')d={error:'server_owned'};
 else {assert.equal(b.p_expected_revision,rev);d={ok:true,revision:++rev,statsMatch:true}}
 return {ok:true,json:async()=>d}};
 vm.runInNewContext(fs.readFileSync(process.argv[2]||'combat-runtime.js','utf8'),{window,document,localStorage:{getItem:()=>JSON.stringify({token:'token'})},fetch,AbortSignal,crypto:{randomUUID:()=> 'writer'},setInterval:fn=>timers.push(fn)});
 await new Promise(r=>setImmediate(r));assert.equal(window.rebornCombatRuntimeStatus,'synced_matching_stats');assert.equal(calls[1].p_state.potionsUsed,1);
 mode='conflict';await timers[0]();assert.equal(window.rebornCombatRuntimeStatus,'revision_conflict');
 mode='busy';await timers[0]();assert.equal(window.rebornCombatRuntimeStatus,'writer_busy');assert.equal(calls.at(-1).p_expected_revision,undefined);
 mode='ok';await timers[0]();assert.equal(window.rebornCombatRuntimeStatus,'synced_matching_stats');assert.equal(calls.at(-1).p_expected_revision,rev-1);
 mode='server';await timers[0]();assert.equal(window.rebornCombatRuntimeStatus,'server_owned');let count=calls.length;await timers[0]();assert.equal(calls.length,count);
 playing=false;await timers[0]();assert.equal(window.rebornCombatRuntimeStatus,'idle');console.log('runtime writer lease, revision conflict, recovery and server-owner guard passed');
})().catch(e=>{console.error(e);process.exit(1)});