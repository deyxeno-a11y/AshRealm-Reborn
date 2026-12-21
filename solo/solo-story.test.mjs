// Guard the offline storyline against missing NPCs, unreachable objectives and broken dialogue wiring.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PROLOGUE,ARDEN_TUTORIAL,storyTrack,countPrologueDefeat} from './solo-story.js';
import {FORGE_MATERIALS,FORGE_RECIPES,nextForgeRecipe,craft,equip,maxHealth} from './solo-crafting.js';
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
assert.match(source,/q\.npc!==person\.name/);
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
assert.equal(countPrologueDefeat(wolfHunt,'boar'),false);
assert.equal(wolfHunt.questKills,0);
for(let i=1;i<=10;i++){
 assert.equal(countPrologueDefeat(wolfHunt,'wolf'),i===10);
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
