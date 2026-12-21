const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const src=fs.readFileSync(path.join(__dirname,'../loadout-mirror.js'),'utf8');let tick,playing=true,snap={version:1,inventory:[{id:'leather',quantity:10}]},rev=0,stored,failOnce=false,requests=[];
 const window={rebornCharacterId:'character',rebornForestRewards:{deviceId:()=> 'device'},rebornCaptureLoadout:()=>JSON.parse(JSON.stringify(snap)),addEventListener(){}};
 const document={body:{classList:{contains:()=>playing}},addEventListener(){}};
 const fetch=async(url,opts)=>{const b=JSON.parse(opts.body);requests.push(b);let d={ok:true,revision:rev,matches:true};if(b.p_revision!==undefined){if(b.p_revision===rev){stored=b.p_snapshot;d.revision=++rev}else if(b.p_revision===rev-1&&JSON.stringify(stored)===JSON.stringify(b.p_snapshot))d.revision=rev;else d={error:'revision_conflict'};if(failOnce){failOnce=false;throw Error('network')}}return {ok:true,json:async()=>d}};
 vm.runInNewContext(src,{window,document,localStorage:{getItem:()=>JSON.stringify({token:'fake'})},setInterval:f=>{tick=f},fetch,AbortSignal});
 await tick();assert.equal(window.rebornLoadoutMirrorStatus,'matched');assert.equal(rev,1);await tick();assert.equal(requests.length,2);
 snap.inventory[0].quantity=20;failOnce=true;await tick();assert.equal(rev,2);
 snap.inventory[0].quantity=30;await tick();assert.equal(rev,2);assert.equal(stored.inventory[0].quantity,20);
 await tick();assert.equal(rev,3);assert.equal(stored.inventory[0].quantity,30);
 rev++;snap.inventory[0].quantity=40;await tick();assert.equal(window.rebornLoadoutMirrorStatus,'revision_conflict');const n=requests.length;await tick();assert.equal(requests.length,n);
 playing=false;await tick();assert.equal(window.rebornLoadoutMirrorStatus,'idle');
 console.log('loadout mirror: PASS');
})().catch(e=>{console.error(e);process.exitCode=1});