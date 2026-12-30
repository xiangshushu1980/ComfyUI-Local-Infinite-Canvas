Independent synthesis WAR-169 C2c-R4 frozen edb62a109b1d6c3f14302e2eeeebd85ef72d4380. Static review only, no tools/commands/writes. Reconcile A/B/C findings (A supplied acquisition implementation, C did not; assess acquisition using included exact code). All 104 original and 185 resource tests passed; 18 supplementary passed, 17 prior conditional skips, no failures; same test names; original 3 TypeScript diagnostics unchanged; fixed SHA package identical. Production untouched, no real deployment/GPU tests. Review only concrete issues, distinguish P1/P2 from deployment prerequisites and coverage improvements; confirm smallest corrective action and safe ordering under lock, particularly avoiding new crash windows or any unsafe clear of ambiguous POST. Do not add controller. Return ACCEPT/TARGETED-REVISION/BLOCK with deduplicated prioritized findings, no more than 650 words. No production acceptance.
===== REVIEW A =====
**TARGETED-REVISION** — Scope A, frozen `edb62a109b1d6c3f14302e2eeeebd85ef72d4380` against `39308f7e`.

Both prior P1 defects and the original P2 are addressed in their reported sequences. One new P2 recovery regression remains. No demonstrated P0 or P1.

### P2 — Interrupted definitive rollback can strand an unrecoverable intent

**File** `strata-lease-protocol.ts` → `acquire`, `recoverAcquire`, `archiveStoppedStrataEpoch`.

1. Acquisition persists the blocked handoff and acquire intent.
2. The adapter establishes definitive non-dispatch or receives the exact Hive `409 RESOURCE_BUSY` rejection.
3. The revised rollback restores `previousProof` **before** calling `clearIntent()`.
4. A restoration write failure, or termination after restoration but before intent removal, leaves a committed acquire intent.
5. Both callers and graphics admission remain blocked. `recoverAcquire` requires a matching live lease that cannot exist. Offline archival explicitly rejects the committed intent.

The new temporary-file exception cannot resolve this sequence. Even a recognized interrupted restoration temporary file coexists with the committed intent.

This is a recovery regression relative to R2’s cleanup ordering. It requires an additional storage failure or interruption, so P2 is appropriate. The conservative treatment of genuinely unknown POST outcomes remains correct.

**Smallest fix** — Once definitive nonacceptance is established under the common lock, durably clear the intent while the handoff remains blocked, then restore the previous proof. An interrupted restoration consequently leaves a blocked epoch eligible for authorized offline recovery. Alternatively, persist an explicit recoverable definitive-settlement state.

**Regression** — Inject restoration failure for both definitive outcomes. Verify online denial, successful authorized offline rotation, preservation of interrupted evidence and subsequent admission. Separately retain the test that an ambiguous POST with a committed intent prevents archival and replay.

### Prior R2 disposition

| Finding | Assessment |
|---|---|
| P1 pre-POST attestation failure | Fixed for ordinary operation. `io.acquire` retains the final attestation and marks its failure definitively unsent before entering transport. |
| P1 definitive Hive rejection followed by occupancy failure | Fixed. `acquire` processes definitive rejection before the fallible `findAcquired` read. |
| P2 interrupted journal writes | Fixed for the original case. Offline archival recognizes restricted temporary names, checks private regular-file identity and preserves incomplete bytes. Online admission continues to reject remnants. |

### Safety and operational boundary

Ambiguous acquisition outcomes still require exact live-lease reconciliation without replay. Lost FIFO acknowledgements retain `barrier-intent`. DELETE uncertainty requires authoritative absence before finalization. I found no newly demonstrated safety regression in those paths.

The supplied final acquisition attestation remains present. The runtime-contract and drain-barrier implementations are outside the supplied excerpts, so their internal invocation-binding guarantees cannot be independently verified here.

Coordinated legacy-writer migration, shared locking, trusted activation receipts and initial handoff establishment remain explicit production prerequisites. They are separate from the candidate recovery defect.

**Evidence** — Static review only. The reported R3c 185/185 suite and reproducible package do not establish production acceptance. R4 regression results remain unknown.
===== REVIEW B =====
# TARGETED-REVISION — WAR-169 C2c-R4, scope B

Frozen `edb62a109b1d6c3f14302e2eeeebd85ef72d4380`. **One P1 and one P2 remain. No demonstrated P0.**

## P1 — Failed intent persistence can still strand an unsent Comfy prompt

**`hive-execution-gate.js` — `submit()`, `finish()`, `recoverInFlight()`**

The R2 final-verification failure is fixed, but an adjacent pre-dispatch failure reaches the same permanent blockage.

1. `submit()` executes `r.record.attempts.push(attempt);persist(r)` outside the new settlement handler.
2. That journal write throws transiently. `send()` has never been invoked.
3. The outer `finally` clears `inFlight`, leaving the in-memory attempt in `intent`.
4. `finish()` observes the nonterminal attempt, sets `reconcile` and successfully persists it after storage recovers.
5. Recovery renews the valid lease while awaiting an impossible receipt.

This also occurs if the initial write fails before creating the committed journal entry. `finish()` subsequently manufactures durable uncertainty about a definitively unsent prompt.

**Smallest fix:** Include the initial intent persistence in the pre-dispatch settlement handler. Remove the current attempt and durably persist the resulting record before ordinary cleanup. Preserve conservative custody if settlement itself fails.

**Regression:** Inject a one-shot journal failure specifically during initial prompt-intent persistence. Assert zero sends, no surviving unsent attempt, verified release and subsequent admission. Cover failure both before and after rename.

This is a residual R2 defect, not a demonstrated R4 introduction.

## P2 — Tela authenticated health request bypasses final invocation verification

**`tela-lifecycle.ts` — `realTelaLifecycle().ready()`; `tela-protocol.ts` — `health()`, `json()`**

1. `ready()` validates the invocation and listener.
2. `health()` calls `json()` without an identity callback.
3. `json()` asynchronously reads the API key.
4. A replacement listener can receive the authenticated health request during that interval.
5. The subsequent `assertListener()` can detect replacement only after transmission.

R4 correctly installs the final guard for submission, polling, content download and deletion. The authenticated readiness request remains uncovered. This is a residual isolation gap, with no demonstrated foreign compute dispatch through this path.

**Smallest fix:** Accept an optional `beforeRequest` in `health()` and forward it to `json()`. Supply `assertListener` from `ready()`.

**Regression:** Replace the invocation between the initial readiness check and authenticated request dispatch. Assert zero HTTP requests.

## R2 disposition

| Finding | Assessment |
|---|---|
| Comfy final verification failure | Fixed for the reported sequence. Adjacent persistence failure remains. |
| Tela invocation ownership | Fixed for pre-dispatch failures, duplicate units, observed replacements and matching lost-ACK cleanup. |
| Tela malformed occupancy | Fixed. Shared validation rejects malformed resource arrays and mismatched map identities. |

Unknown launch ACK without matching invocation correctly prevents release and replay. The retained marker also prevents subsequent launches through that lifecycle object. This is intentional conservative refusal requiring reconciliation, not grounds for automatically clearing ownership. Normal confirmed stop resets both identity fields.

The protocol’s final request callbacks and post-lease stop identity check materially improve replacement protection. They do not establish atomic systemd or listener ownership across external dispatch.

## Acceptance boundary

Coordinated legacy cutover, trusted activation and handoff evidence, and real listener/GPU/receipt verification remain deployment prerequisites. No new controller is warranted.

Static review only. The reported R3c 185/185 and reproducible package do not establish R4 regression results or deployment readiness. No commands, tests, writes, delegation or GPU operations performed.
===== REVIEW C =====
# UNKNOWN — Scope C, frozen `edb62a109b1d6c3f14302e2eeeebd85ef72d4380`

**No newly demonstrated P0/P1/P2 in the supplied implementation delta.** The runtime and packaging corrections are satisfactory on static inspection. The acquisition corrections lack their implementation in the supplied material, preventing independent closure of the remaining P1.

## R2 findings

| Finding | Assessment |
|---|---|
| P1 pre-POST acquisition failure | **Unverified** |
| P1 definitive Hive rejection | **Unverified** |
| P2 frozen SHA enforcement | **Fixed** |
| PI shutdown ordering | **Addressed as deployment prerequisite** |
| Inactive PI properties | **Defensive hardening complete** |

### P1 — Acquisition rollback remains unverified

`strata-real-io.test.ts` adds appropriate regressions for both previously identified sequences.

- Second attestation fails → zero Hive POSTs → pending intent cleared → handoff restored → other caller acquires successfully.
- Exact `409 RESOURCE_BUSY` → occupancy becomes unavailable → intent cleared → handoff restored → subsequent acquisition succeeds.

However, neither `strata-lease-protocol.ts::acquire()` nor `strata-real-io.ts::io.acquire()` is supplied in the implementation delta or source excerpts.

Consequently, I cannot establish that final attestation remains immediately before dispatch, rollback occurs under the lock, or the definitive-unsent classification excludes ambiguous transport and response failures.

**Smallest closure:** Supply those implementations and the corresponding `recoverAcquire()` path. Verify lost ACK after Hive acceptance, interrupted dispatch and empty occupancy retain unresolved custody without replay. This is an evidence gap, not a newly demonstrated defect.

### P2 — Frozen SHA enforcement fixed

`build-gate.sh` now independently rejects invalid revision syntax and requires `git rev-parse --verify "$rev^{commit}"` to equal the supplied full SHA before creating output.

The previous `errexit` exemption is eliminated. Symbolic, abbreviated and nonexistent revisions cannot reach packaging through the identified bypass.

### PI normal operation and shutdown

`realStrataRuntimeIO.fields()` now requests `--all` and rejects missing, duplicate and unexpected properties. `piLaunch()` retains socket-trigger validation, running-instance binding and repeated observations. The supplied fixture exercises idle → running → idle and invalid states. This addresses the requested defensive hardening without reinstating the rejected R2 P1.

The README now correctly requires ingress quiescence, owned unload, terminal evidence and authoritative release before stopping either PI unit. Rollback follows the same ordering.

`server.mjs::shutdown()` continues to deny admission, abort work, await pending requests and report failed cleanup through a nonzero exit status. Unexpected deactivation remains a recovery condition. This is consistent with the accepted coordinated-deployment constraint.

**Regression improvement:** The unexpected-deactivation test uses `(await p.protocol.recovery(l))?.phase !== "released"`, which also passes when the recovery record is absent. Assert record existence and its expected unresolved phase, preferably after reopening resources. This would substantiate the claimed durable custody.

## Acceptance boundary

The reported R3c 185/185 suite and reproducible package are supporting evidence. R4 results remain unknown. The supplied tests do not establish real systemd shutdown behavior, production recovery or deployment readiness.

**Scope C cannot independently ACCEPT until the acquisition implementation is available for inspection.** No production activation or GPU authorization is implied.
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
                // The trusted adapter can prove either non-dispatch or the
                // exact reviewed Hive RESOURCE_BUSY rejection. Settle that
                // result before any fallible occupancy read. Never infer it
                // from absence, timeout, or a failed post-dispatch lookup.
                if(!responded&&record(sendError)&&sendError.definitelyNotAcquired===true){
                    check();
                    // Restore the previous proof first, while the committed
                    // acquire intent still blocks both callers and graphics.
                    // If restoration fails or crashes, keep the intent.
                    if(previousProof!==undefined)privateWrite(handoff,previousProof);
                    check();clearIntent();
                    throw sendError;
                }
                const current=await findAcquired(r);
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
            // Only privateWrite's known journal targets and UUID suffixes
            // qualify. Preserve incomplete bytes without parsing them.
            const temp=/^(.+\.json)\.([0-9a-f-]{36})\.tmp$/.exec(name);
            if(temp && idPattern.test(temp[2]) &&
                (["graphics-handoff.json","acquire-canvas-lab.json","acquire-strata-caller.json","offline-recovery.json"].includes(temp[1]) ||
                idPattern.test(temp[1].slice(0,-5)))){
                privateStat(lstatSync(join(journal,name)),"file");
                continue;
            }
            if(name.startsWith("acquire-"))throw paused("未确认获取请求必须先由 Hive 对账，禁止封存");
            const v=privateRead(join(journal,name));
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
            // A final attestation runs after the durable intent, but before
            // entering the transport. Only this failure proves non-dispatch.
            try{await contract.identity();}
            catch(e){throw Object.assign(paused("Strata 获取前运行契约未确认"),{definitelyNotAcquired:true,cause:e});}
            // Do not classify any failure inside the transport as unsent,
            // except the exact reviewed RESOURCE_BUSY rejection.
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

===== comfyui-gateway/src/hive-execution-gate.js =====
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID, createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const error = (code, message = code) => Object.assign(new Error(message), { code, status: 409 });
const idle = q => Array.isArray(q?.queue_running) && Array.isArray(q?.queue_pending) && !q.queue_running.length && !q.queue_pending.length;
const terminal = h => (h?.status?.status_str==="success"&&h.status.completed===true)||(h?.status?.status_str==="error"&&h.status.completed===false);
const delay = ms => new Promise(resolve => setTimeout(resolve,ms));
const canonical = value => Array.isArray(value) ? value.map(canonical) : value && typeof value === "object" ? Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])) : value;
const graphHash = graph => createHash("sha256").update(JSON.stringify(canonical(graph))).digest("hex");

// Durable intent records, never overwritten by a new run. Any unresolved receipt
// on restart blocks new GPU work until reconciled; TTL is not execution evidence.
export function createExecutionJournal(dir) {
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  return {
    unresolved() {
      return fs.readdirSync(dir).filter(n=>n.endsWith(".json")).map(n=>JSON.parse(fs.readFileSync(path.join(dir,n),"utf8"))).filter(r=>r.state!=="released");
    },
    write(record) {
      const target=path.join(dir,record.id+".json"), temp=target+"."+randomUUID()+".tmp";
      const fd=fs.openSync(temp,"wx",0o600);
      try { fs.writeFileSync(fd,JSON.stringify(record,null,2));fs.fsyncSync(fd); } finally {fs.closeSync(fd);}
      fs.renameSync(temp,target);
      const parent=fs.openSync(dir,"r");try{fs.fsyncSync(parent);}finally{fs.closeSync(parent);}
    }
  };
}

// provider: existing Hive adapter, not a resource scheduler. No provider means
// GPU side effects are denied. Test providers are injected in process, never via HTTP/env.
export function createHiveExecutionGate({provider=null,journal,baseUrl,now=Date.now,heartbeatMs=30000,idleGapMs=100,cancelConfirmMs=5000,uuid=randomUUID}={}) {
  const context=new AsyncLocalStorage(), prompts=new Map();
  let active=null, acquiring=false;
  function persist(run){journal.write(structuredClone(run.record));}
  const blocked=()=>error("hive_gate_unavailable","Gateway GPU 执行门未配置或不可用");
  async function verify(run,base,{recovery=false}={}) {
    if(!provider||!run?.lease)throw blocked();
    if(run.fault&&!recovery)throw error("hive_lease_unverified");
    if(base!==baseUrl || run.record.baseUrl!==base)throw error("hive_wrong_instance");
    const current=await provider.lookup(run.lease.id);
    if(!current || current.id!==run.lease.id || current.owner!==run.record.owner || !current.resources?.includes("gpu:0") || !(Date.parse(current.expiresAt)>now())) throw error("hive_invalid_lease");
    if(await provider.instance()!==run.record.instance) throw error("hive_wrong_instance");
    if(!(Date.parse(current.expiresAt)>now()))throw error("hive_invalid_lease");
    return current;
  }
  async function twoIdle(run,base){
    await verify(run,base);
    if(!idle(await provider.queue()))throw error("hive_queue_busy");
    await delay(idleGapMs);
    await verify(run,base);
    if(!idle(await provider.queue()))throw error("hive_queue_busy");
  }
  async function acquire(run) {
    if(run.lease)return;
    if(!provider||!journal)throw blocked();
    if(active||acquiring||journal.unresolved().length)throw error("hive_unresolved_or_busy");
    acquiring=true; active=run;
    run.record.state="acquiring";persist(run);
    try{
      run.record.instance=await provider.instance();
      if(!run.record.instance)throw error("hive_not_eligible");
      if(typeof provider.submissionContractFor==="function"){
        // Real providers may not fall back to the old protocol on unknown
        // deployment capabilities. Reject before requesting a lease.
        run.record.submissionContract=await provider.submissionContractFor(run.record.instance);
        if(run.record.submissionContract!=="comfy-receipt-v1")throw error("hive_submission_contract_unverified");
      }
      if(!(await provider.eligible()))throw error("hive_not_eligible");
      if(!idle(await provider.queue()))throw error("hive_queue_busy");
      // Acquisition may succeed even if the response is lost: retain receipt and block.
      run.record.state="acquire_intent";persist(run);
      run.lease=await provider.acquire({owner:run.record.owner,resource:"gpu:0"});
      run.record.leaseId=run.lease?.id||null;run.record.state="held";persist(run);
      await verify(run,baseUrl);
      run.timer=setInterval(async()=>{
        if(run.beating||run.finished||run.fault)return;
        run.beating=true;
        try{await verify(run,baseUrl);await provider.heartbeat(run.lease.id);await verify(run,baseUrl);}
        catch(e){run.fault=true;run.record.state="reconcile";run.record.reason=e.code||String(e);persist(run);}
        finally{run.beating=false;}
      },heartbeatMs);
      run.timer.unref?.();
    }catch(e){
      if(run.record.state==="acquiring" || e.definitelyNotAcquired===true){
        run.record.state="released";persist(run);active=null;
      }else{run.record.state="reconcile";run.record.reason=e.code||String(e);persist(run);}
      throw e;
    }finally{acquiring=false;}
  }
  async function finish(run) {
    if(!run.lease)return;
    for(const a of run.record.attempts){ const pending=a.promptId&&prompts.get(a.promptId)?.cancelPromise; if(pending)await pending.catch(()=>{}); }
    // No release for an unknown submit, unfinished execution, or invalid lease.
    if(run.record.state==="reconcile"||run.inFlight||run.freeInFlight||run.record.attempts.some(a=>a.state!=="terminal")){
      run.record.state="reconcile";persist(run);return;
    }
    try{
      await twoIdle(run,baseUrl);
      run.record.state="release_intent";run.record.releaseRequested=true;persist(run);
      run.finished=true;clearInterval(run.timer);
      while(run.beating)await delay(5);
      await verify(run,baseUrl);
      await provider.release(run.lease.id);
      if(await provider.lookup(run.lease.id))throw error("hive_release_unconfirmed");
      run.record.state="released";persist(run);active=null;
      for(const a of run.record.attempts)if(a.promptId)prompts.delete(a.promptId);
    }catch(e){run.record.state="reconcile";run.record.reason=e.code||String(e);persist(run);throw e;}
  }
  async function run({maxPrompts=1,allowFree=false}={},fn){
    if(context.getStore())return fn();
    if(!Number.isInteger(maxPrompts)||maxPrompts<0||maxPrompts>100)throw error("hive_bad_budget");
    const id=uuid();
    const r={record:{id,owner:"canvas-lab-gateway-"+id,baseUrl,state:"new",maxPrompts,allowFree:allowFree===true,attempts:[]},lease:null,inFlight:false};
    return context.run(r,async()=>{
      let succeeded=false;
      try{const result=await fn();succeeded=true;return result;}
      finally{
        try{await finish(r);}finally{r.closed=true;}
        if(succeeded&&r.lease&&r.record.state!=="released")throw error("hive_terminal_unconfirmed","执行终态未确认，已保留租约和对账记录");
      }
    });
  }
  async function submit(base,workflow,send,{clientId,requestId}={}){
    const r=context.getStore();
    if(!r)throw error("hive_missing_run");
    if(typeof clientId!=="string"||!clientId)throw error("hive_missing_client_id");
    if(r.inFlight||r.freeInFlight||r.record.attempts.some(a=>a.state!=="terminal")||r.record.state==="reconcile")throw error("hive_unresolved_submit");
    if(r.record.attempts.length>=r.record.maxPrompts)throw error("hive_prompt_budget");
    r.inFlight=true;
    try{
      await acquire(r);await twoIdle(r,base);await verify(r,base);
      const attempt={ordinal:r.record.attempts.length+1,state:"intent",clientId,requestId:requestId||null,intentAt:new Date(now()).toISOString(),workflowSha256:graphHash(workflow),graphHashVersion:2};
      // Only the explicitly configured current ComfyUI protocol supports
      // client-assigned IDs and echoed extra_data receipts. Old journals and
      // legacy fixtures keep exact graph matching, with no automatic upgrade.
      const contract=typeof provider.submissionContractFor==="function"
        ?await provider.submissionContractFor(r.record.instance)
        :provider.submissionContract;
      if(typeof provider.submissionContractFor==="function"&&contract!=="comfy-receipt-v1")throw error("hive_submission_contract_unverified");
      if(contract==="comfy-receipt-v1"){
        attempt.graphHashVersion=3;
        attempt.expectedPromptId=randomUUID();
        attempt.receipt={version:1,nonce:randomUUID(),requestGraphSha256:attempt.workflowSha256};
      }
      // New compute admission is deliberately separate from verify(), which
      // also protects cancel/free/receipt reconciliation/release. A denied
      // preflight is not an ambiguous submission: no intent was sent.
      if(typeof provider.verifyGpuAdmission==="function"){
        await verify(r,base);
        if(await provider.verifyGpuAdmission(r.lease) !== true)throw error("hive_gpu_admission_unverified");
        await verify(r,base);
      }
      r.record.attempts.push(attempt);persist(r);
      let payload;
      try{
        await verify(r,base);
        payload=attempt.receipt?{prompt_id:attempt.expectedPromptId,extra_data:{canvas_lab_gateway_receipt:structuredClone(attempt.receipt)}}:undefined;
      }catch(e){
        // The send callback has definitely not been invoked. Remove only
        // this last attempt and durably persist before normal verified
        // cleanup. Preserve every earlier terminal receipt.
        r.record.attempts.pop();
        try{persist(r);}
        catch(writeError){
          // If settling the intent failed, retain conservative custody.
          // A crash before this write still leaves the original intent.
          r.record.attempts.push(attempt);r.record.state="reconcile";r.record.reason="hive_unsent_settlement_unconfirmed";
          throw writeError;
        }
        throw e;
      }
      try{
        const result=await send(payload);
        if(typeof result?.promptId!=="string"||!result.promptId||prompts.has(result.promptId)||(attempt.expectedPromptId&&result.promptId!==attempt.expectedPromptId))throw error("hive_missing_or_duplicate_prompt");
        attempt.promptId=result.promptId;attempt.state="submitted";prompts.set(result.promptId,{r,attempt});persist(r);
        return result;
      }catch(e){
        attempt.state="unknown";r.record.state="reconcile";r.record.reason=e.code||String(e);persist(r);throw e;
      }
    }finally{r.inFlight=false;}
  }
  function matchingHistory(a,id,h){
    const p=h?.prompt;
    if(!Array.isArray(p)||p[1]!==id||p[3]?.client_id!==a.clientId||!p[2]||typeof p[2]!=="object"||Array.isArray(p[2]))return false;
    if(a.graphHashVersion===3){
      const receipt=p[3]?.canvas_lab_gateway_receipt;
      // The receipt establishes provenance at the trusted instance, not
      // semantic equivalence of the submitted and normalized graphs.
      return id===a.expectedPromptId&&(!a.promptId||a.promptId===id)&&
        a.receipt?.version===1&&a.receipt.requestGraphSha256===a.workflowSha256&&
        typeof a.receipt.nonce==="string"&&a.receipt.nonce.length>0&&
        receipt?.version===1&&receipt.nonce===a.receipt.nonce&&
        receipt.requestGraphSha256===a.workflowSha256&&
        (!a.acceptedGraphSha256||graphHash(p[2])===a.acceptedGraphSha256);
    }
    const sha=a.graphHashVersion===2?graphHash(p[2]):createHash("sha256").update(JSON.stringify(p[2])).digest("hex");
    return sha===a.workflowSha256;
  }
  function rememberAcceptedGraph(a,tuple){
    if(a.graphHashVersion===3)a.acceptedGraphSha256=graphHash(tuple[2]);
  }
  async function observeHistory(promptId,history,{cancel=false}={}){

    const found=prompts.get(promptId);
    if(!found||!terminal(history))return;
    if(!cancel&&context.getStore()!==found.r)return;
    const verifyHistory=()=>{
      if(!matchingHistory(found.attempt,promptId,history)){
        found.r.record.state="reconcile";
        found.r.record.reason="hive_history_identity_mismatch";persist(found.r);
        throw error("hive_history_identity_mismatch");
      }
    };
    verifyHistory();
    await verify(found.r,baseUrl);
    // Recheck after async instance verification, in case a concurrent
    // observation has already pinned the accepted graph.
    verifyHistory();
    rememberAcceptedGraph(found.attempt,history.prompt);
    found.attempt.state="terminal";
    found.attempt.terminalStatus=history.status;
    found.attempt.historySha256=createHash("sha256").update(JSON.stringify(history)).digest("hex");
    persist(found.r);
  }
  function observeOutput(file,buffer){
    const r=context.getStore();
    const a=r?.record.attempts.at(-1);
    if(!a||a.state!=="terminal")return;
    a.outputs ||= [];
    a.outputs.push({filename:String(file.filename||""),subfolder:String(file.subfolder||""),sha256:createHash("sha256").update(buffer).digest("hex"),bytes:buffer.length});
    persist(r);
  }
  async function cancel(base,promptId,send,readHistory){
    const found=prompts.get(promptId);
    if(!promptId||!found)throw error("hive_foreign_prompt");
    const {r,attempt}=found;
    const scoped=context.getStore();
    if(scoped&&scoped!==r)throw error("hive_foreign_prompt");
    if(attempt.state==="terminal")return;
    // Keep Promise outside durable record.
    if(found.cancelPromise)return found.cancelPromise;
    found.cancelPromise=(async()=>{
      await verify(r,base);
      if(!await provider.canCancelScoped(r.record.instance))throw error("hive_scoped_cancel_unverified");
      await verify(r,base);
      if(attempt.cancelIntent)throw error("hive_cancel_unconfirmed");
      if(attempt.graphHashVersion===3){
        const q=await provider.queue();
        if(!Array.isArray(q?.queue_running)||!Array.isArray(q?.queue_pending))throw error("hive_cancel_identity_unproven");
        const candidates=[...q.queue_running,...q.queue_pending].filter(p=>p?.[1]===promptId||p?.[3]?.client_id===attempt.clientId);
        if(candidates.length!==1||!matchingHistory(attempt,promptId,{prompt:candidates[0]}))throw error("hive_cancel_identity_unproven");
        await verify(r,base);
        if(!matchingHistory(attempt,promptId,{prompt:candidates[0]}))throw error("hive_cancel_identity_unproven");
        rememberAcceptedGraph(attempt,candidates[0]);
      }
      attempt.cancelIntent={state:"intent"};persist(r);
      try{await verify(r,base);await send(()=>verify(r,base));}
      catch(e){r.record.state="reconcile";r.record.reason="hive_cancel_unconfirmed";persist(r);throw e;}
      attempt.cancelIntent.state="sent";persist(r);
      const deadline=Date.now()+cancelConfirmMs;
      do{
        await verify(r,base);
        const h=await readHistory();
        if(terminal(h)){await observeHistory(promptId,h,{cancel:true});attempt.cancelIntent.state="confirmed";persist(r);return;}
        if(Date.now()>=deadline)break;
        await delay(Math.max(10,idleGapMs));
      }while(true);
      r.record.state="reconcile";r.record.reason="hive_cancel_unconfirmed";persist(r);
      throw error("hive_cancel_unconfirmed","取消已发送，但未确认计算终止");
    })();
    // Retain uncertainty after a dispatch; allow a fresh pre-dispatch capability check.
    const promise=found.cancelPromise;
    try{return await promise;}finally{if(found.cancelPromise===promise)found.cancelPromise=null;}
  }
  async function free(base,send){
    const r=context.getStore();
    if(!r||!r.record.allowFree)throw error("hive_free_not_authorized");
    if(typeof provider?.canConfirmFree!=="function")throw error("hive_free_completion_unverified");
    if(r.inFlight||r.record.attempts.some(a=>a.state!=="terminal")||r.record.state==="reconcile")throw error("hive_unresolved_submit");
    if(r.freeInFlight || r.record.freeIntent)throw error("hive_free_budget");
    r.freeInFlight=true;
    try{
      if(!await provider.canConfirmFree())throw error("hive_free_completion_unverified");
      await acquire(r);await twoIdle(r,base);await verify(r,base);
      r.record.freeIntent={state:"intent"};persist(r);
      try{await verify(r,base);const result=await send();r.record.freeIntent.state="confirmed";persist(r);return result;}
      catch(e){r.record.freeIntent.state="unknown";r.record.state="reconcile";persist(r);throw e;}
    }finally{r.freeInFlight=false;}
  }
  // Explicit reconciliation, never a submit/retry path. No missing-history or
  // expired-lease inference. Only one exact, terminal history record per attempt.
  async function reconcile(){
    if(!provider||!journal||typeof provider.historyAll!=="function")throw blocked();
    if(acquiring || (active&&!active.closed))throw error("hive_unresolved_or_busy");
    const records=journal.unresolved();
    if(records.length!==1)throw error("hive_reconcile_ambiguous");
    const record=records[0];
    if(record.baseUrl!==baseUrl||!record.instance||record.freeIntent)throw error("hive_reconcile_unproven");
    const r=active||{record,lease:record.leaseId?{id:record.leaseId}:null,closed:true};
    if(r.record.id!==record.id)throw error("hive_reconcile_ambiguous");
    acquiring=true;
    try{
      if(await provider.instance()!==record.instance)throw error("hive_wrong_instance");
      if(!r.lease){
        if(record.attempts.length||typeof provider.findOwned!=="function")throw error("hive_reconcile_unproven");
        const leases=await provider.findOwned(record.owner);
        if(!Array.isArray(leases)||leases.length!==1)throw error("hive_reconcile_unproven");
        r.lease=leases[0];r.record.leaseId=r.lease.id;persist(r);
      }
      const missing=!(await provider.lookup(r.lease.id));
      if(missing&&!record.releaseRequested)throw error("hive_invalid_lease");
      if(!missing)await verify(r,baseUrl,{recovery:true});
      const history=await provider.historyAll();
      if(!history||typeof history!=="object"||Array.isArray(history))throw error("hive_reconcile_unproven");
      for(const a of r.record.attempts){
        const matches=Object.entries(history).filter(([,h])=>h?.prompt?.[3]?.client_id===a.clientId);
        if(matches.length!==1||!matchingHistory(a,...matches[0])||!terminal(matches[0][1])||(a.promptId&&a.promptId!==matches[0][0]))throw error("hive_reconcile_unproven");
        const [id,h]=matches[0];
        rememberAcceptedGraph(a,h.prompt);
        a.promptId=id;a.state="terminal";a.terminalStatus=h.status;
        a.historySha256=createHash("sha256").update(JSON.stringify(h)).digest("hex");
      }
      // A durable release intent plus exact terminal evidence and authoritative
      // absence can settle a lost DELETE response, without issuing a second DELETE.
      if(missing){
        r.finished=true;clearInterval(r.timer);
        while(r.beating)await delay(5);
        for(let i=0;i<2;i++){
          if(await provider.instance()!==record.instance||!idle(await provider.queue())||await provider.lookup(r.lease.id))throw error("hive_reconcile_unproven");
          if(i===0)await delay(idleGapMs);
        }
      }else{
        r.fault=false;
        await twoIdle(r,baseUrl);
        r.record.state="release_intent";r.record.releaseRequested=true;persist(r);
        r.finished=true;clearInterval(r.timer);
        while(r.beating)await delay(5);
        await verify(r,baseUrl);
        await provider.release(r.lease.id);
        if(await provider.lookup(r.lease.id))throw error("hive_release_unconfirmed");
      }
      r.record.state="released";persist(r);active=null;
      for(const a of r.record.attempts)if(a.promptId)prompts.delete(a.promptId);
      return {id:r.record.id,state:"released"};
    }catch(e){r.record.state="reconcile";r.record.reason=e.code||String(e);persist(r);throw e;}
    finally{acquiring=false;}
  }
  // Fresh process recovery under the standalone journal flock. Keep the
  // original *valid* lease alive; never acquire, submit, cancel or replay work.
  // Absence of a prompt in a snapshot is not evidence it was never accepted.
  async function recoverInFlight({signal,onStatus=()=>{},pollMs=5000}={}){
    if(!provider||!journal||typeof provider.historyAll!=="function")throw blocked();
    if(active||acquiring)throw error("hive_unresolved_or_busy");
    const records=journal.unresolved();
    if(!records.length)return {state:"clean"};
    if(records.length!==1)throw error("hive_reconcile_ambiguous");
    let record=records[0];
    if(record.baseUrl!==baseUrl||!Array.isArray(record.attempts))throw error("hive_reconcile_unproven");
    // acquire() durably advances to acquire_intent *before* sending the
    // request. The exact pre-intent crash cannot have acquired any lease.
    if(record.state==="acquiring"&&!record.leaseId&&!record.attempts.length&&!record.freeIntent&&!record.releaseRequested){
      record.state="released";record.reason="pre_acquire_intent_crash";journal.write(record);
      return {id:record.id,state:"released"};
    }
    if(!record.instance||record.freeIntent||record.attempts.some(a=>!a.clientId||!a.workflowSha256))throw error("hive_reconcile_unproven");
    if(new Set(record.attempts.map(a=>a.clientId)).size!==record.attempts.length)throw error("hive_reconcile_ambiguous");
    if(!record.leaseId&&record.attempts.length)throw error("hive_reconcile_unproven");
    const r={record,lease:record.leaseId?{id:record.leaseId}:null,closed:true};
    acquiring=true;
    let lastState="";
    function status(state){
      if(state!==lastState){lastState=state;onStatus({id:record.id,state});}
    }
    const fatal=e=>["hive_invalid_lease","hive_wrong_instance","hive_gate_unavailable","hive_reconcile_ambiguous"].includes(e?.code);
    async function retryReconcile(){
      // reconcile owns the same admission flag through its async work. Reload
      // the authoritative receipt even on failure (notably lost DELETE ACK).
      acquiring=false;
      try{return await reconcile();}
      catch(e){
        const fresh=journal.unresolved();
        if(fresh.length!==1||fresh[0].id!==record.id)throw error("hive_reconcile_ambiguous");
        record=fresh[0];r.record=record;r.lease=record.leaseId?{id:record.leaseId}:null;
        if(fatal(e)&&!(e.code==="hive_invalid_lease"&&record.releaseRequested))throw e;
        status("reconciliation_retry");
        return null;
      }finally{acquiring=true;}
    }
    try{
      while(true){
        if(signal?.aborted)throw error("hive_recovery_interrupted");
        // Verify same identity and validity before *every* heartbeat. The
        // daemon atomically rejects a lease expiring between verify and renew.
        let absentAfterRelease=false;
        try{
          if(!r.lease){
            // Lost acquisition response, but no prompt could have been sent.
            // Recover only a unique lease owned by this durable run identity.
            if(typeof provider.findOwned!=="function")throw error("hive_reconcile_ambiguous");
            const owned=await provider.findOwned(record.owner);
            if(!Array.isArray(owned)||owned.length!==1){
              status("awaiting_owned_lease_evidence");await delay(pollMs);continue;
            }
            r.lease={id:owned[0].id};record.leaseId=r.lease.id;persist(r);
          }
          absentAfterRelease=record.releaseRequested===true&&!(await provider.lookup(r.lease.id));
          if(!absentAfterRelease){
            await verify(r,baseUrl,{recovery:true});
            await provider.heartbeat(r.lease.id);
            await verify(r,baseUrl,{recovery:true});
          }
        }catch(e){
          if(fatal(e))throw e;
          // A lost heartbeat ACK may have renewed the lease. Keep flock,
          // re-read occupancy and identity on next pass, never reacquire.
          status("custody_unverified_retry");await delay(pollMs);continue;
        }
        if(absentAfterRelease||!record.attempts.length){
          const result=await retryReconcile();if(result)return result;
          await delay(pollMs);continue;
        }
        record.recoveryHeartbeatAt=new Date(now()).toISOString();
        record.state="reconcile";persist(r);
        let q,h;
        try{q=await provider.queue();h=await provider.historyAll();}
        catch(e){status("observation_unavailable");await delay(pollMs);continue;}
        if(!Array.isArray(q?.queue_running)||!Array.isArray(q?.queue_pending)||!h||typeof h!=="object"||Array.isArray(h)){
          status("observation_unavailable");await delay(pollMs);continue;
        }
        try{await verify(r,baseUrl,{recovery:true});}
        catch(e){if(fatal(e))throw e;status("custody_unverified_retry");await delay(pollMs);continue;}
        const queue=[...q.queue_running,...q.queue_pending];
        let allTerminal=true, uncertain=false;
        const ownedQueue=new Set();
        for(const a of record.attempts){
          const matches=Object.entries(h).filter(([,v])=>v?.prompt?.[3]?.client_id===a.clientId);
          const pending=queue.filter(p=>p?.[3]?.client_id===a.clientId);
          // A queue-to-history transition can appear in both snapshots; only
          // one ID with exact graph and client is admissible in either.
          if(matches.length>1||pending.length>1){uncertain=true;allTerminal=false;continue;}
          const ids=new Set([...matches.map(([id])=>id),...pending.map(p=>p[1])]);
          if(ids.size>1||(a.promptId&&ids.size&&!ids.has(a.promptId))||
             matches.some(([id,v])=>!matchingHistory(a,id,v))||
             pending.some(p=>typeof p[1]!=="string"||!p[1]||!matchingHistory(a,p[1],{prompt:p}))||
             (a.graphHashVersion===3&&matches.length===1&&pending.length===1&&graphHash(matches[0][1].prompt[2])!==graphHash(pending[0][2]))){
            uncertain=true;allTerminal=false;continue;
          }
          if(ids.size===1){
            a.promptId=[...ids][0];
            rememberAcceptedGraph(a,matches[0]?.[1]?.prompt||pending[0]);
          }
          if(pending.length)ownedQueue.add(pending[0]);
          if(matches.length===1&&terminal(matches[0][1])){
            if(pending.length)allTerminal=false;
          }else{
            allTerminal=false;
            if(!pending.length)uncertain=true;
            else a.state="submitted";
          }
        }
        if(queue.some(p=>!ownedQueue.has(p)))uncertain=true;
        persist(r);
        if(allTerminal&&!uncertain&&idle(q)){
          // Re-read terminal evidence and double-idle. A transient failure
          // here returns to custody monitoring instead of losing heartbeat.
          const result=await retryReconcile();if(result)return result;
        }else status(uncertain?"awaiting_exact_evidence":"original_execution_in_flight");
        await delay(pollMs);
      }
    }catch(e){
      record.state="reconcile";record.reason=e.code||String(e);persist(r);throw e;
    }finally{acquiring=false;}
  }
  // A trusted host holding the journal flock may transfer custody from a
  // completed callback to recovery, or stop on host shutdown. No release,
  // new lease, or replay is implied. Keep the durable record unchanged.
  async function suspendClosedRun(){
    if(acquiring || (active&&!active.closed))throw error("hive_unresolved_or_busy");
    const r=active;
    if(r){r.finished=true;clearInterval(r.timer);while(r.beating)await delay(5);active=null;}
  }
  return {run,submit,observeHistory,observeOutput,cancel,free,reconcile,recoverInFlight,suspendClosedRun,canShutdown:()=>!active&&!acquiring&&!journal?.unresolved().length,hasRun:()=>Boolean(context.getStore()),configured:()=>Boolean(provider&&journal)};
}

===== packages/server/src/models/tela-lifecycle.ts =====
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
import {createGpuAdmissionProbe,type GraphicsTarget,type ServiceIdentity} from "../../../../comfyui-gateway/src/gpu-admission.js";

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
    if(!l || !/^[a-f0-9-]{36}$/.test(l.id) || l.owner!==owner || !Array.isArray(l.resources) || !l.resources.every(r=>typeof r==="string") || !l.resources.includes("gpu:0") || !(Date.parse(l.expiresAt)>Date.now()))throw paused("Hive GPU 租约无法确认");
    return l;
}
async function state(name:string){
    return Object.fromEntries((await systemctl("show",name,"-p","ActiveState","-p","MainPID","-p","ControlGroup","-p","InvocationID","-p","Description")).split("\n").map(s=>[s.slice(0,s.indexOf("=")),s.slice(s.indexOf("=")+1)])) as Record<string,string>;
}
type StrataVerifier=(service:ServiceIdentity,health:unknown)=>Promise<boolean>;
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
async function stopComfy(beforeStop?:()=>Promise<void>){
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
    await beforeStop?.();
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
    admitCompute(allowed?:GraphicsTarget):Promise<void>;
    stopComfy(beforeStop?:()=>Promise<void>):Promise<void>;
    gpuIdle():Promise<void>;
    start(args:string[],log:string,beforeStart?:()=>Promise<void>,onDispatch?:()=>void):Promise<void>;
    ready(signal:AbortSignal):Promise<void>;
    render: (...args:[...Parameters<TelaDriver>,beforeRender?:()=>Promise<void>])=>ReturnType<TelaDriver>;
    stop(beforeStop?:()=>Promise<void>):Promise<void>;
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
            await io.admitCompute("comfy");
            await io.check(lease);
            combined.throwIfAborted();
            await io.stopComfy(()=>io.check(lease!));
            await io.gpuIdle();
            await io.admitCompute();
            await io.check(lease);
            combined.throwIfAborted();
            // Only a dispatched launch needs reconciliation, including a lost ACK.
            await io.start(telaServeArgs(profile),join(dirname(input.out),"tela-server.log"),()=>io.check(lease!),()=>{started=true;});
            await io.ready(combined);
            await io.admitCompute("tela");
            await io.check(lease);
            combined.throwIfAborted();
            progress({phase:"sampling"});
            return await io.render(profile,input,combined,progress,()=>io.check(lease!));
        }catch(error){
            if(signal.aborted)throw new ModelExecutionError("MODEL_TASK_CANCELLED","Tela 已终止");
            throw error;
        }finally{
            try{
                if(started){await io.check(lease!);await io.stop(()=>io.check(lease!));await io.gpuIdle();confirmed=true;}
                else confirmed=true;
                if(heartbeat)clearInterval(heartbeat);
                await renewing;
                if(lease&&confirmed){await io.check(lease);await io.release(lease);}
            }finally{
                if(heartbeat)clearInterval(heartbeat);
                busy=false;
            }
        }
    };
}
type TelaLifecycleIO = {
    command?:typeof command;
    state?:typeof state;
    sockets?:typeof sockets;
    listenerOwned?:typeof listenerOwned;
    writeLog?:(log:string)=>Promise<void>;
    protocol?:Pick<TelaProtocol,"health"|"render">;
};
export function realTelaLifecycle(verifyStrataTransitionIdle?:StrataVerifier,io:TelaLifecycleIO={}):TelaLifecycle{
    const graphicsAdmission=createGpuAdmissionProbe({verifyStrataTransitionIdle});
    const protocol=io.protocol??new TelaProtocol(endpoint);
    const run=io.command??command, readState=io.state??state, readSockets=io.sockets??sockets;
    const checkListener=io.listenerOwned??listenerOwned;
    const writeLog=io.writeLog??(log=>writeFile(log,"",{flag:"wx",mode:0o600}));
    let marker:string|undefined, invocation:string|undefined;
    function own(s:Record<string,string>){
        if(!marker || s.Description!==marker || !/^[a-f0-9]{32}$/i.test(s.InvocationID??"") || /^0+$/.test(s.InvocationID) ||
            (invocation!==undefined && s.InvocationID!==invocation))throw paused("Tela 运行实例归属无法确认");
        invocation=s.InvocationID;
    }
    async function assertListener(){
        const s=await readState(unit);own(s);
        if(s.ActiveState!=="active" || !await checkListener())throw paused("Tela 监听实例无法确认");
        const again=await readState(unit);own(again);
        if(again.ActiveState!=="active")throw paused("Tela 监听实例已变化");
    }
    return {
        async acquire(owner){
            return verifyLease(await hive("/api/leases","POST",{owner,resources:["gpu:0"],kind:"job",ttlMs,metadata:{pid:process.pid,serviceId:"tela",caller:"canvas-lab"}}),owner);
        },
        async check(l){await verifyExclusiveGraphicsLease(l);},
        async renew(l){verifyLease(await hive("/api/leases/"+l.id+"/heartbeat","POST",{ttlMs}),l.owner);},
        async release(l){await hive("/api/leases/"+l.id,"DELETE");if(occupancyLeases(await hive("/api/resources/occupancy"))[l.id])throw paused("Hive 租约释放未确认");},
        ensureNoTela:noTela,stopComfy,gpuIdle:noGpuProcess,
        async admitCompute(allowed){await graphicsAdmission.assertGraphics("tela",allowed);},
        async start(args,log,beforeStart,onDispatch){
            if(marker)throw paused("上次 Tela 启动尚未完成归属对账");
            await writeLog(log);
            await beforeStart?.();
            if(!stopped(await readState(unit)) || await readSockets("18765"))throw paused("已有 Tela 服务，不能接管未知运行实例");
            marker="canvas-lab-tela-run-"+randomUUID();
            onDispatch?.();
            await run("/usr/bin/systemd-run",["--user","--unit="+unit,"--description="+marker,"--collect","--property=RuntimeMaxSec=900s","--property=TimeoutStopSec=20s","--property=KillMode=control-group","--property=StandardOutput=append:"+log,"--property=StandardError=inherit","--setenv=CUDA_VISIBLE_DEVICES="+gpu,"--setenv=PATH=/home/sean/.local/bin:/usr/bin:/bin",join(telaRoot,"install-v0.5.19/bin/tela"),...args]);
            own(await readState(unit));
        },
        async ready(signal){
            for(let i=0;i<300;i++){
                signal.throwIfAborted();
                const s=await readState(unit);
                if(stopped(s))throw paused("Tela 启动失败");
                own(s);
                if(await checkListener().catch(()=>false)){
                    const h=await protocol.health(AbortSignal.any([signal,AbortSignal.timeout(3000)])).catch(()=>undefined);
                    if(h?.ready&&h.gpu.includes("4090")){await assertListener();return;}
                }
                await delay(1000,undefined,{signal});
            }
            throw paused("Tela 启动超时");
        },
        async render(profile,input,signal,progress,beforeRender){
            await assertListener();
            if(!stopped(await readState(comfy)) || await readSockets("8188"))throw paused("Tela 与 ComfyUI 互斥条件不成立");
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
                await beforeRender?.();
                await assertListener();signal.throwIfAborted();
                const result=await protocol.render({...input,refs:input.refs.map(ref=>ref+":0.34mp")},signal,progress,async()=>{await beforeRender?.();await assertListener();});
                poll();await reading;
                progress({phase:"downloading"});
                if(windowed!==(profile.mode==="window"))throw paused("Tela 实际窗口模式与冻结配置不符");
                return result;
            }finally{clearInterval(timer);await reading;}
        },
        async stop(beforeStop){
            if(!marker)throw paused("Tela 启动未派发");
            const s=await readState(unit);
            if(stopped(s)){
                // An absent unit is not proof of a never-acknowledged launch.
                if(!invocation)throw paused("Tela 启动回执不确定，不释放租约");
                if(s.InvocationID && !/^0+$/.test(s.InvocationID))own(s);
            }else{
                own(s);
                await beforeStop?.();
                own(await readState(unit));
                await run("/usr/bin/systemctl",["--user","stop",unit]);
            }
            if(!stopped(await readState(unit)) || await readSockets("18765"))throw paused("Tela 进程终态无法确认，不释放租约");
            marker=invocation=undefined;
        },
    };
}

function occupancyLeases(v:unknown):Record<string,Lease>{
    const leases=(v as {leases?:unknown}|null)?.leases;
    if(!leases||typeof leases!=="object"||Array.isArray(leases))throw paused("Hive 状态不可确认");
    const entries=Object.entries(leases);
    if(entries.some(([id,l])=>!l||typeof l!=="object"||l.id!==id||!Array.isArray(l.resources)||!l.resources.every((r:unknown)=>typeof r==="string")))throw paused("Hive 租约身份不可确认");
    return leases as Record<string,Lease>;
}
async function verifyExclusiveGraphicsLease(lease:Lease){
    const leases=occupancyLeases(await hive("/api/resources/occupancy"));
    const current=verifyLease(leases[lease.id],lease.owner);
    if(current.id!==lease.id)throw paused("Hive 租约身份不可确认");
    const active=Object.values(leases).filter(l=>l.resources.some(r=>r==="gpu:0"||r==="gpu:exclusive"));
    if(active.length!==1||active[0].id!==lease.id)throw paused("Hive GPU 独占租约无法确认");
}
/** Hive owns resource truth. Service state and global GPU memory are independent. */
export async function readHiveGpuOccupancy():Promise<"free"|"busy"|"unavailable">{
    try {
        const leases=Object.values(occupancyLeases(await hive("/api/resources/occupancy")));
        return leases.some(l=>l.resources.some(r=>r==="gpu:0"||r==="gpu:exclusive"))?"busy":"free";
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
export async function ensureComfyForGeneration(verifyStrataTransitionIdle?:StrataVerifier){
    const graphicsAdmission=createGpuAdmissionProbe({verifyStrataTransitionIdle});
    await noTela();
    if(await readHiveGpuOccupancy()!=="free")throw new ModelExecutionError("MODEL_BUSY","Hive GPU 当前不可用");
    const before=await state(comfy);
    if(before.ActiveState==="active"){
        if(!await sockets("8188"))throw paused("ComfyUI 尚未就绪");
        // Not an authorization to submit. The actual prompt gate rechecks under its lease.
        return;
    }
    if(!stopped(before)||await sockets("8188"))throw paused("ComfyUI 实例状态不确定");
    const owner="canvas-lab-comfy-start-"+randomUUID();
    const lease=verifyLease(await hive("/api/leases","POST",{owner,resources:["gpu:0"],kind:"job",ttlMs,metadata:{pid:process.pid,serviceId:"comfyui",caller:"canvas-lab"}}),owner);
    let safe=false,started=false;
    try{
        await verifyExclusiveGraphicsLease(lease);
        await noTela();await noGpuProcess();
        await graphicsAdmission.assertGraphics("comfy");
        await verifyExclusiveGraphicsLease(lease);
        started=true;
        await systemctl("start",comfy);
        for(let i=0;i<90;i++){
            await verifyExclusiveGraphicsLease(lease);
            if(stopped(await state(comfy)))throw paused("ComfyUI 启动失败");
            const q=await fetch("http://127.0.0.1:8188/queue",{signal:AbortSignal.timeout(2000)}).then(r=>r.ok?r.json():null).catch(()=>null);
            if(Array.isArray(q?.queue_running)&&Array.isArray(q?.queue_pending)&&!q.queue_running.length&&!q.queue_pending.length){
                await noTela();await graphicsAdmission.assertGraphics("comfy","comfy");await verifyExclusiveGraphicsLease(lease);safe=true;return;
            }
            await delay(1000);
        }
        throw paused("ComfyUI 启动超时");
    }finally{
        if(!safe){
            if(!started)safe=true;
            else try {await verifyExclusiveGraphicsLease(lease);await stopComfy(()=>verifyExclusiveGraphicsLease(lease));await noGpuProcess();safe=true;}catch{}
        }
        if(safe){await verifyExclusiveGraphicsLease(lease);await hive("/api/leases/"+lease.id,"DELETE");if(occupancyLeases(await hive("/api/resources/occupancy"))[lease.id])throw paused("Hive 启动租约释放未确认");}
    }
}

===== packages/server/src/models/tela-protocol.ts =====
import { randomUUID } from "node:crypto";
import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";
import { ModelExecutionError, type LocalTaskProgress } from "@infinite-canvas/shared/model-http";

export const telaRoot = "/home/sean/projects/tela";
export const telaApiKeyPath = "/home/sean/.config/canvas-lab/tela-api-key";
export type TelaProfile = {
    text: "int8" | "int4";
    mode: "direct" | "window";
    budget: string;
    windowFrames?: number;
    loras: readonly { name: string; strength: number }[];
};
export const telaDefaultProfile: TelaProfile = {
    text: "int8", mode: "direct", budget: "auto", loras: [],
};
const lightX = "minimax_h3_ref2v_turbo_8step_v1.0_768p_comfyui_bf16.safetensors";
const knots = "1.000000000,0.988235294,0.972972973,0.952380952,0.923076923,0.878048780,0.800000000,0.631578947,0.000000000";

/** Only server-resolved profiles; never accept arbitrary executable flags. */
export function telaServeArgs(profile: TelaProfile, root = telaRoot) {
    const args = [
        "serve", "--models", root + "/models",
        "--checkpoint", "minimax_h3_ref2va_pruned_int8_convrot.safetensors",
        "--quant", "dit=int8", "--quant", "text=" + profile.text,
        "--quant", "attn-dense=fp8", "--quant", "vae-video-enc=int8",
        "--quant", "vae-video-dec=int8", "--shift", "12/3", "--cfg", "1",
        "--lora", "none", "--step-cache", "off", "--cuda-graph", "off",
        "--preview", "off", "--sampler", "euler", "--knots", knots,
        "--lora", lightX + ":1.0", "--spark", "off",
        "--vram-budget", profile.budget, "--window-frames",
        profile.mode === "window" ? String(profile.windowFrames??243) : "0",
        "--listen", "127.0.0.1:18765",
    ];
    for (const lora of profile.loras) args.push("--lora", lora.name + ":" + lora.strength);
    if (profile.mode === "window") args.push("--window-overlap", "39", "--window-blend", profile.windowFrames===141?"pin":"auto", "--window-rope", "local");
    // HTTP is loopback-only. Canvas passes trusted, locally staged reference paths.
    args.push("--allow-local-paths", "--api-key-file", telaApiKeyPath);
    return args;
}

export type TelaRender = {
    refs: readonly string[];
    prompt: string;
    size: string;
    frames: number;
    seed: number;
    audio: string; // resolved mode or server-staged external audio path
    out: string;
};
const healthSchema = z.object({
    ok: z.literal(true), ready: z.boolean(), abi_version: z.literal(5),
    gpu: z.string(), renders: z.number().int().nonnegative(),
    vram_free_mb: z.number().nonnegative(), vram_total_mb: z.number().positive(),
}).passthrough();
const videoJobSchema = z.object({
    id: z.string().min(1),
    status: z.enum(["queued", "in_progress", "completed", "failed"]),
    progress: z.number().int().min(0).max(100),
    frames: z.number().int().positive(),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
    error: z.unknown().optional(),
    tela: z.object({
        wall_ms: z.number().nonnegative().optional(),
        dit_ms: z.number().nonnegative().optional(),
    }).passthrough().optional(),
}).passthrough();

/** Native Tela 0.5 async jobs. Each dispatched job is deleted after download;
 * abort/error also attempts DELETE before the lifecycle stops the service. */
export class TelaProtocol {
    private readonly base: string;
    constructor(
        base = "http://127.0.0.1:18765",
        private readonly request = fetch,
        private readonly pollIntervalMs = 1000,
        private readonly apiKeyFile: string | null = telaApiKeyPath,
    ) {
        const url = new URL(base);
        if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || url.origin !== base) throw Error("Invalid Tela loopback endpoint");
        if (!Number.isSafeInteger(pollIntervalMs) || pollIntervalMs < 1) throw Error("Invalid Tela poll interval");
        this.base = base;
    }
    private async authHeaders(json = false): Promise<Record<string, string>> {
        if (this.apiKeyFile === null) return json ? { "Content-Type": "application/json" } : {};
        const key = (await readFile(this.apiKeyFile, "utf8")).trim();
        if (!key) throw new ModelExecutionError("MODEL_CONFIG_MISSING", "Tela API Key 文件为空");
        return { ...(json ? { "Content-Type": "application/json" } : {}), Authorization: "Bearer " + key };
    }
    private async json(route: string, signal: AbortSignal, body?: object, method?: "GET" | "POST" | "DELETE", beforeRequest?: () => Promise<void>) {
        const headers = await this.authHeaders(body !== undefined);
        await beforeRequest?.();
        signal.throwIfAborted();
        const response = await this.request(this.base + route, {
            method: method ?? (body === undefined ? "GET" : "POST"),
            signal, redirect: "error",
            headers,
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
        if (!response.ok) {
            const detail = await response.text().catch(() => "");
            throw new ModelExecutionError("MODEL_TASK_FAILED", "Tela HTTP " + response.status + (detail ? ": " + detail.slice(0, 500) : ""));
        }
        return response.json();
    }
    async health(signal: AbortSignal) {
        return healthSchema.parse(await this.json("/health", signal));
    }
    private async deleteJob(id: string, beforeRequest?: () => Promise<void>) {
        const headers = await this.authHeaders();
        await beforeRequest?.();
        const response = await this.request(this.base + "/v1/videos/" + encodeURIComponent(id), {
            method: "DELETE", redirect: "error", signal: AbortSignal.timeout(5000), headers,
        });
        if (!response.ok && response.status !== 404) throw new ModelExecutionError("MODEL_TASK_FAILED", "Tela job cleanup HTTP " + response.status);
    }
    async render(input: TelaRender, signal: AbortSignal, progress?: (v: LocalTaskProgress) => void, beforeRequest?: () => Promise<void>) {
        const { out, ...payload } = input;
        let jobId: string | undefined;
        let downloaded = false;
        let tempPath: string | undefined;
        try {
            signal.throwIfAborted();
            let job = videoJobSchema.parse(await this.json("/v1/videos", signal, payload, "POST", beforeRequest));
            jobId = job.id;
            let lastProgress = -1, lastStatus = "";
            for (let attempt = 0; job.status !== "completed" && attempt < 780; attempt++) {
                signal.throwIfAborted();
                if (job.status === "failed") {
                    const detail = job.error && typeof job.error === "object" && "message" in job.error
                        ? String((job.error as { message?: unknown }).message ?? "unknown")
                        : String(job.error ?? "unknown");
                    throw new ModelExecutionError("MODEL_TASK_FAILED", "Tela 视频任务失败：" + detail);
                }
                if (job.progress !== lastProgress || job.status !== lastStatus) {
                    progress?.({ phase: job.status === "queued" ? "queued" : "sampling", sampled: { step: job.progress, total: 100 } });
                    lastProgress = job.progress;
                    lastStatus = job.status;
                }
                await delay(this.pollIntervalMs, undefined, { signal });
                job = videoJobSchema.parse(await this.json("/v1/videos/" + encodeURIComponent(jobId), signal, undefined, undefined, beforeRequest));
            }
            if (job.status !== "completed") throw new ModelExecutionError("MODEL_TASK_FAILED", "Tela 视频任务超时");
            const [width, height] = input.size.split("x").map(Number);
            if (job.frames !== input.frames || job.width !== width || job.height !== height) {
                throw new ModelExecutionError("MODEL_RESULT_MISSING", "Tela 成品与请求不匹配：请求 " + input.frames + " 帧 " + width + "x" + height + "，返回 " + job.frames + " 帧 " + job.width + "x" + job.height);
            }
            progress?.({ phase: "downloading" });
            const headers = await this.authHeaders();
            await beforeRequest?.();
            signal.throwIfAborted();
            const response = await this.request(this.base + "/v1/videos/" + encodeURIComponent(jobId) + "/content", {
                signal, redirect: "error", headers,
            });
            if (!response.ok) throw new ModelExecutionError("MODEL_TASK_FAILED", "Tela 视频下载 HTTP " + response.status);
            const contentType = response.headers.get("content-type")?.split(";")[0].trim();
            if (contentType !== "video/mp4") throw new ModelExecutionError("MODEL_RESULT_MISSING", "Tela 返回的成品不是 video/mp4");
            const bytes = Buffer.from(await response.arrayBuffer());
            if (!bytes.length) throw new ModelExecutionError("MODEL_RESULT_MISSING", "Tela 成品为空");
            tempPath = out + ".tmp-" + randomUUID();
            await writeFile(tempPath, bytes, { flag: "wx", mode: 0o600 });
            await rename(tempPath, out);
            tempPath = undefined;
            downloaded = true;
            return {
                out, frames: job.frames, width: job.width!, height: job.height!,
                wall_ms: job.tela?.wall_ms, dit_ms: job.tela?.dit_ms,
            };
        } finally {
            if (tempPath) await rm(tempPath, { force: true }).catch(() => undefined);
            if (jobId) {
                try { await this.deleteJob(jobId, beforeRequest); }
                catch (error) {
                    if (downloaded) throw new ModelExecutionError("MODEL_TASK_FAILED", "Tela 成品已下载，但任务清理失败");
                }
            }
        }
    }
    async free(signal: AbortSignal) {
        return z.object({ ok: z.literal(true), vram_free_mb: z.number().nonnegative(), vram_total_mb: z.number().positive() })
            .parse(await this.json("/free", signal, {}));
    }
}

/** v0.5 direct logs do not expose reliable per-step counters; window events remain useful. */
export function telaLogProgress(line: string): LocalTaskProgress | undefined {
    const match = /^window_step window=(\d+)\/(\d+) step=(\d+)\/(\d+)\b/.exec(line);
    if (match) {
        const [window, windows, step, steps] = match.slice(1).map(Number);
        const total = windows * steps;
        if (![window, windows, step, steps, total].every(Number.isSafeInteger) ||
            window < 1 || window > windows || step < 1 || step > steps) return;
        return { phase: "sampling", sampled: { step: (window - 1) * steps + step, total } };
    }
    if (/^context_window\b/.test(line)) return { phase: "sampling" };
    if (/^decode video_vae:/.test(line)) return { phase: "downloading" };
}
