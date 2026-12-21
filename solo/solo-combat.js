import {archerAttackMultiplier,hunterMarkActive,HUNTER_MARK,windStepActive,WIND_STEP,archerManaCost,archerAdvancedBuffActive,ARCHER_ADVANCED_BUFFS} from './solo-archer-skills.js';
import {warriorAttackMultiplier} from './solo-warrior-skills.js';
import {flameSealActive,FLAME_SEAL,etherStepActive,ETHER_STEP,BLUE_MAGE_BUFFS,blueMageBuffActive} from './solo-mage-buffs.js';
// Self-contained combat rules for AshRealm Solo; no network dependencies.
export const SKILLS = Object.freeze({
 mage:[{id:'bolt',name:'Пепельная стрела',damage:25,range:240,cooldown:2200,mana:8},{id:'vortex',name:'Огненный вихрь',damage:38,range:155,cooldown:6500,area:true,mana:15}],
 warrior:[{id:'slash',name:'Тяжёлый удар',damage:29,range:100,cooldown:2500},{id:'sweep',name:'Круговой удар',damage:23,range:115,cooldown:6000,area:true}],
 archer:[{id:'shot',name:'Прицельный выстрел',damage:27,range:280,cooldown:2300},{id:'rain',name:'Дождь стрел',damage:22,range:260,cooldown:7000,area:true},{id:'wind-arrow',name:'Стрела ветра',damage:20,range:330,cooldown:5000,mana:8},{id:'arrow-fan',name:'Веер стрел',damage:14,range:300,cooldown:5000,mana:8,area:true,maxTargets:3,coneDegrees:70},{id:'suppress-arrow',name:'Подавляющая стрела',damage:20,range:330,cooldown:30000,mana:25,silenceMs:3000},{id:'arrow-hurricane',name:'Ураган стрел',damage:26,range:330,cooldown:10000,mana:26,area:true,maxTargets:5,coneDegrees:100,bleedFraction:.18,bleedTicks:3},{id:'binding-arrow',name:'Сковывающая стрела',damage:24,range:330,cooldown:18000,mana:30,rootMs:3000},{id:'dispel-arrow',name:'Рассеивающая стрела',damage:20,range:330,cooldown:30000,mana:25,dispel:true}],
 necromancer:[{id:'curse',name:'Тёмный сгусток',damage:24,range:220,cooldown:2300},{id:'drain',name:'Похищение жизни',damage:19,range:185,cooldown:6500,heal:12}]
});
export const BASIC = Object.freeze({mage:{damage:12,range:210,cooldown:900},warrior:{damage:15,range:90,cooldown:800},archer:{damage:13,range:250,cooldown:850},necromancer:{damage:12,range:205,cooldown:950}});
export const MAX_SKILL_RANK=10;
export function skillRank(hero,id){
 const rank=hero.skillRanks?.[id];
 return Number.isInteger(rank)?Math.min(MAX_SKILL_RANK,Math.max(1,rank)):1;
}
export function skillStats(def,rank){
 const multiplier=1+(rank-1)*.07;
 return {...def,damage:Math.round(def.damage*multiplier),heal:def.heal?Math.round(def.heal*multiplier):0};
}
export function skillUpgradeCost(rank){
 return rank>=MAX_SKILL_RANK?null:25*rank;
}
export function upgradeSkill(hero,heroClass,id){
 const def=SKILLS[heroClass]?.find(skill=>skill.id===id);
 if(!def)return {ok:false,reason:'unknown-skill'};
 const rank=skillRank(hero,id),cost=skillUpgradeCost(rank);
 if(cost===null)return {ok:false,reason:'max-rank'};
 if(!Number.isSafeInteger(hero.gold)||hero.gold<cost)return {ok:false,reason:'gold'};
 hero.gold-=cost;
 hero.skillRanks={...hero.skillRanks,[id]:rank+1};
 return {ok:true,rank:rank+1,cost};
}
export function nearestMob(mobs,x,y,range=Infinity){
 return mobs.filter(m=>m.hp>0&&Math.hypot(m.x-x,m.y-y)<=range).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]||null;
}
export function performAttack({heroClass,skillIndex=-1,mobs,hero,now,cooldowns,attackBonus=0,preferredTarget=null,maxHp=100}){
 const base=skillIndex<0?BASIC[heroClass]:SKILLS[heroClass]?.[skillIndex];
 if(!base)return {ok:false,reason:'unknown-skill'};
 const id=skillIndex<0?'basic':base.id;
 const def=skillIndex<0?base:skillStats(base,skillRank(hero,id));
 if(now<(cooldowns[id]||0))return {ok:false,reason:'cooldown'};
 const target=preferredTarget&&mobs.includes(preferredTarget)&&preferredTarget.hp>0&&Math.hypot(preferredTarget.x-hero.x,preferredTarget.y-hero.y)<=def.range?preferredTarget:nearestMob(mobs,hero.x,hero.y,def.range);
 if(!target)return {ok:false,reason:'out-of-range'};
 const manaCost=skillIndex>=0?(heroClass==='mage'?Math.ceil((def.mana||0)*(hero.archmageWillLearned?.90:1)):heroClass==='archer'?archerManaCost(hero,def.mana||0):0):0;
 if(manaCost&&Number.isFinite(hero.mp)&&hero.mp<manaCost)return {ok:false,reason:'mana'};
 const victims=def.coneDegrees?mobs.filter(m=>{if(m.hp<=0)return false;const dx=m.x-hero.x,dy=m.y-hero.y,dist=Math.hypot(dx,dy);if(dist>def.range||dist===0)return false;const tx=target.x-hero.x,ty=target.y-hero.y;return (dx*tx+dy*ty)/(dist*Math.hypot(tx,ty))>=Math.cos(def.coneDegrees*Math.PI/360);}).slice(0,def.maxTargets||3):def.area?mobs.filter(m=>m.hp>0&&Math.hypot(m.x-target.x,m.y-target.y)<85):[target];
 const mageMultiplier=heroClass==='mage'?
  (flameSealActive(hero)?FLAME_SEAL.damageMultiplier:1)*
  (hero.etherCoreLearned?1.10:1)*
  (hero.flameDominion3Learned?1.22:1)*
  (hero.flameMasterLearned&&def.area?1.15:1):1;
 const critChance=heroClass==='mage'&&blueMageBuffActive(hero,BLUE_MAGE_BUFFS['Магическое превосходство'])?.10:heroClass==='archer'&&archerAdvancedBuffActive(hero,'Соколиный глаз')?ARCHER_ADVANCED_BUFFS['Соколиный глаз'].critBonus:0;
 const damagePerHit=Math.round((def.damage+attackBonus)*mageMultiplier*(heroClass==='warrior'?warriorAttackMultiplier(hero,!!def.area):heroClass==='archer'?archerAttackMultiplier(hero,!!def.area)*(hero.archerWindDominion3Learned?1.22:1)*(hunterMarkActive(hero)?HUNTER_MARK.damageMultiplier:1):1)*(critChance&&Math.random()<critChance?1.5:1));
 const killed=[],hits=[];
 for(const mob of victims){
  const extra=heroClass==='mage'&&hero.ashResonanceLearned&&Math.random()<.15?Math.round((def.damage+attackBonus)*.35):0;
  if(heroClass==='mage'&&hero.ashSilenceLearned&&Math.random()<.12)mob.silencedUntil=Date.now()+2000;
  if(heroClass==='archer'&&hero.archerSilentWindLearned&&Math.random()<.12)mob.silencedUntil=Date.now()+2000;
  const archerExtra=heroClass==='archer'&&hero.archerWindEchoLearned&&Math.random()<.15?Math.round((def.damage+attackBonus)*.35):0;
  const warriorExtra=heroClass==='warrior'&&hero.warriorEchoStrikeLearned&&Math.random()<.15?Math.round((def.damage+attackBonus)*.35):0;
  if(def.dispel){mob.buffUntil=0;mob.buffs=[];mob.castingUntil=0;mob.castUntil=0;mob.castInterruptedAt=Date.now();}
  if(def.silenceMs)mob.silencedUntil=Date.now()+def.silenceMs;
  if(def.rootMs&&!mob.boss&&!mob.isBoss)mob.rootedUntil=Date.now()+def.rootMs;
  if(def.bleedTicks){mob.bleedUntil=Date.now()+def.bleedTicks*1000;mob.bleedDamage=Math.max(1,Math.round((def.damage+attackBonus)*def.bleedFraction));mob.bleedNextAt=Date.now()+1000;}
  const total=damagePerHit+extra+warriorExtra+archerExtra,damage=Math.min(mob.hp,total);
  hits.push({mob,damage});mob.hp=Math.max(0,mob.hp-total);
  if(mob.hp===0){mob.respawn=now+(mob.respawnMs??5000);killed.push(mob);}
 }
 if(manaCost&&Number.isFinite(hero.mp))hero.mp-=manaCost;
 const castSpeed=heroClass==='mage'?
  (etherStepActive(hero)?ETHER_STEP.speedMultiplier:1)*
  (blueMageBuffActive(hero,BLUE_MAGE_BUFFS['Резонанс эфира'])?1+BLUE_MAGE_BUFFS['Резонанс эфира'].castSpeedBonus:1):1;
 const attackSpeed=heroClass==='archer'?(windStepActive(hero)?WIND_STEP.speedMultiplier:1)*(archerAdvancedBuffActive(hero,'Попутный ветер')?ARCHER_ADVANCED_BUFFS['Попутный ветер'].attackSpeedMultiplier:1):1;
 cooldowns[id]=now+Math.round(def.cooldown/castSpeed/attackSpeed);
 if(def.heal)hero.hp=Math.min(maxHp,(hero.hp||0)+def.heal);
 return {ok:true,id,target,victims,hits,killed,cooldown:def.cooldown};
}

export function receiveDamage(base,defense){
 return Math.max(1,base-defense);
}

export function tickBleeding(mobs,now=Date.now()){
 const killed=[],hits=[];
 for(const mob of mobs){
  if(!(mob.hp>0)||!(mob.bleedNextAt>0))continue;
  const end=mob.bleedUntil||0;
  while(mob.hp>0&&mob.bleedNextAt<=now&&mob.bleedNextAt<=end){
   const damage=Math.min(mob.hp,mob.bleedDamage||0);
   mob.hp=Math.max(0,mob.hp-damage);hits.push({mob,damage});
   mob.bleedNextAt+=1000;
   if(mob.hp===0){mob.respawn=now+(mob.respawnMs??5000);killed.push(mob);}
  }
  if(mob.bleedNextAt>end)mob.bleedNextAt=0;
 }
 return {hits,killed};
}
