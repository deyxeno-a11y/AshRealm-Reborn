-- Live shadow combat: the server owns a simulated pursuit and basic attack
-- schedule driven by accepted shared hit receipts. Does not mutate player HP.
create table if not exists reborn_internal.forest_combat_shadow(
 mob_id text primary key references reborn_internal.shared_wolves(mob_id) on delete cascade,
 generation bigint not null, target_id uuid references public.reborn_characters(id) on delete cascade,
 device_id uuid, x float8 not null,y float8 not null,dir integer not null default 1,
 phase text not null default 'chase' check(phase in ('chase','combat','windup','returning','blocked')),
 last_step_at timestamptz not null, last_input_at timestamptz not null,
 next_attack_at timestamptz not null, hit_at timestamptz,
 attack_seq bigint not null default 0,last_attack_at timestamptz,last_damage integer,last_raw integer,
 damage_source text, attack_landed boolean
);
alter table reborn_internal.forest_combat_shadow enable row level security;
revoke all on reborn_internal.forest_combat_shadow from public,anon,authenticated;
create or replace function reborn_internal.forest_shadow_register()
returns trigger language plpgsql security definer set search_path='' as $$
declare w reborn_internal.shared_wolves%rowtype; pos jsonb;t timestamptz:=clock_timestamp();
begin
 if new.result->>'accepted' is distinct from 'true' or new.result->>'killed'='true' then return new;end if;
 select * into w from reborn_internal.shared_wolves where mob_id=new.mob_id and active and hp>0 and generation=new.generation;
 if not found then return new;end if;
 pos:=reborn_internal.forest_idle_position(w.mob_id,w.generation,w.kind,w.home_x,w.home_y,t);
 insert into reborn_internal.forest_combat_shadow as s(mob_id,generation,target_id,device_id,x,y,dir,last_step_at,last_input_at,next_attack_at)
 values(w.mob_id,w.generation,new.character_id,new.device_id,(pos->>'x')::float8,(pos->>'y')::float8,(pos->>'dir')::int,t,t,t)
 on conflict(mob_id) do update set
 generation=excluded.generation,target_id=excluded.target_id,device_id=excluded.device_id,
 x=case when s.generation=excluded.generation then s.x else excluded.x end,
 y=case when s.generation=excluded.generation then s.y else excluded.y end,
 dir=excluded.dir,phase='chase',last_step_at=t,last_input_at=t,next_attack_at=t,hit_at=null,
 attack_seq=case when s.generation=excluded.generation then s.attack_seq else 0 end,
 last_attack_at=null,last_damage=null,last_raw=null,damage_source=null,attack_landed=null
 where s.generation<>excluded.generation or s.target_id is null or s.phase='returning'
 or not exists(select 1 from public.reborn_world_presence p where p.character_id=s.target_id and p.zone in ('forest','sanctuary') and p.last_seen>t-interval '12 seconds' and (p.x-w.home_x)^2+(p.y-w.home_y)^2<=650^2);
 -- Keep first valid target, including its already scheduled windup.
 update reborn_internal.forest_combat_shadow set last_input_at=t where mob_id=w.mob_id and generation=w.generation;
 return new;
exception when others then
 -- Shadow must never interrupt a real hit/reward.
 raise warning 'forest shadow registration failed: %',sqlstate;return new;
end $$;
revoke execute on function reborn_internal.forest_shadow_register() from public,anon,authenticated;
create trigger reborn_forest_shadow_register after insert on reborn_internal.shared_wolf_hits for each row execute function reborn_internal.forest_shadow_register();

create or replace function reborn_internal.forest_shadow_tick()
returns integer language plpgsql security definer set search_path='' as $$
declare s reborn_internal.forest_combat_shadow%rowtype;w reborn_internal.shared_wolves%rowtype;d reborn_internal.forest_mob_catalog%rowtype;p public.reborn_world_presence%rowtype;
 t timestamptz:=clock_timestamp();ts timestamptz;steps int;i int;n int:=0;distance float8;oldx float8;mv jsonb;reach float8;stop_at float8;speed float8;q jsonb;src text;target_lvl int;target_class text;valid_target boolean;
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
      s.last_damage:=reborn_internal.incoming_damage_v1(d.attack,coalesce((q->>case when d.magic then 'mdef' else 'pdef' end)::float8,0),false,random()*100<coalesce((q->>'evasion')::float8,0));s.damage_source:=src;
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
revoke execute on function reborn_internal.forest_shadow_tick() from public,anon,authenticated;
select cron.schedule('reborn-forest-combat-shadow','1 second','select reborn_internal.forest_shadow_tick()');
-- Attach shadow state without overriding existing live idle/HP coordinates.
create or replace function reborn_internal.forest_motion_snapshot(p_token text,p_character_id uuid,p_device_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare snapshot jsonb;rows jsonb;t timestamptz:=to_timestamp(floor(extract(epoch from clock_timestamp())*4)/4);
begin
 snapshot:=reborn_internal.shared_forest_api(p_token,p_character_id,p_device_id,'snapshot',null,null,null,null,'all');
 if snapshot->>'ok' is distinct from 'true' then return snapshot;end if;
 select coalesce(jsonb_agg(e.row||jsonb_build_object('motionAt',floor(extract(epoch from t)*1000)::bigint)||reborn_internal.forest_idle_position(w.mob_id,w.generation,w.kind,w.home_x,w.home_y,t)
 ||case when s.mob_id is null then '{}'::jsonb else jsonb_build_object('shadow',jsonb_build_object('x',s.x,'y',s.y,'dir',s.dir,'phase',s.phase,'targetSelf',s.target_id=p_character_id,'sequence',s.attack_seq,'attackAt',s.last_attack_at,'landed',s.attack_landed,'damage',case when s.target_id=p_character_id then s.last_damage end,'source',case when s.target_id=p_character_id then s.damage_source end)) end order by w.mob_id),'[]'::jsonb)
 into rows from jsonb_array_elements(snapshot->'mobs') e(row) join reborn_internal.shared_wolves w on w.mob_id=e.row->>'id' and w.generation=(e.row->>'generation')::bigint and w.active
 left join reborn_internal.forest_combat_shadow s on s.mob_id=w.mob_id and s.generation=w.generation and w.hp>0;
 return snapshot||jsonb_build_object('mobs',rows);
end $$;
notify pgrst,'reload schema';