-- One canonical catalog: extend the existing reward catalog in place.
alter table reborn_internal.forest_mob_catalog
 add column if not exists name text,
 add column if not exists label text,
 add column if not exists territory text,
 add column if not exists model text,
 add column if not exists spot_index int,
 add column if not exists max_hp int,
 add column if not exists attack int,
 add column if not exists ranged boolean not null default false,
 add column if not exists magic boolean not null default false,
 add column if not exists style text not null default '',
 add column if not exists center_x float8,
 add column if not exists center_y float8,
 add column if not exists min_radius float8 not null default 35,
 add column if not exists spread float8 not null default 205,
 add column if not exists phase float8 not null default 0,
 add column if not exists respawn_seconds int not null default 15,
 add column if not exists pdef int not null default 0,
 add column if not exists mdef int not null default 0,
 add column if not exists enabled boolean not null default true;
with defs(kind,name,label,territory,model,spot_index,max_hp,attack,ranged,magic,style,center_x,center_y,min_radius,spread,phase,respawn_seconds) as (values
 ('boar','Лесной кабан','Кабаны','Кабанья низина','boar',0,160,5,false,false,'',3764,340,30,225,0,15),
 ('wolf','Лесной волк','Волки','Волчья чаща','wolf',1,100,5,false,false,'',5436,340,35,245,0,15),
 ('bandit','Лесной разбойник','Разбойники','Лагерь разбойников','bandit',2,220,7,false,false,'',7108,340,30,225,0,15),
 ('spirit','Древесный дух','Духи','Роща шепчущих корней','spirit',3,280,9,false,true,'',8780,340,30,225,0,15),
 ('golem','Каменный голем','Големы','Каменные руины','golem',4,350,11,false,false,'',3764,1050,30,225,0,15),
 ('spider','Ядовитый лесной паук','Пауки','Паучье ущелье','spider',5,420,13,false,false,'',5436,1050,30,225,0,15),
 ('bear','Бурый медведь','Медведи','Медвежий овраг','bear',6,500,15,false,false,'',7108,1050,30,225,0,15),
 ('leprechaun','Лесной лепрекон','Лепреконы','Золотая поляна','leprechaun',7,580,17,true,true,'',8780,1050,30,225,0,15),
 ('thorn','Колючий древень','Древни','Терновый лес','thorn',8,650,18,false,false,'Колючие ветви · ближний бой',3764,1840,35,205,3.2,18),
 ('bog','Болотный ползун','Ползуны','Туманная топь','bog',9,730,19,false,false,'Клыки · ближний бой',5436,1840,35,205,3.6,18),
 ('crypt','Костяной страж','Костяные стражи','Забытый некрополь','crypt',10,850,21,false,false,'Костяной клинок · ближний бой',7108,1840,35,205,4,18),
 ('cinder','Пепельный сектант','Сектанты','Пепельное святилище','cinder',11,930,22,true,true,'Тёмный снаряд · дальний бой',8780,1840,35,205,4.4,18),
 ('crystal','Кристальный полоз','Кристальные полозы','Кристальные пещеры','crystal',12,1000,24,false,false,'Кристальные когти · ближний бой',3764,2550,35,205,4.800000000000001,18),
 ('wraith','Сумеречный призрак','Призраки','Сумеречная долина','wraith',13,1070,25,true,true,'Сгусток эфира · дальний бой',5436,2550,35,205,5.2,18),
 ('knight','Проклятый рыцарь','Рыцари','Проклятые владения','knight',14,1200,27,false,false,'Тяжёлый клинок · ближний бой',7108,2550,35,205,5.6000000000000005,18),
 ('sentinel','Хранитель древних рун','Хранители','Долина древних рун','sentinel',15,1350,29,false,false,'Рунический удар · ближний бой',8780,2550,35,205,6,18)
)
update reborn_internal.forest_mob_catalog m set name=d.name,label=d.label,territory=d.territory,model=d.model,spot_index=d.spot_index,max_hp=d.max_hp,attack=d.attack,ranged=d.ranged,magic=d.magic,style=d.style,center_x=d.center_x,center_y=d.center_y,min_radius=d.min_radius,spread=d.spread,phase=d.phase,respawn_seconds=d.respawn_seconds from defs d where m.kind=d.kind;
alter table reborn_internal.forest_mob_catalog
 alter column name set not null,alter column label set not null,alter column territory set not null,alter column model set not null,alter column spot_index set not null,alter column max_hp set not null,alter column attack set not null,alter column center_x set not null,alter column center_y set not null;
alter table reborn_internal.forest_mob_catalog add constraint forest_catalog_spot_unique unique(spot_index);
alter table reborn_internal.forest_mob_catalog add constraint forest_catalog_valid check(kind ~ '^[a-z]{1,32}$' and model ~ '^[a-z]{1,32}$' and length(name) between 1 and 80 and length(label) between 1 and 80 and length(territory) between 1 and 80 and spot_index between 0 and 127 and level between 1 and 80 and spawn_count between 0 and 100 and max_hp between 1 and 10000000 and attack between 0 and 1000000 and pdef between 0 and 1000000 and mdef between 0 and 1000000 and center_x between 3344 and 10032 and center_y between 0 and 3000 and min_radius between 0 and 300 and spread between 0 and 300 and phase between -1000 and 1000 and respawn_seconds between 1 and 86400 and drop_id in ('leather','steel','cloth','wood'));
alter table reborn_internal.shared_wolves add column if not exists active boolean not null default true;
create table if not exists reborn_internal.forest_catalog_version(id boolean primary key default true check(id),revision bigint not null default 1);
insert into reborn_internal.forest_catalog_version(id) values(true) on conflict do nothing;
alter table reborn_internal.forest_catalog_version enable row level security;
revoke all on reborn_internal.forest_catalog_version from public,anon,authenticated;
-- One INSERT/UPDATE to the catalog automatically creates and maintains shared mobs.
-- Never delete an instance or its receipt; deactivate retired slots, preserve live
-- HP and generation unless the explicit catalog change requires an update.
create or replace function reborn_internal.sync_forest_catalog()
returns trigger language plpgsql security definer set search_path='' as $$
declare i int; a float8;r float8; x float8;y float8;move boolean:=false; desired boolean;
begin
 if TG_OP='DELETE' then raise exception 'Disable the catalog entry instead of deleting it';end if;
 if TG_OP='UPDATE' then
  if old.kind<>new.kind or old.spot_index<>new.spot_index then raise exception 'kind and spot_index are stable IDs';end if;
  move:=old.center_x<>new.center_x or old.center_y<>new.center_y or old.min_radius<>new.min_radius or old.spread<>new.spread or old.phase<>new.phase;
 end if;
 for i in 0..new.spawn_count-1 loop
  a:=i*2.399963+new.phase;r:=new.min_radius+sqrt((i+.5)/new.spawn_count)*new.spread;x:=new.center_x+cos(a)*r;y:=new.center_y+sin(a)*r;
  insert into reborn_internal.shared_wolves(mob_id,kind,home_x,home_y,hp,max_hp,respawn_seconds,active)
  values(new.kind||'-'||i,new.kind,x,y,new.max_hp,new.max_hp,new.respawn_seconds,new.enabled)
  on conflict(mob_id) do update set
   hp=case when not reborn_internal.shared_wolves.active and excluded.active then excluded.max_hp when reborn_internal.shared_wolves.hp=0 then 0 else greatest(1,least(excluded.max_hp,round(reborn_internal.shared_wolves.hp::numeric*excluded.max_hp/reborn_internal.shared_wolves.max_hp)::int)) end,
   max_hp=excluded.max_hp,respawn_seconds=excluded.respawn_seconds,active=excluded.active,
   home_x=case when move then excluded.home_x else reborn_internal.shared_wolves.home_x end,home_y=case when move then excluded.home_y else reborn_internal.shared_wolves.home_y end,
   generation=reborn_internal.shared_wolves.generation+case when reborn_internal.shared_wolves.active<>excluded.active or move then 1 else 0 end,
   revision=reborn_internal.shared_wolves.revision+1,
   last_hit_at=case when not reborn_internal.shared_wolves.active and excluded.active then null else reborn_internal.shared_wolves.last_hit_at end,
   respawn_at=case when not reborn_internal.shared_wolves.active and excluded.active then null else reborn_internal.shared_wolves.respawn_at end
  where reborn_internal.shared_wolves.max_hp<>excluded.max_hp or reborn_internal.shared_wolves.respawn_seconds<>excluded.respawn_seconds or reborn_internal.shared_wolves.active<>excluded.active or move;
 end loop;
 update reborn_internal.shared_wolves w set active=false,generation=generation+1,revision=revision+1 where w.kind=new.kind and w.active and (not new.enabled or substring(w.mob_id from '[0-9]+$')::int>=new.spawn_count);
 update reborn_internal.forest_catalog_version set revision=revision+1 where id;
 perform reborn_internal.touch_hint('reborn-catalog');
 perform reborn_internal.touch_hint('reborn-combat:forest');
 return new;
end $$;
revoke execute on function reborn_internal.sync_forest_catalog() from public,anon,authenticated;
create trigger forest_catalog_sync after insert or update or delete on reborn_internal.forest_mob_catalog for each row execute function reborn_internal.sync_forest_catalog();
-- Public game metadata, not player state. The returned spawn list uses the
-- actual instance coordinates, not duplicated browser-generated locations.
create or replace function reborn_internal.read_forest_catalog(p_revision bigint)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare v bigint;
begin
 select revision into v from reborn_internal.forest_catalog_version where id;
 if p_revision=v then return jsonb_build_object('ok',true,'revision',v,'unchanged',true);end if;
 return jsonb_build_object('ok',true,'revision',v,
 'defs',coalesce((select jsonb_agg(jsonb_build_object('kind',kind,'name',name,'label',label,'territory',territory,'model',model,'index',spot_index,'level',level,'hp',max_hp,'count',case when enabled then spawn_count else 0 end,'damage',attack,'ranged',ranged,'magic',magic,'pdef',pdef,'mdef',mdef,'style',style,'drop',drop_id,'chance',drop_chance,'x',center_x,'y',center_y,'respawn',respawn_seconds,'enabled',enabled) order by spot_index) from reborn_internal.forest_mob_catalog),'[]'::jsonb),
 'spawns',coalesce((select jsonb_agg(jsonb_build_object('id',mob_id,'kind',kind,'x',home_x,'y',home_y,'hp',hp,'maxHp',max_hp,'generation',generation,'revision',revision) order by mob_id) from reborn_internal.shared_wolves where active),'[]'::jsonb));
end $$;
revoke execute on function reborn_internal.read_forest_catalog(bigint) from public;
grant execute on function reborn_internal.read_forest_catalog(bigint) to anon,authenticated;
create or replace function public.reborn_forest_catalog(p_revision bigint default null)
returns jsonb language sql stable security invoker set search_path='' as $$select reborn_internal.read_forest_catalog(p_revision)$$;
revoke execute on function public.reborn_forest_catalog(bigint) from public;
grant execute on function public.reborn_forest_catalog(bigint) to anon,authenticated;
create or replace function reborn_internal.shared_forest_tick()
returns integer language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 with due as (
 select mob_id from reborn_internal.shared_wolves
 where active and ((hp=0 and respawn_at<=clock_timestamp()) or (hp>0 and hp<max_hp and last_hit_at<clock_timestamp()-interval '15 seconds'))
 order by mob_id for update skip locked
 )
 update reborn_internal.shared_wolves m set hp=m.max_hp,generation=m.generation+1,revision=m.revision+1,last_hit_at=null,respawn_at=null
 from due where m.mob_id=due.mob_id;
 get diagnostics n=row_count;
 if n>0 then perform reborn_internal.touch_hint('reborn-combat:forest');end if;
 return n;
end $$;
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
   from reborn_internal.shared_wolves where active and not(kind=any(disabled)) and (p_scope='wolf' and kind='wolf' or p_scope='all' and px is not null and power(home_x-px,2)+power(home_y-py,2)<=power(1800,2))),'[]'::jsonb));
 end if;
 if p_action<>'hit' or p_hit_id is null or p_generation is null or p_damage is null or p_damage<=0 or p_damage>10000000 then return jsonb_build_object('error','invalid_hit');end if;
 perform pg_advisory_xact_lock(hashtextextended(p_character_id::text||':wolf:'||p_hit_id::text,0));
 select * into previous from reborn_internal.shared_wolf_hits h where h.character_id=p_character_id and h.hit_id=p_hit_id;
 if found then
   if previous.device_id<>p_device_id or previous.mob_id<>p_mob_id or previous.generation<>p_generation or previous.damage<>p_damage then return jsonb_build_object('error','hit_mismatch');end if;
   return previous.result||jsonb_build_object('duplicate',true);
 end if;
 select * into w from reborn_internal.shared_wolves where mob_id=p_mob_id for update;
 if not found or not w.active or (p_scope='wolf' and w.kind<>'wolf') then return jsonb_build_object('error','invalid_monster');end if;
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
notify pgrst,'reload schema';