import {mkdtemp,cp,readFile,writeFile,symlink,rm,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {homedir,tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
const repo='/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204';
const {persistentEncryption}=await import(pathToFileURL(join(repo,'scripts/canvas-siwc/persistent-encryption.mjs')));
const src=join(homedir(),'.local/share/canvas-lab/siwc-ws-v1/devkit');
const root=await mkdtemp(join(tmpdir(),'war170-affinity-'));
const capture='/tmp/war170-session-affinity-body-20261206.json';
let client;
const records=[];const phase=process.argv[2];assert.ok(['phase1','phase2'].includes(phase));const stateFile='/tmp/war170-affinity-recovery-state-20261206.json';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
function replaceOne(s,from,to){assert.equal(s.split(from).length,2,'patch anchor '+from);return s.replace(from,to)}
try{
 const saved=phase==='phase2'?JSON.parse(await readFile(stateFile,'utf8')):null;const base=saved?saved.base:JSON.parse(await readFile(capture,'utf8'));await rm(capture,{force:true});assert.equal(base.input.length,3);
 const prefix=base.input.slice(0,-1);console.log('BASE',JSON.stringify({model:base.model,prefix:prefix.map(hash),toolsSha:hash(base.tools),settingsSha:hash({...base,input:undefined,tools:undefined}),freshConnections:true}));
 const local=join(root,'packages/local'),dist=join(local,'dist');await mkdir(local,{recursive:true});
 await cp(join(src,'packages/local/dist'),dist,{recursive:true});
 await cp(join(src,'packages/local/package.json'),join(local,'package.json'));
 await symlink(join(src,'node_modules'),join(root,'node_modules'),'dir');
 const raw=join(dist,'raw-responses.js');
 let s=await readFile(raw,'utf8');
 s=replaceOne(s,'headers: { accept: "text/event-stream" }','headers: { accept: "text/event-stream", ...(options.affinity ? {"session-id":options.affinity}: {}) }');
 await writeFile(raw,s);
 const wsp=join(dist,'ws-transport.js');s=await readFile(wsp,'utf8');
 s=replaceOne(s,'function create(token){','function create(token,affinity){');
 s=replaceOne(s,'return new ResponsesWS(client);','return new ResponsesWS(client,affinity?{headers:{"session-id":affinity}}:undefined);');
 s=replaceOne(s,'async function connect(key,token,fp,signal){','async function connect(key,token,fp,signal,affinity){');
 s=replaceOne(s,'openSocket?openSocket():create(token)','openSocket?openSocket():create(token,affinity)');
 s=replaceOne(s,'async function run(token,{body,sessionKey,signal,onEvent})','async function run(token,{body,sessionKey,signal,onEvent,affinity})');
 assert.equal(s.split('connect(sessionKey,token,fp,signal)').length,3);s=s.replaceAll('connect(sessionKey,token,fp,signal)','connect(sessionKey,token,fp,signal,affinity)');
 assert.equal(s.split('{body,onEvent},signal').length,3);s=s.replaceAll('{body,onEvent},signal','{body,onEvent,affinity},signal');
 // Log only the actual presence/match of an outgoing custom header, never auth or identifiers.
 s=replaceOne(s,"emit({kind:'ws-open',ms:Math.round(performance.now()-started)});","emit({kind:'ws-open',ms:Math.round(performance.now()-started),affinityHeader:!!affinity});");
 await writeFile(wsp,s);
 const {createChatGPT}=await import(pathToFileURL(join(dist,'index.js')));
 const storageDir=join(homedir(),'.local/state/canvas-lab/siwc');const {encryption}=await persistentEncryption(storageDir);
 client=createChatGPT({appName:'Canvas Lab',appId:'canvas-lab-siwc-preview',redirectPort:17483,storageDir,credentialEncryption:encryption});
 const session=await client.getSession();console.log('SESSION',session.status,session.sharing);assert.equal(session.status,'connected');assert.ok(session.sharing);

 delete base.prompt_cache_key;
 const evidence=new URL('./'+phase+'-results.json',import.meta.url);
 const freshInput=(message)=>[...structuredClone(prefix),user(message)];
 const user=message=>{const u=structuredClone(base.input.at(-1));if(typeof u.content==='string')u.content=message;else if(Array.isArray(u.content)&&typeof u.content[0]?.text==='string')u.content[0].text=message;else throw Error('unexpected user input');return u};
 const code=()=>randomUUID().slice(0,8).toUpperCase();
 const id=()=>randomUUID();
 const settingsHash=hash({...base,input:undefined,tools:undefined});
 const talk='【纯技术缓存与会话隔离测试，不调用工具、不保存或修改作品】';
 const recall=talk+'只根据本对话中最后一次【设置分支代号】消息，逐字回复该代号；如果本对话没有设置分支代号，回复 NONE。只回复代号，不解释。';
 const set=x=>talk+'【设置分支代号】'+x+'。只回复 '+x+'，以后根据本对话记录回忆。';
 function markedPrefix(marker){
  const v=structuredClone(prefix),m=v[0];const tag='【独立冷前缀技术标识 '+marker+'】\n';
  if(typeof m.content==='string')m.content=tag+m.content;else m.content[0].text=tag+m.content[0].text;
  return v;
 }
 async function turn(label,input,affinity,local,expected,close=false){
   const start=Date.now();let completed,err;
   const body={...base,input};const sessionKey=hash(['recovery-local-v1',local]);
   const opt={body,sessionKey,affinity,signal:AbortSignal.timeout(30000),onEvent:async e=>{if(e.type==='response.completed')completed=e.response}};
   try{await client.streamWsResponse(opt)}catch(e){err={name:e.name,code:e.code,status:e.status,message:String(e.message).slice(0,150)}}
   const answer=completed?.output?.filter(o=>o.type==='message').flatMap(o=>o.content??[]).filter(c=>c.type==='output_text').map(c=>c.text).join('').trim()??'';
   const record={label,phase,pid:process.pid,started:new Date(start).toISOString(),elapsedMs:Date.now()-start,affinity:!!affinity,affinitySha:affinity?hash(affinity):null,localSha:hash(local),inputItems:input.length,inputShas:input.map(hash),toolsSha:hash(base.tools),settingsHash,input:completed?.usage?.input_tokens,cached:completed?.usage?.input_tokens_details?.cached_tokens,write:completed?.usage?.input_tokens_details?.cache_write_tokens,outputTypes:completed?.output?.map(o=>o.type),expected,match:answer===expected,error:err,answerLength:answer.length};
   records.push(record);console.log('RESULT',JSON.stringify(record));await writeFile(evidence,JSON.stringify(records,null,2)+'\n');
   if(close)client.closeWsResponses();
   assert.ok(completed,label+' no completion');if(!label.startsWith('cold-'))assert.equal(answer,expected,label+' response mismatch');
   return [...input,...structuredClone(completed.output)];
 }
 console.log('PHASE',phase,'PID',process.pid);
 if(phase==='phase1'){
   // Two blocks, each has independently marked cold prefixes. Same tools may still cache across blocks.
   for(let b=1;b<=2;b++){
     const groups=['fixed','rotating','none'].map(g=>({g,aff:id(),p:markedPrefix(id())}));
     for(let i=1;i<=3;i++){
       const order=groups.slice((i+b)%3).concat(groups.slice(0,(i+b)%3));
       for(const g of order){
         const a=g.g==='fixed'?g.aff:g.g==='rotating'?id():undefined;
         const c='OK';
         await turn('cold-'+b+'-'+g.g+'-'+i,[...structuredClone(g.p),user(talk+'测试编号 '+b+'-'+i+'-'+g.g+'。只回复 OK。')],a,id(),c,true);
       }
     }
   }
   const aff=id(),shared='MAPLE-57',aCode='BLUE-13',bCode='RED-29',cCode='FIR-731';
   const parent=await turn('parent-init',freshInput(talk+'这是分支共同父会话。请记住共同代号 '+shared+'，只回复 '+shared),aff,'parent',shared,true);
   let a=await turn('A-init',[...parent,user(set(aCode))],aff,'A',aCode);
   let b=await turn('B-init',[...parent,user(set(bCode))],aff,'B',bCode);
   let c=await turn('C-control-init',[...parent,user(set(cCode))],undefined,'C',cCode);
   a=await turn('A-warm',[...a,user(recall)],aff,'A',aCode);
   b=await turn('B-warm',[...b,user(recall)],aff,'B',bCode);
   c=await turn('C-control-warm',[...c,user(recall)],undefined,'C',cCode);
   const t=Date.now();console.log('IDLE_START',new Date(t).toISOString());await new Promise(r=>setTimeout(r,125000));console.log('IDLE_END',JSON.stringify({elapsedMs:Date.now()-t,time:new Date().toISOString()}));
   // All three connections naturally expire; no requests during the interval.
   a=await turn('A-after-idle',[...a,user(recall)],aff,'A',aCode);
   c=await turn('C-control-after-idle',[...c,user(recall)],undefined,'C',cCode);
   b=await turn('B-after-idle',[...b,user(recall)],aff,'B',bCode);
   await turn('fresh-no-branch-state',freshInput(recall),aff,'fresh', 'NONE');
   await writeFile(stateFile,JSON.stringify({base,aff,a,b,c,parent,aCode,bCode,cCode,shared,pid:process.pid,finishedAt:Date.now()}),{mode:0o600,flag:'wx'});
 } else {
   assert.notEqual(saved.pid,process.pid);
   console.log('RESTART',JSON.stringify({previousPid:saved.pid,newPid:process.pid,gapMs:Date.now()-saved.finishedAt,affinitySha:hash(saved.aff)}));
   await turn('A-restart',[...saved.a,user(recall)],saved.aff,'A',saved.aCode);
   await turn('C-control-restart',[...saved.c,user(recall)],undefined,'C',saved.cCode);
   await turn('B-restart',[...saved.b,user(recall)],saved.aff,'B',saved.bCode);
   const newCode='OAK-842';
   const branch=await turn('new-fork-restart',[...saved.parent,user(set(newCode))],saved.aff,'D',newCode);
   await turn('new-fork-follow',[...branch,user(recall)],saved.aff,'D',newCode);
   await turn('fresh-restart-no-state',freshInput(recall),saved.aff,'F','NONE');
 }
 console.log('DONE',phase,records.length);
}finally{client?.closeWsResponses();await rm(root,{recursive:true,force:true});await rm(capture,{force:true});if(phase==='phase2')await rm(stateFile,{force:true});}
