// node solo/solo-progression.test.mjs (Node 18+)
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
async function load(name){
 const src=await readFile(new URL(name,import.meta.url),'utf8');
 return import('data:text/javascript,'+encodeURIComponent(src));
}
const {grantLoot}=await load('./solo-inventory.js');
const {craft,equip,equipmentPower,RECIPES}=await load('./solo-crafting.js');
const {performAttack}=await load('./solo-combat.js');
for(const [type,id] of [['wolf','leather'],['boar','leather'],['woodling','wood'],['scrapper','steel'],['weaver','cloth']]){
 const bag={};assert.equal(grantLoot(bag,type).id,id);assert.equal(bag[id],10);
}
for(const [heroClass,weapon] of [['mage','travelerStaff'],['warrior','travelerSword'],['archer','travelerBow'],['necromancer','travelerScepter']]){
 const state={inventory:{leather:100,wood:100,steel:100,cloth:100},items:{},equipment:{}};
 assert.equal(craft(state,weapon).ok,true);
 assert.equal(equip(state,weapon,heroClass).ok,true);
 assert.equal(equipmentPower(state),RECIPES[weapon].power);
 assert.equal(equip(state,weapon,heroClass==='mage'?'warrior':'mage').ok,false);
 assert.equal(craft(state,'travelerVest').ok,true);
 assert.equal(equip(state,'travelerVest',heroClass).ok,true);
 assert.equal(equipmentPower(state),8);
 const mob={type:'wolf',x:0,y:0,hp:25,max:25};
 const cooldowns={};
 const hit=performAttack({heroClass,skillIndex:0,mobs:[mob],hero:{x:0,y:0,hp:50},now:10000,cooldowns});
 assert.equal(hit.ok,true);assert.equal(hit.killed.length,1);
 assert.equal(performAttack({heroClass,skillIndex:0,mobs:[{x:0,y:0,hp:50}],hero:{x:0,y:0},now:10001,cooldowns}).reason,'cooldown');
}
console.log('Solo progression tests passed');
