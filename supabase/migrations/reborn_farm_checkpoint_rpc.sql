-- Client combat checkpoints only. Never issues rewards or transfers combat ownership.
create schema if not exists reborn_internal;
revoke all on schema reborn_internal from public;
grant usage on schema reborn_internal to anon, authenticated;
create or replace function reborn_internal.farm_checkpoint(p_token text,p_character_id uuid,p_expected_revision bigint,p_active boolean,p_state jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare aid uuid; s public.reborn_combat_sessions%rowtype;
begin
 select account_id into aid from public.reborn_sessions
 where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and expires_at>now();
 if aid is null then return jsonb_build_object('error','session_expired'); end if;
 if not exists(select 1 from public.reborn_characters where id=p_character_id and account_id=aid) then return jsonb_build_object('error','character_not_found'); end if;
 if p_expected_revision is null then
   select * into s from public.reborn_combat_sessions where character_id=p_character_id;
   return jsonb_build_object('ok',true,'session',case when s.character_id is null then null else to_jsonb(s) end);
 end if;
 if p_expected_revision<0 or p_active is null or p_state is null or jsonb_typeof(p_state)<>'object' or octet_length(p_state::text)>4096 then
   return jsonb_build_object('error','invalid_checkpoint');
 end if;
 -- Serialize concurrent writers even before the first checkpoint exists.
 perform 1 from public.reborn_characters where id=p_character_id and account_id=aid for update;
 select * into s from public.reborn_combat_sessions where character_id=p_character_id for update;
 if s.owner_mode='server' then return jsonb_build_object('error','server_owned','session',to_jsonb(s)); end if;
 if coalesce(s.revision,0)<>p_expected_revision then return jsonb_build_object('error','revision_conflict','session',to_jsonb(s)); end if;
 if p_active and (not (p_state ?& array['zone','x','y','hp','mp','radius']) or
    jsonb_typeof(p_state->'zone')<>'string' or length(p_state->>'zone')>60 or
    jsonb_typeof(p_state->'x')<>'number' or jsonb_typeof(p_state->'y')<>'number' or
    jsonb_typeof(p_state->'hp')<>'number' or jsonb_typeof(p_state->'mp')<>'number' or
    jsonb_typeof(p_state->'radius')<>'number') then return jsonb_build_object('error','invalid_checkpoint'); end if;
 if p_active then
   if abs((p_state->>'x')::numeric)>100000 or abs((p_state->>'y')::numeric)>100000 or
      (p_state->>'hp')::numeric<=0 or (p_state->>'mp')::numeric<0 or
      (p_state->>'radius')::numeric<=0 then return jsonb_build_object('error','invalid_checkpoint'); end if;
 end if;
 insert into public.reborn_combat_sessions(character_id,active,owner_mode,revision,state,updated_at,next_tick_at)
 values(p_character_id,p_active,'client',1,case when p_active then p_state else '{}'::jsonb end,now(),null)
 on conflict(character_id) do update set active=excluded.active, revision=public.reborn_combat_sessions.revision+1,state=excluded.state,updated_at=now(),next_tick_at=null
 returning * into s;
 return jsonb_build_object('ok',true,'session',to_jsonb(s));
end $$;
revoke execute on function reborn_internal.farm_checkpoint(text,uuid,bigint,boolean,jsonb) from public;
grant execute on function reborn_internal.farm_checkpoint(text,uuid,bigint,boolean,jsonb) to anon,authenticated;
create or replace function public.reborn_farm_checkpoint(p_token text,p_character_id uuid,p_expected_revision bigint default null,p_active boolean default false,p_state jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path = '' as $$
 select reborn_internal.farm_checkpoint(p_token,p_character_id,p_expected_revision,p_active,p_state)
$$;
revoke execute on function public.reborn_farm_checkpoint(text,uuid,bigint,boolean,jsonb) from public;
grant execute on function public.reborn_farm_checkpoint(text,uuid,bigint,boolean,jsonb) to anon,authenticated;
notify pgrst,'reload schema';