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
const browser=await chromium.launch({headless:true,executablePath:process.env.SOLO_CHROMIUM_PATH||undefined});
const errors=[];
try{
 const context=await browser.newContext({serviceWorkers:'allow',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const remote=[];
 context.on('request',request=>{if(!request.url().startsWith(base+'/'))remote.push(request.url());});
 await context.addInitScript(()=>{
  window.soloPaintedTerrain={forest:false,sanctuary:false};
  window.soloPaintedAnimals={wolf:false,boar:false};
  const fill=CanvasRenderingContext2D.prototype.fill;
  CanvasRenderingContext2D.prototype.fill=function(...args){
   if(this.canvas.id==='world'){
    if(this.fillStyle==='#77786a')window.soloPaintedAnimals.wolf=true;
    if(this.fillStyle==='#57483b')window.soloPaintedAnimals.boar=true;
   }
   return fill.apply(this,args);
  };
  const draw=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
   if(this.canvas.id==='world'&&source instanceof HTMLCanvasElement){
    if(source.width===1254&&source.height===1125)window.soloPaintedTerrain.forest=true;
    if(source.width===1320&&source.height===1300)window.soloPaintedTerrain.sanctuary=true;
   }
   return draw.call(this,source,...args);
  };
 });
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
 // Seed only this disposable character before the world starts saving it.
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage, profile=api.activeProfile();
  api.saveCharacter(profile.id,{version:1,x:480,y:340,level:10,xp:0,quest:18,gold:50,hp:100,kills:0,autoFarm:false,inventory:{leather:30,wood:20,cloth:10},bestiary:{wolf:100,boar:2}});
 });
 const worldLink=page.locator('a[href="./world.html"]');
 if(!await worldLink.isVisible())throw Error('World entry link missing');
 console.log('Browser smoke: entering world');
 await worldLink.click();
 await page.locator('#soloZoneBanner').getByText('Мирная зона',{exact:true}).waitFor();
 await page.waitForTimeout(600);
 if(!await page.locator('#world').isVisible())throw Error('World canvas missing');
 await page.locator('#skillButtons button').first().waitFor().catch(error=>{console.error(errors);throw error;});
 // Unlimited farm radius must survive JSON serialization and a full page reload.
 await page.locator('#radius').click(); // 30m -> 40m
 await page.locator('#radius').click(); // 40m -> infinity
 await page.getByRole('button',{name:'Радиус: ∞',exact:true}).waitFor();
 await page.reload({waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Радиус: ∞',exact:true}).waitFor();
 const savedRadius=await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage;
  return api.loadCharacter(api.activeProfile().id).state.farmRadius;
 });
 if(savedRadius!=='infinite')throw Error('Unlimited farm radius was not persisted safely');
 await page.locator('#radius').click(); // infinity -> 20m
 await page.locator('#radius').click(); // 20m -> 30m


 await page.locator('#save').click();
 await page.reload();
 await page.waitForTimeout(400);
 if(!await page.locator('#stats').textContent())throw Error('Saved world not restored');
 await page.locator('#questTracker').getByText(/цепочка завершена/).waitFor();
 const migrated=await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage;
  return api.loadCharacter(api.activeProfile().id).state;
 });
 if(migrated.quest!==16||migrated.gold!==50||migrated.level!==10||migrated.inventory.leather!==30)
  throw Error('Quest migration changed unrelated saved progress');
 console.log('Browser smoke: waiting for offline cache');
 await page.evaluate(()=>Promise.race([navigator.serviceWorker.ready.then(async reg=>{const keys=await caches.keys();if(!keys.some(key=>/^ashrealm-solo-shell-v\d+$/.test(key)))throw Error('Solo offline cache missing');return reg.scope;}),new Promise((_,reject)=>setTimeout(()=>reject(Error('Service worker readiness timed out; cache install failed')),15000))]));
 // Regression: cached navigation documents must not contain redirected responses.
// Cloudflare Pages canonicalizes .html URLs with HTTP 308; Chromium refuses
// redirected SW responses for navigations using redirect mode "manual".
await page.evaluate(async()=>{
 const cacheName=(await caches.keys()).find(key=>/^ashrealm-solo-shell-v\d+$/.test(key));
 if(!cacheName)throw Error('Solo offline shell cache missing');
 const cache=await caches.open(cacheName);
 for(const file of ['index.html','world.html']){
  const response=await cache.match(new URL('./'+file,navigator.serviceWorker.controller?.scriptURL||location.href));
  if(!response)throw Error('Missing offline HTML: '+file);
  if(response.redirected)throw Error('Redirected offline navigation: '+file);
  if(!response.ok)throw Error('Offline HTML not OK: '+file);
 }
});
console.log('Browser smoke: reloading offline');
 await context.setOffline(true);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForTimeout(500);
 if(!await page.locator('#world').isVisible())throw Error('Offline world did not load');
 await page.locator('#trainingOpen').click();
 const rank=page.locator('[data-train="bolt"]');
 await rank.click();
 await page.getByRole('heading',{name:'Пепельная стрела · Ранг 2'}).waitFor();
 const trained=await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage;
  return api.loadCharacter(api.activeProfile().id).state;
 });
 if(trained.gold!==25||trained.skillRanks.bolt!==2)throw Error('Skill cost or save incorrect');
 if(!await rank.isDisabled())throw Error('Unaffordable next rank still enabled');
 await page.locator('#trainingClose').click();
 // The three restored UI surfaces must work on the mobile viewport.
 const skillArtwork=await page.locator('#skillButtons .skill-glyph img').first().getAttribute('src');
 if(!skillArtwork?.startsWith('data:image/svg+xml'))throw Error('Original class skill artwork missing from hotbar');
 await page.locator('#inventoryToggle').click();
 await page.locator('#inventoryPanel .solo-inventory-tabs button[data-category="material"]').click();
 await page.locator('#inventoryPanel .solo-inventory-tabs button[data-category="scroll"]').click();
 if(!await page.locator('#inventoryPanel .solo-inventory-tabs button[data-category="scroll"]').getAttribute('aria-pressed').then(x=>x==='true'))throw Error('Scroll inventory tab did not activate');
 if(!await page.locator('#inventoryPanel').isVisible())throw Error('Inventory category tab closed the inventory');
 await page.locator('#equipmentToggle').click();
 if(await page.locator('#inventoryPanel').isVisible())throw Error('Equipment window overlaps inventory');
 await page.locator('#equipmentPanel .solo-character-portrait canvas').waitFor();
 await page.locator('#craftToggle').click();
 if(await page.locator('#equipmentPanel').isVisible())throw Error('Crafting window overlaps equipment');
 if(!await page.locator('#craftPanel').isVisible())throw Error('Crafting window failed to open');

 await page.locator('[data-craft="travelerStaff"]').click();
 await page.locator('[data-wear="travelerStaff"]').click();
 await page.locator('[data-craft="travelerVest"]').click();
 await page.locator('[data-wear="travelerVest"]').click();
 await page.getByText('БМ 8 · Атака +5 · Защита +2',{exact:true}).waitFor();
 await page.locator('[data-wear="travelerStaff"]').click();
 await page.getByText('БМ 3 · Атака +0 · Защита +2',{exact:true}).waitFor();
 await page.locator('[data-wear="travelerStaff"]').click();
 await page.goto(base+'/solo/world',{waitUntil:'domcontentloaded'});
 if(!await page.locator('#world').isVisible())throw Error('Extensionless offline world route failed');
 await page.locator('#trainingOpen').click();
 await page.getByRole('heading',{name:'Пепельная стрела · Ранг 2'}).waitFor();
 await page.locator('#trainingClose').click();
 await page.locator('#craftToggle').click();
 await page.getByText('БМ 8 · Атака +5 · Защита +2',{exact:true}).waitFor();
 await page.locator('#craftToggle').click();
 if(!/HP 100\b/.test(await page.locator('#hpText').textContent()))throw Error('Forest mobs can damage the hero in town');
 await page.locator('#dungeonOpen').click();
 const dungeonCards=page.locator('#dungeonCatalog article');
 if(await dungeonCards.count()!==5)throw Error('The online dungeon directory is incomplete');
 await dungeonCards.filter({hasText:'Затопленные катакомбы'}).getByText('Уровень 10 · В разработке').waitFor();
 if(await page.locator('#dungeonCatalog button').count()!==1)throw Error('An unimplemented dungeon became enterable');
 await page.locator('#dungeonEnter').click();
 await page.getByText('Склеп Пепла · Часовые 0/2',{exact:true}).waitFor();
 await page.locator('#dungeonOpen').click();
 await page.getByText('Ты покинул Склеп Пепла. Незавершённый бой не засчитан.',{exact:true}).waitFor();
 const returned=await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage;
  return api.loadCharacter(api.activeProfile().id).state;
 });
 if(returned.x!==480||returned.y!==340||returned.gold!==25||returned.cryptReadyAt)throw Error('Abandoned crypt changed saved location, gold, or lockout');
 // Finish a fresh run entirely offline and verify one persisted boss reward.
 await page.locator('#dungeonOpen').click();
 await page.locator('#dungeonEnter').click();
 await page.locator('#auto').click();
 await page.getByText('Склеп Пепла · зачищено',{exact:true}).waitFor({timeout:40000}).catch(async error=>{console.error(await page.locator('#stats').textContent(),errors);throw error});
 await page.locator('#dungeonOpen').click();
 const victory=await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage;
  return api.loadCharacter(api.activeProfile().id).state;
 });
 if(victory.gold!==125||victory.xp!==120||victory.level!==10||!(victory.cryptReadyAt>Date.now()))
  throw Error('Incorrect saved dungeon reward or lockout: '+JSON.stringify(victory));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#dungeonOpen').click();
 await page.getByText(/Страж возродится через/).waitFor();
 if(!await page.locator('#dungeonEnter').isDisabled())throw Error('Could re-enter before lockout ended');
 await page.locator('#dungeonClose').click();
 await page.locator('#auto').click(); // Prevent unrelated forest rewards during this assertion.
 await page.locator('#newcomerOpen').click();
 await page.getByRole('heading',{name:'30 дней новичка'}).waitFor();
 if(await page.locator('#newcomerGrid article').count()!==30)throw Error('Missing newcomer rewards');
 const beforeClaim=await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage;
  return api.loadCharacter(api.activeProfile().id).state;
 });
 await page.locator('#newcomerClaim').click();
 const afterClaim=await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage;
  return api.loadCharacter(api.activeProfile().id).state;
 });
 if(afterClaim.gold!==beforeClaim.gold+100||afterClaim.xp!==beforeClaim.xp+80||afterClaim.newcomer?.claimed!==1)
  throw Error('Newcomer reward does not match online day one');
 if(!await page.locator('#newcomerClaim').isDisabled())throw Error('Can claim daily reward twice');
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#newcomerOpen').click();
 if(!await page.locator('#newcomerClaim').isDisabled())throw Error('Daily reward lock did not persist offline');
 await page.locator('#newcomerClose').click();
 await page.locator('#achOpen').click();
 await page.getByRole('heading',{name:'Достижения'}).waitFor();
 if(await page.locator('#achList article').count()!==36)throw Error('Missing online achievement definitions');
 const options=await page.locator('#achTitle option').allTextContents();
 if(!options.includes('Новобранец')||!options.includes('Следопыт')||options.includes('Пепельный страж 10'))
  throw Error('Achievement titles do not match offline bestiary progress');
 await page.locator('#achTitle').selectOption('first');
 await page.locator('#achClose').click();
 await page.reload({waitUntil:'domcontentloaded'});
 await page.getByText(/«Новобранец» SmokeHero/).waitFor();
 await page.locator('#achOpen').click();
 if(await page.locator('#achTitle').inputValue()!=='first')throw Error('Title did not survive offline reload');
 await page.locator('#achClose').click();
 // Validate the entire entry -> world -> reload loop while disconnected.
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 if(!await page.getByText('SmokeHero').count())throw Error('Offline character selection lost the saved hero');
 const offlineEntry=page.locator('a[href="./world.html"]');
 if(!await offlineEntry.isVisible())throw Error('Offline world entry missing after returning to selection');
 await offlineEntry.click();
 await page.locator('#world').waitFor({state:'visible'});
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#world').waitFor({state:'visible'});
 const finalState=await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage;
  return api.loadCharacter(api.activeProfile().id).state;
 });
 if(finalState.skillRanks?.bolt!==2||finalState.newcomer?.claimed!==1||finalState.equipment?.weapon!=='travelerStaff')
  throw Error('Offline entry-to-world cycle lost progression');
 await page.locator('#bestiaryButton').click();
 await page.getByText(/Лесной волк.*Волчья чаща.*Кожа ×10 \(6%\)/).waitFor();
 await page.getByText(/Лесной кабан.*Кабанья низина.*Кожа ×10 \(8%\)/).waitFor();
 await page.getByText(/Лесной разбойник.*Лагерь разбойников.*Ткань ×10 \(6%\).*Побед: 0/).waitFor();
 // Place the disposable test hero at the expanded forest camp (4x around the city).
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 await page.locator('a[href="./world.html"]').waitFor();
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage, profile=api.activeProfile();
  const saved=api.loadCharacter(profile.id).state;
  api.saveCharacter(profile.id,{...saved,x:720,y:-572,hp:100,autoFarm:false});
 });
 await page.addInitScript(()=>{Math.random=()=>0;});
 await page.locator('a[href="./world.html"]').click();
 await page.getByText(/«Новобранец» SmokeHero/).waitFor();
 await page.locator('#auto').click();
 await page.getByRole('button',{name:'Авто: вкл.',exact:true}).waitFor();
 // Auto-hunt must resume from the saved setting after a full browser reload.
 await page.reload({waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Авто: вкл.',exact:true}).waitFor();
 const persistedAuto=await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage;
  return api.loadCharacter(api.activeProfile().id)?.state?.autoFarm;
 });
 if(persistedAuto!==true)throw Error('Auto-farm did not survive reload');
 await page.waitForFunction(()=>{
  const api=window.AshRealmSoloStorage,profile=api.activeProfile();
  const saved=api.loadCharacter(profile.id)?.state;
  return saved?.bestiary?.bandit>=1&&saved.inventory?.cloth>=10;
 },null,{timeout:35000}).catch(async error=>{console.error(await page.locator('#stats').textContent(),errors);throw error});
 await page.locator('#auto').click();
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#bestiaryButton').click();
 await page.getByText(/Лесной разбойник.*Побед: [1-9]/).waitFor();
 await page.getByText(/Древесный дух.*Роща шепчущих корней.*Дерево ×10 \(6%\).*Побед: 0/).waitFor();
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 await page.locator('a[href="./world.html"]').waitFor();
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage, profile=api.activeProfile();
  const saved=api.loadCharacter(profile.id).state;
  api.saveCharacter(profile.id,{...saved,x:1640,y:-564,hp:100,autoFarm:false});
 });
 await page.locator('a[href="./world.html"]').click();
 await page.waitForFunction(()=>{
  const stats=document.querySelector('#hpText')?.textContent||'';
  const match=stats.match(/HP (\d+)/);
  return !!match&&Number(match[1])<100;
 },null,{timeout:10000});
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 await page.locator('a[href="./world.html"]').waitFor();
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage, profile=api.activeProfile();
  const saved=api.loadCharacter(profile.id).state;
  api.saveCharacter(profile.id,{...saved,x:-1064,y:-28,hp:100,autoFarm:false});
 });
 await page.locator('a[href="./world.html"]').click();
 await page.waitForFunction(()=>{
  const match=(document.querySelector('#hpText')?.textContent||'').match(/HP (\d+)/);
  return !!match&&Number(match[1])<=84;
 },null,{timeout:10000});
 await page.locator('#bestiaryButton').click();
 await page.getByText(/Каменный голем.*Каменные руины.*Сталь ×10 \(6%\).*Побед: 0/).waitFor();
 await page.getByText(/Ядовитый лесной паук.*Паучье ущелье.*Кожа ×10 \(10%\).*Побед: 0/).waitFor();
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 await page.locator('a[href="./world.html"]').waitFor();
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage, profile=api.activeProfile();
  const saved=api.loadCharacter(profile.id).state;
  api.saveCharacter(profile.id,{...saved,x:-180,y:-28,hp:100,autoFarm:false});
 });
 await page.locator('a[href="./world.html"]').click();
 await page.waitForFunction(()=>{
  const match=(document.querySelector('#hpText')?.textContent||'').match(/HP (\d+)/);
  return !!match&&Number(match[1])<=89;
 },null,{timeout:10000});
 await page.locator('#bestiaryButton').click();
 await page.getByText(/Бурый медведь.*Медвежий овраг.*Кожа ×10 \(12%\).*Побед: 0/).waitFor();
 await page.getByText(/Лесной лепрекон.*Золотая поляна.*Ткань ×10 \(12%\).*Побед: 0/).waitFor();
 await page.getByText(/Колючий древень.*Терновый лес.*Дерево ×10 \(12%\).*Побед:/).waitFor();
 await page.getByText(/Болотный ползун.*Туманная топь.*Кожа ×10 \(13%\).*Побед:/).waitFor();
 for(const hunter of ['Костяной страж','Пепельный сектант','Кристальный полоз','Сумеречный призрак','Проклятый рыцарь','Хранитель древних рун']){
  await page.getByText(new RegExp(hunter+'.*Побед:')).waitFor();
 }
 console.log('Browser smoke: playing the online prologue without network');
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage;
  const profile=api.createProfile('OnlinePrologue','mage');
  api.selectProfile(profile.id);
  api.saveCharacter(profile.id,{version:1,x:480,y:340,level:1,xp:0,gold:0,hp:100,kills:0,autoFarm:false});
 });
 await page.goto(base+'/solo/world.html',{waitUntil:'domcontentloaded'});
 const questTrack=page.locator('#questTracker');
 const nextLine=page.locator('#npcContinue');
 async function dialogue(title,person,firstLine){
  await questTrack.getByText(title,{exact:false}).waitFor();
  await page.locator('#questButton').click();
  await page.locator('#npcName').getByText(person,{exact:true}).waitFor();
  await page.locator('#npcText').getByText(firstLine,{exact:false}).waitFor();
  await nextLine.click();
  await nextLine.click();
 }
 await dialogue('Пробуждение','Элиана','Три ночи назад над Эшгардом');
 const storyRewards=page.locator('#npcRewards');
 await storyRewards.getByText('Золото 40',{exact:true}).waitFor();
 await storyRewards.getByText('Опыт 40',{exact:true}).waitFor();
 await page.waitForFunction(()=>[...document.querySelectorAll('#npcRewards img')].filter(img=>img.naturalWidth>0).length===2);
 const elianaArt=await page.locator('#npcPortrait img').getAttribute('src');
 if(!elianaArt?.startsWith('data:image/svg+xml,'))throw Error('Eliana dialogue did not use original offline portrait art');
 await page.waitForFunction(()=>document.querySelector('#npcPortrait img')?.naturalWidth>0);
 await nextLine.click();
 await dialogue('Печать без имени','Элиана','Не показывай печать стражникам');
 await nextLine.click();
 await dialogue('Первые припасы','Бакалейщик','Пепел помнит');
 await storyRewards.getByText('Зелье восстановления ×50',{exact:true}).waitFor();
 await storyRewards.getByText('Свиток возвращения ×5',{exact:true}).waitFor();
 await nextLine.click();
 const readStory=()=>page.evaluate(()=>{
  const api=window.AshRealmSoloStorage;
  return api.loadCharacter(api.activeProfile().id).state;
 });
 let progress=await readStory();
 if(progress.storyTrack!=='online'||progress.quest!==3||progress.gold!==400||progress.inventory.recovery!==50||progress.inventory['return-scroll']!==5)
  throw Error('Prologue gold, supplies or progress did not persist');
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage,id=api.activeProfile().id,saved=api.loadCharacter(id).state;
  api.saveCharacter(id,{...saved,mp:10,recoveryAuto:{enabled:false,hp:60,mp:30}});
 });
 await page.goto(base+'/solo/world.html',{waitUntil:'domcontentloaded'});
 await page.locator('#inventoryToggle').click();
 const potionRow=page.locator('#inventoryPanel .solo-inventory-item').filter({hasText:'Зелье восстановления'});
 const potionButton=potionRow.getByRole('button',{name:'Использовать',exact:true});
 await potionButton.evaluate(button=>{
  button.click();
  const row=[...document.querySelectorAll('#inventoryPanel .solo-inventory-item')].find(el=>el.textContent.includes('Зелье восстановления'));
  row.querySelector('button').click(); // Same turn: the original one-second cooldown must reject this.
 });
 const afterPotion=await readStory();
 if(afterPotion.inventory.recovery!==49||afterPotion.mp<40||!afterPotion.recoveryReadyAt)
  throw Error('The recovery potion did not restore mana and charge exactly once offline');
 await page.locator('#inventoryToggle').click();
 const recoveryShortcut=page.getByRole('button',{name:'Настройки зелья восстановления'});
 await recoveryShortcut.click();
 const autoRecovery=page.getByRole('checkbox',{name:'Автоиспользование'});
 await autoRecovery.check();
 await page.locator('#soloRecoveryMenu').getByText('HP ниже 60%').waitFor();
 await page.locator('#soloRecoveryMenu').getByText('MP ниже 30%').waitFor();
 await page.locator('#recoveryClose').click();
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage,id=api.activeProfile().id,saved=api.loadCharacter(id).state;
  api.saveCharacter(id,{...saved,mp:10,recoveryReadyAt:0});
 });
 await page.goto(base+'/solo/world.html',{waitUntil:'domcontentloaded'});
 await recoveryShortcut.getByText('48',{exact:true}).waitFor();
 const automaticPotion=await readStory();
 if(!automaticPotion.recoveryAuto.enabled||automaticPotion.mp<40||automaticPotion.inventory.recovery!==48)
  throw Error('Automatic recovery or its persisted settings did not work offline');
 await recoveryShortcut.click();
 await autoRecovery.uncheck();
 await page.locator('#recoveryClose').click();
 await page.reload({waitUntil:'domcontentloaded'});
 if(!await page.locator('#skillButtons button').first().isDisabled())throw Error('Starter skill should require Arden training');
 await dialogue('Следы за стенами','Наставник Арден','Я обучаю воинов');
 const ardenArt=await page.locator('#npcPortrait img').getAttribute('src');
 if(ardenArt===elianaArt||!decodeURIComponent(ardenArt).includes('ardenBg'))throw Error('The mentor portrait is not his original artwork');
 await nextLine.click();
 const learn=page.getByRole('button',{name:'Изучить бесплатно'});
 await learn.click();
 await page.locator('#trainingClose').click();
 progress=await readStory();
 if(!progress.starterLearned||progress.gold!==400)throw Error('Arden should unlock the first book for free');
 await dialogue('Следы за стенами','Элиана','он всё ещё помнит пароль');
 await nextLine.click();
 await questTrack.getByText(/Пепельный след.*0\/10/).waitFor();
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage, id=api.activeProfile().id, saved=api.loadCharacter(id).state;
  api.saveCharacter(id,{...saved,questKills:9,autoFarm:false});
 });
 await page.goto(base+'/solo/world.html',{waitUntil:'domcontentloaded'});
 await questTrack.getByText(/Пепельный след.*9\/10/).waitFor();
 await page.locator('#questButton').click(); // Follow the live wolf spot, not old map coordinates.
 await questTrack.getByText(/Голос из леса/).waitFor();
 progress=await readStory();
 if(progress.quest!==5||progress.questKills!==0||progress.bestiary.wolf!==1)throw Error('Tenth wolf must advance the quest exactly once');
 await dialogue('Голос из леса','Элиана','Ты вернулся');
 await nextLine.click();
 await questTrack.getByText(/Свидетель кузницы/).waitFor();
 // Move the disposable character outside Ashgard before testing a return scroll.
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage, id=api.activeProfile().id, saved=api.loadCharacter(id).state;
  api.saveCharacter(id,{...saved,x:-300,y:720,autoFarm:true});
 });
 await page.goto(base+'/solo/world.html',{waitUntil:'domcontentloaded'});
 await questTrack.getByText(/Свидетель кузницы/).waitFor();
 const returnSlot=page.getByRole('button',{name:'Свиток возвращения',exact:true});
 await returnSlot.getByText('5',{exact:true}).waitFor();
 await returnSlot.click();
 await returnSlot.getByText('4',{exact:true}).waitFor();
 if(!await returnSlot.isDisabled())throw Error('The return shortcut could be used inside Ashgard');
 progress=await readStory();
 if(progress.x!==480||progress.y!==499||progress.autoFarm||progress.inventory['return-scroll']!==4)
  throw Error('Return scroll did not consume one charge or stop auto-farm in town');
 const beforeForge=progress;
 await dialogue('Свидетель кузницы','Крафтер · Мастер кузницы','Я выковал её не для человека');
 await nextLine.click();
 await nextLine.click();
 await page.getByText(/Обучение 1\/3: Посох путника/).waitFor();
 progress=await readStory();
 for(const [id,count] of Object.entries({steel:50,wood:20,leather:20,cloth:10})){
  if(progress.inventory[id]!==(beforeForge.inventory[id]||0)+count)throw Error('Incorrect forge material reward: '+id);
 }
 if(progress.quest!==6||progress.gold!==beforeForge.gold)throw Error('Craft lesson must finish before paying out');
 await page.locator('[data-craft="traveler-weapon"]').click();
 await page.reload({waitUntil:'domcontentloaded'});
 await questTrack.getByText(/Свидетель кузницы/).waitFor();
 await page.locator('#questButton').click();
 await page.getByText(/Обучение 2\/3: Броня путника/).waitFor();
 progress=await readStory();
 if(progress.inventory.steel!==30||progress.equipment.weapon!=='traveler-weapon')
  throw Error('Forge step did not resume or material reward was duplicated');
 await page.locator('[data-craft="traveler-armor"]').click();
 await page.locator('[data-craft="traveler-ring"]').click();
 await questTrack.getByText(/Архив исчезнувших/).waitFor();
 progress=await readStory();
 if(progress.quest!==7||progress.gold!==beforeForge.gold+100||progress.equipment.armor!=='traveler-armor'||progress.equipment.ring!=='traveler-ring'||progress.inventory.steel)
  throw Error('Forge reward or automatic equipment not saved');
 await dialogue('Архив исчезнувших','Наставник Арден','Кузнец отправил тебя ко мне');
 await nextLine.click();
 await nextLine.click();
 await nextLine.click();
 await dialogue('Долг перед живыми','Элиана','Арден показал тебе запись');
 await nextLine.click();
 await dialogue('Чужие имена','Элиана','исчезли семь человек');
 await nextLine.click();
 await questTrack.getByText(/Украденные записи.*0\/12/).waitFor();
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage, id=api.activeProfile().id, saved=api.loadCharacter(id).state;
  // Test travel and the final kill, not accumulated damage from earlier fixtures.
  api.saveCharacter(id,{...saved,questKills:11,hp:100,mp:saved.maxMp,autoFarm:false});
 });
 await page.goto(base+'/solo/world.html',{waitUntil:'domcontentloaded'});
 await questTrack.getByText(/Украденные записи.*11\/12/).waitFor();
 const goldBeforeHunt=(await readStory()).gold;
 await page.locator('#questButton').click();
 await page.locator('#npcText').getByText(/Открой карту через мини-карту/).waitFor();
 await nextLine.click();
 await page.getByRole('button',{name:'К лагерю',exact:true}).click();
 const atCamp=await readStory();
 if(!atCamp.huntTravelLearned||!atCamp.autoFarm||atCamp.gold!==goldBeforeHunt||atCamp.y>=0)throw Error('Story travel must be free and start auto-farm at the bandit camp');
 await page.waitForFunction(()=>window.soloPaintedTerrain.forest);
 await questTrack.getByText(/Подложная запись/).waitFor({timeout:25000}).catch(async error=>{
  console.error('Bandit checkpoint',await readStory(),errors);throw error;
 });
 progress=await readStory();
 if(progress.quest!==11||progress.questKills!==0||progress.bestiary.bandit<1||progress.gold<goldBeforeHunt+365)throw Error('Bandit quest did not grant its online reward');

 // Seed only the checkpoint: test both chapter transitions and final rewards offline.
 async function seedStoryStage(quest){
  await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
  await page.evaluate(quest=>{
   const api=window.AshRealmSoloStorage, id=api.activeProfile().id, saved=api.loadCharacter(id).state;
   api.saveCharacter(id,{...saved,x:480,y:499,quest,questKills:0,autoFarm:false});
  },quest);
  await page.goto(base+'/solo/world.html',{waitUntil:'domcontentloaded'});
 }
 await seedStoryStage(21);
 await dialogue('Тот, кого не было','Элиана','Семь имён');
 await nextLine.click();
 await nextLine.click();
 await dialogue('Тень седьмого имени','Наставник Арден','Арден долго смотрит');
 await nextLine.click();
 await nextLine.click();
 await questTrack.getByText(/Память до рождения.*0\/14/).waitFor();
 await seedStoryStage(31);
 const beforeSanctuary=await readStory();
 await dialogue('Клятва без свидетеля','Элиана','врата можно не только открыть');
 await nextLine.click();
 await page.locator('#npcText').getByText(/путь в новую область/).waitFor();
 await nextLine.click();
 await nextLine.click();
 await questTrack.getByText(/Глава III завершена/).waitFor();
 progress=await readStory();
 if(progress.quest!==32||progress.gold!==beforeSanctuary.gold+550)throw Error('Final story reward or sanctuary prerequisite was not saved');
 console.log('Browser smoke: activating the three sanctuary seals offline');
 // Shorten travel only. Every seal and boss turn uses the actual game controls.
 async function seedSanctuary(x,y){
  await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
  await page.evaluate(({x,y})=>{
   const api=window.AshRealmSoloStorage, id=api.activeProfile().id, saved=api.loadCharacter(id).state;
   api.saveCharacter(id,{...saved,x,y,autoFarm:false});
  },{x,y});
  await page.goto(base+'/solo/world.html',{waitUntil:'domcontentloaded'});
  await questTrack.getByText(/Глава III завершена/).waitFor();
  await page.locator('#soloZoneBanner').getByText('Древние руины',{exact:true}).waitFor();
  await page.locator('#questButton').click();
 }
 const sealContinue=page.locator('[data-sanctuary="continue"]');
 for(const [index,seal] of [[2044,1219,'Память'],[2324,1238,'Отречение'],[2200,1408,'Имя']].entries()){
  await seedSanctuary(seal[0],seal[1]);
  await page.getByRole('heading',{name:'Печать: '+seal[2]}).waitFor();
  await page.waitForFunction(()=>document.querySelector('.sanctuaryPortrait img')?.naturalWidth>0);
  await page.waitForFunction(()=>window.soloPaintedTerrain.sanctuary);
  if(index===0){
   await page.locator('[data-sanctuary="close"]').click();
   if((await readStory()).sanctuarySeals)throw Error('Closing a seal dialogue granted progress');
   await page.locator('#questButton').click();
   await page.getByRole('heading',{name:'Печать: '+seal[2]}).waitFor();
  }
  await sealContinue.click();
  await sealContinue.click();
  if((await readStory()).sanctuarySeals!==index+1)throw Error('Seal progress not stored in order');
 }
 await seedSanctuary(2200,1310);
 await page.getByRole('heading',{name:'Утонувший хранитель'}).waitFor();
 await page.locator('[data-sanctuary="defend"]').click();
 await page.getByText('Герой · 95%',{exact:true}).waitFor();
 await page.locator('[data-sanctuary="leave"]').click();
 if((await readStory()).sanctuaryGuardian)throw Error('Retreat incorrectly awarded guardian victory');
 await page.locator('#questButton').click();
 await page.getByText('Герой · 100%',{exact:true}).waitFor();
 for(let i=0;i<6;i++)await page.locator('[data-sanctuary="spell"]').click();
 if(!(await readStory()).sanctuaryGuardian)throw Error('Guardian victory not stored');
 await page.locator('[data-sanctuary="finish"]').click();
 await page.getByRole('heading',{name:'Голос из глубины'}).waitFor();
 for(let i=0;i<5;i++)await sealContinue.click();
 await page.reload({waitUntil:'domcontentloaded'});
 await questTrack.getByText(/Расколотая корона/).waitFor();
 if(!(await readStory()).sanctuaryStory)throw Error('Sanctuary aftermath did not persist offline');
 console.log('Browser smoke: world event and boss reward without network');
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage, id=api.activeProfile().id, saved=api.loadCharacter(id).state;
  api.saveCharacter(id,{...saved,x:-710,y:-285,autoFarm:false,riftNextAt:Date.now()-1});
 });
 await page.goto(base+'/solo/world.html',{waitUntil:'domcontentloaded'});
 await page.locator('#riftNotice').getByText(/В лесу появился Пепельный разлом/).waitFor();
 await page.locator('#riftHud').getByText(/Волна 1\/5 · Мобы: 4/).waitFor();
 await page.waitForFunction(()=>window.soloPaintedAnimals.wolf&&window.soloPaintedAnimals.boar);
 await page.locator('#miniMapButton').getByText('Лесная опушка').waitFor();
 await page.locator('#soloZoneBanner').getByText('Охотничья зона',{exact:true}).waitFor();
 const miniHasHero=await page.locator('#miniMapButton canvas').evaluate(c=>{
  const [r,g,b]=c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data;
  return g>170&&b>170&&r<180;
 });
 if(!miniHasHero)throw Error('Mini-map did not paint the hero marker');
 await page.getByRole('button',{name:'Открыть карту мира'}).click();
 await page.getByRole('button',{name:'Пепельный разлом · идти'}).waitFor();
 await page.locator('#mapPanel .solo-map-frame canvas').waitFor();
 await page.locator('#mapPanel').getByRole('button',{name:'Весь мир',exact:true}).click();
 const wolfTerritory=page.locator('.solo-map-territories').getByRole('button',{name:/Волчья чаща/});
 await wolfTerritory.click();
 await page.locator('.solo-map-details').getByText(/Волчья чаща · Лесной волк/).waitFor();
 await page.locator('.solo-map-details').getByText(/Кожа ×10 · Шанс 6%/).waitFor();
 await page.locator('.solo-map-territories').getByRole('button',{name:/Лагерь разбойников/}).click();
 await page.locator('.solo-map-details').getByText(/26 монстров/).waitFor();
 await page.locator('.solo-map-territories').getByRole('button',{name:/Медвежий овраг/}).click();
 await page.locator('.solo-map-details').getByText(/4 монстров/).waitFor();
 await page.locator('#mapPanel').getByRole('button',{name:'Эшгард',exact:true}).click();
 await page.getByText('Светлая метка показывает положение героя').waitFor();
 await page.locator('#mapClose').click();
 await page.reload({waitUntil:'domcontentloaded'});
 await page.locator('#riftHud').getByText(/Волна 1\/5/).waitFor();
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage, id=api.activeProfile().id, saved=api.loadCharacter(id).state;
  saved.riftRun.start=Date.now()-210001;saved.riftRun.bossAt=saved.riftRun.start+210000;
  saved.riftRun.end=saved.riftRun.start+420000;api.saveCharacter(id,saved);
 });
 await page.goto(base+'/solo/world.html',{waitUntil:'domcontentloaded'});
 await page.locator('#riftHud').getByText(/Морграт · фаза 1\/3 · \d+ \/ 1800/).waitFor().catch(async error=>{console.error(await page.locator('#riftHud').textContent(),errors);throw error;});
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage, id=api.activeProfile().id, saved=api.loadCharacter(id).state;
  const boss=saved.riftRun.mobs.find(m=>m.role==='boss');
  for(const mob of saved.riftRun.mobs)if(mob!==boss)mob.hp=0;
  boss.hp=1;boss.homeX+=450;boss.x=boss.homeX;saved.x=boss.x;saved.y=boss.y+20;saved.autoFarm=false;
  api.saveCharacter(id,saved);
 });
 await page.goto(base+'/solo/world.html',{waitUntil:'domcontentloaded'});
 await page.locator('#riftHud').getByText(/Морграт.* · 1 \/ 1800/).waitFor();
 const beforeRiftReward=await readStory();
 await page.locator('#attack').click();
 await page.locator('#riftNotice').getByText(/Пепельное Сердце уничтожено/).waitFor();
 progress=await readStory();
 if(progress.riftRun||progress.bestiary['rift:boss:ashboss']!==1)throw Error('Rift victory did not update local bestiary and clear active event');
 for(const item of ['leather','steel','cloth','wood']){
  if(progress.inventory[item]!==30+(beforeRiftReward.inventory[item]||0))throw Error('Incorrect Rift boss material reward: '+item);
 }
 console.log('Browser smoke: crafting the original traveler belt and necklace offline');
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage,id=api.activeProfile().id,saved=api.loadCharacter(id).state;
  api.saveCharacter(id,{...saved,x:480,y:499,inventory:{...saved.inventory,steel:40,leather:20},autoFarm:false});
 });
 await page.goto(base+'/solo/world.html',{waitUntil:'domcontentloaded'});
 const gaugeMax=async id=>Number((await page.locator(id).textContent()).split('/').at(-1));
 await page.waitForFunction(()=>document.getElementById('mpText').textContent.includes('/'));
 const initialHP=await gaugeMax('#hpText'),initialMP=await gaugeMax('#mpText');
 await page.locator('#craftToggle').click();
 await page.locator('[data-craft="traveler-belt"]').click();
 await page.locator('[data-wear="traveler-belt"]').click();
 if(await page.locator('[data-craft="traveler-neck"]').count())throw Error('Jewelry appeared on the armor tab');
 await page.locator('#craftPanel').getByRole('button',{name:'Бижутерия',exact:true}).click();
 await page.locator('#craftPanel').getByText(/Сталь 30\/20/).waitFor();
 await page.locator('[data-craft="traveler-neck"]').click();
 await page.locator('[data-wear="traveler-neck"]').click();
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(expected=>document.getElementById('mpText').textContent.endsWith('/ '+expected),initialMP+10);
 if(await gaugeMax('#hpText')!==initialHP+10)throw Error('Traveler belt did not restore its saved health capacity');
 const withTraveler=await readStory();
 if(withTraveler.equipment.belt!=='traveler-belt'||withTraveler.equipment.neck!=='traveler-neck'||
    withTraveler.inventory.steel!==10||withTraveler.inventory.leather!==10)
  throw Error('Traveler gear did not preserve the original costs and equipped slots');
 console.log('Browser smoke: registering the original traveler collection offline');
 await page.goto(base+'/solo/index.html',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{
  const api=window.AshRealmSoloStorage,id=api.activeProfile().id,saved=api.loadCharacter(id).state;
  const equipment={...saved.equipment};delete equipment.armor;
  api.saveCharacter(id,{...saved,equipment,items:{...saved.items,'traveler-helmet':1,'traveler-armor':1}});
 });
 await page.goto(base+'/solo/world.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.getElementById('hpText').textContent.includes('/'));
 const beforeCollection=await gaugeMax('#hpText');
 await page.locator('#collectionsOpen').click();
 const starterCollection=page.locator('#collectionsList article').filter({hasText:'Начало пути'});
 const collectionSlot=name=>starterCollection.locator('div').filter({hasText:name}).getByRole('button',{name:'Зарегистрировать'});
 page.once('dialog',dialog=>dialog.dismiss());
 await collectionSlot('Шлем путника').click();
 if((await readStory()).items['traveler-helmet']!==1)throw Error('Cancelling collection consumed an item');
 page.once('dialog',dialog=>dialog.accept());
 await collectionSlot('Шлем путника').click();
 if(await gaugeMax('#hpText')!==beforeCollection)throw Error('An incomplete collection granted a bonus');
 page.once('dialog',dialog=>dialog.accept());
 await collectionSlot('Броня путника').click();
 await starterCollection.getByText('Коллекция завершена').waitFor();
 await page.reload({waitUntil:'domcontentloaded'});
 await page.waitForFunction(expected=>document.getElementById('hpText').textContent.endsWith('/ '+expected),beforeCollection+20);
 const afterCollection=await readStory();
 if(afterCollection.items['traveler-helmet']||afterCollection.items['traveler-armor']||afterCollection.collections.start.length!==2)
  throw Error('Completed Traveler collection was not saved correctly');
 if(remote.length)throw Error('Solo used remote endpoints: '+remote.join(' | '));
 if(errors.length)throw Error('Browser errors: '+errors.join(' | '));
 console.log('Solo browser and offline smoke passed');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
