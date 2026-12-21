alter table reborn_internal.collection_requirements add column reward_stat text;
update reborn_internal.collection_requirements set reward_stat=case when collection_id in ('green-collection-mage-1','green-collection-necromancer-1','green-collection-warrior-2','green-collection-archer-2') then 'allDamage' else 'accuracy' end;
alter table reborn_internal.collection_requirements alter column reward_stat set not null;
alter table reborn_internal.collection_requirements add constraint collection_reward_stat_check check(reward_stat in ('allDamage','accuracy'));
create function reborn_internal.green_collection_bonuses(p_progress jsonb) returns jsonb language sql stable set search_path='' as $$ select jsonb_build_object('allDamage',count(*) filter(where reward_stat='allDamage'),'accuracy',count(*) filter(where reward_stat='accuracy')) from (select collection_id,min(reward_stat) as reward_stat from reborn_internal.collection_requirements group by collection_id having bool_and(coalesce((p_progress->collection_id) @> jsonb_build_array(slot),false))) completed $$;
revoke all on function reborn_internal.green_collection_bonuses(jsonb) from public,anon,authenticated;
