create table if not exists reborn_internal.ascension_pending_hits (
 hit_id uuid primary key, proc_id uuid not null, character_id uuid not null references public.reborn_characters(id) on delete cascade, device_id uuid not null, mob_id text not null, generation bigint not null,
 class_id text not null check(class_id in ('mage','warrior','archer','necromancer')),
 wave int not null check(wave between 1 and 3), damage int not null check(damage>0),
 started_at timestamptz not null, due_at timestamptz not null, expires_at timestamptz not null,
 x float8 not null,y float8 not null,tx float8 not null,ty float8 not null,
 finished_at timestamptz,result jsonb,
 unique(character_id,proc_id,mob_id,wave)
);
create index if not exists ascension_pending_owner on reborn_internal.ascension_pending_hits(character_id,device_id,due_at) where finished_at is null;
create index if not exists ascension_pending_pull on reborn_internal.ascension_pending_hits(mob_id,generation,due_at) where class_id='mage' and finished_at is null;
alter table reborn_internal.ascension_pending_hits enable row level security;
revoke all on reborn_internal.ascension_pending_hits from public,anon,authenticated;

create or replace function reborn_internal.ascension_pull_position(p_x float8,p_y float8,p_tx float8,p_ty float8,p_elapsed float8)
returns jsonb language plpgsql stable set search_path='' as $$
declare x float8:=p_x;y float8:=p_y;i int;pos jsonb;steps int:=greatest(0,least(40,floor(p_elapsed*20)::int));
begin
 for i in 1..steps loop
 pos:=reborn_internal.forest_nav_move(x,y,p_tx,p_ty,5.5,12,10);
 x:=(pos->>'x')::float8;y:=(pos->>'y')::float8;
 end loop;
 return jsonb_build_object('x',x,'y',y);
end; $$;
revoke all on function reborn_internal.ascension_pull_position(float8,float8,float8,float8,float8) from public,anon,authenticated;

create or replace function reborn_internal.ascension_process_pending(p_token text,p_character_id uuid,p_device_id uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare job reborn_internal.ascension_pending_hits%rowtype; r jsonb; pos jsonb; t timestamptz:=clock_timestamp(); w reborn_internal.shared_wolves%rowtype;
begin
 if not exists(select 1 from public.reborn_sessions s join public.reborn_characters c on c.account_id=s.account_id where c.id=p_character_id and s.token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and s.expires_at>now()) then return '[]'::jsonb; end if;
 delete from reborn_internal.ascension_pending_hits where character_id=p_character_id and expires_at<t-interval '30 seconds';
 for job in select * from reborn_internal.ascension_pending_hits where character_id=p_character_id and device_id=p_device_id and finished_at is null and due_at<=t order by due_at, mob_id,wave for update skip locked loop
  r:=null;
  if job.expires_at>=t and exists(select 1 from reborn_internal.ascension_oaths where character_id=p_character_id and stage=1) then
   select * into w from reborn_internal.shared_wolves where mob_id=job.mob_id and generation=job.generation and active and hp>0 for update skip locked;
   if not found then
    if exists(select 1 from reborn_internal.shared_wolves where mob_id=job.mob_id and generation=job.generation and active and hp>0) then continue; end if;
   else
    pos:=case when job.class_id='mage' then reborn_internal.ascension_pull_position(job.x,job.y,job.tx,job.ty,2) else jsonb_build_object('x',job.x,'y',job.y) end;
    r:=reborn_internal.shared_forest_api(p_token,p_character_id,p_device_id,'hit',job.mob_id,job.generation,job.hit_id,job.damage,'all');
    if r->>'accepted'='true' then
     if job.class_id='mage' and r->>'killed'<>'true' then
      update reborn_internal.forest_combat_shadow set x=(pos->>'x')::float8,y=(pos->>'y')::float8,last_step_at=t,hit_at=null,next_attack_at=t+interval '400 milliseconds' where mob_id=job.mob_id and generation=job.generation;
     end if;
     r:=r||jsonb_build_object('id',job.hit_id,'procId',job.proc_id,'wave',job.wave,'damage',job.damage,'x',pos->'x','y',pos->'y');
    else r:=null;end if;
   end if;
  end if;
  update reborn_internal.ascension_pending_hits set finished_at=t,result=r where hit_id=job.hit_id;
 end loop;
 return coalesce((select jsonb_agg(result order by due_at,mob_id,wave) from reborn_internal.ascension_pending_hits where character_id=p_character_id and device_id=p_device_id and finished_at>t-interval '8 seconds' and result is not null),'[]'::jsonb);
end; $$;
revoke all on function reborn_internal.ascension_process_pending(text,uuid,uuid) from public,anon,authenticated;
CREATE OR REPLACE FUNCTION reborn_internal.apply_ascension_proc(p_token text, p_character_id uuid, p_device_id uuid, p_mob_id text, p_generation bigint, p_base_hit uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare k text; lv int; skill text; pwr numeric; stats jsonb; origin record; player record; mob record; wave int; hit uuid; outcome jsonb; results jsonb:='[]'; delay_ms int; t timestamptz:=clock_timestamp(); radius numeric; cx float8; cy float8;
begin
 -- Only reached inside the authenticated, accepted base-hit transaction.
 select c.class_id,coalesce(p.level,c.level),o.reward_key into k,lv,skill
 from public.reborn_characters c left join public.reborn_character_progress p on p.character_id=c.id
 join reborn_internal.ascension_oaths o on o.character_id=c.id and o.stage=1 where c.id=p_character_id;
 if not found or lv<20 or skill is distinct from (case k when 'mage' then 'gravity_collapse' when 'necromancer' then 'phantom_scythe' when 'warrior' then 'blade_dance' when 'archer' then 'phantom_volley' end) then return null; end if;
 if not exists(select 1 from reborn_internal.shared_wolf_hits h where h.character_id=p_character_id and h.hit_id=p_base_hit and h.device_id=p_device_id and h.mob_id=p_mob_id and h.generation=p_generation and h.damage>0 and h.result->>'accepted'='true') then return null; end if;
 if exists(select 1 from reborn_internal.ascension_cooldowns where character_id=p_character_id and ready_at>t) or random()>=.15 then return null; end if;
 select w.home_x,w.home_y,coalesce(s.x,(pos->>'x')::float8) x,coalesce(s.y,(pos->>'y')::float8) y into origin
 from reborn_internal.shared_wolves w left join reborn_internal.forest_combat_shadow s on s.mob_id=w.mob_id and s.generation=w.generation
 cross join lateral (select reborn_internal.forest_idle_position(w.mob_id,w.generation,w.kind,w.home_x,w.home_y,t) pos) f
 where w.mob_id=p_mob_id and w.generation=p_generation;
 if not found then return null;end if;
 select x,y into player from public.reborn_world_presence where character_id=p_character_id and zone in ('forest','sanctuary') and last_seen>t-interval '12 seconds';
 if not found then return null;end if;
 cx:=case when k='warrior' then player.x else origin.x end;
 cy:=case when k='warrior' then player.y else origin.y end;
 radius:=case k when 'warrior' then 85 when 'necromancer' then 100 else 110 end;
 select calculated into stats from reborn_internal.combat_loadout_mirrors where character_id=p_character_id and device_id=p_device_id and matches and snapshot->'level'=to_jsonb(lv) and updated_at>t-interval '2 minutes';
 if stats is null then stats:=reborn_internal.combat_stats_v2(k,lv,'[0,0,0,0,0,0]','[]','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0}',0);end if;
 pwr:=coalesce((stats->>case when k in ('mage','necromancer') then 'magic' else 'physical' end)::numeric,0);
 if pwr<=0 then return null; end if;
 insert into reborn_internal.ascension_cooldowns(character_id,ready_at) values(p_character_id,t+interval '12 seconds')
 on conflict(character_id) do update set ready_at=excluded.ready_at where reborn_internal.ascension_cooldowns.ready_at<=t;
 if not found then return null;end if;
 -- Lock only available targets, in deterministic order; concurrent fights are never blocked by this AoE.
 for mob in
 select w.mob_id,w.generation,w.kind,coalesce(s.x,(pos->>'x')::float8) x,coalesce(s.y,(pos->>'y')::float8) y,
 case when k in ('mage','necromancer') then d.mdef else d.pdef end defense
 from reborn_internal.shared_wolves w join reborn_internal.forest_mob_catalog d on d.kind=w.kind and d.enabled
 left join reborn_internal.forest_combat_shadow s on s.mob_id=w.mob_id and s.generation=w.generation
 cross join lateral (select reborn_internal.forest_idle_position(w.mob_id,w.generation,w.kind,w.home_x,w.home_y,t) pos) f
 where w.active and w.hp>0 and (w.home_x-player.x)^2+(w.home_y-player.y)^2<=1100^2
 and (coalesce(s.x,(pos->>'x')::float8)-cx)^2+(coalesce(s.y,(pos->>'y')::float8)-cy)^2<=radius^2
 order by (coalesce(s.x,(pos->>'x')::float8)-cx)^2+(coalesce(s.y,(pos->>'y')::float8)-cy)^2,w.mob_id
 limit 5 for update of w skip locked
 loop
 for wave in 1..(case when k in ('warrior','archer') then 3 else 1 end) loop
 hit:=gen_random_uuid();
 delay_ms:=case k when 'mage' then 2000 when 'necromancer' then 500 else 200+(wave-1)*480 end;
 insert into reborn_internal.ascension_pending_hits(hit_id,proc_id,character_id,device_id,mob_id,generation,class_id,wave,damage,started_at,due_at,expires_at,x,y,tx,ty)
 values(hit,p_base_hit,p_character_id,p_device_id,mob.mob_id,mob.generation,k,wave,reborn_internal.ascension_damage_amount(k,pwr,mob.defense),t,t+make_interval(secs=>delay_ms/1000.0),t+interval '9 seconds',mob.x,mob.y,cx,cy)
 on conflict do nothing;
 end loop;
 end loop;
 return jsonb_build_object('id',p_base_hit,'skill',skill,'class',k,'x',player.x,'y',player.y,'tx',cx,'ty',cy,'hits',results,'queued',true,'readyAt',t+interval '12 seconds');
end; $function$
;
CREATE OR REPLACE FUNCTION reborn_internal.forest_motion_snapshot(p_token text, p_character_id uuid, p_device_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare snapshot jsonb;rows jsonb; impacts jsonb;t timestamptz:=to_timestamp(floor(extract(epoch from clock_timestamp())*4)/4);
begin
 impacts:=reborn_internal.ascension_process_pending(p_token,p_character_id,p_device_id);
 snapshot:=reborn_internal.shared_forest_api(p_token,p_character_id,p_device_id,'snapshot',null,null,null,null,'all');
 if snapshot->>'ok' is distinct from 'true' then return snapshot;end if;
 select coalesce(jsonb_agg(e.row||jsonb_build_object('motionAt',floor(extract(epoch from t)*1000)::bigint)||reborn_internal.forest_idle_position(w.mob_id,w.generation,w.kind,w.home_x,w.home_y,t)
 ||case when s.mob_id is null then '{}'::jsonb else jsonb_build_object('shadow',jsonb_build_object('x',s.x,'y',s.y,'dir',s.dir,'phase',s.phase,'targetSelf',s.target_id=p_character_id,'sequence',s.attack_seq,'attackAt',s.last_attack_at,'landed',s.attack_landed,'damage',case when s.target_id=p_character_id then s.last_damage end,'source',case when s.target_id=p_character_id then s.damage_source end)) end||case when pull.hit_id is null then '{}'::jsonb else reborn_internal.ascension_pull_position(pull.x,pull.y,pull.tx,pull.ty,extract(epoch from t-pull.started_at)::float8)||jsonb_build_object('pullMs',greatest(0,extract(epoch from pull.due_at-t)*1000)::int) end order by w.mob_id),'[]'::jsonb)
 into rows from jsonb_array_elements(snapshot->'mobs') e(row) join reborn_internal.shared_wolves w on w.mob_id=e.row->>'id' and w.generation=(e.row->>'generation')::bigint and w.active
 left join reborn_internal.forest_combat_shadow s on s.mob_id=w.mob_id and s.generation=w.generation and w.hp>0
 left join lateral(select j.* from reborn_internal.ascension_pending_hits j where j.mob_id=w.mob_id and j.generation=w.generation and j.class_id='mage' and j.finished_at is null and j.due_at>t and w.hp>0 order by j.started_at,j.hit_id limit 1) pull on true;
 return snapshot||jsonb_build_object('mobs',rows,'ascensionHits',impacts);
end $function$
;
CREATE OR REPLACE FUNCTION reborn_internal.forest_shadow_tick()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s reborn_internal.forest_combat_shadow%rowtype;w reborn_internal.shared_wolves%rowtype;d reborn_internal.forest_mob_catalog%rowtype;p public.reborn_world_presence%rowtype;
 t timestamptz:=clock_timestamp();ts timestamptz;steps int;i int;n int:=0;distance float8;oldx float8;mv jsonb;reach float8;stop_at float8;speed float8;q jsonb;src text;target_lvl int;target_class text;valid_target boolean;runtime jsonb;guard boolean;eva float8;shield float8;ms bigint; pull record;
begin
 for s in select * from reborn_internal.forest_combat_shadow order by last_step_at for update skip locked loop
  select * into w from reborn_internal.shared_wolves where mob_id=s.mob_id;
  if not found or not w.active or w.hp<=0 or w.generation<>s.generation then delete from reborn_internal.forest_combat_shadow where mob_id=s.mob_id;continue;end if;
  select * into pull from reborn_internal.ascension_pending_hits where mob_id=w.mob_id and generation=w.generation and class_id='mage' and finished_at is null and due_at>t order by started_at,hit_id limit 1;
  if found then
   mv:=reborn_internal.ascension_pull_position(pull.x,pull.y,pull.tx,pull.ty,extract(epoch from t-pull.started_at)::float8);
   update reborn_internal.forest_combat_shadow set x=(mv->>'x')::float8,y=(mv->>'y')::float8,hit_at=null,next_attack_at=pull.due_at,last_step_at=t where mob_id=s.mob_id;
   continue;
  end if;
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
end $function$
;
notify pgrst,'reload schema';