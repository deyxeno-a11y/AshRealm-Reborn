create or replace function reborn_internal.farm_trial_world_api(p_token text,p_character_id uuid,p_device_id uuid,p_action text,p_kind text,p_radius int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare aid uuid;k text;lvl int;r reborn_internal.farm_trials%rowtype;m reborn_internal.combat_loadout_mirrors%rowtype;stats jsonb;s jsonb;potions int:=0;charges int:=0;potion_hp float8:=60;potion_mp float8:=30;auto_potion boolean:=true;efficiency float8:=0;amount jsonb;source text:='base';t timestamptz:=clock_timestamp();mp_buff boolean:=false;wolf reborn_internal.forest_mob_catalog%rowtype; population jsonb; px float8; py float8;
begin
 select account_id into aid from public.reborn_sessions where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and expires_at>now();
 if aid is null then return jsonb_build_object('error','session_expired');end if;
 select c.class_id,coalesce(p.level,c.level) into k,lvl from public.reborn_characters c left join public.reborn_character_progress p on p.character_id=c.id where c.id=p_character_id and c.account_id=aid;
 if not found then return jsonb_build_object('error','character_not_found');end if;
 if p_device_id is null or p_action not in ('start','status','stop') then return jsonb_build_object('error','invalid_request');end if;
 perform pg_advisory_xact_lock(hashtextextended(p_character_id::text||':farm-trial',0));
 select * into r from reborn_internal.farm_trials where character_id=p_character_id for update;
 if p_action='stop' and r.status='running' then update reborn_internal.farm_trials set status='stopped',revision=revision+1 where character_id=p_character_id returning * into r;end if;
 if p_action='start' and r.status='running' then return jsonb_build_object('ok',true,'trial',to_jsonb(r),'testOnly',true);end if;
 if p_action='start' then
  if p_kind is null or p_radius is null or p_radius not in (0,20,30,40) then return jsonb_build_object('error','invalid_spot_or_radius');end if;
  select * into wolf from reborn_internal.forest_mob_catalog where kind=p_kind and enabled and spawn_count>0;
  if not found then return jsonb_build_object('error','spot_unavailable');end if;
  select jsonb_object_agg(w.mob_id,jsonb_build_object('x',w.home_x,'y',w.home_y,'homeX',w.home_x,'homeY',w.home_y,'hp',w.max_hp,'maxHp',w.max_hp,'respawnAt',0)) into population from reborn_internal.shared_wolves w where w.active and w.kind=p_kind;
  if population is null then return jsonb_build_object('error','spot_empty');end if;
  px:=wolf.center_x;py:=wolf.center_y;
  if not reborn_internal.forest_nav_clear(px,py,12) then
   select w.home_x,w.home_y into px,py from reborn_internal.shared_wolves w where w.active and w.kind=p_kind and reborn_internal.forest_nav_clear(w.home_x,w.home_y,12) order by (w.home_x-wolf.center_x)^2+(w.home_y-wolf.center_y)^2 limit 1;
   if px is null then return jsonb_build_object('error','spot_blocked');end if;
  end if;
  -- Use a copy of the latest matching mirror; never spend real inventory.
  select * into m from reborn_internal.combat_loadout_mirrors where character_id=p_character_id and device_id=p_device_id and matches and snapshot->'level'=to_jsonb(lvl);
  stats:=reborn_internal.combat_stats_v1(k,lvl,'[0,0,0,0,0,0]','[]','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0}');
  if m.character_id is not null then
   stats:=m.calculated;source:='mirror';
   select coalesce(sum(case when jsonb_typeof(x->'quantity')='number' then least(1000000,greatest(0,trunc((x->>'quantity')::numeric))) else 0 end),0)::int into potions from jsonb_array_elements(m.snapshot->'inventory') x where x->>'id'='recovery';
   select coalesce(sum(case when jsonb_typeof(x->'quantity')='number' then least(1000000,greatest(0,trunc((x->>'quantity')::numeric))) else 0 end),0)::int into charges from jsonb_array_elements(m.snapshot->'inventory') x where x->>'id'='soul-charge';
   if jsonb_typeof(m.snapshot#>'{potion,hp}')='number' then potion_hp:=greatest(0,least(100,(m.snapshot#>>'{potion,hp}')::numeric));end if;
   if jsonb_typeof(m.snapshot#>'{potion,mp}')='number' then potion_mp:=greatest(0,least(100,(m.snapshot#>>'{potion,mp}')::numeric));end if;
   if jsonb_typeof(m.snapshot#>'{potion,auto}')='boolean' then auto_potion:=(m.snapshot#>>'{potion,auto}')::boolean;end if;
   if jsonb_typeof(m.snapshot#>'{potion,efficiency}')='number' then efficiency:=greatest(0,least(1000,(m.snapshot#>>'{potion,efficiency}')::numeric));end if;
   mp_buff:=k='necromancer' and m.snapshot->'learned' @> '[14]'::jsonb;
  end if;
  amount:=reborn_internal.potion_amount_v1(lvl,efficiency);
  s:=jsonb_build_object('source',source,'hp',stats->'hp','mp',stats->'mp','mobHp',wolf.max_hp,'mobMaxHp',wolf.max_hp,'mobAttack',wolf.attack,'mobRespawnMs',wolf.respawn_seconds*1000,'mobPdef',wolf.pdef,'mobMdef',wolf.mdef,'potions',potions,'charges',charges,'potionHp',potion_hp,'potionMp',potion_mp,'autoPotion',auto_potion,'potionHeal',amount->'hp','potionMana',amount->'mp','mpBuff',mp_buff,'potionNext',0,'castNext',0,'hitNext',0,'mobNext',0,'respawnAt',0,'kills',0,'hits',0,'misses',0,'received',0,'potionsUsed',0,'chargesUsed',0,'lastEvent','start','elapsed',0);
  s:=s||jsonb_build_object('learned',case when m.character_id is not null then coalesce(m.snapshot->'learned','[]'::jsonb) else '[]'::jsonb end,'autoSkills',case when m.character_id is not null then coalesce(m.snapshot->'autoSkills','[]'::jsonb) else '[]'::jsonb end,'cd','{}'::jsonb,'buffs','{}'::jsonb,'pets','[]'::jsonb,'skillCounts','{}'::jsonb);
  s:=s||jsonb_build_object('mobKind',p_kind,'world',jsonb_build_object('kind',p_kind,'name',wolf.name,'x',px,'y',py,'originX',px,'originY',py,'radius',p_radius*10,'ranged',wolf.ranged,'magic',wolf.magic,'target',null,'phase','waiting','population',population,'alive',wolf.spawn_count));
  insert into reborn_internal.farm_trials(character_id,device_id,class_id,level,stats,state,status,started_at,ends_at,last_tick_at,elapsed_ms)
  values(p_character_id,p_device_id,k,lvl,stats,s,'running',t,t+interval '5 minutes',t,0)
  on conflict(character_id) do update set device_id=excluded.device_id,class_id=excluded.class_id,level=excluded.level,stats=excluded.stats,state=excluded.state,status='running',started_at=t,ends_at=excluded.ends_at,last_tick_at=t,elapsed_ms=0,revision=reborn_internal.farm_trials.revision+1
  returning * into r;
 end if;
 return jsonb_build_object('ok',true,'testOnly',true,'trial',case when r.character_id is null then null else to_jsonb(r) end);
end $$;

revoke execute on function reborn_internal.farm_trial_world_api(text,uuid,uuid,text,text,int) from public;
grant execute on function reborn_internal.farm_trial_world_api(text,uuid,uuid,text,text,int) to anon,authenticated;
create or replace function public.reborn_farm_trial_world(p_token text,p_character_id uuid,p_device_id uuid,p_action text,p_kind text default 'wolf',p_radius int default 30) returns jsonb language sql security invoker set search_path='' as $$ select reborn_internal.farm_trial_world_api(p_token,p_character_id,p_device_id,p_action,p_kind,p_radius) $$;
revoke execute on function public.reborn_farm_trial_world(text,uuid,uuid,text,text,int) from public;
grant execute on function public.reborn_farm_trial_world(text,uuid,uuid,text,text,int) to anon,authenticated;
create or replace function reborn_internal.farm_trial_tick()
returns integer language plpgsql security definer set search_path='' as $$
declare r reborn_internal.farm_trials%rowtype; s jsonb;t timestamptz:=clock_timestamp();steps int;n int:=0;
begin
 for r in select * from reborn_internal.farm_trials where status='running' order by last_tick_at limit 32 for update skip locked loop
  steps:=least(100,greatest(0,floor(extract(epoch from(least(t,r.ends_at)-r.last_tick_at))*20)::int));
  s:=reborn_internal.farm_trial_world_step(r.class_id,r.stats,r.state,r.elapsed_ms,steps);
  update reborn_internal.farm_trials set state=s,elapsed_ms=(s->>'elapsed')::int,last_tick_at=case when t>=r.ends_at then t else r.last_tick_at+make_interval(secs=>steps*.05) end,
  status=case when (s->>'hp')::float8<=0 then 'dead' when t>=r.ends_at then 'finished' else 'running' end,revision=revision+1 where character_id=r.character_id;
  n:=n+1;
 end loop;return n;
end $$;
revoke execute on function reborn_internal.farm_trial_tick() from public,anon,authenticated;

notify pgrst, 'reload schema';