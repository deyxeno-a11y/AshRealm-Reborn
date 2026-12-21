import assert from 'node:assert/strict';
import {ARCHER_PASSIVES,buyArcherPassive,archerAttackMultiplier,HUNTER_MARK,buyHunterMark,castHunterMark,hunterMarkActive,WIND_STEP,buyWindStep,castWindStep,windStepActive,ARCHER_CONCENTRATION,ensureArcherMana,buyArcherConcentration,SECOND_WIND,buySecondWind,castSecondWind,SURVIVAL_INSTINCT,buySurvivalInstinct,castSurvivalInstinct,survivalInstinctActive,archerDodgesBasicAttack,ARCHER_ORIGINAL_ATTACKS,buyArcherOriginalAttack,ARCHER_ADVANCED_PASSIVES,buyArcherAdvancedPassive,archerManaCost,ARCHER_ADVANCED_BUFFS,buyArcherAdvancedBuff,castArcherAdvancedBuff,archerAdvancedBuffActive,LIFE_BREATH,buyLifeBreath,castLifeBreath,archerManaRegenMultiplier,ARCHER_CONTROL_ATTACKS,buyArcherControlAttack,ARCHER_FINAL_SKILLS,buyArcherFinalSkill,castStormSpeed,castHurricaneVeil,hurricaneVeilActive,absorbHurricaneVeil} from './solo-archer-skills.js';
import {performAttack,tickBleeding} from './solo-combat.js';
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

const hunter={level:1,gold:2000};
assert.equal(castHunterMark(hunter,1000).reason,'unlearned');
assert.equal(buyHunterMark(hunter).ok,true);
assert.equal(hunter.gold,0);
assert.equal(buyHunterMark(hunter).reason,'already-learned');
assert.equal(castHunterMark(hunter,1000).ok,true);
assert.equal(hunterMarkActive(hunter,1001),true);
assert.equal(castHunterMark(hunter,1001).reason,'cooldown');
assert.equal(hunterMarkActive(hunter,1000+HUNTER_MARK.durationMs),false);
assert.equal(castHunterMark(hunter,1000+HUNTER_MARK.cooldownMs).ok,true);

const wind={level:1,gold:WIND_STEP.price};
assert.equal(castWindStep(wind,1000).reason,'unlearned');
assert.equal(buyWindStep(wind).ok,true);
assert.equal(wind.gold,0);
assert.equal(buyWindStep(wind).reason,'already-learned');
assert.equal(castWindStep(wind,1000).ok,true);
assert.equal(windStepActive(wind,1001),true);
assert.equal(castWindStep(wind,1001).reason,'cooldown');
assert.equal(windStepActive(wind,1000+WIND_STEP.durationMs),false);
const mob=[{x:40,y:0,hp:1000}];
const normalCooldown={};
const windCooldown={};
// Attack cooldowns use the frame clock; persisted buff expiry uses wall time.
performAttack({heroClass:'archer',skillIndex:0,mobs:structuredClone(mob),hero:{x:0,y:0},now:1000,cooldowns:normalCooldown});
performAttack({heroClass:'archer',skillIndex:0,mobs:structuredClone(mob),hero:{x:0,y:0,...wind,archerWindStepUntil:Date.now()+WIND_STEP.durationMs},now:1000,cooldowns:windCooldown});
assert.ok(windCooldown.shot<normalCooldown.shot,'wind step reduces attack cooldown');

const concentration={level:1,gold:ARCHER_CONCENTRATION.price,mp:40,maxMp:100};
assert.equal(buyArcherConcentration(concentration).ok,true);
assert.equal(concentration.gold,0);
assert.equal(concentration.maxMp,115);
assert.equal(concentration.mp,55);
assert.equal(buyArcherConcentration(concentration).reason,'already-learned');
const lowLevel={level:0,gold:500};
assert.equal(buyArcherConcentration(lowLevel).ok,true); // Solo minimum level defaults to 1.
const insufficient={level:1,gold:499};
assert.equal(buyArcherConcentration(insufficient).reason,'gold');
const loaded={archerConcentrationLearned:true,mp:115,maxMp:115};
ensureArcherMana(loaded);
assert.equal(loaded.mp,115);

const second={level:1,gold:1000,hp:100,mp:40,maxMp:100};
assert.equal(castSecondWind(second,100,1000).reason,'unlearned');
assert.equal(buySecondWind(second).ok,true);
assert.equal(second.gold,0);
assert.equal(buySecondWind(second).reason,'already-learned');
assert.equal(castSecondWind(second,100,1000).ok,true);
assert.equal(second.hp,95);
assert.equal(second.mp,50);
assert.equal(castSecondWind(second,100,1001).reason,'cooldown');
assert.equal(castSecondWind({...second,hp:5},100,1000+SECOND_WIND.cooldownMs).reason,'health');
assert.equal(castSecondWind({...second,mp:100},100,1000+SECOND_WIND.cooldownMs).reason,'full-mana');
assert.equal(castSecondWind({...second,hp:100,mp:95},100,1000+SECOND_WIND.cooldownMs).mp,100);

const survivor={level:1,gold:SURVIVAL_INSTINCT.price};
assert.equal(castSurvivalInstinct(survivor,1000).reason,'unlearned');
assert.equal(buySurvivalInstinct(survivor).ok,true);
assert.equal(survivor.gold,0);
assert.equal(buySurvivalInstinct(survivor).reason,'already-learned');
assert.equal(castSurvivalInstinct(survivor,1000).ok,true);
assert.equal(survivalInstinctActive(survivor,1001),true);
assert.equal(archerDodgesBasicAttack(survivor,.09,1001),true);
assert.equal(archerDodgesBasicAttack(survivor,.10,1001),false);
assert.equal(castSurvivalInstinct(survivor,1001).reason,'cooldown');
assert.equal(survivalInstinctActive(survivor,1000+SURVIVAL_INSTINCT.durationMs),false);
assert.equal(archerDodgesBasicAttack(survivor,0,1000+SURVIVAL_INSTINCT.durationMs),false);

for(const [name,def] of Object.entries(ARCHER_ORIGINAL_ATTACKS)){
 const state={level:1,gold:def.price};
 assert.equal(buyArcherOriginalAttack(state,name).ok,true);
 assert.equal(state.gold,0);
 assert.equal(buyArcherOriginalAttack(state,name).reason,'already-learned');
}
const arrowTargets=[{x:100,y:0,hp:100},{x:110,y:10,hp:100},{x:120,y:-10,hp:100},{x:130,y:0,hp:100},{x:-100,y:0,hp:100}];
const arrowHero={x:0,y:0,mp:100,maxMp:100};
const fan=performAttack({heroClass:'archer',skillIndex:3,mobs:arrowTargets,hero:arrowHero,now:1000,cooldowns:{}});
assert.equal(fan.ok,true);
assert.equal(fan.hits.length,3);
assert.equal(arrowHero.mp,92);
assert.equal(arrowTargets[4].hp,100);
const windHero={x:0,y:0,mp:100,maxMp:100};
const windArrow=performAttack({heroClass:'archer',skillIndex:2,mobs:[{x:300,y:0,hp:100}],hero:windHero,now:1000,cooldowns:{}});
assert.equal(windArrow.ok,true);
assert.equal(windHero.mp,92);

for(const [name,def] of Object.entries(ARCHER_ADVANCED_PASSIVES)){
 const state={level:def.level-1,gold:def.price};
 assert.equal(buyArcherAdvancedPassive(state,name).reason,'level');
 state.level=def.level;
 assert.equal(buyArcherAdvancedPassive(state,name).ok,true);
 assert.equal(state.gold,0);
 assert.equal(buyArcherAdvancedPassive(state,name).reason,'already-learned');
}
assert.equal(archerManaCost({},8),8);
assert.equal(archerManaCost({archerConcentrationMasterLearned:true},8),8);
assert.equal(archerManaCost({archerConcentrationMasterLearned:true},25),23);
const target=()=>[{x:100,y:0,hp:1000}];
const baseHit=performAttack({heroClass:'archer',skillIndex:0,mobs:target(),hero:{x:0,y:0},now:1000,cooldowns:{}}).hits[0].damage;
const dominionHit=performAttack({heroClass:'archer',skillIndex:0,mobs:target(),hero:{x:0,y:0,archerWindDominion3Learned:true},now:1000,cooldowns:{}}).hits[0].damage;
assert.ok(dominionHit>baseHit);

for(const [name,def] of Object.entries(ARCHER_ADVANCED_BUFFS)){
 const state={level:def.level,gold:def.price,mp:100,maxMp:100};
 assert.equal(castArcherAdvancedBuff(state,name,1000).reason,'unlearned');
 assert.equal(buyArcherAdvancedBuff(state,name).ok,true);
 assert.equal(state.gold,0);
 assert.equal(castArcherAdvancedBuff(state,name,1000).ok,true);
 assert.equal(state.mp,100-def.mana);
 assert.equal(archerAdvancedBuffActive(state,name,1001),true);
 assert.equal(castArcherAdvancedBuff(state,name,1001).reason,'cooldown');
 assert.equal(archerAdvancedBuffActive(state,name,1000+def.durationMs),false);
}

const healer={level:30,gold:LIFE_BREATH.price,hp:50,mp:30,maxMp:100};
assert.equal(castLifeBreath(healer,100,1000).reason,'unlearned');
assert.equal(buyLifeBreath(healer).ok,true);
assert.equal(healer.gold,0);
assert.equal(castLifeBreath(healer,100,1000).ok,true);
assert.equal(healer.hp,58);
assert.equal(healer.mp,18);
assert.equal(castLifeBreath(healer,100,1001).reason,'cooldown');
assert.equal(castLifeBreath({...healer,hp:100},100,1000+LIFE_BREATH.cooldownMs).reason,'full-health');
assert.equal(castLifeBreath({...healer,mp:0},100,1000+LIFE_BREATH.cooldownMs).reason,'mana');
assert.equal(archerManaRegenMultiplier({}),1);
const clarity={archerMindClarityLearned:true,archerMindClarityUntil:61000};
assert.equal(archerManaRegenMultiplier(clarity,1000),1.25);
assert.equal(archerManaRegenMultiplier(clarity,61000),1);

for(const [name,def] of Object.entries(ARCHER_CONTROL_ATTACKS)){
 const state={level:def.level-1,gold:def.price};
 assert.equal(buyArcherControlAttack(state,name).reason,'level');
 state.level=def.level;
 assert.equal(buyArcherControlAttack(state,name).ok,true);
 assert.equal(state.gold,0);
 assert.equal(buyArcherControlAttack(state,name).reason,'already-learned');
}
const controlTarget=()=>[{x:100,y:0,hp:1000}];
const suppression=controlTarget();
assert.equal(performAttack({heroClass:'archer',skillIndex:4,mobs:suppression,hero:{x:0,y:0,mp:100},now:1000,cooldowns:{}}).ok,true);
assert.ok(suppression[0].silencedUntil>Date.now());
const binding=controlTarget();
assert.equal(performAttack({heroClass:'archer',skillIndex:6,mobs:binding,hero:{x:0,y:0,mp:100},now:1000,cooldowns:{}}).ok,true);
assert.ok(binding[0].rootedUntil>Date.now());
const hurricane=[{x:100,y:0,hp:1000},{x:110,y:10,hp:1000},{x:120,y:-10,hp:1000},{x:130,y:0,hp:1000},{x:140,y:5,hp:1000},{x:-100,y:0,hp:1000}];
const hurricaneResult=performAttack({heroClass:'archer',skillIndex:5,mobs:hurricane,hero:{x:0,y:0,mp:100},now:1000,cooldowns:{}});
assert.equal(hurricaneResult.ok,true);
assert.equal(hurricaneResult.hits.length,5);
assert.equal(hurricane[5].bleedNextAt,undefined);
const bleedStart=hurricane[0].bleedNextAt;
assert.equal(tickBleeding(hurricane,bleedStart).hits.length,5);
assert.equal(tickBleeding(hurricane,bleedStart+1000).hits.length,5);
assert.equal(tickBleeding(hurricane,bleedStart+2000).hits.length,5);
assert.equal(tickBleeding(hurricane,bleedStart+3000).hits.length,0);

for(const [name,def] of Object.entries(ARCHER_FINAL_SKILLS)){
 const hero={level:def.level,gold:def.price,mp:100,maxMp:100};
 assert.equal(buyArcherFinalSkill(hero,name).ok,true);
 assert.equal(hero.gold,0);
 assert.equal(buyArcherFinalSkill(hero,name).reason,'already-learned');
}
const storm={archerStormSpeedLearned:true,mp:100};
const attackCooldowns={'shot':20000,'rain':1000,'basic':20000};
assert.equal(castStormSpeed(storm,attackCooldowns,10000).ok,true);
assert.equal(attackCooldowns.shot,15000);
assert.equal(attackCooldowns.rain,1000);
assert.equal(attackCooldowns.basic,20000);
assert.equal(storm.mp,70);
assert.equal(castStormSpeed(storm,attackCooldowns,10001).reason,'cooldown');
const veil={archerHurricaneVeilLearned:true,mp:100};
assert.equal(castHurricaneVeil(veil,100,10000).shield,30);
assert.equal(hurricaneVeilActive(veil,10001),true);
assert.equal(absorbHurricaneVeil(veil,20,10001),0);
assert.equal(absorbHurricaneVeil(veil,20,10002),10);
assert.equal(absorbHurricaneVeil(veil,20,40000),20);
const dispelMob=[{x:100,y:0,hp:1000,buffs:['rage'],buffUntil:50000,castingUntil:50000}];
assert.equal(performAttack({heroClass:'archer',skillIndex:7,mobs:dispelMob,hero:{x:0,y:0,mp:100},now:1000,cooldowns:{}}).ok,true);
assert.deepEqual(dispelMob[0].buffs,[]);
assert.equal(dispelMob[0].castingUntil,0);
