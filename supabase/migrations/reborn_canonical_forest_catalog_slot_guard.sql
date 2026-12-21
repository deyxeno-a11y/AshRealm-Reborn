create or replace function reborn_internal.sync_forest_catalog()
returns trigger language plpgsql security definer set search_path='' as $$
declare i int; a float8;r float8; x float8;y float8;move boolean:=false; desired boolean;
begin
 if TG_OP='DELETE' then raise exception 'Disable the catalog entry instead of deleting it';end if;
 if TG_OP='INSERT' and new.spot_index<>(select coalesce(max(spot_index),-1)+1 from reborn_internal.forest_mob_catalog where kind<>new.kind) then raise exception 'New spots must use the next sequential spot_index';end if;
 if TG_OP='UPDATE' then
  if old.kind<>new.kind or old.spot_index<>new.spot_index then raise exception 'kind and spot_index are stable IDs';end if;
  move:=old.center_x<>new.center_x or old.center_y<>new.center_y or old.min_radius<>new.min_radius or old.spread<>new.spread or old.phase<>new.phase;
 end if;
 for i in 0..new.spawn_count-1 loop
  a:=i*2.399963+new.phase;r:=new.min_radius+sqrt((i+.5)/new.spawn_count)*new.spread;x:=new.center_x+cos(a)*r;y:=new.center_y+sin(a)*r;
  insert into reborn_internal.shared_wolves(mob_id,kind,home_x,home_y,hp,max_hp,respawn_seconds,active)
  values(new.kind||'-'||i,new.kind,x,y,new.max_hp,new.max_hp,new.respawn_seconds,new.enabled)
  on conflict(mob_id) do update set
   hp=case when not reborn_internal.shared_wolves.active and excluded.active then excluded.max_hp when reborn_internal.shared_wolves.hp=0 then 0 else greatest(1,least(excluded.max_hp,round(reborn_internal.shared_wolves.hp::numeric*excluded.max_hp/reborn_internal.shared_wolves.max_hp)::int)) end,
   max_hp=excluded.max_hp,respawn_seconds=excluded.respawn_seconds,active=excluded.active,
   home_x=case when move then excluded.home_x else reborn_internal.shared_wolves.home_x end,home_y=case when move then excluded.home_y else reborn_internal.shared_wolves.home_y end,
   generation=reborn_internal.shared_wolves.generation+case when reborn_internal.shared_wolves.active<>excluded.active or move then 1 else 0 end,
   revision=reborn_internal.shared_wolves.revision+1,
   last_hit_at=case when not reborn_internal.shared_wolves.active and excluded.active then null else reborn_internal.shared_wolves.last_hit_at end,
   respawn_at=case when not reborn_internal.shared_wolves.active and excluded.active then null else reborn_internal.shared_wolves.respawn_at end
  where reborn_internal.shared_wolves.max_hp<>excluded.max_hp or reborn_internal.shared_wolves.respawn_seconds<>excluded.respawn_seconds or reborn_internal.shared_wolves.active<>excluded.active or move;
 end loop;
 update reborn_internal.shared_wolves w set active=false,generation=generation+1,revision=revision+1 where w.kind=new.kind and w.active and (not new.enabled or substring(w.mob_id from '[0-9]+$')::int>=new.spawn_count);
 update reborn_internal.forest_catalog_version set revision=revision+1 where id;
 perform reborn_internal.touch_hint('reborn-catalog');
 perform reborn_internal.touch_hint('reborn-combat:forest');
 return new;
end $$;
