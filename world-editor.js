(()=>{'use strict';
const bridge=window.rebornWorldEditorBridge;if(!bridge)return;
const endpoint='https://nizbpetjrupbiguovhnn.supabase.co/rest/v1/rpc/reborn_world_layout',apikey='sb_publishable_IZyQwP0YNjK74C90I0kx2A_rsrmaORI',storage='ashreborn.session.v1',admin='Deyxeno';
const defaults=Object.fromEntries(Object.entries(bridge.objects).map(([id,p])=>[id,{x:p.x,y:p.y}]));
const labels={eliana:'Элиана',mentor:'Арден',warehouse:'Склад',grocer:'Бакалейщик',crafter:'Крафтер',developmentStatue:'Статуя Развития'};
let editing=false,drag=null,dirty=false;
const bastionId=n=>'bastion:'+n.type+':'+(n.seed||0);
function bastionEntries(){return bridge.bastionNpcs?.().map(n=>[bastionId(n),n])||[]}
function bastionNpc(id){return bastionEntries().find(([key])=>key===id)?.[1]}
function persistBastion(){for(const [id,n] of bastionEntries())localStorage.setItem('bastion-npc-'+n.type+'-'+(n.seed||0),JSON.stringify({x:n.x,y:n.y}))}

function session(){try{return JSON.parse(localStorage.getItem(storage)||'{}')}catch{return {}}}
async function rpc(changes){const r=await fetch(endpoint,{method:'POST',headers:{apikey,'Content-Type':'application/json','Content-Profile':'public','Accept-Profile':'public'},body:JSON.stringify({p_token:session().token||null,p_changes:changes||null})});const body=await r.json();if(!r.ok||body.error)throw Error(body.message||body.error||'HTTP '+r.status);return body}
function apply(positions){for(const [id,pos] of Object.entries(positions||{})){const p=bridge.objects[id];if(p&&Number.isFinite(+pos.x)&&Number.isFinite(+pos.y)){p.x=+pos.x;p.y=+pos.y}}}
const css=document.createElement('style');css.textContent='#weButton{position:fixed;right:14px;bottom:115px;z-index:9200;background:#27313a;color:#f6d9a5;border:1px solid #ba955d;border-radius:9px;padding:10px;cursor:pointer}#wePanel{position:fixed;right:12px;top:100px;z-index:9201;width:min(320px,92vw);background:#18242deF;color:#f6dfb9;border:1px solid #ba955d;border-radius:10px;padding:14px;box-shadow:0 8px 32px #0009}#wePanel[hidden],#weButton[hidden]{display:none}#wePanel button{margin:4px;background:#40362b;color:#f8dbad;border:1px solid #9c7c4f;border-radius:5px;padding:8px;cursor:pointer}#wePanel small{display:block;margin:7px 0}#wePanel select{background:#25343e;color:#fff;border:1px solid #9c7c4f;padding:7px;width:100%}@media(max-width:850px){#weButton{right:8px;top:50%;bottom:auto;transform:translateY(-50%);z-index:2147483000;font-size:12px;padding:9px 7px;max-width:105px;white-space:normal;box-shadow:0 3px 14px #000b}#wePanel{top:8px;right:8px;max-height:calc(100dvh - 16px);overflow-y:auto;z-index:2147483001}}';document.head.append(css);
const btn=document.createElement('button');btn.id='weButton';btn.textContent='⚙ Редактор мира';btn.hidden=true;document.body.append(btn);
const panel=document.createElement('section');panel.id='wePanel';panel.hidden=true;panel.innerHTML='<strong>Редактор города</strong><small>Перетащи NPC или статую мышкой либо пальцем. Изменения увидят все после сохранения.</small><select id="weSelect"></select><div><button id="weSave">Сохранить</button><button id="weReset">Сбросить выбранный</button><button id="weClose">Закрыть</button></div><small id="weStatus">Режим перемещения включён</small>';document.body.append(panel);
for(const [id,label] of Object.entries(labels)){const option=document.createElement('option');option.value=id;option.textContent=label;panel.querySelector('#weSelect').append(option)}
const controls=document.createElement('div');
controls.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:8px 0';
controls.innerHTML='<label style="font-size:12px">X <input id="weX" type="number" style="width:68px"></label><label style="font-size:12px">Y <input id="weY" type="number" style="width:68px"></label><button id="weApply">Переместить</button>';
panel.querySelector('#weSelect').after(controls);
function selectedObject(){const id=panel.querySelector('#weSelect').value;return bastionNpc(id)||bridge.objects[id]}
function showCoordinates(){const p=selectedObject();if(!p)return;controls.querySelector('#weX').value=Math.round(p.x);controls.querySelector('#weY').value=Math.round(p.y)}
panel.querySelector('#weSelect').addEventListener('change',showCoordinates);
const movePad=document.createElement('div');
movePad.style.cssText='display:grid;grid-template-columns:repeat(3,46px);gap:4px;justify-content:center;margin:10px 0';
for(const [symbol,dx,dy] of [['↖',-1,-1],['↑',0,-1],['↗',1,-1],['←',-1,0],['●',0,0],['→',1,0],['↙',-1,1],['↓',0,1],['↘',1,1]]){
 const b=document.createElement('button');b.textContent=symbol;b.title='Подвинуть выбранного NPC';b.disabled=dx===0&&dy===0;
 b.onclick=()=>{const p=selectedObject();if(!p)return;const isBastion=!!bastionNpc(panel.querySelector('#weSelect').value);p.x=Math.max(0,Math.min(isBastion?1298:1672,p.x+dx*12));p.y=Math.max(0,Math.min(isBastion?717:941,p.y+dy*12));dirty=true;showCoordinates();status('NPC сдвинут. Нажми «Сохранить».')};
 movePad.append(b);
}
controls.after(movePad);
const tip=document.createElement('small');tip.textContent='Выбери NPC и двигай стрелками — координаты знать не нужно.';movePad.after(tip);

controls.querySelector('#weApply').onclick=()=>{const p=selectedObject();if(!p)return;const x=Number(controls.querySelector('#weX').value),y=Number(controls.querySelector('#weY').value);if(!Number.isFinite(x)||!Number.isFinite(y))return;const bastion=!!bastionNpc(panel.querySelector('#weSelect').value);p.x=Math.max(0,Math.min(bastion?1298:1672,x));p.y=Math.max(0,Math.min(bastion?717:941,y));dirty=true;status('Позиция изменена. Нажми «Сохранить».')};
const status=t=>panel.querySelector('#weStatus').textContent=t;
function refreshBastionOptions(){const select=panel.querySelector('#weSelect');for(const [id,n] of bastionEntries())if(![...select.options].some(o=>o.value===id)){const option=document.createElement('option');option.value=id;option.textContent='Бастион · '+n.name;select.append(option)}}

function authorized(){const s=session();return !!s.token&&String(s.nickname||'').toLowerCase()===admin.toLowerCase()}
function showButton(){const visible=authorized()&&document.body.classList.contains('reborn-playing');btn.hidden=!visible;if(!visible&&editing){editing=false;drag=null;window.rebornWorldEditorActive=false;panel.hidden=true}}
setInterval(showButton,2500);showButton();
btn.onclick=()=>{if(!authorized())return;editing=!editing;window.rebornWorldEditorActive=editing;panel.hidden=!editing;refreshBastionOptions();showCoordinates();status(editing?'Выбери объект и перетащи его.':'Редактор закрыт')};
panel.querySelector('#weClose').onclick=()=>{editing=false;window.rebornWorldEditorActive=false;panel.hidden=true};
panel.querySelector('#weSave').onclick=async()=>{if(!authorized())return;status('Сохранение…');try{const changes=Object.fromEntries(Object.entries(bridge.objects).map(([id,p])=>[id,{x:Math.round(p.x),y:Math.round(p.y)}]));const data=await rpc(changes);apply(data.positions);persistBastion();dirty=false;status('Город сохранён для всех. NPC Бастиона сохранены на этом устройстве')}catch(e){status('Ошибка сохранения: '+e.message)}};
panel.querySelector('#weReset').onclick=()=>{const id=panel.querySelector('#weSelect').value;if(id.startsWith('bastion:')){const n=bastionNpc(id);if(n){const defaults={seraphina:[510,465],merchant:[1000,535],smith:[1125,563],archivist:[845,390],keeper:[725,350],guard:n.seed===1?[370,385]:[316,367],villager:n.seed===1?[820,498]:[568,400]};const pos=defaults[n.type];if(pos){n.x=pos[0];n.y=pos[1]}}}else Object.assign(bridge.objects[id],defaults[id]);dirty=true;showCoordinates();status('Позиция сброшена. Нажми «Сохранить».')};
function pick(x,y){return Object.entries(bridge.objects).filter(([id,p])=>Math.abs(p.x-x)<(id==='developmentStatue'?90:55)&&y>p.y-(id==='developmentStatue'?320:125)&&y<p.y+25).sort((a,b)=>Math.abs(a[1].x-x)-Math.abs(b[1].x-x))[0]}
// Pointer events cover mouse, stylus and touch. Keep the active pointer isolated.
let dragPointer=null;
bridge.canvas.style.touchAction='none';
function editorHit(clientX,clientY){
 const {x,y}=bridge.toWorld(clientX,clientY),origin=bridge.bastionOrigin?.();
 const hit=bridge.isBastion?.()&&origin
  ?bastionEntries().filter(([id,n])=>Math.abs(origin.x+n.x-x)<85&&y>origin.y+n.y-175&&y<origin.y+n.y+25).sort((a,b)=>Math.abs(origin.x+a[1].x-x)-Math.abs(origin.x+b[1].x-x))[0]
  :pick(x,y);
 return {hit,x,y,origin};
}
function beginDrag(clientX,clientY,pointerId){
 if(!editing||!authorized()||!(bridge.isCity()||bridge.isBastion?.()))return false;
 refreshBastionOptions();
 const {hit,x,y,origin}=editorHit(clientX,clientY);
 if(!hit)return false;
 drag={id:hit[0],dx:hit[1].x+(bridge.isBastion?.()?(origin?.x||0):0)-x,dy:hit[1].y+(bridge.isBastion?.()?(origin?.y||0):0)-y};
 dragPointer=pointerId;
 panel.querySelector('#weSelect').value=drag.id;showCoordinates();
 status('Перемещай NPC и нажми «Сохранить».');
 return true;
}
function moveDrag(clientX,clientY){
 if(!drag)return;
 const p=bridge.toWorld(clientX,clientY),o=bastionNpc(drag.id)||bridge.objects[drag.id],origin=bastionNpc(drag.id)?bridge.bastionOrigin?.():null;
 if(!o)return;
 o.x=Math.max(0,Math.min(origin?1298:1672,p.x+drag.dx-(origin?.x||0)));
 o.y=Math.max(0,Math.min(origin?717:941,p.y+drag.dy-(origin?.y||0)));
 dirty=true;showCoordinates();status((labels[drag.id]||o.name||drag.id)+': '+Math.round(o.x)+', '+Math.round(o.y)+' — не сохранено');
}
function finishDrag(){drag=null;dragPointer=null;}
bridge.canvas.addEventListener('pointerdown',e=>{
 if(!beginDrag(e.clientX,e.clientY,e.pointerId))return;
 e.preventDefault();e.stopImmediatePropagation();
 try{bridge.canvas.setPointerCapture(e.pointerId)}catch{}
},true);
bridge.canvas.addEventListener('pointermove',e=>{
 if(!drag||dragPointer!==e.pointerId)return;
 e.preventDefault();e.stopImmediatePropagation();moveDrag(e.clientX,e.clientY);
},true);
for(const event of ['pointerup','pointercancel','lostpointercapture'])bridge.canvas.addEventListener(event,e=>{
 if(!drag||dragPointer!==e.pointerId)return;
 e.preventDefault();e.stopImmediatePropagation();finishDrag();
},true);
// Mobile fallback for browsers that cancel pointer gestures; touch listeners must be non-passive.
let touchId=null;
bridge.canvas.addEventListener('touchstart',e=>{
 if(!editing||drag||touchId!==null||e.touches.length!==1)return;
 const t=e.changedTouches[0];
 if(beginDrag(t.clientX,t.clientY,'touch-'+t.identifier)){touchId=t.identifier;e.preventDefault();e.stopImmediatePropagation()}
},{capture:true,passive:false});
bridge.canvas.addEventListener('touchmove',e=>{
 if(touchId===null)return;
 const t=Array.from(e.changedTouches).find(t=>t.identifier===touchId);
 if(!t)return;
 e.preventDefault();e.stopImmediatePropagation();moveDrag(t.clientX,t.clientY);
},{capture:true,passive:false});
for(const event of ['touchend','touchcancel'])bridge.canvas.addEventListener(event,e=>{
 if(touchId===null)return;
 if(!Array.from(e.changedTouches).some(t=>t.identifier===touchId))return;
 e.preventDefault();e.stopImmediatePropagation();touchId=null;finishDrag();
},{capture:true,passive:false});
// Suppress the synthetic click that follows a touch drag.
bridge.canvas.addEventListener('click',e=>{if(editing&&authorized()){e.preventDefault();e.stopImmediatePropagation()}},true);
async function load(){try{const data=await rpc(null);if(!dirty)apply(data.positions)}catch(e){console.warn('World layout unavailable:',e.message)}}
load();setInterval(()=>{if(!editing&&!dirty)load()},60000);
})();