import assert from 'node:assert/strict';
import {NECRO_SKILLS,buyNecroSkill,castNecroSkill,tickNecroSummons,NECRO_ADVANCED,buyNecroAdvanced,castNecroAdvanced,NECRO_HEROIC,buyNecroHeroic,castNecroHeroic,necroManaRegenMultiplier,necroExhaustionMultiplier,interceptNecroDamage,necroStunResists} from './solo-necromancer-skills.js';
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

for(const [name,def] of Object.entries(NECRO_ADVANCED)){
 const state={level:def.level-1,gold:def.price,mp:100};
 assert.equal(buyNecroAdvanced(state,name).reason,'level');
 state.level=def.level;
 assert.equal(buyNecroAdvanced(state,name).ok,true);
 assert.equal(state.gold,0);
 assert.equal(buyNecroAdvanced(state,name).reason,'already-learned');
}
const advanced={x:0,y:0,hp:40,necroMaxHp:100,mp:100,necroArchersLearned:true,necroSlaughterLearned:true,necroExhaustionLearned:true,necroDominionLearned:true,necroTirelessLearned:true,necroSoulHarvestLearned:true};
assert.equal(castNecroAdvanced(advanced,'Призыв скелетов-лучников',{now:1000}).ok,true);
assert.equal(advanced.necroSummons.length,5);
assert.equal(advanced.necroSummons.filter(s=>s.kind==='archer').length,2);
const victim={x:100,y:0,hp:100};
assert.equal(castNecroAdvanced(advanced,'Проклятие истощения',{target:victim,now:1000}).ok,true);
assert.equal(victim.necroExhaustionUntil,16000);
assert.equal(castNecroAdvanced(advanced,'Приказ: резня',{target:victim,mobs:[victim],now:1000}).hits.length,1);
assert.ok(advanced.necroSummonAttackUntil===undefined);
const weak={x:100,y:0,hp:1};
assert.equal(tickNecroSummons(advanced,[weak],2000).killed.length,1);
assert.equal(advanced.hp,43);
assert.ok(advanced.necroSummonAttackUntil<4000);

for(const [name,def] of Object.entries(NECRO_HEROIC)){
 const state={level:def.level-1,gold:def.price,mp:100};
 assert.equal(buyNecroHeroic(state,name).reason,'level');
 state.level=def.level;
 assert.equal(buyNecroHeroic(state,name).ok,true);
 assert.equal(state.gold,0);
 assert.equal(buyNecroHeroic(state,name).reason,'already-learned');
}
const legendary={x:0,y:0,mp:200,necroBoneGolemLearned:true,necroGhostsLearned:true,necroDoomLearned:true,necroEternalServiceLearned:true,necroUnderworldTerrorLearned:true,necroExterminationLearned:true,necroDeathLegionLearned:true,necroSummons:[{kind:'warrior',hp:40,maxHp:40}]};
assert.equal(castNecroHeroic(legendary,'Призыв костяного голема',{now:1000}).ok,true);
assert.equal(legendary.necroGolem.hp,180);
assert.equal(castNecroHeroic(legendary,'Призыв призраков',{now:1000}).ok,true);
assert.equal(legendary.necroGhosts.length,2);
const foe={x:100,y:0,hp:100};
assert.equal(castNecroHeroic(legendary,'Проклятие обречённости',{target:foe,now:1000}).ok,true);
assert.equal(foe.necroDoomUntil,16000);
assert.equal(castNecroHeroic(legendary,'Ужас преисподней',{target:foe,mobs:[foe],now:1000}).ok,true);
assert.equal(foe.stunnedUntil,3000);
assert.equal(castNecroHeroic(legendary,'Приказ: истребление',{target:foe,mobs:[foe],now:1000}).hits.length,1);
legendary.necroDestroyCooldownUntil=21000;
assert.equal(castNecroHeroic(legendary,'Вечная служба',{now:1000}).ok,true);
assert.equal(legendary.necroDestroyCooldownUntil,11000);
assert.equal(castNecroHeroic(legendary,'Легион смерти',{now:1000}).ok,true);
assert.equal(legendary.necroDeathLegionUntil,21000);
assert.equal(necroManaRegenMultiplier({necroDarkSourceLearned:true}),1.25);

assert.equal(necroExhaustionMultiplier({necroExhaustionUntil:20000},1000),.9);
assert.equal(necroExhaustionMultiplier({necroExhaustionUntil:20000},20000),1);
const tank={necroGolem:{hp:30,maxHp:180}};
assert.equal(interceptNecroDamage(tank,20),0);
assert.equal(tank.necroGolem.hp,10);
assert.equal(interceptNecroDamage(tank,20),10);
assert.equal(tank.necroGolem.hp,0);
assert.equal(necroStunResists({necroSoulUnityLearned:true},.05),true);
assert.equal(necroStunResists({necroSoulUnityLearned:true},.15),false);
const ghostsOnly={x:0,y:0,necroGhosts:[{kind:'ghost',hp:35,maxHp:35}],necroSummons:[]};
assert.equal(tickNecroSummons(ghostsOnly,[{x:100,y:0,hp:100}],1000).hits.length,1);

const killArmy={mp:100,necroSlaughterLearned:true,necroExterminationLearned:true,necroSummons:[{kind:'warrior',hp:40,maxHp:40},{kind:'warrior',hp:40,maxHp:40}]};
const targets=[{x:100,y:0,hp:3},{x:110,y:0,hp:4},{x:120,y:0,hp:5}];
const massacre=castNecroAdvanced(killArmy,'Приказ: резня',{target:targets[0],mobs:targets,now:1000});
assert.equal(massacre.ok,true);
assert.equal(massacre.killed.length,3);
assert.ok(targets.every(m=>m.hp===0));
const secondWave=[{x:100,y:0,hp:3},{x:110,y:0,hp:4}];
const annihilation=castNecroHeroic(killArmy,'Приказ: истребление',{target:secondWave[0],mobs:secondWave,now:1000});
assert.equal(annihilation.ok,true);
assert.equal(annihilation.killed.length,2);

const finisher={mp:30,necroDestroyLearned:true,necroSummons:[{kind:'warrior',hp:40,maxHp:40}]};
const lastEnemy={hp:2,x:0,y:0};
const finishing=castNecroSkill(finisher,'Приказ: уничтожить',{target:lastEnemy,now:1000});
assert.equal(finishing.ok,true);
assert.equal(finishing.hits.length,1);
assert.equal(finishing.killed.length,1);
assert.equal(lastEnemy.hp,0);

const healArmy={hp:100,mp:100,necroLifeTransferLearned:true,necroSummons:[{kind:'warrior',hp:30,maxHp:40}],necroGhosts:[{kind:'ghost',hp:20,maxHp:35}],necroGolem:{kind:'golem',hp:100,maxHp:180}};
const healing=castNecroSkill(healArmy,'Переливание жизни',{maxHp:100,now:1000});
assert.equal(healing.ok,true);
assert.ok(healArmy.necroSummons[0].hp>30);
assert.ok(healArmy.necroGhosts[0].hp>20);
assert.ok(healArmy.necroGolem.hp>100);
const buffArmy={mp:100,necroExterminationLearned:true,necroLordOfDead3Learned:true,necroSummons:[{kind:'warrior',hp:40,maxHp:40}],necroGhosts:[{kind:'ghost',hp:35,maxHp:35}],necroGolem:{kind:'golem',hp:180,maxHp:180}};
const buffTarget={x:100,y:0,hp:200};
const buffHit=castNecroHeroic(buffArmy,'Приказ: истребление',{target:buffTarget,mobs:[buffTarget],now:1000});
assert.equal(buffHit.ok,true);
assert.ok(buffHit.hits[0].damage>=26);

const ghostCommands={mp:100,necroDestroyLearned:true,necroSlaughterLearned:true,necroExterminationLearned:true,necroGhosts:[{kind:'ghost',hp:35,maxHp:35}],necroSummons:[]};
for(const [name,cast] of [['Приказ: уничтожить',castNecroSkill],['Приказ: резня',castNecroAdvanced],['Приказ: истребление',castNecroHeroic]]){
 const victim={hp:100,x:50,y:0};
 const outcome=cast(ghostCommands,name,{target:victim,mobs:[victim],now:1000});
 assert.equal(outcome.ok,true,name+' accepts living ghosts');
 assert.ok(victim.hp<100,name+' deals damage from ghosts');
}
