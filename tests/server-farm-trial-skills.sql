do $t$
declare k text;l jsonb;q jsonb;s jsonb;j int;elapsed int;book jsonb;
begin
 foreach k in array array['mage','archer','warrior','necromancer'] loop
  l:=case k when 'mage' then '[0,1,3,4,5,6,10,11,12,13,14,15,18,19,22]'::jsonb when 'archer' then '[0,2,5,6,7,8,12,13,14,15,16,17,20,21,24]'::jsonb when 'warrior' then '[0,2,6,7,8,11,12,13,14,16,17,20,21,24]'::jsonb else '[0,1,2,4,5,6,7,9,10,11,12,14,15,16,17,18,19,20,21,22]'::jsonb end;
  q:=reborn_internal.combat_stats_v1(k,45,'[0,0,0,0,0,0]',l,'{"physical":0,"magic":0,"hp":0,"mp":10000,"pdef":0,"mdef":0}')||'{"accuracy":100,"crit":0}'::jsonb;
  s:=jsonb_build_object('hp',q->'hp','mp',q->'mp','mobHp',100000,'potions',0,'charges',0,'potionHp',60,'potionMp',30,'autoPotion',false,'potionHeal',100,'potionMana',100,'potionNext',0,'castNext',0,'hitNext',0,'mobNext',0,'respawnAt',0,'kills',0,'hits',0,'misses',0,'received',0,'potionsUsed',0,'chargesUsed',0,'lastEvent','start','elapsed',0,'learned',l,'autoSkills',l);
  for j in 0..11 loop s:=reborn_internal.farm_trial_step(k,q,s,j*5000,100);end loop;
  if (s->>'hits')::int<1 or jsonb_typeof(s->'skillCounts')<>'object' or s->'skillCounts'='{}'::jsonb then raise exception 'no casts or damage % %',k,s;end if;
  if k='mage' and not (s->'skillCounts' ? '15') then raise exception 'mage storm not cast %',s;end if;
  if k='archer' and not (s->'skillCounts' ? '17') then raise exception 'archer storm not cast %',s;end if;
  if k='warrior' and not (s->'skillCounts' ? '17') then raise exception 'warrior storm not cast %',s;end if;
  if k='necromancer' and (jsonb_array_length(s->'pets')<1 or not(s->'skillCounts' ? '0') or not(s->'skillCounts' ? '16')) then raise exception 'necro pets/orders not cast %',s;end if;
 end loop;
end $t$;
do $t$
declare k text;l jsonb;q jsonb;s jsonb;first int;mana int;cd int;result jsonb;
begin
 foreach k in array array['mage','archer','warrior','necromancer'] loop
  first:=case k when 'mage' then 0 when 'archer' then 2 when 'warrior' then 2 else 0 end;
  l:=to_jsonb(array[first]);q:=reborn_internal.combat_stats_v1(k,1,'[0,0,0,0,0,0]',l,'{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0}')||'{"accuracy":100,"crit":0}'::jsonb;
  s:=jsonb_build_object('hp',q->'hp','mp',q->'mp','mobHp',10000,'potions',0,'charges',0,'potionHp',60,'potionMp',30,'autoPotion',false,'potionHeal',100,'potionMana',100,'potionNext',0,'castNext',0,'hitNext',0,'mobNext',0,'respawnAt',0,'kills',0,'hits',0,'misses',0,'received',0,'potionsUsed',0,'chargesUsed',0,'lastEvent','start','elapsed',0,'learned',l,'autoSkills',l);
  mana:=(reborn_internal.farm_trial_skillbook(k)->'skills'->first->>'mp')::int;
  cd:=(reborn_internal.farm_trial_skillbook(k)->'skills'->first->>'cooldown')::int;
  result:=reborn_internal.farm_trial_step(k,q,s,0,1);
  if (result->>'mp')::float8<>(q->>'mp')::float8-mana or reborn_internal.trial_until(result,'cd',first)<>50+cd or (result->>'castingSkill')::int<>first then raise exception 'mana/CD % %',k,result;end if;
  result:=reborn_internal.farm_trial_step(k,q,s||'{"autoSkills":[]}'::jsonb,0,1);
  if (result->>'castingSkill')::int<>-1 or (result->>'mp')::float8<>(q->>'mp')::float8 then raise exception 'disabled skill % %',k,result;end if;
  result:=reborn_internal.farm_trial_step(k,q,s||'{"mp":0}'::jsonb,0,1);
  if (result->>'castingSkill')::int<>-1 then raise exception 'no MP fallback % %',k,result;end if;
 end loop;
 -- The replaced mage whirl must not be selected, even if its auto switch is on.
 s:=s||'{"learned":[1,15],"autoSkills":[1]}'::jsonb;
 result:=reborn_internal.farm_trial_step('mage',q,s,0,1);
 if (result->>'castingSkill')::int<>-1 then raise exception 'old replaced skill %',result;end if;
end $t$;
do $t$
declare a uuid;c uuid;t text:=gen_random_uuid()::text;dev uuid:=gen_random_uuid();n text:='Zskill'||substr(replace(gen_random_uuid()::text,'-',''),1,8);q jsonb;s jsonb;r jsonb;before_count int;
begin begin
 insert into public.reborn_accounts(nickname,password_hash) values(n,'test-only') returning id into a;
 insert into public.reborn_characters(account_id,nickname,class_id,level) values(a,n,'mage',1) returning id into c;
 insert into public.reborn_sessions(token_hash,account_id,expires_at) values(encode(extensions.digest(t,'sha256'),'hex'),a,now()+interval '1 min');
 q:=reborn_internal.combat_stats_v1('mage',1,'[0,0,0,0,0,0]','[0,1]','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0}');
 s:=jsonb_build_object('class','mage','version',1,'level',1,'spent','[0,0,0,0,0,0]'::jsonb,'learned','[0,1]'::jsonb,'bonuses','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0}'::jsonb,'reported',q,'inventory','[{"id":"recovery","quantity":3}]'::jsonb,'equipment','{}'::jsonb,'autoSkills','[0]'::jsonb);
 r:=public.reborn_loadout_mirror(t,c,dev,0,s);if r->>'matches' is distinct from 'true' then raise exception 'mirror %',r;end if;
 r:=public.reborn_farm_trial(t,c,dev,'start');if r#>>'{trial,state,source}' is distinct from 'mirror' or r#>'{trial,state,learned}' is distinct from '[0,1]'::jsonb or r#>'{trial,state,autoSkills}' is distinct from '[0]'::jsonb then raise exception 'loadout transfer %',r;end if;
 s:=reborn_internal.farm_trial_step('mage',r#>'{trial,stats}',r#>'{trial,state}',0,100);
 if not(s->'skillCounts' ? '0') or (s->'skillCounts' ? '1') then raise exception 'copied skill switches %',s;end if;
 update reborn_internal.farm_trials set last_tick_at=clock_timestamp()-interval '5 seconds' where character_id=c;
 perform reborn_internal.farm_trial_tick();
 select state into s from reborn_internal.farm_trials where character_id=c;
 if coalesce((s->>'elapsed')::int,0)<4500 or not(s->'skillCounts' ? '0') then raise exception 'worker did not cast %',s;end if;
 if (select snapshot->'inventory' from reborn_internal.combat_loadout_mirrors where character_id=c and device_id=dev) is distinct from '[{"id":"recovery","quantity":3}]'::jsonb then raise exception 'real mirror inventory changed';end if;
 raise sqlstate 'P0002' using message='rollback fixtures';
 exception when sqlstate 'P0002' then null;end;
end $t$;