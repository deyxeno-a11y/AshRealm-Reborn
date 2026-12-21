-- Applied Supabase migration 20261221180441; synchronize online combat and isolated server trial.
CREATE OR REPLACE FUNCTION reborn_internal.combat_stats_v2(k text, lvl integer, spent jsonb, learned jsonb, bonuses jsonb, elixirs integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare b integer[]; v integer[]; a integer; n numeric; total integer:=0; i integer;
 str integer; dex integer; intel integer; wis integer; agi integer; vit integer;
 ph integer; mg integer; hp integer; mp integer; pd numeric; md numeric; df numeric; dr numeric; ac numeric;
 bonus numeric[]:=array[0,0,0,0,0,0]; keys text[]:=array['physical','magic','hp','mp','pdef','mdef']; 
begin
 b:=case k when 'warrior' then array[18,0,4,4,8,16] when 'archer' then array[10,0,4,4,22,10] when 'mage' then array[4,0,18,16,7,5] when 'necromancer' then array[4,0,16,14,7,9] end;
 if b is null or lvl is null or lvl<1 or lvl>1000 or jsonb_typeof(spent) is distinct from 'array' or jsonb_array_length(spent)<>6 or jsonb_typeof(learned) is distinct from 'array' or jsonb_array_length(learned)>100 or jsonb_typeof(bonuses) is distinct from 'object' then return null;end if;
 v:=b;
 for i in 1..6 loop
  if jsonb_typeof(spent->(i-1)) is distinct from 'number' or jsonb_typeof(bonuses->keys[i]) is distinct from 'number' then return null;end if;
  n:=(spent->>(i-1))::numeric;
  if n<0 or n>1000 or n<>trunc(n) then return null;end if;
  a:=case when i=2 then 0 else least(30,n::int) end;total:=total+a;v[i]:=b[i]+a;
  n:=(bonuses->>keys[i])::numeric;
  if n<0 then return null;end if;bonus[i]:=n;
 end loop;
 if total>lvl-1+least(50,greatest(0,coalesce(elixirs,0))) then v:=b;total:=0;end if;
 str:=v[1];dex:=v[2];intel:=v[3];wis:=v[4];agi:=v[5];vit:=v[6];
 ph:=round((10+bonus[1])*(case when k in ('archer','warrior') then case when learned @> '[22]' then 1.22 when learned @> '[9]' then 1.1 else 1 end else 1 end));
 mg:=round((10+bonus[2])*(case when k='mage' then case when learned @> '[20]' then 1.22 when learned @> '[7]' then 1.1 else 1 end else 1 end));
 hp:=round((50+vit*10+lvl*5+bonus[3])*(case when (k='warrior' and learned @> '[4]') or (k='necromancer' and learned @> '[3]') then 1.1 else 1 end));
 mp:=round((100+wis*10+lvl*3+bonus[4])*(case when (k='mage' and learned @> '[2]') or (k='archer' and learned @> '[4]') then 1.15 else 1 end));
 pd:=bonus[5];md:=bonus[6];
 df:=case k when 'warrior' then 7 when 'archer' then 5 else 3 end+vit*.2+case when jsonb_typeof(bonuses->'defense')='number' then greatest(0,(bonuses->>'defense')::numeric) else 0 end;
 dr:=case when jsonb_typeof(bonuses->'damageReduction')='number' then greatest(0,(bonuses->>'damageReduction')::numeric) else 0 end;
 ac:=10+agi*.5+case when jsonb_typeof(bonuses->'accuracy')='number' then greatest(0,(bonuses->>'accuracy')::numeric) else 0 end;
 return jsonb_build_object('hp',hp,'mp',mp,'physical',ph,'magic',mg,'pdef',pd,'mdef',md,'crit',5+dex*.3,'defense',df,'damageReduction',dr,'skillResistance',case when jsonb_typeof(bonuses->'skillResistance')='number' then greatest(0,(bonuses->>'skillResistance')::numeric) else 0 end,'accuracy',ac,'evasion',case when jsonb_typeof(bonuses->'evasion')='number' then greatest(0,(bonuses->>'evasion')::numeric) else 0 end,'block',least(100,case when jsonb_typeof(bonuses->'block')='number' then greatest(0,(bonuses->>'block')::numeric) else 0 end),'skillDamage',wis*.5+case when jsonb_typeof(bonuses->'skillDamage')='number' then greatest(0,(bonuses->>'skillDamage')::numeric) else 0 end,'weaponDamage',case when jsonb_typeof(bonuses->'weaponDamage')='number' then greatest(0,(bonuses->>'weaponDamage')::numeric) else 0 end,'physicalDamage',case when jsonb_typeof(bonuses->'physicalDamage')='number' then greatest(0,(bonuses->>'physicalDamage')::numeric) else 0 end,'magicDamage',intel+case when jsonb_typeof(bonuses->'magicDamage')='number' then greatest(0,(bonuses->>'magicDamage')::numeric) else 0 end,'allDamage',case when jsonb_typeof(bonuses->'allDamage')='number' then greatest(0,(bonuses->>'allDamage')::numeric) else 0 end,'physicalAccuracy',str*.5+case when jsonb_typeof(bonuses->'physicalAccuracy')='number' then greatest(0,(bonuses->>'physicalAccuracy')::numeric) else 0 end,'magicAccuracy',intel*.5+case when jsonb_typeof(bonuses->'magicAccuracy')='number' then greatest(0,(bonuses->>'magicAccuracy')::numeric) else 0 end,'speed',100+agi,'wis',wis,'vit',vit,'stunResist',vit*.5+case when (k='warrior' and learned @> '[15]') or (k='necromancer' and learned @> '[13]') then 10 else 0 end+case when jsonb_typeof(bonuses->'stunResist')='number' then greatest(0,(bonuses->>'stunResist')::numeric) else 0 end,'power',round((case when k in ('mage','necromancer') then mg else ph end)*3+hp*.3+mp*.1+df+pd+md),'meleeDamage',str+case when jsonb_typeof(bonuses->'meleeDamage')='number' then greatest(0,(bonuses->>'meleeDamage')::numeric) else 0 end,'hpRegen',vit*.2+case when jsonb_typeof(bonuses->'hpRegen')='number' then greatest(0,(bonuses->>'hpRegen')::numeric) else 0 end,'mpRegen',wis*.5+case when jsonb_typeof(bonuses->'mpRegen')='number' then greatest(0,(bonuses->>'mpRegen')::numeric) else 0 end,'free',lvl-1+least(50,greatest(0,coalesce(elixirs,0)))-total)||case when bonuses ? 'attackSpeed' and bonuses ? 'magicSpeed' then jsonb_build_object('attackSpeed',greatest(1,100+agi+case when jsonb_typeof(bonuses->'attackSpeed')='number' then greatest(0,(bonuses->>'attackSpeed')::numeric) else 0 end),'magicSpeed',greatest(1,100+agi+case when jsonb_typeof(bonuses->'magicSpeed')='number' then greatest(0,(bonuses->>'magicSpeed')::numeric) else 0 end)) else '{}'::jsonb end;
end $function$;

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
 d:=d*coalesce((hit->>'serverMultiplier')::float8,1)*100/(100+defense);
 return least(10000000::float8,greatest(1::float8,floor(d)+case when d-floor(d)>=.5 then 1 else 0 end))::int;
end $function$;

CREATE OR REPLACE FUNCTION reborn_internal.shared_forest_damage(p_token text, p_character_id uuid, p_device_id uuid, p_mob_id text, p_generation bigint, p_hit_id uuid, p_hit jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare aid uuid;k text;kind text;damage integer; mirror_power numeric; power_key text; matches_mirror boolean:=false; r jsonb; ev integer; accuracy_bonus numeric:=0; stats jsonb; chance numeric; prior reborn_internal.shared_wolf_hits%rowtype;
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
 p_hit:=p_hit-'serverMultiplier';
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
   damage:=reborn_internal.outgoing_damage_v1(k,kind,p_hit||jsonb_build_object('serverMultiplier',(1+coalesce((stats->>'weaponDamage')::float8,0)/100)*(1+coalesce((stats->>'allDamage')::float8,0)/100)*(1+coalesce((stats->>case when k in ('mage','necromancer') then 'magicDamage' else 'physicalDamage' end)::float8,0)/100)*(case when k='warrior' then 1+coalesce((stats->>'meleeDamage')::float8,18)/100 else 1 end)*(case when coalesce((p_hit->>'skill')::boolean,false) then 1+greatest(0,coalesce((stats->>'skillDamage')::float8,0))/100 else 1 end)));
   if random()*100>=chance then damage:=0;end if;
 end if;
 r:=reborn_internal.shared_forest_api(p_token,p_character_id,p_device_id,'hit',p_mob_id,p_generation,p_hit_id,damage,'all');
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
 dmg:=reborn_internal.outgoing_damage_v1(k,coalesce(s->>'mobKind','wolf'),jsonb_build_object('raw',floor(raw+.5),'power',q->(case when magic then 'magic' else 'physical' end),'defense',coalesce((s->>case when magic then 'mobMdef' else 'mobPdef' end)::float8,0),'charged',charged,'serverMultiplier',(1+coalesce((q->>'weaponDamage')::float8,0)/100)*(1+coalesce((q->>'allDamage')::float8,0)/100)*(1+coalesce((q->>case when k in ('mage','necromancer') then 'magicDamage' else 'physicalDamage' end)::float8,0)/100)*(case when k='warrior' then 1+coalesce((q->>'meleeDamage')::float8,18)/100 else 1 end)*(case when source in ('skill','dot','petSkill') then 1+greatest(0,coalesce((q->>'skillDamage')::float8,0))/100 else 1 end),'buff',buff,'critical',crit,'pierce',(k='mage' and l @> '[20]') or (k in('archer','warrior') and l @> '[22]')));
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

CREATE OR REPLACE FUNCTION reborn_internal.trial_apply_skill(k text, i integer, q jsonb, s jsonb, ms integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare l jsonb:=coalesce(s->'learned','[]');pets jsonb:=coalesce(s->'pets','[]');p jsonb;spec jsonb;buffs jsonb:=coalesce(s->'buffs','{}');cd jsonb:=coalesce(s->'cd','{}');counts jsonb:=coalesce(s->'skillCounts','{}');maxhp float8:=(q->>'hp')::float8;maxmp float8:=(q->>'mp')::float8;dur int;raw float8;old_hits int;oldhp int;j int;cap int;maxpet int;attacks int[];echo_skill int;stun_ms int:=0;
begin
 if i>=0 then counts:=counts||jsonb_build_object(i::text,coalesce((counts->>i::text)::int,0)+1);
 s:=s||jsonb_build_object('skillCounts',counts,'lastSkill',reborn_internal.farm_trial_skillbook(k)->'skills'->i->>'name');end if;
 if (k='mage' and i=12) or (k in('archer','warrior') and i=14) or (k='necromancer' and i=4) then
  s:=s||jsonb_build_object('hp',least(maxhp,(s->>'hp')::float8+maxhp*.08),'lastEvent','heal');
  if k='necromancer' then s:=s||jsonb_build_object('pets',coalesce((select jsonb_agg(x||jsonb_build_object('hp',least((x->>'maxHp')::float8,(x->>'hp')::float8+(x->>'maxHp')::float8*.15))) from jsonb_array_elements(pets) x),'[]'::jsonb));end if;
  return s;
 end if;
 if (k='mage' and i=4) or (k='archer' and i=6) then return s||jsonb_build_object('hp',(s->>'hp')::float8-maxhp*.05,'mp',least(maxmp,(s->>'mp')::float8+maxmp*.1),'lastEvent','mana');end if;
 if (k='mage' and i in(3,5,6,10,11,13,22)) or (k='archer' and i in(5,7,8,12,13,15,24)) or (k='warrior' and i in(7,8,12,13,24)) or (k='necromancer' and i in(6,22)) then
  dur:=case when k='necro' then 60000 when k='necromancer' and i=22 then 20000 when (k in ('mage','necromancer') and i=6) or (k in('warrior','archer') and i=8) then 300000 when (k='mage' and i in(5,22)) or (k in('warrior','archer') and i in(7,24)) then 30000 else 60000 end;
  s:=s||jsonb_build_object('buffs',buffs||jsonb_build_object(i::text,ms+dur),'lastEvent','buff');
  if (k='mage' and i=22) or (k='archer' and i=24) then s:=s||jsonb_build_object('shield',floor(maxhp*.3+.5));end if;return s;
 end if;
 if (k='mage' and i=18) or (k in('archer','warrior') and i=20) or (k='necromancer' and i=18) then
  attacks:=case k when 'mage' then array[0,1,15,19] when 'archer' then array[2,0,1,3,17,21] when 'warrior' then array[2,0,1,3,5,6,17,21] else array[1,9,16] end;
  foreach j in array attacks loop if coalesce((cd->>j::text)::int,0)>ms then cd:=cd||jsonb_build_object(j::text,ms+ceil(((cd->>j::text)::int-ms)*.5)::int);end if;end loop;
  return s||jsonb_build_object('cd',cd,'lastEvent','cooldown');
 end if;
 if k='necromancer' and i in(0,7,15,21) then
  spec:=reborn_internal.trial_pet_spec(i);cap:=reborn_internal.trial_pet_cap(i,l);maxpet:=floor(maxhp*(spec->>'hp')::float8+.5)::int;
  for j in 0..cap-1 loop if not exists(select 1 from jsonb_array_elements(pets) x where (x->>'type')::int=i and (x->>'slot')::int=j) then pets:=pets||jsonb_build_array(jsonb_build_object('type',i,'slot',j,'hp',maxpet,'maxHp',maxpet,'next',ms+650+j*160));end if;end loop;
  return s||jsonb_build_object('pets',pets,'lastEvent','summon');
 end if;
 if (s->>'mobHp')::int<=0 then return s;end if;
 if k='necromancer' then
  if i in(2,17,10,5,19) then
   if i in(2,17) then s:=s||jsonb_build_object('curseUntil',ms+15000,'cursePower',case when i=17 then 1.2 else 1.1 end);
   elsif i=10 then s:=s||jsonb_build_object('weakUntil',ms+15000);
   elsif i=19 then s:=s||jsonb_build_object('stunUntil',ms+2000);else s:=s||jsonb_build_object('rootUntil',ms+2000);end if;
   return s||jsonb_build_object('mobNext',case when (s->>'mobNext')::int=0 then ms+450 else (s->>'mobNext')::int end,'lastEvent','debuff');
  elsif i in(1,9,16) then
   for p in select x from jsonb_array_elements(pets) x loop exit when (s->>'mobHp')::int<=0;
    s:=reborn_internal.trial_hit(k,q,s,reborn_internal.trial_pet_raw(s,(p->>'type')::int,ms)*(case when i=16 then .60 else .45 end),ms,'petSkill');
   end loop;return s;
  end if;
 end if;
 if k='mage' and i in(9,16) or k='archer' and i in(11,18) or k='warrior' and i=18 then return s;end if;
 if k='warrior' and i=11 then return s||jsonb_build_object('stunUntil',ms+2000,'lastEvent','stun');end if;
 raw:=case when i<0 then case when k='necromancer' then 3.4 else 15 end
 when k='mage' then case i when 0 then 34*1.5 when 1 then 34*1.2*case when l @> '[8]' then 1.15 else 1 end when 15 then 34*2*case when l @> '[8]' then 1.15 else 1 end when 19 then 34*1.8 end
 when k='archer' then case i when 0 then 34*1.05*case when l @> '[10]' then 1.15 else 1 end when 17 then 34*2*case when l @> '[10]' then 1.15 else 1 end when 2 then 34*1.5 when 1 then 55 when 21 then 34*1.8 else 25 end
 when k='warrior' then case i when 0 then 34*1.2*case when l @> '[10]' then 1.15 else 1 end when 17 then 34*2*case when l @> '[10]' then 1.15 else 1 end when 2 then 34*1.5 when 5 then 34 when 6 then 34*1.1 when 21 then 34*1.8 when 1 then 55 else 25 end end;
 if raw is null then return s;end if;
 old_hits:=(s->>'hits')::int;oldhp:=(s->>'mobHp')::int;s:=reborn_internal.trial_hit(k,q,s,raw,ms,case when i<0 then 'direct' else 'skill' end);
 if (s->>'hits')::int>old_hits and (s->>'mobHp')::int>0 then
  if (k='mage' and i=15) or (k in('archer','warrior') and i=17) or (k='warrior' and i=6) then s:=s||jsonb_build_object('dotRaw',34*case when k='warrior' and i=6 then .12 else .18 end,'dotLeft',3,'dotNext',ms+1000);end if;
  if (k='mage' and i=19) or (k='archer' and i=21) or (k='warrior' and i=21) then s:=s||jsonb_build_object('rootUntil',ms+case when k='warrior' then 2000 else 3000 end);end if;
  if k='warrior' and i=5 then stun_ms:=1000;end if;
  if k='warrior' and l @> '[19]' and coalesce((s->>'procNext')::int,0)<=ms and random()<.12 then stun_ms:=1000;s:=s||jsonb_build_object('procNext',ms+8000);end if;
  if stun_ms>0 then s:=s||jsonb_build_object('stunUntil',greatest(ms+stun_ms,coalesce((s->>'stunUntil')::int,0)));end if;
  echo_skill:=case when k='mage' then 21 when k in('warrior','archer') then 23 else -1 end;
  if l @> to_jsonb(array[echo_skill]) and random()<.15 then s:=reborn_internal.trial_hit(k,q,s,34*.35,ms,'echo');end if;
 end if;
 return s;
end $function$;

CREATE OR REPLACE FUNCTION reborn_internal.farm_trial_step(p_class text, p_stats jsonb, p_state jsonb, p_start integer, p_steps integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare s jsonb:=p_state;q jsonb:=p_stats;k text:=p_class;l jsonb:=coalesce(s->'learned','[]');auto jsonb:=coalesce(s->'autoSkills','[]');book jsonb:=reborn_internal.farm_trial_skillbook(k);def jsonb;res jsonb;p jsonb;spec jsonb;
 maxhp float8:=(q->>'hp')::float8;maxmp float8:=(q->>'mp')::float8;hp float8;mp float8;speed float8;ev float8;shield float8;damage int;pd float8:=(q->>'pdef')::float8;ms int:=p_start;tick int;i int;j int;chosen int;cost int;pet_i int;pet_type int;pet_count int;raw float8;buff boolean;immediate boolean;cd jsonb;pet_next int;old_hp float8;
begin
 s:=jsonb_build_object('learned',l,'autoSkills',auto,'cd','{}'::jsonb,'buffs','{}'::jsonb,'pets','[]'::jsonb,'skillCounts','{}'::jsonb,'lastSkill',null,'shield',0,'dotLeft',0,'dotNext',0,'stunUntil',0,'rootUntil',0,'curseUntil',0,'weakUntil',0,'procNext',0,'castingSkill',-1)||s;
 for tick in 1..greatest(0,least(100,p_steps)) loop
  hp:=(s->>'hp')::float8;mp:=(s->>'mp')::float8;if hp<=0 then exit;end if;ms:=ms+50;
  if (s->>'potions')::int>0 and ms>=(s->>'potionNext')::int and (hp/maxhp*100<(s->>'potionHp')::float8 or mp/maxmp*100<(s->>'potionMp')::float8) and (hp<maxhp or mp<maxmp) and (s->>'autoPotion')::boolean then
   hp:=least(maxhp,hp+(s->>'potionHeal')::float8);mp:=least(maxmp,mp+(s->>'potionMana')::float8);
   s:=s||jsonb_build_object('potions',(s->>'potions')::int-1,'potionsUsed',(s->>'potionsUsed')::int+1,'potionNext',ms+1000,'lastEvent','potion');
  end if;
  res:=jsonb_build_object('hp',least(maxhp,hp+greatest(0,coalesce((q->>'hpRegen')::float8,(q->>'vit')::float8*.2))*.05),'mp',least(maxmp,mp+greatest(0,coalesce((q->>'mpRegen')::float8,(q->>'wis')::float8*.5))*.05*(case when coalesce((s->>'mpBuff')::boolean,false) or (k='mage' and reborn_internal.trial_until(s,'buffs',13)>ms) or (k='archer' and reborn_internal.trial_until(s,'buffs',15)>ms) or (k='necromancer' and l @> '[14]') then 1.25 else 1 end)));
  s:=s||res;
  if (s->>'mobHp')::int=0 and ms>=(s->>'respawnAt')::int then s:=s||'{"mobNext":0,"dotLeft":0,"curseUntil":0,"weakUntil":0,"rootUntil":0,"stunUntil":0,"lastEvent":"respawn"}'::jsonb||jsonb_build_object('mobHp',coalesce((s->>'mobMaxHp')::int,100),'castNext',ms,'hitNext',0);end if;
  if (s->>'mobHp')::int>0 then
   if (s->>'hitNext')::int=0 and ms>=(s->>'castNext')::int and not coalesce((s->>'approaching')::boolean,false) then
    chosen:=-1;cost:=0;
    for i in select value::int from jsonb_array_elements_text(book->'order') loop
     def:=book->'skills'->i;
     if not l @> to_jsonb(array[i]) or not auto @> to_jsonb(array[i]) or (def->>'passive')::boolean or (def->>'replacement' is not null and l @> to_jsonb(array[(def->>'replacement')::int])) or reborn_internal.trial_until(s,'cd',i)>ms then continue;end if;
     cost:=ceil((def->>'mp')::numeric*case when (k='mage' and l @> '[14]') or (k in('archer','warrior') and l @> '[16]') then .9 else 1 end)::int;
     if (s->>'mp')::float8<cost or (k='mage' and (s->>'mp')::float8<(def->>'mp')::int) or not reborn_internal.trial_skill_ready(k,i,s,q,ms) then continue;end if;
     chosen:=i;exit;
    end loop;
    if chosen>=0 then
     def:=book->'skills'->chosen;
     cd:=s->'cd'||jsonb_build_object(chosen::text,ms+(def->>'cooldown')::int);
     s:=s||jsonb_build_object('mp',(s->>'mp')::float8-cost,'cd',cd);
    end if;
    speed:=greatest(1,coalesce((q->>case when k in ('mage','necromancer') then 'magicSpeed' else 'attackSpeed' end)::float8,(q->>'speed')::float8)/100*(case when (k='mage' and reborn_internal.trial_until(s,'buffs',3)>ms) or (k='archer' and reborn_internal.trial_until(s,'buffs',5)>ms) then 1.1 else 1 end)*(case when (k='mage' and reborn_internal.trial_until(s,'buffs',11)>ms) or (k in('warrior','archer') and reborn_internal.trial_until(s,'buffs',13)>ms) then 1.15 else 1 end));
    immediate:=(k='mage' and chosen in(3,4,5,6,10,11,12,13,18,22)) or (k='archer' and chosen in(5,6,7,8,12,13,14,15,20,24)) or (k='warrior' and chosen in(7,8,12,13,14,20,24));
    if immediate then s:=reborn_internal.trial_apply_skill(k,chosen,q,s,ms)||jsonb_build_object('castNext',ms+case when k='mage' then 1200 else 850 end);
    else
     s:=s||jsonb_build_object('castingSkill',chosen,'hitNext',ms+ceil((case when chosen<0 then 420 when k='warrior' and chosen=5 then 350 else 800 end)/speed/50)::int*50,'castNext',ms+greatest(50,(floor((case when chosen<0 then 850 else 1050 end)/speed/50)*50+50)::int));
    end if;
   end if;
   if (s->>'hitNext')::int>0 and ms>=(s->>'hitNext')::int then
    s:=reborn_internal.trial_apply_skill(k,(s->>'castingSkill')::int,q,s,ms)||jsonb_build_object('hitNext',0);
   end if;
   if (s->>'mobHp')::int>0 and (s->>'dotLeft')::int>0 and ms>=(s->>'dotNext')::int then
    s:=reborn_internal.trial_hit(k,q,s,(s->>'dotRaw')::float8,ms,'dot')||jsonb_build_object('dotLeft',(s->>'dotLeft')::int-1,'dotNext',ms+1000);
   end if;
  end if;
  if k='necromancer' then
   pet_count:=jsonb_array_length(s->'pets');
   for j in 0..pet_count-1 loop
    p:=s->'pets'->j;if (p->>'hp')::float8<=0 then continue;end if;pet_type:=(p->>'type')::int;spec:=reborn_internal.trial_pet_spec(pet_type);
    if (s->>'mobHp')::int>0 and ms>=(p->>'next')::int and not coalesce((s->>'approaching')::boolean,false) then
     raw:=reborn_internal.trial_pet_raw(s,pet_type,ms);
     s:=reborn_internal.trial_hit(k,q,s,raw,ms,'pet');
     pet_next:=ms+ceil((spec->>'period')::float8/(case when l @> '[11]' then 1.15 else 1 end)/(case when reborn_internal.trial_until(s,'buffs',22)>ms then 1.15 else 1 end))::int;
     s:=jsonb_set(s,array['pets',j::text,'next'],to_jsonb(pet_next));
    elsif (s->>'mobHp')::int=0 then
     s:=jsonb_set(s,array['pets',j::text,'hp'],to_jsonb(least((p->>'maxHp')::float8,(p->>'hp')::float8+(p->>'maxHp')::float8*.05*.05)));
    end if;
   end loop;
  end if;
  if (s->>'mobHp')::int>0 and (s->>'mobNext')::int>0 and ms>=(s->>'mobNext')::int then
   if (s->>'stunUntil')::int>ms then s:=s||jsonb_build_object('mobNext',(s->>'stunUntil')::int+450);
   else
    pet_i:=null;
    if k='necromancer' then select (ord-1)::int into pet_i from jsonb_array_elements(s->'pets') with ordinality as x(p,ord) where (x.p->>'hp')::float8>0 order by ((x.p->>'type')::int=15) desc,x.ord limit 1;end if;
    raw:=coalesce((s->>'mobAttack')::int,5)*(case when k='necromancer' and (s->>'weakUntil')::int>ms then .9 else 1 end);
    if pet_i is not null then
     p:=s->'pets'->pet_i;spec:=reborn_internal.trial_pet_spec((p->>'type')::int);damage:=reborn_internal.incoming_damage_v1(raw,pd*(spec->>'def')::float8,false,false);
     old_hp:=greatest(0,(p->>'hp')::float8-damage);s:=jsonb_set(s,array['pets',pet_i::text,'hp'],to_jsonb(old_hp));
    else
     ev:=(q->>'evasion')::float8+case when k='archer' and (reborn_internal.trial_until(s,'buffs',7)>ms or reborn_internal.trial_until(s,'buffs',24)>ms) then 10 else 0 end;
     damage:=reborn_internal.incoming_damage_v1(raw,pd+coalesce((q->>'defense')::float8,0),k='mage' and greatest(reborn_internal.trial_until(s,'buffs',5),reborn_internal.trial_until(s,'buffs',22))>ms,random()*100<ev);
     damage:=greatest(0,round(damage-coalesce((q->>'damageReduction')::float8,0))::int);
     if damage>0 and random()*100<greatest(0,least(100,coalesce((q->>'block')::float8,0))) then damage:=ceil(damage*.5)::int;end if;
     shield:=coalesce((s->>'shield')::float8,0);
     if damage>0 and ((k='mage' and reborn_internal.trial_until(s,'buffs',22)>ms) or (k='archer' and reborn_internal.trial_until(s,'buffs',24)>ms)) and shield>0 then
      old_hp:=least(shield,damage);damage:=floor(damage-old_hp+.5)::int;shield:=shield-old_hp;s:=s||jsonb_build_object('shield',shield);
      if shield<=0 then s:=s||jsonb_build_object('buffs',s->'buffs'||jsonb_build_object(case when k='mage' then '22' else '24' end,0));end if;
     end if;
     s:=s||jsonb_build_object('hp',greatest(0,(s->>'hp')::float8-damage));
    end if;
    s:=s||jsonb_build_object('received',(s->>'received')::int+damage,'mobNext',ms+1800,'lastEvent',case when (s->>'hp')::float8<=0 then 'death' else 'incoming' end);
   end if;
  end if;
  if k='necromancer' then s:=s||jsonb_build_object('pets',coalesce((select jsonb_agg(pet) from jsonb_array_elements(s->'pets') pet where (pet->>'hp')::float8>0),'[]'::jsonb));end if;
 end loop;
 return s||jsonb_build_object('elapsed',ms);
end $function$;

CREATE OR REPLACE FUNCTION reborn_internal.farm_trial_api(p_token text, p_character_id uuid, p_device_id uuid, p_action text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare aid uuid;k text;lvl int;r reborn_internal.farm_trials%rowtype;m reborn_internal.combat_loadout_mirrors%rowtype;stats jsonb;s jsonb;potions int:=0;charges int:=0;potion_hp float8:=60;potion_mp float8:=30;auto_potion boolean:=true;efficiency float8:=0;amount jsonb;source text:='base';t timestamptz:=clock_timestamp();mp_buff boolean:=false;wolf reborn_internal.forest_mob_catalog%rowtype;
begin
 select account_id into aid from public.reborn_sessions where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and expires_at>now();
 if aid is null then return jsonb_build_object('error','session_expired');end if;
 select c.class_id,coalesce(p.level,c.level) into k,lvl from public.reborn_characters c left join public.reborn_character_progress p on p.character_id=c.id where c.id=p_character_id and c.account_id=aid;
 if not found then return jsonb_build_object('error','character_not_found');end if;
 if p_device_id is null or p_action not in ('start','status','stop') then return jsonb_build_object('error','invalid_request');end if;
 perform pg_advisory_xact_lock(hashtextextended(p_character_id::text||':farm-trial',0));
 select * into r from reborn_internal.farm_trials where character_id=p_character_id for update;
 if p_action='stop' and r.status='running' then update reborn_internal.farm_trials set status='stopped',revision=revision+1 where character_id=p_character_id returning * into r;end if;
 if p_action='start' and r.status='running' then return jsonb_build_object('ok',true,'trial',to_jsonb(r),'testOnly',true);end if;
 if p_action='start' then
  select * into wolf from reborn_internal.forest_mob_catalog where kind='wolf' and enabled and spawn_count>0;
  if not found then return jsonb_build_object('error','wolf_unavailable');end if;
  -- Use a copy of the latest matching mirror; never spend real inventory.
  select * into m from reborn_internal.combat_loadout_mirrors where character_id=p_character_id and device_id=p_device_id and matches and snapshot->'level'=to_jsonb(lvl);
  stats:=reborn_internal.combat_stats_v1(k,lvl,'[0,0,0,0,0,0]','[]','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0}');
  if m.character_id is not null then
   stats:=m.calculated;source:='mirror';
   select coalesce(sum(case when jsonb_typeof(x->'quantity')='number' then least(1000000,greatest(0,trunc((x->>'quantity')::numeric))) else 0 end),0)::int into potions from jsonb_array_elements(m.snapshot->'inventory') x where x->>'id'='recovery';
   select coalesce(sum(case when jsonb_typeof(x->'quantity')='number' then least(1000000,greatest(0,trunc((x->>'quantity')::numeric))) else 0 end),0)::int into charges from jsonb_array_elements(m.snapshot->'inventory') x where x->>'id'='soul-charge';
   if jsonb_typeof(m.snapshot#>'{potion,hp}')='number' then potion_hp:=greatest(0,least(100,(m.snapshot#>>'{potion,hp}')::numeric));end if;
   if jsonb_typeof(m.snapshot#>'{potion,mp}')='number' then potion_mp:=greatest(0,least(100,(m.snapshot#>>'{potion,mp}')::numeric));end if;
   if jsonb_typeof(m.snapshot#>'{potion,auto}')='boolean' then auto_potion:=(m.snapshot#>>'{potion,auto}')::boolean;end if;
   if jsonb_typeof(m.snapshot#>'{potion,efficiency}')='number' then efficiency:=greatest(0,least(1000,(m.snapshot#>>'{potion,efficiency}')::numeric));end if;
   mp_buff:=k='necromancer' and m.snapshot->'learned' @> '[14]'::jsonb;
  end if;
  amount:=reborn_internal.potion_amount_v1(lvl,efficiency);
  s:=jsonb_build_object('source',source,'hp',stats->'hp','mp',stats->'mp','mobHp',wolf.max_hp,'mobMaxHp',wolf.max_hp,'mobAttack',wolf.attack,'mobRespawnMs',wolf.respawn_seconds*1000,'mobPdef',wolf.pdef,'mobMdef',wolf.mdef,'mobEvasion',wolf.evasion,'potions',potions,'charges',charges,'potionHp',potion_hp,'potionMp',potion_mp,'autoPotion',auto_potion,'potionHeal',amount->'hp','potionMana',amount->'mp','mpBuff',mp_buff,'potionNext',0,'castNext',0,'hitNext',0,'mobNext',0,'respawnAt',0,'kills',0,'hits',0,'misses',0,'received',0,'potionsUsed',0,'chargesUsed',0,'lastEvent','start','elapsed',0);
  s:=s||jsonb_build_object('learned',case when m.character_id is not null then coalesce(m.snapshot->'learned','[]'::jsonb) else '[]'::jsonb end,'autoSkills',case when m.character_id is not null then coalesce(m.snapshot->'autoSkills','[]'::jsonb) else '[]'::jsonb end,'cd','{}'::jsonb,'buffs','{}'::jsonb,'pets','[]'::jsonb,'skillCounts','{}'::jsonb);
  insert into reborn_internal.farm_trials(character_id,device_id,class_id,level,stats,state,status,started_at,ends_at,last_tick_at,elapsed_ms)
  values(p_character_id,p_device_id,k,lvl,stats,s,'running',t,t+interval '5 minutes',t,0)
  on conflict(character_id) do update set device_id=excluded.device_id,class_id=excluded.class_id,level=excluded.level,stats=excluded.stats,state=excluded.state,status='running',started_at=t,ends_at=excluded.ends_at,last_tick_at=t,elapsed_ms=0,revision=reborn_internal.farm_trials.revision+1
  returning * into r;
 end if;
 return jsonb_build_object('ok',true,'testOnly',true,'trial',case when r.character_id is null then null else to_jsonb(r) end);
end $function$;

CREATE OR REPLACE FUNCTION reborn_internal.farm_trial_world_api(p_token text, p_character_id uuid, p_device_id uuid, p_action text, p_kind text, p_radius integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare aid uuid;k text;lvl int;r reborn_internal.farm_trials%rowtype;m reborn_internal.combat_loadout_mirrors%rowtype;stats jsonb;s jsonb;potions int:=0;charges int:=0;potion_hp float8:=60;potion_mp float8:=30;auto_potion boolean:=true;efficiency float8:=0;amount jsonb;source text:='base';t timestamptz:=clock_timestamp();mp_buff boolean:=false;wolf reborn_internal.forest_mob_catalog%rowtype; population jsonb; px float8; py float8;runtime reborn_internal.character_combat_runtime%rowtype;absolute_ms bigint;timers jsonb;
begin
 select account_id into aid from public.reborn_sessions where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and expires_at>now();
 if aid is null then return jsonb_build_object('error','session_expired');end if;
 select c.class_id,coalesce(p.level,c.level) into k,lvl from public.reborn_characters c left join public.reborn_character_progress p on p.character_id=c.id where c.id=p_character_id and c.account_id=aid;
 if not found then return jsonb_build_object('error','character_not_found');end if;
 if p_device_id is null or p_action not in ('start','status','stop') then return jsonb_build_object('error','invalid_request');end if;
 perform pg_advisory_xact_lock(hashtextextended(p_character_id::text||':farm-trial',0));
 select * into r from reborn_internal.farm_trials where character_id=p_character_id for update;
 if p_action='stop' and r.status='running' then update reborn_internal.farm_trials set status='stopped',revision=revision+1 where character_id=p_character_id returning * into r;end if;
 if p_action='start' and r.status='running' then return jsonb_build_object('ok',true,'trial',to_jsonb(r),'testOnly',true);end if;
 if p_action='start' then
  if p_kind is null or p_radius is null or p_radius not in (0,20,30,40) then return jsonb_build_object('error','invalid_spot_or_radius');end if;
  select * into wolf from reborn_internal.forest_mob_catalog where kind=p_kind and enabled and spawn_count>0;
  if not found then return jsonb_build_object('error','spot_unavailable');end if;
  select jsonb_object_agg(w.mob_id,jsonb_build_object('x',w.home_x,'y',w.home_y,'homeX',w.home_x,'homeY',w.home_y,'hp',w.max_hp,'maxHp',w.max_hp,'respawnAt',0)) into population from reborn_internal.shared_wolves w where w.active and w.kind=p_kind;
  if population is null then return jsonb_build_object('error','spot_empty');end if;
  px:=wolf.center_x;py:=wolf.center_y;
  if not reborn_internal.forest_nav_clear(px,py,12) then
   select w.home_x,w.home_y into px,py from reborn_internal.shared_wolves w where w.active and w.kind=p_kind and reborn_internal.forest_nav_clear(w.home_x,w.home_y,12) order by (w.home_x-wolf.center_x)^2+(w.home_y-wolf.center_y)^2 limit 1;
   if px is null then return jsonb_build_object('error','spot_blocked');end if;
  end if;
  -- Use a copy of the latest matching mirror; never spend real inventory.
  select * into m from reborn_internal.combat_loadout_mirrors where character_id=p_character_id and device_id=p_device_id and matches and snapshot->'level'=to_jsonb(lvl);
  stats:=reborn_internal.combat_stats_v1(k,lvl,'[0,0,0,0,0,0]','[]','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0}');
  if m.character_id is not null then
   stats:=m.calculated;source:='mirror';
   select coalesce(sum(case when jsonb_typeof(x->'quantity')='number' then least(1000000,greatest(0,trunc((x->>'quantity')::numeric))) else 0 end),0)::int into potions from jsonb_array_elements(m.snapshot->'inventory') x where x->>'id'='recovery';
   select coalesce(sum(case when jsonb_typeof(x->'quantity')='number' then least(1000000,greatest(0,trunc((x->>'quantity')::numeric))) else 0 end),0)::int into charges from jsonb_array_elements(m.snapshot->'inventory') x where x->>'id'='soul-charge';
   if jsonb_typeof(m.snapshot#>'{potion,hp}')='number' then potion_hp:=greatest(0,least(100,(m.snapshot#>>'{potion,hp}')::numeric));end if;
   if jsonb_typeof(m.snapshot#>'{potion,mp}')='number' then potion_mp:=greatest(0,least(100,(m.snapshot#>>'{potion,mp}')::numeric));end if;
   if jsonb_typeof(m.snapshot#>'{potion,auto}')='boolean' then auto_potion:=(m.snapshot#>>'{potion,auto}')::boolean;end if;
   if jsonb_typeof(m.snapshot#>'{potion,efficiency}')='number' then efficiency:=greatest(0,least(1000,(m.snapshot#>>'{potion,efficiency}')::numeric));end if;
   mp_buff:=k='necromancer' and m.snapshot->'learned' @> '[14]'::jsonb;
  end if;
  amount:=reborn_internal.potion_amount_v1(lvl,efficiency);
  s:=jsonb_build_object('source',source,'hp',stats->'hp','mp',stats->'mp','mobHp',wolf.max_hp,'mobMaxHp',wolf.max_hp,'mobAttack',wolf.attack,'mobRespawnMs',wolf.respawn_seconds*1000,'mobPdef',wolf.pdef,'mobMdef',wolf.mdef,'mobEvasion',wolf.evasion,'potions',potions,'charges',charges,'potionHp',potion_hp,'potionMp',potion_mp,'autoPotion',auto_potion,'potionHeal',amount->'hp','potionMana',amount->'mp','mpBuff',mp_buff,'potionNext',0,'castNext',0,'hitNext',0,'mobNext',0,'respawnAt',0,'kills',0,'hits',0,'misses',0,'received',0,'potionsUsed',0,'chargesUsed',0,'lastEvent','start','elapsed',0);
  s:=s||jsonb_build_object('learned',case when m.character_id is not null then coalesce(m.snapshot->'learned','[]'::jsonb) else '[]'::jsonb end,'autoSkills',case when m.character_id is not null then coalesce(m.snapshot->'autoSkills','[]'::jsonb) else '[]'::jsonb end,'cd','{}'::jsonb,'buffs','{}'::jsonb,'pets','[]'::jsonb,'skillCounts','{}'::jsonb);
  -- Copy a recent matching runtime, never modify its real counters or resources.
  select * into runtime from reborn_internal.character_combat_runtime where character_id=p_character_id and device_id=p_device_id and level=lvl and class_id=k and owner_mode='client' and updated_at>t-interval '5 seconds' and state->>'statsMatch'='true' and state->>'dead'='false';
  if m.character_id is not null and runtime.character_id is not null and (runtime.state->>'hp')::numeric>0 and runtime.state->'maxHp'=stats->'hp' and runtime.state->'maxMp'=stats->'mp' then
   absolute_ms:=floor(extract(epoch from t)*1000);
   select coalesce(jsonb_object_agg(e.key,greatest(0,(e.value#>>'{}')::bigint-absolute_ms)),'{}'::jsonb) into timers from jsonb_each(runtime.state->'buffUntil') e;
   s:=s||jsonb_build_object('runtimeSource','recent_client_checkpoint','hp',runtime.state->'hp','mp',runtime.state->'mp','potions',least(1000000,(runtime.state->>'potions')::int),'charges',least(1000000,(runtime.state->>'charges')::int),'shield',runtime.state->'shield','buffs',timers,'potionNext',greatest(0,(runtime.state->>'potionUntil')::bigint-absolute_ms),'autoPotion',runtime.state->'autoPotion','potionHp',runtime.state->'potionHp','potionMp',runtime.state->'potionMp');
   select coalesce(jsonb_object_agg(e.key,greatest(0,(e.value#>>'{}')::bigint-absolute_ms)),'{}'::jsonb) into timers from jsonb_each(runtime.state->'cdUntil') e;
   s:=s||jsonb_build_object('cd',timers);
  end if;
  s:=s||jsonb_build_object('mobKind',p_kind,'world',jsonb_build_object('kind',p_kind,'name',wolf.name,'x',px,'y',py,'originX',px,'originY',py,'radius',p_radius*10,'ranged',wolf.ranged,'magic',wolf.magic,'target',null,'phase','waiting','population',population,'alive',wolf.spawn_count));
  insert into reborn_internal.farm_trials(character_id,device_id,class_id,level,stats,state,status,started_at,ends_at,last_tick_at,elapsed_ms)
  values(p_character_id,p_device_id,k,lvl,stats,s,'running',t,t+interval '5 minutes',t,0)
  on conflict(character_id) do update set device_id=excluded.device_id,class_id=excluded.class_id,level=excluded.level,stats=excluded.stats,state=excluded.state,status='running',started_at=t,ends_at=excluded.ends_at,last_tick_at=t,elapsed_ms=0,revision=reborn_internal.farm_trials.revision+1
  returning * into r;
 end if;
 return jsonb_build_object('ok',true,'testOnly',true,'trial',case when r.character_id is null then null else to_jsonb(r) end);
end $function$;
