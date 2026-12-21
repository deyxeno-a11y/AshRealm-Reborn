// Browser smoke test: npm install --no-save playwright && npx playwright install chromium
// Run: node solo/solo-browser.test.mjs
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const types={'.html':'text/html','.js':'text/javascript','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  const path=resolve(root,'.'+decodeURIComponent(url.pathname));
  if(!path.startsWith(root+'/'))throw Error('Forbidden');
  const body=await readFile(path);
  res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream'});res.end(body);
 }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});
const errors=[];
try{
 const context=await browser.newContext({serviceWorkers:'allow'});
 const page=await context.newPage();
 page.setDefaultTimeout(12000);
 console.log('Browser smoke: opening Solo');
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(base+'/solo/index.html');
 await page.locator('input').first().fill('SmokeHero');
 // The creation form can evolve; fail loudly rather than silently passing.
 const select=page.locator('select').first();
 if(await select.count())await select.selectOption('mage');
 const create=page.getByRole('button',{name:/создать/i}).first();
 await create.click();
 await page.waitForTimeout(200);
 const worldLink=page.locator('a[href="./world.html"]');
 if(!await worldLink.isVisible())throw Error('World entry link missing');
 console.log('Browser smoke: entering world');
 await worldLink.click();
 await page.waitForTimeout(600);
 if(!await page.locator('#world').isVisible())throw Error('World canvas missing');
 if(!await page.locator('#skillButtons button').count())throw Error('Class skills missing');
 await page.locator('#auto').click();
 await page.waitForTimeout(500);
 await page.locator('#save').click();
 await page.reload();
 await page.waitForTimeout(400);
 if(!await page.locator('#stats').textContent())throw Error('Saved world not restored');
 console.log('Browser smoke: waiting for offline cache');
 await page.evaluate(()=>Promise.race([navigator.serviceWorker.ready.then(async reg=>{const keys=await caches.keys();if(!keys.includes('ashrealm-solo-shell-v3'))throw Error('Solo offline cache missing');return reg.scope;}),new Promise((_,reject)=>setTimeout(()=>reject(Error('Service worker readiness timed out; cache install failed')),15000))]));
 console.log('Browser smoke: reloading offline');
 await context.setOffline(true);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForTimeout(500);
 if(!await page.locator('#world').isVisible())throw Error('Offline world did not load');
 await page.goto(base+'/solo/world',{waitUntil:'domcontentloaded'});
 if(!await page.locator('#world').isVisible())throw Error('Extensionless offline world route failed');
 if(errors.length)throw Error('Browser errors: '+errors.join(' | '));
 console.log('Solo browser and offline smoke passed');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
