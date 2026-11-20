/**
 * WAR-98 real Canvas Agent integration (isolated Chromium profile ONLY).
 * No write is ever made to the Windows Chrome profile or the original project.
 */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {chromium}=require('/home/sean/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core');
const ts=require('/home/sean/projects/canvas-lab/infinite-canvas/web/node_modules/typescript');
const root='/home/sean/projects/canvas-lab',dist='/tmp/war98-stageb-web-dist';
const backup='/home/sean/.local/share/canvas-lab-backups/WAR-98/raw-chrome-origin-20261120T043107Z';
const projectId='BjDW-xgNb_3E5WpH1QZj3';
const conf=JSON.parse(fs.readFileSync(path.join(os.homedir(),'.infinite-canvas/canvas-agent.json'),'utf8'));
const out=path.join(root,'docs/validation/WAR-98/stage-b-real-agent-results.json');
const oldJson=fs.readFileSync(path.join(backup,'canvas-store-logical-export.json'),'utf8');
if(crypto.createHash('sha256').update(oldJson).digest('hex')!=='123420e1293d144685adc95b5dff7f1e8689055509f89205761e914b5bd49eeb')throw Error('frozen input changed');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'war98-real-agent-'));
for(const rel of ['IndexedDB','Local Storage']){
 const from=path.join(backup,rel);
 if(fs.existsSync(from))fs.cpSync(from,path.join(profile,'Default',rel),{recursive:true});
}
for(const folder of ['IndexedDB/http_canvas.localhost_0.indexeddb.leveldb','Local Storage/leveldb']){
 const lock=path.join(profile,'Default',folder,'LOCK');if(fs.existsSync(lock))fs.unlinkSync(lock);
}
const source=fs.readFileSync(path.join(root,'infinite-canvas/web/src/lib/canvas-persistence-v2.ts'),'utf8');
const helper=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText;
const agentOrigin=new URL(conf.url).origin;
const result={mode:'real Canvas Agent service 17373, isolated test profile, Vite dist from /tmp',originalSha:crypto.createHash('sha256').update(oldJson).digest('hex'),passed:false,errors:[]};
(async()=>{
 let ctx=null;
 try{
  ctx=await chromium.launchPersistentContext(profile,{executablePath:'/home/sean/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',headless:true,viewport:{width:1360,height:850},args:['--no-sandbox','--disable-gpu','--disable-background-networking','--disable-extensions','--disable-sync','--disable-features=LocalNetworkAccessChecks,LocalNetworkAccessPermissionPrompt,PrivateNetworkAccessChecks']});
  await ctx.route('**/*',route=>{
   const u=new URL(route.request().url());
   if(u.origin===agentOrigin)return route.continue();
   if(u.origin!=='http://canvas.localhost')return route.abort();
   if(u.pathname==='/war98-cas-helper.js')return route.fulfill({status:200,body:helper,contentType:'text/javascript'});
   const rel=decodeURIComponent(u.pathname).replace(/^\/+/,'');
   let file=null;
   if(!rel || rel.startsWith('canvas/'))file=path.join(dist,'index.html');
   else for(const base of [dist,path.join(root,'infinite-canvas/web/public')]){
    const candidate=path.resolve(base,rel);
    if(candidate.startsWith(base+path.sep)&&fs.existsSync(candidate)&&fs.statSync(candidate).isFile()){file=candidate;break;}
   }
   if(!file)return route.fulfill({status:404,body:'missing'});
   const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
   return route.fulfill({status:200,body:fs.readFileSync(file),contentType:types[path.extname(file)]||'application/octet-stream'});
  });
  const page=await ctx.newPage();
  page.on('pageerror',e=>result.errors.push(e.message.slice(0,160)));
  page.on('console',m=>{if(m.type()==='error')result.errors.push('CONSOLE '+m.text().replace(/token=[^&\s]+/g,'token=[REDACTED]').slice(0,700));});
  page.on('requestfailed',r=>{if(result.errors.length<35)result.errors.push('FAILED '+new URL(r.url()).origin+new URL(r.url()).pathname+' '+String(r.failure()));});
  await page.goto('http://canvas.localhost/canvas/'+projectId+'#agentUrl='+encodeURIComponent(conf.url)+'&agentToken='+encodeURIComponent(conf.token),{waitUntil:'domcontentloaded',timeout:30000});
  const authHeaders={'content-type':'application/json','x-canvas-agent-token':conf.token};
  async function api(name,input={}){
   const resp=await fetch(conf.url+'/api/tools',{method:'POST',headers:authHeaders,body:JSON.stringify({name,input})});
   const text=await resp.text();let body;try{body=JSON.parse(text);}catch{body={error:text.slice(0,150)};}
   if(!resp.ok || !body.ok)throw Error('Agent '+name+' error: '+(body.error||resp.status));
   return body.result;
  }
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  let before=null;
  for(let i=0;i<80;i++){
   try{const x=await api('canvas_get_state');if(x?.projectId===projectId&&Array.isArray(x.nodes)&&x.nodes.length===178){before=x;break;}}catch{}
   await sleep(250);
  }
  if(!before){result.debug={body:(await page.locator('body').innerText()).slice(-650),health:await fetch(conf.url+'/health').then(r=>r.json()),errorCount:result.errors.length};throw Error('Agent did not connect to isolated project');}
  result.initial={nodes:before.nodes.length,edges:before.connections?.length,projectId:before.projectId};
  if(result.initial.nodes!==178||result.initial.edges!==83)throw Error('initial snapshot not 178/83');
  async function v2(){
   return page.evaluate(async()=>{
    const db=await new Promise((ok,no)=>{const r=indexedDB.open('infinite-canvas');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
    const raw=await new Promise((ok,no)=>{const r=db.transaction('app_state','readonly').objectStore('app_state').get('infinite-canvas:canvas_store_v2');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
    db.close();const data=JSON.parse(raw);
    const p=data.state.projects.find(p=>p.id==='BjDW-xgNb_3E5WpH1QZj3');
    return {revision:data.storageRevision,nodes:p.nodes.length,ids:p.nodes.map(n=>n.id)};
   });
  }
  result.beforeWrite=await v2();
  const write=await api('canvas_create_text_node',{text:'WAR-98 isolated REAL Agent persist receipt',x:80,y:100});
  const after=await v2();
  result.receipt={persistedRevision:write?.persistedRevision??null,returnedNodeCount:write?.nodes?.length??null};
  result.afterWrite={revision:after.revision,nodes:after.nodes};
  const added=after.ids.filter(id=>!result.beforeWrite.ids.includes(id));
  result.addedCount=added.length;
  if(after.nodes!==179||added.length!==1||write.persistedRevision!==after.revision)throw Error('Agent success before actual IndexedDB commit');
  const state=await api('canvas_get_state');
  if(state.nodes.length!==179)throw Error('Agent cache did not reflect committed node');
  // Simulate a newer writer via the same real origin's IndexedDB, not by hitting production.
  const newer=await page.evaluate(async()=>{const m=await import('/war98-cas-helper.js');
   const db=await new Promise((ok,no)=>{const r=indexedDB.open('infinite-canvas');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
   const raw=await new Promise((ok,no)=>{const r=db.transaction('app_state','readonly').objectStore('app_state').get('infinite-canvas:canvas_store_v2');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
   db.close();const d=JSON.parse(raw); const p=d.state.projects.find(x=>x.id==='BjDW-xgNb_3E5WpH1QZj3');
   p.nodes.push({...p.nodes[p.nodes.length-1],id:'war98-external-writer'});
   return m.compareAndSwapCanvasV2(d.storageRevision,d.state,d.version??0);
  });
  result.externalWriterRevision=newer;
  let conflict=false;
  try{await api('canvas_create_text_node',{text:'WAR-98 should fail',x:220,y:100});}
  catch(e){conflict=String(e).includes('Canvas')||String(e).includes('冲突');result.conflictMessage=String(e).slice(0,220);}
  const final=await v2();
  result.final={revision:final.revision,nodes:final.nodes};
  if(!conflict||final.revision!==newer||final.nodes!==180)throw Error('stale Agent edit was not rejected safely');
  result.passed=true;
 }catch(e){result.failure=String(e?.stack||e).slice(0,1000);}
 finally{
  if(ctx)await ctx.close();
  fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
 }
 if(!result.passed)process.exitCode=1;
})().catch(e=>{console.error(String(e));process.exitCode=1});
