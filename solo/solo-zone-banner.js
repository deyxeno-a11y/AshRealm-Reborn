// Original zone names, subtitles and 2.6 s timing: main 2e19bdf:index.html,
// updateWorldZone() and rebornZoneBanner(). Solo uses its own map boundaries.
const subtitles=new Map([
 ['Эшгард','Мирная зона'],
 ['Лесная опушка','Охотничья зона'],
 ['Затонувшее святилище','Древние руины']
]);
export function createZoneBanner(banner){
 const title=banner.querySelector('strong'),subtitle=banner.querySelector('small');
 let last,timer;
 return function showZone(zone){
  if(zone===last)return;
  last=zone;
  clearTimeout(timer);
  if(!subtitles.has(zone)){
   banner.classList.remove('visible');
   title.textContent=subtitle.textContent='';
   return;
  }
  title.textContent=zone;
  subtitle.textContent=subtitles.get(zone);
  banner.classList.add('visible');
  timer=setTimeout(()=>banner.classList.remove('visible'),2600);
 };
}
