// Node-only contract smoke test for the browser story simulator.
// Does not touch real player accounts or claim to test live quest transitions.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'..','story-test-runner.js'),'utf8');
const skill=(i)=>({id:i,name:'Skill '+i,description:'150% магического урона одной цели',type:'Активное',level:1,price:0,cooldown:2,mpCost:1});
const classes=Object.fromEntries(['mage','necromancer','warrior','archer'].map(k=>[k,Array.from({length:9},(_,i)=>skill(i))]));
const quests=[{stage:0,title:'Start',objective:'Talk',combat:null},{stage:1,title:'Fight',objective:'Defeat wolves',combat:{kind:'wolf',spot:0,count:2}}];
async function simulate(monsterDamage=1){
 const elements=new Map();
 const panel={style:{},innerHTML:'',addEventListener(){},querySelectorAll(){return[]},querySelector(id){if(!elements.has(id))elements.set(id,{textContent:'',onclick:null,style:{}});return elements.get(id)},remove(){}};
 const document={body:{appendChild(){}},createElement(){return panel}};
 const window={rebornTestQuestData:()=>({quests}),rebornTestHeroData:()=>({class:'mage',level:1,hp:120,mp:120,magic:80,physical:10,pdef:8,mdef:8,crit:5,accuracy:100,evasion:0,wis:11,vit:7}),rebornTestMonsterData:()=>[{kind:'wolf',hp:60,damage:monsterDamage,level:1,ranged:false}],rebornTestEconomyData:()=>({rewards:[{gold:100,xp:30},{gold:100,xp:30}],classes}),dispatchEvent(){}};
 const ctx={window,document,console,Date,Math,CustomEvent:class{constructor(name,options){this.type=name;this.detail=options.detail}},setTimeout:()=>0,clearTimeout:()=>{},Blob:class{},URL:{createObjectURL:()=>'',revokeObjectURL(){}},Promise};
 vm.runInNewContext(source,ctx,{filename:'story-test-runner.js',timeout:1000});
 const report=await window.rebornStoryTest.run();
 return JSON.parse(JSON.stringify(report));
}
(async()=>{
 const a=await simulate(),b=await simulate();
 assert.equal(a.status,'simulated-complete');
 assert.equal(a.quests,2);
 assert.equal(a.kills,2);
 assert.equal(a.verifiedFullPlaythrough,false);
 assert.equal(a.questResults.length,2);
 assert.deepEqual(a.questResults,b.questResults,'same seed and fixture must produce same results');
 const blocked=await simulate(10000);
 assert.equal(blocked.status,'blocked');
 assert.equal(blocked.quests,1,'must not award quest on lethal encounter');
 assert.equal(blocked.questResults[1].status,'blocked');
 console.log('PASS: deterministic simulated combat, quest metrics and blocked encounter');
})().catch(e=>{console.error(e);process.exitCode=1});
