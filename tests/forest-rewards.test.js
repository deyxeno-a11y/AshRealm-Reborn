const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{webcrypto}=require('node:crypto');
(async()=>{
 const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
 const bag=html.includes('let ashTestPlayers=1')?html.slice(html.indexOf('function materialBag(){'),html.indexOf('let ashTestPlayers=1',html.indexOf('function materialBag(){'))):html;
 const mod=fs.readFileSync(process.argv[3]||'forest-rewards.js','utf8');
 const storage=new Map(),key='reborn.materials.wipe20261221.hero';storage.set(key,JSON.stringify([{id:'leather',quantity:20}]));
 storage.set('ashreborn.session.v1',JSON.stringify({token:'test'}));
 const window={rebornCharacterId:'hero',addEventListener(){}};
 const defs=[{id:'leather',name:'Кожа'}],calls=[];
 let failFirst=true,failAck=true,receipt=null;
 const fetch=async(url,opts)=>{const b=JSON.parse(opts.body);calls.push(b);
 if(b.p_action==='kill'){if(!receipt)receipt={claim:b.p_claim_id,item:'leather',quantity:10};if(failFirst){failFirst=false;throw Error('response lost')}return{ok:true,json:async()=>({ok:true,level:1,xp:30,gained:0,receipt})}}
 if(b.p_action==='pending')return{ok:true,json:async()=>({ok:true,receipts:receipt?[receipt]:[]})};
 if(b.p_action==='ack'){if(failAck){failAck=false;throw Error('ack lost')}receipt=null;return{ok:true,json:async()=>({ok:true})}}
 throw Error('unexpected action');
 };
 const context=vm.createContext({window,document:{hidden:false,body:{classList:{contains:()=>true}},addEventListener(){}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},crypto:webcrypto,fetch,AbortSignal,console:{warn(){}},setInterval(){},setTimeout:fn=>fn(),materialDefs:defs,travelerDefs:[],recoveryPotion:{},returnScroll:{},soulCharge:{},enchantScrollDefs:[]});
 vm.runInContext(bag,context);vm.runInContext(mod,context);
 assert.equal(window.rebornForestRewards.supports({id:'wolf-0',kind:'wolf'}),true);
 assert.equal(window.rebornForestRewards.supports({id:'ash-0',kind:'wolf',ash:true}),false);
 assert.equal(window.rebornForestRewards.supports({id:'live-wolf-testing',kind:'wolf',liveSummon:true}),false);
 await window.rebornForestRewards.claim({id:'wolf-0',kind:'wolf'});
 await new Promise(r=>setImmediate(r));
 assert.equal(calls[0].p_claim_id,calls[1].p_claim_id);
 assert.equal(JSON.parse(storage.get(key))[0].quantity,30);
 window.rebornInventory=null; // simulate reload before ACK recovery
 await window.rebornForestRewards.reconcile();
 assert.equal(JSON.parse(storage.get(key))[0].quantity,30);
 assert.equal(JSON.parse(storage.get(key))[1].receipts[0][1],true);
 window.rebornCharacterId='some-other';
 assert.equal(window.rebornApplyForestReceipt('hero',{claim:'other',item:'leather',quantity:10}),false);
 console.log('Forest reward retry, receipt recovery, inventory migration and deduplication passed');
})().catch(e=>{console.error(e);process.exit(1)});