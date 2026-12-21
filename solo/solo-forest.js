// Baseline forest data from online main 2e19bdffd28428596f37f19f76e1cd81036dc9b0:
// reborn_canonical_forest_catalog.sql + reborn_forest_reward_receipts.sql.
export const FOREST=Object.freeze([
 {
  "kind": "boar",
 "ranged": false,
  "name": "Лесной кабан",
  "territory": "Кабанья низина",
  "level": 4,
  "hp": 160,
  "damage": 5,
  "count": 28,
  "drop": "leather",
  "chance": 0.08,
  "respawnSeconds": 15
 },
 {
  "kind": "wolf",
 "ranged": false,
  "name": "Лесной волк",
  "territory": "Волчья чаща",
  "level": 1,
  "hp": 100,
  "damage": 5,
  "count": 32,
  "drop": "leather",
  "chance": 0.06,
  "respawnSeconds": 15
 },
 {
  "kind": "bandit",
 "ranged": false,
  "name": "Лесной разбойник",
  "territory": "Лагерь разбойников",
  "level": 8,
  "hp": 220,
  "damage": 7,
  "count": 26,
  "drop": "cloth",
  "chance": 0.06,
  "respawnSeconds": 15
 },
 {
  "kind": "spirit",
 "ranged": false,
  "name": "Древесный дух",
  "territory": "Роща шепчущих корней",
  "level": 11,
  "hp": 280,
  "damage": 9,
  "count": 24,
  "drop": "wood",
  "chance": 0.06,
  "respawnSeconds": 15
 },
 {
  "kind": "golem",
 "ranged": false,
  "name": "Каменный голем",
  "territory": "Каменные руины",
  "level": 13,
  "hp": 350,
  "damage": 11,
  "count": 22,
  "drop": "steel",
  "chance": 0.06,
  "respawnSeconds": 15
 },
 {
  "kind": "spider",
 "ranged": false,
  "name": "Ядовитый лесной паук",
  "territory": "Паучье ущелье",
  "level": 15,
  "hp": 420,
  "damage": 13,
  "count": 24,
  "drop": "leather",
  "chance": 0.1,
  "respawnSeconds": 15
 },
 {
  "kind": "bear",
 "ranged": false,
  "name": "Бурый медведь",
  "territory": "Медвежий овраг",
  "level": 16,
  "hp": 500,
  "damage": 15,
  "count": 22,
  "drop": "leather",
  "chance": 0.12,
  "respawnSeconds": 15
 },
 {
  "kind": "leprechaun",
 "ranged": true,
  "name": "Лесной лепрекон",
  "territory": "Золотая поляна",
  "level": 17,
  "hp": 580,
  "damage": 17,
  "count": 22,
  "drop": "cloth",
  "chance": 0.12,
  "respawnSeconds": 15
 },
 {
  "kind": "thorn",
 "ranged": false,
  "name": "Колючий древень",
  "territory": "Терновый лес",
  "level": 18,
  "hp": 650,
  "damage": 18,
  "count": 18,
  "drop": "wood",
  "chance": 0.12,
  "respawnSeconds": 18
 },
 {
  "kind": "bog",
 "ranged": false,
  "name": "Болотный ползун",
  "territory": "Туманная топь",
  "level": 19,
  "hp": 730,
  "damage": 19,
  "count": 18,
  "drop": "leather",
  "chance": 0.13,
  "respawnSeconds": 18
 },
 {
  "kind": "crypt",
 "ranged": false,
  "name": "Костяной страж",
  "territory": "Забытый некрополь",
  "level": 20,
  "hp": 850,
  "damage": 21,
  "count": 16,
  "drop": "steel",
  "chance": 0.12,
  "respawnSeconds": 18
 },
 {
  "kind": "cinder",
 "ranged": true,
  "name": "Пепельный сектант",
  "territory": "Пепельное святилище",
  "level": 21,
  "hp": 930,
  "damage": 22,
  "count": 16,
  "drop": "cloth",
  "chance": 0.14,
  "respawnSeconds": 18
 },
 {
  "kind": "crystal",
 "ranged": false,
  "name": "Кристальный полоз",
  "territory": "Кристальные пещеры",
  "level": 22,
  "hp": 1000,
  "damage": 24,
  "count": 16,
  "drop": "steel",
  "chance": 0.13,
  "respawnSeconds": 18
 },
 {
  "kind": "wraith",
 "ranged": true,
  "name": "Сумеречный призрак",
  "territory": "Сумеречная долина",
  "level": 23,
  "hp": 1070,
  "damage": 25,
  "count": 16,
  "drop": "cloth",
  "chance": 0.15,
  "respawnSeconds": 18
 },
 {
  "kind": "knight",
 "ranged": false,
  "name": "Проклятый рыцарь",
  "territory": "Проклятые владения",
  "level": 24,
  "hp": 1200,
  "damage": 27,
  "count": 14,
  "drop": "steel",
  "chance": 0.15,
  "respawnSeconds": 18
 },
 {
  "kind": "sentinel",
 "ranged": false,
  "name": "Хранитель древних рун",
  "territory": "Долина древних рун",
  "level": 25,
  "hp": 1350,
  "damage": 29,
  "count": 14,
  "drop": "wood",
  "chance": 0.16,
  "respawnSeconds": 18
 }
].map(Object.freeze));
const byKind=new Map(FOREST.map(def=>[def.kind,def]));
export const SOLO_FOREST_PORTED=Object.freeze(FOREST.map(def=>def.kind));
export const LATE_FOREST=Object.freeze(FOREST.slice(8).map(def=>def.kind));
export function forestDefinition(kind){return byKind.get(kind);}
export function isPortedForest(kind){return SOLO_FOREST_PORTED.includes(kind);}
export function forestLoot(kind,roll=Math.random){
 const def=forestDefinition(kind);
 return def&&roll()<def.chance?{id:def.drop,count:10}:null;
}

// Initial four slots of the online spawn spiral, projected from the larger forest
// onto the existing compact Solo map. The catalogue retains the online count.
export function soloBanditSpawns(){
 const def=forestDefinition('bandit');
 return Array.from({length:4},(_,i)=>{
  const a=i*2.399963,r=30+Math.sqrt((i+.5)/def.count)*225;
  return {type:def.kind,x:35+(7108+Math.cos(a)*r-3344)*890/(10032-3344),
   y:35+(340+Math.sin(a)*r)*610/3000};
 });
}

// Same projection and initial four-slot slice as the bandit camp, using the spirit's original center.
export function soloSpiritSpawns(){
 const def=forestDefinition('spirit');
 return Array.from({length:4},(_,i)=>{
  const a=i*2.399963,r=30+Math.sqrt((i+.5)/def.count)*225;
  return {type:def.kind,x:35+(8780+Math.cos(a)*r-3344)*890/(10032-3344),
   y:35+(340+Math.sin(a)*r)*610/3000};
 });
}

// First four slots of the online golem camp, on Solo's smaller map.
export function soloGolemSpawns(){
 const def=forestDefinition('golem');
 return Array.from({length:4},(_,i)=>{
  const a=i*2.399963,r=30+Math.sqrt((i+.5)/def.count)*225;
  return {type:def.kind,x:35+(3764+Math.cos(a)*r-3344)*890/(10032-3344),
   y:35+(1050+Math.sin(a)*r)*610/3000};
 });
}

// The first four online spider camp slots, projected onto the compact Solo map.
export function soloSpiderSpawns(){
 const def=forestDefinition('spider');
 return Array.from({length:4},(_,i)=>{
  const a=i*2.399963,r=30+Math.sqrt((i+.5)/def.count)*225;
  return {type:def.kind,x:35+(5436+Math.cos(a)*r-3344)*890/(10032-3344),
   y:35+(1050+Math.sin(a)*r)*610/3000};
 });
}

// Use the same online four-slot projection as the other compact Solo camps.
export function soloBearAndLeprechaunSpawns(){
 return [['bear',7108],['leprechaun',8780]].flatMap(([kind,centerX])=>{
  const def=forestDefinition(kind);
  return Array.from({length:4},(_,i)=>{
   const a=i*2.399963,r=30+Math.sqrt((i+.5)/def.count)*225;
   return {type:def.kind,x:35+(centerX+Math.cos(a)*r-3344)*890/(10032-3344),
    y:35+(1050+Math.sin(a)*r)*610/3000};
  });
 });
}

// First four online slots per camp, projected onto the current Solo map.
export function soloLateForestSpawns(){
 return [
  ['thorn',3764,1840,3.2],['bog',5436,1840,3.6],['crypt',7108,1840,4],['cinder',8780,1840,4.4],
  ['crystal',3764,2550,4.800000000000001],['wraith',5436,2550,5.2],
  ['knight',7108,2550,5.6000000000000005],['sentinel',8780,2550,6]
 ].flatMap(([kind,centerX,centerY,phase])=>{
  const def=forestDefinition(kind);
  return Array.from({length:4},(_,i)=>{
   const a=i*2.399963+phase,r=35+Math.sqrt((i+.5)/def.count)*205;
   return {type:def.kind,x:35+(centerX+Math.cos(a)*r-3344)*890/(10032-3344),
    y:35+(centerY+Math.sin(a)*r)*610/3000};
  });
 });
}
