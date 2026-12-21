do $t$
declare a uuid;b uuid;c uuid;d uuid;ta text:=gen_random_uuid()::text;tb text:=gen_random_uuid()::text;na text:='Zdamage'||substr(replace(gen_random_uuid()::text,'-',''),1,7);nb text:='Zdamage'||substr(replace(gen_random_uuid()::text,'-',''),1,7);da uuid:=gen_random_uuid();db uuid:=gen_random_uuid();h uuid:=gen_random_uuid();k uuid:=gen_random_uuid();j jsonb;g bigint;w reborn_internal.shared_wolves%rowtype;proof jsonb:='{"raw":15,"power":36,"defense":0,"charged":false,"buff":false,"critical":false,"pierce":false}';
begin begin
 select * into w from reborn_internal.shared_wolves where mob_id='wolf-31' for update;
 update reborn_internal.shared_wolves set hp=max_hp,last_hit_at=null,respawn_at=null where mob_id=w.mob_id returning generation into g;
 insert into public.reborn_accounts(nickname,password_hash) values(na,'test-only') returning id into a;
 insert into public.reborn_accounts(nickname,password_hash) values(nb,'test-only') returning id into b;
 insert into public.reborn_characters(account_id,nickname,class_id) values(a,na,'mage') returning id into c;
 insert into public.reborn_characters(account_id,nickname,class_id) values(b,nb,'mage') returning id into d;
 insert into public.reborn_sessions(token_hash,account_id,expires_at) values(encode(extensions.digest(ta,'sha256'),'hex'),a,now()+interval '1 min'),(encode(extensions.digest(tb,'sha256'),'hex'),b,now()+interval '1 min');
 perform public.reborn_world_sync(ta,c,'forest',w.home_x,w.home_y,1,false);
 perform public.reborn_world_sync(tb,d,'forest',w.home_x,w.home_y,1,false);
 j:=public.reborn_shared_forest_damage(tb,c,da,w.mob_id,g,h,proof);if j->>'error' is distinct from 'character_not_found' then raise exception 'ownership %',j;end if;
 j:=public.reborn_shared_forest_damage(ta,c,da,w.mob_id,g,h,jsonb_set(proof,'{raw}','-100'));if j->>'error' is distinct from 'invalid_hit' then raise exception 'invalid damage %',j;end if;
 j:=public.reborn_shared_forest_damage(ta,c,da,w.mob_id,g,h,proof);if j->>'calculatedDamage' is distinct from '16' or j#>>'{mob,hp}' is distinct from '84' then raise exception 'calculated damage %',j;end if;
 j:=public.reborn_shared_forest_damage(ta,c,da,w.mob_id,g,h,proof);if j->>'duplicate' is distinct from 'true' or j#>>'{mob,hp}' is distinct from '84' then raise exception 'retry %',j;end if;
 j:=public.reborn_shared_forest_damage(tb,d,db,w.mob_id,g,k,jsonb_set(proof,'{raw}','100'));if j->>'killed' is distinct from 'true' or j->>'calculatedDamage' is distinct from '106' then raise exception 'kill %',j;end if;
 j:=public.reborn_shared_forest_damage(tb,d,db,w.mob_id,g,k,jsonb_set(proof,'{raw}','100'));if j->>'duplicate' is distinct from 'true' then raise exception 'kill retry %',j;end if;
 if (select count(*) from reborn_internal.forest_reward_receipts where character_id in(c,d))<>1 then raise exception 'duplicate reward';end if;
 if reborn_internal.incoming_damage_v1(25,24,false,false)<>20 or reborn_internal.incoming_damage_v1(25,24,true,true)<>0 then raise exception 'incoming arithmetic';end if;
 j:=reborn_internal.resource_step_v1(100,50,125,191,7,11,1,true);if abs((j->>'hp')::numeric-101.4)>.000001 or abs((j->>'mp')::numeric-61.875)>.000001 then raise exception 'regen %',j;end if;
 j:=reborn_internal.resource_step_v1(0,50,125,191,7,11,1,true);if j->>'hp' is distinct from '0' or j->>'mp' is distinct from '50' then raise exception 'dead regen %',j;end if;
 j:=reborn_internal.potion_amount_v1(11,20);if j->>'hp' is distinct from '120' or j->>'mp' is distinct from '72' then raise exception 'potion %',j;end if;
 raise sqlstate 'P0002' using message='rollback fixtures';
 exception when sqlstate 'P0002' then null;end;
end $t$;