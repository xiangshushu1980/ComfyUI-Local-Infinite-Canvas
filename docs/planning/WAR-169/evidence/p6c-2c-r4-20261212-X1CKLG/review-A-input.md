Independent incremental code review WAR-169 C2c-R4, frozen edb62a109b1d6c3f14302e2eeeebd85ef72d4380, R2 reviewed base 39308f7e, main 0d7064a. Read only supplied source, delta, original review and evidence. No tools, commands, writes or delegation. Local single GPU Hive exclusive resource, no new controller, no real deployment or GPU authorization. Review actual implementation and regressions, distinguish candidate defects from explicitly required coordinated deployment constraints. Assess whether prior R2 findings in assigned scope are fixed and identify any newly introduced concrete P0/P1/P2. Cite function and sequence, smallest actionable fix/regression. Particularly consider final side-effect identity checks, unknown ACKs, recovery and normal operation. Do not equate tests with real deployment. Return ACCEPT / TARGETED-REVISION / BLOCK / UNKNOWN with prioritized findings, max 700 words. Prior R3c resource suite 185/185 and fixed SHA package reproducible; R4 regression running independently. Do not assume its result.
Scope A
Prior review:
**TARGETED-REVISION** — Scope A, frozen `39308f7` against `0d7064a`. Two P1 normal-usability defects and one P2 recovery defect. No demonstrated P0.

### P1 — A pre-POST failure can permanently block both callers

**Files:** `strata-lease-protocol.ts` → `acquire`, `recoverAcquire`, `archiveStoppedStrataEpoch`; `strata-real-io.ts` → `io.acquire`.

1. The protocol verifies the handoff and empty occupancy, writes `blocked` and persists the acquire intent.
2. `io.acquire` repeats `contract.identity()` before sending the Hive POST.
3. That verification fails transiently. No POST was sent.
4. `findAcquired` returns absent. The exception lacks `definitelyNotAcquired`, so the intent remains.
5. Subsequent acquisitions by either caller fail. Recovery requires a matching live lease that cannot exist. Offline rotation explicitly refuses the intent.

A transient attestation failure therefore requires intervention outside the supplied recovery API.

**Smallest fix:** Move the final attestation before durable intent creation, or explicitly classify failure of that pre-dispatch check as definitely unsent and restore the previous proof under lock. Preserve uncertainty for transport failures.

**Regression:** Fail only the second identity check, assert zero POSTs, no pending intent, restored handoff, and successful subsequent acquisition by the other caller.

### P1 — A definitive Hive rejection can become an unrecoverable acquire intent

**File:** `strata-lease-protocol.ts` → `acquire`.

1. Hive definitively rejects the POST with the reviewed `409 RESOURCE_BUSY`.
2. The unconditional `await findAcquired(r)` encounters a transient occupancy failure.
3. Execution exits before examining `definitelyNotAcquired`.
4. The persisted intent blocks both callers indefinitely, even after Hive becomes healthy. Recovery cannot find the rejected lease.

This can occur during ordinary contention followed by a brief Hive outage.

**Smallest fix:** Handle the definitive rejection before the fallible reconciliation read. Clear the intent and restore the previous proof under the common lock. Retain the existing conservative path for ambiguous POST outcomes.

**Regression:** Inject the exact rejection followed by an occupancy timeout. Verify durable cleanup, no duplicate POST, and successful acquisition after contention clears. Confirm an ambiguous timeout still retains its intent.

### P2 — Interrupted atomic writes obstruct offline recovery

**File:** `strata-lease-protocol.ts` → `privateWrite`, `verifiedHandoffLocked`, `archiveStoppedStrataEpoch`.

A process killed after creating a journal temporary file but before rename leaves `*.tmp`. Handoff verification rejects the unexpected entry, and offline rotation also rejects it. Even a fully stopped, independently verified epoch cannot be archived through the supplied API.

**Smallest fix:** Permit strictly recognized private temporary files to be preserved during authorized offline archival. Continue rejecting them during online admission and never interpret them as committed evidence.

**Regression:** Simulate an interrupted journal write, verify online denial, then verify successful offline archival with the temporary evidence preserved.

### Safety and deployment boundary

The independent expiry watchdog, guarded renewal publication, FIFO fencing, and absent dead-owner release-intent reconciliation address the previously identified paths in the supplied code. I found no additional demonstrated safety violation in those paths.

The running legacy PI writer remains a **production activation blocker** until coordinated migration, reviewed runtime attestation, shared locking and initial handoff establishment. These are explicit deployment prerequisites, separate from the candidate defects.

Static review only. The reported controlled tests do not establish production acceptance.
R2 synthesis:
# TARGETED-REVISION — WAR-169 C2c-R2

Frozen `39308f7`. **Four P1, three P2, one deployment prerequisite, one rejected P1.** No demonstrated P0. The candidate needs focused corrections before acceptance. Preserve native PI socket activation and the existing shared-lease architecture. No new controller.

## P1 — Required revisions

1. **Tela invocation ownership — accept B.** `tela-lifecycle.ts:115–128,152–155,169–193` sets `started` before even exclusive log creation. Cleanup can stop a foreign unit after failed launch. Listener/cgroup membership establishes association with the current unit, while the GPU lease establishes resource authority. Neither establishes ownership of that invocation. Bind launch to a unique observable run identity and verified invocation. Revalidate before render and stop. Test failed pre-launch, duplicate unit, replacement and successful launch with lost ACK. Never stop a foreign invocation or declare uncertain cleanup complete.

2. **Strata pre-POST failure — accept A/C once.** `strata-lease-protocol.ts:183–190,210–216` and `strata-real-io.ts:50–54` establish the stranded-intent sequence. Preserve final attestation and classify its failure before POST as definitively unsent. Restore prior handoff and clear intent under lock. Test second-attestation failure, zero POSTs and successful acquisition by the other caller.

3. **Definitive Hive rejection — accept A.** Protocol lines 190–196 perform fallible reconciliation before handling the exact `409 RESOURCE_BUSY` classification from real IO line 27. Process authoritative nonacceptance before that read, sharing the preceding rollback path. Test rejection followed by occupancy outage. For both acquisition fixes, retain intent on ambiguous transport failure, absent occupancy or interrupted dispatch. Never replay an uncertain POST.

4. **Comfy unsent prompt — accept B.** `hive-execution-gate.js:155–163,300–303` converts a failed final verification into an attempt requiring impossible terminal history. Durably remove or explicitly settle the proven-unsent attempt before ordinary verified cleanup. Test zero sends, eventual release and readmission. Preserve conservative recovery after crashes or lost submission ACKs.

The Comfy submission and Tela ownership weaknesses remain C2-relevant even if inherited from earlier implementations. They directly affect shared-GPU availability and service isolation. The excerpts alone cannot establish their introduction commit.

## P2 — Required hardening

5. **Interrupted journal writes — accept A.** Protocol lines 369–372 and 432–440 reject temporary remnants online and offline. Permit only strictly recognized, private, regular temporary files during authorized offline archival. Preserve them without parsing as committed evidence. Test partial writes, hostile entries and continued rejection of committed acquire intents.

6. **Tela occupancy validation — accept B.** Lines 198–214 permit malformed resource members and mismatched map identities. Apply strict validation consistently. Test `[null]`, missing resources and mismatched IDs. Deny admission or report unavailable.

7. **Frozen SHA enforcement — accept C.** `build-gate.sh:7` exempts failed left-hand `&&` validation from `errexit`. Require both checks independently before output creation. Reject symbolic, abbreviated and nonexistent revisions. Accept the exact reviewed full commit.

## Deployment prerequisite and rejected finding

8. **PI shutdown — defer C as an explicit operational prerequisite.** Runtime lines 104–112 reject deactivation and stopped sockets during drain. Correct README cutover and rollback ordering. Quiesce ingress, complete owned unload and verify release while both units remain active, then stop socket before service. Test resident pre-stop release and unexpected SIGTERM with durable refusal. This ordering does not establish automatic recovery. Preserve shutdown admission denial.

9. **Inactive PI property omission — reject C’s demonstrated P1 classification.** Observed systemd 255 returned empty properties identically with and without `--all`. The observed not-found Tela unit is not a loaded, socket-triggered idle PI service. `fields()` accepts present empty values. Add `--all` defensively and test loaded idle → running → idle with strict trigger validation.

**Acceptance boundary:** Rerun controlled regressions against the reported 164-test suite, retaining prior 104-test coverage. Static review only. Production remains legacy, disabled from candidate activation, and separately gated by coordinated migration, trusted receipts, immutable artifacts and verified initial handoff. No production acceptance.
DELTA:
diff --git a/packages/server/src/models/strata-lease-protocol.test.ts b/packages/server/src/models/strata-lease-protocol.test.ts
index eae08e9..997fcd3 100644
--- a/packages/server/src/models/strata-lease-protocol.test.ts
+++ b/packages/server/src/models/strata-lease-protocol.test.ts
@@ -364,3 +364,48 @@ test("renewal journal write crossing the confirmed deadline restores old evidenc
     watch=true;await assert.rejects(p.renew(l),/最后确认/);
     assert.deepEqual(await f.pointer(),before);assert.deepEqual(await p.recovery(l),rBefore);
 });
+
+test("R3c: private interrupted journal writes are denied online and preserved verbatim in authorized offline archive",async t=>{
+    const {archiveStoppedStrataEpoch,verifyStrataGraphicsHandoff,establishInitialStrataHandoff}=await import("./strata-lease-protocol.js");
+    const f=await fixture(t),journal=f.file+".recovery";
+    const fresh={...drainIdentity,invocation:"c".repeat(32),pid:124};
+    await establishInitialStrataHandoff({leaseFile:f.file,verifyFreshStart:async()=>drainIdentity,assertEmptyHiveAndGpu:async()=>{}});
+    const names=["graphics-handoff.json."+other+".tmp",id+".json."+other+".tmp","acquire-canvas-lab.json."+other+".tmp"];
+    for(const name of names)await writeFile(join(journal,name),"{interrupted",{mode:0o600});
+    assert.equal(await verifyStrataGraphicsHandoff({leaseFile:f.file,identity:drainIdentity}),false);
+    const p=createStrataLeaseProtocol({leaseFile:f.file,caller:"canvas-lab",io:f.io,requireHandoffIdentity:async()=>drainIdentity});
+    let posts=0;await assert.rejects(p.acquire(lease(),async()=>{posts++;throw Error("unexpected");}));
+    assert.equal(posts,0);
+    const opts={leaseFile:f.file,previous:drainIdentity,verifyOldRuntimeStopped:async()=>{},ownerAlive:async()=>false,verifyFreshStart:async()=>fresh,assertEmptyHiveAndGpu:async()=>{}};
+    const result=await archiveStoppedStrataEpoch(opts);
+    for(const name of names)assert.equal(await readFile(join(result.archive,name),"utf8"),"{interrupted");
+    assert.equal(await verifyStrataGraphicsHandoff({leaseFile:f.file,identity:fresh}),true);
+});
+
+test("R3c: offline archive rejects hostile temp names, symlinks, hardlinks, directories and permissive files",async t=>{
+    const {archiveStoppedStrataEpoch,establishInitialStrataHandoff}=await import("./strata-lease-protocol.js");
+    const {mkdir,link}=await import("node:fs/promises");
+    const f=await fixture(t),journal=f.file+".recovery";
+    const fresh={...drainIdentity,invocation:"c".repeat(32),pid:124};
+    await establishInitialStrataHandoff({leaseFile:f.file,verifyFreshStart:async()=>drainIdentity,assertEmptyHiveAndGpu:async()=>{}});
+    const opts={leaseFile:f.file,previous:drainIdentity,verifyOldRuntimeStopped:async()=>{},ownerAlive:async()=>false,verifyFreshStart:async()=>fresh,assertEmptyHiveAndGpu:async()=>{}};
+    const path=join(journal,"graphics-handoff.json."+other+".tmp"),outside=join(f.root,"outside");
+    await writeFile(outside,"{}",{mode:0o600});
+    const hostile=join(journal,"unrecognized.json."+other+".tmp");
+    await writeFile(hostile,"{}",{mode:0o600});
+    await assert.rejects(archiveStoppedStrataEpoch(opts));await rm(hostile);
+    for(const create of [()=>symlink(outside,path),()=>link(outside,path),()=>mkdir(path,{mode:0o700}),()=>writeFile(path,"{}",{mode:0o644})]){
+        await create();await assert.rejects(archiveStoppedStrataEpoch(opts));await rm(path,{recursive:true});
+    }
+    assert.equal(await readFile(outside,"utf8"),"{}");
+    assert.equal(JSON.parse(await readFile(join(journal,"graphics-handoff.json"),"utf8")).identity.invocation,drainIdentity.invocation);
+});
+test("R3c: committed acquire intent remains unarchivable alongside recognized temp evidence",async t=>{
+    const {archiveStoppedStrataEpoch}=await import("./strata-lease-protocol.js");
+    const f=await fixture(t),p=f.protocol(),l=lease();
+    await assert.rejects(p.acquire(l,async()=>{throw Error("lost POST");}));
+    const tmp=join(f.file+".recovery","acquire-canvas-lab.json."+other+".tmp");
+    await writeFile(tmp,"{partial",{mode:0o600});
+    await assert.rejects(archiveStoppedStrataEpoch({leaseFile:f.file,previous:drainIdentity,verifyOldRuntimeStopped:async()=>{},ownerAlive:async()=>false,verifyFreshStart:async()=>({...drainIdentity,invocation:"c".repeat(32),pid:124}),assertEmptyHiveAndGpu:async()=>{}}),/Hive 对账/);
+    assert.ok(await p.pendingAcquire());assert.equal(await readFile(tmp,"utf8"),"{partial");
+});
diff --git a/packages/server/src/models/strata-lease-protocol.ts b/packages/server/src/models/strata-lease-protocol.ts
index 34d8300..b02a35c 100644
--- a/packages/server/src/models/strata-lease-protocol.ts
+++ b/packages/server/src/models/strata-lease-protocol.ts
@@ -187,13 +187,20 @@ export function createStrataLeaseProtocol(options:{leaseFile:string;caller:Strat
                 blockHandoff();privateWrite(intentPath,{version:1,request:r});
                 let response:unknown,responded=false,sendError:unknown;
                 try{response=await send();responded=true;}catch(e){sendError=e;}
-                const current=await findAcquired(r);
-                // Only the exact reviewed Hive RESOURCE_BUSY rejection can
-                // establish that POST was not accepted. Never infer it from timeout.
-                if(!current&&!responded&&record(sendError)&&sendError.definitelyNotAcquired===true){
-                    check();clearIntent();if(previousProof!==undefined)privateWrite(handoff,previousProof);
+                // The trusted adapter can prove either non-dispatch or the
+                // exact reviewed Hive RESOURCE_BUSY rejection. Settle that
+                // result before any fallible occupancy read. Never infer it
+                // from absence, timeout, or a failed post-dispatch lookup.
+                if(!responded&&record(sendError)&&sendError.definitelyNotAcquired===true){
+                    check();
+                    // Restore the previous proof first, while the committed
+                    // acquire intent still blocks both callers and graphics.
+                    // If restoration fails or crashes, keep the intent.
+                    if(previousProof!==undefined)privateWrite(handoff,previousProof);
+                    check();clearIntent();
                     throw sendError;
                 }
+                const current=await findAcquired(r);
                 if(!current)throw paused("获取租约结果未确认，保留意图");
                 if(responded&&!sameLeaseIdentity(own(response),current))throw paused("获取租约响应身份不匹配");
                 // Even if caller cancelled after POST, record the acquired lease so
@@ -430,8 +437,17 @@ export async function archiveStoppedStrataEpoch(options:{
         const names=readdirSync(journal),owned:LeaseIdentity[]=[];
         if(!names.length)throw paused("没有待封存旧运行记录");
         for(const name of names){
-            const v=privateRead(join(journal,name));
+            // Only privateWrite's known journal targets and UUID suffixes
+            // qualify. Preserve incomplete bytes without parsing them.
+            const temp=/^(.+\.json)\.([0-9a-f-]{36})\.tmp$/.exec(name);
+            if(temp && idPattern.test(temp[2]) &&
+                (["graphics-handoff.json","acquire-canvas-lab.json","acquire-strata-caller.json","offline-recovery.json"].includes(temp[1]) ||
+                idPattern.test(temp[1].slice(0,-5)))){
+                privateStat(lstatSync(join(journal,name)),"file");
+                continue;
+            }
             if(name.startsWith("acquire-"))throw paused("未确认获取请求必须先由 Hive 对账，禁止封存");
+            const v=privateRead(join(journal,name));
             if(name==="graphics-handoff.json"){
                 if(!record(v)||v.version!==1||!["blocked","unloaded","initial-unloaded"].includes(String(v.state)))throw paused("旧交接记录无效");
                 if(v.state!=="blocked"&&!sameDrain(old,drainIdentity(v.identity)))throw paused("旧交接实例不匹配");
diff --git a/packages/server/src/models/strata-real-io.ts b/packages/server/src/models/strata-real-io.ts
index 9858771..b452198 100644
--- a/packages/server/src/models/strata-real-io.ts
+++ b/packages/server/src/models/strata-real-io.ts
@@ -48,9 +48,12 @@ export function createActivatedStrataResources(options:{
     const drain=createStrataDrainBarrier({endpoint:strata,model:contract.model,identity:contract.identity,assertGpuIdle:gpu.assertGpuIdle,request});
     const io:StrataLifecycleIO={
         async acquire(r,ttlMs){
-            // Contract verified under acquire lock before durable intent. No
-            // side-effect on contract failure or uncertain prior handoff.
-            await contract.identity();
+            // A final attestation runs after the durable intent, but before
+            // entering the transport. Only this failure proves non-dispatch.
+            try{await contract.identity();}
+            catch(e){throw Object.assign(paused("Strata 获取前运行契约未确认"),{definitelyNotAcquired:true,cause:e});}
+            // Do not classify any failure inside the transport as unsent,
+            // except the exact reviewed RESOURCE_BUSY rejection.
             return json(hive,"/api/leases","POST",{...r,kind:"job",ttlMs});
         },
         async listLeases(){return Object.values((await occupancy()).leases);},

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

===== packages/server/src/models/strata-lifecycle.ts =====
import {randomUUID} from "node:crypto";
import {readFile} from "node:fs/promises";
import {ModelExecutionError} from "@infinite-canvas/shared/model-http";
import {createStrataLeaseProtocol,readLeaseIdentity,sameLeaseIdentity,type AcquireIdentity,type LeaseIdentity,type StrataCaller,type DrainIdentity,type DrainResult} from "./strata-lease-protocol.js";

const paused=(message:string)=>new ModelExecutionError("MODEL_TASK_PAUSED",message);
const busyError=()=>new ModelExecutionError("MODEL_BUSY","Strata 本地 GPU 分析任务正在执行");
export type StrataRole="script"|"entity";
export type StrataRun={role:StrataRole;runId:string;taskId?:string};
export type StrataResourceStatus={state:"idle"|"busy"|"resident"|"faulted";leaseId?:string};
export type ProcessIdentity={pid:number;bootId:string;pidStartTime:string};
type Protocol=ReturnType<typeof createStrataLeaseProtocol>;
export type StrataHealth={status:"ok";service:"strata";model:string;loaded:boolean};

/** Linux process identity, not PID alone. Read boot ID separately: failure to
 * read the kernel identity is not evidence that an owner has disappeared. */
export async function linuxProcessIdentity(pid:number):Promise<ProcessIdentity|undefined>{
    if(!Number.isSafeInteger(pid)||pid<=0)throw paused("进程身份无效");
    const bootId=(await readFile("/proc/sys/kernel/random/boot_id","utf8")).trim();
    if(!/^[a-f0-9-]{36}$/i.test(bootId))throw paused("启动身份无法确认");
    let raw:string;
    try{raw=await readFile("/proc/"+pid+"/stat","utf8");}
    catch(e){if((e as NodeJS.ErrnoException).code==="ENOENT"||(e as NodeJS.ErrnoException).code==="ESRCH")return undefined;throw e;}
    const close=raw.lastIndexOf(")"),fields=raw.slice(close+1).trim().split(/\s+/);
    if(close<0||!/^\d+$/.test(fields[19]??""))throw paused("进程启动时间无法确认");
    return {pid,bootId,pidStartTime:fields[19]};
}
export async function linuxOwnerAlive(identity:ProcessIdentity):Promise<boolean>{
    const current=await linuxProcessIdentity(identity.pid);
    return !!current&&current.bootId===identity.bootId&&current.pidStartTime===identity.pidStartTime;
}
export interface StrataLifecycleIO {
    /** Single POST. No retries at the transport or adapter layer. */
    acquire(request:AcquireIdentity,ttlMs:number):Promise<unknown>;
    listLeases():Promise<unknown[]>;
    processIdentity():Promise<ProcessIdentity>;
    ownerAlive(identity:ProcessIdentity):Promise<boolean>;
    health():Promise<StrataHealth>;
    /** Must prove no inference, queued request, load/unload transition or
     * unresolved backend action is in flight. A busy=false/queued=0 sample
     * alone is NOT a proof after an ambiguous control request. Real adapter
     * must fail closed when this cannot be established. */
    assertBackendIdle():Promise<void>;
    assertGpuIdle():Promise<void>;
    assertStrataGpuOnly():Promise<void>;
    assertNoStrataGpuProcess():Promise<void>;
    load(signal:AbortSignal):Promise<void>;
    unload():Promise<void>;
    /** Explicitly attested FIFO barrier adapter. Legacy fixture adapters
     * without this field never publish a graphics handoff proof. */
    drain?:{identity():Promise<DrainIdentity>;barrier(identity:DrainIdentity):Promise<DrainResult>};
}
type Options={caller:StrataCaller;model:string;protocol:Protocol;resident?:boolean;ttlMs?:number;heartbeatMs?:number;uuid?:()=>string;now?:()=>number};
function verifyHealth(v:StrataHealth,model:string){
    if(v?.status!=="ok"||v.service!=="strata"||v.model!==model||typeof v.loaded!=="boolean")throw paused("Strata 健康或模型身份无法确认");
    return v;
}
const sameProcess=(a:ProcessIdentity,b:ProcessIdentity)=>a.pid===b.pid&&a.bootId===b.bootId&&a.pidStartTime===b.pidStartTime;

/** One Agent run owns a lease. Transport and hardware are injected explicitly:
 * no default endpoint, startup recovery, controller or production side effect.
 * Both future callers must use the same B1 writer protocol. */
export function createStrataExecutionGate(io:StrataLifecycleIO,options:Options){
    const {caller,model,protocol}=options;
    const ttl=options.ttlMs??1_200_000,interval=options.heartbeatMs??30_000,uuid=options.uuid??randomUUID,now=options.now??Date.now;
    if(!Number.isFinite(ttl)||!Number.isFinite(interval)||interval<=0||ttl<=interval)throw paused("租约续期间隔无效");
    let lease:LeaseIdentity|undefined, busy=false, closed=false, fault:unknown, quarantine=false, loadAttempted=false;
    let abort:AbortController|undefined, timer:ReturnType<typeof setInterval>|undefined, renewing:Promise<void>|undefined, active:Promise<unknown>|undefined;
    let deadlineTimer:ReturnType<typeof setTimeout>|undefined, renewalAbort:AbortController|undefined, custodyExpired=false;
    const health=async()=>verifyHealth(await io.health(),model);
    const markFault=(e:unknown)=>{fault=e??paused("资源状态未知");abort?.abort(fault);};
    const live=async(l:LeaseIdentity)=>{
        const result=await protocol.check(l);
        if(!sameLeaseIdentity(l,result)||Date.parse(result.expiresAt)<=now())throw paused("自有租约失效");
        return result;
    };
    const clearDeadline=()=>{if(deadlineTimer)clearTimeout(deadlineTimer);deadlineTimer=undefined;};
    const expire=()=>{
        if(custodyExpired||!lease)return;
        custodyExpired=true;clearDeadline();
        const e=paused("Strata 最后确认的租约有效期已到");
        renewalAbort?.abort(e);markFault(e);
    };
    const armDeadline=()=>{
        clearDeadline();
        if(!lease||custodyExpired)return;
        const remaining=Date.parse(lease.expiresAt)-now();
        if(remaining<=0){expire();return;}
        deadlineTimer=setTimeout(armDeadline,Math.min(remaining,2_147_483_647));
        deadlineTimer.unref?.();
    };
    const startHeartbeat=()=>{
        if(!lease||custodyExpired)return;
        armDeadline();
        if(timer||custodyExpired)return;
        timer=setInterval(()=>{
            if(renewing||!lease||custodyExpired)return;
            const current=lease,confirmedExpiry=Date.parse(current.expiresAt);
            if(now()>=confirmedExpiry){expire();return;}
            const controller=new AbortController();renewalAbort=controller;
            // Real IO receives cancellation, including both occupancy reads
            // and heartbeat, and retains flock until actual I/O settles.
            const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(35_000)]);
            renewing=(async()=>{
                const next=await protocol.renew(current,signal);
                // A delayed acknowledgement cannot restore execution authority
                // after the last confirmed expiration, even if Hive renewed.
                if(custodyExpired||now()>=confirmedExpiry){expire();return;}
                if(!sameLeaseIdentity(current,next)||Date.parse(next.expiresAt)<=now())throw paused("续租身份无效");
                if(lease&&sameLeaseIdentity(lease,current)){lease=next;armDeadline();}
            })().catch(e=>{if(!custodyExpired)markFault(e);}).finally(()=>{renewing=undefined;renewalAbort=undefined;});
        },interval);
        timer.unref?.();
    };
    const stopHeartbeat=async()=>{if(timer)clearInterval(timer);timer=undefined;await renewing;};
    const terminal=async()=>{
        if((await health()).loaded)throw paused("Strata 模型仍加载");
        await io.assertBackendIdle();
        await io.assertNoStrataGpuProcess();
    };
    const clean=async()=>{
        if(!lease)return;
        const l=lease;
        const r=await protocol.recovery(l);
        if(!r)throw paused("缺少自有恢复记录");
        if(io.drain&&(r.phase==="held"||r.phase==="draining")){
            const h=await health();
            if(h.loaded){
                if(quarantine||!loadAttempted)throw paused("加载模型归属未知，不自动卸载");
                await io.assertStrataGpuOnly();
            }
            const identity=await io.drain.identity();
            await protocol.fenceAndConfirm(l,identity,()=>io.drain!.barrier(identity));
            await terminal();
        }else if(r.phase==="held"){
            const h=await health();
            if(h.loaded){
                if(quarantine||!loadAttempted)throw paused("加载模型归属未知，不自动卸载");
                await live(l);await io.assertBackendIdle();await io.assertStrataGpuOnly();await live(l);
                await io.unload();
            }
            await terminal();
        }
        // release-intent may mean DELETE already succeeded. Reconcile only;
        // do not unload again or touch a newer owner's backend.
        await stopHeartbeat();
        try{
            await protocol.release(l,terminal);
            clearDeadline();lease=undefined;fault=undefined;quarantine=false;loadAttempted=false;custodyExpired=false;
        }catch(e){
            // Keep an owned lease renewing when cleanup is not confirmed.
            startHeartbeat();throw e;
        }
    };
    const state=():StrataResourceStatus=>({state:busy?"busy":fault||quarantine?"faulted":lease?"resident":"idle",...(lease?{leaseId:lease.id}:{})});
    const status=async()=>{
        if(!busy&&lease&&!fault){
            const checked=lease;
            try{await live(checked);}catch(e){if(!busy&&lease&&sameLeaseIdentity(lease,checked))markFault(e);}
        }
        return state();
    };
    const recoverPendingOwn=async()=>{
        const pending=await protocol.pendingAcquire();if(!pending)return;
        const me=await io.processIdentity();
        if(!sameProcess(me,pending.metadata))throw paused("未确认旧进程获取意图，需独立恢复");
        const resolved=await protocol.recoverAcquire(async r=>sameProcess(me,r.metadata));
        if(resolved){lease=resolved;startHeartbeat();}
    };
    const release=async(expectedLeaseId?:string)=>{
        if(busy)throw busyError();
        if(expectedLeaseId!==undefined&&lease?.id!==expectedLeaseId)throw new ModelExecutionError("MODEL_TASK_CONFLICT","Strata 租约已变化，请刷新状态");
        busy=true;
        try{if(!lease)await recoverPendingOwn();await clean();if(!lease)fault=undefined;}
        catch(e){markFault(e);throw e;}
        finally{busy=false;}
    };
    // Invoked by an existing caller's reconciliation poll; no idle timer.
    const reconcileIdle=async()=>{
        if(busy||!lease)return false;
        busy=true;
        try{if((await health()).loaded)return false;if(!io.drain)await terminal();await clean();return true;}
        catch(e){markFault(e);throw e;}
        finally{busy=false;}
    };
    const executeRun=async<T>(run:StrataRun,signal:AbortSignal,execute:(signal:AbortSignal)=>Promise<T>):Promise<T>=>{
        if(run.role!=="script"&&run.role!=="entity")throw new ModelExecutionError("MODEL_UNAVAILABLE","Strata 仅允许剧本与实体分析 Agent 使用");
        if(closed)throw paused("Strata 生命周期已关闭");
        if(busy)throw busyError();
        if(lease&&Date.parse(lease.expiresAt)<=now())expire();
        if(fault||quarantine||custodyExpired)throw paused("Strata 资源状态异常，请先确认释放");
        busy=true;abort=new AbortController();
        const combined=AbortSignal.any([signal,abort.signal]);
        let success=false;
        try{
            combined.throwIfAborted();
            const initial=await health();
            const hadLease=!!lease;
            if(!lease){
                if(initial.loaded)throw busyError();
                const identity=await io.processIdentity();
                const request:AcquireIdentity={owner:"canvas-lab-strata-"+run.role+"-"+(caller==="strata-caller"?"dcr-caller-":"")+uuid(),resources:["gpu:0"],metadata:{caller,serviceId:"strata-qwen4",...identity}};
                try{lease=await protocol.acquire(request,()=>io.acquire(request,ttl),combined);}
                catch(e){
                    // Uncertain POST remains a durable intent; no automatic retry.
                    try{if(await protocol.pendingAcquire())markFault(e);}catch(x){markFault(x);}
                    throw e;
                }
                startHeartbeat();
            }
            await live(lease);combined.throwIfAborted();
            const current=await health(); // never use pre-acquire health to decide load
            if(current.loaded&&!hadLease){quarantine=true;throw paused("获取租约后发现未知已加载模型");}
            if(!current.loaded){
                await io.assertBackendIdle();await io.assertNoStrataGpuProcess();await io.assertGpuIdle();
                await live(lease);combined.throwIfAborted();
                if((await health()).loaded){quarantine=true;throw paused("加载前模型状态已变化");}
                await live(lease);combined.throwIfAborted();
                loadAttempted=true;
                await io.load(combined);
            }
            if(!(await health()).loaded)throw paused("Strata 未确认加载");
            await io.assertStrataGpuOnly();await io.assertBackendIdle();await live(lease);combined.throwIfAborted();
            const result=await execute(combined);
            if(lease&&Date.parse(lease.expiresAt)<=now())expire();
            combined.throwIfAborted();success=true;return result;
        }finally{
            try{
                if(!(options.resident&&success)&&lease&&!quarantine){
                    try{await clean();}catch(e){markFault(e);}
                }
            }finally{abort=undefined;busy=false;}
        }
    };
    const gate=<T>(run:StrataRun,signal:AbortSignal,execute:(signal:AbortSignal)=>Promise<T>)=>{
        if(busy)return Promise.reject(busyError());
        const work=executeRun(run,signal,execute);
        active=work;
        void work.finally(()=>{if(active===work)active=undefined;}).catch(()=>{});
        return work;
    };
    const close=async()=>{
        closed=true;abort?.abort(paused("Strata 生命周期正在关闭"));
        await active?.catch(()=>{});
        // Caller must surface a shutdown fault; never falsely report released.
        await release();
    };
    return Object.assign(gate,{state,status,release,reconcileIdle,close});
}

/** Explicit recovery of a dead owner of THIS caller only. A prefix, expired
 * TTL, or missing process alone never authorizes unloading. Old v1-only
 * writers have no durable recovery record and remain blocked for migration. */
export async function recoverStaleStrataLeases(io:StrataLifecycleIO,options:Pick<Options,"caller"|"model"|"protocol">):Promise<number>{
    const {caller,model,protocol}=options;
    const terminal=async()=>{
        if(verifyHealth(await io.health(),model).loaded)throw paused("旧 Strata 模型仍加载，拒绝恢复");
        await io.assertBackendIdle();await io.assertNoStrataGpuProcess();
    };
    const finishDead=async(l:LeaseIdentity)=>{
        if(await io.ownerAlive(l.metadata))throw paused("所有者仍活跃");
        if(io.drain){
            const r=await protocol.recovery(l);
            if(!r)throw paused("缺少旧租约私有恢复证据");
            if(r.phase==="held"||r.phase==="draining"){
                if(verifyHealth(await io.health(),model).loaded)throw paused("旧 Strata 模型仍加载，拒绝恢复");
                const identity=await io.drain.identity();
                await protocol.fenceAndConfirm(l,identity,async()=>{
                    if(await io.ownerAlive(l.metadata))throw paused("所有者仍活跃");
                    return io.drain!.barrier(identity);
                });
            }
        }
        await protocol.release(l,async()=>{if(await io.ownerAlive(l.metadata))throw paused("所有者仍活跃");await terminal();});
    };
    const reconciled=await protocol.reconcileAbsentReleaseIntents(m=>io.ownerAlive(m));
    const pending=await protocol.pendingAcquire();
    if(pending){
        if(await io.ownerAlive(pending.metadata))return reconciled;
        const resolved=await protocol.recoverAcquire(async r=>!await io.ownerAlive(r.metadata));
        if(resolved){
            await finishDead(resolved);
            return reconciled+1;
        }
    }
    const all=await io.listLeases();
    const gpu=all.filter(v=>v&&typeof v==="object"&&Array.isArray((v as any).resources)&&(v as any).resources.some((r:unknown)=>r==="gpu:0"||r==="gpu:exclusive"));
    if(gpu.length!==1)return reconciled;
    const raw=gpu[0] as {metadata?:{caller?:unknown};owner?:unknown};
    if(raw.metadata?.caller!==caller)return reconciled;
    const l=readLeaseIdentity(raw,caller);
    if(await io.ownerAlive(l.metadata))return reconciled;
    if(!await protocol.recovery(l))throw paused("缺少旧租约私有恢复证据");
    await finishDead(l);
    return reconciled+1;
}
