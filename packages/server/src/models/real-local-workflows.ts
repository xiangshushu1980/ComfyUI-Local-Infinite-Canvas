import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import { readFile, realpath } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { z } from "zod";
import { createHiveServiceProvider } from "../../../../comfyui-gateway/src/local-workflow-runtime.js";
import { createWorkflowCatalog } from "./workflow-catalog.js";
import type { LocalWorkflowConfig } from "./local-workflows.js";

const exec=promisify(execFile);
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
        for(const [name,digest] of Object.entries(sourceHashes))if(sha(await readFile(path.join(comfyRoot,name)))!==digest)return false;
        const stats=await get(base+"/system_stats");
        return stats.system?.comfyui_version==="0.46.2"&&stats.devices?.length===1&&String(stats.devices[0].name).includes("4090");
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
/** The installed old Gateway predates the shared flock. Do not
 * coexist with its unguarded submit path. This is a check, not a stop. */
export async function legacyGatewayInactive(){
    try{
        const {stdout}=await exec("/usr/bin/systemctl",["--user","show","canvas-lab-gateway.service","-p","ActiveState","--value"],{timeout:5000,encoding:"utf8"});
        return stdout.trim()==="inactive";
    }catch{return false}
}
export async function readRealWorkflowSettings(file:string,workspace:string):Promise<RealWorkflowSettings>{
    const s=schema.parse(JSON.parse(await readFile(file,"utf8")));
    if(![s.workspace,s.workflowDirectory,s.sourceDirectory].every(p=>path.isAbsolute(p))||path.resolve(s.workspace)!==path.resolve(workspace))throw Error("Local workflow config must match explicit workspace");
    return s;
}
export function createRealWorkflowConfig(s:RealWorkflowSettings,home=homedir()):LocalWorkflowConfig{
    const paths=realPaths(home);
    const provider=createHiveServiceProvider({baseUrl:base,readinessConfig:paths.readinessConfig,cliPath:paths.cliPath,verifyReceiptContract:async instance=>{
        if(instance!==s.instance||!s.receiptRunId||!await legacyGatewayInactive()||!await verifyBackendSources(instance,home))return false;
        try{
            const record=JSON.parse(await readFile(path.join(paths.journalDirectory,s.receiptRunId+".json"),"utf8"));
            const id=record.attempts?.[0]?.promptId;
            if(!uuid.safeParse(id).success)return false;
            const history=(await get(base+"/history/"+id))[id];
            return verifyCpuReceipt(record,history,instance,s.receiptRunId)&&await provider.lookup(record.leaseId)===null;
        }catch{return false}
    }});
    const catalog=createWorkflowCatalog({directory:s.workflowDirectory,objectInfo:()=>get(base+"/object_info"),free:{sourceDirectory:s.sourceDirectory,dataDirectory:path.join(s.workspace,"local-workflows")}});
    const verifyAdmission=async()=>{try{return await provider.submissionContractFor(s.instance)==="comfy-receipt-v1"}catch{return false}};
    return {baseUrl:base,journalDirectory:paths.journalDirectory,provider,resolve:catalog.resolve,catalog:catalog.list,management:catalog.management,manage:catalog.manage,verifyAdmission};
}
