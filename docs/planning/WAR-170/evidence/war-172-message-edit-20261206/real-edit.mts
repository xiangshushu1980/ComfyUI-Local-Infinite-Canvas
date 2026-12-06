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
import {FsStorage} from '/home/sean/projects/canvas-lab-worktrees/war-172-message-edit-20261206/packages/server/src/storage/fs-storage.ts';
import {startLocalServer} from '/home/sean/projects/canvas-lab-worktrees/war-172-message-edit-20261206/packages/server/src/index.ts';
import {DirectorRuntime} from '/home/sean/projects/canvas-lab-worktrees/war-172-message-edit-20261206/packages/ai-director/src/director-service/runtime.ts';
import {nativeTextExecutor} from '/home/sean/projects/canvas-lab-worktrees/war-172-message-edit-20261206/packages/ai-director/src/director-service/professional-text.ts';
import {createDirectorReadServer} from '/home/sean/projects/canvas-lab-worktrees/war-172-message-edit-20261206/packages/ai-director/src/director-service/read-http.ts';
import {professionalSkillFiles} from '/home/sean/projects/canvas-lab-worktrees/war-172-message-edit-20261206/packages/server/src/models/professional-skill-files.ts';
const repo='/home/sean/projects/canvas-lab-worktrees/war-172-message-edit-20261206',prod='/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/human-acceptance-20261202',E=dirname(fileURLToPath(import.meta.url)),root=await mkdtemp(join(tmpdir(),'war172-edit-')),ws=join(root,'workspace'),story=join(root,'story'),id='war170-e1-last-letter',otherId='war170-base-config-other-work',base='http://127.0.0.1:17597',ep='http://127.0.0.1:17598';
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
 domain=createDirectorReadServer({token:'',localPersonal:true,origin:'http://canvas.localhost',lookup:(x:string)=>x===id?runtime:undefined,operator:{owner:'',reviewer:'',lookup:(x:string)=>x===id?runtime:undefined}});
 // Test-local alias only: production host uses its normal canvas.localhost origin.
 domain.prependListener('request',(req:any,res:any)=>{if(req.headers.origin===base){req.headers.origin='http://canvas.localhost';const set=res.setHeader.bind(res);res.setHeader=(name:string,value:any)=>set(name,name.toLowerCase()==='access-control-allow-origin'?base:value);}});
 domain.listen(17598,'127.0.0.1');await once(domain,'listening');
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
     headers.set('x-canvas-siwc-session',sha('message-edit-probe-20261206:'+local));
     return originalFetch(input,{...init,headers});
   }
   return originalFetch(input,init);
 };
 host=await startLocalServer({dataDirectory:ws,port:17597,web:{directory:join(repo,'apps/cli/ui/dist')},directorTextSkillLoader:load,directorEndpoint:ep,skipThirdPartyPlugins:true});
 const get=async(path:string)=>{const r=await fetch(base+path);if(!r.ok)throw Error(path+' '+r.status);return r.json();};
 const post=async(path:string,input:any)=>{const r=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)});if(!r.ok)throw Error(path+' '+r.status+' '+(await r.text()).slice(0,500));return r.json();};
 const main=await post('/api/models/director-agents/spawn',{projectId:id,role:'script',model:'gpt-6-luna'});
 proof.model=main.model;console.log('READY',base,main.model,initial.ref);

 const readRun=(thread:string,projectId:string)=>get('/api/models/director-text/'+projectId+'/'+thread);
 const prefix=(a:string[],b:string[])=>{let i=0;while(i<Math.min(a.length,b.length)&&a[i]===b[i])i++;return i};
 const snap=()=>({source:runtime.readScriptSource().sha256,latest:runtime.latestScriptCandidate()?.sha256,entries:runtime.knowledgeCatalog().entries,decisions:runtime.knowledgeCatalog().decisions});
 const before=JSON.stringify(snap());
 const records:any[]=[];
 async function turn(name:string,prompt:string,thread=main.threadId,expected:string,projectId=id,edit?:any,viaUI=false){
  label=name;
  const started=new Date().toISOString(),t=Date.now();
  let sub:any;
  if(viaUI){
    const prev=await readRun(thread,projectId);
    await page.getByRole('button',{name:'编辑消息',exact:true}).nth(edit.index).click();
    await page.getByRole('textbox',{name:'编辑历史消息'}).fill(prompt);
    await page.getByRole('button',{name:'保存并重新生成',exact:true}).click();
    for(let i=0;i<80;i++){sub=await readRun(thread,projectId);if(sub.runId!==prev.runId)break;await new Promise(r=>setTimeout(r,250));}
    assert.notEqual(sub.runId,prev.runId);
  }else sub=await post('/api/models/director-agents/chat',{projectId,threadId:thread,prompt,allowCanvas:false,...(edit?{expectedRunId:edit.runId,edit:{itemId:edit.itemId,updatedAt:edit.updatedAt}}:{})});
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
 const p='【仅技术验收，不调用工具、不写作品、不调整画布】';
 const ask=p+'请只根据本会话历史，回复最后一次设置的代号；没有代号就回复 NONE，只回复代号。';
 const archive=async()=> (await get('/api/storage/chats/'+main.threadId)).value;
 const switchTo=async(branchId:string)=>{const r=await readRun(main.threadId,id),a=await archive();return post('/api/models/director-agents/branch',{projectId:id,threadId:main.threadId,expectedRunId:r.runId,updatedAt:a.updatedAt,branchId});};
 let a=await turn('main-init',p+'将 BLUE-13 作为测试代号，只回复 BLUE-13。',main.threadId,'BLUE-13');
 a=await turn('main-set',p+'将 GREEN-27 作为新的测试代号，只回复 GREEN-27。',main.threadId,'GREEN-27');
 a=await turn('main-recall',ask,main.threadId,'GREEN-27');
 const original=await archive(),users=original.items.filter((x:any)=>x.role==='user');
 assert.equal(users.length,3);assert.ok(users.every((x:any)=>x.modelBoundary));
 const {chromium}=createRequire(import.meta.url)('/home/sean/.npm/_npx/e41f203b7505f1fb/node_modules/playwright');
 browser=await chromium.launch({headless:true,executablePath:'/home/sean/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',args:['--disable-gpu','--disable-background-networking','--no-first-run','--disable-dev-shm-usage']});
 let page=await browser.newPage({viewport:{width:1600,height:1000}});page.on('pageerror',(e:Error)=>proof.pageErrors.push(e.message));
 await page.goto(base+'/canvas/'+id);await page.getByRole('button',{name:'打开 剧本 Agent',exact:true}).click({timeout:20000});
 await page.getByRole('button',{name:'编辑消息',exact:true}).first().waitFor({timeout:20000});
 assert.equal(await page.getByRole('button',{name:'编辑消息',exact:true}).count(),3);
 a=await turn('edit-recent',ask+'请直接输出答案。',main.threadId,'GREEN-27',id,{index:2},true);
 const recent=await archive();assert.deepEqual(recent.contextMessages.slice(0,users[2].modelBoundary.context),original.contextMessages.slice(0,users[2].modelBoundary.context));
 assert.deepEqual(recent.branches[0].contextMessages,original.contextMessages);
 const originalId=recent.branches[0].id;
 await page.getByLabel('对话分支').waitFor({timeout:20000});
 await page.getByLabel('对话分支').selectOption(originalId);
 for(let i=0;i<40&&(await archive()).activeBranch.id!==originalId;i++)await new Promise(r=>setTimeout(r,250));
 const restored=await archive();assert.equal(restored.activeBranch.id,originalId);
 assert.deepEqual(restored.contextMessages,original.contextMessages);
 await page.getByText(ask,{exact:true}).waitFor({timeout:20000});
 a=await turn('edit-earlier',p+'将 RED-29 作为新的测试代号，只回复 RED-29。',main.threadId,'RED-29',id,{index:1},true);
 const early=await archive();assert.deepEqual(early.contextMessages.slice(0,users[1].modelBoundary.context),original.contextMessages.slice(0,users[1].modelBoundary.context));
 assert.equal(early.branches.length,2);assert.ok(!JSON.stringify(early.contextMessages).includes('GREEN-27'));
 await page.getByText('RED-29',{exact:true}).waitFor({timeout:20000});
 await page.screenshot({path:join(E,'edited-branch.png')});
 await page.reload();await page.getByRole('button',{name:'打开 剧本 Agent',exact:true}).click({timeout:20000});await page.getByLabel('对话分支').waitFor({timeout:20000});
 assert.equal(await page.getByLabel('对话分支').inputValue(),early.activeBranch.id);
 await page.getByLabel('对话分支').selectOption(originalId);
 for(let i=0;i<40&&(await archive()).activeBranch.id!==originalId;i++)await new Promise(r=>setTimeout(r,250));
 assert.deepEqual((await archive()).contextMessages,original.contextMessages);
 await page.getByText(ask,{exact:true}).waitFor({timeout:20000});
 await page.screenshot({path:join(E,'original-restored.png')});
 a=await turn('restore-recall',ask,main.threadId,'GREEN-27');
 const old=await archive();
 a=await turn('edit-first',p+'将 YELLOW-41 作为测试代号，只回复 YELLOW-41。',main.threadId,'YELLOW-41',id,{runId:a.runId,itemId:users[0].id,updatedAt:old.updatedAt});
 const first=await archive();assert.deepEqual(first.contextMessages.slice(0,users[0].modelBoundary.context),original.contextMessages.slice(0,users[0].modelBoundary.context));
 assert.equal(first.branches.length,3);assert.ok(!JSON.stringify(first.contextMessages).includes('GREEN-27'));
 assert.equal(new Set(seen.map(x=>x.affinitySha)).size,1);
 assert.equal(new Set(seen.map(x=>x.toolsSha)).size,1);
 assert.equal(new Set(seen.map(x=>x.localSha)).size,1);
 const pairs=[['main-recall','edit-recent'],['main-set','edit-earlier'],['main-init','edit-first']];
 proof.comparisons=pairs.map(([before,after])=>{const x=seen.find(v=>v.label===before),y=seen.find(v=>v.label===after);return {before,after,commonItems:prefix(x.inputShas,y.inputShas),oldItems:x.inputItems,newItems:y.inputItems,affinitySame:x.affinitySha===y.affinitySha};});
 assert.ok(proof.comparisons.every((x:any)=>x.commonItems>=2&&x.affinitySame));
 proof.businessUnchanged=JSON.stringify(snap())===before;assert.ok(proof.businessUnchanged);proof.browserReopen=true;proof.branchCount=first.branches.length+1;proof.pageErrors=proof.pageErrors;assert.deepEqual(proof.pageErrors,[]);
 console.log('COMPARISONS',JSON.stringify(proof.comparisons));console.log('BUSINESS_UNCHANGED',proof.businessUnchanged);console.log('DONE');
} catch(e:any){proof.error=e.stack??String(e);console.error(proof.error);process.exitCode=1;} finally{await out('progress',proof);await browser?.close();await host?.close();if(bridge){bridge.server.closeAllConnections();await new Promise<void>(r=>bridge.server.close(()=>r()));}client?.closeWsResponses();if(domain){domain.closeAllConnections();await new Promise<void>(r=>domain.close(()=>r()));}await runtime?.stop();await rm(root,{recursive:true,force:true});}
