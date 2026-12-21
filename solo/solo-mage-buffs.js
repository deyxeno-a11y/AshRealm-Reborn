// Online mage skill "Печать пламени": +10% magic damage for five minutes.
// Uses wall-clock timestamps so local save/reload preserves the buff.
export const FLAME_SEAL={id:'flame-seal',price:2000,cooldownMs:60000,durationMs:300000,damageMultiplier:1.10};
export function buyFlameSeal(state){
 if(state.flameSealLearned)return {ok:false,reason:'already-learned'};
 if(!Number.isSafeInteger(state.gold)||state.gold<FLAME_SEAL.price)return {ok:false,reason:'gold'};
 state.gold-=FLAME_SEAL.price;state.flameSealLearned=true;
 return {ok:true};
}
export function castFlameSeal(state,now=Date.now()){
 if(!state.flameSealLearned)return {ok:false,reason:'unlearned'};
 if(now<(state.flameSealCooldownUntil||0))return {ok:false,reason:'cooldown'};
 state.flameSealUntil=now+FLAME_SEAL.durationMs;
 state.flameSealCooldownUntil=now+FLAME_SEAL.cooldownMs;
 return {ok:true,until:state.flameSealUntil};
}
export function flameSealActive(state,now=Date.now()){return !!state.flameSealLearned&&now<(state.flameSealUntil||0);}
