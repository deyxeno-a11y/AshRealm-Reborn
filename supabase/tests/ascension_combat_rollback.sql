-- Integration test; requires an existing test character of each class and forest wolves.
-- All fixture mutations are rolled back by a nested exception block.
do $test$
declare k text;cid uuid;aid uuid;tok text;device uuid;hit uuid;w record; pos jsonb; res jsonb; again jsonb; seed float8; i int; wanted int; begin
if reborn_internal.ascension_damage_amount('mage',100,0)<>150 or reborn_internal.ascension_damage_amount('necromancer',100,0)<>180 or reborn_internal.ascension_damage_amount('archer',100,0)<>60 or reborn_internal.ascension_damage_amount('warrior',100,0)<>60 then raise exception 'damage formula';end if;
if has_function_privilege('anon','reborn_internal.apply_ascension_proc(text,uuid,uuid,text,bigint,uuid)','execute') then raise exception 'public proc';end if;
for k in select unnest(array['mage','warrior','archer','necromancer']) loop
 begin
 select id,account_id into cid,aid from public.reborn_characters where class_id=k limit 1;
 if not found then raise exception 'missing fixture %',k;end if;
 select * into w from reborn_internal.shared_wolves where active and hp=max_hp and kind='wolf' limit 1;
 if not found then raise exception 'missing mob';end if;
 tok:=gen_random_uuid()::text;device:=gen_random_uuid();hit:=gen_random_uuid();
 insert into public.reborn_sessions(token_hash,account_id,expires_at) values(encode(extensions.digest(tok,'sha256'),'hex'),aid,now()+interval '5 minutes');
 update public.reborn_character_progress set level=20 where character_id=cid;
 insert into public.reborn_world_presence(character_id,zone,x,y,last_seen) values(cid,'forest',w.home_x,w.home_y,now())
 on conflict(character_id) do update set zone='forest',x=excluded.x,y=excluded.y,last_seen=now();
 delete from reborn_internal.ascension_oaths where character_id=cid;
 delete from reborn_internal.ascension_cooldowns where character_id=cid;
 insert into reborn_internal.shared_wolf_hits(character_id,hit_id,device_id,mob_id,generation,damage,result) values(cid,hit,device,w.mob_id,w.generation,1,'{"accepted":true}');
 res:=reborn_internal.apply_ascension_proc(tok,cid,device,w.mob_id,w.generation,hit);
 if res is not null then raise exception 'unearned proc';end if;
 insert into reborn_internal.ascension_oaths(character_id,stage,reward_key) values(cid,1,case k when 'mage' then 'gravity_collapse' when 'warrior' then 'blade_dance' when 'archer' then 'phantom_volley' else 'phantom_scythe' end);
 for i in 0..100 loop seed:=i/100.0;perform setseed(seed);exit when random()<.15;end loop;
 perform setseed(seed);
 res:=reborn_internal.apply_ascension_proc(tok,cid,device,w.mob_id,w.generation,hit);
 if res is null or res->>'class'<>k or res->>'queued'<>'true' then raise exception 'proc failed %: %',k,res;end if;
 select count(*) into wanted from reborn_internal.ascension_pending_hits where character_id=cid and proc_id=hit;
 if wanted<1 or wanted>(case when k in ('warrior','archer') then 15 else 5 end) then raise exception 'target cap/count % %',k,wanted;end if;
 if k in ('warrior','archer') and (select count(distinct due_at) from reborn_internal.ascension_pending_hits where character_id=cid and proc_id=hit)<>3 then raise exception 'wave timing';end if;
 if k='mage' and (select min(extract(epoch from due_at-started_at)) from reborn_internal.ascension_pending_hits where character_id=cid and proc_id=hit)<>2 then raise exception 'mage delay';end if;
 update reborn_internal.ascension_pending_hits set due_at=clock_timestamp()+interval '3 seconds' where character_id=cid and proc_id=hit;
 res:=public.reborn_forest_motion_snapshot(tok,cid,device);
 if res->>'ok'<>'true' or jsonb_array_length(res->'ascensionHits')<>0 then raise exception 'early snapshot damage';end if;
 if k='mage' and not exists(select 1 from jsonb_array_elements(res->'mobs') row where (row->>'pullMs')::int>0) then raise exception 'gravity pull is not synchronized';end if;
 update reborn_internal.ascension_pending_hits set due_at=clock_timestamp()-interval '1 second' where character_id=cid and proc_id=hit;
 res:=reborn_internal.ascension_process_pending('invalid',cid,device);
 if jsonb_array_length(res)<>0 then raise exception 'invalid auth';end if;
 res:=reborn_internal.ascension_process_pending(tok,cid,device);
 if jsonb_array_length(res)<1 then raise exception 'no timed damage for %',k;end if;
 if exists(select 1 from reborn_internal.ascension_pending_hits where character_id=cid and proc_id=hit and finished_at is null) then raise exception 'unprocessed';end if;
 again:=reborn_internal.ascension_process_pending(tok,cid,device);
 if again is distinct from res then raise exception 'retry changed effects';end if;
 again:=reborn_internal.apply_ascension_proc(tok,cid,device,w.mob_id,w.generation,hit);
 if again is not null then raise exception 'cooldown failed';end if;
 raise exception using errcode='P1234',message='rollback passed';
 exception when sqlstate 'P1234' then null;
 end;
end loop;
end $test$;