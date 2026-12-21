// Model and slam rules from online index.html at 2e19bdffd28428596f37f19f76e1cd81036dc9b0.
export const GOLEM_SLAM=Object.freeze({radius:100,castMs:800,cooldownMs:9000,damage:18,stunMs:1000});
export const BEAR_SLAM=Object.freeze({...GOLEM_SLAM,damage:25,stunMs:1500});
export function stepGolemSlam(enemy,hero,now,engaged,roll=Math.random){
 if(enemy.hp<=0||!engaged){enemy.slam=null;return null;}
 const rule=enemy.type==='bear'?BEAR_SLAM:GOLEM_SLAM,distance=Math.hypot(hero.x-enemy.x,hero.y-enemy.y);
 if(!enemy.slam&&distance<rule.radius&&now>=(enemy.nextSlam||0)){
  enemy.slam={start:now};enemy.nextSlam=now+rule.cooldownMs;
 }
 if(!enemy.slam)return null;
 if(now-enemy.slam.start<rule.castMs)return {casting:true};
 enemy.slam=null;
 if(distance>=rule.radius)return {miss:true};
 return {damage:rule.damage,stunUntil:roll()*100>=(hero.stunResist||0)?now+rule.stunMs:0};
}
export function drawGolem(ctx,e,t){const now=performance.now(),dead=e.hp<=0,fall=dead?Math.min(1,(now-(e.deathAt||now))/650):0,hit=Math.max(0,1-(now-(e.hitAt||0))/280),a=e.biteAt?Math.max(0,1-Math.abs((now-e.biteAt)/425-1)):0,slam=e.slam?Math.min(1,(now-e.slam.start)/800):0;ctx.save();ctx.translate(e.x,e.y);if(e.slam&&!dead){ctx.strokeStyle='#e3b06a';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,100,65,0,0,7);ctx.stroke();ctx.fillStyle='#dba65a22';ctx.fill();}ctx.scale((e.dir||1)*.65,.65);ctx.globalAlpha=1-fall;ctx.fillStyle='#17201b88';ctx.beginPath();ctx.ellipse(0,0,37,10,0,0,7);ctx.fill();ctx.rotate(fall*1.3);ctx.translate(-hit*7,0);function rock(x,y,w,h){const g=ctx.createLinearGradient(x-w/2,y-h/2,x+w/2,y+h/2);g.addColorStop(0,'#b6b7aa');g.addColorStop(.42,'#777e77');g.addColorStop(1,'#343c3c');ctx.fillStyle=g;ctx.strokeStyle='#303a38';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-w*.38,y-h*.5);ctx.lineTo(x+w*.25,y-h*.5);ctx.lineTo(x+w*.5,y-h*.18);ctx.lineTo(x+w*.4,y+h*.4);ctx.lineTo(x-w*.2,y+h*.5);ctx.lineTo(x-w*.5,y+h*.15);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle='#c4c8b455';ctx.beginPath();ctx.moveTo(x-w*.38,y-h*.5);ctx.lineTo(x-w*.15,y-h*.1);ctx.lineTo(x+w*.25,y-h*.5);ctx.stroke();}for(const d of [-1,1]){const step=e.moving?Math.sin(t*6+d)*8:0;rock(d*15,-22+step,25,35);rock(d*18, -4+step,30,14);}rock(0,-51,52,48);for(const d of [-1,1]){ctx.save();ctx.translate(d*29,-65);ctx.rotate(d*(a*.9+Math.sin(slam*Math.PI)*1.7));rock(0,0,29,28);rock(d*4,22,24,30);rock(d*5,38,30,24);ctx.restore();}rock(0,-87,35,30);ctx.shadowColor='#7ce4ff';ctx.shadowBlur=9;ctx.strokeStyle='#9eeaff';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(0,-65);ctx.lineTo(9,-53);ctx.lineTo(0,-41);ctx.lineTo(-9,-53);ctx.closePath();ctx.stroke();ctx.fillStyle='#b4f5ff';ctx.fillRect(-10,-89,7,3);ctx.fillRect(3,-89,7,3);ctx.restore();if(!dead&&!e.preview){ctx.save();ctx.font='12px Georgia';ctx.textAlign='center';ctx.fillStyle='#e7d8b6';ctx.fillText(e.name+' · 5 ур.',e.x,e.y-76);ctx.restore();}}
