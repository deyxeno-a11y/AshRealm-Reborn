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

// Canonical camp centers and spiral parameters, from the migration cited above.
const camps=Object.freeze([
 ['boar',3764,340,30,225,0],['wolf',5436,340,35,245,0],
 ['bandit',7108,340,30,225,0],['spirit',8780,340,30,225,0],
 ['golem',3764,1050,30,225,0],['spider',5436,1050,30,225,0],
 ['bear',7108,1050,30,225,0],['leprechaun',8780,1050,30,225,0],
 ['thorn',3764,1840,35,205,3.2],['bog',5436,1840,35,205,3.6],
 ['crypt',7108,1840,35,205,4],['cinder',8780,1840,35,205,4.4],
 ['crystal',3764,2550,35,205,4.800000000000001],['wraith',5436,2550,35,205,5.2],
 ['knight',7108,2550,35,205,5.6000000000000005],['sentinel',8780,2550,35,205,6]
]);
const compactOnly=new Set(['bear','crypt']); // Full projected circles intersect Ashgard.
const compactSlots=4;

function campSlots(kind,first=0,limit=compactSlots){
 const [,cx,cy,minRadius,spread,phase]=camps.find(camp=>camp[0]===kind);
 const count=forestDefinition(kind).count;
 return Array.from({length:Math.min(count-first,limit)},(_,offset)=>{
  const i=first+offset,a=i*2.399963+phase,r=minRadius+Math.sqrt((i+.5)/count)*spread;
  return {type:kind,x:35+(cx+Math.cos(a)*r-3344)*890/6688,
   y:35+(cy+Math.sin(a)*r)*610/3000};
 });
}

export const soloBanditSpawns=()=>campSlots('bandit');
export const soloSpiritSpawns=()=>campSlots('spirit');
export const soloGolemSpawns=()=>campSlots('golem');
export const soloSpiderSpawns=()=>campSlots('spider');
export const soloBearAndLeprechaunSpawns=()=>['bear','leprechaun'].flatMap(kind=>campSlots(kind));
export const soloLateForestSpawns=()=>LATE_FOREST.flatMap(kind=>campSlots(kind));

// Do not disturb original Solo tutorial encounters or existing camp anchors.
export function additionalForestSpawns(onlineStory){
 return onlineStory?camps.slice(2).flatMap(([kind])=>compactOnly.has(kind)?[]:
  campSlots(kind,compactSlots,forestDefinition(kind).count-compactSlots)):[];
}

export function projectSoloCampSpawn({x,y}){
 return {x:480+(x-480)*4,y:340+(y-340)*4};
}
