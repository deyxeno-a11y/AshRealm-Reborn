-- Use Postgres Changes on a minimal public invalidation table. The managed
-- realtime.messages partition is not initialized on this project.
create table if not exists public.reborn_realtime_hints (
 topic text primary key check(length(topic)<=90),
 revision bigint not null default 1,
 updated_at timestamptz not null default now()
);
alter table public.reborn_realtime_hints enable row level security;
revoke all on public.reborn_realtime_hints from public,anon,authenticated;
grant select on public.reborn_realtime_hints to anon,authenticated;
create policy reborn_hint_read on public.reborn_realtime_hints for select to anon,authenticated using(true);
alter publication supabase_realtime add table public.reborn_realtime_hints;
create or replace function reborn_internal.touch_hint(p_topic text)
returns void language sql security definer set search_path='' as $$
 insert into public.reborn_realtime_hints(topic) values(p_topic)
 on conflict(topic) do update set revision=public.reborn_realtime_hints.revision+1,updated_at=now()
$$;
revoke execute on function reborn_internal.touch_hint(text) from public,anon,authenticated;
create or replace function reborn_internal.world_presence_hint()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then
   perform reborn_internal.touch_hint('reborn-world:'||old.zone);
 elsif tg_op='INSERT' then
   perform reborn_internal.touch_hint('reborn-world:'||new.zone);
 elsif old.zone is distinct from new.zone then
   perform reborn_internal.touch_hint('reborn-world:'||old.zone);
   perform reborn_internal.touch_hint('reborn-world:'||new.zone);
 elsif old.x is distinct from new.x or old.y is distinct from new.y or old.dir is distinct from new.dir or old.moving is distinct from new.moving or old.last_seen<now()-interval '12 seconds' then
   perform reborn_internal.touch_hint('reborn-world:'||new.zone);
 end if;
 return null;
exception when others then
 raise warning 'World hint failed: %',SQLSTATE;
 return null;
end $$;
create or replace function reborn_internal.live_config_hint()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform reborn_internal.touch_hint('reborn-live-config');
 return null;
exception when others then
 raise warning 'Config hint failed: %',SQLSTATE;
 return null;
end $$;
notify pgrst,'reload schema';