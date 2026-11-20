const fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const {chromium}=require('/home/sean/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core');
(async()=>{
 const root='/home/sean/.local/share/canvas-lab-backups/WAR-98/raw-chrome-origin-20261120T043107Z';
 const dist='/home/sean/projects/canvas-lab/infinite-canvas/web/dist';
 const publicDir='/home/sean/projects/canvas-lab/infinite-canvas/web/public';
 const output='/home/sean/projects/canvas-lab/docs/validation/WAR-98';
 fs.mkdirSync(path.join(output,'screenshots'),{recursive:true});
 const original=fs.readFileSync(path.join(root,'canvas-store-logical-export.json'),'utf8');
 const parsed=JSON.parse(original);
 const project=parsed.state.projects.find(p=>p.id==='BjDW-xgNb_3E5WpH1QZj3');
 const removed=new Set(project.nodes.filter(n=>n.metadata?.experimentKey==='WAR-96-014-DINING-PROPS').map(n=>n.id));
 const old=structuredClone(parsed);
 const stale=old.state.projects.find(p=>p.id===project.id);
 stale.nodes=stale.nodes.filter(n=>!removed.has(n.id));
 stale.connections=stale.connections.filter(e=>!removed.has(e.fromNodeId)&&!removed.has(e.toNodeId));
 if(stale.nodes.length!==162||stale.connections.length!==75)throw Error('cannot derive matching 162/75 stale version');
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'war98-refresh-clone-'));
 for(const rel of ['IndexedDB','Local Storage']){const s=path.join(root,rel);if(fs.existsSync(s))fs.cpSync(s,path.join(profile,'Default',rel),{recursive:true});}
 for(const folder of ['IndexedDB/http_canvas.localhost_0.indexeddb.leveldb','Local Storage/leveldb']){const lock=path.join(profile,'Default',folder,'LOCK');if(fs.existsSync(lock))fs.unlinkSync(lock);}
 const context=await chromium.launchPersistentContext(profile,{executablePath:'/home/sean/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',headless:true,viewport:{width:1360,height:850},args:['--no-sandbox','--disable-gpu','--disable-background-networking','--disable-extensions','--disable-sync']});
 const interception={served:0,missing:[],blocked:0};
 await context.route('**/*',async route=>{
  let u;try{u=new URL(route.request().url())}catch{return route.abort();}
  if(u.origin!=='http://canvas.localhost'){interception.blocked++;return route.abort();}
  let rel=decodeURIComponent(u.pathname).replace(/^\/+/,''), f=null;
  if(!rel||rel.startsWith('canvas/')) f=path.join(dist,'index.html');
  else for(const rootDir of [dist,publicDir]){const candidate=path.resolve(rootDir,rel);if(candidate.startsWith(rootDir+path.sep)&&fs.existsSync(candidate)&&fs.statSync(candidate).isFile()){f=candidate;break}}
  if(!f){interception.missing.push(u.pathname);return route.fulfill({status:404,body:'not in isolated build'});}
  const ext=path.extname(f).toLowerCase();
  const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.ico':'image/x-icon','.wasm':'application/wasm'};
  interception.served++;return route.fulfill({status:200,body:fs.readFileSync(f),contentType:types[ext]||'application/octet-stream'});
 });
 const getStored=async page=>page.evaluate(async()=>{
  const db=await new Promise((resolve,reject)=>{let r=indexedDB.open('infinite-canvas');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const s=await new Promise((resolve,reject)=>{let r=db.transaction('app_state','readonly').objectStore('app_state').get('infinite-canvas:canvas_store');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  db.close();const p=JSON.parse(s).state.projects.find(p=>p.id==='BjDW-xgNb_3E5WpH1QZj3');return {nodes:p.nodes.length,edges:p.connections.length,updatedAt:p.updatedAt};
 });
 const setStored=async(page,raw)=>page.evaluate(async raw=>{
  const db=await new Promise((resolve,reject)=>{let r=indexedDB.open('infinite-canvas');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  await new Promise((resolve,reject)=>{let tx=db.transaction('app_state','readwrite');tx.objectStore('app_state').put(raw,'infinite-canvas:canvas_store');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});
  db.close();
 },raw);
 const probe=await context.newPage();
 await probe.goto('http://canvas.localhost/war98-probe',{waitUntil:'load'});
 await setStored(probe,JSON.stringify(old));
 const seeded=await getStored(probe);
 const page=await context.newPage();let errors=[];page.on('pageerror',e=>{if(errors.length<20)errors.push(e.message)});
 await page.goto('http://canvas.localhost/canvas/BjDW-xgNb_3E5WpH1QZj3',{waitUntil:'domcontentloaded',timeout:20000});
 await page.waitForTimeout(2500);
 const before={url:page.url(),title:await page.title(),domText:(await page.locator('body').innerText()).slice(0,650),stored:await getStored(probe)};
 await page.screenshot({path:path.join(output,'screenshots/isolated-162-before-refresh.png'),timeout:15000});
 await setStored(probe,original);
 const afterOtherWriter=await getStored(probe);
 await page.waitForTimeout(1200);
 const afterWait=await getStored(probe);
 await page.reload({waitUntil:'domcontentloaded',timeout:20000});
 await page.waitForTimeout(2500);
 const afterReload={url:page.url(),title:await page.title(),domText:(await page.locator('body').innerText()).slice(0,650),stored:await getStored(probe)};
 await page.screenshot({path:path.join(output,'screenshots/isolated-178-after-refresh.png'),timeout:15000});
 const result={testMode:'ISOLATED CHROME PROFILE; static build served from disk via request interception, no real windows modified',derivedStale:{nodes:stale.nodes.length,edges:stale.connections.length},seeded,before,afterOtherWriter,afterWait,afterReload,errors,interception:{served:interception.served,blocked:interception.blocked,missing:interception.missing.slice(0,25)},screenshots:['screenshots/isolated-162-before-refresh.png','screenshots/isolated-178-after-refresh.png'],timeUtc:new Date().toISOString()};
 fs.writeFileSync(path.join(output,'isolated-refresh-results.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({...result,before:{...before,domText:before.domText.slice(0,230)},afterReload:{...afterReload,domText:afterReload.domText.slice(0,230)}},null,2));
 await context.close();
})().catch(e=>{console.error(e.stack||String(e));process.exitCode=1});
