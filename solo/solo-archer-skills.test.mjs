import assert from 'node:assert/strict';
import {ARCHER_PASSIVES,buyArcherPassive,archerAttackMultiplier} from './solo-archer-skills.js';
import {performAttack} from './solo-combat.js';
for(const [name,def] of Object.entries(ARCHER_PASSIVES)){
 const state={level:def.level-1,gold:def.price};
 assert.equal(buyArcherPassive(state,name).reason,'level');
 state.level=def.level;
 assert.equal(buyArcherPassive(state,name).ok,true);
 assert.equal(state.gold,0);
 assert.equal(buyArcherPassive(state,name).reason,'already-learned');
}
assert.equal(archerAttackMultiplier({},true),1);
assert.equal(archerAttackMultiplier({archerBowMasteryLearned:true}),1.1);
assert.ok(archerAttackMultiplier({archerBowMasteryLearned:true,archerWindLordLearned:true},true)>1.26);
function damage(hero,skillIndex){
 const mobs=[{x:40,y:0,hp:1000}];
 const result=performAttack({heroClass:'archer',skillIndex,mobs,hero:{x:0,y:0,...hero},now:1000,cooldowns:{}});
 assert.equal(result.ok,true);
 return result.hits[0].damage;
}
assert.ok(damage({archerBowMasteryLearned:true},0)>damage({},0));
assert.ok(damage({archerWindLordLearned:true},1)>damage({},1));
assert.equal(damage({archerWindLordLearned:true},0),damage({},0));
console.log('Solo archer passive regression tests passed');
