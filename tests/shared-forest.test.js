const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
(async()=>{
 let now=10000,row={id:'wolf-0',hp:100,generation:1,revision:0},applied=[],kills=[],receipts=[],calls=[],seq=0;
 const window={rebornCharacterId:'hero',rebornWorldLocal:{zone:'forest'},rebornForestRewards:{deviceId:()=> 'device',newId:()=>String(++seq),receive:(id,r)=>receipts.push(r)},rebornApplySharedMob:r=>applied.push({...r}),rebornSharedMobKilled:(e,r)=>kills.push({e,r}),addEventListener(){}};
 const document={body:{classList:{contains:()=>true}},addEventListener(){}};
 const fetch=async(url,opts)=>{const b=JSON.parse(opts.body);calls.push(b);if(b.p_action==='snapshot')return{ok:true,json:async()=>({ok:true,mobs:[row]})};
 if(b.p_generation!==row.generation)return{ok:true,json:async()=>({ok:true,accepted:false,mob:row})};
 row={...row,hp:Math.max(0,row.hp-b.p_damage),revision:row.revision+1};return{ok:true,json:async()=>({ok:true,accepted:true,killed:row.hp===0,mob:row,reward:row.hp===0?{ok:true,gained:30,receipt:{item:'leather',quantity:10}}:null})}};
 vm.runInNewContext(fs.readFileSync(process.argv[2]||'shared-forest.js','utf8'),{window,document,localStorage:{getItem:()=>JSON.stringify({token:'test'})},fetch,AbortSignal,performance:{now:()=>now},Date:{now:()=>now},console,setInterval(){},setTimeout:fn=>fn()});
 const api=window.rebornSharedCombat,e={id:'wolf-0',kind:'wolf',hp:100,x:1,y:2};
 assert.equal(api.managed(e),true);assert.equal(api.canHit(e),false);
 await api.refresh();assert.equal(api.canHit(e),true);
 assert.equal(api.hit(e,40),true);assert.equal(e.hp,60);await new Promise(r=>setImmediate(r));assert.equal(applied.at(-1).hp,60);assert.equal(kills.length,0);
 assert.equal(api.hit(e,60),true);await new Promise(r=>setImmediate(r));assert.equal(kills.length,1);assert.equal(receipts.length,1);assert.equal(api.canHit(e),false);
 row={...row,hp:100,generation:2,revision:3};now+=1200;await api.refresh();assert.equal(api.canHit(e),true);assert.equal(applied.at(-1).generation,2);
 assert.equal(api.managed({id:'wolf-0',kind:'wolf',ash:true}),false);
 assert.equal(api.managed({id:'boar-0',kind:'boar'}),true);assert.equal(api.managed({id:'sentinel-13',kind:'sentinel'}),true);assert.equal(api.managed({id:'sentinel-14',kind:'sentinel'}),false);window.rebornWorldLocal.zone='sanctuary';now+=1200;row={id:'sentinel-13',kind:'sentinel',maxHp:1350,hp:1350,generation:1,revision:0};await api.refresh();assert.equal(api.canHit({id:'sentinel-13',kind:'sentinel'}),true);window.rebornLiveUpdates={get:()=>({mobs:{sentinel:{hp:1500}}})};assert.equal(api.managed({id:'sentinel-13',kind:'sentinel'}),false);
 console.log('shared forest snapshots, prediction, reward, sanctuary and live override passed');
})().catch(e=>{console.error(e);process.exit(1)});