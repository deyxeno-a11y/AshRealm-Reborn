// Appended chapters leave the existing numeric save stages unchanged.
export const CRYPT_CHAPTER=Object.freeze([
 {
  title:'Дозор под пеплом',npc:'Страж Рован',activity:'crypt',goal:1,
  text:'Достигни 10-го уровня, открой «Подземелья» и победи Стража пепельного алтаря. Затем доложи Ровану.',
  rewardGold:60,rewardXp:100,
  dialogue:[
   'Сегодня ночью под городом прозвенел колокол. Склеп запечатали много лет назад, а верёвку у колокола я срезал своими руками.',
   'Там остались два пепельных часовых и Страж у алтаря. Если заглянешь внутрь, посмотри, что охраняет Страж. Твоя победа не пропадёт, даже если вернёшься ко мне позже.'
  ]
 },
 {
  title:'Печать под пеплом',npc:'Элира',goal:0,
  text:'Расскажи Элире о знаке на пепельном алтаре.',
  rewardGold:30,rewardXp:50,
  dialogue:[
   'На алтаре вырезан круг с разрывом. Рован считает его трещиной, но это знак пути: так когда-то помечали запертые проходы.',
   'Страж умолк, но кто-то зажёг огонь по другую сторону печати. Я сверю этот знак со старой картой. Дальше лучше идти подготовленным.'
  ]
 }
]);

export function questProgress(hero,quest){
 if(!quest)return 0;
 if(quest.activity==='crypt'){
  // The first Solo release already persisted this timestamp only on a Warden kill.
  return Number.isFinite(hero.cryptReadyAt)&&hero.cryptReadyAt>0?1:0;
 }
 if(quest.item)return hero.inventory?.[quest.item]||0;
 if(quest.mob)return hero.questKills||0;
 return 0;
}
