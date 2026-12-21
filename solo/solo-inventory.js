import {forestLoot,isPortedForest} from './solo-forest.js';
// Local-only inventory and loot, independent from online state.
export const ITEMS=Object.freeze({
 potion_small:{name:'Зелье здоровья (+40 HP)',type:'consumable',heal:40},
 potion_large:{name:'Большое зелье здоровья (+80 HP)',type:'consumable',heal:80},
 recovery:{name:'Зелье восстановления',type:'consumable'},
 'return-scroll':{name:'Свиток возвращения',type:'scroll'},
 leather:{name:'Кожа',type:'material'},
 steel:{name:'Сталь',type:'material'},
 cloth:{name:'Ткань',type:'material'},
 wood:{name:'Дерево',type:'material'}
});
export function normalizeInventory(value){
 const out={};
 if(!value||typeof value!=='object'||Array.isArray(value))return out;
 for(const [id,count] of Object.entries(value)){
  if(ITEMS[id]&&Number.isSafeInteger(count)&&count>0)out[id]=count;
 }
 return out;
}
export function addItem(inventory,id,count){
 if(!ITEMS[id]||!Number.isSafeInteger(count)||count<=0)throw Error('Invalid loot');
 const current=inventory[id]||0;
 if(!Number.isSafeInteger(current)||current<0||!Number.isSafeInteger(current+count))throw Error('Inventory overflow');
 inventory[id]=current+count;
 return inventory[id];
}
export function rewardForMob(type,roll){
 if(isPortedForest(type))return forestLoot(type,roll);
 if(type==='woodling')return {id:'wood',count:10};
 if(type==='scrapper')return {id:'steel',count:10};
 if(type==='weaver')return {id:'cloth',count:10};
 return null;
}
export function grantLoot(inventory,type,roll){
 const loot=rewardForMob(type,roll);
 if(loot)addItem(inventory,loot.id,loot.count);
 return loot;
}
