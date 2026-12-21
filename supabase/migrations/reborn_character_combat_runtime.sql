-- Live client-reported runtime checkpoint. This is not ownership transfer.
create table if not exists reborn_internal.character_combat_runtime (
 character_id uuid primary key references public.reborn_characters(id) on delete cascade,
 device_id uuid not null, writer_id uuid not null, revision bigint not null default 1,
 class_id text not null, level int not null, owner_mode text not null default 'client' check(owner_mode in ('client','server')),
 state jsonb not null, updated_at timestamptz not null default clock_timestamp(),
 lease_until timestamptz not null
);
alter table reborn_internal.character_combat_runtime enable row level security;
revoke all on reborn_internal.character_combat_runtime from public,anon,authenticated;
-- Timers are validated reported remaining durations; server stores absolute expiry.
create or replace function reborn_internal.runtime_timer_map(p_map jsonb,p_time bigint)
returns jsonb language plpgsql immutable set search_path='' as $$
declare result jsonb;
begin
 if jsonb_typeof(p_map) is distinct from 'object' then return null;end if;
 if exists(select 1 from jsonb_each(p_map) e where e.key!~'^(0|[1-9][0-9]?)$' or jsonb_typeof(e.value)<>'number') then return null;end if;
 if exists(select 1 from jsonb_each(p_map) e where (e.value#>>'{}')::numeric<0 or (e.value#>>'{}')::numeric>3600000) then return null;end if;
 select coalesce(jsonb_object_agg(e.key,p_time+ceil((e.value#>>'{}')::numeric)::bigint),'{}'::jsonb) into result from jsonb_each(p_map) e where (e.value#>>'{}')::numeric>0;
 return result;
end $$;
revoke execute on function reborn_internal.runtime_timer_map(jsonb,bigint) from public,anon,authenticated;
create or replace function reborn_internal.combat_runtime_api(p_token text,p_character_id uuid,p_device_id uuid,p_writer_id uuid,p_expected_revision bigint,p_state jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare aid uuid;k text;lvl int;r reborn_internal.character_combat_runtime%rowtype;m reborn_internal.combat_loadout_mirrors%rowtype;t timestamptz:=clock_timestamp();ms bigint:=floor(extract(epoch from t)*1000);key text;v numeric;buffs jsonb;cd jsonb;debuffs jsonb;normalized jsonb;matches_stats boolean:=false;server_owner boolean;
begin
 select account_id into aid from public.reborn_sessions where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and expires_at>now();
 if aid is null then return jsonb_build_object('error','session_expired');end if;
 select c.class_id,coalesce(p.level,c.level) into k,lvl from public.reborn_characters c left join public.reborn_character_progress p on p.character_id=c.id where c.id=p_character_id and c.account_id=aid;
 if not found then return jsonb_build_object('error','character_not_found');end if;
 if p_device_id is null or p_writer_id is null then return jsonb_build_object('error','invalid_writer');end if;
 perform pg_advisory_xact_lock(hashtextextended(p_character_id::text||':combat-runtime',0));
 select * into r from reborn_internal.character_combat_runtime where character_id=p_character_id for update;
 if p_expected_revision is null then return jsonb_build_object('ok',true,'runtime',case when r.character_id is null then null else to_jsonb(r)-'writer_id'-'device_id' end,'revision',coalesce(r.revision,0),'writerBusy',coalesce(r.lease_until>t and (r.writer_id<>p_writer_id or r.device_id<>p_device_id),false),'serverAt',ms);end if;
 if r.owner_mode='server' or exists(select 1 from public.reborn_combat_sessions where character_id=p_character_id and owner_mode='server') then return jsonb_build_object('error','server_owned');end if;
 if r.lease_until>t and (r.writer_id<>p_writer_id or r.device_id<>p_device_id) then return jsonb_build_object('error','writer_busy','revision',r.revision);end if;
 if p_expected_revision<>coalesce(r.revision,0) then return jsonb_build_object('error','revision_conflict','revision',coalesce(r.revision,0));end if;
 if jsonb_typeof(p_state) is distinct from 'object' or octet_length(p_state::text)>12000 or p_state->>'class' is distinct from k or not(p_state ?& array['level','hp','mp','maxHp','maxMp','potions','charges','potionsUsed','chargesUsed','potionNext','shield','buffs','cd','debuffs','dead','autoPotion','potionHp','potionMp']) then return jsonb_build_object('error','invalid_runtime');end if;
 foreach key in array array['level','hp','mp','maxHp','maxMp','potions','charges','potionsUsed','chargesUsed','potionNext','shield','potionHp','potionMp'] loop
  if jsonb_typeof(p_state->key) is distinct from 'number' then return jsonb_build_object('error','invalid_runtime','field',key);end if;
  v:=(p_state->>key)::numeric;
  if v<0 or v>100000000 then return jsonb_build_object('error','invalid_runtime','field',key);end if;
  if key in ('level','potions','charges','potionsUsed','chargesUsed') and v<>trunc(v) then return jsonb_build_object('error','invalid_runtime','field',key);end if;
 end loop;
 if (p_state->>'level')::int<>lvl then return jsonb_build_object('error','level_changed');end if;
 if (p_state->>'maxHp')::numeric<=0 or (p_state->>'maxMp')::numeric<=0 or (p_state->>'hp')::numeric>(p_state->>'maxHp')::numeric or (p_state->>'mp')::numeric>(p_state->>'maxMp')::numeric or (p_state->>'shield')::numeric>(p_state->>'maxHp')::numeric or (p_state->>'potionNext')::numeric>1000 or (p_state->>'potionHp')::numeric>100 or (p_state->>'potionMp')::numeric>100 or jsonb_typeof(p_state->'dead') is distinct from 'boolean' or jsonb_typeof(p_state->'autoPotion') is distinct from 'boolean' then return jsonb_build_object('error','invalid_runtime_bounds');end if;
 if r.writer_id=p_writer_id and r.device_id=p_device_id and ((p_state->>'potionsUsed')::numeric<coalesce((r.state->>'potionsUsed')::numeric,0) or (p_state->>'chargesUsed')::numeric<coalesce((r.state->>'chargesUsed')::numeric,0)) then return jsonb_build_object('error','counter_regression');end if;
 buffs:=reborn_internal.runtime_timer_map(p_state->'buffs',ms);cd:=reborn_internal.runtime_timer_map(p_state->'cd',ms);debuffs:=reborn_internal.runtime_timer_map(p_state->'debuffs',ms);
 if buffs is null or cd is null or debuffs is null then return jsonb_build_object('error','invalid_timers');end if;
 select * into m from reborn_internal.combat_loadout_mirrors where character_id=p_character_id and device_id=p_device_id and matches and snapshot->'level'=to_jsonb(lvl) and updated_at>t-interval '60 seconds';
 matches_stats:=m.character_id is not null and (m.calculated->>'hp')::numeric=(p_state->>'maxHp')::numeric and (m.calculated->>'mp')::numeric=(p_state->>'maxMp')::numeric;
 normalized:=jsonb_build_object('reported',true,'statsMatch',matches_stats,'hp',p_state->'hp','mp',p_state->'mp','maxHp',p_state->'maxHp','maxMp',p_state->'maxMp','dead',p_state->'dead','potions',p_state->'potions','charges',p_state->'charges','potionsUsed',p_state->'potionsUsed','chargesUsed',p_state->'chargesUsed','potionUntil',ms+ceil((p_state->>'potionNext')::numeric)::bigint,'shield',p_state->'shield','buffUntil',buffs,'cdUntil',cd,'debuffUntil',debuffs,'autoPotion',p_state->'autoPotion','potionHp',p_state->'potionHp','potionMp',p_state->'potionMp');
 insert into reborn_internal.character_combat_runtime as x(character_id,device_id,writer_id,class_id,level,state,updated_at,lease_until)
 values(p_character_id,p_device_id,p_writer_id,k,lvl,normalized,t,t+interval '12 seconds')
 on conflict(character_id) do update set device_id=excluded.device_id,writer_id=excluded.writer_id,class_id=excluded.class_id,level=excluded.level,state=excluded.state,updated_at=excluded.updated_at,lease_until=excluded.lease_until,revision=x.revision+1 returning * into r;
 return jsonb_build_object('ok',true,'revision',r.revision,'statsMatch',matches_stats,'serverAt',ms);
end $$;
revoke execute on function reborn_internal.combat_runtime_api(text,uuid,uuid,uuid,bigint,jsonb) from public;
grant execute on function reborn_internal.combat_runtime_api(text,uuid,uuid,uuid,bigint,jsonb) to anon,authenticated;
create or replace function public.reborn_combat_runtime(p_token text,p_character_id uuid,p_device_id uuid,p_writer_id uuid,p_expected_revision bigint default null,p_state jsonb default null)
returns jsonb language sql security invoker set search_path='' as $$select reborn_internal.combat_runtime_api(p_token,p_character_id,p_device_id,p_writer_id,p_expected_revision,p_state)$$;
revoke execute on function public.reborn_combat_runtime(text,uuid,uuid,uuid,bigint,jsonb) from public;
grant execute on function public.reborn_combat_runtime(text,uuid,uuid,uuid,bigint,jsonb) to anon,authenticated;
notify pgrst,'reload schema';