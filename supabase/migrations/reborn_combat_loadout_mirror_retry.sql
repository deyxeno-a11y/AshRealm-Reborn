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
 or jsonb_typeof(p_snapshot->'inventory') is distinct from 'array'
 or jsonb_typeof(p_snapshot->'equipment') is distinct from 'object' or jsonb_typeof(p_snapshot->'autoSkills') is distinct from 'array'
 or jsonb_typeof(p_snapshot->'reported') is distinct from 'object' then return jsonb_build_object('error','invalid_snapshot');end if;
 if jsonb_array_length(p_snapshot->'inventory')>80 then return jsonb_build_object('error','invalid_snapshot');end if;
 calc:=reborn_internal.combat_stats_v1(k,lvl,p_snapshot->'spent',p_snapshot->'learned',p_snapshot->'bonuses');
 if calc is null then return jsonb_build_object('error','invalid_stats');end if;
 matched:=coalesce(p_snapshot->'level'=to_jsonb(lvl) and not exists(select 1 from jsonb_each(calc) kv where case when jsonb_typeof(p_snapshot->'reported'->kv.key) is distinct from 'number' then true else abs((p_snapshot->'reported'->>kv.key)::numeric-(kv.value::text)::numeric)>0.000001 end),false);
 perform pg_advisory_xact_lock(hashtextextended(p_character_id::text||':mirror',0));
 select * into oldrow from reborn_internal.combat_loadout_mirrors where character_id=p_character_id and device_id=p_device_id;
 if coalesce(oldrow.revision,0)<>p_revision then
  if oldrow.revision=p_revision+1 and oldrow.snapshot=p_snapshot and oldrow.calculated=calc then return jsonb_build_object('ok',true,'revision',oldrow.revision,'matches',oldrow.matches,'calculated',calc);end if;
  return jsonb_build_object('error','revision_conflict','revision',coalesce(oldrow.revision,0));end if;
 if oldrow.character_id is null and (select count(*) from reborn_internal.combat_loadout_mirrors where character_id=p_character_id)>=12 then return jsonb_build_object('error','device_limit');end if;
 if oldrow.snapshot=p_snapshot and oldrow.calculated=calc then return jsonb_build_object('ok',true,'revision',oldrow.revision,'matches',oldrow.matches,'calculated',calc);end if;
 insert into reborn_internal.combat_loadout_mirrors(character_id,device_id,revision,snapshot,calculated,matches)
 values(p_character_id,p_device_id,1,p_snapshot,calc,matched)
 on conflict (character_id,device_id) do update set revision=reborn_internal.combat_loadout_mirrors.revision+1,snapshot=excluded.snapshot,calculated=excluded.calculated,matches=excluded.matches,updated_at=now()
 returning * into oldrow;
 return jsonb_build_object('ok',true,'revision',oldrow.revision,'matches',matched,'calculated',calc);
end $$;
