// The Solo crypt persists only earned rewards and lockout; abandoned runs restart.
export const CRYPT=Object.freeze({
 name:'Склеп Пепла',level:10,cooldown:20*60*1000,gold:100,xp:120
});
const waves=[
 [{id:'watcher-1',name:'Пепельный часовой',x:385,y:205,max:58,damage:7},
  {id:'watcher-2',name:'Пепельный часовой',x:575,y:205,max:58,damage:7}],
 [{id:'ash-guard',name:'Страж пепельного алтаря',x:480,y:180,max:220,damage:11,boss:true}]
];

export function cryptAccess(hero,now){
 if(!(hero.level>=CRYPT.level))return {ok:false,reason:'level'};
 const remaining=Math.max(0,(Number.isFinite(hero.cryptReadyAt)?hero.cryptReadyAt:0)-now);
 return remaining?{ok:false,reason:'cooldown',remaining}:{ok:true};
}

export function beginCrypt(hero,now){
 if(!cryptAccess(hero,now).ok)return null;
 return {wave:0,defeated:new Set(),complete:false};
}

export function cryptWave(run){
 return waves[run.wave].map(enemy=>({...enemy,hp:enemy.max,type:enemy.boss?'crypt-boss':'crypt-watch',homeX:enemy.x,homeY:enemy.y,aggroUntil:0}));
}

export function creditCryptDefeats(hero,run,defeated,now){
 if(run.complete)return 'none';
 const expected=waves[run.wave];
 for(const enemy of defeated)if(enemy.hp===0&&expected.some(e=>e.id===enemy.id))run.defeated.add(enemy.id);
 if(!expected.every(enemy=>run.defeated.has(enemy.id)))return 'none';
 if(run.wave+1<waves.length){run.wave++;run.defeated.clear();return 'wave';}
 run.complete=true;
 hero.cryptReadyAt=now+CRYPT.cooldown;
 hero.gold+=CRYPT.gold;
 hero.xp+=CRYPT.xp;
 return 'complete';
}
