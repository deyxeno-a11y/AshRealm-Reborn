-- Broadcast only invalidation hints; no player coordinates, tokens or inventory on public topics.
create or replace function reborn_internal.world_roster(p_token text,p_character_id uuid,p_zone text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare aid uuid; roster jsonb;
begin
 select account_id into aid from public.reborn_sessions where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and expires_at>now();
 if aid is null then return jsonb_build_object('error','session_expired'); end if;
 if not exists(select 1 from public.reborn_characters where id=p_character_id and account_id=aid) then return jsonb_build_object('error','character_not_found'); end if;
 if p_zone is null or length(p_zone)>60 then return jsonb_build_object('error','invalid_zone');end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'nickname',c.nickname,'class_id',c.class_id,'level',c.level,'clan',cl.name,'x',p.x,'y',p.y,'dir',p.dir,'moving',p.moving) order by c.nickname),'[]'::jsonb)
 into roster from public.reborn_world_presence p join public.reborn_characters c on c.id=p.character_id
 left join public.reborn_clan_members cm on cm.character_id=c.id left join public.reborn_clans cl on cl.id=cm.clan_id
 where p.zone=p_zone and p.character_id<>p_character_id and p.last_seen>now()-interval '12 seconds';
 return jsonb_build_object('ok',true,'players',roster);
end $$;
revoke execute on function reborn_internal.world_roster(text,uuid,text) from public;
grant execute on function reborn_internal.world_roster(text,uuid,text) to anon,authenticated;
create or replace function public.reborn_world_roster(p_token text,p_character_id uuid,p_zone text)
returns jsonb language sql security invoker set search_path='' as $$
 select reborn_internal.world_roster(p_token,p_character_id,p_zone)
$$;
revoke execute on function public.reborn_world_roster(text,uuid,text) from public;
grant execute on function public.reborn_world_roster(text,uuid,text) to anon,authenticated;

create or replace function reborn_internal.world_presence_hint()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then
   perform realtime.send('{}'::jsonb,'changed','reborn-world:'||old.zone,false);
 elsif tg_op='INSERT' then
   perform realtime.send('{}'::jsonb,'changed','reborn-world:'||new.zone,false);
 elsif old.zone is distinct from new.zone then
   perform realtime.send('{}'::jsonb,'changed','reborn-world:'||old.zone,false);
   perform realtime.send('{}'::jsonb,'changed','reborn-world:'||new.zone,false);
 elsif old.x is distinct from new.x or old.y is distinct from new.y or old.dir is distinct from new.dir or old.moving is distinct from new.moving or old.last_seen<now()-interval '12 seconds' then
   perform realtime.send('{}'::jsonb,'changed','reborn-world:'||new.zone,false);
 end if;
 return null;
exception when others then
 -- Realtime outage must not abort gameplay or the authoritative write.
 raise warning 'World broadcast failed: %', SQLSTATE;
 return null;
end $$;
revoke execute on function reborn_internal.world_presence_hint() from public,anon,authenticated;
drop trigger if exists reborn_world_presence_hint on public.reborn_world_presence;
create trigger reborn_world_presence_hint after insert or update or delete on public.reborn_world_presence for each row execute function reborn_internal.world_presence_hint();

create or replace function reborn_internal.live_config_hint()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform realtime.send('{}'::jsonb,'changed','reborn-live-config',false);
 return null;
exception when others then
 raise warning 'Config broadcast failed: %',SQLSTATE;
 return null;
end $$;
revoke execute on function reborn_internal.live_config_hint() from public,anon,authenticated;
drop trigger if exists reborn_live_config_hint on public.reborn_live_config;
create trigger reborn_live_config_hint after insert or update or delete on public.reborn_live_config for each statement execute function reborn_internal.live_config_hint();
notify pgrst,'reload schema';