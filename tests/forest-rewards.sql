do $test$
declare a uuid; c uuid; other_id uuid; t text:=gen_random_uuid()::text; n text:='Zloot'||substr(replace(gen_random_uuid()::text,'-',''),1,9); d uuid:=gen_random_uuid(); claim uuid:=gen_random_uuid(); j jsonb;
begin
 begin
 insert into public.reborn_accounts(nickname,password_hash) values(n,'test-only') returning id into a;
 insert into public.reborn_characters(account_id,nickname) values(a,n) returning id into c;
 insert into public.reborn_sessions(token_hash,account_id,expires_at) values(encode(extensions.digest(t,'sha256'),'hex'),a,now()+interval '1 min');
 j:=public.reborn_forest_reward('bad',c,d,'kill',claim,'wolf-0');if j->>'error' is distinct from 'session_expired' then raise exception 'wrong auth';end if;
 j:=public.reborn_forest_reward(t,gen_random_uuid(),d,'kill',claim,'wolf-0');if j->>'error' is distinct from 'character_not_found' then raise exception 'wrong character';end if;
 j:=public.reborn_forest_reward(t,c,d,'kill',claim,'wolf-999');if j->>'error' is distinct from 'invalid_monster' then raise exception 'bad spawn accepted: %',j;end if;
 j:=public.reborn_forest_reward(t,c,d,'kill',claim,'wolf-0');if j->>'gained' is distinct from '30' then raise exception 'wolf XP differs: %',j;end if;
 j:=public.reborn_forest_reward(t,c,d,'kill',claim,'wolf-0');if j->>'duplicate' is distinct from 'true' or j->>'gained' is distinct from '0' then raise exception 'duplicate reward: %',j;end if;
 j:=public.reborn_forest_reward(t,c,gen_random_uuid(),'kill',claim,'wolf-0');if j->>'error' is distinct from 'claim_mismatch' then raise exception 'device mismatch accepted';end if;
 -- Deterministically test delivery without modifying current drop probabilities.
 update reborn_internal.forest_reward_receipts set drop_id='leather',quantity=10,delivered_at=null where character_id=c and claim_id=claim;
 j:=public.reborn_forest_reward(t,c,d,'pending');if j#>>'{receipts,0,quantity}' is distinct from '10' then raise exception 'pending receipt missing: %',j;end if;
 j:=public.reborn_forest_reward(t,c,d,'ack',claim);
 j:=public.reborn_forest_reward(t,c,d,'pending');if jsonb_array_length(j->'receipts')<>0 then raise exception 'ack failed';end if;
 if (select xp from public.reborn_character_progress where character_id=c)<>30 then raise exception 'XP duplicated';end if;
 raise sqlstate 'P0002' using message='rollback fixtures';
 exception when sqlstate 'P0002' then null; end;
end $test$;