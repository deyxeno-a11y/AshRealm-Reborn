create or replace function reborn_internal.farm_trial_world_api(p_token text,p_character_id uuid,p_device_id uuid,p_action text,p_kind text,p_radius int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare aid uuid;k text;lvl int;r reborn_internal.farm_trials%rowtype;m reborn_internal.combat_loadout_mirrors%rowtype;stats jsonb;s jsonb;potions int:=0;charges int:=0;potion_hp float8:=60;potion_mp float8:=30;auto_potion boolean:=true;efficiency float8:=0;amount jsonb;source text:='base';t timestamptz:=clock_timestamp();mp_buff boolean:=false;wolf reborn_internal.forest_mob_catalog%rowtype; population jsonb; px float8; py float8;runtime reborn_internal.character_combat_runtime%rowtype;absolute_ms bigint;timers jsonb;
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
  -- Copy a recent matching runtime, never modify its real counters or resources.
  select * into runtime from reborn_internal.character_combat_runtime where character_id=p_character_id and device_id=p_device_id and level=lvl and class_id=k and owner_mode='client' and updated_at>t-interval '5 seconds' and state->>'statsMatch'='true' and state->>'dead'='false';
  if m.character_id is not null and runtime.character_id is not null and (runtime.state->>'hp')::numeric>0 and runtime.state->'maxHp'=stats->'hp' and runtime.state->'maxMp'=stats->'mp' then
   absolute_ms:=floor(extract(epoch from t)*1000);
   select coalesce(jsonb_object_agg(e.key,greatest(0,(e.value#>>'{}')::bigint-absolute_ms)),'{}'::jsonb) into timers from jsonb_each(runtime.state->'buffUntil') e;
   s:=s||jsonb_build_object('runtimeSource','recent_client_checkpoint','hp',runtime.state->'hp','mp',runtime.state->'mp','potions',least(1000000,(runtime.state->>'potions')::int),'charges',least(1000000,(runtime.state->>'charges')::int),'shield',runtime.state->'shield','buffs',timers,'potionNext',greatest(0,(runtime.state->>'potionUntil')::bigint-absolute_ms),'autoPotion',runtime.state->'autoPotion','potionHp',runtime.state->'potionHp','potionMp',runtime.state->'potionMp');
   select coalesce(jsonb_object_agg(e.key,greatest(0,(e.value#>>'{}')::bigint-absolute_ms)),'{}'::jsonb) into timers from jsonb_each(runtime.state->'cdUntil') e;
   s:=s||jsonb_build_object('cd',timers);
  end if;
  s:=s||jsonb_build_object('mobKind',p_kind,'world',jsonb_build_object('kind',p_kind,'name',wolf.name,'x',px,'y',py,'originX',px,'originY',py,'radius',p_radius*10,'ranged',wolf.ranged,'magic',wolf.magic,'target',null,'phase','waiting','population',population,'alive',wolf.spawn_count));
  insert into reborn_internal.farm_trials(character_id,device_id,class_id,level,stats,state,status,started_at,ends_at,last_tick_at,elapsed_ms)
  values(p_character_id,p_device_id,k,lvl,stats,s,'running',t,t+interval '5 minutes',t,0)
  on conflict(character_id) do update set device_id=excluded.device_id,class_id=excluded.class_id,level=excluded.level,stats=excluded.stats,state=excluded.state,status='running',started_at=t,ends_at=excluded.ends_at,last_tick_at=t,elapsed_ms=0,revision=reborn_internal.farm_trials.revision+1
  returning * into r;
 end if;
 return jsonb_build_object('ok',true,'testOnly',true,'trial',case when r.character_id is null then null else to_jsonb(r) end);
end $$;


create or replace function reborn_internal.forest_shadow_tick()
returns integer language plpgsql security definer set search_path='' as $$
declare s reborn_internal.forest_combat_shadow%rowtype;w reborn_internal.shared_wolves%rowtype;d reborn_internal.forest_mob_catalog%rowtype;p public.reborn_world_presence%rowtype;
 t timestamptz:=clock_timestamp();ts timestamptz;steps int;i int;n int:=0;distance float8;oldx float8;mv jsonb;reach float8;stop_at float8;speed float8;q jsonb;src text;target_lvl int;target_class text;valid_target boolean;runtime jsonb;guard boolean;eva float8;shield float8;ms bigint;
begin
 for s in select * from reborn_internal.forest_combat_shadow order by last_step_at for update skip locked loop
  select * into w from reborn_internal.shared_wolves where mob_id=s.mob_id;
  if not found or not w.active or w.hp<=0 or w.generation<>s.generation then delete from reborn_internal.forest_combat_shadow where mob_id=s.mob_id;continue;end if;
  select * into d from reborn_internal.forest_mob_catalog where kind=w.kind and enabled;
  if not found then delete from reborn_internal.forest_combat_shadow where mob_id=s.mob_id;continue;end if;
  select * into p from public.reborn_world_presence where character_id=s.target_id;
  valid_target:=found and p.zone in ('forest','sanctuary') and p.last_seen>t-interval '12 seconds' and (p.x-w.home_x)^2+(p.y-w.home_y)^2<=650^2 and s.last_input_at>t-interval '15 seconds';
  if not coalesce(valid_target,false) then s.target_id:=null;s.device_id:=null;s.phase:='returning';s.hit_at:=null;end if;
  ts:=greatest(s.last_step_at,t-interval '1 second');steps:=greatest(0,least(20,floor(extract(epoch from t-ts)*20)::int));
  reach:=case when d.ranged then 250 else 75 end;stop_at:=case when d.ranged then 210 else 48 end;
  for i in 1..steps loop
   ts:=ts+interval '50 milliseconds';oldx:=s.x;
   if s.target_id is null then
    if sqrt((s.x-w.home_x)^2+(s.y-w.home_y)^2)<=5 or s.last_input_at<t-interval '30 seconds' then exit;end if;
    mv:=reborn_internal.forest_nav_move(s.x,s.y,w.home_x,w.home_y,(case when w.kind='golem' then 95 else 140 end)*.05,5,10);
    s.x:=(mv->>'x')::float8;s.y:=(mv->>'y')::float8;
   else
    distance:=sqrt((s.x-p.x)^2+(s.y-p.y)^2);
    if s.hit_at is not null and ts>=s.hit_at then
     s.attack_seq:=s.attack_seq+1;s.last_attack_at:=ts;s.last_raw:=d.attack;s.attack_landed:=distance<=reach;s.last_damage:=null;s.damage_source:='out_of_range';
     if s.attack_landed then
      -- Mirror is diagnostic only, never spend HP, potions or items here.
      select c.class_id,coalesce(prog.level,c.level) into target_class,target_lvl from public.reborn_characters c left join public.reborn_character_progress prog on prog.character_id=c.id where c.id=s.target_id;
      select calculated into q from reborn_internal.combat_loadout_mirrors where character_id=s.target_id and device_id=s.device_id and matches and snapshot->'level'=to_jsonb(target_lvl);
      src:='mirror_without_live_buffs';
      if q is null then q:=reborn_internal.combat_stats_v1(target_class,target_lvl,'[0,0,0,0,0,0]','[]','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0}');src:='base_without_live_buffs';end if;
      runtime:=null;guard:=false;shield:=0;eva:=coalesce((q->>'evasion')::float8,0);ms:=floor(extract(epoch from ts)*1000);
      if src='mirror_without_live_buffs' then
       select state into runtime from reborn_internal.character_combat_runtime where character_id=s.target_id and device_id=s.device_id and level=target_lvl and class_id=target_class and owner_mode='client' and updated_at>t-interval '5 seconds' and state->>'statsMatch'='true' and state->>'dead'='false';
      end if;
      if runtime is not null then
       guard:=target_class='mage' and greatest(coalesce((runtime#>>'{buffUntil,5}')::bigint,0),coalesce((runtime#>>'{buffUntil,22}')::bigint,0))>ms;
       if target_class='archer' and greatest(coalesce((runtime#>>'{buffUntil,7}')::bigint,0),coalesce((runtime#>>'{buffUntil,24}')::bigint,0))>ms then eva:=eva+10;end if;
       if (target_class='mage' and coalesce((runtime#>>'{buffUntil,22}')::bigint,0)>ms) or (target_class='archer' and coalesce((runtime#>>'{buffUntil,24}')::bigint,0)>ms) then shield:=coalesce((runtime->>'shield')::float8,0);end if;
       src:='mirror_with_reported_runtime';
      end if;
      s.last_damage:=greatest(0,round((reborn_internal.incoming_damage_v1(d.attack,coalesce((q->>case when d.magic then 'mdef' else 'pdef' end)::float8,0),guard,random()*100<eva)-shield)::numeric)::int);s.damage_source:=src;
     end if;
     s.hit_at:=null;
    end if;
    if s.hit_at is not null then s.phase:='windup';
    elsif distance>stop_at+2 then
     speed:=case when w.kind='golem' then 72 else 115 end;
     mv:=reborn_internal.forest_nav_move(s.x,s.y,p.x,p.y,speed*.05,stop_at,10);
     s.x:=(mv->>'x')::float8;s.y:=(mv->>'y')::float8;
     s.phase:=case when (mv->>'moving')::boolean then 'chase' else 'blocked' end;
    else
     s.phase:='combat';s.dir:=case when p.x>=s.x then 1 else -1 end;
     if ts>=s.next_attack_at then s.hit_at:=ts+interval '408 milliseconds';s.next_attack_at:=ts+interval '1800 milliseconds';s.phase:='windup';end if;
    end if;
   end if;
   if s.x<>oldx then s.dir:=case when s.x>oldx then 1 else -1 end;end if;
  end loop;
  if s.target_id is null and (sqrt((s.x-w.home_x)^2+(s.y-w.home_y)^2)<=5 or s.last_input_at<t-interval '30 seconds') then
   delete from reborn_internal.forest_combat_shadow where mob_id=s.mob_id;
  else
   update reborn_internal.forest_combat_shadow set target_id=s.target_id,device_id=s.device_id,x=s.x,y=s.y,dir=s.dir,phase=s.phase,last_step_at=ts,next_attack_at=s.next_attack_at,hit_at=s.hit_at,
   attack_seq=s.attack_seq,last_attack_at=s.last_attack_at,last_damage=s.last_damage,last_raw=s.last_raw,damage_source=s.damage_source,attack_landed=s.attack_landed where mob_id=s.mob_id;
  end if;
  n:=n+1;
 end loop;
 return n;
end $$;

notify pgrst,'reload schema';