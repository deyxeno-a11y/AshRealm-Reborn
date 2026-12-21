// Original online AshRealm skill artwork paths for the matching Solo skills.
// These are visual assets only; combat and progression are unchanged.
const PATHS={"mage":["M8 42 38 12 28 14 43 5 40 23 36 17 13 46Z","M10 31Q4 12 26 8Q46 8 43 28Q40 43 22 41Q8 39 15 24Q22 12 34 22Q38 32 25 34","M24 4 30 18 44 24 30 30 24 44 18 30 4 24 18 18Z","M7 33 24 12 20 28 41 14 30 35 33 40 17 40","M24 5Q12 21 12 29A12 12 0 0 0 36 29Q36 21 24 5Z M18 29h12M24 23v12","M24 5 41 12 38 31 24 44 10 31 7 12Z M24 12v23M14 23h20","M24 5Q36 17 33 23Q43 20 40 34Q34 47 24 44Q8 42 9 29Q10 21 19 16L18 28Q28 23 24 5Z"],"warrior":["M5 31Q18 5 40 15Q49 34 25 40Q10 44 9 31M11 34L34 11M34 11L32 19 40 12Z","M4 40L16 25 20 40 29 18 33 32 44 8 M8 8L40 40"],"necromancer":["M9 20Q9 6 24 5Q39 6 39 20L34 27 33 36H15L14 27Z M15 18H20M28 18H33M21 30H27M18 36V40M24 36V40M30 36V40","M8 38L35 11 40 8 38 16 15 43Z M6 29L19 42M29 6L40 6 40 17"],"archer":["M8 36L38 10M38 10L26 13M38 10L35 23M9 41L22 29","M8 38L32 6M18 42L42 10M4 25L29 7M17 36L43 18"]};
const COLORS={"mage":"#ff8b43","warrior":"#e9b76d","archer":"#88d5a0","necromancer":"#9bdaaa"};
export function skillArtwork(heroClass,index){
 const path=PATHS[heroClass]?.[index];if(!path)return '';
 const color=heroClass==='mage'?(index===0?'#ff8b43':'#ffb14b'):COLORS[heroClass];
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="5" fill="#101722"/><circle cx="24" cy="24" r="20" fill="'+color+'" opacity=".18"/><rect x="1" y="1" width="46" height="46" rx="4" fill="none" stroke="'+color+'" stroke-width="1.8"/><path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="6" opacity=".42" stroke-linejoin="round" stroke-linecap="round"/><path d="'+path+'" fill="none" stroke="#ffe3bd" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>';
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
