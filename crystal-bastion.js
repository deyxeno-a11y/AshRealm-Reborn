// Crystal Bastion — shared city definition for online world integration.
export const BASTION=Object.freeze({id:'crystal-bastion',name:'Кристальный бастион',width:1672,height:941,spawn:{x:568,y:514},background:'./crystal-bastion.webp',npcs:[{x:550,y:480,role:'story',name:'Леди Серафина · Хранительница бастиона'},{x:285,y:349,role:'mentor',name:'Наставники'},{x:729,y:327,role:'portal',name:'Портал'},{x:1004,y:514,role:'merchant',name:'Бакалея'},{x:1130,y:548,role:'craft',name:'Крафтер'}]});
// Continuous accessible plaza: decorative SVG structures do not create invisible collision walls.
export const BASTION_ZONES=[[[18,18],[1654,18],[1654,923],[18,923]]];
export function bastionWalkable(x,y){return BASTION_ZONES.some(p=>{let b=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],d=p[j];if((a[1]>y)!=(d[1]>y)&&x<(d[0]-a[0])*(y-a[1])/(d[1]-a[1])+a[0])b=!b;}return b;});}

// Reserve a separate tile east of the entire forest and valley overworld; never overlap the valley.
export const BASTION_ORIGIN=Object.freeze({x:1672*8,y:0});
export function bastionWorldPoint(x,y){return {x:BASTION_ORIGIN.x+x,y:BASTION_ORIGIN.y+y};}
export function bastionLocalPoint(x,y){return {x:x-BASTION_ORIGIN.x,y:y-BASTION_ORIGIN.y};}
export function inBastion(x,y){const p=bastionLocalPoint(x,y);return p.x>=0&&p.y>=0&&p.x<BASTION.width&&p.y<BASTION.height;}
export function bastionWorldWalkable(x,y){const p=bastionLocalPoint(x,y);return bastionWalkable(p.x,p.y);}
export const BASTION_SPAWN=Object.freeze(bastionWorldPoint(BASTION.spawn.x,BASTION.spawn.y));
