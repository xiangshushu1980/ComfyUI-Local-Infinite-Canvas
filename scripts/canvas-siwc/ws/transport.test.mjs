import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=process.env.SIWC_DEPENDENCY_ROOT;if(!root)throw Error('Set SIWC_DEPENDENCY_ROOT to a prepared WS runtime');
const {chooseDelta,config,outputMatches}=await import(pathToFileURL(join(root,'devkit/packages/local/dist/ws-context.js')));
const {createWsTransport}=await import(pathToFileURL(join(root,'devkit/packages/local/dist/ws-transport.js')));
const u=text=>({role:'user',content:text});
const a=text=>({role:'assistant',content:text});
const raw=text=>({type:'message',id:'msg_1',role:'assistant',status:'completed',content:[{type:'output_text',text,annotations:[]}]});
const b=(input,extra={})=>({model:'gpt-6-luna',store:false,stream:true,input,...extra});
const state={id:'resp_1',input:[u('first')],output:[raw('answer')],config:config(b([]))};
test('exact canonical prefix and known Provider projection',()=>{
 assert.deepEqual(chooseDelta(state,b([u('first'),a('answer'),u('next')])),{previous_response_id:'resp_1',input:[u('next')]});
 assert.equal(chooseDelta(state,b([u('changed'),a('answer'),u('next')])),null);
 assert.equal(chooseDelta(state,b([u('first'),a('different'),u('next')])),null);
 assert.equal(chooseDelta(state,b([u('first'),a('answer'),u('next')],{instructions:'changed'})),null);
 assert.equal(chooseDelta(state,b([u('first'),a('answer')])),null);
 assert.equal(outputMatches({...raw('answer'),unknown:true},a('answer')),false);
 assert.equal(outputMatches({...raw('answer'),content:[{type:'output_text',text:'answer',annotations:[{type:'x'}]}]},a('answer')),false);
});
test('reasoning and function calls require exact substantive fields',()=>{
 const r={type:'reasoning',id:'r1',encrypted_content:'enc',summary:[]};
 assert.equal(outputMatches({...r,status:'completed'},r),true);
 assert.equal(outputMatches(r,{...r,encrypted_content:'different'}),false);
 assert.equal(outputMatches(r,{...r,summary:[{type:'summary_text',text:'new'}]}),false);
 const f={type:'function_call',call_id:'c1',name:'lookup',namespace:'canvas_1',arguments:'{"key":"blue"}'};
 assert.equal(outputMatches({...f,id:'fc_1',status:'completed'},f),true);
 assert.equal(outputMatches(f,{...f,arguments:'{"key":"red"}'}),false);
 assert.equal(outputMatches(f,{...f,namespace:'canvas_2'}),false);
});
class Socket extends EventEmitter{
 constructor(mode='ok'){super();this.mode=mode;this.socket=new EventEmitter();this.socket.readyState=1;this.sent=[];}
 send(wire){this.sent.push(wire);queueMicrotask(()=>{
  if(this.mode==='early-error'){this.emit('error',Error('failed'));return}
  this.emit('event',{type:'response.created'});
  if(this.mode==='hang')return;
  if(this.mode==='late-error'){setImmediate(()=>this.emit('error',Error('failed')));return}
  this.emit('event',{type:'response.output_text.delta',delta:'answer'});
  this.emit('event',{type:'response.completed',response:{id:'resp_'+this.sent.length,output:[raw('answer')],usage:{input_tokens:5,input_tokens_details:{cached_tokens:0}}}});
 })}
 close(){this.socket.readyState=3;this.emit('close')}
}
function fixture(modes=[]){
 const sockets=[],http=[],httpAffinities=[],events=[],logs=[];
 const t=createWsTransport({openSocket:affinity=>{const s=new Socket(modes.shift());s.affinity=affinity;sockets.push(s);return s},httpStream:async(token,{body,onEvent,affinity})=>{http.push(body);httpAffinities.push(affinity);await onEvent({type:'response.completed'})},log:e=>logs.push(e)});
 const run=(body,sessionKey='main',signal=new AbortController().signal,token='fake-token',onEvent=e=>events.push(e),affinity)=>t.run(token,{body,sessionKey,signal,onEvent,affinity});
 return {t,sockets,http,httpAffinities,events,logs,run};
}
test('same session deltas; independent sessions and changed canonical history go full',async()=>{
 const f=fixture();try{
 await f.run(b([u('first')]));
 await f.run(b([u('first'),a('answer'),u('next')]));
 assert.equal(f.sockets.length,1);assert.equal(f.sockets[0].sent[1].previous_response_id,'resp_1');
 assert.deepEqual(f.sockets[0].sent[1].input,[u('next')]);
 await f.run(b([u('first'),a('answer'),u('fork')]),'side');
 assert.equal(f.sockets.length,2);assert.equal(f.sockets[1].sent[0].previous_response_id,undefined);
 await f.run(b([u('replacement')]));
 assert.equal(f.sockets.length,3);assert.equal(f.sockets[0].socket.readyState,3);
 }finally{f.t.closeAll()}
});
test('token rotation invalidates old socket; closeAll and next request recover full',async()=>{
 const f=fixture();try{
 await f.run(b([u('first')]));
 await f.run(b([u('first'),a('answer'),u('next')]),'main',new AbortController().signal,'rotated-token');
 assert.equal(f.sockets.length,2);assert.equal(f.sockets[1].sent[0].previous_response_id,undefined);
 f.t.closeAll();await f.run(b([u('first'),a('answer'),u('next')]));
 assert.equal(f.sockets.length,3);assert.equal(f.sockets[2].sent[0].previous_response_id,undefined);
 }finally{f.t.closeAll()}
});
test('early failure falls back to exact original full body',async()=>{
 const f=fixture(['early-error']);try{
 const body=b([u('first')]);await f.run(body);
 assert.deepEqual(f.http,[body]);assert.equal(f.sockets[0].socket.readyState,3);
 assert.equal(f.logs.some(x=>x.kind==='http-fallback'),true);
 }finally{f.t.closeAll()}
});
test('failure after first exposed event never replays or retries',async()=>{
 const f=fixture(['late-error']);try{
 await assert.rejects(f.run(b([u('first')])),/interrupted/i);
 assert.equal(f.http.length,0);assert.equal(f.events[0].type,'response.created');
 assert.equal(f.logs.some(x=>x.kind==='ws-interrupted'),true);
 }finally{f.t.closeAll()}
});
test('abort after emission closes socket without fallback',async()=>{
 const f=fixture(['hang']);const ctrl=new AbortController();try{
 await assert.rejects(f.run(b([u('first')]),'main',ctrl.signal,'fake-token',()=>ctrl.abort()));
 assert.equal(f.http.length,0);assert.equal(f.sockets[0].socket.readyState,3);
 }finally{f.t.closeAll()}
});
test('concurrent separate sessions; busy same session uses HTTP and does not share chain',async()=>{
 const f=fixture(['hang','ok']);const ctrl=new AbortController();try{
 const first=f.run(b([u('first')]),'main',ctrl.signal);
 await new Promise(r=>setImmediate(r));
 await f.run(b([u('independent')]),'side');
 await f.run(b([u('same session busy')]),'main');
 assert.equal(f.http.length,1);assert.equal(f.sockets.length,2);
 ctrl.abort();await assert.rejects(first);assert.equal(f.sockets[0].socket.readyState,3);
 }finally{ctrl.abort();f.t.closeAll()}
});

test('shared cache affinity never shares response chain; changing affinity reopens; HTTP fallback keeps affinity',async()=>{
 const f=fixture(['ok','ok','ok','early-error']);const affinity='test-affinity',other='different-affinity';
 const run=(body,key,aff)=>f.run(body,key,new AbortController().signal,'fake-token',undefined,aff);
 try{
   await run(b([u('main')]),'main',affinity);
   await run(b([u('side')]),'side',affinity);
   assert.equal(f.sockets.length,2);
   assert.deepEqual(f.sockets.map(s=>s.affinity),[affinity,affinity]);
   assert.equal(f.sockets[1].sent[0].previous_response_id,undefined);
   await run(b([u('main'),a('answer'),u('next')]),'main',affinity);
   assert.equal(f.sockets[0].sent[1].previous_response_id,'resp_1');
   const changed=b([u('main'),a('answer'),u('next'),a('answer'),u('later')]);
   await run(changed,'main',other);
   assert.equal(f.sockets[0].socket.readyState,3);
   assert.equal(f.sockets[2].affinity,other);
   assert.equal(f.sockets[2].sent[0].previous_response_id,undefined);
   const retry=b([u('retry')]);
   await run(retry,'retry',affinity);
   assert.deepEqual(f.http,[retry]);assert.deepEqual(f.httpAffinities,[affinity]);
 }finally{f.t.closeAll()}
});
