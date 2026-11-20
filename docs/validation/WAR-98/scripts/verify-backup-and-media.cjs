const fs=require('fs'), path=require('path'), os=require('os'), crypto=require('crypto');
const {chromium}=require('/home/sean/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core');
(async()=>{
 const base='/home/sean/.local/share/canvas-lab-backups/WAR-98/raw-chrome-origin-20261120T043107Z';
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'war98-browser-verify-'));
 const clone=path.join(profile,'Default');
 for(const rel of ['IndexedDB','Local Storage']){const src=path.join(base,rel),dst=path.join(clone,rel);if(fs.existsSync(src))fs.cpSync(src,dst,{recursive:true});}
 for(const folder of ['IndexedDB/http_canvas.localhost_0.indexeddb.leveldb','Local Storage/leveldb']){ const lock=path.join(clone,folder,'LOCK');if(fs.existsSync(lock))fs.unlinkSync(lock); }
 const browserPath='/home/sean/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome';
 const context=await chromium.launchPersistentContext(profile,{executablePath:browserPath,headless:true,args:['--no-sandbox','--disable-gpu','--disable-background-networking','--disable-extensions','--no-first-run','--disable-sync']});
 const page=context.pages()[0]||await context.newPage();
 await page.route('**/*',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html><head><meta charset="utf-8"></head><body>WAR98 isolated read-only snapshot</body></html>'}));
 await page.goto('http://canvas.localhost/war98-isolated-verification',{waitUntil:'load',timeout:10000});
 const result=await page.evaluate(async()=>{
   const names=await indexedDB.databases();
   const all=[];
   for(const meta of names){let db;try{db=await new Promise((resolve,reject)=>{const r=indexedDB.open(meta.name);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});const stores=Array.from(db.objectStoreNames);const infos=[];
      for(const store of stores){const txn=db.transaction(store,'readonly'),obj=txn.objectStore(store);const keys=await new Promise((resolve,reject)=>{const r=obj.getAllKeys();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});infos.push({store,keys:keys.map(String).slice(0,40)});}
      all.push({name:meta.name,version:db.version,stores:infos});db.close();
    }catch(e){all.push({name:meta.name,error:String(e)})}
   }
   const meta=all.find(x=>x.name==='infinite-canvas');
   if(!meta||!meta.stores?.some(x=>x.store==='app_state'))return {origin:location.origin,all,error:'canvas database absent'};
   const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('infinite-canvas');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
   const val=await new Promise((resolve,reject)=>{const r=db.transaction('app_state','readonly').objectStore('app_state').get('infinite-canvas:canvas_store');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
   db.close();
   return {origin:location.origin,all,raw:val??null};
 });
 if(typeof result.raw==='string'){
  const parsed=JSON.parse(result.raw);const projects=parsed.state?.projects||[];
  const summaries=projects.map(p=>({id:p.id,title:p.title,updatedAt:p.updatedAt,nodes:p.nodes?.length,edges:p.connections?.length,chatSessions:p.chatSessions?.length,mediaNodes:(p.nodes||[]).filter(n=>n?.metadata?.storageKey||n?.metadata?.content||n?.images?.length).length,nodeIdUnique:new Set((p.nodes||[]).map(n=>n.id)).size===p.nodes?.length}));
  const out=path.join(base,'canvas-store-logical-export.json');
  fs.writeFileSync(out,result.raw,'utf8');
  const verify=JSON.parse(fs.readFileSync(out,'utf8'));
  console.log(JSON.stringify({result:'RECOVERED',origin:result.origin,dbs:result.all,projects:summaries,deletedProjects:parsed.state?.deletedProjects?.length,exportPath:out,bytes:fs.statSync(out).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(out)).digest('hex'),roundTrip:JSON.stringify(verify)===JSON.stringify(parsed),cloneProfile:profile},null,2));
 }else{
  console.log(JSON.stringify({result:'NO_STORED_KEY',...result,cloneProfile:profile},null,2));
 }

 const media=await page.evaluate(async()=>{
   const db=await new Promise((resolve,reject)=>{let r=indexedDB.open('infinite-canvas');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
   const tx=db.transaction(['app_state','image_files','image_previews'],'readonly');
   const obj=tx.objectStore('app_state');
   const raw=await new Promise((resolve,reject)=>{const r=obj.get('infinite-canvas:canvas_store');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
   const p=JSON.parse(raw).state.projects.find(p=>p.id==='BjDW-xgNb_3E5WpH1QZj3');
   const keys=[...new Set(p.nodes.map(n=>n.metadata?.storageKey).filter(Boolean))];
   const imageStore=tx.objectStore('image_files'),previewStore=tx.objectStore('image_previews');
   const get=(store,key)=>new Promise((resolve,reject)=>{const r=store.get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
   let found=0, previews=0; const missing=[], types={};
   for(const key of keys){let val=await get(imageStore,key); if(val!==undefined){found++; const type=Object.prototype.toString.call(val);types[type]=(types[type]||0)+1;}else missing.push(key);if(await get(previewStore,key)!==undefined) previews++;}
   const imageKeys=await new Promise((resolve,reject)=>{const r=imageStore.getAllKeys();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
   db.close();
   return {distinctReferencedStorageKeys:keys.length,imageFilesRecords:imageKeys.length,foundReferencedKeys:found,previewFound:previews,missingReferencedKeys:missing.slice(0,30),mediaRecordTypes:types};
 });
 fs.writeFileSync(path.join(base,'media-reference-audit.json'),JSON.stringify(media,null,2)+'\n');
 console.log('WAR98_MEDIA_AUDIT '+JSON.stringify(media));

 await context.close();
})().catch(e=>{console.error('WAR98_VALIDATION_ERROR',e.stack||String(e));process.exitCode=1;});
