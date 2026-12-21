import {collectionBonuses} from './solo-collections.js';
import {equipmentResourceBonuses} from './solo-crafting.js';
// Online mage skill "Печать пламени": +10% magic damage for five minutes.
// Uses wall-clock timestamps so local save/reload preserves the buff.
export const FLAME_SEAL={id:'flame-seal',price:2000,cooldownMs:60000,durationMs:300000,damageMultiplier:1.10};
export function buyFlameSeal(state){
 if(state.flameSealLearned)return {ok:false,reason:'already-learned'};
 if(!Number.isSafeInteger(state.gold)||state.gold<FLAME_SEAL.price)return {ok:false,reason:'gold'};
 state.gold-=FLAME_SEAL.price;state.flameSealLearned=true;
 return {ok:true};
}
export function castFlameSeal(state,now=Date.now()){
 if(!state.flameSealLearned)return {ok:false,reason:'unlearned'};
 if(now<(state.flameSealCooldownUntil||0))return {ok:false,reason:'cooldown'};
 state.flameSealUntil=now+FLAME_SEAL.durationMs;
 state.flameSealCooldownUntil=now+FLAME_SEAL.cooldownMs;
 return {ok:true,until:state.flameSealUntil};
}
export function flameSealActive(state,now=Date.now()){return !!state.flameSealLearned&&now<(state.flameSealUntil||0);}

export const ETHER_SOURCE={id:'ether-source',price:500,manaMultiplier:1.15,baseMana:100};
export function mageMaxMana(state){
 return Math.round((ETHER_SOURCE.baseMana+equipmentResourceBonuses(state).maxMp+(collectionBonuses(state)['Максимальное MP']||0))*(state.etherSourceLearned?ETHER_SOURCE.manaMultiplier:1));
}
export function ensureMageMana(state){
 const previousMax=Number.isFinite(state.maxMp)&&state.maxMp>0?state.maxMp:ETHER_SOURCE.baseMana;
 const previousMp=Number.isFinite(state.mp)?Math.max(0,Math.min(previousMax,state.mp)):previousMax;
 const nextMax=mageMaxMana(state);
 state.maxMp=nextMax;
 state.mp=Math.min(nextMax,previousMp+(nextMax-previousMax>0?nextMax-previousMax:0));
 return state.mp;
}
export function buyEtherSource(state){
 if(state.etherSourceLearned)return {ok:false,reason:'already-learned'};
 if(!Number.isSafeInteger(state.gold)||state.gold<ETHER_SOURCE.price)return {ok:false,reason:'gold'};
 ensureMageMana(state);
 state.gold-=ETHER_SOURCE.price;state.etherSourceLearned=true;
 ensureMageMana(state);
 return {ok:true,maxMp:state.maxMp};
}

export const ETHER_STEP={id:'ether-step',price:750,cooldownMs:60000,durationMs:60000,speedMultiplier:1.10};
export function buyEtherStep(state){
 if(state.etherStepLearned)return {ok:false,reason:'already-learned'};
 if(!Number.isSafeInteger(state.gold)||state.gold<ETHER_STEP.price)return {ok:false,reason:'gold'};
 state.gold-=ETHER_STEP.price;state.etherStepLearned=true;
 return {ok:true};
}
export function castEtherStep(state,now=Date.now()){
 if(!state.etherStepLearned)return {ok:false,reason:'unlearned'};
 if(now<(state.etherStepCooldownUntil||0))return {ok:false,reason:'cooldown'};
 state.etherStepUntil=now+ETHER_STEP.durationMs;
 state.etherStepCooldownUntil=now+ETHER_STEP.cooldownMs;
 return {ok:true,until:state.etherStepUntil};
}
export function etherStepActive(state,now=Date.now()){
 return !!state.etherStepLearned&&now<(state.etherStepUntil||0);
}

export const SACRIFICIAL_RITE={id:'sacrificial-rite',price:1000,cooldownMs:20000,hpFraction:.05,mpFraction:.10};
export function buySacrificialRite(state){
 if(state.sacrificialRiteLearned)return {ok:false,reason:'already-learned'};
 if(!Number.isSafeInteger(state.gold)||state.gold<SACRIFICIAL_RITE.price)return {ok:false,reason:'gold'};
 state.gold-=SACRIFICIAL_RITE.price;state.sacrificialRiteLearned=true;
 return {ok:true};
}
export function castSacrificialRite(state,maxHp,now=Date.now()){
 if(!state.sacrificialRiteLearned)return {ok:false,reason:'unlearned'};
 if(now<(state.sacrificialRiteCooldownUntil||0))return {ok:false,reason:'cooldown'};
 if(!Number.isFinite(maxHp)||maxHp<=0)return {ok:false,reason:'invalid-health'};
 ensureMageMana(state);
 const hpCost=Math.max(1,Math.ceil(maxHp*SACRIFICIAL_RITE.hpFraction));
 const mpGain=Math.max(1,Math.round(state.maxMp*SACRIFICIAL_RITE.mpFraction));
 if(!Number.isFinite(state.hp)||state.hp<=hpCost)return {ok:false,reason:'health'};
 if(state.mp>=state.maxMp)return {ok:false,reason:'mana-full'};
 state.hp-=hpCost;
 state.mp=Math.min(state.maxMp,state.mp+mpGain);
 state.sacrificialRiteCooldownUntil=now+SACRIFICIAL_RITE.cooldownMs;
 return {ok:true,hpCost,mpGain};
}

export const RUNE_BARRIER={id:'rune-barrier',price:1500,cooldownMs:60000,durationMs:30000,damageReduction:.10};
export function buyRuneBarrier(state){
 if(state.runeBarrierLearned)return {ok:false,reason:'already-learned'};
 if(!Number.isSafeInteger(state.gold)||state.gold<RUNE_BARRIER.price)return {ok:false,reason:'gold'};
 state.gold-=RUNE_BARRIER.price;state.runeBarrierLearned=true;return {ok:true};
}
export function castRuneBarrier(state,now=Date.now()){
 if(!state.runeBarrierLearned)return {ok:false,reason:'unlearned'};
 if(now<(state.runeBarrierCooldownUntil||0))return {ok:false,reason:'cooldown'};
 state.runeBarrierUntil=now+RUNE_BARRIER.durationMs;
 state.runeBarrierCooldownUntil=now+RUNE_BARRIER.cooldownMs;
 return {ok:true,until:state.runeBarrierUntil};
}
export function runeBarrierActive(state,now=Date.now()){return !!state.runeBarrierLearned&&now<(state.runeBarrierUntil||0);}
export const MAGE_PASSIVES=Object.freeze({
 'Ядро эфира':{id:'ether-core',flag:'etherCoreLearned',price:5000,level:20,bonus:.10},
 'Повелитель пламени':{id:'flame-master',flag:'flameMasterLearned',price:6500,level:22,bonus:.15},
 'Воля архимага':{id:'archmage-will',flag:'archmageWillLearned',price:20000,level:35,bonus:.10},
 'Владычество пламени III':{id:'flame-dominion-3',flag:'flameDominion3Learned',price:50000,level:42,bonus:.22},
 'Пепельный резонанс':{id:'ash-resonance',flag:'ashResonanceLearned',price:58000,level:44,bonus:.35,chance:.15},
 'Пепельное безмолвие':{id:'ash-silence',flag:'ashSilenceLearned',price:34000,level:38,bonus:.12}
});
export function buyMagePassive(state,name){
 const def=MAGE_PASSIVES[name];if(!def)return {ok:false,reason:'unknown-skill'};
 if(state[def.flag])return {ok:false,reason:'already-learned'};
 if((state.level||1)<def.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<def.price)return {ok:false,reason:'gold'};
 state.gold-=def.price;state[def.flag]=true;return {ok:true};
}

export const BLUE_MAGE_BUFFS=Object.freeze({
 'Магическое превосходство':{id:'magic-superiority',flag:'magicSuperiority',price:10000,level:26,cooldownMs:60000,durationMs:60000,critChanceBonus:.10},
 'Резонанс эфира':{id:'ether-resonance',flag:'etherResonance',price:12000,level:28,cooldownMs:60000,durationMs:60000,castSpeedBonus:.15},
 'Поток маны':{id:'mana-flow',flag:'manaFlow',price:16000,level:32,cooldownMs:60000,durationMs:60000,regenBonus:.25}
});
export const BATTLE_HEAL={id:'battle-heal',flag:'battleHeal',price:14000,level:30,cooldownMs:15000,healFraction:.08};
export function buyBlueMageSkill(state,def){
 if(!def||!def.flag)return {ok:false,reason:'unknown-skill'};
 if(state[def.flag+'Learned'])return {ok:false,reason:'already-learned'};
 if((state.level||1)<def.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<def.price)return {ok:false,reason:'gold'};
 state.gold-=def.price;state[def.flag+'Learned']=true;return {ok:true};
}
export function castBlueMageSkill(state,def,maxHp=100,now=Date.now()){
 if(!def||!def.flag)return {ok:false,reason:'unknown-skill'};
 if(!state[def.flag+'Learned'])return {ok:false,reason:'unlearned'};
 if(now<(state[def.flag+'CooldownUntil']||0))return {ok:false,reason:'cooldown'};
 if(def.id===BATTLE_HEAL.id){
  if(!Number.isFinite(state.hp)||state.hp>=maxHp)return {ok:false,reason:'full-health'};
  const healed=Math.min(maxHp-state.hp,Math.max(1,Math.round(maxHp*def.healFraction)));
  state.hp+=healed;state[def.flag+'CooldownUntil']=now+def.cooldownMs;return {ok:true,healed};
 }
 state[def.flag+'Until']=now+def.durationMs;
 state[def.flag+'CooldownUntil']=now+def.cooldownMs;
 return {ok:true,until:state[def.flag+'Until']};
}
export function blueMageBuffActive(state,def,now=Date.now()){
 return !!def&&!!state[def.flag+'Learned']&&now<(state[def.flag+'Until']||0);
}

export const HEROIC_MAGE_SKILLS=Object.freeze({
 'Печать безмолвия':{id:'silence-seal',flag:'silenceSeal',price:8000,level:24,cooldownMs:30000,mana:25,pvpOnly:true},
 'Пепельный шторм':{id:'ash-storm',flag:'ashStorm',price:26000,level:36,cooldownMs:10000,mana:26},
 'Поглощение магии':{id:'magic-absorption',flag:'magicAbsorption',price:30000,level:37,cooldownMs:30000,mana:25},
 'Перерождение пламени':{id:'flame-rebirth',flag:'flameRebirth',price:38000,level:39,cooldownMs:45000,mana:30},
 'Обсидиановый кристалл':{id:'obsidian-crystal',flag:'obsidianCrystal',price:42000,level:40,cooldownMs:18000,mana:30},
 'Покров феникса':{id:'phoenix-veil',flag:'phoenixVeil',price:65000,level:45,cooldownMs:60000,durationMs:30000,mana:35}
});
export function castHeroicMageSkill(state,def,now=Date.now()){
 if(!def||!def.flag)return {ok:false,reason:'unknown-skill'};
 if(!state[def.flag+'Learned'])return {ok:false,reason:'unlearned'};
 if(def.pvpOnly)return {ok:false,reason:'pvp-only'};
 if(now<(state[def.flag+'CooldownUntil']||0))return {ok:false,reason:'cooldown'};
 ensureMageMana(state);
 const cost=Math.ceil(def.mana*(state.archmageWillLearned?.9:1));
 if(state.mp<cost)return {ok:false,reason:'mana'};
 state.mp-=cost;
 state[def.flag+'CooldownUntil']=now+def.cooldownMs;
 if(def.durationMs)state[def.flag+'Until']=now+def.durationMs;
 return {ok:true,until:state[def.flag+'Until']||0};
}
export function applyMageProtection(state,incoming,maxHp,now=Date.now()){
 const barrier=runeBarrierActive(state,now)?.9:1;
 const phoenix=phoenixVeilActive(state,now)?.9:1;
 const reduced=Math.max(1,Math.round(Math.max(0,incoming)*barrier*phoenix));
 if(!phoenixVeilActive(state,now))return reduced;
 const capacity=Math.max(0,Math.ceil(maxHp*.3)-(state.phoenixVeilAbsorbed||0));
 const absorbed=Math.min(reduced,capacity);
 state.phoenixVeilAbsorbed=(state.phoenixVeilAbsorbed||0)+absorbed;
 return reduced-absorbed;
}
export function phoenixVeilActive(state,now=Date.now()){
 return !!state.phoenixVeilLearned&&now<(state.phoenixVeilUntil||0);
}
