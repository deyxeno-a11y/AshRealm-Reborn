create or replace function public.reborn_roll_mob_gold(p_level integer, p_rank text default 'normal') returns integer language plpgsql volatile security invoker set search_path = pg_catalog as $$
declare lo integer; hi integer; mult integer;
begin
 select v.lo,v.hi into lo,hi from (values (1,3,5),(2,4,7),(3,5,9),(4,7,11),(5,8,12),(6,9,15),(7,11,17),(8,12,20),(9,14,22),(10,16,24),(11,18,27),(12,20,30),(13,21,33),(14,23,36),(15,25,39),(16,27,42),(17,29,46),(18,32,49),(19,34,53),(20,36,56),(21,39,60),(22,41,64),(23,44,67),(24,46,71),(25,49,75),(26,52,79),(27,55,84),(28,57,88),(29,60,93),(30,63,97),(31,66,102),(32,69,107),(33,73,111),(34,76,116),(35,79,121),(36,82,126),(37,86,132),(38,89,137),(39,93,143),(40,96,148),(41,100,154),(42,104,160),(43,107,165),(44,111,171),(45,115,177)) as v(lvl,lo,hi) where v.lvl=p_level;
 mult := case p_rank when 'normal' then 1 when 'elite' then 3 when 'boss' then 15 else null end;
 if lo is null or mult is null then raise exception 'Invalid mob level or rank'; end if;
 return (lo + floor(random()*(hi-lo+1))::integer)*mult;
end; $$;
revoke all on function public.reborn_roll_mob_gold(integer,text) from public, anon, authenticated;
