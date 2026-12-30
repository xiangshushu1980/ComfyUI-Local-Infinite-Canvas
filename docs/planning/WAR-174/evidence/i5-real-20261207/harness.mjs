import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFile,writeFile,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const root='/home/sean/projects/canvas-lab-worktrees/war-159-i4e-v1-20261204';
const E=new URL('.',import.meta.url).pathname;
const {default:express}=await import(root+'/packages/server/node_modules/express/index.js');
const {FsStorage}=await import(root+'/packages/server/src/storage/fs-storage.ts');
const {DirectorTextRuns,professionalMainThreadId}=await import(root+'/packages/server/src/models/director-text.ts');
const {professionalSkillFiles}=await import(root+'/packages/server/src/models/professional-skill-files.ts');
const {mountDirectorText}=await import(root+'/packages/server/src/server/director-text.ts');
const {DirectorRuntime}=await import(root+'/packages/ai-director/src/director-service/runtime.ts');
const {nativeTextExecutor,nativeScriptStageExecutor,nativeStageProfiles}=await import(root+'/packages/ai-director/src/director-service/professional-text.ts');
const cfg='/home/sean/projects/canvas-lab-worktrees/war-169-v1-isolation-20261202/human-acceptance-20261202/workspace/private/channels/channels.json';
const sha=s=>createHash('sha256').update(s).digest('hex');
const save=(name,data)=>writeFile(join(E,name+'.json'),JSON.stringify(data,null,2));
const parts=await Promise.all([1,2,3].map(i=>readFile(join(E,'source-ch'+i+'.txt'),'utf8')));
const work=await mkdtemp(join(tmpdir(),'war174-i5-real-'));
const storage=await FsStorage.open(join(work,'host'));
const channel=JSON.parse(await readFile(cfg,'utf8')).value.find(c=>c.groups.some(g=>g.id==='canvas-lab-siwc-preview-group'));
if(!channel)throw Error('Luna channel unavailable');
const groupId='canvas-lab-siwc-preview-group',model='gpt-6-luna';
await storage.save('privateChannels','channels',[channel],'i5');
const app=express();app.use(express.json({limit:'4mb'}));
const host=createServer(app);host.listen(0,'127.0.0.1');await once(host,'listening');
const base='http://127.0.0.1:'+host.address().port;
const runs=new DirectorTextRuns(storage,{}, {loadSkill:professionalSkillFiles(root+'/plugins/canvas-lab-director')});
await runs.ready;mountDirectorText(app,runs);
app.get('/api/storage/chats/:id',async(req,res)=>res.json(await storage.read('chats',req.params.id)));
const profiles=await nativeStageProfiles(base);
await save('profiles',{...profiles,model,effort:'medium',sourceSha:sha(parts[0]),sourceLength:parts[0].length,work});
const services=[];
let stopping=false;
async function cleanup(){if(stopping)return;stopping=true;await runs.close();await Promise.allSettled(services.map(s=>s.stop()));host.closeAllConnections();await new Promise(r=>host.close(r));await storage.close();}
process.on('SIGTERM',()=>{void cleanup().then(()=>process.exit(143));});
async function setup(label){const canvasId='war174-i5-'+label,projectId=canvasId+'-story',now=new Date().toISOString();await storage.save('projects',canvasId,{id:canvasId,schemaVersion:1,title:'玻璃房 '+label,createdAt:now,updatedAt:now,nodes:[],connections:[]},'i5');const service=new DirectorRuntime(join(work,label),{projectId,canvasId,sceneId:'scope'},'python3',undefined,{professionalText:nativeTextExecutor(base),scriptStage:nativeScriptStageExecutor(base)});services.push(service);service.initialize();return {canvasId,service};}
async function wait(label,ctx,ref,start){
 const {service,canvasId}=ctx;let last='';
 while(Date.now()-start<30*60*1000){
  const snap=service.snapshot(),state=await runs.read(canvasId,professionalMainThreadId(canvasId,'script')).catch(()=>null);
  const progress={tasks:snap.tasks.map(t=>({key:t.key,status:t.status,budget:t.stageBudget})),run:state&&{status:state.status,activity:state.activity,error:state.error,runId:state.runId,usage:state.usage,stageBudget:state.stageBudget},fault:snap.fault,elapsedMs:Date.now()-start};
  const key=JSON.stringify({...progress,elapsedMs:0});
  if(key!==last){console.log(label,JSON.stringify(progress));last=key;await save(label+'-progress',progress);}
  const n=service.readScriptCandidate(ref);
  if(n||snap.fault||snap.tasks.some(t=>t.status==='failed')){
    const histories=[];
    for(const a of snap.attempts){const r=await storage.read('privateConfig','director-text-history-'+a.id);if(r?.value)histories.push({id:a.id,usage:r.value.usage,stageBudget:r.value.stageBudget,error:r.value.error,startedAt:r.value.startedAt,finishedAt:r.value.finishedAt,diagnostics:r.value.diagnostics,stageResult:r.value.stageResult});}
    await save(label+'-terminal',{n,snapshot:snap,run:state,histories,elapsedMs:Date.now()-start});
    if(n){await save(label+'-queries',Object.fromEntries(['events','claims','mentions','timeline','relations','reveal','gaps','documents'].map(view=>[view,service.queryScript({view,eventStatus:'all'})])));await save(label+'-documents',n.candidate.analysis.filter(a=>a.document?.ref).map(a=>service.readKnowledge(a.document.ref)));}
    return n;
  }
  await new Promise(r=>setTimeout(r,2000));
 }
 throw Error('comparison deadline');
}
try{
 const d6=await setup('d6');let source=d6.service.importScriptSource(parts[0]);
 let start=Date.now();d6.service.startScriptAnalysis({commandId:'d6-initial',groupId,model,sourceSha:source.sha256,expectedKnowledge:null});
 console.log('D6 real submitted');const n6=await wait('d6',d6,'N@1',start);
 const d7=await setup('d7');source=d7.service.importScriptSource(parts[0]);
 d7.service.freezeScriptDirectory(source.ref,source.sha256,[{key:'C1',kind:'author',title:'玻璃房',start:0,end:parts[0].length}]);
 const runStage=(i,src,parent)=>d7.service.startScriptStages({commandId:'d7-release-'+i,groupId,model,sourceSha:src.sha256,expectedKnowledge:parent,targetThrough:i,contractSha:'77e6e7c0998cac1c71da396fe4c9d77e893fb673ea1efc98d8bee592da340094',...profiles,maxAttemptsPerStage:2});
 start=Date.now();runStage(1,source,null);console.log('D7 real submitted');let n=await wait('d7-1',d7,'N@1',start);
 if(!n)throw Error('D7 first real release blocked');
 for(let i=2;i<=3;i++){const old=source,oldN=n;source=d7.service.appendScriptSource(old.ref,old.sha256,old.text+parts[i-1],[{key:'C'+i,kind:'author',title:i===2?'灯':'红印',start:old.text.length,end:old.text.length+parts[i-1].length}]);await save('d7-'+i+'-before-analysis',d7.service.queryScript({view:'events',scope:{start:old.text.length,end:source.text.length}}));start=Date.now();runStage(i,source,n.ref);n=await wait('d7-'+i,d7,'N@'+i,start);if(!n)throw Error('D7 incremental blocked');await save('d7-'+i+'-history',{sourceUnchanged:sha(d7.service.readScriptSource(old.ref).text)===old.sha256,nUnchanged:d7.service.readScriptCandidate(oldN.ref).sha256===oldN.sha256,oldDocuments:oldN.candidate.analysis.filter(a=>a.document?.ref).map(a=>({ref:a.document.ref,present:!!d7.service.readKnowledge(a.document.ref)}))});}
 await save('summary',{d6:!!n6,d7:!!n,latest:n?.ref,model,effort:'medium',work});
}catch(e){console.error('I5 BLOCKED',e.message);await save('blocked',{message:e.message,work});process.exitCode=1;}finally{await cleanup();}
