独立安全审核，限本消息提供的源码和设计。不要调用任何工具、MCP、文件、shell、联网或运行模型；所有必要资料已附在下面。仅输出中文审阅结论 PASS / CONDITIONAL / BLOCKED（针对实施准入，不是代码已验收），最多6条 P0/P1 风险、最小修复与必测负例；最后明确 C2 可否在隔离 main 开工及必须满足什么条件。不展开其它项目或新架构。
事实：main=0d7064a，104/104受控回归；旧候选b8379da未正式发布。当前外部PI以strata-caller持有Hive gpu:0，owner可能同canvas-lab-strata-前缀；Strata 8083服务已启动，实际用户配置不可改。Canvas、PI独立租约，不回收外部caller，不自动抢占。Hive单独仲裁。禁止整体cherry-pick旧实验、真实GPU测试/服务重启未授权。C3 memory admission后续单独做；free/释放不得被内存压力阻断。C2尽量小，保持正式Tela异步API、认证、帧对齐和WAR187关闭/归档保护。当前任务只是审阅。
特别检查：1 旧recoverStaleStrataLeases同前缀错误归属与clearLease/release竞态；2 heartbeat清理失败、TTL、身份检查、busy/idle、外部租约；3 旧provider在Strata未启动时过度拒绝或无证放行；4 Tela/Comfy恢复路径与正常提交，在持租约后再验证；5 可否避免引入额外controller。基于附录直接推理，不需要再取材料。

## 已批准C2/C3范围
C2 GPU安全：从31bf6a6/87959e4/3f3934b/e91d114/4040b3f及相关fd3daf5/f2cb56b摘取strata-lifecycle、Hive provider/gate/type/tests、hook、双向准入、host close/release。保留0d7064a Tela API/认证/帧对齐/取消与WAR-187运行保护；绝不覆盖旧整文件。先接线但不开放实际Strata调用。外部PI与Canvas独立租约，由Hive单一仲裁；不自动抢占或收回其他caller lease。检查recoverStaleStrataLeases不能仅凭canvas-lab-strata-前缀判定Canvas所有权（当前strata-caller同前缀）；明确自有caller、PID/bootId/startTime/leaseId/文件归属；未知归属、进程身份不可证、仍loaded或CUDA残留保守停靠。健康不可达时区分可证实服务已停+无CUDA/无冲突租约与未知状态；不因Strata未运行永久阻塞图形任务，也不把超时等同已卸载。当前backend空闲卸载不等同Hive释放；保留已确认600s外部闲置策略，Canvas需要在自有租约下按明确空闲/释放边界停止续租并回收，禁止第二个冲突守护器或改外部caller。若实际策略不足，先实现安全显式释放+已确认卸载后释放自有租约，闲置定时调整另请用户确认。无抢占、无新Mode Controller。
C3 内存准入：从5份P6a保护字节一致的源及patch移植hive-memory-admission.ts和四接线；Hive现有采样为权威，normal/warning通过，critical/unknown持续停靠，过期/未来偏差拒绝；约20s、2s轮询，独立fake clock测试，不改Hive阈值、swap/内存/模型配置，不终止现有作业。在租约内/副作用前复核租约及GPU状态，取消/超时清理、恢复任务不重复提交，free/卸载/恢复不因内存压力门禁而无法释放。检查provider.verifyGpuAdmission被free路径复用的风险；准入钩子仅拦新计算而非释放。PI独立caller当前是否消费内存准入另核实，不在Canvas治理内改其配置/代码。


## 旧候选 HEAD packages/server/src/models/strata-lifecycle.ts
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir, open, readFile, rename, rm, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { homedir } from "node:os";
import { setTimeout as delay } from "node:timers/promises";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import type { StrataResourceStatus } from "@infinite-canvas/shared/local-workflow";

const exec = promisify(execFile);
const ttlMs = 1_200_000;
const heartbeatMs = 30_000;
import { strataProfessionalModel } from "@infinite-canvas/shared/professional-model-route";
export const STRATA_MODEL_ID = strataProfessionalModel;
const modelId = STRATA_MODEL_ID;
const baseUrl = new URL(process.env.CANVAS_STRATA_BASE_URL || "http://127.0.0.1:8083").origin;
const hiveUrl = (process.env.CANVAS_HIVE_URL || "http://127.0.0.1:3190").replace(/\/$/, "");
const leaseFile = process.env.CANVAS_STRATA_LEASE_FILE || join(homedir(), ".local/state/canvas-lab/strata-qwen4-512k-lease.json");
const nvidiaSmi = "/usr/lib/wsl/lib/nvidia-smi";
const paused = (message:string) => new ModelExecutionError("MODEL_TASK_PAUSED", message);

export type StrataRole = "script" | "entity";
export type StrataLease = { id:string; owner:string; resources:string[]; expiresAt:string; metadata?:Record<string,unknown> };
export type StrataRun = { role:StrataRole; runId:string; taskId?:string };
export type StrataHealth = { status:"ok"; model:string; loaded:boolean; service:"strata" };
export type StrataGpuProcess = { pid:number; name:string; usedMemory:string };

export interface StrataLifecycleIO {
    acquire(owner:string, metadata:Record<string,unknown>, ttlMs?:number):Promise<StrataLease>;
    check(lease:StrataLease):Promise<void>;
    renew(lease:StrataLease, ttlMs?:number):Promise<StrataLease>;
    release(lease:StrataLease):Promise<void>;
    listLeases():Promise<StrataLease[]>;
    ownerAlive(lease:StrataLease):Promise<boolean>;
    writeLease(lease:StrataLease):Promise<void>;
    clearLease(lease:StrataLease):Promise<void>;
    health():Promise<StrataHealth>;
    assertGpuIdle():Promise<void>;
    assertStrataGpuOnly():Promise<void>;
    assertNoStrataGpuProcess():Promise<void>;
    load(signal:AbortSignal):Promise<void>;
    unload():Promise<void>;
}

function verifyLease(value:unknown,owner:string):StrataLease {
    const lease=value as StrataLease;
    if(!lease || !/^[a-f0-9-]{36}$/i.test(lease.id) || lease.owner!==owner ||
        !Array.isArray(lease.resources) || !lease.resources.includes("gpu:0") ||
        !(Date.parse(lease.expiresAt)>Date.now())) throw paused("Hive GPU 租约无法确认");
    return lease;
}

/** One complete ToolLoopAgent run owns the GPU, not one individual HTTP request.
 * A lease is released only after Strata reports unloaded and its CUDA process is gone.
 * On uncertain cleanup the lease file and Hive lease are deliberately retained.
 */
export function createStrataExecutionGate(io:StrataLifecycleIO, options:{ttlMs?:number;heartbeatMs?:number;uuid?:()=>string;resident?:boolean}={}) {
    const leaseTtl=options.ttlMs??ttlMs;
    const beatEvery=options.heartbeatMs??heartbeatMs;
    const uuid=options.uuid??randomUUID;
    let busy=false;
    let lease:StrataLease|undefined;
    let fileWritten=false;
    let loadAttempted=false;
    let quarantined=false;
    let fault:unknown;
    let abort:AbortController|undefined;
    let heartbeat:ReturnType<typeof setInterval>|undefined;
    let renewing:Promise<void>|undefined;

    const startHeartbeat=()=>{
        heartbeat=setInterval(()=>{
            if(renewing||!lease)return;
            renewing=io.renew(lease,leaseTtl).then(async next=>{
                lease=next;await io.check(next);await io.writeLease(next);
            }).catch(error=>{fault=error;abort?.abort(error);}).finally(()=>{renewing=undefined;});
        },beatEvery);
        heartbeat.unref?.();
    };
    const stopHeartbeat=async()=>{
        if(heartbeat)clearInterval(heartbeat);
        heartbeat=undefined;
        await renewing;
    };
    const cleanup=async()=>{
        if(!lease)return;
        if(quarantined)throw paused("Strata GPU 进程来源不明，不能自动卸载或释放");
        // Never unload a model whose lease may have been taken by another process.
        await io.check(lease);
        if(loadAttempted){
            await io.unload();
            if((await io.health()).loaded)throw paused("Strata 卸载后仍报告模型已加载");
            await io.assertNoStrataGpuProcess();
        }
        await stopHeartbeat();
        await io.check(lease);
        // Keep the lease identity and file until the model is demonstrably gone.
        if(fileWritten){await io.clearLease(lease);fileWritten=false;}
        await io.release(lease);
        lease=undefined;loadAttempted=false;fault=undefined;
    };
    const state=():StrataResourceStatus=>({state:busy?"busy":fault||quarantined?"faulted":lease?"resident":"idle",leaseId:lease?.id});
    const status=async():Promise<StrataResourceStatus>=>{
        const before=state();
        if(before.state!=="resident"||!lease)return before;
        const current=lease;
        try { await io.check(current); }
        catch { return state().leaseId===current.id && state().state==="resident" ? {state:"faulted",leaseId:current.id} : state(); }
        return state();
    };
    const release=async(expectedLeaseId?:string)=>{
        if(expectedLeaseId!==undefined&&lease?.id!==expectedLeaseId)throw new ModelExecutionError("MODEL_TASK_CONFLICT","Strata 租约已变化，请刷新状态");
        if(busy)throw new ModelExecutionError("MODEL_BUSY","Strata 本地 GPU 分析任务正在执行");
        busy=true;
        try{await cleanup();}
        catch(error){fault=error;throw error;}
        finally{busy=false;}
    };

    const withStrataExecution=async function<T>(run:StrataRun,signal:AbortSignal,execute:(signal:AbortSignal)=>Promise<T>):Promise<T> {
        if(run.role!=="script"&&run.role!=="entity")throw new ModelExecutionError("MODEL_UNAVAILABLE","Strata 仅允许剧本与实体分析 Agent 使用");
        if(busy)throw new ModelExecutionError("MODEL_BUSY","Strata 本地 GPU 分析任务正在执行");
        if(fault||quarantined)throw paused("Strata 资源状态异常，请先确认释放");
        busy=true;
        abort=new AbortController();
        const combined=AbortSignal.any([signal,abort.signal]);
        let succeeded=false;
        try {
            combined.throwIfAborted();
            const initial=await io.health();
            if(!lease){
                if(initial.loaded)throw new ModelExecutionError("MODEL_BUSY","Strata 模型已在任务租约之外加载；请先确认并卸载该实例");
                const owner="canvas-lab-strata-"+run.role+"-"+(run.taskId||run.runId)+"-"+uuid();
                lease=await io.acquire(owner,{pid:process.pid,serviceId:"strata-qwen4",caller:"canvas-lab",role:run.role,runId:run.runId,...(run.taskId?{taskId:run.taskId}:{})},leaseTtl);
                await io.check(lease);
                await io.writeLease(lease);
                fileWritten=true;
                try{await io.assertNoStrataGpuProcess();}catch(error){quarantined=true;throw error;}
                await io.assertGpuIdle();
                await io.check(lease);
                startHeartbeat();
            }else{
                await io.check(lease);
                // Backend idle timeout can unload the weights without releasing Hive.
                if(!initial.loaded){
                    try{await io.assertNoStrataGpuProcess();}catch(error){quarantined=true;throw error;}
                    await io.assertGpuIdle();
                }
            }
            combined.throwIfAborted();
            if(!initial.loaded){
                loadAttempted=true;
                await io.load(combined);
            }
            await io.assertStrataGpuOnly();
            await io.check(lease);
            combined.throwIfAborted();
            const result=await execute(combined);
            // A completed business result is not invalidated by a later resource fault.
            succeeded=!combined.aborted;
            return result;
        } finally {
            try{
                if(!(options.resident&&succeeded)&&!quarantined){
                    try{await cleanup();}
                    catch(error){
                        fault=error;
                        // Resident mode reports resource faults separately from the
                        // completed or failed business attempt. Legacy mode preserves
                        // its existing per-run cleanup error contract.
                        if(!options.resident)throw paused("Strata 资源清理未能确认；为避免与图形任务并行，Hive 租约保持占用。"+(error instanceof Error?": "+error.message:""));
                    }
                }
            }finally{
                // A valid resident lease must keep renewing even after a cleanup fault.
                // Preserve the old per-run behavior outside the opt-in path.
                if(!options.resident)await stopHeartbeat();
                abort=undefined;
                busy=false;
            }
        }
    };
    return Object.assign(withStrataExecution,{release,state,status});
}

/** Recover only a provably abandoned Strata lease. Unknown owner identity,
 * a loaded model, another GPU lease, or a surviving CUDA process keeps the
 * resource reserved. The old lease is released before its private file is
 * removed, so a concurrent new lease can never be erased by recovery.
 */
export async function recoverStaleStrataLeases(io:Pick<StrataLifecycleIO,"listLeases"|"ownerAlive"|"health"|"assertNoStrataGpuProcess"|"release"|"clearLease">):Promise<number> {
    const gpuLeases=(await io.listLeases()).filter(lease=>lease.resources?.some(resource=>resource==="gpu:0"||resource==="gpu:exclusive"));
    const strataLeases=gpuLeases.filter(lease=>lease.owner.startsWith("canvas-lab-strata-"));
    if(!strataLeases.length)return 0;
    if(gpuLeases.length!==1||strataLeases.length!==1)throw paused("启动恢复发现多个 GPU 租约，保留全部资源并等待人工核对");
    const lease=strataLeases[0];
    if(await io.ownerAlive(lease))return 0;
    if((await io.health()).loaded)throw paused("旧 Strata 租约所属进程已退出，但模型仍加载；不释放 GPU 租约");
    await io.assertNoStrataGpuProcess();
    if(await io.ownerAlive(lease))return 0;
    await io.release(lease);
    await io.clearLease(lease);
    return 1;
}

async function linuxProcessIdentity(pid:number):Promise<{bootId:string;startTime:string}> {
    const [raw,bootId]=await Promise.all([
        readFile("/proc/"+pid+"/stat","utf8"),
        readFile("/proc/sys/kernel/random/boot_id","utf8"),
    ]);
    const close=raw.lastIndexOf(")");
    if(close<0)throw paused("Linux 进程身份无法解析");
    const fields=raw.slice(close+1).trim().split(/\s+/);
    const startTime=fields[19];
    if(!startTime||!bootId.trim())throw paused("Linux 进程身份不完整");
    return {bootId:bootId.trim(),startTime};
}

async function requestJson(url:string,method="GET",body?:object,timeoutMs=10_000,signal?:AbortSignal):Promise<any> {
    const timeout=AbortSignal.timeout(timeoutMs);
    const response=await fetch(url,{method,redirect:"error",signal:signal?AbortSignal.any([signal,timeout]):timeout,
        ...(body?{headers:{"content-type":"application/json"},body:JSON.stringify(body)}:{})});
    const text=await response.text();
    let value:any;
    try{value=text?JSON.parse(text):{};}catch{value={};}
    if(!response.ok)throw paused("本地资源服务 HTTP "+response.status+(typeof value?.error?.message==="string"?": "+value.error.message:""));
    return value;
}

async function occupancy():Promise<{leases:Record<string,StrataLease>}> {
    const value=await requestJson(hiveUrl+"/api/resources/occupancy");
    if(!value.leases||typeof value.leases!=="object"||Array.isArray(value.leases))throw paused("Hive GPU 占用状态不可读取");
    return value;
}

async function gpuProcesses():Promise<StrataGpuProcess[]> {
    const {stdout}=await exec(nvidiaSmi,["--query-compute-apps=pid,process_name,used_memory","--format=csv,noheader,nounits"],{timeout:10_000,encoding:"utf8"});
    return stdout.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(line=>{
        const [pid,name,...rest]=line.split(",").map(s=>s.trim());
        const parsed=Number(pid);
        if(!Number.isSafeInteger(parsed)||parsed<=0||!name)throw paused("nvidia-smi 返回无法识别的 GPU 进程");
        return {pid:parsed,name,usedMemory:rest.join(",")};
    });
}
const isStrata=(process:StrataGpuProcess)=>/strata/i.test(process.name);

export function realStrataLifecycle():StrataLifecycleIO {
    return {
        async acquire(owner,metadata,leaseTtl=ttlMs) {
            const identity=await linuxProcessIdentity(process.pid);
            const lease=await requestJson(hiveUrl+"/api/leases","POST",{owner,resources:["gpu:0"],kind:"job",ttlMs:leaseTtl,metadata:{...metadata,pid:process.pid,bootId:identity.bootId,pidStartTime:identity.startTime}});
            return verifyLease(lease,owner);
        },
        async check(lease) {
            const records=await occupancy();
            verifyLease(records.leases[lease.id],lease.owner);
            const others=Object.values(records.leases).filter(value=>value.id!==lease.id&&value.resources?.some(r=>r==="gpu:0"||r==="gpu:exclusive"));
            if(others.length)throw paused("Hive GPU 已存在其他活跃租约");
        },
        async renew(lease,leaseTtl=ttlMs) {
            const renewed=await requestJson(hiveUrl+"/api/leases/"+encodeURIComponent(lease.id)+"/heartbeat","POST",{ttlMs:leaseTtl});
            return verifyLease(renewed,lease.owner);
        },
        async release(lease) {
            if(!(await occupancy()).leases[lease.id])return;
            await requestJson(hiveUrl+"/api/leases/"+encodeURIComponent(lease.id),"DELETE");
            if((await occupancy()).leases[lease.id])throw paused("Hive GPU 租约释放未确认");
        },
        async listLeases() { return Object.values((await occupancy()).leases); },
        async ownerAlive(lease) {
            const metadata=lease.metadata;
            const pid=metadata?.pid;
            if(typeof pid!=="number"||!Number.isSafeInteger(pid)||pid<=0||typeof metadata?.bootId!=="string"||typeof metadata?.pidStartTime!=="string")return true;
            try {
                const current=await linuxProcessIdentity(pid);
                return current.bootId===metadata.bootId&&current.startTime===metadata.pidStartTime;
            } catch(error) {
                const code=(error as NodeJS.ErrnoException).code;
                if(code==="ENOENT"||code==="ESRCH")return false;
                throw error;
            }
        },
        async writeLease(lease) {
            const directory=dirname(leaseFile);
            await mkdir(directory,{recursive:true,mode:0o700});
            const details=await stat(directory);
            if((details.mode&0o077)!==0)throw paused("Strata GPU 租约目录权限必须为 0700");
            const temporary=leaseFile+"."+randomUUID()+".tmp";
            const handle=await open(temporary,"wx",0o600);
            try{await handle.writeFile(JSON.stringify({version:1,id:lease.id,owner:lease.owner,resources:lease.resources,expiresAt:lease.expiresAt}));await handle.sync();}
            finally{await handle.close();}
            await rename(temporary,leaseFile);
            const dir=await open(directory,"r");try{await dir.sync();}finally{await dir.close();}
        },
        async clearLease(lease) {
            let raw:{id?:string;owner?:string};
            try{raw=JSON.parse(await readFile(leaseFile,"utf8")) as {id?:string;owner?:string};}
            catch(error){if((error as NodeJS.ErrnoException).code==="ENOENT")return;throw error;}
            if(raw.id!==lease.id||raw.owner!==lease.owner)throw paused("Strata GPU 租约文件身份不匹配，不清理");
            await rm(leaseFile);
            const dir=await open(dirname(leaseFile),"r");try{await dir.sync();}finally{await dir.close();}
        },
        async health() {
            const value=await requestJson(baseUrl+"/health");
            if(value.status!=="ok"||value.service!=="strata"||value.model!==modelId||value.max_context!==524288||typeof value.loaded!=="boolean")throw paused("Strata 健康状态或模型身份不匹配");
            return value as StrataHealth;
        },
        async assertGpuIdle() {
            const processes=await gpuProcesses();
            if(processes.length)throw new ModelExecutionError("MODEL_BUSY","RTX 4090 已有 GPU 计算进程，Strata 不加载");
        },
        async assertStrataGpuOnly() {
            const processes=await gpuProcesses();
            if(processes.length!==1||!isStrata(processes[0]))throw paused("Strata 加载后 GPU 进程身份不唯一");
        },
        async assertNoStrataGpuProcess() {
            if((await gpuProcesses()).some(isStrata))throw paused("Strata CUDA 进程仍占用显存");
        },
        async load(signal) {
            const value=await requestJson(baseUrl+"/load","POST",{},300_000,signal);
            if(value.status!=="loaded")throw paused("Strata 未确认模型加载");
            for(let i=0;i<300;i++){
                signal.throwIfAborted();
                if((await this.health()).loaded)return;
                await delay(1000,undefined,{signal});
            }
            throw paused("Strata 模型加载状态超时");
        },
        async unload() {
            const value=await requestJson(baseUrl+"/unload?wait=300","POST",{},310_000);
            if(value.status!=="unloaded"&&value.status!=="not loaded")throw paused("Strata 未确认模型卸载");
            for(let i=0;i<300;i++){
                const health=await this.health();
                if(!health.loaded){await this.assertNoStrataGpuProcess();return;}
                await delay(1000);
            }
            throw paused("Strata 模型卸载状态超时");
        },
    };
}


## 旧候选 HEAD scripts/strata-before-load.mjs
import { lstat, readFile, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { homedir } from "node:os";

const leaseFile = process.env.CANVAS_STRATA_LEASE_FILE || join(homedir(), ".local/state/canvas-lab/strata-qwen4-512k-lease.json");
const hiveUrl = (process.env.CANVAS_HIVE_URL || "http://127.0.0.1:3190").replace(/\/$/, "");

function refuse(reason) {
    process.stderr.write("Strata GPU lease denied: " + reason + "\n");
    process.exitCode = 1;
}

try {
    const dir = await stat(dirname(leaseFile));
    if ((dir.mode & 0o077) !== 0) throw new Error("lease directory permissions must be 0700");
    const file = await lstat(leaseFile);
    if (!file.isFile() || file.isSymbolicLink() || (file.mode & 0o077) !== 0 || file.size > 4096)
        throw new Error("lease file must be a private regular file");
    if (typeof process.getuid === "function" && file.uid !== process.getuid())
        throw new Error("lease file owner mismatch");
    const lease = JSON.parse(await readFile(leaseFile, "utf8"));
    if (lease.version !== 1 || !/^[a-f0-9-]{36}$/i.test(lease.id) ||
        typeof lease.owner !== "string" || !lease.owner.startsWith("canvas-lab-strata-") ||
        !Array.isArray(lease.resources) || lease.resources.length !== 1 || lease.resources[0] !== "gpu:0" ||
        !(Date.parse(lease.expiresAt) > Date.now()))
        throw new Error("lease identity or expiry invalid");

    const response = await fetch(hiveUrl + "/api/resources/occupancy", { signal: AbortSignal.timeout(3000) });
    if (!response.ok) throw new Error("Hive occupancy HTTP " + response.status);
    const occupancy = await response.json();
    if (!occupancy.leases || typeof occupancy.leases !== "object" || Array.isArray(occupancy.leases))
        throw new Error("Hive occupancy response invalid");
    const current = occupancy.leases[lease.id];
    if (!current || current.id !== lease.id || current.owner !== lease.owner ||
        !Array.isArray(current.resources) || !current.resources.includes("gpu:0") ||
        !(Date.parse(current.expiresAt) > Date.now()))
        throw new Error("matching live Hive GPU lease not found");
    const active = Object.values(occupancy.leases).filter(item =>
        Array.isArray(item.resources) && item.resources.some(resource => resource === "gpu:0" || resource === "gpu:exclusive"));
    if (active.length !== 1 || active[0].id !== lease.id)
        throw new Error("GPU lease is not exclusive");
    process.stdout.write("Canvas Lab Hive GPU lease verified\n");
} catch (error) {
    refuse(error instanceof Error ? error.message : "verification failed");
}


## 候选相对当前main的差异 comfyui-gateway/src/hive-service-provider.js
diff --git a/comfyui-gateway/src/hive-service-provider.js b/comfyui-gateway/src/hive-service-provider.js
index 1756e25..652be6d 100644
--- a/comfyui-gateway/src/hive-service-provider.js
+++ b/comfyui-gateway/src/hive-service-provider.js
@@ -14,8 +14,8 @@ const leaseId=id=>{
 
 // Only a protocol adapter to the existing Hive policy/daemon.
 // Not enabled in the standalone Gateway entrypoint in this stage.
-export function createHiveServiceProvider({baseUrl,readinessConfig,cliPath,resourceBase="http://127.0.0.1:3190",hive0Base="http://127.0.0.1:3198",ttlMs=300000,request=fetch,execute=exec,readText=file=>fs.readFile(file,"utf8"),verifyScopedCancel=async()=>false,verifyReceiptContract=async()=>false,verifyExclusivePromptIds=async()=>false}={}){
- const base=loopback(baseUrl), resource=loopback(resourceBase), hive=loopback(hive0Base);
+export function createHiveServiceProvider({baseUrl,readinessConfig,cliPath,resourceBase="http://127.0.0.1:3190",hive0Base="http://127.0.0.1:3198",strataBaseUrl="http://127.0.0.1:8083",strataModelId="qwen4-35b-a3b-ud-iq4_xs",ttlMs=300000,request=fetch,execute=exec,readText=file=>fs.readFile(file,"utf8"),verifyScopedCancel=async()=>false,verifyReceiptContract=async()=>false,verifyExclusivePromptIds=async()=>false}={}){
+ const base=loopback(baseUrl), resource=loopback(resourceBase), hive=loopback(hive0Base), strata=loopback(strataBaseUrl);
  if(!readinessConfig?.startsWith("/")||!cliPath?.startsWith("/")||!Number.isInteger(ttlMs)||ttlMs<60000||ttlMs>3600000)throw Error("Invalid explicit Hive configuration");
  async function checkConfig(){
   const c=JSON.parse(await readText(readinessConfig)), service=c.services?.comfyui;
@@ -48,14 +48,32 @@ export function createHiveServiceProvider({baseUrl,readinessConfig,cliPath,resou
   if(!String(cgroup).split("\n").some(line=>line.split(":").at(-1)===fields.ControlGroup))throw Error("Listener not owned by ComfyUI systemd unit");
   return [base,fields.InvocationID,pid].join("|");
  }
+ async function strataUnloaded(){
+  const response=await request(strata+"/health",{signal:AbortSignal.timeout(3000),redirect:"error"});
+  const data=await response.json().catch(()=>null);
+  if(!response.ok||data?.status!=="ok"||data?.service!=="strata"||data?.model!==strataModelId||typeof data.loaded!=="boolean")throw Error("Strata health state unavailable; refusing ComfyUI GPU admission");
+  if(data.loaded)return false;
+  // TTL expiry and an unloaded health response are not CUDA-exit evidence.
+  // ComfyUI itself may own memory, so reject surviving Strata specifically.
+  const {stdout}=await execute("/usr/lib/wsl/lib/nvidia-smi",["--query-compute-apps=pid,process_name","--format=csv,noheader,nounits"],{timeout:5000,encoding:"utf8"});
+  for(const line of String(stdout).split(/\r?\n/).map(v=>v.trim()).filter(Boolean)){
+   const [pid,...parts]=line.split(","), name=parts.join(",").trim();
+   if(!/^\d+$/.test(pid.trim())||Number(pid)<=0||!name||/\[Not Supported\]|N\/A|unknown/i.test(name))throw Error("GPU process state unavailable; refusing ComfyUI GPU admission");
+   if(/strata/i.test(name))return false;
+  }
+  return true;
+ }
  async function eligible(){
   await checkConfig();
+  if(!await strataUnloaded())return false;
   const {stdout}=await execute(cliPath,["inspect","--for","comfyui","--config",readinessConfig,"--json"],{timeout:30000,encoding:"utf8",maxBuffer:4*1024*1024});
   const v=JSON.parse(stdout);
   return v.serviceId==="comfyui"&&v.execution?.status==="eligible"&&v.runtime?.status==="running"&&v.workload?.status==="idle"&&v.health?.status==="healthy"&&v.requirements?.resources?.includes("gpu:0");
  }
  return {
   instance,eligible,
+  // Recheck under the acquired Hive lease immediately before any new side effect.
+  verifyGpuAdmission:strataUnloaded,
   // A configured deployment must attest this precise invocation before any
   // acquire/submit. No version guess, default flag, or environment override.
   async submissionContractFor(expectedInstance){


## 候选相对当前main的差异 comfyui-gateway/src/hive-execution-gate.js
diff --git a/comfyui-gateway/src/hive-execution-gate.js b/comfyui-gateway/src/hive-execution-gate.js
index 7d8c0ca..7e743a3 100644
--- a/comfyui-gateway/src/hive-execution-gate.js
+++ b/comfyui-gateway/src/hive-execution-gate.js
@@ -131,6 +131,7 @@ export function createHiveExecutionGate({provider=null,journal,baseUrl,now=Date.
     r.inFlight=true;
     try{
       await acquire(r);await twoIdle(r,base);await verify(r,base);
+      if(provider.verifyGpuAdmission&&!(await provider.verifyGpuAdmission()))throw error("hive_gpu_admission_denied");
       const attempt={ordinal:r.record.attempts.length+1,state:"intent",clientId,requestId:requestId||null,intentAt:new Date(now()).toISOString(),workflowSha256:graphHash(workflow),graphHashVersion:2};
       // Only the explicitly configured current ComfyUI protocol supports
       // client-assigned IDs and echoed extra_data receipts. Old journals and
@@ -259,6 +260,7 @@ export function createHiveExecutionGate({provider=null,journal,baseUrl,now=Date.
     try{
       if(!await provider.canConfirmFree())throw error("hive_free_completion_unverified");
       await acquire(r);await twoIdle(r,base);await verify(r,base);
+      if(provider.verifyGpuAdmission&&!(await provider.verifyGpuAdmission()))throw error("hive_gpu_admission_denied");
       r.record.freeIntent={state:"intent"};persist(r);
       try{await verify(r,base);const result=await send();r.record.freeIntent.state="confirmed";persist(r);return result;}
       catch(e){r.record.freeIntent.state="unknown";r.record.state="reconcile";persist(r);throw e;}


## 候选相对当前main的差异 packages/server/src/models/tela-lifecycle.ts
diff --git a/packages/server/src/models/tela-lifecycle.ts b/packages/server/src/models/tela-lifecycle.ts
index d1b1e5e..540dcfa 100644
--- a/packages/server/src/models/tela-lifecycle.ts
+++ b/packages/server/src/models/tela-lifecycle.ts
@@ -36,7 +36,14 @@ async function state(name:string){
 const stopped = (s:Record<string,string>) => ["inactive","failed"].includes(s.ActiveState) && s.MainPID==="0";
 const sockets = (port:string) => command("/usr/bin/ss",["-H","-ltnp","sport","=",":"+port]);
 const apps = () => command("/usr/lib/wsl/lib/nvidia-smi",["-i",gpu,"--query-compute-apps=pid","--format=csv,noheader,nounits"]);
+export function assertStrataUnloadedHealth(value:unknown){
+    const h=value as {status?:unknown;service?:unknown;model?:unknown;loaded?:unknown}|null;
+    if(h?.status!=="ok"||h.service!=="strata"||h.model!=="qwen4-35b-a3b-ud-iq4_xs"||h.loaded!==false)
+        throw paused("Strata 模型状态无法确认或仍已加载，拒绝启动图形 GPU 任务");
+}
+async function noStrataModel(){assertStrataUnloadedHealth(await json("http://127.0.0.1:8083/health"));}
 async function noGpuProcess(){
+    await noStrataModel();
     // Do not treat an unreadable GPU query as empty.
     for(let i=0;i<20;i++){if(!(await apps()))return;await delay(500);}
     throw paused("GPU 仍有计算进程，不能切换或释放租约");
@@ -141,7 +148,7 @@ export function realTelaLifecycle():TelaLifecycle{
         ensureNoTela:noTela,stopComfy,gpuIdle:noGpuProcess,
         async start(args,log){
             await writeFile(log,"",{flag:"wx",mode:0o600});
-            await command("/usr/bin/systemd-run",["--user","--unit="+unit,"--collect","--property=RuntimeMaxSec=900s","--property=TimeoutStopSec=20s","--property=KillMode=control-group","--property=StandardOutput=append:"+log,"--property=StandardError=inherit","--setenv=CUDA_VISIBLE_DEVICES="+gpu,"--setenv=PATH=/home/sean/.local/bin:/usr/bin:/bin",join(telaRoot,"install-v0.5.19/bin/tela"),...args]);
+            await command("/usr/bin/systemd-run",["--user","--unit="+unit,"--collect","--property=RuntimeMaxSec=900s","--property=TimeoutStopSec=20s","--property=KillMode=control-group","--property=StandardOutput=append:"+log,"--property=StandardError=inherit","--setenv=CUDA_VISIBLE_DEVICES="+gpu,"--setenv=PATH=/home/sean/.local/bin:/usr/bin:/bin",join(telaRoot,"install/bin/tela"),...args]);
         },
         async ready(signal){
             for(let i=0;i<300;i++){
@@ -169,9 +176,8 @@ export function realTelaLifecycle():TelaLifecycle{
             };
             const timer=setInterval(poll,500);
             try{
-                const result=await protocol.render({...input,refs:input.refs.map(ref=>ref+":0.34mp")},signal,progress);
+                const result=await protocol.render({...input,refs:input.refs.map(ref=>ref+":0.34mp")},signal);
                 poll();await reading;
-                progress({phase:"downloading"});
                 if(windowed!==(profile.mode==="window"))throw paused("Tela 实际窗口模式与冻结配置不符");
                 return result;
             }finally{clearInterval(timer);await reading;}
@@ -195,6 +201,7 @@ export async function readHiveGpuOccupancy():Promise<"free"|"busy"|"unavailable"
 export async function admitTela(){
     const occupancy=await readHiveGpuOccupancy();
     if(occupancy!=="free")throw new ModelExecutionError(occupancy==="busy"?"MODEL_BUSY":"MODEL_UNAVAILABLE",occupancy==="busy"?"Hive GPU 已被占用":"Hive 资源状态不可用");
+    await noStrataModel();
     await noTela();
 }
 export async function readTelaStatus(active:boolean):Promise<LocalWorkflowStatus>{


## 候选相对当前main的差异 packages/server/src/index.ts
diff --git a/packages/server/src/index.ts b/packages/server/src/index.ts
index 79612b1..477e525 100644
--- a/packages/server/src/index.ts
+++ b/packages/server/src/index.ts
@@ -1,4 +1,6 @@
-import { DirectorTextRuns, type DirectorTextSkill, type ProfessionalTextSkills, type ProfessionalSkillLoader } from "./models/director-text.js";
+import { DirectorTextRuns, type DirectorTextSkill, type ProfessionalTextSkills, type ProfessionalSkillLoader, type ProfessionalModelExecution } from "./models/director-text.js";
+import { createStrataExecutionGate, realStrataLifecycle, recoverStaleStrataLeases, STRATA_MODEL_ID } from "./models/strata-lifecycle.js";
+import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
 import { TelaTaskExecutor, type TelaDriver } from "./models/tela-tasks.js";
 import { ModelTasks } from "./models/tasks.js";
 import { LocalWorkflowExecutor, type LocalWorkflowConfig } from "./models/local-workflows.js";
@@ -27,13 +29,32 @@ export async function startLocalServer(options: { dataDirectory: string; web: Lo
     const config: ServerConfig = { url: `http://127.0.0.1:${options.port}`, mcp: options.mcp };
     const http = createServer();
     const session = new CanvasSession();
+    const strataLifecycle=realStrataLifecycle();
+    try {
+        const recovered=await recoverStaleStrataLeases(strataLifecycle);
+        if(recovered)logger.warn("Recovered "+recovered+" abandoned Strata GPU lease(s)");
+    } catch {
+        logger.warn("Strata stale GPU lease recovery deferred; local execution remains fail-closed");
+    }
+    const strataExecution = createStrataExecutionGate(strataLifecycle,{resident:true});
+    const withModelExecution:ProfessionalModelExecution = async (input,signal,execute) => {
+        const configured = new URL(process.env.CANVAS_STRATA_BASE_URL || "http://127.0.0.1:8083");
+        const requested = new URL(input.baseURL);
+        const loopbackHosts=new Set(["127.0.0.1","localhost","[::1]"]);
+        const isStrataEndpoint=requested.origin===configured.origin||(requested.port===configured.port&&loopbackHosts.has(requested.hostname));
+        const isStrataModel=input.model===STRATA_MODEL_ID;
+        if(!isStrataEndpoint&&!isStrataModel)return execute(signal);
+        if(!isStrataEndpoint||!isStrataModel)throw new ModelExecutionError("MODEL_UNAVAILABLE","Strata 模型 ID 与本地 Qwen4 端点必须精确匹配");
+        if(input.role!=="script"&&input.role!=="entity")throw new ModelExecutionError("MODEL_UNAVAILABLE","Strata 仅允许剧本与实体分析 Agent 使用");
+        return strataExecution({role:input.role,runId:input.runId,...(input.taskId?{taskId:input.taskId}:{})},signal,execute);
+    };
     let web: WebHost | undefined;
     let stopping: Promise<void> | undefined;
     const close = () => stopping ??= (async () => {
         const closed = new Promise<void>((resolve) => http.close(() => resolve()));
         try {
             try {
-                try { await directorText?.close(); } finally { try { await tasks?.close(); } finally { localWorkflows?.close(); } }
+                try { await directorText?.close(); } finally { try { await strataExecution.release(); } finally { try { await tasks?.close(); } finally { localWorkflows?.close(); } } }
             } finally {
                 try {
                     await plugins.close();
@@ -53,9 +74,9 @@ export async function startLocalServer(options: { dataDirectory: string; web: Lo
         catch { logger.warn("Local workflow executor unavailable"); }
         tasks = new ModelTasks(storage, localWorkflows, options.tela ? new TelaTaskExecutor(storage,options.tela.driver,options.tela.canCancel,options.tela.admit) : undefined);
         await tasks.ready;
-        if (options.directorTextSkill || options.directorTextSkillLoader) { directorText = new DirectorTextRuns(storage, options.directorTextSkill ?? {},{session,directorEndpoint:options.directorEndpoint,loadSkill:options.directorTextSkillLoader}); await directorText.ready; }
+        if (options.directorTextSkill || options.directorTextSkillLoader) { directorText = new DirectorTextRuns(storage, options.directorTextSkill ?? {},{session,directorEndpoint:options.directorEndpoint,loadSkill:options.directorTextSkillLoader,withModelExecution,strataStatus:strataExecution.status}); await directorText.ready; }
         const middleware = "directory" in options.web ? createStaticWeb(options.web.directory) : (web = await options.web.create(http)).middleware;
-        http.on("request", createCanvasHttpApp(config, session, { storage, web: middleware, plugins, tasks, directorText }));
+        http.on("request", createCanvasHttpApp(config, session, { storage, web: middleware, plugins, tasks, directorText, strata: strataExecution }));
         mountEventSockets(http, session, storage);
         await new Promise<void>((resolve, reject) => {
             http.once("error", reject);


## 正式 Tela lifecycle（完整）
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import { TelaProtocol, telaRoot, telaServeArgs, telaLogProgress } from "./tela-protocol.js";
import type { LocalWorkflowStatus } from "@infinite-canvas/shared/local-workflow";
import type { TelaDriver } from "./tela-tasks.js";

const exec = promisify(execFile);
const ttlMs = 1_200_000;
const unit = "canvas-lab-tela.service";
const comfy = "comfyui.service";
const gpu = "GPU-96dab581-460c-8495-1f64-3edb36b3af91";
const endpoint = "http://127.0.0.1:18765";
const paused = (detail:string) => new ModelExecutionError("MODEL_TASK_PAUSED",detail);
const command = async (file:string,args:string[]) => (await exec(file,args,{timeout:35_000,encoding:"utf8"})).stdout.trim();
const systemctl = (...args:string[]) => command("/usr/bin/systemctl",["--user",...args]);
const json = async (url:string, method="GET", body?:object) => {
    const res=await fetch(url,{method,redirect:"error",signal:AbortSignal.timeout(10_000),...(body?{headers:{"content-type":"application/json"},body:JSON.stringify(body)}:{})});
    if(!res.ok)throw paused("本地服务 HTTP "+res.status);
    return res.json();
};
const hive = (route:string,method="GET",body?:object) => json("http://127.0.0.1:3190"+route,method,body);
type Lease = {id:string;owner:string;resources:string[];expiresAt:string};
function verifyLease(v:unknown,owner:string):Lease {
    const l=v as Lease;
    if(!l || !/^[a-f0-9-]{36}$/.test(l.id) || l.owner!==owner || !l.resources?.includes("gpu:0") || !(Date.parse(l.expiresAt)>Date.now()))throw paused("Hive GPU 租约无法确认");
    return l;
}
async function state(name:string){
    return Object.fromEntries((await systemctl("show",name,"-p","ActiveState","-p","MainPID","-p","ControlGroup")).split("\n").map(s=>s.split("="))) as Record<string,string>;
}
const stopped = (s:Record<string,string>) => ["inactive","failed"].includes(s.ActiveState) && s.MainPID==="0";
const sockets = (port:string) => command("/usr/bin/ss",["-H","-ltnp","sport","=",":"+port]);
const apps = () => command("/usr/lib/wsl/lib/nvidia-smi",["-i",gpu,"--query-compute-apps=pid","--format=csv,noheader,nounits"]);
async function noGpuProcess(){
    // Do not treat an unreadable GPU query as empty.
    for(let i=0;i<20;i++){if(!(await apps()))return;await delay(500);}
    throw paused("GPU 仍有计算进程，不能切换或释放租约");
}
async function noTela(){
    if(!stopped(await state(unit)) || await sockets("18765"))throw paused("已有 Tela 服务，不能接管未知运行实例");
}
async function stopComfy(){
    const s=await state(comfy);
    if(stopped(s)){
        if(await sockets("8188"))throw paused("存在非受控 ComfyUI 监听");
        return;
    }
    if(s.ActiveState!=="active" || !s.ControlGroup)throw paused("ComfyUI 服务状态不确定");
    const pids=[...new Set([...String(await sockets("8188")).matchAll(/pid=(\d+)/g)].map(m=>m[1]))];
    if(pids.length!==1 || !(await readFile("/proc/"+pids[0]+"/cgroup","utf8")).split("\n").some(v=>v.endsWith(":"+s.ControlGroup)))throw paused("ComfyUI 监听实例无法确认");
    const q=await json("http://127.0.0.1:8188/queue");
    if(!Array.isArray(q.queue_running)||!Array.isArray(q.queue_pending)||q.queue_running.length||q.queue_pending.length)throw paused("ComfyUI 正在执行或有待处理任务");
    await systemctl("stop",comfy);
    if(!stopped(await state(comfy)) || await sockets("8188"))throw paused("ComfyUI 未完全停止");
}
async function listenerOwned(){
    const s=await state(unit);
    if(s.ActiveState!=="active" || !s.ControlGroup)return false;
    const pids=[...new Set([...String(await sockets("18765")).matchAll(/pid=(\d+)/g)].map(m=>m[1]))];
    return pids.length===1 && (await readFile("/proc/"+pids[0]+"/cgroup","utf8")).split("\n").some(v=>v.endsWith(":"+s.ControlGroup));
}
export type TelaLifecycle = {
    acquire(owner:string):Promise<Lease>;
    check(lease:Lease):Promise<void>;
    renew(lease:Lease):Promise<void>;
    release(lease:Lease):Promise<void>;
    ensureNoTela():Promise<void>;
    stopComfy():Promise<void>;
    gpuIdle():Promise<void>;
    start(args:string[],log:string):Promise<void>;
    ready(signal:AbortSignal):Promise<void>;
    render: TelaDriver;
    stop():Promise<void>;
};
/** One execution lease owns a bounded systemd service. A process crash cannot
 * leave an indefinitely running service after the lease TTL. No auto fallback. */
export function createTelaDriver(io:TelaLifecycle):TelaDriver{
    let busy=false;
    return async (profile,input,signal,progress)=>{
        if(busy)throw new ModelExecutionError("MODEL_BUSY","Tela 正在执行");
        busy=true;
        let lease:Lease|undefined, started=false, confirmed=false;
        const abort=new AbortController();
        const combined=AbortSignal.any([signal,abort.signal]);
        let heartbeat:ReturnType<typeof setInterval>|undefined;
        let renewing:Promise<void>|undefined;
        try{
            combined.throwIfAborted();
            await io.ensureNoTela();
            lease=await io.acquire("canvas-lab-tela-"+randomUUID());
            await io.check(lease);
            heartbeat=setInterval(()=>{
                if(renewing)return;
                renewing=io.renew(lease!).then(()=>io.check(lease!)).catch(e=>{abort.abort(e);}).finally(()=>{renewing=undefined;});
            },30_000);
            await io.ensureNoTela();
            combined.throwIfAborted();
            await io.stopComfy();
            await io.gpuIdle();
            await io.check(lease);
            combined.throwIfAborted();
            // Record intent before systemd launch; a lost response still requires stop.
            started=true;
            await io.start(telaServeArgs(profile),join(dirname(input.out),"tela-server.log"));
            await io.ready(combined);
            await io.check(lease);
            combined.throwIfAborted();
            progress({phase:"sampling"});
            return await io.render(profile,input,combined,progress);
        }catch(error){
            if(signal.aborted)throw new ModelExecutionError("MODEL_TASK_CANCELLED","Tela 已终止");
            throw error;
        }finally{
            try{
                if(started){await io.stop();await io.gpuIdle();confirmed=true;}
                else confirmed=true;
                if(heartbeat)clearInterval(heartbeat);
                await renewing;
                if(lease&&confirmed)await io.release(lease);
            }finally{
                if(heartbeat)clearInterval(heartbeat);
                busy=false;
            }
        }
    };
}
export function realTelaLifecycle():TelaLifecycle{
    const protocol=new TelaProtocol(endpoint);
    return {
        async acquire(owner){
            return verifyLease(await hive("/api/leases","POST",{owner,resources:["gpu:0"],kind:"job",ttlMs,metadata:{pid:process.pid,serviceId:"tela",caller:"canvas-lab"}}),owner);
        },
        async check(l){const v=await hive("/api/resources/occupancy");verifyLease(v.leases?.[l.id],l.owner);},
        async renew(l){verifyLease(await hive("/api/leases/"+l.id+"/heartbeat","POST",{ttlMs}),l.owner);},
        async release(l){await hive("/api/leases/"+l.id,"DELETE");if((await hive("/api/resources/occupancy")).leases?.[l.id])throw paused("Hive 租约释放未确认");},
        ensureNoTela:noTela,stopComfy,gpuIdle:noGpuProcess,
        async start(args,log){
            await writeFile(log,"",{flag:"wx",mode:0o600});
            await command("/usr/bin/systemd-run",["--user","--unit="+unit,"--collect","--property=RuntimeMaxSec=900s","--property=TimeoutStopSec=20s","--property=KillMode=control-group","--property=StandardOutput=append:"+log,"--property=StandardError=inherit","--setenv=CUDA_VISIBLE_DEVICES="+gpu,"--setenv=PATH=/home/sean/.local/bin:/usr/bin:/bin",join(telaRoot,"install-v0.5.19/bin/tela"),...args]);
        },
        async ready(signal){
            for(let i=0;i<300;i++){
                signal.throwIfAborted();
                if(stopped(await state(unit)))throw paused("Tela 启动失败");
                if(await listenerOwned().catch(()=>false)){
                    const h=await protocol.health(AbortSignal.any([signal,AbortSignal.timeout(3000)])).catch(()=>undefined);
                    if(h?.ready&&h.gpu.includes("4090"))return;
                }
                await delay(1000,undefined,{signal});
            }
            throw paused("Tela 启动超时");
        },
        async render(profile,input,signal,progress){
            if(!await listenerOwned() || !stopped(await state(comfy)) || await sockets("8188"))throw paused("Tela 与 ComfyUI 互斥条件不成立");
            const log=join(dirname(input.out),"tela-server.log");
            let position=(await readFile(log,"utf8")).length,tail="",windowed=false;
            let reading=Promise.resolve();
            const poll=()=>{
                reading=reading.then(async()=>{
                    const data=await readFile(log,"utf8");
                    const lines=(tail+data.slice(position)).split("\n");position=data.length;tail=lines.pop()??"";
                    for(const line of lines){if(/context_window|window_step|auto.window/i.test(line))windowed=true;const p=telaLogProgress(line);if(p)progress(p);}
                }).catch(()=>{});
            };
            const timer=setInterval(poll,500);
            try{
                const result=await protocol.render({...input,refs:input.refs.map(ref=>ref+":0.34mp")},signal,progress);
                poll();await reading;
                progress({phase:"downloading"});
                if(windowed!==(profile.mode==="window"))throw paused("Tela 实际窗口模式与冻结配置不符");
                return result;
            }finally{clearInterval(timer);await reading;}
        },
        async stop(){
            if(!stopped(await state(unit)))await systemctl("stop",unit);
            if(!stopped(await state(unit)) || await sockets("18765"))throw paused("Tela 进程终态无法确认，不释放租约");
        },
    };
}

/** Hive owns resource truth. Service state and global GPU memory are independent. */
export async function readHiveGpuOccupancy():Promise<"free"|"busy"|"unavailable">{
    try {
        const v=await hive("/api/resources/occupancy");
        if(!v.leases||typeof v.leases!=="object"||Array.isArray(v.leases))return "unavailable";
        const leases=Object.values(v.leases) as {resources?:string[]}[];
        return leases.some(l=>l.resources?.some(r=>r==="gpu:0"||r==="gpu:exclusive"))?"busy":"free";
    }catch{return "unavailable";}
}
export async function admitTela(){
    const occupancy=await readHiveGpuOccupancy();
    if(occupancy!=="free")throw new ModelExecutionError(occupancy==="busy"?"MODEL_BUSY":"MODEL_UNAVAILABLE",occupancy==="busy"?"Hive GPU 已被占用":"Hive 资源状态不可用");
    await noTela();
}
export async function readTelaStatus(active:boolean):Promise<LocalWorkflowStatus>{
    const checkedAt=new Date().toISOString();
    const [h,s,raw]=await Promise.all([
        readHiveGpuOccupancy(),state(unit).catch(()=>undefined),
        command("/usr/lib/wsl/lib/nvidia-smi",["-i",gpu,"--query-gpu=name,memory.used,memory.total","--format=csv,noheader,nounits"]).catch(()=>undefined)
    ]);
    let service:NonNullable<LocalWorkflowStatus["service"]>="unavailable";
    if(s){
        if(stopped(s))service=active?"starting":"idle";
        else if(s.ActiveState==="active"||s.ActiveState==="activating"){
            const ready=await listenerOwned().catch(()=>false);
            service=ready?"running":"starting";
        }
    }
    const [name,used,total]=(raw??"").split(",").map(x=>x.trim());
    const u=Number(used),t=Number(total);
    const gpuReading:LocalWorkflowStatus["gpu"]=name&&Number.isFinite(u)&&Number.isFinite(t)&&t>0&&u>=0&&u<=t?{state:"available",at:checkedAt,value:{name,usedBytes:u*2**20,totalBytes:t*2**20}}:{state:"unavailable"};
    return {checkedAt,backend:"tela",service,hive:h,active,comfy:"disabled",queue:{state:"unavailable"},gpu:gpuReading,allocator:{state:"unavailable"}};
}

/** Start the existing ComfyUI systemd service only while holding a short
 * startup lease. Actual ComfyUI prompt custody remains with its existing gate. */
export async function ensureComfyForGeneration(){
    await noTela();
    if(await readHiveGpuOccupancy()!=="free")throw new ModelExecutionError("MODEL_BUSY","Hive GPU 当前不可用");
    const before=await state(comfy);
    if(before.ActiveState==="active"){
        if(!await sockets("8188"))throw paused("ComfyUI 尚未就绪");
        return;
    }
    if(!stopped(before)||await sockets("8188"))throw paused("ComfyUI 实例状态不确定");
    const owner="canvas-lab-comfy-start-"+randomUUID();
    const lease=verifyLease(await hive("/api/leases","POST",{owner,resources:["gpu:0"],kind:"job",ttlMs,metadata:{pid:process.pid,serviceId:"comfyui",caller:"canvas-lab"}}),owner);
    let safe=false;
    try{
        verifyLease((await hive("/api/resources/occupancy")).leases?.[lease.id],owner);
        await noTela();await noGpuProcess();
        await systemctl("start",comfy);
        for(let i=0;i<90;i++){
            verifyLease((await hive("/api/resources/occupancy")).leases?.[lease.id],owner);
            if(stopped(await state(comfy)))throw paused("ComfyUI 启动失败");
            const q=await fetch("http://127.0.0.1:8188/queue",{signal:AbortSignal.timeout(2000)}).then(r=>r.ok?r.json():null).catch(()=>null);
            if(Array.isArray(q?.queue_running)&&Array.isArray(q?.queue_pending)&&!q.queue_running.length&&!q.queue_pending.length){
                await noTela();safe=true;return;
            }
            await delay(1000);
        }
        throw paused("ComfyUI 启动超时");
    }finally{
        if(!safe){
            try {await stopComfy();await noGpuProcess();safe=true;}catch{}
        }
        if(safe){await hive("/api/leases/"+lease.id,"DELETE");if((await hive("/api/resources/occupancy")).leases?.[lease.id])throw paused("Hive 启动租约释放未确认");}
    }
}
