/* Server trial: explicit opt-in, isolated copy, no live game rewards. */
(()=>{
'use strict';
const endpoint='https://nizbpetjrupbiguovhnn.supabase.co/rest/v1/rpc/reborn_farm_trial_world',apikey='sb_publishable_IZyQwP0YNjK74C90I0kx2A_rsrmaORI';
function context(){try{const t=JSON.parse(localStorage.getItem('ashreborn.session.v1')||'null')?.token,id=String(window.rebornCharacterId||''),device=window.rebornForestRewards?.deviceId?.();return id&&t&&device&&document.body.classList.contains('reborn-playing')?{id,t,device}:null}catch{return null}}
function same(c){const a=context();return a?.id===c.id&&a.t===c.t&&a.device===c.device}
async function request(action='status',kind='wolf',radius=30){const c=context();if(!c)throw Error('Войдите персонажем');const r=await fetch(endpoint,{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({p_token:c.t,p_character_id:c.id,p_device_id:c.device,p_action:action,p_kind:kind,p_radius:radius}),signal:AbortSignal.timeout(6000)});const d=await r.json();if(!same(c))throw Error('Персонаж изменён');if(!r.ok||!d.ok)throw Error(d.error||'HTTP '+r.status);return d.trial}
window.rebornFarmTrial={start:(kind='wolf',radius=30)=>request('start',kind,radius),stop:()=>request('stop'),status:()=>request()};
if(new URLSearchParams(location.search).get('server-farm-test')!=='1')return;
const panel=document.createElement('section');panel.style.cssText='position:fixed;z-index:99999;left:8px;top:110px;width:min(280px,calc(100vw - 16px));background:#152027f2;color:#f4e7d0;border:1px solid #9f8459;border-radius:8px;padding:10px;font:13px/1.35 Arial;box-shadow:0 3px 12px #0009;box-sizing:border-box';panel.hidden=true;
const title=document.createElement('strong');title.textContent='Серверный автофарм · тест';
const desc=document.createElement('div');desc.textContent='Выберите спот и радиус. Автоумения и движение на сервере, 5 минут. Копия персонажа — награды и настоящие предметы не меняются.';desc.style.cssText='margin:5px 0;color:#c4bda9';
const info=document.createElement('div');info.style.cssText='white-space:pre-line;min-height:60px;margin:6px 0';
const btn=document.createElement('button'),stop=document.createElement('button');btn.textContent='Запустить';stop.textContent='Остановить';
for(const b of [btn,stop])b.style.cssText='padding:7px;color:#f3e7c7;background:#26343a;border:1px solid #8c7858;border-radius:5px;margin-right:5px';
const spot=document.createElement('select'),radius=document.createElement('select');
for(const [value,label] of [[20,'20 м'],[30,'30 м'],[40,'40 м'],[0,'∞ (в пределах спота)']]){const o=document.createElement('option');o.value=String(value);o.textContent=label;radius.append(o)}
radius.value='30';spot.setAttribute('aria-label','Спот');radius.setAttribute('aria-label','Радиус');
for(const e of [spot,radius])e.style.cssText='max-width:100%;margin:3px 4px 3px 0;background:#26343a;color:#f3e7c7;padding:5px';
let catalogKey='';
function spots(){const defs=window.rebornForestCatalog?.list?.()||[];const key=JSON.stringify(defs.map(d=>[d.kind,d.name]));if(key===catalogKey)return;catalogKey=key;const prev=spot.value||'wolf';spot.replaceChildren();for(const d of defs){const o=document.createElement('option');o.value=d.kind;o.textContent=d.name;spot.append(o)}if(defs.some(d=>d.kind===prev))spot.value=prev}
panel.append(title,desc,spot,radius,info,btn,stop);document.body.append(panel);
let busy=false,lastId='';
function paint(r){const status={running:'Работает на сервере',stopped:'Остановлен',finished:'Тест завершён',dead:'Персонаж погиб'};
 if(!r){info.textContent='Готов к запуску';btn.disabled=!spot.value;stop.disabled=true;return}
 const s=r.state,q=r.stats,w=s.world;const elapsed=Math.floor(r.elapsed_ms/1000);
 info.textContent=(status[r.status]||r.status)+' · '+elapsed+' с\nHP '+Math.floor(s.hp)+' / '+q.hp+' · MP '+Math.floor(s.mp)+' / '+q.mp+'\n'+(w?.name||'Волк')+' HP: '+s.mobHp+' · Убито: '+s.kills+'\nУдары: '+s.hits+' · Промахи: '+s.misses+'\nЗелья: '+s.potions+' (исп. '+s.potionsUsed+') · Заряды: '+s.charges+'\n'+(s.runtimeSource==='recent_client_checkpoint'?'Копия текущих HP/MP, зелий, бафов и откатов':s.source==='mirror'?'Копия экипировки':'Базовые характеристики: автоатаки');
 const casts=Object.values(s.skillCounts||{}).reduce((a,b)=>a+Number(b||0),0);info.textContent+='\nУмений: '+casts+(s.lastSkill?' · '+s.lastSkill:'');if(r.class_id==='necromancer')info.textContent+='\nПризывов: '+(s.pets?.length||0);
 if(w){const phases={waiting:'Поиск цели',moving:'Перемещение',combat:'Бой',blocked:'Обход препятствия'};info.textContent+='\n'+(phases[w.phase]||w.phase)+' · '+Math.round(w.x)+', '+Math.round(w.y)+'\nЦель: '+(w.target||'—')+' · Живых: '+w.alive+' / '+Object.keys(w.population||{}).length; }
 btn.disabled=r.status==='running'||!spot.value;stop.disabled=r.status!=='running';spot.disabled=radius.disabled=r.status==='running';
}
async function tick(action='status'){spots();const c=context();panel.hidden=!c;if(!c){lastId='';return}if(lastId!==c.id){lastId=c.id;info.textContent='Загрузка…';btn.disabled=true;stop.disabled=true}if(busy||document.hidden&&action==='status')return;busy=true;
 try{const r=await request(action,spot.value||'wolf',Number(radius.value));if(same(c))paint(r)}catch(e){if(same(c)){info.textContent='Ошибка: '+e.message;btn.disabled=false;stop.disabled=false}}finally{busy=false}
}
btn.onclick=()=>tick('start');stop.onclick=()=>tick('stop');
setInterval(tick,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});tick();
})();