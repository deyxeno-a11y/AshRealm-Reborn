(()=>{'use strict';
const bridge=window.rebornWorldEditorBridge;if(!bridge)return;
const endpoint='https://nizbpetjrupbiguovhnn.supabase.co/rest/v1/rpc/reborn_world_layout',apikey='sb_publishable_IZyQwP0YNjK74C90I0kx2A_rsrmaORI',storage='ashreborn.session.v1',admin='Deyxeno';
const defaults=Object.fromEntries(Object.entries(bridge.objects).map(([id,p])=>[id,{x:p.x,y:p.y}]));
const labels={eliana:'Элиана',mentor:'Арден',warehouse:'Склад',grocer:'Бакалейщик',crafter:'Крафтер',developmentStatue:'Статуя Развития'};
let editing=false,drag=null,dirty=false;
function session(){try{return JSON.parse(localStorage.getItem(storage)||'{}')}catch{return {}}}
async function rpc(changes){const r=await fetch(endpoint,{method:'POST',headers:{apikey,'Content-Type':'application/json','Content-Profile':'public','Accept-Profile':'public'},body:JSON.stringify({p_token:session().token||null,p_changes:changes||null})});const body=await r.json();if(!r.ok||body.error)throw Error(body.message||body.error||'HTTP '+r.status);return body}
function apply(positions){for(const [id,pos] of Object.entries(positions||{})){const p=bridge.objects[id];if(p&&Number.isFinite(+pos.x)&&Number.isFinite(+pos.y)){p.x=+pos.x;p.y=+pos.y}}}
const css=document.createElement('style');css.textContent='#weButton{position:fixed;right:14px;bottom:115px;z-index:9200;background:#27313a;color:#f6d9a5;border:1px solid #ba955d;border-radius:9px;padding:10px;cursor:pointer}#wePanel{position:fixed;right:12px;top:100px;z-index:9201;width:min(320px,92vw);background:#18242deF;color:#f6dfb9;border:1px solid #ba955d;border-radius:10px;padding:14px;box-shadow:0 8px 32px #0009}#wePanel[hidden],#weButton[hidden]{display:none}#wePanel button{margin:4px;background:#40362b;color:#f8dbad;border:1px solid #9c7c4f;border-radius:5px;padding:8px;cursor:pointer}#wePanel small{display:block;margin:7px 0}#wePanel select{background:#25343e;color:#fff;border:1px solid #9c7c4f;padding:7px;width:100%}';document.head.append(css);
const btn=document.createElement('button');btn.id='weButton';btn.textContent='⚙ Редактор мира';btn.hidden=true;document.body.append(btn);
const panel=document.createElement('section');panel.id='wePanel';panel.hidden=true;panel.innerHTML='<strong>Редактор города</strong><small>Перетащи NPC или статую мышкой либо пальцем. Изменения увидят все после сохранения.</small><select id="weSelect"></select><div><button id="weSave">Сохранить</button><button id="weReset">Сбросить выбранный</button><button id="weClose">Закрыть</button></div><small id="weStatus">Режим перемещения включён</small>';document.body.append(panel);
for(const [id,label] of Object.entries(labels)){const option=document.createElement('option');option.value=id;option.textContent=label;panel.querySelector('#weSelect').append(option)}
const status=t=>panel.querySelector('#weStatus').textContent=t;
function authorized(){const s=session();return !!s.token&&String(s.nickname||'').toLowerCase()===admin.toLowerCase()}
function showButton(){btn.hidden=!authorized()||!document.body.classList.contains('reborn-playing')}
setInterval(showButton,2500);showButton();
btn.onclick=()=>{if(!authorized())return;editing=!editing;panel.hidden=!editing;status(editing?'Выбери объект и перетащи его.':'Редактор закрыт')};
panel.querySelector('#weClose').onclick=()=>{editing=false;panel.hidden=true};
panel.querySelector('#weSave').onclick=async()=>{if(!authorized())return;status('Сохранение…');try{const changes=Object.fromEntries(Object.entries(bridge.objects).map(([id,p])=>[id,{x:Math.round(p.x),y:Math.round(p.y)}]));const data=await rpc(changes);apply(data.positions);dirty=false;status('Сохранено для всех игроков')}catch(e){status('Ошибка сохранения: '+e.message)}};
panel.querySelector('#weReset').onclick=()=>{const id=panel.querySelector('#weSelect').value;Object.assign(bridge.objects[id],defaults[id]);dirty=true;status('Позиция сброшена. Нажми «Сохранить».')};
function pick(x,y){return Object.entries(bridge.objects).filter(([id,p])=>Math.abs(p.x-x)<(id==='developmentStatue'?90:55)&&y>p.y-(id==='developmentStatue'?320:125)&&y<p.y+25).sort((a,b)=>Math.abs(a[1].x-x)-Math.abs(b[1].x-x))[0]}
bridge.canvas.addEventListener('pointerdown',e=>{if(!editing||!authorized()||!bridge.isCity())return;const {x,y}=bridge.toWorld(e.clientX,e.clientY);const hit=pick(x,y);if(!hit)return;e.preventDefault();e.stopImmediatePropagation();drag={id:hit[0],dx:hit[1].x-x,dy:hit[1].y-y};panel.querySelector('#weSelect').value=drag.id;bridge.canvas.setPointerCapture(e.pointerId)},true);
bridge.canvas.addEventListener('pointermove',e=>{if(!drag)return;e.preventDefault();e.stopImmediatePropagation();const p=bridge.toWorld(e.clientX,e.clientY),o=bridge.objects[drag.id];o.x=Math.max(0,Math.min(1672,p.x+drag.dx));o.y=Math.max(0,Math.min(941,p.y+drag.dy));dirty=true;status(labels[drag.id]+': '+Math.round(o.x)+', '+Math.round(o.y)+' — не сохранено')},true);
for(const event of ['pointerup','pointercancel'])bridge.canvas.addEventListener(event,e=>{if(drag){e.preventDefault();e.stopImmediatePropagation();drag=null}},true);
async function load(){try{const data=await rpc(null);if(!dirty)apply(data.positions)}catch(e){console.warn('World layout unavailable:',e.message)}}
load();setInterval(()=>{if(!editing&&!dirty)load()},60000);
})();