// Guard the offline storyline against missing NPCs, unreachable objectives and broken dialogue wiring.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('./solo-world.js',import.meta.url),'utf8');
const html=await readFile(new URL('./world.html',import.meta.url),'utf8');
const match=source.match(/const quests=(\[[^;]+\]);/);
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
