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
const records=[];
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
function replaceOne(s,from,to){assert.equal(s.split(from).length,2,'patch anchor '+from);return s.replace(from,to)}
try{
 const base=JSON.parse(await readFile(capture,'utf8'));await rm(capture,{force:true});assert.equal(base.input.length,3);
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
 const groups=['H-A','W-A','H-B','W-B','H-C','W-C','H-D','W-D'];
 const affinityIds=Object.fromEntries(groups.map(g=>[g,randomUUID()]));
 const keyIds=Object.fromEntries(groups.map(g=>[g,randomUUID()]));
 // All groups share the same complete prefix; interleave rotating order to reduce time bias.
 for(let i=0;i<10;i++){
   const order=groups.slice(i%8).concat(groups.slice(0,i%8));if(i%2)order.reverse();
   for(const g of order){
     const mode=g[0]==='H'?'http':'ws',variant=g.slice(2),useKey=['B','D'].includes(variant),useAffinity=['C','D'].includes(variant);
     const body=structuredClone(base);const tail=body.input.at(-1);const prompt='【仅技术验收，不调用工具，不修改作品】只回复代号 AFF-'+g+'-'+String(i+1).padStart(2,'0');
     if(typeof tail.content==='string')tail.content=prompt;
     else if(Array.isArray(tail.content)&&typeof tail.content[0]?.text==='string')tail.content[0].text=prompt;
     else throw Error('unexpected user message format');
     delete body.prompt_cache_key;if(useKey)body.prompt_cache_key=keyIds[g];
     assert.deepEqual(body.input.slice(0,-1),prefix);
     let completed,err;const start=Date.now();
     const options={body,sessionKey:hash(['independent',g,i,randomUUID()]),affinity:useAffinity?affinityIds[g]:undefined,signal:AbortSignal.timeout(30000),onEvent:async e=>{if(e.type==='response.completed')completed=e.response;}};
     try{if(mode==='ws')await client.streamWsResponse(options);else await client.streamRawResponse(options)}
     catch(e){err={name:e.name,code:e.code,status:e.status,message:String(e.message).slice(0,200)}}
     finally{client.closeWsResponses();}
     const record={group:g,round:i+1,mode,useKey,useAffinity,elapsedMs:Date.now()-start,input:completed?.usage?.input_tokens,cached:completed?.usage?.input_tokens_details?.cached_tokens,write:completed?.usage?.input_tokens_details?.cache_write_tokens,error:err};
     records.push(record);console.log('RESULT',JSON.stringify(record));await writeFile(new URL('./results.json',import.meta.url),JSON.stringify(records,null,2)+'\n');
   }
   const summary=groups.map(g=>{const a=records.filter(r=>r.group===g&&!r.error);return [g,a.filter(r=>r.cached>0).length,a.length,a.reduce((n,r)=>n+(r.cached||0),0),a.reduce((n,r)=>n+(r.input||0),0)]});console.log('ROUND',i+1,JSON.stringify(summary));
 }
 console.log('DONE',records.length);
}finally{client?.closeWsResponses();await rm(root,{recursive:true,force:true});await rm(capture,{force:true});}
