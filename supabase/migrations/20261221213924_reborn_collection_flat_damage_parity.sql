-- Align server damage with client: allDamage is flat, after mitigation, before rounding.
-- Accuracy already adds to the hit-chance formula. Do not change it.
CREATE OR REPLACE FUNCTION reborn_internal.outgoing_damage_v1(k text, kind text, hit jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare raw float8; power float8; defense float8; mult float8; magic boolean; charged boolean; buff boolean; crit boolean; pierce boolean; d float8;
begin
 if k not in ('mage','warrior','archer','necromancer') or jsonb_typeof(hit) is distinct from 'object' then return null;end if;
 if exists(select 1 from unnest(array['raw','power','defense']) key where jsonb_typeof(hit->key) is distinct from 'number')
 or exists(select 1 from unnest(array['charged','buff','critical','pierce']) key where jsonb_typeof(hit->key) is distinct from 'boolean') then return null;end if;
 raw:=(hit->>'raw')::float8;power:=(hit->>'power')::float8;defense:=(hit->>'defense')::float8;
 if raw<0 or raw>10000000 or raw<>floor(raw) or power<0 or power>10000000 or defense<0 or defense>10000000 then return null;end if;
 magic:=k in ('mage','necromancer');charged:=(hit->>'charged')::boolean;buff:=(hit->>'buff')::boolean and k<>'necromancer';crit:=(hit->>'critical')::boolean;
 pierce:=(hit->>'pierce')::boolean and k<>'necromancer' and kind in ('golem','ashboss');
 mult:=case when charged then 1+((case when magic then .18::float8 else .12::float8 end)*100/(100+defense)) else 1 end;
 -- Preserve JS operation order and Math.round for nonnegative values.
 d:=raw*mult*power/34*(case when k='mage' and buff then 1.1::float8 else 1 end)*(case when k in ('archer','warrior') and buff then 1.1::float8 else 1 end)*(case when crit then 1.5::float8 else 1 end)*(case when pierce then 1.08::float8 else 1 end);
 d:=d*coalesce((hit->>'serverMultiplier')::float8,1)*100/(100+defense)+coalesce((hit->>'serverFlatDamage')::float8,0);
 return least(10000000::float8,greatest(1::float8,floor(d)+case when d-floor(d)>=.5 then 1 else 0 end))::int;
end $function$;

CREATE OR REPLACE FUNCTION reborn_internal.shared_forest_damage(p_token text, p_character_id uuid, p_device_id uuid, p_mob_id text, p_generation bigint, p_hit_id uuid, p_hit jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare aid uuid;k text;kind text;damage integer; mirror_power numeric; power_key text; matches_mirror boolean:=false; r jsonb; ev integer; accuracy_bonus numeric:=0; stats jsonb; chance numeric; prior reborn_internal.shared_wolf_hits%rowtype; proc jsonb;
begin
 select account_id into aid from public.reborn_sessions where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and expires_at>now();
 if aid is null then return jsonb_build_object('error','session_expired');end if;
 select class_id into k from public.reborn_characters where id=p_character_id and account_id=aid;
 if not found then return jsonb_build_object('error','character_not_found');end if;
 if p_device_id is null or p_hit_id is null or p_generation is null or p_hit is null or octet_length(p_hit::text)>2048 then return jsonb_build_object('error','invalid_hit');end if;
 select w.kind into kind from reborn_internal.shared_wolves w where w.mob_id=p_mob_id;
 if not found then return jsonb_build_object('error','invalid_monster');end if;
 p_hit:=jsonb_set(p_hit,'{defense}',to_jsonb(coalesce((select case when k in ('mage','necromancer') then c.mdef else c.pdef end from reborn_internal.forest_mob_catalog c where c.kind=(select w.kind from reborn_internal.shared_wolves w where w.mob_id=p_mob_id)),0)),true);
 if p_hit ? 'skill' and jsonb_typeof(p_hit->'skill') is distinct from 'boolean' then return jsonb_build_object('error','invalid_hit'); end if;
 p_hit:=p_hit-'serverMultiplier'-'serverFlatDamage';
 damage:=reborn_internal.outgoing_damage_v1(k,kind,p_hit);
 if damage is null then return jsonb_build_object('error','invalid_hit');end if;
 power_key:=case when k in ('mage','necromancer') then 'magic' else 'physical' end;
 select (m.calculated->>power_key)::numeric into mirror_power from reborn_internal.combat_loadout_mirrors m where m.character_id=p_character_id and m.device_id=p_device_id and m.matches;
 -- The previous mirror might predate an equipment change. Do not deny valid
 -- attacks or change damage at migration time; compare rather than enforce it.
 matches_mirror:=coalesce(mirror_power=(p_hit->>'power')::numeric,false);
 perform pg_advisory_xact_lock(hashtextextended(p_character_id::text||':wolf:'||p_hit_id::text,0));
 select * into prior from reborn_internal.shared_wolf_hits h where h.character_id=p_character_id and h.hit_id=p_hit_id;
 if found then
   if prior.device_id<>p_device_id or prior.mob_id<>p_mob_id or prior.generation<>p_generation then return jsonb_build_object('error','hit_mismatch');end if;
   damage:=prior.damage;
 else
   select evasion into ev from reborn_internal.forest_mob_catalog where forest_mob_catalog.kind=(select w.kind from reborn_internal.shared_wolves w where w.mob_id=p_mob_id);
   select case when m.snapshot->'equipment'->'weapon'->>'id'=case k when 'mage' then 'traveler-weapon' else 'traveler-weapon-'||k end and exists(select 1 from jsonb_array_elements(m.snapshot->'inventory') i where i->>'id'=m.snapshot->'equipment'->'weapon'->>'id' and jsonb_typeof(i->'quantity')='number' and (i->>'quantity')::numeric>0) then 3 else 0 end into accuracy_bonus from reborn_internal.combat_loadout_mirrors m where m.character_id=p_character_id and m.device_id=p_device_id;
   select m.calculated into stats from reborn_internal.combat_loadout_mirrors m where m.character_id=p_character_id and m.device_id=p_device_id;
   chance:=greatest(5,least(100,90+coalesce((stats->>'accuracy')::numeric,10+coalesce(accuracy_bonus,0))+coalesce((stats->>case when k in ('mage','necromancer') then 'magicAccuracy' else 'physicalAccuracy' end)::numeric,0)-coalesce(ev,0)));
   if stats is null then stats:=reborn_internal.combat_stats_v2(k,1,'[0,0,0,0,0,0]','[]','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0}',0); end if;
   damage:=reborn_internal.outgoing_damage_v1(k,kind,p_hit||jsonb_build_object('serverFlatDamage',coalesce((stats->>'allDamage')::float8,0),'serverMultiplier',(1+coalesce((stats->>'weaponDamage')::float8,0)/100)*(1+coalesce((stats->>case when k in ('mage','necromancer') then 'magicDamage' else 'physicalDamage' end)::float8,0)/100)*(case when k='warrior' then 1+coalesce((stats->>'meleeDamage')::float8,18)/100 else 1 end)*(case when coalesce((p_hit->>'skill')::boolean,false) then 1+greatest(0,coalesce((stats->>'skillDamage')::float8,0))/100 else 1 end)));
   if random()*100>=chance then damage:=0;end if;
 end if;
 r:=reborn_internal.shared_forest_api(p_token,p_character_id,p_device_id,'hit',p_mob_id,p_generation,p_hit_id,damage,'all');
 if r->>'accepted'='true' and damage>0 and coalesce(r->>'duplicate','false')<>'true' then
   proc:=reborn_internal.apply_ascension_proc(p_token,p_character_id,p_device_id,p_mob_id,p_generation,p_hit_id);
   if proc is not null then
     r:=r||jsonb_build_object('ascension',proc);
     update reborn_internal.shared_wolf_hits set result=r where character_id=p_character_id and hit_id=p_hit_id;
   end if;
 end if;
 return r||jsonb_build_object('calculatedDamage',damage,'matchesLoadout',matches_mirror);
end $function$;

CREATE OR REPLACE FUNCTION reborn_internal.trial_hit(k text, q jsonb, s jsonb, raw double precision, ms integer, source text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare hp int:=(s->>'mobHp')::int;hero_hp float8:=(s->>'hp')::float8;maxhp float8:=(q->>'hp')::float8;l jsonb:=coalesce(s->'learned','[]');magic boolean:=k in ('mage','necromancer');crit boolean;buff boolean;charged boolean;dmg int;actual int;
begin
 if hp<=0 then return s;end if;
 if coalesce((s->>'mobNext')::int,0)=0 then s:=s||jsonb_build_object('mobNext',ms+450);end if;
 if random()*100>=greatest(5,least(100,90+coalesce((q->>'accuracy')::float8,10)+coalesce((q->>case when magic then 'magicAccuracy' else 'physicalAccuracy' end)::float8,0)-coalesce((s->>'mobEvasion')::float8,0))) then return s||jsonb_build_object('misses',(s->>'misses')::int+1,'lastEvent','miss');end if;
 crit:=random()*100<(q->>'crit')::float8+case when (k='mage' and reborn_internal.trial_until(s,'buffs',10)>ms) or (k in('warrior','archer') and reborn_internal.trial_until(s,'buffs',12)>ms) then 10 else 0 end;
 buff:=(k='mage' and reborn_internal.trial_until(s,'buffs',6)>ms) or (k in('warrior','archer') and reborn_internal.trial_until(s,'buffs',8)>ms);
 charged:=(s->>'charges')::int>0;
 dmg:=reborn_internal.outgoing_damage_v1(k,coalesce(s->>'mobKind','wolf'),jsonb_build_object('raw',floor(raw+.5),'power',q->(case when magic then 'magic' else 'physical' end),'defense',coalesce((s->>case when magic then 'mobMdef' else 'mobPdef' end)::float8,0),'charged',charged,'serverFlatDamage',coalesce((q->>'allDamage')::float8,0),'serverMultiplier',(1+coalesce((q->>'weaponDamage')::float8,0)/100)*(1+coalesce((q->>case when k in ('mage','necromancer') then 'magicDamage' else 'physicalDamage' end)::float8,0)/100)*(case when k='warrior' then 1+coalesce((q->>'meleeDamage')::float8,18)/100 else 1 end)*(case when source in ('skill','dot','petSkill') then 1+greatest(0,coalesce((q->>'skillDamage')::float8,0))/100 else 1 end),'buff',buff,'critical',crit,'pierce',(k='mage' and l @> '[20]') or (k in('archer','warrior') and l @> '[22]')));
 actual:=least(hp,dmg);hp:=greatest(0,hp-dmg);
 s:=s||jsonb_build_object('mobHp',hp,'hits',(s->>'hits')::int+1,'charges',(s->>'charges')::int-case when charged then 1 else 0 end,'chargesUsed',(s->>'chargesUsed')::int+case when charged then 1 else 0 end,'lastEvent',case when crit then 'critical' else 'hit' end);
 if source in ('direct','skill') and k='warrior' then hero_hp:=least(maxhp,hero_hp+least(maxhp*.05,actual*case when reborn_internal.trial_until(s,'buffs',24)>ms then .12 when reborn_internal.trial_until(s,'buffs',7)>ms then .05 else 0 end));s:=s||jsonb_build_object('hp',hero_hp);end if;
 if hp=0 then
  s:=s||jsonb_build_object('kills',(s->>'kills')::int+1,'respawnAt',ms+coalesce((s->>'mobRespawnMs')::int,15000),'mobNext',0,'lastEvent','kill');
  if source in ('pet','petSkill') and k='necromancer' and l @> '[12]' then
   s:=s||jsonb_build_object('hp',least(maxhp,hero_hp+maxhp*.03),'pets',coalesce((select jsonb_agg(p||jsonb_build_object('hp',least((p->>'maxHp')::float8,(p->>'hp')::float8+(p->>'maxHp')::float8*.05))) from jsonb_array_elements(s->'pets') p),'[]'::jsonb));
  end if;
 end if;
 return s;
end $function$;

-- Fail the migration if either path's arithmetic regresses.
DO $test$
DECLARE k text; base jsonb; boosted jsonb; hit jsonb; q jsonb; s jsonb; a jsonb; b jsonb; x integer; n integer;
BEGIN
 FOREACH k IN ARRAY ARRAY['mage','necromancer','warrior','archer'] LOOP
  base:=reborn_internal.combat_stats_v2(k,1,'[0,0,0,0,0,0]','[]','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0,"accuracy":0,"allDamage":0}',0);
  boosted:=reborn_internal.combat_stats_v2(k,1,'[0,0,0,0,0,0]','[]','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0,"accuracy":4,"allDamage":4}',0);
  IF base IS NULL OR boosted IS NULL OR (boosted->>'accuracy')::numeric-(base->>'accuracy')::numeric IS DISTINCT FROM 4 OR (boosted->>'allDamage')::numeric IS DISTINCT FROM 4 THEN RAISE EXCEPTION 'Collection stat regression: %', k; END IF;
  FOREACH n IN ARRAY ARRAY[1,4] LOOP
   hit:='{"raw":34,"power":100,"defense":100,"charged":false,"buff":false,"critical":false,"pierce":false,"serverMultiplier":1}';
   x:=reborn_internal.outgoing_damage_v1(k,'wolf',hit);
   IF x IS DISTINCT FROM 50 OR reborn_internal.outgoing_damage_v1(k,'wolf',hit||jsonb_build_object('serverFlatDamage',n)) IS DISTINCT FROM x+n THEN RAISE EXCEPTION 'Flat damage regression: %, %', k,n; END IF;
   q:='{"hp":100,"physical":100,"magic":100,"accuracy":100,"physicalAccuracy":0,"magicAccuracy":0,"crit":0,"meleeDamage":0,"allDamage":0}';
   s:='{"mobHp":1000,"hp":100,"mobKind":"wolf","mobMdef":100,"mobPdef":100,"mobEvasion":0,"mobNext":1,"learned":[],"charges":0,"chargesUsed":0,"hits":0,"misses":0}';
   a:=reborn_internal.trial_hit(k,q,s,34,100,'direct');
   b:=reborn_internal.trial_hit(k,q||jsonb_build_object('allDamage',n),s,34,100,'direct');
   IF (a->>'mobHp')::int IS DISTINCT FROM 950 OR (a->>'mobHp')::int-(b->>'mobHp')::int IS DISTINCT FROM n THEN RAISE EXCEPTION 'Farm damage regression: %, %, %, %',k,n,a,b; END IF;
  END LOOP;
 END LOOP;
END $test$;
