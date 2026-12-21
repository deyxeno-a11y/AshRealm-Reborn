// Port of newcomer-rewards.js from online main 2e19bdffd28428596f37f19f76e1cd81036dc9b0.
// Calendar and amounts are unchanged; Solo saves the claim and wallet together locally.
export const NEWCOMER_REWARDS=Object.freeze(Array.from({length:30},(_,i)=>Object.freeze({
 day:i+1,
 gold:100+i*25+([6,13,20].includes(i)?300:0)+(i===29?1200:0),
 xp:80+i*35+(i===29?1500:0)
})));
const kyivDate=new Intl.DateTimeFormat('en-GB',{
 timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'
});
export function newcomerDay(now){
 const p=Object.fromEntries(kyivDate.formatToParts(now).map(({type,value})=>[type,value]));
 return new Date(Date.UTC(+p.year,+p.month-1,+p.day-(+p.hour<5?1:0))).toISOString().slice(0,10);
}
export function newcomerStatus(hero,now){
 const today=newcomerDay(now);
 const claimed=Math.min(30,Math.max(0,Math.trunc(Number(hero.newcomer?.claimed)||0)));
 const reward=NEWCOMER_REWARDS[claimed]||null;
 return {today,claimed,reward,ready:!!reward&&hero.newcomer?.last!==today};
}
export function claimNewcomer(hero,now){
 const {today,claimed,reward,ready}=newcomerStatus(hero,now);
 if(!ready)return null;
 hero.newcomer={claimed:claimed+1,last:today};
 hero.gold+=reward.gold;
 hero.xp+=reward.xp;
 return reward;
}
