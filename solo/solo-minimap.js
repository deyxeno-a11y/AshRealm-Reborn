// Online updateMiniMap() from main:index.html at 2e19bdffd28428596f37f19f76e1cd81036dc9b0.
// The local window uses the same terrain projection as the Solo world map.
import {drawForestTerrain} from './solo-terrain.js';

export function minimapZone(hero,inTown,gate){
 if(inTown)return 'Эшгард';
 if(Math.hypot(hero.x-gate.x,hero.y-gate.y)<390)return 'Затонувшее святилище';
 return 'Лесная опушка';
}

export function createMinimap(button){
 const canvas=button.querySelector('canvas'),label=button.querySelector('span');
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 let last=-Infinity;
 function dot(x,y,color,r){
  g.fillStyle=color;g.strokeStyle='#101820';g.lineWidth=4;
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();g.stroke();
 }
 return function update(now,{hero,city,background,gate,npcs,mobs,rift,dungeon}){
  button.hidden=!!dungeon;
  if(dungeon||now-last<150)return;
  last=now;
  const z=.32,x=hero.x-w/(2*z),y=hero.y-h/(2*z);
  const view={x,y,w:w/z,h:h/z};
  g.fillStyle='#101b20';g.fillRect(0,0,w,h);
  g.save();g.scale(z,z);g.translate(-x,-y);
  if(x<0||y<0||x+view.w>960||y+view.h>680||!background.naturalWidth)drawForestTerrain(g,view,gate);
  if(background.naturalWidth&&x<960&&x+view.w>0&&y<680&&y+view.h>0)g.drawImage(background,0,0,960,680);
  const nearby=o=>o.x>=x&&o.x<=x+view.w&&o.y>=y&&o.y<=y+view.h;
  for(const m of mobs)if(m.hp>0&&nearby(m))dot(m.x,m.y,'#ed6256',10);
  for(const n of npcs)if(nearby(n))dot(n.x,n.y,'#eac477',15);
  if(rift&&nearby(rift))dot(rift.x,rift.y,'#e78bff',20);
  g.restore();
  g.fillStyle='#83f5ff';g.strokeStyle='#10252c';g.lineWidth=2;
  g.beginPath();g.moveTo(w/2,h/2-9);g.lineTo(w/2+7,h/2+7);
  g.lineTo(w/2,h/2+4);g.lineTo(w/2-7,h/2+7);g.closePath();g.fill();g.stroke();
  g.fillStyle='#f4d9a1';g.font='12px sans-serif';g.fillText('N',w/2-4,13);
  const zone=minimapZone(hero,city,gate);
  if(label.textContent!==zone)label.textContent=zone;
 };
}
