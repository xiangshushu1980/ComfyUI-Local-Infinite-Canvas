import { readFileSync,realpathSync,mkdtempSync,writeFileSync,rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join,resolve,relative,isAbsolute } from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import type {CameraEvidenceRef} from "./professional-frame.js";
import {hash} from "../director-domain/store.js";

const compiler=fileURLToPath(new URL("../../compiler/compiler.py",import.meta.url));
const sha=(v:string)=>/^[a-f0-9]{64}$/.test(v);
function pinned(path:string,digest:string){
    if(!sha(digest))throw Error("invalid SHA256");
    const bytes=readFileSync(path);
    if(hash(bytes)!==digest)throw Error("frozen compiler file changed");
    return bytes;
}
export type WorkflowRunner={script:string;sha256:string};
function planWorkflow(python:string,runner:WorkflowRunner,u:any){
    pinned(runner.script,runner.sha256);
    const dir=mkdtempSync(join(tmpdir(),"war44-offline-h3-"));
    try{
        const request=join(dir,"input.json"),out=join(dir,"plan");
        writeFileSync(request,JSON.stringify(u.request),{mode:0o600,flag:"wx"});
        // Existing runner's DEFAULT mode is offline. No --check, --execute, lease, upload, or network call.
        const proc=spawnSync(python,["-B",runner.script,"run","--request",request,"--output-dir",out],{encoding:"utf8",timeout:30000,maxBuffer:1024*1024});
        if(proc.error||proc.status!==0)throw Error("fixed workflow offline planner failed");
        const files=Object.fromEntries(["request.json","definition.json","workflow.json","receipt.json"].map(name=>{
            const bytes=readFileSync(join(out,name));return [name,{sha256:hash(bytes),raw:bytes.toString("utf8")}];
        }));
        const r=JSON.parse(files["request.json"].raw),d=JSON.parse(files["definition.json"].raw),
            g=JSON.parse(files["workflow.json"].raw),receipt=JSON.parse(files["receipt.json"].raw);
        if(receipt.status!=="planned"||receipt.prompt_id!==undefined||receipt.outputs?.length!==0||
            d.id!==u.target||r.workflow!==u.target||!sha(d.definition_sha256)||!sha(d.template_sha256)||
            receipt.definition_sha256!==d.definition_sha256||receipt.template_sha256!==d.template_sha256||
            JSON.stringify(receipt.request)!==JSON.stringify(r))throw Error("offline workflow receipt mismatch");
        for(const [key,val] of Object.entries(u.request.parameters))if(r.parameters[key]!==val)throw Error("offline workflow parameter mismatch");
        if(r.references.length!==u.references.length||!r.references.every((ref:any,i:number)=>ref.path===u.references[i].path&&ref.sha256===u.references[i].sha256))throw Error("offline workflow reference mismatch");
        for(const [key,val] of Object.entries(r.parameters)){
            const [node,field]=d.parameters[key].target;
            if(g[node]?.inputs?.[field]!==val)throw Error("offline graph parameter binding mismatch");
        }
        const [node,field]=d.output.prefix_target;
        if(g[node]?.inputs?.[field]!==receipt.prefix)throw Error("offline graph output binding mismatch");
        // Match the installed catalog bytes as well as the runner's self-reported hashes.
        const catalog=resolve(runner.script,"../../assets/workflows");
        pinned(join(catalog,u.target+".json"),d.definition_sha256);
        pinned(join(catalog,d.template),d.template_sha256);
        pinned(runner.script,runner.sha256);
        return {status:"planned",runnerSha256:runner.sha256,definitionSha256:d.definition_sha256,templateSha256:d.template_sha256,files};
    }finally{rmSync(dir,{recursive:true,force:true});}
}
export function verifyProfessionalHandoff(root:string,handoffSha:string,planBytes:Buffer){
    if(!sha(handoffSha))throw Error("invalid handoff SHA");
    // Only local operator-staged content-addressed handoffs, not HTTP-controlled paths.
    const base=realpathSync(join(root,"handoffs"));
    const dir=realpathSync(join(base,handoffSha));
    if(dir!==join(base,handoffSha))throw Error("handoff directory escaped");
    const file=join(dir,"handoff.json");
    if(realpathSync(file)!==file)throw Error("handoff file escaped");
    const h=JSON.parse(pinned(file,handoffSha).toString("utf8"));
    if(typeof h.directorPackage!=="string"||!h.documents?.[h.directorPackage])throw Error("formal DirectorPackage required");
    const packageRecord=h.documents[h.directorPackage];
    const within=(p:string)=>{
        const full=realpathSync(resolve(dir,p)),r=relative(dir,full);
        if(r===".."||r.startsWith("../")||isAbsolute(r))throw Error("handoff source escaped");
        return full;
    };
    // Stage all documents/references in the same local immutable handoff directory.
    for(const v of Object.values(h.documents) as {path:string;sha256:string}[])pinned(within(v.path),v.sha256);
    if(!pinned(within(packageRecord.path),packageRecord.sha256).equals(planBytes))throw Error("handoff Plan differs from frozen canonical bytes");
    if(h.units?.length!==1)throw Error("I3 supports exactly one generation unit");
    for(const r of h.units[0].references)pinned(within(r.asset.path),r.asset.sha256);
    return {h,file,within};
}
export function compileProfessional(root:string,python:string,runner:WorkflowRunner,handoffSha:string,planBytes:Buffer,requestSha:string,cameraEvidence?:CameraEvidenceRef[]){
    const {h,file,within}=verifyProfessionalHandoff(root,handoffSha,planBytes);
    const result=spawnSync(python,[compiler,file,"--sha256",handoffSha],{encoding:"utf8",timeout:30000,maxBuffer:8*1024*1024});
    if(result.error||result.status!==0)throw Error("professional H3 compiler rejected: "+String(result.stderr||result.error?.message).slice(0,500));
    const compiled=JSON.parse(result.stdout),u=compiled.units?.[0];
    if(compiled.handoff_sha256!==handoffSha||compiled.units.length!==1||!u||u.fps!==24)throw Error("invalid compiled unit");
    // I3 real route uses existing fixed fast Ref2VA only.
    if(u.target!=="h3-fast-v1")throw Error("unsupported I3 compiler target");
    if(JSON.stringify(u.shots?.map((s:any)=>s.shot?.id))!==JSON.stringify(["S01","S02"]))throw Error("I3 requires exactly S01 and S02");
    const width=u.request?.parameters?.width;
    const height=u.request?.parameters?.height;
    const prompt=u.request?.parameters?.prompt;
    if(typeof prompt!=="string"||!prompt.trim()||![width,height,u.frames,u.fps].every(x=>Number.isSafeInteger(x)&&x>0))throw Error("invalid compiled media specification");
    const workflowPlan=planWorkflow(python,runner,u);
    // Recheck local frozen input bytes after external process. Exact output and source
    // identities persist in the Segment artifact; no generation receipt is implied.
    pinned(file,handoffSha);
    for(const v of Object.values(h.documents) as {path:string;sha256:string}[])pinned(within(v.path),v.sha256);
    for(const r of h.units[0].references)pinned(within(r.asset.path),r.asset.sha256);
    return Buffer.from(JSON.stringify({kind:"segment-manifest/1",professional:true,requestSha,planSha256:hash(planBytes),handoffSha256:handoffSha,
        prompt,expectedMedia:{width,height,fps:u.fps,frames:u.frames,audio:true},compiled,workflowPlan,...(cameraEvidence?{cameraEvidence}:{}),executionEnabled:false}));
}
