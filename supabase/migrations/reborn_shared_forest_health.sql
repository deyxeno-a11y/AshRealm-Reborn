-- Extend shared health in place; existing wolf HP, generations and receipts are retained.
alter table reborn_internal.shared_wolves add column if not exists kind text not null default 'wolf';
alter table reborn_internal.shared_wolves add column if not exists max_hp integer not null default 100;
alter table reborn_internal.shared_wolves add column if not exists respawn_seconds integer not null default 15;
alter table reborn_internal.shared_wolves drop constraint shared_wolves_hp_check;
alter table reborn_internal.shared_wolves add constraint shared_forest_hp_check check(hp between 0 and max_hp and max_hp>0);
with defs(kind,i,amount,max_hp) as (values
 ('boar',0,28,160),('wolf',1,32,100),('bandit',2,26,220),('spirit',3,24,280),('golem',4,22,350),('spider',5,24,420),
 ('bear',6,22,500),('leprechaun',7,22,580),('thorn',8,18,650),('bog',9,18,730),('crypt',10,16,850),
 ('cinder',11,16,930),('crystal',12,16,1000),('wraith',13,16,1070),('knight',14,14,1200),('sentinel',15,14,1350)
), points as (
 select d.*,j,3764+(i%4)*1672 as cx,(case when i%8<4 then 340 else 1050 end)+(i/8)*1500 as cy,
 j*2.399963+case when i>=8 then i*.4 else 0 end as angle,
 case when kind='wolf' then 35+sqrt((j+.5)/amount)*245 when i>=8 then 35+sqrt((j+.5)/amount)*205 else 30+sqrt((j+.5)/amount)*225 end as rad
 from defs d cross join lateral generate_series(0,amount-1) j
)
insert into reborn_internal.shared_wolves(mob_id,kind,home_x,home_y,hp,max_hp,respawn_seconds)
select kind||'-'||j,kind,cx+cos(angle)*rad,cy+sin(angle)*rad,max_hp,max_hp,case when i>=8 then 18 else 15 end from points
on conflict(mob_id) do nothing;
create index if not exists shared_forest_due_idx on reborn_internal.shared_wolves(respawn_at) where hp=0;
create index if not exists shared_forest_idle_idx on reborn_internal.shared_wolves(last_hit_at) where hp>0 and hp<max_hp;

create or replace function reborn_internal.shared_forest_tick()
returns integer language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 with due as (
 select mob_id from reborn_internal.shared_wolves
 where (hp=0 and respawn_at<=clock_timestamp()) or (hp>0 and hp<max_hp and last_hit_at<clock_timestamp()-interval '15 seconds')
 order by mob_id for update skip locked
 )
 update reborn_internal.shared_wolves m set hp=m.max_hp,generation=m.generation+1,revision=m.revision+1,last_hit_at=null,respawn_at=null
 from due where m.mob_id=due.mob_id;
 get diagnostics n=row_count;
 if n>0 then perform reborn_internal.touch_hint('reborn-combat:forest');end if;
 return n;
end $$;
revoke execute on function reborn_internal.shared_forest_tick() from public,anon,authenticated;

create or replace function reborn_internal.shared_forest_api(p_token text,p_character_id uuid,p_device_id uuid,p_action text,p_mob_id text,p_generation bigint,p_hit_id uuid,p_damage integer,p_scope text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare aid uuid; w reborn_internal.shared_wolves%rowtype; previous reborn_internal.shared_wolf_hits%rowtype; result jsonb; reward jsonb; dead boolean; cfg jsonb; disabled text[]; px float8; py float8;
begin
 select account_id into aid from public.reborn_sessions where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and expires_at>now();
 if aid is null then return jsonb_build_object('error','session_expired');end if;
 if not exists(select 1 from public.reborn_characters where id=p_character_id and account_id=aid) then return jsonb_build_object('error','character_not_found');end if;
 if p_device_id is null then return jsonb_build_object('error','invalid_device');end if;
 if p_scope not in ('all','wolf') then return jsonb_build_object('error','invalid_scope');end if;
 select value into cfg from public.reborn_live_config where key='world.monsters' and enabled;
 select coalesce(array_agg(m.kind),'{}'::text[]) into disabled from reborn_internal.forest_mob_catalog m
 where coalesce((cfg->'mobs'->m.kind) ? 'hp',false) or coalesce((cfg->'spots'->m.kind) ? 'count',false);
 if p_scope='wolf' and 'wolf'=any(disabled) then return jsonb_build_object('error','wolf_config_override');end if;
 if p_action='snapshot' then
   perform reborn_internal.shared_forest_tick();
   select p.x,p.y into px,py from public.reborn_world_presence p where p.character_id=p_character_id and p.zone in ('forest','sanctuary') and p.last_seen>now()-interval '12 seconds';
   return jsonb_build_object('ok',true,'disabledKinds',to_jsonb(disabled),'mobs',coalesce((select jsonb_agg(jsonb_build_object('id',mob_id,'kind',kind,'hp',hp,'maxHp',max_hp,'generation',generation,'revision',revision) order by mob_id)
   from reborn_internal.shared_wolves where not(kind=any(disabled)) and (p_scope='wolf' and kind='wolf' or p_scope='all' and px is not null and power(home_x-px,2)+power(home_y-py,2)<=power(1800,2))),'[]'::jsonb));
 end if;
 if p_action<>'hit' or p_hit_id is null or p_generation is null or p_damage is null or p_damage<=0 or p_damage>10000000 then return jsonb_build_object('error','invalid_hit');end if;
 perform pg_advisory_xact_lock(hashtextextended(p_character_id::text||':wolf:'||p_hit_id::text,0));
 select * into previous from reborn_internal.shared_wolf_hits h where h.character_id=p_character_id and h.hit_id=p_hit_id;
 if found then
   if previous.device_id<>p_device_id or previous.mob_id<>p_mob_id or previous.generation<>p_generation or previous.damage<>p_damage then return jsonb_build_object('error','hit_mismatch');end if;
   return previous.result||jsonb_build_object('duplicate',true);
 end if;
 select * into w from reborn_internal.shared_wolves where mob_id=p_mob_id for update;
 if not found or (p_scope='wolf' and w.kind<>'wolf') then return jsonb_build_object('error','invalid_monster');end if;
 if w.kind=any(disabled) then return jsonb_build_object('error','mob_config_override');end if;
 if not exists(select 1 from public.reborn_world_presence p where p.character_id=p_character_id and p.zone in ('forest','sanctuary') and p.last_seen>now()-interval '12 seconds' and power(p.x-w.home_x,2)+power(p.y-w.home_y,2)<=power(1100,2)) then return jsonb_build_object('error','not_near_monster');end if;
 if (w.hp=0 and w.respawn_at<=clock_timestamp()) or (w.hp>0 and w.hp<w.max_hp and w.last_hit_at<clock_timestamp()-interval '15 seconds') then
   update reborn_internal.shared_wolves set hp=max_hp,generation=generation+1,revision=revision+1,last_hit_at=null,respawn_at=null where mob_id=w.mob_id returning * into w;
 end if;
 if w.generation<>p_generation or w.hp=0 then return jsonb_build_object('ok',true,'accepted',false,'mob',jsonb_build_object('id',w.mob_id,'kind',w.kind,'hp',w.hp,'maxHp',w.max_hp,'generation',w.generation,'revision',w.revision));end if;
 if (select count(*) from reborn_internal.shared_wolf_hits where character_id=p_character_id and created_at>now()-interval '10 seconds')>=200 then return jsonb_build_object('error','rate_limited');end if;
 dead:=p_damage>=w.hp;
 if dead then
   reward:=reborn_internal.forest_reward(p_token,p_character_id,p_device_id,'kill',p_hit_id,w.mob_id);
   if not coalesce((reward->>'ok')::boolean,false) then return reward;end if;
 end if;
 update reborn_internal.shared_wolves set hp=greatest(0,hp-p_damage),revision=revision+1,last_hit_at=clock_timestamp(),
 respawn_at=case when dead then clock_timestamp()+make_interval(secs=>respawn_seconds) else null end
 where mob_id=w.mob_id returning * into w;
 result:=jsonb_build_object('ok',true,'accepted',true,'killed',dead,'mob',jsonb_build_object('id',w.mob_id,'kind',w.kind,'hp',w.hp,'maxHp',w.max_hp,'generation',w.generation,'revision',w.revision),'reward',reward);
 insert into reborn_internal.shared_wolf_hits(character_id,hit_id,device_id,mob_id,generation,damage,result) values(p_character_id,p_hit_id,p_device_id,w.mob_id,p_generation,p_damage,result);
 perform reborn_internal.touch_hint('reborn-combat:forest');
 return result;
end $$;
revoke execute on function reborn_internal.shared_forest_api(text,uuid,uuid,text,text,bigint,uuid,integer,text) from public;
grant execute on function reborn_internal.shared_forest_api(text,uuid,uuid,text,text,bigint,uuid,integer,text) to anon,authenticated;
create or replace function reborn_internal.shared_wolf_api(p_token text,p_character_id uuid,p_device_id uuid,p_action text,p_mob_id text,p_generation bigint,p_hit_id uuid,p_damage integer)
returns jsonb language sql security definer set search_path='' as $$
 select reborn_internal.shared_forest_api(p_token,p_character_id,p_device_id,p_action,p_mob_id,p_generation,p_hit_id,p_damage,'wolf')
$$;
create or replace function public.reborn_shared_forest(p_token text,p_character_id uuid,p_device_id uuid,p_action text,p_mob_id text default null,p_generation bigint default null,p_hit_id uuid default null,p_damage integer default null)
returns jsonb language sql security invoker set search_path='' as $$
 select reborn_internal.shared_forest_api(p_token,p_character_id,p_device_id,p_action,p_mob_id,p_generation,p_hit_id,p_damage,'all')
$$;
revoke execute on function public.reborn_shared_forest(text,uuid,uuid,text,text,bigint,uuid,integer) from public;
grant execute on function public.reborn_shared_forest(text,uuid,uuid,text,text,bigint,uuid,integer) to anon,authenticated;
notify pgrst,'reload schema';