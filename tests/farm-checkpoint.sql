do $test$
declare a uuid; c uuid; t text:=gen_random_uuid()::text; n text:='Ztest'||substr(replace(gen_random_uuid()::text,'-',''),1,10); j jsonb;
begin
 begin
 insert into public.reborn_accounts(nickname,password_hash) values(n,'test-only') returning id into a;
 insert into public.reborn_characters(account_id,nickname) values(a,n) returning id into c;
 insert into public.reborn_sessions(token_hash,account_id,expires_at) values(encode(extensions.digest(t,'sha256'),'hex'),a,now()+interval '1 min');
 j:=public.reborn_farm_checkpoint('bad',c); if j->>'error' is distinct from 'session_expired' then raise exception 'invalid token accepted'; end if;
 j:=public.reborn_farm_checkpoint(t,gen_random_uuid()); if j->>'error' is distinct from 'character_not_found' then raise exception 'foreign character accepted'; end if;
 j:=public.reborn_farm_checkpoint(t,c); if j->'session' is distinct from 'null'::jsonb then raise exception 'unexpected initial state'; end if;
 j:=public.reborn_farm_checkpoint(t,c,0,true,'{"zone":"road","x":100,"y":100,"hp":50,"mp":10,"radius":30}'); if j#>>'{session,revision}' is distinct from '1' then raise exception 'initial save failed: %',j; end if;
 j:=public.reborn_farm_checkpoint(t,c,0,false,'{}'); if j->>'error' is distinct from 'revision_conflict' then raise exception 'stale write accepted'; end if;
 j:=public.reborn_farm_checkpoint(t,c,1,false,'{}'); if j#>>'{session,active}' is distinct from 'false' then raise exception 'stop failed'; end if;
 update public.reborn_combat_sessions set owner_mode='server' where character_id=c;
 j:=public.reborn_farm_checkpoint(t,c,2,true,'{}'); if j->>'error' is distinct from 'server_owned' then raise exception 'server owner overwritten'; end if;
 raise sqlstate 'P0002' using message='rollback test fixtures';
 exception when sqlstate 'P0002' then null; end;
end $test$;