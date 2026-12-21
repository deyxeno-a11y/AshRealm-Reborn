import assert from 'node:assert/strict';
import {WARRIOR_PASSIVES,buyWarriorPassive,warriorAttackMultiplier} from './solo-warrior-skills.js';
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
console.log('Solo warrior passive regression tests passed');
