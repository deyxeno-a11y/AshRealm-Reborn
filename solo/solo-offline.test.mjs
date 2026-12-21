// Run: node solo/solo-offline.test.mjs
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=dirname(fileURLToPath(import.meta.url));
const sw=await readFile(resolve(dir,'sw.js'),'utf8');
const manifest=sw.match(/const ASSETS=\[([\s\S]*?)\];/);
assert.ok(manifest,'Service worker precache manifest missing');
const entries=[...manifest[1].matchAll(/['"]((?:\.\.\/|\.\/)[^'"]+)['"]/g)].map(m=>m[1]);
const assets=[...new Set(entries.filter(x=>/\.(?:html|js|webmanifest|svg)$/.test(x)||x==='./'))];
for(const asset of assets){const path=resolve(dir,asset);if(asset!=='./')await access(path);}
assert.equal(assets.length,entries.filter(x=>/\.(?:html|js|webmanifest|svg)$/.test(x)||x==='./').length,'Duplicate precache URLs break Cache.addAll');
// Every static module dependency must be precached, or the game fails when offline.
for(const asset of assets.filter(x=>x.endsWith('.js')&&x!=='./sw.js')){
 const source=await readFile(resolve(dir,asset),'utf8');
 for(const match of source.matchAll(/(?:import|export)\s+(?:[^'"]+?\s+from\s+)?['"]([^'"]+)['"]/g)){
  const dependency=match[1];
  if(!dependency.startsWith('.'))continue;
  const absolute=resolve(dirname(resolve(dir,asset)),dependency);
  if(!assets.some(entry=>resolve(dir,entry)===absolute))
   throw Error('Uncached offline module dependency: '+asset+' -> '+dependency);
 }
}
const index=await readFile(resolve(dir,'index.html'),'utf8');
const world=await readFile(resolve(dir,'world.html'),'utf8');
// Local script tags must also be in the offline shell (not just ES module imports).
for(const [pageName,html] of [['index.html',index],['world.html',world]]){
 for(const match of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/g)){
  const script=match[1].split('?')[0];
  if(!script.startsWith('.'))continue;
  const absolute=resolve(dir,script);
  if(!assets.some(asset=>resolve(dir,asset)===absolute))
   throw Error('Uncached script in '+pageName+': '+script);
 }
}
assert.match(index,/manifest\.webmanifest/);
assert.match(world,/manifest\.webmanifest/);
assert.match(index,/serviceWorker\.register\('\.\/sw\.js'/);
assert.match(world,/serviceWorker\.register\('\.\/sw\.js'/);
assert.match(world,/type="module" src="\.\/solo-world\.js"/);
assert.match(sw,/request\.method!=='GET'/);
assert.match(sw,/url\.origin!==self\.location\.origin/);
assert.match(sw,/allowed\.has\(url\.href\)/);
assert.match(sw,/path\.endsWith\('\.html'\)/,'HTML navigation responses must be normalized');
assert.match(sw,/new Response\(await response\.blob\(\),\{status:200,headers:response\.headers\}\)/,'Do not cache redirected HTML responses');
assert.match(sw,/const cached=await cache\.match\(target\.href\)/);
assert.match(sw,/if\(cached\)return cached/);
assert.match(sw,/fetch\(request,\{cache:'no-store'\}\)/);
assert.match(sw,/cache\.put\(request,response\.clone\(\)\)/);
assert.match(sw,/cache\.match\(request,\{ignoreSearch:true\}\)/);
assert.doesNotMatch(sw,/supabase\.co|\/rest\/v1/);
console.log('Solo PWA asset and isolation checks passed ('+assets.length+' assets)');

const {forestTileBounds,insideForestTerrain}=await import('./solo-terrain.js');
const tileBounds=Array.from({length:8},(_,k)=>forestTileBounds(k));
for(let k=0;k<tileBounds.length;k++){
 const {x,y,w,h}=tileBounds[k];
 assert.ok(insideForestTerrain(x+w/2,y+h/2));
 if(k%4!==3)assert.equal(x+w,tileBounds[k+1].x);
 if(k<4)assert.equal(y+h,tileBounds[k+4].y);
}
assert.equal(forestTileBounds(8),null);
assert.equal(insideForestTerrain(-1301,0),false);
