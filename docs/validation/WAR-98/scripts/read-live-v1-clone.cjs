/* Read-only audit: clone current Windows Chrome canvas.localhost IndexedDB.
 * The live Chrome profile is NEVER opened or written by this script.
 */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {chromium}=require('/home/sean/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core');
const src='/mnt/c/Users/xiang/AppData/Local/Google/Chrome/User Data/Default';
const root='/home/sean/projects/canvas-lab';
const out=root+'/docs/validation/WAR-98/stage-b-live-v1-preflight-20261120.json';
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'war98-live-v1-clone-'));
const folder='http_canvas.localhost_0.indexeddb.leveldb';
fs.mkdirSync(path.join(tmp,'Default/IndexedDB'),{recursive:true});
fs.cpSync(path.join(src,'IndexedDB',folder),path.join(tmp,'Default/IndexedDB',folder),{recursive:true,filter:p=>!p.endsWith('/LOCK')});
const blob='http_canvas.localhost_0.indexeddb.blob';fs.cpSync(path.join(src,'IndexedDB',blob),path.join(tmp,'Default/IndexedDB',blob),{recursive:true});
(async()=>{
 const context=await chromium.launchPersistentContext(tmp,{executablePath:'/home/sean/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome',headless:true,args:['--no-sandbox','--disable-gpu','--disable-background-networking','--disable-extensions','--disable-sync']});
 try {
 const page=await context.newPage(); await page.route('**/*',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>WAR98 read-only copy</title>'}));
 await page.goto('http://canvas.localhost/war98-readonly');
 const data=await page.evaluate(async()=>{
  const db=await new Promise((resolve,reject)=>{const req=indexedDB.open('infinite-canvas');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
  const keys=['infinite-canvas:canvas_store','infinite-canvas:canvas_store_v2'];
  const result={};for(const key of keys){
   const raw=await new Promise((resolve,reject)=>{const req=db.transaction('app_state','readonly').objectStore('app_state').get(key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
   result[key]=raw??null;
  }
  db.close();return result;
 });
 const v1=data['infinite-canvas:canvas_store'],v2=data['infinite-canvas:canvas_store_v2'];
 const summary={source:'COPY OF CURRENT WINDOWS CHROME, not an atomic live snapshot; no production writes',origin:'http://canvas.localhost',v1Present:typeof v1==='string',v2Present:typeof v2==='string'};
 if(v1){const x=JSON.parse(v1);summary.v1Sha256=crypto.createHash('sha256').update(v1).digest('hex');summary.v1Projects=x.state.projects.map(p=>({id:p.id,nodes:p.nodes.length,edges:p.connections.length,updatedAt:p.updatedAt}));}
 if(v2){const x=JSON.parse(v2);summary.v2Revision=x.storageRevision;summary.v2Projects=x.state.projects.map(p=>({id:p.id,nodes:p.nodes.length,edges:p.connections.length,updatedAt:p.updatedAt}));}
 fs.writeFileSync(out,JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary));
 }finally{await context.close();}
})().catch(e=>{console.error('AUDIT_FAILED',String(e));process.exitCode=1;});
