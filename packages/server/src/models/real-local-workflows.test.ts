import {test} from "node:test";
import assert from "node:assert/strict";
import {createHash,randomUUID} from "node:crypto";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {verifyCpuReceipt,readRealWorkflowSettings,realPaths,createRealWorkflowConfig} from "./real-local-workflows.js";
const hash=(v:unknown)=>createHash("sha256").update(JSON.stringify(v)).digest("hex");
const canon=(v:any):any=>Array.isArray(v)?v.map(canon):v&&typeof v==="object"?Object.fromEntries(Object.entries(v).sort().map(([k,x])=>[k,canon(x)])):v;
function fixture(){
 const instance="http://127.0.0.1:8188|"+"a".repeat(32)+"|123";
 const runId=randomUUID(),promptId=randomUUID(),clientId="gateway-"+randomUUID(),nonce=randomUUID(),token="WAR-169 CS5 CPU receipt "+runId;
 const g={"1":{class_type:"PrimitiveString",inputs:{value:token}},"2":{class_type:"SaveText",inputs:{text:["1",0],filename_prefix:"WAR169-CS5-"+runId+"/receipt",format:"txt"}}};
 const sha=hash(canon(g)),receipt={version:1,nonce,requestGraphSha256:sha};
 const status={status_str:"success",completed:true};
 const history={prompt:[0,promptId,g,{client_id:clientId,canvas_lab_gateway_receipt:receipt},["2"]],outputs:{"2":{text:[token],files:[{filename:"receipt_00001.txt",subfolder:"WAR169-CS5-"+runId,type:"output"}]}},status};
 const record={id:runId,owner:"canvas-lab-gateway-"+runId,instance,baseUrl:"http://127.0.0.1:8188",state:"released",releaseRequested:true,submissionContract:"comfy-receipt-v1",allowFree:false,maxPrompts:1,leaseId:randomUUID(),attempts:[{state:"terminal",graphHashVersion:3,promptId,expectedPromptId:promptId,clientId,receipt,workflowSha256:sha,acceptedGraphSha256:sha,terminalStatus:status,historySha256:hash(history)}]};
 return {instance,runId,record,history};
}
test("CPU receipt binds one exact current instance, terminal journal and matching accepted graph",()=>{
 const f=fixture(),ok=(x=f)=>verifyCpuReceipt(x.record,x.history,x.instance,x.runId);
 assert(ok());
 assert(!ok({...f,instance:f.instance.replace("|123","|124")}));
 assert(!ok({...f,runId:randomUUID()}));
 for(const change of [
  (x:any)=>x.record.state="reconcile",
  (x:any)=>x.record.releaseRequested=false,
  (x:any)=>x.record.attempts.push(x.record.attempts[0]),
  (x:any)=>x.record.attempts[0].promptId=randomUUID(),
  (x:any)=>x.history.prompt[3].client_id="foreign",
  (x:any)=>x.history.prompt[3].canvas_lab_gateway_receipt.nonce=randomUUID(),
  (x:any)=>x.history.outputs["2"].files[0].type="temp",
  (x:any)=>x.history.status.completed=false,
  (x:any)=>x.history.prompt[2]["3"]={class_type:"UNETLoader",inputs:{}},
 ]){
   const x=JSON.parse(JSON.stringify(f));change(x);assert(!ok(x));
 }
 // Rehashing altered history/graph cannot make it a CPU smoke proof.
 const x=JSON.parse(JSON.stringify(f));x.history.prompt[2]["1"].inputs.value="other";
 const a=x.record.attempts[0];a.workflowSha256=a.acceptedGraphSha256=hash(canon(x.history.prompt[2]));a.receipt.requestGraphSha256=a.workflowSha256;x.history.prompt[3].canvas_lab_gateway_receipt.requestGraphSha256=a.workflowSha256;a.historySha256=hash(x.history);
 assert(!ok(x));
 assert(!verifyCpuReceipt(f.record,undefined,f.instance,f.runId));
});
test("explicit config is workspace bound; no arbitrary endpoint or lease directory or enable flag",async()=>{
 const root=await mkdtemp(join(tmpdir(),"canvas-real-config-"));
 try{
 const settings={version:1,workspace:join(root,"workspace"),workflowDirectory:join(root,"workflows"),sourceDirectory:join(root,"sources"),instance:fixture().instance,receiptRunId:null};
 const file=join(root,"config.json");await writeFile(file,JSON.stringify(settings));
 const valid=await readRealWorkflowSettings(file,settings.workspace);assert.deepEqual(valid,settings);
 assert.equal(createRealWorkflowConfig(valid,root).journalDirectory,realPaths(root).journalDirectory);
 assert.equal(createRealWorkflowConfig(valid,root).baseUrl,"http://127.0.0.1:8188");
 await assert.rejects(()=>readRealWorkflowSettings(file,root),/match explicit workspace/);
 for(const extra of [{baseUrl:"http://localhost:8188"},{journalDirectory:root},{enabled:true},{instance:"http://127.0.0.1:9000|"+ "a".repeat(32)+"|123"},{receiptRunId:"../../test"},{workflowDirectory:"relative"}]){
  await writeFile(file,JSON.stringify({...settings,...extra}));await assert.rejects(()=>readRealWorkflowSettings(file,settings.workspace));
 }
 }finally{await rm(root,{recursive:true,force:true})}
});
