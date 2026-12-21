-- Isolated live server farm trial. It cannot write real player inventory, rewards,
-- XP, world mobs or combat ownership. A 1-second cron drives 50ms simulation steps.
create table if not exists reborn_internal.farm_trials(
 character_id uuid primary key references public.reborn_characters(id) on delete cascade,
 device_id uuid not null, class_id text not null, level integer not null,
 stats jsonb not null, state jsonb not null, status text not null check(status in ('running','stopped','dead','finished')),
 started_at timestamptz not null, ends_at timestamptz not null, last_tick_at timestamptz not null,
 elapsed_ms integer not null default 0, revision bigint not null default 1
);
alter table reborn_internal.farm_trials enable row level security;
revoke all on reborn_internal.farm_trials from public,anon,authenticated;
create index if not exists farm_trials_running_idx on reborn_internal.farm_trials(last_tick_at) where status='running';
create or replace function reborn_internal.farm_trial_step(p_class text,p_stats jsonb,p_state jsonb,p_start int,p_steps int)
returns jsonb language plpgsql volatile set search_path='' as $$
declare s jsonb:=p_state; hp float8:=(s->>'hp')::float8; mp float8:=(s->>'mp')::float8; maxhp float8:=(p_stats->>'hp')::float8; maxmp float8:=(p_stats->>'mp')::float8;
 vit float8:=(p_stats->>'vit')::float8; wis float8:=(p_stats->>'wis')::float8; power float8:=(p_stats->>case when p_class in ('mage','necromancer') then 'magic' else 'physical' end)::float8;
 accuracy float8:=(p_stats->>'accuracy')::float8; crit float8:=(p_stats->>'crit')::float8; evasion float8:=(p_stats->>'evasion')::float8; speed float8:=greatest(1,(p_stats->>'speed')::float8/100);
 pd float8:=(p_stats->>'pdef')::float8; mob_hp int:=(s->>'mobHp')::int; hp_limit float8:=(s->>'potionHp')::float8; mp_limit float8:=(s->>'potionMp')::float8;
 pot int:=(s->>'potions')::int; soul int:=(s->>'charges')::int; potion_next int:=(s->>'potionNext')::int; cast_next int:=(s->>'castNext')::int; hit_next int:=(s->>'hitNext')::int; mob_next int:=(s->>'mobNext')::int;
 respawn int:=(s->>'respawnAt')::int; kills int:=(s->>'kills')::int; hits int:=(s->>'hits')::int; misses int:=(s->>'misses')::int; received int:=(s->>'received')::int; used int:=(s->>'potionsUsed')::int;
 charges_used int:=(s->>'chargesUsed')::int; ms int:=p_start; tick int; dmg int; resources jsonb; event text:=s->>'lastEvent'; charged boolean; critical boolean;
begin
 for tick in 1..greatest(0,least(100,p_steps)) loop
  if hp<=0 then exit;end if;
  ms:=ms+50;
  if pot>0 and ms>=potion_next and (hp/maxhp*100<hp_limit or mp/maxmp*100<mp_limit) and (hp<maxhp or mp<maxmp) and (s->>'autoPotion')::boolean then
   hp:=least(maxhp,hp+(s->>'potionHeal')::float8);mp:=least(maxmp,mp+(s->>'potionMana')::float8);pot:=pot-1;used:=used+1;potion_next:=ms+1000;event:='potion';
  end if;
  resources:=reborn_internal.resource_step_v1(hp,mp,maxhp,maxmp,vit,wis,.05,(s->>'mpBuff')::boolean);
  hp:=(resources->>'hp')::float8;mp:=(resources->>'mp')::float8;
  if mob_hp=0 and ms>=respawn then mob_hp:=100;cast_next:=ms;mob_next:=0;hit_next:=0;event:='respawn';end if;
  if mob_hp>0 and ms>=cast_next and hit_next=0 then
   hit_next:=ms+(ceil(420/speed/50)*50)::int;
   cast_next:=ms+greatest(250,(floor(850/speed/50)*50+100)::int);
  end if;
  if mob_hp>0 and hit_next>0 and ms>=hit_next then
   hit_next:=0;
   if random()*100>least(100,accuracy) then misses:=misses+1;event:='miss';
   else
    critical:=random()*100<crit;charged:=soul>0;
    if charged then soul:=soul-1;charges_used:=charges_used+1;end if;
    dmg:=reborn_internal.outgoing_damage_v1(p_class,'wolf',jsonb_build_object('raw',case when p_class='necromancer' then 3 else 15 end,'power',power,'defense',0,'charged',charged,'buff',false,'critical',critical,'pierce',false));
    hits:=hits+1;mob_hp:=greatest(0,mob_hp-dmg);event:=case when critical then 'critical' else 'hit' end;
    if mob_hp=0 then kills:=kills+1;respawn:=ms+15000;mob_next:=0;event:='kill';
    elsif mob_next=0 then mob_next:=ms+450;end if;
   end if;
  end if;
  if mob_hp>0 and mob_next>0 and ms>=mob_next then
   dmg:=reborn_internal.incoming_damage_v1(5,pd,false,random()*100<evasion);
   hp:=greatest(0,hp-dmg);received:=received+dmg;mob_next:=ms+1800;event:=case when hp=0 then 'death' else 'incoming' end;
  end if;
 end loop;
 return s||jsonb_build_object('hp',hp,'mp',mp,'mobHp',mob_hp,'potions',pot,'charges',soul,'potionsUsed',used,'chargesUsed',charges_used,'kills',kills,'hits',hits,'misses',misses,'received',received,'potionNext',potion_next,'castNext',cast_next,'hitNext',hit_next,'mobNext',mob_next,'respawnAt',respawn,'lastEvent',event,'elapsed',ms);
end $$;
revoke execute on function reborn_internal.farm_trial_step(text,jsonb,jsonb,integer,integer) from public,anon,authenticated;
create or replace function reborn_internal.farm_trial_tick()
returns integer language plpgsql security definer set search_path='' as $$
declare r reborn_internal.farm_trials%rowtype; s jsonb;t timestamptz:=clock_timestamp();steps int;n int:=0;
begin
 for r in select * from reborn_internal.farm_trials where status='running' order by last_tick_at limit 32 for update skip locked loop
  steps:=least(100,greatest(0,floor(extract(epoch from(least(t,r.ends_at)-r.last_tick_at))*20)::int));
  s:=reborn_internal.farm_trial_step(r.class_id,r.stats,r.state,r.elapsed_ms,steps);
  update reborn_internal.farm_trials set state=s,elapsed_ms=(s->>'elapsed')::int,last_tick_at=case when t>=r.ends_at then t else r.last_tick_at+make_interval(secs=>steps*.05) end,
  status=case when (s->>'hp')::float8<=0 then 'dead' when t>=r.ends_at then 'finished' else 'running' end,revision=revision+1 where character_id=r.character_id;
  n:=n+1;
 end loop;return n;
end $$;
revoke execute on function reborn_internal.farm_trial_tick() from public,anon,authenticated;
create or replace function reborn_internal.farm_trial_api(p_token text,p_character_id uuid,p_device_id uuid,p_action text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare aid uuid;k text;lvl int;r reborn_internal.farm_trials%rowtype;m reborn_internal.combat_loadout_mirrors%rowtype;stats jsonb;s jsonb;potions int:=0;charges int:=0;potion_hp float8:=60;potion_mp float8:=30;auto_potion boolean:=true;efficiency float8:=0;amount jsonb;source text:='base';t timestamptz:=clock_timestamp();mp_buff boolean:=false;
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
  s:=jsonb_build_object('source',source,'hp',stats->'hp','mp',stats->'mp','mobHp',100,'potions',potions,'charges',charges,'potionHp',potion_hp,'potionMp',potion_mp,'autoPotion',auto_potion,'potionHeal',amount->'hp','potionMana',amount->'mp','mpBuff',mp_buff,'potionNext',0,'castNext',0,'hitNext',0,'mobNext',0,'respawnAt',0,'kills',0,'hits',0,'misses',0,'received',0,'potionsUsed',0,'chargesUsed',0,'lastEvent','start','elapsed',0);
  insert into reborn_internal.farm_trials(character_id,device_id,class_id,level,stats,state,status,started_at,ends_at,last_tick_at,elapsed_ms)
  values(p_character_id,p_device_id,k,lvl,stats,s,'running',t,t+interval '5 minutes',t,0)
  on conflict(character_id) do update set device_id=excluded.device_id,class_id=excluded.class_id,level=excluded.level,stats=excluded.stats,state=excluded.state,status='running',started_at=t,ends_at=excluded.ends_at,last_tick_at=t,elapsed_ms=0,revision=reborn_internal.farm_trials.revision+1
  returning * into r;
 end if;
 return jsonb_build_object('ok',true,'testOnly',true,'trial',case when r.character_id is null then null else to_jsonb(r) end);
end $$;
revoke execute on function reborn_internal.farm_trial_api(text,uuid,uuid,text) from public;
grant execute on function reborn_internal.farm_trial_api(text,uuid,uuid,text) to anon,authenticated;
create or replace function public.reborn_farm_trial(p_token text,p_character_id uuid,p_device_id uuid,p_action text)
returns jsonb language sql security invoker set search_path='' as $$select reborn_internal.farm_trial_api(p_token,p_character_id,p_device_id,p_action)$$;
revoke execute on function public.reborn_farm_trial(text,uuid,uuid,text) from public;
grant execute on function public.reborn_farm_trial(text,uuid,uuid,text) to anon,authenticated;
notify pgrst,'reload schema';
