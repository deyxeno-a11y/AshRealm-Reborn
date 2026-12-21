// Run: node tests/combat-characteristics.cjs
// Tests real functions extracted from the monolithic Reborn client; no account or save touched.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const source = fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
function between(a,b) {
  const start=source.indexOf(a), end=source.indexOf(b,start+1);
  assert.ok(start>=0 && end>start, a); return source.slice(start,end);
}
const body = between('function rebornOutgoing(', 'function mageAbsorb(');
const hero={}; let roll=.99;
const math=Object.create(Math);math.random=()=>roll;
const window={rebornStats:{accuracy:100,magicAccuracy:0,physicalAccuracy:0,crit:0,physical:34,magic:34,defense:0,pdef:0,mdef:0,damageReduction:0,skillResistance:0,block:0,skillDamage:15},rebornClass:'mage',rebornSkillLearned:()=>false,rebornCombatText:()=>{}};
const combat = new Function('window','hero','Math','performance','rebornSoulConsume','archerBuffActive','warriorBuffActive','mageAbsorb',body+';return {out:rebornOutgoing,incoming:rebornIncoming}')(window,hero,math,{now:()=>1000},()=>1,()=>false,()=>false,v=>Math.round(v));
for(const k of ['warrior','archer','mage','necromancer']){
  window.rebornClass=k; const target={pdef:0,mdef:0,evasion:0};
  assert.equal(combat.out(target,100,null,false),100,k+' auto attack');
  assert.equal(combat.out(target,100,null,true),115,k+' active skill');
  const proof={};assert.equal(combat.out(target,100,proof,true),115);assert.equal(proof.skill,true);
  window.rebornStats.block=100;assert.equal(combat.incoming(100),50,k+' block');
  window.rebornStats.block=0;assert.equal(combat.incoming(100),100,k+' no block');
  window.rebornStats.damageReduction=20;window.rebornStats.block=100;assert.equal(combat.incoming(100),40);
  window.rebornStats.damageReduction=0;window.rebornStats.block=0;
}
window.rebornStats.block=50;roll=.49;assert.equal(combat.incoming(100),50);roll=.51;assert.equal(combat.incoming(100),100);
window.rebornStats.skillResistance=100;assert.equal(combat.incoming(100,true,true),0);
const resourceCode=between('function updateResources(', 'window.rebornTestWolfTP=');
const bars=[{style:{},nextElementSibling:{}},{style:{},nextElementSibling:{}}];
const resources=new Function('window','hero','document','autoItems','archerBuffActive','localStorage', `let resourceTick=1000,potionOwner='id',potionNext=0,worldMP=20,deathFx=false;
${resourceCode}; return {tick:updateResources,mp:()=>worldMP,dead:()=>{deathFx=true}}`)(window,hero,{getElementById:()=>bars[0],querySelector:()=>bars[1]},()=>[],()=>false,{getItem:()=>null});
window.rebornCharacterId='id';window.rebornClass='warrior';window.rebornStats={hp:100,mp:100,v:[0,0,0,10,0,10],hpRegenBonus:3,mpRegenBonus:2};hero.hp=20;
resources.tick(2000);assert.equal(hero.hp,25);assert.equal(resources.mp(),27);
hero.hp=99;resources.tick(3000);assert.equal(hero.hp,100);
hero.hp=0;resources.dead();const mp=resources.mp();resources.tick(4000);assert.equal(hero.hp,0);assert.equal(resources.mp(),mp);
console.log('PASS: all four classes, skill vs auto, block boundaries, damage reduction, skill resistance, HP/MP rates, caps, death.');
