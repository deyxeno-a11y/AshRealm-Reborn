// Model and root constants from online index.html at 2e19bdffd28428596f37f19f76e1cd81036dc9b0.
export const SPIRIT_ROOT=Object.freeze({range:180,radius:42,castMs:650,cooldownMs:8000,damage:14,rootMs:900});
export function stepSpiritRoots(enemy,hero,now,engaged){
 if(enemy.hp<=0||!engaged){enemy.rootCast=null;return null;}
 const rule=SPIRIT_ROOT;
 if(!enemy.rootCast&&Math.hypot(hero.x-enemy.x,hero.y-enemy.y)<rule.range&&now>=(enemy.nextRoot||0)){
  enemy.rootCast={start:now,x:hero.x,y:hero.y};
  enemy.nextRoot=now+rule.cooldownMs;
 }
 if(!enemy.rootCast)return null;
 if(now-enemy.rootCast.start<rule.castMs)return {casting:true};
 const cast=enemy.rootCast;
 enemy.rootCast=null;
 return Math.hypot(hero.x-cast.x,hero.y-cast.y)<rule.radius
  ?{damage:rule.damage,rootUntil:now+rule.rootMs}:{miss:true};
}
export function drawSpirit(ctx,e,t){const now=performance.now(),dead=e.hp<=0,fall=dead?Math.min(1,(now-(e.deathAt||now))/650):0,hit=Math.max(0,1-(now-(e.hitAt||0))/280),swing=e.biteAt?Math.max(0,1-Math.abs((now-e.biteAt)/425-1)):0;ctx.save();ctx.translate(e.x,e.y);if(e.rootCast&&now-e.rootCast.start<650){const p=(now-e.rootCast.start)/650;ctx.strokeStyle='#a6d16c';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(e.rootCast.x-e.x,e.rootCast.y-e.y,42,25,0,0,7);ctx.stroke();for(let j=0;j<7;j++){const a=j*.9;ctx.beginPath();ctx.moveTo(e.rootCast.x-e.x+Math.cos(a)*42,e.rootCast.y-e.y+Math.sin(a)*25);ctx.lineTo(e.rootCast.x-e.x+Math.cos(a)*15,e.rootCast.y-e.y+Math.sin(a)*8-18*p);ctx.stroke();}}ctx.scale((e.dir||1)*.68,.68);ctx.globalAlpha=1-fall;ctx.fillStyle='#17251788';ctx.beginPath();ctx.ellipse(0,0,32,9,0,0,7);ctx.fill();ctx.rotate(fall*1.2);ctx.translate(-hit*6,Math.sin(t*3)*1.5);function bark(p,w){ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#30271d';ctx.lineWidth=w+3;ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.strokeStyle='#796044';ctx.lineWidth=w;ctx.stroke();ctx.strokeStyle='#a18b59';ctx.lineWidth=Math.max(1,w*.22);ctx.stroke();}for(const d of [-1,1]){const step=e.moving?Math.sin(t*9+d)*9:0;bark([[d*9,-30],[d*14+step,-12],[d*24+step,0]],9);bark([[d*15,-61],[d*29,-45-swing*22],[d*(37+swing*17),-26-swing*24]],10);bark([[d*29,-45-swing*22],[d*42,-48-swing*22]],4);}const g=ctx.createLinearGradient(-20,-80,20,-20);g.addColorStop(0,'#a18a58');g.addColorStop(.5,'#645136');g.addColorStop(1,'#332b20');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-18,-73);ctx.lineTo(15,-76);ctx.lineTo(23,-47);ctx.lineTo(9,-28);ctx.lineTo(-12,-28);ctx.lineTo(-24,-48);ctx.closePath();ctx.fill();bark([[-9,-34],[-5,-53],[-12,-70]],3);bark([[10,-40],[5,-60],[13,-73]],3);ctx.fillStyle='#526d32';for(let j=0;j<9;j++){ctx.beginPath();ctx.ellipse(Math.sin(j*2.4)*19,-78+Math.cos(j*2.4)*12,9,6,j,0,7);ctx.fill();}bark([[-9,-77],[-19,-94],[-29,-99]],5);bark([[10,-77],[20,-96],[29,-105]],5);ctx.fillStyle='#594832';ctx.beginPath();ctx.ellipse(0,-76,14,17,0,0,7);ctx.fill();ctx.shadowColor='#baff70';ctx.shadowBlur=9;ctx.fillStyle='#c6ff83';ctx.fillRect(-9,-79,5,3);ctx.fillRect(4,-79,5,3);ctx.restore();if(!dead&&!e.preview){ctx.save();ctx.font='12px Georgia';ctx.textAlign='center';ctx.fillStyle='#e7d8b6';ctx.fillText(e.name+' · 4 ур.',e.x,e.y-80);ctx.restore();}}
