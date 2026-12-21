// Run: node solo/solo-offline.test.mjs
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=dirname(fileURLToPath(import.meta.url));
const sw=await readFile(resolve(dir,'sw.js'),'utf8');
const assetsBlock=sw.match(/const ASSETS\s*=\s*\[([\s\S]*?)\];/);
assert.ok(assetsBlock,'Missing PWA precache list');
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
assert.match(index,/manifest\.webmanifest/);
assert.match(world,/manifest\.webmanifest/);
assert.match(index,/serviceWorker\.register\('\.\/sw\.js'/);
assert.match(world,/serviceWorker\.register\('\.\/sw\.js'/);
assert.match(world,/type="module" src="\.\/solo-world\.js"/);
assert.match(sw,/request\.method!=='GET'/);
assert.match(sw,/url\.origin!==self\.location\.origin/);
assert.match(sw,/allowed\.has\(url\.href\)/);
assert.match(sw,/fetch\(target\.href,\{cache:'no-store'\}\)/);
assert.match(sw,/cache\.put\(target\.href,response\.clone\(\)\)/);
assert.match(sw,/fetch\(request,\{cache:'no-store'\}\)/);
assert.match(sw,/cache\.put\(request,response\.clone\(\)\)/);
assert.match(sw,/cache\.match\(request,\{ignoreSearch:true\}\)/);
assert.doesNotMatch(sw,/supabase\.co|\/rest\/v1/);
console.log('Solo PWA asset and isolation checks passed ('+assets.length+' assets)');
