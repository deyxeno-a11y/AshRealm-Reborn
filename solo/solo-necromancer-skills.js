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
 if(name==='Переливание жизни'&&state.hp>=maxHp&&!summons.some(s=>s.hp>0&&s.hp<s.maxHp))return {ok:false,reason:'full-health'};
 state.mp-=def.mana;state[def.flag+'CooldownUntil']=now+def.cooldownMs;
 switch(name){
 case 'Призыв скелетов':
  state.necroSummons=[{kind:'warrior',hp:40,maxHp:40},{kind:'warrior',hp:40,maxHp:40}];
  break;
 case 'Приказ: уничтожить':{
  const damage=Math.round(summons.filter(s=>s.hp>0).length*12*.45);
  target.hp=Math.max(0,target.hp-damage);
  return {ok:true,damage,killed:target.hp===0};
 }
 case 'Проклятие слабости':target.necroWeaknessUntil=now+15000;break;
 case 'Переливание жизни':
  state.hp=Math.min(maxHp,state.hp+Math.ceil(maxHp*.08));
  for(const s of summons)if(s.hp>0)s.hp=Math.min(s.maxHp,s.hp+Math.ceil(s.maxHp*.15));
  break;
 case 'Могильные оковы':if(!target.boss&&!target.isBoss)target.rootedUntil=now+2000;break;
 case 'Воля хозяина':state.necroMasterWillUntil=now+300000;break;
 }
 return {ok:true};
}
export function necroSummonDamage(state,now=Date.now()){
 const summons=(state.necroSummons||[]).filter(s=>s.hp>0);
 return summons.length*12*(now<(state.necroMasterWillUntil||0)?1.1:1);
}

export function tickNecroSummons(state,mobs,now=Date.now()){
 if(!(state.necroSummons||[]).some(s=>s.hp>0)||now<(state.necroSummonAttackUntil||0))return {hits:[],killed:[]};
 const target=mobs.filter(m=>m.hp>0&&Math.hypot(m.x-state.x,m.y-state.y)<=230).sort((a,b)=>Math.hypot(a.x-state.x,a.y-state.y)-Math.hypot(b.x-state.x,b.y-state.y))[0];
 if(!target)return {hits:[],killed:[]};
 const bonus=now<(target.necroWeaknessUntil||0)?1.1:1;
 const damage=Math.max(1,Math.round(necroSummonDamage(state,now)*bonus));
 const dealt=Math.min(target.hp,damage);target.hp=Math.max(0,target.hp-damage);
 state.necroSummonAttackUntil=now+2000;
 if(target.hp===0)target.respawn=now+(target.respawnMs??5000);
 return {hits:[{mob:target,damage:dealt}],killed:target.hp===0?[target]:[]};
}
