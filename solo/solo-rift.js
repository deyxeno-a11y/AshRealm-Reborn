// One-player port of the live event in main index.html, commit 2e19bdffd28428596f37f19f76e1cd81036dc9b0.
import {addItem} from './solo-inventory.js';

export const RIFT_WAVES=Object.freeze([
 ['Пепельная гончая','wolf',160],['Осквернённый древень','spirit',220],
 ['Пепельный заклинатель','leprechaun',220],['Обсидиановый страж','golem',300],['Вестник разлома','bandit',350]
]);
export const RIFT_MS=Object.freeze({min:7200000,max:14400000,wave:42000,clear:2500,boss:210000,end:420000});
const RIFT_DAMAGE={wolf:5,spirit:9,leprechaun:17,golem:11,bandit:7,ashboss:20,ashcat:0};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const delay=roll=>RIFT_MS.min+roll()*(RIFT_MS.max-RIFT_MS.min);
export const riftAlive=run=>run?.mobs.filter(m=>m.hp>0)||[];
export function riftId(mob){return 'rift:'+mob.role+':'+mob.type;}

function spawn(run,name,type,hp,j,n,role='wave'){
 const a=j*2.399963,rad=role==='boss'?0:35+Math.sqrt((j+.5)/n)*130;
 const x=run.x+Math.cos(a)*rad,y=run.y+Math.sin(a)*rad;
 const enemy={name,type,kind:type,rift:true,role,x,y,homeX:x,homeY:y,hp,max:hp,maxHp:hp,damage:RIFT_DAMAGE[type],dir:1,level:8,seed:j*1.71+.8,aggroUntil:0};
 run.mobs.push(enemy);return enemy;
}

function nextWave(run){
 run.wave++;run.next=0;
 if(run.wave<=5){
  const [name,kind,hp]=RIFT_WAVES[run.wave-1],size=2*(run.wave+1);
  for(let i=0;i<size;i++)spawn(run,name,kind,hp,i,size);
  return 'Пепельное Сердце · Волна '+run.wave+'/5';
 }
 spawn(run,'Морграт, Пожиратель Сердца','ashboss',1800,0,1,'boss');
 return 'Морграт пробудился!';
}

export function riftHit(run,victim,roll=Math.random){
 if(!run||!victim.rift||victim.role!=='wave'||run.mobs.some(m=>m.role==='cat'&&m.hp>0)||roll()>=.01)return false;
 const cat=spawn(run,'Пузатый кот-сокровищник','ashcat',100,1,4,'cat');
 cat.x=cat.homeX=victim.x+35;cat.y=cat.homeY=victim.y+20;
 return true;
}

export function riftReward(state,mob){
 const qty=mob.role==='cat'?50:mob.role==='boss'?30:0;
 if(!qty)return 0;
 const inventory={...state.inventory};
 for(const id of ['leather','steel','cloth','wood'])addItem(inventory,id,qty);
 state.inventory=inventory;
 return qty;
}

function finish(state,now,roll,won){
 delete state.riftRun;state.riftNextAt=now+delay(roll);
 return {notice:won?'Пепельное Сердце уничтожено!':'Морграт забирает свою армию и исчезает.',changed:true};
}

function forestSkirmish(run,forest,now,frameNow){
 for(const e of run.mobs){
  if(e.role==='cat'||e.hp<=0||e.aggroUntil>frameNow||distance(e,run)>280||now<(e.npcNext||0))continue;
  let foe=null,best=220;
  for(const q of forest){
   if(q.rift||q.hp<=0||distance(q,run)>280)continue;
   const d=distance(e,q);
   if(d<best){best=d;foe=q;}
  }
  if(!foe)continue;
  if(best>52){
   const d=Math.min(8,best-48);e.x+=(foe.x-e.x)/best*d;e.y+=(foe.y-e.y)/best*d;e.dir=foe.x>=e.x?1:-1;e.npcNext=now+100;
  }else{
   e.npcNext=now+1800;e.biteAt=frameNow;e.biteHit=true;foe.hitAt=frameNow;
   foe.hp=Math.max(0,foe.hp-(e.role==='boss'?30:12));
   if(!foe.hp)foe.respawn=frameNow+(foe.respawnMs??5000);
   else if(!(foe.aggroUntil>frameNow)){
    foe.biteAt=frameNow;foe.biteHit=true;e.hitAt=frameNow;e.hp=Math.max(0,e.hp-7);
   }
  }
 }
}

function advanceBoss(run,boss,hero,now,frameNow){
 const phase=boss.hp<=boss.maxHp*.3?3:boss.hp<=boss.maxHp*.7?2:1;
 let notice='',damage=0;
 if(phase>(boss.phase||1)){
  boss.phase=phase;boss.nextFire=now+1000;
  notice=phase===2?'Морграт · Пепельное пробуждение!':'Морграт · Ярость Сердца!';
  for(let j=0;j<(phase===2?3:2);j++)spawn(run,'Пепельный прислужник','wolf',120,j,3,'add');
 }
 if(!hero||boss.aggroUntil<=frameNow){boss.fire=null;return {notice,damage};}
 if(!boss.fire&&distance(hero,boss)<300&&now>=(boss.nextFire||0)){
  const seq=(boss.castSeq||0)+1;boss.castSeq=seq;
  const mode=phase===1?'fire':phase===2?(seq%2?'fire':'slam'):['fire','slam','cross'][seq%3];
  boss.fire={start:now,x:mode==='slam'?boss.x:hero.x,y:mode==='slam'?boss.y:hero.y,mode,delay:mode==='slam'?1500:1200,r:mode==='slam'?115:75};
  boss.nextFire=now+(phase===1?6500:phase===2?5200:3900);
 }
 if(boss.fire&&now-boss.fire.start>=boss.fire.delay){
  const f=boss.fire,dx=Math.abs(hero.x-f.x),dy=Math.abs(hero.y-f.y);
  const hit=f.mode==='cross'?((dx<27&&dy<145)||(dy<27&&dx<145)):Math.hypot(dx,dy)<f.r;
  boss.fire=null;boss.impact={...f,start:now};
  if(hit)damage=f.mode==='slam'?32:f.mode==='cross'?38:24;
 }
 return {notice,damage};
}

// Date timestamps survive reload; combat animation timestamps still use the frame clock.
export function stepRift(state,{now,frameNow=0,spots,forest=[],hero=null,roll=Math.random}){
 if(!Number.isFinite(state.riftNextAt))state.riftNextAt=now+delay(roll);
 const run=state.riftRun;
 if(!run){
  if(now<state.riftNextAt||!spots.length)return {};
  const spot=spots[Math.floor(roll()*Math.min(8,spots.length))];
  state.riftRun={x:spot.x,y:spot.y,start:now,bossAt:now+RIFT_MS.boss,end:now+RIFT_MS.end,wave:0,next:0,mobs:[]};
  nextWave(state.riftRun);
  return {notice:'В лесу появился Пепельный разлом!',changed:true};
 }
 if(now>=run.end)return finish(state,now,roll,false);
 let notice='',damage=0;
 if(run.wave<6){
  if(now>=run.bossAt){while(run.wave<5)nextWave(run);notice=nextWave(run);}
  else if(!run.mobs.some(e=>e.role==='wave'&&e.hp>0)){
   if(!run.next)run.next=now+RIFT_MS.clear;
   else if(now>=run.next)notice=nextWave(run);
  }else if(run.wave<5&&now>=run.start+run.wave*RIFT_MS.wave)notice=nextWave(run);
 }
 forestSkirmish(run,forest,now,frameNow);
 const boss=run.mobs.find(m=>m.role==='boss'&&m.hp>0);
 if(run.wave===6&&!boss)return finish(state,now,roll,true);
 if(boss){
  const attack=advanceBoss(run,boss,hero,now,frameNow);
  notice=attack.notice||notice;damage=attack.damage;
 }
 return {notice,damage,changed:!!notice};
}

// Original canvas models from the online renderer.
function drawAshSpecial(ctx,e,t){const now=performance.now(),dead=e.hp<=0,fall=dead?Math.min(1,(now-(e.deathAt||now))/650):0;ctx.save();ctx.translate(e.x,e.y);ctx.scale(e.dir||1,1);ctx.globalAlpha=1-fall;ctx.rotate(fall);const cat=e.kind==='ashcat';function oval(x,y,rx,ry,a,b){const g=ctx.createRadialGradient(x-5,y-8,1,x,y,Math.max(rx,ry));g.addColorStop(0,a);g.addColorStop(1,b);ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill();}if(cat){oval(-5,-23,25,25,'#e9c47c','#80552d');oval(0,-18,19,19,'#fff0ca','#cfa46c');oval(10,-40,15,13,'#f8d69a','#9b6b39');oval(-17,-4,10,5,'#d9aa65','#80552d');oval(14,-4,10,5,'#d9aa65','#80552d');ctx.fillStyle='#b68a50';for(const x of [3,17]){ctx.beginPath();ctx.moveTo(x-6,-47);ctx.lineTo(x,-61);ctx.lineTo(x+6,-47);ctx.fill();}ctx.strokeStyle='#c28c48';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-18,-16);ctx.quadraticCurveTo(-38,-35,-30,-40);ctx.stroke();ctx.fillStyle='#ffe67b';ctx.fillRect(5,-42,3,3);ctx.fillRect(16,-42,3,3);ctx.fillStyle='#925e50';ctx.fillRect(11,-36,4,3);}else{const swing=e.biteAt?Math.max(0,1-Math.abs((now-e.biteAt)/425-1)):0;for(const d of [-1,1]){oval(d*24,-22,19,27,'#6b4b43','#241d20');oval(d*31,-4,25,12,'#59413b','#201b1d');}oval(0,-67,48,48,'#7d5142','#241c20');for(const d of [-1,1]){ctx.save();ctx.translate(d*43,-88);ctx.rotate(d*swing*1.1);oval(0,0,27,29,'#865648','#2d2021');oval(d*8,35,22,35,'#634039','#211a1c');oval(d*10,62,24,18,'#895142','#2a1c1d');ctx.restore();}oval(0,-119,28,28,'#795047','#231a1c');ctx.strokeStyle='#f99548';ctx.lineWidth=3;ctx.shadowColor='#ff632c';ctx.shadowBlur=9;for(const d of [-1,1]){ctx.beginPath();ctx.moveTo(d*9,-142);ctx.lineTo(d*25,-164);ctx.lineTo(d*34,-148);ctx.stroke();ctx.beginPath();ctx.moveTo(d*12,-100);ctx.lineTo(d*5,-78);ctx.lineTo(d*21,-60);ctx.lineTo(d*10,-40);ctx.stroke();}ctx.fillStyle='#ffe3a0';ctx.fillRect(-16,-124,10,4);ctx.fillRect(6,-124,10,4);}ctx.restore();if(!dead&&!e.preview){ctx.save();ctx.textAlign='center';ctx.font='bold 13px Georgia';ctx.fillStyle='#ffd59b';ctx.fillText(e.name,e.x,e.y-(cat?70:174));ctx.restore();}}
function drawAshHound(ctx,e,t){const now=performance.now(),dead=e.hp<=0,fall=dead?Math.min(1,(now-(e.deathAt||now))/650):0,hit=Math.max(0,1-(now-(e.hitAt||-9999))/280),bite=e.biteAt?Math.max(0,1-Math.abs((now-e.biteAt)/425-1)):0,step=e.moving?Math.sin(t*12):0;ctx.save();ctx.translate(e.x,e.y);ctx.scale((e.dir||1)*.68,.68);ctx.globalAlpha=1-fall;ctx.fillStyle='#150d0c88';ctx.beginPath();ctx.ellipse(0,0,48,12,0,0,7);ctx.fill();ctx.rotate(fall*.8);ctx.translate(-hit*7,0);function shape(p,a='#51413d',b='#18171b'){const g=ctx.createLinearGradient(0,-85,0,5);g.addColorStop(0,a);g.addColorStop(1,b);ctx.fillStyle=g;ctx.strokeStyle='#171216';ctx.lineWidth=1.8;ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();ctx.stroke();}function oval(x,y,rx,ry,a,b){const g=ctx.createRadialGradient(x-5,y-8,1,x,y,Math.max(rx,ry));g.addColorStop(0,a);g.addColorStop(1,b);ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill();}function crack(p){ctx.save();ctx.strokeStyle='#ff823d';ctx.shadowColor='#ff4a18';ctx.shadowBlur=6;ctx.lineWidth=1.7;ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();}ctx.strokeStyle='#30272a';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-35,-35);ctx.quadraticCurveTo(-65,-42+step*4,-58,-64);ctx.stroke();for(const [x,y,d] of [[-28,-27,-1],[22,-32,1],[-17,-22,1],[34,-27,-1]]){ctx.save();ctx.translate(x,y);ctx.rotate(step*d*.35);shape([[-10,-5],[10,-4],[7,13],[12,24],[5,29],[-12,28],[-6,19],[-11,9]]);crack([[-5,0],[1,9],[-2,17]]);ctx.restore();}oval(-10,-38,37,24,'#68514a','#211d22');oval(19,-43,26,29,'#70524a','#211b20');for(let j=0;j<5;j++){const x=-38+j*11;shape([[x,-52],[x+3,-70+(j%2)*5],[x+9,-54]],'#b29a83','#4a3531');}crack([[-35,-42],[-20,-48],[-12,-36],[2,-42],[10,-30]]);crack([[3,-61],[13,-50],[8,-41],[20,-32]]);for(const [i,x,y] of [[0,30,-65],[1,48,-44],[2,34,-85]]){ctx.save();ctx.translate(x+bite*(7+i*2),y+Math.sin(t*3+i*2)*2);ctx.rotate(Math.sin(t*2+i)*.07-bite*.12);shape([[-18,18],[-22,-8],[-11,-18],[9,-14],[15,8],[2,22]],'#59413d','#20191d');shape([[-15,-6],[-19,-24],[-5,-15],[6,-16],[12,-25],[14,-8],[22,0],[24,10],[8,15],[-9,9]],'#796058','#2a2024');ctx.save();ctx.translate(7,8);ctx.rotate(bite*.45);shape([[0,0],[17,1],[15,8],[1,9]],'#59413d','#1d171a');ctx.fillStyle='#f4d8a5';for(let k=0;k<3;k++){ctx.beginPath();ctx.moveTo(3+k*5,0);ctx.lineTo(5+k*5,-5);ctx.lineTo(7+k*5,0);ctx.fill();}ctx.restore();ctx.save();ctx.shadowColor='#ff5a18';ctx.shadowBlur=8;ctx.fillStyle='#ffb341';ctx.fillRect(6,-5,7,3);ctx.restore();crack([[-10,-9],[-5,0],[-9,7]]);for(let k=0;k<3;k++){const u=(t*.7+k/3+i*.2)%1;ctx.fillStyle='rgba(255,105,43,'+((1-u)*.45)+')';ctx.beginPath();ctx.arc(24+u*14,4-u*12,2+u*3,0,7);ctx.fill();}ctx.restore();}if(dead){for(let i=0;i<18;i++){const a=i*2.4;ctx.fillStyle=i%2?'#ff7c32':'#53413c';ctx.fillRect(Math.cos(a)*fall*65,-35+Math.sin(a)*fall*45,3,3);}}ctx.restore();if(!dead&&!e.preview){ctx.save();ctx.textAlign='center';ctx.font='12px Georgia';ctx.fillStyle='#f0b68d';ctx.fillText(e.name,e.x,e.y-79);ctx.restore();}}
function drawAshCaster(ctx,e,t){const now=performance.now(),dead=e.hp<=0,fall=dead?Math.min(1,(now-(e.deathAt||now))/650):0,age=now-(e.biteAt||0),cast=e.biteAt?Math.max(0,1-Math.abs(age/425-1)):0,hit=Math.max(0,1-(now-(e.hitAt||-9999))/280);ctx.save();if(e.shot&&age>=100&&age<408&&!dead){const u=(age-100)/308,x=e.x+(e.shot.x-e.x)*u,y=e.y-40+(e.shot.y-e.y+15)*u;const g=ctx.createRadialGradient(x,y,0,x,y,17);g.addColorStop(0,'#fff4bf');g.addColorStop(.3,'#ff9b38');g.addColorStop(1,'#ff391500');ctx.fillStyle=g;ctx.fillRect(x-17,y-17,34,34);}ctx.translate(e.x,e.y);ctx.scale((e.dir||1)*.68,.68);ctx.globalAlpha=1-fall;ctx.rotate(fall*.7);ctx.translate(-hit*5,0);function poly(p,a,b){const g=ctx.createLinearGradient(-28,-110,25,0);g.addColorStop(0,a);g.addColorStop(1,b);ctx.fillStyle=g;ctx.strokeStyle='#21151a';ctx.lineWidth=1.5;ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();ctx.stroke();}const sway=Math.sin(t*4)*2+(e.moving?Math.sin(t*11)*5:0);poly([[-20,-76],[18,-76],[15,-42],[31+sway,-3],[10,-9],[2,0],[-10,-7],[-30+sway,-2],[-16,-44]],'#643331','#17151e');poly([[-8,-68],[5,-68],[9,-13],[0,-5],[-8,-13]],'#a74732','#48202a');for(const d of [-1,1]){ctx.save();ctx.translate(d*17,-69);ctx.rotate(d*(.15+cast*.85));poly([[-8,-4],[9,-4],[14,29],[4,36],[-10,26]],'#733c39','#271b24');poly([[-5,26],[6,26],[7,36],[0,41],[-6,35]],'#ad7254','#49302b');if(d===1){ctx.strokeStyle='#594039';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(8,48);ctx.lineTo(8,-32);ctx.stroke();ctx.save();ctx.translate(8,-43+Math.sin(t*4)*3);ctx.shadowColor='#ff6b29';ctx.shadowBlur=12+cast*12;poly([[0,-12],[8,0],[0,13],[-8,0]],'#ffe3a0','#d34b22');ctx.restore();}ctx.restore();}poly([[-25,-76],[-18,-100],[0,-116],[17,-103],[25,-76],[9,-68],[-9,-68]],'#70413e','#211821');poly([[-13,-92],[0,-103],[13,-92],[11,-77],[0,-72],[-11,-77]],'#21171c','#08080d');ctx.save();ctx.shadowColor='#ff5829';ctx.shadowBlur=8;ctx.fillStyle='#ffb253';ctx.fillRect(-9,-88,6,3);ctx.fillRect(3,-88,6,3);ctx.restore();for(let j=0;j<8;j++){const u=(t*.35+j/8)%1;ctx.fillStyle='rgba(255,104,40,'+((1-u)*.6)+')';ctx.fillRect(Math.sin(j*2.4+t)*30,-10-u*100,2,2);}ctx.restore();if(!dead&&!e.preview){ctx.save();ctx.textAlign='center';ctx.font='12px Georgia';ctx.fillStyle='#efb28a';ctx.fillText(e.name,e.x,e.y-87);ctx.restore();}}
function drawAshGuard(ctx,e,t){const now=performance.now(),dead=e.hp<=0,fall=dead?Math.min(1,(now-(e.deathAt||now))/650):0,hit=Math.max(0,1-(now-(e.hitAt||-9999))/280),strike=e.biteAt?Math.max(0,1-Math.abs((now-e.biteAt)/425-1)):0,step=e.moving?Math.sin(t*10):0,tree=e.kind==='spirit',stone=e.kind==='golem';ctx.save();ctx.translate(e.x,e.y);ctx.scale((e.dir||1)*.68,.68);ctx.globalAlpha=1-fall;ctx.fillStyle='#100e1280';ctx.beginPath();ctx.ellipse(0,0,35,9,0,0,7);ctx.fill();ctx.rotate(fall*.95);ctx.translate(-hit*6,0);function p(points,a,b){const g=ctx.createLinearGradient(-24,-105,24,0);g.addColorStop(0,a);g.addColorStop(1,b);ctx.fillStyle=g;ctx.strokeStyle='#171218';ctx.lineWidth=1.6;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();ctx.stroke();}function glow(points){ctx.save();ctx.strokeStyle='#ff8b42';ctx.shadowColor='#ff4b20';ctx.shadowBlur=7;ctx.lineWidth=2;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();}const light=tree?'#77513b':stone?'#67616b':'#75616a',dark=tree?'#251b19':stone?'#211d29':'#261c2b';for(const d of [-1,1]){ctx.save();ctx.translate(d*13,-30);ctx.rotate(d*step*.3);p(tree?[[-9,-8],[9,-8],[5,14],[17,28],[3,24],[-3,31],[-15,29],[-6,15]]:[[-10,-8],[10,-8],[12,14],[17,27],[-13,27],[-10,12]],light,dark);glow([[-3,0],[3,9],[-1,18]]);ctx.restore();}p(tree?[[-20,-84],[0,-91],[21,-78],[15,-50],[25,-30],[-21,-30],[-13,-51]]:stone?[[-29,-79],[-16,-92],[18,-92],[31,-77],[23,-47],[14,-29],[-17,-29],[-25,-49]]:[[-24,-77],[0,-85],[24,-77],[15,-51],[21,-30],[-21,-30],[-15,-51]],light,dark);if(!tree&&!stone)p([[-13,-53],[12,-53],[22,-15],[0,-25],[-22,-15]],'#923d32','#381b24');glow([[-12,-74],[-3,-62],[-8,-49],[4,-37]]);ctx.save();ctx.shadowColor='#ff4c18';ctx.shadowBlur=12;ctx.fillStyle='#ffb14d';ctx.beginPath();ctx.arc(4,-65,stone?8:4,0,7);ctx.fill();ctx.restore();for(const d of [-1,1]){ctx.save();ctx.translate(d*(stone?28:22),-77);ctx.rotate(d*(.1+strike*.95+step*.1));p(tree?[[-8,-6],[9,-6],[12,22],[20,40],[11,35],[7,47],[0,33],[-7,40],[-10,20]]:stone?[[-15,-10],[14,-10],[18,16],[23,29],[15,43],[-13,43],[-20,28],[-14,12]]:[[-11,-9],[11,-9],[9,18],[14,29],[-8,33],[-12,19]],light,dark);glow([[0,0],[6,14],[-2,26]]);if(tree){p([[-4,5],[-23,-13],[-25,-28],[-17,-18],[3,-2]],light,dark);}else if(!stone){ctx.translate(3,29);ctx.rotate(d*.35);p([[-5,4],[5,4],[7,-6],[0,-48],[-7,-6]],'#e6a078','#6b2527');glow([[0,-42],[0,-6]]);ctx.fillStyle='#b8a080';ctx.fillRect(-10,0,20,4);}ctx.restore();}p(tree?[[-16,-88],[-19,-111],[-8,-103],[0,-123],[9,-104],[18,-114],[17,-88],[0,-81]]:stone?[[-18,-91],[-17,-110],[-5,-117],[13,-112],[20,-98],[13,-85],[-13,-85]]:[[-18,-91],[-16,-110],[0,-118],[16,-110],[18,-91],[0,-83]],light,dark);if(!tree&&!stone){for(const d of [-1,1])p([[d*10,-108],[d*24,-130],[d*26,-115],[d*17,-101]],'#c3a08a','#4d3031');}ctx.save();ctx.shadowColor='#ff591d';ctx.shadowBlur=8;ctx.fillStyle='#ffb04b';ctx.fillRect(-11,-101,7,3);ctx.fillRect(4,-101,7,3);ctx.restore();for(let j=0;j<7;j++){const u=(t*.4+j/7)%1;ctx.fillStyle='rgba(255,99,39,'+((1-u)*.6)+')';ctx.fillRect(Math.sin(j*2.4+t)*32,-u*100,2,2);}ctx.restore();if(!dead&&!e.preview){ctx.save();ctx.textAlign='center';ctx.font='12px Georgia';ctx.fillStyle='#f1ba93';ctx.fillText(e.name,e.x,e.y-94);ctx.restore();}}
export function drawRiftGround(ctx,run,now){if(!run)return;ctx.save();ctx.translate(run.x,run.y);const g=ctx.createRadialGradient(0,0,10,0,0,230);g.addColorStop(0,'#b83d3055');g.addColorStop(1,'#b83d3000');ctx.fillStyle=g;ctx.fillRect(-230,-230,460,460);ctx.save();ctx.scale(1,.65);const soil=ctx.createRadialGradient(0,0,20,0,0,205);soil.addColorStop(0,'#21151aee');soil.addColorStop(.75,'#332024bb');soil.addColorStop(1,'#24171a00');ctx.fillStyle=soil;ctx.fillRect(-205,-205,410,410);for(let j=0;j<12;j++){const a=j*Math.PI/6;ctx.strokeStyle='#b94b2c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(Math.cos(a)*35,Math.sin(a)*35);ctx.lineTo(Math.cos(a+.12)*75,Math.sin(a+.12)*75);ctx.lineTo(Math.cos(a-.08)*112,Math.sin(a-.08)*112);ctx.lineTo(Math.cos(a)*170,Math.sin(a)*170);ctx.stroke();}ctx.strokeStyle='#8d6251';ctx.lineWidth=7;ctx.beginPath();ctx.arc(0,0,92,0,7);ctx.stroke();ctx.strokeStyle='#ed8a4e';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,79,0,7);ctx.stroke();ctx.restore();for(let j=0;j<6;j++){const a=j*Math.PI/3,x=Math.cos(a)*145,y=Math.sin(a)*95;ctx.fillStyle='#181518aa';ctx.beginPath();ctx.ellipse(x,y,19,8,0,0,7);ctx.fill();const stone=ctx.createLinearGradient(x-12,y,x+12,y);stone.addColorStop(0,'#30282a');stone.addColorStop(.5,'#79635c');stone.addColorStop(1,'#34292b');ctx.fillStyle=stone;ctx.beginPath();ctx.moveTo(x-12,y);ctx.lineTo(x-10,y-35-(j%3)*9);ctx.lineTo(x+2,y-42-(j%3)*9);ctx.lineTo(x+12,y-30-(j%3)*9);ctx.lineTo(x+12,y);ctx.closePath();ctx.fill();}ctx.strokeStyle='#f19b65';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,36,18,0,0,7);ctx.stroke();ctx.fillStyle='#e67443';ctx.beginPath();ctx.moveTo(0,-65);ctx.lineTo(15,-30);ctx.lineTo(0,-4);ctx.lineTo(-15,-30);ctx.closePath();ctx.fill();ctx.restore();const b=run.mobs.find(e=>e.role==='boss'&&e.hp>0);if(b){for(const f of [b.fire,b.impact]){if(!f)continue;const impact=f===b.impact,u=(now-f.start)/(impact?650:f.delay);if(u>1)continue;ctx.save();ctx.translate(f.x,f.y);ctx.globalAlpha=impact?1-u:.55+.4*u;ctx.strokeStyle=impact?'#ffd18a':'#ff6536';ctx.fillStyle=impact?'#ff8b4866':'#ff512833';ctx.lineWidth=3;ctx.beginPath();if(f.mode==='cross'){ctx.rect(-27,-145,54,290);ctx.rect(-145,-27,290,54);}else ctx.arc(0,0,f.r,0,7);ctx.fill();ctx.stroke();if(!impact&&f.mode!=='cross'){ctx.beginPath();ctx.arc(0,0,f.r*u,0,7);ctx.stroke();}ctx.restore();}}}
export function drawRiftEnemy(ctx,mob,time){
 if(mob.type==='ashboss'||mob.type==='ashcat')return drawAshSpecial(ctx,mob,time);
 if(mob.type==='wolf'&&mob.role==='wave')return drawAshHound(ctx,mob,time);
 if(mob.type==='leprechaun')return drawAshCaster(ctx,mob,time);
 return drawAshGuard(ctx,mob,time);
}
