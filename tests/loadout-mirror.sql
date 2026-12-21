do $t$
declare a uuid;b uuid;c uuid;d uuid;ta text:=gen_random_uuid()::text;tb text:=gen_random_uuid()::text;na text:='Zmirror'||substr(replace(gen_random_uuid()::text,'-',''),1,7);nb text:='Zmirror'||substr(replace(gen_random_uuid()::text,'-',''),1,7);da uuid:=gen_random_uuid();db uuid:=gen_random_uuid();j jsonb;s jsonb;calc jsonb;
begin begin
 insert into public.reborn_accounts(nickname,password_hash) values(na,'test-only') returning id into a;
 insert into public.reborn_accounts(nickname,password_hash) values(nb,'test-only') returning id into b;
 insert into public.reborn_characters(account_id,nickname,class_id,level) values(a,na,'mage',1) returning id into c;
 insert into public.reborn_characters(account_id,nickname,class_id,level) values(b,nb,'mage',1) returning id into d;
 insert into public.reborn_sessions(token_hash,account_id,expires_at) values(encode(extensions.digest(ta,'sha256'),'hex'),a,now()+interval '1 min'),(encode(extensions.digest(tb,'sha256'),'hex'),b,now()+interval '1 min');
 calc:=reborn_internal.combat_stats_v1('mage',1,'[0,0,0,0,0,0]','[]','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0}');
 if calc->>'magic'<>'36' or calc->>'hp'<>'125' or calc->>'mp'<>'191' then raise exception 'starter stats %',calc;end if;
 s:=jsonb_build_object('class','mage','version',1,'level',1,'spent','[0,0,0,0,0,0]'::jsonb,'learned','[]'::jsonb,'bonuses','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0}'::jsonb,'reported',calc,'inventory','[]'::jsonb,'equipment','{}'::jsonb,'autoSkills','[]'::jsonb);
 j:=public.reborn_loadout_mirror(ta,c,da);if j->>'revision'<>'0' then raise exception 'initial revision %',j;end if;
 j:=public.reborn_loadout_mirror(tb,c,da,0,s);if j->>'error'<>'character_not_found' then raise exception 'ownership check failed %',j;end if;
 j:=public.reborn_loadout_mirror('invalid',c,da,0,s);if j->>'error'<>'session_expired' then raise exception 'session check %',j;end if;
 j:=public.reborn_loadout_mirror(ta,c,da,0,s);if j->>'matches'<>'true' or j->>'revision'<>'1' then raise exception 'first mirror %',j;end if;
 j:=public.reborn_loadout_mirror(ta,c,da,0,s);if j->>'revision'<>'1' or j->>'ok'<>'true' then raise exception 'idempotent retry %',j;end if;
 j:=public.reborn_loadout_mirror(ta,c,da,0,jsonb_set(s,'{reported,hp}','999'));if j->>'error'<>'revision_conflict' then raise exception 'stale write %',j;end if;
 j:=public.reborn_loadout_mirror(ta,c,db,0,s);if j->>'revision'<>'1' then raise exception 'device separation %',j;end if;
 j:=public.reborn_loadout_mirror(ta,c,da,1,jsonb_set(s,'{reported,hp}','999'));if j->>'matches'<>'false' or j->>'revision'<>'2' then raise exception 'drift detection %',j;end if;
 if exists(select 1 from public.reborn_character_state where character_id=c) or exists(select 1 from public.reborn_progress_claims where character_id=c) then raise exception 'mirror changed authoritative state';end if;
 if has_table_privilege('anon','reborn_internal.combat_loadout_mirrors','select') or has_table_privilege('authenticated','reborn_internal.combat_loadout_mirrors','insert') then raise exception 'mirror exposed';end if;
 raise sqlstate 'P0002' using message='rollback fixtures';
 exception when sqlstate 'P0002' then null;end;
end $t$;