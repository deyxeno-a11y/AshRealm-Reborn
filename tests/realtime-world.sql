do $test$
declare a uuid; c uuid; other_id uuid; t text:=gen_random_uuid()::text; n text:='Zrt'||substr(replace(gen_random_uuid()::text,'-',''),1,10); z text:='forest'; j jsonb; before_rev bigint; after_rev bigint;
begin
 begin
 insert into public.reborn_accounts(nickname,password_hash) values(n,'test-only') returning id into a;
 insert into public.reborn_characters(account_id,nickname) values(a,n) returning id into c;
 insert into public.reborn_characters(account_id,nickname) values(a,n||'b') returning id into other_id;
 insert into public.reborn_sessions(token_hash,account_id,expires_at) values(encode(extensions.digest(t,'sha256'),'hex'),a,now()+interval '1 min');
 j:=public.reborn_world_roster('bad',c,z); if j->>'error' is distinct from 'session_expired' then raise exception 'invalid token accepted'; end if;
 j:=public.reborn_world_roster(t,gen_random_uuid(),z); if j->>'error' is distinct from 'character_not_found' then raise exception 'unknown character accepted'; end if;
 perform pg_sleep(.3);
 select coalesce((select revision from public.reborn_realtime_hints where topic='reborn-world:'||z),0) into before_rev;
 j:=public.reborn_world_sync(t,c,z,100,100,1,false);
 if j->>'ok' is distinct from 'true' then raise exception 'presence write: %',j; end if;
 select revision into after_rev from public.reborn_realtime_hints where topic='reborn-world:'||z;
 if after_rev is distinct from before_rev+1 then raise exception 'missing insert hint: %',after_rev; end if;
 perform public.reborn_world_sync(t,other_id,z,200,200,-1,true);
 select revision into after_rev from public.reborn_realtime_hints where topic='reborn-world:'||z;
 j:=public.reborn_world_roster(t,c,z);
 if not exists(select 1 from jsonb_array_elements(j->'players') as x where x->>'id'=other_id::text) then raise exception 'other player missing'; end if;
 if exists(select 1 from jsonb_array_elements(j->'players') as x where x->>'id'=c::text) then raise exception 'self included'; end if;
 perform pg_sleep(.3);
 perform public.reborn_world_sync(t,other_id,z,200,200,-1,true);
 if (select revision from public.reborn_realtime_hints where topic='reborn-world:'||z)<>after_rev then raise exception 'stationary heartbeat emitted hint'; end if;
 perform public.reborn_world_sync(t,other_id,z,220,200,-1,true);
 if (select revision from public.reborn_realtime_hints where topic='reborn-world:'||z)<>after_rev+1 then raise exception 'movement did not emit hint'; end if;
 perform reborn_internal.touch_hint('not-a-world-topic');
 if exists(select 1 from public.reborn_realtime_hints where topic='not-a-world-topic') then raise exception 'arbitrary topic created'; end if;
 raise sqlstate 'P0002' using message='rollback fixtures';
 exception when sqlstate 'P0002' then null; end;
end $test$;