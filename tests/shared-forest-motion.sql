do $test$
declare a uuid;c uuid;t text:=gen_random_uuid()::text;dev uuid:=gen_random_uuid();n text:='Zmotion'||substr(replace(gen_random_uuid()::text,'-',''),1,8);r jsonb;r2 jsonb;w record;pos jsonb;px float8;py float8;at_time timestamptz:='2026-12-21 00:00:00+00';moved int:=0;prev jsonb;before_count int;
begin
 begin
 select count(*) into before_count from reborn_internal.shared_wolves where active;
 for w in select * from reborn_internal.shared_wolves where active loop
  prev:=null;
  for i in 0..12 loop
   pos:=reborn_internal.forest_idle_position(w.mob_id,w.generation,w.kind,w.home_x,w.home_y,at_time+make_interval(secs=>i));
   if pos is distinct from reborn_internal.forest_idle_position(w.mob_id,w.generation,w.kind,w.home_x,w.home_y,at_time+make_interval(secs=>i)) then raise exception 'nondeterminism';end if;
   px:=(pos->>'x')::float8;py:=(pos->>'y')::float8;
   if (px-w.home_x)^2+(py-w.home_y)^2>57^2+.01 then raise exception 'patrol too far %',w.mob_id;end if;
   if reborn_internal.forest_nav_clear(w.home_x,w.home_y,15) and not reborn_internal.forest_nav_clear(px,py,15) then raise exception 'collision %',w.mob_id;end if;
   if prev is not null and ((px-(prev->>'x')::float8)^2+(py-(prev->>'y')::float8)^2)>30^2+.01 then raise exception 'teleport %',w.mob_id;end if;
   if (pos->>'moving')::boolean then moved:=moved+1;end if;
   prev:=pos;
  end loop;
 end loop;
 if moved=0 then raise exception 'no patrol motion';end if;
 insert into public.reborn_accounts(nickname,password_hash) values(n,'test-only') returning id into a;
 insert into public.reborn_characters(account_id,nickname,class_id,level) values(a,n,'mage',1) returning id into c;
 insert into public.reborn_sessions(token_hash,account_id,expires_at) values(encode(extensions.digest(t,'sha256'),'hex'),a,now()+interval '1 min');
 r:=public.reborn_forest_motion_snapshot('invalid',c,dev);
 if r->>'error' is distinct from 'session_expired' then raise exception 'authentication failure';end if;
 r:=public.reborn_world_sync(t,c,'forest',5436,340,1,false);
 if r->>'ok' is distinct from 'true' then raise exception 'world sync %',r;end if;
 r:=public.reborn_forest_motion_snapshot(t,c,dev);
 if r->>'ok' is distinct from 'true' or jsonb_array_length(r->'mobs')=0 or not ((r->'mobs'->0) ?& array['x','y','motionAt','hp','generation','revision']) then raise exception 'invalid snapshot %',r;end if;
 if (select count(*) from reborn_internal.shared_wolves where active)<>before_count then raise exception 'population changed';end if;
 perform reborn_internal.touch_hint('reborn-catalog');
 if not exists(select 1 from public.reborn_realtime_hints where topic='reborn-catalog') then raise exception 'catalog hint missing';end if;
 raise sqlstate 'P0002' using message='rollback fixtures';
 exception when sqlstate 'P0002' then null;end;
end $test$;