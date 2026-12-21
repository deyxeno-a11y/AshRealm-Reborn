import assert from 'node:assert/strict';
import {WARRIOR_PASSIVES,buyWarriorPassive,warriorAttackMultiplier,WARRIOR_ACTIVES,buyWarriorActive,castWarriorActive} from './solo-warrior-skills.js';
import {maxHealth} from './solo-crafting.js';
for(const [name,def] of Object.entries(WARRIOR_PASSIVES)){
 const hero={level:def.level-1,gold:def.price};
 if(def.level>1)assert.equal(buyWarriorPassive(hero,name).reason,'level');
 hero.level=def.level;
 assert.equal(buyWarriorPassive(hero,name).ok,true);
 assert.equal(hero.gold,0);
 assert.equal(hero[def.flag],true);
 assert.equal(buyWarriorPassive(hero,name).reason,'already-learned');
}
const hero={warriorFortitudeLearned:true,warriorSwordMasteryLearned:true,warriorTitanStrengthLearned:true,warriorSteelDominionLearned:true};
assert.equal(maxHealth(hero),110);
assert.ok(warriorAttackMultiplier(hero,true)>warriorAttackMultiplier(hero,false));
assert.equal(warriorAttackMultiplier({},true),1);
for(const [name,def] of Object.entries(WARRIOR_ACTIVES)){
 const hero={level:def.level,gold:def.price,x:0,y:0};
 assert.equal(buyWarriorActive(hero,name).ok,true);
 assert.equal(hero.gold,0);
 assert.equal(buyWarriorActive(hero,name).reason,'already-learned');
 const mob={x:50,y:0,hp:1000};
 const result=castWarriorActive(hero,def,[mob],20,10000);
 assert.equal(result.ok,true);
 assert.equal(result.hits.length,1);
 assert.equal(castWarriorActive(hero,def,[mob],20,10001).reason,'cooldown');
 assert.equal(structuredClone(hero)[def.flag+'CooldownUntil'],10000+def.cooldownMs);
 if(def.stunMs)assert.equal(mob.stunnedUntil,10000+def.stunMs);
 if(def.bleedMs)assert.equal(mob.bleedingUntil,10000+def.bleedMs);
}
console.log('Solo warrior passive regression tests passed');

for(const [name,def] of Object.entries(WARRIOR_ACTIVES)){
 const hero={level:def.level,gold:def.price,x:0,y:0};
 assert.equal(buyWarriorActive(hero,name).ok,true);
 const distant={x:def.range+1,y:0,hp:100};
 assert.equal(castWarriorActive(hero,def,[distant],20,20000).reason,'out-of-range',name);
 assert.equal(hero[def.flag+'CooldownUntil']||0,0,'miss must not start cooldown: '+name);
 const mobs=Array.from({length:5},(_,i)=>({x:10+i*5,y:0,hp:1,respawnMs:6000}));
 const hit=castWarriorActive(hero,def,mobs,20,20000);
 assert.equal(hit.ok,true,name);
 assert.equal(hit.hits.length,def.targets,name);
 assert.equal(hit.killed.length,def.targets,name);
 assert.equal(mobs.filter(m=>m.hp===0).length,def.targets,name);
 assert.ok(hit.killed.every(m=>m.respawn===26000),name);
 assert.equal(mobs.filter(m=>m.hp===1).length,5-def.targets,name);
}
console.log('Solo warrior target limits, range and kill rewards regression passed');

const necro={necromancerSpiritFortressLearned:true};
assert.equal(maxHealth(necro),110,'necromancer original spirit fortress grants 10% HP');
assert.equal(maxHealth({}),100,'base HP unchanged');
