create or replace function reborn_internal.touch_hint(p_topic text)
returns void language sql security definer set search_path='' as $$
 insert into public.reborn_realtime_hints(topic) select p_topic
 where p_topic in ('reborn-world:city','reborn-world:road','reborn-world:forest','reborn-world:sanctuary','reborn-live-config')
 on conflict(topic) do update set revision=public.reborn_realtime_hints.revision+1,updated_at=clock_timestamp()
 where public.reborn_realtime_hints.updated_at < clock_timestamp()-interval '250 milliseconds'
$$;
revoke execute on function reborn_internal.touch_hint(text) from public,anon,authenticated;