// Offline port of the original necromancer beginner skill catalogue.
export const NECRO_SKILLS=Object.freeze({
 'Призыв скелетов':{flag:'necroSkeletons',level:1,price:100,mana:12,cooldownMs:10000},
 'Приказ: уничтожить':{flag:'necroDestroy',level:1,price:200,mana:8,cooldownMs:7000},
 'Проклятие слабости':{flag:'necroWeakness',level:1,price:750,mana:8,cooldownMs:12000},
 'Переливание жизни':{flag:'necroLifeTransfer',level:1,price:1000,mana:12,cooldownMs:15000},
 'Могильные оковы':{flag:'necroGraveBind',level:1,price:1500,mana:10,cooldownMs:20000},
 'Воля хозяина':{flag:'necroMasterWill',level:1,price:2000,mana:16,cooldownMs:60000}
});
export function buyNecroSkill(state,name){
 const def=NECRO_SKILLS[name];if(!def)return {ok:false,reason:'unknown-skill'};
 if(state[def.flag+'Learned'])return {ok:false,reason:'already-learned'};
 if((state.level||1)<def.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<def.price)return {ok:false,reason:'gold'};
 state.gold-=def.price;state[def.flag+'Learned']=true;return {ok:true};
}
export function castNecroSkill(state,name,{target=null,maxHp=100,now=Date.now()}={}){
 const def=NECRO_SKILLS[name];if(!def)return {ok:false,reason:'unknown-skill'};
 if(!state[def.flag+'Learned'])return {ok:false,reason:'unlearned'};
 if(now<(state[def.flag+'CooldownUntil']||0))return {ok:false,reason:'cooldown'};
 if(!Number.isFinite(state.mp)||state.mp<def.mana)return {ok:false,reason:'mana'};
 const summons=Array.isArray(state.necroSummons)?state.necroSummons:[];
 if(['Приказ: уничтожить','Проклятие слабости','Могильные оковы'].includes(name)&&(!target||!(target.hp>0)))return {ok:false,reason:'target'};
 if(name==='Приказ: уничтожить'&&!summons.some(s=>s.hp>0))return {ok:false,reason:'no-summons'};
 if(name==='Переливание жизни'&&state.hp>=maxHp&&!summons.some(s=>s.hp>0&&s.hp<s.maxHp)&&!(state.necroGhosts||[]).some(s=>s.hp>0&&s.hp<s.maxHp)&&!(state.necroGolem?.hp>0&&state.necroGolem.hp<state.necroGolem.maxHp))return {ok:false,reason:'full-health'};
 state.mp-=def.mana;state[def.flag+'CooldownUntil']=now+def.cooldownMs;
 switch(name){
 case 'Призыв скелетов':
  state.necroSummons=[{kind:'warrior',hp:40,maxHp:40},{kind:'warrior',hp:40,maxHp:40}];
  if(state.necroArchersLearned)state.necroSummons.push({kind:'warrior',hp:40,maxHp:40});
  break;
 case 'Приказ: уничтожить':{
  const damage=Math.round(summons.filter(s=>s.hp>0).length*12*.45);
  target.hp=Math.max(0,target.hp-damage);
  return {ok:true,damage,hits:[{mob:target,damage}],killed:target.hp===0?[target]:[]};
 }
 case 'Проклятие слабости':target.necroWeaknessUntil=now+15000;break;
 case 'Переливание жизни':
  state.hp=Math.min(maxHp,state.hp+Math.ceil(maxHp*.08));
  for(const s of [...summons,...(state.necroGhosts||[]),...(state.necroGolem?[state.necroGolem]:[])])if(s.hp>0)s.hp=Math.min(s.maxHp,s.hp+Math.ceil(s.maxHp*.15));
  break;
 case 'Могильные оковы':if(!target.boss&&!target.isBoss)target.rootedUntil=now+2000;break;
 case 'Воля хозяина':state.necroMasterWillUntil=now+300000;break;
 }
 return {ok:true};
}
export function necroSummonDamage(state,now=Date.now()){
 const summons=(state.necroSummons||[]).filter(s=>s.hp>0);
 return (summons.length+(state.necroGhosts||[]).filter(s=>s.hp>0).length+(state.necroGolem?.hp>0?1:0))*12*(now<(state.necroMasterWillUntil||0)?1.1:1)*(state.necroLordOfDead3Learned?1.22:state.necroDominionLearned?1.1:1)*(now<(state.necroDeathLegionUntil||0)?1.2:1);
}

export function tickNecroSummons(state,mobs,now=Date.now()){
 if(!((state.necroSummons||[]).some(s=>s.hp>0)||(state.necroGhosts||[]).some(s=>s.hp>0)||state.necroGolem?.hp>0)||now<(state.necroSummonAttackUntil||0))return {hits:[],killed:[]};
 const target=mobs.filter(m=>m.hp>0&&Math.hypot(m.x-state.x,m.y-state.y)<=230).sort((a,b)=>Math.hypot(a.x-state.x,a.y-state.y)-Math.hypot(b.x-state.x,b.y-state.y))[0];
 if(!target)return {hits:[],killed:[]};
 const bonus=now<(target.necroDoomUntil||0)?1.2:now<(target.necroWeaknessUntil||0)?1.1:1;
 const damage=Math.max(1,Math.round(necroSummonDamage(state,now)*bonus));
 const dealt=Math.min(target.hp,damage);target.hp=Math.max(0,target.hp-damage);
 state.necroSummonAttackUntil=now+Math.round(2000/(state.necroTirelessLearned?1.15:1)/(now<(state.necroDeathLegionUntil||0)?1.15:1));
 if(target.hp===0&&state.necroSoulHarvestLearned){state.hp=Math.min(state.necroMaxHp||100,(state.hp||0)+Math.ceil((state.necroMaxHp||100)*.03));for(const summon of [...(state.necroSummons||[]),...(state.necroGhosts||[]),...(state.necroGolem?[state.necroGolem]:[])])if(summon.hp>0)summon.hp=Math.min(summon.maxHp,summon.hp+Math.ceil(summon.maxHp*.05));}
 if(target.hp===0)target.respawn=(typeof performance!=='undefined'?performance.now():now)+(target.respawnMs??5000);
 return {hits:[{mob:target,damage:dealt}],killed:target.hp===0?[target]:[]};
}

export const NECRO_ADVANCED=Object.freeze({
 'Призыв скелетов-лучников':{flag:'necroArchers',level:20,price:5000,mana:16,cooldownMs:10000},
 'Господство над нежитью':{flag:'necroDominion',level:22,price:6500,passive:true},
 'Приказ: резня':{flag:'necroSlaughter',level:24,price:8000,mana:14,cooldownMs:10000},
 'Проклятие истощения':{flag:'necroExhaustion',level:26,price:10000,mana:12,cooldownMs:18000},
 'Неутомимая нежить':{flag:'necroTireless',level:28,price:12000,passive:true},
 'Жатва душ':{flag:'necroSoulHarvest',level:30,price:14000,passive:true},
 'Единство душ':{flag:'necroSoulUnity',level:32,price:16000,passive:true}
});
export function buyNecroAdvanced(state,name){
 const def=NECRO_ADVANCED[name];if(!def)return {ok:false,reason:'unknown-skill'};
 if(state[def.flag+'Learned'])return {ok:false,reason:'already-learned'};
 if((state.level||1)<def.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<def.price)return {ok:false,reason:'gold'};
 state.gold-=def.price;state[def.flag+'Learned']=true;return {ok:true};
}
export function castNecroAdvanced(state,name,{target=null,mobs=[],now=Date.now()}={}){
 const def=NECRO_ADVANCED[name];if(!def)return {ok:false,reason:'unknown-skill'};
 if(!state[def.flag+'Learned'])return {ok:false,reason:'unlearned'};
 if(def.passive)return {ok:false,reason:'passive'};
 if(now<(state[def.flag+'CooldownUntil']||0))return {ok:false,reason:'cooldown'};
 if(!Number.isFinite(state.mp)||state.mp<def.mana)return {ok:false,reason:'mana'};
 if(['Приказ: резня','Проклятие истощения'].includes(name)&&(!target||!(target.hp>0)))return {ok:false,reason:'target'};
 if(name==='Приказ: резня'&&!(state.necroSummons||[]).some(s=>s.hp>0))return {ok:false,reason:'no-summons'};
 state.mp-=def.mana;state[def.flag+'CooldownUntil']=now+def.cooldownMs;
 if(name==='Призыв скелетов-лучников'){
  const living=(state.necroSummons||[]).filter(s=>s.hp>0);
  const warriors=living.filter(s=>s.kind==='warrior').slice(0,3);
  while(warriors.length<3)warriors.push({kind:'warrior',hp:40,maxHp:40});
  state.necroSummons=[...warriors,{kind:'archer',hp:30,maxHp:30},{kind:'archer',hp:30,maxHp:30}];
 }
 if(name==='Проклятие истощения')target.necroExhaustionUntil=now+15000;
 if(name==='Приказ: резня'){
  const damage=Math.round((state.necroSummons||[]).filter(s=>s.hp>0).length*12*.45);
  const victims=mobs.filter(m=>m.hp>0&&Math.hypot(m.x-target.x,m.y-target.y)<=120).slice(0,3);
  if(!victims.includes(target))victims.unshift(target);
  const hits=[],killed=[];
  for(const mob of victims.slice(0,3)){const dealt=Math.min(mob.hp,damage);mob.hp=Math.max(0,mob.hp-damage);hits.push({mob,damage:dealt});if(mob.hp===0)killed.push(mob);}
  return {ok:true,hits,killed};
 }
 return {ok:true};
}

export const NECRO_HEROIC=Object.freeze({
 'Тёмный источник':{flag:'necroDarkSource',level:35,price:20000,passive:true},
 'Призыв костяного голема':{flag:'necroBoneGolem',level:36,price:26000,mana:20,cooldownMs:10000},
 'Приказ: истребление':{flag:'necroExtermination',level:37,price:30000,mana:22,cooldownMs:12000},
 'Проклятие обречённости':{flag:'necroDoom',level:38,price:34000,mana:12,cooldownMs:12000},
 'Вечная служба':{flag:'necroEternalService',level:39,price:38000,mana:18,cooldownMs:45000},
 'Ужас преисподней':{flag:'necroUnderworldTerror',level:40,price:42000,mana:18,cooldownMs:25000},
 'Владыка мёртвых III':{flag:'necroLordOfDead3',level:42,price:50000,passive:true},
 'Призыв призраков':{flag:'necroGhosts',level:43,price:55000,mana:20,cooldownMs:10000},
 'Легион смерти':{flag:'necroDeathLegion',level:45,price:65000,mana:24,cooldownMs:60000}
});
export function buyNecroHeroic(state,name){
 const def=NECRO_HEROIC[name];if(!def)return {ok:false,reason:'unknown-skill'};
 if(state[def.flag+'Learned'])return {ok:false,reason:'already-learned'};
 if((state.level||1)<def.level)return {ok:false,reason:'level'};
 if(!Number.isSafeInteger(state.gold)||state.gold<def.price)return {ok:false,reason:'gold'};
 state.gold-=def.price;state[def.flag+'Learned']=true;return {ok:true};
}
export function castNecroHeroic(state,name,{target=null,mobs=[],now=Date.now()}={}){
 const def=NECRO_HEROIC[name];if(!def)return {ok:false,reason:'unknown-skill'};
 if(!state[def.flag+'Learned'])return {ok:false,reason:'unlearned'};
 if(def.passive)return {ok:false,reason:'passive'};
 if(now<(state[def.flag+'CooldownUntil']||0))return {ok:false,reason:'cooldown'};
 if(!Number.isFinite(state.mp)||state.mp<def.mana)return {ok:false,reason:'mana'};
 if(['Приказ: истребление','Проклятие обречённости','Ужас преисподней'].includes(name)&&(!target||target.hp<=0))return {ok:false,reason:'target'};
 if(name==='Приказ: истребление'&&!(state.necroSummons||[]).some(s=>s.hp>0))return {ok:false,reason:'no-summons'};
 state.mp-=def.mana;state[def.flag+'CooldownUntil']=now+def.cooldownMs;
 switch(name){
 case 'Призыв костяного голема':state.necroGolem={kind:'golem',hp:180,maxHp:180};break;
 case 'Призыв призраков':state.necroGhosts=[{kind:'ghost',hp:35,maxHp:35},{kind:'ghost',hp:35,maxHp:35}];break;
 case 'Проклятие обречённости':target.necroDoomUntil=now+15000;break;
 case 'Легион смерти':state.necroDeathLegionUntil=now+20000;break;
 case 'Вечная служба':
  for(const flag of ['necroDestroy','necroSlaughter','necroExtermination']){
   const key=flag+'CooldownUntil';
   if(state[key]>now)state[key]=now+Math.ceil((state[key]-now)*.5);
  }break;
 case 'Ужас преисподней':{
  const victims=mobs.filter(m=>m.hp>0&&!m.boss&&!m.isBoss&&Math.hypot(m.x-target.x,m.y-target.y)<=120).slice(0,3);
  if(!victims.includes(target)&&!target.boss&&!target.isBoss)victims.unshift(target);
  for(const mob of victims.slice(0,3))mob.stunnedUntil=now+2000;
  return {ok:true,targets:victims.slice(0,3)};
 }
 case 'Приказ: истребление':{
  const count=(state.necroSummons||[]).filter(s=>s.hp>0).length;
  const damage=Math.round(necroSummonDamage(state,now)*.6);
  const victims=mobs.filter(m=>m.hp>0&&Math.hypot(m.x-target.x,m.y-target.y)<=170).slice(0,5);
  if(!victims.includes(target))victims.unshift(target);
  const hits=[],killed=[];
  for(const mob of victims.slice(0,5)){const dealt=Math.min(mob.hp,damage);mob.hp=Math.max(0,mob.hp-damage);hits.push({mob,damage:dealt});if(mob.hp===0)killed.push(mob);}
  return {ok:true,hits,killed};
 }
 }
 return {ok:true};
}
export function necroManaRegenMultiplier(state){return state.necroDarkSourceLearned?1.25:1;}

export function necroExhaustionMultiplier(mob,now=Date.now()){
 return now<(mob?.necroExhaustionUntil||0)?.9:1;
}
export function interceptNecroDamage(state,damage){
 if(!(state.necroGolem?.hp>0)||damage<=0)return damage;
 const absorbed=Math.min(damage,state.necroGolem.hp);
 state.necroGolem.hp-=absorbed;
 return damage-absorbed;
}
export function necroStunResists(state,roll=Math.random()){
 return !!state.necroSoulUnityLearned&&roll<.10;
}
