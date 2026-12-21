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
