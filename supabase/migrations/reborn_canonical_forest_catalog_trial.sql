create or replace function reborn_internal.trial_hit(k text,q jsonb,s jsonb,raw float8,ms int,source text)
returns jsonb language plpgsql volatile set search_path='' as $$
declare hp int:=(s->>'mobHp')::int;hero_hp float8:=(s->>'hp')::float8;maxhp float8:=(q->>'hp')::float8;l jsonb:=coalesce(s->'learned','[]');magic boolean:=k in ('mage','necromancer');crit boolean;buff boolean;charged boolean;dmg int;actual int;
begin
 if hp<=0 then return s;end if;
 if coalesce((s->>'mobNext')::int,0)=0 then s:=s||jsonb_build_object('mobNext',ms+450);end if;
 if random()*100>least(100,(q->>'accuracy')::float8) then return s||jsonb_build_object('misses',(s->>'misses')::int+1,'lastEvent','miss');end if;
 crit:=random()*100<(q->>'crit')::float8+case when (k='mage' and reborn_internal.trial_until(s,'buffs',10)>ms) or (k in('warrior','archer') and reborn_internal.trial_until(s,'buffs',12)>ms) then 10 else 0 end;
 buff:=(k='mage' and reborn_internal.trial_until(s,'buffs',6)>ms) or (k in('warrior','archer') and reborn_internal.trial_until(s,'buffs',8)>ms);
 charged:=(s->>'charges')::int>0;
 dmg:=reborn_internal.outgoing_damage_v1(k,'wolf',jsonb_build_object('raw',floor(raw+.5),'power',q->(case when magic then 'magic' else 'physical' end),'defense',coalesce((s->>case when magic then 'mobMdef' else 'mobPdef' end)::float8,0),'charged',charged,'buff',buff,'critical',crit,'pierce',false));
 actual:=least(hp,dmg);hp:=greatest(0,hp-dmg);
 s:=s||jsonb_build_object('mobHp',hp,'hits',(s->>'hits')::int+1,'charges',(s->>'charges')::int-case when charged then 1 else 0 end,'chargesUsed',(s->>'chargesUsed')::int+case when charged then 1 else 0 end,'lastEvent',case when crit then 'critical' else 'hit' end);
 if source='direct' and k='warrior' then hero_hp:=least(maxhp,hero_hp+least(maxhp*.05,actual*case when reborn_internal.trial_until(s,'buffs',24)>ms then .12 when reborn_internal.trial_until(s,'buffs',7)>ms then .05 else 0 end));s:=s||jsonb_build_object('hp',hero_hp);end if;
 if hp=0 then
  s:=s||jsonb_build_object('kills',(s->>'kills')::int+1,'respawnAt',ms+coalesce((s->>'mobRespawnMs')::int,15000),'mobNext',0,'lastEvent','kill');
  if source='pet' and k='necromancer' and l @> '[12]' then
   s:=s||jsonb_build_object('hp',least(maxhp,hero_hp+maxhp*.03),'pets',coalesce((select jsonb_agg(p||jsonb_build_object('hp',least((p->>'maxHp')::float8,(p->>'hp')::float8+(p->>'maxHp')::float8*.05))) from jsonb_array_elements(s->'pets') p),'[]'::jsonb));
  end if;
 end if;
 return s;
end $$;
create or replace function reborn_internal.farm_trial_step(p_class text,p_stats jsonb,p_state jsonb,p_start int,p_steps int)
returns jsonb language plpgsql volatile set search_path='' as $$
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
  res:=reborn_internal.resource_step_v1(hp,mp,maxhp,maxmp,(q->>'vit')::float8,(q->>'wis')::float8,.05,coalesce((s->>'mpBuff')::boolean,false) or (k='mage' and reborn_internal.trial_until(s,'buffs',13)>ms) or (k='archer' and reborn_internal.trial_until(s,'buffs',15)>ms));
  s:=s||res;
  if (s->>'mobHp')::int=0 and ms>=(s->>'respawnAt')::int then s:=s||'{"mobNext":0,"dotLeft":0,"curseUntil":0,"weakUntil":0,"rootUntil":0,"stunUntil":0,"lastEvent":"respawn"}'::jsonb||jsonb_build_object('mobHp',coalesce((s->>'mobMaxHp')::int,100),'castNext',ms,'hitNext',0);end if;
  if (s->>'mobHp')::int>0 then
   if (s->>'hitNext')::int=0 and ms>=(s->>'castNext')::int then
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
    speed:=greatest(1,(q->>'speed')::float8/100*(case when (k='mage' and reborn_internal.trial_until(s,'buffs',3)>ms) or (k='archer' and reborn_internal.trial_until(s,'buffs',5)>ms) then 1.1 else 1 end)*(case when (k='mage' and reborn_internal.trial_until(s,'buffs',11)>ms) or (k in('warrior','archer') and reborn_internal.trial_until(s,'buffs',13)>ms) then 1.15 else 1 end));
    immediate:=(k='mage' and chosen in(3,4,5,6,10,11,12,13,18,22)) or (k='archer' and chosen in(5,6,7,8,12,13,14,15,20,24)) or (k='warrior' and chosen in(7,8,12,13,14,20,24));
    if immediate then s:=reborn_internal.trial_apply_skill(k,chosen,q,s,ms)||jsonb_build_object('castNext',ms+case when k='mage' then 1200 else 850 end);
    else
     s:=s||jsonb_build_object('castingSkill',chosen,'hitNext',ms+ceil((case when chosen<0 then 420 else 800 end)/speed/50)::int*50,'castNext',ms+greatest(250,(floor((case when chosen<0 then 850 else 1050 end)/speed/50)*50+100)::int));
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
    if (s->>'mobHp')::int>0 and ms>=(p->>'next')::int then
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
     damage:=reborn_internal.incoming_damage_v1(raw,pd,k='mage' and greatest(reborn_internal.trial_until(s,'buffs',5),reborn_internal.trial_until(s,'buffs',22))>ms,random()*100<ev);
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
end $$;
create or replace function reborn_internal.farm_trial_api(p_token text,p_character_id uuid,p_device_id uuid,p_action text)
returns jsonb language plpgsql security definer set search_path='' as $$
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
  s:=jsonb_build_object('source',source,'hp',stats->'hp','mp',stats->'mp','mobHp',wolf.max_hp,'mobMaxHp',wolf.max_hp,'mobAttack',wolf.attack,'mobRespawnMs',wolf.respawn_seconds*1000,'mobPdef',wolf.pdef,'mobMdef',wolf.mdef,'potions',potions,'charges',charges,'potionHp',potion_hp,'potionMp',potion_mp,'autoPotion',auto_potion,'potionHeal',amount->'hp','potionMana',amount->'mp','mpBuff',mp_buff,'potionNext',0,'castNext',0,'hitNext',0,'mobNext',0,'respawnAt',0,'kills',0,'hits',0,'misses',0,'received',0,'potionsUsed',0,'chargesUsed',0,'lastEvent','start','elapsed',0);
  s:=s||jsonb_build_object('learned',case when m.character_id is not null then coalesce(m.snapshot->'learned','[]'::jsonb) else '[]'::jsonb end,'autoSkills',case when m.character_id is not null then coalesce(m.snapshot->'autoSkills','[]'::jsonb) else '[]'::jsonb end,'cd','{}'::jsonb,'buffs','{}'::jsonb,'pets','[]'::jsonb,'skillCounts','{}'::jsonb);
  insert into reborn_internal.farm_trials(character_id,device_id,class_id,level,stats,state,status,started_at,ends_at,last_tick_at,elapsed_ms)
  values(p_character_id,p_device_id,k,lvl,stats,s,'running',t,t+interval '5 minutes',t,0)
  on conflict(character_id) do update set device_id=excluded.device_id,class_id=excluded.class_id,level=excluded.level,stats=excluded.stats,state=excluded.state,status='running',started_at=t,ends_at=excluded.ends_at,last_tick_at=t,elapsed_ms=0,revision=reborn_internal.farm_trials.revision+1
  returning * into r;
 end if;
 return jsonb_build_object('ok',true,'testOnly',true,'trial',case when r.character_id is null then null else to_jsonb(r) end);
end $$;
