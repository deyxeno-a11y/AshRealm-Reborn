// Port of original AshRealm mage model, isolated from legacy game systems.
// Shared skeleton pose, used both by the model and by projectile launch coordinates.
export function mageAnimationPose(skill,elapsed,seconds=0,dir=1,moving=false){
 const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v)};
 const key=skill===-1?'basic':skill===0?'shot':skill===1?'vortex':skill===15?'storm':[9,16,19].includes(skill)?'control':skill===4?'sacrifice':skill===12?'heal':[5,22].includes(skill)?'ward':skill===18?'reset':'buff';
 const cfg={basic:[.12,.42,.85,16,-3,1.25,9,-2],shot:[.22,.80,1.05,23,-5,1.43,15,-2],vortex:[.30,.80,1.05,12,-19,-.32,8,-25],storm:[.35,.80,1.05,5,-28,-.48,18,-28],control:[.28,.80,1.05,16,-11,.95,22,-12],sacrifice:[.32,.68,1.2,-5,7,.22,17,4],heal:[.35,.78,1.2,-8,-9,-.23,21,-12],ward:[.35,.78,1.2,-6,-25,-.40,-10,-29],reset:[.35,.78,1.2,9,-24,-.38,18,-24],buff:[.38,.78,1.2,-6,-29,-.48,-10,-26]}[key];
 const [windup,hold,end,dx,dy,dt,hx,hy]=cfg,t=Number.isFinite(elapsed)?Math.max(0,elapsed):end;
 const e=t<windup?ease(t/windup):t<hold?1:ease((end-t)/(end-hold));const gait=moving&&e<.08?Math.sin(seconds*11):0,wind=Math.sin(Math.PI*e)*.5,tilt=.13+dt*e+gait*.055;
 const x=20+dx*e+gait*2,y=-14+dy*e+Math.sin(seconds*3)*1.2+gait*1.5;
 return {side:dir<0?-1:1,pitch:0,x,y,tilt,wind,reach:e,hx:-19+hx*e+gait*2,hy:-8+hy*e-5*wind,gait,tip:{x:(dir<0?-1:1)*(x+34*Math.sin(tilt)),y:y-34*Math.cos(tilt)}};
}
export function drawLegacyMage(ctx,seconds,casting=false,dir=1,shot=null,vortex=null,buff=null,motion=null){
const c=ctx,time=seconds,pi=Math.PI,tau=2*pi,R=n=>Math.random()*n;
const colors=['#ff8a33','#ff6c27','#78cfff','#d6a5ff'];
const aim=dir>0?0:Math.PI;
const action=casting?{i:1,start:time-.24,duration:.63}:null;
const lastSpell=1,lastRelease=casting?time-.12:time-5,cityPose={moving:!!motion?.moving,stride:time*11};
function path(p){c.beginPath();if(p.length<2)return;c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])}
function poly(p,col){path(p);c.fillStyle=col;c.fill()}
function line(p,col,w=1){path(p);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function ring(x,y,r,col,w=1,a=0,b=tau){c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function dot(x,y,r,col){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()}
function glow(x,y,r,color){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function at(x,y,a=0,s=1){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)}
function end(){c.restore()}
function rune(r,n,col){
 for(let i=0;i<n;i++){at(0,0,i*tau/n);c.translate(0,-r);
 line([-4,5,0,-6,4,5],col,1.4);
 line([-5,0,5,0],col,1);end()}
}
function pose(i,p){
 const side=Math.cos(aim)<0?-1:1, pitch=Math.atan2(Math.sin(aim),Math.abs(Math.cos(aim)));
 const wind=Math.sin(p*pi),reach=p*p*(3-2*p),sky=i===1,ice=i===2;
 const x=20+reach*(sky?-4:ice?4:9)-wind*5;
 const y=-14+Math.sin(time*3)*1.2+(sky?-18*reach:ice?13*reach-17*wind:13*Math.sin(pitch)*reach-6*wind);
 const tilt=.13+reach*(sky?-.21:ice?-.13:.65+.43*pitch)-.37*wind;
 return {side,pitch,x,y,tilt,wind,reach,tip:{x:side*(x+34*Math.sin(tilt)),y:y-34*Math.cos(tilt)}}
}
function mage(){
 const i=action?action.i:lastSpell;
 const p=action?Math.min(1,(time-action.start)/action.duration):Math.max(0,1-(time-lastRelease)/.18);
 const skill=motion?.skill??(shot!==null?0:vortex!==null?1:buff!==null?6:casting?1:0);
 const elapsed=motion?motion.elapsed:(shot??vortex??buff??(casting?.4:Infinity));
 const {side,pitch,x,y,tilt,wind,reach,hx,hy,gait}=mageAnimationPose(skill,elapsed,time,dir,cityPose.moving);
 const col=[5,13,3].includes(skill)?'#78cfff':[9,16,10].includes(skill)?'#d6a5ff':skill===12?'#9be8b2':skill===4?'#df65a9':skill===19?'#ff7250':colors[0],gold='#e7ac54',silk='#b32d35',dark='#120c21',cream='#ffe6a4';
 const sway=4*Math.sin(time*3)+wind*6+gait*8;
 c.lineJoin='round';c.lineCap='round';
 at(0,22);c.scale(1,.46);glow(0,0,60,'#010410fc');c.beginPath();c.arc(0,0,49,0,tau);c.fillStyle='#ff45452b';c.fill();ring(0,0,49,'#ff555588',1.7);
 at(0,0,time*.46);rune(56,16,'#ff4545a8');for(let k=0;k<3;k++){c.rotate(tau/3);line([0,-45,39,22,-39,22,0,-45],'#ff353565',1.2)}end();end();
 at(0,walkingBob());c.scale(side,1);
 function walkingBob(){return cityPose.moving&&reach<.08?-Math.abs(gait)*1.2:0}
 // Split mantle and layered robe
 poly([-9,-31,-21,-26,-29,0,-43+sway,20,-32+sway,17,-36+sway,29,-16,24,2,8],dark);
 poly([-10,-29,-19,-26,-27,2,-40+sway,18,-23,12,-14,0],silk);
 line([-17,-27,-24,0,-38+sway,16],gold,1.5);
 poly([-12,-18,-17,8,-31+sway,25,-14,19,0,10],'#621732');
 // Separate articulated boots and shins beneath the split robe. Feet stay visible at game scale.
 const walking=cityPose.moving&&reach<.08,phase=cityPose.stride;
 function leg(k){const swing=walking?Math.sin(phase+(k===-1?Math.PI:0)):0,lift=walking?Math.max(0,Math.cos(phase+(k===-1?Math.PI:0)))*5:0;
 const hipX=k*7,hipY=9,kneeX=k*9+swing*5,kneeY=21-lift*.35,ankleX=k*12+swing*11,ankleY=33-lift;
 line([hipX,hipY,kneeX,kneeY,ankleX,ankleY],dark,10);
 line([hipX,hipY,kneeX,kneeY],'#562c42',7);
 line([kneeX,kneeY,ankleX,ankleY],'#635064',6.5);
 line([kneeX-2,kneeY+1,ankleX-2,ankleY-1],'#a48b77',1.1);
 // Independent foot rotates/lifts during the swing instead of sliding with the cape.
 at(ankleX,ankleY,walking?swing*.14:0);
 poly([-4,-6,4,-6,5,-1,11,1,11,5,-5,5,-5,-1],'#181524');
 poly([-3,-5,3,-5,4,0,9,2,9,3,-3,3],'#75483f');
 line([-4,4,10,4],'#d5ad77',1.2);end();
 }
 leg(-1);leg(1);
 poly([-12,-26,10,-25,8,-5,21,20,8,25,1,17,-10,25,-25,20,-9,-6],dark);
 poly([-11,-24,8,-25,7,-4,17,18,6,22,0,14,-6,18,-21,19,-7,-7],'#49234e');
 poly([-7,-17,1,-4,-10,21,-19,22],'#861f39');
 poly([1,-6,7,-7,13,21,6,18],'#be3632');
 line([-22,19,-11,23,0,15,7,22,18,19],gold,1.7);
 poly([-4,-6,5,-6,4,21,0,26,-6,20],'#221936');line([-4,-5,-5,19,0,24,4,20,5,-6],gold,1.1);
 line([-9,-6,8,-8],gold,3);poly([-4,-6,0,-11,4,-7,0,-2],cream);
 at(3*reach-3*wind,-25+Math.sin(time*3)-wind*2);
 poly([-13,0,-23,-9,-14,8,1,16,16,5,19,-9,7,-2],'#76243c');
 line([-21,-8,-12,4,0,11,15,2,18,-8],gold,2);
 // Hood and glowing eyes
 at(0,-11,.16*pitch);
 poly([-15,10,-16,-3,-9,-15,1,-21,12,-13,17,3,12,10,1,16],dark);
 poly([-15,7,-14,-3,-8,-14,1,-19,10,-12,14,-3,5,-7,-3,1,-5,12],silk);
 poly([-14,7,-9,-7,0,-17,-4,-5,-6,9],'#741737');
 line([-13,-5,-7,-14,1,-19,10,-12],gold,1.7);
 line([-5,10,-2,0,5,-8,14,-3,15,5],gold,1.9);
 poly([1,-8,5,-14,8,-8,5,-4],cream);
 glow(7,3,11,'#ff5c18bf');line([2,1,6,2],cream,2);line([11,2,13,1],cream,2);
 line([-13,7,-6,14,2,17,13,10],'#ea5631',3);end();
 dot(0,10,4,gold);dot(0,10,2.6,col);end();
 function sleeve(s,ex,ey,hx,hy){
 line([s*10,-21,ex,ey,hx,hy],dark,11);line([s*10,-21,ex,ey],'#962440',8);
 line([ex,ey,hx,hy],'#492548',7);line([ex,ey-3,hx,hy-3],gold,1.5);
 dot(hx,hy,4.3,gold);dot(hx,hy,3,'#603335')}
 
 sleeve(-1,-18,-12,hx,hy);
 if(reach>.01){glow(hx,hy,9+reach*10,col);dot(hx,hy,2+wind*2,cream)}
 sleeve(1,13+reach*3,-10-wind*5,x,y);
 at(x,y,tilt);
 line([0,32,0,-29],dark,5);line([0,32,0,-29],gold,2.6);line([0,6,0,-5],'#6e3424',4);
 for(const s of [-1,1]){at(0,0);c.scale(s,1);
 poly([0,-20,10,-31,9,-42,6,-32,0,-28],gold);
 line([0,-23,8,-31,9,-39],cream,1.2);end()}
 glow(0,-34,19+13*reach,col+'db');poly([0,-46,6,-34,0,-24,-6,-34],col);
 poly([0,-43,2,-34,0,-28,-3,-34],'#fffadd');
 if(reach>.01){at(0,-34,time*5);ring(0,0,12+reach*4,col,1.4);for(let j=0;j<5;j++){c.rotate(tau/5);dot(0,12+p*4,1.8,cream)}end()}
 end();end()
}
mage();
}
