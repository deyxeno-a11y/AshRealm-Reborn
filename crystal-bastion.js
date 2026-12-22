// Crystal Bastion — shared city definition for online world integration.
export const BASTION=Object.freeze({id:'crystal-bastion',name:'Кристальный бастион',width:1672,height:941,spawn:{x:568,y:514},background:'./crystal-bastion.webp',npcs:[{x:550,y:480,role:'story',name:'Леди Серафина · Хранительница бастиона'},{x:285,y:349,role:'mentor',name:'Наставники'},{x:729,y:327,role:'portal',name:'Портал'},{x:1004,y:514,role:'merchant',name:'Бакалея'},{x:1130,y:548,role:'craft',name:'Крафтер'}]});
export const BASTION_ZONES=[[[1190,535],[1290,520],[1650,520],[1650,915],[1220,915],[1170,760]],[[270,685],[435,640],[650,620],[900,615],[1070,612],[1210,610],[1250,890],[60,890],[60,760]],[[408,493],[478,454],[604,448],[683,472],[742,509],[706,555],[624,573],[502,570],[430,548]],[[422,530],[498,552],[435,640],[359,685],[270,706],[290,670]],[[650,489],[735,480],[901,503],[975,477],[1090,490],[1197,535],[1208,610],[1070,612],[960,561],[733,547]],[[570,457],[606,389],[659,354],[748,355],[791,380],[704,419],[661,474]],[[647,355],[680,315],[784,311],[806,351],[748,375],[669,375]],[[475,481],[412,437],[340,407],[286,389],[251,357],[302,345],[372,390],[452,413],[519,459]]];
export function bastionWalkable(x,y){return BASTION_ZONES.some(p=>{let b=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],d=p[j];if((a[1]>y)!=(d[1]>y)&&x<(d[0]-a[0])*(y-a[1])/(d[1]-a[1])+a[0])b=!b;}return b;});}

// Reserve a separate tile east of the entire forest and valley overworld; never overlap the valley.
export const BASTION_ORIGIN=Object.freeze({x:1672*8,y:0});
export function bastionWorldPoint(x,y){return {x:BASTION_ORIGIN.x+x,y:BASTION_ORIGIN.y+y};}
export function bastionLocalPoint(x,y){return {x:x-BASTION_ORIGIN.x,y:y-BASTION_ORIGIN.y};}
export function inBastion(x,y){const p=bastionLocalPoint(x,y);return p.x>=0&&p.y>=0&&p.x<BASTION.width&&p.y<BASTION.height;}
export function bastionWorldWalkable(x,y){const p=bastionLocalPoint(x,y);return bastionWalkable(p.x,p.y);}
export const BASTION_SPAWN=Object.freeze(bastionWorldPoint(BASTION.spawn.x,BASTION.spawn.y));
