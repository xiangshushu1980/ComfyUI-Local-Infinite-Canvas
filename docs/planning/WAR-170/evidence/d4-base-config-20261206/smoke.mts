import assert from 'node:assert/strict';
import {readFile,writeFile,cp,mkdir,mkdtemp,rm,chmod} from 'node:fs/promises';
import {createHash,randomBytes} from 'node:crypto';
import {homedir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {FsStorage} from '/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/server/src/storage/fs-storage.ts';
import {startLocalServer} from '/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/server/src/index.ts';
import {DirectorRuntime} from '/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-service/runtime.ts';
import {nativeTextExecutor} from '/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-service/professional-text.ts';
import {createDirectorReadServer} from '/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/ai-director/src/director-service/read-http.ts';
import {professionalSkillFiles} from '/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204/packages/server/src/models/professional-skill-files.ts';
const repo='/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204',prod='/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/human-acceptance-20261202',E=dirname(fileURLToPath(import.meta.url)),root=await mkdtemp(join(tmpdir(),'war170-cache-')),ws=join(root,'workspace'),story=join(root,'story'),id='war170-e1-last-letter',otherId='war170-base-config-other-work',base='http://127.0.0.1:17587',ep='http://127.0.0.1:17588';
const sha=(x:string)=>createHash('sha256').update(x).digest('hex');
const out=async(n:string,v:any)=>writeFile(join(E,n+'.json'),JSON.stringify(v,null,2)+'\n');
const proof:any={head:execFileSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8'}).trim(),testOnly:true,cases:{},pageErrors:[]};
let runtime:any,host:any,domain:any,browser:any,bridge:any,client:any;
try{
 await mkdir(story,{recursive:true,mode:0o700});
 const orig=join(prod,'stories/war170-e1-story');
 execFileSync('python3',['-c','import sqlite3,sys; a=sqlite3.connect("file:"+sys.argv[1]+"?mode=ro",uri=True); b=sqlite3.connect(sys.argv[2]); a.backup(b); b.close(); a.close()',join(orig,'domain.sqlite'),join(story,'domain.sqlite')]);
 for(const f of ['blobs','director-scope.json'])await cp(join(orig,f),join(story,f),{recursive:true});
 const cfg=JSON.parse(await readFile(join(story,'director-scope.json'),'utf8'));
 runtime=new DirectorRuntime(story,{projectId:cfg.projectId,canvasId:cfg.canvasId,sceneId:cfg.sceneId},'python3',undefined,{professional:true,professionalText:nativeTextExecutor(base),workflowRunner:cfg.workflowRunner});
 const source=runtime.readScriptSource(),initial=runtime.latestScriptCandidate();assert.equal(source.ref,'S@1');
 proof.before={sourceSha:source.sha256,knowledge:initial.ref,knowledgeSha:initial.sha256};
 await out('baseline',proof.before);
 const storage=await FsStorage.open(ws);
 const row=JSON.parse(await readFile(join(prod,'workspace/projects',id+'.json'),'utf8'));
 const project={...row.value,title:row.value.title};
 await storage.save('projects',id,project,'d4-test');
 await storage.save('projects',otherId,{...project,id:otherId,title:'独立缓存验证作品',nodes:[],connections:[]},'d4-test');
 // Only reuse the existing local subscription channel in the ephemeral private workspace; never log it.
 const chan=JSON.parse(await readFile(join(prod,'workspace/private/channels/channels.json'),'utf8'));
 await storage.save('privateChannels','channels',chan.value,'d4-test');
 await storage.save('privateConfig','plugin-manager',{enabled:{'canvas-lab-director':true,'multi-format-renderer':true}},'d4-test');
 await storage.close();
 for(const p of ['canvas-lab-director','multi-format-renderer']){
   const dest=join(ws,'plugins',p);await mkdir(dest,{recursive:true});for(const f of ['package.json','plugin.json','dist'])await cp(join(repo,'plugins',p,f),join(dest,f),{recursive:true});
 }
 const data=join(ws,'plugins/data/canvas-lab-director');await mkdir(data,{recursive:true});
 const key='directorReadConnection';await writeFile(join(data,sha(key)+'.json'),JSON.stringify({key,value:{endpoint:ep}}));
 domain=createDirectorReadServer({token:'',localPersonal:true,origin:'http://canvas.localhost',lookup:(x:string)=>x===id?runtime:undefined,operator:{owner:'',reviewer:'',lookup:(x:string)=>x===id?runtime:undefined}});
 // Test-local alias only: production host uses its normal canvas.localhost origin.
 domain.prependListener('request',(req:any,res:any)=>{if(req.headers.origin===base){req.headers.origin='http://canvas.localhost';const set=res.setHeader.bind(res);res.setHeader=(name:string,value:any)=>set(name,name.toLowerCase()==='access-control-allow-origin'?base:value);}});
 domain.listen(17588,'127.0.0.1');await once(domain,'listening');
 const skillRoot=join(root,'role-config'),dir=join(skillRoot,'skills/script-skill');
 await mkdir(dir,{recursive:true});
 await cp(join(repo,'plugins/canvas-lab-director/skills/script-skill'),dir,{recursive:true});
 const agentsFile=join(dir,'AGENTS.md'),agentsMarkdown=await readFile(agentsFile,'utf8');
 const load=professionalSkillFiles(skillRoot);


 // Production bridge, with a probe-only local pool namespace. No change to production chats.
 const originalFetch=globalThis.fetch.bind(globalThis),seen:any[]=[];
 let label='';
 globalThis.fetch=async(input:any,init:any)=>{
   const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url);
   if(url.origin==='http://127.0.0.1:17390'&&url.pathname.endsWith('/responses')&&typeof init?.body==='string'){
     const body=JSON.parse(init.body),headers=new Headers(init.headers);
     const affinity=headers.get('x-canvas-siwc-affinity'),local=headers.get('x-canvas-siwc-session');
     assert.ok(affinity&&local);assert.match(affinity,/^[0-9a-f-]{36}$/);assert.match(local,/^[0-9a-f]{64}$/);
     const record={label,mode:process.env.SIWC_WS_MODE,affinityEnabled:process.env.SIWC_CACHE_AFFINITY!=='off',affinitySha:sha(affinity),localSha:sha(local),inputItems:body.input.length,toolsSha:sha(JSON.stringify(body.tools)),developerSha:sha(JSON.stringify(body.input[0])),workSha:sha(JSON.stringify(body.input[1])),inputShas:body.input.map((v:any)=>sha(JSON.stringify(v))),cacheKey:!!body.prompt_cache_key};
     seen.push(record);await out('wire',seen);console.log('WIRE',JSON.stringify(record));
     headers.set('x-canvas-siwc-session',sha('base-config-probe-20261206:'+local));
     return originalFetch(input,{...init,headers});
   }
   return originalFetch(input,init);
 };
 host=await startLocalServer({dataDirectory:ws,port:17587,web:{directory:join(repo,'apps/cli/dist/ui')},directorTextSkillLoader:load,directorEndpoint:ep});
 const get=async(path:string)=>{const r=await fetch(base+path);if(!r.ok)throw Error(path+' '+r.status);return r.json();};
 const post=async(path:string,input:any)=>{const r=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)});if(!r.ok)throw Error(path+' '+r.status+' '+(await r.text()).slice(0,500));return r.json();};
 const main=await post('/api/models/director-agents/spawn',{projectId:id,role:'script',model:'gpt-6-luna'});
 proof.model=main.model;console.log('READY',base,main.model,initial.ref);

 const readRun=(thread:string,projectId:string)=>get('/api/models/director-text/'+projectId+'/'+thread);
 const prefix=(a:string[],b:string[])=>{let i=0;while(i<Math.min(a.length,b.length)&&a[i]===b[i])i++;return i};
 const snap=()=>({source:runtime.readScriptSource().sha256,latest:runtime.latestScriptCandidate()?.sha256,entries:runtime.knowledgeCatalog().entries,decisions:runtime.knowledgeCatalog().decisions});
 const before=JSON.stringify(snap());
 const records:any[]=[];
 async function turn(name:string,prompt:string,thread=main.threadId,expected:string,projectId=id){
  label=name;
  const started=new Date().toISOString(),t=Date.now();
  const sub=await post('/api/models/director-agents/chat',{projectId,threadId:thread,prompt,allowCanvas:false});
  let state:any;
  for(let i=0;i<160;i++){await new Promise(r=>setTimeout(r,500));state=await readRun(thread,projectId);if(state.runId===sub.runId&&state.status!=='running')break;}
  assert.equal(state?.runId,sub.runId);assert.equal(state.status,'completed',state.error);
  const arc=(await get('/api/storage/chats/'+thread)).value;
  const answer=arc.items.filter((x:any)=>x.role==='assistant').at(-1)?.text?.trim();assert.equal(answer,expected,name);
  const record={label,started,elapsedMs:Date.now()-t,usage:state.usage,groupId:state.groupId,runId:state.runId,skillSha:state.loadedSkillSha,baseConfigHash:state.baseConfigHash,previousBaseConfigHash:state.previousBaseConfigHash,contextMessages:arc.contextMessages?.length};
  records.push(record);await out('results',records);
  console.log('RESULT',JSON.stringify({label,started,elapsedMs:record.elapsedMs,baseConfigHash:state.baseConfigHash,previousBaseConfigHash:state.previousBaseConfigHash,input:state.usage.inputTokens,cached:state.usage.cacheReadTokens,steps:state.usage.steps.map((x:any)=>({input:x.inputTokens,cached:x.cacheReadTokens,tools:x.toolsCalled,items:x.request?.inputShas?.length}))}));
  return state;
 }
 async function replace(state:any,projectId=id){const v=await post('/api/models/director-agents/manage',{projectId,threadId:state.threadId,expectedRunId:state.runId,action:'replace'});assert.equal(v.status,'idle');return v;}
 const ask='【仅技术验收，不调用工具、不写作品、不调整画布】请只根据本会话历史，回复最后一次设置的代号；没有代号就回复 NONE，只回复代号。';
 const p='【仅技术验收，不调用工具、不写作品、不调整画布】';
 let a=await turn('main-init',p+'将 BLUE-13 作为本会话测试代号，只回复 BLUE-13。',main.threadId,'BLUE-13');
 assert.equal(a.baseConfigHash,main.baseConfigHash);
 const side=await post('/api/models/director-agents/spawn',{projectId:id,role:'script',parentThreadId:main.threadId});
 assert.equal(side.baseConfigHash,a.baseConfigHash);
 const mainArchive=(await get('/api/storage/chats/'+main.threadId)).value;
 const sideArchive=(await get('/api/storage/chats/'+side.threadId)).value;
 assert.deepEqual(mainArchive.contextMessages,sideArchive.contextMessages);
 await turn('side-inherit',ask,side.threadId,'BLUE-13');
 await turn('side-set',p+'将 RED-29 作为本会话新测试代号，只回复 RED-29。',side.threadId,'RED-29');
 a=await turn('main-recall',ask,main.threadId,'BLUE-13');
 const newA=await replace(a);assert.equal(newA.baseConfigHash,a.baseConfigHash);
 a=await turn('main-new',ask,main.threadId,'NONE');
 const other=await post('/api/models/director-agents/spawn',{projectId:otherId,role:'script',model:'gpt-6-luna'});
 assert.equal(other.baseConfigHash,a.baseConfigHash);
 let otherDone=await turn('other-work',ask,other.threadId,'NONE',otherId);
 assert.equal(otherDone.baseConfigHash,a.baseConfigHash);
 // Edit only the test-copy role handoff file, not the production role file.
 await writeFile(agentsFile,agentsMarkdown+'\n\n<!-- Base configuration verification revision B; no change to role or work rules. -->\n');
 const v2=await replace(a);
 assert.notEqual(v2.baseConfigHash,a.baseConfigHash);assert.equal(v2.skillSha,a.skillSha);
 const changed=await turn('version-new',ask,main.threadId,'NONE');
 assert.equal(changed.baseConfigHash,v2.baseConfigHash);
 const v2Other=await replace(otherDone,otherId);
 assert.equal(v2Other.baseConfigHash,v2.baseConfigHash);
 otherDone=await turn('version-other-work',ask,other.threadId,'NONE',otherId);
 assert.equal(otherDone.baseConfigHash,v2.baseConfigHash);
 const first=seen.filter(x=>!x.label.startsWith('version')),second=seen.filter(x=>x.label.startsWith('version'));
 assert.equal(new Set(first.map(x=>x.affinitySha)).size,1);
 assert.equal(new Set(second.map(x=>x.affinitySha)).size,1);
 assert.notEqual(first[0].affinitySha,second[0].affinitySha);
 assert.equal(new Set(seen.map(x=>x.toolsSha)).size,1);
 assert.equal(new Set(first.map(x=>x.developerSha)).size,1);
 assert.equal(new Set(second.map(x=>x.developerSha)).size,1);
 assert.notEqual(first[0].developerSha,second[0].developerSha);
 assert.notEqual(first.find(x=>x.label==='other-work').workSha,first[0].workSha);
 assert.notEqual(first.find(x=>x.label==='other-work').localSha,first[0].localSha);
 assert.notEqual(first.find(x=>x.label==='side-inherit').localSha,first[0].localSha);
 assert.equal(first.find(x=>x.label==='main-new').localSha,first[0].localSha);
 assert.ok(seen.every(x=>!x.cacheKey));
 proof.baseConfigHashes=[a.baseConfigHash,v2.baseConfigHash];proof.sameTools=true;proof.crossWorkBase=true;proof.forkInherited=true;
 proof.wire=seen;proof.isolatedChat=true;
 const reqs=records.map(r=>r.usage.steps[0].request);
 const comparisons=reqs.slice(1).map((r,i)=>({label:records[i+1].label,toolsSame:r.toolsSha===reqs[0].toolsSha,settingsSame:r.settingsSha===reqs[0].settingsSha,instructionsSame:r.instructionsSha===reqs[0].instructionsSha,prefix:prefix(reqs[0].inputShas,r.inputShas),oldItems:reqs[0].inputShas.length,newItems:r.inputShas.length}));
 proof.comparisons=comparisons;proof.businessUnchanged=JSON.stringify(snap())===before;assert.ok(proof.businessUnchanged);console.log('COMPARISONS',JSON.stringify(comparisons));console.log('BUSINESS_UNCHANGED',proof.businessUnchanged);console.log('DONE');
} catch(e:any){proof.error=e.stack??String(e);console.error(proof.error);process.exitCode=1;} finally{await out('progress',proof);await host?.close();if(bridge){bridge.server.closeAllConnections();await new Promise<void>(r=>bridge.server.close(()=>r()));}client?.closeWsResponses();if(domain){domain.closeAllConnections();await new Promise<void>(r=>domain.close(()=>r()));}await runtime?.stop();await rm(root,{recursive:true,force:true});}
