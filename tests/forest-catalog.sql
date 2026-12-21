do $t$
declare j jsonb;v bigint;w reborn_internal.shared_wolves%rowtype;gen bigint;a uuid;c uuid;token text:=gen_random_uuid()::text;name text:='Zcatalog'||substr(replace(gen_random_uuid()::text,'-',''),1,6);device uuid:=gen_random_uuid();hit uuid:=gen_random_uuid();
begin begin
 select revision into v from reborn_internal.forest_catalog_version where id;
 insert into reborn_internal.forest_mob_catalog(kind,level,spawn_count,drop_id,drop_chance,name,label,territory,model,spot_index,max_hp,attack,ranged,magic,center_x,center_y,respawn_seconds)
 values('catalogtest',4,3,'leather',.08,'Тестовый зверь','Тестовые','Проверочная точка','wolf',16,160,5,false,false,4200,500,15);
 if (select count(*) from reborn_internal.shared_wolves where kind='catalogtest' and active)<>3 then raise exception 'automatic population';end if;
 j:=public.reborn_forest_catalog(v);if (j->>'revision')::bigint<=v or not exists(select 1 from jsonb_array_elements(j->'defs') x where x->>'kind'='catalogtest') then raise exception 'catalog not updated';end if;
 select * into w from reborn_internal.shared_wolves where mob_id='catalogtest-0';gen:=w.generation;
 insert into public.reborn_accounts(nickname,password_hash) values(name,'test-only') returning id into a;
 insert into public.reborn_characters(account_id,nickname,class_id) values(a,name,'mage') returning id into c;
 insert into public.reborn_sessions(token_hash,account_id,expires_at) values(encode(extensions.digest(token,'sha256'),'hex'),a,now()+interval '1 min');
 perform public.reborn_world_sync(token,c,'forest',w.home_x,w.home_y,1,false);
 j:=public.reborn_shared_forest(token,c,device,'hit',w.mob_id,gen,hit,60);
 if j#>>'{mob,hp}' is distinct from '100' then raise exception 'new mob shared HP %',j;end if;
 update reborn_internal.forest_mob_catalog set max_hp=320,spawn_count=5 where kind='catalogtest';
 if (select count(*) from reborn_internal.shared_wolves where kind='catalogtest' and active)<>5 or (select hp from reborn_internal.shared_wolves where mob_id=w.mob_id)<>200 then raise exception 'HP/count update';end if;
 if (select home_x from reborn_internal.shared_wolves where mob_id=w.mob_id)<>w.home_x then raise exception 'existing spawn moved unexpectedly';end if;
 update reborn_internal.forest_mob_catalog set spawn_count=1 where kind='catalogtest';
 if (select count(*) from reborn_internal.shared_wolves where kind='catalogtest' and active)<>1 or (select count(*) from reborn_internal.shared_wolves where kind='catalogtest')<>5 then raise exception 'retirement deleted instances';end if;
 j:=public.reborn_shared_forest(token,c,device,'hit','catalogtest-2',1,gen_random_uuid(),100);
 if j->>'error' is distinct from 'invalid_monster' then raise exception 'retired target %',j;end if;
 j:=public.reborn_shared_forest(token,c,device,'hit',w.mob_id,gen,gen_random_uuid(),200);
 if j->>'killed' is distinct from 'true' or j#>>'{reward,gained}' is distinct from '60' then raise exception 'new kind reward %',j;end if;
 update reborn_internal.shared_wolves set respawn_at=clock_timestamp()-interval '1 second' where mob_id=w.mob_id;
 perform reborn_internal.shared_forest_tick();if (select hp from reborn_internal.shared_wolves where mob_id=w.mob_id)<>320 then raise exception 'respawn';end if;
 update reborn_internal.forest_mob_catalog set enabled=false where kind='catalogtest';
 if exists(select 1 from reborn_internal.shared_wolves where kind='catalogtest' and active) then raise exception 'disable';end if;
 j:=public.reborn_forest_reward(token,c,device,'kill',gen_random_uuid(),'catalogtest-0');if j->>'error' is distinct from 'invalid_monster' then raise exception 'disabled reward %',j;end if;
 raise sqlstate 'P0002' using message='rollback fixtures';
 exception when sqlstate 'P0002' then null;end;
end $t$;