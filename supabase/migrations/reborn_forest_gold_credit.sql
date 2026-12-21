CREATE OR REPLACE FUNCTION reborn_internal.forest_reward(p_token text, p_character_id uuid, p_device_id uuid, p_action text, p_claim_id uuid, p_mob_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare aid uuid; mob reborn_internal.forest_mob_catalog%rowtype; receipt reborn_internal.forest_reward_receipts%rowtype;
 v_kind text; mob_index integer; live_config jsonb; raw_value jsonb; server_level int; desired int; result jsonb; drop_item text; xp_claim text; server_gold bigint;
begin
 select account_id into aid from public.reborn_sessions where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and expires_at>now();
 if aid is null then return jsonb_build_object('error','session_expired');end if;
 if not exists(select 1 from public.reborn_characters where id=p_character_id and account_id=aid) then return jsonb_build_object('error','character_not_found');end if;
 if p_device_id is null then return jsonb_build_object('error','invalid_device');end if;
 if p_action='pending' then
   return jsonb_build_object('ok',true,'receipts',coalesce((select jsonb_agg(jsonb_build_object('claim',claim_id,'item',drop_id,'quantity',quantity) order by created_at) from
   (select * from reborn_internal.forest_reward_receipts where character_id=p_character_id and device_id=p_device_id and delivered_at is null and quantity>0 order by created_at limit 100) r),'[]'::jsonb));
 end if;
 if p_claim_id is null then return jsonb_build_object('error','invalid_claim');end if;
 if p_action='ack' then
   update reborn_internal.forest_reward_receipts set delivered_at=coalesce(delivered_at,now()) where character_id=p_character_id and claim_id=p_claim_id and device_id=p_device_id;
   return jsonb_build_object('ok',true);
 end if;
 if p_action<>'kill' then return jsonb_build_object('error','invalid_action');end if;
 if p_mob_id is null or p_mob_id !~ '^[a-z]+-(live-)?[0-9]{1,3}$' then return jsonb_build_object('error','invalid_monster');end if;
 v_kind:=split_part(p_mob_id,'-',1);
 select * into mob from reborn_internal.forest_mob_catalog m where m.kind=v_kind;
 if not found then return jsonb_build_object('error','invalid_monster');end if;
 mob_index:=substring(p_mob_id from '[0-9]+$')::int;
 -- Serialize retries of this exact claim without locking the character row in reverse XP-lock order.
 perform pg_advisory_xact_lock(hashtextextended(p_character_id::text||':'||p_claim_id::text,0));
 select * into receipt from reborn_internal.forest_reward_receipts r where r.character_id=p_character_id and r.claim_id=p_claim_id;
 if found then
   if receipt.device_id<>p_device_id or receipt.mob_id<>p_mob_id then return jsonb_build_object('error','claim_mismatch');end if;
   result:=public.reborn_progress_api(p_token,p_character_id,'get');
   return result||jsonb_build_object('duplicate',true,'receipt',case when receipt.quantity>0 and receipt.delivered_at is null then jsonb_build_object('claim',receipt.claim_id,'item',receipt.drop_id,'quantity',receipt.quantity) else null end);
 end if;
 if not mob.enabled then return jsonb_build_object('error','invalid_monster');end if;
 select value into live_config from public.reborn_live_config where key='world.monsters' and enabled;
 server_level:=mob.level; desired:=mob.spawn_count;
 raw_value:=live_config->'mobs'->v_kind->'level';
 if jsonb_typeof(raw_value)='number' then server_level:=greatest(1,least(80,round((raw_value::text)::numeric)))::int;end if;
 raw_value:=live_config->'spots'->v_kind->'count';
 if jsonb_typeof(raw_value)='number' then desired:=greatest(0,least(100,round((raw_value::text)::numeric)))::int;end if;
 if mob_index>=greatest(mob.spawn_count,desired) or (p_mob_id like '%-live-%' and mob_index<mob.spawn_count) or (p_mob_id not like '%-live-%' and mob_index>=mob.spawn_count) then return jsonb_build_object('error','invalid_monster');end if;
 xp_claim:='forest:'||v_kind||':'||p_claim_id::text;
 result:=public.reborn_progress_api(p_token,p_character_id,'kill',xp_claim,server_level,'');
 if not coalesce((result->>'ok')::boolean,false) then return result;end if;
 if coalesce((result->>'duplicate')::boolean,false) then return jsonb_build_object('error','claim_already_used');end if;
 if random()<mob.drop_chance then drop_item:=mob.drop_id;end if;
 insert into reborn_internal.forest_reward_receipts(character_id,claim_id,device_id,mob_id,mob_kind,drop_id,quantity,delivered_at)
 values(p_character_id,p_claim_id,p_device_id,p_mob_id,v_kind,drop_item,case when drop_item is null then 0 else 10 end,case when drop_item is null then now() else null end)
 returning * into receipt;
 update public.reborn_characters set gold=coalesce(gold,0)+public.reborn_roll_mob_gold(least(45,server_level),'normal') where id=p_character_id returning gold into server_gold;
 return result||jsonb_build_object('gold',server_gold,'receipt',case when receipt.quantity>0 then jsonb_build_object('claim',receipt.claim_id,'item',receipt.drop_id,'quantity',receipt.quantity) else null end);
end $function$
;
