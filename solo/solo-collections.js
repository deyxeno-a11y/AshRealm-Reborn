// Exact online collection definitions from main:index.html at 2e19bdffd28428596f37f19f76e1cd81036dc9b0.
export const collectionDefs=[['start','Начало пути',[['helmet',0],['armor',0]],{'Максимальное HP':20}],['steel','Закалённая сталь',[['weapon',5]],{'Физическая атака':3,'Магическая атака':3}],['guard','Надёжная защита',[['helmet',5],['armor',5]],{'Физическая защита':4}],['gems','Сила украшений',[['ring',2],['ear',2]],{'Магическая защита':3}],['survival','Искусство выживания',[['belt',5],['boots',5]],{potionEfficiency:5}],['master','Мастер усиления',[['weapon',10]],{'Физическая атака':7,'Магическая атака':7}],['road','Долгая дорога',[['pants',0],['boots',0]],{'Максимальное MP':10}],['silver','Серебряный оберег',[['neck',3],['ring',3]],{'Максимальное HP':30}],['armor10','Несокрушимый',[['armor',10],['pants',10]],{'Физическая защита':8}],['jewel5','Сияние сокровищ',[['neck',5],['ear',5]],{'Магическая защита':8}]];
export function collectionBonuses(state){
 const result={};
 for(const [id,,requirements,reward] of collectionDefs){
  const registered=state.collections?.[id];
  if(!Array.isArray(registered)||!requirements.every((_,i)=>registered.includes(i)))continue;
  for(const [name,bonus] of Object.entries(reward))result[name]=(result[name]||0)+bonus;
 }
 return result;
}

// Online records only a single owned, unequipped copy of the original item.
// Enchant-dependent requirements stay unavailable until the enchant system is ported.
export function registerCollectionItem(state,collectionId,index,heroClass){
 const def=collectionDefs.find(([id])=>id===collectionId);
 const req=def?.[2]?.[index];
 if(!Number.isInteger(index)||!req)return {ok:false,reason:'requirement'};
 const recorded=Array.isArray(state.collections?.[collectionId])?state.collections[collectionId]:[];
 if(recorded.includes(index))return {ok:false,reason:'registered'};
 const [slot,level]=req;
 if(level!==0)return {ok:false,reason:'enchant-unavailable'};
 const id='traveler-'+slot+(slot==='weapon'&&heroClass!=='mage'?'-'+heroClass:'');
 if(state.items?.[id]!==1||state.equipment?.[slot]===id)return {ok:false,reason:'needs-unequipped-item'};
 const items={...state.items};delete items[id];
 state.items=items;state.collections={...state.collections,[collectionId]:[...recorded,index]};
 return {ok:true,id,complete:def[2].every((_,i)=>state.collections[collectionId].includes(i))};
}
