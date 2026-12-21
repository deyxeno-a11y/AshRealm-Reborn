// Run from repository root: node solo/solo-inventory.test.mjs
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ITEMS,normalizeInventory,addItem,rewardForMob,grantLoot} from './solo-inventory.js';
import {FOREST,forestDefinition,forestLoot,isPortedForest,soloBanditSpawns} from './solo-forest.js';
const bag=normalizeInventory({leather:5,unknown:99,steel:-2});
assert.deepEqual(bag,{leather:5});
assert.equal(addItem(bag,'leather',10),15);
assert.deepEqual(rewardForMob('wolf',()=>.0599),{id:'leather',count:10});
assert.deepEqual(rewardForMob('boar',()=>.0799),{id:'leather',count:10});
assert.equal(rewardForMob('other'),null);
assert.deepEqual(grantLoot(bag,'wolf',()=>0),{id:'leather',count:10});
assert.equal(bag.leather,25);
assert.throws(()=>addItem(bag,'invalid',1),/Invalid/);
assert.throws(()=>addItem(bag,'leather',-1),/Invalid/);
assert.equal(ITEMS.leather.name,'Кожа');
assert.equal(grantLoot(bag,'wolf',()=>.06),null);
assert.equal(grantLoot(bag,'boar',()=>.08),null);
assert.equal(bag.leather,25);
assert.deepEqual(
 ['wolf','boar'].map(kind=>{const {level,hp,respawnSeconds}=forestDefinition(kind);return [level,hp,respawnSeconds];}),
 [[1,100,15],[4,160,15]]);
const rewardSQL=await readFile(new URL('../supabase/migrations/reborn_forest_reward_receipts.sql',import.meta.url),'utf8');
const rows=[...rewardSQL.matchAll(/\('([a-z]+)',(\d+),(\d+),'([a-z]+)',([\d.]+)\)/g)];
assert.equal(rows.length,16);
assert.equal(FOREST.length,rows.length);
for(const [,kind,level,count,drop,chance] of rows){
 const actual=forestDefinition(kind);
 assert.deepEqual([actual.level,actual.count,actual.drop,actual.chance],[+level,+count,drop,+chance]);
 assert.deepEqual(forestLoot(kind,()=>+chance-.0001),{id:drop,count:10});
 assert.equal(forestLoot(kind,()=>+chance),null);
}
assert.equal(isPortedForest('leprechaun'),true);
assert.equal(isPortedForest('bear'),true);
assert.equal(forestDefinition('bear').hp,500);
assert.equal(forestDefinition('leprechaun').hp,580);
assert.deepEqual(grantLoot({},'bear',()=>.1199),{id:'leather',count:10});
assert.deepEqual(grantLoot({},'leprechaun',()=>.1199),{id:'cloth',count:10});
assert.equal(grantLoot({},'bear',()=>.12),null);
assert.equal(grantLoot({},'leprechaun',()=>.12),null);
assert.equal(isPortedForest('bandit'),true);
assert.equal(isPortedForest('spirit'),true);
assert.equal(isPortedForest('golem'),true);
assert.equal(isPortedForest('spider'),true);
assert.equal(forestDefinition('spider').hp,420);
assert.equal(forestDefinition('spider').damage,13);
assert.deepEqual(grantLoot({},'spider',()=>.0999),{id:'leather',count:10});
assert.equal(grantLoot({},'spider',()=>.10),null);

assert.equal(forestDefinition('golem').hp,350);
assert.deepEqual(grantLoot({},'golem',()=>.0599),{id:'steel',count:10});
assert.equal(grantLoot({},'golem',()=>.06),null);

assert.deepEqual(grantLoot({},'spirit',()=>.0599),{id:'wood',count:10});
assert.equal(grantLoot({},'spirit',()=>.06),null);

assert.equal(forestDefinition('bandit').hp,220);
assert.equal(forestDefinition('bandit').damage,7);
assert.deepEqual(grantLoot({},'bandit',()=>.0599),{id:'cloth',count:10});
assert.equal(grantLoot({},'bandit',()=>.06),null);
const bandits=soloBanditSpawns();
assert.equal(new Set(bandits.map(b=>b.x+':'+b.y)).size,4);
assert.ok(bandits.every(({x,y,type})=>type==='bandit'&&x>=35&&x<=925&&y>=35&&y<=645));

assert.equal(isPortedForest('thorn'),true);
assert.equal(isPortedForest('bog'),true);
assert.equal(forestDefinition('thorn').hp,650);
assert.equal(forestDefinition('bog').hp,730);
assert.deepEqual(grantLoot({},'thorn',()=>.1199),{id:'wood',count:10});
assert.deepEqual(grantLoot({},'bog',()=>.1299),{id:'leather',count:10});
assert.equal(grantLoot({},'thorn',()=>.12),null);
assert.equal(grantLoot({},'bog',()=>.13),null);
for(const def of FOREST)assert.equal(isPortedForest(def.kind),true);
for(const [kind,item,chance,ranged] of [
 ['crypt','steel',.12,false],['cinder','cloth',.14,true],['crystal','steel',.13,false],
 ['wraith','cloth',.15,true],['knight','steel',.15,false],['sentinel','wood',.16,false]
]){
 const def=forestDefinition(kind);
 assert.equal(def.ranged,ranged);
 assert.deepEqual(grantLoot({},kind,()=>chance-.0001),{id:item,count:10});
 assert.equal(grantLoot({},kind,()=>chance),null);
}
console.log('Solo inventory tests passed');

const {recoveryValues,recoveryResult}=await import('./solo-recovery.js');
assert.deepEqual(recoveryValues(4),{hp:65,mp:39});
const recover={level:1,hp:100,maxHp:100,mp:30,maxMp:115,stock:2,readyAt:0};
assert.deepEqual(recoveryResult(recover,50),{stock:1,hp:100,mp:60,healed:0,restored:30,readyAt:1050});
assert.equal(recoveryResult({...recover,mp:115},50),null);
assert.equal(recoveryResult({...recover,readyAt:100},50),null);
assert.equal(recoveryResult({...recover,hp:0},50),null);
assert.deepEqual(recoveryResult({...recover,hp:95,mp:110},50),{stock:1,hp:100,mp:115,healed:5,restored:5,readyAt:1050});

const {recoveryAutoSettings,shouldAutoRecover}=await import('./solo-recovery.js');
const resources={hp:60,maxHp:100,mp:30,maxMp:100,stock:2};
const config=recoveryAutoSettings({enabled:true});
assert.deepEqual(config,{enabled:true,hp:60,mp:30});
assert.equal(shouldAutoRecover(resources,config),false);
assert.equal(shouldAutoRecover({...resources,mp:29},config),true);
assert.equal(shouldAutoRecover({...resources,hp:59,mp:undefined,maxMp:undefined},config),true);
assert.equal(shouldAutoRecover({...resources,hp:0},config),false);
assert.equal(shouldAutoRecover({...resources,hp:59},recoveryAutoSettings({enabled:false})),false);
