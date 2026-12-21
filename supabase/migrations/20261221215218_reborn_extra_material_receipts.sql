alter table reborn_internal.forest_reward_receipts drop constraint forest_reward_receipts_check, add constraint forest_reward_receipts_check check ((drop_id is null and quantity=0) or (drop_id in ('leather','steel','cloth','wood','gemstone','silver') and quantity=10));
create function reborn_internal.issue_extra_material_receipt() returns trigger language plpgsql security definer set search_path='' as $$ begin
if new.drop_id in ('gemstone','silver') then return new; end if;
insert into reborn_internal.forest_reward_receipts(character_id,claim_id,device_id,mob_id,mob_kind,drop_id,quantity,delivered_at)
select new.character_id,md5(new.claim_id::text||':extra:'||r.item_id)::uuid,new.device_id,new.mob_id,new.mob_kind,r.item_id,r.quantity,null from reborn_internal.roll_forest_extra_materials(new.mob_kind) r on conflict do nothing;
return new; end $$;
revoke all on function reborn_internal.issue_extra_material_receipt() from public,anon,authenticated;
create trigger forest_extra_material_receipt after insert on reborn_internal.forest_reward_receipts for each row when (pg_trigger_depth()=0) execute function reborn_internal.issue_extra_material_receipt();