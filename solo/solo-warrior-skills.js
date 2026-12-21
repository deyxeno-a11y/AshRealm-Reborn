// Original warrior passive skills ported from the online skill catalog.
export const WARRIOR_PASSIVES=Object.freeze({
 'Закалка':{id:'warrior-fortitude',flag:'warriorFortitudeLearned',level:1,price:500,healthMultiplier:1.10},
 'Мастерство меча':{id:'warrior-sword-mastery',flag:'warriorSwordMasteryLearned',level:20,price:5000,attackMultiplier:1.10},
 'Сила титана':{id:'warrior-titan-strength',flag:'warriorTitanStrengthLearned',level:22,price:6500,areaMultiplier:1.15},
 'Обострённые рефлексы':{id:'warrior-reflexes',flag:'warriorReflexesLearned',level:32,price:16000,stunResistance:.10},
 'Закалённый дух':{id:'warrior-hardened-spirit',flag:'warriorHardenedSpiritLearned',level:35,price:20000,manaDiscount:.10},
 'Владычество стали III':{id:'warrior-steel-dominion',flag:'warriorSteelDominionLearned',level:42,price:50000,attackMultiplier:1.22,armorPenetration:.08},
 'Отголосок удара':{id:'warrior-echo-strike',flag:'warriorEchoStrikeLearned',level:44,price:58000,extraChance:.15,extraMultiplier:.35}
});
export function buyWarriorPassive(state,name){
 const def=WARRIOR_PASSIVES[name];if(!def)return {ok:false,reason:'unknown-skill'};
 if(state[def.flag])return {ok:false,reason:'already-learned'};
 if((state.level||1)<def.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<def.price)return {ok:false,reason:'gold'};
 state.gold-=def.price;state[def.flag]=true;return {ok:true};
}
export function warriorAttackMultiplier(state,area=false){
 return (state.warriorSwordMasteryLearned?1.1:1)*(state.warriorSteelDominionLearned?1.22:1)*(area&&state.warriorTitanStrengthLearned?1.15:1);
}
