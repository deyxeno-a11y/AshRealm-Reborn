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
