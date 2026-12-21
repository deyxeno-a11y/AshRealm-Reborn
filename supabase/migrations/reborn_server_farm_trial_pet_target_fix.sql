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
  if (s->>'mobHp')::int=0 and ms>=(s->>'respawnAt')::int then s:=s||'{"mobHp":100,"mobNext":0,"dotLeft":0,"curseUntil":0,"weakUntil":0,"rootUntil":0,"stunUntil":0,"lastEvent":"respawn"}'::jsonb||jsonb_build_object('castNext',ms,'hitNext',0);end if;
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
    raw:=5*(case when k='necromancer' and (s->>'weakUntil')::int>ms then .9 else 1 end);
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
