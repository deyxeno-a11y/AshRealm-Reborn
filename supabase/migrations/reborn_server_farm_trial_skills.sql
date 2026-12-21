-- Catalog copied from the browser skill definitions, ordered as browser autoplay.
create or replace function reborn_internal.farm_trial_skillbook(k text)
returns jsonb language sql immutable set search_path='' as $$select ('{"mage":{"order":[12,4,22,5,6,3,10,11,13,16,18,15,19,9,0,1],"skills":[{"id":0,"name":"Пепельная стрела","cooldown":5000,"mp":8,"passive":false,"replacement":null},{"id":1,"name":"Огненный вихрь","cooldown":8000,"mp":15,"passive":false,"replacement":15},{"id":2,"name":"Источник эфира","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":3,"name":"Поступь эфира","cooldown":60000,"mp":12,"passive":false,"replacement":null},{"id":4,"name":"Жертвенный обряд","cooldown":20000,"mp":0,"passive":false,"replacement":null},{"id":5,"name":"Рунный барьер","cooldown":60000,"mp":15,"passive":false,"replacement":22},{"id":6,"name":"Печать пламени","cooldown":60000,"mp":20,"passive":false,"replacement":null},{"id":7,"name":"Ядро эфира","cooldown":0,"mp":0,"passive":true,"replacement":20},{"id":8,"name":"Повелитель пламени","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":9,"name":"Печать безмолвия","cooldown":30000,"mp":25,"passive":false,"replacement":17},{"id":10,"name":"Магическое превосходство","cooldown":60000,"mp":25,"passive":false,"replacement":null},{"id":11,"name":"Резонанс эфира","cooldown":60000,"mp":25,"passive":false,"replacement":null},{"id":12,"name":"Боевое лечение","cooldown":15000,"mp":12,"passive":false,"replacement":null},{"id":13,"name":"Поток маны","cooldown":60000,"mp":20,"passive":false,"replacement":null},{"id":14,"name":"Воля архимага","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":15,"name":"Пепельный шторм","cooldown":10000,"mp":26,"passive":false,"replacement":null},{"id":16,"name":"Поглощение магии","cooldown":30000,"mp":25,"passive":false,"replacement":null},{"id":17,"name":"Пепельное безмолвие","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":18,"name":"Перерождение пламени","cooldown":45000,"mp":30,"passive":false,"replacement":null},{"id":19,"name":"Обсидиановый кристалл","cooldown":18000,"mp":30,"passive":false,"replacement":null},{"id":20,"name":"Владычество пламени III","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":21,"name":"Пепельный резонанс","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":22,"name":"Покров феникса","cooldown":60000,"mp":35,"passive":false,"replacement":null}]},"archer":{"order":[14,6,24,7,8,5,12,13,15,18,20,17,21,11,2,0,1,3],"skills":[{"id":0,"name":"Веер стрел","cooldown":5000,"mp":8,"passive":false,"replacement":17},{"id":1,"name":"Дождь стрел","cooldown":12000,"mp":15,"passive":false,"replacement":null},{"id":2,"name":"Стрела ветра","cooldown":5000,"mp":8,"passive":false,"replacement":null},{"id":3,"name":"Шквал стрел","cooldown":35000,"mp":25,"passive":false,"replacement":null},{"id":4,"name":"Концентрация","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":5,"name":"Поступь ветра","cooldown":60000,"mp":12,"passive":false,"replacement":null},{"id":6,"name":"Второе дыхание","cooldown":20000,"mp":0,"passive":false,"replacement":null},{"id":7,"name":"Инстинкт выживания","cooldown":60000,"mp":15,"passive":false,"replacement":24},{"id":8,"name":"Метка охотника","cooldown":60000,"mp":20,"passive":false,"replacement":null},{"id":9,"name":"Мастерство лука","cooldown":0,"mp":0,"passive":true,"replacement":22},{"id":10,"name":"Владыка ветра","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":11,"name":"Подавляющая стрела","cooldown":30000,"mp":25,"passive":false,"replacement":19},{"id":12,"name":"Соколиный глаз","cooldown":60000,"mp":25,"passive":false,"replacement":null},{"id":13,"name":"Попутный ветер","cooldown":60000,"mp":25,"passive":false,"replacement":null},{"id":14,"name":"Дыхание жизни","cooldown":15000,"mp":12,"passive":false,"replacement":null},{"id":15,"name":"Ясность разума","cooldown":60000,"mp":20,"passive":false,"replacement":null},{"id":16,"name":"Мастер концентрации","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":17,"name":"Ураган стрел","cooldown":10000,"mp":26,"passive":false,"replacement":null},{"id":18,"name":"Рассеивающая стрела","cooldown":30000,"mp":25,"passive":false,"replacement":null},{"id":19,"name":"Безмолвный ветер","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":20,"name":"Скорость бури","cooldown":45000,"mp":30,"passive":false,"replacement":null},{"id":21,"name":"Сковывающая стрела","cooldown":18000,"mp":30,"passive":false,"replacement":null},{"id":22,"name":"Владычество ветра III","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":23,"name":"Эхо ветра","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":24,"name":"Покров урагана","cooldown":60000,"mp":35,"passive":false,"replacement":null}]},"warrior":{"order":[14,24,7,8,12,13,18,20,17,21,11,6,2,0,1,3],"skills":[{"id":0,"name":"Вихрь клинков","cooldown":8000,"mp":12,"passive":false,"replacement":17},{"id":1,"name":"Раскол земли","cooldown":10000,"mp":15,"passive":false,"replacement":null},{"id":2,"name":"Сокрушительный удар","cooldown":5000,"mp":6,"passive":false,"replacement":null},{"id":3,"name":"Аватар войны","cooldown":45000,"mp":25,"passive":false,"replacement":null},{"id":4,"name":"Закалка","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":5,"name":"Рывок","cooldown":12000,"mp":8,"passive":false,"replacement":null},{"id":6,"name":"Открытая рана","cooldown":12000,"mp":8,"passive":false,"replacement":null},{"id":7,"name":"Жажда крови","cooldown":60000,"mp":12,"passive":false,"replacement":24},{"id":8,"name":"Боевая ярость","cooldown":60000,"mp":16,"passive":false,"replacement":null},{"id":9,"name":"Мастерство меча","cooldown":0,"mp":0,"passive":true,"replacement":22},{"id":10,"name":"Сила титана","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":11,"name":"Ошеломляющий удар","cooldown":30000,"mp":20,"passive":false,"replacement":19},{"id":12,"name":"Кровавый азарт","cooldown":60000,"mp":20,"passive":false,"replacement":null},{"id":13,"name":"Берсерк","cooldown":60000,"mp":20,"passive":false,"replacement":null},{"id":14,"name":"Второе дыхание","cooldown":15000,"mp":10,"passive":false,"replacement":null},{"id":15,"name":"Обострённые рефлексы","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":16,"name":"Закалённый дух","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":17,"name":"Танец смерти","cooldown":10000,"mp":21,"passive":false,"replacement":null},{"id":18,"name":"Разрушитель защиты","cooldown":30000,"mp":20,"passive":false,"replacement":null},{"id":19,"name":"Сила колосса","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":20,"name":"Неудержимость","cooldown":45000,"mp":24,"passive":false,"replacement":null},{"id":21,"name":"Раскол брони","cooldown":18000,"mp":24,"passive":false,"replacement":null},{"id":22,"name":"Владычество стали III","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":23,"name":"Отголосок удара","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":24,"name":"Кровавая ярость","cooldown":60000,"mp":28,"passive":false,"replacement":null}]},"necromancer":{"order":[0,7,15,21,4,6,22,17,2,10,19,5,18,16,9,1],"skills":[{"id":0,"name":"Призыв скелетов","cooldown":10000,"mp":12,"passive":false,"replacement":null},{"id":1,"name":"Приказ: уничтожить","cooldown":7000,"mp":8,"passive":false,"replacement":null},{"id":2,"name":"Проклятие слабости","cooldown":12000,"mp":8,"passive":false,"replacement":17},{"id":3,"name":"Крепость духа","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":4,"name":"Переливание жизни","cooldown":15000,"mp":12,"passive":false,"replacement":null},{"id":5,"name":"Могильные оковы","cooldown":20000,"mp":10,"passive":false,"replacement":null},{"id":6,"name":"Воля хозяина","cooldown":60000,"mp":16,"passive":false,"replacement":null},{"id":7,"name":"Призыв скелетов-лучников","cooldown":10000,"mp":16,"passive":false,"replacement":null},{"id":8,"name":"Господство над нежитью","cooldown":0,"mp":0,"passive":true,"replacement":20},{"id":9,"name":"Приказ: резня","cooldown":10000,"mp":14,"passive":false,"replacement":16},{"id":10,"name":"Проклятие истощения","cooldown":18000,"mp":12,"passive":false,"replacement":null},{"id":11,"name":"Неутомимая нежить","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":12,"name":"Жатва душ","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":13,"name":"Единство душ","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":14,"name":"Тёмный источник","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":15,"name":"Призыв костяного голема","cooldown":10000,"mp":20,"passive":false,"replacement":null},{"id":16,"name":"Приказ: истребление","cooldown":12000,"mp":22,"passive":false,"replacement":null},{"id":17,"name":"Проклятие обречённости","cooldown":12000,"mp":12,"passive":false,"replacement":null},{"id":18,"name":"Вечная служба","cooldown":45000,"mp":18,"passive":false,"replacement":null},{"id":19,"name":"Ужас преисподней","cooldown":25000,"mp":18,"passive":false,"replacement":null},{"id":20,"name":"Владыка мёртвых III","cooldown":0,"mp":0,"passive":true,"replacement":null},{"id":21,"name":"Призыв призраков","cooldown":10000,"mp":20,"passive":false,"replacement":null},{"id":22,"name":"Легион смерти","cooldown":60000,"mp":24,"passive":false,"replacement":null}]}}'::jsonb)->k$$;
create or replace function reborn_internal.trial_until(s jsonb,key text,i integer)
returns int language sql immutable set search_path='' as $$select coalesce((s->key->>i::text)::int,0)$$;
create or replace function reborn_internal.trial_pet_spec(i integer)
returns jsonb language sql immutable set search_path='' as $$select case i when 0 then '{"hp":0.85,"def":0.85,"weight":10,"period":1250}'::jsonb when 7 then '{"hp":0.5,"def":0.5,"weight":12,"period":1500}'::jsonb when 15 then '{"hp":1.3,"def":1.1,"weight":20,"period":1700}'::jsonb when 21 then '{"hp":0.45,"def":0.4,"weight":8,"period":1400}'::jsonb end$$;
create or replace function reborn_internal.trial_pet_cap(i integer,l jsonb)
returns int language sql immutable set search_path='' as $$select case i when 0 then case when l @> '[7]' then 3 else 2 end when 15 then 1 else 2 end$$;
create or replace function reborn_internal.trial_skill_ready(k text,i int,s jsonb,q jsonb,ms int) returns boolean language plpgsql immutable set search_path='' as $$
declare l jsonb:=coalesce(s->'learned','[]');cd jsonb:=coalesce(s->'cd','{}');pets jsonb:=coalesce(s->'pets','[]');a jsonb;attacks int[];j int;
begin
 if k='mage' then
  if i=12 then return (s->>'hp')::float8<(q->>'hp')::float8*.85;end if;
  if i=4 then return (s->>'mp')::float8<(q->>'mp')::float8*.5 and (s->>'hp')::float8>(q->>'hp')::float8*.3;end if;
  if i in(3,5,6,10,11,13,22) then return reborn_internal.trial_until(s,'buffs',i)<=ms;end if;
  if i=16 then return false;end if; -- wolf has no positive effects
  if i=18 then attacks:=array[0,1,15,19];end if;
 elsif k in ('warrior','archer') then
  if i=14 then return (s->>'hp')::float8<(q->>'hp')::float8*.85;end if;
  if k='archer' and i=6 then return (s->>'mp')::float8<(q->>'mp')::float8*.5 and (s->>'hp')::float8>(q->>'hp')::float8*.3;end if;
  if (k='warrior' and i in(7,8,12,13,24)) or (k='archer' and i in(5,7,8,12,13,15,24)) then return reborn_internal.trial_until(s,'buffs',i)<=ms;end if;
  if i=18 or (k='archer' and i=11) then return false;end if;
  if k='warrior' and i=11 then return coalesce((s->>'stunUntil')::int,0)<=ms;end if;
  if i=20 then attacks:=case when k='warrior' then array[2,0,1,3,5,6,17,21] else array[2,0,1,3,17,21] end;end if;
 elsif k='necromancer' then
  if i in(0,7,15,21) then return (select count(*) from jsonb_array_elements(pets) p where (p->>'type')::int=i and (p->>'hp')::float8>0)<reborn_internal.trial_pet_cap(i,l);end if;
  if i=4 then return (s->>'hp')::float8<(q->>'hp')::float8*.85 or exists(select 1 from jsonb_array_elements(pets) p where (p->>'hp')::float8<(p->>'maxHp')::float8*.75);end if;
  if i in(6,22) then return reborn_internal.trial_until(s,'buffs',i)<=ms;end if;
  if i in(2,17) then return coalesce((s->>'curseUntil')::int,0)<=ms;end if;
  if i=10 then return coalesce((s->>'weakUntil')::int,0)<=ms;end if;
  if i in(5,19) then return greatest(coalesce((s->>'rootUntil')::int,0),coalesce((s->>'stunUntil')::int,0))<=ms;end if;
  if i in(1,9,16) then return jsonb_array_length(pets)>0;end if;
  if i=18 then attacks:=array[1,9,16];end if;
 end if;
 if attacks is not null then
  foreach j in array attacks loop
   a:=reborn_internal.farm_trial_skillbook(k)->'skills'->j;
   if l @> to_jsonb(array[j]) and (a->>'replacement' is null or not l @> to_jsonb(array[(a->>'replacement')::int])) and reborn_internal.trial_until(s,'cd',j)-ms>(case when k='necromancer' then 2000 else 3000 end) then return true;end if;
  end loop;return false;
 end if;
 return true;
end $$;
-- Single-target hit, including server-side random rolls and charge consumption.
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
 dmg:=reborn_internal.outgoing_damage_v1(k,'wolf',jsonb_build_object('raw',floor(raw+.5),'power',q->(case when magic then 'magic' else 'physical' end),'defense',0,'charged',charged,'buff',buff,'critical',crit,'pierce',false));
 actual:=least(hp,dmg);hp:=greatest(0,hp-dmg);
 s:=s||jsonb_build_object('mobHp',hp,'hits',(s->>'hits')::int+1,'charges',(s->>'charges')::int-case when charged then 1 else 0 end,'chargesUsed',(s->>'chargesUsed')::int+case when charged then 1 else 0 end,'lastEvent',case when crit then 'critical' else 'hit' end);
 if source='direct' and k='warrior' then hero_hp:=least(maxhp,hero_hp+least(maxhp*.05,actual*case when reborn_internal.trial_until(s,'buffs',24)>ms then .12 when reborn_internal.trial_until(s,'buffs',7)>ms then .05 else 0 end));s:=s||jsonb_build_object('hp',hero_hp);end if;
 if hp=0 then
  s:=s||jsonb_build_object('kills',(s->>'kills')::int+1,'respawnAt',ms+15000,'mobNext',0,'lastEvent','kill');
  if source='pet' and k='necromancer' and l @> '[12]' then
   s:=s||jsonb_build_object('hp',least(maxhp,hero_hp+maxhp*.03),'pets',coalesce((select jsonb_agg(p||jsonb_build_object('hp',least((p->>'maxHp')::float8,(p->>'hp')::float8+(p->>'maxHp')::float8*.05))) from jsonb_array_elements(s->'pets') p),'[]'::jsonb));
  end if;
 end if;
 return s;
end $$;
create or replace function reborn_internal.trial_pet_raw(s jsonb,i int,ms int)
returns float8 language plpgsql immutable set search_path='' as $$
declare l jsonb:=coalesce(s->'learned','[]');j int;weight float8:=0;def jsonb:=reborn_internal.trial_pet_spec(i);
begin
 foreach j in array array[0,7,15,21] loop if l @> to_jsonb(array[j]) then weight:=weight+(reborn_internal.trial_pet_spec(j)->>'weight')::float8*reborn_internal.trial_pet_cap(j,l);end if;end loop;
 return 34*.80*(def->>'weight')::float8/greatest(20,weight)*((def->>'period')::float8/1000)*(case when l @> '[20]' then 1.22 when l @> '[8]' then 1.1 else 1 end)*(case when reborn_internal.trial_until(s,'buffs',6)>ms then 1.1 else 1 end)*(case when reborn_internal.trial_until(s,'buffs',22)>ms then 1.2 else 1 end)*(case when coalesce((s->>'curseUntil')::int,0)>ms then coalesce((s->>'cursePower')::float8,1) else 1 end);
end $$;
revoke execute on function reborn_internal.farm_trial_skillbook(text), reborn_internal.trial_until(jsonb,text,integer),reborn_internal.trial_pet_spec(integer),reborn_internal.trial_pet_cap(integer,jsonb),reborn_internal.trial_skill_ready(text,integer,jsonb,jsonb,integer),reborn_internal.trial_hit(text,jsonb,jsonb,double precision,integer,text),reborn_internal.trial_pet_raw(jsonb,integer,integer) from public,anon,authenticated;
-- Effects for the stationary, single-wolf trial. Spatial skills that require
-- another target, distance, or enemy buffs cannot be exercised in this arena.
create or replace function reborn_internal.trial_apply_skill(k text,i int,q jsonb,s jsonb,ms int)
returns jsonb language plpgsql volatile set search_path='' as $$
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
    s:=reborn_internal.trial_hit(k,q,s,reborn_internal.trial_pet_raw(s,(p->>'type')::int,ms)*(case when i=16 then .60 else .45 end),ms,'pet');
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
 old_hits:=(s->>'hits')::int;oldhp:=(s->>'mobHp')::int;s:=reborn_internal.trial_hit(k,q,s,raw,ms,'direct');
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
end $$;
revoke execute on function reborn_internal.trial_apply_skill(text,integer,jsonb,jsonb,integer) from public,anon,authenticated;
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
    if k='necromancer' then select (ord-1)::int into pet_i from jsonb_array_elements(s->'pets') with ordinality as x(p,ord) where (p->>'hp')::float8>0 order by ((p->>'type')::int=15) desc,ord limit 1;end if;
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
create or replace function reborn_internal.farm_trial_api(p_token text,p_character_id uuid,p_device_id uuid,p_action text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare aid uuid;k text;lvl int;r reborn_internal.farm_trials%rowtype;m reborn_internal.combat_loadout_mirrors%rowtype;stats jsonb;s jsonb;potions int:=0;charges int:=0;potion_hp float8:=60;potion_mp float8:=30;auto_potion boolean:=true;efficiency float8:=0;amount jsonb;source text:='base';t timestamptz:=clock_timestamp();mp_buff boolean:=false;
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
  s:=jsonb_build_object('source',source,'hp',stats->'hp','mp',stats->'mp','mobHp',100,'potions',potions,'charges',charges,'potionHp',potion_hp,'potionMp',potion_mp,'autoPotion',auto_potion,'potionHeal',amount->'hp','potionMana',amount->'mp','mpBuff',mp_buff,'potionNext',0,'castNext',0,'hitNext',0,'mobNext',0,'respawnAt',0,'kills',0,'hits',0,'misses',0,'received',0,'potionsUsed',0,'chargesUsed',0,'lastEvent','start','elapsed',0);
  s:=s||jsonb_build_object('learned',case when m.character_id is not null then coalesce(m.snapshot->'learned','[]'::jsonb) else '[]'::jsonb end,'autoSkills',case when m.character_id is not null then coalesce(m.snapshot->'autoSkills','[]'::jsonb) else '[]'::jsonb end,'cd','{}'::jsonb,'buffs','{}'::jsonb,'pets','[]'::jsonb,'skillCounts','{}'::jsonb);
  insert into reborn_internal.farm_trials(character_id,device_id,class_id,level,stats,state,status,started_at,ends_at,last_tick_at,elapsed_ms)
  values(p_character_id,p_device_id,k,lvl,stats,s,'running',t,t+interval '5 minutes',t,0)
  on conflict(character_id) do update set device_id=excluded.device_id,class_id=excluded.class_id,level=excluded.level,stats=excluded.stats,state=excluded.state,status='running',started_at=t,ends_at=excluded.ends_at,last_tick_at=t,elapsed_ms=0,revision=reborn_internal.farm_trials.revision+1
  returning * into r;
 end if;
 return jsonb_build_object('ok',true,'testOnly',true,'trial',case when r.character_id is null then null else to_jsonb(r) end);
end $$;
