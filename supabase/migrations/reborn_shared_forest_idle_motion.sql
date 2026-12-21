-- Shared deterministic idle motion, independent of browser frame rate.
-- Server clock + generation selects a reproducible, collision-free patrol.
create or replace function reborn_internal.forest_idle_position(p_id text,p_generation bigint,p_kind text,p_x float8,p_y float8,p_at timestamptz)
returns jsonb language plpgsql stable set search_path='' as $$
declare seed bigint:=hashtextextended(p_id||':'||p_generation::text,921);angle float8;len float8;dx float8;dy float8;off int;phase float8;speed float8:=case when p_kind='boar' then 23 else 30 end;travel float8;progress float8:=0;moving boolean:=false;valid boolean:=false;dir int:=1;
begin
 if not reborn_internal.forest_nav_clear(p_x,p_y,15) then return jsonb_build_object('x',p_x,'y',p_y,'moving',false,'dir',1);end if;
 len:=15+mod(abs(mod(seed,1000000)),43);
 angle:=mod(abs(mod(seed,1000000)),360)*pi()/180;
 for off in 0..7 loop
  dx:=cos(angle+off*pi()/4)*len;dy:=sin(angle+off*pi()/4)*len;
  if reborn_internal.forest_nav_clear(p_x+dx,p_y+dy,18) and not exists(
   select 1 from reborn_internal.forest_navigation_obstacles t
   cross join lateral (select greatest(0,least(1,((t.x-p_x)*dx+(t.y-p_y)*dy)/(len*len))) u) a
   where t.x between least(p_x,p_x+dx)-t.r-15 and greatest(p_x,p_x+dx)+t.r+15
    and (t.x-p_x-a.u*dx)^2+(t.y-p_y-a.u*dy)^2<(t.r+15)^2
  ) then valid:=true;exit;end if;
 end loop;
 if not valid then return jsonb_build_object('x',p_x,'y',p_y,'moving',false,'dir',1);end if;
 phase:=mod((extract(epoch from p_at)*1000)::numeric+abs(mod(seed,12000)),12000)::float8/1000;
 travel:=len/speed;
 if phase<travel then progress:=phase/travel;moving:=true;
 elsif phase<travel+2.5 then progress:=1;
 elsif phase<2*travel+2.5 then progress:=1-(phase-travel-2.5)/travel;moving:=true;dx:=dx; 
 else progress:=0;end if;
 dir:=case when (dx>=0 and phase<travel+2.5) or (dx<0 and phase>=travel+2.5) then 1 else -1 end;
 return jsonb_build_object('x',p_x+dx*progress,'y',p_y+dy*progress,'moving',moving,'dir',dir);
end $$;
revoke execute on function reborn_internal.forest_idle_position(text,bigint,text,float8,float8,timestamptz) from public,anon,authenticated;
-- Preserve the existing authenticated HP snapshot, including its spatial scope.
create or replace function reborn_internal.forest_motion_snapshot(p_token text,p_character_id uuid,p_device_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare snapshot jsonb;rows jsonb;t timestamptz:=to_timestamp(floor(extract(epoch from clock_timestamp())*4)/4);
begin
 snapshot:=reborn_internal.shared_forest_api(p_token,p_character_id,p_device_id,'snapshot',null,null,null,null,'all');
 if snapshot->>'ok' is distinct from 'true' then return snapshot;end if;
 select coalesce(jsonb_agg(e.row||jsonb_build_object('motionAt',floor(extract(epoch from t)*1000)::bigint)||reborn_internal.forest_idle_position(w.mob_id,w.generation,w.kind,w.home_x,w.home_y,t) order by w.mob_id),'[]'::jsonb)
 into rows from jsonb_array_elements(snapshot->'mobs') e(row) join reborn_internal.shared_wolves w on w.mob_id=e.row->>'id' and w.generation=(e.row->>'generation')::bigint and w.active;
 return snapshot||jsonb_build_object('mobs',rows);
end $$;
revoke execute on function reborn_internal.forest_motion_snapshot(text,uuid,uuid) from public;
grant execute on function reborn_internal.forest_motion_snapshot(text,uuid,uuid) to anon,authenticated;
create or replace function public.reborn_forest_motion_snapshot(p_token text,p_character_id uuid,p_device_id uuid)
returns jsonb language sql security invoker set search_path='' as $$ select reborn_internal.forest_motion_snapshot(p_token,p_character_id,p_device_id) $$;
revoke execute on function public.reborn_forest_motion_snapshot(text,uuid,uuid) from public;
grant execute on function public.reborn_forest_motion_snapshot(text,uuid,uuid) to anon,authenticated;
-- The catalog topic was missing from the previous throttle allowlist.
create or replace function reborn_internal.touch_hint(p_topic text)
returns void language sql security definer set search_path='' as $$
 insert into public.reborn_realtime_hints(topic) select p_topic
 where p_topic in ('reborn-world:city','reborn-world:road','reborn-world:forest','reborn-world:sanctuary','reborn-live-config','reborn-combat:forest','reborn-catalog')
 on conflict(topic) do update set revision=public.reborn_realtime_hints.revision+1,updated_at=clock_timestamp()
 where public.reborn_realtime_hints.updated_at < clock_timestamp()-interval '250 milliseconds'
$$;
revoke execute on function reborn_internal.touch_hint(text) from public,anon,authenticated;
notify pgrst,'reload schema';