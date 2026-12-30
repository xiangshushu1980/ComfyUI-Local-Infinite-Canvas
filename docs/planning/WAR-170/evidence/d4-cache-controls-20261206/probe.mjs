import {mkdtemp,cp,readFile,writeFile,symlink,rm,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {homedir,tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const repo='/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204';
const {persistentEncryption}=await import(pathToFileURL(join(repo,'scripts/canvas-siwc/persistent-encryption.mjs')));
const src=join(homedir(),'.local/share/canvas-lab/siwc-ws-v1/devkit');
const root=await mkdtemp(join(tmpdir(),'war170-cache-controls-'));
let client;
const records=[];
try {
 const local=join(root,'packages/local'),dist=join(local,'dist');await mkdir(local,{recursive:true});
 await cp(join(src,'packages/local/dist'),dist,{recursive:true});
 await cp(join(src,'packages/local/package.json'),join(local,'package.json'));
 await symlink(join(src,'node_modules'),join(root,'node_modules'),'dir');
 const raw=join(dist,'raw-responses.js');let text=await readFile(raw,'utf8');
 if(!text.includes('"prompt_cache_key"]'))throw Error('validator anchor missing');
 text=text.replace('"prompt_cache_key"]','"prompt_cache_key", "prompt_cache_options"]');await writeFile(raw,text);
 const {createChatGPT}=await import(pathToFileURL(join(dist,'index.js')));
 const storageDir=join(homedir(),'.local/state/canvas-lab/siwc');
 const {encryption}=await persistentEncryption(storageDir);
 client=createChatGPT({appName:'Canvas Lab',appId:'canvas-lab-siwc-preview',redirectPort:17483,storageDir,credentialEncryption:encryption});
 const session=await client.getSession();console.log('SESSION',session.status,session.sharing);if(session.status!=='connected'||!session.sharing)throw Error('Normal sign-in needed');
 const sr=join(repo,'plugins/canvas-lab-director/skills/script-skill');
 const prefix='技术测试：只回复用户所要求的代号，不调用工具，不修改作品。\n'+await readFile(join(sr,'AGENTS.md'),'utf8')+'\n'+await readFile(join(sr,'SKILL.md'),'utf8')+'\n'+Array.from({length:70},(_,i)=>'测试资料 '+i+'：固定前缀资料，仅用于检验缓存，不包含实际项目内容。').join('\n');
 const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
 const commonTools=[{type:'namespace',name:'cache_probe',description:'Synthetic technical probe',tools:[{type:'function',name:'lookup',description:'Read fictional code',parameters:{type:'object',properties:{key:{type:'string'}},required:['key'],additionalProperties:false},strict:true}]}];
 console.log('PREFIX',hash(prefix),'TOOLS',hash(commonTools),'chars',prefix.length);
 async function run(label,opts={},explicit=false,transport='http',model='gpt-6-luna',prompt=label){
  const input=[{role:'developer',content:explicit?[{type:'input_text',text:prefix,prompt_cache_breakpoint:{mode:'explicit',ttl:'12h'}}]:prefix},{role:'user',content:'只回复代号 CACHE-'+prompt}];
  const body={model,input,store:false,stream:true,tools:commonTools,reasoning:{effort:'medium'},...opts};
  let completed,requestError;
  const start=Date.now();
  try {
   const settings={body,sessionKey:hash(['cache-probe',label]),signal:AbortSignal.timeout(30000),onEvent:async e=>{if(e.type==='response.completed')completed=e.response;}};
   if(transport==='ws')await client.streamWsResponse(settings);else await client.streamRawResponse(settings);
  }catch(e){requestError={name:e.name,code:e.code,status:e.status,message:String(e.message).slice(0,400)}}
  const record={label,model,transport,explicit,options:opts,elapsedMs:Date.now()-start,id:completed?.id,returnedModel:completed?.model,serviceTier:completed?.service_tier,usage:completed?.usage,diagnostics:completed?.prompt_cache_diagnostics,error:requestError};
  records.push(record);console.log('RESULT',JSON.stringify(record));await writeFile(new URL('./results.json',import.meta.url),JSON.stringify(records,null,2)+'\n');return record;
 }
 const a=await run('A_default');
 const b=await run('B_diagnostic', {prompt_cache_options:{comparison_response_id:a.id}});
 const c=await run('C_ttl_30m',{prompt_cache_options:{mode:'implicit',ttl:'30m'}});
 const d=await run('D_explicit_12h',{prompt_cache_options:{mode:'explicit',ttl:'30m'}},true);
 if(d.id){
   await run('E_explicit_cross_chat',{prompt_cache_options:{mode:'explicit',ttl:'30m',comparison_response_id:d.id}},true);
   await run('F_explicit_cross_ws',{prompt_cache_options:{mode:'explicit',ttl:'30m',comparison_response_id:d.id}},true,'ws');
 }
 if(!d.id||!c.id||!b.id){
   await run('G_sol_options',{prompt_cache_options:{mode:'explicit',ttl:'30m'}},true,'http','gpt-6.2-sol');
 }
 console.log('DONE',records.length);
}finally{client?.closeWsResponses();await rm(root,{recursive:true,force:true});}
