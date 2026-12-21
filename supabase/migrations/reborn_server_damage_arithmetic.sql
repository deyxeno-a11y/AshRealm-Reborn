-- Server combat arithmetic for ordinary shared monsters. The legacy request remains
-- compatible; this migration adds a versioned hit path. Client still supplies cast
-- context and rolls until the worker owns skill timers, buffs and inventories.
create or replace function reborn_internal.outgoing_damage_v1(k text,kind text,hit jsonb)
returns integer language plpgsql immutable set search_path='' as $$
declare raw float8; power float8; defense float8; mult float8; magic boolean; charged boolean; buff boolean; crit boolean; pierce boolean; d float8;
begin
 if k not in ('mage','warrior','archer','necromancer') or jsonb_typeof(hit) is distinct from 'object' then return null;end if;
 if exists(select 1 from unnest(array['raw','power','defense']) key where jsonb_typeof(hit->key) is distinct from 'number')
 or exists(select 1 from unnest(array['charged','buff','critical','pierce']) key where jsonb_typeof(hit->key) is distinct from 'boolean') then return null;end if;
 raw:=(hit->>'raw')::float8;power:=(hit->>'power')::float8;defense:=(hit->>'defense')::float8;
 if raw<0 or raw>10000000 or raw<>floor(raw) or power<0 or power>10000000 or defense<0 or defense>10000000 then return null;end if;
 magic:=k in ('mage','necromancer');charged:=(hit->>'charged')::boolean;buff:=(hit->>'buff')::boolean and k<>'necromancer';crit:=(hit->>'critical')::boolean;
 pierce:=(hit->>'pierce')::boolean and k<>'necromancer' and kind in ('golem','ashboss');
 mult:=case when charged then 1+((case when magic then .18::float8 else .12::float8 end)*100/(100+defense)) else 1 end;
 -- Preserve JS operation order and Math.round for nonnegative values.
 d:=raw*mult*power/34*(case when k='mage' and buff then 1.1::float8 else 1 end)*(case when k in ('archer','warrior') and buff then 1.1::float8 else 1 end)*(case when crit then 1.5::float8 else 1 end)*(case when pierce then 1.08::float8 else 1 end);
 return least(10000000::float8,greatest(1::float8,floor(d)+case when d-floor(d)>=.5 then 1 else 0 end))::int;
end $$;
revoke execute on function reborn_internal.outgoing_damage_v1(text,text,jsonb) from public,anon,authenticated;
create or replace function reborn_internal.shared_forest_damage(p_token text,p_character_id uuid,p_device_id uuid,p_mob_id text,p_generation bigint,p_hit_id uuid,p_hit jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare aid uuid;k text;kind text;damage integer; mirror_power numeric; power_key text; matches_mirror boolean:=false; r jsonb;
begin
 select account_id into aid from public.reborn_sessions where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and expires_at>now();
 if aid is null then return jsonb_build_object('error','session_expired');end if;
 select class_id into k from public.reborn_characters where id=p_character_id and account_id=aid;
 if not found then return jsonb_build_object('error','character_not_found');end if;
 if p_device_id is null or p_hit_id is null or p_generation is null or p_hit is null or octet_length(p_hit::text)>2048 then return jsonb_build_object('error','invalid_hit');end if;
 select w.kind into kind from reborn_internal.shared_wolves w where w.mob_id=p_mob_id;
 if not found then return jsonb_build_object('error','invalid_monster');end if;
 damage:=reborn_internal.outgoing_damage_v1(k,kind,p_hit);
 if damage is null then return jsonb_build_object('error','invalid_hit');end if;
 power_key:=case when k in ('mage','necromancer') then 'magic' else 'physical' end;
 select (m.calculated->>power_key)::numeric into mirror_power from reborn_internal.combat_loadout_mirrors m where m.character_id=p_character_id and m.device_id=p_device_id and m.matches;
 -- The previous mirror might predate an equipment change. Do not deny valid
 -- attacks or change damage at migration time; compare rather than enforce it.
 matches_mirror:=coalesce(mirror_power=(p_hit->>'power')::numeric,false);
 r:=reborn_internal.shared_forest_api(p_token,p_character_id,p_device_id,'hit',p_mob_id,p_generation,p_hit_id,damage,'all');
 return r||jsonb_build_object('calculatedDamage',damage,'matchesLoadout',matches_mirror);
end $$;
revoke execute on function reborn_internal.shared_forest_damage(text,uuid,uuid,text,bigint,uuid,jsonb) from public;
grant execute on function reborn_internal.shared_forest_damage(text,uuid,uuid,text,bigint,uuid,jsonb) to anon,authenticated;
create or replace function public.reborn_shared_forest_damage(p_token text,p_character_id uuid,p_device_id uuid,p_mob_id text,p_generation bigint,p_hit_id uuid,p_hit jsonb)
returns jsonb language sql security invoker set search_path='' as $$select reborn_internal.shared_forest_damage(p_token,p_character_id,p_device_id,p_mob_id,p_generation,p_hit_id,p_hit)$$;
revoke execute on function public.reborn_shared_forest_damage(text,uuid,uuid,text,bigint,uuid,jsonb) from public;
grant execute on function public.reborn_shared_forest_damage(text,uuid,uuid,text,bigint,uuid,jsonb) to anon,authenticated;
-- Private pure helpers for the eventual worker; not yet called on player state.
create or replace function reborn_internal.incoming_damage_v1(raw float8,defense float8,protection boolean,evaded boolean)
returns integer language sql immutable set search_path='' as $$
 select case when evaded then 0 else greatest(case when raw>0 then 1 else 0 end,floor(raw*100/(100+defense)*(case when protection then .9::float8 else 1 end)+.5)::int) end
$$;
create or replace function reborn_internal.resource_step_v1(hp float8,mp float8,max_hp float8,max_mp float8,vit float8,wis float8,dt float8,mp_buff boolean)
returns jsonb language sql immutable set search_path='' as $$
 select jsonb_build_object('hp',case when hp>0 then least(max_hp,hp+vit*.2*least(1,greatest(0,dt))) else hp end,'mp',case when hp>0 then least(max_mp,mp+(4+wis*.5)*least(1,greatest(0,dt))*(case when mp_buff then 1.25::float8 else 1 end)) else mp end)
$$;
create or replace function reborn_internal.potion_amount_v1(lvl integer,efficiency float8)
returns jsonb language sql immutable set search_path='' as $$
 select jsonb_build_object('hp',floor((50+5*(lvl-1))*(1+greatest(0,efficiency)/100)+.5)::int,'mp',floor((30+3*(lvl-1))*(1+greatest(0,efficiency)/100)+.5)::int)
$$;
revoke execute on function reborn_internal.incoming_damage_v1(float8,float8,boolean,boolean),reborn_internal.resource_step_v1(float8,float8,float8,float8,float8,float8,float8,boolean),reborn_internal.potion_amount_v1(integer,float8) from public,anon,authenticated;
notify pgrst,'reload schema';