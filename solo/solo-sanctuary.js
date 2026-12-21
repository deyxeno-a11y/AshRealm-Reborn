// Offline copy of main index.html and sanctuary-trial.js at 2e19bdffd28428596f37f19f76e1cd81036dc9b0.
// The gate and seals retain their original relative layout, projected into Solo's existing overworld.
import {STORY} from './solo-story.js';
export const SANCTUARY_GATE=Object.freeze({x:2200,y:1310});
export const SEAL_DISTANCE=195*.65;
export const SANCTUARY_SEALS=Object.freeze([
 {"name":"Память","x":2044,"y":1219,"color":"#7fe2cc","lines":["Печать Памяти пробуждается. Вода отражает лица семерых пропавших.","Шёпот повторяет: «Седьмой вошёл прежде первого»."]},
 {"name":"Отречение","x":2324,"y":1238,"color":"#d6b5fa","lines":["Печать Отречения вспыхивает фиолетовым огнём.","«Чтобы закрыть врата, хранитель должен отказаться от того, что принадлежит ему по праву»."]},
 {"name":"Имя","x":2200,"y":1408,"color":"#f5d28c","lines":["Печать Имени оживает. На камне проступает имя героя, написанное двадцать лет назад.","Из глубины доносится тяжёлый удар. Утонувший хранитель услышал зов."]}
]);
export const SANCTUARY_LOCKED=Object.freeze(["На камне проступают три угасшие печати. За ними слышен шум воды и далёкий голос.","Врата не отвечают. Сначала заверши расследование с Элианой и Арденом."]);
export const SANCTUARY_AFTERMATH=Object.freeze([
 {"name":"Голос из глубины","portrait":"◈","text":"Вода отступает от алтаря. Под каменными плитами обнаруживается лестница, которой не было на древних картах."},
 {"name":"Элиана · Хранительница Эшгарда","portrait":"👩","text":"«Ты слышишь меня? Печати погасли одновременно. Это невозможно… если только хранитель не признал тебя». Голос Элианы дрожит в магическом кристалле."},
 {"name":"Арден · Наставник","portrait":"🧙","text":"«Не трогай надпись. Седьмое Имя — не титул. Это имя того, кто однажды закрыл врата изнутри. И теперь камень отвечает тебе». "},
 {"name":"Неизвестный","portrait":"◉","text":"«Ты пришёл поздно. Шестеро уже вспомнили. Осталось только одно имя — твоё». Голос исчезает, оставляя на алтаре знак расколотой короны."},
 {"name":"Глава III · След","portrait":"✧","text":"Новое задание: вернуться к Ардену и расспросить его о расколотой короне. Продолжение истории будет открыто в следующем обновлении."}
]);
export function sanctuaryUnlocked(state){
 return state.storyTrack==='online'&&Number.isSafeInteger(state.quest)&&state.quest>=STORY.length;
}
export function sealsAwake(state){
 return Number.isSafeInteger(state.sanctuarySeals)?Math.max(0,Math.min(3,state.sanctuarySeals)):0;
}
export function awakenSeal(state,index,x,y){
 const seal=SANCTUARY_SEALS[index];
 if(!sanctuaryUnlocked(state)||index!==sealsAwake(state)||!seal||!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x-seal.x,y-seal.y)>SEAL_DISTANCE)return false;
 state.sanctuarySeals=index+1;return true;
}
export function guardianAvailable(state){
 return sanctuaryUnlocked(state)&&sealsAwake(state)===3&&!state.sanctuaryGuardian;
}
export function beginGuardian(state){
 return guardianAvailable(state)?{hp:100,player:100,turn:0,result:'fighting',text:'Три печати погасли. Из воды поднимается древний страж.'}:null;
}
export function guardianAction(trial,action){
 if(!trial||trial.result!=='fighting'||!['attack','spell','defend'].includes(action))return trial;
 const turn=trial.turn+1;
 const hp=Math.max(0,trial.hp-(action==='spell'?19:action==='attack'?13:0));
 if(!hp)return {...trial,hp,turn,result:'victory',text:'Утонувший хранитель повержен. В глубине святилища пробудилось Седьмое Имя.'};
 const player=Math.max(0,trial.player-(action==='defend'?5:turn%3===0?27:14));
 const text=player===0?'Хранитель победил. Испытание можно повторить.':action==='defend'?'Ты поднял защитный барьер.':action==='spell'?'Магический удар рассёк водяную броню.':'Удар расколол древний камень.';
 return {hp,player,turn,result:player===0?'defeat':'fighting',text};
}
export function drawSanctuarySeals(ctx,n,now){
  const t=now*.001;
  ctx.save();
  for(let i=0;i<SANCTUARY_SEALS.length;i++){
    const seal=SANCTUARY_SEALS[i],active=i<n,ready=i===n;
    ctx.translate(seal.x,seal.y);
    ctx.globalAlpha=active?0.9:ready?0.85:0.35;
    ctx.strokeStyle=seal.color;
    ctx.shadowColor=seal.color;
    ctx.shadowBlur=active?24:ready?18:0;
    ctx.lineWidth=4;
    ctx.beginPath();ctx.ellipse(0,0,62,35,0,0,Math.PI*2);ctx.stroke();
    ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(0,0,44,24,0,t*.35,t*.35+Math.PI*1.8);ctx.stroke();
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3+t*(ready?.2:0),x=Math.cos(a)*52,y=Math.sin(a)*29;
      ctx.fillStyle=seal.color;ctx.fillRect(x-3,y-3,6,6);
    }
    ctx.shadowBlur=0;ctx.fillStyle=active?'#a4e8cb':'#e8ddc5';
    ctx.font='bold 19px Georgia';ctx.textAlign='center';
    ctx.fillText((active?'✓ ':'')+seal.name,0,-52);
    ctx.translate(-seal.x,-seal.y);
  }
  ctx.restore();
}
