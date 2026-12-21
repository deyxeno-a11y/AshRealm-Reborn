import {collectionBonuses} from './solo-collections.js';
// Online forge lesson: exact starterRecipe and travelerDefs from main index.html (2e19bdf).
export const FORGE_MATERIALS=Object.freeze({wood:20,steel:50,leather:20,cloth:10});
// Categories in main:index.html, original Ashgard forge (commit 2e19bdf).
export const forgeCategories=Object.freeze([
 ['armor','Броня',['helmet','armor','pants','boots','belt']],
 ['weapon','Оружие',['weapon']],
 ['jewelry','Бижутерия',['neck','ring','ear']]
].map(([id,name,slots])=>Object.freeze({id,name,slots:Object.freeze(slots)})));

export function forgeCategoryFor(slot){
 return forgeCategories.find(category=>category.slots.includes(slot))?.id??null;
}

const weapon=(name,heroClass)=>({name,slot:'weapon',category:'weapon',heroClass,materials:{wood:20,steel:20},attack:8,power:24});
export const FORGE_RECIPES=Object.freeze({
 'traveler-weapon':weapon('Посох путника','mage'),
 'traveler-weapon-warrior':weapon('Двуручный меч путника','warrior'),
 'traveler-weapon-archer':weapon('Лук путника','archer'),
 'traveler-weapon-necromancer':weapon('Костяной посох путника','necromancer'),
 'traveler-armor':{name:'Броня путника',slot:'armor',category:'armor',materials:{steel:20,leather:20,cloth:10},defense:6,magicDefense:4,power:10},
 'traveler-ring':{name:'Кольцо путника',slot:'ring',category:'jewelry',materials:{steel:10},maxHp:8,maxMp:5,power:3},
 'traveler-helmet':{name:'Шлем путника',slot:'helmet',category:'armor',materials:{steel:10,leather:10},defense:3,magicDefense:2,power:5},
 'traveler-pants':{name:'Штаны путника',slot:'pants',category:'armor',materials:{cloth:20,leather:10},defense:4,magicDefense:2,power:6},
 'traveler-boots':{name:'Сапоги путника',slot:'boots',category:'armor',materials:{leather:20,cloth:10},defense:2,magicDefense:1,power:3},
 'traveler-belt':{name:'Пояс путника',slot:'belt',category:'armor',materials:{leather:10,steel:10},maxHp:10,power:3},
 'traveler-neck':{name:'Ожерелье путника',slot:'neck',category:'jewelry',materials:{steel:20},magicDefense:3,maxMp:10,power:4},
 'traveler-ear':{name:'Серьга путника',slot:'ear',category:'jewelry',materials:{steel:10},magicDefense:2,maxMp:5,power:3}
});
export function nextForgeRecipe(heroClass,step){
 return [(heroClass==='mage'?'traveler-weapon':'traveler-weapon-'+heroClass),'traveler-armor','traveler-ring'][step]??null;
}
export function maxHealth(state){
 return Math.round((100+equipmentResourceBonuses(state).maxHp+(collectionBonuses(state)['Максимальное HP']||0))*(state.warriorFortitudeLearned||state.necromancerSpiritFortressLearned?1.1:1));
}

export const RECIPES=Object.freeze({
 ...FORGE_RECIPES,
 travelerVest:{name:'Куртка путника',slot:'armor',category:'armor',materials:{leather:30},power:3,defense:2},
 travelerBoots:{name:'Сапоги путника',slot:'boots',category:'armor',materials:{leather:20},power:2,defense:1},
 travelerGloves:{name:'Перчатки путника',slot:'gloves',category:'armor',materials:{leather:20},power:2,defense:1},
 travelerRing:{name:'Кольцо путника',slot:'ring',category:'jewelry',materials:{leather:40},power:1,attack:1},
 travelerStaff:{name:'Посох путника',slot:'weapon',category:'weapon',heroClass:'mage',materials:{wood:20,cloth:10},power:5,attack:5},
 travelerSword:{name:'Меч путника',slot:'weapon',category:'weapon',heroClass:'warrior',materials:{steel:20,wood:10},power:5,attack:5},
 travelerBow:{name:'Лук путника',slot:'weapon',category:'weapon',heroClass:'archer',materials:{wood:30,cloth:10},power:5,attack:5},
 travelerScepter:{name:'Жезл путника',slot:'weapon',category:'weapon',heroClass:'necromancer',materials:{wood:20,cloth:10},power:5,attack:5}
});
export function equipmentResourceBonuses(state){
 const bonus={maxHp:0,maxMp:0};
 for(const [slot,id] of Object.entries(state.equipment||{})){
  if(!Object.hasOwn(RECIPES,id))continue;
  const item=RECIPES[id];
  if(item.slot!==slot||!(state.items?.[id]>0))continue;
  bonus.maxHp+=item.maxHp||0;bonus.maxMp+=item.maxMp||0;
 }
 return bonus;
}
export function craft(state,id){
 const recipe=RECIPES[id];
 if(!Object.hasOwn(RECIPES,id))return {ok:false,reason:'unknown-recipe'};
 const inventory=state.inventory||{},equipment=state.items||{};
 if(!Object.entries(recipe.materials).every(([material,count])=>Number.isSafeInteger(inventory[material])&&inventory[material]>=count))return {ok:false,reason:'materials'};
 for(const [material,count] of Object.entries(recipe.materials)){inventory[material]-=count;if(!inventory[material])delete inventory[material];}
 state.items=equipment;equipment[id]=(equipment[id]||0)+1;
 return {ok:true,id};
}
export function equip(state,id,heroClass){
 const recipe=RECIPES[id];
 if(!Object.hasOwn(RECIPES,id)||!(state.items?.[id]>0))return {ok:false,reason:'not-owned'};
 if(recipe.heroClass&&recipe.heroClass!==heroClass)return {ok:false,reason:'class-restricted'};
 state.equipment={...state.equipment,[recipe.slot]:id};
 return {ok:true,id};
}
export function equipmentPower(state){
 const c=collectionBonuses(state);
 const collectionPower=Math.round(Math.max(c['Магическая атака']||0,c['Физическая атака']||0)*3+
  (c['Максимальное HP']||0)*.3+(c['Максимальное MP']||0)*.1+(c['Физическая защита']||0)+(c['Магическая защита']||0));
 return Object.values(state.equipment||{}).reduce((sum,id)=>sum+(RECIPES[id]?.power||0),collectionPower);
}

export function unequip(state,slot){
 if(!state.equipment||!Object.hasOwn(state.equipment,slot))return {ok:false,reason:'empty-slot'};
 const {[slot]:id,...equipment}=state.equipment;
 state.equipment=equipment;
 return {ok:true,id};
}
export function equipmentStats(state,heroClass,magic=false){
 const c=collectionBonuses(state),magicClass=heroClass==='mage'||heroClass==='necromancer';
 const stats={attack:c[magicClass?'Магическая атака':'Физическая атака']||0,
  defense:c[magic?'Магическая защита':'Физическая защита']||0};
 for(const [slot,id] of Object.entries(state.equipment||{})){
  if(!Object.hasOwn(RECIPES,id))continue;
  const recipe=RECIPES[id];
  if(recipe.slot!==slot||!(state.items?.[id]>0)||(recipe.heroClass&&recipe.heroClass!==heroClass))continue;
  stats.attack+=recipe.attack||0;
  stats.defense+=(magic?recipe.magicDefense??recipe.defense:recipe.defense)||0;
 }
 return stats;
}
