import {spawn,spawnSync} from "node:child_process";
import {readFileSync,realpathSync,lstatSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {hash} from "../director-domain/store.js";
import type {LiveLease} from "../director-domain/authorized-store.js";
import type {AttemptIdentity,Receipt} from "../director-domain/task-store.js";
import type {WorkflowRunner} from "./professional-compiler.js";
export type NativeH3Config={hiveCli:string;hiveSha256:string;workerSha256:string};
export const worker=fileURLToPath(new URL("../../director-contract/native_h3.py",import.meta.url));
export function nativeConfig(cli:string):NativeH3Config {
    const hiveCli=realpathSync(cli);
    return {hiveCli,hiveSha256:hash(readFileSync(hiveCli)),workerSha256:hash(readFileSync(worker))};
}
export function expectedOwner(taskId:string){return "canvas-lab-chatgpt-dcr-WAR44-"+taskId;}
export function readHiveLease(config:NativeH3Config,leaseId:string,owner:string):LiveLease{
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(leaseId)||hash(readFileSync(config.hiveCli))!==config.hiveSha256)throw Error("Hive identity/config mismatch");
    const p=spawnSync(config.hiveCli,["occupancy","--json"],{encoding:"utf8",timeout:10000,maxBuffer:1024*1024});
    if(p.error||p.status!==0)throw Error("Hive occupancy unavailable");
    const r=JSON.parse(p.stdout).leases?.[leaseId],expiresAt=Date.parse(r?.expiresAt);
    if(r?.id!==leaseId||r.owner!==owner||r.releasedAt||!Array.isArray(r.resources)||r.resources.length!==1||r.resources[0]!=="gpu:0"||!Number.isSafeInteger(expiresAt)||expiresAt<=Date.now())throw Error("live Hive lease missing or foreign");
    return {id:leaseId,owner,resource:"gpu:0",expiresAt};
}
export function verifyHiveLease(config:NativeH3Config,l:LiveLease){
    try{return l.resource==="gpu:0"&&readHiveLease(config,l.id,l.owner).expiresAt>=l.expiresAt;}catch{return false;}
}
export function runNative(config:NativeH3Config,runner:WorkflowRunner,python:string,dir:string,action:"submit"|"recover"){
    if(hash(readFileSync(worker))!==config.workerSha256)throw Error("native worker changed");
    return new Promise<void>((resolve,reject)=>{
        const child=spawn(python,["-B",worker,action,"--run-dir",dir,"--runner",runner.script,"--runner-sha",runner.sha256,"--hive-cli",config.hiveCli,"--hive-sha",config.hiveSha256],{stdio:"ignore"});
        child.once("error",()=>reject(Error("native worker unavailable")));
        child.once("exit",code=>code===0?resolve():reject(Error("native execution unresolved; retain original lease and reconcile")));
    });
}
function local(dir:string,name:string){
    const p=join(dir,name);
    if(!lstatSync(p).isFile()||realpathSync(p)!==p)throw Error("native evidence path mismatch");
    return readFileSync(p);
}
export function terminalReceipt(dir:string,a:AttemptIdentity,request:string,segmentSha:string,leaseId:string):Receipt{
    const context=JSON.parse(local(dir,"context.json").toString()),sendRaw=local(dir,"send.json"),send=JSON.parse(sendRaw.toString()),
        hRaw=local(dir,"history.json"),h=JSON.parse(hRaw.toString()),t=JSON.parse(local(dir,"terminal.json").toString()),pid=JSON.parse(local(dir,"prompt.json").toString()).promptId;
    if(hash(request)!==a.requestSha||context.request!==request||context.attemptId!==a.attemptId||context.requestSha!==a.requestSha||context.segmentSha!==segmentSha||hash(context.segment)!==segmentSha||context.leaseId!==leaseId||context.owner!==expectedOwner(JSON.parse(request).taskId)||
       ![send,t].every(x=>x.attemptId===a.attemptId&&x.requestSha===a.requestSha&&x.segmentSha===segmentSha&&x.leaseId===leaseId)||
       t.sendSha!==hash(sendRaw)||t.historySha!==hash(hRaw)||t.promptId!==pid||!/^[A-Za-z0-9_-]{1,128}$/.test(pid)||
       send.clientId!=="war44-"+a.attemptId||h.prompt?.[1]!==pid||h.prompt?.[3]?.client_id!==send.clientId||
       // Python canonicalizes keys; use sorted comparison rather than insertion order.
       canonical(h.prompt?.[2])!==canonical(send.graph))throw Error("native receipt lineage mismatch");
    const s=h.status,outcome=t.outcome;
    if(outcome==="failed"){
        if(s?.status_str!=="error"||t.outputs?.length!==0)throw Error("unverified native failure");
        return {...a,outcome,externalId:null,externalIds:{comfyPromptId:pid},evidence:"native history "+t.historySha+" send "+t.sendSha};
    }
    if(outcome!=="success"||s?.completed!==true||s.status_str!=="success"||t.outputs?.length!==1)throw Error("unverified native success");
    const o=t.outputs[0],content=local(dir,"output-00.mp4");
    const segment=JSON.parse(context.segment),definition=JSON.parse(segment.workflowPlan.files["definition.json"].raw);
    const outputs=h.outputs?.[definition.output.node]?.[definition.output.field];
    if(!Array.isArray(outputs)||outputs.length!==1||canonical(outputs[0])!==canonical(o.comfyui)||o.comfyui?.type!=="output")throw Error("native output metadata mismatch");
    if(o.path!==join(dir,"output-00.mp4")||content.length!==o.bytes||content.length>128*1024*1024||content.length<12||content.subarray(4,8).toString()!=="ftyp"||hash(content)!==o.sha256)throw Error("native output SHA mismatch");
    return {...a,outcome,externalId:null,externalIds:{comfyPromptId:pid},evidence:"native history "+t.historySha+" send "+t.sendSha,content};
}
function canonical(x:any):string{
    if(x===null||typeof x!=="object")return JSON.stringify(x);
    if(Array.isArray(x))return "["+x.map(canonical).join(",")+"]";
    return "{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}";
}
