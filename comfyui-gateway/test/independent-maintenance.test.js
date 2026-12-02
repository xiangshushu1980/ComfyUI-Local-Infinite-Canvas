import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import { test } from "node:test";
import { loadConfig } from "../src/config.js";
import { recoverWorkflowBackups, restoreInterruptedUpdate, applyUpdate, checkForUpdate, detectInterruptedUpdate } from "../src/update.js";
import { createResourceManager } from "../src/resources.js";
const json = value => JSON.stringify(value);
test("legacy update and recovery cannot write or fetch in independent config", async () => {
 const root=await fs.mkdtemp(path.join(os.tmpdir(),"war169-owned-"));
 try {
  const dir=path.join(root,"comfyui-gateway"), rel="comfyui-gateway/workflows/example.json", live=path.join(root,rel);
  const backup=path.join(root,".update-backup","0.1.0"), pending=path.join(root,".update-backup","0.2.0");
  for(const d of [path.dirname(live),path.join(backup,"comfyui-gateway/workflows"),path.join(pending,"comfyui-gateway/workflows")]) await fs.mkdir(d,{recursive:true});
  await fs.writeFile(live,"LIVE"); await fs.writeFile(path.join(dir,"workflow-baseline.json"),json({previous:{[rel]:[]}}));
  await fs.writeFile(path.join(backup,rel),"OLD"); await fs.writeFile(path.join(pending,rel),"PENDING");
  await fs.writeFile(path.join(pending,".pending.json"),json({version:"0.2.0",files:[rel],existing:[rel],deleteList:[]}));
  const c=loadConfig({workflowDir:path.dirname(live),dataDir:path.join(root,"data"),outputDir:path.join(root,"outputs"),updateEnabled:true,updateManifestUrl:"http://127.0.0.1:1/manifest",resourcesIndexUrl:"http://127.0.0.1:1/index"});
  assert.equal(c.updateEnabled,false); assert.equal(c.independentMaintenance,true);
  for(const key of ["updateManifestUrl","updateManifestUrlBackup","resourcesIndexUrl","resourcesIndexUrlBackup"]) assert.equal(c[key],"");
  const config={...c,appRoot:root,rootDir:dir,version:"0.1.0",updateEnabled:true};
  assert.equal((await recoverWorkflowBackups(config)).restored.length,0);
  assert.equal((await detectInterruptedUpdate(config)).pending,true);
  await assert.rejects(restoreInterruptedUpdate(config),e=>e.code==="update_disabled");
  await assert.rejects(applyUpdate(config,{force:true}),e=>e.code==="update_disabled");
  const check=await checkForUpdate(config,{fetchRemote:true}); assert.equal(check.remote.fetched,false); assert.equal(check.canApply,false);
  assert.equal(await fs.readFile(live,"utf8"),"LIVE");
  assert.equal(await fs.readFile(path.join(pending,rel),"utf8"),"PENDING");
  assert.equal(await fs.readFile(path.join(backup,rel),"utf8"),"OLD");
  await assert.rejects(fs.access(path.join(backup,".workflow-recovery.json")));
 } finally { await fs.rm(root,{recursive:true,force:true}); }
});
test("local index is authoritative; missing/corrupt index does not read remote or stale cache", async () => {
 const root=await fs.mkdtemp(path.join(os.tmpdir(),"war169-index-"));
 let calls=0;
 const server=http.createServer((req,res)=>{calls++;res.end(json({schema:1,version:"REMOTE",packs:[],resources:[]}));});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const data=path.join(root,"data"), resources=path.join(root,"resources"), local=path.join(resources,"index.json"), cache=path.join(data,"resources-index.json");
 const index=v=>json({schema:1,version:v,packs:[],resources:[]});
 try {
  await fs.mkdir(data);await fs.mkdir(resources);await fs.writeFile(local,index("LOCAL"));await fs.writeFile(cache,index("CACHE"));
  const manager=createResourceManager({config:{independentMaintenance:true,rootDir:root,dataDir:data,comfyDir:root,comfyWorkflowsDir:"",resourcesIndexUrl:"http://127.0.0.1:"+server.address().port,resourcesIndexUrlBackup:"http://127.0.0.1:"+server.address().port,resourceConcurrency:1},setup:{loaderOptions:()=>({}),status:()=>({comfyReachable:false}),scan:async()=>({})},hardware:{gpuName:"Mock",vramTotalMb:32768,ramTotalBytes:1,ramFreeBytes:1,source:"test"},logger:null});
  await manager.init(); assert.equal(manager.status().indexVersion,"LOCAL");
  await manager.refresh(); assert.equal(manager.status().indexSource,"local");
  await fs.writeFile(local,"invalid");await manager.refresh();assert.equal(manager.status().indexSource,"none");assert.ok(manager.status().indexError);
  await fs.unlink(local);await manager.refresh();assert.equal(manager.status().indexSource,"none");
  assert.equal(calls,0);assert.equal(await fs.readFile(cache,"utf8"),index("CACHE"));
 } finally {await new Promise(r=>server.close(r));await fs.rm(root,{recursive:true,force:true});}
});
