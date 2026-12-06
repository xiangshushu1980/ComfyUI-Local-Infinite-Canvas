import OpenAI from 'openai';
import {ResponsesWS} from 'openai/resources/responses/ws';
import {getWebSocketEventBytes} from 'openai/resources/responses/ws-base';
import {ChatGPTError} from './errors.js';
import {streamRawResponse,validateRawRequest} from './raw-responses.js';
import {chooseDelta,config,authFingerprint} from './ws-context.js';
export function createWsTransport({maxConnections=4,idleMs=120000,maxAgeMs=25*60000,openSocket,httpStream=streamRawResponse,log=()=>{}}={}){
 const pool=new Map();const busy=new Set();
 const emit=x=>{try{log(x)}catch{}};
 const dispose=(key,entry=pool.get(key))=>{if(!entry)return;if(pool.get(key)===entry)pool.delete(key);clearTimeout(entry.timer);entry.state=null;try{entry.ws.close()}catch{}};
 const expire=(key,entry)=>{clearTimeout(entry.timer);entry.timer=setTimeout(()=>{if(!busy.has(key))dispose(key,entry)},idleMs);entry.timer.unref?.()};
 const closeAll=()=>{for(const [k,e] of pool)dispose(k,e)};
 const failure=()=>new ChatGPTError('stream_interrupted','WebSocket response interrupted.',true);
 function create(token,affinity){
   const client=new OpenAI({apiKey:token,baseURL:'https://api.openai.com/v1',organization:null,project:null,logLevel:'off',maxRetries:0,fetchOptions:{redirect:'error'}});
   return new ResponsesWS(client,affinity?{headers:{'session-id':affinity}}:undefined);
 }
 async function connect(key,token,fp,signal,affinity){
   if(pool.size>=maxConnections){const idle=[...pool].find(([k])=>!busy.has(k));if(idle)dispose(...idle);else throw failure()}
   const started=performance.now();
   const ws=openSocket?openSocket(affinity):create(token,affinity);const entry={ws,fp,affinity,created:Date.now(),state:null};
   pool.set(key,entry);
   ws.on('error',()=>{if(!busy.has(key))dispose(key,entry)});
   ws.on('close',()=>{if(pool.get(key)===entry){pool.delete(key);clearTimeout(entry.timer);entry.state=null}});
   await new Promise((resolve,reject)=>{
     let done=false;const finish=(failureValue)=>{if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',abort);ws.socket.off('open',open);ws.off('error',err);ws.off('close',closed);failureValue?reject(failureValue):resolve()};
     const open=()=>finish();const err=()=>finish(failure());const closed=()=>finish(failure());const abort=()=>finish(signal.reason??failure());
     const timer=setTimeout(err,10000);
     ws.socket.on('open',open);ws.on('error',err);ws.on('close',closed);signal.addEventListener('abort',abort,{once:true});
     if(signal.aborted)abort();else if(ws.socket.readyState===1)open();
   }).catch(e=>{dispose(key,entry);throw e});
   emit({kind:'ws-open',ms:Math.round(performance.now()-started),affinityHeader:!!affinity});return entry;
 }
 async function request(entry,wire,signal,onEvent){
   let rx=0,first=null;const start=performance.now();
   return new Promise((resolve,reject)=>{
     let done=false,chain=Promise.resolve(),terminal=false;const ws=entry.ws;
     const cleanup=()=>{clearTimeout(timer);signal.removeEventListener('abort',abort);ws.off('event',event);ws.off('error',err);ws.off('close',closed)};
     const finish=(e,r)=>{if(done)return;done=true;cleanup();e?reject(e):resolve({r,rx,first,ms:performance.now()-start})};
     const err=()=>finish(failure());const closed=()=>{if(!terminal)finish(failure())};const abort=()=>finish(signal.reason??failure());
     const timer=setTimeout(err,180000);
     const event=e=>{
       if(done||terminal)return;
       rx+=getWebSocketEventBytes(e);
       if(first===null&&e.type==='response.output_text.delta')first=performance.now()-start;
       if(['response.failed','response.incomplete','error'].includes(e.type)){terminal=true;finish(failure());return}
       if(e.type==='response.completed')terminal=true;
       chain=chain.then(async()=>{if(done)return;signal.throwIfAborted();await onEvent(e);if(e.type==='response.completed')finish(null,e.response)}).catch(finish);
     };
     ws.on('event',event);ws.on('error',err);ws.on('close',closed);signal.addEventListener('abort',abort,{once:true});
     if(signal.aborted)abort();else try{ws.send(wire)}catch(e){finish(e)}
   });
 }
 async function run(token,{body,sessionKey,signal,onEvent,affinity}){
   validateRawRequest(body);signal.throwIfAborted();
   if(!sessionKey||busy.has(sessionKey))return httpStream(token,{body,onEvent,affinity},signal);
   busy.add(sessionKey);let emitted=false;
   try{
     const fp=authFingerprint(token);let entry=pool.get(sessionKey);
     if(entry&&(entry.fp!==fp||entry.affinity!==affinity||Date.now()-entry.created>=maxAgeMs||entry.ws.socket.readyState!==1)){dispose(sessionKey,entry);entry=null}
     if(!entry)entry=await connect(sessionKey,token,fp,signal,affinity);
     clearTimeout(entry.timer);
     const delta=chooseDelta(entry.state,body);
     // If the canonical history differs, use a new connection instead of trusting a stale response chain.
     if(!delta&&entry.state){dispose(sessionKey,entry);entry=await connect(sessionKey,token,fp,signal,affinity)}
     const wire={type:'response.create',...config(body),...(delta??{input:body.input})};
     const result=await request(entry,wire,signal,async e=>{emitted=true;await onEvent(e)});
     const r=result.r;
     entry.state=typeof r?.id==='string'&&Array.isArray(r.output)?{id:r.id,input:structuredClone(body.input),output:structuredClone(r.output),config:structuredClone(config(body))}:null;
     expire(sessionKey,entry);
     emit({kind:'ws-completed',mode:delta?'delta':'full',tx:Buffer.byteLength(JSON.stringify(wire)),rx:result.rx,ttft:result.first,ms:result.ms,input:r?.usage?.input_tokens??null,cached:r?.usage?.input_tokens_details?.cached_tokens??null});
   }catch(e){
     dispose(sessionKey);signal.throwIfAborted();
     if(emitted){emit({kind:'ws-interrupted',fallback:false});throw e}
     emit({kind:'http-fallback',reason:'ws-before-first-event'});
     // Full canonical input only. Once any event is exposed, never replay automatically.
     await httpStream(token,{body,onEvent,affinity},signal);
   }finally{busy.delete(sessionKey)}
 }
 return {run,closeAll};
}
