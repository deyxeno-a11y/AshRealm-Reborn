const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
(async()=>{
 const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
 const script=html.includes('/* Server-backed character experience')?html.split('/* Server-backed character experience (phase 1). */')[1].split('</script>')[0]:html;
 const window={rebornCharacterId:'hero'};
 const badge={},fill={style:{}},label={},bar={querySelector:s=>s==='i'?fill:label,setAttribute(){}};
 const document={getElementById:()=>badge,querySelector:()=>bar,body:{classList:{contains:()=>true}}};
 const localStorage={getItem:()=>JSON.stringify({token:'test'})};
 const calls=[];let story=0, xp=0, lost=true;
 const fetch=async(url,opts)=>{
 const b=JSON.parse(opts.body);calls.push(b);
 if(b.p_action==='get')return {ok:true,json:async()=>({level:1,xp})};
 if(b.p_action==='quest'){
  const n=Number(b.p_claim_id.split(':')[1]);if(n===story+1){story=n;xp+=10;if(lost){lost=false;throw Error('response lost after commit')}}
  return {ok:true,json:async()=>({level:1,xp,gained:0})};
 }
 throw Error('unexpected request');
 };
 vm.runInNewContext(script,{window,document,localStorage,fetch,AbortSignal,console,setTimeout:fn=>{fn()}});
 await window.rebornProgressEnter('hero',1);
 assert.deepEqual(await Promise.all([window.rebornQuestExperience(1),window.rebornQuestExperience(2)]),[true,true]);
 assert.deepEqual(calls.filter(x=>x.p_action==='quest').map(x=>x.p_claim_id),['story:1','story:1','story:2']);
 assert.equal(xp,20);assert.equal(bar.title,'20 / 89 EXP');
 console.log('progress retry and quest serialization passed');
})().catch(e=>{console.error(e);process.exit(1)});