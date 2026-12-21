CREATE OR REPLACE FUNCTION public.reborn_equipment_rewards(p_token text, p_character_id uuid, p_action text, p_receipt_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare aid uuid; begin select account_id into aid from public.reborn_sessions where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and expires_at>now(); if aid is null then return jsonb_build_object('error','session_expired'); end if; if not exists(select 1 from public.reborn_characters where id=p_character_id and account_id=aid) then return jsonb_build_object('error','character_not_found'); end if; if p_action='pending' then return jsonb_build_object('ok',true,'receipts',coalesce((select jsonb_agg(jsonb_build_object('claim',r.receipt_id,'item',r.item_id,'quantity',1,'source','mob','bound',false) order by r.created_at) from (select * from reborn_internal.mob_equipment_receipts where character_id=p_character_id and delivered_at is null order by created_at limit 100) r),'[]'::jsonb)); end if; if p_action='ack' and p_receipt_id is not null then update reborn_internal.mob_equipment_receipts set delivered_at=coalesce(delivered_at,now()) where receipt_id=p_receipt_id and character_id=p_character_id; return jsonb_build_object('ok',found); end if; return jsonb_build_object('error','invalid_action'); end $function$
;
