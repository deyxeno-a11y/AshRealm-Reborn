const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
(async()=>{
 let playing=true,requests=[],id='hero';const w={get rebornCharacterId(){return id},rebornForestRewards:{deviceId:()=> 'device'}};const document={body:{classList:{contains:()=>playing}}};
 const fetch=async(url,opts)=>{const b=JSON.parse(opts.body);assert.ok(url.endsWith('/reborn_farm_trial_world'));requests.push(b);return {ok:true,json:async()=>({ok:true,testOnly:true,trial:{status:b.p_action==='stop'?'stopped':'running'}})}};
 vm.runInNewContext(fs.readFileSync(process.argv[2]||'server-farm-trial.js','utf8'),{window:w,document,location:{search:''},localStorage:{getItem:()=>JSON.stringify({token:'test'})},fetch,AbortSignal,URLSearchParams});
 assert.equal((await w.rebornFarmTrial.start('boar',40)).status,'running');assert.equal(requests[0].p_action,'start');assert.equal(requests[0].p_character_id,'hero');assert.equal(requests[0].p_kind,'boar');assert.equal(requests[0].p_radius,40);
 assert.equal((await w.rebornFarmTrial.stop()).status,'stopped');assert.equal((await w.rebornFarmTrial.status()).status,'running');
 playing=false;await assert.rejects(w.rebornFarmTrial.start());assert.equal(requests.length,3);
 console.log('farm trial authenticated start/status/stop: PASS');
})().catch(e=>{console.error(e);process.exitCode=1});