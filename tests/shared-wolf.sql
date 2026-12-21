do $t$
declare a uuid; b uuid; c uuid; d uuid; ta text:=gen_random_uuid()::text; tb text:=gen_random_uuid()::text; na text:='Zwolf'||substr(replace(gen_random_uuid()::text,'-',''),1,8); nb text:='Zwolf'||substr(replace(gen_random_uuid()::text,'-',''),1,8); da uuid:=gen_random_uuid(); db uuid:=gen_random_uuid(); h1 uuid:=gen_random_uuid(); h2 uuid:=gen_random_uuid(); j jsonb; g bigint; w reborn_internal.shared_wolves%rowtype;
begin begin
 select * into w from reborn_internal.shared_wolves where mob_id='wolf-31' for update;
 update reborn_internal.shared_wolves set hp=100,last_hit_at=null,respawn_at=null where mob_id=w.mob_id returning generation into g;
 insert into public.reborn_accounts(nickname,password_hash) values(na,'test-only') returning id into a;
 insert into public.reborn_accounts(nickname,password_hash) values(nb,'test-only') returning id into b;
 insert into public.reborn_characters(account_id,nickname) values(a,na) returning id into c;
 insert into public.reborn_characters(account_id,nickname) values(b,nb) returning id into d;
 insert into public.reborn_sessions(token_hash,account_id,expires_at) values(encode(extensions.digest(ta,'sha256'),'hex'),a,now()+interval '1 min'),(encode(extensions.digest(tb,'sha256'),'hex'),b,now()+interval '1 min');
 perform public.reborn_world_sync(ta,c,'forest',w.home_x,w.home_y,1,false);
 perform public.reborn_world_sync(tb,d,'forest',w.home_x,w.home_y,1,false);
 j:=public.reborn_shared_wolf('bad',c,da,'snapshot');if j->>'error' is distinct from 'session_expired' then raise exception 'unauthorized';end if;
 j:=public.reborn_shared_wolf(ta,c,da,'hit',w.mob_id,g,h1,40);if j#>>'{mob,hp}' is distinct from '60' then raise exception 'first hit %',j;end if;
 j:=public.reborn_shared_wolf(ta,c,da,'hit',w.mob_id,g,h1,40);if j#>>'{mob,hp}' is distinct from '60' or j->>'duplicate' is distinct from 'true' then raise exception 'duplicate hit %',j;end if;
 j:=public.reborn_shared_wolf(tb,d,db,'hit',w.mob_id,g,h2,60);if j->>'killed' is distinct from 'true' or j#>>'{reward,gained}' is distinct from '30' then raise exception 'kill reward %',j;end if;
 j:=public.reborn_shared_wolf(ta,c,da,'hit',w.mob_id,g,gen_random_uuid(),60);if j->>'accepted' is distinct from 'false' then raise exception 'dead wolf took damage %',j;end if;
 if exists(select 1 from public.reborn_character_progress where character_id=c and xp>0) then raise exception 'second XP reward';end if;
 update reborn_internal.shared_wolves set respawn_at=clock_timestamp()-interval '1 second' where mob_id=w.mob_id;
 j:=public.reborn_shared_wolf(ta,c,da,'snapshot');if (select hp from reborn_internal.shared_wolves where mob_id=w.mob_id)<>100 then raise exception 'respawn failed';end if;
 j:=public.reborn_shared_wolf(ta,c,da,'hit',w.mob_id,g,gen_random_uuid(),100);if j->>'accepted' is distinct from 'false' then raise exception 'stale generation accepted';end if;
 raise sqlstate 'P0002' using message='rollback fixtures';
 exception when sqlstate 'P0002' then null;end;
end $t$;