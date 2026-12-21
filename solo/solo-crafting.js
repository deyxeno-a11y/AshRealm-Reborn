// Offline-only starter equipment. Recipes are intentionally limited to available materials.
export const RECIPES=Object.freeze({
 travelerVest:{name:'Куртка путника',slot:'armor',category:'armor',materials:{leather:30},power:3,defense:2},
 travelerBoots:{name:'Сапоги путника',slot:'boots',category:'armor',materials:{leather:20},power:2,defense:1},
 travelerGloves:{name:'Перчатки путника',slot:'gloves',category:'armor',materials:{leather:20},power:2,defense:1},
 travelerRing:{name:'Кольцо путника',slot:'ring',category:'jewelry',materials:{leather:40},power:1,attack:1},
 travelerStaff:{name:'Посох путника',slot:'weapon',category:'weapon',heroClass:'mage',materials:{wood:20,cloth:10},power:5,attack:5},
 travelerSword:{name:'Меч путника',slot:'weapon',category:'weapon',heroClass:'warrior',materials:{steel:20,wood:10},power:5,attack:5},
 travelerBow:{name:'Лук путника',slot:'weapon',category:'weapon',heroClass:'archer',materials:{wood:30,cloth:10},power:5,attack:5},
 travelerScepter:{name:'Жезл путника',slot:'weapon',category:'weapon',heroClass:'necromancer',materials:{wood:20,cloth:10},power:5,attack:5}
});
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
 return Object.values(state.equipment||{}).reduce((sum,id)=>sum+(RECIPES[id]?.power||0),0);
}

export function unequip(state,slot){
 if(!state.equipment||!Object.hasOwn(state.equipment,slot))return {ok:false,reason:'empty-slot'};
 const {[slot]:id,...equipment}=state.equipment;
 state.equipment=equipment;
 return {ok:true,id};
}
export function equipmentStats(state,heroClass){
 const stats={attack:0,defense:0};
 for(const [slot,id] of Object.entries(state.equipment||{})){
  if(!Object.hasOwn(RECIPES,id))continue;
  const recipe=RECIPES[id];
  if(recipe.slot!==slot||!(state.items?.[id]>0)||(recipe.heroClass&&recipe.heroClass!==heroClass))continue;
  stats.attack+=recipe.attack||0;
  stats.defense+=recipe.defense||0;
 }
 return stats;
}
