// Self-contained combat rules for AshRealm Solo; no network dependencies.
export const SKILLS = Object.freeze({
 mage:[{id:'bolt',name:'Пепельная стрела',damage:25,range:240,cooldown:2200},{id:'vortex',name:'Огненный вихрь',damage:38,range:155,cooldown:6500}],
 warrior:[{id:'slash',name:'Тяжёлый удар',damage:29,range:100,cooldown:2500},{id:'sweep',name:'Круговой удар',damage:23,range:115,cooldown:6000,area:true}],
 archer:[{id:'shot',name:'Прицельный выстрел',damage:27,range:280,cooldown:2300},{id:'rain',name:'Дождь стрел',damage:22,range:260,cooldown:7000,area:true}],
 necromancer:[{id:'curse',name:'Тёмный сгусток',damage:24,range:220,cooldown:2300},{id:'drain',name:'Похищение жизни',damage:19,range:185,cooldown:6500,heal:12}]
});
export const BASIC = Object.freeze({mage:{damage:12,range:210,cooldown:900},warrior:{damage:15,range:90,cooldown:800},archer:{damage:13,range:250,cooldown:850},necromancer:{damage:12,range:205,cooldown:950}});
export function nearestMob(mobs,x,y,range=Infinity){
 return mobs.filter(m=>m.hp>0&&Math.hypot(m.x-x,m.y-y)<=range).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]||null;
}
export function performAttack({heroClass,skillIndex=-1,mobs,hero,now,cooldowns}){
 const def=skillIndex<0?BASIC[heroClass]:SKILLS[heroClass]?.[skillIndex];
 if(!def)return {ok:false,reason:'unknown-skill'};
 const id=skillIndex<0?'basic':def.id;
 if(now<(cooldowns[id]||0))return {ok:false,reason:'cooldown'};
 const target=nearestMob(mobs,hero.x,hero.y,def.range);
 if(!target)return {ok:false,reason:'out-of-range'};
 const victims=def.area?mobs.filter(m=>m.hp>0&&Math.hypot(m.x-target.x,m.y-target.y)<85):[target];
 const killed=[];
 for(const mob of victims){mob.hp=Math.max(0,mob.hp-def.damage);if(mob.hp===0){mob.respawn=now+5000;killed.push(mob);}}
 cooldowns[id]=now+def.cooldown;
 if(def.heal)hero.hp=Math.min(100,(hero.hp||0)+def.heal);
 return {ok:true,id,target,victims,killed,cooldown:def.cooldown};
}
