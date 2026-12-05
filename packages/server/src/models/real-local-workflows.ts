import { createHash, randomUUID } from "node:crypto";
import { readFile, realpath, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { z } from "zod";
import { createHiveServiceProvider, createExecutionJournal, createHiveExecutionGate, createComfyClient, type Graph, type ComfyHistory } from "../../../../comfyui-gateway/src/local-workflow-runtime.js";
import { setTimeout as delay } from "node:timers/promises";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import { ensureComfyForGeneration } from "./tela-lifecycle.js";
import { createWorkflowCatalog } from "./workflow-catalog.js";
import type { LocalWorkflowConfig } from "./local-workflows.js";

const base = "http://127.0.0.1:8188";
const uuid = z.string().uuid();
const schema = z.object({
    version: z.literal(1),
    workspace: z.string().min(1),
    workflowDirectory: z.string().min(1),
    sourceDirectory: z.string().min(1),
    instance: z.string().regex(/^http:\/\/127\.0\.0\.1:8188\|[a-f0-9]{32}\|[1-9][0-9]*$/i),
    receiptRunId: uuid.nullable(),
}).strict();
export type RealWorkflowSettings = z.infer<typeof schema>;
const sourceHashes: Record<string,string> = {
    "comfy_execution/jobs.py":"7f6ffd59be21ea953085721f79f3db5ad753918cd88113b401e34fcd52557699",
    "execution.py":"b5b6c2bb2329733af194e55058aefb1da5b94f3a51b61933f15717f7dd0994a1",
    "server.py":"f0e76068391a1827d361281a599f8043811a6d82fc8ecb3d8d58efb9c348b9d2",
    "app/node_replace_manager.py":"f621413846ac4901e2bcd332ba2e2807580492cf3dc6a6df97d07e9d329a2c9a",
    "main.py":"441ea859b2458c37ec965f502acbd664e69ce3d09b54616551b3a9da1d982c2e",
    "comfy/model_management.py":"8a4d38171a7e8b7a67a699000f6a763c2ba9f71f4f518dc69c9202dea2bfde36",
    "comfy_extras/nodes_text.py":"d7de11f4528efa02e3fe8806fe76480876ed81bdf5d47898456a2a733b043395",
    "comfy_extras/nodes_primitive.py":"329963dd20fbf8985539b7b990780291f4b82ee9cfd42b96b571288b77eaa47a",
};
// 0.47.0: reviewed v0.46.2..4ff9e843 changes in the three changed
// files; receipt/prompt/history and queue handlers are unchanged.
const sourceHashes0470:Record<string,string> = {...sourceHashes,
    "server.py":"d002868baa85fed8802c67c928df52ad354aa957940a5f9655d224326442d3e8",
    "main.py":"def6a35dca4d5619847cd5b2716052cf1e29fbfa5d6ca2e5b4623f426624263e",
    "comfy/model_management.py":"84b64cc225006653c402eed8242638706c0e563bb737fa371c4b656712daeba7",
};
const sha=(value:string|Buffer)=>createHash("sha256").update(value).digest("hex");
const canonical=(value:unknown):unknown=>Array.isArray(value)?value.map(canonical):value&&typeof value==="object"?Object.fromEntries(Object.entries(value).sort().map(([k,v])=>[k,canonical(v)])):value;
const hashGraph=(g:unknown)=>sha(JSON.stringify(canonical(g)));
const get=async (url:string)=>{
    const res=await fetch(url,{method:"GET",redirect:"error",signal:AbortSignal.timeout(15000)});
    if(!res.ok)throw Error("Local backend metadata unavailable");
    return res.json();
};
export function realPaths(home=homedir()){
    return {comfyRoot:path.join(home,"projects/ComfyUI"),readinessConfig:path.join(home,"projects/hivemind/config/resource-backends.json"),cliPath:path.join(home,"projects/hivemind/bin/hive-resource"),journalDirectory:path.join(home,".local/state/canvas-lab/gateway-hive-execution")};
}
/** Static contract evidence from P5b-3b4, not a live receipt authorization.
 * Re-check the actual process, source and device; callers must separately
 * bind the current provider instance and successful CPU receipt. */
export async function verifyBackendSources(instance:string,home=homedir()){
    try{
        const pid=instance.split("|")[2];
        if(!/^\d+$/.test(pid)||!instance.startsWith(base+"|"))return false;
        const {comfyRoot}=realPaths(home);
        if(await realpath("/proc/"+pid+"/cwd")!==await realpath(comfyRoot))return false;
        // Read only the known device selector. Never log process environment.
        if(!(await readFile("/proc/"+pid+"/environ","utf8")).split("\0").includes("CUDA_VISIBLE_DEVICES=GPU-96dab581-460c-8495-1f64-3edb36b3af91"))return false;
        const stats=await get(base+"/system_stats");
        const version=stats.system?.comfyui_version;
        const hashes=version==="0.46.2"?sourceHashes:version==="0.47.0"?sourceHashes0470:undefined;
        if(!hashes||stats.devices?.length!==1||!String(stats.devices[0].name).includes("4090"))return false;
        for(const [name,digest] of Object.entries(hashes))if(sha(await readFile(path.join(comfyRoot,name)))!==digest)return false;
        return true;
    }catch{return false}
}
/** Validate actual released CPU smoke record and live history, not an
 * "enabled" boolean, a copied old proof, or a successful GPU job. */
export function verifyCpuReceipt(record:any,history:any,instance:string,runId:string){
    try{
        if(!uuid.safeParse(runId).success||record.id!==runId||record.owner!=="canvas-lab-gateway-"+runId||record.baseUrl!==base||record.instance!==instance||record.state!=="released"||record.releaseRequested!==true||record.submissionContract!=="comfy-receipt-v1"||record.allowFree!==false||record.maxPrompts!==1||record.attempts?.length!==1||!uuid.safeParse(record.leaseId).success)return false;
        const a=record.attempts[0],p=history.prompt,g=p?.[2],receipt=p?.[3]?.canvas_lab_gateway_receipt;
        if(a.state!=="terminal"||a.graphHashVersion!==3||!uuid.safeParse(a.promptId).success||a.promptId!==a.expectedPromptId||p[1]!==a.promptId||p[3]?.client_id!==a.clientId||a.receipt?.version!==1||!uuid.safeParse(a.receipt.nonce).success||receipt?.version!==1||receipt.nonce!==a.receipt.nonce||receipt.requestGraphSha256!==a.workflowSha256||a.receipt.requestGraphSha256!==a.workflowSha256||a.acceptedGraphSha256!==hashGraph(g)||a.workflowSha256!==hashGraph(g)||a.historySha256!==sha(JSON.stringify(history)))return false;
        if(history.status?.status_str!=="success"||history.status.completed!==true||a.terminalStatus?.status_str!=="success"||a.terminalStatus.completed!==true)return false;
        // The attestation smoke has exactly two CPU-only nodes and an
        // unambiguous token returned by SaveText. No model-bearing graph.
        const token="WAR-169 CS5 CPU receipt "+runId;
        const expected={"1":{class_type:"PrimitiveString",inputs:{value:token}},"2":{class_type:"SaveText",inputs:{text:["1",0],filename_prefix:"WAR169-CS5-"+runId+"/receipt",format:"txt"}}};
        const output=history.outputs?.["2"];
        return hashGraph(g)===hashGraph(expected)&&output?.text?.length===1&&output.text[0]===token&&output.files?.length===1&&output.files[0].type==="output"&&output.files[0].subfolder==="WAR169-CS5-"+runId&&output.files[0].filename==="receipt_00001.txt";
    }catch{return false}
}
export async function readRealWorkflowSettings(file:string,workspace:string):Promise<RealWorkflowSettings>{
    const s=schema.parse(JSON.parse(await readFile(file,"utf8")));
    if(![s.workspace,s.workflowDirectory,s.sourceDirectory].every(p=>path.isAbsolute(p))||path.resolve(s.workspace)!==path.resolve(workspace))throw Error("Local workflow config must match explicit workspace");
    return s;
}
export function createRealWorkflowConfig(s:RealWorkflowSettings,home=homedir(),onDemand=false,settingsFile?:string):LocalWorkflowConfig{
    const paths=realPaths(home);
    let instanceId=s.instance,receiptRunId=s.receiptRunId;
    const provider=createHiveServiceProvider({baseUrl:base,readinessConfig:paths.readinessConfig,cliPath:paths.cliPath,verifyReceiptContract:async instance=>{
        if(instance!==instanceId||!receiptRunId||!await verifyBackendSources(instance,home))return false;
        try{
            const record=JSON.parse(await readFile(path.join(paths.journalDirectory,receiptRunId+".json"),"utf8"));
            const id=record.attempts?.[0]?.promptId;
            if(!uuid.safeParse(id).success)return false;
            const history=(await get(base+"/history/"+id))[id];
            return verifyCpuReceipt(record,history,instance,receiptRunId)&&await provider.lookup(record.leaseId)===null;
        }catch{return false}
    }});
    const catalog=createWorkflowCatalog({directory:s.workflowDirectory,objectInfo:()=>get(base+"/object_info"),free:{sourceDirectory:s.sourceDirectory,dataDirectory:path.join(s.workspace,"local-workflows")}});
    const verifyAdmission=async()=>{try{return await provider.submissionContractFor(instanceId)==="comfy-receipt-v1"}catch{return false}};
    // Called only under LocalWorkflowExecutor's journal lock and preparation slot.
    const activate=async()=>{
        await ensureComfyForGeneration();
        const instance=await provider.instance();
        if(instance===instanceId&&await verifyAdmission())return;
        if(!await verifyBackendSources(instance,home))throw new ModelExecutionError("MODEL_CONFIG_MISSING","ComfyUI 当前实例源码未验证");
        const journal=createExecutionJournal(paths.journalDirectory);
        if(journal.unresolved().length)throw new ModelExecutionError("MODEL_BUSY","ComfyUI 有待对账任务");
        const runId=randomUUID(),token="WAR-169 CS5 CPU receipt "+runId;
        const proofProvider=createHiveServiceProvider({baseUrl:base,readinessConfig:paths.readinessConfig,cliPath:paths.cliPath,verifyReceiptContract:async i=>i===instance&&await verifyBackendSources(i,home)});
        const gate=createHiveExecutionGate({provider:proofProvider,journal,baseUrl:base,uuid:()=>runId});
        const client=createComfyClient({baseUrl:base,executionGate:gate,retryAttempts:1});
        const graph:Graph={"1":{class_type:"PrimitiveString",inputs:{value:token}},"2":{class_type:"SaveText",inputs:{text:["1",0],filename_prefix:"WAR169-CS5-"+runId+"/receipt",format:"txt"}}};
        let history:ComfyHistory|null=null;
        try{
            await gate.run({maxPrompts:1},async()=>{
                const ack=await client.submit(graph,{requestId:runId,signal:AbortSignal.timeout(30000)});
                for(let i=0;i<100;i++){
                    history=await client.history(ack.promptId,{signal:AbortSignal.timeout(10000)});
                    if(["success","error"].includes(history?.status?.status_str??""))break;
                    await delay(200);
                }
                if(!history?.status.completed||history.status.status_str!=="success")throw Error("CPU receipt failed");
                const file=history.outputs?.["2"]?.files?.[0];
                if(!file||file.subfolder!=="WAR169-CS5-"+runId||file.filename!=="receipt_00001.txt"||await readFile(path.join(paths.comfyRoot,"output",file.subfolder,file.filename),"utf8")!==token)throw Error("CPU output mismatch");
            });
            const record=JSON.parse(await readFile(path.join(paths.journalDirectory,runId+".json"),"utf8"));
            if(!verifyCpuReceipt(record,history,instance,runId)||await provider.lookup(record.leaseId)!==null||journal.unresolved().length)throw Error("CPU receipt not verified");
            instanceId=instance;receiptRunId=runId;
            if(!await verifyAdmission())throw Error("ComfyUI instance changed");
            if(settingsFile){
                const next=settingsFile+"."+runId+".tmp";
                await writeFile(next,JSON.stringify({...s,instance:instanceId,receiptRunId},null,2),{mode:0o600,flag:"wx"});
                await rename(next,settingsFile);
            }
        }finally{await gate.suspendClosedRun();}
    };
    const list=async()=> (await catalog.list()).map(d=>onDemand&&d.nativeGeneration?.enabled?{...d,startable:true,nativeGeneration:{...d.nativeGeneration,label:d.nativeGeneration.label+" · ComfyUI"}}:d);
    return {baseUrl:base,journalDirectory:paths.journalDirectory,provider,resolve:catalog.resolve,catalog:onDemand?list:catalog.list,management:catalog.management,manage:catalog.manage,verifyAdmission,...(onDemand?{activate}:{})};
}
