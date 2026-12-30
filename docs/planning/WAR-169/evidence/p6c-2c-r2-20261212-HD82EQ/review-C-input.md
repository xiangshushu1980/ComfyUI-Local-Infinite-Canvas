Independent code review WAR-169 C2c-R2 frozen Git 39308f7e1f8a23e528d12e38085be30f838562d4, base 0d7064a. Review ONLY assigned scope from supplied original files, no tools, commands, delegation or writes. Context: personal local Canvas and native PI share one RTX4090 Hive exclusive resource; one canonical lifecycle, no new controller; strict existing v1 before_load Hook, Strata control 0.1.78 single FIFO, CPU vision, lazy. POST /unload nonblocking FIFO returns 409 busy or 200 unloaded/not loaded; health/status alone not terminal. Production legacy PI still running, no real activation; approved future coordinated deployment only. Candidate tests latest resource 164/164, prior base104/104, TypeScript three pre-existing diagnostics. Previous P1 fixes independent watchdog and no late permit publication, reconcile absent dead-owner release-intent. Tests are mock/controlled not production. Identify concrete P0/P1 safety or normal usability bugs and P2 separately, cite file/function and exact sequence, propose smallest fix and regression. Distinguish candidate logic, explicit deployment prerequisites and genuine production blockers; avoid speculative issues or architecture expansion. Return ACCEPT / TARGETED-REVISION / BLOCK / UNKNOWN, max 650 words. Do not claim production acceptance.
Assigned scope C: Activation contract, socket PI restart compatibility, trusted migration/rollback, offline recovery and reproducible release, disabled activation and failure paths

===== packages/server/src/models/strata-runtime-contract.ts =====
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, lstat, realpath, open } from "node:fs/promises";
import {constants} from "node:fs";
import { isAbsolute,dirname,resolve } from "node:path";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import { linuxProcessIdentity } from "./strata-lifecycle.js";
import type { DrainIdentity } from "./strata-lease-protocol.js";
import { createGpuAdmissionProbe, type ServiceIdentity } from "../../../../comfyui-gateway/src/gpu-admission.js";

const paused=()=>new ModelExecutionError("MODEL_TASK_PAUSED","Strata 新版资源协议未激活或运行契约已变化");
const hex=(s:unknown,n:number)=>typeof s==="string"&&s.length===n&&/^[0-9a-f]+$/.test(s);
const digest=(data:Buffer|string)=>createHash("sha256").update(data).digest("hex");
const units=["strata-qwen4-512k.service","strata-caller.service","canvas-lab-web.service"] as const;
type Unit=typeof units[number];
const fixedUnits=[units[0],units[2]] as const;
type FixedUnit=typeof fixedUnits[number];
export type RuntimeInstance={invocation:string;pid:number;bootId:string;pidStartTime:string;cmdlineSha256:string};
const roles=["controller","profile","hook","piBundle","canvasEntry","piEntry","piController"] as const;
type Role=typeof roles[number];
type Artifact={path:string;sha256:string};
/** Issued by the explicitly authorized deployment procedure, only after old
 * writers/control have stopped, reviewed immutable files are installed, and
 * new instances started from those files. NOT constructed from current live
 * snapshots or a user-supplied flag. Same-user trusted deployment boundary. */
export type StrataActivationReceipt={
    version:2;protocol:"fenced-fifo-v1";release:string;model:string;
    instances:Record<FixedUnit,RuntimeInstance>;
    piLaunch:{unitSha256:string;cmdlineSha256:string};
    artifacts:Record<Role,Artifact>;
};
export type PiLaunchObservation={unitSha256:string;state:"stopped"}|{unitSha256:string;state:"running";instance:RuntimeInstance};
type RuntimeIO={
    instance(unit:Unit):Promise<RuntimeInstance>;
    piLaunch():Promise<PiLaunchObservation>;
    artifact(file:string):Promise<Buffer>;
    health():Promise<unknown>;
    status():Promise<unknown>;
};
const validInstance=(i:RuntimeInstance)=>i&&hex(i.invocation,32)&&Number.isSafeInteger(i.pid)&&i.pid>0&&typeof i.bootId==="string"&&/^[0-9a-f-]{36}$/i.test(i.bootId)&&/^\d+$/.test(i.pidStartTime)&&hex(i.cmdlineSha256,64);
const sameInstance=(a:RuntimeInstance,b:RuntimeInstance)=>a.invocation===b.invocation&&a.pid===b.pid&&a.bootId===b.bootId&&a.pidStartTime===b.pidStartTime&&a.cmdlineSha256===b.cmdlineSha256;
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);

export function createStrataRuntimeContract(receipt:StrataActivationReceipt,io:RuntimeIO){
    // Validate/copy trusted release receipt once, never synthesize it from disk.
    if(!receipt||receipt.version!==2||receipt.protocol!=="fenced-fifo-v1"||!hex(receipt.release,40)||typeof receipt.model!=="string"||!receipt.model)throw paused();
    const r=structuredClone(receipt);
    for(const unit of fixedUnits)if(!validInstance(r.instances?.[unit]))throw paused();
    if(!hex(r.piLaunch?.unitSha256,64)||!hex(r.piLaunch?.cmdlineSha256,64))throw paused();
    for(const role of roles){
        const a=r.artifacts?.[role];if(!a||!isAbsolute(a.path)||!hex(a.sha256,64))throw paused();
    }
    if(new Set(roles.map(k=>r.artifacts[k].path)).size!==roles.length)throw paused();
    const contractSha256=digest(JSON.stringify({protocol:r.protocol,release:r.release,model:r.model,instances:fixedUnits.map(k=>[k,r.instances[k]]),piLaunch:r.piLaunch,artifacts:roles.map(k=>[k,r.artifacts[k]])}));
    async function verifyInstances(){
        for(const unit of fixedUnits)if(!sameInstance(r.instances[unit],await io.instance(unit)))throw paused();
        const pi=await io.piLaunch();
        if(!pi||pi.unitSha256!==r.piLaunch.unitSha256)throw paused();
        if(pi.state==="running"){
            if(!validInstance(pi.instance)||pi.instance.cmdlineSha256!==r.piLaunch.cmdlineSha256||pi.instance.bootId!==r.instances[units[0]].bootId)throw paused();
        }else if(pi.state!=="stopped")throw paused();
    }
    async function identity():Promise<DrainIdentity>{
        await verifyInstances();
        const bytes=await Promise.all(roles.map(async role=>{
            const a=r.artifacts[role],data=await io.artifact(a.path);
            if(digest(data)!==a.sha256)throw paused();
            return data;
        }));
        const config:unknown=JSON.parse(bytes[1].toString("utf8"));
        if(!obj(config)||config.arch!=="qwen4exp_q4_lite"||config.lazy_load!==true||config.before_load_strict!==true||config.before_load_ignore_failure===true||!Array.isArray(config.before_load)||config.before_load.length!==2||config.before_load[1]!==r.artifacts.hook.path||!obj(config.vision)||config.vision.gpu!==false)throw paused();
        const h=await io.health(),s=await io.status();
        if(!obj(h)||h.status!=="ok"||h.service!=="strata"||h.model!==r.model||typeof h.loaded!=="boolean"||h.image_generation!==false||!obj(s)||!obj(s.concurrency)||s.concurrency.requested!==1||s.concurrency.serving!==1)throw paused();
        await verifyInstances();
        const i=r.instances[units[0]];
        return {invocation:i.invocation,pid:i.pid,bootId:i.bootId,pidStartTime:i.pidStartTime,contractSha256};
    }
    return {identity,model:r.model,async forGraphics(service:ServiceIdentity){
        if(service.state!=="running")throw paused();
        const i=await identity();
        if(i.invocation!==service.invocation||i.pid!==service.main.pid||i.bootId!==service.main.boot||i.pidStartTime!==service.main.start||service.listener.pid!==i.pid)throw paused();
        return i;
    }};
}
const exec=promisify(execFile);
export function realStrataRuntimeIO(request:typeof fetch=fetch):RuntimeIO{
    const probe=createGpuAdmissionProbe();
    const json=async(path:string)=>{
        const r=await request("http://127.0.0.1:8083"+path,{redirect:"error",signal:AbortSignal.timeout(3000)});
        if(!r.ok)throw paused();return r.json();
    };
    const fields=async(unit:string,names:string[])=>{
        const raw=(await exec("/usr/bin/systemctl",["--user","show",unit,...names.flatMap(k=>["-p",k])],{timeout:5000,encoding:"utf8"})).stdout;
        const entries=raw.trim().split("\n").map(s=>{const i=s.indexOf("=");return [s.slice(0,i),s.slice(i+1)];});
        if(entries.some(([k])=>!names.includes(k))||new Set(entries.map(([k])=>k)).size!==names.length)throw paused();
        return Object.fromEntries(entries);
    };
    const piService=()=>fields(units[1],["ActiveState","SubState","MainPID","ControlGroup","InvocationID","NeedDaemonReload","LoadState","KillMode","TriggeredBy"]);
    const piSocket=()=>fields("strata-caller.socket",["ActiveState","SubState","NeedDaemonReload","LoadState","Triggers"]);
    const unitDigest=async()=>digest((await exec("/usr/bin/systemctl",["--user","cat",units[1],"strata-caller.socket"],{timeout:5000,encoding:"utf8",maxBuffer:1024*1024})).stdout);
    const runtime:RuntimeIO={
        async piLaunch(){
            const a=await piService(),sock=await piSocket(),hash=await unitDigest();
            if(a.LoadState!=="loaded"||a.NeedDaemonReload!=="no"||!["control-group","mixed"].includes(a.KillMode)||a.TriggeredBy!=="strata-caller.socket"||sock.LoadState!=="loaded"||sock.NeedDaemonReload!=="no"||sock.ActiveState!=="active"||!["listening","running"].includes(sock.SubState)||sock.Triggers!==units[1])throw paused();
            let result:PiLaunchObservation;
            if(a.ActiveState==="inactive"&&a.SubState==="dead"&&a.MainPID==="0"&&!a.ControlGroup&&sock.SubState==="listening")result={unitSha256:hash,state:"stopped"};
            else if(a.ActiveState==="active"&&a.SubState==="running"){
                const i=await runtime.instance(units[1]);
                if(i.pid!==Number(a.MainPID)||i.invocation!==a.InvocationID)throw paused();
                result={unitSha256:hash,state:"running",instance:i};
            }else throw paused();
            if(JSON.stringify(a)!==JSON.stringify(await piService())||JSON.stringify(sock)!==JSON.stringify(await piSocket())||hash!==await unitDigest())throw paused();
            return result;
        },
        async instance(unit){
            const raw=(await exec("/usr/bin/systemctl",["--user","show",unit,"-p","ActiveState","-p","MainPID","-p","InvocationID","-p","ControlGroup"],{timeout:5000,encoding:"utf8"})).stdout;
            const f=Object.fromEntries(raw.trim().split("\n").map(s=>{const i=s.indexOf("=");return [s.slice(0,i),s.slice(i+1)];}));
            const pid=Number(f.MainPID);
            if(f.ActiveState!=="active"||!Number.isSafeInteger(pid)||pid<=0||!hex(f.InvocationID,32)||!f.ControlGroup?.startsWith("/"))throw paused();
            const first=await linuxProcessIdentity(pid);
            const cgroup=await readFile("/proc/"+pid+"/cgroup","utf8"),cmdline=await readFile("/proc/"+pid+"/cmdline");
            const second=await linuxProcessIdentity(pid);
            if(!first||!second||first.bootId!==second.bootId||first.pidStartTime!==second.pidStartTime||!cgroup.split("\n").some(s=>s==="0::"+f.ControlGroup))throw paused();
            if(unit===units[0]){
                const s=await probe.unit("strata");
                if(s.state!=="running"||s.invocation!==f.InvocationID||s.main.pid!==pid||s.listener.pid!==pid||s.main.start!==first.pidStartTime||s.main.boot!==first.bootId)throw paused();
            }
            return {...first,invocation:f.InvocationID,cmdlineSha256:digest(cmdline)};
        },
        async artifact(path){
            const s=await lstat(path);
            if(!s.isFile()||s.isSymbolicLink()||await realpath(path)!==path)throw paused();
            return readFile(path);
        },
        health:()=>json("/health"),status:()=>json("/v1/status")
    };
    return runtime;
}

/** Read only a private explicit deployment receipt. This does not issue one.
 * A missing/invalid receipt must never activate runtime compute. */
export async function readStrataActivationReceipt(file:string):Promise<StrataActivationReceipt>{
    if(!isAbsolute(file)||resolve(file)!==file||await realpath(dirname(file))!==dirname(file))throw paused();
    const d=await lstat(dirname(file));
    if(!d.isDirectory()||(d.mode&0o077)!==0||d.uid!==process.getuid?.())throw paused();
    const fd=await open(file,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
    try{
        const s=await fd.stat();
        if(!s.isFile()||s.nlink!==1||(s.mode&0o077)!==0||s.uid!==process.getuid?.()||s.size>65536)throw paused();
        return JSON.parse(await fd.readFile("utf8")) as StrataActivationReceipt;
    }finally{await fd.close();}
}

===== packages/server/src/models/strata-real-io.ts =====
import {ModelExecutionError} from "@infinite-canvas/shared/model-http";
import {createGpuAdmissionProbe,type ServiceIdentity} from "../../../../comfyui-gateway/src/gpu-admission.js";
import {createStrataExecutionGate,linuxOwnerAlive,linuxProcessIdentity,recoverStaleStrataLeases,type StrataLifecycleIO,type StrataHealth} from "./strata-lifecycle.js";
import {createStrataLeaseProtocol,verifyStrataGraphicsHandoff,establishInitialStrataHandoff,type StrataCaller,type LeaseProtocolIO,type DrainIdentity} from "./strata-lease-protocol.js";
import {createStrataDrainBarrier} from "./strata-drain-barrier.js";
import {createStrataRuntimeContract,realStrataRuntimeIO,readStrataActivationReceipt} from "./strata-runtime-contract.js";
const paused=(message:string)=>new ModelExecutionError("MODEL_TASK_PAUSED",message);
const strata="http://127.0.0.1:8083",hive="http://127.0.0.1:3190";
type Contract=ReturnType<typeof createStrataRuntimeContract>;
type GpuProbe=Pick<ReturnType<typeof createGpuAdmissionProbe>,"assertStrataAdmission"|"assertStrataGpuOnly"|"assertGpuIdle"|"assertNoStrataGpuProcess">;

/** Factory has no production startup side effects. The reviewed deployment
 * must explicitly provide a trusted activation contract and the shared
 * absolute path used by the installed Hook. No legacy/default real gate. */
export function createActivatedStrataResources(options:{
    contract:Contract;leaseFile:string;caller:StrataCaller;resident?:boolean;
    request?:typeof fetch;gpu?:GpuProbe;ttlMs?:number;heartbeatMs?:number;
}){
    if(!options.contract||!options.leaseFile.startsWith("/"))throw paused("缺少 Strata 运行激活契约");
    const {contract,caller}=options,request=options.request??fetch,gpu=options.gpu??createGpuAdmissionProbe(),ttl=options.ttlMs??1_200_000;
    const json=async(base:string,path:string,method="GET",body?:object,timeout=10_000,signal?:AbortSignal)=>{
        const budget=AbortSignal.timeout(timeout);
        const r=await request(base+path,{method,redirect:"error",signal:signal?AbortSignal.any([signal,budget]):budget,...(body?{headers:{"content-type":"application/json"},body:JSON.stringify(body)}:{})});
        const value=await r.json();
        if(!r.ok){
            const e=paused("本地资源接口 HTTP "+r.status);
            if(base===hive&&path==="/api/leases"&&method==="POST"&&r.status===409&&value?.code==="RESOURCE_BUSY")Object.assign(e,{definitelyNotAcquired:true});
            throw e;
        }
        return value;
    };
    const occupancy=async(signal?:AbortSignal)=>{
        const x=await json(hive,"/api/resources/occupancy","GET",undefined,10_000,signal);
        if(!x?.leases||typeof x.leases!=="object"||Array.isArray(x.leases))throw paused("Hive 占用不可确认");
        return x;
    };
    const protocolIO:LeaseProtocolIO={
        occupancy,
        heartbeat:(l,signal)=>json(hive,"/api/leases/"+encodeURIComponent(l.id)+"/heartbeat","POST",{ttlMs:ttl},10_000,signal),
        async deleteLease(l){await json(hive,"/api/leases/"+encodeURIComponent(l.id),"DELETE");}
    };
    const protocol=createStrataLeaseProtocol({leaseFile:options.leaseFile,caller,io:protocolIO,requireHandoffIdentity:contract.identity});
    const health=async():Promise<StrataHealth>=>{
        const x=await json(strata,"/health");
        if(x?.status!=="ok"||x.service!=="strata"||x.model!==contract.model||typeof x.loaded!=="boolean"||x.image_generation!==false)throw paused("Strata 健康/模型身份不可确认");
        return x;
    };
    const drain=createStrataDrainBarrier({endpoint:strata,model:contract.model,identity:contract.identity,assertGpuIdle:gpu.assertGpuIdle,request});
    const io:StrataLifecycleIO={
        async acquire(r,ttlMs){
            // Contract verified under acquire lock before durable intent. No
            // side-effect on contract failure or uncertain prior handoff.
            await contract.identity();
            return json(hive,"/api/leases","POST",{...r,kind:"job",ttlMs});
        },
        async listLeases(){return Object.values((await occupancy()).leases);},
        async processIdentity(){const p=await linuxProcessIdentity(process.pid);if(!p)throw paused("调用进程身份不可确认");return p;},
        ownerAlive:linuxOwnerAlive,health,
        async assertBackendIdle(){
            // Only a preflight/busy check. Final cleanup MUST use the FIFO
            // barrier; protocol refuses held-lease release in activated mode.
            await contract.identity();
            const x=await json(strata,"/status");
            if(x?.busy!==false||x.queued!==0)throw paused("Strata 后端仍忙或状态未知");
        },
        async assertGpuIdle(){await gpu.assertStrataAdmission();},
        assertStrataGpuOnly:gpu.assertStrataGpuOnly,
        assertNoStrataGpuProcess:gpu.assertNoStrataGpuProcess,
        async load(signal){
            await contract.identity();signal.throwIfAborted();
            const x=await json(strata,"/load","POST",{},300_000,signal);
            if(x?.status!=="loaded"||!(await health()).loaded)throw paused("Strata 加载未确认");
            await contract.identity();
        },
        async unload(){throw paused("真实 Strata 卸载仅允许经共享 FIFO 屏障");},
        drain
    };
    const gate=createStrataExecutionGate(io,{caller,model:contract.model,protocol,resident:options.resident,ttlMs:ttl,heartbeatMs:options.heartbeatMs});
    return {gate,protocol,io,recover:()=>recoverStaleStrataLeases(io,{caller,model:contract.model,protocol})};
}
/** Same predicate for native Comfy and Tela. Caller must already hold the
 * exclusive graphics lease. Only explicit trusted activation may enable it. */
export function createStrataTransitionVerifier(contract:Contract,leaseFile:string){
    return async(service:ServiceIdentity,health:unknown)=>{
        try{
            const h=health as {status?:unknown;service?:unknown;model?:unknown;loaded?:unknown;image_generation?:unknown};
            if(h?.status!=="ok"||h.service!=="strata"||h.model!==contract.model||h.loaded!==false||h.image_generation!==false)return false;
            const identity=await contract.forGraphics(service);
            if(!await verifyStrataGraphicsHandoff({leaseFile,identity}))return false;
            const again=await contract.forGraphics(service);
            return JSON.stringify(identity)===JSON.stringify(again);
        }catch{return false;}
    };
}
/** Explicit cutover operation only. No call from runtime startup, no auto
 * initialization. The caller's contract receipt must come from the reviewed
 * clean startup procedure, not from a current health snapshot. */
export async function initializeActivatedStrataHandoff(options:{contract:Contract;leaseFile:string;request?:typeof fetch;gpu?:Pick<GpuProbe,"assertGpuIdle">}){
    const request=options.request??fetch,gpu=options.gpu??createGpuAdmissionProbe();
    return establishInitialStrataHandoff({leaseFile:options.leaseFile,verifyFreshStart:async()=>{
        const identity=await options.contract.identity();
        const r=await request(strata+"/health",{redirect:"error",signal:AbortSignal.timeout(3000)});
        const h=await r.json();
        if(!r.ok||h?.status!=="ok"||h.service!=="strata"||h.model!==options.contract.model||h.loaded!==false||h.image_generation!==false)throw paused("初始 Strata 未确认卸载");
        return identity;
    },assertEmptyHiveAndGpu:async()=>{
        const r=await request(hive+"/api/resources/occupancy",{redirect:"error",signal:AbortSignal.timeout(3000)});
        const x=await r.json();
        if(!r.ok||!x?.leases||typeof x.leases!=="object"||Array.isArray(x.leases)||Object.values(x.leases).some((l:any)=>!Array.isArray(l?.resources)||l.resources.some((v:unknown)=>v==="gpu:0"||v==="gpu:exclusive")))throw paused("初始 GPU 租约不空闲");
        await gpu.assertGpuIdle();
    }});
}

/** Generated native hosts can start before the approved receipt is issued.
 * Only a later request reads it. Missing/old/invalid receipts deny proof.
 * No automatic activation, no resource mutation during construction. */
export function createDeferredStrataTransitionVerifier(activationFile:string,leaseFile:string){
    return async(service:ServiceIdentity,health:unknown)=>{
        try{
            const contract=createStrataRuntimeContract(await readStrataActivationReceipt(activationFile),realStrataRuntimeIO());
            return await createStrataTransitionVerifier(contract,leaseFile)(service,health);
        }catch{return false;}
    };
}

===== packages/server/src/models/strata-lease-protocol.ts =====
import {spawnSync} from "node:child_process";
import {constants,closeSync,fstatSync,fsyncSync,lstatSync,mkdirSync,openSync,readFileSync,readdirSync,realpathSync,renameSync,unlinkSync,writeFileSync,type Stats} from "node:fs";
import {dirname,join,resolve} from "node:path";
import {randomUUID} from "node:crypto";
import {setTimeout as delay} from "node:timers/promises";
import {ModelExecutionError} from "@infinite-canvas/shared/model-http";

const paused=(detail:string)=>new ModelExecutionError("MODEL_TASK_PAUSED",detail);
const idPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uid=()=>process.getuid?.();
const isMissing=(e:unknown)=>(e as NodeJS.ErrnoException)?.code==="ENOENT";
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
export type StrataCaller="canvas-lab"|"strata-caller";
export type LeaseIdentity={id:string;owner:string;resources:["gpu:0"];expiresAt:string;metadata:{caller:StrataCaller;serviceId:"strata-qwen4";pid:number;bootId:string;pidStartTime:string}};
export type AcquireIdentity=Pick<LeaseIdentity,"owner"|"resources"|"metadata">;
type HookReceipt={version:1;id:string;owner:string;resources:["gpu:0"];expiresAt:string};
type Recovery={version:1;lease:LeaseIdentity;phase:"held"|"draining"|"barrier-intent"|"drained"|"release-intent"|"released"};
// Identity includes the verified service invocation, process incarnation and
// exact reviewed controller/profile/Hook contract. A string from /health is
// not an attestation. Runtime construction belongs to the explicit adapter.
export type DrainIdentity={invocation:string;pid:number;bootId:string;pidStartTime:string;contractSha256:string};
export type DrainResult={status:"busy"}|{status:"unloaded"|"not loaded";identity:DrainIdentity};
function drainIdentity(v:unknown):DrainIdentity{
    if(!record(v)||typeof v.invocation!=="string"||! /^[a-f0-9]{32}$/i.test(v.invocation)||typeof v.pid!=="number"||!Number.isSafeInteger(v.pid)||v.pid<=0||typeof v.bootId!=="string"||!idPattern.test(v.bootId)||typeof v.pidStartTime!=="string"||!/^\d+$/.test(v.pidStartTime)||typeof v.contractSha256!=="string"||! /^[a-f0-9]{64}$/i.test(v.contractSha256))throw paused("Strata 控制实例证明无效");
    return {invocation:v.invocation,pid:v.pid,bootId:v.bootId,pidStartTime:v.pidStartTime,contractSha256:v.contractSha256};
}
const sameDrain=(a:DrainIdentity,b:DrainIdentity)=>a.invocation===b.invocation&&a.pid===b.pid&&a.bootId===b.bootId&&a.pidStartTime===b.pidStartTime&&a.contractSha256===b.contractSha256;
export type LeaseProtocolIO={
    // Renewal adapters must honor cancellation through their actual I/O.
    // Never race an un-cancelled writer out of the common lock.
    occupancy(signal?:AbortSignal):Promise<unknown>;
    heartbeat(lease:LeaseIdentity,signal?:AbortSignal):Promise<unknown>;
    deleteLease(lease:LeaseIdentity):Promise<void>;
};
function privateStat(s:Stats,kind:"file"|"directory"){
    if((kind==="file"?(!s.isFile()||s.nlink!==1):!s.isDirectory())||(s.mode&0o077)!==0||(uid()!==undefined&&s.uid!==uid()))throw paused("租约私有路径身份或权限无效");
}
function privateDirectory(p:string){
    mkdirSync(p,{recursive:true,mode:0o700});
    privateStat(lstatSync(p),"directory");
    if(realpathSync(p)!==resolve(p))throw paused("租约目录不得经符号链接访问");
}
function privateRead(p:string):unknown|undefined{
    let fd:number;
    try{fd=openSync(p,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);}
    catch(e){if(isMissing(e))return undefined;throw e;}
    try{
        const s=fstatSync(fd);privateStat(s,"file");
        if(s.size>16384)throw paused("租约记录过大");
        return JSON.parse(readFileSync(fd,"utf8"));
    }finally{closeSync(fd);}
}
function syncDir(p:string){const fd=openSync(p,constants.O_RDONLY|constants.O_DIRECTORY);try{fsyncSync(fd);}finally{closeSync(fd);}}
function privateWrite(p:string,value:unknown,beforeRename?:()=>void){
    const temp=p+"."+randomUUID()+".tmp";
    const fd=openSync(temp,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
    try{writeFileSync(fd,JSON.stringify(value));fsyncSync(fd);}
    catch(e){try{unlinkSync(temp);}catch{}throw e;}
    finally{closeSync(fd);}
    try{beforeRename?.();renameSync(temp,p);syncDir(dirname(p));}
    catch(e){try{unlinkSync(temp);}catch{}throw e;}
}
function sameFile(a:Stats,b:Stats){return a.dev===b.dev&&a.ino===b.ino;}

/** Same inherited-descriptor flock pattern as DirectorLoopLock. Stable inode;
 * never unlink the lock. All future writers must use this protocol before
 * enabling real Strata. The currently deployed legacy caller does not. */
export async function withStrataLeaseLock<T>(leaseFile:string,work:(assertLocked:()=>void)=>Promise<T>,options:{timeoutMs?:number;signal?:AbortSignal}={}):Promise<T>{
    const root=dirname(resolve(leaseFile));privateDirectory(root);
    const path=resolve(leaseFile)+".lock";
    const fd=openSync(path,constants.O_RDWR|constants.O_CREAT|constants.O_NOFOLLOW|constants.O_NONBLOCK,0o600);
    try{
        const original=fstatSync(fd);privateStat(original,"file");
        const assertLocked=()=>{
            const current=lstatSync(path);privateStat(current,"file");
            if(!sameFile(original,current)||!sameFile(original,fstatSync(fd)))throw paused("共享租约锁已被替换");
        };
        const deadline=performance.now()+(options.timeoutMs??5000);
        for(;;){
            options.signal?.throwIfAborted();assertLocked();
            const r=spawnSync("/usr/bin/flock",["-x","-n","-E","75","3"],{stdio:["ignore","ignore","pipe",fd],timeout:2000});
            if(!r.error&&r.status===0)break;
            if(r.error||r.status!==75)throw paused("共享租约 flock 不可用");
            if(performance.now()>=deadline)throw paused("共享租约锁忙");
            await delay(20,undefined,{signal:options.signal});
        }
        assertLocked();options.signal?.throwIfAborted();
        return await work(assertLocked);
    }finally{closeSync(fd);}
}
export function readLeaseIdentity(v:unknown,caller:StrataCaller):LeaseIdentity{
    if(caller!=="canvas-lab"&&caller!=="strata-caller")throw paused("未知租约调用者");
    if(!record(v)||typeof v.id!=="string"||!idPattern.test(v.id)||typeof v.owner!=="string"||!v.owner.startsWith("canvas-lab-strata-")||!Array.isArray(v.resources)||v.resources.length!==1||v.resources[0]!=="gpu:0"||typeof v.expiresAt!=="string"||!Number.isFinite(Date.parse(v.expiresAt))||!record(v.metadata))throw paused("租约身份无效");
    const m=v.metadata;
    if(m.caller!==caller||m.serviceId!=="strata-qwen4"||typeof m.pid!=="number"||!Number.isSafeInteger(m.pid)||m.pid<=0||typeof m.bootId!=="string"||!idPattern.test(m.bootId)||typeof m.pidStartTime!=="string"||!/^\d+$/.test(m.pidStartTime))throw paused("租约所有者身份无效");
    return {id:v.id,owner:v.owner,resources:["gpu:0"],expiresAt:v.expiresAt,metadata:{caller,serviceId:"strata-qwen4",pid:m.pid,bootId:m.bootId,pidStartTime:m.pidStartTime}};
}
export function sameLeaseIdentity(a:LeaseIdentity,b:LeaseIdentity){
    return a.id===b.id&&a.owner===b.owner&&a.metadata.caller===b.metadata.caller&&a.metadata.serviceId===b.metadata.serviceId&&a.metadata.pid===b.metadata.pid&&a.metadata.bootId===b.metadata.bootId&&a.metadata.pidStartTime===b.metadata.pidStartTime;
}
function hookReceipt(v:unknown):HookReceipt{
    if(!record(v)||v.version!==1||typeof v.id!=="string"||!idPattern.test(v.id)||typeof v.owner!=="string"||!v.owner.startsWith("canvas-lab-strata-")||!Array.isArray(v.resources)||v.resources.length!==1||v.resources[0]!=="gpu:0"||typeof v.expiresAt!=="string"||!Number.isFinite(Date.parse(v.expiresAt)))throw paused("共享租约凭据无效");
    return {version:1,id:v.id,owner:v.owner,resources:["gpu:0"],expiresAt:v.expiresAt};
}
function pointer(l:LeaseIdentity):HookReceipt{return {version:1,id:l.id,owner:l.owner,resources:["gpu:0"],expiresAt:l.expiresAt};}
function lookup(v:unknown,id:string):{current:unknown;gpuIds:string[]}{
    if(!record(v)||!record(v.leases))throw paused("Hive 占用状态不可确认");
    const gpuIds:string[]=[];
    for(const [k,l] of Object.entries(v.leases)){
        if(!record(l)||l.id!==k||!Array.isArray(l.resources)||!l.resources.every(r=>typeof r==="string"))throw paused("Hive 占用记录无效");
        if(l.resources.some(r=>r==="gpu:0"||r==="gpu:exclusive"))gpuIds.push(k);
    }
    return {current:Object.hasOwn(v.leases,id)?v.leases[id]:undefined,gpuIds};
}
/** No real endpoint or default path: production wiring is a later checkpoint.
 * Recovery records are per lease ID. Hook receipt stays v1. A receipt never
 * grants authority; Hive identity is re-read under the common writer lock. */
export function createStrataLeaseProtocol(options:{leaseFile:string;caller:StrataCaller;io:LeaseProtocolIO;now?:()=>number;lockTimeoutMs?:number;requireHandoffIdentity?:()=>Promise<DrainIdentity>}){
    const file=resolve(options.leaseFile),journal=file+".recovery",now=options.now??Date.now;
    const own=(v:unknown)=>readLeaseIdentity(v,options.caller);
    const pathFor=(l:LeaseIdentity)=>join(journal,l.id+".json");
    const intentPath=join(journal,"acquire-"+options.caller+".json");
    const handoff=join(journal,"graphics-handoff.json");
    const blockHandoff=()=>privateWrite(handoff,{version:1,state:"blocked"});
    const validateRequest=(v:unknown):AcquireIdentity=>{
        if(!record(v))throw paused("获取租约意图无效");
        const l=own({...v,id:"00000000-0000-0000-0000-000000000000",expiresAt:new Date(0).toISOString()});
        return {owner:l.owner,resources:l.resources,metadata:l.metadata};
    };
    const sameRequest=(l:LeaseIdentity,r:AcquireIdentity)=>l.owner===r.owner&&sameLeaseIdentity(l,{...l,...r});
    const readIntent=()=>{
        const v=privateRead(intentPath);
        if(v===undefined)return undefined;
        if(!record(v)||v.version!==1)throw paused("获取租约意图无效");
        return validateRequest(v.request);
    };
    const clearIntent=()=>{unlinkSync(intentPath);syncDir(journal);};
    const readRecovery=(l:LeaseIdentity):Recovery|undefined=>{
        const v=privateRead(pathFor(l));if(v===undefined)return undefined;
        if(!record(v)||v.version!==1||(!["held","draining","barrier-intent","drained","release-intent","released"].includes(String(v.phase))))throw paused("恢复记录无效");
        const lease=own(v.lease);if(!sameLeaseIdentity(lease,l))throw paused("恢复记录身份不匹配");
        return {version:1,lease,phase:v.phase as Recovery["phase"]};
    };
    const save=(l:LeaseIdentity,phase:Recovery["phase"],guard?:()=>void)=>privateWrite(pathFor(l),{version:1,lease:l,phase},guard);
    const readPointer=()=>{const v=privateRead(file);return v===undefined?undefined:hookReceipt(v);};
    const matches=(p:HookReceipt|undefined,l:LeaseIdentity)=>p?.id===l.id&&p.owner===l.owner;
    const finalizeReleased=(l:LeaseIdentity,check:()=>void)=>{
        const p=readPointer();check();save(l,"released");
        if(matches(p,l)){check();unlinkSync(file);syncDir(dirname(file));}
    };
    const occupied=async(l:LeaseIdentity,signal?:AbortSignal)=>{signal?.throwIfAborted();const v=lookup(await options.io.occupancy(signal),l.id);signal?.throwIfAborted();return v;};
    const live=async(l:LeaseIdentity,signal?:AbortSignal)=>{
        const v=await occupied(l,signal),current=own(v.current);
        if(!sameLeaseIdentity(current,l)||Date.parse(current.expiresAt)<=now()||v.gpuIds.length!==1||v.gpuIds[0]!==l.id)throw paused("Hive 独占租约身份或有效期不匹配");
        return current;
    };
    const locked=<T>(work:(check:()=>void)=>Promise<T>,signal?:AbortSignal)=>withStrataLeaseLock(file,async check=>{privateDirectory(journal);return work(check);},{timeoutMs:options.lockTimeoutMs,signal});
    const publishLocked=async(l:LeaseIdentity,check:()=>void,signal?:AbortSignal)=>{
        const current=await live(l),old=readRecovery(l),p=readPointer();
        if(old&&old.phase!=="held")throw paused("租约已进入释放流程");
        if(p&&p.id===l.id&&!matches(p,l))throw paused("共享租约凭据身份不匹配");
        check();signal?.throwIfAborted();blockHandoff();save(current,"held");privateWrite(file,pointer(current));return current;
    };
    const findAcquired=async(r:AcquireIdentity)=>{
        const raw=await options.io.occupancy(),all=lookup(raw,"");
        if(!record(raw)||!record(raw.leases))throw paused("Hive 占用状态不可确认");
        const found=Object.values(raw.leases).filter(v=>record(v)&&v.owner===r.owner);
        if(found.length===0)return undefined;
        if(found.length!==1)throw paused("获取租约身份重复");
        const l=own(found[0]);
        if(!sameRequest(l,r)||Date.parse(l.expiresAt)<=now()||all.gpuIds.length!==1||all.gpuIds[0]!==l.id)throw paused("获取租约身份或独占状态不匹配");
        return l;
    };
    return {
        /** Durable intent before the single POST. A lost response is reconciled
         * only against exact identity; no retry on absence (a late POST may land). */
        async acquire(request:AcquireIdentity,send:()=>Promise<unknown>,signal?:AbortSignal){
            const r=validateRequest(request);
            return locked(async check=>{
                if(readIntent())throw paused("存在未确认获取租约意图，禁止重复发送");
                const other=options.caller==="canvas-lab"?"strata-caller":"canvas-lab";
                if(privateRead(join(journal,"acquire-"+other+".json"))!==undefined)throw paused("其他调用者存在未确认获取意图");
                if(options.requireHandoffIdentity&&!verifiedHandoffLocked(file,journal,await options.requireHandoffIdentity(),check))throw paused("旧 Strata 控制动作或初始运行边界未确认");
                if(lookup(await options.io.occupancy(),"").gpuIds.length)throw paused("Hive GPU 已有租约");
                check();signal?.throwIfAborted();
                const previousProof=privateRead(handoff);
                blockHandoff();privateWrite(intentPath,{version:1,request:r});
                let response:unknown,responded=false,sendError:unknown;
                try{response=await send();responded=true;}catch(e){sendError=e;}
                const current=await findAcquired(r);
                // Only the exact reviewed Hive RESOURCE_BUSY rejection can
                // establish that POST was not accepted. Never infer it from timeout.
                if(!current&&!responded&&record(sendError)&&sendError.definitelyNotAcquired===true){
                    check();clearIntent();if(previousProof!==undefined)privateWrite(handoff,previousProof);
                    throw sendError;
                }
                if(!current)throw paused("获取租约结果未确认，保留意图");
                if(responded&&!sameLeaseIdentity(own(response),current))throw paused("获取租约响应身份不匹配");
                // Even if caller cancelled after POST, record the acquired lease so
                // Lifecycle can safely release it rather than lose custody.
                const result=await publishLocked(current,check);
                check();clearIntent();return result;
            },signal);
        },
        /** Read/reconcile only an exact pending intent; never issue a new POST.
         * Authorization to adopt/recover a dead owner is checked by Lifecycle. */
        async pendingAcquire(){
            return locked(async()=>readIntent());
        },
        async recoverAcquire(allow:(r:AcquireIdentity)=>Promise<boolean>){
            return locked(async check=>{
                const r=readIntent();if(!r)return undefined;
                if(!await allow(r))throw paused("未确认获取租约意图所有权");
                const current=await findAcquired(r);
                if(!current)throw paused("获取租约意图仍未确认，禁止重发");
                const result=await publishLocked(current,check);check();clearIntent();return result;
            });
        },
        async check(lease:unknown){
            const l=own(lease);
            return locked(async()=>{
                const old=readRecovery(l),p=readPointer();
                if(!old||old.phase!=="held"||!matches(p,l))throw paused("缺少可执行自有租约凭据");
                return live(l);
            });
        },
        /** Only after a confirmed acquire; uncertain acquire intent belongs to Lifecycle. */
        async publish(lease:unknown,signal?:AbortSignal){
            if(options.requireHandoffIdentity)throw paused("真实资源协议必须经持久化获取意图");
            const l=own(lease);
            return locked(async check=>{
                return publishLocked(l,check,signal);
            },signal);
        },
        async renew(lease:unknown,signal?:AbortSignal){
            const l=own(lease);
            return locked(async check=>{
                const old=readRecovery(l),p=readPointer();
                // A released model may still need renewal while DELETE is uncertain.
                if(!old||old.phase==="released")throw paused("不能续租非自有凭据");
                const fenced=old.phase==="draining"||old.phase==="barrier-intent"||old.phase==="drained";
                if((fenced&&p!==undefined)||(!fenced&&!matches(p,l)&&!(old.phase==="release-intent"&&!p)))throw paused("不能续租非自有凭据");
                const confirmedExpiry=Math.min(Date.parse(l.expiresAt),Date.parse(old.lease.expiresAt),p?Date.parse(p.expiresAt):Infinity);
                const assertConfirmed=()=>{
                    check();signal?.throwIfAborted();
                    if(now()>=confirmedExpiry)throw paused("Strata 最后确认的租约有效期已到");
                };
                assertConfirmed();
                const before=await live(l,signal);assertConfirmed();
                const result=own(await options.io.heartbeat(before,signal));assertConfirmed();
                if(!sameLeaseIdentity(result,before)||Date.parse(result.expiresAt)<=now())throw paused("续租返回身份不匹配");
                const current=await live(before,signal);assertConfirmed();
                // Check also at the atomic rename boundary, after the temp
                // file has been written and fsynced. Timer delivery is not
                // the authority for whether the old receipt has expired.
                save(current,old.phase,assertConfirmed);
                const confirmOrRestore=()=>{
                    check();
                    try{assertConfirmed();}
                    catch(e){check();save(old.lease,old.phase);throw e;}
                };
                confirmOrRestore();
                if(!fenced&&p)privateWrite(file,pointer(current),confirmOrRestore);
                return current;
            },signal);
        },
        /** Revoke the legacy Hook pointer BEFORE the FIFO barrier. The live
         * lease and private recovery record stay in custody. The callback must
         * send at most one nonblocking /unload request, verify its terminal
         * acknowledgement and the same service identity, health and GPU idle.
         * A lost response is NOT retryable merely because status says idle.
         * No new writer may publish or renew a fenced pointer. */
        async fenceAndConfirm(lease:unknown,identity:DrainIdentity,barrier:()=>Promise<DrainResult>){
            const l=own(lease),expected=drainIdentity(identity);
            return locked(async check=>{
                const old=readRecovery(l),p=readPointer();
                if(!old||!["held","draining"].includes(old.phase))throw paused("控制动作未确认或租约不可重新围栏");
                if(p&&!matches(p,l))throw paused("不能撤销其他所有者的加载凭据");
                if(old.phase==="held"&&!p)throw paused("缺少加载凭据");
                const before=await live(l);
                check();blockHandoff();save(before,"draining");
                if(p){unlinkSync(file);syncDir(dirname(file));}
                // No hook can newly pass after the pointer removal. A hook
                // already in flight must finish before the reviewed FIFO
                // barrier can return a successful terminal acknowledgement.
                const current=await live(l);check();save(current,"barrier-intent");
                const result=await barrier(); // uncertain outcome remains durable
                const after=await live(l);check();
                if(result?.status==="busy"){save(after,"draining");throw paused("Strata FIFO 正忙，未确认卸载");}
                if((result?.status!=="unloaded"&&result?.status!=="not loaded")||!sameDrain(expected,drainIdentity(result.identity)))throw paused("Strata 卸载回执或实例未确认");
                save(after,"drained");
                privateWrite(handoff,{version:1,state:"unloaded",lease:after,identity:expected});
            });
        },
        /** Terminal proof is provided by Lifecycle under this lock, never by the UI.
         * If DELETE acknowledgement is lost, only authoritative absence permits
         * finalization. Do not touch the new owner's pointer. No model side effect here. */
        async release(lease:unknown,proveTerminal:()=>Promise<void>){
            const l=own(lease);
            return locked(async check=>{
                const old=readRecovery(l);
                if(!old)throw paused("缺少自有恢复记录");
                if(old.phase==="draining"||old.phase==="barrier-intent")throw paused("围栏终态未确认，不释放租约");
                if(options.requireHandoffIdentity&&old.phase==="held")throw paused("真实资源必须先完成 FIFO 屏障");
                let status=await occupied(l);
                if(status.current!==undefined){
                    if(old.phase==="released")throw paused("已释放租约重新出现");
                    await live(l);
                }
                // If a different lease is live and ours is absent, only reconcile
                // our old evidence; never delete any Hive lease or foreign pointer.
                if(old.phase==="held"||status.current!==undefined)await proveTerminal();
                status=await occupied(l);check();
                if(status.current!==undefined){
                    if(old.phase==="released")throw paused("已释放租约重新出现");
                    const current=await live(l);
                    check();save(current,"release-intent");
                    let deletionError:unknown;
                    try{await options.io.deleteLease(current);}catch(e){deletionError=e;}
                    const after=await occupied(l);
                    if(after.current!==undefined)throw paused(deletionError?"Hive 释放请求失败或未确认":"Hive 释放未确认");
                }
                finalizeReleased(l,check);
            });
        },
        /** Reconcile only durable release-intent after a proved dead owner and
         * authoritative absence of the original lease. Never send DELETE or
         * unload, and never modify another caller's receipt. */
        async reconcileAbsentReleaseIntents(ownerAlive:(metadata:LeaseIdentity["metadata"])=>Promise<boolean>){
            return locked(async check=>{
                let count=0;
                for(const name of readdirSync(journal)){
                    if(!name.endsWith(".json")||!idPattern.test(name.slice(0,-5)))continue;
                    const v=privateRead(join(journal,name));
                    if(!record(v)||v.version!==1||v.phase!=="release-intent"||!record(v.lease)||!record(v.lease.metadata))continue;
                    if(v.lease.metadata.caller!==options.caller)continue;
                    const l=own(v.lease);
                    if(name!==l.id+".json"||readRecovery(l)?.phase!=="release-intent")throw paused("旧释放记录身份无效");
                    if(await ownerAlive(l.metadata))continue;
                    if((await occupied(l)).current!==undefined)continue;
                    if(await ownerAlive(l.metadata))continue;
                    // Common lock serializes this with all writers. Absence
                    // of the exact original ID, not a generic empty GPU, is
                    // the terminal evidence for the already-proved release.
                    if((await occupied(l)).current!==undefined)continue;
                    finalizeReleased(l,check);count++;
                }
                return count;
            });
        },
        async recovery(lease:unknown){
            const l=own(lease);
            return locked(async()=>readRecovery(l));
        }
    };
}

/** Read only under the common writer lock. No old unresolved records may be
 * hidden by a newer proof. The initial marker is a distinct, explicit
 * deployment receipt, not a health sample or a generated lease. */
function verifiedHandoffLocked(file:string,journal:string,identity:DrainIdentity,check:()=>void):boolean{
    const expected=drainIdentity(identity);
    if(privateRead(file)!==undefined)return false;
    privateStat(lstatSync(journal),"directory");
    if(realpathSync(journal)!==journal)return false;
    for(const caller of ["canvas-lab","strata-caller"])if(privateRead(join(journal,"acquire-"+caller+".json"))!==undefined)return false;
    const proof=privateRead(join(journal,"graphics-handoff.json"));
    if(!record(proof)||proof.version!==1||!["initial-unloaded","unloaded"].includes(String(proof.state))||!sameDrain(expected,drainIdentity(proof.identity)))return false;
    for(const name of readdirSync(journal)){
        if(name==="graphics-handoff.json")continue;
        if(!name.endsWith(".json")||!idPattern.test(name.slice(0,-5)))return false;
        const r=privateRead(join(journal,name));
        if(!record(r)||r.version!==1||r.phase!=="released"||!record(r.lease)||!record(r.lease.metadata))return false;
        const l=readLeaseIdentity(r.lease,r.lease.metadata.caller as StrataCaller);
        if(name!==l.id+".json")return false;
    }
    if(proof.state==="initial-unloaded"){check();return true;}
    if(proof.state!=="unloaded"||!record(proof.lease)||!record(proof.lease.metadata))return false;
    const l=readLeaseIdentity(proof.lease,proof.lease.metadata.caller as StrataCaller);
    const r=privateRead(join(journal,l.id+".json"));
    check();
    return record(r)&&r.version===1&&r.phase==="released"&&sameLeaseIdentity(l,readLeaseIdentity(r.lease,l.metadata.caller));
}

/** Positive proof for an already owned graphics lease. Runtime contract
 * attestation must be supplied by the reviewed activation boundary. */
export async function verifyStrataGraphicsHandoff(options:{leaseFile:string;identity:DrainIdentity}):Promise<boolean>{
    const file=resolve(options.leaseFile),journal=file+".recovery";
    try{return await withStrataLeaseLock(file,async check=>verifiedHandoffLocked(file,journal,options.identity,check));}
    catch{return false;}
}

/** First migration only: called by an explicitly authorized deployment
 * procedure after BOTH old writers and the old controller are stopped and
 * reviewed fresh lazy instances started. verifyFreshStart is the deployment
 * authority, never a status-only inference. No clearing of existing evidence.
 * This API has no runtime/startup caller. */
export async function establishInitialStrataHandoff(options:{leaseFile:string;verifyFreshStart:()=>Promise<DrainIdentity>;assertEmptyHiveAndGpu:()=>Promise<void>}){
    const file=resolve(options.leaseFile),journal=file+".recovery";
    return withStrataLeaseLock(file,async check=>{
        privateDirectory(journal);
        if(privateRead(file)!==undefined||readdirSync(journal).length!==0)throw paused("旧资源证据仍存在，不能初始化");
        const identity=drainIdentity(await options.verifyFreshStart());
        await options.assertEmptyHiveAndGpu();
        const after=drainIdentity(await options.verifyFreshStart());
        if(!sameDrain(identity,after))throw paused("初始控制实例变化");
        check();privateWrite(join(journal,"graphics-handoff.json"),{version:1,state:"initial-unloaded",identity});
        return identity;
    });
}

/** Explicit OFFLINE epoch rotation only. The deployment authority must prove
 * the old controller and both old writers (including their children) have
 * terminated, and a different reviewed lazy controller has started. It must
 * keep new writers inactive for computation during this operation. This
 * function does not stop services, delete Hive leases, or guess POST finality.
 * Unknown acquire intents are NEVER archived by this route.
 */
export async function archiveStoppedStrataEpoch(options:{
    leaseFile:string;previous:DrainIdentity;
    verifyOldRuntimeStopped:()=>Promise<void>;
    ownerAlive:(identity:LeaseIdentity["metadata"])=>Promise<boolean>;
    verifyFreshStart:()=>Promise<DrainIdentity>;
    assertEmptyHiveAndGpu:()=>Promise<void>;
}){
    const file=resolve(options.leaseFile),journal=file+".recovery",old=drainIdentity(options.previous);
    return withStrataLeaseLock(file,async check=>{
        privateStat(lstatSync(journal),"directory");
        if(realpathSync(journal)!==journal)throw paused("恢复目录身份无效");
        const names=readdirSync(journal),owned:LeaseIdentity[]=[];
        if(!names.length)throw paused("没有待封存旧运行记录");
        for(const name of names){
            const v=privateRead(join(journal,name));
            if(name.startsWith("acquire-"))throw paused("未确认获取请求必须先由 Hive 对账，禁止封存");
            if(name==="graphics-handoff.json"){
                if(!record(v)||v.version!==1||!["blocked","unloaded","initial-unloaded"].includes(String(v.state)))throw paused("旧交接记录无效");
                if(v.state!=="blocked"&&!sameDrain(old,drainIdentity(v.identity)))throw paused("旧交接实例不匹配");
                continue;
            }
            if(!idPattern.test(name.slice(0,-5))||!name.endsWith(".json")||!record(v)||v.version!==1||!["held","draining","barrier-intent","drained","release-intent","released"].includes(String(v.phase))||!record(v.lease)||!record(v.lease.metadata))throw paused("未知恢复记录，禁止封存");
            const l=readLeaseIdentity(v.lease,v.lease.metadata.caller as StrataCaller);
            if(name!==l.id+".json")throw paused("恢复记录身份不匹配");
            owned.push(l);
        }
        const raw=privateRead(file),p=raw===undefined?undefined:hookReceipt(raw);
        if(p&&!owned.some(l=>l.id===p.id&&l.owner===p.owner))throw paused("存在未知 Hook 凭据，禁止封存");
        const boundary=async()=>{
            await options.verifyOldRuntimeStopped();
            for(const l of owned)if(await options.ownerAlive(l.metadata))throw paused("旧租约所有者仍在运行");
            const fresh=drainIdentity(await options.verifyFreshStart());
            if(old.invocation===fresh.invocation||(old.bootId===fresh.bootId&&old.pid===fresh.pid&&old.pidStartTime===fresh.pidStartTime))throw paused("没有确认不同的控制实例");
            await options.assertEmptyHiveAndGpu();
            return fresh;
        };
        const fresh=await boundary();
        check();
        // Preserve evidence by rename; never unlink it. A partial crash
        // leaves an unrecognized record or missing proof, hence fails closed.
        const archive=journal+"-archive-"+randomUUID();
        privateWrite(join(journal,"offline-recovery.json"),{version:1,previous:old,next:fresh});
        if(p){renameSync(file,join(journal,"archived-hook-receipt.json"));syncDir(dirname(file));syncDir(journal);}
        renameSync(journal,archive);syncDir(dirname(journal));
        privateDirectory(journal);
        const after=await boundary();
        if(!sameDrain(fresh,after))throw paused("封存后运行边界发生变化");
        check();privateWrite(join(journal,"graphics-handoff.json"),{version:1,state:"initial-unloaded",identity:fresh});
        return {archive,identity:fresh};
    });
}

===== scripts/strata-caller/README.md =====
# Shared Strata resource caller candidate

Build from a reviewed immutable release commit into a **new** output directory:
`build-gate.sh <repo> <full-reviewed-SHA> <new-output-dir>`.
The output is a candidate, not an installation. Retain source and package manifests.
The worker path and socket protocol of the existing caller are unchanged. Install
only after explicit deployment approval; do not run this candidate alongside
the legacy writer. No new controller or persistent service is introduced.

The v2 activation receipt binds fixed Strata and Canvas host instances, the
socket-activated PI launch definition and expected command line, and reviewed
artifacts (including server/controller/bundle). PI may exit normally or start
again with a different PID; the same immutable launch contract must hold.
Unresolved shared records survive all process exits. Verify the complete
immutable release, not just these selected hashes. Do not derive a receipt
from a currently running legacy process.

## Native release generator wiring (C5/C6; not current production)
Create one verifier at host construction, using explicit absolute private
activationFile and the same leaseFile as the Hook and PI caller:
```ts
const verify = createDeferredStrataTransitionVerifier(activationFile, leaseFile);
const localWorkflows = createRealWorkflowConfig(settings, home, true, settingsFile, verify);
const tela = {driver: createTelaDriver(realTelaLifecycle(verify)), canCancel: true, admit: admitTela};
```
Missing/invalid receipt denies running Strata handoff. Do not create a receipt
at host startup. Actual Canvas Strata execution is disabled until the approved
routing and activation integration. Preserve existing native paths until C5.

## Cutover and recovery boundaries
1. Require separate approval. Quiesce work and stop accepting requests,
   including the old socket before its service. Let existing owners release
   through their own protocol; never steal a lease. Verify empty GPU and Hive.
2. Stop both old writers and old controller, verify old process incarnations
   and children are gone. Preserve original receipts, journals, bundle, unit
   configuration, runtime data and immutable release rollback evidence.
3. Install reviewed fixed artifacts/units; start fresh lazy Strata and native
   host with compute disabled. PI socket may be listening with service absent.
   Verify the actual loaded launch contract and complete manifest, then issue
   the private v2 receipt as an explicit deployment operation. The receipt
   includes the expected PI command line digest from the reviewed launcher,
   not an arbitrary future PID. Verify old writers are no longer callable.
4. Only then establish initial handoff with the approved initializer while
   no GPU lease, pointer or prior journal exists. Verify before permitting
   new tasks. Any failure keeps new compute disabled.
5. For a known prior epoch with unknown unload ACK or stale lease evidence,
   archiveStoppedStrataEpoch is an explicit offline operation: prove the old
   runtime and old lease owners ended, a different reviewed controller is
   running, all GPU/Hive resources are empty, and compute is quiesced.
   It preserves the old journal/pointer and establishes a new boundary.
   It cannot stop services or delete Hive leases. A pending acquire intent
   remains blocked until authoritative Hive acceptance/nonacceptance is
   established; a timeout or an empty occupancy sample is insufficient.
   Partial rotation failures stay blocked. No automatic force-clear.
6. Rollback is another separately approved quiescent cutover: stop new
   writers/socket, revoke activation, preserve evidence, verify no outstanding
   operations or leases, then restore the exact previous immutable launcher
   and compatible resource state. Never run both versions concurrently.
   Do not roll back user-created data. Actual recovery and deployment receipts
   are not produced by this package; production procedure must be independently
   reviewed and explicitly authorized. Revalidate after a controller or
   Canvas host restart; do not assume the old receipt is still valid.

===== scripts/strata-caller/build-gate.sh =====
#!/bin/bash
# Offline candidate packaging. No installation, systemd or GPU operations.
set -euo pipefail
umask 077
test "$#" -eq 3 || { echo "usage: build-gate.sh <repo> <full-reviewed-SHA> <new-output-dir>" >&2; exit 2; }
repo=$(realpath "$1"); rev=$2; out=$(realpath -m "$3")
[[ $rev =~ ^[0-9a-f]{40}$ ]] && test "$(git -C "$repo" rev-parse "$rev^{commit}")" = "$rev"
test ! -e "$out"
mkdir -m700 "$out"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
cd "$tmp"
git -C "$repo" archive "$rev" packages/server/src/models/strata-runtime-contract.ts packages/server/src/models/strata-real-io.ts packages/server/src/models/strata-lease-protocol.ts packages/server/src/models/strata-lifecycle.ts packages/server/src/models/strata-drain-barrier.ts packages/shared/src/model-http.ts comfyui-gateway/src/gpu-admission.js scripts/strata-before-load.mjs scripts/strata-caller/{server,controller}.mjs | tar -xf -
find packages comfyui-gateway scripts -type f -print0 | sort -z | xargs -0 sha256sum > "$out/SOURCE-SHA256SUMS"
mkdir -p node_modules/@infinite-canvas/shared/src
cp packages/shared/src/model-http.ts node_modules/@infinite-canvas/shared/src/
printf '%s\n' '{"type":"module","exports":{"./*":"./src/*.ts"}}' > node_modules/@infinite-canvas/shared/package.json
cp -aL "$repo/packages/shared/node_modules/zod" node_modules/zod
test "$(node -p "require('./node_modules/zod/package.json').version")" = 3.25.76
printf '%s\n' 'export * from "./packages/server/src/models/strata-runtime-contract.ts";' 'export * from "./packages/server/src/models/strata-real-io.ts";' 'export * from "./packages/server/src/models/strata-lease-protocol.ts";' > entry.ts
mkdir -m700 "$out/.build"
esbuild="$repo/node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/bin/esbuild"
test "$("$esbuild" --version)" = 0.28.2
"$esbuild" entry.ts --bundle --platform=node --target=node24 --format=esm --outfile="$out/.build/gate.mjs"
cp scripts/strata-caller/{server,controller}.mjs "$out/"
cp scripts/strata-before-load.mjs "$out/"
node --check "$out/server.mjs"; node --check "$out/controller.mjs"
node --input-type=module - "$out/.build/gate.mjs" <<'JS'
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
const mod=await import(pathToFileURL(process.argv[2]).href);
for(const k of ["createStrataRuntimeContract","realStrataRuntimeIO","readStrataActivationReceipt","createActivatedStrataResources","createDeferredStrataTransitionVerifier","initializeActivatedStrataHandoff","archiveStoppedStrataEpoch"])assert.equal(typeof mod[k],"function",k);
console.log("7/7 exports present");
JS
printf 'source=%s\nzod=3.25.76\nesbuild=0.28.2\n' "$rev" > "$out/manifest"
(cd "$out"; sha256sum .build/gate.mjs server.mjs controller.mjs strata-before-load.mjs SOURCE-SHA256SUMS > SHA256SUMS; sha256sum -c SHA256SUMS)

===== scripts/strata-caller/server.mjs =====
import net from "node:net";
import {spawn} from "node:child_process";
import {realpathSync,statSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {setTimeout as delay} from "node:timers/promises";
import {createActivatedStrataResources,createStrataRuntimeContract,realStrataRuntimeIO,readStrataActivationReceipt} from "./.build/gate.mjs";
import {homedir} from "node:os";
import {join} from "node:path";
import {createCaller,CallerError} from "./controller.mjs";

const worker=fileURLToPath(new URL("../bin/pi-worker",import.meta.url));
// Candidate installation only: deployment issues receipt after the old
// writers have stopped. Never derive a receipt from live status here.
const state=join(homedir(),".local/state/canvas-lab");
const contract=createStrataRuntimeContract(await readStrataActivationReceipt(join(state,"strata-activation-v2.json")),realStrataRuntimeIO());
const resources=createActivatedStrataResources({contract,leaseFile:join(state,"strata-qwen4-512k-lease.json"),caller:"strata-caller",resident:true});
const {io,gate}=resources;
const rawLoad=io.load.bind(io);
io.load=async signal=>{
  if(!(await io.health()).loaded){
    const deadline=Date.now()+20000;
    for(;;){
      signal.throwIfAborted();
      let p;
      try{
        const r=await fetch("http://127.0.0.1:3190/api/resources/memory-pressure",{redirect:"error",signal:AbortSignal.any([signal,AbortSignal.timeout(2000)])});
        if(r.ok)p=await r.json();
      }catch{signal.throwIfAborted()}
      const age=Date.now()-Date.parse(p?.sampledAt);
      if(age>=-2000&&age<=10000&&["normal","warning"].includes(p?.status))break;
      if(Date.now()>=deadline)throw new CallerError("MEMORY_ADMISSION_BLOCKED","Hive memory pressure critical or unconfirmed");
      await delay(2000,undefined,{signal});
    }
  }
  return rawLoad(signal);
};
async function recoverOwn(){await resources.recover();}
function validate(r){
  if(!r||typeof r!=="object"||!["run","load","unload","status"].includes(r.op))throw new CallerError("BAD_REQUEST","unknown operation");
  if(r.op!=="run")return {op:r.op};
  if(typeof r.cwd!=="string"||!r.cwd.startsWith("/")||typeof r.task!=="string"||!r.task.trim()||Buffer.byteLength(r.task)>96*1024||r.task.includes("\0"))throw new CallerError("BAD_REQUEST","absolute cwd and nonempty bounded task required");
  const cwd=realpathSync(r.cwd);
  if(!statSync(cwd).isDirectory())throw new CallerError("BAD_REQUEST","cwd is not a directory");
  if(r.session!==undefined&&(typeof r.session!=="string"||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(r.session)))throw new CallerError("BAD_REQUEST","session must be a full native UUID");
  for(const k of ["write","noLinear","wayfinding"])if(r[k]!==undefined&&typeof r[k]!=="boolean")throw new CallerError("BAD_REQUEST","invalid flag "+k);
  return {...r,cwd};
}
async function runWorker(r,leaseId,signal){
  const args=["run","--cwd",r.cwd,"--task="+r.task];
  if(r.session)args.push("--session",r.session);
  if(r.write)args.push("--write");
  if(r.noLinear)args.push("--no-linear");
  if(r.wayfinding)args.push("--wayfinding");
  const cp=spawn(worker,args,{env:{...process.env,HIVE_LEASE_ID:leaseId},stdio:["ignore","pipe","pipe"]});
  let out="",err="",overflow=false;
  const abort=()=>cp.kill("SIGTERM");
  signal.addEventListener("abort",abort,{once:true});
  if(signal.aborted)abort();
  cp.stdout.setEncoding("utf8");cp.stderr.setEncoding("utf8");
  cp.stdout.on("data",d=>{if(out.length+d.length>4*1024*1024){overflow=true;abort()}else out+=d});
  cp.stderr.on("data",d=>{if(err.length<8192)err+=d});
  try{
    const code=await new Promise((resolve,reject)=>{cp.once("error",reject);cp.once("close",resolve)});
    signal.throwIfAborted();
    if(overflow)throw new CallerError("OUTPUT_LIMIT","Worker receipt exceeded limit");
    let receipt;
    try{receipt=JSON.parse(out)}catch{throw new CallerError("WORKER_EXIT","Worker did not return a JSON receipt (exit "+code+")")}
    if(code!==0||receipt.status!=="completed")throw new CallerError("WORKER_FAILED",receipt.error||receipt.status,receipt);
    return receipt;
  }finally{signal.removeEventListener("abort",abort)}
}
const caller=createCaller({gate,io,runWorker,recoverOwn});
const stop=new AbortController();
let stopping=false,connections=0,lastFault="";
const pending=new Set();
function reply(socket,data){
  if(!socket.destroyed)socket.end(JSON.stringify(data)+"\n");
}
const server=net.createServer(socket=>{
  connections++;
  socket.setEncoding("utf8");
  socket.setTimeout(5000,()=>socket.destroy());
  let buffer="",submitted=false,finished=false;
  const cancel=new AbortController();
  socket.on("error",()=>{});
  socket.on("close",()=>{connections--;if(!finished)cancel.abort(Error("caller disconnected"))});
  socket.on("data",chunk=>{
    if(submitted){socket.destroy();return}
    buffer+=chunk;
    if(buffer.length>1024*1024){socket.destroy();return}
    const newline=buffer.indexOf("\n");
    if(newline<0)return;
    submitted=true;socket.setTimeout(0);
    const job=(async()=>{
      let result;
      try{
        if(stopping)throw new CallerError("STOPPING","caller shutting down");
        if(buffer.slice(newline+1).trim())throw new CallerError("BAD_REQUEST","one request per connection");
        const request=validate(JSON.parse(buffer.slice(0,newline)));
        buffer="";
        if(request.op==="status")result={status:"ok",backend:await caller.status()};
        else if(request.op==="unload")result=await caller.unload();
        else if(request.op==="load")result=await caller.load(AbortSignal.any([cancel.signal,stop.signal,AbortSignal.timeout(900000)]));
        else result=await caller.run(request,AbortSignal.any([cancel.signal,stop.signal,AbortSignal.timeout(900000)]));
        console.log("request finished",request.op,result.status,caller.localState().state,caller.localState().leaseId||"none");
      }catch(e){
        result={status:cancel.signal.aborted||stop.signal.aborted?"cancelled":"failed",code:e.code||"CALLER_ERROR",error:String(e.message||e),receipt:e.receipt,backend:caller.localState()};
        console.log("request failed",result.code,result.status,result.backend.state,result.backend.leaseId||"none");
      }
      finished=true;reply(socket,result);
    })();
    pending.add(job);job.finally(()=>pending.delete(job));
  });
});
if(Number(process.env.LISTEN_PID)!==process.pid||Number(process.env.LISTEN_FDS)!==1)throw Error("systemd socket activation required");
server.listen({fd:3},()=>console.log("strata caller ready",process.pid));
server.on("error",e=>{console.error(e);process.exitCode=1;void shutdown("socket error")});
let polling=false;
const timer=setInterval(async()=>{
  if(stopping||polling)return;
  polling=true;
  try{
    if(await caller.reconcile())console.log("external unload reconciled: lease released");
    lastFault="";
    if(!connections&&!pending.size&&!caller.busy()&&!caller.localState().leaseId)await shutdown("no resident backend");
  }catch(e){
    const message=String(e.message||e);
    if(message!==lastFault){console.error("idle reconciliation refused:",message);lastFault=message}
  }finally{polling=false}
},5000);
async function shutdown(reason){
  if(stopping)return;
  stopping=true;clearInterval(timer);stop.abort(Error(reason));server.close();
  await Promise.allSettled([...pending]);
  while(caller.busy())await delay(100);
  if(caller.localState().leaseId){
    try{await caller.unload()}catch(e){console.error("shutdown cleanup not confirmed",String(e.message||e));process.exitCode=1}
  }
  console.log("caller exit",reason,caller.localState().state);
}
for(const s of ["SIGTERM","SIGINT"])process.once(s,()=>void shutdown(s));

===== scripts/strata-caller/controller.mjs =====
// Caller-only adapter: no second lease implementation and no queue.
// All acquire/renew/load/unload/release operations come from the pinned common resource gate.
import { randomUUID } from "node:crypto";

export class CallerError extends Error {
  constructor(code, message, receipt) { super(message); this.code=code; this.receipt=receipt; }
}
export function createCaller({gate, io, runWorker, recoverOwn=async()=>{}}) {
  let locked=false;
  const exclusive=async fn=>{
    if(locked) throw new CallerError("MODEL_BUSY","Strata caller already has an operation in flight");
    locked=true;
    try{return await fn()}finally{locked=false}
  };
  const status=async()=>({ ...await gate.status(), callerBusy:locked, loaded:(await io.health()).loaded,
    pid:process.pid });
  const run=(request,signal)=>exclusive(async()=>{
    signal.throwIfAborted();
    if(!gate.state().leaseId) await recoverOwn();
    const result=await gate({role:"script",runId:"dcr-caller-"+randomUUID()},signal,async admitted=>{
      // All load operations stay inside the common gate. The actual inference
      // touches the backend; never call a second raw /load here.
      admitted.throwIfAborted();
      const receipt=await runWorker(request,gate.state().leaseId,admitted);
      admitted.throwIfAborted();
      if(receipt.status!=="completed") throw new CallerError("WORKER_FAILED",receipt.error||receipt.status,receipt);
      return receipt;
    });
    let backend;
    try{backend={...await status(),callerBusy:false}}
    catch(e){backend={...gate.state(),loaded:null,healthError:String(e.message||e),callerBusy:false}}
    return {...result,backend};
  });
  const load=signal=>exclusive(async()=>{
    signal.throwIfAborted();
    if(!gate.state().leaseId) await recoverOwn();
    await gate({role:"script",runId:"dcr-caller-"+randomUUID()},signal,async admitted=>{
      admitted.throwIfAborted();
    });
    return {status:"loaded",backend:{...await status(),callerBusy:false}};
  });
  const unload=()=>exclusive(async()=>{
    if(!gate.state().leaseId) {
      await recoverOwn();
      await gate.release(); // reconcile own pending intent, never an external lease
      const health=await io.health();
      if(health.loaded) throw new CallerError("NOT_OWNED","Backend loaded outside this caller; will not unload");
      return {status:"unloaded",backend:{...await status(),callerBusy:false}};
    }
    await gate.release(gate.state().leaseId);
    return {status:"unloaded",backend:{...await status(),callerBusy:false}};
  });
  const reconcile=async()=>{
    if(locked||!gate.state().leaseId) return false;
    return exclusive(async()=>{
      // The gate alone proves the FIFO terminal boundary and releases.
      return gate.reconcileIdle();
    });
  };
  return {run,load,unload,status,reconcile,busy:()=>locked,localState:gate.state};
}
