import {RECIPES,craft,equip,equipmentPower} from './solo-crafting.js';
import {ITEMS,normalizeInventory,grantLoot} from './solo-inventory.js';
import {SKILLS,BASIC,nearestMob,performAttack} from './solo-combat.js';
import {drawLegacyMage} from '../legacy-mage.js';
import {drawLegacyWarrior} from '../reborn-warrior.js';
import {drawLegacyArcher} from '../reborn-archer.js';
import {drawNecromancerModel} from '../reborn-necromancer.js';
'use strict';
(()=>{
const api=window.AshRealmSoloStorage, profile=api.activeProfile();
if(!profile){location.replace('./index.html');return;}
const canvas=document.getElementById('world'),ctx=canvas.getContext('2d');
const saved=api.loadCharacter(profile.id)?.state;
const state=saved&&saved.version===1?saved:{version:1,x:480,y:340,level:1,xp:0,gold:0,hp:100,kills:0};
state.inventory=normalizeInventory(state.inventory);
const mobs=[{type:'wolf',x:190,y:200,hp:35,max:35},{type:'wolf',x:750,y:250,hp:35,max:35},{type:'wolf',x:260,y:570,hp:35,max:35},{type:'wolf',x:720,y:550,hp:35,max:35},{type:'woodling',x:470,y:135,hp:42,max:42},{type:'scrapper',x:840,y:430,hp:48,max:48},{type:'weaver',x:115,y:435,hp:40,max:40}];
const cooldowns={};const keys=new Set();let target=null,auto=false,last=performance.now(),lastAttack=0,lastSave=0,attackAnimation=0,facing=1,moving=false;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function save(){try{api.saveCharacter(profile.id,{...state});document.getElementById('status').textContent='Сохранено локально';}catch(error){document.getElementById('status').textContent='Ошибка сохранения: '+error.message;}}
function attack(now,skillIndex=-1){
 const result=performAttack({heroClass:profile.heroClass,skillIndex,mobs,hero:state,now,cooldowns});
 if(!result.ok)return result;
 lastAttack=now;attackAnimation=now;
 for(const mob of result.killed){
   state.kills++;state.gold+=5;state.xp+=25;
   const loot=grantLoot(state.inventory,mob.type);
   if(loot)document.getElementById('status').textContent='Добыча: '+ITEMS[loot.id].name+' ×'+loot.count;
   while(state.xp>=state.level*100){state.xp-=state.level*100;state.level++;state.hp=100;}
 }
 return result;
}
function renderInventory(){
 const panel=document.getElementById('inventoryPanel');
 panel.replaceChildren();
 for(const [id,count] of Object.entries(state.inventory)){
  const line=document.createElement('div');
  line.textContent=ITEMS[id].name+' ×'+count;
  panel.append(line);
 }
 if(!panel.childElementCount)panel.textContent='Пусто';
}
function renderCrafting(){
 const panel=document.getElementById('craftPanel');panel.replaceChildren();
 const power=document.createElement('div');power.textContent='Сила экипировки: '+equipmentPower(state);panel.append(power);
 for(const [id,recipe] of Object.entries(RECIPES)){
  const line=document.createElement('div');line.style.cssText='border-top:1px solid #766443;padding:6px 0';
  const label=document.createElement('div');
  label.textContent=recipe.name+' · '+recipe.category+' · '+Object.entries(recipe.materials).map(([m,n])=>ITEMS[m].name+' '+n).join(', ');
  line.append(label);
  const make=document.createElement('button');make.textContent='Создать';make.onclick=()=>{
   const result=craft(state,id);
   document.getElementById('status').textContent=result.ok?'Создано: '+recipe.name:'Не хватает материалов';
   renderCrafting();save();
  };line.append(make);
  if((state.items?.[id]||0)>0){
   const wear=document.createElement('button');wear.textContent=state.equipment?.[recipe.slot]===id?'Надето':'Надеть';wear.disabled=state.equipment?.[recipe.slot]===id;
   wear.onclick=()=>{const result=equip(state,id,profile.heroClass);document.getElementById('status').textContent=result.ok?'Надето: '+recipe.name:'Не подходит классу';renderCrafting();if(result.ok)save();};
   line.append(wear);
  }
  panel.append(line);
 }
}
function renderSkills(now){
 const panel=document.getElementById('skillButtons');
 for(const button of panel.children){
   const index=Number(button.dataset.skill);
   const def=SKILLS[profile.heroClass][index];
   const remaining=Math.max(0,(cooldowns[def.id]||0)-now);
   button.disabled=remaining>0;
   button.textContent=def.name+(remaining?' ('+(remaining/1000).toFixed(1)+'с)':'');
 }
}

function render(){
const w=canvas.width,h=canvas.height,scale=Math.min(w/960,h/680);
ctx.fillStyle='#243b31';ctx.fillRect(0,0,w,h);
ctx.save();ctx.translate((w-960*scale)/2,(h-680*scale)/2);ctx.scale(scale,scale);
ctx.fillStyle='#3a5140';ctx.fillRect(0,0,960,680);
ctx.fillStyle='#6e6851';ctx.beginPath();ctx.ellipse(480,340,155,115,0,0,Math.PI*2);ctx.fill();
ctx.strokeStyle='#c4a36c';ctx.lineWidth=3;ctx.strokeRect(25,25,910,630);
for(const m of mobs){if(m.hp<=0)continue;ctx.fillStyle=({wolf:'#6c6255',woodling:'#49784b',scrapper:'#777f8a',weaver:'#a58a66'})[m.type];ctx.beginPath();ctx.ellipse(m.x,m.y,23,15,0,0,7);ctx.fill();ctx.fillStyle='#dfb88b';ctx.font='13px sans-serif';ctx.fillText(({wolf:'Волк',woodling:'Лесовик',scrapper:'Сборщик',weaver:'Ткач'})[m.type],m.x-22,m.y-25);ctx.fillStyle='#a32e31';ctx.fillRect(m.x-20,m.y-20,40*m.hp/m.max,4);}
ctx.save();ctx.translate(state.x,state.y);ctx.scale(.72,.72);
const seconds=performance.now()/1000,casting=performance.now()-attackAnimation<650,phase=Math.min(1,(performance.now()-attackAnimation)/650);
try{
 switch(profile.heroClass){
 case 'mage':drawLegacyMage(ctx,seconds,casting,facing,null,null,null,{moving,stride:seconds*9});break;
 case 'warrior':drawLegacyWarrior(ctx,seconds,casting,facing,moving,1,phase);break;
 case 'archer':drawLegacyArcher(ctx,seconds,casting,facing,moving,0,phase);break;
 case 'necromancer':drawNecromancerModel(ctx,{time:seconds,cast:casting?phase:0,castProgress:phase,skill:-1,cityPose:{moving,stride:seconds*9}});break;
 }
}catch(err){ctx.fillStyle='#e2c28b';ctx.fillRect(-12,-35,24,45);if(!window.soloRigError){window.soloRigError=err;console.error('Solo rig:',err);}}
ctx.restore();ctx.restore();
document.getElementById('identity').textContent=profile.nickname+' · '+profile.heroClass;
document.getElementById('stats').textContent='Ур. '+state.level+' · HP '+state.hp+' · XP '+state.xp+' · Золото '+state.gold+' · Побед '+state.kills+' · БМ '+equipmentPower(state);
}
function frame(now){
const dt=Math.min((now-last)/1000,.05);last=now;
let dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
let dy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
if(target&&!dx&&!dy){dx=target.x-state.x;dy=target.y-state.y;if(Math.hypot(dx,dy)<8){target=null;dx=dy=0;}}
if(auto&&!dx&&!dy){const mob=mobs.filter(m=>m.hp>0).sort((a,b)=>Math.hypot(a.x-state.x,a.y-state.y)-Math.hypot(b.x-state.x,b.y-state.y))[0];if(mob){dx=mob.x-state.x;dy=mob.y-state.y;if(Math.hypot(dx,dy)<BASIC[profile.heroClass].range*.75)dx=dy=0;const skill=SKILLS[profile.heroClass].findIndex(s=>now>=(cooldowns[s.id]||0)&&Math.hypot(mob.x-state.x,mob.y-state.y)<=s.range);if(skill>=0)attack(now,skill);else attack(now);}}
const len=Math.hypot(dx,dy);moving=len>0;if(len){if(Math.abs(dx)>1)facing=dx>0?1:-1;state.x=clamp(state.x+dx/len*150*dt,35,925);state.y=clamp(state.y+dy/len*150*dt,35,645);}
for(const mob of mobs)if(mob.hp<=0&&now>=mob.respawn)mob.hp=mob.max;
if(now-lastSave>10000){save();lastSave=now;}
render();renderSkills(now);if(!document.getElementById('inventoryPanel').hidden)renderInventory();requestAnimationFrame(frame);
}
function resize(){const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);}
addEventListener('resize',resize);resize();
addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();if(e.key===' ')attack(performance.now());});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown',e=>{const scale=Math.min(canvas.width/960,canvas.height/680);const x=e.offsetX*canvas.width/canvas.clientWidth,y=e.offsetY*canvas.height/canvas.clientHeight;target={x:clamp((x-(canvas.width-960*scale)/2)/scale,35,925),y:clamp((y-(canvas.height-680*scale)/2)/scale,35,645)};});
document.getElementById('attack').onclick=()=>attack(performance.now());
const skillButtons=document.getElementById('skillButtons');
SKILLS[profile.heroClass].forEach((skill,index)=>{
 const button=document.createElement('button');button.type='button';button.dataset.skill=index;button.textContent=skill.name;
 button.onclick=()=>attack(performance.now(),index);skillButtons.append(button);
});
document.getElementById('auto').onclick=()=>{auto=!auto;document.getElementById('auto').textContent='Авто: '+(auto?'вкл.':'выкл.');};
document.getElementById('save').onclick=save;
document.getElementById('craftToggle').onclick=()=>{const panel=document.getElementById('craftPanel');panel.hidden=!panel.hidden;if(!panel.hidden)renderCrafting();};
document.getElementById('inventoryToggle').onclick=()=>{const panel=document.getElementById('inventoryPanel');panel.hidden=!panel.hidden;if(!panel.hidden)renderInventory();};
addEventListener('pagehide',save);
requestAnimationFrame(frame);
})();
