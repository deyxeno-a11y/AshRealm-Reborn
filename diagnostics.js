/* AshRealm Reborn diagnostic runner. Read-only: never modifies character or quest state. */
(()=>{
'use strict';
if(window.rebornDiagnostics)return;
const $=id=>document.getElementById(id);
const tests=[
 ['Загрузка игры',()=>!!document.querySelector('canvas')||!!document.querySelector('#rhGameCanvas'),'DOM'],
 ['Главный интерфейс',()=>!!$('rhQuestTrack')&&!!$('rhMiniMap'),'DOM'],
 ['Диалоговое окно',()=>typeof window.rebornQuestPortrait==='function','DOM'],
 ['Обновление сюжета',()=>typeof window.rebornRefreshStory==='function','Live'],
 ['Обновления ресурсов',()=>!!window.rebornHotRuntime,'Live'],
 ['Сюжетные данные',async()=>{const r=await fetch('./story-chapters.json?test='+Date.now(),{cache:'no-store'});if(!r.ok)return false;const d=await r.json();return Array.isArray(d.chapterThree)&&d.chapterThree.length>=10},'Quest'],
 ['Затонувшее святилище',()=>document.body.classList.contains('reborn-playing')?(!!$('rebornSanctuaryGate')?true:{status:'pending',details:'Кнопка ещё не создана игровым циклом'}):{status:'pending',details:'Войдите персонажем в игровой мир'},'World'],
 ['Режим авто',()=>document.body.classList.contains('reborn-playing')?(typeof window.rebornStartAuto==='function'||typeof window.rebornAutoBattle==='boolean'?true:{status:'pending',details:'Управление автобоем не обнаружено в текущей сессии'}):{status:'pending',details:'Проверяется после входа персонажа'},'Combat'],
 ['Иконки наград',()=>!!document.querySelector('.rh-wallet'),'UI'],
 ['Счётчик смертей и убийств',()=>!!window.rebornMetrics,'Stats']
];
const results=[];
let root;
function ui(){
 if(root)return root;
 root=document.createElement('section');root.id='rebornDiagnostics';
 root.style.cssText='position:fixed;inset:0;z-index:999999;background:#07121be8;display:flex;align-items:center;justify-content:center;padding:12px;color:#e7e3d1;font:14px system-ui;pointer-events:auto';
 root.innerHTML='<div style="width:min(580px,96vw);max-height:90vh;overflow:auto;background:#142630;border:1px solid #6aa79f;border-radius:14px;padding:16px"><header style="display:flex;justify-content:space-between;align-items:center;gap:12px"><strong style="font-size:18px">AshRealm · Диагностика</strong><button id="rdClose" style="padding:8px">Закрыть</button></header><p style="color:#b9c9c7">Без изменения героя, уровня, предметов или заданий.</p><div id="rdStats" style="padding:10px;background:#20343e;border-radius:8px;margin-bottom:12px"></div><div id="rdResults" style="display:grid;gap:7px"></div><footer style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px"><button id="rdRun" style="padding:10px">Запустить проверки</button><button id="rdStoryTest" style="padding:10px">Тест мага и сюжетки</button><button id="rdEnterGame" style="padding:10px">Войти в игру</button><button id="rdCopy" style="padding:10px">Скопировать отчёт</button><button id="rdDownload" style="padding:10px">Сохранить JSON</button></footer></div>';
 document.body.appendChild(root);
 $('rdClose').onclick=()=>{root.remove();root=null};
 $('rdRun').onclick=run;
 $('rdStoryTest').onclick=()=>{root.remove();root=null;if(window.rebornStoryTest?.open)window.rebornStoryTest.open();else alert('Тестировщик ещё загружается. Обновите страницу.')};
 $('rdEnterGame').onclick=()=>{root.remove();root=null;history.replaceState(null,'',location.pathname);};
 $('rdCopy').onclick=()=>navigator.clipboard?.writeText(JSON.stringify(report(),null,2)).catch(()=>{});
 $('rdDownload').onclick=()=>{const blob=new Blob([JSON.stringify(report(),null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='ashrealm-diagnostics.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
 return root;
}
function report(){return {version:2,metrics:window.rebornMetrics?.read()||null,createdAt:new Date().toISOString(),page:location.pathname,results:results.slice(),summary:{passed:results.filter(r=>r.status==='pass').length,failed:results.filter(r=>r.status==='fail').length,pending:results.filter(r=>r.status==='pending').length}}}
async function run(){
 ui();results.length=0;const metrics=window.rebornMetrics?.read();const stats=$('rdStats');if(stats)stats.textContent=metrics?'Статистика героя: смертей '+metrics.deaths+' · убийств '+metrics.kills+' · заданий завершено '+metrics.quests:'Статистика героя ещё загружается';const out=$('rdResults');out.textContent='Проверяем…';
 for(const [name,fn,category] of tests){
  let status='fail',details='';
  try{const result=await Promise.resolve(fn());if(result&&typeof result==='object'){status=result.status||'pending';details=result.details||''}else status=result?'pass':'fail'}catch(e){details=String(e.message||e)}
  results.push({name,category,status,details});
  out.replaceChildren(...results.map(r=>{const el=document.createElement('div');el.style.cssText='padding:9px;background:#20343e;border-radius:7px';el.textContent=(r.status==='pass'?'✓ ':r.status==='pending'?'◷ ':'✕ ')+r.name+(r.details?' — '+r.details:'');return el}));
 }
 const summary=document.createElement('p');summary.textContent='Пройдено: '+results.filter(r=>r.status==='pass').length+' / '+results.length+'; ожидают входа: '+results.filter(r=>r.status==='pending').length+'. Это диагностические проверки, не прохождение боёв.';out.appendChild(summary);
 window.dispatchEvent(new CustomEvent('ashrealm:diagnostics',{detail:report()}));
 return report();
}
window.rebornDiagnostics={open:()=>ui(),run,report};
if(new URLSearchParams(location.search).get('diagnostics')==='1')addEventListener('load',()=>{setTimeout(()=>{if(new URLSearchParams(location.search).get('diagnostics')==='1')run()},1800)},{once:true});
})();