-- Shared wolf HP pilot. Damage is calculated by existing client class formulas;
-- server owns HP, death, life generation, respawn and the single kill reward.
create table if not exists reborn_internal.shared_wolves(
 mob_id text primary key, home_x double precision not null, home_y double precision not null,
 hp integer not null check(hp between 0 and 100), generation bigint not null default 1,
 revision bigint not null default 0, last_hit_at timestamptz, respawn_at timestamptz
);
insert into reborn_internal.shared_wolves(mob_id,home_x,home_y,hp)
select 'wolf-'||j,5436+cos(j*2.399963)*(35+sqrt((j+.5)/32)*245),340+sin(j*2.399963)*(35+sqrt((j+.5)/32)*245),100
from generate_series(0,31) j on conflict(mob_id) do nothing;
alter table reborn_internal.shared_wolves enable row level security;
revoke all on reborn_internal.shared_wolves from public,anon,authenticated;
create table if not exists reborn_internal.shared_wolf_hits(
 character_id uuid not null references public.reborn_characters(id) on delete cascade,
 hit_id uuid not null, device_id uuid not null, mob_id text not null references reborn_internal.shared_wolves(mob_id),
 generation bigint not null, damage integer not null, result jsonb not null, created_at timestamptz not null default now(),
 primary key(character_id,hit_id)
);
alter table reborn_internal.shared_wolf_hits enable row level security;
revoke all on reborn_internal.shared_wolf_hits from public,anon,authenticated;
create index if not exists shared_wolf_hits_rate_idx on reborn_internal.shared_wolf_hits(character_id,created_at);
create or replace function reborn_internal.touch_hint(p_topic text)
returns void language sql security definer set search_path='' as $$
 insert into public.reborn_realtime_hints(topic) select p_topic
 where p_topic in ('reborn-world:city','reborn-world:road','reborn-world:forest','reborn-world:sanctuary','reborn-live-config','reborn-combat:forest')
 on conflict(topic) do update set revision=public.reborn_realtime_hints.revision+1,updated_at=clock_timestamp()
 where public.reborn_realtime_hints.updated_at < clock_timestamp()-interval '250 milliseconds'
$$;
revoke execute on function reborn_internal.touch_hint(text) from public,anon,authenticated;
create or replace function reborn_internal.shared_wolf_api(p_token text,p_character_id uuid,p_device_id uuid,p_action text,p_mob_id text,p_generation bigint,p_hit_id uuid,p_damage integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare aid uuid; w reborn_internal.shared_wolves%rowtype; previous reborn_internal.shared_wolf_hits%rowtype; result jsonb; reward jsonb; n integer; dead boolean; cfg jsonb;
begin
 select account_id into aid from public.reborn_sessions where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and expires_at>now();
 if aid is null then return jsonb_build_object('error','session_expired');end if;
 if not exists(select 1 from public.reborn_characters where id=p_character_id and account_id=aid) then return jsonb_build_object('error','character_not_found');end if;
 if p_device_id is null then return jsonb_build_object('error','invalid_device');end if;
 -- Live HP/count overrides remain on the old path until shared catalog rescaling is implemented.
 select value into cfg from public.reborn_live_config where key='world.monsters' and enabled;
 if coalesce((cfg->'mobs'->'wolf') ? 'hp',false) or coalesce((cfg->'spots'->'wolf') ? 'count',false) then return jsonb_build_object('error','wolf_config_override');end if;
 if p_action='snapshot' then
   update reborn_internal.shared_wolves set hp=100,generation=generation+1,revision=revision+1,last_hit_at=null,respawn_at=null
   where (hp=0 and respawn_at<=clock_timestamp()) or (hp>0 and hp<100 and last_hit_at<clock_timestamp()-interval '15 seconds');
   get diagnostics n=row_count;
   if n>0 then perform reborn_internal.touch_hint('reborn-combat:forest');end if;
   return jsonb_build_object('ok',true,'mobs',(select jsonb_agg(jsonb_build_object('id',mob_id,'hp',hp,'generation',generation,'revision',revision) order by mob_id) from reborn_internal.shared_wolves));
 end if;
 if p_action<>'hit' or p_hit_id is null or p_generation is null or p_damage is null or p_damage<=0 or p_damage>10000000 then return jsonb_build_object('error','invalid_hit');end if;
 perform pg_advisory_xact_lock(hashtextextended(p_character_id::text||':wolf:'||p_hit_id::text,0));
 select * into previous from reborn_internal.shared_wolf_hits h where h.character_id=p_character_id and h.hit_id=p_hit_id;
 if found then
   if previous.device_id<>p_device_id or previous.mob_id<>p_mob_id or previous.generation<>p_generation or previous.damage<>p_damage then return jsonb_build_object('error','hit_mismatch');end if;
   return previous.result||jsonb_build_object('duplicate',true);
 end if;
 select * into w from reborn_internal.shared_wolves where mob_id=p_mob_id for update;
 if not found then return jsonb_build_object('error','invalid_monster');end if;
 if not exists(select 1 from public.reborn_world_presence p where p.character_id=p_character_id and p.zone='forest' and p.last_seen>now()-interval '12 seconds' and power(p.x-w.home_x,2)+power(p.y-w.home_y,2)<=power(1100,2)) then return jsonb_build_object('error','not_near_monster');end if;
 if (w.hp=0 and w.respawn_at<=clock_timestamp()) or (w.hp>0 and w.hp<100 and w.last_hit_at<clock_timestamp()-interval '15 seconds') then
   update reborn_internal.shared_wolves set hp=100,generation=generation+1,revision=revision+1,last_hit_at=null,respawn_at=null where mob_id=w.mob_id returning * into w;
 end if;
 if w.generation<>p_generation or w.hp=0 then return jsonb_build_object('ok',true,'accepted',false,'mob',jsonb_build_object('id',w.mob_id,'hp',w.hp,'generation',w.generation,'revision',w.revision));end if;
 if (select count(*) from reborn_internal.shared_wolf_hits where character_id=p_character_id and created_at>now()-interval '10 seconds')>=100 then return jsonb_build_object('error','rate_limited');end if;
 dead:=p_damage>=w.hp;
 if dead then
   reward:=reborn_internal.forest_reward(p_token,p_character_id,p_device_id,'kill',p_hit_id,w.mob_id);
   if not coalesce((reward->>'ok')::boolean,false) then return reward;end if;
 end if;
 update reborn_internal.shared_wolves set hp=greatest(0,hp-p_damage),revision=revision+1,last_hit_at=clock_timestamp(),respawn_at=case when dead then clock_timestamp()+interval '15 seconds' else null end
 where mob_id=w.mob_id returning * into w;
 result:=jsonb_build_object('ok',true,'accepted',true,'killed',dead,'mob',jsonb_build_object('id',w.mob_id,'hp',w.hp,'generation',w.generation,'revision',w.revision),'reward',reward);
 insert into reborn_internal.shared_wolf_hits(character_id,hit_id,device_id,mob_id,generation,damage,result) values(p_character_id,p_hit_id,p_device_id,w.mob_id,p_generation,p_damage,result);
 perform reborn_internal.touch_hint('reborn-combat:forest');
 return result;
end $$;
revoke execute on function reborn_internal.shared_wolf_api(text,uuid,uuid,text,text,bigint,uuid,integer) from public;
grant execute on function reborn_internal.shared_wolf_api(text,uuid,uuid,text,text,bigint,uuid,integer) to anon,authenticated;
create or replace function public.reborn_shared_wolf(p_token text,p_character_id uuid,p_device_id uuid,p_action text,p_mob_id text default null,p_generation bigint default null,p_hit_id uuid default null,p_damage integer default null)
returns jsonb language sql security invoker set search_path='' as $$
 select reborn_internal.shared_wolf_api(p_token,p_character_id,p_device_id,p_action,p_mob_id,p_generation,p_hit_id,p_damage)
$$;
revoke execute on function public.reborn_shared_wolf(text,uuid,uuid,text,text,bigint,uuid,integer) from public;
grant execute on function public.reborn_shared_wolf(text,uuid,uuid,text,text,bigint,uuid,integer) to anon,authenticated;
notify pgrst,'reload schema';