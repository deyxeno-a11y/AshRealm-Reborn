// Hand-drawn Canvas NPC models for Crystal Bastion. No generated image assets.
export const BASTION_NPCS=[
 {x:361,y:277,name:'Страж',type:'guard',seed:0},
 {x:436,y:306,name:'Страж',type:'guard',seed:1},
 {x:722,y:301,name:'Хранитель портала',type:'keeper'},
 {x:699,y:449,name:'Леди Серафина',type:'seraphina'},
 {x:1105,y:463,name:'Житель',type:'villager',seed:0},
 {x:1358,y:530,name:'Торговец',type:'merchant'},
 {x:1540,y:574,name:'Мастер',type:'smith'},
 {x:722,y:319,name:'Житель',type:'villager',seed:1}
];
function path(g,pts,fill,stroke='#302b37',lw=2){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}}
function ellipse(g,x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}
export function drawBastionNpc(g,n,t=0){
 const bob=Math.sin(t*1.8+(n.seed||0))*1.1;
 g.save();g.translate(n.x,n.y+bob);
 const size=n.type==='seraphina'?1.18:n.type==='keeper'?1.1:1;
 g.scale(size,size);
 ellipse(g,0,1,20,6,'#0c111b88');
 // Grounded feet and cloth motion
 const sway=Math.sin(t*1.3+(n.seed||0))*.8;
 const dark='#242b38',gold='#d5ae65',silver='#b8c9d1';
 const robe=n.type==='seraphina'?'#6b3b9b':n.type==='keeper'?'#493a71':n.type==='merchant'?'#7d5032':n.type==='smith'?'#69544c':n.type==='guard'?'#41566b':'#45655c';
 // Legs, boots, tunic and layered coat
 path(g,[[-12,-9],[-7,-35],[7,-35],[12,-9],[6,0],[1,0],[0,-23],[-2,0],[-8,0]],dark);
 path(g,[[-17,-51],[-10,-67],[10,-67],[17,-51],[23+sway,-7],[10,-4],[0,-12],[-10,-4],[-23-sway,-7]],robe);
 path(g,[[-22,-9],[-14,-18],[-7,-8],[-12,-3]],'#172330',gold,.8);
 path(g,[[22,-9],[14,-18],[7,-8],[12,-3]],'#172330',gold,.8);
 path(g,[[-12,-59],[0,-66],[12,-59],[9,-52],[0,-56],[-9,-52]],n.type==='seraphina'?'#bd91e5':'#526777',gold,1);
 path(g,[[-12,-63],[0,-69],[12,-63],[7,-22],[0,-15],[-7,-22]],n.type==='seraphina'?'#d8c1ed':'#8797a4',gold,1.2);
 path(g,[[-17,-54],[-23,-44],[-22,-27],[-15,-24],[-11,-47]],robe,gold,1);
 path(g,[[17,-54],[23,-44],[22,-27],[15,-24],[11,-47]],robe,gold,1);
 ellipse(g,0,-42,10,3,gold);
 path(g,[[-3,-44],[3,-44],[4,-40],[-4,-40]],'#e9d7a0',null);
 // Embroidery and layered garment seams
 g.strokeStyle=gold;g.lineWidth=1;g.beginPath();g.moveTo(-7,-35);g.lineTo(-10,-12);g.moveTo(7,-35);g.lineTo(10,-12);g.stroke();
 // Neck and face
 g.fillStyle='#dcb59a';g.fillRect(-4,-77,8,11);
 ellipse(g,0,-88,13,16,n.type==='guard'||n.type==='keeper'?'#a9a6a4':'#e9c4a6');
 ellipse(g,-8,-91,3,6,'#ffffff22');
 // Hair and helmets
 if(n.type==='guard'||n.type==='keeper'){
 path(g,[[-14,-88],[-11,-103],[0,-109],[11,-103],[14,-88],[8,-94],[-8,-94]],n.type==='keeper'?'#b3b8cb':'#8c9da8',gold,1.5);
 path(g,[[-15,-87],[15,-87],[12,-82],[-12,-82]],'#4b5666',gold,1.4);
 }else{
 path(g,[[-14,-87],[-15,-101],[-8,-109],[7,-109],[15,-101],[13,-85],[9,-99],[-8,-101]],n.type==='seraphina'?'#e9d18a':n.type==='smith'?'#46362d':'#6d4732');
 if(n.type==='seraphina'){path(g,[[-15,-99],[-18,-73],[-12,-64],[-9,-89]],'#e9d18a');path(g,[[15,-99],[18,-73],[12,-64],[9,-89]],'#e9d18a');}
 ellipse(g,-5,-88,1.2,1.5,'#26333b');ellipse(g,5,-88,1.2,1.5,'#26333b');
 g.strokeStyle='#68483f';g.lineWidth=1.1;g.beginPath();g.moveTo(-8,-94);g.lineTo(-3,-95);g.moveTo(3,-95);g.lineTo(8,-94);g.stroke();
 ellipse(g,0,-85,1.6,2,'#c38c76');
 g.strokeStyle='#a36b62';g.lineWidth=1;g.beginPath();g.arc(0,-84,3,0.15,Math.PI-.15);g.stroke();
 }
 if(n.type==='guard'||n.type==='keeper'){
 // Polearm, shield and shoulder armor
 path(g,[[-23,-62],[-13,-69],[-5,-63],[-12,-52],[-22,-52]],silver,gold,1.5);
 path(g,[[23,-62],[13,-69],[5,-63],[12,-52],[22,-52]],silver,gold,1.5);
 g.strokeStyle='#bca06a';g.lineWidth=3;g.beginPath();g.moveTo(24,-82);g.lineTo(24,-3);g.stroke();
 path(g,[[24,-107],[17,-92],[24,-80],[31,-92]],silver,gold,1);
 }else if(n.type==='seraphina'){
 ellipse(g,0,-111,5,4,'#79f4f3');
 // Crystal goddess mantle, shoulders, luminous staff
 path(g,[[-16,-66],[-27,-52],[-20,-31],[-12,-46]],'#d2b4ec',gold,1);
 path(g,[[16,-66],[27,-52],[20,-31],[12,-46]],'#d2b4ec',gold,1);
 g.strokeStyle='#d6bdf6';g.lineWidth=2;g.beginPath();g.moveTo(26,-67);g.lineTo(26,-4);g.stroke();
 ellipse(g,26,-73,6+Math.sin(t*2)*.5,9,'#8bf6f0');ellipse(g,26,-73,3,5,'#e8ffff');
 for(let i=0;i<3;i++)ellipse(g,26+Math.sin(t+i*2)*8,-73+Math.cos(t+i*2)*9,1.5,1.5,'#bdfcff');
 path(g,[[-8,-110],[0,-118],[8,-110]],'#d9b96f',null);
 }else if(n.type==='merchant'){
 path(g,[[-12,-37],[12,-37],[16,-22],[-16,-22]],'#a47845',gold,1);
 ellipse(g,0,-29,5,5,'#e2c36b');
 path(g,[[-17,-63],[0,-72],[17,-63],[13,-55],[-13,-55]],'#b28a53',gold,1);
 path(g,[[-17,-26],[17,-26],[19,-13],[-19,-13]],'#5a3826',gold,1);
 for(let i=-1;i<=1;i++)ellipse(g,i*8,-18,2.5,2.5,'#eac46d');
 }else if(n.type==='smith'){
 g.strokeStyle='#8d9da4';g.lineWidth=5;g.beginPath();g.moveTo(19,-47);g.lineTo(31,-21);g.stroke();
 path(g,[[16,-50],[33,-57],[37,-47],[22,-41]],silver,dark);
 path(g,[[-14,-56],[14,-56],[17,-10],[-17,-10]],'#3d322e','#b9976c',1.4);
 for(let i=-1;i<=1;i++)ellipse(g,i*7,-35,1.5,2,'#d4a15f');
 }
 // Animated subtle breathing and highlight
 g.globalAlpha=.06+.025*Math.sin(t*2);ellipse(g,0,-59,7,12,'#ffffff');g.globalAlpha=1;g.restore();
}
