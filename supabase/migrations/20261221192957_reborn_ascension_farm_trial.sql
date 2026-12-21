CREATE OR REPLACE FUNCTION reborn_internal.farm_trial_world_api(p_token text, p_character_id uuid, p_device_id uuid, p_action text, p_kind text, p_radius integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  s:=jsonb_build_object('source',source,'hp',stats->'hp','mp',stats->'mp','mobHp',wolf.max_hp,'mobMaxHp',wolf.max_hp,'mobAttack',wolf.attack,'mobRespawnMs',wolf.respawn_seconds*1000,'mobPdef',wolf.pdef,'mobMdef',wolf.mdef,'mobEvasion',wolf.evasion,'potions',potions,'charges',charges,'potionHp',potion_hp,'potionMp',potion_mp,'autoPotion',auto_potion,'potionHeal',amount->'hp','potionMana',amount->'mp','mpBuff',mp_buff,'potionNext',0,'castNext',0,'hitNext',0,'mobNext',0,'respawnAt',0,'kills',0,'hits',0,'misses',0,'received',0,'potionsUsed',0,'chargesUsed',0,'lastEvent','start','elapsed',0);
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
  s:=s||jsonb_build_object('ascensionEnabled',lvl>=20 and exists(select 1 from reborn_internal.ascension_oaths o where o.character_id=p_character_id and o.stage=1 and o.reward_key=(case k when 'mage' then 'gravity_collapse' when 'warrior' then 'blade_dance' when 'archer' then 'phantom_volley' else 'phantom_scythe' end)),'ascensionNext',0,'ascensionPending','[]'::jsonb,'ascensionProcs',0,'ascensionHits',0,'mobKind',p_kind,'world',jsonb_build_object('kind',p_kind,'name',wolf.name,'x',px,'y',py,'originX',px,'originY',py,'radius',p_radius*10,'ranged',wolf.ranged,'magic',wolf.magic,'target',null,'phase','waiting','population',population,'alive',wolf.spawn_count));
  insert into reborn_internal.farm_trials(character_id,device_id,class_id,level,stats,state,status,started_at,ends_at,last_tick_at,elapsed_ms)
  values(p_character_id,p_device_id,k,lvl,stats,s,'running',t,t+interval '5 minutes',t,0)
  on conflict(character_id) do update set device_id=excluded.device_id,class_id=excluded.class_id,level=excluded.level,stats=excluded.stats,state=excluded.state,status='running',started_at=t,ends_at=excluded.ends_at,last_tick_at=t,elapsed_ms=0,revision=reborn_internal.farm_trials.revision+1
  returning * into r;
 end if;
 return jsonb_build_object('ok',true,'testOnly',true,'trial',case when r.character_id is null then null else to_jsonb(r) end);
end $function$
;
CREATE OR REPLACE FUNCTION reborn_internal.farm_trial_world_step(k text, q jsonb, p_state jsonb, p_start integer, p_steps integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare s jsonb:=p_state;w jsonb:=s->'world';pop jsonb:=w->'population';target text:=w->>'target';m jsonb;key text;rec record;ms int:=p_start;i int;px float8:=(w->>'x')::float8;py float8:=(w->>'y')::float8;ox float8:=(w->>'originX')::float8;oy float8:=(w->>'originY')::float8;rad float8:=(w->>'radius')::float8;
 mx float8;my float8;dist float8;player_range float8:=case k when 'warrior' then 65 when 'necromancer' then 230 else 180 end;mob_stop float8;mob_reach float8;mv jsonb;phase text;moving boolean;speed float8;oldtarget text;incoming_q jsonb;selected_hp int;active_count int; previous_hits int; proc_x float8;proc_y float8; proc_radius float8;wave int;due int; j record; jobs jsonb; remaining jsonb; victim jsonb; victim_hp int;proc_dmg int; proc_power numeric; pull jsonb; is_pulled boolean;mobkind text:=w->>'kind';
begin
 if w is null then return reborn_internal.farm_trial_step(k,q,s,p_start,p_steps);end if;
 for i in 1..greatest(0,least(100,p_steps)) loop
  if (s->>'hp')::float8<=0 then exit;end if;ms:=ms+50;
  for rec in select e.key,e.value from jsonb_each(pop) e where (e.value->>'hp')::int=0 and (e.value->>'respawnAt')::int<=ms loop
   pop:=jsonb_set(pop,array[rec.key],rec.value||jsonb_build_object('hp',rec.value->'maxHp','x',rec.value->'homeX','y',rec.value->'homeY','respawnAt',0));
  end loop;
  jobs:=coalesce(s->'ascensionPending','[]'::jsonb);remaining:='[]'::jsonb;
  for j in select value job from jsonb_array_elements(jobs) order by (value->>'due')::int loop
   victim:=pop->(j.job->>'id');
   if victim is null or (victim->>'hp')::int<=0 then continue;end if;
   if k='mage' and (j.job->>'due')::int>ms then
    pull:=reborn_internal.forest_nav_move((victim->>'x')::float8,(victim->>'y')::float8,(j.job->>'tx')::float8,(j.job->>'ty')::float8,5.5,12,10);
    victim:=victim||jsonb_build_object('x',pull->'x','y',pull->'y');
    pop:=jsonb_set(pop,array[j.job->>'id'],victim);
   end if;
   if (j.job->>'due')::int>ms then remaining:=remaining||jsonb_build_array(j.job);continue;end if;
   victim_hp:=greatest(0,(victim->>'hp')::int-(j.job->>'damage')::int);
   victim:=victim||jsonb_build_object('hp',victim_hp,'respawnAt',case when victim_hp=0 then ms+coalesce((s->>'mobRespawnMs')::int,6000) else 0 end);
   pop:=jsonb_set(pop,array[j.job->>'id'],victim);
   s:=s||jsonb_build_object('ascensionHits',coalesce((s->>'ascensionHits')::int,0)+1);
   if victim_hp=0 then s:=s||jsonb_build_object('kills',coalesce((s->>'kills')::int,0)+1);end if;
  end loop;
  s:=s||jsonb_build_object('ascensionPending',remaining);
  oldtarget:=target;
  m:=pop->target;
  if target is null or m is null or (m->>'hp')::int<=0 or (rad>0 and ((m->>'x')::float8-ox)^2+((m->>'y')::float8-oy)^2>rad^2) then
   target:=null;
   select e.key into target from jsonb_each(pop) e where (e.value->>'hp')::int>0 and (rad=0 or ((e.value->>'x')::float8-ox)^2+((e.value->>'y')::float8-oy)^2<=rad^2)
   order by ((e.value->>'x')::float8-px)^2+((e.value->>'y')::float8-py)^2,e.key limit 1;
   m:=pop->target;
  end if;
  if target is distinct from oldtarget then
   s:=s||'{"hitNext":0,"mobNext":0,"dotLeft":0,"stunUntil":0,"rootUntil":0,"curseUntil":0,"weakUntil":0}'::jsonb;
  end if;
  previous_hits:=coalesce((s->>'hits')::int,0);
  if target is null then
   s:=reborn_internal.farm_trial_step(k,q,s||jsonb_build_object('mobHp',0,'respawnAt',2147483647,'approaching',true,'hitNext',0,'mobNext',0),ms-50,1);
   phase:='waiting';moving:=false;dist:=null;
  else
   mx:=(m->>'x')::float8;my:=(m->>'y')::float8;dist:=sqrt((mx-px)^2+(my-py)^2);
   s:=s||jsonb_build_object('mobHp',m->'hp','mobMaxHp',m->'maxHp','mobKind',mobkind,'respawnAt',2147483647);
   moving:=false;phase:='combat';
   if dist>player_range and (s->>'hitNext')::int=0 then
    speed:=155*(case when k='mage' and reborn_internal.trial_until(s,'buffs',3)>ms or k='archer' and reborn_internal.trial_until(s,'buffs',5)>ms then 1.1 else 1 end);
    mv:=reborn_internal.forest_nav_move(px,py,mx,my,speed*.05,player_range,12);
    px:=(mv->>'x')::float8;py:=(mv->>'y')::float8;moving:=(mv->>'moving')::boolean;phase:=case when moving then 'moving' else 'blocked' end;
   end if;
   dist:=sqrt((mx-px)^2+(my-py)^2);
   mob_stop:=case when (w->>'ranged')::boolean then 210 else 48 end;mob_reach:=case when (w->>'ranged')::boolean then 250 else 75 end;
   is_pulled:=k='mage' and exists(select 1 from jsonb_array_elements(remaining) v where v->>'id'=target);
   if is_pulled then s:=s||jsonb_build_object('rootUntil',ms+100,'stunUntil',ms+100,'mobNext',greatest(ms+100,coalesce((s->>'mobNext')::int,0))); end if;
   if not is_pulled and (s->>'mobNext')::int>0 and dist>mob_stop+2 and coalesce((s->>'stunUntil')::int,0)<=ms and coalesce((s->>'rootUntil')::int,0)<=ms then
    mv:=reborn_internal.forest_nav_move(mx,my,px,py,(case when mobkind='golem' then 72 else 115 end)*.05,mob_stop,10);
    mx:=(mv->>'x')::float8;my:=(mv->>'y')::float8;dist:=sqrt((mx-px)^2+(my-py)^2);
   end if;
   -- A mob cannot hit from across the spot. Only schedule a bite once close.
   if (s->>'mobNext')::int>0 and dist>mob_reach then s:=s||jsonb_build_object('mobNext',greatest((s->>'mobNext')::int,ms+450));end if;
   incoming_q:=case when (w->>'magic')::boolean then q||jsonb_build_object('pdef',q->'mdef') else q end;
   s:=reborn_internal.farm_trial_step(k,incoming_q,s||jsonb_build_object('approaching',dist>player_range),ms-50,1);
   selected_hp:=(s->>'mobHp')::int;
   m:=m||jsonb_build_object('hp',selected_hp,'x',mx,'y',my,'respawnAt',case when selected_hp=0 then (s->>'respawnAt')::int else 0 end);
   pop:=jsonb_set(pop,array[target],m);
   if coalesce((s->>'ascensionEnabled')::boolean,false) and (s->>'hits')::int>previous_hits and selected_hp<(m->>'maxHp')::int and ms>=coalesce((s->>'ascensionNext')::int,0) and random()<.15 then
    proc_x:=case when k='warrior' then px else mx end;proc_y:=case when k='warrior' then py else my end;
    proc_radius:=case k when 'warrior' then 85 when 'necromancer' then 100 else 110 end;
    proc_power:=coalesce((q->>case when k in ('mage','necromancer') then 'magic' else 'physical' end)::numeric,0);
    if proc_power>0 then
     proc_dmg:=reborn_internal.ascension_damage_amount(k,proc_power,coalesce((s->>case when k in ('mage','necromancer') then 'mobMdef' else 'mobPdef' end)::int,0));
     for j in select e.key,e.value from jsonb_each(pop) e where (e.value->>'hp')::int>0 and ((e.value->>'x')::float8-proc_x)^2+((e.value->>'y')::float8-proc_y)^2<=proc_radius^2
      order by ((e.value->>'x')::float8-proc_x)^2+((e.value->>'y')::float8-proc_y)^2,e.key limit 5 loop
      for wave in 1..(case when k in ('warrior','archer') then 3 else 1 end) loop
       due:=ms+case k when 'mage' then 2000 when 'necromancer' then 500 else 200+(wave-1)*480 end;
       remaining:=remaining||jsonb_build_array(jsonb_build_object('id',j.key,'due',due,'damage',proc_dmg,'tx',proc_x,'ty',proc_y));
      end loop;
     end loop;
     s:=s||jsonb_build_object('ascensionPending',remaining,'ascensionNext',ms+12000,'ascensionProcs',coalesce((s->>'ascensionProcs')::int,0)+1);
    end if;
   end if;
   if selected_hp=0 then target:=null;end if;
  end if;
  if (s->>'hp')::float8<=0 then exit;end if;
 end loop;
 select count(*) into active_count from jsonb_each(pop) e where (e.value->>'hp')::int>0;
 w:=w||jsonb_build_object('x',px,'y',py,'target',target,'distance',dist,'phase',coalesce(phase,'waiting'),'moving',coalesce(moving,false),'population',pop,'alive',active_count);
 return s||jsonb_build_object('world',w,'elapsed',ms);
end $function$
;