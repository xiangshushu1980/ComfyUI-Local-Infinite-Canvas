Independent focused delta review: WAR-169 C2c-R1, no tools, commands, delegation or file writes. Frozen prior candidate 647b2d5. Review ONLY the two previously found P1 fixes: independent last-confirmed lease expiration cancellation plus bounded cooperative renewal I/O, and dead-owner absent release-intent reconciliation. The real HTTP adapter already has per-request 10s deadlines. Tests: original two reproductions failed on old candidate, pass on changed candidate; 87/87 server resource tests pass (6 new), tsc existing diagnostics unchanged. Distinguish control abort from terminal GPU proof; no live GPU testing or production activation. Look for concrete regressions in the changed paths: expiry vs late renewal, lock held until I/O settles, failure/cleanup/recovery, owner/lease ID and new foreign receipt. Return PASS or TARGETED-REVISION for these two fixes only, max 450 words, evidence file/functions, minimal changes and tests if needed. Do not certify whole C2. Below full relevant changed files and diff.
diff --git a/packages/server/src/models/strata-lease-protocol.ts b/packages/server/src/models/strata-lease-protocol.ts
index c796ce3..7810060 100644
--- a/packages/server/src/models/strata-lease-protocol.ts
+++ b/packages/server/src/models/strata-lease-protocol.ts
@@ -26,8 +26,10 @@ function drainIdentity(v:unknown):DrainIdentity{
 }
 const sameDrain=(a:DrainIdentity,b:DrainIdentity)=>a.invocation===b.invocation&&a.pid===b.pid&&a.bootId===b.bootId&&a.pidStartTime===b.pidStartTime&&a.contractSha256===b.contractSha256;
 export type LeaseProtocolIO={
-    occupancy():Promise<unknown>;
-    heartbeat(lease:LeaseIdentity):Promise<unknown>;
+    // Renewal adapters must honor cancellation through their actual I/O.
+    // Never race an un-cancelled writer out of the common lock.
+    occupancy(signal?:AbortSignal):Promise<unknown>;
+    heartbeat(lease:LeaseIdentity,signal?:AbortSignal):Promise<unknown>;
     deleteLease(lease:LeaseIdentity):Promise<void>;
 };
 function privateStat(s:Stats,kind:"file"|"directory"){
@@ -142,9 +144,13 @@ export function createStrataLeaseProtocol(options:{leaseFile:string;caller:Strat
     const save=(l:LeaseIdentity,phase:Recovery["phase"])=>privateWrite(pathFor(l),{version:1,lease:l,phase});
     const readPointer=()=>{const v=privateRead(file);return v===undefined?undefined:hookReceipt(v);};
     const matches=(p:HookReceipt|undefined,l:LeaseIdentity)=>p?.id===l.id&&p.owner===l.owner;
-    const occupied=async(l:LeaseIdentity)=>lookup(await options.io.occupancy(),l.id);
-    const live=async(l:LeaseIdentity)=>{
-        const v=await occupied(l),current=own(v.current);
+    const finalizeReleased=(l:LeaseIdentity,check:()=>void)=>{
+        const p=readPointer();check();save(l,"released");
+        if(matches(p,l)){check();unlinkSync(file);syncDir(dirname(file));}
+    };
+    const occupied=async(l:LeaseIdentity,signal?:AbortSignal)=>{signal?.throwIfAborted();const v=lookup(await options.io.occupancy(signal),l.id);signal?.throwIfAborted();return v;};
+    const live=async(l:LeaseIdentity,signal?:AbortSignal)=>{
+        const v=await occupied(l,signal),current=own(v.current);
         if(!sameLeaseIdentity(current,l)||Date.parse(current.expiresAt)<=now()||v.gpuIds.length!==1||v.gpuIds[0]!==l.id)throw paused("Hive 独占租约身份或有效期不匹配");
         return current;
     };
@@ -234,10 +240,10 @@ export function createStrataLeaseProtocol(options:{leaseFile:string;caller:Strat
                 if(!old||old.phase==="released")throw paused("不能续租非自有凭据");
                 const fenced=old.phase==="draining"||old.phase==="barrier-intent"||old.phase==="drained";
                 if((fenced&&p!==undefined)||(!fenced&&!matches(p,l)&&!(old.phase==="release-intent"&&!p)))throw paused("不能续租非自有凭据");
-                const before=await live(l);check();signal?.throwIfAborted();
-                const result=own(await options.io.heartbeat(before));
+                const before=await live(l,signal);check();signal?.throwIfAborted();
+                const result=own(await options.io.heartbeat(before,signal));signal?.throwIfAborted();
                 if(!sameLeaseIdentity(result,before)||Date.parse(result.expiresAt)<=now())throw paused("续租返回身份不匹配");
-                const current=await live(before);check();signal?.throwIfAborted();
+                const current=await live(before,signal);check();signal?.throwIfAborted();
                 save(current,old.phase);if(!fenced&&p)privateWrite(file,pointer(current));return current;
             },signal);
         },
@@ -297,9 +303,32 @@ export function createStrataLeaseProtocol(options:{leaseFile:string;caller:Strat
                     const after=await occupied(l);
                     if(after.current!==undefined)throw paused(deletionError?"Hive 释放请求失败或未确认":"Hive 释放未确认");
                 }
-                check();save(l,"released");
-                const p=readPointer();
-                if(matches(p,l)){check();unlinkSync(file);syncDir(dirname(file));}
+                finalizeReleased(l,check);
+            });
+        },
+        /** Reconcile only durable release-intent after a proved dead owner and
+         * authoritative absence of the original lease. Never send DELETE or
+         * unload, and never modify another caller's receipt. */
+        async reconcileAbsentReleaseIntents(ownerAlive:(metadata:LeaseIdentity["metadata"])=>Promise<boolean>){
+            return locked(async check=>{
+                let count=0;
+                for(const name of readdirSync(journal)){
+                    if(!name.endsWith(".json")||!idPattern.test(name.slice(0,-5)))continue;
+                    const v=privateRead(join(journal,name));
+                    if(!record(v)||v.version!==1||v.phase!=="release-intent"||!record(v.lease)||!record(v.lease.metadata))continue;
+                    if(v.lease.metadata.caller!==options.caller)continue;
+                    const l=own(v.lease);
+                    if(name!==l.id+".json"||readRecovery(l)?.phase!=="release-intent")throw paused("旧释放记录身份无效");
+                    if(await ownerAlive(l.metadata))continue;
+                    if((await occupied(l)).current!==undefined)continue;
+                    if(await ownerAlive(l.metadata))continue;
+                    // Common lock serializes this with all writers. Absence
+                    // of the exact original ID, not a generic empty GPU, is
+                    // the terminal evidence for the already-proved release.
+                    if((await occupied(l)).current!==undefined)continue;
+                    finalizeReleased(l,check);count++;
+                }
+                return count;
             });
         },
         async recovery(lease:unknown){
diff --git a/packages/server/src/models/strata-lifecycle.test.ts b/packages/server/src/models/strata-lifecycle.test.ts
index c2d8d92..ed88a48 100644
--- a/packages/server/src/models/strata-lifecycle.test.ts
+++ b/packages/server/src/models/strata-lifecycle.test.ts
@@ -266,3 +266,116 @@ test("lost barrier ACK through Lifecycle never releases or recreates Hook receip
     await assert.rejects(g.release(id),/终态未确认/);
     assert.equal(f.calls.filter(c=>c==="barrier").length,1);assert.ok(!f.calls.includes("delete"));
 });
+
+test("lease deadline aborts active inference independently of stalled renewal",async t=>{
+    const f=await fixture(t);
+    // Use a short confirmed lease and actual time for this fault fixture.
+    const start=Date.now(),limit=start+450;
+    const p=createStrataLeaseProtocol({leaseFile:f.file,caller:"canvas-lab",io:f.resourceIO,now:Date.now,lockTimeoutMs:1000});
+    f.io.acquire=async r=>{const l={...makeLease(r),expiresAt:new Date(limit).toISOString()};f.leases[id]=l;return l;};
+    let entered!:()=>void,finish!:()=>void;
+    const renewalStarted=new Promise<void>(r=>entered=r),held=new Promise<void>(r=>finish=r);
+    f.resourceIO.heartbeat=async l=>{entered();await held;return l;};
+    const g=createStrataExecutionGate(f.io,{caller:"canvas-lab",model,protocol:p,resident:true,heartbeatMs:50,ttlMs:450});
+    let abortObserved=false;
+    const work=g(run,sig(),async signal=>{try{await delay(1600,undefined,{signal});}catch(e){abortObserved=signal.aborted;throw e;}return 1;});
+    const result=work.then(v=>({ok:true,v}),e=>({ok:false,e}));
+    try{
+        await renewalStarted;
+        await delay(Math.max(0,limit-Date.now())+80);
+        assert.equal(abortObserved,true,"execution must abort at last confirmed expiry, even while renewal is pending");
+    }finally{finish();await result;}
+    assert.equal(g.state().state,"faulted");
+    assert.ok(!f.calls.includes("unload")&&!f.calls.includes("delete"));
+});
+test("dead-owner recovery finalizes lost DELETE acknowledgement even when Hive no longer lists old lease",async t=>{
+    const {verifyStrataGraphicsHandoff}=await import("./strata-lease-protocol.js");
+    const f=await fixture(t),p=f.protocol(),identity={invocation:"a".repeat(32),pid:123,bootId:boot,pidStartTime:"42",contractSha256:"b".repeat(64)};
+    const l=makeLease();f.leases[id]=l;await p.publish(l);
+    await p.fenceAndConfirm(l,identity,async()=>({status:"not loaded",identity}));
+    const occupancy=f.resourceIO.occupancy;let uncertain=false;
+    f.resourceIO.deleteLease=async l=>{f.calls.push("delete");delete f.leases[l.id];uncertain=true;throw Error("lost DELETE ACK");};
+    f.resourceIO.occupancy=async()=>{if(uncertain)throw Error("occupancy unavailable");return occupancy();};
+    await assert.rejects(p.release(l,async()=>{}),/occupancy unavailable/);
+    assert.equal((await p.recovery(l))?.phase,"release-intent");
+    uncertain=false;
+    const recovered=await recoverStaleStrataLeases(f.io,{caller:"canvas-lab",model,protocol:f.protocol()});
+    assert.equal(recovered,1);assert.equal((await p.recovery(l))?.phase,"released");
+    assert.equal(await verifyStrataGraphicsHandoff({leaseFile:f.file,identity}),true);
+    assert.equal(f.calls.filter(x=>x==="delete").length,1);assert.ok(!f.calls.includes("unload"));
+});
+
+test("confirmed renewal extends the watchdog; later stalled renewal still aborts",async t=>{
+    const f=await fixture(t),start=Date.now(),first=start+450,next=start+1000;
+    const p=createStrataLeaseProtocol({leaseFile:f.file,caller:"canvas-lab",io:f.resourceIO,lockTimeoutMs:1000});
+    f.io.acquire=async r=>{const l={...makeLease(r),expiresAt:new Date(first).toISOString()};f.leases[id]=l;return l;};
+    let renewCount=0,entered!:()=>void;
+    const blocked=new Promise<void>(r=>entered=r);
+    f.resourceIO.heartbeat=async(l,signal)=>{
+        if(++renewCount===1){const n={...l,expiresAt:new Date(next).toISOString()};f.leases[id]=n;return n;}
+        entered();
+        await delay(5000,undefined,{signal});
+        throw Error("renew must be cancelled");
+    };
+    const g=createStrataExecutionGate(f.io,{caller:"canvas-lab",model,protocol:p,resident:true,heartbeatMs:60,ttlMs:450});
+    let stopped=false;
+    const work=g(run,sig(),async s=>{try{await delay(4000,undefined,{signal:s});}finally{stopped=s.aborted;}return 1;});
+    const failure=assert.rejects(work,/aborted/i);
+    await blocked;
+    await delay(Math.max(0,first-Date.now())+50);
+    assert.equal(stopped,false,"confirmed renewal should move deadline");
+    await failure;
+    assert.equal(stopped,true);
+    assert.equal(g.state().state,"faulted");
+    assert.ok(!f.calls.includes("unload")&&!f.calls.includes("delete"));
+});
+test("late renewal result cannot revive an expired active run or publish a renewed pointer",async t=>{
+    const f=await fixture(t),limit=Date.now()+450;
+    const p=createStrataLeaseProtocol({leaseFile:f.file,caller:"canvas-lab",io:f.resourceIO,lockTimeoutMs:1000});
+    f.io.acquire=async r=>{const l={...makeLease(r),expiresAt:new Date(limit).toISOString()};f.leases[id]=l;return l;};
+    let entered!:()=>void,finish!:()=>void;let cancelled=false;
+    const started=new Promise<void>(r=>entered=r),held=new Promise<void>(r=>finish=r);
+    f.resourceIO.heartbeat=async(l,signal)=>{signal?.addEventListener("abort",()=>cancelled=true,{once:true});entered();await held;return {...l,expiresAt:new Date(Date.now()+2000).toISOString()};};
+    const g=createStrataExecutionGate(f.io,{caller:"canvas-lab",model,protocol:p,resident:true,heartbeatMs:50,ttlMs:450});
+    const work=g(run,sig(),async s=>{await delay(3000,undefined,{signal:s});return 1;});
+    const failed=assert.rejects(work,/aborted/i);
+    try{await started;await delay(Math.max(0,limit-Date.now())+80);assert.equal(cancelled,true);}
+    finally{finish();await failed;}
+    assert.equal(g.state().state,"faulted");assert.equal((await f.pointer()).expiresAt,new Date(limit).toISOString());
+    await assert.rejects(g(run,sig(),async()=>2),/资源状态异常/);
+    assert.ok(!f.calls.includes("unload")&&!f.calls.includes("delete"));
+});
+async function absentReleaseFixture(t:TestContext){
+    const f=await fixture(t),p=f.protocol(),l=makeLease();
+    f.leases[id]=l;await p.publish(l);
+    let unknown=false;const occupancy=f.resourceIO.occupancy;
+    f.resourceIO.deleteLease=async l=>{f.calls.push("delete");delete f.leases[l.id];unknown=true;throw Error("lost ACK");};
+    f.resourceIO.occupancy=async()=>{if(unknown)throw Error("occupancy unknown");return occupancy();};
+    await assert.rejects(p.release(l,async()=>{}),/occupancy unknown/);
+    unknown=false;
+    return {f,p,l};
+}
+test("absent release recovery preserves newer external owner and receipt",async t=>{
+    const {f,p,l}=await absentReleaseFixture(t);
+    const foreign=makeLease(request("strata-caller"),other);
+    f.leases[other]=foreign;await f.protocol("strata-caller").publish(foreign);f.setLoaded(true);
+    const before=await f.pointer();
+    assert.equal(await recoverStaleStrataLeases(f.io,{caller:"canvas-lab",model,protocol:p}),1);
+    assert.equal((await p.recovery(l))?.phase,"released");
+    assert.deepEqual(await f.pointer(),before);assert.ok(f.leases[other]&&f.loaded());
+    assert.equal(f.calls.filter(x=>x==="delete").length,1);assert.ok(!f.calls.includes("unload"));
+});
+test("absent release reconciliation refuses alive owner, foreign caller and unknown occupancy",async t=>{
+    const {f,p,l}=await absentReleaseFixture(t);
+    f.io.ownerAlive=async()=>true;
+    assert.equal(await recoverStaleStrataLeases(f.io,{caller:"canvas-lab",model,protocol:p}),0);
+    f.io.ownerAlive=async()=>false;
+    assert.equal(await recoverStaleStrataLeases(f.io,{caller:"strata-caller",model,protocol:f.protocol("strata-caller")}),0);
+    const occupancy=f.resourceIO.occupancy;
+    f.resourceIO.occupancy=async()=>{throw Error("unknown");};
+    await assert.rejects(recoverStaleStrataLeases(f.io,{caller:"canvas-lab",model,protocol:p}),/unknown/);
+    assert.equal((await p.recovery(l))?.phase,"release-intent");
+    f.resourceIO.occupancy=occupancy;
+    assert.equal(await recoverStaleStrataLeases(f.io,{caller:"canvas-lab",model,protocol:p}),1);
+    assert.equal(f.calls.filter(x=>x==="delete").length,1);
+});
diff --git a/packages/server/src/models/strata-lifecycle.ts b/packages/server/src/models/strata-lifecycle.ts
index ff7e440..e19950d 100644
--- a/packages/server/src/models/strata-lifecycle.ts
+++ b/packages/server/src/models/strata-lifecycle.ts
@@ -66,6 +66,7 @@ export function createStrataExecutionGate(io:StrataLifecycleIO,options:Options){
     if(!Number.isFinite(ttl)||!Number.isFinite(interval)||interval<=0||ttl<=interval)throw paused("租约续期间隔无效");
     let lease:LeaseIdentity|undefined, busy=false, closed=false, fault:unknown, quarantine=false, loadAttempted=false;
     let abort:AbortController|undefined, timer:ReturnType<typeof setInterval>|undefined, renewing:Promise<void>|undefined, active:Promise<unknown>|undefined;
+    let deadlineTimer:ReturnType<typeof setTimeout>|undefined, renewalAbort:AbortController|undefined, custodyExpired=false;
     const health=async()=>verifyHealth(await io.health(),model);
     const markFault=(e:unknown)=>{fault=e??paused("资源状态未知");abort?.abort(fault);};
     const live=async(l:LeaseIdentity)=>{
@@ -73,16 +74,41 @@ export function createStrataExecutionGate(io:StrataLifecycleIO,options:Options){
         if(!sameLeaseIdentity(l,result)||Date.parse(result.expiresAt)<=now())throw paused("自有租约失效");
         return result;
     };
+    const clearDeadline=()=>{if(deadlineTimer)clearTimeout(deadlineTimer);deadlineTimer=undefined;};
+    const expire=()=>{
+        if(custodyExpired||!lease)return;
+        custodyExpired=true;clearDeadline();
+        const e=paused("Strata 最后确认的租约有效期已到");
+        renewalAbort?.abort(e);markFault(e);
+    };
+    const armDeadline=()=>{
+        clearDeadline();
+        if(!lease||custodyExpired)return;
+        const remaining=Date.parse(lease.expiresAt)-now();
+        if(remaining<=0){expire();return;}
+        deadlineTimer=setTimeout(armDeadline,Math.min(remaining,2_147_483_647));
+        deadlineTimer.unref?.();
+    };
     const startHeartbeat=()=>{
-        if(timer||!lease)return;
+        if(!lease||custodyExpired)return;
+        armDeadline();
+        if(timer||custodyExpired)return;
         timer=setInterval(()=>{
-            if(renewing||!lease)return;
-            const current=lease;
+            if(renewing||!lease||custodyExpired)return;
+            const current=lease,confirmedExpiry=Date.parse(current.expiresAt);
+            if(now()>=confirmedExpiry){expire();return;}
+            const controller=new AbortController();renewalAbort=controller;
+            // Real IO receives cancellation, including both occupancy reads
+            // and heartbeat, and retains flock until actual I/O settles.
+            const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(35_000)]);
             renewing=(async()=>{
-                const next=await protocol.renew(current);
+                const next=await protocol.renew(current,signal);
+                // A delayed acknowledgement cannot restore execution authority
+                // after the last confirmed expiration, even if Hive renewed.
+                if(custodyExpired||now()>=confirmedExpiry){expire();return;}
                 if(!sameLeaseIdentity(current,next)||Date.parse(next.expiresAt)<=now())throw paused("续租身份无效");
-                if(lease&&sameLeaseIdentity(lease,current))lease=next;
-            })().catch(markFault).finally(()=>{renewing=undefined;});
+                if(lease&&sameLeaseIdentity(lease,current)){lease=next;armDeadline();}
+            })().catch(e=>{if(!custodyExpired)markFault(e);}).finally(()=>{renewing=undefined;renewalAbort=undefined;});
         },interval);
         timer.unref?.();
     };
@@ -120,7 +146,7 @@ export function createStrataExecutionGate(io:StrataLifecycleIO,options:Options){
         await stopHeartbeat();
         try{
             await protocol.release(l,terminal);
-            lease=undefined;fault=undefined;quarantine=false;loadAttempted=false;
+            clearDeadline();lease=undefined;fault=undefined;quarantine=false;loadAttempted=false;custodyExpired=false;
         }catch(e){
             // Keep an owned lease renewing when cleanup is not confirmed.
             startHeartbeat();throw e;
@@ -161,7 +187,8 @@ export function createStrataExecutionGate(io:StrataLifecycleIO,options:Options){
         if(run.role!=="script"&&run.role!=="entity")throw new ModelExecutionError("MODEL_UNAVAILABLE","Strata 仅允许剧本与实体分析 Agent 使用");
         if(closed)throw paused("Strata 生命周期已关闭");
         if(busy)throw busyError();
-        if(fault||quarantine)throw paused("Strata 资源状态异常，请先确认释放");
+        if(lease&&Date.parse(lease.expiresAt)<=now())expire();
+        if(fault||quarantine||custodyExpired)throw paused("Strata 资源状态异常，请先确认释放");
         busy=true;abort=new AbortController();
         const combined=AbortSignal.any([signal,abort.signal]);
         let success=false;
@@ -195,6 +222,7 @@ export function createStrataExecutionGate(io:StrataLifecycleIO,options:Options){
             if(!(await health()).loaded)throw paused("Strata 未确认加载");
             await io.assertStrataGpuOnly();await io.assertBackendIdle();await live(lease);combined.throwIfAborted();
             const result=await execute(combined);
+            if(lease&&Date.parse(lease.expiresAt)<=now())expire();
             combined.throwIfAborted();success=true;return result;
         }finally{
             try{
@@ -245,23 +273,24 @@ export async function recoverStaleStrataLeases(io:StrataLifecycleIO,options:Pick
         }
         await protocol.release(l,async()=>{if(await io.ownerAlive(l.metadata))throw paused("所有者仍活跃");await terminal();});
     };
+    const reconciled=await protocol.reconcileAbsentReleaseIntents(m=>io.ownerAlive(m));
     const pending=await protocol.pendingAcquire();
     if(pending){
-        if(await io.ownerAlive(pending.metadata))return 0;
+        if(await io.ownerAlive(pending.metadata))return reconciled;
         const resolved=await protocol.recoverAcquire(async r=>!await io.ownerAlive(r.metadata));
         if(resolved){
             await finishDead(resolved);
-            return 1;
+            return reconciled+1;
         }
     }
     const all=await io.listLeases();
     const gpu=all.filter(v=>v&&typeof v==="object"&&Array.isArray((v as any).resources)&&(v as any).resources.some((r:unknown)=>r==="gpu:0"||r==="gpu:exclusive"));
-    if(gpu.length!==1)return 0;
+    if(gpu.length!==1)return reconciled;
     const raw=gpu[0] as {metadata?:{caller?:unknown};owner?:unknown};
-    if(raw.metadata?.caller!==caller)return 0;
+    if(raw.metadata?.caller!==caller)return reconciled;
     const l=readLeaseIdentity(raw,caller);
-    if(await io.ownerAlive(l.metadata))return 0;
+    if(await io.ownerAlive(l.metadata))return reconciled;
     if(!await protocol.recovery(l))throw paused("缺少旧租约私有恢复证据");
     await finishDead(l);
-    return 1;
+    return reconciled+1;
 }
diff --git a/packages/server/src/models/strata-real-io.ts b/packages/server/src/models/strata-real-io.ts
index 164bbe2..9858771 100644
--- a/packages/server/src/models/strata-real-io.ts
+++ b/packages/server/src/models/strata-real-io.ts
@@ -29,14 +29,14 @@ export function createActivatedStrataResources(options:{
         }
         return value;
     };
-    const occupancy=async()=>{
-        const x=await json(hive,"/api/resources/occupancy");
+    const occupancy=async(signal?:AbortSignal)=>{
+        const x=await json(hive,"/api/resources/occupancy","GET",undefined,10_000,signal);
         if(!x?.leases||typeof x.leases!=="object"||Array.isArray(x.leases))throw paused("Hive 占用不可确认");
         return x;
     };
     const protocolIO:LeaseProtocolIO={
         occupancy,
-        heartbeat:l=>json(hive,"/api/leases/"+encodeURIComponent(l.id)+"/heartbeat","POST",{ttlMs:ttl}),
+        heartbeat:(l,signal)=>json(hive,"/api/leases/"+encodeURIComponent(l.id)+"/heartbeat","POST",{ttlMs:ttl},10_000,signal),
         async deleteLease(l){await json(hive,"/api/leases/"+encodeURIComponent(l.id),"DELETE");}
     };
     const protocol=createStrataLeaseProtocol({leaseFile:options.leaseFile,caller,io:protocolIO,requireHandoffIdentity:contract.identity});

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
function privateWrite(p:string,value:unknown){
    const temp=p+"."+randomUUID()+".tmp";
    const fd=openSync(temp,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
    try{writeFileSync(fd,JSON.stringify(value));fsyncSync(fd);}
    catch(e){try{unlinkSync(temp);}catch{}throw e;}
    finally{closeSync(fd);}
    try{renameSync(temp,p);syncDir(dirname(p));}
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
    const save=(l:LeaseIdentity,phase:Recovery["phase"])=>privateWrite(pathFor(l),{version:1,lease:l,phase});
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
                const before=await live(l,signal);check();signal?.throwIfAborted();
                const result=own(await options.io.heartbeat(before,signal));signal?.throwIfAborted();
                if(!sameLeaseIdentity(result,before)||Date.parse(result.expiresAt)<=now())throw paused("续租返回身份不匹配");
                const current=await live(before,signal);check();signal?.throwIfAborted();
                save(current,old.phase);if(!fenced&&p)privateWrite(file,pointer(current));return current;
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
