const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
(async()=>{
 let now=10000,playing=true;const timers=[],calls=[],sockets=[];let configRefresh=0;
 class Socket {constructor(url){this.url=url;this.readyState=0;this.sent=[];sockets.push(this)}send(x){this.sent.push(JSON.parse(x))}close(){this.readyState=3}open(){this.readyState=1;this.onopen()}message(x){this.onmessage({data:JSON.stringify(x)})}}
 const window={rebornCharacterId:'hero',rebornWorldLocal:{zone:'forest',x:100,y:100,dir:1,moving:false},rebornLiveUpdates:{refresh(){configRefresh++}},addEventListener(){}};
 const document={hidden:false,body:{classList:{contains:()=>playing}},addEventListener(){},getElementById:()=>({hidden:true})};
 const localStorage={getItem:()=>JSON.stringify({token:'test'})};
 const fetch=async(url,opts)=>{assert.equal(opts.headers['Content-Profile'],'public');assert.equal(opts.headers['Accept-Profile'],'public');calls.push({url,body:JSON.parse(opts.body)});return {ok:true,json:async()=>({ok:true,players:[{id:'other',x:11,y:21}]})}};
 vm.runInNewContext(fs.readFileSync(process.argv[2]||'world-sync.js','utf8'),{window,document,localStorage,WebSocket:Socket,navigator:{onLine:true},fetch,AbortSignal,performance:{now:()=>0},requestAnimationFrame(){},setInterval:fn=>timers.push(fn),setTimeout,console,Date:{now:()=>now}});
 const tick=timers[0];await tick();assert.equal(calls.length,1);assert.ok(calls[0].url.endsWith('reborn_world_sync'));
 const socket=sockets[0];socket.open();assert.equal(socket.sent.length,2);
 for(const msg of socket.sent){assert.equal(msg.event,'phx_join');assert.equal(msg.payload.config.postgres_changes[0].table,'reborn_realtime_hints');socket.message({event:'phx_reply',topic:msg.topic,ref:msg.ref,payload:{status:'ok'}});socket.message({event:'system',topic:msg.topic,payload:{extension:'postgres_changes',status:'ok'}})}
 assert.equal(window.rebornRealtimeStatus,'connected');now+=500;await tick();assert.ok(calls.at(-1).url.endsWith('reborn_world_roster'));assert.equal(configRefresh,1);
 const zone='realtime:reborn-world:forest';
 now+=500;socket.message({topic:zone,event:'postgres_changes',payload:{data:{table:'reborn_realtime_hints',record:{topic:'reborn-world:forest',revision:2}}}});await tick();assert.ok(calls.at(-1).url.endsWith('reborn_world_roster'));assert.equal(calls.at(-1).body.p_x,undefined);
 window.rebornWorldLocal.x+=20;now+=400;await tick();assert.ok(calls.at(-1).url.endsWith('reborn_world_sync'));
 socket.onclose();assert.equal(window.rebornRealtimeStatus,'polling');now+=1600;await tick();assert.ok(calls.at(-1).url.endsWith('reborn_world_sync'));
 window.rebornWorldLocal.x+=20;now+=800;const priorWrites=calls.length;await tick();assert.equal(calls.length,priorWrites+1);assert.ok(calls.at(-1).url.endsWith('reborn_world_sync'));
 playing=false;await tick();assert.equal(window.rebornRemoteActors.length,0);
 console.log('realtime hints, authenticated reads, movement and fallback passed');
})().catch(e=>{console.error(e);process.exit(1)});