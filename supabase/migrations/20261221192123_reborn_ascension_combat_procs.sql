create table if not exists reborn_internal.ascension_cooldowns (
 character_id uuid primary key references public.reborn_characters(id) on delete cascade,
 ready_at timestamptz not null
);
alter table reborn_internal.ascension_cooldowns enable row level security;
revoke all on reborn_internal.ascension_cooldowns from public,anon,authenticated;

create or replace function reborn_internal.ascension_damage_amount(p_class text,p_power numeric,p_defense integer)
returns integer language sql immutable set search_path='' as $$
 select greatest(1,round(least(1000000,greatest(0,p_power))*
 case p_class when 'mage' then 1.5 when 'necromancer' then 1.8 else .6 end
 *100/(100+greatest(0,coalesce(p_defense,0))))::int)
$$;
revoke all on function reborn_internal.ascension_damage_amount(text,numeric,integer) from public,anon,authenticated;

create or replace function reborn_internal.apply_ascension_proc(p_token text,p_character_id uuid,p_device_id uuid,p_mob_id text,p_generation bigint,p_base_hit uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare k text; lv int; skill text; pwr numeric; stats jsonb; origin record; player record; mob record; wave int; hit uuid; outcome jsonb; results jsonb:='[]'; t timestamptz:=clock_timestamp(); radius numeric; cx float8; cy float8;
begin
 -- Only reached inside the authenticated, accepted base-hit transaction.
 select c.class_id,coalesce(p.level,c.level),o.reward_key into k,lv,skill
 from public.reborn_characters c left join public.reborn_character_progress p on p.character_id=c.id
 join reborn_internal.ascension_oaths o on o.character_id=c.id and o.stage=1 where c.id=p_character_id;
 if not found or lv<20 or skill is distinct from (case k when 'mage' then 'gravity_collapse' when 'necromancer' then 'phantom_scythe' when 'warrior' then 'blade_dance' when 'archer' then 'phantom_volley' end) then return null; end if;
 if not exists(select 1 from reborn_internal.shared_wolf_hits h where h.character_id=p_character_id and h.hit_id=p_base_hit and h.device_id=p_device_id and h.mob_id=p_mob_id and h.generation=p_generation and h.damage>0 and h.result->>'accepted'='true') then return null; end if;
 if exists(select 1 from reborn_internal.ascension_cooldowns where character_id=p_character_id and ready_at>t) or random()>=.15 then return null; end if;
 select w.home_x,w.home_y,coalesce(s.x,(pos->>'x')::float8) x,coalesce(s.y,(pos->>'y')::float8) y into origin
 from reborn_internal.shared_wolves w left join reborn_internal.forest_combat_shadow s on s.mob_id=w.mob_id and s.generation=w.generation
 cross join lateral (select reborn_internal.forest_idle_position(w.mob_id,w.generation,w.kind,w.home_x,w.home_y,t) pos) f
 where w.mob_id=p_mob_id and w.generation=p_generation;
 if not found then return null;end if;
 select x,y into player from public.reborn_world_presence where character_id=p_character_id and zone in ('forest','sanctuary') and last_seen>t-interval '12 seconds';
 if not found then return null;end if;
 cx:=case when k='warrior' then player.x else origin.x end;
 cy:=case when k='warrior' then player.y else origin.y end;
 radius:=case k when 'warrior' then 85 when 'necromancer' then 100 else 110 end;
 select calculated into stats from reborn_internal.combat_loadout_mirrors where character_id=p_character_id and device_id=p_device_id and matches and snapshot->'level'=to_jsonb(lv) and updated_at>t-interval '2 minutes';
 if stats is null then stats:=reborn_internal.combat_stats_v2(k,lv,'[0,0,0,0,0,0]','[]','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0}',0);end if;
 pwr:=coalesce((stats->>case when k in ('mage','necromancer') then 'magic' else 'physical' end)::numeric,0);
 if pwr<=0 then return null; end if;
 insert into reborn_internal.ascension_cooldowns(character_id,ready_at) values(p_character_id,t+interval '12 seconds')
 on conflict(character_id) do update set ready_at=excluded.ready_at where reborn_internal.ascension_cooldowns.ready_at<=t;
 if not found then return null;end if;
 -- Lock only available targets, in deterministic order; concurrent fights are never blocked by this AoE.
 for mob in
 select w.mob_id,w.generation,w.kind,coalesce(s.x,(pos->>'x')::float8) x,coalesce(s.y,(pos->>'y')::float8) y,
 case when k in ('mage','necromancer') then d.mdef else d.pdef end defense
 from reborn_internal.shared_wolves w join reborn_internal.forest_mob_catalog d on d.kind=w.kind and d.enabled
 left join reborn_internal.forest_combat_shadow s on s.mob_id=w.mob_id and s.generation=w.generation
 cross join lateral (select reborn_internal.forest_idle_position(w.mob_id,w.generation,w.kind,w.home_x,w.home_y,t) pos) f
 where w.active and w.hp>0 and (w.home_x-player.x)^2+(w.home_y-player.y)^2<=1100^2
 and (coalesce(s.x,(pos->>'x')::float8)-cx)^2+(coalesce(s.y,(pos->>'y')::float8)-cy)^2<=radius^2
 order by (coalesce(s.x,(pos->>'x')::float8)-cx)^2+(coalesce(s.y,(pos->>'y')::float8)-cy)^2,w.mob_id
 limit 5 for update of w skip locked
 loop
 for wave in 1..(case when k in ('warrior','archer') then 3 else 1 end) loop
 hit:=gen_random_uuid();
 outcome:=reborn_internal.shared_forest_api(p_token,p_character_id,p_device_id,'hit',mob.mob_id,mob.generation,hit,reborn_internal.ascension_damage_amount(k,pwr,mob.defense),'all');
 if outcome->>'accepted' is distinct from 'true' then exit;end if;
 results:=results||jsonb_build_array(outcome||jsonb_build_object('wave',wave,'damage',reborn_internal.ascension_damage_amount(k,pwr,mob.defense),'x',mob.x,'y',mob.y));
 if outcome->>'killed'='true' then exit;end if;
 end loop;
 end loop;
 return jsonb_build_object('id',p_base_hit,'skill',skill,'class',k,'x',player.x,'y',player.y,'tx',cx,'ty',cy,'hits',results,'readyAt',t+interval '12 seconds');
end; $$;
revoke all on function reborn_internal.apply_ascension_proc(text,uuid,uuid,text,bigint,uuid) from public,anon,authenticated;
CREATE OR REPLACE FUNCTION reborn_internal.shared_forest_damage(p_token text, p_character_id uuid, p_device_id uuid, p_mob_id text, p_generation bigint, p_hit_id uuid, p_hit jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare aid uuid;k text;kind text;damage integer; mirror_power numeric; power_key text; matches_mirror boolean:=false; r jsonb; ev integer; accuracy_bonus numeric:=0; stats jsonb; chance numeric; prior reborn_internal.shared_wolf_hits%rowtype; proc jsonb;
begin
 select account_id into aid from public.reborn_sessions where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and expires_at>now();
 if aid is null then return jsonb_build_object('error','session_expired');end if;
 select class_id into k from public.reborn_characters where id=p_character_id and account_id=aid;
 if not found then return jsonb_build_object('error','character_not_found');end if;
 if p_device_id is null or p_hit_id is null or p_generation is null or p_hit is null or octet_length(p_hit::text)>2048 then return jsonb_build_object('error','invalid_hit');end if;
 select w.kind into kind from reborn_internal.shared_wolves w where w.mob_id=p_mob_id;
 if not found then return jsonb_build_object('error','invalid_monster');end if;
 p_hit:=jsonb_set(p_hit,'{defense}',to_jsonb(coalesce((select case when k in ('mage','necromancer') then c.mdef else c.pdef end from reborn_internal.forest_mob_catalog c where c.kind=(select w.kind from reborn_internal.shared_wolves w where w.mob_id=p_mob_id)),0)),true);
 if p_hit ? 'skill' and jsonb_typeof(p_hit->'skill') is distinct from 'boolean' then return jsonb_build_object('error','invalid_hit'); end if;
 p_hit:=p_hit-'serverMultiplier';
 damage:=reborn_internal.outgoing_damage_v1(k,kind,p_hit);
 if damage is null then return jsonb_build_object('error','invalid_hit');end if;
 power_key:=case when k in ('mage','necromancer') then 'magic' else 'physical' end;
 select (m.calculated->>power_key)::numeric into mirror_power from reborn_internal.combat_loadout_mirrors m where m.character_id=p_character_id and m.device_id=p_device_id and m.matches;
 -- The previous mirror might predate an equipment change. Do not deny valid
 -- attacks or change damage at migration time; compare rather than enforce it.
 matches_mirror:=coalesce(mirror_power=(p_hit->>'power')::numeric,false);
 perform pg_advisory_xact_lock(hashtextextended(p_character_id::text||':wolf:'||p_hit_id::text,0));
 select * into prior from reborn_internal.shared_wolf_hits h where h.character_id=p_character_id and h.hit_id=p_hit_id;
 if found then
   if prior.device_id<>p_device_id or prior.mob_id<>p_mob_id or prior.generation<>p_generation then return jsonb_build_object('error','hit_mismatch');end if;
   damage:=prior.damage;
 else
   select evasion into ev from reborn_internal.forest_mob_catalog where forest_mob_catalog.kind=(select w.kind from reborn_internal.shared_wolves w where w.mob_id=p_mob_id);
   select case when m.snapshot->'equipment'->'weapon'->>'id'=case k when 'mage' then 'traveler-weapon' else 'traveler-weapon-'||k end and exists(select 1 from jsonb_array_elements(m.snapshot->'inventory') i where i->>'id'=m.snapshot->'equipment'->'weapon'->>'id' and jsonb_typeof(i->'quantity')='number' and (i->>'quantity')::numeric>0) then 3 else 0 end into accuracy_bonus from reborn_internal.combat_loadout_mirrors m where m.character_id=p_character_id and m.device_id=p_device_id;
   select m.calculated into stats from reborn_internal.combat_loadout_mirrors m where m.character_id=p_character_id and m.device_id=p_device_id;
   chance:=greatest(5,least(100,90+coalesce((stats->>'accuracy')::numeric,10+coalesce(accuracy_bonus,0))+coalesce((stats->>case when k in ('mage','necromancer') then 'magicAccuracy' else 'physicalAccuracy' end)::numeric,0)-coalesce(ev,0)));
   if stats is null then stats:=reborn_internal.combat_stats_v2(k,1,'[0,0,0,0,0,0]','[]','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0}',0); end if;
   damage:=reborn_internal.outgoing_damage_v1(k,kind,p_hit||jsonb_build_object('serverMultiplier',(1+coalesce((stats->>'weaponDamage')::float8,0)/100)*(1+coalesce((stats->>'allDamage')::float8,0)/100)*(1+coalesce((stats->>case when k in ('mage','necromancer') then 'magicDamage' else 'physicalDamage' end)::float8,0)/100)*(case when k='warrior' then 1+coalesce((stats->>'meleeDamage')::float8,18)/100 else 1 end)*(case when coalesce((p_hit->>'skill')::boolean,false) then 1+greatest(0,coalesce((stats->>'skillDamage')::float8,0))/100 else 1 end)));
   if random()*100>=chance then damage:=0;end if;
 end if;
 r:=reborn_internal.shared_forest_api(p_token,p_character_id,p_device_id,'hit',p_mob_id,p_generation,p_hit_id,damage,'all');
 if r->>'accepted'='true' and damage>0 and coalesce(r->>'duplicate','false')<>'true' then
   proc:=reborn_internal.apply_ascension_proc(p_token,p_character_id,p_device_id,p_mob_id,p_generation,p_hit_id);
   if proc is not null then
     r:=r||jsonb_build_object('ascension',proc);
     update reborn_internal.shared_wolf_hits set result=r where character_id=p_character_id and hit_id=p_hit_id;
   end if;
 end if;
 return r||jsonb_build_object('calculatedDamage',damage,'matchesLoadout',matches_mirror);
end $function$
;
notify pgrst, 'reload schema';