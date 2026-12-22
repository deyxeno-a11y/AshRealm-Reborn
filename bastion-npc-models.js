// Hand-drawn Canvas NPC models for Crystal Bastion. No generated image assets.
export const BASTION_NPCS=[
 {x:316,y:367,name:'Страж',type:'guard',seed:0},
 {x:370,y:385,name:'Страж',type:'guard',seed:1},
 {x:725,y:350,name:'Хранитель портала',type:'keeper'},
 {x:510,y:465,name:'Леди Серафина',type:'seraphina'},
 {x:568,y:400,name:'Житель',type:'villager',seed:0},
 {x:1000,y:535,name:'Торговец',type:'merchant'},
 {x:1125,y:563,name:'Мастер',type:'smith'},
 {x:820,y:498,name:'Житель',type:'villager',seed:1},
 {x:845,y:390,name:'Эйрен · Архивариус',type:'archivist',seed:3}
];
function path(g,pts,fill,stroke='#302b37',lw=2){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}}
function ellipse(g,x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill()}

function specialNpc(g,n,t){
 const p=(a,c,d)=>path(g,a,c,d||'#292333',1.5);
 const E=(x,y,rx,ry,c)=>ellipse(g,x,y,rx,ry,c);
 const sway=Math.sin(t*1.6+(n.seed||0))*1.4;
 g.save();g.translate(n.x,n.y+Math.sin(t*1.4+(n.seed||0))*.8);
 E(0,0,21,5,'#080c1688');
 if(n.type==='seraphina'){
  g.scale(1.25,1.25);
  // flowing silk and long, layered blonde hair: unmistakable heroine silhouette
  E(0,-67,23,38,'#bda0d422');
  p([[-17,-90],[-22,-73],[-25,-34],[-31,-10],[-14,-16],[-9,-66]],'#dfbc77','#ad824f');
  p([[17,-90],[22,-73],[25,-34],[31,-10],[14,-16],[9,-66]],'#dfbc77','#ad824f');
  p([[-11,-48],[-27,-12],[-37,-1],[37,-1],[27,-12],[11,-48]],'#6e3c96','#c9a3e8');
  p([[-13,-51],[-21,-15],[-13,-3],[13,-3],[21,-15],[13,-51]],'#e4d1ef','#eacb92');
  p([[-7,-51],[-11,-9],[0,-3],[11,-9],[7,-51]],'#faf0f2','#c69dcd');
  p([[-16,-67],[-25,-48],[-19,-30],[-12,-42]],'#e8d4f2','#dfb86f');
  p([[16,-67],[25,-48],[19,-30],[12,-42]],'#e8d4f2','#dfb86f');
  p([[-13,-73],[-10,-55],[0,-51],[10,-55],[13,-73],[5,-79],[-5,-79]],'#a876bb','#e7c99a');
  E(0,-58,7,4,'#e2b96e');E(0,-59,3,3,'#9af8f7');
  E(0,-91,12,16,'#f2d2bd');
  E(-12,-91,2,6,'#e8bc9f');E(12,-91,2,6,'#e8bc9f');
  p([[-14,-92],[-15,-107],[-7,-114],[6,-115],[15,-106],[14,-91],[8,-106],[0,-108],[-9,-103]],'#f1d78c','#b78b4c');
  p([[-12,-101],[-16,-77],[-12,-63],[-8,-87]],'#eac77d','#bb9153');
  p([[12,-101],[16,-77],[12,-63],[8,-87]],'#eac77d','#bb9153');
  E(-4.5,-92,1.3,1.7,'#4c4668');E(4.5,-92,1.3,1.7,'#4c4668');
  g.strokeStyle='#b87c83';g.lineWidth=1;g.beginPath();g.moveTo(-3,-84);g.quadraticCurveTo(0,-82,3,-84);g.stroke();
  p([[-10,-108],[-5,-114],[0,-110],[5,-114],[10,-108],[0,-105]],'#f2d78d','#fff2c0');
  E(0,-113,3,4,'#7ee7ec');
  // translucent moving cape, magic halo and floating sparkles
  g.strokeStyle='#8ef4f0';g.lineWidth=1.5;g.globalAlpha=.55;g.beginPath();g.ellipse(0,-83,29+Math.sin(t)*2,47,0,0,Math.PI*2);g.stroke();g.globalAlpha=1;
  g.strokeStyle='#e6c48c';g.lineWidth=3;g.beginPath();g.moveTo(28,-68);g.lineTo(28,-4);g.stroke();
  E(28,-77,7,10,'#8ff4fa');E(28,-77,3,6,'#ffffff');
  for(let i=0;i<7;i++){const a=t*.7+i*2.4;E(Math.sin(a)*31,-69+Math.cos(a)*30,1.5,2,'#d6ffff');}
 }else if(n.type==='archivist'){
  // Eiren: elderly royal archivist, layered midnight-blue robes and a luminous codex.
  g.scale(1.12,1.12);
  const pulse=.65+.35*Math.sin(t*2);
  E(0,-66,27,42,'#73b9da16');
  p([[-14,-35],[-15,-2],[-3,-2],[0,-26],[3,-2],[15,-2],[14,-35]],'#242b3c','#141b2c');
  p([[-18,-75],[-27,-56],[-31,-8],[-21,-3],[-9,-43],[0,-6],[9,-43],[21,-3],[31,-8],[27,-56],[18,-75]],'#253954','#9e9ab5');
  p([[-13,-73],[0,-81],[13,-73],[18,-13],[0,-3],[-18,-13]],'#395776','#b8a578');
  p([[-7,-70],[0,-74],[7,-70],[11,-14],[0,-9],[-11,-14]],'#617c99','#c2b58e');
  p([[-19,-75],[-29,-61],[-24,-46],[-13,-55]],'#455e80','#c5b487');
  p([[19,-75],[29,-61],[24,-46],[13,-55]],'#455e80','#c5b487');
  g.strokeStyle='#b4a27a';g.lineWidth=1;g.beginPath();g.moveTo(-14,-65);g.lineTo(-18,-13);g.moveTo(14,-65);g.lineTo(18,-13);g.stroke();
  for(let j=0;j<4;j++){E(0,-57+j*12,1.5,2,'#c7d8d7')}
  // Collar and narrow neck.
  p([[-9,-81],[0,-74],[9,-81],[6,-89],[-6,-89]],'#c7b59d','#a9967e');
  E(0,-101,13,17,'#d2b49c');
  E(-13,-100,2.5,5,'#bd9e88');E(13,-100,2.5,5,'#bd9e88');
  // Silver hair, high forehead, deep-set eyes and short distinguished beard.
  p([[-15,-103],[-14,-116],[-7,-123],[6,-123],[15,-116],[16,-104],[9,-114],[0,-117],[-10,-111]],'#c4c8cf','#707d8c');
  p([[-15,-107],[-18,-96],[-13,-89],[-11,-107]],'#aeb6c0');
  p([[15,-107],[18,-96],[13,-89],[11,-107]],'#aeb6c0');
  g.strokeStyle='#8b786e';g.lineWidth=1.5;g.beginPath();g.moveTo(-10,-104);g.lineTo(-3,-105);g.moveTo(3,-105);g.lineTo(10,-104);g.stroke();
  E(-5,-101,1.3,1.6,'#344153');E(5,-101,1.3,1.6,'#344153');
  g.strokeStyle='#a17d6c';g.lineWidth=1;g.beginPath();g.moveTo(0,-100);g.lineTo(-2,-94);g.lineTo(2,-93);g.stroke();
  p([[-10,-93],[-8,-86],[-3,-81],[3,-81],[8,-86],[10,-93],[5,-90],[0,-91],[-5,-90]],'#b2b4b7','#777e86');
  // Gold-rimmed crystal monocle and chain.
  g.strokeStyle='#d7c18b';g.lineWidth=1.4;g.beginPath();g.arc(5,-101,6,0,Math.PI*2);g.moveTo(11,-99);g.quadraticCurveTo(16,-87,13,-73);g.stroke();
  E(5,-101,3,3,'#a4f2ff66');
  // Open illuminated grimoire held with both hands.
  p([[-25,-48],[-2,-52],[0,-25],[-24,-20]],'#d9c5a1','#7a664f');
  p([[0,-25],[2,-52],[25,-48],[24,-20]],'#f2e5c7','#7a664f');
  p([[-24,-48],[-4,-50],[-2,-28],[-22,-24]],'#e6d9ba',null);
  p([[4,-50],[24,-48],[22,-24],[2,-28]],'#e9dfc6',null);
  g.strokeStyle='#7d94a1';g.lineWidth=.8;g.beginPath();
  for(let j=0;j<4;j++){g.moveTo(-19,-44+j*4);g.lineTo(-7,-45+j*4);g.moveTo(8,-45+j*4);g.lineTo(20,-44+j*4)}g.stroke();
  g.strokeStyle='#90eaff';g.lineWidth=2;g.beginPath();g.moveTo(0,-52);g.lineTo(0,-24);g.stroke();
  E(0,-39,4+pulse,4+pulse,'#9deaff');
  E(-24,-29,4,5,'#c6a58d');E(24,-29,4,5,'#c6a58d');
  for(let j=0;j<3;j++){const phase=t*.8+j*2.1;E(Math.sin(phase)*22,-49+Math.cos(phase)*13,1.2,1.8,'#c9f8ff')}
 }else if(n.type==='merchant'){
  // Travelling guild merchant: tailored long coat, layered leather, satchel, natural face.
  g.scale(1.04,1.04);
  p([[-15,-35],[-15,-4],[-4,-2],[-1,-26],[3,-2],[15,-4],[14,-35]],'#292b35','#171c27');
  p([[-19,-63],[-25,-47],[-26,-12],[-18,-8],[-11,-47]],'#354b58','#b69565');
  p([[19,-63],[25,-47],[26,-12],[18,-8],[11,-47]],'#354b58','#b69565');
  p([[-18,-66],[-25,-49],[-23,-12],[-13,-4],[0,-11],[13,-4],[23,-12],[25,-49],[18,-66]],'#47616a','#c3a16d');
  p([[-11,-62],[0,-67],[11,-62],[10,-24],[0,-18],[-10,-24]],'#b7a28a','#e1c89c');
  p([[-9,-58],[0,-53],[9,-58],[7,-30],[0,-27],[-7,-30]],'#344750','#c9ab77');
  p([[-19,-64],[-8,-71],[0,-65],[-9,-49],[-19,-47]],'#293e49','#c7a16c');
  p([[19,-64],[8,-71],[0,-65],[9,-49],[19,-47]],'#293e49','#c7a16c');
  p([[-18,-32],[18,-32],[16,-25],[-16,-25]],'#65462f','#c9a36c');
  E(0,-28,4,4,'#d9b46f');
  // Leather cross-body strap and a small ledger pouch.
  g.strokeStyle='#8b5c37';g.lineWidth=5;g.beginPath();g.moveTo(-15,-64);g.lineTo(16,-28);g.stroke();
  p([[17,-36],[32,-34],[33,-13],[19,-12]],'#775238','#d3ad75');
  p([[17,-36],[32,-34],[32,-29],[18,-30]],'#9e744c','#dfc28c');
  E(25,-27,2,2,'#ebc979');
  // Neck, ears, angular head and swept-back dark hair.
  p([[-6,-76],[6,-76],[7,-67],[-7,-67]],'#d5a587','#aa785e');
  E(-14,-88,3,6,'#c79477');E(14,-88,3,6,'#c79477');
  p([[-13,-101],[-11,-80],[-5,-74],[6,-75],[12,-83],[13,-101],[6,-109],[-7,-109]],'#e0b394','#a97760');
  p([[-15,-99],[-12,-110],[-3,-115],[9,-112],[15,-104],[12,-96],[7,-105],[-2,-102],[-11,-96]],'#49362f','#322a2a');
  p([[-13,-100],[-16,-94],[-12,-86],[-10,-99]],'#49362f');
  E(-5,-90,1.4,1.5,'#302d30');E(5,-90,1.4,1.5,'#302d30');
  g.strokeStyle='#705047';g.lineWidth=1;g.beginPath();g.moveTo(-8,-95);g.lineTo(-3,-96);g.moveTo(3,-96);g.lineTo(8,-95);g.moveTo(-2,-80);g.quadraticCurveTo(1,-78,4,-81);g.stroke();
  // Folded scroll in hand.
  p([[-28,-39],[-36,-41],[-37,-19],[-28,-17]],'#d8c8a5','#927b5b');
  g.strokeStyle='#8b795e';g.lineWidth=1;g.beginPath();g.moveTo(-33,-38);g.lineTo(-33,-20);g.stroke();
  // Tailored coat seams, embroidered guild insignia and realistic fabric folds.
  g.strokeStyle='#8aa1a0';g.lineWidth=.85;g.beginPath();
  g.moveTo(-18,-47);g.quadraticCurveTo(-19,-28,-15,-8);
  g.moveTo(18,-47);g.quadraticCurveTo(20,-27,15,-8);
  g.moveTo(-7,-29);g.lineTo(-10,-7);g.moveTo(7,-29);g.lineTo(10,-7);g.stroke();
  p([[-14,-54],[-9,-56],[-7,-43],[-12,-41]],'#657c7c','#d3b37c',.65);
  p([[14,-54],[9,-56],[7,-43],[12,-41]],'#657c7c','#d3b37c',.65);
  for(let i=0;i<4;i++){E(3,-49+i*7,1.2,1.2,'#e5bd79')}
  g.strokeStyle='#e0b878';g.lineWidth=1;g.beginPath();g.arc(-13,-45,4,0,Math.PI*2);g.stroke();
  E(-13,-45,1.6,1.6,'#b5e5dd');
  // Fine leatherwork on the satchel, with clasp and stitched edges.
  g.strokeStyle='#b58b61';g.lineWidth=.8;g.setLineDash([2,2]);
  g.beginPath();g.moveTo(20,-17);g.lineTo(30,-17);g.lineTo(30,-31);g.stroke();g.setLineDash([]);
  p([[23,-31],[28,-31],[27,-25],[24,-25]],'#d3b47d','#795b3c',.6);
  // Slight asymmetry in facial features, defined nose and short trimmed beard.
  p([[-10,-83],[-8,-77],[-3,-74],[5,-75],[10,-80],[9,-77],[4,-71],[-4,-71],[-10,-77]],'#765347',null);
  g.strokeStyle='#ab795f';g.lineWidth=.8;g.beginPath();g.moveTo(1,-90);g.lineTo(-1,-85);g.lineTo(2,-84);g.stroke();
  E(-5,-90,1,1,'#282b2e');E(5,-90,1,1,'#282b2e');
  g.strokeStyle='#bd8a70';g.beginPath();g.moveTo(-11,-85);g.lineTo(-8,-83);g.moveTo(8,-83);g.lineTo(11,-85);g.stroke();
  g.strokeStyle='#c18b75';g.beginPath();g.moveTo(-3,-77);g.quadraticCurveTo(1,-76,4,-78);g.stroke();
  // Individual hair locks and soft rim highlights.
  p([[-12,-104],[-5,-113],[3,-113],[-4,-106]],'#695047',null);
  p([[4,-112],[11,-108],[13,-101],[7,-105]],'#392d2d',null);
  g.strokeStyle='#98745d';g.lineWidth=.7;g.beginPath();g.moveTo(-7,-110);g.lineTo(-2,-108);g.stroke();
  // Gloved hand holding the scroll, animated with subtle idle breathing.
  E(-26,-38+Math.sin(t*1.6)*.8,5,6,'#c49a7b');
  p([[-38,-42],[-29,-43],[-28,-18],[-38,-17]],'#e3d4ae','#967e5d',1);
  g.strokeStyle='#aa906b';g.lineWidth=.7;g.beginPath();g.moveTo(-35,-37);g.lineTo(-31,-37);g.moveTo(-35,-23);g.lineTo(-31,-23);g.stroke();
 }else if(n.type==='smith'){
  // Veteran runesmith of the Bastion: sturdy silhouette, layered workwear, forged tools.
  g.scale(1.1,1.1);
  const breathe=Math.sin(t*1.7)*.8;
  p([[-17,-35],[-18,-3],[-5,-2],[-2,-28],[3,-2],[18,-3],[17,-35]],'#30343d','#1b242e');
  p([[-22,-73],[-30,-59],[-31,-33],[-19,-30],[-14,-61]],'#a87960','#684a3a');
  p([[22,-73],[30,-59],[31,-33],[19,-30],[14,-61]],'#a87960','#684a3a');
  p([[-24,-77],[-14,-83],[14,-83],[24,-77],[26,-47],[-26,-47]],'#46535a','#b6a18b');
  p([[-17,-72],[-10,-77],[0,-71],[10,-77],[17,-72],[15,-40],[-15,-40]],'#67777b','#b9a98a');
  // Rolled-up sleeves, leather cuffs and steel shoulder guards.
  p([[-26,-68],[-31,-55],[-27,-49],[-19,-54]],'#53616a','#b7a68a');
  p([[26,-68],[31,-55],[27,-49],[19,-54]],'#53616a','#b7a68a');
  p([[-28,-47],[-19,-47],[-18,-39],[-29,-39]],'#5b3b30','#c29a70');
  p([[28,-47],[19,-47],[18,-39],[29,-39]],'#5b3b30','#c29a70');
  p([[-16,-67],[0,-72],[16,-67],[20,-10],[0,-5],[-20,-10]],'#76543b','#caa675',1.6);
  p([[-10,-62],[10,-62],[14,-15],[0,-12],[-14,-15]],'#8b6243','#d5b17e',.8);
  g.strokeStyle='#b99365';g.lineWidth=1.1;g.beginPath();g.moveTo(-12,-54);g.lineTo(-15,-15);g.moveTo(12,-54);g.lineTo(15,-15);g.stroke();
  p([[-20,-38],[20,-38],[19,-30],[-19,-30]],'#513d31','#b99a70');
  for(let i=0;i<4;i++){E(0,-56+i*11,1.8,2,'#e1bc83')}
  // Tool belt: tongs, small chisel, rune plates.
  p([[-23,-36],[-13,-35],[-14,-22],[-23,-23]],'#414a51','#a6afb1');
  p([[13,-35],[23,-36],[24,-21],[14,-23]],'#424a4f','#a6afb1');
  g.strokeStyle='#b5bec0';g.lineWidth=2;g.beginPath();g.moveTo(-19,-32);g.lineTo(-18,-17);g.moveTo(-17,-32);g.lineTo(-18,-17);g.stroke();
  E(19,-30,3,3,'#b9dfe2');
  // Neck and mature face, cropped silver-streaked hair, defined brow and beard.
  p([[-7,-84],[7,-84],[8,-72],[-8,-72]],'#c18c70','#8d604e');
  E(-15,-98,3,6,'#b98468');E(15,-98,3,6,'#b98468');
  p([[-14,-108],[-13,-89],[-7,-80],[7,-80],[14,-89],[14,-108],[6,-117],[-6,-117]],'#d3a183','#956a54');
  p([[-16,-109],[-13,-119],[-2,-122],[10,-118],[17,-110],[13,-105],[8,-115],[-3,-112],[-13,-104]],'#393a3b','#24292d');
  p([[-13,-115],[-5,-121],[0,-118],[-7,-112]],'#858586',null);
  p([[9,-118],[15,-112],[13,-108],[5,-115]],'#686b6d',null);
  g.strokeStyle='#5b453d';g.lineWidth=2;g.beginPath();g.moveTo(-10,-100);g.lineTo(-3,-102);g.moveTo(3,-102);g.lineTo(10,-100);g.stroke();
  E(-6,-97,1.5,1.7,'#313536');E(6,-97,1.5,1.7,'#313536');
  g.strokeStyle='#a7735c';g.lineWidth=1.1;g.beginPath();g.moveTo(0,-97);g.lineTo(-2,-91);g.lineTo(2,-90);g.stroke();
  p([[-13,-91],[-10,-83],[-4,-78],[5,-78],[11,-84],[13,-92],[7,-88],[0,-90],[-7,-88]],'#56504a','#373739');
  p([[-7,-85],[0,-83],[7,-85],[4,-79],[-4,-79]],'#78716a',null);
  // Forge hammer with wrapped grip and angular steel head.
  const handY=-39+breathe;
  g.strokeStyle='#74533c';g.lineWidth=6;g.beginPath();g.moveTo(27,-56);g.lineTo(38,-7);g.stroke();
  g.strokeStyle='#bd9670';g.lineWidth=1;g.beginPath();g.moveTo(29,-47);g.lineTo(33,-28);g.stroke();
  p([[13,-61],[43,-67],[49,-56],[21,-50]],'#8d9da4','#313e48',2);
  p([[15,-61],[42,-66],[38,-62],[18,-57]],'#d4e0e0',null);
  p([[42,-66],[49,-56],[45,-53],[39,-62]],'#596b77',null);
  E(26,handY,5,6,'#c38e71');
  // Subtle glowing runic badge on the apron.
  E(-10,-29,6,7,'#283f48');
  g.strokeStyle='#89e7e7';g.lineWidth=1.2;g.beginPath();g.moveTo(-13,-30);g.lineTo(-10,-35);g.lineTo(-7,-30);g.lineTo(-10,-24);g.closePath();g.stroke();
  E(-10,-29,1.3,1.3,'#d6ffff');
 }else{
  // slimmer civilian with hood, asymmetrical satchel and walking stick
  p([[-11,-34],[-13,-3],[-3,-2],[0,-24],[3,-2],[12,-3],[11,-34]],'#3c3a3b');
  p([[-13,-67],[-21,-56],[-24,-9],[-8,-7],[0,-17],[10,-7],[24,-9],[21,-56],[13,-67]],n.seed?'#486778':'#617453','#bca77d');
  p([[-10,-67],[0,-72],[10,-67],[8,-32],[-8,-32]],n.seed?'#a0a4a0':'#c3a879','#ddc79b');
  E(0,-88,12,15,'#d4aa88');
  p([[-14,-92],[-14,-103],[-6,-110],[7,-109],[14,-101],[14,-92],[8,-101],[-8,-101]],n.seed?'#55493e':'#6d5542');
  E(-4,-89,1.3,1.5,'#2e3231');E(4,-89,1.3,1.5,'#2e3231');
  p([[9,-46],[24,-40],[23,-23],[12,-25]],'#7c5b3e','#d4b16c');
  g.strokeStyle='#c4a078';g.lineWidth=2;g.beginPath();g.moveTo(-25,-49);g.lineTo(-25,-2);g.stroke();
 }
 g.restore();
}

export function drawBastionNpc(g,n,t=0){
 if(['seraphina','merchant','smith','villager','archivist'].includes(n.type)){specialNpc(g,n,t);return;}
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
