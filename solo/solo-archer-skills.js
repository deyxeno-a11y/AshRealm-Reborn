import {collectionBonuses} from './solo-collections.js';
// Archer passives ported from the original online skill catalog.
export const ARCHER_PASSIVES=Object.freeze({
 'Мастерство лука':{id:'archer-bow-mastery',flag:'archerBowMasteryLearned',level:20,price:5000,attackMultiplier:1.10},
 'Владыка ветра':{id:'archer-wind-lord',flag:'archerWindLordLearned',level:22,price:6500,areaMultiplier:1.15}
});
export function buyArcherPassive(state,name){
 const def=ARCHER_PASSIVES[name];
 if(!def)return {ok:false,reason:'unknown-skill'};
 if(state[def.flag])return {ok:false,reason:'already-learned'};
 if((state.level||1)<def.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<def.price)return {ok:false,reason:'gold'};
 state.gold-=def.price;state[def.flag]=true;return {ok:true};
}
export function archerAttackMultiplier(state,area=false){
 return (state.archerBowMasteryLearned?1.10:1)*(area&&state.archerWindLordLearned?1.15:1);
}

export const HUNTER_MARK=Object.freeze({id:'archer-hunter-mark',flag:'archerHunterMark',level:1,price:2000,cooldownMs:60000,durationMs:300000,damageMultiplier:1.10});
export function buyHunterMark(state){
 if(state.archerHunterMarkLearned)return {ok:false,reason:'already-learned'};
 if((state.level||1)<HUNTER_MARK.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<HUNTER_MARK.price)return {ok:false,reason:'gold'};
 state.gold-=HUNTER_MARK.price;state.archerHunterMarkLearned=true;return {ok:true};
}
export function castHunterMark(state,now=Date.now()){
 if(!state.archerHunterMarkLearned)return {ok:false,reason:'unlearned'};
 if(now<(state.archerHunterMarkCooldownUntil||0))return {ok:false,reason:'cooldown'};
 state.archerHunterMarkUntil=now+HUNTER_MARK.durationMs;
 state.archerHunterMarkCooldownUntil=now+HUNTER_MARK.cooldownMs;
 return {ok:true,until:state.archerHunterMarkUntil};
}
export function hunterMarkActive(state,now=Date.now()){
 return !!state.archerHunterMarkLearned&&now<(state.archerHunterMarkUntil||0);
}

export const WIND_STEP=Object.freeze({id:'archer-wind-step',flag:'archerWindStep',level:1,price:750,cooldownMs:60000,durationMs:60000,speedMultiplier:1.10});
export function buyWindStep(state){
 if(state.archerWindStepLearned)return {ok:false,reason:'already-learned'};
 if((state.level||1)<WIND_STEP.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<WIND_STEP.price)return {ok:false,reason:'gold'};
 state.gold-=WIND_STEP.price;state.archerWindStepLearned=true;return {ok:true};
}
export function castWindStep(state,now=Date.now()){
 if(!state.archerWindStepLearned)return {ok:false,reason:'unlearned'};
 if(now<(state.archerWindStepCooldownUntil||0))return {ok:false,reason:'cooldown'};
 state.archerWindStepUntil=now+WIND_STEP.durationMs;
 state.archerWindStepCooldownUntil=now+WIND_STEP.cooldownMs;
 return {ok:true,until:state.archerWindStepUntil};
}
export function windStepActive(state,now=Date.now()){
 return !!state.archerWindStepLearned&&now<(state.archerWindStepUntil||0);
}

export const ARCHER_CONCENTRATION=Object.freeze({id:'archer-concentration',flag:'archerConcentrationLearned',level:1,price:500,manaMultiplier:1.15,baseMana:100});
export function archerMaxMana(state){
 return Math.round((ARCHER_CONCENTRATION.baseMana+(collectionBonuses(state)['Максимальное MP']||0))*(state.archerConcentrationLearned?ARCHER_CONCENTRATION.manaMultiplier:1));
}
export function ensureArcherMana(state){
 const oldMax=Number.isFinite(state.maxMp)&&state.maxMp>0?state.maxMp:ARCHER_CONCENTRATION.baseMana;
 const oldMp=Number.isFinite(state.mp)?Math.max(0,Math.min(oldMax,state.mp)):oldMax;
 const next=archerMaxMana(state);
 state.maxMp=next;
 state.mp=Math.min(next,oldMp+Math.max(0,next-oldMax));
 return state.mp;
}
export function buyArcherConcentration(state){
 if(state.archerConcentrationLearned)return {ok:false,reason:'already-learned'};
 if((state.level||1)<ARCHER_CONCENTRATION.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<ARCHER_CONCENTRATION.price)return {ok:false,reason:'gold'};
 ensureArcherMana(state);
 state.gold-=ARCHER_CONCENTRATION.price;state.archerConcentrationLearned=true;
 ensureArcherMana(state);
 return {ok:true,maxMp:state.maxMp};
}

export const SECOND_WIND=Object.freeze({id:'archer-second-wind',level:1,price:1000,cooldownMs:20000,hpFraction:.05,mpFraction:.10});
export function buySecondWind(state){
 if(state.archerSecondWindLearned)return {ok:false,reason:'already-learned'};
 if((state.level||1)<SECOND_WIND.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<SECOND_WIND.price)return {ok:false,reason:'gold'};
 state.gold-=SECOND_WIND.price;state.archerSecondWindLearned=true;return {ok:true};
}
export function castSecondWind(state,maxHp,now=Date.now()){
 if(!state.archerSecondWindLearned)return {ok:false,reason:'unlearned'};
 if(now<(state.archerSecondWindCooldownUntil||0))return {ok:false,reason:'cooldown'};
 if(!Number.isFinite(state.maxMp)||!Number.isFinite(state.mp))return {ok:false,reason:'mana'};
 const hpCost=Math.ceil(maxHp*SECOND_WIND.hpFraction);
 if(!Number.isFinite(state.hp)||state.hp<=hpCost)return {ok:false,reason:'health'};
 if(state.mp>=state.maxMp)return {ok:false,reason:'full-mana'};
 state.hp-=hpCost;
 state.mp=Math.min(state.maxMp,state.mp+Math.ceil(state.maxMp*SECOND_WIND.mpFraction));
 state.archerSecondWindCooldownUntil=now+SECOND_WIND.cooldownMs;
 return {ok:true,hpCost,mp:state.mp};
}

export const SURVIVAL_INSTINCT=Object.freeze({id:'archer-survival-instinct',level:1,price:1500,cooldownMs:60000,durationMs:30000,dodgeBonus:.10});
export function buySurvivalInstinct(state){
 if(state.archerSurvivalInstinctLearned)return {ok:false,reason:'already-learned'};
 if((state.level||1)<SURVIVAL_INSTINCT.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<SURVIVAL_INSTINCT.price)return {ok:false,reason:'gold'};
 state.gold-=SURVIVAL_INSTINCT.price;state.archerSurvivalInstinctLearned=true;return {ok:true};
}
export function castSurvivalInstinct(state,now=Date.now()){
 if(!state.archerSurvivalInstinctLearned)return {ok:false,reason:'unlearned'};
 if(now<(state.archerSurvivalInstinctCooldownUntil||0))return {ok:false,reason:'cooldown'};
 state.archerSurvivalInstinctUntil=now+SURVIVAL_INSTINCT.durationMs;
 state.archerSurvivalInstinctCooldownUntil=now+SURVIVAL_INSTINCT.cooldownMs;
 return {ok:true,until:state.archerSurvivalInstinctUntil};
}
export function survivalInstinctActive(state,now=Date.now()){
 return !!state.archerSurvivalInstinctLearned&&now<(state.archerSurvivalInstinctUntil||0);
}
export function archerDodgesBasicAttack(state,roll=Math.random(),now=Date.now()){
 return survivalInstinctActive(state,now)&&roll<SURVIVAL_INSTINCT.dodgeBonus;
}

export const ARCHER_ORIGINAL_ATTACKS=Object.freeze({
 'Стрела ветра':Object.freeze({id:'wind-arrow',flag:'archerWindArrowLearned',level:1,price:100,index:2}),
 'Веер стрел':Object.freeze({id:'arrow-fan',flag:'archerArrowFanLearned',level:1,price:200,index:3})
});
export function buyArcherOriginalAttack(state,name){
 const def=ARCHER_ORIGINAL_ATTACKS[name];
 if(!def)return {ok:false,reason:'unknown-skill'};
 if(state[def.flag])return {ok:false,reason:'already-learned'};
 if((state.level||1)<def.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<def.price)return {ok:false,reason:'gold'};
 state.gold-=def.price;state[def.flag]=true;return {ok:true,index:def.index};
}

export const ARCHER_ADVANCED_PASSIVES=Object.freeze({
 'Мастер концентрации':Object.freeze({flag:'archerConcentrationMasterLearned',level:35,price:20000}),
 'Безмолвный ветер':Object.freeze({flag:'archerSilentWindLearned',level:38,price:34000}),
 'Владычество ветра III':Object.freeze({flag:'archerWindDominion3Learned',level:42,price:50000}),
 'Эхо ветра':Object.freeze({flag:'archerWindEchoLearned',level:44,price:58000})
});
export function buyArcherAdvancedPassive(state,name){
 const def=ARCHER_ADVANCED_PASSIVES[name];
 if(!def)return {ok:false,reason:'unknown-skill'};
 if(state[def.flag])return {ok:false,reason:'already-learned'};
 if((state.level||1)<def.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<def.price)return {ok:false,reason:'gold'};
 state.gold-=def.price;state[def.flag]=true;return {ok:true};
}
export function archerManaCost(state,base){
 return Math.ceil(base*(state.archerConcentrationMasterLearned?.90:1));
}

export const ARCHER_ADVANCED_BUFFS=Object.freeze({
 'Соколиный глаз':Object.freeze({flag:'archerHawkEye',level:26,price:10000,cooldownMs:60000,durationMs:60000,mana:25,critBonus:.10}),
 'Попутный ветер':Object.freeze({flag:'archerTailwind',level:28,price:12000,cooldownMs:60000,durationMs:60000,mana:25,attackSpeedMultiplier:1.15}),
 'Ясность разума':Object.freeze({flag:'archerMindClarity',level:32,price:16000,cooldownMs:60000,durationMs:60000,mana:20,mpRegenMultiplier:1.25})
});
export function buyArcherAdvancedBuff(state,name){
 const def=ARCHER_ADVANCED_BUFFS[name];if(!def)return {ok:false,reason:'unknown-skill'};
 if(state[def.flag+'Learned'])return {ok:false,reason:'already-learned'};
 if((state.level||1)<def.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<def.price)return {ok:false,reason:'gold'};
 state.gold-=def.price;state[def.flag+'Learned']=true;return {ok:true};
}
export function castArcherAdvancedBuff(state,name,now=Date.now()){
 const def=ARCHER_ADVANCED_BUFFS[name];if(!def)return {ok:false,reason:'unknown-skill'};
 if(!state[def.flag+'Learned'])return {ok:false,reason:'unlearned'};
 if(now<(state[def.flag+'CooldownUntil']||0))return {ok:false,reason:'cooldown'};
 const cost=archerManaCost(state,def.mana);
 if(!Number.isFinite(state.mp)||state.mp<cost)return {ok:false,reason:'mana'};
 state.mp-=cost;state[def.flag+'Until']=now+def.durationMs;
 state[def.flag+'CooldownUntil']=now+def.cooldownMs;return {ok:true,until:state[def.flag+'Until']};
}
export function archerAdvancedBuffActive(state,name,now=Date.now()){
 const def=ARCHER_ADVANCED_BUFFS[name];
 return !!def&&!!state[def.flag+'Learned']&&now<(state[def.flag+'Until']||0);
}

export const LIFE_BREATH=Object.freeze({id:'archer-life-breath',level:30,price:14000,cooldownMs:15000,mana:12,healFraction:.08});
export function buyLifeBreath(state){
 if(state.archerLifeBreathLearned)return {ok:false,reason:'already-learned'};
 if((state.level||1)<LIFE_BREATH.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<LIFE_BREATH.price)return {ok:false,reason:'gold'};
 state.gold-=LIFE_BREATH.price;state.archerLifeBreathLearned=true;return {ok:true};
}
export function castLifeBreath(state,maxHp,now=Date.now()){
 if(!state.archerLifeBreathLearned)return {ok:false,reason:'unlearned'};
 if(now<(state.archerLifeBreathCooldownUntil||0))return {ok:false,reason:'cooldown'};
 const mana=archerManaCost(state,LIFE_BREATH.mana);
 if(!Number.isFinite(state.mp)||state.mp<mana)return {ok:false,reason:'mana'};
 if(!Number.isFinite(maxHp)||maxHp<=0||!Number.isFinite(state.hp))return {ok:false,reason:'health'};
 if(state.hp>=maxHp)return {ok:false,reason:'full-health'};
 state.mp-=mana;state.hp=Math.min(maxHp,state.hp+Math.ceil(maxHp*LIFE_BREATH.healFraction));
 state.archerLifeBreathCooldownUntil=now+LIFE_BREATH.cooldownMs;
 return {ok:true,hp:state.hp};
}
export function archerManaRegenMultiplier(state,now=Date.now()){
 return archerAdvancedBuffActive(state,'Ясность разума',now)?ARCHER_ADVANCED_BUFFS['Ясность разума'].mpRegenMultiplier:1;
}

export const ARCHER_CONTROL_ATTACKS=Object.freeze({
 'Подавляющая стрела':Object.freeze({id:'suppress-arrow',flag:'archerSuppressArrowLearned',level:24,price:8000,index:4}),
 'Ураган стрел':Object.freeze({id:'arrow-hurricane',flag:'archerArrowHurricaneLearned',level:36,price:26000,index:5}),
 'Сковывающая стрела':Object.freeze({id:'binding-arrow',flag:'archerBindingArrowLearned',level:40,price:42000,index:6})
});
export function buyArcherControlAttack(state,name){
 const def=ARCHER_CONTROL_ATTACKS[name];
 if(!def)return {ok:false,reason:'unknown-skill'};
 if(state[def.flag])return {ok:false,reason:'already-learned'};
 if((state.level||1)<def.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<def.price)return {ok:false,reason:'gold'};
 state.gold-=def.price;state[def.flag]=true;return {ok:true,index:def.index};
}

export const ARCHER_FINAL_SKILLS=Object.freeze({
 'Рассеивающая стрела':Object.freeze({id:'dispel-arrow',flag:'archerDispelArrow',level:37,price:30000,index:7}),
 'Скорость бури':Object.freeze({id:'storm-speed',flag:'archerStormSpeed',level:39,price:38000,cooldownMs:45000,mana:30}),
 'Покров урагана':Object.freeze({id:'hurricane-veil',flag:'archerHurricaneVeil',level:45,price:65000,cooldownMs:60000,durationMs:30000,mana:35,shieldFraction:.30,dodgeBonus:.10})
});
export function buyArcherFinalSkill(state,name){
 const def=ARCHER_FINAL_SKILLS[name];if(!def)return {ok:false,reason:'unknown-skill'};
 if(state[def.flag+'Learned'])return {ok:false,reason:'already-learned'};
 if((state.level||1)<def.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<def.price)return {ok:false,reason:'gold'};
 state.gold-=def.price;state[def.flag+'Learned']=true;return {ok:true};
}
export function castStormSpeed(state,cooldowns,now=Date.now()){
 const def=ARCHER_FINAL_SKILLS['Скорость бури'];
 if(!state.archerStormSpeedLearned)return {ok:false,reason:'unlearned'};
 if(now<(state.archerStormSpeedCooldownUntil||0))return {ok:false,reason:'cooldown'};
 const mana=archerManaCost(state,def.mana);
 if(!Number.isFinite(state.mp)||state.mp<mana)return {ok:false,reason:'mana'};
 state.mp-=mana;
 for(const id of ['shot','rain','wind-arrow','arrow-fan','suppress-arrow','arrow-hurricane','binding-arrow','dispel-arrow']){
  if(Number.isFinite(cooldowns[id])&&cooldowns[id]>now)cooldowns[id]=now+Math.ceil((cooldowns[id]-now)*.5);
 }
 state.archerStormSpeedCooldownUntil=now+def.cooldownMs;
 return {ok:true};
}
export function castHurricaneVeil(state,maxHp,now=Date.now()){
 const def=ARCHER_FINAL_SKILLS['Покров урагана'];
 if(!state.archerHurricaneVeilLearned)return {ok:false,reason:'unlearned'};
 if(now<(state.archerHurricaneVeilCooldownUntil||0))return {ok:false,reason:'cooldown'};
 const mana=archerManaCost(state,def.mana);
 if(!Number.isFinite(state.mp)||state.mp<mana)return {ok:false,reason:'mana'};
 if(!Number.isFinite(maxHp)||maxHp<=0)return {ok:false,reason:'health'};
 state.mp-=mana;state.archerHurricaneVeilShield=Math.ceil(maxHp*def.shieldFraction);
 state.archerHurricaneVeilUntil=now+def.durationMs;state.archerHurricaneVeilCooldownUntil=now+def.cooldownMs;
 return {ok:true,shield:state.archerHurricaneVeilShield};
}
export function hurricaneVeilActive(state,now=Date.now()){
 return !!state.archerHurricaneVeilLearned&&now<(state.archerHurricaneVeilUntil||0);
}
export function absorbHurricaneVeil(state,damage,now=Date.now()){
 if(!hurricaneVeilActive(state,now)||!(state.archerHurricaneVeilShield>0))return damage;
 const absorbed=Math.min(damage,state.archerHurricaneVeilShield);
 state.archerHurricaneVeilShield-=absorbed;
 return damage-absorbed;
}
