// Offline version of the map panel in main:index.html (2e19bdffd28428596f37f19f76e1cd81036dc9b0).
import {drawForestTerrain} from './solo-terrain.js';

const VIEWS=Object.freeze({
 city:{label:'Эшгард',x:0,y:0,w:960,h:680},
 forest:{label:'Лесная опушка',x:-1400,y:-970,w:4000,h:2770},
 world:{label:'Весь мир',x:-1600,y:-1000,w:4200,h:2800}
});
const spotRadius=82;
const inside=(p,b)=>p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h;

export function mapSpotAt(spots,x,y){
 let best=null,distance=spotRadius*1.4;
 for(const spot of spots){
  const next=Math.hypot(spot.x-x,spot.y-y);
  if(next<distance){best=spot;distance=next;}
 }
 return best;
}

export function addTerritoryMap(host,{hero,background,gate,spots,questMob,city,rift,itemName,itemIcon}){
 let view=city?'city':'forest',selected=null;
 const tabs=document.createElement('div');
 tabs.className='solo-map-tabs';
 const frame=document.createElement('div');frame.className='solo-map-frame';
 const art=document.createElement('canvas');
 art.setAttribute('aria-label','Карта Эшгарда и Лесной опушки');
 frame.append(art);
 const legend=document.createElement('p');
 const details=document.createElement('div');details.className='solo-map-details';
 details.setAttribute('aria-live','polite');
 const items=document.createElement('div');items.className='solo-map-territories';
 function show(spot){
  selected=spot;details.replaceChildren();
  if(!spot){details.textContent='Выбери территорию для просмотра добычи';return;}
  const {def}=spot;
  const title=document.createElement('strong');
  title.textContent=(def.kind===questMob?'◆ Цель задания · ':'')+def.territory+' · '+def.name;
  const summary=document.createElement('p');
  summary.textContent=def.level+' ур. · '+spot.count+' монстров · '+def.hp+' HP';
  const loot=document.createElement('p');loot.className='solo-map-loot';
  const icon=itemIcon(def.drop);
  if(icon){const img=document.createElement('img');img.src=icon;img.alt='';loot.append(img);}
  loot.append(itemName(def.drop)+' ×10 · Шанс '+Math.round(def.chance*100)+'%');
  details.append(title,summary,loot);
 }
 function render(){
  const b=VIEWS[view];
  art.width=1000;art.height=Math.round(art.width*b.h/b.w);
  const g=art.getContext('2d');
  g.scale(art.width/b.w,art.height/b.h);g.translate(-b.x,-b.y);
  g.fillStyle='#1b3024';g.fillRect(b.x,b.y,b.w,b.h);
  if(view!=='city')drawForestTerrain(g,b,gate);
  if(background.naturalWidth)g.drawImage(background,0,0,960,680);
  if(view==='city'){
   g.fillStyle='#f4d393';g.font='bold 20px Georgia';g.textAlign='center';
   for(const npc of [[683,389,'Бакалея'],[350,397,'Склад'],[517,389,'Крафтер']])g.fillText(npc[2],npc[0],npc[1]);
  }else{
   for(const [i,spot] of spots.entries()){
    const active=spot.def.kind===questMob||selected===spot;
    g.strokeStyle=active?'#a2f5bf':'#e8c77b';g.fillStyle=active?'#235d42':'#16241d';g.lineWidth=active?10:7;
    g.beginPath();g.arc(spot.x,spot.y,spotRadius,0,Math.PI*2);g.fill();g.stroke();
    g.fillStyle='#ffe4a1';g.font='bold 83px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText(i+1,spot.x,spot.y);
   }
   if(rift){
    g.fillStyle='#f15e40';g.beginPath();g.arc(rift.x,rift.y,42,0,Math.PI*2);g.fill();
    g.font='bold 70px Georgia';g.textAlign='center';g.fillStyle='#ffd4a2';g.fillText('Разлом',rift.x,rift.y-95);
   }
  }
  if(inside(hero,b)){
   const size=view==='city'?30:105;
   g.save();g.beginPath();g.arc(hero.x,hero.y,size/2,0,Math.PI*2);g.clip();
   g.fillStyle='#173047';g.fillRect(hero.x-size/2,hero.y-size/2,size,size);
   g.fillStyle='#ededcf';g.beginPath();g.arc(hero.x,hero.y,size/4,0,Math.PI*2);g.fill();
   g.restore();g.strokeStyle='#8cdbff';g.lineWidth=view==='city'?3:12;
   g.beginPath();g.arc(hero.x,hero.y,size/2,0,Math.PI*2);g.stroke();
  }
  legend.textContent=view==='forest'?spots.length+' территорий · Выбери область для просмотра монстров и добычи':view==='world'?'Эшгард · Лесная опушка':'Светлая метка показывает положение героя';
  for(const button of tabs.children)button.setAttribute('aria-pressed',String(button.dataset.mapView===view));
 }
 for(const [id,{label}] of Object.entries(VIEWS)){
  const button=document.createElement('button');
  button.type='button';button.dataset.mapView=id;button.textContent=label;
  button.onclick=()=>{view=id;render();};tabs.append(button);
 }
 art.onclick=e=>{
  if(view==='city')return;
  const r=art.getBoundingClientRect(),b=VIEWS[view];
  const point={x:b.x+(e.clientX-r.left)*b.w/r.width,y:b.y+(e.clientY-r.top)*b.h/r.height};
  const spot=mapSpotAt(spots,point.x,point.y);
  if(spot)show(spot);else if(view==='world')view=inside(point,VIEWS.city)?'city':'forest';
  render();
 };
 for(const {spot,i} of spots.map((spot,i)=>({spot,i})).sort((a,b)=>a.spot.def.level-b.spot.def.level)){
  const button=document.createElement('button');button.type='button';
  button.textContent=(i+1)+'. '+spot.def.territory+' · '+spot.def.level+' ур.';
  button.onclick=()=>{view='forest';show(spot);render();};
  items.append(button);
 }
 host.append(tabs,frame,legend,details,items);
 show(spots.find(s=>s.def.kind===questMob));render();
}
