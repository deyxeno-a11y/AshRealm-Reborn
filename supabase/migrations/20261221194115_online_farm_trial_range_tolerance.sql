-- Numerical tolerance at attack range avoids zero-step pursuit loops (65.0000000000006 vs 65).
CREATE OR REPLACE FUNCTION reborn_internal.farm_trial_world_step(k text, q jsonb, p_state jsonb, p_start integer, p_steps integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare s jsonb:=p_state;w jsonb:=s->'world';pop jsonb:=w->'population';target text:=w->>'target';m jsonb;key text;rec record;ms int:=p_start;i int;px float8:=(w->>'x')::float8;py float8:=(w->>'y')::float8;ox float8:=(w->>'originX')::float8;oy float8:=(w->>'originY')::float8;rad float8:=(w->>'radius')::float8;
 mx float8;my float8;dist float8;player_range float8:=case k when 'warrior' then 65 when 'necromancer' then 230 else 180 end;mob_stop float8;mob_reach float8;mv jsonb;phase text;moving boolean;speed float8;oldtarget text;incoming_q jsonb;selected_hp int;active_count int; previous_hits int; proc_x float8;proc_y float8; proc_radius float8;wave int;due int; j record; jobs jsonb; remaining jsonb; victim jsonb; victim_hp int;proc_dmg int; proc_power numeric; pull jsonb; is_pulled boolean;mobkind text:=w->>'kind';
begin
 if w is null then return reborn_internal.farm_trial_step(k,q,s,p_start,p_steps);end if;
 for i in 1..greatest(0,least(100,p_steps)) loop
  if (s->>'hp')::float8<=0 then exit;end if;ms:=ms+50;
  for rec in select e.key,e.value from jsonb_each(pop) e where (e.value->>'hp')::int=0 and (e.value->>'respawnAt')::int<=ms loop
   pop:=jsonb_set(pop,array[rec.key],rec.value||jsonb_build_object('hp',rec.value->'maxHp','x',rec.value->'homeX','y',rec.value->'homeY','respawnAt',0));
  end loop;
  jobs:=coalesce(s->'ascensionPending','[]'::jsonb);remaining:='[]'::jsonb;
  for j in select value job from jsonb_array_elements(jobs) order by (value->>'due')::int loop
   victim:=pop->(j.job->>'id');
   if victim is null or (victim->>'hp')::int<=0 then continue;end if;
   if k='mage' and (j.job->>'due')::int>ms then
    pull:=reborn_internal.forest_nav_move((victim->>'x')::float8,(victim->>'y')::float8,(j.job->>'tx')::float8,(j.job->>'ty')::float8,5.5,12,10);
    victim:=victim||jsonb_build_object('x',pull->'x','y',pull->'y');
    pop:=jsonb_set(pop,array[j.job->>'id'],victim);
   end if;
   if (j.job->>'due')::int>ms then remaining:=remaining||jsonb_build_array(j.job);continue;end if;
   victim_hp:=greatest(0,(victim->>'hp')::int-(j.job->>'damage')::int);
   victim:=victim||jsonb_build_object('hp',victim_hp,'respawnAt',case when victim_hp=0 then ms+coalesce((s->>'mobRespawnMs')::int,6000) else 0 end);
   pop:=jsonb_set(pop,array[j.job->>'id'],victim);
   s:=s||jsonb_build_object('ascensionHits',coalesce((s->>'ascensionHits')::int,0)+1);
   if victim_hp=0 then s:=s||jsonb_build_object('kills',coalesce((s->>'kills')::int,0)+1);end if;
  end loop;
  s:=s||jsonb_build_object('ascensionPending',remaining);
  oldtarget:=target;
  m:=pop->target;
  if target is null or m is null or (m->>'hp')::int<=0 or (rad>0 and ((m->>'x')::float8-ox)^2+((m->>'y')::float8-oy)^2>rad^2) then
   target:=null;
   select e.key into target from jsonb_each(pop) e where (e.value->>'hp')::int>0 and (rad=0 or ((e.value->>'x')::float8-ox)^2+((e.value->>'y')::float8-oy)^2<=rad^2)
   order by ((e.value->>'x')::float8-px)^2+((e.value->>'y')::float8-py)^2,e.key limit 1;
   m:=pop->target;
  end if;
  if target is distinct from oldtarget then
   s:=s||'{"hitNext":0,"mobNext":0,"dotLeft":0,"stunUntil":0,"rootUntil":0,"curseUntil":0,"weakUntil":0}'::jsonb;
  end if;
  previous_hits:=coalesce((s->>'hits')::int,0);
  if target is null then
   s:=reborn_internal.farm_trial_step(k,q,s||jsonb_build_object('mobHp',0,'respawnAt',2147483647,'approaching',true,'hitNext',0,'mobNext',0),ms-50,1);
   phase:='waiting';moving:=false;dist:=null;
  else
   mx:=(m->>'x')::float8;my:=(m->>'y')::float8;dist:=sqrt((mx-px)^2+(my-py)^2);
   s:=s||jsonb_build_object('mobHp',m->'hp','mobMaxHp',m->'maxHp','mobKind',mobkind,'respawnAt',2147483647);
   moving:=false;phase:='combat';
   if dist>player_range+0.000001 and (s->>'hitNext')::int=0 then
    speed:=155*(case when k='mage' and reborn_internal.trial_until(s,'buffs',3)>ms or k='archer' and reborn_internal.trial_until(s,'buffs',5)>ms then 1.1 else 1 end);
    mv:=reborn_internal.forest_nav_move(px,py,mx,my,speed*.05,player_range,12);
    px:=(mv->>'x')::float8;py:=(mv->>'y')::float8;moving:=(mv->>'moving')::boolean;phase:=case when moving then 'moving' else 'blocked' end;
   end if;
   dist:=sqrt((mx-px)^2+(my-py)^2);
   mob_stop:=case when (w->>'ranged')::boolean then 210 else 48 end;mob_reach:=case when (w->>'ranged')::boolean then 250 else 75 end;
   is_pulled:=k='mage' and exists(select 1 from jsonb_array_elements(remaining) v where v->>'id'=target);
   if is_pulled then s:=s||jsonb_build_object('rootUntil',ms+100,'stunUntil',ms+100,'mobNext',greatest(ms+100,coalesce((s->>'mobNext')::int,0))); end if;
   if not is_pulled and (s->>'mobNext')::int>0 and dist>mob_stop+2 and coalesce((s->>'stunUntil')::int,0)<=ms and coalesce((s->>'rootUntil')::int,0)<=ms then
    mv:=reborn_internal.forest_nav_move(mx,my,px,py,(case when mobkind='golem' then 72 else 115 end)*.05,mob_stop,10);
    mx:=(mv->>'x')::float8;my:=(mv->>'y')::float8;dist:=sqrt((mx-px)^2+(my-py)^2);
   end if;
   -- A mob cannot hit from across the spot. Only schedule a bite once close.
   if (s->>'mobNext')::int>0 and dist>mob_reach then s:=s||jsonb_build_object('mobNext',greatest((s->>'mobNext')::int,ms+450));end if;
   incoming_q:=case when (w->>'magic')::boolean then q||jsonb_build_object('pdef',q->'mdef') else q end;
   s:=reborn_internal.farm_trial_step(k,incoming_q,s||jsonb_build_object('approaching',dist>player_range+0.000001),ms-50,1);
   selected_hp:=(s->>'mobHp')::int;
   m:=m||jsonb_build_object('hp',selected_hp,'x',mx,'y',my,'respawnAt',case when selected_hp=0 then (s->>'respawnAt')::int else 0 end);
   pop:=jsonb_set(pop,array[target],m);
   if coalesce((s->>'ascensionEnabled')::boolean,false) and (s->>'hits')::int>previous_hits and selected_hp<(m->>'maxHp')::int and ms>=coalesce((s->>'ascensionNext')::int,0) and random()<.15 then
    proc_x:=case when k='warrior' then px else mx end;proc_y:=case when k='warrior' then py else my end;
    proc_radius:=case k when 'warrior' then 85 when 'necromancer' then 100 else 110 end;
    proc_power:=coalesce((q->>case when k in ('mage','necromancer') then 'magic' else 'physical' end)::numeric,0);
    if proc_power>0 then
     proc_dmg:=reborn_internal.ascension_damage_amount(k,proc_power,coalesce((s->>case when k in ('mage','necromancer') then 'mobMdef' else 'mobPdef' end)::int,0));
     for j in select e.key,e.value from jsonb_each(pop) e where (e.value->>'hp')::int>0 and ((e.value->>'x')::float8-proc_x)^2+((e.value->>'y')::float8-proc_y)^2<=proc_radius^2
      order by ((e.value->>'x')::float8-proc_x)^2+((e.value->>'y')::float8-proc_y)^2,e.key limit 5 loop
      for wave in 1..(case when k in ('warrior','archer') then 3 else 1 end) loop
       due:=ms+case k when 'mage' then 2000 when 'necromancer' then 500 else 200+(wave-1)*480 end;
       remaining:=remaining||jsonb_build_array(jsonb_build_object('id',j.key,'due',due,'damage',proc_dmg,'tx',proc_x,'ty',proc_y));
      end loop;
     end loop;
     s:=s||jsonb_build_object('ascensionPending',remaining,'ascensionNext',ms+12000,'ascensionProcs',coalesce((s->>'ascensionProcs')::int,0)+1);
    end if;
   end if;
   if selected_hp=0 then target:=null;end if;
  end if;
  if (s->>'hp')::float8<=0 then exit;end if;
 end loop;
 select count(*) into active_count from jsonb_each(pop) e where (e.value->>'hp')::int>0;
 w:=w||jsonb_build_object('x',px,'y',py,'target',target,'distance',dist,'phase',coalesce(phase,'waiting'),'moving',coalesce(moving,false),'population',pop,'alive',active_count);
 return s||jsonb_build_object('world',w,'elapsed',ms);
end $function$
;
