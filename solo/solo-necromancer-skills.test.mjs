import assert from 'node:assert/strict';
import {NECRO_SKILLS,buyNecroSkill,castNecroSkill,tickNecroSummons} from './solo-necromancer-skills.js';
for(const [name,def] of Object.entries(NECRO_SKILLS)){
 const state={level:1,gold:def.price,mp:100,hp:50};
 assert.equal(buyNecroSkill(state,name).ok,true);
 assert.equal(state.gold,0);
 assert.equal(buyNecroSkill(state,name).reason,'already-learned');
}
const hero={x:0,y:0,level:1,mp:100,hp:50,necroSkeletonsLearned:true,necroDestroyLearned:true,necroWeaknessLearned:true,necroLifeTransferLearned:true,necroGraveBindLearned:true,necroMasterWillLearned:true};
assert.equal(castNecroSkill(hero,'Призыв скелетов',{now:1000}).ok,true);
assert.equal(hero.necroSummons.length,2);
const enemy={x:100,y:0,hp:200};
assert.equal(castNecroSkill(hero,'Проклятие слабости',{target:enemy,now:1000}).ok,true);
assert.equal(enemy.necroWeaknessUntil,16000);
assert.equal(castNecroSkill(hero,'Воля хозяина',{now:1000}).ok,true);
assert.equal(tickNecroSummons(hero,[enemy],2000).hits.length,1);
assert.equal(tickNecroSummons(hero,[enemy],2001).hits.length,0);
assert.equal(castNecroSkill(hero,'Могильные оковы',{target:enemy,now:1000}).ok,true);
assert.equal(enemy.rootedUntil,3000);
assert.equal(castNecroSkill(hero,'Переливание жизни',{maxHp:100,now:1000}).ok,true);
assert.equal(hero.hp,58);
assert.equal(castNecroSkill(hero,'Приказ: уничтожить',{target:enemy,now:1000}).ok,true);
