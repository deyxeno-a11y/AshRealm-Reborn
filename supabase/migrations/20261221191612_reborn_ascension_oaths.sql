create table if not exists reborn_internal.ascension_oaths (
 character_id uuid not null references public.reborn_characters(id) on delete cascade,
 stage integer not null check(stage between 1 and 4),
 reward_key text check(reward_key in ('blade_dance','phantom_volley','gravity_collapse','phantom_scythe')),
 claimed_at timestamptz not null default now(),
 primary key(character_id,stage),
 check ((stage=1 and reward_key is not null) or (stage>1 and reward_key is null))
);
alter table reborn_internal.ascension_oaths enable row level security;
revoke all on reborn_internal.ascension_oaths from public, anon, authenticated;

create or replace function reborn_internal.ascension_api(p_token text,p_character_id uuid,p_action text,p_stage integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare aid uuid; k text; lev int; stages jsonb; reward text; inserted int:=0;
begin
 if p_token is null or length(p_token)>512 then return jsonb_build_object('error','session_expired'); end if;
 select account_id into aid from public.reborn_sessions where token_hash=encode(extensions.digest(p_token,'sha256'),'hex') and expires_at>now();
 if aid is null then return jsonb_build_object('error','session_expired'); end if;
 select class_id into k from public.reborn_characters where id=p_character_id and account_id=aid;
 if not found then return jsonb_build_object('error','character_not_found'); end if;
 if p_action is null or p_action not in ('get','claim') then return jsonb_build_object('error','invalid_action'); end if;
 select level into lev from public.reborn_character_progress where character_id=p_character_id for update;
 if lev is null then select level into lev from public.reborn_characters where id=p_character_id; end if;
 if p_action='claim' then
  if p_stage is null or p_stage not between 1 and 4 then return jsonb_build_object('error','invalid_stage'); end if;
  if lev < p_stage*20 then return jsonb_build_object('error','level_required'); end if;
  if p_stage>1 and not exists(select 1 from reborn_internal.ascension_oaths where character_id=p_character_id and stage=p_stage-1) then return jsonb_build_object('error','stage_out_of_order'); end if;
  reward:=case when p_stage=1 then case k when 'warrior' then 'blade_dance' when 'archer' then 'phantom_volley' when 'mage' then 'gravity_collapse' when 'necromancer' then 'phantom_scythe' end end;
  if p_stage=1 and reward is null then return jsonb_build_object('error','invalid_class'); end if;
  insert into reborn_internal.ascension_oaths(character_id,stage,reward_key) values(p_character_id,p_stage,reward) on conflict(character_id,stage) do nothing;
  get diagnostics inserted=row_count;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('stage',stage,'reward_key',reward_key,'claimed_at',claimed_at) order by stage),'[]'::jsonb) into stages from reborn_internal.ascension_oaths where character_id=p_character_id;
 return jsonb_build_object('ok',true,'level',lev,'stages',stages,'new_claim',inserted=1);
end $$;
revoke all on function reborn_internal.ascension_api(text,uuid,text,integer) from public;
grant execute on function reborn_internal.ascension_api(text,uuid,text,integer) to anon, authenticated;
create or replace function public.reborn_ascension(p_token text,p_character_id uuid,p_action text default 'get',p_stage integer default null)
returns jsonb language sql security invoker set search_path='' as $$select reborn_internal.ascension_api(p_token,p_character_id,p_action,p_stage)$$;
revoke all on function public.reborn_ascension(text,uuid,text,integer) from public;
grant execute on function public.reborn_ascension(text,uuid,text,integer) to anon, authenticated;
notify pgrst, 'reload schema';