do $t$
declare a uuid;c uuid;t text:=gen_random_uuid()::text;dev uuid:=gen_random_uuid();n text:='Zworld'||substr(replace(gen_random_uuid()::text,'-',''),1,8);q jsonb;s jsonb;r jsonb;before_count int; shared_before text;spot record;initial jsonb;pos float8;
begin begin
 insert into public.reborn_accounts(nickname,password_hash) values(n,'test-only') returning id into a;
 insert into public.reborn_characters(account_id,nickname,class_id,level) values(a,n,'warrior',1) returning id into c;
 insert into public.reborn_sessions(token_hash,account_id,expires_at) values(encode(extensions.digest(t,'sha256'),'hex'),a,now()+interval '1 min');

 select md5(string_agg(to_jsonb(w)::text,',' order by w.mob_id)) into shared_before from reborn_internal.shared_wolves w;
 for spot in select kind,spawn_count from reborn_internal.forest_mob_catalog where enabled loop
  r:=public.reborn_farm_trial_world(t,c,dev,'start',spot.kind,20);
  if r->>'ok' is distinct from 'true' or (r#>>'{trial,state,world,alive}')::int is distinct from spot.spawn_count or (r#>>'{trial,state,world,radius}')::int is distinct from 200 then raise exception 'spot % %',spot.kind,r;end if;
  perform public.reborn_farm_trial_world(t,c,dev,'stop',spot.kind,20);
 end loop;
 r:=public.reborn_farm_trial_world(t,c,dev,'start','wolf',40);
 initial:=r#>'{trial,state}';s:=initial;q:=r#>'{trial,stats}';
 for i in 1..6 loop
  s:=reborn_internal.farm_trial_world_step('warrior',q,s,(s->>'elapsed')::int,100);
  if not reborn_internal.forest_nav_clear((s#>>'{world,x}')::float8,(s#>>'{world,y}')::float8,12) then raise exception 'collision';end if;
 end loop;
 if s#>'{world,x}'=initial#>'{world,x}' and s#>'{world,y}'=initial#>'{world,y}' then raise exception 'no movement %',s;end if;
 if (s->>'hits')::int=0 then raise exception 'no attacks %',s;end if;
 if (s->>'kills')::int<2 then raise exception 'did not switch between targets %',s->>'kills';end if;
 if shared_before is distinct from (select md5(string_agg(to_jsonb(w)::text,',' order by w.mob_id)) from reborn_internal.shared_wolves w) then raise exception 'shared mob state mutated';end if;
 update reborn_internal.farm_trials set last_tick_at=clock_timestamp()-interval '1 seconds' where character_id=c;
 perform reborn_internal.farm_trial_tick();
 if (select elapsed_ms from reborn_internal.farm_trials where character_id=c)<950 then raise exception 'worker did not advance';end if;
 raise notice 'world trial hits %, kills %, elapsed %',s->>'hits',s->>'kills',s->>'elapsed';
 raise sqlstate 'P0002' using message='rollback fixtures';
 exception when sqlstate 'P0002' then null;end;
end $t$;