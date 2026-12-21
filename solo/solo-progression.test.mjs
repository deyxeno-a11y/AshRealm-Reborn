// node solo/solo-progression.test.mjs (Node 18+)
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
async function load(name){
 const src=await readFile(new URL(name,import.meta.url),'utf8');
 return import('data:text/javascript,'+encodeURIComponent(src));
}
const {grantLoot}=await load('./solo-inventory.js');
const {craft,equip,unequip,equipmentPower,equipmentStats,RECIPES}=await load('./solo-crafting.js');
const {performAttack,receiveDamage,SKILLS,skillRank,skillUpgradeCost,upgradeSkill}=await load('./solo-combat.js');
for(const [type,id] of [['wolf','leather'],['boar','leather'],['woodling','wood'],['scrapper','steel'],['weaver','cloth']]){
 const bag={};assert.equal(grantLoot(bag,type).id,id);assert.equal(bag[id],10);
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
const {CRYPT_CHAPTER,questProgress}=await load('./solo-quests.js');
assert.equal(CRYPT_CHAPTER[0].npc,'Страж Рован');
assert.equal(CRYPT_CHAPTER[1].npc,'Элира');
assert.equal(questProgress({},CRYPT_CHAPTER[0]),0);
assert.equal(questProgress({cryptReadyAt:0},CRYPT_CHAPTER[0]),0);
assert.equal(questProgress(restored,CRYPT_CHAPTER[0]),1);
assert.equal(questProgress({inventory:{wood:20}},{item:'wood'}),20);
assert.equal(questProgress({questKills:4},{mob:'wolf'}),4);
assert.equal(questProgress({},CRYPT_CHAPTER[1]),0);
console.log('Solo progression tests passed');
