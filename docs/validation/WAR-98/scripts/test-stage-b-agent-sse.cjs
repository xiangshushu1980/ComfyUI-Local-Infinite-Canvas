const fs=require('fs'),path=require('path'),os=require('os'),http=require('http');
const ts=require('/home/sean/projects/canvas-lab/infinite-canvas/web/node_modules/typescript');
const {chromium}=require('/home/sean/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core');
const baseDir='/home/sean/projects/canvas-lab',dist='/tmp/war98-stageb-web-dist';
const backup='/home/sean/.local/share/canvas-lab-backups/WAR-98/raw-chrome-origin-20261120T043107Z';
const projectId='BjDW-xgNb_3E5WpH1QZj3';
const out=path.join(baseDir,'docs/validation/WAR-98');
(async()=>{
 const api={clients:new Map(),states:[],results:[],httpRequests:[],queued:[],delivered:[],streamCalls:0};
 const conversation={revision:1,conversationId:'war98-stageb',threadId:'war98-thread',status:'ready',mcpStatuses:{}};
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','http://canvas.localhost');
  res.setHeader('Access-Control-Allow-Headers','content-type');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Private-Network','true');
  if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
  const u=new URL(req.url,'http://127.0.0.1');api.httpRequests.push({method:req.method,path:u.pathname,client:u.searchParams.get('clientId')});
  const clientId=u.searchParams.get('clientId')||'';
  if(u.pathname==='/events'){
   res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive','X-Accel-Buffering':'no'});
   api.clients.set(clientId,res);
   res.write('event: hello\ndata: '+JSON.stringify({ok:true,clientId,protocolVersion:6,workspace:{activeThreadId:'war98-thread'},conversation,codex:{busy:false,threadId:'war98-thread',turnId:''},pendingApprovals:[]})+'\n\n');
   req.on('close',()=>api.clients.delete(clientId));
   return;
  }
  let payload={};if(req.method==='POST'){const parts=[];for await(const p of req)parts.push(p);try{payload=JSON.parse(Buffer.concat(parts).toString('utf8'));}catch{}}
  if(u.pathname==='/canvas/state')api.states.push({clientId,projectId:payload.projectId,hasCanvas:payload.hasCanvas,nodes:payload.nodes?.length||0});
  if(u.pathname==='/canvas/result')api.results.push({clientId,...payload,receivedAt:Date.now()});
  const response=u.pathname==='/config'?{ok:true,protocolVersion:6,url:'',hasToken:true}:
    u.pathname==='/agent/codex/threads'?{ok:true,data:[],workspace:{workspacePath:'/tmp'},conversation}:
    u.pathname==='/agent/codex/threads/reset'?{ok:true,conversation}:
    u.pathname==='/agent/codex/models'?{ok:true,data:[]}:
    u.pathname==='/agent/codex/skills'?{ok:true,data:[],errors:[]}:
    {ok:true,conversation};
  res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(response));
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const port=server.address().port;
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'war98-stageb-agent-'));
 for(const rel of ['IndexedDB','Local Storage']){let p=path.join(backup,rel);if(fs.existsSync(p))fs.cpSync(p,path.join(profile,'Default',rel),{recursive:true});}
 for(const folder of ['IndexedDB/http_canvas.localhost_0.indexeddb.leveldb','Local Storage/leveldb']){const p=path.join(profile,'Default',folder,'LOCK');if(fs.existsSync(p))fs.unlinkSync(p);}
 const source=fs.readFileSync(path.join(baseDir,'infinite-canvas/web/src/lib/canvas-persistence-v2.ts'),'utf8');
 const helper=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText;
 const context=await chromium.launchPersistentContext(profile,{executablePath:'/home/sean/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',headless:true,viewport:{width:1360,height:850},args:['--no-sandbox','--disable-gpu','--disable-background-networking','--disable-extensions','--disable-sync']});
 const result={mode:'ISOLATED Chromium profile + local fake SSE Agent, no GPU or real services',errors:[],clientId:'',events:[],port:'ephemeral-local'};
 try {
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.hostname==='127.0.0.1'&&u.port===String(port)){
    const headers={'access-control-allow-origin':'http://canvas.localhost','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type','access-control-allow-private-network':'true'};
    const reply=(body)=>route.fulfill({status:200,contentType:'application/json',headers,body:JSON.stringify(body)});
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    if(u.pathname==='/events'){
     const clientId=u.searchParams.get('clientId')||'';
     api.clients.set(clientId,true);api.streamCalls++;
     const events=['retry: 400','event: hello','data: '+JSON.stringify({ok:true,clientId,protocolVersion:6,workspace:{activeThreadId:'war98-thread'},conversation,codex:{busy:false,threadId:'war98-thread',turnId:''},pendingApprovals:[]})];
     for(const item of api.queued.splice(0)){events.push('','event: tool_call','data: '+JSON.stringify(item));api.delivered.push(item.requestId);}
     return route.fulfill({status:200,contentType:'text/event-stream',headers,body:events.join('\n')+'\n\n'});
    }
    let payload={};try{payload=route.request().postDataJSON()||{}}catch{}
    if(u.pathname==='/canvas/state')api.states.push({clientId:u.searchParams.get('clientId')||'',projectId:payload.projectId,hasCanvas:payload.hasCanvas,nodes:payload.nodes?.length||0});
    if(u.pathname==='/canvas/result')api.results.push({clientId:u.searchParams.get('clientId')||'',...payload,receivedAt:Date.now()});
    const response=u.pathname==='/config'?{ok:true,protocolVersion:6,url:'',hasToken:true}:
      u.pathname==='/agent/codex/threads'?{ok:true,data:[],workspace:{workspacePath:'/tmp'},conversation}:
      u.pathname==='/agent/codex/threads/reset'?{ok:true,conversation}:
      u.pathname==='/agent/codex/models'?{ok:true,data:[]}:
      u.pathname==='/agent/codex/skills'?{ok:true,data:[],errors:[]}:
      {ok:true,conversation};
    return reply(response);
   }
   if(u.origin!=='http://canvas.localhost')return route.abort();
   if(u.pathname==='/war98-cas-helper.js')return route.fulfill({status:200,body:helper,contentType:'text/javascript'});
   const rel=decodeURIComponent(u.pathname).replace(/^\/+/,'');let f=null;
   if(!rel||rel.startsWith('canvas/'))f=path.join(dist,'index.html');
   else for(const dir of [dist,path.join(baseDir,'infinite-canvas/web/public')]){const p=path.resolve(dir,rel);if(p.startsWith(dir+path.sep)&&fs.existsSync(p)&&fs.statSync(p).isFile()){f=p;break;}}
   if(!f)return route.fulfill({status:404,body:'missing'});
   const ext=path.extname(f).toLowerCase(),ct={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
   return route.fulfill({status:200,body:fs.readFileSync(f),contentType:ct[ext]||'application/octet-stream'});
  });
  const page=await context.newPage();result.responses=[];page.on('response',r=>{if(r.url().includes('127.0.0.1:')&&result.responses.length<12)result.responses.push({url:r.url().split('?')[0],status:r.status()});});result.requests=[]; page.on('request',r=>{if(result.requests.length<35)result.requests.push(r.url().slice(0,185));}); page.on('requestfailed',r=>result.errors.push('REQUESTFAILED '+r.url()+' '+JSON.stringify(r.failure())));page.on('console',m=>{if(m.type()==='error'&&result.errors.length<25)result.errors.push('CONSOLE '+m.text().slice(0,220));});page.on('pageerror',e=>result.errors.push(e.message));
  await page.goto('http://canvas.localhost/canvas/'+projectId+'#agentUrl='+encodeURIComponent('http://127.0.0.1:'+port)+'&agentToken=war98-test',{waitUntil:'domcontentloaded',timeout:30000});
  async function until(test,label,timeout=12000){
   const at=Date.now();while(Date.now()-at<timeout){if(test())return;await new Promise(r=>setTimeout(r,100));}
   throw Error('Timeout waiting for '+label+'; states='+JSON.stringify(api.states.slice(-3))+' clients='+JSON.stringify([...api.clients.keys()]));
  }
  await page.waitForTimeout(1700); result.debug={url:page.url(),body:(await page.locator('body').innerText()).slice(-400),requests:api.httpRequests};
  await until(()=>api.states.some(x=>x.hasCanvas&&x.projectId===projectId),'canvas state');
  result.clientId=[...api.clients.keys()][0]||api.states.find(x=>x.hasCanvas).clientId;
  const send=(requestId, expectedProjectId, targetClientId, nodeId)=>{
   if(!api.clients.has(result.clientId))throw Error('No SSE client');
   const event={requestId,name:'canvas_apply_ops',targetClientId,expectedProjectId,input:{ops:[{type:'add_node',nodeType:'text',id:nodeId,title:nodeId,x:100,y:100,metadata:{content:'WAR-98 Agent smoke'}}]}};
   api.queued.push(event);
  };
  const readV2=async()=>{
   return page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('infinite-canvas');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
    const raw=await new Promise((resolve,reject)=>{const r=db.transaction('app_state','readonly').objectStore('app_state').get('infinite-canvas:canvas_store_v2');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
    db.close();const v=JSON.parse(raw);return {revision:v.storageRevision,nodes:v.state.projects.find(x=>x.id==='BjDW-xgNb_3E5WpH1QZj3').nodes.map(x=>x.id)};
   });
  };
  result.initial=await readV2();
  send('war98-agent-success',projectId,result.clientId,'war98-agent-ok');
  await until(()=>api.results.some(x=>x.requestId==='war98-agent-success'),'Agent success');
  result.successReceipt=api.results.find(x=>x.requestId==='war98-agent-success');
  result.afterSuccess=await readV2();
  if(!result.successReceipt.result||result.successReceipt.error||result.successReceipt.result.persistedRevision!==result.afterSuccess.revision||!result.afterSuccess.nodes.includes('war98-agent-ok'))throw Error('success receipt preceded commit');
  send('war98-agent-wrong-project','different-project',result.clientId,'war98-agent-wrong');
  await until(()=>api.results.some(x=>x.requestId==='war98-agent-wrong-project'),'wrong project error');
  result.wrongProject=api.results.find(x=>x.requestId==='war98-agent-wrong-project');
  result.afterWrongProject=await readV2();
  if(!result.wrongProject.error||result.afterWrongProject.nodes.includes('war98-agent-wrong'))throw Error('projectId binding failed');
  send('war98-agent-wrong-client',projectId,'someone-else','war98-agent-wrong-client');
  await until(()=>api.results.some(x=>x.requestId==='war98-agent-wrong-client'),'wrong client error');
  result.wrongClient=api.results.find(x=>x.requestId==='war98-agent-wrong-client');
  if(!result.wrongClient.error)throw Error('clientId binding failed');
  await page.evaluate(async()=>{
   const mod=await import('/war98-cas-helper.js');
   const db=await new Promise((resolve,reject)=>{let r=indexedDB.open('infinite-canvas');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
   const raw=await new Promise((resolve,reject)=>{const r=db.transaction('app_state','readonly').objectStore('app_state').get('infinite-canvas:canvas_store_v2');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
   db.close();const obj=JSON.parse(raw);
   const next=structuredClone(obj.state);next.projects.find(x=>x.id==='BjDW-xgNb_3E5WpH1QZj3').nodes.push({type:'text',id:'war98-external-writer',title:'external',position:{x:1,y:1},width:200,height:150,metadata:{content:'external write'}});
   await mod.compareAndSwapCanvasV2(obj.storageRevision,next,obj.version||0);
  });
  result.externalWrite=await readV2();
  send('war98-agent-stale',projectId,result.clientId,'war98-agent-stale');
  await until(()=>api.results.some(x=>x.requestId==='war98-agent-stale'),'stale rejection');
  result.staleReceipt=api.results.find(x=>x.requestId==='war98-agent-stale');
  result.afterStale=await readV2();
  if(!result.staleReceipt.error||result.afterStale.nodes.includes('war98-agent-stale')||result.afterStale.revision!==result.externalWrite.revision)throw Error('stale Agent call overwrote v2');
  result.passed=true;
  await page.screenshot({path:path.join(out,'screenshots/stage-b-agent-conflict.png'),timeout:20000});
 }catch(e){result.passed=false;result.failure=String(e.stack||e);}
 finally{
  result.successReceipt&&(result.successReceipt={requestId:result.successReceipt.requestId,result:result.successReceipt.result&&{persistedRevision:result.successReceipt.result.persistedRevision,nodes:result.successReceipt.result.nodes?.length},error:result.successReceipt.error});
  for(const k of ['initial','afterSuccess','afterWrongProject','externalWrite','afterStale'])if(result[k])result[k]={revision:result[k].revision,nodes:result[k].nodes.length};
  if(result.wrongProject)result.wrongProject={requestId:result.wrongProject.requestId,error:result.wrongProject.error};
  if(result.wrongClient)result.wrongClient={requestId:result.wrongClient.requestId,error:result.wrongClient.error};
  if(result.staleReceipt)result.staleReceipt={requestId:result.staleReceipt.requestId,error:result.staleReceipt.error};
  result.errors=result.errors.slice(0,10);result.streamCalls=api.streamCalls;result.delivered=api.delivered;result.requests=result.requests?.filter(x=>x.includes('war98-test')).slice(0,8);
  fs.writeFileSync(path.join(out,'stage-b-agent-results.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
  await context.close();
  await new Promise(r=>server.close(r));
 }
 if(!result.passed)process.exitCode=1;
})().catch(e=>{console.error(e.stack||String(e));process.exitCode=1});
