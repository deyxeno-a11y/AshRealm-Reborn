do $t$
declare a uuid; b uuid; c uuid; d uuid; ta text:=gen_random_uuid()::text; tb text:=gen_random_uuid()::text; na text:='Zforest'||substr(replace(gen_random_uuid()::text,'-',''),1,7); nb text:='Zforest'||substr(replace(gen_random_uuid()::text,'-',''),1,7); da uuid:=gen_random_uuid(); db uuid:=gen_random_uuid(); h1 uuid:=gen_random_uuid(); h2 uuid:=gen_random_uuid(); j jsonb; g bigint; w reborn_internal.shared_wolves%rowtype; dur numeric;
begin begin
 select * into w from reborn_internal.shared_wolves where mob_id='boar-27' for update;
 update reborn_internal.shared_wolves set hp=max_hp,last_hit_at=null,respawn_at=null where mob_id=w.mob_id returning generation into g;
 insert into public.reborn_accounts(nickname,password_hash) values(na,'test-only') returning id into a;
 insert into public.reborn_accounts(nickname,password_hash) values(nb,'test-only') returning id into b;
 insert into public.reborn_characters(account_id,nickname) values(a,na) returning id into c;
 insert into public.reborn_characters(account_id,nickname) values(b,nb) returning id into d;
 insert into public.reborn_sessions(token_hash,account_id,expires_at) values(encode(extensions.digest(ta,'sha256'),'hex'),a,now()+interval '1 min'),(encode(extensions.digest(tb,'sha256'),'hex'),b,now()+interval '1 min');
 perform public.reborn_world_sync(ta,c,'forest',w.home_x,w.home_y,1,false);
 perform public.reborn_world_sync(tb,d,'forest',w.home_x,w.home_y,1,false);
 j:=public.reborn_shared_forest(ta,c,da,'snapshot');if not exists(select 1 from jsonb_array_elements(j->'mobs') m where m->>'id'=w.mob_id and m->>'maxHp'='160') then raise exception 'boar missing';end if;
 j:=public.reborn_shared_wolf(ta,c,da,'snapshot');if jsonb_array_length(j->'mobs')<>32 then raise exception 'legacy wolf snapshot broken';end if;
 j:=public.reborn_shared_forest(ta,c,da,'hit',w.mob_id,g,h1,60);if j#>>'{mob,hp}' is distinct from '100' then raise exception 'first hit %',j;end if;
 j:=public.reborn_shared_forest(ta,c,da,'hit',w.mob_id,g,h1,60);if j#>>'{mob,hp}' is distinct from '100' or j->>'duplicate' is distinct from 'true' then raise exception 'duplicate hit %',j;end if;
 j:=public.reborn_shared_forest(tb,d,db,'hit',w.mob_id,g,h2,100);if j->>'killed' is distinct from 'true' or j#>>'{reward,gained}' is distinct from '60' then raise exception 'kill reward %',j;end if;
 j:=public.reborn_shared_forest(ta,c,da,'hit',w.mob_id,g,gen_random_uuid(),100);if j->>'accepted' is distinct from 'false' then raise exception 'dead boar took damage %',j;end if;
 update reborn_internal.shared_wolves set respawn_at=clock_timestamp()-interval '1 second' where mob_id=w.mob_id;
 perform reborn_internal.shared_forest_tick();if (select hp from reborn_internal.shared_wolves where mob_id=w.mob_id)<>160 then raise exception 'respawn failed';end if;
 select * into w from reborn_internal.shared_wolves where mob_id='sentinel-13' for update;
 update reborn_internal.shared_wolves set hp=max_hp,last_hit_at=null,respawn_at=null where mob_id=w.mob_id returning generation into g;
 perform public.reborn_world_sync(ta,c,'sanctuary',w.home_x,w.home_y,1,false);
 j:=public.reborn_shared_forest(ta,c,da,'hit',w.mob_id,g,gen_random_uuid(),1350);if j->>'killed' is distinct from 'true' then raise exception 'sanctuary kill failed %',j;end if;
 select extract(epoch from(respawn_at-last_hit_at)) into dur from reborn_internal.shared_wolves where mob_id=w.mob_id;
 if abs(dur-18)>.05 then raise exception 'late mob respawn differs %',dur;end if;
 raise sqlstate 'P0002' using message='rollback fixtures';
 exception when sqlstate 'P0002' then null;end;
end $t$;