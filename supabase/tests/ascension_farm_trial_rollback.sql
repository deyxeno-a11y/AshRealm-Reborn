do $test$ declare k text;cid uuid;aid uuid;tok text;device uuid;r jsonb;s jsonb;stats jsonb; mob text; hp int; after_hp int; n int; begin
for k in select unnest(array['mage','warrior','archer','necromancer']) loop begin
 select id,account_id into cid,aid from public.reborn_characters where class_id=k limit 1; if not found then raise exception 'fixture';end if;
 tok:=gen_random_uuid()::text;device:=gen_random_uuid();
 insert into public.reborn_sessions(token_hash,account_id,expires_at) values(encode(extensions.digest(tok,'sha256'),'hex'),aid,now()+interval '5 minutes');
 update public.reborn_character_progress set level=20 where character_id=cid;
 delete from reborn_internal.ascension_oaths where character_id=cid;
 perform reborn_internal.farm_trial_world_api(tok,cid,device,'stop','wolf',0);
 r:=reborn_internal.farm_trial_world_api(tok,cid,device,'start','wolf',0);
 if r#>>'{trial,state,ascensionEnabled}' is distinct from 'false' then raise exception 'no oath gate %',k;end if;
 perform reborn_internal.farm_trial_world_api(tok,cid,device,'stop','wolf',0);
 insert into reborn_internal.ascension_oaths(character_id,stage,reward_key) values(cid,1,case k when 'mage' then 'gravity_collapse' when 'warrior' then 'blade_dance' when 'archer' then 'phantom_volley' else 'phantom_scythe' end);
 r:=reborn_internal.farm_trial_world_api(tok,cid,device,'start','wolf',0);
 if r#>>'{trial,state,ascensionEnabled}' is distinct from 'true' then raise exception 'oath gate %',k;end if;
 s:=r#>'{trial,state}';stats:=r#>'{trial,stats}';
 select key,(value->>'hp')::int into mob,hp from jsonb_each(s#>'{world,population}') limit 1;
 s:=s||jsonb_build_object('ascensionPending',jsonb_build_array(jsonb_build_object('id',mob,'due',50,'damage',1,'tx',0,'ty',0)));
 s:=reborn_internal.farm_trial_world_step(k,stats,s,0,1);
 if (s->>'ascensionHits')::int<>1 then raise exception 'pending hit not applied %',k;end if;
 after_hp:=(s#>>array['world','population',mob,'hp'])::int;
 if after_hp>=hp then raise exception 'HP not reduced';end if;
 for n in 1..12 loop s:=reborn_internal.farm_trial_world_step(k,stats,s,(s->>'elapsed')::int,100);exit when coalesce((s->>'ascensionProcs')::int,0)>0 or (s->>'hp')::numeric<=0;end loop;
 raise exception using errcode='P1234',message='rollback passed';
 exception when sqlstate 'P1234' then null;end;
end loop;
end $test$;