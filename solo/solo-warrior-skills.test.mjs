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
