// Original AshRealm archer silhouette, bow and draw animation, isolated for Reborn.
export function drawLegacyArcher(ctx,seconds,casting=false,dir=1,moving=false,skill=0,phase=.4,buffPhase=null){
const c=ctx,time=seconds,pi=Math.PI,tau=2*pi,R=n=>Math.random()*n;
const aim=dir>=0?0:pi,portrait=false,cityPose={moving,stride:time*9};
const action=casting?{i:skill,start:time-Math.max(0,Math.min(1,phase)),duration:1}:null;
const lastRelease=casting&&phase>=.72?time-(phase-.72)*.43:time-5,lastColor='#ffd27c',colors=['#ffd27c','#70f5e0','#9cecff','#e9aaff'];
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
 line(i%3===0?[-5,0,5,0]:i%3===1?[0,-3,0,7]:[-5,-5,5,5],col,1.1);end()}
}
function arrow(x,y,a,col,len=34){
 at(x,y,a);
 line([-len,0,0,0],'#dab581',1.9);
 poly([-len-4,-4,-len+6,-3,-len+10,0,-len+6,3,-len-4,4,-len,0],col);
 poly([5,0,-5,-4,-3,0,-5,4],col);line([-3,0,4,0],'#fff',1.4);end()
}
function ranger(){
 const p=action?Math.min(1,(time-action.start)/action.duration):0;
 const drawPower=action?(p<.18?0:p<.67?Math.sin(Math.PI*.5*(p-.18)/.49):p<.72?1:Math.max(0,1-(p-.72)/.075)):0,recoil=action&&p>=.72?Math.exp(-(p-.72)*22)*4:0;
 const b=Number.isFinite(buffPhase)?Math.max(0,Math.min(1,buffPhase)):0,raise=b>0&&b<1?Math.sin(Math.PI*b)**2:0;const facing=Math.cos(aim)<0?-1:1,angle=raise>0?-1.2*raise:action&&action.i===1?-1.12*Math.min(1,p*5,(1-p)*6):Math.atan2(Math.sin(aim),Math.abs(Math.cos(aim)));
 const col=action?(colors[action.i]||'#ffd27c'):lastColor;
 const wind=4*Math.sin(time*4)+recoil*1.5,bob=1.4*Math.sin(time*3)-drawPower;
 const brass='#dea760',trim='#ffe1a0',shade='#080d17';
 at(0,0);c.scale(1,.55);if(!portrait&&!cityPose){glow(0,0,79,'#2acbc435');ring(0,0,64,'#65ebe057',1.3);
 at(0,0,time*.23);rune(55,14,'#7edcd577');end()}glow(0,26,cityPose?33:47,'#03040bfa');end();
 at(0,-18);c.scale(facing,1);c.lineJoin='round';c.lineCap='round';
 // Boots and planted stance
 for(const s of [-1,1]){
  const walk=cityPose?.moving?Math.sin(cityPose.stride)*s:0;at(walk*6,-Math.max(0,walk)*5);c.scale(s,1);
  poly([0,16,9,16,17,29,19,43,25,47,24,51,11,50,9,33,-3,25],shade);
  poly([2,20,8,19,15,30,9,33],s===1?'#507082':'#324352');
  poly([9,33,17,30,18,42,13,44],'#643b2b');line([10,35,17,33],brass,1.5);line([13,48,23,49],'#90644a',1.8);end()
 }
 at(-drawPower*2-recoil*3,bob);
 // Split cloak and quiver
 poly([4,-6,-14,-9,-29,18,-44+wind,35,-32+wind,32,-35+wind,40,-17,33,-5,24],'#071a23');
 poly([-4,-5,-13,-8,-27,19,-40+wind,34,-23,26,-16,15],'#126568');
 poly([-12,-2,-17,20,-30+wind,37,-11,28,-5,9],'#174049');
 line([-14,-6,-27,19,-40+wind,34],'#5eb2a0',1.35);
 for(let j=0;j<3;j++){at(-13,3,-.67-j*.14);line([0,0,0,-30-j*3],'#c5935c',1.4);poly([0,-22-j*3,-3,-27-j*3,-2,-33-j*3,2,-32-j*3,3,-27-j*3],'#9fcbb3');end()}
 poly([-22,-8,-14,-13,2,16,-7,20],'#6a3827');line([-22,-8,-14,-13],brass,3);
 poly([-12,-5,10,-6,9,12,16,25,4,22,0,31,-15,24,-9,10],'#091825');
 poly([-8,-4,9,-4,7,14,0,24,-7,13],'#186165');
 poly([-8,-4,-1,10,-2,22,-8,16],'#0b363d');
 line([-8,-4,8,10],'#67311e',5);line([-8,-5,9,9],brass,1.2);
 line([-10,14,9,11],'#5e3223',5);line([-10,12,9,9],brass,1.2);
 poly([-4,12,0,8,4,12,0,16],trim);
 // Hood, shadowed face, scarf
 at(-1,-12,angle*.23);
 poly([-16,8,-14,-6,-6,-15,4,-16,14,-7,15,6,5,12,-7,13],shade);
 poly([-15,7,-12,-6,-6,-13,4,-15,12,-8,3,-8,-5,1,-4,11],'#207578');
 poly([-15,7,-9,-5,-3,-11,-7,1,-4,11],'#11414c');
 line([-14,1,-12,-6,-5,-14,4,-15,12,-8],'#75dbc5',1.5);
 line([-4,7,0,-4,8,-8,14,-5],brass,1.7);
 glow(8,0,10,'#27ffe586');line([3,-1,7,0],'#bffff6',1.8);line([11,0,13,-1],'#bffff6',1.6);
 poly([-9,6,3,3,14,3,10,10,1,16,-13,10],'#125156');
 line([-11,8,2,11,12,6],'#41a494',2);end();end();
 // Bow, articulated arms and moving nock in the aiming plane
 at(0,-4*raise,angle);
 const grip=26+5*drawPower-recoil*2+5*raise,nock=grip-10-25*drawPower+recoil*2;
 const elbow=nock-14,ey=11+4*drawPower;
 function arm(x,y,u,v,w,z){
 line([x,y,u,v,w,z],shade,10);line([x,y,u,v],'#22666b',7);
 line([u,v,w,z],'#875032',6);line([u,v-2,w,z-2],brass,1.3);dot(w,z,4,'#33221f');dot(w,z-1,2.6,'#c98c58')
 }
 arm(5,5,17,5-3*drawPower,grip,0);
 arm(-6,6,elbow,ey,nock,0);
 const tip=grip-14-4*drawPower;
 line([tip,-31,nock,0,tip,31],drawPower>.4?col:'#e7dfc8',1.1);
 for(const side of [-1,1]){
 at(0,0);c.scale(1,side);
 const limb=[grip,0,grip+2,11,grip-3,21,tip,31,tip+1,36];
 line(limb,'#332019',5);line(limb,brass,3);line([grip+3,11,grip-2,21,tip,31],trim,1.2);
 poly([grip,7,grip+6,12,grip+1,18,grip-2,12],col);end()
 }
 line([grip,-5,grip,5],'#603521',4);
 if(action&&p<.72){
  // One arrow is taken from the quiver, placed on the string, then drawn back.
  const pickup=Math.min(1,p/.18),shaft=41;
  const arrowX=p<.18?(-26+(nock+shaft+26)*pickup):nock+shaft;
  const arrowY=p<.18?(-13*(1-pickup)):0;
  arrow(arrowX,arrowY,0,col,shaft);
 }
 if(action&&p>=.72&&p<.93){
  // The bowstring snaps forward and the bow arm absorbs the recoil.
  const snap=Math.exp(-(p-.72)*30);
  line([grip-8,-27,grip-8+snap*4,0,grip-8,27],'#f8ebcc',1.1);
 }
 end();end()
}
ranger();
}
