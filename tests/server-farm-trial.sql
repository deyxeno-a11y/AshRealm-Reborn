do $t$
declare a uuid;b uuid;c uuid;d uuid;ta text:=gen_random_uuid()::text;tb text:=gen_random_uuid()::text;na text:='Ztrial'||substr(replace(gen_random_uuid()::text,'-',''),1,7);nb text:='Ztrial'||substr(replace(gen_random_uuid()::text,'-',''),1,7);device uuid:=gen_random_uuid();j jsonb;r reborn_internal.farm_trials%rowtype;beforehp int;afterhp int;
begin begin
 insert into public.reborn_accounts(nickname,password_hash) values(na,'test-only') returning id into a;
 insert into public.reborn_accounts(nickname,password_hash) values(nb,'test-only') returning id into b;
 insert into public.reborn_characters(account_id,nickname,class_id) values(a,na,'mage') returning id into c;
 insert into public.reborn_characters(account_id,nickname,class_id) values(b,nb,'warrior') returning id into d;
 insert into public.reborn_sessions(token_hash,account_id,expires_at) values(encode(extensions.digest(ta,'sha256'),'hex'),a,now()+interval '1 min'),(encode(extensions.digest(tb,'sha256'),'hex'),b,now()+interval '1 min');
 j:=public.reborn_farm_trial(tb,c,device,'start');if j->>'error' is distinct from 'character_not_found' then raise exception 'ownership %',j;end if;
 j:=public.reborn_farm_trial(ta,c,device,'start');if j#>>'{trial,status}' is distinct from 'running' then raise exception 'start %',j;end if;
 j:=public.reborn_farm_trial(ta,c,device,'start');if j#>>'{trial,revision}' is distinct from '1' then raise exception 'duplicate start %',j;end if;
 update reborn_internal.farm_trials set last_tick_at=clock_timestamp()-interval '5 seconds',state=state||'{"hp":60,"mp":100,"potions":2,"charges":10}'::jsonb where character_id=c;
 -- Run only the fixture state through the exact same worker kernel; no live trial updates.
 select * into r from reborn_internal.farm_trials where character_id=c;
 j:=reborn_internal.farm_trial_step(r.class_id,r.stats||'{"accuracy":100,"crit":0}'::jsonb,r.state,0,100);
 if (j->>'elapsed')::int<>5000 or (j->>'potionsUsed')::int<1 or (j->>'chargesUsed')::int<1 or (j->>'hits')::int<1 then raise exception 'simulation %',j;end if;
 if (j->>'hp')::float8<=0 or (j->>'mp')::float8<=100 then raise exception 'regeneration %',j;end if;
 -- Deterministic forced action verifies actual damage, kill and respawn.
 j:=reborn_internal.farm_trial_step('mage',r.stats||'{"accuracy":100,"crit":0,"magic":340}'::jsonb,r.state||'{"hp":125,"mobHp":100,"charges":0,"potions":0}'::jsonb,0,100);
 if (j->>'kills')::int<>1 or (j->>'mobHp')::int<>0 then raise exception 'kill %',j;end if;
 j:=reborn_internal.farm_trial_step('mage',r.stats,j,20000,1);
 if (j->>'mobHp')::int<>100 then raise exception 'respawn %',j;end if;
 j:=reborn_internal.farm_trial_step('mage',r.stats,r.state||'{"hp":0}'::jsonb,0,20);
 if j->>'elapsed' is distinct from '0' or j->>'hp' is distinct from '0' then raise exception 'death %',j;end if;
 j:=public.reborn_farm_trial(ta,c,device,'stop');if j#>>'{trial,status}' is distinct from 'stopped' then raise exception 'stop %',j;end if;
 if exists(select 1 from public.reborn_character_progress where character_id=c) or exists(select 1 from reborn_internal.forest_reward_receipts where character_id=c) or exists(select 1 from public.reborn_combat_sessions where character_id=c) then raise exception 'trial changed real game';end if;
 raise sqlstate 'P0002' using message='rollback fixtures';
 exception when sqlstate 'P0002' then null;end;
end $t$;