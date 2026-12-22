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
 const size=n.type==='seraphina'?1.3:n.type==='keeper'?1.2:1;
 g.scale(size,size);
 ellipse(g,0,1,20,6,'#0c111b88');
 const dark='#242b38',gold='#d5ae65',silver='#b8c9d1';
 const robe=n.type==='seraphina'?'#6b3b9b':n.type==='keeper'?'#493a71':n.type==='merchant'?'#7d5032':n.type==='smith'?'#69544c':n.type==='guard'?'#41566b':'#45655c';
 // Legs, boots, tunic and layered coat
 path(g,[[-12,-9],[-7,-35],[7,-35],[12,-9],[6,0],[1,0],[0,-23],[-2,0],[-8,0]],dark);
 path(g,[[-17,-51],[-10,-67],[10,-67],[17,-51],[23,-7],[10,-4],[0,-12],[-10,-4],[-23,-7]],robe);
 path(g,[[-12,-63],[0,-69],[12,-63],[7,-22],[0,-15],[-7,-22]],n.type==='seraphina'?'#d8c1ed':'#8797a4',gold,1.2);
 path(g,[[-17,-54],[-23,-44],[-22,-27],[-15,-24],[-11,-47]],robe,gold,1);
 path(g,[[17,-54],[23,-44],[22,-27],[15,-24],[11,-47]],robe,gold,1);
 ellipse(g,0,-42,10,3,gold);
 // Neck and face
 g.fillStyle='#dcb59a';g.fillRect(-4,-77,8,11);
 ellipse(g,0,-88,13,16,n.type==='guard'||n.type==='keeper'?'#a9a6a4':'#e9c4a6');
 // Hair and helmets
 if(n.type==='guard'||n.type==='keeper'){
 path(g,[[-14,-88],[-11,-103],[0,-109],[11,-103],[14,-88],[8,-94],[-8,-94]],n.type==='keeper'?'#b3b8cb':'#8c9da8',gold,1.5);
 path(g,[[-15,-87],[15,-87],[12,-82],[-12,-82]],'#4b5666',gold,1.4);
 }else{
 path(g,[[-14,-87],[-15,-101],[-8,-109],[7,-109],[15,-101],[13,-85],[9,-99],[-8,-101]],n.type==='seraphina'?'#e9d18a':n.type==='smith'?'#46362d':'#6d4732');
 if(n.type==='seraphina'){path(g,[[-15,-99],[-18,-73],[-12,-64],[-9,-89]],'#e9d18a');path(g,[[15,-99],[18,-73],[12,-64],[9,-89]],'#e9d18a');}
 ellipse(g,-5,-88,1.2,1.5,'#26333b');ellipse(g,5,-88,1.2,1.5,'#26333b');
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
 path(g,[[-8,-110],[0,-118],[8,-110]],'#d9b96f',null);
 }else if(n.type==='merchant'){
 path(g,[[-12,-37],[12,-37],[16,-22],[-16,-22]],'#a47845',gold,1);
 ellipse(g,0,-29,5,5,'#e2c36b');
 }else if(n.type==='smith'){
 g.strokeStyle='#8d9da4';g.lineWidth=5;g.beginPath();g.moveTo(19,-47);g.lineTo(31,-21);g.stroke();
 path(g,[[16,-50],[33,-57],[37,-47],[22,-41]],silver,dark);
 }
 // Animated subtle breathing and highlight
 g.globalAlpha=.12+.06*Math.sin(t*2);ellipse(g,0,-59,9,15,'#ffffff');g.restore();
}
