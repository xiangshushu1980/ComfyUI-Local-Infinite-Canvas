const fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const ts=require('/home/sean/projects/canvas-lab/infinite-canvas/web/node_modules/typescript');
const {chromium}=require('/home/sean/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core');
const root='/home/sean/projects/canvas-lab';
const backup='/home/sean/.local/share/canvas-lab-backups/WAR-98/raw-chrome-origin-20261120T043107Z';
const dist='/tmp/war98-stageb-web-dist';
const out=path.join(root,'docs/validation/WAR-98');
const projectId='BjDW-xgNb_3E5WpH1QZj3';
const V1='infinite-canvas:canvas_store',V2='infinite-canvas:canvas_store_v2';
(async()=>{
 const original=fs.readFileSync(path.join(backup,'canvas-store-logical-export.json'),'utf8');
 const originalSha=crypto.createHash('sha256').update(original).digest('hex');
 if(originalSha!=='123420e1293d144685adc95b5dff7f1e8689055509f89205761e914b5bd49eeb') throw Error('frozen input SHA mismatch');
 const base=JSON.parse(original);
 const main=base.state.projects.find(p=>p.id===projectId);
 if(main.nodes.length!==178||main.connections.length!==83) throw Error('frozen baseline mismatch');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'war98-stageb-'));
 for(const rel of ['IndexedDB','Local Storage']){let p=path.join(backup,rel);if(fs.existsSync(p))fs.cpSync(p,path.join(profile,'Default',rel),{recursive:true});}
 for(const folder of ['IndexedDB/http_canvas.localhost_0.indexeddb.leveldb','Local Storage/leveldb']){const p=path.join(profile,'Default',folder,'LOCK');if(fs.existsSync(p))fs.unlinkSync(p);}
 const source=fs.readFileSync(path.join(root,'infinite-canvas/web/src/lib/canvas-persistence-v2.ts'),'utf8');
 const helper=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext}}).outputText;
 const context=await chromium.launchPersistentContext(profile,{executablePath:'/home/sean/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',headless:true,viewport:{width:1360,height:850},args:['--no-sandbox','--disable-gpu','--disable-background-networking','--disable-extensions','--disable-sync']});
 const errors=[],missing=[];
 await context.route('**/*',async(route)=>{
  const u=new URL(route.request().url());
  if(u.origin!=='http://canvas.localhost')return route.abort();
  if(u.pathname==='/war98-cas-helper.js')return route.fulfill({status:200,body:helper,contentType:'text/javascript'});
  const rel=decodeURIComponent(u.pathname).replace(/^\/+/,'');let f=null;
  if(!rel||rel.startsWith('canvas/'))f=path.join(dist,'index.html');
  else for(const dir of [dist,path.join(root,'infinite-canvas/web/public')]){
   const candidate=path.resolve(dir,rel);
   if(candidate.startsWith(dir+path.sep)&&fs.existsSync(candidate)&&fs.statSync(candidate).isFile()){f=candidate;break;}
  }
  if(!f){missing.push(u.pathname);return route.fulfill({status:404,body:'not in isolated build'});}
  const ext=path.extname(f).toLowerCase(),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.ico':'image/x-icon'};
  return route.fulfill({status:200,body:fs.readFileSync(f),contentType:types[ext]||'application/octet-stream'});
 });
 async function get(page,key){
  return page.evaluate(async key=>{
   const db=await new Promise((resolve,reject)=>{let r=indexedDB.open('infinite-canvas');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
   const v=await new Promise((resolve,reject)=>{const q=db.transaction('app_state','readonly').objectStore('app_state').get(key);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
   db.close();return v??null;
  },key);
 }
 async function set(page,key,value){
  await page.evaluate(async({key,value})=>{
   const db=await new Promise((resolve,reject)=>{let r=indexedDB.open('infinite-canvas');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
   await new Promise((resolve,reject)=>{let tx=db.transaction('app_state','readwrite');tx.objectStore('app_state').put(value,key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
   db.close();
  },{key,value});
 }
 async function stage(page){
  const raw=await get(page,V2), obj=raw&&JSON.parse(raw),p=obj?.state?.projects?.find(x=>x.id===projectId);
  return {revision:obj?.storageRevision??0,nodes:p?.nodes?.length??0,edges:p?.connections?.length??0,ids:p?.nodes?.map(x=>x.id)||[],imageRefs:p?.nodes?.filter(x=>x.metadata?.storageKey).length??0};
 }
 let result={profile,mode:'ISOLATED Chromium profile, v2 build intercepted from /tmp; all real windows untouched',originalSha,errors,missing};
 try {
  const pageA=await context.newPage(), pageB=await context.newPage();
  for(const p of [pageA,pageB]){p.on('pageerror',e=>errors.push(e.message));await p.goto('http://canvas.localhost/canvas/'+projectId,{waitUntil:'domcontentloaded',timeout:30000});await p.waitForTimeout(2200);}
  result.initial=await stage(pageA);
  result.uiA=await pageA.locator('body').innerText();
  result.uiB=await pageB.locator('body').innerText();
  if(result.initial.revision!==1||result.initial.nodes!==178||result.initial.edges!==83)throw Error('v1 migration does not load 178/83');
  result.v1Unchanged=(await get(pageA,V1))===original;
  if(!result.v1Unchanged) throw Error('legacy v1 changed during seed');
  await pageA.screenshot({path:path.join(out,'screenshots/stage-b-seeded-178.png'),timeout:20000});
  const stale=structuredClone(base);const sp=stale.state.projects.find(p=>p.id===projectId);sp.nodes=sp.nodes.slice(0,162);sp.connections=sp.connections.slice(0,75);
  await set(pageA,V1,JSON.stringify(stale));
  result.afterLegacyWrite=await stage(pageA);
  const baseline=JSON.parse(await get(pageA,V2));
  const mutate=(name)=>{
   const next=structuredClone(baseline.state);const p=next.projects.find(x=>x.id===projectId);
   p.nodes.push({id:'war98-stage-b-'+name,type:'text',title:'WAR-98 '+name,position:{x:200,y:300},width:300,height:200,metadata:{content:'v2 CAS test'}});
   return next;
  };
  const writer=async(page,name)=>{
   return page.evaluate(async({revision,state,version})=>{
    try{const m=await import('/war98-cas-helper.js');return {ok:true,rev:await m.compareAndSwapCanvasV2(revision,state,version)};}
    catch(e){return {ok:false,error:String(e),name:e?.name}}
   },{revision:baseline.storageRevision,state:mutate(name),version:baseline.version||0});
  };
  const [a,b]=await Promise.all([writer(pageA,'A'),writer(pageB,'B')]);
  result.concurrent={a,b};
  result.afterConcurrent=await stage(pageA);
  if(a.ok===b.ok||result.afterConcurrent.revision!==2||result.afterConcurrent.nodes!==179)throw Error('CAS conflict did not reject one concurrent writer');
  await pageB.mouse.move(1050,570);await pageB.mouse.wheel(0,-400);await pageB.waitForTimeout(1700);
  result.afterStaleViewport=await stage(pageA);
  if(result.afterStaleViewport.revision!==2||result.afterStaleViewport.nodes!==179)throw Error('stale viewport overwrote v2');
  await pageB.reload({waitUntil:'domcontentloaded',timeout:30000});await pageB.waitForTimeout(1900);
  result.afterReload=await stage(pageB);
  result.reloadUi=(await pageB.locator('body').innerText()).slice(0,700);
  if(result.afterReload.nodes!==179||!result.reloadUi.includes('179'))throw Error('reload did not show 179 nodes');
  await pageB.screenshot({path:path.join(out,'screenshots/stage-b-refresh-179.png'),timeout:20000});
  const v1Now=JSON.parse(await get(pageB,V1)), v1Nodes=v1Now.state.projects.find(p=>p.id===projectId).nodes.length;
  result.legacyNodes=v1Nodes;
  if(v1Nodes!==162)throw Error('legacy version isolation failed');
  await pageB.close();await pageA.close();
  const reopening=await context.newPage();await reopening.goto('http://canvas.localhost/canvas/'+projectId,{waitUntil:'domcontentloaded'});await reopening.waitForTimeout(1850);
  result.reopened=await stage(reopening);
  if(result.reopened.nodes!==179||result.reopened.revision!==2)throw Error('close and reopen lost saved v2');
  result.mediaKeysPreserved=(await reopening.evaluate(async(keys)=>{
   const db=await new Promise((resolve,reject)=>{let r=indexedDB.open('infinite-canvas');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
   const tx=db.transaction(['image_files','image_previews'],'readonly');
   const check=(store,key)=>new Promise((resolve,reject)=>{const r=tx.objectStore(store).get(key);r.onsuccess=()=>resolve(r.result!=null);r.onerror=()=>reject(r.error)});
   const values=await Promise.all(keys.map(async key=>(await check('image_files',key))&&(await check('image_previews',key))));
   db.close();return {total:keys.length,found:values.filter(Boolean).length};
  },Array.from(new Set(main.nodes.map(x=>x.metadata?.storageKey).filter(Boolean)))));
  result.passed=true;
  if(result.mediaKeysPreserved.found!==result.mediaKeysPreserved.total)throw Error('media key regression');
 }catch(e){result.passed=false;result.failure=String(e.stack||e);}
 finally{
  result.uiA=result.uiA?.slice(0,430);
  result.uiB=result.uiB?.slice(0,430);
  result.afterConcurrent.ids=undefined;
  result.afterLegacyWrite.ids=undefined;
  result.afterStaleViewport.ids=undefined;
  result.afterReload.ids=undefined;
  result.initial.ids=undefined;
  result.reopened&&(result.reopened.ids=undefined);
  result.errors=errors.slice(0,18);result.missing=[...new Set(missing)].slice(0,25);
  fs.writeFileSync(path.join(out,'stage-b-isolated-results.json'),JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
  await context.close();
 }
 if(!result.passed)process.exitCode=1;
})().catch(e=>{console.error(e.stack||String(e));process.exitCode=1});
