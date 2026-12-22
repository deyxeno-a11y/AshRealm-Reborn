// Original AshRealm warrior rig adapted for Reborn without legacy combat dependencies.
export function drawLegacyWarrior(ctx,seconds,casting=false,dir=1,moving=false,skill=1,phase=.4,buffPhase=null){
const c=ctx,time=seconds,pi=Math.PI,tau=2*pi,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const hero={x:0,y:0},aim=dir>=0?0:pi,running=moving,stride=time*9,rage=casting&&skill>=2?time+1:-1,action=casting&&skill<2?{i:skill,t:time-Math.max(0,Math.min(1,phase)),d:1}:null,combo=casting&&skill===-1&&Math.floor((time-Math.max(0,Math.min(1,phase)))*2)%2!==0?-1:1;
const specialization=()=>0;
function path(p){c.beginPath();if(p.length<2)return;c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])}
function poly(p,col){path(p);c.fillStyle=col;c.fill()}
function line(p,col,w=1){path(p);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function ring(x,y,r,col,w=1,a=0,b=tau){c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function dot(x,y,r,col){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()}
function glow(x,y,r,color){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function at(x,y,a=0,s=1){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)}
function end(){c.restore()}
function warrior(){
 const hot=time<rage,p=action?clamp((time-action.t)/action.d,0,1):0,i=action?.i,b=Number.isFinite(buffPhase)?clamp(buffPhase,0,1):0,raise=b>0&&b<1?Math.sin(Math.PI*b)**2:0;
 const basic=i===-1,spin=i===0,slam=i===1;
 const s=spin?aim+p*tau:aim,side=Math.cos(s)<0?-1:1;
 const walk=running?Math.sin(stride):0,wind=running?9:3;
 const swing=clamp((p-(basic?.16:.28))/(basic?.46:.45),0,1),cut=swing*swing*(3-2*swing);
 const drive=Math.sin(pi*p),bob=running?Math.abs(walk)*4:Math.sin(time*3)*1.2,impact=basic?Math.max(0,1-Math.abs(p-.42)/.13):0;
 const gold='#e6ad55',dark='#090c17',silver='#9aaec1',red='#b51e29';
 at(hero.x,hero.y);c.lineJoin='round';c.lineCap='round';
 at(0,29);c.scale(1,.37);glow(0,0,48,'#030411fa');if(hot){ring(0,0,39,'#ff4e2c',2);glow(0,0,74,'#ff280d99')}end();
 if(impact>.01){c.save();c.globalAlpha=impact*.75;at(22,-10);c.rotate(combo*.35);ring(0,0,27+impact*12,'#fff1be',2.5,-1.15,1.05);ring(0,0,38+impact*15,'#f6a54e',1.5,-1.1,.9);end();c.restore();} if(hot&&skill===3){glow(0,-8,70,'#ffb35c');ring(0,12,48,'#ffe4a0',3);for(let j=0;j<12;j++){const q=j*tau/12+time;dot(Math.cos(q)*48,Math.sin(q)*20-10,2,'#fff1b8')}}
 if(hot){
  glow(0,-8,57,'#ff310891');
  for(let j=0;j<22;j++){
   const z=(j*.37+time*1.43)%1,x=Math.sin(j*72+time)*32;
   line([x,25-z*76,x+Math.sin(j)*4,18-z*76],j%3?'#ff4728a0':'#ffb058',1.6)
  }
 }
 at(0,0);c.scale(side,1);
 const tail=wind*Math.sin(5*time)-wind*1.6;
 poly([-12,-26,-21,-23,-30+tail,0,-37+tail,20,-23+tail,16,-27+tail,25,-6,19,8,-9],'#510f23');
 poly([-12,-26,-21,-21,-28+tail,0,-36+tail,17,-16+tail,7,-4,-6],red);
 line([-20,-21,-27+tail,1,-35+tail,17],'#f45737',1.9);
 for(const k of [-1,1]){
  const foot=k*(14+walk*13),lift=Math.max(0,k*Math.cos(stride))*(running?10:0);
  line([6*k,5,13*k+walk*k*7,16,foot,28-lift],dark,13);
  at(foot,25-lift);poly([-7,-8,5,-11,6,0,13,4,12,8,-7,8],dark);
  poly([-7,-7,5,-10,3,1,-4,3],'#425065');line([-7,-7,4,-10],gold,2);line([-6,6,10,6],silver,1.3);end()
 }
 at(drive*3,-bob+drive*3,running?.15:drive*.1);
 poly([-18,-25,17,-25,12,-2,18,13,4,9,0,17,-19,12,-13,-3],dark);
 for(const k of [-1,1]){
  at(0,0);c.scale(k,1);
  poly([0,-21,17,-23,11,-10,0,-4],'#3d485e');line([1,-9,12,-15,17,-22],gold,1.8);
  poly([7,-23,14,-31,26,-25,29,-15,15,-13],dark);
  poly([10,-23,15,-29,25,-24,27,-19,16,-19],'#4d566b');
  line([11,-25,16,-30,26,-25,29,-16,16,-14],gold,2);
  line([4,3,13,1,16,10,6,8],gold,1.3);end()
 }
 line([-12,-2,12,-2],'#754328',5);poly([-5,-2,0,-7,5,-2,0,3],gold);
 at(2,-34,Math.sin(s)*.16);
 poly([-4,-9,-10,-23,-25,-25,-35,-14,-22,-17,-13,-13,-8,-5],red);
 line([-6,-11,-13,-20,-24,-22,-31,-16],'#ff7451',1.8);
 poly([-14,4,-13,-8,-5,-15,6,-15,15,-7,14,8,5,16,-8,12],dark);
 poly([-12,-2,-11,-8,-4,-13,5,-13,13,-6,14,-3,3,-5],'#687587');
 poly([-11,2,-2,6,4,14,-8,10],'#39475b');poly([8,5,14,2,12,8,6,14],'#536176');
 line([-13,-4,-6,-12,3,-15,13,-8],gold,2);
 line([2,-14,5,-5,6,10],gold,2.6);line([-8,-1,3,2],hot?'#fff':'#ff582d',2.5);line([8,1,14,-1],'#ffb249',2.3);
 glow(4,0,13,'#ff400f79');end();
 end();end();
 let a=side>0?-.83:pi+.83;
 if(spin)a=s;
 else if(slam)a=aim+side*(-1.9+2.17*cut);
 else if(action)a=aim+combo*(basic?(-1.85+3.25*cut):(-1.36+2.72*cut));
 if(action){const rest=side>0?-.83:pi+.83;const weight=Math.min(1,p*6,(1-p)*6);if(!spin)a=rest+weight*Math.atan2(Math.sin(a-rest),Math.cos(a-rest))}
 if(raise>0)a+=side*(-.65*raise);const extension=action?12+9*drive:13+7*raise;
 const hx=extension*Math.cos(a),hy=extension*Math.sin(a)-9;
 function arm(k,offset){
  const tx=hx+offset*Math.cos(a),ty=hy+offset*Math.sin(a);
  const ex=k*19+hx*.23,ey=-6+hy*.35;
  line([k*16,-18,ex,ey,tx,ty],dark,11);line([ex,ey,tx,ty],'#56627a',7);
  dot(tx,ty,5.5,gold);dot(tx,ty,3.9,dark)
 }
 arm(-1,-7);arm(1,4);
 if(spin||action&&swing>.06&&swing<1){
  at(0,-9,a);c.scale(1,spin?1:slam?side:combo);
  c.globalCompositeOperation='lighter';
  for(let j=0;j<(spin?2:1);j++){
   c.rotate(j*pi);
   for(let k=0;k<12;k++){
    const r=92-k*2;ring(0,0,r,hot?'#ff330b60':'#ff8c294a',3,-2.6+k*.18,0)
   }
   ring(0,0,91,'#fff4c5',basic?3.8:2.8,-1.72,0);ring(0,0,99,'#ff964d',basic?2.4:1.4,-1.25,-.28)
  }end()
 }
 at(hx,hy,a);
 line([-18,0,16,0],dark,6);line([-18,0,16,0],'#884939',3);dot(-17,0,4,gold);
 poly([9,-6,54,-6,74,0,54,6,9,6],dark);
 poly([11,-5,54,-5,74,0,54,5,11,5],hot?'#ff4920':'#637f9e');
 poly([11,-5,54,-5,74,0,11,0],hot?'#ffb736':'#d1e6f0');
 line([12,-5,54,-5,74,0,54,5],'#fff5cd',1.6);
 line([16,0,56,0],hot?'#fff3a7':'#364663',1.6);
 poly([20,-14,12,-13,7,0,12,13,20,14,15,9,13,0,15,-9],gold);
 dot(12,0,5,gold);dot(12,0,3,red);
 if(hot)glow(48,0,24,'#ff501f85');end();end()
}
warrior();
}
