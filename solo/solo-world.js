import {collectionDefs,collectionBonuses,registerCollectionItem} from './solo-collections.js';
import {NECRO_SKILLS,buyNecroSkill,castNecroSkill,necroSummonDamage,tickNecroSummons,NECRO_ADVANCED,buyNecroAdvanced,castNecroAdvanced,NECRO_HEROIC,buyNecroHeroic,castNecroHeroic,necroManaRegenMultiplier,necroExhaustionMultiplier,interceptNecroDamage,necroStunResists} from './solo-necromancer-skills.js';
import {rewardArt} from './solo-reward-art.js';
import {storyPortrait} from './solo-npc-portraits.js';
import {ARCHER_PASSIVES,buyArcherPassive,HUNTER_MARK,buyHunterMark,castHunterMark,WIND_STEP,buyWindStep,castWindStep,windStepActive,ARCHER_CONCENTRATION,archerMaxMana,ensureArcherMana,buyArcherConcentration,SECOND_WIND,buySecondWind,castSecondWind,SURVIVAL_INSTINCT,buySurvivalInstinct,castSurvivalInstinct,archerDodgesBasicAttack,ARCHER_ORIGINAL_ATTACKS,buyArcherOriginalAttack,ARCHER_ADVANCED_PASSIVES,buyArcherAdvancedPassive,ARCHER_ADVANCED_BUFFS,buyArcherAdvancedBuff,castArcherAdvancedBuff,archerAdvancedBuffActive,LIFE_BREATH,buyLifeBreath,castLifeBreath,archerManaRegenMultiplier,archerManaCost,ARCHER_CONTROL_ATTACKS,buyArcherControlAttack,ARCHER_FINAL_SKILLS,buyArcherFinalSkill,castStormSpeed,castHurricaneVeil,hurricaneVeilActive,absorbHurricaneVeil} from './solo-archer-skills.js';
import {RECOVERY_COOLDOWN_MS,recoveryResult,recoveryAutoSettings,shouldAutoRecover} from './solo-recovery.js';
import {WARRIOR_PASSIVES,buyWarriorPassive,WARRIOR_ACTIVES,buyWarriorActive,castWarriorActive} from './solo-warrior-skills.js';
import {createMinimap,minimapZone} from './solo-minimap.js';
import {createZoneBanner} from './solo-zone-banner.js';
import {addTerritoryMap} from './solo-map.js';
import { drawForestTerrain, insideForestTerrain } from './solo-terrain.js';
import {drawHuntEnemy,stepLateMelee,LATE_MELEE} from './solo-late-forest.js';
import {drawBear,drawLeprechaun,stepLeprechaunShot} from './solo-bear-leprechaun.js';
import {drawSpider} from './solo-spider-model.js';
import {drawGolem,stepGolemSlam} from './solo-golem.js';
import {drawSpirit,stepSpiritRoots} from './solo-spirit.js';
import {drawBandit} from './solo-bandit-model.js';
import {FOREST,forestDefinition,isPortedForest,soloBanditSpawns,soloSpiritSpawns,soloGolemSpawns,soloSpiderSpawns,soloBearAndLeprechaunSpawns,soloLateForestSpawns,additionalForestSpawns,projectSoloCampSpawn,LATE_FOREST} from './solo-forest.js';
import {ACHIEVEMENTS,achievementProgress,syncAchievements,selectedTitle,setTitle} from './solo-achievements.js';
import {NEWCOMER_REWARDS,newcomerStatus,claimNewcomer} from './solo-newcomer.js';
import {CRYPT,DUNGEONS,cryptAccess,beginCrypt,cryptWave,creditCryptDefeats} from './solo-dungeon.js';
import {RECIPES,FORGE_RECIPES,FORGE_MATERIALS,forgeCategories,forgeCategoryFor,nextForgeRecipe,maxHealth,craft,equip,unequip,equipmentPower,equipmentStats} from './solo-crafting.js';
import {RIFT_WAVES,stepRift,riftHit,riftReward,riftId,riftAlive,drawRiftGround,drawRiftEnemy} from './solo-rift.js';
import {SANCTUARY_GATE,SANCTUARY_SEALS,SANCTUARY_LOCKED,SANCTUARY_AFTERMATH,SEAL_DISTANCE,sanctuaryUnlocked,sealsAwake,awakenSeal,beginGuardian,guardianAction,drawSanctuarySeals} from './solo-sanctuary.js';
import {STORY,HUNT_TRAVEL_LESSON,ARDEN_TUTORIAL,storyTrack,countStoryDefeat} from './solo-story.js';
import {ITEMS,normalizeInventory,grantLoot,addItem} from './solo-inventory.js';
import {inventoryIcon,equipmentIcon} from './solo-item-icons.js';
import {skillArtwork} from './solo-skill-icons.js';
import {ORIGINAL_MAGE_SKILLS,ORIGINAL_OTHER_SKILLS} from './solo-original-skills.js';
import {FLAME_SEAL,buyFlameSeal,castFlameSeal,flameSealActive,ETHER_SOURCE,mageMaxMana,ensureMageMana,buyEtherSource,ETHER_STEP,buyEtherStep,castEtherStep,etherStepActive,SACRIFICIAL_RITE,buySacrificialRite,castSacrificialRite,RUNE_BARRIER,buyRuneBarrier,castRuneBarrier,runeBarrierActive,MAGE_PASSIVES,buyMagePassive,BLUE_MAGE_BUFFS,BATTLE_HEAL,buyBlueMageSkill,castBlueMageSkill,blueMageBuffActive,HEROIC_MAGE_SKILLS,castHeroicMageSkill,phoenixVeilActive,applyMageProtection} from './solo-mage-buffs.js';
import {SKILLS,BASIC,nearestMob,performAttack,skillRank,skillStats,skillUpgradeCost,upgradeSkill,receiveDamage,tickBleeding} from './solo-combat.js';
import {drawLegacyMage} from '../legacy-mage.js';
import {drawLegacyWarrior} from '../reborn-warrior.js';
import {drawLegacyArcher} from '../reborn-archer.js';
import {drawNecromancerModel} from '../reborn-necromancer.js';
'use strict';
(()=>{
const api=window.AshRealmSoloStorage, profile=api.activeProfile();
if(!profile){location.replace('./index.html');return;}
const canvas=document.getElementById('world'),ctx=canvas.getContext('2d');
const saved=api.loadCharacter(profile.id)?.state;
const state=saved&&saved.version===1?saved:{version:1,x:480,y:499,level:1,xp:0,gold:0,hp:100,kills:0};
state.inventory=normalizeInventory(state.inventory);
if(profile.heroClass==='mage')ensureMageMana(state);
if(profile.heroClass==='archer')ensureArcherMana(state);
const destinations=[{name:'Эшгард',x:480,y:499,price:0},{name:'Северная опушка',x:475,y:255,price:20},{name:'Западный лес',x:300,y:410,price:20},{name:'Восточная тропа',x:680,y:420,price:20}];
const CITY_SCALE=960/1672,CITY_TOP=(680-941*CITY_SCALE)/2;
const cityPoint=(x,y)=>({x:Math.round(x*CITY_SCALE),y:Math.round(CITY_TOP+y*CITY_SCALE)});
const npc={x:490,y:405,name:'Элира',portrait:'👩‍🦰'};
const villagers=[{x:395,y:400,name:'Алхимик Мирен',portrait:'🧪',role:'alchemy'},{x:665,y:325,name:'Страж Рован',portrait:'🛡️',role:'guard'},{...cityPoint(1030,590),name:'Наставник Арден',portrait:'📜',role:'mentor'}];
// Online Ashgard city roster (main): Eliana (835,570), crafter (900,475),
// warehouse (610,490). Coordinates are fitted to Solo's existing town square.
const onlineCityNpcs=[
 {...cityPoint(835,570),name:'Элиана · Хранительница Эшгарда',portrait:'👩‍🦰',role:'eliana'},
 {...cityPoint(900,475),name:'Крафтер · Мастер кузницы',portrait:'⚒️',role:'craft'},
 {...cityPoint(610,490),name:'Склад',portrait:'📦',role:'warehouse'}
];
const merchant={...cityPoint(1190,475),name:'Бакалейщик Торен',portrait:'🧔',wares:[{id:'potion_small',name:'Зелье здоровья (+40 HP)',price:15,heal:40},{id:'potion_large',name:'Большое зелье здоровья (+80 HP)',price:28,heal:80}]};
const legacyQuests=[{"title":"Первый разговор","npc":"Элира","text":"Добро пожаловать в Пепельную долину. Здесь каждый начинает путь с малого. Узнай о долине и её жителях.","goal":0,"rewardGold":10,"rewardXp":20},{"title":"Охота на волков","npc":"Элира","text":"На опушке появились волки. Одолей трёх и возвращайся с вестями.","mob":"wolf","goal":3,"rewardGold":30,"rewardXp":80},{"title":"Защита опушки","npc":"Элира","text":"Победи ещё пять существ на опушке. Покажи, что умеешь защищаться.","mob":"any","goal":5,"rewardGold":60,"rewardXp":150},{"title":"Просьба алхимика","npc":"Алхимик Мирен","text":"Мне нужна кожа для ремней алхимических сумок. Добудь двадцать единиц кожи и принеси мне.","item":"leather","goal":20,"rewardGold":70,"rewardXp":100},{"title":"Дозор у ворот","npc":"Страж Рован","text":"Кабаны разоряют подходы к городу. Уничтожь четырёх кабанов.","mob":"boar","goal":4,"rewardGold":90,"rewardXp":140},{"title":"Наставление героя","npc":"Наставник Арден","text":"Ты готов к следующему испытанию. Сначала выслушай мой совет: умения нужно применять в бою, а снаряжение — улучшать.","goal":0,"rewardGold":40,"rewardXp":120},{"title":"Лесные тревоги","npc":"Страж Рован","text":"Лесовики стали беспокойными. Одолей трёх лесовиков.","mob":"woodling","goal":3,"rewardGold":110,"rewardXp":180},{"title":"Тайна лепреконов","npc":"Элира","text":"На дальней опушке замечены лепреконы. Победи двух и вернись.","mob":"leprechaun","goal":2,"rewardGold":180,"rewardXp":250},{"title":"Заготовка древесины","npc":"Алхимик Мирен","text":"Собери тридцать единиц дерева у лесовиков для защитных талисманов.","item":"wood","goal":30,"rewardGold":120,"rewardXp":200},{"title":"Сталь для гарнизона","npc":"Страж Рован","text":"Гарнизону не хватает стали. Принеси двадцать единиц.","item":"steel","goal":20,"rewardGold":140,"rewardXp":220},{"title":"Ткани для путников","npc":"Наставник Арден","text":"Собери тридцать единиц ткани, чтобы подготовить одежду новым путникам.","item":"cloth","goal":30,"rewardGold":150,"rewardXp":240},{"title":"Охота на кабанов","npc":"Элира","text":"Кабаны разоряют окраины. Одолей шестерых.","mob":"boar","goal":6,"rewardGold":170,"rewardXp":270},{"title":"Неспокойный лес","npc":"Страж Рован","text":"Победи пять лесовиков, чтобы очистить лесную тропу.","mob":"woodling","goal":5,"rewardGold":190,"rewardXp":300},{"title":"Следы лепреконов","npc":"Элира","text":"Узнай, откуда берутся лепреконы. Победи четырёх на дальней опушке.","mob":"leprechaun","goal":4,"rewardGold":230,"rewardXp":340},{"title":"Последнее испытание наставника","npc":"Наставник Арден","text":"Победи десять любых существ. Это испытание терпения и подготовки.","mob":"any","goal":10,"rewardGold":280,"rewardXp":400},{"title":"Защита Пепельной долины","npc":"Элира","text":"Ты помог жителям долины. Прими награду и готовься к дальнейшим приключениям.","goal":0,"rewardGold":300,"rewardXp":450}];
// An index from the old Solo chain has no meaning in the online story.
state.storyTrack=storyTrack(state);
const onlineStory=state.storyTrack==='online', quests=onlineStory?STORY:legacyQuests;
// New online-track heroes use the online default. Existing saves are opt-in to
// avoid unexpectedly spending recovery potions from their saved inventory.
state.recoveryAuto=recoveryAutoSettings(state.recoveryAuto??{enabled:onlineStory&&!saved});

const forge=onlineCityNpcs.find(v=>v.role==='craft');
if(onlineStory){npc.name='Элиана';merchant.name='Бакалейщик';}
const forgeActive=()=>onlineStory&&quests[state.quest]?.forge&&Number.isInteger(state.forgeStep);
const openForge=()=>{document.getElementById('npcPanel').hidden=true;document.getElementById('craftPanel').hidden=false;renderCrafting();};
function startForge(){
 if(!quests[state.quest]?.forge||forgeActive())return;
 const previous=state.inventory;state.inventory={...previous};
 try{for(const [id,count] of Object.entries(FORGE_MATERIALS))addItem(state.inventory,id,count);}
 catch{state.inventory=previous;document.getElementById('status').textContent='Нет места для материалов.';return;}
 state.forgeStep=0;
 if(!save()){state.inventory=previous;delete state.forgeStep;return;}
 refreshInventoryIfOpen();openForge();
}
const needsArden=()=>onlineStory&&state.quest===3&&!state.starterLearned;
const skillAvailable=index=>(profile.heroClass!=='archer'||index<2||!!state[({2:'archerWindArrowLearned',3:'archerArrowFanLearned',4:'archerSuppressArrowLearned',5:'archerArrowHurricaneLearned',6:'archerBindingArrowLearned',7:'archerDispelArrowLearned'})[index]])&&(!onlineStory||index!==0||!!state.starterLearned);
state.quest=Number.isInteger(state.quest)?Math.max(0,Math.min(state.quest,quests.length)):0;
state.questKills=Number.isFinite(state.questKills)?state.questKills:0;
state.bestiary=state.bestiary&&typeof state.bestiary==='object'&&!Array.isArray(state.bestiary)?state.bestiary:{};
const bestiaryTypes={woodling:{name:'Лесовик',drop:'Дерево ×10'},scrapper:{name:'Сборщик',drop:'Сталь ×10'},weaver:{name:'Ткач',drop:'Ткань ×10'}};

const forestMobs=[{type:'boar',x:340,y:115,hp:52,max:52},{type:'boar',x:620,y:570,hp:52,max:52},{type:'boar',x:790,y:130,hp:52,max:52},{type:'wolf',x:190,y:200,hp:35,max:35},{type:'wolf',x:750,y:250,hp:35,max:35},{type:'wolf',x:260,y:570,hp:35,max:35},{type:'wolf',x:720,y:550,hp:35,max:35},{type:'woodling',x:470,y:135,hp:42,max:42},{type:'scrapper',x:840,y:430,hp:48,max:48},{type:'weaver',x:115,y:435,hp:40,max:40},...soloBanditSpawns(),...soloSpiritSpawns(),...soloGolemSpawns(),...soloSpiderSpawns(),...soloBearAndLeprechaunSpawns(),...soloLateForestSpawns(),...additionalForestSpawns(onlineStory)];
// Keep the original town/tutorial encounters in place; expand the ported online camps.
// The existing Solo projection is scaled back into a traversable overworld.
forestMobs.forEach((m,i)=>{
 if(i<10){
  // Legacy tutorial mobs must remain available, but never spawn on Ashgard's plaza.
  m.x=m.x<480?m.x-1050:m.x+1050;
  m.y=m.y<340?m.y-400:m.y+400;
 }else Object.assign(m,projectSoloCampSpawn(m));
 if(isPortedForest(m.type)){
  const def=forestDefinition(m.type);
  Object.assign(m,{name:def.name,hp:def.hp,max:def.hp,damage:def.damage,respawnMs:def.respawnSeconds*1000});
 }
 m.homeX=m.x;m.homeY=m.y;m.seed=i*1.71+0.8;m.aggroUntil=0;
});
const mapSpots=FOREST.flatMap(def=>{
 const residents=forestMobs.filter(m=>m.type===def.kind);
 if(!residents.length)return [];
 // Freeze the existing camp pins and Rift centers as population expands.
 const anchors=residents.slice(0,def.kind==='wolf'||def.kind==='boar'?1:4);
 const x=anchors.reduce((sum,m)=>sum+m.homeX,0)/anchors.length;
 const y=anchors.reduce((sum,m)=>sum+m.homeY,0)/anchors.length;
 return [{x,y,count:residents.length,def}];
});
// The online event rolls among the first eight forest spots.
const riftSpots=mapSpots.slice(0,8).map(({x,y})=>({x,y}));
const initialRun=state.riftRun;
if(initialRun){
 if(!Array.isArray(initialRun.mobs)||!Number.isFinite(initialRun.end)||!Number.isFinite(initialRun.x)||!Number.isFinite(initialRun.y))delete state.riftRun;
 else for(const mob of initialRun.mobs){mob.aggroUntil=0;mob.shot=null;mob.biteAt=0;}
}
let mobs=forestMobs, crypt=null, returnPoint=null;
let nextRiftTick=0,riftNoticeUntil=0;
const riftNotice=document.getElementById('riftNotice'),riftHud=document.getElementById('riftHud');
function announceRift(text){
 riftNotice.textContent=text;riftNotice.hidden=false;riftNoticeUntil=Date.now()+6000;
}
function showRiftHud(now){
 if(!riftNotice.hidden&&now>=riftNoticeUntil)riftNotice.hidden=true;
 const run=state.riftRun;
 const nearby=run&&!crypt&&Math.hypot(state.x-run.x,state.y-run.y)<=600;
 riftHud.hidden=!nearby;
 if(!nearby)return;
 const seconds=Math.max(0,Math.ceil((run.end-now)/1000)),alive=riftAlive(run),boss=alive.find(m=>m.role==='boss');
 const time=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
 riftHud.textContent='Пепельный разлом · '+time+' · '+(boss?'Морграт · фаза '+(boss.phase||1)+'/3 · '+boss.hp+' / '+boss.max:('Волна '+run.wave+'/5 · Мобы: '+alive.filter(m=>m.role==='wave').length));
}
function updateRift(now){
 if(now<nextRiftTick)return;
 nextRiftTick=now+80;const at=Date.now();
 const result=stepRift(state,{now:at,frameNow:now,spots:riftSpots,forest:forestMobs,hero:crypt?null:state});
 if(!crypt){
  mobs=state.riftRun?[...forestMobs,...riftAlive(state.riftRun)]:forestMobs;
  if(selectedMob&&!mobs.includes(selectedMob))selectedMob=null;
 }
 if(result.notice)announceRift(result.notice);
 if(result.changed)save();
 if(result.damage&&!crypt)takeMobDamage(result.damage,now,true);
 showRiftHud(at);
}
const cooldowns={};const keys=new Set();let target=null,selectedMob=null,auto=state.autoFarm??true,farmRadius=state.farmRadius==='infinite'||state.farmRadius===null?Infinity:([200,300,400].includes(state.farmRadius)?state.farmRadius:300),last=performance.now(),lastAttack=0,lastSave=0,attackAnimation=0,facing=1,moving=false;
const effects=[];const projectiles=[];let damageFlash=0,lastMobAttack=0,rootedUntil=0,stunnedUntil=0;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const ashgardBackground=new Image();ashgardBackground.src='./ashgard-city.svg';
const WORLD_BOUNDS={minX:-1600,maxX:2600,minY:-1000,maxY:1800};
const worldX=x=>clamp(x,WORLD_BOUNDS.minX,WORLD_BOUNDS.maxX);
const worldY=y=>clamp(y,WORLD_BOUNDS.minY,WORLD_BOUNDS.maxY);
const camera=()=>crypt||inTown()?{x:0,y:0}:{x:state.x-480,y:state.y-340};
const inTown=()=>!crypt&&state.x>=0&&state.x<=960&&state.y>=0&&state.y<=680;
function save(){try{state.autoFarm=auto;state.farmRadius=farmRadius===Infinity?'infinite':farmRadius;api.saveCharacter(profile.id,{...state,...returnPoint});document.getElementById('status').textContent='Сохранено локально';return true;}catch(error){document.getElementById('status').textContent='Ошибка сохранения: '+error.message;return false;}}
// Mobile browsers may suspend a background tab without firing the regular autosave timer.
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){keys.clear();save();}});
window.addEventListener('blur',()=>keys.clear());
window.addEventListener('pagehide',save);
function awardDefeats(defeated){
 for(const mob of defeated){if(selectedMob===mob)selectedMob=null;
   if(mob.rift){
    const id=riftId(mob);state.bestiary[id]=(state.bestiary[id]||0)+1;state.kills++;
    const qty=riftReward(state,mob);
    if(qty){
     announceRift((mob.role==='boss'?'Морграт':'Кот-сокровищник')+': по '+qty+' каждого материала!');
     refreshInventoryIfOpen();
    }
    continue;
   }
   if(onlineStory){
    if(countStoryDefeat(state,mob.type))completeQuest(questPerson(quests[state.quest]),false);
   }else{const q=quests[state.quest];if(q?.mob&&(q.mob==='any'||q.mob===mob.type))state.questKills++;}
   state.bestiary[mob.type]=(state.bestiary[mob.type]||0)+1;state.kills++;state.gold+=mob.type==='leprechaun'?20:5;state.xp+=25;
   const loot=grantLoot(state.inventory,mob.type);
   if(loot){document.getElementById('status').textContent='Добыча: '+ITEMS[loot.id].name+' ×'+loot.count;refreshInventoryIfOpen();}
   while(state.xp>=state.level*100){state.xp-=state.level*100;state.level++;state.hp=maxHealth(state);}
 }

 if(defeated.length){syncAchievements(state,Date.now());save();}
}
function attack(now,skillIndex=-1){
 if(skillIndex>=0&&!skillAvailable(skillIndex))return {ok:false,reason:'unlearned'};
 if(now<stunnedUntil)return {ok:false,reason:'stunned'};
 const combatMobs=selectedMob&&selectedMob.hp>0?[selectedMob,...mobs.filter(m=>m!==selectedMob)]:mobs;
 const result=performAttack({heroClass:profile.heroClass,skillIndex,mobs:combatMobs,preferredTarget:selectedMob,hero:state,now,cooldowns,attackBonus:equipmentStats(state,profile.heroClass).attack,maxHp:maxHealth(state)});
 if(!result.ok)return result;
 lastAttack=now;attackAnimation=now;
 for(const {mob:victim,damage} of result.hits){
  victim.aggroUntil=now+6500;victim.hitAt=now;effects.push({x:victim.x,y:victim.y,at:now,damage});
  if(riftHit(state.riftRun,victim))announceRift('Появился пузатый кот-сокровищник!');
 }
 projectiles.push({x:state.x,y:state.y-25,tx:result.target.x,ty:result.target.y,at:now,kind:profile.heroClass,skill:skillIndex});
 if(projectiles.length>18)projectiles.shift();
 if(effects.length>24)effects.splice(0,effects.length-24);
 if(crypt){
  if(result.killed.includes(selectedMob))selectedMob=null;
  const outcome=creditCryptDefeats(state,crypt,result.killed,Date.now());
  if(outcome==='wave'){
   mobs=cryptWave(crypt);
   document.getElementById('status').textContent='Часовые повержены. Страж алтаря пробудился.';
  }else if(outcome==='complete'){
   levelUp();save();
   document.getElementById('dungeonOpen').textContent='Выйти из склепа';
   document.getElementById('status').textContent='Победа! +'+CRYPT.gold+' золота · +'+CRYPT.xp+' XP';
  }
  return result;
 }
 awardDefeats(result.killed);
 return result;
}
function levelUp(){
 while(state.xp>=state.level*100){state.xp-=state.level*100;state.level++;state.hp=maxHealth(state);}
}
const sanctuaryPanel=document.getElementById('sanctuaryPanel');
const sanctuaryTitle=document.getElementById('sanctuaryTitle');
const sanctuaryBody=document.getElementById('sanctuaryBody');
const sanctuaryActions=document.getElementById('sanctuaryActions');
function sanctuaryButton(label,click,id){
 const button=document.createElement('button');button.type='button';button.textContent=label;
 if(id)button.dataset.sanctuary=id;
 button.onclick=click;sanctuaryActions.append(button);return button;
}
function showSanctuary(){if(!sanctuaryPanel.open)sanctuaryPanel.showModal();}
function sanctuaryScene(scenes,index=0,finish=null){
 const scene=scenes[index];sanctuaryTitle.textContent=scene.name;
 const portrait=document.createElement('div');portrait.className='sanctuaryPortrait';
 portrait.setAttribute('aria-hidden','true');portrait.append(portraitImage(scene.name,scene.portrait));
 const text=document.createElement('p');text.textContent=scene.text;
 sanctuaryBody.replaceChildren(portrait,text);sanctuaryActions.replaceChildren();
 sanctuaryButton(index+1===scenes.length?'Завершить':'Далее',()=>{
  if(index+1<scenes.length){sanctuaryScene(scenes,index+1,finish);return;}
  if(!finish||finish())sanctuaryPanel.close();
 },'continue');
 sanctuaryButton('Закрыть',()=>sanctuaryPanel.close(),'close');showSanctuary();
}
function sanctuaryText(name,lines,finish=null){
 sanctuaryScene(lines.map(text=>({name,portrait:'◈',text})),0,finish);
}
function sanctuaryAftermath(){
 sanctuaryScene(SANCTUARY_AFTERMATH,0,()=>{
  const previous=state.sanctuaryStory;state.sanctuaryStory=true;
  if(save())return true;state.sanctuaryStory=previous;return false;
 });
}
function showGuardian(trial){
 sanctuaryTitle.textContent='Утонувший хранитель';
 sanctuaryBody.replaceChildren();sanctuaryActions.replaceChildren();
 for(const [label,value] of [['Хранитель',trial.hp],['Герой',trial.player]]){
  const title=document.createElement('div');title.textContent=label+' · '+value+'%';
  const meter=document.createElement('progress');meter.max=100;meter.value=value;meter.setAttribute('aria-label',label);
  sanctuaryBody.append(title,meter);
 }
 const log=document.createElement('p');log.textContent=trial.text;log.setAttribute('aria-live','polite');sanctuaryBody.append(log);
 const act=action=>{
  const next=guardianAction(trial,action);
  if(next.result==='victory'){
   const previous=state.sanctuaryGuardian;state.sanctuaryGuardian=true;
   if(!save()){state.sanctuaryGuardian=previous;log.textContent='Не удалось сохранить победу. Повтори удар.';return;}
  }
  showGuardian(next);
 };
 if(trial.result==='fighting'){
  sanctuaryButton('⚔ Удар',()=>act('attack'),'attack');
  sanctuaryButton('✦ Заклинание',()=>act('spell'),'spell');
  sanctuaryButton('🛡 Защита',()=>act('defend'),'defend');
  sanctuaryButton('Отступить',()=>sanctuaryPanel.close(),'leave');
 }else if(trial.result==='victory'){
  sanctuaryButton('Продолжить историю',sanctuaryAftermath,'finish');
 }else{
  sanctuaryButton('Повторить',()=>{const next=beginGuardian(state);if(next)showGuardian(next);},'retry');
  sanctuaryButton('Выйти',()=>sanctuaryPanel.close(),'leave');
 }
 showSanctuary();
}
function journeyToSanctuary(index=null){
 if(crypt)return;
 if(!sanctuaryUnlocked(state)){sanctuaryText('Древние врата',SANCTUARY_LOCKED);return;}
 const current=sealsAwake(state);
 if(index!==null&&index!==current){
  sanctuaryText('Древние печати',['Найди печать «'+(SANCTUARY_SEALS[current]?.name||SANCTUARY_SEALS.at(-1).name)+'» и подойди ближе, чтобы активировать её.','Печати необходимо пробуждать по порядку: Память → Отречение → Имя.']);
  return;
 }
 const seal=SANCTUARY_SEALS[current],destination=seal||SANCTUARY_GATE;
 auto=false;selectedMob=null;refreshFarmUI();
 if(Math.hypot(state.x-destination.x,state.y-destination.y)>SEAL_DISTANCE){
  target={...destination,onReach:()=>journeyToSanctuary(index)};
  document.getElementById('status').textContent='Путь: '+(seal?seal.name:'Затонувшее святилище');
  return;
 }
 target=null;
 if(seal){
  sanctuaryText('Печать: '+seal.name,seal.lines,()=>{
   const previous=state.sanctuarySeals;
   if(!awakenSeal(state,current,state.x,state.y))return false;
   if(save())return true;state.sanctuarySeals=previous;return false;
  });
 }else if(state.sanctuaryGuardian){
  sanctuaryAftermath();
 }else{
  const trial=beginGuardian(state);if(trial)showGuardian(trial);
 }
}
const dungeonPanel=document.getElementById('dungeonPanel');
const dungeonButton=document.getElementById('dungeonOpen');
const dungeonEnter=document.getElementById('dungeonEnter');
document.getElementById('cryptDescription').textContent=DUNGEONS[0].description;
const dungeonCatalog=document.getElementById('dungeonCatalog');
for(const def of DUNGEONS.filter(d=>!d.playable)){
 const card=document.createElement('article'),title=document.createElement('h3'),desc=document.createElement('p'),availability=document.createElement('small');
 title.textContent=def.name;desc.textContent=def.description;availability.textContent='Уровень '+def.level+' · В разработке';
 card.append(title,desc,availability);dungeonCatalog.append(card);
}

function setCryptControls(active){
 for(const id of ['mapButton','questButton','newcomerOpen'])document.getElementById(id).disabled=active;
 dungeonButton.textContent=active?'Покинуть склеп':'Подземелья';
}
function leaveCrypt(notice){
 crypt=null;mobs=forestMobs;target=selectedMob=null;
 Object.assign(state,returnPoint);returnPoint=null;
 effects.length=projectiles.length=0;
 setCryptControls(false);save();
 document.getElementById('status').textContent=notice;
}
dungeonButton.onclick=()=>{
 if(crypt){
  leaveCrypt(crypt.complete?'Награда сохранена. Ты вернулся из Склепа Пепла.':'Ты покинул Склеп Пепла. Незавершённый бой не засчитан.');
  return;
 }
 const access=cryptAccess(state,Date.now());
 document.getElementById('dungeonInfo').textContent=access.ok
  ?'Одолей пепельных часовых, затем Стража алтаря. Награда: 100 золота и 120 опыта.'
  :access.reason==='level'?'Откроется на 10-м уровне.':'Страж возродится через '+Math.ceil(access.remaining/60000)+' мин.';
 dungeonEnter.disabled=!access.ok;
 if(!dungeonPanel.open)dungeonPanel.showModal();
};
document.getElementById('dungeonClose').onclick=()=>dungeonPanel.close();
dungeonEnter.onclick=()=>{
 const run=beginCrypt(state,Date.now());
 if(!run)return;
 dungeonPanel.close();
 for(const id of ['npcPanel','inventoryPanel','craftPanel','mapPanel','bestiaryPanel'])document.getElementById(id).hidden=true;
 returnPoint={x:state.x,y:state.y};
 state.x=480;state.y=480;crypt=run;mobs=cryptWave(run);rootedUntil=stunnedUntil=0;
 target=selectedMob=null;lastMobAttack=performance.now();
 effects.length=projectiles.length=0;
 setCryptControls(true);
 document.getElementById('status').textContent='Склеп Пепла · уничтожь часовых';
};

const newcomerPanel=document.getElementById('newcomerPanel');
const newcomerMessage=document.getElementById('newcomerMessage');
const newcomerGrid=document.getElementById('newcomerGrid');
const newcomerOpen=document.getElementById('newcomerOpen');
const newcomerClaim=document.getElementById('newcomerClaim');
function renderNewcomer(message=''){
 const {claimed,reward,ready}=newcomerStatus(state,Date.now());
 newcomerMessage.textContent=message||(!reward?'Все 30 наград получены.':ready
  ?'Доступна награда за день '+reward.day
  :'Сегодня награда уже получена. Следующая откроется после 05:00 по Киеву.');
 newcomerClaim.disabled=!ready;
 newcomerGrid.replaceChildren();
 for(const {day,gold,xp} of NEWCOMER_REWARDS){
  const card=document.createElement('article');
  card.className=day<=claimed?'done':day===claimed+1?'next':'';
  const title=document.createElement('strong');title.textContent='День '+day;
  const detail=document.createElement('span');detail.textContent=gold+' золота · '+xp+' опыта';
  card.append(title,detail);if(day<=claimed)card.append('✓ Получено');
  newcomerGrid.append(card);
 }
}
newcomerOpen.onclick=()=>{renderNewcomer();if(!newcomerPanel.open)newcomerPanel.showModal();};
document.getElementById('newcomerClose').onclick=()=>newcomerPanel.close();
newcomerClaim.onclick=()=>{
 const snapshot={gold:state.gold,xp:state.xp,hp:state.hp,level:state.level,newcomer:state.newcomer};
 const reward=claimNewcomer(state,Date.now());
 if(!reward){renderNewcomer();return;}
 levelUp();
 if(!save()){Object.assign(state,snapshot);renderNewcomer('Не удалось сохранить. Награда ещё доступна.');return;}
 renderNewcomer('Получено: '+reward.gold+' золота · '+reward.xp+' опыта');
};

const achPanel=document.getElementById('achPanel'),achTitle=document.getElementById('achTitle');
const achSummary=document.getElementById('achSummary'),achList=document.getElementById('achList');
function renderAchievements(){
 const previous=state.achievements;
 if(syncAchievements(state,Date.now())&&!save())state.achievements=previous;
 const earned=ACHIEVEMENTS.filter(def=>state.achievements?.[def.id]);
 achSummary.textContent='Открыто '+earned.length+' из '+ACHIEVEMENTS.length+' достижений. Прогресс считается по победам из бестиария.';
 achTitle.replaceChildren();
 for(const [id,name] of [['','Без титула'],...earned.map(def=>[def.id,def.title])]){
  const option=document.createElement('option');option.value=id;option.textContent=name;achTitle.append(option);
 }
 achTitle.value=selectedTitle(state)?state.selectedTitle:'';
 achList.replaceChildren();
 for(const def of ACHIEVEMENTS){
  const unlocked=!!state.achievements?.[def.id];
  const count=Math.min(def.need,achievementProgress(def,state.bestiary));
  const row=document.createElement('article'), heading=document.createElement('h3');
  row.className=unlocked?'done':'';
  heading.textContent=def.name;
  const desc=document.createElement('p');desc.textContent=def.desc;
  const bar=document.createElement('progress');bar.max=def.need;bar.value=count;bar.setAttribute('aria-label',def.name);
  const status=document.createElement('small');
  status.textContent=unlocked?'Выполнено · титул «'+def.title+'»':count.toLocaleString('ru-RU')+' / '+def.need.toLocaleString('ru-RU');
  row.append(heading,desc,bar,status);achList.append(row);
 }
}
document.getElementById('achOpen').onclick=()=>{renderAchievements();if(!achPanel.open)achPanel.showModal();};
document.getElementById('achClose').onclick=()=>achPanel.close();
achTitle.onchange=()=>{
 const previous=state.selectedTitle;
 if(!setTitle(state,achTitle.value))return;
 if(!save()){state.selectedTitle=previous;achTitle.value=previous||'';achSummary.textContent='Не удалось сохранить титул.';}
};

function refreshInventoryIfOpen(){if(!document.getElementById('inventoryPanel').hidden)renderInventory();}
// The original online combat bar includes a return-scroll shortcut and stock badge.
const scrollId='return-scroll';
const quickScroll=document.getElementById('quickReturnScroll');
const quickScrollCount=document.getElementById('quickReturnCount');
quickScroll.querySelector('img').src=inventoryIcon(scrollId);
quickScroll.onclick=useReturnScroll;
function updateQuickScroll(){
 const stock=state.inventory[scrollId]||0;
 if(quickScrollCount.textContent!==String(stock))quickScrollCount.textContent=stock;
 const disabled=!stock||!!crypt||inTown();
 if(quickScroll.disabled!==disabled)quickScroll.disabled=disabled;
}
function useReturnScroll(){
 if(crypt||inTown()||!state.inventory[scrollId]){
  document.getElementById('status').textContent='Свиток возвращения доступен на лесной опушке.';
  return;
 }
 const previous={x:state.x,y:state.y,inventory:state.inventory,autoFarm:state.autoFarm},autoBefore=auto;
 state.inventory={...state.inventory};if(!--state.inventory[scrollId])delete state.inventory[scrollId];
 Object.assign(state,{x:destinations[0].x,y:destinations[0].y});auto=false;
 if(!save()){Object.assign(state,previous);auto=autoBefore;return;}
 target=selectedMob=null;rootedUntil=stunnedUntil=0;keys.clear();
 refreshFarmUI();refreshInventoryIfOpen();updateQuickScroll();
}
function useRecoveryPotion(automatic=false){
 const now=Date.now(),status=document.getElementById('status');
 const result=recoveryResult({
  hp:state.hp,maxHp:maxHealth(state),mp:state.mp,maxMp:state.maxMp,level:state.level,
  stock:state.inventory.recovery||0,readyAt:state.recoveryReadyAt||0
 },now,collectionBonuses(state).potionEfficiency||0);
 if(!result){
  if(automatic===true)return;
  if(now<(state.recoveryReadyAt||0))status.textContent='Зелье ещё восстанавливается.';
  else if(state.hp>=maxHealth(state)&&(!Number.isFinite(state.mp)||state.mp>=state.maxMp))status.textContent='Здоровье и мана уже полные.';
  return;
 }
 const previous={hp:state.hp,mp:state.mp,inventory:state.inventory,recoveryReadyAt:state.recoveryReadyAt};
 state.hp=result.hp;
 if(result.restored)state.mp=result.mp;
 state.recoveryReadyAt=result.readyAt;
 state.inventory={...state.inventory};
 if(result.stock)state.inventory.recovery=result.stock;else delete state.inventory.recovery;
 if(!save()){Object.assign(state,previous);status.textContent='Не удалось сохранить использование зелья';return;}
 status.textContent='Восстановлено: '+[result.healed?'HP +'+result.healed:'',result.restored?'MP +'+result.restored:''].filter(Boolean).join(' · ');
 refreshInventoryIfOpen();
}
const recoveryButton=document.getElementById('quickRecovery');
const recoveryCount=document.getElementById('quickRecoveryCount');
const recoveryMenu=document.getElementById('soloRecoveryMenu');
const recoveryOn=document.getElementById('recoveryAuto');
const recoveryHP=document.getElementById('recoveryHP');
const recoveryMP=document.getElementById('recoveryMP');
recoveryButton.querySelector('img').src=inventoryIcon('recovery');
function showRecoveryConfig(){
 const config=state.recoveryAuto;
 recoveryOn.checked=config.enabled;recoveryHP.value=config.hp;recoveryMP.value=config.mp;
 document.getElementById('recoveryHPLabel').textContent='HP ниже '+config.hp+'%';
 document.getElementById('recoveryMPLabel').textContent='MP ниже '+config.mp+'%';
}
function toggleRecoveryMenu(open){
 if(open&&!recoveryMenu.open){showRecoveryConfig();recoveryMenu.showModal();recoveryButton.setAttribute('aria-expanded','true');}
 else if(!open&&recoveryMenu.open)recoveryMenu.close();
}
recoveryButton.onclick=()=>toggleRecoveryMenu(!recoveryMenu.open);
recoveryMenu.onclose=()=>recoveryButton.setAttribute('aria-expanded','false');
document.getElementById('recoveryClose').onclick=()=>toggleRecoveryMenu(false);
function saveRecoveryConfig(){
 const previous=state.recoveryAuto;
 state.recoveryAuto=recoveryAutoSettings({enabled:recoveryOn.checked,hp:Number(recoveryHP.value),mp:Number(recoveryMP.value)});
 if(!save())state.recoveryAuto=previous;
 showRecoveryConfig();
}
recoveryOn.onchange=saveRecoveryConfig;
for(const [control,label,key] of [[recoveryHP,'HP','recoveryHPLabel'],[recoveryMP,'MP','recoveryMPLabel']]){
 control.oninput=()=>{document.getElementById(key).textContent=label+' ниже '+control.value+'%';};
 control.onchange=saveRecoveryConfig;
}
let autoRecoveryRetry=0;
function updateAutoRecovery(){
 const now=Date.now(),stock=state.inventory.recovery||0;
 if(crypt||now<Math.max(autoRecoveryRetry,state.recoveryReadyAt||0))return;
 if(!shouldAutoRecover({hp:state.hp,maxHp:maxHealth(state),mp:state.mp,maxMp:state.maxMp,stock},state.recoveryAuto))return;
 autoRecoveryRetry=now+RECOVERY_COOLDOWN_MS;
 useRecoveryPotion(true);
}
function updateRecoveryBadge(){
 const stock=String(state.inventory.recovery||0);
 if(recoveryCount.textContent!==stock)recoveryCount.textContent=stock;
}
function reconcileEquippedResources(){
 state.hp=Math.min(state.hp,maxHealth(state));
 if(Number.isFinite(state.mp)&&(profile.heroClass==='mage'||profile.heroClass==='archer')){
  state.maxMp=profile.heroClass==='mage'?mageMaxMana(state):archerMaxMana(state);
  state.mp=Math.min(state.mp,state.maxMp);
 }
}
function renderInventory(){
 const panel=document.getElementById('inventoryPanel');
 panel.replaceChildren();
 const heading=document.createElement('header');heading.className='solo-panel-heading';
 const title=document.createElement('strong');title.textContent='Рюкзак';
 const close=document.createElement('button');close.type='button';close.textContent='✕';close.setAttribute('aria-label','Закрыть рюкзак');close.onclick=()=>{panel.hidden=true;};
 heading.append(title,close);panel.append(heading);
 const entries=Object.entries(state.inventory).filter(([id,count])=>count>0&&ITEMS[id]);
 const tabs=document.createElement('div');tabs.className='solo-inventory-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Категории рюкзака');
 const filters=[['all','Все'],['consumable','Расходники'],['scroll','Свитки'],['material','Материалы'],['equipment','Экипировка']];
 for(const [key,label] of filters){const button=document.createElement('button');button.type='button';button.textContent=label;button.dataset.category=key;button.onclick=()=>{panel.dataset.category=key;renderInventory();};button.classList.toggle('active',(panel.dataset.category||'all')===key);button.setAttribute('aria-pressed',String((panel.dataset.category||'all')===key));tabs.append(button);}
 panel.append(tabs);
 const selectedCategory=panel.dataset.category||'all';
 const summary=document.createElement('div');summary.className='solo-panel-summary';summary.textContent='Предметов: '+(entries.reduce((sum,[,count])=>sum+count,0)+Object.values(state.items||{}).reduce((sum,count)=>sum+(Number.isSafeInteger(count)&&count>0?count:0),0))+' · Видов: '+(entries.length+Object.keys(state.items||{}).filter(id=>(state.items[id]||0)>0&&RECIPES[id]).length);
 panel.append(summary);
 const items=document.createElement('div');items.className='solo-inventory-items';panel.append(items);
 for(const [id,count] of entries){
  if(selectedCategory!=='all'&&ITEMS[id].type!==selectedCategory)continue;
  const line=document.createElement('div');
  const art=inventoryIcon(id);
  if(art){const icon=document.createElement('img');icon.className='solo-item-icon';icon.src=art;icon.alt='';icon.loading='lazy';line.append(icon);}
  const label=document.createElement('span');label.className='solo-item-label';label.textContent=ITEMS[id].name+' ×'+count;line.append(label);
  if(id==='return-scroll'){
   const use=document.createElement('button');use.textContent='Использовать';
   use.onclick=useReturnScroll;
   line.append(' ',use);
  }else if(id==='recovery'){
   const use=document.createElement('button');use.textContent='Использовать';use.onclick=()=>useRecoveryPotion();line.append(' ',use);
  }else if(ITEMS[id].type==='consumable'){const use=document.createElement('button');use.textContent='Использовать';use.onclick=()=>{if(state.hp>=maxHealth(state)){document.getElementById('status').textContent='Здоровье уже полное';return;}const previousHp=state.hp,previousInventory=state.inventory;
    state.inventory={...state.inventory};
    state.hp=Math.min(maxHealth(state),state.hp+ITEMS[id].heal);
    state.inventory[id]--;if(!state.inventory[id])delete state.inventory[id];
    if(!save()){state.hp=previousHp;state.inventory=previousInventory;document.getElementById('status').textContent='Не удалось сохранить использование зелья';return;}
    renderInventory();};line.append(' ',use);}
  line.classList.add('solo-inventory-item');
  items.append(line);
 }
 const gearEntries=Object.entries(state.items||{}).filter(([id,count])=>count>0&&RECIPES[id]);
 if(gearEntries.length&&(selectedCategory==='all'||selectedCategory==='equipment')){
  const gearTitle=document.createElement('strong');gearTitle.className='solo-inventory-section';gearTitle.textContent='Снаряжение';items.append(gearTitle);
  for(const [id,count] of gearEntries){
   const recipe=RECIPES[id],line=document.createElement('div');line.className='solo-inventory-item';
   const art=equipmentIcon(id);if(art){const icon=document.createElement('img');icon.className='solo-item-icon';icon.src=art;icon.alt='';line.append(icon);}
   const label=document.createElement('span');label.className='solo-item-label';label.textContent=recipe.name+' ×'+count;line.append(label);
   const worn=state.equipment?.[recipe.slot]===id;
   const button=document.createElement('button');button.type='button';button.textContent=worn?'Снять':'Надеть';
   button.disabled=!worn&&!!recipe.heroClass&&recipe.heroClass!==profile.heroClass;
   if(button.disabled)button.title='Предмет другого класса';
   button.onclick=()=>{
    const previous={equipment:state.equipment,hp:state.hp,mp:state.mp,maxMp:state.maxMp};
    const result=worn?unequip(state,recipe.slot):equip(state,id,profile.heroClass);
    if(!result.ok)return;
    reconcileEquippedResources();
    if(!save()){Object.assign(state,previous);return;}
    renderInventory();
    if(!document.getElementById('equipmentPanel').hidden)renderEquipment();
    if(!document.getElementById('craftPanel').hidden)renderCrafting();
   };line.append(button);items.append(line);
  }
 }
 if(!(entries.some(([id])=>selectedCategory==='all'||ITEMS[id].type===selectedCategory)||(gearEntries.length&&(selectedCategory==='all'||selectedCategory==='equipment')))){const empty=document.createElement('p');empty.textContent='Рюкзак пуст';items.append(empty);}
}
let forgeTab='armor';
function renderCrafting(){
 const panel=document.getElementById('craftPanel');panel.replaceChildren();
 const power=document.createElement('div'), bonus=equipmentStats(state,profile.heroClass);
 const trainingId=forgeActive()?nextForgeRecipe(profile.heroClass,state.forgeStep):null;
 const active=trainingId?forgeCategoryFor(RECIPES[trainingId].slot):forgeTab;
 if(onlineStory){
  const title=document.createElement('h3');title.className='solo-forge-heading';title.textContent='Кузница Эшгарда · Снаряжение путника';
  const stock=document.createElement('div');stock.className='solo-forge-stock';stock.setAttribute('aria-label','Запасы материалов');
  for(const id of ['leather','steel','cloth','wood']){
   const n=state.inventory[id]||0,cell=document.createElement('span'),icon=document.createElement('img');
   icon.src=inventoryIcon(id);icon.alt='';cell.title=ITEMS[id].name+' '+n;
   cell.setAttribute('aria-label',cell.title);cell.append(icon,String(n));stock.append(cell);
  }
  const tabs=document.createElement('div');tabs.className='solo-forge-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Категории кузницы');
  for(const {id,name} of forgeCategories){
   const tab=document.createElement('button');tab.type='button';tab.dataset.forgeTab=id;tab.textContent=name;
   tab.disabled=!!trainingId&&id!==active;tab.setAttribute('aria-pressed',String(id===active));
   tab.onclick=()=>{forgeTab=id;renderCrafting();panel.scrollTop=0;};tabs.append(tab);
  }
  panel.append(title,stock,tabs);
 }
 power.id='gearBonus';power.textContent='БМ '+equipmentPower(state)+' · Атака +'+bonus.attack+' · Защита +'+bonus.defense;
 panel.append(power);
 if(trainingId){
  const lesson=document.createElement('strong');
  lesson.textContent='Обучение '+(state.forgeStep+1)+'/3: '+RECIPES[trainingId].name;
  panel.append(lesson);
 }
 for(const [id,recipe] of Object.entries(RECIPES)){
  if(trainingId&&id!==trainingId)continue;
  if(!trainingId&&(onlineStory!==Object.hasOwn(FORGE_RECIPES,id))&&!(state.items?.[id]>0))continue;
  if(onlineStory&&!trainingId&&forgeCategoryFor(recipe.slot)!==active)continue;

  const line=document.createElement('div');line.style.cssText='border-top:1px solid #766443;padding:6px 0';
  const label=document.createElement('div');
  label.textContent=recipe.name+' · '+(onlineStory?'':recipe.category+' · ')+Object.entries(recipe.materials).map(([m,n])=>ITEMS[m].name+' '+(onlineStory?(state.inventory[m]||0)+'/':'')+n).join(', ');
  const stats=[['attack','Атака'],['defense','Защита'],['magicDefense','Маг. защита'],['maxHp','Макс. HP'],['maxMp','Макс. MP']];
  label.textContent+=stats.filter(([key])=>recipe[key]).map(([key,name])=>' · '+name+' +'+recipe[key]).join('');
  const art=equipmentIcon(id);
  if(art){const icon=document.createElement('img');icon.src=art;icon.alt='';icon.className='solo-item-icon';icon.loading='lazy';line.classList.add('solo-craft-item');line.append(icon);}
  line.append(label);
  const make=document.createElement('button');make.textContent='Создать';make.dataset.craft=id;
  make.disabled=onlineStory&&Object.entries(recipe.materials).some(([m,n])=>(state.inventory[m]||0)<n);
  make.onclick=()=>{
   const previous={inventory:state.inventory,items:state.items,equipment:state.equipment,forgeStep:state.forgeStep,hp:state.hp,mp:state.mp,maxMp:state.maxMp};
   state.inventory={...state.inventory};state.items={...state.items};
   const result=craft(state,id);
   if(!result.ok){Object.assign(state,previous);document.getElementById('status').textContent='Не хватает материалов';return;}
   if(trainingId){equip(state,id,profile.heroClass);reconcileEquippedResources();state.forgeStep++;}
   if(!(trainingId&&state.forgeStep===3?completeQuest(forge,false):save())){
    Object.assign(state,previous);return;
   }
   if(trainingId&&state.forgeStep===3){panel.hidden=true;return;}
   refreshInventoryIfOpen();document.getElementById('status').textContent='Создано: '+recipe.name;
   renderCrafting();
  };line.append(make);
  if(!trainingId&&(state.items?.[id]||0)>0){
   const wear=document.createElement('button'), worn=state.equipment?.[recipe.slot]===id;
   wear.dataset.wear=id;wear.textContent=worn?'Снять':'Надеть';
   wear.disabled=!worn&&!!recipe.heroClass&&recipe.heroClass!==profile.heroClass;
   if(wear.disabled)wear.title='Предмет для другого класса';
   wear.onclick=()=>{
    const previous={equipment:state.equipment,hp:state.hp,mp:state.mp,maxMp:state.maxMp};
    const result=worn?unequip(state,recipe.slot):equip(state,id,profile.heroClass);
    if(!result.ok)return;
    reconcileEquippedResources();
    if(!save()){Object.assign(state,previous);return;}
    document.getElementById('status').textContent=(worn?'Снято: ':'Надето: ')+recipe.name;
    renderCrafting();if(!document.getElementById('equipmentPanel').hidden)renderEquipment();
   };
   line.append(wear);
  }
  panel.append(line);
 }
}
function renderEquipment(){
 const panel=document.getElementById('equipmentPanel');panel.replaceChildren();
 const heading=document.createElement('header');heading.className='solo-panel-heading';
 const title=document.createElement('strong');title.textContent='Экипировка';
 const close=document.createElement('button');close.type='button';close.textContent='✕';close.setAttribute('aria-label','Закрыть экипировку');close.onclick=()=>{panel.hidden=true;};
 heading.append(title,close);panel.append(heading);
 const bonus=equipmentStats(state,profile.heroClass);
 const stats=document.createElement('div');stats.className='solo-character-stats';
 const statsRows=[['Уровень',state.level],['Опыт',state.xp+' / '+(state.level*100)],['HP',state.hp+' / '+maxHealth(state)],['Золото',state.gold],['Побед',state.kills],['Боевая мощь',equipmentPower(state)],['Бонус атаки','+'+bonus.attack],['Бонус защиты','+'+bonus.defense]];
 for(const [label,value] of statsRows){const row=document.createElement('div');const name=document.createElement('span');name.textContent=label;const amount=document.createElement('strong');amount.textContent=value;row.append(name,amount);stats.append(row);}
 const summary=document.createElement('div');summary.className='solo-panel-summary';
 summary.textContent='БМ '+equipmentPower(state)+' · Атака +'+bonus.attack+' · Защита +'+bonus.defense;
 panel.append(summary);
 panel.append(stats);
 const layout=document.createElement('div');layout.className='solo-character-layout';panel.append(layout);
 const portrait=document.createElement('div');portrait.className='solo-character-portrait';
 const preview=document.createElement('canvas');preview.width=200;preview.height=250;preview.setAttribute('aria-label','Модель персонажа');portrait.append(preview);
 const identity=document.createElement('div');identity.className='solo-character-name';
 identity.textContent=(profile.nickname||profile.name||'Герой')+' · Ур. '+state.level;
 portrait.append(identity);layout.append(portrait);
 const previewCtx=preview.getContext('2d');
 if(previewCtx){previewCtx.save();previewCtx.translate(100,205);previewCtx.scale(.8,.8);
  try{const t=performance.now()/1000;
   switch(profile.heroClass){
    case 'mage':drawLegacyMage(previewCtx,t,false,1,null,null,null,{moving:false,stride:0});break;
    case 'warrior':drawLegacyWarrior(previewCtx,t,false,1,false,1,0);break;
    case 'archer':drawLegacyArcher(previewCtx,t,false,1,false,0,0);break;
    case 'necromancer':drawNecromancerModel(previewCtx,{time:t,cast:0,castProgress:0,skill:-1,cityPose:{moving:false,stride:0}});break;
   }
  }catch(error){console.warn('Solo equipment preview:',error);}
  previewCtx.restore();
 }
 const grid=document.createElement('div');grid.className='solo-equipment-grid';layout.append(grid);
 for(const [slot,label] of [['weapon','Оружие'],['helmet','Шлем'],['armor','Броня'],['pants','Штаны'],['boots','Сапоги'],['belt','Пояс'],['ring','Кольцо'],['neck','Ожерелье'],['ear','Серьга'],...(!onlineStory||state.equipment?.gloves?[['gloves','Перчатки']]:[])]){
  const cell=document.createElement('div');cell.className='solo-equipment-slot';
  const id=state.equipment?.[slot],recipe=id&&RECIPES[id];
  if(recipe){const src=equipmentIcon(id);if(src){const icon=document.createElement('img');icon.className='solo-item-icon';icon.src=src;icon.alt='';cell.append(icon);}}
  const info=document.createElement('div');info.className='solo-equipment-slot-info';
  const name=document.createElement('strong');name.textContent=label;info.append(name);
  const value=document.createElement('span');value.textContent=recipe?.name||'Пусто';info.append(value);
  if(recipe){const remove=document.createElement('button');remove.type='button';remove.textContent='Снять';remove.onclick=()=>{
   const previous={equipment:state.equipment,hp:state.hp,mp:state.mp,maxMp:state.maxMp};
   if(!unequip(state,slot).ok)return;
   reconcileEquippedResources();
   if(!save()){Object.assign(state,previous);return;}
   renderEquipment();if(!document.getElementById('craftPanel').hidden)renderCrafting();
  };info.append(remove);}
  cell.append(info);grid.append(cell);
 }
}
function renderSkills(now){
 if(Date.now()-lastQuickSkillRefresh>500){lastQuickSkillRefresh=Date.now();refreshQuickSkills(lastQuickSkillRefresh);}
 const panel=document.getElementById('skillButtons');
 for(const button of panel.children){
   if(button.dataset.necroQuick){
    const name=button.dataset.necroQuick,def=NECRO_SKILLS[name]||NECRO_ADVANCED[name]||NECRO_HEROIC[name];
    const learned=!!state[def.flag+'Learned'],remaining=Math.max(0,(state[def.flag+'CooldownUntil']||0)-Date.now());
    button.disabled=!learned||remaining>0||state.mp<def.mana;
    button.classList.toggle('locked',!learned);button.classList.toggle('cooling',remaining>0);
    button.style.setProperty('--cooldown-progress',remaining?Math.min(100,remaining/def.cooldownMs*100)+'%':'0%');
    button.querySelector('.skill-timer').textContent=remaining?(remaining/1000).toFixed(1)+'с':'';
    button.title=name+(learned?'':' · не изучено');
    continue;
   }
   const index=Number(button.dataset.skill);
   const def=SKILLS[profile.heroClass][index];
   const remaining=Math.max(0,(cooldowns[def.id]||0)-now);
   button.disabled=remaining>0||!skillAvailable(index);
   const locked=!skillAvailable(index);
   const label=def.name+(locked?' · у Ардена':'');
   const timer=remaining?(remaining/1000).toFixed(1)+'с':'';
   const rank=skillRank(state,def.id),progress=remaining>0?Math.min(100,remaining/def.cooldown*100):0;
   button.style.setProperty('--cooldown-progress',progress+'%');
   button.setAttribute('aria-label',def.name+' · ранг '+rank+(timer?' · осталось '+timer:'')+(locked?' · не изучено':''));
   const rankNode=button.querySelector('.solo-skill-rank');if(rankNode)rankNode.textContent=String(rank);
   const labelNode=button.querySelector('.skill-name'),timerNode=button.querySelector('.skill-timer');
   if(labelNode){labelNode.textContent=label;timerNode.textContent=timer;button.classList.toggle('cooling',remaining>0);button.classList.toggle('locked',locked);button.title=label+(timer?' · '+timer:'');}
   else button.textContent=label+(timer?' ('+timer+')':'');
 }
}

// Original online Ashgard crafter and warehouse renderers, adapted to local NPC coordinates.
function drawCrafterSolo(t,crafter){ctx.save();ctx.translate(crafter.x,crafter.y-45+Math.sin(t*2)*2);ctx.fillStyle='#15232aef';ctx.strokeStyle='#d7b477';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-18,24,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#b7b9b4';ctx.beginPath();ctx.moveTo(-18,-27);ctx.lineTo(18,-27);ctx.lineTo(10,-17);ctx.lineTo(5,-17);ctx.lineTo(5,-9);ctx.lineTo(13,-6);ctx.lineTo(-13,-6);ctx.lineTo(-5,-9);ctx.lineTo(-5,-17);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#111c25e8';ctx.beginPath();ctx.roundRect(-47,10,94,23,6);ctx.fill();ctx.stroke();ctx.font='bold 13px Georgia';ctx.textAlign='center';ctx.fillStyle='#f4d8a0';ctx.fillText('Крафтер',0,26);ctx.restore()}function drawWarehouseSolo(t,warehouse){ctx.save();ctx.translate(warehouse.x,warehouse.y-45+Math.sin(t*2)*2);ctx.shadowColor='#e6bd70';ctx.shadowBlur=12;ctx.fillStyle='#15232aef';ctx.strokeStyle='#d7b477';ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(0,-18,24,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#936238';ctx.beginPath();ctx.roundRect(-15,-30,30,24,4);ctx.fill();ctx.stroke();ctx.fillStyle='#d0a064';ctx.fillRect(-15,-23,30,5);ctx.strokeRect(-15,-30,30,24);ctx.fillStyle='#f4d8a0';ctx.fillRect(-3,-23,6,9);ctx.fillStyle='#111c25e8';ctx.beginPath();ctx.roundRect(-42,10,84,23,6);ctx.fill();ctx.stroke();ctx.font='bold 13px Georgia';ctx.textAlign='center';ctx.fillStyle='#f4d8a0';ctx.fillText('Склад',0,26);ctx.restore()}
// Online NPC canvas art; online-only quest markers removed for Solo.
function drawMentorSolo(t,mentor){
ctx.save();ctx.translate(mentor.x,mentor.y);ctx.translate(0,Math.sin(t*1.7)*.65);
ctx.fillStyle='#08121aaa';ctx.beginPath();ctx.ellipse(0,1,26,8,0,0,Math.PI*2);ctx.fill();
// Layered travel cloak and broad shoulder silhouette
const cloak=ctx.createLinearGradient(-31,-78,31,-5);cloak.addColorStop(0,'#202a3e');cloak.addColorStop(.5,'#43415e');cloak.addColorStop(1,'#171c31');ctx.fillStyle=cloak;ctx.strokeStyle='#b89b68';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-17,-79);ctx.quadraticCurveTo(-31,-69,-26,-42);ctx.quadraticCurveTo(-30,-18,-36,-5);ctx.quadraticCurveTo(0,6,35,-5);ctx.quadraticCurveTo(27,-23,26,-43);ctx.quadraticCurveTo(31,-67,17,-79);ctx.closePath();ctx.fill();ctx.stroke();
ctx.fillStyle='#172639';ctx.beginPath();ctx.moveTo(-12,-70);ctx.lineTo(-21,-6);ctx.quadraticCurveTo(0,0,5,-5);ctx.lineTo(6,-67);ctx.closePath();ctx.fill();
ctx.strokeStyle='#7c8da1';ctx.lineWidth=1.5;for(const k of [-1,1]){ctx.beginPath();ctx.moveTo(k*16,-59);ctx.quadraticCurveTo(k*22,-29,k*28,-6);ctx.stroke()}
ctx.fillStyle='#2c4655';ctx.beginPath();ctx.moveTo(-17,-81);ctx.lineTo(17,-81);ctx.lineTo(15,-49);ctx.quadraticCurveTo(0,-43,-15,-49);ctx.closePath();ctx.fill();ctx.strokeStyle='#d7b77a';ctx.stroke();
ctx.fillStyle='#b79c66';ctx.fillRect(-18,-51,36,5);ctx.fillStyle='#6ee1df';ctx.beginPath();ctx.moveTo(0,-55);ctx.lineTo(5,-49);ctx.lineTo(0,-44);ctx.lineTo(-5,-49);ctx.closePath();ctx.fill();
// Ornate plated pauldrons
for(const k of [-1,1]){ctx.save();ctx.scale(k,1);ctx.fillStyle='#637783';ctx.strokeStyle='#e0c28b';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(12,-81);ctx.quadraticCurveTo(30,-87,34,-67);ctx.lineTo(23,-61);ctx.lineTo(13,-69);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle='#c2d4d6';ctx.beginPath();ctx.moveTo(17,-76);ctx.lineTo(29,-70);ctx.stroke();ctx.restore()}
// Tall leather boots, clasp and central embroidery
ctx.fillStyle='#302a2b';ctx.fillRect(-15,-14,11,12);ctx.fillRect(5,-14,11,12);ctx.strokeStyle='#b29a70';ctx.strokeRect(-15,-14,11,12);ctx.strokeRect(5,-14,11,12);
ctx.strokeStyle='#c5a874';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(0,-78);ctx.lineTo(0,-52);ctx.moveTo(-9,-72);ctx.lineTo(-3,-65);ctx.lineTo(-9,-59);ctx.moveTo(9,-72);ctx.lineTo(3,-65);ctx.lineTo(9,-59);ctx.stroke();
// Detailed face with grey hair and short beard
ctx.fillStyle='#d6ac8e';ctx.fillRect(-6,-92,12,15);
ctx.fillStyle='#e6c4a4';ctx.beginPath();ctx.moveTo(-13,-111);ctx.quadraticCurveTo(-17,-99,-11,-89);ctx.quadraticCurveTo(0,-79,11,-89);ctx.quadraticCurveTo(17,-99,13,-111);ctx.quadraticCurveTo(0,-125,-13,-111);ctx.fill();
ctx.fillStyle='#c5c8c9';ctx.beginPath();ctx.moveTo(-16,-111);ctx.quadraticCurveTo(-17,-124,-3,-123);ctx.quadraticCurveTo(3,-129,14,-118);ctx.lineTo(15,-106);ctx.lineTo(10,-114);ctx.quadraticCurveTo(1,-113,-2,-120);ctx.quadraticCurveTo(-8,-112,-16,-111);ctx.fill();
ctx.fillStyle='#9ea9ae';ctx.beginPath();ctx.moveTo(-12,-95);ctx.quadraticCurveTo(-13,-82,0,-80);ctx.quadraticCurveTo(13,-82,12,-95);ctx.lineTo(7,-91);ctx.quadraticCurveTo(0,-87,-7,-91);ctx.closePath();ctx.fill();
ctx.strokeStyle='#473d3a';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-10,-103);ctx.lineTo(-4,-104);ctx.moveTo(4,-104);ctx.lineTo(10,-103);ctx.stroke();
ctx.fillStyle='#526b72';ctx.beginPath();ctx.arc(-6,-102,1.6,0,Math.PI*2);ctx.arc(6,-102,1.6,0,Math.PI*2);ctx.fill();
ctx.strokeStyle='#aa8878';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-101);ctx.lineTo(-1,-96);ctx.lineTo(2,-94);ctx.stroke();
ctx.strokeStyle='#e2d0b4';ctx.beginPath();ctx.moveTo(-5,-91);ctx.quadraticCurveTo(0,-89,5,-91);ctx.stroke();
// Aged runic staff held in his right hand
ctx.strokeStyle='#251c1a';ctx.lineWidth=8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(31,-2);ctx.lineTo(28,-119);ctx.stroke();
ctx.strokeStyle='#8d6141';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(31,-2);ctx.lineTo(28,-119);ctx.stroke();
ctx.strokeStyle='#e5c68a';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(28,-116);ctx.quadraticCurveTo(14,-134,26,-144);ctx.lineTo(32,-132);ctx.quadraticCurveTo(44,-142,39,-119);ctx.stroke();
ctx.save();ctx.shadowColor='#64e6ef';ctx.shadowBlur=15+Math.sin(t*2)*5;ctx.fillStyle='#91f3f4';ctx.strokeStyle='#e7e1bf';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(29,-144);ctx.lineTo(37,-134);ctx.lineTo(30,-123);ctx.lineTo(22,-134);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
ctx.fillStyle='#cba584';ctx.beginPath();ctx.ellipse(30,-60,5,7,-.1,0,Math.PI*2);ctx.fill();
for(let i=0;i<3;i++){ctx.fillStyle='rgba(131,235,238,'+(.3+.2*Math.sin(t*2+i))+')';ctx.beginPath();ctx.arc(29+Math.sin(t+i*2)*12,-140-i*8,1.8,0,Math.PI*2);ctx.fill()}
ctx.font='bold 14px Georgia';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#14202a';ctx.strokeText('Арден · Наставник',0,-157);ctx.fillStyle='#f3d69c';ctx.fillText('Арден · Наставник',0,-157);
ctx.restore();
}
function drawElianaSolo(t,eliana){
ctx.save();ctx.translate(eliana.x,eliana.y);
const breathe=Math.sin(t*1.5)*.8;ctx.translate(0,breathe);
ctx.fillStyle='#08131b88';ctx.beginPath();ctx.ellipse(0,0,24,7,0,0,Math.PI*2);ctx.fill();
// Back hair: full-length chestnut waves
const hair=ctx.createLinearGradient(-22,-105,22,-35);hair.addColorStop(0,'#392323');hair.addColorStop(.5,'#77513b');hair.addColorStop(1,'#271d25');ctx.fillStyle=hair;ctx.beginPath();ctx.moveTo(-18,-102);ctx.bezierCurveTo(-29,-88,-23,-52,-31,-22);ctx.quadraticCurveTo(-15,-13,-9,-28);ctx.lineTo(12,-29);ctx.quadraticCurveTo(27,-12,31,-23);ctx.bezierCurveTo(21,-55,29,-88,17,-102);ctx.closePath();ctx.fill();
// Elegant embroidered dark teal velvet gown
const gown=ctx.createLinearGradient(-30,-70,32,-6);gown.addColorStop(0,'#142d39');gown.addColorStop(.45,'#286476');gown.addColorStop(1,'#122733');ctx.fillStyle=gown;ctx.strokeStyle='#c7a66c';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(-12,-73);ctx.quadraticCurveTo(-19,-60,-19,-48);ctx.bezierCurveTo(-22,-28,-32,-10,-34,-4);ctx.quadraticCurveTo(0,5,34,-4);ctx.bezierCurveTo(32,-10,22,-28,19,-48);ctx.quadraticCurveTo(19,-60,12,-73);ctx.closePath();ctx.fill();ctx.stroke();
ctx.fillStyle='#0e2531';ctx.beginPath();ctx.moveTo(-8,-49);ctx.lineTo(-23,-5);ctx.quadraticCurveTo(-1,-1,0,-4);ctx.lineTo(3,-48);ctx.closePath();ctx.fill();
ctx.strokeStyle='#d2b778';ctx.lineWidth=1;for(const k of [-1,1]){ctx.beginPath();ctx.moveTo(k*10,-45);ctx.quadraticCurveTo(k*18,-20,k*24,-7);ctx.stroke();ctx.beginPath();ctx.moveTo(k*23,-11);ctx.lineTo(k*29,-6);ctx.stroke()}
ctx.fillStyle='#d7b477';ctx.fillRect(-14,-51,28,4);ctx.fillStyle='#a2f2e9';ctx.beginPath();ctx.moveTo(0,-55);ctx.lineTo(5,-50);ctx.lineTo(0,-45);ctx.lineTo(-5,-50);ctx.closePath();ctx.fill();
// Fitted bodice and raised embroidered collar
ctx.fillStyle='#355b68';ctx.beginPath();ctx.moveTo(-13,-75);ctx.lineTo(-21,-65);ctx.lineTo(-13,-49);ctx.lineTo(13,-49);ctx.lineTo(21,-65);ctx.lineTo(13,-75);ctx.closePath();ctx.fill();ctx.strokeStyle='#d9b77d';ctx.stroke();
ctx.fillStyle='#d5b17c';ctx.beginPath();ctx.moveTo(-13,-76);ctx.lineTo(-5,-70);ctx.lineTo(0,-64);ctx.lineTo(5,-70);ctx.lineTo(13,-76);ctx.lineTo(8,-82);ctx.lineTo(-8,-82);ctx.closePath();ctx.fill();
ctx.fillStyle='#f0cdb1';ctx.fillRect(-5,-84,10,12);
// Front-facing head and natural facial proportions
ctx.fillStyle='#f2d1b6';ctx.beginPath();ctx.moveTo(-13,-105);ctx.quadraticCurveTo(-16,-95,-11,-85);ctx.quadraticCurveTo(0,-73,11,-85);ctx.quadraticCurveTo(16,-95,13,-105);ctx.quadraticCurveTo(0,-118,-13,-105);ctx.fill();
ctx.fillStyle='#4a3030';ctx.beginPath();ctx.moveTo(-16,-106);ctx.quadraticCurveTo(-8,-123,2,-116);ctx.quadraticCurveTo(13,-121,18,-105);ctx.lineTo(11,-110);ctx.quadraticCurveTo(1,-109,-2,-115);ctx.quadraticCurveTo(-8,-107,-16,-106);ctx.fill();
ctx.strokeStyle='#604038';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-10,-98);ctx.lineTo(-4,-99);ctx.moveTo(4,-99);ctx.lineTo(10,-98);ctx.stroke();
ctx.fillStyle='#29444a';ctx.beginPath();ctx.arc(-6,-97,1.6,0,Math.PI*2);ctx.arc(6,-97,1.6,0,Math.PI*2);ctx.fill();
ctx.strokeStyle='#bc917e';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-96);ctx.lineTo(-1,-90);ctx.lineTo(2,-89);ctx.stroke();
ctx.strokeStyle='#aa6c6b';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-4,-85);ctx.quadraticCurveTo(0,-83,4,-85);ctx.stroke();
// Silver-and-gold diadem and delicate earrings
ctx.strokeStyle='#e6c98f';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-12,-109);ctx.quadraticCurveTo(0,-114,12,-109);ctx.stroke();ctx.fillStyle='#89e4dd';ctx.beginPath();ctx.arc(0,-111,2.8,0,Math.PI*2);ctx.fill();
ctx.fillStyle='#efcd8b';ctx.beginPath();ctx.arc(-14,-91,2,0,Math.PI*2);ctx.arc(14,-91,2,0,Math.PI*2);ctx.fill();
// Refined sleeves and folded hands
ctx.fillStyle='#294957';ctx.strokeStyle='#bb9d6e';ctx.lineWidth=1.5;for(const k of [-1,1]){ctx.beginPath();ctx.moveTo(k*18,-67);ctx.quadraticCurveTo(k*27,-52,k*22,-35);ctx.lineTo(k*12,-36);ctx.lineTo(k*9,-53);ctx.closePath();ctx.fill();ctx.stroke()}
ctx.fillStyle='#e9c2a4';ctx.beginPath();ctx.ellipse(-6,-38,5,3,-.25,0,Math.PI*2);ctx.ellipse(6,-38,5,3,.25,0,Math.PI*2);ctx.fill();
ctx.font='bold 14px Georgia';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#14202a';ctx.strokeText('Элиана',0,-123);ctx.fillStyle='#f5d79d';ctx.fillText('Элиана',0,-123);
ctx.restore();
}
function drawGrocerSolo(t,grocer){ctx.save();ctx.translate(grocer.x,grocer.y-45);const bob=Math.sin(t*2)*2;ctx.translate(0,bob);ctx.shadowColor='#e6bd70';ctx.shadowBlur=12;ctx.fillStyle='#15232aef';ctx.strokeStyle='#d7b477';ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(0,-18,24,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#c99a56';ctx.strokeStyle='#f4dfad';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-6,-34);ctx.lineTo(6,-34);ctx.lineTo(6,-24);ctx.bezierCurveTo(22,-12,13,-3,0,-3);ctx.bezierCurveTo(-13,-3,-22,-12,-6,-24);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#8a6540';ctx.fillRect(-8,-37,16,6);ctx.strokeRect(-8,-37,16,6);ctx.fillStyle='#fff5d2';ctx.fillRect(-8,-19,3,8);ctx.fillStyle='#111c25e8';ctx.beginPath();ctx.roundRect(-47,10,94,23,6);ctx.fill();ctx.strokeStyle='#a88a60';ctx.stroke();ctx.font='bold 13px Georgia';ctx.textAlign='center';ctx.fillStyle='#f4d8a0';ctx.fillText('Бакалея',0,26);ctx.restore()}

// Existing online Ashgard Development Statue, preserved at its original world position.
const developmentStatue=cityPoint(1260,795);
function drawDevelopmentStatueSolo(t){
 const x=developmentStatue.x,y=developmentStatue.y,phase=t*.8,pulse=.5+.5*Math.sin(phase*2);
 ctx.save();ctx.translate(x,y);ctx.scale(.85,.85);
 const halo=ctx.createRadialGradient(0,-170,4,0,-170,132);halo.addColorStop(0,'rgba(255,230,156,'+(.2+.1*pulse)+')');halo.addColorStop(.48,'rgba(94,220,238,.14)');halo.addColorStop(1,'rgba(94,220,238,0)');ctx.fillStyle=halo;ctx.fillRect(-140,-310,280,310);
 ctx.fillStyle='#09111bbb';ctx.beginPath();ctx.ellipse(0,4,82,20,0,0,Math.PI*2);ctx.fill();
 // Monumental octagonal marble plinth
 ctx.fillStyle='#39434d';ctx.strokeStyle='#e2bd7c';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-64,-12);ctx.lineTo(-49,-28);ctx.lineTo(49,-28);ctx.lineTo(64,-12);ctx.lineTo(49,1);ctx.lineTo(-49,1);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle='#66737d';ctx.fillRect(-43,-78,86,51);ctx.strokeRect(-43,-78,86,51);
 ctx.fillStyle='#273540';ctx.fillRect(-49,-87,98,13);ctx.strokeRect(-49,-87,98,13);
 for(let i=-1;i<=1;i++){ctx.strokeStyle='#cba96d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(i*22,-71);ctx.lineTo(i*22,-37);ctx.stroke()}
 ctx.fillStyle='#76e5e6';ctx.shadowColor='#64e7f5';ctx.shadowBlur=12;ctx.beginPath();ctx.moveTo(0,-68);ctx.lineTo(10,-54);ctx.lineTo(0,-40);ctx.lineTo(-10,-54);ctx.closePath();ctx.fill();ctx.shadowBlur=0;
 // Backlit feathered stone wings, each with carved layered vanes
 for(const side of [-1,1]){ctx.save();ctx.scale(side,1);ctx.fillStyle='#a8b6c0';ctx.strokeStyle='#e7d8b7';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(13,-190);ctx.bezierCurveTo(32,-236,66,-265,86,-257);ctx.bezierCurveTo(76,-226,93,-208,109,-205);ctx.bezierCurveTo(99,-184,82,-176,70,-169);ctx.bezierCurveTo(85,-158,91,-143,88,-133);ctx.bezierCurveTo(61,-133,35,-155,16,-164);ctx.closePath();ctx.fill();ctx.stroke();
 for(let j=0;j<6;j++){ctx.strokeStyle=j%2?'#e8e2d5':'#71838e';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(22,-182+j*4);ctx.quadraticCurveTo(55,-230+j*11,82+j*3,-248+j*18);ctx.stroke()}ctx.restore()}
 // Sculpted robe with asymmetrical flowing folds
 const robe=ctx.createLinearGradient(-34,-176,45,-88);robe.addColorStop(0,'#f6e8cd');robe.addColorStop(.42,'#aebdc5');robe.addColorStop(1,'#526674');
 ctx.fillStyle=robe;ctx.strokeStyle='#f1d9a8';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(-20,-178);ctx.quadraticCurveTo(-38,-158,-29,-135);ctx.bezierCurveTo(-38,-115,-49,-101,-52,-89);ctx.quadraticCurveTo(0,-73,54,-89);ctx.bezierCurveTo(42,-108,33,-131,29,-156);ctx.lineTo(18,-179);ctx.closePath();ctx.fill();ctx.stroke();
 for(const [sx,sy,ex,ey] of [[-13,-163,-32,-91],[0,-162,-3,-87],[13,-160,25,-90],[23,-144,43,-91],[-22,-144,-44,-91]]){ctx.strokeStyle='#e7e3d5';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(sx,sy);ctx.quadraticCurveTo(sx*1.2,-116,ex,ey);ctx.stroke()}
 // Golden waist armor, chest and ceremonial collar
 ctx.fillStyle='#d9bf8d';ctx.beginPath();ctx.moveTo(-21,-177);ctx.quadraticCurveTo(0,-187,21,-177);ctx.lineTo(17,-151);ctx.quadraticCurveTo(0,-145,-17,-151);ctx.closePath();ctx.fill();
 ctx.fillStyle='#8499a4';ctx.beginPath();ctx.moveTo(-15,-176);ctx.lineTo(0,-163);ctx.lineTo(15,-176);ctx.lineTo(12,-157);ctx.lineTo(0,-151);ctx.lineTo(-12,-157);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#f9e5b2';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-19,-153);ctx.quadraticCurveTo(0,-146,19,-153);ctx.stroke();
 // Neck and sculpted face
 ctx.fillStyle='#d9d5c7';ctx.fillRect(-6,-193,12,17);
 ctx.fillStyle='#e2ded1';ctx.strokeStyle='#c7a874';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-13,-226);ctx.quadraticCurveTo(-18,-207,-10,-195);ctx.quadraticCurveTo(0,-183,10,-195);ctx.quadraticCurveTo(18,-207,13,-226);ctx.quadraticCurveTo(0,-239,-13,-226);ctx.fill();ctx.stroke();
 ctx.strokeStyle='#7c8892';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-9,-211);ctx.lineTo(-3,-210);ctx.moveTo(3,-210);ctx.lineTo(9,-211);ctx.moveTo(0,-207);ctx.lineTo(-1,-199);ctx.stroke();
 // Long carved hair and ornate crown
 ctx.fillStyle='#9cabb3';ctx.beginPath();ctx.moveTo(-15,-225);ctx.quadraticCurveTo(-27,-205,-24,-173);ctx.lineTo(-14,-164);ctx.quadraticCurveTo(-19,-203,-10,-225);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(15,-225);ctx.quadraticCurveTo(27,-205,24,-173);ctx.lineTo(14,-164);ctx.quadraticCurveTo(19,-203,10,-225);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#f6d48e';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-18,-228);ctx.lineTo(-14,-241);ctx.lineTo(-7,-234);ctx.lineTo(0,-251);ctx.lineTo(7,-234);ctx.lineTo(14,-241);ctx.lineTo(18,-228);ctx.stroke();
 ctx.fillStyle='#8df5fa';ctx.beginPath();ctx.arc(0,-237,4,0,Math.PI*2);ctx.fill();
 // Raised arms hold an enchanted crystal above the goddess
 ctx.strokeStyle='#d6d8cf';ctx.lineWidth=11;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-19,-174);ctx.quadraticCurveTo(-45,-192,-35,-219);ctx.lineTo(-21,-246);ctx.moveTo(19,-174);ctx.quadraticCurveTo(45,-192,35,-219);ctx.lineTo(21,-246);ctx.stroke();
 ctx.strokeStyle='#e5c78d';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-20,-246);ctx.lineTo(-11,-251);ctx.moveTo(20,-246);ctx.lineTo(11,-251);ctx.stroke();
 ctx.save();ctx.translate(0,-264);ctx.rotate(Math.sin(phase)*.08);ctx.shadowColor='#79f7ff';ctx.shadowBlur=22+pulse*13;ctx.fillStyle='#a5f8ff';ctx.strokeStyle='#fff0bb';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-25);ctx.lineTo(19,-7);ctx.lineTo(12,14);ctx.lineTo(0,25);ctx.lineTo(-12,14);ctx.lineTo(-19,-7);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle='#ffffffaa';ctx.beginPath();ctx.moveTo(0,-25);ctx.lineTo(0,25);ctx.moveTo(-19,-7);ctx.lineTo(19,-7);ctx.stroke();ctx.restore();
 // Sacred orbit and floating motes
 ctx.save();ctx.translate(0,-265);ctx.rotate(t*.2);ctx.strokeStyle='rgba(249,218,145,.75)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,47,13,-.3,0,Math.PI*2);ctx.stroke();ctx.restore();
 for(let i=0;i<12;i++){const a=t*.35+i*2.399;ctx.fillStyle='rgba(151,238,255,'+(.28+.42*(.5+.5*Math.sin(t*2+i)))+')';ctx.beginPath();ctx.arc(Math.cos(a)*(44+i%3*16),-125-Math.abs(Math.sin(a+i))*130,1.5+i%3*.6,0,Math.PI*2);ctx.fill()}
 ctx.font='bold 17px Georgia';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#101720';ctx.strokeText('Статуя Развития',0,-315);ctx.fillStyle='#f4db9d';ctx.fillText('Статуя Развития',0,-315);ctx.restore();
}

function render(){
const w=canvas.width,h=canvas.height,scale=!crypt&&inTown()?Math.max(w/960,h/680):Math.min(w/960,h/680);
ctx.fillStyle=crypt?'#151220':'#243b31';ctx.fillRect(0,0,w,h);
ctx.save();ctx.translate((w-960*scale)/2,(h-680*scale)/2);ctx.scale(scale,scale);
const cam=camera();
ctx.translate(-cam.x,-cam.y);
ctx.fillStyle=crypt?'#2c2535':'#344a3b';ctx.fillRect(crypt?0:cam.x,crypt?0:cam.y,960,680);
const t=performance.now()/1000;
if(!crypt){
for(let tx=Math.floor(cam.x/960)-1;tx<=Math.floor((cam.x+960)/960)+1;tx++)for(let ty=Math.floor(cam.y/680)-1;ty<=Math.floor((cam.y+680)/680)+1;ty++)for(let i=0;i<55;i++){const x=tx*960+42+(i*193%878),y=ty*680+36+(i*127%600);ctx.fillStyle=i%3?'#405942':'#486048';ctx.beginPath();ctx.ellipse(x,y,7+(i%4)*3,3+(i%3)*2,(i%7)*.3,0,Math.PI*2);ctx.fill();}
// Keep save coordinates and city layering unchanged; replace the forest art beneath them.
if(!inTown())drawForestTerrain(ctx,{x:cam.x,y:cam.y,w:960,h:680},SANCTUARY_GATE);
// The starting city uses the exact online Ashgard background; retain the
// existing procedural plaza only as a fallback while the image loads.
if(ashgardBackground.complete&&ashgardBackground.naturalWidth){ctx.drawImage(ashgardBackground,0,0,1672,941,0,0,960,680);}else{
ctx.fillStyle='#514b3b';ctx.beginPath();ctx.ellipse(480,340,158,118,0,0,Math.PI*2);ctx.fill();
ctx.strokeStyle='#827455';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(480,340,158,118,0,0,Math.PI*2);ctx.stroke();
for(let i=0;i<12;i++){const a=i*Math.PI/6,x=480+140*Math.cos(a),y=340+101*Math.sin(a);ctx.fillStyle='#b79b68';ctx.fillRect(x-3,y-3,6,6);}
}
for(let tx=Math.floor(cam.x/960)-1;tx<=Math.floor((cam.x+960)/960)+1;tx++)for(let ty=Math.floor(cam.y/680)-1;ty<=Math.floor((cam.y+680)/680)+1;ty++)for(let i=0;i<24;i++){const x=tx*960+42+(i*137%874),y=ty*680+45+(i*239%580);if((x>=0&&x<=960&&y>=0&&y<=680)||insideForestTerrain(x,y))continue;ctx.fillStyle='#222f27';ctx.beginPath();ctx.ellipse(x,y+14,26,10,0,0,7);ctx.fill();ctx.fillStyle='#4b5b3d';ctx.beginPath();ctx.arc(x,y-5,20+i%8,0,7);ctx.fill();ctx.fillStyle='#617047';ctx.beginPath();ctx.arc(x-7,y-13,11+i%4,0,7);ctx.fill();}
}else{
 ctx.strokeStyle='#4e3b59';ctx.lineWidth=2;
 for(let x=45;x<940;x+=55){ctx.beginPath();ctx.moveTo(x,35);ctx.lineTo(x,645);ctx.stroke();}
 for(let y=45;y<650;y+=55){ctx.beginPath();ctx.moveTo(35,y);ctx.lineTo(925,y);ctx.stroke();}
 ctx.strokeStyle='#ba775b';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(480,190,113,67,0,0,7);ctx.stroke();
 for(const x of [100,860])for(const y of [120,325,540]){
  ctx.fillStyle='#171420';ctx.fillRect(x-20,y-52,40,65);
  ctx.fillStyle='#7d5e69';ctx.fillRect(x-23,y-52,46,7);
  ctx.fillStyle='#e39759';ctx.beginPath();ctx.arc(x,y-62,5+Math.sin(t*6+y)*2,0,7);ctx.fill();
 }
}
if(crypt){ctx.strokeStyle='#aa8756';ctx.lineWidth=3;ctx.strokeRect(25,25,910,630);}
else if(Math.abs(SANCTUARY_GATE.x-(cam.x+480))<760&&Math.abs(SANCTUARY_GATE.y-(cam.y+340))<590){
 drawSanctuarySeals(ctx,sealsAwake(state),performance.now());
 ctx.save();ctx.translate(SANCTUARY_GATE.x,SANCTUARY_GATE.y);
 ctx.fillStyle='#26343b';ctx.strokeStyle='#82c9be';ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(-32,6);ctx.lineTo(-32,-46);ctx.quadraticCurveTo(0,-90,32,-46);ctx.lineTo(32,6);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.font='bold 14px Georgia';ctx.textAlign='center';ctx.fillStyle='#e8ddc5';ctx.fillText('Древние врата',0,-82);ctx.restore();
}
if(!crypt&&state.riftRun&&Math.abs(state.riftRun.x-(cam.x+480))<760&&Math.abs(state.riftRun.y-(cam.y+340))<590)drawRiftGround(ctx,state.riftRun,Date.now());
const nearbyLabelMobs=mobs.filter(m=>m.hp>0&&Math.abs(m.x-state.x)<520&&Math.abs(m.y-state.y)<390&&Math.hypot(m.x-state.x,m.y-state.y)<155).sort((a,b)=>Math.hypot(a.x-state.x,a.y-state.y)-Math.hypot(b.x-state.x,b.y-state.y)).slice(0,2);
for(const m of mobs){if(m.hp<=0||(!crypt&&m.x>=0&&m.x<=960&&m.y>=0&&m.y<=680)||Math.abs(m.x-(cam.x+480))>560||Math.abs(m.y-(cam.y+340))>410)continue;const showMobLabel=m===selectedMob||nearbyLabelMobs.includes(m);if(m===selectedMob){ctx.strokeStyle='#f5c56c';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(m.x,m.y+6,34,21,0,0,7);ctx.stroke();}if(m.rift){
 drawRiftEnemy(ctx,{...m,preview:true},t);
 if(showMobLabel){ctx.textAlign='center';ctx.fillStyle='#ffc28c';ctx.font='13px Georgia';ctx.fillText(m.name,m.x,m.y-83);ctx.fillStyle='#422923';ctx.fillRect(m.x-25,m.y-78,50,5);ctx.fillStyle='#cf673e';ctx.fillRect(m.x-25,m.y-78,50*m.hp/m.max,5);}
 continue;
}
if(LATE_FOREST.includes(m.type)||['bandit','spirit','golem','spider','bear','leprechaun'].includes(m.type)){
 const model={...m,kind:m.type,maxHp:m.max,preview:true,walking:true};
 if(LATE_FOREST.includes(m.type))drawHuntEnemy(ctx,model,t);else if(m.type==='bear')drawBear(ctx,model,t);else if(m.type==='leprechaun')drawLeprechaun(ctx,model,t);else if(m.type==='spider')drawSpider(ctx,model,t);else if(m.type==='golem')drawGolem(ctx,model,t);else if(m.type==='spirit')drawSpirit(ctx,model,t);else drawBandit(ctx,model,t);
 if(showMobLabel){ctx.textAlign='center';ctx.font='13px sans-serif';ctx.fillStyle='#ead3a7';
 ctx.fillText(m.name,m.x,m.y-79);
 ctx.fillStyle='#291d20';ctx.fillRect(m.x-22,m.y-74,44,5);
 ctx.fillStyle='#b94c4b';ctx.fillRect(m.x-22,m.y-74,44*m.hp/m.max,5);}
 continue;
}const bob=Math.sin(t*2+m.x)*2;ctx.save();ctx.translate(m.x,m.y+bob);ctx.fillStyle='#1b2924aa';ctx.beginPath();ctx.ellipse(0,10,25,8,0,0,7);ctx.fill();
if(crypt){
 ctx.scale(m.boss?1.35:1,m.boss?1.35:1);
 ctx.fillStyle=m.boss?'#521e30':'#3b3547';
 ctx.beginPath();ctx.moveTo(0,-41);ctx.lineTo(-29,16);ctx.lineTo(25,17);ctx.closePath();ctx.fill();
 ctx.fillStyle=m.boss?'#af9177':'#756e87';ctx.fillRect(-16,-31,32,36);
 ctx.fillStyle='#211a27';ctx.fillRect(-12,-47,24,17);
 ctx.fillStyle='#ffaa69';ctx.fillRect(-8,-40,5,3);ctx.fillRect(3,-40,5,3);
 ctx.strokeStyle=m.boss?'#f3ac72':'#b0a1ab';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(16,7);ctx.lineTo(33,-34);ctx.stroke();
}
else if(m.type==='wolf'){ctx.fillStyle='#776d61';ctx.beginPath();ctx.ellipse(0,-1,21,12,0,0,7);ctx.fill();ctx.beginPath();ctx.moveTo(12,-8);ctx.lineTo(23,-21);ctx.lineTo(25,-7);ctx.fill();ctx.beginPath();ctx.moveTo(2,-10);ctx.lineTo(9,-23);ctx.lineTo(14,-8);ctx.fill();ctx.fillStyle='#a99b85';ctx.beginPath();ctx.ellipse(19,0,11,7,0,0,7);ctx.fill();ctx.fillStyle='#e3a658';ctx.fillRect(23,-4,3,3);ctx.strokeStyle='#776d61';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-15,0);ctx.lineTo(-27,-11);ctx.stroke();ctx.strokeStyle='#554b43';ctx.lineWidth=4;for(const x of [-12,11]){ctx.beginPath();ctx.moveTo(x,6);ctx.lineTo(x-2,17);ctx.stroke();}}

else if(m.type==='boar'){ctx.fillStyle='#6e4b38';ctx.beginPath();ctx.ellipse(0,-5,24,15,0,0,7);ctx.fill();ctx.beginPath();ctx.ellipse(18,-4,12,10,0,0,7);ctx.fill();ctx.fillStyle='#b98b70';ctx.beginPath();ctx.ellipse(28,0,7,5,0,0,7);ctx.fill();ctx.fillStyle='#fff0c5';ctx.beginPath();ctx.moveTo(17,1);ctx.lineTo(24,8);ctx.lineTo(22,-3);ctx.fill();ctx.fillStyle='#2c1a15';ctx.fillRect(21,-9,3,3);}
else if(m.type==='woodling'){ctx.fillStyle='#624d34';ctx.fillRect(-10,-14,20,28);ctx.fillStyle='#497c46';for(const [x,y,r] of [[-10,-17,13],[9,-19,15],[0,-29,15]]){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}ctx.fillStyle='#e9c66e';ctx.fillRect(-6,-10,4,4);ctx.fillRect(5,-10,4,4);}
else if(m.type==='scrapper'){ctx.fillStyle='#737d86';ctx.fillRect(-15,-16,30,30);ctx.fillStyle='#a4aab0';ctx.fillRect(-12,-23,24,12);ctx.fillStyle='#d9ad60';ctx.fillRect(-8,-12,5,4);ctx.fillRect(4,-12,5,4);ctx.strokeStyle='#a4aab0';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(-23,10);ctx.moveTo(14,0);ctx.lineTo(23,10);ctx.stroke();}
else{ctx.fillStyle='#a18b65';ctx.beginPath();ctx.ellipse(0,-3,19,18,0,0,7);ctx.fill();ctx.strokeStyle='#e2c8a1';ctx.lineWidth=2;for(let j=0;j<7;j++){ctx.beginPath();ctx.moveTo(0,-4);ctx.lineTo(Math.cos(j*6.28/7)*18,Math.sin(j*6.28/7)*17-3);ctx.stroke();}ctx.fillStyle='#2a2825';ctx.beginPath();ctx.arc(0,-4,5,0,7);ctx.fill();}
ctx.restore();if(showMobLabel){ctx.fillStyle='#ead3a7';ctx.font='13px sans-serif';ctx.textAlign='center';ctx.fillText(m.name||({wolf:'Волк',leprechaun:'Лепрекон',boar:'Кабан',woodling:'Лесовик',scrapper:'Сборщик',weaver:'Ткач'})[m.type],m.x,m.y-31);ctx.fillStyle='#291d20';ctx.fillRect(m.x-22,m.y-27,44,5);ctx.fillStyle='#b94c4b';ctx.fillRect(m.x-22,m.y-27,44*m.hp/m.max,5);}}
if(!crypt){drawDevelopmentStatueSolo(performance.now()/1000);}
if(!crypt){for(const v of onlineCityNpcs){if(v.role==='craft'){drawCrafterSolo(performance.now()/1000,v);continue;}if(v.role==='warehouse'){drawWarehouseSolo(performance.now()/1000,v);continue;}if(v.role==='eliana'){drawElianaSolo(performance.now()/1000,v);continue;}ctx.save();ctx.translate(v.x,v.y);ctx.fillStyle=v.role==='eliana'?'#805d7e':v.role==='craft'?'#806347':'#64727c';ctx.fillRect(-13,-35,26,36);ctx.fillStyle='#e2b78d';ctx.beginPath();ctx.arc(0,-43,11,0,Math.PI*2);ctx.fill();ctx.restore();ctx.textAlign='center';ctx.font='bold 12px sans-serif';ctx.fillStyle='#ffe2a4';ctx.fillText(v.role==='eliana'?'Элиана':v.role==='craft'?'Крафтер':'Склад',v.x,v.y-65);}
 drawGrocerSolo(performance.now()/1000,merchant);
 for(const v of villagers){if(onlineStory&&v.role!=='mentor')continue;if(onlineStory&&v.role==='mentor'){drawMentorSolo(performance.now()/1000,v);continue;}ctx.save();ctx.translate(v.x,v.y);ctx.fillStyle=v.role==='guard'?'#657583':v.role==='alchemy'?'#6e557b':'#8a6c42';ctx.fillRect(-13,-34,26,35);ctx.fillStyle='#e2b78d';ctx.beginPath();ctx.arc(0,-42,10,0,7);ctx.fill();ctx.restore();ctx.textAlign='center';ctx.fillStyle='#ffe2a4';ctx.font='bold 12px sans-serif';ctx.fillText(onlineStory&&v.role==='mentor'?'Арден':v.name,v.x,v.y-62);}if(!onlineStory){ctx.save();ctx.translate(npc.x,npc.y);ctx.fillStyle='#33283e';ctx.beginPath();ctx.ellipse(0,-12,15,24,0,0,7);ctx.fill();ctx.fillStyle='#e5b68e';ctx.beginPath();ctx.arc(0,-38,11,0,7);ctx.fill();ctx.fillStyle='#a96c43';ctx.beginPath();ctx.arc(0,-42,12,Math.PI,6.28);ctx.fill();ctx.restore();ctx.textAlign='center';ctx.fillStyle='#ffe2a4';ctx.font='bold 14px sans-serif';ctx.fillText(npc.name+' · NPC',npc.x,npc.y-60);ctx.textAlign='start';}}
for(let i=projectiles.length-1;i>=0;i--){const p=projectiles[i],age=performance.now()-p.at,duration=p.kind==='warrior'?180:420;if(age>duration){projectiles.splice(i,1);continue;}const progress=age/duration,x=p.x+(p.tx-p.x)*progress,y=p.y+(p.ty-p.y)*progress;ctx.save();ctx.globalAlpha=1-progress*.35;ctx.strokeStyle=({mage:'#ff9c45',necromancer:'#9b69e0',archer:'#e9d3a1',warrior:'#e6e4c5'})[p.kind];ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=p.kind==='warrior'?5:3;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=15;ctx.beginPath();ctx.moveTo(x-(p.tx-p.x)*.045,y-(p.ty-p.y)*.045);ctx.lineTo(x,y);ctx.stroke();ctx.beginPath();ctx.arc(x,y,p.skill>=0?7:4,0,7);ctx.fill();ctx.restore();}
for(let i=effects.length-1;i>=0;i--){const e=effects[i],age=performance.now()-e.at;if(age>700){effects.splice(i,1);continue;}ctx.globalAlpha=1-age/700;ctx.fillStyle='#ffcb78';ctx.font='bold 20px system-ui';ctx.textAlign='center';ctx.fillText('−'+e.damage,e.x,e.y-34-age*.05);ctx.strokeStyle='#f8ad52';ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,10+age*.07,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}ctx.textAlign='start';
if(damageFlash>performance.now()){ctx.strokeStyle='#df5252';ctx.lineWidth=7;ctx.strokeRect(28,28,904,624);}
if(profile.heroClass==='necromancer'){
 const allies=[...(state.necroSummons||[]).filter(s=>s.hp>0),...(state.necroGhosts||[]).filter(s=>s.hp>0),...(state.necroGolem?.hp>0?[state.necroGolem]:[])];
 allies.forEach((ally,index)=>{
  const angle=index*Math.PI*2/Math.max(1,allies.length)+performance.now()/6500;
  const radius=ally.kind==='golem'?70:48+index%2*16;
  const x=state.x+Math.cos(angle)*radius,y=state.y+Math.sin(angle)*radius;
  ctx.save();ctx.translate(x,y);
  ctx.shadowColor=ally.kind==='ghost'?'#a5c9f5':'#b9a78b';ctx.shadowBlur=8;
  ctx.fillStyle=ally.kind==='ghost'?'rgba(162,198,245,.65)':ally.kind==='golem'?'#8c8174':'#d8d2bd';
  const scale=ally.kind==='golem'?1.5:ally.kind==='ghost'?.9:.7;
  ctx.scale(scale,scale);
  ctx.beginPath();ctx.ellipse(0,-24,10,13,0,0,Math.PI*2);ctx.fill();
  ctx.fillRect(-7,-12,14,24);
  ctx.strokeStyle=ally.kind==='ghost'?'#a9dfff':'#d8d2bd';ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(-6,-5);ctx.lineTo(-15,9);ctx.moveTo(6,-5);ctx.lineTo(15,9);ctx.moveTo(-4,12);ctx.lineTo(-9,27);ctx.moveTo(4,12);ctx.lineTo(9,27);ctx.stroke();
  if(ally.kind==='archer'){ctx.strokeStyle='#b78a58';ctx.lineWidth=2;ctx.beginPath();ctx.arc(16,-4,10,-Math.PI/2,Math.PI/2);ctx.stroke();}
  ctx.restore();
 });
}
ctx.save();ctx.translate(state.x,state.y);ctx.scale(.72,.72);
const seconds=performance.now()/1000,casting=performance.now()-attackAnimation<650,phase=Math.min(1,(performance.now()-attackAnimation)/650);
try{
 switch(profile.heroClass){
 case 'mage':drawLegacyMage(ctx,seconds,casting,facing,null,null,null,{moving,stride:seconds*9});break;
 case 'warrior':drawLegacyWarrior(ctx,seconds,casting,facing,moving,1,phase);break;
 case 'archer':drawLegacyArcher(ctx,seconds,casting,facing,moving,0,phase);break;
 case 'necromancer':drawNecromancerModel(ctx,{time:seconds,cast:casting?phase:0,castProgress:phase,skill:-1,cityPose:{moving,stride:seconds*9}});break;
 }
}catch(err){ctx.fillStyle='#e2c28b';ctx.fillRect(-12,-35,24,45);if(!window.soloRigError){window.soloRigError=err;console.error('Solo rig:',err);}}
ctx.restore();ctx.restore();
const title=selectedTitle(state);
document.getElementById('identity').textContent=(title?'«'+title+'» ':'')+profile.nickname+' · '+profile.heroClass;
const quest=quests[state.quest];const tracker=document.getElementById('questTracker');if(crypt)tracker.textContent=crypt.complete?'Склеп Пепла · зачищено':crypt.wave===0?'Склеп Пепла · Часовые '+crypt.defeated.size+'/2':'Склеп Пепла · Страж пепельного алтаря';else if(quest){const progress=quest.item?(state.inventory[quest.item]||0):state.questKills;tracker.textContent='📜 '+quest.title+' · '+(onlineStory
 ?(needsArden()?'Посмотреть умения у Ардена':quest.objective)+(quest.mob?' '+Math.min(progress,quest.goal)+'/'+quest.goal:'')
 :Math.min(progress,quest.goal)+'/'+quest.goal+' · '+quest.npc);}else tracker.textContent=onlineStory?'📜 Глава III завершена · '+(state.sanctuaryStory?'Расколотая корона':state.sanctuaryGuardian?'Тайна Седьмого Имени':sealsAwake(state)===3?'Утонувший хранитель':'Печати святилища '+sealsAwake(state)+'/3'):'📜 Начальная цепочка завершена';
const hpMax=Math.max(1,maxHealth(state));
document.getElementById('hpFill').style.width=Math.max(0,Math.min(100,state.hp/hpMax*100))+'%';
document.getElementById('hpText').textContent='HP '+state.hp+' / '+hpMax;
const hasMp=Number.isFinite(state.mp)&&Number.isFinite(state.maxMp)&&state.maxMp>0;
document.getElementById('mpFill').style.width=hasMp?Math.max(0,Math.min(100,state.mp/state.maxMp*100))+'%':'0%';
document.getElementById('mpText').textContent=hasMp?'MP '+state.mp+' / '+state.maxMp:'MP · не используется';
const xpRequired=Math.max(1,state.level*100);
document.getElementById('xpFill').style.width=Math.max(0,Math.min(100,state.xp/xpRequired*100))+'%';
document.getElementById('xpText').textContent='XP '+state.xp+' / '+xpRequired;
document.getElementById('goldValue').textContent=state.gold;
document.getElementById('powerValue').textContent=equipmentPower(state);
document.getElementById('stats').textContent='Ур. '+state.level+' · Побед '+state.kills;
}
function takeMobDamage(amount,now,magic=false,attacker=null){
 if(!crypt&&inTown())return false;
 if(profile.heroClass==='archer'&&!magic&&(archerDodgesBasicAttack(state)||hurricaneVeilActive(state)&&Math.random()<.10))return false;
 const incoming=receiveDamage(amount*necroExhaustionMultiplier(attacker,Date.now()),equipmentStats(state,profile.heroClass,magic).defense);
 const actual=profile.heroClass==='mage'?applyMageProtection(state,incoming,maxHealth(state),Date.now()):profile.heroClass==='archer'?absorbHurricaneVeil(state,incoming):incoming;
 state.hp=Math.max(0,state.hp-(profile.heroClass==='necromancer'?interceptNecroDamage(state,actual):actual));
 damageFlash=now+220;
 if(state.hp>0)return false;
 state.hp=maxHealth(state);rootedUntil=stunnedUntil=0;
 if(crypt)leaveCrypt('Герой пал. Награда за склеп не получена.');
 else{state.x=480;state.y=499;target=selectedMob=null;save();document.getElementById('status').textContent='Герой пал и возродился на поляне';}
 return true;
}
const miniMapButton=document.getElementById('miniMapButton');
const updateMinimap=createMinimap(miniMapButton);
const updateZoneBanner=createZoneBanner(document.getElementById('soloZoneBanner'));
const miniMapNpcs=[merchant,...onlineCityNpcs,villagers.find(v=>v.role==='mentor')];
miniMapButton.onclick=()=>document.getElementById('mapButton').click();
function paintMinimap(now){
 updateZoneBanner(crypt?null:minimapZone(state,inTown(),SANCTUARY_GATE));
 updateMinimap(now,{hero:state,city:inTown(),background:ashgardBackground,gate:SANCTUARY_GATE,
  npcs:miniMapNpcs,mobs,rift:state.riftRun,dungeon:crypt});
}
let lastManaRegen=Date.now(),manaRegenCarry=0;
function frame(now){
const dt=Math.min((now-last)/1000,.05);last=now;
if((profile.heroClass==='mage'||profile.heroClass==='archer'||profile.heroClass==='necromancer')&&Number.isFinite(state.mp)&&Number.isFinite(state.maxMp)){
 const wall=Date.now(),elapsed=Math.min(30,Math.max(0,(wall-lastManaRegen)/1000));
 if(elapsed>=1){
  const regen=profile.heroClass==='archer'?archerManaRegenMultiplier(state,wall):profile.heroClass==='necromancer'?necroManaRegenMultiplier(state):blueMageBuffActive(state,BLUE_MAGE_BUFFS['Поток маны'],wall)?1.25:1;
  const restored=elapsed*regen+manaRegenCarry;
  const whole=Math.floor(restored);
  manaRegenCarry=restored-whole;
  state.mp=Math.min(state.maxMp,state.mp+whole);
  if(state.mp===state.maxMp)manaRegenCarry=0;
  lastManaRegen=wall;
 }
}
if(profile.heroClass==='necromancer'&&!inTown()){
 state.necroMaxHp=maxHealth(state);
 const summonHits=tickNecroSummons(state,mobs,Date.now());
 for(const victim of summonHits.killed)victim.respawn=now+(victim.respawnMs??5000);
 if(summonHits.hits.length)save();
 for(const {mob,damage} of summonHits.hits){effects.push({x:mob.x,y:mob.y,at:now,damage});mob.aggroUntil=now+6500;}
 if(summonHits.killed.length){
  if(crypt)creditCryptDefeats(state,crypt,summonHits.killed,Date.now());
  else awardDefeats(summonHits.killed);
 }
}
const bleed=tickBleeding(mobs,Date.now());
for(const victim of bleed.killed)victim.respawn=now+(victim.respawnMs??5000);
for(const {mob,damage} of bleed.hits){effects.push({x:mob.x,y:mob.y,at:now,damage});}
if(bleed.killed.length){
 if(crypt){creditCryptDefeats(state,crypt,bleed.killed,Date.now());}
 else awardDefeats(bleed.killed);
}
updateRift(now);
if(trainingPanel.open||dungeonPanel.open||newcomerPanel.open||achPanel.open||sanctuaryPanel.open||recoveryMenu.open||collectionPanel.open){keys.clear();render();paintMinimap(now);updateQuickScroll();updateRecoveryBadge();renderSkills(now);requestAnimationFrame(frame);return;}
let dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
let dy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
if(target&&!dx&&!dy){dx=target.x-state.x;dy=target.y-state.y;if(Math.hypot(dx,dy)<8){const reached=target;target=null;dx=dy=0;reached.onReach?.();}}
if(auto&&!inTown()&&!dx&&!dy){const preferred=selectedMob&&selectedMob.hp>0&&Math.hypot(selectedMob.x-state.x,selectedMob.y-state.y)<=farmRadius?selectedMob:null;const mob=preferred||nearestMob(mobs,state.x,state.y,farmRadius);if(mob){selectedMob=mob;dx=mob.x-state.x;dy=mob.y-state.y;if(Math.hypot(dx,dy)<BASIC[profile.heroClass].range*.75)dx=dy=0;const skill=SKILLS[profile.heroClass].findIndex((s,i)=>skillAvailable(i)&&now>=(cooldowns[s.id]||0)&&Math.hypot(mob.x-state.x,mob.y-state.y)<=s.range);if(skill>=0)attack(now,skill);else attack(now);}}
if(now<Math.max(rootedUntil,stunnedUntil))dx=dy=0;
const len=Math.hypot(dx,dy);moving=len>0;if(len){const speed=150*(profile.heroClass==='mage'&&etherStepActive(state)?ETHER_STEP.speedMultiplier:profile.heroClass==='archer'&&windStepActive(state)?WIND_STEP.speedMultiplier:1);if(Math.abs(dx)>1)facing=dx>0?1:-1;state.x=crypt?clamp(state.x+dx/len*speed*dt,35,925):worldX(state.x+dx/len*speed*dt);state.y=crypt?clamp(state.y+dy/len*speed*dt,35,645):worldY(state.y+dy/len*speed*dt);}
const safeZone=inTown();
for(const mob of mobs){
 if(mob.hp>0&&mob.bleedingUntil>Date.now()&&mob.bleedingNext<=Date.now()){
  const ticks=Math.min(3,Math.floor((Date.now()-mob.bleedingNext)/1000)+1);
  mob.hp=Math.max(0,mob.hp-(mob.bleedingDamage||1)*ticks);
  mob.bleedingNext+=ticks*1000;
  if(mob.hp===0)mob.respawn=now+(mob.respawnMs??5000);
 }
 if(mob.hp>0&&mob.burningUntil>Date.now()&&mob.burningNext<=Date.now()){
  const ticks=Math.min(3,Math.floor((Date.now()-mob.burningNext)/1000)+1);
  mob.hp=Math.max(0,mob.hp-(mob.burningDamage||1)*ticks);
  mob.burningNext+=ticks*1000;
  if(mob.hp===0)mob.respawn=now+(mob.respawnMs??5000);
 }
 if(mob.hp<=0){if(!crypt&&!mob.rift&&now>=mob.respawn){mob.hp=mob.max;mob.x=mob.homeX;mob.y=mob.homeY;mob.aggroUntil=0;mob.rootCast=null;mob.nextRoot=0;mob.slam=null;mob.nextSlam=0;mob.hitAt=0;mob.shot=null;mob.biteAt=0;mob.biteHit=false;}continue;}
 const distance=Math.hypot(mob.x-state.x,mob.y-state.y);
 const late=LATE_FOREST.includes(mob.type),ranged=mob.type==='leprechaun'||(late&&forestDefinition(mob.type).ranged),lateMelee=late&&!ranged;
 const disabled=mob.stunnedUntil>Date.now();
 const silenced=mob.silencedUntil>Date.now();
 if(disabled)continue;
 const chase=!(mob.rootedUntil>Date.now())&&(!!crypt||!safeZone&&(ranged||lateMelee||mob.type==='ashboss'||['wolf','bandit','spirit','golem','spider','bear'].includes(mob.type))&&(distance<115||mob.aggroUntil>now)&&distance<(ranged?250:220));
 if(lateMelee){
  const hit=stepLateMelee(mob,state,now,chase);
  if(hit&&takeMobDamage(hit,now,false,mob))break;
 }
 if(ranged&&!silenced){
  const shot=stepLeprechaunShot(mob,state,now,chase);
  if(shot&&takeMobDamage(shot,now,true,mob))break;
 }
 if(mob.type==='spirit'&&!mob.rift&&!silenced){
  const spell=stepSpiritRoots(mob,state,now,chase);
  if(spell?.casting)continue;
  if(spell?.damage){
   rootedUntil=spell.rootUntil;
   if(takeMobDamage(spell.damage,now,true,mob))break;
  }
 }
 if(!mob.rift&&!silenced&&(mob.type==='golem'||mob.type==='bear')){
  const slam=stepGolemSlam(mob,state,now,chase);
  if(slam?.casting)continue;
  if(slam?.damage){
   if(profile.heroClass!=='necromancer'||!necroStunResists(state))stunnedUntil=Math.max(stunnedUntil,slam.stunUntil);
   if(takeMobDamage(slam.damage,now,false,mob))break;
  }
 }
 let vx=0,vy=0;
 if(chase&&distance>(ranged?210:lateMelee?LATE_MELEE.stop:37)&&!((late||ranged)&&mob.biteAt&&now-mob.biteAt<850)){
  const speed=late?LATE_MELEE.chaseSpeed:48;
  vx=(state.x-mob.x)/distance*speed;vy=(state.y-mob.y)/distance*speed;
 }
 else if(!chase){const elapsed=now/1000;const driftX=mob.homeX+Math.sin(elapsed*.47+mob.seed)*26,driftY=mob.homeY+Math.cos(elapsed*.39+mob.seed)*19;vx=(driftX-mob.x)*1.2;vy=(driftY-mob.y)*1.2;}
 if(late||['bandit','spirit','golem','spider','bear','leprechaun'].includes(mob.type)){mob.moving=Math.hypot(vx,vy)>4;if(Math.abs(vx)>1)mob.dir=vx>0?1:-1;}
 mob.x=crypt?clamp(mob.x+vx*dt,38,922):worldX(mob.x+vx*dt);mob.y=crypt?clamp(mob.y+vy*dt,38,642):worldY(mob.y+vy*dt);
 if(chase&&!ranged&&!lateMelee&&Math.hypot(mob.x-state.x,mob.y-state.y)<48&&now-lastMobAttack>1700){
  lastMobAttack=now;if(['bandit','spirit','golem','spider','bear','leprechaun'].includes(mob.type))mob.biteAt=now;
  if(takeMobDamage(mob.damage??5,now))break;
 }
}
updateAutoRecovery();
if(now-lastSave>10000){save();lastSave=now;}
render();paintMinimap(now);updateQuickScroll();updateRecoveryBadge();renderSkills(now);requestAnimationFrame(frame);
}
function resize(){const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);}
addEventListener('resize',resize);resize();
addEventListener('keydown',e=>{if(trainingPanel.open||dungeonPanel.open||newcomerPanel.open||achPanel.open||sanctuaryPanel.open||recoveryMenu.open||collectionPanel.open)return;keys.add(e.key.toLowerCase());if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();if(e.key===' ')attack(performance.now());});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown',e=>{const scale=Math.min(canvas.width/960,canvas.height/680);const x=e.offsetX*canvas.width/canvas.clientWidth,y=e.offsetY*canvas.height/canvas.clientHeight;const cam=camera();const wx=crypt?clamp((x-(canvas.width-960*scale)/2)/scale,35,925):worldX((x-(canvas.width-960*scale)/2)/scale+cam.x),wy=crypt?clamp((y-(canvas.height-680*scale)/2)/scale,35,645):worldY((y-(canvas.height-680*scale)/2)/scale+cam.y);
 if(!crypt){
 const sealIndex=SANCTUARY_SEALS.findIndex(seal=>Math.hypot(seal.x-wx,seal.y-wy)<55);
 if(sealIndex>=0){journeyToSanctuary(sealIndex);return;}
 if(Math.hypot(SANCTUARY_GATE.x-wx,SANCTUARY_GATE.y-wy)<46){journeyToSanctuary();return;}
 const cityNpc=onlineCityNpcs.find(v=>Math.hypot(v.x-wx,v.y-wy)<38);
 if(cityNpc){target=null;if(cityNpc.role==='craft'){openNpc(forge);}else if(cityNpc.role==='warehouse'){document.getElementById('inventoryPanel').hidden=false;renderInventory();document.getElementById('status').textContent=cityNpc.name;}else openNpc(onlineStory?npc:cityNpc);return;}
 const villager=villagers.find(v=>(!onlineStory||v.role==='mentor')&&Math.hypot(v.x-wx,v.y-wy)<38);if(villager){openNpc(villager);target=null;return;}
 if(!onlineStory&&Math.hypot(npc.x-wx,npc.y-wy)<38){openNpc(npc);target=null;return;}
 if(Math.hypot(merchant.x-wx,merchant.y-wy)<52){(quests[state.quest]?.npc===merchant.name?openNpc(merchant):openMerchant());target=null;return;}
 }
 const tapped=mobs.find(m=>m.hp>0&&Math.hypot(m.x-wx,m.y-wy)<38);
 if(tapped){selectedMob=tapped;target=null;document.getElementById('status').textContent='Цель: '+(tapped.name||({wolf:'Волк',woodling:'Лесовик',scrapper:'Сборщик',weaver:'Ткач'})[tapped.type]||tapped.type);}
 else{target={x:wx,y:wy};selectedMob=null;}});
const dialogueScenes={
 'Элира':['Пепельная долина помнит тех, кто помогал ей в трудные времена.','Не торопись покидать город: здесь можно пополнить припасы и подготовиться к охоте.'],
 'Алхимик Мирен':['Каждый материал имеет своё назначение. Даже простая кожа пригодится мастеру.','Собирай добычу в лесу, а затем возвращайся ко мне.'],
 'Страж Рован':['За стенами города нет безопасных дорог. Следи за запасом здоровья.','У ворот я всегда узнаю новости о существах, замеченных в лесу.'],
 'Наставник Арден':['Сила героя — не только в уровне, но и в правильном применении умений.','Проверь экипировку и настрой автофарм перед долгой охотой.']
};
function portraitImage(name,previous){
 const img=document.createElement('img');
 img.src=storyPortrait(name==='Наставник Арден'?'Арден · Наставник':name,previous);
 img.alt='';img.className='solo-dialogue-portrait';
 return img;
}
function showNpcPortrait(person){
 const container=document.getElementById('npcPortrait');
 if(!onlineStory){container.textContent=person.portrait;return;}
 if(container.dataset.npc===person.name&&container.firstElementChild)return;
 container.dataset.npc=person.name;
 container.replaceChildren(portraitImage(person.name,person.portrait));
}
function showNpcRewards(quest){
 const rewards=document.getElementById('npcRewards');
 rewards.hidden=!quest;rewards.replaceChildren();
 if(!quest)return;
 const title=document.createElement('strong');title.textContent='Награды';rewards.append(title);
 function add(icon,text){
  const row=document.createElement('span');
  if(icon){const img=document.createElement('img');img.src=icon;img.alt='';row.append(img);}
  row.append(text);rewards.append(row);
 }
 if(Number.isFinite(quest.rewardGold))add(rewardArt.gold,'Золото '+quest.rewardGold);
 if(Number.isFinite(quest.rewardXp))add(rewardArt.xp,'Опыт '+quest.rewardXp);
 const items=quest.forge?FORGE_MATERIALS:quest.items;
 for(const [id,count] of Object.entries(items||{})){
  if(ITEMS[id])add(inventoryIcon(id),ITEMS[id].name+' ×'+count);
 }
}
function openNpc(person=npc,stage=0){
 const q=quests[state.quest],owner=q?.npc===person.name;
 if(person===forge&&(!owner||forgeActive())){openForge();return;}
 const button=document.getElementById('npcContinue');
 const progress=q?.item?Math.min(state.inventory[q.item]||0,q.goal):Math.min(state.questKills,q?.goal||0);
 const teaching=needsArden()&&person.role==='mentor';
 const lines=teaching?ARDEN_TUTORIAL:owner&&q.lines?q.lines:dialogueScenes[person===npc?'Элира':person.name]||['Приветствую тебя, путник.'];
 document.getElementById('npcName').textContent=person.name;
 showNpcPortrait(person);
 showNpcRewards(onlineStory&&owner&&!teaching?q:null);
 if(stage<lines.length){
  document.getElementById('npcText').textContent=lines[stage];
  button.hidden=false;button.textContent='Далее';
  button.onclick=()=>openNpc(person,stage+1);
 }else if(teaching){
  document.getElementById('npcText').textContent='Изучи первую боевую книгу своего класса.';
  button.hidden=false;button.textContent='Умения';
  button.onclick=showTraining;
 }else if(owner&&q.forge){
  document.getElementById('npcText').textContent=q.objective;
  button.hidden=false;button.textContent='К кузнице';
  button.onclick=startForge;
 }else if(onlineStory){
  const objective=needsArden()?'Посмотреть умения у Ардена':q?.objective;
  document.getElementById('npcText').textContent=objective??'Путь к Затонувшему святилищу открыт.';
  button.hidden=!owner||needsArden()||!!q?.mob;button.textContent='Завершить задание';
  button.onclick=()=>completeQuest(person);
 }else{
  document.getElementById('npcText').textContent=owner?q.title+' — '+q.text+' ('+progress+'/'+q.goal+')':(q?'Текущее поручение: '+q.title+'. Обратись к '+q.npc+'.':'Ты помог жителям Пепельной долины. Возвращайся, когда появятся новые задания.');
  button.hidden=!owner;button.textContent='Завершить задание';
  button.onclick=()=>completeQuest(person);
 }
 document.getElementById('npcPanel').hidden=false;
}

function openMerchant(){
 document.getElementById('npcName').textContent=merchant.name;
 showNpcPortrait(merchant);
 showNpcRewards(null);
 const button=document.getElementById('npcContinue');
 const index=Number(button.dataset.merchantIndex||0)%merchant.wares.length;
 const item=merchant.wares[index];
 document.getElementById('npcText').textContent='Золото: '+state.gold+'. '+item.name+' — '+item.price+' золота. Покупка добавит зелье в рюкзак.';
 button.hidden=false;button.textContent='Купить · '+item.price+' золота';
 button.onclick=()=>{
  if(state.gold<item.price){document.getElementById('npcText').textContent='Недостаточно золота: нужно '+item.price+'.';return;}
  state.gold-=item.price;addItem(state.inventory,item.id,1);save();refreshInventoryIfOpen();
  document.getElementById('npcText').textContent='Куплено: '+item.name+'. Золото: '+state.gold+'. Зелье находится в рюкзаке.';
 };
 document.getElementById('npcPanel').hidden=false;
}

document.getElementById('npcPortrait').onclick=()=>{if(document.getElementById('npcName').textContent===merchant.name&&quests[state.quest]?.npc!==merchant.name){const button=document.getElementById('npcContinue');button.dataset.merchantIndex=(Number(button.dataset.merchantIndex||0)+1)%merchant.wares.length;openMerchant();}};
document.getElementById('npcClose').onclick=()=>document.getElementById('npcPanel').hidden=true;
function completeQuest(person,showDialogue=true){
 const q=quests[state.quest];if(!q||q.npc!==person?.name||needsArden()||(q.forge&&state.forgeStep!==3))return false;
 const progress=q.item?(state.inventory[q.item]||0):state.questKills;
 if(progress<q.goal){if(showDialogue)document.getElementById('npcText').textContent='Сначала выполни поручение: '+q.title+' ('+progress+'/'+q.goal+')';return false;}
 const previous={inventory:state.inventory,quest:state.quest,questKills:state.questKills,gold:state.gold,xp:state.xp,hp:state.hp,level:state.level};
 state.inventory={...state.inventory};
 if(q.item){state.inventory[q.item]-=q.goal;if(!state.inventory[q.item])delete state.inventory[q.item];}
 try{for(const [id,count] of Object.entries(q.items||{}))addItem(state.inventory,id,count);}
 catch{Object.assign(state,previous);document.getElementById('status').textContent='Нет места для награды.';return false;}
 state.gold+=q.rewardGold;state.xp+=q.rewardXp;levelUp();state.quest++;state.questKills=0;
 if(!save()){Object.assign(state,previous);return false;}
 refreshInventoryIfOpen();
 document.getElementById('status').textContent='Награда: '+q.rewardGold+' золота · '+q.rewardXp+' опыта';
 if(showDialogue){
  if(onlineStory)document.getElementById('npcPanel').hidden=true;else openNpc(person);
 }else if(!document.getElementById('npcPanel').hidden){
  openNpc(person);
 }
 return true;
}
function questPerson(q){
 return [npc,merchant,forge,...villagers].find(p=>p.name===q?.npc);
}
function goToHunt(q){
 if(crypt||q!==quests[state.quest])return;
 const spot=forestMobs.find(m=>m.type===q.mob&&m.hp>0)||forestMobs.find(m=>m.type===q.mob);
 if(!spot)return;
 target=null;selectedMob=spot.hp>0?spot:null;
 Object.assign(state,{x:spot.homeX,y:worldY(spot.homeY+45)});
 rootedUntil=stunnedUntil=0;
 effects.length=projectiles.length=0;
 auto=true;refreshFarmUI();
 document.getElementById('npcPanel').hidden=true;
 save();
}
function showHuntTravel(q,line=0){
 if(q!==quests[state.quest])return;
 document.getElementById('npcPanel').hidden=false;
 document.getElementById('npcName').textContent=npc.name;
 showNpcPortrait(npc);
 showNpcRewards(null);
 document.getElementById('npcText').textContent=HUNT_TRAVEL_LESSON[line];
 const button=document.getElementById('npcContinue');
 button.hidden=false;button.textContent=line+1===HUNT_TRAVEL_LESSON.length?'К лагерю':'Далее';
 button.onclick=()=>{
  if(line+1<HUNT_TRAVEL_LESSON.length){showHuntTravel(q,line+1);return;}
  state.huntTravelLearned=true;goToHunt(q);
 };
}
document.getElementById('questButton').onclick=()=>{
 const q=quests[state.quest];
 if(!q&&sanctuaryUnlocked(state)){journeyToSanctuary();return;}
 if(onlineStory&&q?.mob){
  if(q.mob==='bandit'&&!state.huntTravelLearned)showHuntTravel(q);else goToHunt(q);
  return;
 }
 const person=needsArden()?villagers.find(p=>p.role==='mentor'):questPerson(q);
 openNpc(person||npc);
};
const mapPanel=document.getElementById('mapPanel'),mapDestinations=document.getElementById('mapDestinations');
document.getElementById('mapButton').onclick=()=>{
 mapDestinations.replaceChildren();mapPanel.scrollTop=0;
 addTerritoryMap(mapDestinations,{
  hero:state,background:ashgardBackground,gate:SANCTUARY_GATE,spots:mapSpots,
  questMob:quests[state.quest]?.mob,city:inTown(),rift:state.riftRun,
  itemName:id=>ITEMS[id].name,itemIcon:inventoryIcon
 });
 const travelHeading=document.createElement('h4');travelHeading.textContent='Телепорты';mapDestinations.append(travelHeading);
 for(const place of destinations){const row=document.createElement('button');row.style.cssText='display:block;width:100%;text-align:left;margin:7px 0';row.textContent=place.name+' · '+(place.price?place.price+' золота':'бесплатно');row.onclick=()=>{if(state.gold<place.price){document.getElementById('status').textContent='Недостаточно золота для телепорта';return;}state.gold-=place.price;state.x=place.x;state.y=place.y;target=null;selectedMob=null;mapPanel.hidden=true;save();document.getElementById('status').textContent='Телепорт: '+place.name;};mapDestinations.append(row);}
 const heading=document.createElement('h4');heading.textContent='Локации охоты · из онлайн-версии';heading.style.margin='16px 0 8px';mapDestinations.append(heading);
 for(const center of mapSpots){
  const {def}=center;
  const row=document.createElement('button');row.style.cssText='display:block;width:100%;text-align:left;margin:7px 0';
  row.textContent=def.territory+' · ур. '+def.level+' · '+def.name+' · идти';
  row.onclick=()=>{target=center;selectedMob=null;mapPanel.hidden=true;document.getElementById('status').textContent='Путь: '+def.territory;};
  mapDestinations.append(row);
 }
 if(state.riftRun){
  const row=document.createElement('button');row.style.cssText='display:block;width:100%;text-align:left;margin:7px 0';
  row.textContent='Пепельный разлом · идти';
  row.onclick=()=>{
   const run=state.riftRun;if(!run)return;
   target={x:run.x,y:run.y};selectedMob=null;mapPanel.hidden=true;
  };
  mapDestinations.prepend(row);
 }
 mapPanel.hidden=false;};
document.getElementById('mapClose').onclick=()=>mapPanel.hidden=true;
const collectionPanel=document.getElementById('collectionPanel');
const collectionsList=document.getElementById('collectionsList');
const collectionStatus=document.getElementById('collectionStatus');
function renderCollections(){
 collectionsList.replaceChildren();
 for(const [id,name,requirements,reward] of collectionDefs){
  const card=document.createElement('article'),title=document.createElement('h3'),description=document.createElement('p');
  title.textContent=name;
  const recorded=Array.isArray(state.collections?.[id])?state.collections[id]:[];
  description.textContent=Object.entries(reward)
   .map(([key,n])=>(key==='potionEfficiency'?'Эффективность зелий':key)+' +'+n+(key==='potionEfficiency'?'%':'')).join(' · ');
  card.append(title,description);
  if(requirements.every((_,i)=>recorded.includes(i))){
   const done=document.createElement('p');done.textContent='Коллекция завершена';card.append(done);
  }
  for(const [[slot,level],index] of requirements.map((entry,i)=>[entry,i])){
   const itemId='traveler-'+slot+(slot==='weapon'&&profile.heroClass!=='mage'?'-'+profile.heroClass:'');
   const recipe=RECIPES[itemId],row=document.createElement('div'),label=document.createElement('span'),button=document.createElement('button');
   const itemName=recipe?.name||slot,icon=equipmentIcon(itemId);
   if(icon){const img=document.createElement('img');img.src=icon;img.alt='';img.className='solo-item-icon';row.append(img);}
   label.textContent=itemName+' +'+level;row.append(label);button.type='button';
   button.textContent=recorded.includes(index)?'В коллекции':level?'Требуется усиление':'Зарегистрировать';
   button.disabled=recorded.includes(index)||level!==0||state.items?.[itemId]!==1||state.equipment?.[slot]===itemId;
   button.onclick=()=>{
    if(!window.confirm('Зарегистрировать '+itemName+' +'+level+'? Предмет будет уничтожен.'))return;
    const before={items:state.items,collections:state.collections,hp:state.hp,mp:state.mp,maxMp:state.maxMp};
    const result=registerCollectionItem(state,id,index,profile.heroClass);
    if(!result.ok)return;
    reconcileEquippedResources();
    if(!save()){Object.assign(state,before);collectionStatus.textContent='Не удалось сохранить коллекцию';return;}
    collectionStatus.textContent=result.complete?'Коллекция завершена: '+name:'Предмет зарегистрирован: '+itemName;
    refreshInventoryIfOpen();renderCollections();
   };
   row.append(button);card.append(row);
  }
  collectionsList.append(card);
 }
}
document.getElementById('collectionsOpen').onclick=()=>{
 collectionStatus.textContent='В коллекцию можно внести один неэкипированный экземпляр предмета.';
 renderCollections();if(!collectionPanel.open)collectionPanel.showModal();
};
document.getElementById('collectionsClose').onclick=()=>collectionPanel.close();
const bestiaryPanel=document.getElementById('bestiaryPanel');
document.getElementById('bestiaryButton').onclick=()=>{
 const entries=document.getElementById('bestiaryEntries');entries.replaceChildren();
 function add(text){const row=document.createElement('div');row.style.cssText='padding:9px 0;border-bottom:1px solid #6b5942';row.textContent=text;entries.append(row);}
 const title=document.createElement('h4');title.textContent='Лесной каталог онлайн-версии';entries.append(title);
 for(const def of FOREST){
  const chance=Math.round(def.chance*100);
  const place=isPortedForest(def.kind)?' · Побед: '+(state.bestiary[def.kind]||0):' · Онлайн-версия монстра ещё не перенесена';
  add(def.name+' · Ур. '+def.level+' · '+def.territory+' · '+ITEMS[def.drop].name+' ×10 ('+chance+'%)'+place);
 }
 const riftTitle=document.createElement('h4');riftTitle.textContent='Пепельный разлом';entries.append(riftTitle);
 for(const [name,type] of RIFT_WAVES)add(name+' · Побед: '+(state.bestiary[riftId({type,role:'wave'})]||0));
 for(const [name,type,role] of [['Морграт, Пожиратель Сердца','ashboss','boss'],['Пепельный прислужник','wolf','add'],['Пузатый кот-сокровищник','ashcat','cat']])
  add(name+' · Побед: '+(state.bestiary[riftId({type,role})]||0));
 const legacy=document.createElement('h4');legacy.textContent='Прочие текущие противники Solo';entries.append(legacy);
 for(const [id,entry] of Object.entries(bestiaryTypes))add(entry.name+' · Убито: '+(state.bestiary[id]||0)+' · Добыча: '+entry.drop);
 bestiaryPanel.hidden=false;
};
document.getElementById('bestiaryClose').onclick=()=>bestiaryPanel.hidden=true;
document.getElementById('attack').onclick=()=>attack(performance.now());
const trainingPanel=document.getElementById('trainingPanel');
const trainingList=document.getElementById('trainingList');
const trainingMessage=document.getElementById('trainingMessage');
let soloSkillTab='all';
const skillTabs=document.getElementById('soloSkillTabs');
skillTabs?.addEventListener('click',event=>{
 const button=event.target.closest('[data-skill-tab]');if(!button)return;
 soloSkillTab=button.dataset.skillTab;
 renderTraining();
});
function skillCategory(skill){
 if(skill.type==='Пассивное')return 'passive';
 if(skill.type==='Усиление')return 'buff';
 return 'active';
}
function applySkillBookFilter(){
 const tabs=skillTabs?.querySelectorAll('[data-skill-tab]')||[];
 for(const tab of tabs)tab.setAttribute('aria-selected',String(tab.dataset.skillTab===soloSkillTab));
 const rows=trainingList.querySelectorAll('.solo-original-skill-row');
 let visible=0,available=0;
 for(const row of rows){
  const match=soloSkillTab==='all'||row.dataset.skillCategory===soloSkillTab;
  row.dataset.skillHidden=String(!match);
  if(match){visible++;if(row.dataset.skillReady==='true')available++;}
 }
 const summary=document.getElementById('soloSkillSummary');
 if(summary)summary.textContent='Показано '+visible+' умений · доступно '+available+' · уровень '+(state.level||1);
}

function renderTraining(message=''){
 trainingList.replaceChildren();
 trainingMessage.textContent=message||'Золото: '+state.gold;
 {
  const originalSkills=profile.heroClass==='mage'?ORIGINAL_MAGE_SKILLS:ORIGINAL_OTHER_SKILLS[profile.heroClass]||[];
  const section=document.createElement('section');section.className='solo-original-skill-section';
  const heading=document.createElement('h3');heading.textContent='Оригинальные умения · '+({mage:'Маг',warrior:'Воин',archer:'Лучник',necromancer:'Некромант'}[profile.heroClass]||profile.heroClass);section.append(heading);
  const note=document.createElement('p');note.textContent='Список из онлайн-игры. Умения, помеченные как не перенесённые, пока нельзя применять в Solo.';section.append(note);
  for(const skill of originalSkills){
   const row=document.createElement('div');row.className='solo-original-skill-row';
   row.dataset.skillCategory=skillCategory(skill);
   row.dataset.skillReady=String(skill.implemented||skill.implemented===true);
   const image=document.createElement('img');const src=skillArtwork(profile.heroClass,skill.index);if(src){image.src=src;image.alt='';row.append(image);}
   const info=document.createElement('div');const name=document.createElement('strong');name.textContent=skill.name;info.append(name);
   const description=document.createElement('p');description.textContent=skill.description;info.append(description);
   const status=document.createElement('small');
   const ether=profile.heroClass==='mage'&&skill.name==='Источник эфира';
   const step=profile.heroClass==='mage'&&skill.name==='Поступь эфира';
   const rite=profile.heroClass==='mage'&&skill.name==='Жертвенный обряд';
   const barrier=profile.heroClass==='mage'&&skill.name==='Рунный барьер';
   const passive=profile.heroClass==='mage'?MAGE_PASSIVES[skill.name]:null;
   const blue=profile.heroClass==='mage'?(BLUE_MAGE_BUFFS[skill.name]||(skill.name==='Боевое лечение'?BATTLE_HEAL:null)):null;
   const heroic=profile.heroClass==='mage'?HEROIC_MAGE_SKILLS[skill.name]:null;
   const warriorPassive=profile.heroClass==='warrior'?WARRIOR_PASSIVES[skill.name]:null;
   const archerPassive=profile.heroClass==='archer'?ARCHER_PASSIVES[skill.name]:null;
   const hunterMark=profile.heroClass==='archer'&&skill.name==='Метка охотника';
   const windStep=profile.heroClass==='archer'&&skill.name==='Поступь ветра';
   const concentration=profile.heroClass==='archer'&&skill.name==='Концентрация';
   const secondWind=profile.heroClass==='archer'&&skill.name==='Второе дыхание';
   const survivalInstinct=profile.heroClass==='archer'&&skill.name==='Инстинкт выживания';
   const archerAttack=profile.heroClass==='archer'?ARCHER_ORIGINAL_ATTACKS[skill.name]:null;
   const archerAdvanced=profile.heroClass==='archer'?ARCHER_ADVANCED_PASSIVES[skill.name]:null;
   const archerBuff=profile.heroClass==='archer'?ARCHER_ADVANCED_BUFFS[skill.name]:null;
   const lifeBreath=profile.heroClass==='archer'&&skill.name==='Дыхание жизни';
   const archerControl=profile.heroClass==='archer'?ARCHER_CONTROL_ATTACKS[skill.name]:null;
   const archerFinal=profile.heroClass==='archer'?ARCHER_FINAL_SKILLS[skill.name]:null;
   const necroFortress=profile.heroClass==='necromancer'&&skill.name==='Крепость духа';
   const necroSkill=profile.heroClass==='necromancer'?NECRO_SKILLS[skill.name]:null;
   const necroAdvanced=profile.heroClass==='necromancer'?NECRO_ADVANCED[skill.name]:null;
   const necroHeroic=profile.heroClass==='necromancer'?NECRO_HEROIC[skill.name]:null;
   const warriorActive=profile.heroClass==='warrior'?WARRIOR_ACTIVES[skill.name]:null;
   const seal=profile.heroClass==='mage'&&skill.name==='Печать пламени';
   status.textContent=skill.type+' · ур. '+skill.level+' · '+(skill.implemented||seal||ether||step||rite||barrier||passive||blue||heroic||warriorPassive||warriorActive||archerPassive||hunterMark||windStep||concentration||secondWind||survivalInstinct||archerAttack||archerAdvanced||archerBuff||lifeBreath||archerControl||archerFinal||necroSkill||necroAdvanced||necroHeroic||necroFortress?'Доступно в Solo':'Механика ещё не перенесена');info.append(status);
   if(ether){
    const action=document.createElement('button');action.type='button';action.dataset.mageSkill='ether-source';
    action.textContent=state.etherSourceLearned?'Изучено · MP '+state.maxMp:'Изучить за '+ETHER_SOURCE.price+' золота';
    action.disabled=!!state.etherSourceLearned||state.gold<ETHER_SOURCE.price;
    action.onclick=()=>{
     const previous={gold:state.gold,etherSourceLearned:state.etherSourceLearned,mp:state.mp,maxMp:state.maxMp};
     const result=buyEtherSource(state);if(!result.ok)return;
     if(!save()){Object.assign(state,previous);renderTraining('Не удалось сохранить умение.');return;}
     renderTraining('Источник эфира изучен · максимум MP '+result.maxMp);
    };
    info.append(action);
   }
   if(warriorActive){
    const action=document.createElement('button');action.type='button';action.dataset.warriorSkill=warriorActive.id;
    const learned=!!state[warriorActive.flag+'Learned'],now=Date.now(),remaining=Math.max(0,(state[warriorActive.flag+'CooldownUntil']||0)-now);
    action.textContent=!learned?'Изучить за '+warriorActive.price+' золота':remaining?'КД '+Math.ceil(remaining/1000)+' с':'Применить';
    action.disabled=!learned?state.gold<warriorActive.price:remaining>0;
    action.onclick=()=>{
     const snapshot={...state};
     const result=learned?castWarriorActive(state,warriorActive,mobs,15+equipmentStats(state,'warrior').attack,Date.now()):buyWarriorActive(state,skill.name);
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(result.hits){
      for(const hit of result.hits){hit.mob.hitAt=performance.now();effects.push({x:hit.mob.x,y:hit.mob.y,at:performance.now(),damage:hit.damage});}
      if(warriorActive.id==='warrior-charge'){const victim=result.target;const d=Math.hypot(victim.x-state.x,victim.y-state.y);if(d>0){state.x=worldX(victim.x-(victim.x-state.x)/d*65);state.y=worldY(victim.y-(victim.y-state.y)/d*65);}}
      if(crypt)creditCryptDefeats(state,crypt,result.killed,Date.now());
      else for(const mob of result.killed){state.kills=(state.kills||0)+1;state.gold+=mob.gold||1;}
     }
     if(!save()){Object.assign(state,snapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining(learned?'Умение применено.':skill.name+' изучено.');
    };
    info.append(action);
   }
   if(necroHeroic){
    const action=document.createElement('button');action.type='button';action.dataset.necroSkill=necroHeroic.flag;
    const learned=!!state[necroHeroic.flag+'Learned'],remaining=Math.max(0,(state[necroHeroic.flag+'CooldownUntil']||0)-Date.now());
    action.textContent=!learned?(state.level||1)<necroHeroic.level?'Требуется уровень '+necroHeroic.level:'Изучить за '+necroHeroic.price+' золота':necroHeroic.passive?'Изучено':remaining?'КД '+Math.ceil(remaining/1000)+' с':'Применить';
    action.disabled=!learned?(state.level||1)<necroHeroic.level||state.gold<necroHeroic.price:necroHeroic.passive||remaining>0||state.mp<necroHeroic.mana;
    action.onclick=()=>{
     const snapshot=structuredClone(state),mobSnapshot=mobs.map(m=>({...m}));
     const result=!learned?buyNecroHeroic(state,skill.name):castNecroHeroic(state,skill.name,{target:selectedMob,mobs});
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(!save()){Object.assign(state,snapshot);mobs.forEach((m,i)=>Object.assign(m,mobSnapshot[i]));renderTraining('Ошибка сохранения умения.');return;}
     if(result.hits){
      for(const {mob,damage} of result.hits)effects.push({x:mob.x,y:mob.y,at:performance.now(),damage});
      if(result.killed?.length){
       for(const mob of result.killed)mob.respawn=performance.now()+(mob.respawnMs??5000);
       if(crypt)creditCryptDefeats(state,crypt,result.killed,Date.now());
       else awardDefeats(result.killed);
      }
     }
     renderTraining(skill.name+(learned?' применено.':' изучено.'));
    };
    info.append(action);
   }
   if(necroAdvanced){
    const action=document.createElement('button');action.type='button';action.dataset.necroSkill=necroAdvanced.flag;
    const learned=!!state[necroAdvanced.flag+'Learned'],remaining=Math.max(0,(state[necroAdvanced.flag+'CooldownUntil']||0)-Date.now());
    action.textContent=!learned?(state.level||1)<necroAdvanced.level?'Требуется уровень '+necroAdvanced.level:'Изучить за '+necroAdvanced.price+' золота':necroAdvanced.passive?'Изучено':remaining?'КД '+Math.ceil(remaining/1000)+' с':'Применить';
    action.disabled=!learned?(state.level||1)<necroAdvanced.level||state.gold<necroAdvanced.price:necroAdvanced.passive||remaining>0||state.mp<necroAdvanced.mana;
    action.onclick=()=>{
     const snapshot=structuredClone(state),mobSnapshot=mobs.map(m=>({...m}));
     const result=!learned?buyNecroAdvanced(state,skill.name):castNecroAdvanced(state,skill.name,{target:selectedMob,mobs});
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(!save()){Object.assign(state,snapshot);mobs.forEach((m,i)=>Object.assign(m,mobSnapshot[i]));renderTraining('Ошибка сохранения умения.');return;}
     if(result.hits){
      for(const {mob,damage} of result.hits)effects.push({x:mob.x,y:mob.y,at:performance.now(),damage});
      if(result.killed?.length){
       for(const mob of result.killed)mob.respawn=performance.now()+(mob.respawnMs??5000);
       if(crypt)creditCryptDefeats(state,crypt,result.killed,Date.now());
       else awardDefeats(result.killed);
      }
     }
     renderTraining(skill.name+(learned?' применено.':' изучено.'));
    };
    info.append(action);
   }
   if(necroSkill){
    const action=document.createElement('button');action.type='button';action.dataset.necroSkill=necroSkill.flag;
    const learned=!!state[necroSkill.flag+'Learned'],remaining=Math.max(0,(state[necroSkill.flag+'CooldownUntil']||0)-Date.now());
    action.textContent=!learned?'Изучить за '+necroSkill.price+' золота':remaining?'КД '+Math.ceil(remaining/1000)+' с':'Применить';
    action.disabled=!learned?state.gold<necroSkill.price:remaining>0||state.mp<necroSkill.mana;
    action.onclick=()=>{
     const snapshot=structuredClone(state),targetSnapshot=selectedMob?{...selectedMob}:null;
     const result=!learned?buyNecroSkill(state,skill.name):castNecroSkill(state,skill.name,{target:selectedMob,maxHp:maxHealth(state)});
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(!save()){Object.assign(state,snapshot);if(targetSnapshot&&selectedMob)Object.assign(selectedMob,targetSnapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining(skill.name+(learned?' применено.':' изучено.'));
    };
    info.append(action);
   }
   if(archerFinal){
    const action=document.createElement('button');action.type='button';action.dataset.archerSkill=archerFinal.id;
    const learned=!!state[archerFinal.flag+'Learned'],remaining=Math.max(0,(state[archerFinal.flag+'CooldownUntil']||0)-Date.now());
    action.textContent=!learned?(state.level||1)<archerFinal.level?'Требуется уровень '+archerFinal.level:'Изучить за '+archerFinal.price+' золота':archerFinal.index?'Изучено':remaining?'КД '+Math.ceil(remaining/1000)+' с':'Применить';
    action.disabled=!learned?(state.level||1)<archerFinal.level||state.gold<archerFinal.price:archerFinal.index||remaining>0||state.mp<archerManaCost(state,archerFinal.mana);
    action.onclick=()=>{
     const snapshot={...state},cooldownSnapshot={...cooldowns};
     const result=!learned?buyArcherFinalSkill(state,skill.name):skill.name==='Скорость бури'?castStormSpeed(state,cooldowns,Date.now()):castHurricaneVeil(state,maxHealth(state));
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(!save()){Object.assign(state,snapshot);Object.assign(cooldowns,cooldownSnapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining(skill.name+(learned?' активировано.':' изучено.'));
    };
    info.append(action);
   }
   if(archerControl){
    const action=document.createElement('button');action.type='button';action.dataset.archerSkill=archerControl.id;
    action.textContent=state[archerControl.flag]?'Изучено':(state.level||1)<archerControl.level?'Требуется уровень '+archerControl.level:'Изучить за '+archerControl.price+' золота';
    action.disabled=!!state[archerControl.flag]||(state.level||1)<archerControl.level||state.gold<archerControl.price;
    action.onclick=()=>{
     const snapshot={...state};
     const result=buyArcherControlAttack(state,skill.name);
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(!save()){Object.assign(state,snapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining(skill.name+' изучено. Умение доступно на панели боя.');
    };
    info.append(action);
   }
   if(lifeBreath){
    const action=document.createElement('button');action.type='button';action.dataset.archerSkill=LIFE_BREATH.id;
    const learned=!!state.archerLifeBreathLearned,remaining=Math.max(0,(state.archerLifeBreathCooldownUntil||0)-Date.now());
    action.textContent=!learned?(state.level||1)<LIFE_BREATH.level?'Требуется уровень '+LIFE_BREATH.level:'Изучить за '+LIFE_BREATH.price+' золота':remaining?'КД '+Math.ceil(remaining/1000)+' с':'Применить';
    action.disabled=!learned?(state.level||1)<LIFE_BREATH.level||state.gold<LIFE_BREATH.price:remaining>0||state.mp<archerManaCost(state,LIFE_BREATH.mana)||state.hp>=maxHealth(state);
    action.onclick=()=>{
     const snapshot={...state};
     const result=learned?castLifeBreath(state,maxHealth(state)):buyLifeBreath(state);
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(!save()){Object.assign(state,snapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining(learned?'Дыхание жизни: HP восстановлено.':'Дыхание жизни изучено.');
    };
    info.append(action);
   }
   if(archerBuff){
    const action=document.createElement('button');action.type='button';action.dataset.archerSkill=archerBuff.flag;
    const learned=!!state[archerBuff.flag+'Learned'],remaining=Math.max(0,(state[archerBuff.flag+'CooldownUntil']||0)-Date.now());
    action.textContent=!learned?(state.level||1)<archerBuff.level?'Требуется уровень '+archerBuff.level:'Изучить за '+archerBuff.price+' золота':remaining?'КД '+Math.ceil(remaining/1000)+' с':'Применить';
    action.disabled=!learned?(state.level||1)<archerBuff.level||state.gold<archerBuff.price:remaining>0||state.mp<archerBuff.mana;
    action.onclick=()=>{
     const snapshot={...state};
     const result=learned?castArcherAdvancedBuff(state,skill.name):buyArcherAdvancedBuff(state,skill.name);
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(!save()){Object.assign(state,snapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining(skill.name+(learned?' активировано.':' изучено.'));
    };
    info.append(action);
   }
   if(archerAdvanced){
    const action=document.createElement('button');action.type='button';action.dataset.archerSkill=archerAdvanced.flag;
    action.textContent=state[archerAdvanced.flag]?'Изучено':(state.level||1)<archerAdvanced.level?'Требуется уровень '+archerAdvanced.level:'Изучить за '+archerAdvanced.price+' золота';
    action.disabled=!!state[archerAdvanced.flag]||(state.level||1)<archerAdvanced.level||state.gold<archerAdvanced.price;
    action.onclick=()=>{
     const snapshot={...state};
     const result=buyArcherAdvancedPassive(state,skill.name);
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(!save()){Object.assign(state,snapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining(skill.name+' изучено.');
    };
    info.append(action);
   }
   if(archerAttack){
    const action=document.createElement('button');action.type='button';action.dataset.archerSkill=archerAttack.id;
    action.textContent=state[archerAttack.flag]?'Изучено':'Изучить за '+archerAttack.price+' золота';
    action.disabled=!!state[archerAttack.flag]||state.gold<archerAttack.price;
    action.onclick=()=>{
     const snapshot={...state};
     const result=buyArcherOriginalAttack(state,skill.name);
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(!save()){Object.assign(state,snapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining(skill.name+' изучено. Умение доступно на панели боя.');
    };
    info.append(action);
   }
   if(survivalInstinct){
    const action=document.createElement('button');action.type='button';action.dataset.archerSkill=SURVIVAL_INSTINCT.id;
    const learned=!!state.archerSurvivalInstinctLearned,remaining=Math.max(0,(state.archerSurvivalInstinctCooldownUntil||0)-Date.now());
    action.textContent=!learned?'Изучить за '+SURVIVAL_INSTINCT.price+' золота':remaining?'КД '+Math.ceil(remaining/1000)+' с':'Применить';
    action.disabled=!learned?state.gold<SURVIVAL_INSTINCT.price:remaining>0;
    action.onclick=()=>{
     const snapshot={...state};
     const result=learned?castSurvivalInstinct(state):buySurvivalInstinct(state);
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(!save()){Object.assign(state,snapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining(learned?'Инстинкт выживания активирован.':'Инстинкт выживания изучен.');
    };
    info.append(action);
   }
   if(secondWind){
    const action=document.createElement('button');action.type='button';action.dataset.archerSkill=SECOND_WIND.id;
    const learned=!!state.archerSecondWindLearned,remaining=Math.max(0,(state.archerSecondWindCooldownUntil||0)-Date.now());
    action.textContent=!learned?'Изучить за '+SECOND_WIND.price+' золота':remaining?'КД '+Math.ceil(remaining/1000)+' с':'Применить';
    action.disabled=!learned?state.gold<SECOND_WIND.price:remaining>0||state.hp<=Math.ceil(maxHealth(state)*SECOND_WIND.hpFraction)||state.mp>=state.maxMp;
    action.onclick=()=>{
     const snapshot={...state};
     const result=learned?castSecondWind(state,maxHealth(state)):buySecondWind(state);
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(!save()){Object.assign(state,snapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining(learned?'Второе дыхание: MP восстановлена.':'Второе дыхание изучено.');
    };
    info.append(action);
   }
   if(concentration){
    const action=document.createElement('button');action.type='button';action.dataset.archerSkill=ARCHER_CONCENTRATION.id;
    action.textContent=state.archerConcentrationLearned?'Изучено · MP '+state.maxMp:'Изучить за '+ARCHER_CONCENTRATION.price+' золота';
    action.disabled=!!state.archerConcentrationLearned||state.gold<ARCHER_CONCENTRATION.price;
    action.onclick=()=>{
     const snapshot={...state};
     const result=buyArcherConcentration(state);
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(!save()){Object.assign(state,snapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining('Концентрация изучена · максимум MP '+result.maxMp);
    };
    info.append(action);
   }
   if(windStep){
    const action=document.createElement('button');action.type='button';action.dataset.archerSkill=WIND_STEP.id;
    const learned=!!state.archerWindStepLearned,remaining=Math.max(0,(state.archerWindStepCooldownUntil||0)-Date.now());
    action.textContent=!learned?'Изучить за '+WIND_STEP.price+' золота':remaining?'КД '+Math.ceil(remaining/1000)+' с':'Применить';
    action.disabled=!learned?state.gold<WIND_STEP.price:remaining>0;
    action.onclick=()=>{
     const snapshot={...state};
     const result=learned?castWindStep(state):buyWindStep(state);
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(!save()){Object.assign(state,snapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining(learned?'Поступь ветра активирована.':'Поступь ветра изучена.');
    };
    info.append(action);
   }
   if(hunterMark){
    const action=document.createElement('button');action.type='button';action.dataset.archerSkill=HUNTER_MARK.id;
    const learned=!!state.archerHunterMarkLearned,remaining=Math.max(0,(state.archerHunterMarkCooldownUntil||0)-Date.now());
    action.textContent=!learned?'Изучить за '+HUNTER_MARK.price+' золота':remaining?'КД '+Math.ceil(remaining/1000)+' с':'Применить';
    action.disabled=!learned?state.gold<HUNTER_MARK.price:remaining>0;
    action.onclick=()=>{
     const snapshot={...state};
     const result=learned?castHunterMark(state):buyHunterMark(state);
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(!save()){Object.assign(state,snapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining(learned?'Метка охотника активирована.':'Метка охотника изучена.');
    };
    info.append(action);
   }
   if(archerPassive){
    const action=document.createElement('button');action.type='button';action.dataset.archerSkill=archerPassive.id;
    action.textContent=state[archerPassive.flag]?'Изучено':(state.level||1)<archerPassive.level?'Требуется уровень '+archerPassive.level:'Изучить за '+archerPassive.price+' золота';
    action.disabled=!!state[archerPassive.flag]||(state.level||1)<archerPassive.level||state.gold<archerPassive.price;
    action.onclick=()=>{
     const snapshot={...state};
     const result=buyArcherPassive(state,skill.name);if(!result.ok)return;
     if(!save()){Object.assign(state,snapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining(skill.name+' изучено.');
    };
    info.append(action);
   }
   if(necroFortress){
    const action=document.createElement('button');action.type='button';action.dataset.necroSkill='spirit-fortress';
    action.textContent=state.necromancerSpiritFortressLearned?'Изучено':'Изучить за 500 золота';
    action.disabled=!!state.necromancerSpiritFortressLearned||state.gold<500;
    action.onclick=()=>{
     const snapshot={...state};
     if(state.necromancerSpiritFortressLearned||state.gold<500)return;
     state.gold-=500;state.necromancerSpiritFortressLearned=true;
     state.hp=Math.min(maxHealth(state),Math.round((snapshot.hp||100)*1.1));
     if(!save()){Object.assign(state,snapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining('Крепость духа изучена.');
    };
    info.append(action);
   }
   if(warriorPassive){
    const action=document.createElement('button');action.type='button';action.dataset.warriorSkill=warriorPassive.id;
    action.textContent=state[warriorPassive.flag]?'Изучено':(state.level||1)<warriorPassive.level?'Требуется уровень '+warriorPassive.level:'Изучить за '+warriorPassive.price+' золота';
    action.disabled=!!state[warriorPassive.flag]||(state.level||1)<warriorPassive.level||state.gold<warriorPassive.price;
    action.onclick=()=>{
     const snapshot={...state};
     const result=buyWarriorPassive(state,skill.name);if(!result.ok)return;
     if(warriorPassive.id==='warrior-fortitude')state.hp=Math.min(maxHealth(state),Math.round((snapshot.hp||100)*1.1));
     if(!save()){Object.assign(state,snapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining(skill.name+' изучено.');
    };
    info.append(action);
   }
   if(heroic){
    const action=document.createElement('button');action.type='button';action.dataset.mageSkill=heroic.id;
    const now=Date.now(),learned=!!state[heroic.flag+'Learned'],remaining=Math.max(0,(state[heroic.flag+'CooldownUntil']||0)-now);
    action.textContent=!learned?((state.level||1)<heroic.level?'Требуется уровень '+heroic.level:'Изучить за '+heroic.price+' золота'):heroic.pvpOnly?'Только PvP':remaining?'КД '+Math.ceil(remaining/1000)+' с':'Применить';
    action.disabled=!learned?((state.level||1)<heroic.level||state.gold<heroic.price):heroic.pvpOnly||remaining>0||state.mp<Math.ceil(heroic.mana*(state.archmageWillLearned?.9:1));
    action.onclick=()=>{
     const snapshot={...state};
     if(learned&&['ash-storm','obsidian-crystal','magic-absorption'].includes(heroic.id)&&(!selectedMob||selectedMob.hp<=0)){renderTraining('Выберите живую цель.');return;}
     const result=!learned?buyBlueMageSkill(state,heroic):castHeroicMageSkill(state,heroic);
     if(!result.ok){renderTraining('Умение недоступно: '+result.reason);return;}
     if(learned&&heroic.id==='phoenix-veil')state.phoenixVeilAbsorbed=0;
     if(learned&&heroic.id==='ash-storm'){
      const targets=mobs.filter(m=>m.hp>0&&Math.hypot(m.x-selectedMob.x,m.y-selectedMob.y)<=170).slice(0,5);
      for(const mob of targets){
       const damage=Math.max(1,Math.round((SKILLS.mage[0].damage+equipmentStats(state,'mage').attack)*2));
       mob.hp=Math.max(0,mob.hp-damage);mob.hitAt=performance.now();
       if(mob.hp===0)mob.respawn=performance.now()+(mob.respawnMs??5000);
       mob.burningUntil=Date.now()+3000;
       mob.burningDamage=Math.max(1,Math.round(damage*.09));
       mob.burningNext=Date.now()+1000;
       effects.push({x:mob.x,y:mob.y,at:performance.now(),damage});
      }
     }
     if(learned&&heroic.id==='obsidian-crystal'){
      const damage=Math.max(1,Math.round((SKILLS.mage[0].damage+equipmentStats(state,'mage').attack)*1.8));
      selectedMob.hp=Math.max(0,selectedMob.hp-damage);
      selectedMob.hitAt=performance.now();
      if(selectedMob.hp===0)selectedMob.respawn=performance.now()+(selectedMob.respawnMs??5000);
      else selectedMob.rootedUntil=Date.now()+3000;
      effects.push({x:selectedMob.x,y:selectedMob.y,at:performance.now(),damage});
     }
     if(learned&&heroic.id==='magic-absorption'){
      selectedMob.buffs=[];
      selectedMob.rootCast=null;selectedMob.slam=null;
     }
     if(learned&&heroic.id==='flame-rebirth'){
      for(const id of ['bolt','vortex','ash-storm','obsidian-crystal']){
       const deadline=cooldowns[id]||0;
       if(deadline>performance.now())cooldowns[id]=performance.now()+(deadline-performance.now())*.5;
      }
     }
     if(!save()){Object.assign(state,snapshot);renderTraining('Ошибка сохранения умения.');return;}
     renderTraining(learned?'Умение применено.':skill.name+' изучено.');
    };
    info.append(action);
   }
   if(blue){
    const action=document.createElement('button');action.type='button';action.dataset.mageSkill=blue.id;
    const now=Date.now(),learned=!!state[blue.flag+'Learned'],remaining=Math.max(0,(state[blue.flag+'CooldownUntil']||0)-now);
    action.textContent=!learned?((state.level||1)<blue.level?'Требуется уровень '+blue.level:'Изучить за '+blue.price+' золота'):remaining?'КД '+Math.ceil(remaining/1000)+' с':blue.id==='battle-heal'?'Применить лечение':'Применить усиление';
    action.disabled=!learned?((state.level||1)<blue.level||state.gold<blue.price):remaining>0||(blue.id==='battle-heal'&&state.hp>=maxHealth(state));
    action.onclick=()=>{
     const snapshot={...state};
     const result=learned?castBlueMageSkill(state,blue,maxHealth(state)):buyBlueMageSkill(state,blue);
     if(!result.ok){renderTraining('Умение сейчас недоступно.');return;}
     if(!save()){Object.assign(state,snapshot);renderTraining('Не удалось сохранить умение.');return;}
     renderTraining(result.healed?'Восстановлено '+result.healed+' HP.':result.until?'Усиление активно на 60 секунд.':skill.name+' изучено.');
    };
    info.append(action);
    if(blueMageBuffActive(state,blue,now)){const active=document.createElement('p');active.textContent='Усиление активно: '+Math.ceil((state[blue.flag+'Until']-now)/1000)+' с';info.append(active);}
   }
   if(passive){
    const action=document.createElement('button');action.type='button';action.dataset.mageSkill=passive.id;
    action.textContent=state[passive.flag]?'Изучено':(state.level||1)<passive.level?'Требуется уровень '+passive.level:'Изучить за '+passive.price+' золота';
    action.disabled=!!state[passive.flag]||(state.level||1)<passive.level||state.gold<passive.price;
    action.onclick=()=>{
     const previousGold=state.gold,previousLearned=state[passive.flag];
     const result=buyMagePassive(state,skill.name);if(!result.ok)return;
     if(!save()){state.gold=previousGold;state[passive.flag]=previousLearned;renderTraining('Не удалось сохранить умение.');return;}
     renderTraining(skill.name+' изучено.');
    };
    info.append(action);
   }
   if(barrier){
    const action=document.createElement('button');action.type='button';action.dataset.mageSkill='rune-barrier';
    const now=Date.now(),remaining=Math.max(0,(state.runeBarrierCooldownUntil||0)-now);
    action.textContent=!state.runeBarrierLearned?'Изучить за '+RUNE_BARRIER.price+' золота':remaining?'КД '+Math.ceil(remaining/1000)+' с':'Применить барьер';
    action.disabled=!state.runeBarrierLearned?state.gold<RUNE_BARRIER.price:remaining>0;
    action.onclick=()=>{
     const previous={gold:state.gold,runeBarrierLearned:state.runeBarrierLearned,runeBarrierUntil:state.runeBarrierUntil,runeBarrierCooldownUntil:state.runeBarrierCooldownUntil};
     const result=state.runeBarrierLearned?castRuneBarrier(state):buyRuneBarrier(state);if(!result.ok)return;
     if(!save()){Object.assign(state,previous);renderTraining('Не удалось сохранить умение.');return;}
     renderTraining(result.until?'Рунный барьер активен на 30 секунд.':'Рунный барьер изучен.');
    };
    info.append(action);
    const active=document.createElement('p');active.textContent=runeBarrierActive(state,now)?'Барьер активен: '+Math.ceil((state.runeBarrierUntil-now)/1000)+' с':'−10% получаемого урона на 30 секунд';info.append(active);
   }
   if(rite){
    const action=document.createElement('button');action.type='button';action.dataset.mageSkill='sacrificial-rite';
    const now=Date.now(),remaining=Math.max(0,(state.sacrificialRiteCooldownUntil||0)-now);
    action.textContent=!state.sacrificialRiteLearned?'Изучить за '+SACRIFICIAL_RITE.price+' золота':remaining?'КД '+Math.ceil(remaining/1000)+' с':'Провести обряд';
    action.disabled=!state.sacrificialRiteLearned?state.gold<SACRIFICIAL_RITE.price:remaining>0||state.mp>=state.maxMp||state.hp<=Math.ceil(maxHealth(state)*SACRIFICIAL_RITE.hpFraction);
    action.onclick=()=>{
     const previous={gold:state.gold,sacrificialRiteLearned:state.sacrificialRiteLearned,sacrificialRiteCooldownUntil:state.sacrificialRiteCooldownUntil,hp:state.hp,mp:state.mp,maxMp:state.maxMp};
     const result=state.sacrificialRiteLearned?castSacrificialRite(state,maxHealth(state)):buySacrificialRite(state);
     if(!result.ok){renderTraining('Обряд недоступен: недостаточно HP или MP уже заполнена.');return;}
     if(!save()){Object.assign(state,previous);renderTraining('Не удалось сохранить умение.');return;}
     renderTraining(result.hpCost?'Жертвенный обряд: −'+result.hpCost+' HP, +'+result.mpGain+' MP.':'Жертвенный обряд изучен.');
    };
    info.append(action);
   }
   if(step){
    const action=document.createElement('button');action.type='button';action.dataset.mageSkill='ether-step';
    const now=Date.now(),remaining=Math.max(0,(state.etherStepCooldownUntil||0)-now);
    action.textContent=!state.etherStepLearned?'Изучить за '+ETHER_STEP.price+' золота':remaining?'КД '+Math.ceil(remaining/1000)+' с':'Применить поступь';
    action.disabled=!state.etherStepLearned?state.gold<ETHER_STEP.price:remaining>0;
    action.onclick=()=>{
     const previous={gold:state.gold,etherStepLearned:state.etherStepLearned,etherStepUntil:state.etherStepUntil,etherStepCooldownUntil:state.etherStepCooldownUntil};
     const result=state.etherStepLearned?castEtherStep(state):buyEtherStep(state);
     if(!result.ok)return;
     if(!save()){Object.assign(state,previous);renderTraining('Не удалось сохранить умение.');return;}
     renderTraining(result.until?'Поступь эфира активна на 60 секунд.':'Поступь эфира изучена.');
    };
    info.append(action);
    const active=document.createElement('p');active.textContent=etherStepActive(state,now)?'Усиление активно: '+Math.ceil((state.etherStepUntil-now)/1000)+' с':'Скорость движения и каста +10% на 60 секунд';info.append(active);
   }
   if(seal){
    const action=document.createElement('button');action.type='button';action.dataset.mageSkill='flame-seal';
    const now=Date.now(),remaining=Math.max(0,(state.flameSealCooldownUntil||0)-now);
    action.textContent=!state.flameSealLearned?'Изучить за '+FLAME_SEAL.price+' золота':remaining?'КД '+Math.ceil(remaining/1000)+' с':flameSealActive(state,now)?'Обновить печать':'Применить печать';
    action.disabled=!state.flameSealLearned?state.gold<FLAME_SEAL.price:remaining>0;
    action.onclick=()=>{
     const previous={gold:state.gold,flameSealLearned:state.flameSealLearned,flameSealUntil:state.flameSealUntil,flameSealCooldownUntil:state.flameSealCooldownUntil};
     const result=state.flameSealLearned?castFlameSeal(state):buyFlameSeal(state);
     if(!result.ok)return;
     if(!save()){Object.assign(state,previous);renderTraining('Не удалось сохранить умение.');return;}
     renderTraining(state.flameSealLearned&&result.until?'Печать пламени активна на 5 минут.':'Печать пламени изучена.');
    };
    info.append(action);
    const active=document.createElement('p');active.textContent=flameSealActive(state,now)?'Усиление активно: '+Math.ceil((state.flameSealUntil-now)/1000)+' с':'Бонус магического урона: +10% на 5 минут';info.append(active);
   }
   row.dataset.skillReady=String(!!info.querySelector('button:not(:disabled)')||skill.implemented);
   row.append(info);section.append(row);
  }
  trainingList.append(section);
  applySkillBookFilter();
 }

 for(const def of SKILLS[profile.heroClass]){
  const rank=skillRank(state,def.id), current=skillStats(def,rank), cost=skillUpgradeCost(rank);
  const row=document.createElement('section'), title=document.createElement('h3');
  row.className='solo-training-row';
  const icon=document.createElement('span');icon.className='solo-training-icon';icon.textContent='';const artwork=skillArtwork(profile.heroClass,SKILLS[profile.heroClass].indexOf(def));if(artwork){const image=document.createElement('img');image.src=artwork;image.alt='';icon.append(image);}icon.setAttribute('aria-hidden','true');row.append(icon);
  title.textContent=def.name+' · Ранг '+rank;
  row.dataset.skill=def.id;
  const detail=document.createElement('p');
  const next=cost===null?null:skillStats(def,rank+1), gear=equipmentStats(state,profile.heroClass).attack;
  detail.textContent='Урон: '+(current.damage+gear)+(next?' → '+(next.damage+gear):'')+
   (current.heal?' · Лечение: '+current.heal+(next?' → '+next.heal:''):'')+
   ' · КД '+(current.cooldown/1000).toLocaleString('ru-RU')+' с'+
   ' · Дальность '+current.range+
   (current.area?' · Массовое':'')+
   ' · Ранг '+rank+'/10';
  const buy=document.createElement('button');
  buy.type='button';buy.dataset.train=def.id;
  if(!skillAvailable(SKILLS[profile.heroClass].indexOf(def))){
   title.textContent=def.name;
   buy.textContent='Изучить бесплатно';buy.disabled=!needsArden();
   buy.onclick=()=>{
    if(!needsArden())return;
    state.starterLearned=true;
    if(!save()){delete state.starterLearned;renderTraining('Не удалось сохранить изучение.');return;}
    renderTraining(def.name+' изучено.');
   };
   row.append(title,detail,buy);trainingList.append(row);
   continue;
  }
  buy.textContent=cost===null?'Максимальный ранг':'Улучшить за '+cost+' золота';
  buy.disabled=cost===null||state.gold<cost;
  buy.onclick=()=>{
   const previousGold=state.gold, previousRanks=state.skillRanks;
   const result=upgradeSkill(state,profile.heroClass,def.id);
   if(!result.ok){renderTraining('Недостаточно золота или ранг уже максимальный.');return;}
   if(!save()){
    state.gold=previousGold;state.skillRanks=previousRanks;
    renderTraining('Не удалось сохранить. Золото не списано.');return;
   }
   renderTraining(def.name+' · ранг '+result.rank+' · осталось '+state.gold+' золота');
   trainingList.querySelector('[data-train="'+def.id+'"]:not(:disabled)')?.focus();
  };
  row.append(title,detail,buy);trainingList.append(row);
 }
}
function showTraining(){
 document.getElementById('npcPanel').hidden=true;
 for(const id of ['inventoryPanel','equipmentPanel','craftPanel'])document.getElementById(id).hidden=true;
 renderTraining();
 if(!trainingPanel.open)trainingPanel.showModal();
}
document.getElementById('trainingOpen').onclick=showTraining;
document.getElementById('trainingClose').onclick=()=>trainingPanel.close();
const quickSkills=document.getElementById('soloQuickSkills');
const quickSkillDefinitions=profile.heroClass==='mage'?[
 ...Object.entries(BLUE_MAGE_BUFFS).map(([name,def])=>({name,def})),
 ...Object.entries(HEROIC_MAGE_SKILLS).filter(([,def])=>!def.pvpOnly).map(([name,def])=>({name,def})),
 {name:'Рунный барьер',def:{id:'rune-barrier',flag:'runeBarrier'}},
 {name:'Поступь эфира',def:{id:'ether-step',flag:'etherStep'}},
 {name:'Печать пламени',def:{id:'flame-seal',flag:'flameSeal'}},
 {name:'Жертвенный обряд',def:{id:'sacrificial-rite',flag:'sacrificialRite'}}
]:profile.heroClass==='warrior'?Object.entries(WARRIOR_ACTIVES).map(([name,def])=>({name,def})):[];
let lastQuickSkillRefresh=0;
function refreshQuickSkills(now=Date.now()){
 if(!quickSkills)return;
 const learned=quickSkillDefinitions.filter(({def})=>state[def.flag+'Learned']).slice(0,5);
 const signature=learned.map(({def})=>def.id).join('|');
 if(quickSkills.dataset.signature!==signature){
  quickSkills.dataset.signature=signature;quickSkills.replaceChildren();
  const catalog=profile.heroClass==='mage'?ORIGINAL_MAGE_SKILLS:ORIGINAL_OTHER_SKILLS[profile.heroClass]||[];
  for(const [index,{name,def}] of learned.entries()){
   const button=document.createElement('button');button.type='button';button.className='solo-quick-skill';button.dataset.quickId=def.id;
   const original=catalog.find(skill=>skill.name===name);
   const artwork=original&&skillArtwork(profile.heroClass,original.index);
   if(artwork){const img=document.createElement('img');img.src=artwork;img.alt='';button.append(img);}
   else button.textContent='✦';
   const cd=document.createElement('span');cd.className='quick-cd';button.append(cd);
   const key=document.createElement('span');key.className='quick-key';key.textContent=String(index+1);button.append(key);
   button.title=name;button.setAttribute('aria-label',name);
   button.onclick=()=>{
    renderTraining();
    const trainerButton=trainingList.querySelector('[data-mage-skill="'+def.id+'"],[data-warrior-skill="'+def.id+'"]');
    if(trainerButton&&!trainerButton.disabled)trainerButton.click();
    refreshQuickSkills(Date.now());
   };
   quickSkills.append(button);
  }
 }
 for(const button of quickSkills.children){
  const item=learned.find(({def})=>def.id===button.dataset.quickId);if(!item)continue;
  const remaining=Math.max(0,(state[item.def.flag+'CooldownUntil']||0)-now);
  const cd=button.querySelector('.quick-cd');if(cd)cd.textContent=remaining?String(Math.ceil(remaining/1000)):'';
  button.disabled=remaining>0;
 }
}
document.addEventListener('keydown',event=>{
 if(event.repeat||event.ctrlKey||event.altKey||event.metaKey||event.target?.matches('input,textarea,select,[contenteditable]'))return;
 if(trainingPanel.open||dungeonPanel.open)return;
 const slot=Number(event.key);
 if(slot>=1&&slot<=5){const button=quickSkills?.children[slot-1];if(button&&!button.disabled){event.preventDefault();button.click();}}
});
const skillButtons=document.getElementById('skillButtons');
SKILLS[profile.heroClass].forEach((skill,index)=>{
 const button=document.createElement('button');button.type='button';button.dataset.skill=index;button.className='solo-skill';button.title=skill.name;
 const glyph=document.createElement('span');glyph.className='skill-glyph';glyph.setAttribute('aria-hidden','true');glyph.textContent='';const skillImage=skillArtwork(profile.heroClass,index);if(skillImage){const image=document.createElement('img');image.src=skillImage;image.alt='';glyph.append(image);}
 const label=document.createElement('span');label.className='skill-name';label.textContent=skill.name;
 const timer=document.createElement('span');timer.className='skill-timer';
 const rankBadge=document.createElement('span');rankBadge.className='solo-skill-rank';rankBadge.textContent='I';
 button.append(glyph,label,timer,rankBadge);
 button.onclick=()=>attack(performance.now(),index);skillButtons.append(button);
});
if(profile.heroClass==='necromancer'){
 const allSkills={...NECRO_SKILLS,...NECRO_ADVANCED,...NECRO_HEROIC};
 const original=ORIGINAL_OTHER_SKILLS.necromancer||[];
 for(const [name,def] of Object.entries(allSkills)){
  if(def.passive)continue;
  const button=document.createElement('button');button.type='button';button.className='solo-skill';button.dataset.necroQuick=name;
  const glyph=document.createElement('span');glyph.className='skill-glyph';glyph.setAttribute('aria-hidden','true');
  const skill=original.find(item=>item.name===name),src=skill?skillArtwork('necromancer',skill.index):null;
  if(src){const icon=document.createElement('img');icon.src=src;icon.alt='';glyph.append(icon);}
  const label=document.createElement('span');label.className='skill-name';label.textContent=name;
  const timer=document.createElement('span');timer.className='skill-timer';
  button.append(glyph,label,timer);
  button.onclick=()=>{
   if(!state[def.flag+'Learned']){document.getElementById('status').textContent=name+' — изучите у наставника';return;}
   const snapshot=structuredClone(state),mobSnapshot=mobs.map(m=>({...m}));
   const options={target:selectedMob,mobs,maxHp:maxHealth(state),now:Date.now()};
   const result=NECRO_SKILLS[name]?castNecroSkill(state,name,options):NECRO_ADVANCED[name]?castNecroAdvanced(state,name,options):castNecroHeroic(state,name,options);
   if(!result.ok){document.getElementById('status').textContent=name+': '+result.reason;return;}
   if(result.hits)for(const {mob,damage} of result.hits)effects.push({x:mob.x,y:mob.y,at:performance.now(),damage});
   if(result.killed?.length){
    for(const mob of result.killed)mob.respawn=performance.now()+(mob.respawnMs??5000);
    if(crypt)creditCryptDefeats(state,crypt,result.killed,Date.now());
    else awardDefeats(result.killed);
   }
   if(result.killed&&result.killed.length)save();
   else if(!save()){Object.assign(state,snapshot);mobs.forEach((m,i)=>Object.assign(m,mobSnapshot[i]));return;}
   document.getElementById('status').textContent=name+' применено';
  };
  skillButtons.append(button);
 }
}
const autoButton=document.getElementById('auto'),radiusButton=document.getElementById('radius');
function refreshFarmUI(){autoButton.textContent='Авто: '+(auto?'вкл.':'выкл.');radiusButton.textContent='Радиус: '+(farmRadius===Infinity?'∞':farmRadius/10+'м');}
autoButton.onclick=()=>{auto=!auto;refreshFarmUI();save();};
radiusButton.onclick=()=>{const options=[200,300,400,Infinity];farmRadius=options[(options.indexOf(farmRadius)+1)%options.length];refreshFarmUI();save();};
document.getElementById('targetButton').onclick=()=>{selectedMob=null;target=null;document.getElementById('status').textContent='Автоматический выбор цели';};
refreshFarmUI();
document.getElementById('save').onclick=save;
document.getElementById('craftToggle').onclick=()=>toggleSoloPanel('craftPanel',renderCrafting);
const soloFloatingPanels=['inventoryPanel','equipmentPanel','craftPanel'];
function toggleSoloPanel(id,render){
 if(trainingPanel.open)trainingPanel.close();
 const panel=document.getElementById(id),opening=panel.hidden;
 for(const otherId of soloFloatingPanels){if(otherId!==id)document.getElementById(otherId).hidden=true;}
 panel.hidden=!opening;if(opening)render();
}
document.getElementById('equipmentToggle').onclick=()=>toggleSoloPanel('equipmentPanel',renderEquipment);
document.getElementById('inventoryToggle').onclick=()=>toggleSoloPanel('inventoryPanel',renderInventory);
document.addEventListener('keydown',event=>{if(event.key==='Escape'){for(const id of soloFloatingPanels)document.getElementById(id).hidden=true;}});

requestAnimationFrame(frame);
})();
