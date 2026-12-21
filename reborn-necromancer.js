// Necromancer uses the exact mage silhouette and animation rig, recolored and re-equipped.
export function drawNecromancerModel(c,{time:t=0,swing=0,cast=0,castProgress=null,skill=-1,x=0,y=0,cityPose=null}={}){
 const pi=Math.PI,tau=2*pi,colors=['#79ffc0','#ffab7c','#b5a0ff','#9ae6c0'];const profile=i=>[0,7,15,21].includes(i)?'summon':[2,10,17].includes(i)?'curse':[1,9,16].includes(i)?'order':[5,19].includes(i)?'control':i===4?'heal':[6,18,22].includes(i)?'buff':'basic';
 const time=t,aim=-.22,action=cast>.025?{i:skill,start:0,duration:1}:null,lastSpell=skill,lastRelease=0;
 const at=(x,y,a=0)=>{c.save();c.translate(x,y);c.rotate(a)};
 const end=()=>c.restore();
 const poly=(p,col)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);c.closePath();c.fillStyle=col;c.fill()};
 const line=(p,col,w=1)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke()};
 const ring=(x,y,r,col,w=1)=>{c.beginPath();c.arc(x,y,r,0,tau);c.strokeStyle=col;c.lineWidth=w;c.stroke()};
 const dot=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()};
 const glow=(x,y,r,col)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'#79ffc000');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)};
 const rune=(r,n,col)=>{for(let j=0;j<n;j++){at(0,0,j*tau/n);c.translate(0,-r);line([-4,5,0,-6,4,5],col,1.4);line([-5,0,5,0],col,1);end()}};
 const pose=(i,p)=>{const style=profile(i),phase=castProgress===null?null:Math.max(0,Math.min(1,castProgress)),smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)},envelope=phase===null?p:phase<.35?smooth(phase/.35):phase<.70?1:smooth((1-phase)/.30),reach=p>0?envelope:0,wind=phase===null?Math.sin(p*pi):Math.sin(phase*pi)*Math.min(1,p*4),pitch=-.22;const data={summon:[-2,-28,-.24,-15,-23],curse:[17,2,.96,17,-4],order:[19,-3,.67,22,2],control:[10,14,.73,-4,6],heal:[-6,-11,-.12,20,-20],buff:[-5,-31,-.28,-10,-26],basic:[12,1,.68,9,-2]}[style];return {side:1,pitch,x:20+reach*data[0]-wind*2,y:-14+Math.sin(time*3)*1.2+reach*data[1],tilt:.13+reach*data[2]-.12*wind,wind,reach,handX:data[3],handY:data[4],style}};

 c.save();c.translate(x,y);
 // Cast uses the mage's wind-up and follow-through, not a static staff rotation.
 const phase=Math.max(0,Math.min(1,cast));const gait=cityPose?.moving?Math.sin(cityPose.stride):0;const lastSpellPhase=phase;
 function mageRig(){
 const i=action?action.i:lastSpell;
 const p=action?phase:Math.max(0,Math.min(1,Math.abs(swing)));
 const {side,pitch,x,y,tilt,wind,reach,handX,handY,style}=pose(i,p);
 const col=style==='curse'||style==='control'?'#b5a0ff':style==='heal'?'#b5f3b5':style==='order'?'#d6e0b0':style==='buff'?'#9ae6c0':'#79ffc0',gold='#819f8b',silk='#285447',dark='#0d1921',cream='#c9ffe0';
 const sway=4*Math.sin(time*3)+wind*6+gait*7;
 c.lineJoin='round';c.lineCap='round';
 at(0,22);c.scale(1,.46);glow(0,0,cityPose?35:60,'#010410fc');if(!cityPose){ring(0,0,49,col+'88',1.7);
 at(0,0,time*.46);rune(56,16,col+'a8');for(let k=0;k<3;k++){c.rotate(tau/3);line([0,-45,39,22,-39,22,0,-45],col+'65',1.2)}end()}end();
 at(gait*1.5,-Math.abs(gait)*2);c.scale(side,1);c.rotate(gait*.045-wind*.06);
 // Split mantle and layered robe
 poly([-9,-31,-21,-26,-29,0,-43+sway,20,-32+sway,17,-36+sway,29,-16,24,2,8],dark);
 poly([-10,-29,-19,-26,-27,2,-40+sway,18,-23,12,-14,0],silk);
 line([-17,-27,-24,0,-38+sway,16],gold,1.5);
 poly([-12,-18,-17,8,-31+sway,25,-14,19,0,10],'#183c35');
 for(let k of [-1,1]){const walk=cityPose?.moving?Math.sin(cityPose.stride)*k:0;at(walk*5,-Math.max(0,walk)*3);poly([k*4,12,k*13,14,k*15,27,k*20,30,k*19,33,k*6,32],dark);end()}
 poly([-12,-26,10,-25,8,-5,21,24,8,28,1,24,-10,29,-25,24,-9,-6],dark);
 poly([-11,-24,8,-25,7,-4,17,22,6,25,-6,20,-21,23,-7,-7],'#24483f');
 poly([-7,-17,1,-4,-10,21,-19,22],'#356a50');
 poly([1,-6,7,-7,13,21,6,18],'#428d68');
 line([-22,22,-11,26,0,21,7,25,18,22],gold,1.7);
 poly([-4,-6,5,-6,4,25,0,32,-6,24],'#152b2c');line([-4,-5,-5,23,0,29,4,24,5,-6],gold,1.1);
 line([-9,-6,8,-8],gold,3);poly([-4,-6,0,-11,4,-7,0,-2],cream);
 at(3*reach-3*wind,-25+Math.sin(time*3)-wind*2);
 poly([-13,0,-23,-9,-14,8,1,16,16,5,19,-9,7,-2],'#305c48');
 line([-21,-8,-12,4,0,11,15,2,18,-8],gold,2);
 // Hood and glowing eyes
 at(0,-11,.16*pitch);
 poly([-15,10,-16,-3,-9,-15,1,-21,12,-13,17,3,12,10,1,16],dark);
 poly([-15,7,-14,-3,-8,-14,1,-19,10,-12,14,-3,5,-7,-3,1,-5,12],silk);
 poly([-14,7,-9,-7,0,-17,-4,-5,-6,9],'#244638');
 line([-13,-5,-7,-14,1,-19,10,-12],gold,1.7);
 line([-5,10,-2,0,5,-8,14,-3,15,5],gold,1.9);
 poly([1,-8,5,-14,8,-8,5,-4],cream);
 glow(7,3,11,'#65ffb9bf');line([2,1,6,2],cream,2);line([11,2,13,1],cream,2);
 line([-13,7,-6,14,2,17,13,10],'#61dca4',3);end();
 dot(0,10,4,gold);dot(0,10,2.6,col);end();
 function sleeve(s,ex,ey,hx,hy){
 line([s*10,-21,ex,ey,hx,hy],dark,11);line([s*10,-21,ex,ey],'#37664c',8);
 line([ex,ey,hx,hy],'#264c41',7);line([ex,ey-3,hx,hy-3],gold,1.5);
 dot(hx,hy,4.3,gold);dot(hx,hy,3,'#416b54')}
 const hx=-19+reach*handX+gait*4,hy=-8-8*wind+handY*reach;
 sleeve(-1,-18,-12,hx,hy);
 if(action){glow(hx,hy,10+reach*10,col);dot(hx,hy,2+wind*2,cream)}
 const bx=24+reach*(style==='summon'||style==='buff'?4:12),by=-15+Math.sin(time*3)*2-reach*(style==='summon'||style==='buff'?19:5);
 sleeve(1,15,-10-wind*4,bx-12,by+9);
 at(bx,by, .12+gait*.06-reach*.16);
 const open=.35+.65*Math.max(reach,action?phase:0),w=12+open*7;
 glow(0,0,24+reach*12,col+'88');
 poly([-w,-11,0,-7,w,-11,w,13,0,18,-w,13],dark);
 poly([-w+2,-9,-1,-5,-1,15,-w+2,11],'#a9b5a0');
 poly([1,-5,w-2,-9,w-2,11,1,15],'#d4d7b8');
 line([0,-6,0,16],gold,2);
 for(let j=0;j<4;j++){line([-w+5,-5+j*4,-4,-2+j*4],'#496b57',.8);line([4,-2+j*4,w-5,-5+j*4],'#496b57',.8)}
 if(action){const flip=Math.sin(time*13)*open;poly([0,-5,flip*w,-15,flip*w,6,0,15],'#e2e9ca');glow(0,-19,15+reach*12,col+'aa');at(0,-20,time*2);ring(0,0,8+reach*7,col,1.3);rune(8+reach*7,5,col);end();for(let j=0;j<5;j++){const a=time*2+j*tau/5;dot(Math.cos(a)*(14+reach*7),-20+Math.sin(a)*7,1.4,cream)}}
 end();end()
}

 mageRig();
 c.restore();
}
