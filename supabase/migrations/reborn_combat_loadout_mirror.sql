-- Non-authoritative, per-device loadout mirror. No inventory or progress mutation.
create table if not exists reborn_internal.combat_loadout_mirrors(
 character_id uuid not null references public.reborn_characters(id) on delete cascade,
 device_id uuid not null, revision bigint not null default 1,
 snapshot jsonb not null, calculated jsonb not null,
 matches boolean not null, updated_at timestamptz not null default now(),
 primary key(character_id,device_id)
);
alter table reborn_internal.combat_loadout_mirrors enable row level security;
revoke all on reborn_internal.combat_loadout_mirrors from public,anon,authenticated;
-- Exact arithmetic from rebornStats. Bonuses are still reported by the client;
-- this function is for parity checks only, not authorizing combat or rewards.
create or replace function reborn_internal.combat_stats_v1(k text,lvl integer,spent jsonb,learned jsonb,bonuses jsonb)
returns jsonb language plpgsql immutable set search_path='' as $$
declare b integer[]; v integer[]; a integer; n numeric; total integer:=0; i integer;
 str integer; dex integer; intel integer; wis integer; agi integer; vit integer;
 ph integer; mg integer; hp integer; mp integer; pd numeric; md numeric;
 bonus numeric[]:=array[0,0,0,0,0,0]; keys text[]:=array['physical','magic','hp','mp','pdef','mdef']; 
begin
 b:=case k when 'warrior' then array[12,7,4,5,7,12] when 'archer' then array[6,12,4,5,13,7] when 'mage' then array[4,5,13,11,7,7] when 'necromancer' then array[4,5,12,12,6,8] end;
 if b is null or lvl is null or lvl<1 or lvl>1000 or jsonb_typeof(spent) is distinct from 'array' or jsonb_array_length(spent)<>6 or jsonb_typeof(learned) is distinct from 'array' or jsonb_array_length(learned)>100 or jsonb_typeof(bonuses) is distinct from 'object' then return null;end if;
 v:=b;
 for i in 1..6 loop
  if jsonb_typeof(spent->(i-1)) is distinct from 'number' or jsonb_typeof(bonuses->keys[i]) is distinct from 'number' then return null;end if;
  n:=(spent->>(i-1))::numeric;
  if n<0 or n>1000 or n<>trunc(n) then return null;end if;
  a:=n::int;total:=total+a;v[i]:=b[i]+a;
  n:=(bonuses->>keys[i])::numeric;
  if n<0 or n>100000 then return null;end if;bonus[i]:=n;
 end loop;
 if total>lvl-1 then v:=b;total:=0;end if;
 str:=v[1];dex:=v[2];intel:=v[3];wis:=v[4];agi:=v[5];vit:=v[6];
 ph:=round((10+2*(case when k='archer' then dex when k in ('mage','necromancer') then b[1] else str end)+bonus[1])*(case when k in ('archer','warrior') then case when learned @> '[22]' then 1.22 when learned @> '[9]' then 1.1 else 1 end else 1 end));
 mg:=round((10+2*intel+bonus[2])*(case when k='mage' then case when learned @> '[20]' then 1.22 when learned @> '[7]' then 1.1 else 1 end else 1 end));
 hp:=round((50+vit*10+lvl*5+bonus[3])*(case when (k='warrior' and learned @> '[4]') or (k='necromancer' and learned @> '[3]') then 1.1 else 1 end));
 mp:=round((100+wis*8+lvl*3+bonus[4])*(case when (k='mage' and learned @> '[2]') or (k='archer' and learned @> '[4]') then 1.15 else 1 end));
 pd:=vit*2+bonus[5];md:=vit+wis+bonus[6];
 return jsonb_build_object('hp',hp,'mp',mp,'physical',ph,'magic',mg,'pdef',pd,'mdef',md,'crit',5+dex*.3,'accuracy',80+dex*2,'evasion',agi,'speed',100+agi*2,'wis',wis,'vit',vit,'stunResist',least(75,vit*.5+case when (k='warrior' and learned @> '[15]') or (k='necromancer' and learned @> '[13]') then 10 else 0 end),'power',round((case when k in ('mage','necromancer') then mg else ph end)*3+hp*.3+mp*.1+pd+md),'free',lvl-1-total);
end $$;
revoke execute on function reborn_internal.combat_stats_v1(text,integer,jsonb,jsonb,jsonb) from public,anon,authenticated;
create or replace function reborn_internal.loadout_mirror(p_token text,p_character_id uuid,p_device_id uuid,p_revision bigint,p_snapshot jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare aid uuid; k text; lvl integer; oldrow reborn_internal.combat_loadout_mirrors%rowtype; calc jsonb; matched boolean;
begin
 select account_id into aid from public.reborn_sessions where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and expires_at>now();
 if aid is null then return jsonb_build_object('error','session_expired');end if;
 select c.class_id,coalesce(p.level,c.level) into k,lvl from public.reborn_characters c left join public.reborn_character_progress p on p.character_id=c.id where c.id=p_character_id and c.account_id=aid;
 if not found then return jsonb_build_object('error','character_not_found');end if;
 if p_device_id is null then return jsonb_build_object('error','invalid_device');end if;
 select * into oldrow from reborn_internal.combat_loadout_mirrors where character_id=p_character_id and device_id=p_device_id;
 if p_revision is null then return jsonb_build_object('ok',true,'revision',coalesce(oldrow.revision,0),'matches',oldrow.matches);end if;
 if p_revision<0 or jsonb_typeof(p_snapshot) is distinct from 'object' or octet_length(p_snapshot::text)>24576 or p_snapshot->>'version' is distinct from '1' or p_snapshot->>'class' is distinct from k
 or jsonb_typeof(p_snapshot->'inventory') is distinct from 'array' or jsonb_array_length(p_snapshot->'inventory')>80
 or jsonb_typeof(p_snapshot->'equipment') is distinct from 'object' or jsonb_typeof(p_snapshot->'autoSkills') is distinct from 'array'
 or jsonb_typeof(p_snapshot->'reported') is distinct from 'object' then return jsonb_build_object('error','invalid_snapshot');end if;
 calc:=reborn_internal.combat_stats_v1(k,lvl,p_snapshot->'spent',p_snapshot->'learned',p_snapshot->'bonuses');
 if calc is null then return jsonb_build_object('error','invalid_stats');end if;
 matched:=coalesce(p_snapshot->'reported'=calc and p_snapshot->'level'=to_jsonb(lvl),false);
 perform pg_advisory_xact_lock(hashtextextended(p_character_id::text||':mirror:'||p_device_id::text,0));
 select * into oldrow from reborn_internal.combat_loadout_mirrors where character_id=p_character_id and device_id=p_device_id;
 if coalesce(oldrow.revision,0)<>p_revision then return jsonb_build_object('error','revision_conflict','revision',coalesce(oldrow.revision,0));end if;
 if oldrow.character_id is null and (select count(*) from reborn_internal.combat_loadout_mirrors where character_id=p_character_id)>=12 then return jsonb_build_object('error','device_limit');end if;
 if oldrow.snapshot=p_snapshot and oldrow.calculated=calc then return jsonb_build_object('ok',true,'revision',oldrow.revision,'matches',oldrow.matches,'calculated',calc);end if;
 insert into reborn_internal.combat_loadout_mirrors(character_id,device_id,revision,snapshot,calculated,matches)
 values(p_character_id,p_device_id,1,p_snapshot,calc,matched)
 on conflict (character_id,device_id) do update set revision=reborn_internal.combat_loadout_mirrors.revision+1,snapshot=excluded.snapshot,calculated=excluded.calculated,matches=excluded.matches,updated_at=now()
 returning * into oldrow;
 return jsonb_build_object('ok',true,'revision',oldrow.revision,'matches',matched,'calculated',calc);
end $$;
revoke execute on function reborn_internal.loadout_mirror(text,uuid,uuid,bigint,jsonb) from public;
grant execute on function reborn_internal.loadout_mirror(text,uuid,uuid,bigint,jsonb) to anon,authenticated;
create or replace function public.reborn_loadout_mirror(p_token text,p_character_id uuid,p_device_id uuid,p_revision bigint default null,p_snapshot jsonb default null)
returns jsonb language sql security invoker set search_path='' as $$select reborn_internal.loadout_mirror(p_token,p_character_id,p_device_id,p_revision,p_snapshot)$$;
revoke execute on function public.reborn_loadout_mirror(text,uuid,uuid,bigint,jsonb) from public;
grant execute on function public.reborn_loadout_mirror(text,uuid,uuid,bigint,jsonb) to anon,authenticated;
notify pgrst,'reload schema';
