const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
(async()=>{
 const code=fs.readFileSync(process.argv[2]||'forest-catalog.js','utf8'),asset=fs.readFileSync(process.argv[3]||'index.html','utf8');
 const apply=asset.slice(asset.indexOf('// Catalog changes are applied in-place;'),asset.indexOf('window.rebornSharedMobKilled='));
 let now=1000,mode=0,calls=[],enemy={id:'wolf-0',kind:'wolf',hp:70,maxHp:100,x:5,y:5,homeX:5,homeY:5},enemies=[enemy],huntSpotDefs=[{kind:'wolf'}],forestSpots=[{x:5,y:5}],huntTerritories=[],huntNewDefs={},rebornLiveMobDefaults=new Map(),bestiaryDefs=[],selectedEnemy=enemy,farmTarget=enemy;
 const window={addEventListener(){},rebornSelectTarget(){},rebornSharedCombat:{refresh(){}}};
 const base={kind:'wolf',name:'Волк',label:'Волки',territory:'Лес',model:'wolf',index:0,level:1,hp:100,count:1,damage:5,ranged:false,magic:false,pdef:0,mdef:0,drop:'leather',chance:.06,x:5,y:5,respawn:15,enabled:true},extra={...base,kind:'testbeast',name:'Зверь',index:1,count:1,x:20,y:20};
 async function fetch(url,opts){calls.push(JSON.parse(opts.body));const defs=mode===2?[{...base,count:0},extra]:[base,extra];const spawns=[...(mode===2?[]:[{id:'wolf-0',kind:'wolf',x:5,y:5,hp:100,maxHp:100,generation:1,revision:0}]),{id:'testbeast-0',kind:'testbeast',x:20,y:20,hp:80,maxHp:100,generation:1,revision:0}];return{ok:true,json:async()=>mode===1?{ok:true,revision:1,unchanged:true}:{ok:true,revision:mode===2?2:1,defs,spawns}}}
 const ctx={window,document:{addEventListener(){}},fetch,AbortSignal,setInterval(){},Date:{now:()=>now},performance:{now:()=>now},enemies,huntSpotDefs,huntTerritories,forestSpots,huntNewDefs,rebornLiveMobDefaults,bestiaryDefs,selectedEnemy,farmTarget};
 vm.runInNewContext(apply+code,ctx);await new Promise(r=>setImmediate(r));
 assert.equal(window.rebornForestCatalog.ready(),true);assert.equal(enemies.length,2);assert.equal(enemy.hp,70);assert.equal(enemies[1].catalogModel,'wolf');assert.equal(enemies[1].hp,80);assert.equal(window.rebornForestCatalog.hasSpawn('testbeast-0','testbeast'),true);
 mode=1;now+=4000;await window.rebornForestCatalog.refresh();assert.equal(calls.at(-1).p_revision,1);assert.equal(enemies.length,2);
 mode=2;now+=4000;await window.rebornForestCatalog.refresh();assert.equal(enemies.length,1);assert.equal(enemies[0].id,'testbeast-0');assert.equal(window.rebornForestCatalog.hasSpawn('wolf-0','wolf'),false);assert.equal(huntSpotDefs[0].count,0);assert.equal(ctx.farmTarget,null);
 console.log('canonical catalog: dynamic spawn, unchanged revision, existing HP, retirement PASS');
})().catch(e=>{console.error(e);process.exitCode=1});