// Shared online renderer and melee timings from index.html, 2e19bdffd28428596f37f19f76e1cd81036dc9b0.
import {forestDefinition} from './solo-forest.js';
export const LATE_MELEE=Object.freeze({stop:48,startRange:50,hitRange:75,windupMs:408,cooldownMs:1800,chaseSpeed:115});
export function stepLateMelee(enemy,hero,now,engaged){
 if(enemy.hp<=0||!engaged){enemy.biteAt=0;enemy.biteHit=false;return 0;}
 const rule=LATE_MELEE,distance=Math.hypot(hero.x-enemy.x,hero.y-enemy.y);
 if(distance<=rule.startRange&&(!enemy.biteAt||now-enemy.biteAt>=rule.cooldownMs)){
  enemy.biteAt=now;enemy.biteHit=false;enemy.dir=hero.x>=enemy.x?1:-1;
 }
 if(!enemy.biteAt||enemy.biteHit||now-enemy.biteAt<rule.windupMs)return 0;
 enemy.biteHit=true;
 return distance<=rule.hitRange?enemy.damage:0;
}
export function drawHuntEnemy(c,e,t,now=performance.now()){
 const def=forestDefinition(e.kind);if(!def)return;
 const type=e.kind,dir=e.dir||1,dead=e.hp<=0,fall=dead?Math.min(1,(now-(e.deathAt||now))/650):0,hit=Math.max(0,1-(now-(e.hitAt||-10000))/250),age=now-(e.biteAt||-10000),atk=age>=0&&age<850?Math.sin(Math.PI*age/850):0,step=e.moving?Math.sin(t*(e.walking?6:12)+e.homeX*.03):0;
 const colors={thorn:['#8f9d58','#344c2a','#d6d095'],bog:['#919968','#374a45','#e4e3aa'],crypt:['#cec6a9','#625d4f','#9be5bb'],cinder:['#94636b','#35283a','#e68fc3'],crystal:['#9fbabf','#3b5968','#d0f4ee'],wraith:['#8db0c8','#32465d','#b6e4ef'],knight:['#a5988a','#342e38','#f1a282'],sentinel:['#b5a77e','#5b5543','#baf0a7']}[type];
 const [light,dark,accent]=colors;
 const scale=type==='sentinel'?.95:type==='crystal'?.82:type==='bog'?.78:type==='knight'?.79:.76;
 function shape(points,a=light,b=dark,stroke='#20251f'){const g=c.createLinearGradient(-25,-65,25,4);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.strokeStyle=stroke;c.lineWidth=1.5;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();c.stroke()}
 function line(points,col,w=2){c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
 function ellipse(x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill()}
 function glow(x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
 function limb(x,y,kx,ky,ex,ey,w,col=light){line([[x,y],[kx,ky],[ex,ey]],'#202722',w+3);line([[x,y],[kx,ky],[ex,ey]],dark,w);line([[x-1,y-1],[kx-1,ky-1],[ex-1,ey-1]],col,Math.max(2,w*.5));ellipse(kx,ky,w*.4,w*.4,col)}
 function shard(x,y,h,w){shape([[x-w,y],[x-w*.6,y-h*.6],[x,y-h],[x+w*.7,y-h*.45],[x+w,y]],'#d0ebeb','#496c78','#6d9da7');line([[x,y-h],[x+1,y-3]],'#e4f5ed',1.2)}
 c.save();c.translate(e.x,e.y);c.scale(dir*scale,scale);c.globalAlpha=1-fall;
 ellipse(0,2,type==='bog'||type==='crystal'?44:32,9,'#101b1988');
 c.rotate(-fall*1.3);c.translate(atk*10-hit*7,-Math.abs(step)*2);
 if(type==='thorn'){
   for(let j=0;j<4;j++){const x=(j-1.5)*12,k=step*(j%2?1:-1)*9;limb(x,-25,x+k,-10,x+k*1.5,1,8,'#938852');line([[x+k*1.5,1],[x+k*1.5-8,4],[x+k*1.5+5,3]],'#a9a16a',3)}
   shape([[-27,-45],[-17,-72],[10,-76],[29,-51],[22,-21],[-10,-16],[-22,-26]],'#9a9063','#4b5636');
   for(let j=0;j<5;j++){const x=-23+j*11;shape([[x,-53],[x-6,-76-j%2*9],[x+4,-65],[x+9,-49]],'#a6b473','#50623b')}
   for(const d of [-1,1]){const ex=d*35+atk*12,ey=-24-atk*12;limb(d*20,-49,ex,-38,ex+9*d,ey,10,'#a39160');for(let j=0;j<3;j++)line([[ex+9*d,ey],[ex+(15+j*3)*d,ey-7+j*6]],'#d8c883',3)}
   shape([[-8,-66],[16,-70],[30,-54],[21,-37],[3,-39]],'#a7a16a','#4a5035');ellipse(16,-55,4,3,accent);glow(16,-55,9,'#b3e184');
 }
 else if(type==='bog'||type==='crystal'){
   const crystal=type==='crystal';for(let j=0;j<4;j++){const x=-27+j*17,st=step*(j%2?1:-1)*11;limb(x,-21,x+st,-9,x+st+7,1,crystal?10:8);line([[x+st+7,1],[x+st+15,2]],accent,2.5)}
   shape([[-45,-22],[-35,-45],[-16,-58],[12,-54],[33,-35],[28,-13],[0,-11],[-28,-12]],light,dark);
   shape([[-40,-31],[-62,-36],[-70,-26],[-53,-21]],light,dark);
   if(crystal){for(let j=0;j<5;j++)shard(-34+j*14,-45,17+(j%3)*9,8);shard(29,-34,27,8)}else for(let j=0;j<5;j++)ellipse(-29+j*13,-36-(j%2)*10,10,7,'#67775a');
   shape([[17,-39],[35,-46],[53,-29],[51,-16],[29,-14],[19,-23]],light,dark);
   shape([[37,-24],[54,-20],[48,-12],[31,-15]],'#aaa68a','#504f3a');ellipse(40,-32,4,3,accent);glow(40,-32,8,accent);if(atk>.25){for(let j=0;j<3;j++)line([[49-j*5,-19],[47-j*5,-12]],'#e9e2bf',2)}
 }
 else if(type==='wraith'){
   const bob=Math.sin(t*3)*5;c.translate(0,-19+bob);glow(0,-37,55,'#739dbb');c.globalAlpha=(1-fall)*.88;
   shape([[-26,-42],[-17,-66],[0,-79],[20,-62],[28,-41],[22,-12],[11,7],[2,-4],[-8,13],[-21,-3],[-24,5]],'#a9c3d0','#34485f','#a3c4d2');
   shape([[-15,-59],[-4,-68],[12,-61],[15,-43],[1,-32],[-13,-43]],'#172634','#0e1a27','#6b98ae');ellipse(-4,-52,3,2,accent);ellipse(9,-52,3,2,accent);
   for(const d of [-1,1]){line([[d*21,-42],[d*(34+atk*8),-24],[d*(40+atk*5),-40]],'#a8c9d7',6);glow(d*(40+atk*5),-40,14,accent)}
 }
 else {
   const skeleton=type==='crypt',caster=type==='cinder',knight=type==='knight',guardian=type==='sentinel';
   for(const d of [-1,1]){const k=d*step*9;limb(d*9,-28,d*12+k,-13,d*12+k*1.3,0,guardian?12:knight?10:7);shape([[d*12+k*1.3-6,-4],[d*12+k*1.3+9,-4],[d*12+k*1.3+12,2],[d*12+k*1.3-7,2]],light,dark)}
   if(caster){shape([[-19,-50],[16,-50],[21,-23],[29,0],[6,-7],[0,-3],[-22,0],[-18,-24]],'#89545c','#352437');line([[-16,-40],[-19,-8],[-2,-12],[24,-3]],'#b78774',2)}
   else if(skeleton){limb(0,-58,0,-43,0,-27,8);for(let j=0;j<4;j++){line([[-14+j,-51+j*5],[0,-47+j*5],[14-j,-51+j*5]],light,4)}shape([[-12,-28],[-9,-38],[10,-38],[14,-28],[0,-20]],light,dark)}
   else {shape([[-22,-59],[20,-61],[29,-45],[17,-24],[-16,-24],[-28,-42]],light,dark);shape([[-12,-58],[12,-58],[16,-34],[0,-25],[-15,-34]],guardian?'#c0b48a':'#a69a93',dark);line([[-12,-50],[0,-40],[12,-50]],accent,2)}
   for(const d of [-1,1]){const handX=d*25+(d===1?atk*18:0),handY=-22-(d===1?atk*23:0);limb(d*17,-50,d*23,-37,handX,handY,guardian?13:knight?10:6);
     if(d===1){c.save();c.translate(handX,handY);c.rotate(-.6+atk*1.7);if(caster){line([[0,11],[0,-40]],'#9d8166',5);shape([[-9,-40],[0,-55],[9,-40],[0,-30]],'#c9a4d4','#5d476d');glow(0,-43,16,accent)}else if(guardian){shape([[-9,-15],[12,-13],[15,9],[-10,11]],light,dark);line([[-6,-5],[5,-5],[5,4]],accent,2)}else{shape([[-4,4],[4,4],[6,-29],[0,-46],[-6,-29]],knight?'#c4bbb2':'#d3c7a5','#514849');line([[-10,2],[10,2]],'#ad986b',4)}c.restore()}
     else if(knight){shape([[handX-12,handY-21],[handX+11,handY-21],[handX+9,handY+5],[handX,handY+13],[handX-10,handY+5]],'#7f7269','#413b40');line([[handX,handY-14],[handX,handY+5]],accent,2)}
   }
   if(caster){shape([[-17,-63],[-7,-83],[7,-80],[18,-62],[11,-48],[-11,-48]],'#8e666d','#352737');shape([[-9,-65],[7,-66],[11,-50],[-8,-50]],'#202331','#14131f');ellipse(-4,-58,2.5,1.8,accent);ellipse(7,-58,2.5,1.8,accent)}
   else if(skeleton){shape([[-10,-73],[-5,-82],[10,-80],[17,-69],[12,-57],[6,-51],[-7,-54],[-13,-64]],light,dark);ellipse(-4,-68,4,3,'#161d1b');ellipse(8,-67,4,3,'#161d1b');ellipse(8,-67,1.4,1.4,accent);for(let j=0;j<4;j++)line([[-5+j*4,-56],[-5+j*4,-52]],dark,1)}
   else {shape([[-15,-76],[-7,-88],[11,-88],[19,-76],[15,-52],[-13,-52]],light,dark);shape([[-12,-69],[15,-69],[13,-59],[-9,-59]],'#1c2425','#101718');line([[-4,-65],[12,-65]],accent,3);if(guardian){glow(4,-66,12,accent);line([[-19,-55],[-26,-65],[-29,-43]],accent,3)}else shape([[-8,-86],[1,-98],[9,-87]],'#b1a49b','#4d4146')}
 }
 c.restore();
 if(def.ranged&&e.shot&&age>=100&&age<=460&&!dead){const u=Math.min(1,(age-100)/308),x=e.x+(e.shot.x-e.x)*u,y=e.y-35+(e.shot.y-e.y+17)*u;c.save();const g=c.createRadialGradient(x,y,0,x,y,14);g.addColorStop(0,accent);g.addColorStop(1,accent+'00');c.fillStyle=g;c.fillRect(x-14,y-14,28,28);c.fillStyle=accent;c.beginPath();c.arc(x,y,4,0,7);c.fill();c.restore()}
 if(!dead&&!e.preview){const w=78,yy=e.y-(type==='knight'||type==='sentinel'?78:70);c.save();c.fillStyle='#161b1c';c.fillRect(e.x-w/2,yy,w,4);c.fillStyle='#c85a55';c.fillRect(e.x-w/2,yy,w*Math.max(0,e.hp/e.maxHp),4);c.font='11px Georgia';c.textAlign='center';c.fillStyle='#ead7b0';c.shadowColor='#121914';c.shadowBlur=3;c.fillText(e.name+' · '+e.level+' ур.',e.x,yy-6);c.restore()}
}
