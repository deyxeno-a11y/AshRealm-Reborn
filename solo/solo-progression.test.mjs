// node solo/solo-progression.test.mjs (Node 18+)
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
async function load(name){
 const src=await readFile(new URL(name,import.meta.url),'utf8');
 return import('data:text/javascript,'+encodeURIComponent(src));
}
const {grantLoot}=await import('./solo-inventory.js');
const {craft,equip,unequip,equipmentPower,equipmentStats,RECIPES}=await import('./solo-crafting.js');
const {performAttack,receiveDamage,nearestMob,SKILLS,skillRank,skillUpgradeCost,upgradeSkill}=await import('./solo-combat.js');
for(const [type,id] of [['wolf','leather'],['boar','leather'],['woodling','wood'],['scrapper','steel'],['weaver','cloth']]){
 const bag={};assert.equal(grantLoot(bag,type,()=>0).id,id);assert.equal(bag[id],10);
}
// Target selection must override nearest-enemy ordering without bypassing range checks.
{
 const near={x:10,y:0,hp:100},selected={x:90,y:0,hp:100};
 const hit=performAttack({heroClass:'mage',skillIndex:0,mobs:[near,selected],preferredTarget:selected,hero:{x:0,y:0},now:10000,cooldowns:{}});
 assert.equal(hit.target,selected);
 assert.equal(near.hp,100);
 const far={x:999,y:0,hp:100};
 const fallback=performAttack({heroClass:'mage',skillIndex:0,mobs:[near,far],preferredTarget:far,hero:{x:0,y:0},now:10000,cooldowns:{}});
 assert.equal(fallback.target,near);
}
// Radius is inclusive; out-of-range and defeated mobs are not auto-targets.
{
 const close={x:200,y:0,hp:10},outside={x:201,y:0,hp:10},dead={x:1,y:0,hp:0};
 assert.equal(nearestMob([outside,dead,close],0,0,200),close);
 assert.equal(nearestMob([outside,dead],0,0,200),null);
 assert.equal(nearestMob([outside,dead],0,0,Infinity),outside);
 assert.equal(nearestMob([],0,0,Infinity),null);
}
// A defeated target cannot absorb further attacks: auto-combat must select
// another living mob, and return out-of-range when no living target remains.
for(const heroClass of Object.keys(SKILLS)){
 const hero={x:0,y:0,hp:100};
 const defeated={x:15,y:0,hp:1,max:1};
 const next={x:25,y:0,hp:100,max:100};
 const cooldowns={};
 const first=performAttack({heroClass,mobs:[defeated,next],preferredTarget:defeated,hero,now:10000,cooldowns});
 assert.equal(first.ok,true);
 assert.deepEqual(first.killed,[defeated]);
 const second=performAttack({heroClass,mobs:[defeated,next],preferredTarget:defeated,hero,now:12000,cooldowns});
 assert.equal(second.ok,true,heroClass+' switches after kill');
 assert.equal(second.target,next);
 assert.equal(performAttack({heroClass,mobs:[defeated],preferredTarget:defeated,hero,now:14000,cooldowns:{}}).reason,'out-of-range');
}
// Auto-combat fallback: when a skill is cooling down, basic attacks must
// remain usable independently and respect the class's attack range.
for(const heroClass of Object.keys(SKILLS)){
 const hero={x:0,y:0,hp:100};
 const target={x:Math.min(80,SKILLS[heroClass][0].range),y:0,hp:200,max:200};
 const cooldowns={};
 const skill=performAttack({heroClass,skillIndex:0,mobs:[target],preferredTarget:target,hero,now:10000,cooldowns});
 assert.equal(skill.ok,true,heroClass+' first skill');
 const blocked=performAttack({heroClass,skillIndex:0,mobs:[target],preferredTarget:target,hero,now:10001,cooldowns});
 assert.equal(blocked.reason,'cooldown',heroClass+' skill cooldown');
 const basic=performAttack({heroClass,mobs:[target],preferredTarget:target,hero,now:10001,cooldowns});
 assert.equal(basic.ok,true,heroClass+' basic attack during skill cooldown');
 assert.equal(basic.target,target);
 assert.equal(performAttack({heroClass,mobs:[target],preferredTarget:target,hero,now:10002,cooldowns}).reason,'cooldown');
 const distant={x:999,y:0,hp:100};
 assert.equal(performAttack({heroClass,mobs:[distant],hero,now:20000,cooldowns:{}}).reason,'out-of-range');
}
for(const [heroClass,weapon] of [['mage','travelerStaff'],['warrior','travelerSword'],['archer','travelerBow'],['necromancer','travelerScepter']]){
 const state={inventory:{leather:100,wood:100,steel:100,cloth:100},items:{},equipment:{}};
 assert.equal(craft(state,weapon).ok,true);
 assert.equal(equip(state,weapon,heroClass).ok,true);
 assert.equal(equipmentPower(state),RECIPES[weapon].power);
 assert.equal(equip(state,weapon,heroClass==='mage'?'warrior':'mage').ok,false);
 assert.equal(craft(state,'travelerVest').ok,true);
 assert.equal(equip(state,'travelerVest',heroClass).ok,true);
 assert.equal(equipmentPower(state),8);
 assert.deepEqual(equipmentStats(state,heroClass),{attack:5,defense:2});
 assert.deepEqual(equipmentStats(state,'wrong-class'),{attack:0,defense:2});
 const persisted=JSON.parse(JSON.stringify(state));
 const geared=equipmentStats(persisted,heroClass);
 const bare=performAttack({heroClass,skillIndex:0,mobs:[{x:0,y:0,hp:100}],hero:{x:0,y:0},now:0,cooldowns:{}});
 const withGear=performAttack({heroClass,skillIndex:0,mobs:[{x:0,y:0,hp:100}],hero:{x:0,y:0},now:0,cooldowns:{},attackBonus:geared.attack});
 assert.equal(withGear.hits[0].damage,bare.hits[0].damage+5);
 assert.equal(receiveDamage(5,geared.defense),3);
 assert.equal(receiveDamage(5,99),1);
 assert.equal(unequip(persisted,'weapon').ok,true);
 assert.deepEqual(equipmentStats(persisted,heroClass),{attack:0,defense:2});
 assert.equal(persisted.items[weapon],1);
 assert.equal(equip(persisted,weapon,heroClass).ok,true);
 persisted.equipment.boots='travelerVest';
 delete persisted.items[weapon];
 assert.deepEqual(equipmentStats(persisted,heroClass),{attack:0,defense:2});

 const mob={type:'wolf',x:0,y:0,hp:18,max:18};
 const cooldowns={};
 const hit=performAttack({heroClass,skillIndex:0,mobs:[mob],hero:{x:0,y:0,hp:50},now:10000,cooldowns});
 assert.equal(hit.ok,true);assert.equal(hit.killed.length,1);
 assert.equal(performAttack({heroClass,skillIndex:0,mobs:[{x:0,y:0,hp:50}],hero:{x:0,y:0},now:10001,cooldowns}).reason,'cooldown');
}
for(const [heroClass,skills] of Object.entries(SKILLS)){
 for(const [skillIndex,def] of skills.entries()){
  const hero={x:0,y:0,hp:50,gold:10000}, startGold=hero.gold;
  const target=()=>({x:10,y:0,hp:1000});
  const base=performAttack({heroClass,skillIndex,mobs:[target()],hero,now:0,cooldowns:{}});
  assert.equal(base.hits[0].damage,def.damage);
  assert.equal(skillRank(hero,def.id),1);
  assert.equal(upgradeSkill(hero,heroClass,'not-a-skill').ok,false);
  assert.equal(hero.gold,startGold);
  const poor={gold:0};
  assert.equal(upgradeSkill(poor,heroClass,def.id).reason,'gold');
  assert.deepEqual(poor,{gold:0});
  let spend=0;
  for(let rank=1;rank<10;rank++){
   spend+=skillUpgradeCost(rank);
   assert.equal(upgradeSkill(hero,heroClass,def.id).rank,rank+1);
  }
  assert.equal(hero.gold,startGold-spend);
  assert.equal(upgradeSkill(hero,heroClass,def.id).reason,'max-rank');
  assert.equal(hero.gold,startGold-spend);
  hero.hp=50;
  const reloaded=JSON.parse(JSON.stringify(hero)), mob=target(), mob2=target();
  const trained=performAttack({heroClass,skillIndex,mobs:[mob,mob2],hero:reloaded,now:0,cooldowns:{}});
  assert.equal(trained.hits[0].damage,Math.round(def.damage*1.63));
  assert.equal(trained.hits.length,def.area?2:1);
  assert.equal(trained.cooldown,base.cooldown);
  if(def.heal)assert.equal(reloaded.hp,50+Math.round(def.heal*1.63));
  assert.equal(performAttack({heroClass,mobs:[target()],hero:reloaded,now:0,cooldowns:{}}).hits[0].damage,
   performAttack({heroClass,mobs:[target()],hero:{x:0,y:0},now:0,cooldowns:{}}).hits[0].damage);
 }
}
const {CRYPT,cryptAccess,beginCrypt,cryptWave,creditCryptDefeats}=await load('./solo-dungeon.js');
const now=123456, hero={level:9,gold:15,xp:5};
assert.equal(beginCrypt(hero,now),null);
hero.level=10;
const aborted=beginCrypt(hero,now);
assert.equal(creditCryptDefeats(hero,aborted,[{...cryptWave(aborted)[0],hp:0}],now),'none');
assert.equal(hero.gold,15);
assert.equal(cryptAccess(hero,now).ok,true);
const run=beginCrypt(hero,now);
assert.equal(creditCryptDefeats(hero,run,[{id:'ash-guard',hp:0}],now),'none');
const [watcher,ally]=cryptWave(run);
assert.equal(creditCryptDefeats(hero,run,[{...watcher,hp:0},{...watcher,hp:0}],now),'none');
assert.equal(creditCryptDefeats(hero,run,[{...ally,hp:0}],now),'wave');
assert.equal(hero.gold,15);
const [boss]=cryptWave(run);
assert.equal(boss.boss,true);
assert.equal(creditCryptDefeats(hero,run,[boss],now),'none');
assert.equal(creditCryptDefeats(hero,run,[{...boss,hp:0}],now),'complete');
assert.equal(creditCryptDefeats(hero,run,[{...boss,hp:0}],now),'none');
assert.equal(hero.gold,15+CRYPT.gold);
assert.equal(hero.xp,5+CRYPT.xp);
const restored=JSON.parse(JSON.stringify(hero));
assert.deepEqual(cryptAccess(restored,now),{ok:false,reason:'cooldown',remaining:20*60*1000});
assert.equal(beginCrypt(restored,now+CRYPT.cooldown-1),null);
assert.notEqual(beginCrypt(restored,now+CRYPT.cooldown),null);
const {NEWCOMER_REWARDS,newcomerDay,newcomerStatus,claimNewcomer}=await load('./solo-newcomer.js');
assert.equal(NEWCOMER_REWARDS.length,30);
assert.deepEqual(NEWCOMER_REWARDS[0],{day:1,gold:100,xp:80});
assert.deepEqual(NEWCOMER_REWARDS[6],{day:7,gold:550,xp:290});
assert.deepEqual(NEWCOMER_REWARDS[29],{day:30,gold:2025,xp:2595});
for(const [before,after,previous,current] of [
 ['2026-12-21T02:59:59Z','2026-12-21T03:00:00Z','2026-12-20','2026-12-21'],
 ['2026-07-21T01:59:59Z','2026-07-21T02:00:00Z','2026-07-20','2026-07-21']
]){
 assert.equal(newcomerDay(Date.parse(before)),previous);
 assert.equal(newcomerDay(Date.parse(after)),current);
}
let newcomer={gold:35,xp:25};
const firstDay=Date.parse('2026-12-21T12:00:00Z');
assert.equal(claimNewcomer(newcomer,firstDay).day,1);
assert.equal(claimNewcomer(newcomer,firstDay),null);
assert.deepEqual([newcomer.gold,newcomer.xp],[135,105]);
newcomer=JSON.parse(JSON.stringify(newcomer));
assert.equal(newcomerStatus(newcomer,firstDay).ready,false);
assert.equal(newcomerStatus({gold:0,xp:0},firstDay).ready,true);
for(let day=2;day<=30;day++){
 const current=firstDay+(day+3)*86400000; // Missed dates do not skip a reward.
 assert.equal(claimNewcomer(newcomer,current).day,day);
 assert.equal(claimNewcomer(newcomer,current),null);
}
assert.equal(claimNewcomer(newcomer,firstDay+99*86400000),null);
assert.equal(newcomer.gold,35+NEWCOMER_REWARDS.reduce((a,r)=>a+r.gold,0));
assert.equal(newcomer.xp,25+NEWCOMER_REWARDS.reduce((a,r)=>a+r.xp,0));
const {ACHIEVEMENTS,achievementProgress,syncAchievements,selectedTitle,setTitle}=await load('./solo-achievements.js');
const originalAch=await readFile(new URL('../achievements.js',import.meta.url),'utf8');
const sourceAch=await readFile(new URL('./solo-achievements.js',import.meta.url),'utf8');
const originalList=originalAch.split('const defs=')[1].split(';window.rebornTitleDefinitions')[0];
assert.ok(sourceAch.includes('Object.freeze('+originalList+'.map(Object.freeze))'));
assert.equal(ACHIEVEMENTS.length,36);
const byId=Object.fromEntries(ACHIEVEMENTS.map(item=>[item.id,item]));
const ledger={wolf:100,boar:2,'forest:wolf':10,'rift:shade':8};
assert.equal(achievementProgress(byId.first,ledger),120);
assert.equal(achievementProgress(byId.wolf100,ledger),110);
assert.equal(achievementProgress(byId.forest100,ledger),112);
assert.equal(achievementProgress(byId.rift10,ledger),8);
assert.equal(achievementProgress(byId.species3extra,ledger),3);
const hunter={bestiary:{wolf:100,boar:2}};
assert.equal(syncAchievements(hunter,111),true);
assert.equal(hunter.achievements.first,111);
assert.equal(hunter.achievements.wolf100,111);
assert.equal(syncAchievements(hunter,222),false);
assert.equal(setTitle(hunter,'rift10'),false);
assert.equal(setTitle(hunter,'first'),true);
assert.equal(selectedTitle(JSON.parse(JSON.stringify(hunter))),'Новобранец');
assert.equal(setTitle(hunter,''),true);
assert.equal(selectedTitle(hunter),'');
const respawnMob={x:0,y:0,hp:1,max:100,respawnMs:15000};
performAttack({heroClass:'mage',mobs:[respawnMob],hero:{x:0,y:0},now:1000,cooldowns:{}});
assert.equal(respawnMob.respawn,16000);
const {stepSpiritRoots}=await load('./solo-spirit.js');
const tree={x:0,y:0,hp:280};
assert.equal(stepSpiritRoots(tree,{x:180,y:0},1000,true),null);
assert.deepEqual(stepSpiritRoots(tree,{x:50,y:0},1000,true),{casting:true});
assert.deepEqual(stepSpiritRoots(tree,{x:50,y:0},1649,true),{casting:true});
assert.deepEqual(stepSpiritRoots(tree,{x:91,y:0},1650,true),{damage:14,rootUntil:2550});
assert.equal(stepSpiritRoots(tree,{x:50,y:0},8999,true),null);
assert.deepEqual(stepSpiritRoots(tree,{x:50,y:0},9000,true),{casting:true});
assert.deepEqual(stepSpiritRoots(tree,{x:92,y:0},9650,true),{miss:true});
assert.deepEqual(stepSpiritRoots(tree,{x:50,y:0},17000,true),{casting:true});
assert.equal(stepSpiritRoots(tree,{x:50,y:0},17100,false),null);
assert.equal(tree.rootCast,null);
const {stepGolemSlam}=await load('./solo-golem.js');
const stone={x:0,y:0,hp:350};
assert.equal(stepGolemSlam(stone,{x:100,y:0},1000,true),null);
assert.deepEqual(stepGolemSlam(stone,{x:60,y:0},1000,true),{casting:true});
assert.deepEqual(stepGolemSlam(stone,{x:60,y:0},1799,true),{casting:true});
assert.deepEqual(stepGolemSlam(stone,{x:99,y:0},1800,true,()=>0),{damage:18,stunUntil:2800});
assert.equal(stepGolemSlam(stone,{x:60,y:0},9999,true),null);
assert.deepEqual(stepGolemSlam(stone,{x:60,y:0},10000,true),{casting:true});
assert.deepEqual(stepGolemSlam(stone,{x:100,y:0},10800,true),{miss:true});
assert.deepEqual(stepGolemSlam(stone,{x:60,y:0},19000,true),{casting:true});
assert.deepEqual(stepGolemSlam(stone,{x:60,y:0,stunResist:50},19800,true,()=>.49),{damage:18,stunUntil:0});
assert.deepEqual(stepGolemSlam(stone,{x:60,y:0},28000,true),{casting:true});
assert.equal(stepGolemSlam(stone,{x:60,y:0},28100,false),null);
const {stepLeprechaunShot}=await load('./solo-bear-leprechaun.js');
const caster={x:0,y:0,hp:580,damage:17};
assert.equal(stepLeprechaunShot(caster,{x:212,y:0},1000,true),0);
assert.equal(caster.biteAt,1000);
assert.equal(stepLeprechaunShot(caster,{x:250,y:0},1407,true),0);
assert.equal(stepLeprechaunShot(caster,{x:250,y:0},1408,true),17);
assert.equal(stepLeprechaunShot(caster,{x:10,y:0},1409,true),0);
assert.equal(stepLeprechaunShot(caster,{x:212,y:0},2800,true),0);
assert.equal(stepLeprechaunShot(caster,{x:251,y:0},3208,true),0);
assert.equal(stepLeprechaunShot(caster,{x:50,y:0},4600,false),0);
assert.equal(caster.shot,null);
const woodlandBear={type:'bear',x:0,y:0,hp:500};
assert.deepEqual(stepGolemSlam(woodlandBear,{x:60,y:0},1000,true),{casting:true});
assert.deepEqual(stepGolemSlam(woodlandBear,{x:60,y:0},1800,true,()=>0),{damage:25,stunUntil:3300});
const {stepLateMelee}=await import('./solo-late-forest.js');
for(const damage of [18,19]){
 const enemy={x:0,y:0,hp:650,damage};
 assert.equal(stepLateMelee(enemy,{x:51,y:0},1000,true),0);
 assert.equal(enemy.biteAt,undefined);
 assert.equal(stepLateMelee(enemy,{x:50,y:0},1000,true),0);
 assert.equal(enemy.biteAt,1000);
 assert.equal(stepLateMelee(enemy,{x:75,y:0},1407,true),0);
 assert.equal(stepLateMelee(enemy,{x:75,y:0},1408,true),damage);
 assert.equal(stepLateMelee(enemy,{x:50,y:0},1409,true),0);
 assert.equal(stepLateMelee(enemy,{x:50,y:0},2800,true),0);
 assert.equal(stepLateMelee(enemy,{x:76,y:0},3208,true),0);
}
console.log('Solo progression tests passed');

// Original timing, one-player waves, cat and boss material receipts.
{
const {RIFT_WAVES,RIFT_MS,stepRift,riftHit,riftReward,riftId}=await import('./solo-rift.js');
const riftState={riftNextAt:1000,inventory:{leather:1}};
const riftSpots=[{x:900,y:800}];
const tick=(now,extra={})=>stepRift(riftState,{now,spots:riftSpots,roll:()=>0,...extra});
assert.deepEqual(tick(999),{});
assert.match(tick(1000).notice,/появился Пепельный разлом/);
let run=riftState.riftRun;
assert.equal(run.end-run.start,RIFT_MS.end);
assert.equal(run.bossAt-run.start,RIFT_MS.boss);
assert.deepEqual(run.mobs.map(m=>[m.type,m.hp]),Array(4).fill(['wolf',160]));
assert.equal(riftHit(run,run.mobs[0],()=>.011),false);
assert.equal(riftHit(run,run.mobs[0],()=>.009),true);
assert.equal(riftHit(run,run.mobs[1],()=>0),false);
const cat=run.mobs.at(-1);
assert.equal(riftId(cat),'rift:cat:ashcat');
assert.equal(riftReward(riftState,cat),50);
assert.deepEqual(riftState.inventory,{leather:51,steel:50,cloth:50,wood:50});
run.mobs.filter(m=>m.role==='wave').forEach(m=>{m.hp=0;});
tick(2000);
assert.equal(run.next,4500);
assert.match(tick(4500).notice,/Волна 2\/5/);
assert.equal(run.mobs.filter(m=>m.type==='spirit').length,6);
assert.match(tick(run.bossAt).notice,/Морграт/);
const boss=run.mobs.find(m=>m.role==='boss');
assert.equal(boss.hp,1800);
assert.deepEqual(RIFT_WAVES.map(([,type])=>run.mobs.filter(m=>m.type===type&&m.role==='wave').length),[4,6,8,10,12]);
const at=run.bossAt+1;
boss.aggroUntil=20000;
const hero={x:boss.x,y:boss.y};
tick(at,{frameNow:10,hero});
assert.equal(boss.fire.mode,'fire');
assert.equal(tick(at+1200,{frameNow:1210,hero}).damage,24);
boss.hp=1200;
assert.match(tick(at+1300,{frameNow:1310,hero}).notice,/пробуждение/);
assert.equal(run.mobs.filter(m=>m.role==='add').length,3);
boss.hp=500;
assert.match(tick(at+1400,{frameNow:1410,hero}).notice,/Ярость/);
assert.equal(run.mobs.filter(m=>m.role==='add').length,5);
assert.equal(riftReward(riftState,boss),30);
boss.hp=0;
assert.match(tick(at+1500).notice,/уничтожено/);
assert.equal(riftState.riftRun,undefined);
assert.equal(riftState.riftNextAt,at+1500+7200000);
assert.match(tick(riftState.riftNextAt).notice,/разлом/);
run=riftState.riftRun;
assert.match(tick(run.end).notice,/исчезает/);
assert.equal(riftState.riftRun,undefined);
}
