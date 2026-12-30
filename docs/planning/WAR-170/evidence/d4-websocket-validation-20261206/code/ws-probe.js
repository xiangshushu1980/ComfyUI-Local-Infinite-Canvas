import OpenAI from 'openai';
import {ResponsesWS} from 'openai/resources/responses/ws';
import {getWebSocketEventBytes} from 'openai/resources/responses/ws-base';
import {appendFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
const log=(x)=>{const row={ts:new Date().toISOString(),...x};appendFileSync('evidence/events.jsonl',JSON.stringify(row)+'\n');console.log(JSON.stringify(row))};
const model='gpt-6-luna';
const msg=(role,content)=>({role,content});
const base={model,store:false,reasoning:{effort:'medium'},include:['reasoning.encrypted_content']};
const prefix=Array.from({length:200},(_,i)=>'Record '+i+': a fictional archive entry about harmless geological samples, classification and alphabetical order.').join('\n');
const prompt=(nonce)=>[msg('developer','Respond briefly. This is a synthetic experiment. '+nonce+'\n'+prefix),msg('user','Remember the code FIR-731. Reply exactly READY.')];
const check=(label,ok,extra={})=>log({kind:'assertion',label,ok,...extra});
const errInfo=e=>({code:e?.error?.error?.code??e?.error?.code??e?.code??'unknown',httpStatus:e?.status??e?.error?.status??null,message:String(e?.message??'error').slice(0,240)});
function textOf(r){return (r?.output??[]).flatMap(x=>x.type==='message'?x.content??[]:[]).filter(x=>x.type==='output_text').map(x=>x.text).join('')}
function stats(r){const u=r?.usage??{};return {input:u.input_tokens??null,cached:u.input_tokens_details?.cached_tokens??null,output:u.output_tokens??null,text:textOf(r),id:r?.id??null}}
export async function runWebSocketProbe(accessToken,signal){
 const api=new OpenAI({apiKey:accessToken,baseURL:'https://api.openai.com/v1',organization:null,project:null,logLevel:'off',maxRetries:0,fetchOptions:{redirect:'error'}});
 const sockets=new Set();
 async function connection(label){
   const start=performance.now();const ws=new ResponsesWS(api);sockets.add(ws);
   const active=new Map();let opened=false;
   const fail=(p,e)=>{clearTimeout(p.timer);active.delete(p.lane);p.reject(e)};
   ws.on('error',e=>{const info=errInfo(e);const lane=e.error?.stream_id;log({kind:'ws-error',label,lane,...info});for(const p of [...active.values()])if(!lane||p.lane===lane)fail(p,e)});
   ws.on('close',(code)=>{log({kind:'ws-close',label,code});for(const p of [...active.values()])fail(p,Error('socket closed'))});
   ws.on('event',e=>{
     const p=active.get(e.stream_id??(active.size===1?[...active.keys()][0]:''));if(!p)return;
     p.rx+=getWebSocketEventBytes(e); if(e.type==='response.in_progress')p.started=true;
     if(e.type==='response.output_text.delta'&&p.first===null)p.first=performance.now()-p.t;
     if(e.type==='response.completed'){clearTimeout(p.timer);active.delete(p.lane);const r=e.response;log({kind:'response',transport:'ws',label:p.label,lane:p.lane,tx:p.tx,rx:p.rx,ttft:p.first,ms:performance.now()-p.t,...stats(r)});p.resolve(r)}
     if(['response.failed','response.incomplete'].includes(e.type))fail(p,Error(e.type+':'+(e.response?.error?.code??'unknown')));
   });
   await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('handshake timeout')),20000);ws.socket.on('open',()=>{opened=true;clearTimeout(timer);resolve()});ws.on('error',e=>{if(!opened){clearTimeout(timer);reject(e)}});ws.on('close',()=>{if(!opened){clearTimeout(timer);reject(Error('closed before open'))}})});
   log({kind:'handshake',label,ms:performance.now()-start});
   return {ws,send(label,lane,input,prev=null,extra={}){
     const body={type:'response.create',...base,input,...(prev?{previous_response_id:prev}:{}),...extra};
     return new Promise((resolve,reject)=>{const p={label,lane,t:performance.now(),tx:Buffer.byteLength(JSON.stringify(body)),rx:0,first:null,started:false,resolve,reject};p.timer=setTimeout(()=>fail(p,Error('response timeout')),60000);active.set(lane,p);ws.send(body)})
   },started(lane){return active.get(lane)?.started===true},close(){ws.close()}};
 }
 async function http(label,input,extra={}){
   const body={...base,stream:true,input,...extra};const t=performance.now();let first=null,rx=0,r;
   const stream=await api.responses.create(body,{signal});
   for await(const e of stream){rx+=Buffer.byteLength(JSON.stringify(e));if(e.type==='response.output_text.delta'&&first===null)first=performance.now()-t;if(e.type==='response.completed')r=e.response;if(['response.failed','response.incomplete','error'].includes(e.type))throw Error(e.type)}
   if(!r)throw Error('no completed response');
   log({kind:'response',transport:'http',label,tx:Buffer.byteLength(JSON.stringify(body)),rx,ttft:first,ms:performance.now()-t,...stats(r)});return r;
 }
 const stages=async(label,fn)=>{try{await fn();log({kind:'stage',label,status:'completed'})}catch(e){log({kind:'stage',label,status:'failed',...errInfo(e)})}};
 let c,r1,r2,side,main;
 const input=prompt('WS-LAB-'+Date.now());
 const q=msg('user','What was the code? Reply only with the code.');
 try{
   await stages('W1',async()=>{c=await connection('W1');r1=await c.send('W1','main',input);check('W1 READY',textOf(r1).includes('READY'))});
   if(!r1){log({kind:'blocked',reason:'W1 not completed; dependent WS tests unavailable'});return}
   await stages('W2',async()=>{r2=await c.send('W2','main',[q],r1.id);check('W2 memory',textOf(r2).includes('FIR-731'))});
   if(r2) await stages('W3-alternative',async()=>{
     // Native stream_id was rejected in the first experiment. Independently authenticated
     // socket, test parent id rejection then replay canonical archive.
     const invalidFork=await connection('W3-invalid-cross-ref');
     let crossRejected=false;
     try{await invalidFork.send('W3-cross-socket-ref','side',[msg('user','Reply READY.')],r2.id)}catch(e){crossRejected=true;log({kind:'cross-socket-ref-error',...errInfo(e)})}
     check('W3 cross socket reference rejected',crossRejected);invalidFork.close();
     const fork=await connection('W3-side-replay-fresh');
     const forkInput=[...input,...r1.output,q,...r2.output,msg('user','In this branch replace the code with SIDE-842. Reply READY.')];
     side=await fork.send('W3-fork-replay','side',forkInput);
     main=await c.send('W3-main','main',[q],r2.id);
     const next=await fork.send('W3-side','side',[q],side.id);
     check('W3 main isolated',textOf(main).includes('FIR-731')&&!textOf(main).includes('SIDE-842'));check('W3 side isolated',textOf(next).includes('SIDE-842'));fork.close();
   });
   if(process.env.PROBE_FOCUS!=='recovery') await stages('W4-alternative',async()=>{
     const tools=[{type:'namespace',name:'probe',description:'Pure fictional lookup',tools:[{type:'function',name:'lookup',description:'Returns a synthetic code',parameters:{type:'object',properties:{key:{type:'string'}},required:['key'],additionalProperties:false},strict:true}]}];
     const otherSocket=await connection('W4-other');
     const toolSocket=await connection('W4-tools');
     const [first,other]=await Promise.all([toolSocket.send('W4-call','tools',[msg('user','Use probe.lookup with key blue. After receiving its result, use probe.lookup with key red. Report both codes.')],null,{tools,parallel_tool_calls:false}),otherSocket.send('W4-parallel','other',[msg('user','Reply only PARALLEL.')])]);
     let t=first;check('W4 other',textOf(other).includes('PARALLEL'));
     let count=0,rounds=0;
     for(let i=0;i<4;i++){const calls=t.output.filter(x=>x.type==='function_call');if(!calls.length)break;rounds++;count+=calls.length;t=await toolSocket.send('W4-tool-result-'+i,'tools',calls.map(x=>({type:'function_call_output',call_id:x.call_id,output:JSON.stringify({code:JSON.parse(x.arguments).key==='blue'?'BLUE-13':'RED-29'})})),t.id,{tools,parallel_tool_calls:false})}
     check('W4 tool chain',count>=2&&rounds>=2&&textOf(t).includes('BLUE-13')&&textOf(t).includes('RED-29'),{count,rounds});
     otherSocket.close();toolSocket.close();
   });
   if(process.env.PROBE_FOCUS!=='recovery') await stages('W5',async()=>{
     // Counterbalanced transport order, unique synthetic prefix per pair. JSON payload, not TLS wire bytes.
     for(const order of [['http','ws'],['ws','http']]){
       const id=order.join('-');const p=prompt('COMPARE-'+id+'-'+Date.now());
       for(const kind of order){
         if(kind==='http'){const r=await http('W5-'+id+'-http-1',p);const h=await http('W5-'+id+'-http-2',[...p,...r.output,q]);check('W5 HTTP memory '+id,textOf(h).includes('FIR-731'))}
         else{const r=await c.send('W5-'+id+'-ws-1','cmp-'+id,p);const h=await c.send('W5-'+id+'-ws-2','cmp-'+id,[q],r.id);check('W5 WS memory '+id,textOf(h).includes('FIR-731'))}
       }
     }
   });
   await stages('W6',async()=>{
     c.close();const stale=await connection('W6-invalid-old-id');
     let rejected=false;try{await stale.send('W6-stale','recover',[q],r1.id)}catch(e){rejected=true;log({kind:'expected-stale-error',...errInfo(e)})}
     check('W6 stale ID rejected',rejected);stale.close();
     const fresh=await connection('W6-replay-fresh');
     const recovered=await fresh.send('W6-replay','recover',[...input,...r1.output,q]);
     check('W6 replay memory',textOf(recovered).includes('FIR-731'));
     // Simulate a real disconnect while a new request is active. Do not commit unfinished output.
     const inflight=fresh.send('W6-interrupted','recover',[msg('user','Produce a long numbered list of 200 fictional rocks.')],recovered.id);
     const observed=inflight.then(()=>false,()=>true);
     const deadline=performance.now()+5000;
     while(!fresh.started('recover')&&performance.now()<deadline)await new Promise(r=>setTimeout(r,20));
     const started=fresh.started('recover');fresh.close();
     check('W6 in-flight interrupted',started&&await observed,{started});
     const resumed=await connection('W6-after-interruption');
     const rr=await resumed.send('W6-replay-after-interruption','recover',[...input,...r1.output,q,...recovered.output,q]);
     check('W6 complete history restored',textOf(rr).includes('FIR-731'));
     const more=await resumed.send('W6-resumed-delta','recover',[q],rr.id);
     check('W6 resumed delta',textOf(more).includes('FIR-731'));resumed.close();
   });
 }finally{for(const ws of sockets)ws.close()}
}
