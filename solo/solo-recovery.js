// AshRealm online rebornPotionValues/rebornUsePotion (main:index.html at
// 2e19bdffd28428596f37f19f76e1cd81036dc9b0), without server receipts.
export const RECOVERY_COOLDOWN_MS=1000;

export function recoveryValues(level,potionEfficiency=0){
 const n=Math.max(1,Number(level)||1)-1;
 const factor=1+Math.max(0,Number(potionEfficiency)||0)/100;
 return {hp:Math.round((50+5*n)*factor),mp:Math.round((30+3*n)*factor)};
}

// Compute the consumable result without mutating a save; the caller commits
// inventory, resource change and cooldown together in the local transaction.
export function recoveryResult({hp,maxHp,mp,maxMp,level,stock,readyAt},now,potionEfficiency=0){
 if(hp<=0||stock<=0||now<readyAt)return null;
 const values=recoveryValues(level,potionEfficiency);
 const healed=Math.max(0,Math.min(values.hp,maxHp-hp));
 const restored=Number.isFinite(mp)&&Number.isFinite(maxMp)
  ?Math.max(0,Math.min(values.mp,maxMp-mp)):0;
 if(!healed&&!restored)return null;
 return {stock:stock-1,hp:hp+healed,mp:restored?mp+restored:mp,healed,restored,readyAt:now+RECOVERY_COOLDOWN_MS};
}

export const RECOVERY_THRESHOLDS=Object.freeze({hp:60,mp:30});
const percentLimit=(n,fallback)=>typeof n==='number'&&Number.isFinite(n)?Math.min(100,Math.max(0,n)):fallback;
export function recoveryAutoSettings(config){
 return {enabled:config?.enabled===true,
  hp:percentLimit(config?.hp,RECOVERY_THRESHOLDS.hp),
  mp:percentLimit(config?.mp,RECOVERY_THRESHOLDS.mp)};
}
export function shouldAutoRecover(resources,settings){
 const {hp,maxHp,mp,maxMp,stock}=resources,{enabled,hp:h,mp:m}=settings;
 return enabled&&stock>0&&hp>0&&(
  (maxHp>0&&hp/maxHp*100<h)||(Number.isFinite(mp)&&maxMp>0&&mp/maxMp*100<m)
 );
}
