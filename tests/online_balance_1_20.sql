-- AshRealm-Reborn Online only. Read-only; uses copies of catalog/population, not player data.
-- Random combat rolls make results stochastic. 120 seconds per level/class.
-- Starter skill at levels 1–4; standardized 3 skills + traveler weapon/armor/ring from 5.
-- No live XP, loot, wallet, or inventory writes. No Solo.
with recursive scenarios as (
select k,lvl,m.kind,m.max_hp,m.attack,m.pdef,m.mdef,m.evasion,m.magic,m.drop_chance,
case when k='mage' then case when lvl<5 then '[0]' else '[0,1,2]' end when k='necromancer' then case when lvl<5 then '[0]' else '[0,1,3]' end else case when lvl<5 then '[2]' else '[2,0,4]' end end::jsonb learned,
reborn_internal.potion_amount_v1(lvl,0) potion,
jsonb_build_array(case when k='warrior' then lvl-1 else 0 end,0,case when k in ('mage','necromancer') then lvl-1 else 0 end,0,case when k='archer' then lvl-1 else 0 end,0) spent,
jsonb_build_object('physical',case when lvl>=5 and k in ('warrior','archer') then 8 else 0 end,'magic',case when lvl>=5 and k in ('mage','necromancer') then 8 else 0 end,'hp',case when lvl>=5 then 8 else 0 end,'mp',case when lvl>=5 then 5 else 0 end,'pdef',case when lvl>=5 then 6 else 0 end,'mdef',case when lvl>=5 then 4 else 0 end,'accuracy',case when lvl>=5 then 3 else 0 end,'weaponDamage',case when lvl>=5 then 3 else 0 end,'attackSpeed',0,'magicSpeed',0) gear
from unnest(array['mage','warrior','archer','necromancer']) k cross join generate_series(1,20) lvl cross join lateral(select * from reborn_internal.forest_mob_catalog where enabled and level<=lvl order by level desc limit 1) m
), stats as (select *,reborn_internal.combat_stats_v2(k,lvl,spent,learned,gear,0) q from scenarios),
sim as (
select k,lvl,kind,max_hp,drop_chance,case when magic then q||jsonb_build_object('pdef',q->'mdef') else q end q,0 batch,jsonb_build_object('hp',q->'hp','mp',q->'mp','mobHp',max_hp,'mobMaxHp',max_hp,'mobAttack',attack,'mobRespawnMs',0,'mobPdef',pdef,'mobMdef',mdef,'mobEvasion',evasion,'mobKind',kind,'potions',50,'charges',0,'potionHp',60,'potionMp',30,'autoPotion',true,'potionHeal',potion->'hp','potionMana',potion->'mp','mpBuff',false,'potionNext',0,'castNext',0,'hitNext',0,'mobNext',0,'respawnAt',0,'kills',0,'hits',0,'misses',0,'received',0,'potionsUsed',0,'chargesUsed',0,'elapsed',0,'learned',learned,'autoSkills',learned) s from stats
union all select k,lvl,kind,max_hp,drop_chance,q,batch+1,reborn_internal.farm_trial_step(k,q,s,(s->>'elapsed')::int,100) from sim where batch<24
)
select k,lvl,kind,round(((s->>'kills')::int*max_hp+case when (s->>'mobHp')::int>0 then max_hp-(s->>'mobHp')::int else 0 end)/120.0,2) dps,(s->>'kills')::int kills,round(100*(s->>'hp')::numeric/(q->>'hp')::numeric,1) hp,round(100*(s->>'mp')::numeric/(q->>'mp')::numeric,1) mp,(s->>'potionsUsed')::int potions,(s->>'received')::int received,(s->>'elapsed')::int elapsed,round((s->>'kills')::int*drop_chance*10,2) expected_materials from sim where batch=24 order by k,lvl;

-- Seven story combat objectives before level 20, 60 seconds each with real catalog spawn positions.
-- Starter build until level 7; gear after the craftsmanship quest. No soul charges or oath.
with recursive scenarios as (
select k,lvl,m.kind,m.max_hp,m.attack,m.pdef,m.mdef,m.evasion,m.magic,m.drop_chance,m.ranged,m.respawn_seconds,m.center_x,m.center_y,m.spawn_count,
case when k='mage' then case when lvl<7 then '[0]' else '[0,1,2]' end when k='necromancer' then case when lvl<7 then '[0]' else '[0,1,3]' end else case when lvl<7 then '[2]' else '[2,0,4]' end end::jsonb learned,
reborn_internal.potion_amount_v1(lvl,0) potion,
jsonb_build_array(case when k='warrior' then lvl-1 else 0 end,0,case when k in ('mage','necromancer') then lvl-1 else 0 end,0,case when k='archer' then lvl-1 else 0 end,0) spent,
jsonb_build_object('physical',case when lvl>=7 and k in ('warrior','archer') then 8 else 0 end,'magic',case when lvl>=7 and k in ('mage','necromancer') then 8 else 0 end,'hp',case when lvl>=7 then 8 else 0 end,'mp',case when lvl>=7 then 5 else 0 end,'pdef',case when lvl>=7 then 6 else 0 end,'mdef',case when lvl>=7 then 4 else 0 end,'accuracy',case when lvl>=7 then 3 else 0 end,'weaponDamage',case when lvl>=7 then 3 else 0 end,'attackSpeed',0,'magicSpeed',0) gear
from unnest(array['mage','warrior','archer','necromancer']) k cross join (values(3,'wolf'),(10,'bandit'),(13,'spirit'),(15,'golem'),(16,'spider'),(18,'bear'),(19,'leprechaun')) v(lvl,mob) join reborn_internal.forest_mob_catalog m on m.kind=v.mob and m.enabled
), stats as (select *,reborn_internal.combat_stats_v2(k,lvl,spent,learned,gear,0) q from scenarios),
sim as (
select k,lvl,kind,max_hp,drop_chance,q,0 batch,jsonb_build_object('hp',q->'hp','mp',q->'mp','mobHp',max_hp,'mobMaxHp',max_hp,'mobAttack',attack,'mobRespawnMs',respawn_seconds*1000,'mobPdef',pdef,'mobMdef',mdef,'mobEvasion',evasion,'mobKind',kind,'potions',50,'charges',0,'potionHp',60,'potionMp',30,'autoPotion',true,'potionHeal',potion->'hp','potionMana',potion->'mp','mpBuff',false,'potionNext',0,'castNext',0,'hitNext',0,'mobNext',0,'respawnAt',0,'kills',0,'hits',0,'misses',0,'received',0,'potionsUsed',0,'chargesUsed',0,'elapsed',0,'learned',learned,'autoSkills',learned,'ascensionEnabled',false,'world',jsonb_build_object('kind',kind,'x',center_x,'y',center_y,'originX',center_x,'originY',center_y,'radius',300,'ranged',ranged,'magic',magic,'target',null,'phase','waiting','population',(select jsonb_object_agg(w.mob_id,jsonb_build_object('x',w.home_x,'y',w.home_y,'homeX',w.home_x,'homeY',w.home_y,'hp',w.max_hp,'maxHp',w.max_hp,'respawnAt',0)) from reborn_internal.shared_wolves w where w.active and w.kind=stats.kind),'alive',spawn_count)) s from stats
union all select k,lvl,kind,max_hp,drop_chance,q,batch+1,reborn_internal.farm_trial_world_step(k,q,s,(s->>'elapsed')::int,100) from sim where batch<12
)
select k,lvl,kind,round(((s->>'kills')::int*max_hp+coalesce((select sum((e.value->>'maxHp')::int-(e.value->>'hp')::int) from jsonb_each(s#>'{world,population}') e where (e.value->>'hp')::int>0),0))/60.0,2) dps,(s->>'kills')::int kills,round(100*(s->>'hp')::numeric/(q->>'hp')::numeric,1) hp,round(100*(s->>'mp')::numeric/(q->>'mp')::numeric,1) mp,(s->>'potionsUsed')::int potions,(s->>'received')::int received,(s->>'elapsed')::int elapsed,round((s->>'kills')::int*drop_chance*10,2) expected_materials from sim where batch=12 order by k,lvl;

-- Oath I + 100 charges on level 20 crypt, 60 seconds (test mode).
with recursive scenarios as (
select k,lvl,m.kind,m.max_hp,m.attack,m.pdef,m.mdef,m.evasion,m.magic,m.drop_chance,m.ranged,m.respawn_seconds,m.center_x,m.center_y,m.spawn_count,
case when k='mage' then case when lvl<7 then '[0]' else '[0,1,2]' end when k='necromancer' then case when lvl<7 then '[0]' else '[0,1,3]' end else case when lvl<7 then '[2]' else '[2,0,4]' end end::jsonb learned,
reborn_internal.potion_amount_v1(lvl,0) potion,
jsonb_build_array(case when k='warrior' then lvl-1 else 0 end,0,case when k in ('mage','necromancer') then lvl-1 else 0 end,0,case when k='archer' then lvl-1 else 0 end,0) spent,
jsonb_build_object('physical',case when lvl>=7 and k in ('warrior','archer') then 8 else 0 end,'magic',case when lvl>=7 and k in ('mage','necromancer') then 8 else 0 end,'hp',case when lvl>=7 then 8 else 0 end,'mp',case when lvl>=7 then 5 else 0 end,'pdef',case when lvl>=7 then 6 else 0 end,'mdef',case when lvl>=7 then 4 else 0 end,'accuracy',case when lvl>=7 then 3 else 0 end,'weaponDamage',case when lvl>=7 then 3 else 0 end,'attackSpeed',0,'magicSpeed',0) gear
from unnest(array['mage','warrior','archer','necromancer']) k cross join (values(20,'crypt')) v(lvl,mob) join reborn_internal.forest_mob_catalog m on m.kind=v.mob and m.enabled
), stats as (select *,reborn_internal.combat_stats_v2(k,lvl,spent,learned,gear,0) q from scenarios),
sim as (
select k,lvl,kind,max_hp,drop_chance,q,0 batch,jsonb_build_object('hp',q->'hp','mp',q->'mp','mobHp',max_hp,'mobMaxHp',max_hp,'mobAttack',attack,'mobRespawnMs',respawn_seconds*1000,'mobPdef',pdef,'mobMdef',mdef,'mobEvasion',evasion,'mobKind',kind,'potions',50,'charges',100,'potionHp',60,'potionMp',30,'autoPotion',true,'potionHeal',potion->'hp','potionMana',potion->'mp','mpBuff',false,'potionNext',0,'castNext',0,'hitNext',0,'mobNext',0,'respawnAt',0,'kills',0,'hits',0,'misses',0,'received',0,'potionsUsed',0,'chargesUsed',0,'elapsed',0,'learned',learned,'autoSkills',learned,'ascensionEnabled',true,'world',jsonb_build_object('kind',kind,'x',center_x,'y',center_y,'originX',center_x,'originY',center_y,'radius',300,'ranged',ranged,'magic',magic,'target',null,'phase','waiting','population',(select jsonb_object_agg(w.mob_id,jsonb_build_object('x',w.home_x,'y',w.home_y,'homeX',w.home_x,'homeY',w.home_y,'hp',w.max_hp,'maxHp',w.max_hp,'respawnAt',0)) from reborn_internal.shared_wolves w where w.active and w.kind=stats.kind),'alive',spawn_count)) s from stats
union all select k,lvl,kind,max_hp,drop_chance,q,batch+1,reborn_internal.farm_trial_world_step(k,q,s,(s->>'elapsed')::int,100) from sim where batch<12
)
select k,lvl,kind,round(((s->>'kills')::int*max_hp+coalesce((select sum((e.value->>'maxHp')::int-(e.value->>'hp')::int) from jsonb_each(s#>'{world,population}') e where (e.value->>'hp')::int>0),0))/60.0,2) dps,(s->>'kills')::int kills,round(100*(s->>'hp')::numeric/(q->>'hp')::numeric,1) hp,round(100*(s->>'mp')::numeric/(q->>'mp')::numeric,1) mp,(s->>'potionsUsed')::int potions,(s->>'chargesUsed')::int charges_used,(s->>'ascensionProcs')::int procs,(s->>'ascensionHits')::int proc_hits,(s->>'received')::int received,(s->>'elapsed')::int elapsed,round((s->>'kills')::int*drop_chance*10,2) expected_materials from sim where batch=12 order by k,lvl;

-- Stat coefficient regression: base and max allocated agility with 2% gear physical damage.
select k,lvl,reborn_internal.combat_stats_v2(k,lvl,jsonb_build_array(0,0,0,0,lvl-1,0),'[]','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0,"physicalDamage":2}',0)->'physicalDamage' as actual,
case when k='archer' then 2+(22+lvl-1)*0.35 else 2 end as expected
from unnest(array['archer','mage','warrior','necromancer']) k cross join (values(1),(20)) v(lvl) order by k,lvl;
