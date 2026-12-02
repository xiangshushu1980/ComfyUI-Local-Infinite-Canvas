import {test} from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import fs from "node:fs/promises";
import path from "node:path";
import {standaloneHiveOptions,lockStandaloneHiveJournal} from "../src/standalone-hive.js";
import {createGatewayApp,stopGateway} from "../src/server.js";
import http from "node:http";

test("standalone defaults deny; explicit local mode fixes origin, journal and operation",()=>{
 assert.deepEqual(standaloneHiveOptions({args:[],home:"/fixture"}),{});
 const opt=standaloneHiveOptions({args:["--enable-hive-execution"],home:"/fixture",comfyUrl:"http://127.0.0.1:8188/"});
 assert.equal(opt.comfyUrl,"http://127.0.0.1:8188");
 assert.equal(opt.hiveJournalDir,"/fixture/.local/state/canvas-lab/gateway-hive-execution");
 assert.equal(opt.reconcileOnly,false);
 assert.equal(standaloneHiveOptions({args:["--reconcile-hive-execution"],home:"/fixture",comfyUrl:opt.comfyUrl}).reconcileOnly,true);
 for(const url of ["http://localhost:8188","http://127.0.0.1:8189","http://127.0.0.1:8188/foo"]){
  assert.throws(()=>standaloneHiveOptions({args:["--enable-hive-execution"],home:"/fixture",comfyUrl:url}),/fixed configured/);
 }
 assert.throws(()=>standaloneHiveOptions({args:["--other"],home:"/fixture"}),/Unknown/);
});
test("kernel journal lock prevents second standalone/reconciler and reopens after release",async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),"war169-lock-"));
 t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const close=lockStandaloneHiveJournal(dir);
 try{assert.throws(()=>lockStandaloneHiveJournal(dir),/already locked/);}finally{close();}
 lockStandaloneHiveJournal(dir)();
});
test("managed external maintenance routes refuse without touching loopback helper or frontend",async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),"war169-ops-"));
 const frontend=path.join(dir,"frontend");await fs.mkdir(path.join(frontend,"scripts"),{recursive:true});
 await fs.writeFile(path.join(frontend,"scripts/app.js"),"fixture");await fs.writeFile(path.join(frontend,"index.html"),"fixture");
 const wf=path.join(dir,"workflows");await fs.mkdir(wf);
 await fs.writeFile(path.join(wf,"registry.json"),JSON.stringify({workflows:[]}));
 let helperCalls=0;const helper=http.createServer((req,res)=>{helperCalls++;res.end("{}");});
 await new Promise(r=>helper.listen(0,"127.0.0.1",r));
 const helperUrl="http://127.0.0.1:"+helper.address().port;
 let server,g;
 t.after(async()=>{if(g)await stopGateway({tasks:g.tasks,comfy:g.comfy,setup:g.setup,server,abortActiveRequests:g.abortActiveRequests});helper.closeAllConnections();await new Promise(r=>helper.close(r));await fs.rm(dir,{recursive:true,force:true});});
 g=await createGatewayApp({dataDir:path.join(dir,"data"),outputDir:path.join(dir,"out"),workflowDir:wf,comfyDir:dir,comfyFrontendDir:frontend,comfyWorkflowsDir:wf,comfyUrl:helperUrl,hive0ServiceUrl:helperUrl,launcherControlUrl:helperUrl,scanOnStart:false,watchWorkflows:false});
 server=g.app.listen(0,"127.0.0.1");await new Promise(r=>server.once("listening",r));
 const base="http://127.0.0.1:"+server.address().port;
 const baseline=helperCalls;
 for(const route of ["/api/system/restart-comfy","/api/system/restart-canvas-lab","/api/resources/install","/api/setup/directories"]){
  const resp=await fetch(base+route,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({ids:["test"],comfyDir:dir})});
  assert.equal(resp.status,409,route);assert.equal((await resp.json()).error.code,"managed_maintenance_required");
 }
 assert.equal(helperCalls,baseline);await assert.rejects(fs.access(path.join(frontend,"extensions/local-canvas/open-workflow.js")));
});
