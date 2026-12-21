// Terrain art ported from index.html at online commit 2e19bdffd28428596f37f19f76e1cd81036dc9b0.
// This module paints local canvases only; it does not change spawns or save coordinates.
const BW=1672,TILE_H=1500,FOREST_COLS=4,FOREST_COUNT=8;
const SCALE_X=3560/(BW*FOREST_COLS),SCALE_Y=2440/(TILE_H*2);
const LEFT=-1300,TOP=-880;
const tiles=new Map();
const visible=(x,y,w,h,view)=>x+w>view.x&&x<view.x+view.w&&y+h>view.y&&y<view.y+view.h;

export function forestTileBounds(k) {
 if(!Number.isInteger(k)||k<0||k>=FOREST_COUNT)return null;
 const w=BW*SCALE_X,h=TILE_H*SCALE_Y;
 return {x:LEFT+(k%FOREST_COLS)*w,y:TOP+Math.floor(k/FOREST_COLS)*h,w,h};
}
export function insideForestTerrain(x,y) {
 return x>=LEFT&&x<LEFT+BW*FOREST_COLS*SCALE_X&&y>=TOP&&y<TOP+TILE_H*2*SCALE_Y;
}

function buildForestTile(k){
 const forestTrees=[];
const c=document.createElement('canvas');c.width=Math.round(BW*.75);c.height=Math.round(TILE_H*.75);const g=c.getContext('2d');g.scale(.75,.75);let seed=951+k*137;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const grad=g.createLinearGradient(0,0,BW,TILE_H);const palette=k<4?['#243b2c','#526743','#283d2c']:[['#283e2d','#59634a','#253a30'],['#303a31','#5c6150','#333b32'],['#2b3d3c','#536a65','#263e3d'],['#343831','#6b6653','#39392f']][k-4];grad.addColorStop(0,palette[0]);grad.addColorStop(.5,palette[1]);grad.addColorStop(1,palette[2]);g.fillStyle=grad;g.fillRect(0,0,BW,TILE_H);
 for(let j=0;j<18000;j++){const x=rnd()*BW,y=rnd()*TILE_H;g.fillStyle=['#77905225','#102d2340','#b1a66c22','#294c3455'][j%4];g.beginPath();g.ellipse(x,y,2+rnd()*18,1+rnd()*7,rnd()*3,0,7);g.fill()}for(const y of [340,1050]){const a=g.createRadialGradient(420,y,30,420,y,310);a.addColorStop(0,k<4?'#a1a071':['#92956c','#ada18a','#819e91','#a89a7d'][k-4]);a.addColorStop(.65,k<4?'#79865a':['#70805d','#817866','#647f73','#847a62'][k-4]);a.addColorStop(1,'#657c4900');g.fillStyle=a;g.fillRect(100,y-320,640,640)}g.lineCap='round';for(const w of [115,76]){g.strokeStyle=w===115?'#5c6748':'#a39672';g.lineWidth=w;g.beginPath();g.moveTo(0,590);g.bezierCurveTo(480,700,1000,520,BW,590);g.moveTo(420,0);g.bezierCurveTo(550,550,300,800,420,TILE_H);g.moveTo(0,1050);g.bezierCurveTo(600,850,1000,1250,BW,1050);g.stroke()}
 for(let j=0;j<220;j++){const x=rnd()*BW,y=rnd()*TILE_H;if(Math.abs(y-590)<155||Math.abs(y-1050)<150||Math.abs(x-420)<140||[340,1050].some(a=>Math.hypot(x-420,y-a)<330))continue;const r=35+rnd()*48,h=r*3.1;const wx=x,wy=y; if(forestTrees.some(t=>Math.hypot(t.x-wx,t.y-wy)<65))continue;forestTrees.push({x:wx,y:wy,r:Math.max(17,r*.45)});g.fillStyle='#14281e80';g.beginPath();g.ellipse(x+25,y+5,r*1.2,r*.43,-.25,0,7);g.fill();const bark=g.createLinearGradient(x-10,y,x+10,y);bark.addColorStop(0,'#292b22');bark.addColorStop(.4,'#8a7654');bark.addColorStop(1,'#3d382a');g.fillStyle=bark;g.beginPath();g.moveTo(x-r*.27,y+5);g.quadraticCurveTo(x-7,y-25,x-5,y-h*.83);g.lineTo(x+5,y-h*.83);g.quadraticCurveTo(x+8,y-25,x+r*.24,y+5);g.closePath();g.fill();g.strokeStyle='#544a34';g.lineWidth=5;
 for(let l=0;l<6;l++){const d=l%2?1:-1;g.beginPath();g.moveTo(x,y-h*.35-l*h*.06);g.quadraticCurveTo(x+d*r*.35,y-h*.55,x+d*r*.72,y-h*.75-l*3);g.stroke()}
 for(let l=0;l<36;l++){const a=l*2.399,rr=Math.sqrt(l/36)*r*.85,px=x+Math.cos(a)*rr,py=y-h*.78+Math.sin(a)*rr*.65;const size=r*(.18+rnd()*.20);const leaf=g.createRadialGradient(px-size*.3,py-size*.4,1,px,py,size);leaf.addColorStop(0,['#91a95e','#789b55','#a1ad65'][j%3]);leaf.addColorStop(.55,'#4c763d');leaf.addColorStop(1,'#203e2b');g.fillStyle=leaf;g.beginPath();
 for(let m=0;m<12;m++){const z=m*Math.PI/6,rad=size*(.8+rnd()*.2);const xx=px+Math.cos(z)*rad,yy=py+Math.sin(z)*rad*.82;m?g.lineTo(xx,yy):g.moveTo(xx,yy)}g.closePath();g.fill();
 for(let m=0;m<18;m++){g.fillStyle=m%2?'#b0c37855':'#203e2b65';g.beginPath();g.ellipse(px+(rnd()-.5)*size,py+(rnd()-.5)*size,1+rnd()*3,.6+rnd()*1.5,rnd()*3,0,7);g.fill()}}}
for(let j=0;j<950;j++){const x=rnd()*BW,y=rnd()*TILE_H;if(Math.abs(y-590)<100||Math.abs(x-420)<70&&y>300&&y<1100)continue;g.strokeStyle=['#8caa63aa','#b0bd7a99','#355b39aa'][j%3];g.lineWidth=1.8;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-5,y-7,x-9,y-10);g.moveTo(x,y);g.quadraticCurveTo(x+4,y-10,x+7,y-14);g.stroke();if(j%19===0){g.fillStyle='#c7b477';g.beginPath();g.arc(x+7,y-14,2.5,0,7);g.fill()}}
 g.save();
 for(let j=0;j<35;j++){const x=850+rnd()*720,y=100+rnd()*1300;if(Math.abs(y-590)<150||Math.abs(y-1050)<140)continue;const r=15+rnd()*40;g.fillStyle='#15251e77';g.beginPath();g.ellipse(x+12,y+9,r*1.3,r*.5,0,0,7);g.fill();const rock=g.createLinearGradient(x-r,y-r,x+r,y+12);rock.addColorStop(0,'#a6aa92');rock.addColorStop(.4,'#747c70');rock.addColorStop(1,'#343e39');g.fillStyle=rock;g.beginPath();g.moveTo(x-r,y);g.lineTo(x-r*.75,y-r*.7);g.lineTo(x-r*.1,y-r);g.lineTo(x+r*.65,y-r*.6);g.lineTo(x+r,y);g.lineTo(x+r*.3,y+r*.2);g.closePath();g.fill();g.strokeStyle='#bfc1a344';g.lineWidth=2;g.beginPath();g.moveTo(x-r*.75,y-r*.7);g.lineTo(x-r*.1,y-r);g.lineTo(x+r*.15,y-r*.35);g.stroke();g.fillStyle='#73894b';g.beginPath();g.ellipse(x-r*.25,y-r*.62,r*.36,r*.13,-.3,0,7);g.fill()}
 if(k%2===0){const x=1250,y=260;g.fillStyle='#253d32';g.beginPath();g.ellipse(x,y,230,145,-.15,0,7);g.fill();const water=g.createRadialGradient(x-55,y-40,10,x,y,230);water.addColorStop(0,'#79b5a4');water.addColorStop(.5,'#3c827b');water.addColorStop(1,'#244c4d');g.fillStyle=water;g.beginPath();g.ellipse(x,y,210,128,-.15,0,7);g.fill();
 for(let j=0;j<60;j++){const a=rnd()*6.28,r=Math.sqrt(rnd())*.85,px=x+Math.cos(a)*180*r,py=y+Math.sin(a)*105*r;g.strokeStyle='#d5e6cc44';g.lineWidth=1+rnd()*2;g.beginPath();g.moveTo(px,py);g.lineTo(px+8+rnd()*25,py);g.stroke()}}
 for(let j=0;j<120;j++){const x=rnd()*BW,y=rnd()*TILE_H;if(Math.abs(y-590)<100||Math.abs(y-1050)<90||Math.abs(x-420)<100)continue;
 for(let l=0;l<5;l++){const px=x+(rnd()-.5)*25,py=y+(rnd()-.5)*18;g.strokeStyle='#6b8c46';g.beginPath();g.moveTo(px,py+6);g.lineTo(px,py);g.stroke();g.fillStyle=['#e6c987','#b7a1cb','#e1e0c0'][j%3];g.beginPath();g.arc(px,py,2.5,0,7);g.fill()}}const light=g.createRadialGradient(350,180,0,350,180,1000);light.addColorStop(0,'#ffe6a31c');light.addColorStop(1,'#ffe6a300');g.fillStyle=light;g.fillRect(0,0,BW,TILE_H);g.restore();if(k===0){g.save();g.translate(420,340);g.fillStyle='#394b3e';g.beginPath();g.ellipse(0,0,115,76,0,0,7);g.fill();g.strokeStyle='#b6b99b';g.lineWidth=6;g.beginPath();g.ellipse(0,0,105,67,0,0,7);g.stroke();g.strokeStyle='#82c8b6';g.lineWidth=3;g.beginPath();g.ellipse(0,0,78,48,0,0,7);g.stroke();
 for(let j=0;j<12;j++){const a=j*Math.PI/6;g.save();g.translate(Math.cos(a)*91,Math.sin(a)*57);g.rotate(a);g.fillStyle='#b1d9c4';g.fillRect(-2,-5,4,10);g.restore()}g.restore()}
 return c;
}

// The ruin artwork uses the original doorway at (1060,755) as its anchor.
// Solo already has a functioning gate and three seals at fixed positions.
const RUIN_W=1320,RUIN_H=1300,RUIN_X=320,RUIN_Y=80,RUIN_SCALE=.65;
let sanctuary;
function buildSanctuary(){
 const c=document.createElement('canvas');c.width=RUIN_W;c.height=RUIN_H;
 const g=c.getContext('2d');g.translate(-RUIN_X,-RUIN_Y);
  // The Sunken Sanctuary: distinct flooded ruin on the far side of the forest.
  g.save();
  const cx=1060,cy=700;
  const mist=g.createRadialGradient(cx,cy,90,cx,cy,660);
  mist.addColorStop(0,'#89e2d246');mist.addColorStop(.55,'#3a817d2c');mist.addColorStop(1,'#112b3300');
  g.fillStyle=mist;g.fillRect(320,80,1320,1300);
  g.fillStyle='#152f38';g.beginPath();g.ellipse(cx,cy,520,370,-.18,0,Math.PI*2);g.fill();
  const lake=g.createRadialGradient(cx-110,cy-110,30,cx,cy,530);
  lake.addColorStop(0,'#6baca2');lake.addColorStop(.48,'#327b82');lake.addColorStop(1,'#153e4d');
  g.fillStyle=lake;g.beginPath();g.ellipse(cx,cy,475,325,-.18,0,Math.PI*2);g.fill();
  for(let j=0;j<44;j++){const a=j*2.39996,r=Math.sqrt((j+.5)/44),x=cx+Math.cos(a)*435*r,y=cy+Math.sin(a)*295*r;g.strokeStyle=j%3?'#b1dfd044':'#e1e4b788';g.lineWidth=2+j%3;g.beginPath();g.ellipse(x,y,20+j%5*7,4+j%3*3,-.18,0,Math.PI*2);g.stroke()}
  // Cracked stone causeway leading from the existing trail into the ruin.
  g.strokeStyle='#273c43';g.lineWidth=126;g.beginPath();g.moveTo(420,1050);g.bezierCurveTo(620,980,790,880,cx,cy);g.stroke();
  g.strokeStyle='#8e9d94';g.lineWidth=92;g.stroke();
  g.strokeStyle='#b9b5a2';g.lineWidth=2;
 for(let j=0;j<13;j++){const x=480+j*43,y=1010-j*24;g.beginPath();g.moveTo(x-25,y-13);g.lineTo(x+25,y+10);g.stroke()}
  const temple=g.createLinearGradient(cx,cy-230,cx,cy+150);
  temple.addColorStop(0,'#b8c6b8');temple.addColorStop(.5,'#748d88');temple.addColorStop(1,'#334b50');
  g.fillStyle=temple;g.strokeStyle='#c3d6c6';g.lineWidth=6;
  g.beginPath();g.moveTo(cx-220,cy+130);g.lineTo(cx-190,cy-110);g.lineTo(cx-130,cy-150);g.lineTo(cx+135,cy-150);g.lineTo(cx+200,cy-110);g.lineTo(cx+225,cy+130);g.closePath();g.fill();g.stroke();
  for(let i=-2;i<=2;i++){const x=cx+i*75;g.fillStyle='#506c6d';g.fillRect(x-17,cy-125,34,230);g.fillStyle='#c0c4ac';g.fillRect(x-24,cy-145,48,23);g.fillRect(x-24,cy+90,48,16)}
  g.fillStyle='#152e36';g.beginPath();g.ellipse(cx,cy+60,48,100,0,Math.PI,0);g.fill();
  g.strokeStyle='#86e2d5';g.lineWidth=5;g.shadowColor='#76e9d7';g.shadowBlur=28;
  g.beginPath();g.ellipse(cx,cy+55,52,108,0,Math.PI,0);g.stroke();
  g.shadowBlur=0;
  for(let j=0;j<12;j++){const a=j*Math.PI/6,x=cx+Math.cos(a)*250,y=cy+Math.sin(a)*175;g.fillStyle='#7b948b';g.fillRect(x-11,y-28,22,45);g.fillStyle='#91d4c6';g.beginPath();g.arc(x,y-33,5,0,Math.PI*2);g.fill()}
  g.fillStyle='#f1e8ca';g.strokeStyle='#193b44';g.lineWidth=5;g.font='bold 32px Georgia';g.textAlign='center';g.strokeText('ЗАТОНУВШЕЕ СВЯТИЛИЩЕ',cx,cy-265);g.fillText('ЗАТОНУВШЕЕ СВЯТИЛИЩЕ',cx,cy-265);
  g.restore();
 return c;
}

export function drawForestTerrain(ctx,view,gate){
 for(let k=0;k<FOREST_COUNT;k++){
  const {x,y,w,h}=forestTileBounds(k);
  if(!visible(x,y,w,h,view))continue;
  if(!tiles.has(k))tiles.set(k,buildForestTile(k));
  ctx.drawImage(tiles.get(k),x,y,w,h);
 }
 const x=gate.x+(RUIN_X-1060)*RUIN_SCALE,y=gate.y+(RUIN_Y-755)*RUIN_SCALE;
 const w=RUIN_W*RUIN_SCALE,h=RUIN_H*RUIN_SCALE;
 if(visible(x,y,w,h,view)){
  sanctuary??=buildSanctuary();
  ctx.drawImage(sanctuary,x,y,w,h);
 }
}
