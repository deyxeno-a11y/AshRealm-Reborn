-- Rebalance upcoming story XP only; completed claims and player progress remain untouched.
CREATE OR REPLACE FUNCTION public.reborn_progress_api(p_token text, p_character_id uuid, p_action text DEFAULT 'get'::text, p_claim_id text DEFAULT NULL::text, p_mob_level integer DEFAULT NULL::integer, p_role text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare aid uuid;lev int;exp int;gain int:=0;required int;diff int;factor numeric;begin
select account_id into aid from public.reborn_sessions where token_hash=encode(extensions.digest(coalesce(p_token,''),'sha256'),'hex') and expires_at>now();
if aid is null then return jsonb_build_object('error','session_expired');end if;
if not exists(select 1 from public.reborn_characters where id=p_character_id and account_id=aid) then return jsonb_build_object('error','character_not_found');end if;
insert into public.reborn_character_progress(character_id,level,xp) select id,greatest(1,least(80,level)),0 from public.reborn_characters where id=p_character_id on conflict do nothing;
select level,xp into lev,exp from public.reborn_character_progress where character_id=p_character_id for update;
if p_action='kill' then
if p_claim_id is null or length(p_claim_id)>100 or p_mob_level not between 1 and 80 or coalesce(p_role,'') not in ('','boss','cat') then return jsonb_build_object('error','invalid_claim');end if;
if exists(select 1 from public.reborn_progress_claims where character_id=p_character_id and claim_id=p_claim_id) then return jsonb_build_object('ok',true,'level',lev,'xp',exp,'gained',0,'duplicate',true);end if;
if (select count(*) from public.reborn_progress_claims where character_id=p_character_id and created_at>now()-interval '10 seconds')>=25 then return jsonb_build_object('error','rate_limited');end if;
insert into public.reborn_progress_claims(character_id,claim_id) values(p_character_id,p_claim_id);
if lev<80 then
diff:=lev-p_mob_level;factor:=case when diff<=0 then 1 when diff<=2 then .85 when diff<=4 then .55 when diff<=6 then .25 else .10 end;
gain:=floor((20+10*p_mob_level)*(case when p_role='boss' then 8 when p_role='cat' then 3 else 1 end)*factor);
exp:=exp+gain;
while lev<80 loop
required:=case when lev<10 then 65+24*lev else 340+55*(lev-10)+22*(lev-10)*(lev-10) end;
exit when exp<required;
exp:=exp-required;lev:=lev+1;
end loop;
if lev>=80 then exp:=0;end if;
update public.reborn_character_progress set level=lev,xp=exp,updated_at=now() where character_id=p_character_id;
update public.reborn_characters set level=lev where id=p_character_id;
end if;
elsif p_action='quest' then
 if p_claim_id is null or p_claim_id !~ '^story:[0-9]{1,2}$' then return jsonb_build_object('error','invalid_quest');end if;
 declare quest_no int; quest_xp int[]:=array[40,60,80,100,150,160,180,200,510,110,190,130,230,150,260,180,300,200,330,220,390,350,680,760,700,720,900,780,1050,840,1150,1000]; completed int;
 begin
 quest_no:=substring(p_claim_id from 7)::int;
 if quest_no<1 or quest_no>32 then return jsonb_build_object('error','invalid_quest');end if;
 select count(*) into completed from public.reborn_progress_claims where character_id=p_character_id and claim_id like 'story:%';
 if exists(select 1 from public.reborn_progress_claims where character_id=p_character_id and claim_id=p_claim_id) then return jsonb_build_object('ok',true,'level',lev,'xp',exp,'gained',0,'duplicate',true);end if;
 if quest_no<>completed+1 then return jsonb_build_object('error','quest_out_of_order');end if;
 insert into public.reborn_progress_claims(character_id,claim_id) values(p_character_id,p_claim_id);
 if lev<80 then
 gain:=quest_xp[quest_no];exp:=exp+gain;
 while lev<80 loop
 required:=case when lev<10 then 65+24*lev else 340+55*(lev-10)+22*(lev-10)*(lev-10) end;
 exit when exp<required;exp:=exp-required;lev:=lev+1;
 end loop;
 if lev>=80 then exp:=0;end if;
 update public.reborn_character_progress set level=lev,xp=exp,updated_at=now() where character_id=p_character_id;
 update public.reborn_characters set level=lev where id=p_character_id;
 end if;
 end;
elsif p_action<>'get' then return jsonb_build_object('error','invalid_action');end if;
return jsonb_build_object('ok',true,'level',lev,'xp',exp,'gained',gain);
end $function$
;
-- Existing catalog trigger preserves living monsters' HP fraction and respawn state.
do $balance$ declare changed integer; begin
update reborn_internal.forest_mob_catalog c set max_hp=v.new_hp,attack=v.new_attack from (values ('golem',350,320,11,10),('spider',420,360,13,11),('bear',500,420,15,13),('leprechaun',580,480,17,14)) v(kind,old_hp,new_hp,old_attack,new_attack) where c.kind=v.kind and c.max_hp=v.old_hp and c.attack=v.old_attack;
get diagnostics changed=row_count; if changed<>4 then raise exception 'Expected four unchanged catalog entries, got %',changed; end if;
end $balance$;
