// Guard the offline storyline against missing NPCs, unreachable objectives and broken dialogue wiring.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PROLOGUE,CHAPTER_TWO,CHAPTER_THREE,STORY,HUNT_TRAVEL_LESSON,ARDEN_TUTORIAL,storyTrack,countStoryDefeat} from './solo-story.js';
import {FORGE_MATERIALS,FORGE_RECIPES,nextForgeRecipe,craft,equip,unequip,maxHealth,equipmentResourceBonuses,equipmentStats} from './solo-crafting.js';
import {SANCTUARY_SEALS,SANCTUARY_AFTERMATH,awakenSeal,beginGuardian,guardianAction,sealsAwake,sanctuaryUnlocked} from './solo-sanctuary.js';
import {ITEMS} from './solo-inventory.js';
const source=await readFile(new URL('./solo-world.js',import.meta.url),'utf8');
const html=await readFile(new URL('./world.html',import.meta.url),'utf8');
const match=source.match(/const legacyQuests=(\[[^;]+\]);/);
assert.ok(match,'Quest catalog must be present');
const quests=JSON.parse(match[1]);
assert.ok(quests.length>=16,'At least 16 story quests');
const people=['Элира','Алхимик Мирен','Страж Рован','Наставник Арден'];
const mobTypes=['wolf','boar','woodling','scrapper','weaver','leprechaun'];
const items=['leather','steel','cloth','wood'];
for(const [index,quest] of quests.entries()){
 assert.ok(quest.title&&quest.text,'Quest '+index+' needs title and dialogue');
 assert.ok(people.includes(quest.npc),'Unknown NPC in quest '+index);
 assert.ok(Number.isInteger(quest.goal)&&quest.goal>=0,'Invalid quest goal '+index);
 assert.ok(quest.rewardGold>=0&&quest.rewardXp>=0,'Invalid rewards '+index);
 if(quest.mob)assert.ok(quest.mob==='any'||mobTypes.includes(quest.mob),'Unknown mob '+quest.mob);
 if(quest.item)assert.ok(items.includes(quest.item),'Unknown material '+quest.item);
 assert.ok(!(quest.item&&quest.mob),'Ambiguous quest objective '+index);
 assert.ok(quest.goal===0||quest.item||quest.mob,'Unreachable quest objective '+index);
}
for(const person of people)assert.ok(source.includes("'"+person+"'")||source.includes('"'+person+'"'),'NPC missing: '+person);
for(const id of ['npcName','npcPortrait','npcText','npcContinue','questTracker'])assert.ok(html.includes('id="'+id+'"'),'Missing UI '+id);
assert.match(source,/function openNpc\(person=npc,stage=0\)/);
assert.match(source,/button\.onclick=\(\)=>openNpc\(person,stage\+1\)/);
assert.match(source,/q\.npc!==person\?\.name/);
console.log('Solo storyline catalog and portrait dialogue checks passed: '+quests.length+' quests');

assert.deepEqual(PROLOGUE.map(q=>q.title),['Пробуждение','Печать без имени','Первые припасы','Следы за стенами','Пепельный след','Голос из леса','Свидетель кузницы','Архив исчезнувших','Долг перед живыми']);
assert.deepEqual(PROLOGUE.map(q=>[q.rewardGold,q.rewardXp]),[[40,40],[60,60],[300,80],[60,100],[150,150],[100,160],[100,180],[100,200],[150,510]]);
assert.deepEqual(PROLOGUE[2].items,{recovery:50,'return-scroll':5});
assert.ok(Object.keys(PROLOGUE[2].items).every(id=>ITEMS[id]));
assert.ok(PROLOGUE.every(q=>q.lines.length>=2&&q.objective));
assert.match(ARDEN_TUTORIAL[1],/бесплатно/);
assert.equal(storyTrack({quest:0}),'online');
assert.equal(storyTrack({quest:18}),'legacy');
assert.equal(storyTrack({storyTrack:'online',quest:3}),'online');
const wolfHunt={quest:4,questKills:0};
assert.equal(countStoryDefeat(wolfHunt,'boar'),false);
assert.equal(wolfHunt.questKills,0);
for(let i=1;i<=10;i++){
 assert.equal(countStoryDefeat(wolfHunt,'wolf'),i===10);
 assert.equal(wolfHunt.questKills,i);
}

assert.equal(PROLOGUE[6].forge,true);
assert.deepEqual(FORGE_MATERIALS,{wood:20,steel:50,leather:20,cloth:10});
for(const heroClass of ['mage','warrior','archer','necromancer']){
 const hero={inventory:{...FORGE_MATERIALS}};
 for(const [step,slot] of ['weapon','armor','ring'].entries()){
  const id=nextForgeRecipe(heroClass,step);
  assert.equal(FORGE_RECIPES[id].slot,slot);
  assert.equal(craft(hero,id).ok,true);
  assert.equal(equip(hero,id,heroClass).ok,true);
 }
 assert.deepEqual(hero.inventory,{});
 assert.equal(maxHealth(hero),108);
 assert.equal(nextForgeRecipe(heroClass,3),null);
}

assert.equal(STORY.length,32);
assert.equal(CHAPTER_TWO.length,13);
assert.equal(CHAPTER_TWO[0].title,'Чужие имена');
assert.equal(CHAPTER_TWO.at(-1).title,'Тот, кого не было');
assert.deepEqual(CHAPTER_TWO.map(q=>[q.rewardGold,q.rewardXp]),[[275,200],[365,350],[265,240],[405,420],[285,280],[445,480],[305,320],[485,540],[325,360],[525,600],[345,400],[585,700],[425,640]]);
assert.deepEqual(CHAPTER_TWO.filter(q=>q.mob).map(q=>[q.mob,q.spot,q.goal]),[['bandit',2,12],['spirit',3,12],['golem',4,10],['spider',5,12],['bear',6,10],['leprechaun',7,12]]);
assert.match(HUNT_TRAVEL_LESSON[1],/бесплатно/);
for(const [stage,q] of STORY.entries()){
 if(!q.mob)continue;
 const save={quest:stage,questKills:q.goal-1};
 assert.equal(countStoryDefeat(save,'woodling'),false);
 assert.equal(save.questKills,q.goal-1);
 assert.equal(countStoryDefeat(save,q.mob),true);
}

assert.equal(CHAPTER_THREE.length,10);
assert.equal(CHAPTER_THREE[0].title,'Тень седьмого имени');
assert.equal(CHAPTER_THREE.at(-1).title,'Клятва без свидетеля');
assert.deepEqual(CHAPTER_THREE.map(q=>[q.rewardGold,q.rewardXp]),[[320,680],[480,760],[350,700],[360,720],[560,900],[400,780],[650,1050],[450,840],[720,1150],[550,1000]]);
assert.deepEqual(CHAPTER_THREE.filter(q=>q.mob).map(q=>[q.mob,q.spot,q.goal]),[['spirit',3,14],['golem',4,10],['bear',6,12],['leprechaun',7,15]]);
assert.match(CHAPTER_THREE[7].lines.at(-1),/к двадцатому уровню/i);
assert.match(CHAPTER_THREE.at(-1).lines.at(-1),/новую область/i);

assert.deepEqual(SANCTUARY_SEALS.map(x=>x.name),['Память','Отречение','Имя']);
assert.equal(SANCTUARY_AFTERMATH.length,5);
const sanctuary={storyTrack:'online',quest:STORY.length-1};
const [memory,renunciation,nameSeal]=SANCTUARY_SEALS;
assert.equal(sanctuaryUnlocked(sanctuary),false);
assert.equal(awakenSeal(sanctuary,0,memory.x,memory.y),false);
sanctuary.quest++;
assert.equal(sanctuaryUnlocked(sanctuary),true);
assert.equal(awakenSeal(sanctuary,1,renunciation.x,renunciation.y),false);
assert.equal(awakenSeal(sanctuary,0,0,0),false);
assert.equal(awakenSeal(sanctuary,0,memory.x,memory.y),true);
assert.equal(awakenSeal(sanctuary,0,memory.x,memory.y),false);
assert.equal(beginGuardian(sanctuary),null);
assert.equal(awakenSeal(sanctuary,1,renunciation.x,renunciation.y),true);
assert.equal(awakenSeal(sanctuary,2,nameSeal.x,nameSeal.y),true);
assert.equal(sealsAwake(sanctuary),3);
const trial=beginGuardian(sanctuary);
assert.equal(guardianAction(trial,'defend').player,95);
assert.deepEqual([guardianAction(trial,'attack').hp,guardianAction(trial,'spell').hp],[87,81]);
const blows=Array.from({length:3}).reduce(t=>guardianAction(t,'attack'),trial);
assert.equal(blows.player,45);
const defeated=Array.from({length:9}).reduce(t=>guardianAction(t,'attack'),trial);
assert.equal(defeated.result,'defeat');
const victory=Array.from({length:6}).reduce(t=>guardianAction(t,'spell'),trial);
assert.deepEqual([victory.result,victory.hp,victory.player],['victory',0,17]);
assert.equal(guardianAction(victory,'attack'),victory);
sanctuary.sanctuaryGuardian=true;
assert.equal(beginGuardian(sanctuary),null);

const fullTraveler={items:{},inventory:{steel:70,leather:50,cloth:40}};
const missingTraveler=['helmet','pants','boots','belt','neck','ear'];
for(const slot of missingTraveler){
 const id='traveler-'+slot;
 assert.ok(FORGE_RECIPES[id],id);
 assert.equal(craft(fullTraveler,id).ok,true,id);
 assert.equal(equip(fullTraveler,id,'mage').ok,true,id);
}
assert.deepEqual(equipmentResourceBonuses(fullTraveler),{maxHp:10,maxMp:15});
assert.equal(maxHealth(fullTraveler),110);
assert.equal(equipmentStats(fullTraveler,'mage').defense,9);
assert.equal(equipmentStats(fullTraveler,'mage',true).defense,10);
assert.equal(unequip(fullTraveler,'belt').ok,true);
assert.equal(maxHealth(fullTraveler),100);

const {storyPortrait}=await import('./solo-npc-portraits.js');
const svg=name=>decodeURIComponent(storyPortrait(name).split(',')[1]);
assert.match(svg('Элиана'),/<svg viewBox="0 0 100 120"/);
assert.match(svg('Арден · Наставник'),/ardenBg/);
assert.notEqual(svg('Элиана'),svg('Бакалейщик'));
assert.match(svg('Печать: Память'),/#6cd9ce/);
assert.match(svg('Печать: Отречение'),/#c7a0fa/);

const {rewardArt}=await import('./solo-reward-art.js');
for(const type of ['gold','xp']){
 assert.match(decodeURIComponent(rewardArt[type].split(',')[1]),/<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
}
assert.notEqual(rewardArt.gold,rewardArt.xp);

const {forgeCategories,forgeCategoryFor}=await import('./solo-crafting.js');
assert.deepEqual(forgeCategories.map(c=>c.name),['Броня','Оружие','Бижутерия']);
for(const recipe of Object.values(FORGE_RECIPES))assert.equal(forgeCategoryFor(recipe.slot),recipe.category);

const {collectionDefs,registerCollectionItem,collectionBonuses}=await import('./solo-collections.js');
assert.equal(collectionDefs.length,10);
const collector={items:{'traveler-helmet':1,'traveler-armor':1},equipment:{armor:'traveler-armor'}};
assert.equal(registerCollectionItem(collector,'start',0,'mage').ok,true);
assert.deepEqual(collectionBonuses(collector),{});
assert.equal(registerCollectionItem(collector,'start',1,'mage').reason,'needs-unequipped-item');
delete collector.equipment.armor;
assert.equal(registerCollectionItem(collector,'start',1,'mage').complete,true);
assert.equal(maxHealth(collector),120);
assert.deepEqual(collector.items,{});
assert.equal(registerCollectionItem(collector,'start',1,'mage').reason,'registered');
assert.equal(registerCollectionItem(collector,'master',0,'mage').reason,'enchant-unavailable');
