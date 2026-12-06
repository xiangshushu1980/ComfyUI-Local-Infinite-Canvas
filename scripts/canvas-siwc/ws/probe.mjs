import {persistentEncryption} from '../persistent-encryption.mjs';
import {createBridge} from '../bridge.mjs';
import {createHash,randomBytes} from 'node:crypto';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=process.env.SIWC_DEPENDENCY_ROOT;if(!root)throw Error('Set SIWC_DEPENDENCY_ROOT to prepared WS runtime');
const {createChatGPT}=await import(pathToFileURL(join(root,'devkit/packages/local/dist/index.js')));
const req=createRequire(new URL('../../../packages/server/package.json',import.meta.url));
const {ToolLoopAgent,tool,stepCountIs}=await import(pathToFileURL(req.resolve('ai')));
const {createOpenAI}=await import(pathToFileURL(req.resolve('@ai-sdk/openai')));
const {z}=await import(pathToFileURL(req.resolve('zod')));
const storageDir=join(homedir(),'.local/state/canvas-lab/siwc');
const {encryption}=await persistentEncryption(storageDir);
const client=createChatGPT({appName:'Canvas Lab',appId:'canvas-lab-siwc-preview',redirectPort:17483,storageDir,credentialEncryption:encryption});
const localSecret=randomBytes(32).toString('hex');
const port=17481;
const b=createBridge({client,localSecret,port,isReady:()=>true});await b.listen();
const keys=Object.fromEntries(['main','side','http'].map(s=>[s,createHash('sha256').update('isolated-'+s).digest('hex')]));
const instructions='This is a synthetic technical probe. Reply briefly. Never use tools unless requested. '+Array.from({length:120},(_,i)=>'Record '+i+': fictional archive, stable context, no real business data.').join('\n');
let calls=0;
const tools={probe_lookup:tool({description:'Returns a fictional code for a supplied key.',inputSchema:z.object({key:z.string()}),providerOptions:{openai:{namespace:{name:'canvas_1',description:'Current canvas tools'}}},execute:async({key})=>{calls++;return {key,code:key==='blue'?'BLUE-13':'RED-29'}}})};
const context={main:[],side:[]};
async function turn(key,prompt,contextList,enable=true){
 const agent=new ToolLoopAgent({model:createOpenAI({baseURL:'http://127.0.0.1:'+port+'/v1',apiKey:localSecret,headers:enable?{'x-canvas-siwc-session':keys[key]}:{}}).responses('gpt-6-luna'),instructions,tools,providerOptions:{openai:{store:false,forceReasoning:true,systemMessageMode:'developer',reasoningEffort:'medium',reasoningSummary:'detailed'}},stopWhen:stepCountIs(5),toolCallConcurrency:1,maxRetries:0,include:{requestBody:true},onError:()=>{}});
 const messages=[...contextList,{role:'user',content:prompt}];
 const result=await agent.stream({messages,abortSignal:AbortSignal.timeout(90000)});
 for await(const e of result.fullStream){if(e.type==='error')throw e.error}
 const text=await result.text;const response=await result.responseMessages;const steps=await result.steps;
 console.log('TURN '+JSON.stringify({key,text,steps:steps.length,calls,usage:steps.map(x=>({input:x.usage.inputTokens,cached:x.usage.raw?.input_tokens_details?.cached_tokens??null,output:x.usage.outputTokens})),finish:await result.finishReason}));
 return {text,history:[...messages,...response]};
}
try{
 const m=await turn('main','Remember this exact conversation code FIR-731; do not call any tool; reply READY.',[]);assert.match(m.text,/READY/);
 const f=await turn('main','Recall the code from the previous user message, not a lookup. Do not call any tool. Reply code only.',m.history);assert.match(f.text,/FIR-731/);
 const s=await turn('side','In this branch replace the conversation code with SIDE-842. Do not call any tool. Reply READY.',f.history);assert.match(s.text,/READY/);
 const [main,side]=await Promise.all([turn('main','Recall the code from the previous user message, not a lookup. Do not call any tool. Reply code only.',f.history),turn('side','Recall the code from the previous user message, not a lookup. Do not call any tool. Reply code only.',s.history)]);
 assert.match(main.text,/FIR-731/);assert.match(side.text,/SIDE-842/);
 const toolResult=await turn('main','Use probe_lookup for blue, then after its result for red. Return both codes.',main.history);
 assert.match(toolResult.text,/BLUE-13/);assert.match(toolResult.text,/RED-29/);assert.equal(calls,2);
 client.closeWsResponses();
 const recovery=await turn('main','Recall the original code FIR format from conversation history, not the lookup tool. Do not call any tool.',toolResult.history);assert.match(recovery.text,/FIR-731/);
 const h=await turn('http','Do not call any tool. Reply HTTP-OK.',[],false);assert.match(h.text,/HTTP-OK/);
 console.log('REAL_PROVIDER_PASS');
}catch(e){console.log('REAL_PROVIDER_FAIL '+JSON.stringify({name:e?.name,status:e?.statusCode,code:e?.code,message:String(e?.message).slice(0,200)}));process.exitCode=1}
finally{client.closeWsResponses();await new Promise(r=>b.server.close(r));}
