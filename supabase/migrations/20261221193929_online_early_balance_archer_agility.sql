-- Archer agility damage scaling and modern combat-stat fallback for online trial APIs.
CREATE OR REPLACE FUNCTION reborn_internal.combat_stats_v1(k text, lvl integer, spent jsonb, learned jsonb, bonuses jsonb)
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
 if total>lvl-1 then v:=b;total:=0;end if;
 str:=v[1];dex:=v[2];intel:=v[3];wis:=v[4];agi:=v[5];vit:=v[6];
 ph:=round((10+bonus[1])*(case when k in ('archer','warrior') then case when learned @> '[22]' then 1.22 when learned @> '[9]' then 1.1 else 1 end else 1 end));
 mg:=round((10+bonus[2])*(case when k='mage' then case when learned @> '[20]' then 1.22 when learned @> '[7]' then 1.1 else 1 end else 1 end));
 hp:=round((50+vit*10+lvl*5+bonus[3])*(case when (k='warrior' and learned @> '[4]') or (k='necromancer' and learned @> '[3]') then 1.1 else 1 end));
 mp:=round((100+wis*10+lvl*3+bonus[4])*(case when (k='mage' and learned @> '[2]') or (k='archer' and learned @> '[4]') then 1.15 else 1 end));
 pd:=bonus[5];md:=bonus[6];
 df:=case k when 'warrior' then 7 when 'archer' then 5 else 3 end+vit*.2+case when jsonb_typeof(bonuses->'defense')='number' then greatest(0,(bonuses->>'defense')::numeric) else 0 end;
 dr:=case when jsonb_typeof(bonuses->'damageReduction')='number' then greatest(0,(bonuses->>'damageReduction')::numeric) else 0 end;
 ac:=10+agi*.5+case when jsonb_typeof(bonuses->'accuracy')='number' then greatest(0,(bonuses->>'accuracy')::numeric) else 0 end;
 return jsonb_build_object('hp',hp,'mp',mp,'physical',ph,'magic',mg,'pdef',pd,'mdef',md,'crit',5+dex*.3,'defense',df,'damageReduction',dr,'skillResistance',case when jsonb_typeof(bonuses->'skillResistance')='number' then greatest(0,(bonuses->>'skillResistance')::numeric) else 0 end,'accuracy',ac,'evasion',case when jsonb_typeof(bonuses->'evasion')='number' then greatest(0,(bonuses->>'evasion')::numeric) else 0 end,'block',case when jsonb_typeof(bonuses->'block')='number' then greatest(0,(bonuses->>'block')::numeric) else 0 end,'skillDamage',wis*.5+case when jsonb_typeof(bonuses->'skillDamage')='number' then greatest(0,(bonuses->>'skillDamage')::numeric) else 0 end,'weaponDamage',case when jsonb_typeof(bonuses->'weaponDamage')='number' then greatest(0,(bonuses->>'weaponDamage')::numeric) else 0 end,'physicalDamage',case when k='archer' then agi*.35 else 0 end+case when jsonb_typeof(bonuses->'physicalDamage')='number' then greatest(0,(bonuses->>'physicalDamage')::numeric) else 0 end,'magicDamage',intel+case when jsonb_typeof(bonuses->'magicDamage')='number' then greatest(0,(bonuses->>'magicDamage')::numeric) else 0 end,'allDamage',case when jsonb_typeof(bonuses->'allDamage')='number' then greatest(0,(bonuses->>'allDamage')::numeric) else 0 end,'physicalAccuracy',str*.5+case when jsonb_typeof(bonuses->'physicalAccuracy')='number' then greatest(0,(bonuses->>'physicalAccuracy')::numeric) else 0 end,'magicAccuracy',intel*.5+case when jsonb_typeof(bonuses->'magicAccuracy')='number' then greatest(0,(bonuses->>'magicAccuracy')::numeric) else 0 end,'speed',100+agi,'wis',wis,'vit',vit,'stunResist',vit*.5+case when (k='warrior' and learned @> '[15]') or (k='necromancer' and learned @> '[13]') then 10 else 0 end+case when jsonb_typeof(bonuses->'stunResist')='number' then greatest(0,(bonuses->>'stunResist')::numeric) else 0 end,'power',round((case when k in ('mage','necromancer') then mg else ph end)*3+hp*.3+mp*.1+df+pd+md),'meleeDamage',str,'hpRegen',vit*.2,'mpRegen',wis*.5,'free',lvl-1-total);
end $function$
;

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
 return jsonb_build_object('hp',hp,'mp',mp,'physical',ph,'magic',mg,'pdef',pd,'mdef',md,'crit',5+dex*.3,'defense',df,'damageReduction',dr,'skillResistance',case when jsonb_typeof(bonuses->'skillResistance')='number' then greatest(0,(bonuses->>'skillResistance')::numeric) else 0 end,'accuracy',ac,'evasion',case when jsonb_typeof(bonuses->'evasion')='number' then greatest(0,(bonuses->>'evasion')::numeric) else 0 end,'block',least(100,case when jsonb_typeof(bonuses->'block')='number' then greatest(0,(bonuses->>'block')::numeric) else 0 end),'skillDamage',wis*.5+case when jsonb_typeof(bonuses->'skillDamage')='number' then greatest(0,(bonuses->>'skillDamage')::numeric) else 0 end,'weaponDamage',case when jsonb_typeof(bonuses->'weaponDamage')='number' then greatest(0,(bonuses->>'weaponDamage')::numeric) else 0 end,'physicalDamage',case when k='archer' then agi*.35 else 0 end+case when jsonb_typeof(bonuses->'physicalDamage')='number' then greatest(0,(bonuses->>'physicalDamage')::numeric) else 0 end,'magicDamage',intel+case when jsonb_typeof(bonuses->'magicDamage')='number' then greatest(0,(bonuses->>'magicDamage')::numeric) else 0 end,'allDamage',case when jsonb_typeof(bonuses->'allDamage')='number' then greatest(0,(bonuses->>'allDamage')::numeric) else 0 end,'physicalAccuracy',str*.5+case when jsonb_typeof(bonuses->'physicalAccuracy')='number' then greatest(0,(bonuses->>'physicalAccuracy')::numeric) else 0 end,'magicAccuracy',intel*.5+case when jsonb_typeof(bonuses->'magicAccuracy')='number' then greatest(0,(bonuses->>'magicAccuracy')::numeric) else 0 end,'speed',100+agi,'wis',wis,'vit',vit,'stunResist',vit*.5+case when (k='warrior' and learned @> '[15]') or (k='necromancer' and learned @> '[13]') then 10 else 0 end+case when jsonb_typeof(bonuses->'stunResist')='number' then greatest(0,(bonuses->>'stunResist')::numeric) else 0 end,'power',round((case when k in ('mage','necromancer') then mg else ph end)*3+hp*.3+mp*.1+df+pd+md),'meleeDamage',str+case when jsonb_typeof(bonuses->'meleeDamage')='number' then greatest(0,(bonuses->>'meleeDamage')::numeric) else 0 end,'hpRegen',vit*.2+case when jsonb_typeof(bonuses->'hpRegen')='number' then greatest(0,(bonuses->>'hpRegen')::numeric) else 0 end,'mpRegen',wis*.5+case when jsonb_typeof(bonuses->'mpRegen')='number' then greatest(0,(bonuses->>'mpRegen')::numeric) else 0 end,'free',lvl-1+least(50,greatest(0,coalesce(elixirs,0)))-total)||case when bonuses ? 'attackSpeed' and bonuses ? 'magicSpeed' then jsonb_build_object('attackSpeed',greatest(1,100+agi+case when jsonb_typeof(bonuses->'attackSpeed')='number' then greatest(0,(bonuses->>'attackSpeed')::numeric) else 0 end),'magicSpeed',greatest(1,100+agi+case when jsonb_typeof(bonuses->'magicSpeed')='number' then greatest(0,(bonuses->>'magicSpeed')::numeric) else 0 end)) else '{}'::jsonb end;
end $function$
;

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
  stats:=reborn_internal.combat_stats_v2(k,lvl,'[0,0,0,0,0,0]','[]','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0,"attackSpeed":0,"magicSpeed":0}',0);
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
end $function$
;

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
  stats:=reborn_internal.combat_stats_v2(k,lvl,'[0,0,0,0,0,0]','[]','{"physical":0,"magic":0,"hp":0,"mp":0,"pdef":0,"mdef":0,"attackSpeed":0,"magicSpeed":0}',0);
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
  s:=s||jsonb_build_object('ascensionEnabled',lvl>=20 and exists(select 1 from reborn_internal.ascension_oaths o where o.character_id=p_character_id and o.stage=1 and o.reward_key=(case k when 'mage' then 'gravity_collapse' when 'warrior' then 'blade_dance' when 'archer' then 'phantom_volley' else 'phantom_scythe' end)),'ascensionNext',0,'ascensionPending','[]'::jsonb,'ascensionProcs',0,'ascensionHits',0,'mobKind',p_kind,'world',jsonb_build_object('kind',p_kind,'name',wolf.name,'x',px,'y',py,'originX',px,'originY',py,'radius',p_radius*10,'ranged',wolf.ranged,'magic',wolf.magic,'target',null,'phase','waiting','population',population,'alive',wolf.spawn_count));
  insert into reborn_internal.farm_trials(character_id,device_id,class_id,level,stats,state,status,started_at,ends_at,last_tick_at,elapsed_ms)
  values(p_character_id,p_device_id,k,lvl,stats,s,'running',t,t+interval '5 minutes',t,0)
  on conflict(character_id) do update set device_id=excluded.device_id,class_id=excluded.class_id,level=excluded.level,stats=excluded.stats,state=excluded.state,status='running',started_at=t,ends_at=excluded.ends_at,last_tick_at=t,elapsed_ms=0,revision=reborn_internal.farm_trials.revision+1
  returning * into r;
 end if;
 return jsonb_build_object('ok',true,'testOnly',true,'trial',case when r.character_id is null then null else to_jsonb(r) end);
end $function$
;
