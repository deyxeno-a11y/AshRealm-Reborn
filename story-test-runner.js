/* Independent story combat simulation; never alters player or game saves. */
(()=>{
'use strict';
if(window.rebornStoryTest)return;
// Monster values are supplied by the game itself.
let current=null,panel=null,autoStartScheduled=false;
let rngState=0x5eed2026;
const rand=()=>{rngState^=rngState<<13;rngState^=rngState>>>17;rngState^=rngState<<5;return (rngState>>>0)/4294967296};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const fresh=()=>({questResults:[],status:'running',started:new Date().toISOString(),class:'mage',level:1,quests:0,kills:0,deaths:0,damageDealt:0,damageTaken:0,heals:0,skillsCast:{},purchases:[],wallets:{},freePotions:0,potionsUsed:0,potionsBought:0,manaSpent:0,manaRecovered:0,seconds:0,errors:[],events:[],stage:0});
function view(){
 if(panel)return panel;
 panel=document.createElement('div');panel.id='rebornStoryTest';panel.style.cssText='position:fixed;inset:0;z-index:999999;background:#07121bee;display:flex;align-items:center;justify-content:center;padding:12px;color:#e9e3d2;font:14px system-ui;pointer-events:auto;touch-action:pan-y';
 panel.innerHTML='<div style="background:#142630;border:1px solid #7ba99d;border-radius:12px;width:min(600px,95vw);padding:16px;max-height:90vh;overflow:auto"><header style="display:flex;justify-content:space-between"><b>Маг · сюжет и покупки умений</b><button id="rstClose">Закрыть</button></header><p style="color:#d1b980">Стационарный автобой без отбегания, атаки монстров раз в 1,8 с, защита, регенерация, купленные умения и 50 сюжетных зелий. Упрощённая симуляция; сохранения не затрагиваются.</p><div id="rstStatus">Ожидает запуска</div><pre id="rstLog" style="white-space:pre-wrap;font:12px monospace;max-height:36vh;overflow:auto"></pre><div style="display:flex;gap:8px;flex-wrap:wrap"><button id="rstStart">Начать симуляцию</button><button id="rstStop">Остановить</button><button id="rstExport">Сохранить отчёт</button></div></div>';
 document.body.appendChild(panel);
 // Stop game handlers in bubble phase; preserve target button click handlers.
 for(const type of ['pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','click']){
  panel.addEventListener(type,e=>e.stopPropagation());
 }
 for(const button of panel.querySelectorAll('button')){
  button.type='button';
  button.style.cssText='position:relative;z-index:1000001;pointer-events:auto;touch-action:manipulation;cursor:pointer;min-height:44px;padding:10px 14px';
 }
 panel.querySelector('#rstClose').onclick=()=>{panel.remove();panel=null};
 panel.querySelector('#rstStart').onclick=e=>{e.preventDefault();const status=panel.querySelector('#rstStatus');status.textContent='Запуск симуляции…';Promise.resolve().then(run).catch(err=>{status.textContent='Ошибка запуска: '+String(err?.message||err);console.error('[StoryTest]',err)})};
 panel.querySelector('#rstStop').onclick=()=>{if(current)current.cancel=true};
 panel.querySelector('#rstExport').onclick=()=>{if(!current)return;const blob=new Blob([JSON.stringify(current,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='ashrealm-mage-story-test.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
 if(!autoStartScheduled&&!current){
  autoStartScheduled=true;
  setTimeout(()=>{autoStartScheduled=false;if(panel&&!current)run().catch(err=>{const el=panel?.querySelector('#rstStatus');if(el)el.textContent='Ошибка: '+String(err?.message||err)})},350);
 }
 return panel;
}
function display(){if(!panel||!current)return;const x=current;panel.querySelector('#rstStatus').textContent='Задания '+x.quests+' · Убийства '+x.kills+' · Смерти '+x.deaths+' · Урон '+x.damageDealt+' / '+x.damageTaken+' · Лечение '+x.heals+' · Умений '+x.purchases.length+' · Зелий '+x.potionsUsed+' · MP '+Math.round(x.manaSpent)+' · '+x.status;panel.querySelector('#rstLog').textContent=x.events.slice(-13).join('\n')+(x.errors.length?'\nОшибки: '+x.errors.join('; '):'')}
async function run(){
 if(current?.status==='running')return;
 view();rngState=0x5eed2026;current=fresh();const x=current;x.seed='0x5eed2026';
 const snapshot=window.rebornTestQuestData?.();
 if(!snapshot?.quests?.length){x.errors.push('Игровые данные заданий недоступны');x.status='error';display();return x}
 let balance;try{balance={hero:window.rebornTestHeroData?.(),monsters:window.rebornTestMonsterData?.()}}catch(err){x.errors.push('Ошибка чтения характеристик: '+String(err?.message||err));x.status='error';display();return x}if(!balance?.hero||!Array.isArray(balance.monsters)){x.errors.push('Характеристики из игры недоступны');x.status='error';display();return x}const economy=window.rebornTestEconomyData?.();if(!economy?.rewards?.length||!economy.classes?.mage){x.errors.push('Данные цен и сюжетных наград недоступны');x.status='error';display();return x}
 const greenIds={mage:[0,1,2,3,4,5,6],necromancer:[0,1,2,3,4,5,6],warrior:[0,2,4,5,6,7,8],archer:[0,2,4,5,6,7,8]};
 for(const [klass,ids] of Object.entries(greenIds)){const defs=economy.classes[klass];if(!Array.isArray(defs)||ids.some(i=>!defs[i]||!Number.isFinite(Number(defs[i].price))||Number(defs[i].price)<0)){x.errors.push('Отсутствуют или некорректны данные зелёных умений класса '+klass);x.status='blocked';display();return x}}
 const wallets=Object.fromEntries(Object.entries(greenIds).map(([klass,ids])=>[klass,{gold:0,learned:[],pending:ids.slice(),totalCost:ids.reduce((sum,i)=>sum+(economy.classes[klass]?.[i]?.price||0),0)}]));x.wallets=wallets;
 if(balance.hero.class!=='mage'){x.errors.push('Для теста мага войдите персонажем класса mage: сейчас '+String(balance.hero.class));x.status='blocked';display();return x}
 const player={...balance.hero,level:Math.max(1,Number(balance.hero.level)||1)};const monsters=Object.fromEntries(balance.monsters.map(m=>[String(m.kind||'').trim(),m]));x.source='rebornOutgoing-base-hit-accuracy-critical-no-soul-charges-approximate';x.limitations=['Hero stats are a snapshot of the current character, not a fresh level-1 character','Skill coefficients, accuracy fallback, soul charges and defensive buffs remain approximated','Noncombat quest transitions are not executed'];x.skillSnapshot=(economy.classes.mage||[]).map(k=>({...k,learned:false}));x.heroSnapshot=player;x.monsterSnapshot=balance.monsters;let hp=player.hp,mp=player.mp,potions=0;x.level=player.level;let simTime=0;const nextCast={};const skills=x.skillSnapshot.filter(k=>k.type==='Активное'&&k.mpCost>0&&/урон|цели|стрел|вихр|метеор|плам|взрыв|шторм|огнен|лед|молни/i.test(String(k.description||'')+' '+String(k.name||'')));
 for(const q of snapshot.quests){
  if(x.cancel){x.status='stopped';break}
  x.stage=q.stage;
  const questStart={kills:x.kills,deaths:x.deaths,damageDealt:x.damageDealt,damageTaken:x.damageTaken,potionsUsed:x.potionsUsed,manaSpent:x.manaSpent,seconds:x.seconds};
  if(!q.title||!q.objective){x.errors.push('Неполное задание #'+q.stage);x.status='blocked';break}
  if(q.combat){
   const {kind,count,spot}=q.combat;
   const mob=monsters[kind];
   if(!mob||!Number.isFinite(Number(mob.hp))||Number(mob.hp)<=0||!Number.isFinite(Number(mob.damage))||Number(mob.damage)<0||!Number.isInteger(Number(count))||Number(count)<1||!Number.isFinite(Number(spot))||Number(spot)<0||Number(spot)>30){x.errors.push('Неверная конфигурация боя: '+q.title+' [kind='+kind+', spot='+spot+', count='+count+', mob='+!!mob+', доступно='+Object.keys(monsters).slice(0,12).join(',')+']');x.status='blocked';break}
   for(let i=0;i<Math.floor(Number(count));i++){
    if(x.cancel){x.status='stopped';break}
    let foe=mob.hp,turns=0,enemyNextHit=simTime+1.8,retries=0;
    while(foe>0&&turns++<120){
     if(x.cancel){x.status='stopped';break}
     const skill=skills.filter(k=>k.learned&&simTime>=(nextCast[k.id]||0)&&mp>=k.mpCost).sort((a,b)=>(x.skillsCast[a.name]||0)-(x.skillsCast[b.name]||0)||a.id-b.id)[0];
     const coefficient=skill?Number((String(skill.description||'').match(/(\d+(?:[.,]\d+)?)\s*%\s*магического\s*урона/i)||[])[1]?.replace(',','.')):100;
     const factor=Number.isFinite(coefficient)&&coefficient>0?coefficient/100:1;
     // Base outgoing damage follows rebornOutgoing(): base hit 34, magic stat / 34,
     // accuracy miss and 1.5x critical. Skill coefficients remain estimated.
     const accuracy=Math.max(0,Math.min(100,Number.isFinite(Number(player.accuracy))?Number(player.accuracy):90));
     const hit=rand()*100<=accuracy;
     const critical=hit&&rand()*100<(Number(player.crit)||0);
     const dmg=hit?Math.max(1,Math.round((34*factor)*player.magic/34*(critical?1.5:1))):0;
     if(!hit)x.misses=(x.misses||0)+1;
     if(critical)x.criticalHits=(x.criticalHits||0)+1;
     if(skill){mp-=skill.mpCost;x.manaSpent+=skill.mpCost;nextCast[skill.id]=simTime+Math.max(1,skill.cooldown);x.skillsCast[skill.name]=(x.skillsCast[skill.name]||0)+1}
     foe-=dmg;x.damageDealt+=dmg;
     // Stationary auto-combat: no kiting. Enemies close the distance, then strike every 1.8s.
     // Each cast consumes time; melee monsters get one initial approach interval.
     const dt=2.1;simTime+=dt;x.seconds+=dt;
     const regen=Math.min(player.mp-mp,dt*(4+((player.wis||11)*.5)));mp+=regen;x.manaRecovered+=regen;
     if(foe>0){
      while(enemyNextHit<=simTime){
       // Match rebornIncoming(): magic attacks use mdef, physical attacks use pdef.
       const magicAttack=!!mob.ranged||mob.kind==='spirit';
       const defense=magicAttack?player.mdef:player.pdef;
       const evaded=rand()*100<Math.max(0,Number(player.evasion)||0);
       const taken=evaded?0:Math.max(1,Math.round(mob.damage*100/(100+Math.max(0,defense||0)))); // rebornIncoming base formula; buffs/shields remain unmodeled
       hp-=taken;x.damageTaken+=taken;enemyNextHit+=1.8;
      }
     }
     hp=Math.min(player.hp,hp+dt*(Number(player.vit)||7)*.2);
     if(hp<=0){
      x.deaths++;retries++;x.events.push('☠ '+kind+': смерть, попытка '+retries);
      hp=player.hp;mp=player.mp;x.seconds+=18;simTime+=18;
      // A death invalidates the current attempt: reset monster HP and its attack timer.
      // Stop after repeated defeats instead of claiming an impossible quest clear.
      if(retries>=5){x.errors.push('Блокирующий бой: '+q.title+' ('+kind+'), 5 смертей');x.status='blocked';break}
      foe=mob.hp;enemyNextHit=simTime+1.8;
     }
     if(hp>0&&(hp<player.hp*.6||mp<player.mp*.3)&&potions>0){potions--;x.potionsUsed++;const restoreHp=Math.min(player.hp-hp,50+5*(Math.max(1,player.level)-1));const restoreMp=Math.min(player.mp-mp,30+3*(Math.max(1,player.level)-1));hp+=restoreHp;mp+=restoreMp;x.heals++;x.manaRecovered+=restoreMp;x.seconds+=1;simTime+=1}
    }
    if(x.cancel){x.status='stopped';break}if(foe>0){if(x.status!=='blocked')x.errors.push('Слишком долгий бой: '+kind);x.status='blocked';break}
    x.kills++;
   }
   x.events.push('⚔ '+q.title+': '+count+' × '+kind);
   if(x.status==='blocked'||x.status==='stopped'){x.questResults.push({stage:q.stage,title:q.title,kind,requestedKills:count,actualKills:x.kills-questStart.kills,deaths:x.deaths-questStart.deaths,seconds:Math.round(x.seconds-questStart.seconds),status:x.status});break;}
  }else{x.seconds+=7;x.events.push('◆ '+q.title+' (диалог, условный переход)')}
  const reward=economy.rewards[x.quests];if(!reward||!Number.isFinite(Number(reward.gold))||Number(reward.gold)<0){x.errors.push('Некорректная награда задания '+(x.quests+1));x.status='blocked';break}
  const freePotions=Number((String(reward.items||'').match(/Зелье восстановления\s*[×x]\s*(\d+)/i)||[])[1]||0);
  if(freePotions>0){potions+=freePotions;x.freePotions+=freePotions;x.events.push('🎁 Сюжетная награда: '+freePotions+' зелий восстановления')}
  for(const [klass,wallet] of Object.entries(wallets)){
   wallet.gold+=reward.gold;
   // Deterministic purchase order: cheapest affordable green skill first; no real account changes.
   const available=wallet.pending.map(i=>economy.classes[klass][i]).filter(k=>k&&k.level<=player.level&&k.price<=wallet.gold).sort((a,b)=>a.price-b.price||a.id-b.id);
   for(const skill of available){if(skill.price>wallet.gold)continue;wallet.gold-=skill.price;wallet.learned.push(skill.id);wallet.pending=wallet.pending.filter(i=>i!==skill.id);x.purchases.push({quest:x.quests+1,class:klass,skill:skill.name,price:skill.price,goldLeft:wallet.gold});if(klass==='mage'){const active=x.skillSnapshot.find(k=>k.id===skill.id);if(active)active.learned=true}}
  }
  x.quests++;
  x.questResults.push({stage:q.stage,title:q.title,kind:q.combat?.kind||null,requestedKills:q.combat?.count||0,actualKills:x.kills-questStart.kills,deaths:x.deaths-questStart.deaths,damageDealt:x.damageDealt-questStart.damageDealt,damageTaken:x.damageTaken-questStart.damageTaken,potionsUsed:x.potionsUsed-questStart.potionsUsed,manaSpent:x.manaSpent-questStart.manaSpent,seconds:Math.round(x.seconds-questStart.seconds),status:q.combat?'simulated-combat':'assumed-transition'});
  display();await wait(25);
 }
 for(const [klass,wallet] of Object.entries(wallets)){x.events.push('💰 '+klass+': '+wallet.learned.length+'/7 зелёных, остаток '+wallet.gold+' золота');if(x.quests>=30&&wallet.learned.length!==7)x.events.push('⚠ '+klass+': зелёные умения куплены не полностью к заданию 30; проверьте доступное золото и уровень')}
 x.events.push('🧪 Бесплатных зелий: '+x.freePotions+', использовано: '+x.potionsUsed+', осталось: '+potions);x.events.push('⚠ Симуляция использует характеристики текущего персонажа уровня '+x.level+'; не является прохождением с нуля');x.verifiedFullPlaythrough=false;
 x.storyStagesAvailable=snapshot.quests.length;
 x.unverified=['Character stats are a live snapshot; levels and XP are not advanced by server progression','NPC dialogue and quest advance are assumed, not executed','Skill coefficients omit real cast effects and soul-charge consumption','Monster movement, status effects, consumable purchase and equipment progression are not fully simulated'];
 if(x.status==='running')x.status=x.errors.length?'simulated-with-errors':'simulated-complete';
 x.finished=new Date().toISOString();display();
 window.dispatchEvent(new CustomEvent('ashrealm:story-test-complete',{detail:x}));
 return x;
}
window.rebornStoryTest={open:view,run,report:()=>current};
})();