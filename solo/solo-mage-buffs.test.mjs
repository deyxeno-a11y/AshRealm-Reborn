import assert from 'node:assert/strict';
import {ETHER_SOURCE,buyEtherSource,ensureMageMana,mageMaxMana,FLAME_SEAL,buyFlameSeal,castFlameSeal,flameSealActive,ETHER_STEP,buyEtherStep,castEtherStep,etherStepActive,SACRIFICIAL_RITE,buySacrificialRite,castSacrificialRite,RUNE_BARRIER,buyRuneBarrier,castRuneBarrier,runeBarrierActive,buyMagePassive,BLUE_MAGE_BUFFS,BATTLE_HEAL,buyBlueMageSkill,castBlueMageSkill,blueMageBuffActive,HEROIC_MAGE_SKILLS,castHeroicMageSkill,phoenixVeilActive,applyMageProtection} from './solo-mage-buffs.js';
const mage={gold:2500};
ensureMageMana(mage);
assert.equal(mage.mp,100);
assert.equal(mage.maxMp,100);
assert.equal(buyEtherSource(mage).ok,true);
assert.equal(mage.gold,2000);
assert.equal(mage.maxMp,115);
assert.equal(mage.mp,115);
assert.equal(mageMaxMana(mage),115);
assert.equal(buyEtherSource(mage).ok,false);
mage.mp=55;
ensureMageMana(mage);
assert.equal(mage.mp,55);
const restored=structuredClone(mage);
ensureMageMana(restored);
assert.equal(restored.mp,55);
assert.equal(restored.maxMp,115);
assert.equal(buyFlameSeal(restored).ok,true);
const now=Date.now();
assert.equal(castFlameSeal(restored,now).ok,true);
assert.equal(flameSealActive(restored,now+1000),true);
assert.equal(castFlameSeal(restored,now+1000).reason,'cooldown');
assert.equal(flameSealActive(restored,now+FLAME_SEAL.durationMs+1),false);
const stepHero={gold:750};
assert.equal(buyEtherStep(stepHero).ok,true);
assert.equal(stepHero.gold,0);
assert.equal(buyEtherStep(stepHero).reason,'already-learned');
assert.equal(castEtherStep(stepHero,now).ok,true);
assert.equal(etherStepActive(stepHero,now+1000),true);
assert.equal(castEtherStep(stepHero,now+1000).reason,'cooldown');
assert.equal(etherStepActive(stepHero,now+ETHER_STEP.durationMs+1),false);
assert.equal(etherStepActive(structuredClone(stepHero),now+1000),true);
const riteHero={gold:1000,hp:100,mp:20,maxMp:100};
assert.equal(buySacrificialRite(riteHero).ok,true);
assert.equal(riteHero.gold,0);
assert.equal(castSacrificialRite(riteHero,100,now).ok,true);
assert.equal(riteHero.hp,95);
assert.equal(riteHero.mp,30);
assert.equal(castSacrificialRite(riteHero,100,now+1000).reason,'cooldown');
assert.equal(castSacrificialRite({...riteHero,hp:5},100,now+SACRIFICIAL_RITE.cooldownMs+1).reason,'health');
assert.equal(castSacrificialRite({...riteHero,mp:100},100,now+SACRIFICIAL_RITE.cooldownMs+1).reason,'mana-full');
assert.equal(structuredClone(riteHero).sacrificialRiteCooldownUntil,now+SACRIFICIAL_RITE.cooldownMs);
const barrierHero={gold:1500};
assert.equal(buyRuneBarrier(barrierHero).ok,true);
assert.equal(barrierHero.gold,0);
assert.equal(castRuneBarrier(barrierHero,now).ok,true);
assert.equal(runeBarrierActive(barrierHero,now+1000),true);
assert.equal(castRuneBarrier(barrierHero,now+1000).reason,'cooldown');
assert.equal(runeBarrierActive(barrierHero,now+RUNE_BARRIER.durationMs+1),false);
assert.equal(runeBarrierActive(structuredClone(barrierHero),now+1000),true);
const blueMage={level:19,gold:11500};
assert.equal(buyMagePassive(blueMage,'Ядро эфира').reason,'level');
blueMage.level=20;
assert.equal(buyMagePassive(blueMage,'Ядро эфира').ok,true);
assert.equal(blueMage.gold,6500);
assert.equal(buyMagePassive(blueMage,'Ядро эфира').reason,'already-learned');
assert.equal(buyMagePassive(blueMage,'Повелитель пламени').reason,'level');
blueMage.level=22;
assert.equal(buyMagePassive(blueMage,'Повелитель пламени').ok,true);
assert.equal(blueMage.gold,0);
for(const def of [...Object.values(BLUE_MAGE_BUFFS),BATTLE_HEAL]){
 const hero={level:def.level,gold:def.price,hp:30};
 assert.equal(buyBlueMageSkill(hero,def).ok,true);
 assert.equal(hero.gold,0);
 assert.equal(buyBlueMageSkill(hero,def).reason,'already-learned');
 const result=castBlueMageSkill(hero,def,100,now);
 assert.equal(result.ok,true);
 assert.equal(castBlueMageSkill(hero,def,100,now+1000).reason,'cooldown');
 if(def.id==='battle-heal')assert.equal(hero.hp,38);
 else{
  assert.equal(blueMageBuffActive(hero,def,now+1000),true);
  assert.equal(blueMageBuffActive(hero,def,now+def.durationMs+1),false);
 }
}
for(const [name,level,price,flag] of [
 ['Воля архимага',35,20000,'archmageWillLearned'],
 ['Владычество пламени III',42,50000,'flameDominion3Learned'],
 ['Пепельный резонанс',44,58000,'ashResonanceLearned']
]){
 const hero={level:level-1,gold:price};
 assert.equal(buyMagePassive(hero,name).reason,'level');
 hero.level=level;
 assert.equal(buyMagePassive(hero,name).ok,true);
 assert.equal(hero.gold,0);
 assert.equal(hero[flag],true);
 assert.equal(buyMagePassive(hero,name).reason,'already-learned');
}
for(const def of Object.values(HEROIC_MAGE_SKILLS)){
 const hero={level:def.level,gold:def.price,mp:100,maxMp:100};
 assert.equal(buyBlueMageSkill(hero,def).ok,true);
 assert.equal(hero.gold,0);
 const result=castHeroicMageSkill(hero,def,now);
 if(def.pvpOnly){assert.equal(result.reason,'pvp-only');continue;}
 assert.equal(result.ok,true);
 assert.equal(castHeroicMageSkill(hero,def,now+1000).reason,'cooldown');
 if(def.id==='phoenix-veil'){
  assert.equal(phoenixVeilActive(hero,now+1000),true);
  assert.equal(phoenixVeilActive(hero,now+def.durationMs+1),false);
 }
}
const protection={runeBarrierLearned:true,runeBarrierUntil:now+30000,phoenixVeilLearned:true,phoenixVeilUntil:now+30000,phoenixVeilAbsorbed:0};
assert.equal(applyMageProtection(protection,20,100,now+1000),0);
assert.equal(protection.phoenixVeilAbsorbed,16);
assert.equal(applyMageProtection(protection,20,100,now+1000),2);
assert.equal(protection.phoenixVeilAbsorbed,30);
assert.equal(applyMageProtection(protection,20,100,now+1000),16);
assert.equal(applyMageProtection(protection,20,100,now+31000),20);
console.log('Solo mage buff regression tests passed');
