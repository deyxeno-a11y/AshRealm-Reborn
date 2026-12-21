// Port of original AshRealm mage model, isolated from legacy game systems.
export function drawLegacyMage(ctx,seconds,casting=false,dir=1,shot=null,vortex=null,buff=null){
const c=ctx,time=seconds,pi=Math.PI,tau=2*pi,R=n=>Math.random()*n;
const colors=['#ff8a33','#ff6c27','#78cfff','#d6a5ff'];
const aim=dir>0?0:Math.PI;
const action=casting?{i:1,start:time-.24,duration:.63}:null;
const lastSpell=1,lastRelease=casting?time-.12:time-5,cityPose={moving:false,stride:0};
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
 let {side,pitch,x,y,tilt,wind,reach}=pose(i,p);if(shot!==null){const t=Math.max(0,shot),a=t<.22?t/.22:t<.8?1:Math.max(0,1-(t-.8)/.25),e=a*a*(3-2*a);x=20+19*e;y=-14-5*e;tilt=.13+1.40*e;reach=e;wind=Math.sin(e*Math.PI)*.5;}
 if(vortex!==null){const t=Math.max(0,vortex),a=t<.3?t/.3:t<.8?1:Math.max(0,1-(t-.8)/.25),e=a*a*(3-2*a);x=20+10*e;y=-14-17*e;tilt=.13-.28*e;reach=e;wind=Math.sin(e*Math.PI)*.4;}if(buff!==null){const t=Math.max(0,buff),a=t<.38?t/.38:t<.78?1:Math.max(0,1-(t-.78)/.42),e=a*a*(3-2*a);x=20-6*e;y=-14-29*e;tilt=.13-.48*e;reach=e;wind=Math.sin(e*Math.PI)*.65;}const col=colors[i]||'#ff872c',gold='#e7ac54',silk='#b32d35',dark='#120c21',cream='#ffe6a4';
 const sway=4*Math.sin(time*3)+wind*6;
 c.lineJoin='round';c.lineCap='round';
 at(0,22);c.scale(1,.46);glow(0,0,60,'#010410fc');c.beginPath();c.arc(0,0,49,0,tau);c.fillStyle='#ff45452b';c.fill();ring(0,0,49,'#ff555588',1.7);
 at(0,0,time*.46);rune(56,16,'#ff4545a8');for(let k=0;k<3;k++){c.rotate(tau/3);line([0,-45,39,22,-39,22,0,-45],'#ff353565',1.2)}end();end();
 at(0,0);c.scale(side,1);
 // Split mantle and layered robe
 poly([-9,-31,-21,-26,-29,0,-43+sway,20,-32+sway,17,-36+sway,29,-16,24,2,8],dark);
 poly([-10,-29,-19,-26,-27,2,-40+sway,18,-23,12,-14,0],silk);
 line([-17,-27,-24,0,-38+sway,16],gold,1.5);
 poly([-12,-18,-17,8,-31+sway,25,-14,19,0,10],'#621732');
 for(let k of [-1,1]){const walk=cityPose?.moving?Math.sin(cityPose.stride)*k:0;at(walk*5,-Math.max(0,walk)*3);poly([k*4,12,k*13,14,k*15,27,k*20,30,k*19,33,k*6,32],dark);end()}
 poly([-12,-26,10,-25,8,-5,21,24,8,28,1,24,-10,29,-25,24,-9,-6],dark);
 poly([-11,-24,8,-25,7,-4,17,22,6,25,-6,20,-21,23,-7,-7],'#49234e');
 poly([-7,-17,1,-4,-10,21,-19,22],'#861f39');
 poly([1,-6,7,-7,13,21,6,18],'#be3632');
 line([-22,22,-11,26,0,21,7,25,18,22],gold,1.7);
 poly([-4,-6,5,-6,4,25,0,32,-6,24],'#221936');line([-4,-5,-5,23,0,29,4,24,5,-6],gold,1.1);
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
 const hx=-19+reach*(i===2?-11:14),hy=-8-16*wind+(i===1?-23:8)*reach;
 sleeve(-1,-18,-12,hx,hy);
 if(action){glow(hx,hy,17,col);dot(hx,hy,2+wind*2,cream)}
 sleeve(1,13+reach*3,-10-wind*5,x,y);
 at(x,y,tilt);
 line([0,32,0,-29],dark,5);line([0,32,0,-29],gold,2.6);line([0,6,0,-5],'#6e3424',4);
 for(const s of [-1,1]){at(0,0);c.scale(s,1);
 poly([0,-20,10,-31,9,-42,6,-32,0,-28],gold);
 line([0,-23,8,-31,9,-39],cream,1.2);end()}
 glow(0,-34,19+13*p,col+'db');poly([0,-46,6,-34,0,-24,-6,-34],col);
 poly([0,-43,2,-34,0,-28,-3,-34],'#fffadd');
 if(action){at(0,-34,time*5);ring(0,0,12+p*4,col,1.4);for(let j=0;j<5;j++){c.rotate(tau/5);dot(0,12+p*4,1.8,cream)}end()}
 end();end()
}
mage();
}
