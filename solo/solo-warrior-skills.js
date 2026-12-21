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

export const WARRIOR_ACTIVES=Object.freeze({
 'Вихрь клинков':{id:'blade-whirl',flag:'bladeWhirl',level:1,price:200,cooldownMs:8000,mana:12,damageMultiplier:1.2,targets:3,range:90},
 'Сокрушительный удар':{id:'crushing-strike',flag:'crushingStrike',level:1,price:100,cooldownMs:5000,mana:6,damageMultiplier:1.5,targets:1,range:100},
 'Рывок':{id:'warrior-charge',flag:'warriorCharge',level:1,price:750,cooldownMs:12000,mana:8,damageMultiplier:1,targets:1,range:200,stunMs:1000},
 'Открытая рана':{id:'open-wound',flag:'openWound',level:1,price:1000,cooldownMs:12000,mana:8,damageMultiplier:1.1,targets:1,range:100,bleedFraction:.12,bleedMs:3000}
});
export function buyWarriorActive(state,name){
 const def=WARRIOR_ACTIVES[name];if(!def)return {ok:false,reason:'unknown-skill'};
 if(state[def.flag+'Learned'])return {ok:false,reason:'already-learned'};
 if((state.level||1)<def.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<def.price)return {ok:false,reason:'gold'};
 state.gold-=def.price;state[def.flag+'Learned']=true;return {ok:true};
}
export function castWarriorActive(state,def,mobs,attack,now=Date.now()){
 if(!def||!def.flag)return {ok:false,reason:'unknown-skill'};
 if(!state[def.flag+'Learned'])return {ok:false,reason:'unlearned'};
 if(now<(state[def.flag+'CooldownUntil']||0))return {ok:false,reason:'cooldown'};
 const nearby=mobs.filter(m=>m.hp>0&&Math.hypot(m.x-state.x,m.y-state.y)<=def.range).sort((a,b)=>Math.hypot(a.x-state.x,a.y-state.y)-Math.hypot(b.x-state.x,b.y-state.y));
 if(!nearby.length)return {ok:false,reason:'out-of-range'};
 const victims=nearby.slice(0,def.targets);
 const damage=Math.max(1,Math.round(attack*def.damageMultiplier*warriorAttackMultiplier(state,def.targets>1)));
 const hits=[],killed=[];
 for(const mob of victims){
  const amount=Math.min(mob.hp,damage);mob.hp=Math.max(0,mob.hp-damage);hits.push({mob,damage:amount});
  if(def.stunMs)mob.stunnedUntil=now+def.stunMs;
  if(def.bleedMs){mob.bleedingUntil=now+def.bleedMs;mob.bleedingNext=now+1000;mob.bleedingDamage=Math.max(1,Math.round(attack*def.bleedFraction));}
  if(mob.hp===0){mob.respawn=now+(mob.respawnMs??5000);killed.push(mob);}
 }
 state[def.flag+'CooldownUntil']=now+def.cooldownMs;
 return {ok:true,hits,killed,target:victims[0]};
}
