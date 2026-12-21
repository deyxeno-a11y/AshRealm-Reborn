/* Server trial: explicit opt-in, isolated copy, no live game rewards. */
(()=>{
'use strict';
const endpoint='https://nizbpetjrupbiguovhnn.supabase.co/rest/v1/rpc/reborn_farm_trial',apikey='sb_publishable_IZyQwP0YNjK74C90I0kx2A_rsrmaORI';
function context(){try{const t=JSON.parse(localStorage.getItem('ashreborn.session.v1')||'null')?.token,id=String(window.rebornCharacterId||''),device=window.rebornForestRewards?.deviceId?.();return id&&t&&device&&document.body.classList.contains('reborn-playing')?{id,t,device}:null}catch{return null}}
function same(c){const a=context();return a?.id===c.id&&a.t===c.t&&a.device===c.device}
async function request(action='status'){const c=context();if(!c)throw Error('Войдите персонажем');const r=await fetch(endpoint,{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({p_token:c.t,p_character_id:c.id,p_device_id:c.device,p_action:action}),signal:AbortSignal.timeout(6000)});const d=await r.json();if(!same(c))throw Error('Персонаж изменён');if(!r.ok||!d.ok)throw Error(d.error||'HTTP '+r.status);return d.trial}
window.rebornFarmTrial={start:()=>request('start'),stop:()=>request('stop'),status:()=>request()};
if(new URLSearchParams(location.search).get('server-farm-test')!=='1')return;
const panel=document.createElement('section');panel.style.cssText='position:fixed;z-index:99999;left:8px;top:110px;width:min(280px,calc(100vw - 16px));background:#152027f2;color:#f4e7d0;border:1px solid #9f8459;border-radius:8px;padding:10px;font:13px/1.35 Arial;box-shadow:0 3px 12px #0009;box-sizing:border-box';panel.hidden=true;
const title=document.createElement('strong');title.textContent='Серверный автофарм · тест';
const desc=document.createElement('div');desc.textContent='Волк, изученные автоумения, 5 минут. Копия персонажа — награды и настоящие предметы не меняются.';desc.style.cssText='margin:5px 0;color:#c4bda9';
const info=document.createElement('div');info.style.cssText='white-space:pre-line;min-height:60px;margin:6px 0';
const btn=document.createElement('button'),stop=document.createElement('button');btn.textContent='Запустить';stop.textContent='Остановить';
for(const b of [btn,stop])b.style.cssText='padding:7px;color:#f3e7c7;background:#26343a;border:1px solid #8c7858;border-radius:5px;margin-right:5px';
panel.append(title,desc,info,btn,stop);document.body.append(panel);
let busy=false,lastId='';
function paint(r){const status={running:'Работает на сервере',stopped:'Остановлен',finished:'Тест завершён',dead:'Персонаж погиб'};
 if(!r){info.textContent='Готов к запуску';btn.disabled=false;stop.disabled=true;return}
 const s=r.state,q=r.stats;const elapsed=Math.floor(r.elapsed_ms/1000);
 info.textContent=(status[r.status]||r.status)+' · '+elapsed+' с\nHP '+Math.floor(s.hp)+' / '+q.hp+' · MP '+Math.floor(s.mp)+' / '+q.mp+'\nВолк HP: '+s.mobHp+' · Убито: '+s.kills+'\nУдары: '+s.hits+' · Промахи: '+s.misses+'\nЗелья: '+s.potions+' (исп. '+s.potionsUsed+') · Заряды: '+s.charges+'\n'+(s.source==='mirror'?'Копия экипировки':'Базовые характеристики: автоатаки');
 const casts=Object.values(s.skillCounts||{}).reduce((a,b)=>a+Number(b||0),0);info.textContent+='\nУмений: '+casts+(s.lastSkill?' · '+s.lastSkill:'');if(r.class_id==='necromancer')info.textContent+='\nПризывов: '+(s.pets?.length||0);
 btn.disabled=r.status==='running';stop.disabled=r.status!=='running';
}
async function tick(action='status'){const c=context();panel.hidden=!c;if(!c){lastId='';return}if(lastId!==c.id){lastId=c.id;info.textContent='Загрузка…';btn.disabled=true;stop.disabled=true}if(busy||document.hidden&&action==='status')return;busy=true;
 try{const r=await request(action);if(same(c))paint(r)}catch(e){if(same(c)){info.textContent='Ошибка: '+e.message;btn.disabled=false;stop.disabled=false}}finally{busy=false}
}
btn.onclick=()=>tick('start');stop.onclick=()=>tick('stop');
setInterval(tick,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});tick();
})();