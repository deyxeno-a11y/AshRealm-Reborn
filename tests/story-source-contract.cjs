'use strict';
// Verify actual story chapters and monster catalog embedded in the shipped game.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function readArray(prefix){
 const at=html.indexOf(prefix);assert(at>=0,'Missing '+prefix);
 const from=at+prefix.length;let depth=0,quote='',escape=false,end=-1;
 for(let i=from;i<html.length;i++){
  const c=html[i];
  if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c===quote)quote='';continue}
  if(c==='"'||c==="'"){quote=c;continue}
  if(c==='[')depth++;
  if(c===']'&&--depth===0){end=i+1;break}
 }
 assert(end>from,'Unterminated '+prefix);
 return vm.runInNewContext('('+html.slice(from,end)+')',{},{timeout:1000});
}
const two=readArray('const chapterTwo='),three=readArray('const chapterThree='),spots=readArray('const huntSpotDefs=');
const monsterKinds=new Set(spots.map(s=>s[0]));
const quests=[...two,...three];let fights=0,requiredKills=10;
assert(quests.length>=20,'Story unexpectedly short');
assert(monsterKinds.has('wolf'),'Tutorial wolf missing');
for(const [i,q] of quests.entries()){
 assert(typeof q.title==='string'&&q.title.trim(),'Missing title in story quest '+i);
 assert(typeof q.objective==='string'&&q.objective.trim(),'Missing objective in story quest '+i);
 assert(Number.isFinite(q.gold)&&q.gold>=0,'Invalid gold reward '+q.title);
 assert(Number.isFinite(q.xp)&&q.xp>=0,'Invalid XP reward '+q.title);
 if(q.npc==='fight'){
  fights++;
  assert(monsterKinds.has(q.kind),'Unknown combat monster '+q.kind+' in '+q.title);
  assert(Number.isInteger(q.count)&&q.count>0,'Invalid kill count '+q.title);
  assert(Number.isInteger(q.spot)&&q.spot>=0&&q.spot<spots.length,'Invalid spot '+q.title);
  requiredKills+=q.count;
 }
}
const all=[...spots.map(s=>s[0])];assert(new Set(all).size===all.length,'Duplicate monster kind');
console.log('PASS: '+(quests.length+9)+' story quests, '+fights+' chapter fights, '+requiredKills+' required kills, '+spots.length+' monster definitions');
