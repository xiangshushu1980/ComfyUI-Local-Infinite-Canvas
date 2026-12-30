Independent incremental code review WAR-169 C2c-R4, frozen edb62a109b1d6c3f14302e2eeeebd85ef72d4380, R2 reviewed base 39308f7e, main 0d7064a. Read only supplied source, delta, original review and evidence. No tools, commands, writes or delegation. Local single GPU Hive exclusive resource, no new controller, no real deployment or GPU authorization. Review actual implementation and regressions, distinguish candidate defects from explicitly required coordinated deployment constraints. Assess whether prior R2 findings in assigned scope are fixed and identify any newly introduced concrete P0/P1/P2. Cite function and sequence, smallest actionable fix/regression. Particularly consider final side-effect identity checks, unknown ACKs, recovery and normal operation. Do not equate tests with real deployment. Return ACCEPT / TARGETED-REVISION / BLOCK / UNKNOWN with prioritized findings, max 700 words. Prior R3c resource suite 185/185 and fixed SHA package reproducible; R4 regression running independently. Do not assume its result.
Scope B
Prior review:
**TARGETED-REVISION — WAR-169 C2c-R2, scope B**

Two P1 findings warrant correction before coordinated deployment.

### P1 — Unsent prompt can permanently block graphics execution

**`comfyui-gateway/src/hive-execution-gate.js` — `submit()`, `recoverInFlight()`**

1. GPU admission and lease verification succeed.
2. `submit()` persists the prompt intent.
3. The final `verify()` fails transiently before `send()` is called.
4. The catch block records `unknown` and enters reconciliation.
5. Recovery renews the valid lease while waiting for an exact queue/history receipt that cannot exist.

A transient Hive or instance lookup failure can therefore indefinitely block both graphics and PI through exclusive lease retention.

**Smallest fix:** Distinguish a known pre-dispatch verification failure from an ambiguous send. Durably remove or explicitly settle the unsent attempt before entering normal cleanup. Preserve conservative recovery for crashes after durable intent and ambiguous dispatches.

**Regression:** Fail only the final verification after intent persistence, restore the provider, assert zero sends, successful reconciliation/release and subsequent admission.

### P1 — Tela cleanup can stop an invocation it never launched

**`packages/server/src/models/tela-lifecycle.ts` — `createTelaDriver()`, `realTelaLifecycle().start()` and `.stop()`**

1. The driver passes `ensureNoTela()` and graphics admission.
2. Another Tela invocation appears before launch.
3. The driver sets `started=true` before `start()` performs its exclusive log creation, lease callback and `systemd-run`.
4. Log creation fails or systemd rejects the duplicate unit.
5. `finally` invokes `stop()`, which checks the lease and unit state but never establishes that this run owns the invocation.

The existing lease proves resource authority, not ownership of that particular service. The same weakness permits rendering against or stopping a replacement invocation after startup.

**Smallest fix:** Bind the launched unit to a per-run identity observable through systemd, including ambiguous launch responses. Require that identity before render and stop. Distinguish failures known to precede launch dispatch. Retain uncertainty when ownership cannot be established.

**Regression:** Inject a foreign invocation before failed launch and replace an owned invocation before render/cleanup. Assert no foreign render or stop. Preserve cleanup after a lost successful launch response.

### P2 — Inconsistent occupancy validation

**`tela-lifecycle.ts` — `verifyExclusiveGraphicsLease()`, `readHiveGpuOccupancy()`**

Unlike `hive-service-provider.js`, Tela accepts other lease entries without validating map-key/ID correspondence or string-only resource arrays. For example, an entry with `resources:[null]` can be classified as unrelated, allowing admission despite malformed occupancy.

Reuse the strict occupancy validation predicate and return unavailable or deny on malformed entries. Add malformed-resource and mismatched-key fixtures.

### Deployment boundary

The supplied code correctly separates new-compute admission from receipt reconciliation and cleanup. Running Strata requires explicit transition evidence by default. Receipt verification and scoped cancellation also default to denial. I found no automatic Strata activation in the supplied factories.

Coordinated legacy PI cutover, trusted invocation-bound activation and handoff evidence, and real GPU/listener/receipt validation remain deployment prerequisites. The reported controlled tests do not establish those conditions.

**No P0 identified. No production acceptance.** Static review limited to the supplied scope at `39308f7e`; no commands or tests executed.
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
diff --git a/comfyui-gateway/src/hive-execution-gate.js b/comfyui-gateway/src/hive-execution-gate.js
index d12c0d0..2ec61fa 100644
--- a/comfyui-gateway/src/hive-execution-gate.js
+++ b/comfyui-gateway/src/hive-execution-gate.js
@@ -153,9 +153,26 @@ export function createHiveExecutionGate({provider=null,journal,baseUrl,now=Date.
         await verify(r,base);
       }
       r.record.attempts.push(attempt);persist(r);
+      let payload;
       try{
         await verify(r,base);
-        const result=await send(attempt.receipt?{prompt_id:attempt.expectedPromptId,extra_data:{canvas_lab_gateway_receipt:structuredClone(attempt.receipt)}}:undefined);
+        payload=attempt.receipt?{prompt_id:attempt.expectedPromptId,extra_data:{canvas_lab_gateway_receipt:structuredClone(attempt.receipt)}}:undefined;
+      }catch(e){
+        // The send callback has definitely not been invoked. Remove only
+        // this last attempt and durably persist before normal verified
+        // cleanup. Preserve every earlier terminal receipt.
+        r.record.attempts.pop();
+        try{persist(r);}
+        catch(writeError){
+          // If settling the intent failed, retain conservative custody.
+          // A crash before this write still leaves the original intent.
+          r.record.attempts.push(attempt);r.record.state="reconcile";r.record.reason="hive_unsent_settlement_unconfirmed";
+          throw writeError;
+        }
+        throw e;
+      }
+      try{
+        const result=await send(payload);
         if(typeof result?.promptId!=="string"||!result.promptId||prompts.has(result.promptId)||(attempt.expectedPromptId&&result.promptId!==attempt.expectedPromptId))throw error("hive_missing_or_duplicate_prompt");
         attempt.promptId=result.promptId;attempt.state="submitted";prompts.set(result.promptId,{r,attempt});persist(r);
         return result;
diff --git a/packages/server/src/models/tela-lifecycle.test.ts b/packages/server/src/models/tela-lifecycle.test.ts
index ded30bb..9a8d798 100644
--- a/packages/server/src/models/tela-lifecycle.test.ts
+++ b/packages/server/src/models/tela-lifecycle.test.ts
@@ -14,7 +14,7 @@ function fixture(){
         async admitCompute(allowed){calls.push("admit:"+String(allowed));},
         async stopComfy(){calls.push("stopComfy");},
         async gpuIdle(){calls.push("gpuIdle");},
-        async start(){calls.push("start");},
+        async start(_args,_log,_before,onDispatch){onDispatch?.();calls.push("start");},
         async ready(){calls.push("ready");},
         async render(){calls.push("render");return {out:input.out,frames:243,width:1024,height:576};},
         async stop(){calls.push("stop");},
@@ -48,7 +48,7 @@ test("cancel requires stop and GPU confirmation; stop failure does not release",
 });
 test("unconfirmed startup is stopped before lease release",async()=>{
     const {calls,io}=fixture();
-    io.start=async()=>{throw Error("start receipt lost");};
+    io.start=async(_args,_log,_before,onDispatch)=>{onDispatch?.();throw Error("start receipt lost");};
     await assert.rejects(createTelaDriver(io)(telaDefaultProfile,input,new AbortController().signal,()=>{}),/start receipt lost/);
     assert.deepEqual(calls.slice(-4),["stop","gpuIdle","check","release"]);
 });
@@ -75,3 +75,115 @@ test("lost lease at cleanup does not stop a potentially foreign service or relea
  await assert.rejects(createTelaDriver(io)(telaDefaultProfile,input,new AbortController().signal,()=>{}),/lease lost/);
  assert(!calls.includes("stop"));assert(!calls.includes("release"));
 });
+
+import { mkdtemp, rm, writeFile } from "node:fs/promises";
+import { tmpdir } from "node:os";
+import { join } from "node:path";
+import { realTelaLifecycle, readHiveGpuOccupancy } from "./tela-lifecycle.js";
+
+function serviceFixture(){
+    const calls:string[]=[];
+    const idle={ActiveState:"inactive",MainPID:"0",ControlGroup:"",InvocationID:"",Description:""};
+    const foreign={ActiveState:"active",MainPID:"20",ControlGroup:"/foreign",InvocationID:"b".repeat(32),Description:"foreign"};
+    let current={...idle};
+    let mode="ok";
+    const io=realTelaLifecycle(undefined,{
+        state:async name=>({...((name==="comfyui.service")?idle:current)}),
+        sockets:async port=>port==="8188"||current.MainPID==="0"?"":"listener",
+        listenerOwned:async()=>current.MainPID!=="0",
+        writeLog:async()=>{if(mode==="log-fail"){current={...foreign};throw Error("log failure");}},
+        command:async(file,args)=>{
+            if(file.endsWith("systemd-run")){
+                calls.push("launch");
+                if(mode==="duplicate"){current={...foreign};throw Error("duplicate");}
+                if(mode==="unknown")throw Error("unknown launch ACK");
+                const description=args.find(a=>a.startsWith("--description="))?.slice(14)??"";
+                current={ActiveState:"active",MainPID:"10",ControlGroup:"/own",InvocationID:"a".repeat(32),Description:description};
+                if(mode==="lost")throw Error("launch ACK lost");
+            } else if(args.includes("stop")){
+                calls.push("stop");current={...idle};
+            } else throw Error("unexpected command");
+            return "";
+        },
+        protocol:{
+            health:async()=>({ready:true,gpu:"4090"} as Awaited<ReturnType<import("./tela-protocol.js").TelaProtocol["health"]>>),
+            render:async()=>{calls.push("render");return {out:input.out,frames:243,width:1024,height:576,wall_ms:undefined,dit_ms:undefined};},
+        },
+    });
+    return {io,calls,mode:(v:string)=>{mode=v;},replace:()=>{current={...current,InvocationID:"c".repeat(32)};}};
+}
+test("real Tela pre-dispatch log failure never stops a foreign unit",async()=>{
+    const f=serviceFixture();f.mode("log-fail");
+    const d=fixture();Object.assign(d.io,{start:f.io.start,stop:f.io.stop});
+    await assert.rejects(createTelaDriver(d.io)(telaDefaultProfile,input,new AbortController().signal,()=>{}));
+    assert.deepEqual(f.calls,[]);
+    assert.equal(d.calls.at(-1),"release");
+});
+test("real Tela duplicate launch cannot stop foreign invocation",async()=>{
+    const f=serviceFixture();f.mode("duplicate");
+    await assert.rejects(f.io.start([],"unused"),/duplicate/);
+    await assert.rejects(f.io.stop());
+    assert.deepEqual(f.calls,["launch"]);
+});
+test("real Tela replacement cannot render or stop even with same run marker",async()=>{
+    const f=serviceFixture();
+    await f.io.start([],"unused");
+    const dir=await mkdtemp(join(tmpdir(),"tela-owned-"));
+    try{
+        const out=join(dir,"output.mp4");await writeFile(join(dir,"tela-server.log"),"");
+        f.replace();
+        await assert.rejects(f.io.render(telaDefaultProfile,{...input,out},new AbortController().signal,()=>{}));
+        await assert.rejects(f.io.stop());
+        assert.deepEqual(f.calls,["launch"]);
+    }finally{await rm(dir,{recursive:true,force:true});}
+});
+test("real Tela lost successful launch ACK reconciles only matching invocation",async()=>{
+    const f=serviceFixture();f.mode("lost");
+    await assert.rejects(f.io.start([],"unused"),/launch ACK lost/);
+    await f.io.stop();
+    assert.deepEqual(f.calls,["launch","stop"]);
+});
+test("Tela malformed occupancy never appears free or grants exclusive lease",async(t)=>{
+    const id="a".repeat(36), owner="owner";
+    const l={id,owner,resources:["gpu:0"],expiresAt:"2099-01-01"};
+    let leases:Record<string,unknown>={};
+    t.mock.method(globalThis,"fetch",async()=>new Response(JSON.stringify({leases})));
+    for(const bad of [{id:"foreign",resources:[null]},{id:"foreign"},{id:"wrong",resources:["cpu"]}]){
+        leases={foreign:bad};
+        assert.equal(await readHiveGpuOccupancy(),"unavailable");
+        leases={ [id]:l,foreign:bad };
+        await assert.rejects(realTelaLifecycle().check(l));
+    }
+});
+
+test("real Tela rechecks invocation after final lease callback before stop",async()=>{
+    const f=serviceFixture();await f.io.start([],"unused");
+    await assert.rejects(f.io.stop(async()=>f.replace()));
+    assert.deepEqual(f.calls,["launch"]);
+});
+test("real Tela rechecks invocation after final lease callback before render",async()=>{
+    const f=serviceFixture();await f.io.start([],"unused");
+    const dir=await mkdtemp(join(tmpdir(),"tela-owned-"));
+    try{
+        await writeFile(join(dir,"tela-server.log"),"");
+        await assert.rejects(f.io.render(telaDefaultProfile,{...input,out:join(dir,"output.mp4")},new AbortController().signal,()=>{},async()=>f.replace()));
+        assert.deepEqual(f.calls,["launch"]);
+    }finally{await rm(dir,{recursive:true,force:true});}
+});
+test("unknown launch without matching invocation retains lease, no stop or replay",async()=>{
+    const f=serviceFixture();f.mode("unknown");
+    const d=fixture();Object.assign(d.io,{start:f.io.start,stop:f.io.stop});
+    await assert.rejects(createTelaDriver(d.io)(telaDefaultProfile,input,new AbortController().signal,()=>{}));
+    assert.deepEqual(f.calls,["launch"]);assert(!d.calls.includes("release"));
+    await assert.rejects(f.io.start([],"unused"));assert.deepEqual(f.calls,["launch"]);
+});
+test("real Tela own invocation can render, stop and launch a new unique run",async()=>{
+    const f=serviceFixture();await f.io.start([],"unused");
+    const dir=await mkdtemp(join(tmpdir(),"tela-owned-"));
+    try{
+        await writeFile(join(dir,"tela-server.log"),"");
+        const result=await f.io.render(telaDefaultProfile,{...input,out:join(dir,"output.mp4")},new AbortController().signal,()=>{});
+        assert.equal(result.frames,243);await f.io.stop();await f.io.start([],"unused");await f.io.stop();
+        assert.deepEqual(f.calls,["launch","render","stop","launch","stop"]);
+    }finally{await rm(dir,{recursive:true,force:true});}
+});
diff --git a/packages/server/src/models/tela-lifecycle.ts b/packages/server/src/models/tela-lifecycle.ts
index 7bd0f18..e7b1a64 100644
--- a/packages/server/src/models/tela-lifecycle.ts
+++ b/packages/server/src/models/tela-lifecycle.ts
@@ -28,11 +28,11 @@ const hive = (route:string,method="GET",body?:object) => json("http://127.0.0.1:
 type Lease = {id:string;owner:string;resources:string[];expiresAt:string};
 function verifyLease(v:unknown,owner:string):Lease {
     const l=v as Lease;
-    if(!l || !/^[a-f0-9-]{36}$/.test(l.id) || l.owner!==owner || !l.resources?.includes("gpu:0") || !(Date.parse(l.expiresAt)>Date.now()))throw paused("Hive GPU 租约无法确认");
+    if(!l || !/^[a-f0-9-]{36}$/.test(l.id) || l.owner!==owner || !Array.isArray(l.resources) || !l.resources.every(r=>typeof r==="string") || !l.resources.includes("gpu:0") || !(Date.parse(l.expiresAt)>Date.now()))throw paused("Hive GPU 租约无法确认");
     return l;
 }
 async function state(name:string){
-    return Object.fromEntries((await systemctl("show",name,"-p","ActiveState","-p","MainPID","-p","ControlGroup")).split("\n").map(s=>s.split("="))) as Record<string,string>;
+    return Object.fromEntries((await systemctl("show",name,"-p","ActiveState","-p","MainPID","-p","ControlGroup","-p","InvocationID","-p","Description")).split("\n").map(s=>[s.slice(0,s.indexOf("=")),s.slice(s.indexOf("=")+1)])) as Record<string,string>;
 }
 type StrataVerifier=(service:ServiceIdentity,health:unknown)=>Promise<boolean>;
 const stopped = (s:Record<string,string>) => ["inactive","failed"].includes(s.ActiveState) && s.MainPID==="0";
@@ -76,7 +76,7 @@ export type TelaLifecycle = {
     admitCompute(allowed?:GraphicsTarget):Promise<void>;
     stopComfy(beforeStop?:()=>Promise<void>):Promise<void>;
     gpuIdle():Promise<void>;
-    start(args:string[],log:string,beforeStart?:()=>Promise<void>):Promise<void>;
+    start(args:string[],log:string,beforeStart?:()=>Promise<void>,onDispatch?:()=>void):Promise<void>;
     ready(signal:AbortSignal):Promise<void>;
     render: (...args:[...Parameters<TelaDriver>,beforeRender?:()=>Promise<void>])=>ReturnType<TelaDriver>;
     stop(beforeStop?:()=>Promise<void>):Promise<void>;
@@ -111,9 +111,8 @@ export function createTelaDriver(io:TelaLifecycle):TelaDriver{
             await io.admitCompute();
             await io.check(lease);
             combined.throwIfAborted();
-            // Record intent before systemd launch; a lost response still requires stop.
-            started=true;
-            await io.start(telaServeArgs(profile),join(dirname(input.out),"tela-server.log"),()=>io.check(lease!));
+            // Only a dispatched launch needs reconciliation, including a lost ACK.
+            await io.start(telaServeArgs(profile),join(dirname(input.out),"tela-server.log"),()=>io.check(lease!),()=>{started=true;});
             await io.ready(combined);
             await io.admitCompute("tela");
             await io.check(lease);
@@ -137,37 +136,68 @@ export function createTelaDriver(io:TelaLifecycle):TelaDriver{
         }
     };
 }
-export function realTelaLifecycle(verifyStrataTransitionIdle?:StrataVerifier):TelaLifecycle{
+type TelaLifecycleIO = {
+    command?:typeof command;
+    state?:typeof state;
+    sockets?:typeof sockets;
+    listenerOwned?:typeof listenerOwned;
+    writeLog?:(log:string)=>Promise<void>;
+    protocol?:Pick<TelaProtocol,"health"|"render">;
+};
+export function realTelaLifecycle(verifyStrataTransitionIdle?:StrataVerifier,io:TelaLifecycleIO={}):TelaLifecycle{
     const graphicsAdmission=createGpuAdmissionProbe({verifyStrataTransitionIdle});
-    const protocol=new TelaProtocol(endpoint);
+    const protocol=io.protocol??new TelaProtocol(endpoint);
+    const run=io.command??command, readState=io.state??state, readSockets=io.sockets??sockets;
+    const checkListener=io.listenerOwned??listenerOwned;
+    const writeLog=io.writeLog??(log=>writeFile(log,"",{flag:"wx",mode:0o600}));
+    let marker:string|undefined, invocation:string|undefined;
+    function own(s:Record<string,string>){
+        if(!marker || s.Description!==marker || !/^[a-f0-9]{32}$/i.test(s.InvocationID??"") || /^0+$/.test(s.InvocationID) ||
+            (invocation!==undefined && s.InvocationID!==invocation))throw paused("Tela 运行实例归属无法确认");
+        invocation=s.InvocationID;
+    }
+    async function assertListener(){
+        const s=await readState(unit);own(s);
+        if(s.ActiveState!=="active" || !await checkListener())throw paused("Tela 监听实例无法确认");
+        const again=await readState(unit);own(again);
+        if(again.ActiveState!=="active")throw paused("Tela 监听实例已变化");
+    }
     return {
         async acquire(owner){
             return verifyLease(await hive("/api/leases","POST",{owner,resources:["gpu:0"],kind:"job",ttlMs,metadata:{pid:process.pid,serviceId:"tela",caller:"canvas-lab"}}),owner);
         },
         async check(l){await verifyExclusiveGraphicsLease(l);},
         async renew(l){verifyLease(await hive("/api/leases/"+l.id+"/heartbeat","POST",{ttlMs}),l.owner);},
-        async release(l){await hive("/api/leases/"+l.id,"DELETE");if((await hive("/api/resources/occupancy")).leases?.[l.id])throw paused("Hive 租约释放未确认");},
+        async release(l){await hive("/api/leases/"+l.id,"DELETE");if(occupancyLeases(await hive("/api/resources/occupancy"))[l.id])throw paused("Hive 租约释放未确认");},
         ensureNoTela:noTela,stopComfy,gpuIdle:noGpuProcess,
         async admitCompute(allowed){await graphicsAdmission.assertGraphics("tela",allowed);},
-        async start(args,log,beforeStart){
-            await writeFile(log,"",{flag:"wx",mode:0o600});
+        async start(args,log,beforeStart,onDispatch){
+            if(marker)throw paused("上次 Tela 启动尚未完成归属对账");
+            await writeLog(log);
             await beforeStart?.();
-            await command("/usr/bin/systemd-run",["--user","--unit="+unit,"--collect","--property=RuntimeMaxSec=900s","--property=TimeoutStopSec=20s","--property=KillMode=control-group","--property=StandardOutput=append:"+log,"--property=StandardError=inherit","--setenv=CUDA_VISIBLE_DEVICES="+gpu,"--setenv=PATH=/home/sean/.local/bin:/usr/bin:/bin",join(telaRoot,"install-v0.5.19/bin/tela"),...args]);
+            if(!stopped(await readState(unit)) || await readSockets("18765"))throw paused("已有 Tela 服务，不能接管未知运行实例");
+            marker="canvas-lab-tela-run-"+randomUUID();
+            onDispatch?.();
+            await run("/usr/bin/systemd-run",["--user","--unit="+unit,"--description="+marker,"--collect","--property=RuntimeMaxSec=900s","--property=TimeoutStopSec=20s","--property=KillMode=control-group","--property=StandardOutput=append:"+log,"--property=StandardError=inherit","--setenv=CUDA_VISIBLE_DEVICES="+gpu,"--setenv=PATH=/home/sean/.local/bin:/usr/bin:/bin",join(telaRoot,"install-v0.5.19/bin/tela"),...args]);
+            own(await readState(unit));
         },
         async ready(signal){
             for(let i=0;i<300;i++){
                 signal.throwIfAborted();
-                if(stopped(await state(unit)))throw paused("Tela 启动失败");
-                if(await listenerOwned().catch(()=>false)){
+                const s=await readState(unit);
+                if(stopped(s))throw paused("Tela 启动失败");
+                own(s);
+                if(await checkListener().catch(()=>false)){
                     const h=await protocol.health(AbortSignal.any([signal,AbortSignal.timeout(3000)])).catch(()=>undefined);
-                    if(h?.ready&&h.gpu.includes("4090"))return;
+                    if(h?.ready&&h.gpu.includes("4090")){await assertListener();return;}
                 }
                 await delay(1000,undefined,{signal});
             }
             throw paused("Tela 启动超时");
         },
         async render(profile,input,signal,progress,beforeRender){
-            if(!await listenerOwned() || !stopped(await state(comfy)) || await sockets("8188"))throw paused("Tela 与 ComfyUI 互斥条件不成立");
+            await assertListener();
+            if(!stopped(await readState(comfy)) || await readSockets("8188"))throw paused("Tela 与 ComfyUI 互斥条件不成立");
             const log=join(dirname(input.out),"tela-server.log");
             let position=(await readFile(log,"utf8")).length,tail="",windowed=false;
             let reading=Promise.resolve();
@@ -180,8 +210,9 @@ export function realTelaLifecycle(verifyStrataTransitionIdle?:StrataVerifier):Te
             };
             const timer=setInterval(poll,500);
             try{
-                await beforeRender?.();signal.throwIfAborted();
-                const result=await protocol.render({...input,refs:input.refs.map(ref=>ref+":0.34mp")},signal,progress);
+                await beforeRender?.();
+                await assertListener();signal.throwIfAborted();
+                const result=await protocol.render({...input,refs:input.refs.map(ref=>ref+":0.34mp")},signal,progress,async()=>{await beforeRender?.();await assertListener();});
                 poll();await reading;
                 progress({phase:"downloading"});
                 if(windowed!==(profile.mode==="window"))throw paused("Tela 实际窗口模式与冻结配置不符");
@@ -189,27 +220,43 @@ export function realTelaLifecycle(verifyStrataTransitionIdle?:StrataVerifier):Te
             }finally{clearInterval(timer);await reading;}
         },
         async stop(beforeStop){
-            if(!stopped(await state(unit))){await beforeStop?.();await systemctl("stop",unit);}
-            if(!stopped(await state(unit)) || await sockets("18765"))throw paused("Tela 进程终态无法确认，不释放租约");
+            if(!marker)throw paused("Tela 启动未派发");
+            const s=await readState(unit);
+            if(stopped(s)){
+                // An absent unit is not proof of a never-acknowledged launch.
+                if(!invocation)throw paused("Tela 启动回执不确定，不释放租约");
+                if(s.InvocationID && !/^0+$/.test(s.InvocationID))own(s);
+            }else{
+                own(s);
+                await beforeStop?.();
+                own(await readState(unit));
+                await run("/usr/bin/systemctl",["--user","stop",unit]);
+            }
+            if(!stopped(await readState(unit)) || await readSockets("18765"))throw paused("Tela 进程终态无法确认，不释放租约");
+            marker=invocation=undefined;
         },
     };
 }
 
+function occupancyLeases(v:unknown):Record<string,Lease>{
+    const leases=(v as {leases?:unknown}|null)?.leases;
+    if(!leases||typeof leases!=="object"||Array.isArray(leases))throw paused("Hive 状态不可确认");
+    const entries=Object.entries(leases);
+    if(entries.some(([id,l])=>!l||typeof l!=="object"||l.id!==id||!Array.isArray(l.resources)||!l.resources.every((r:unknown)=>typeof r==="string")))throw paused("Hive 租约身份不可确认");
+    return leases as Record<string,Lease>;
+}
 async function verifyExclusiveGraphicsLease(lease:Lease){
-    const v=await hive("/api/resources/occupancy");
-    if(!v.leases||typeof v.leases!=="object"||Array.isArray(v.leases))throw paused("Hive 状态不可确认");
-    const current=verifyLease(v.leases[lease.id],lease.owner);
-    if(current.id!==lease.id||Object.values(v.leases).some(l=>!l||typeof l!=="object"||!Array.isArray((l as Lease).resources)))throw paused("Hive 租约身份不可确认");
-    const active=(Object.values(v.leases) as Lease[]).filter(l=>l.resources.some(r=>r==="gpu:0"||r==="gpu:exclusive"));
+    const leases=occupancyLeases(await hive("/api/resources/occupancy"));
+    const current=verifyLease(leases[lease.id],lease.owner);
+    if(current.id!==lease.id)throw paused("Hive 租约身份不可确认");
+    const active=Object.values(leases).filter(l=>l.resources.some(r=>r==="gpu:0"||r==="gpu:exclusive"));
     if(active.length!==1||active[0].id!==lease.id)throw paused("Hive GPU 独占租约无法确认");
 }
 /** Hive owns resource truth. Service state and global GPU memory are independent. */
 export async function readHiveGpuOccupancy():Promise<"free"|"busy"|"unavailable">{
     try {
-        const v=await hive("/api/resources/occupancy");
-        if(!v.leases||typeof v.leases!=="object"||Array.isArray(v.leases))return "unavailable";
-        const leases=Object.values(v.leases) as {resources?:string[]}[];
-        return leases.some(l=>l.resources?.some(r=>r==="gpu:0"||r==="gpu:exclusive"))?"busy":"free";
+        const leases=Object.values(occupancyLeases(await hive("/api/resources/occupancy")));
+        return leases.some(l=>l.resources.some(r=>r==="gpu:0"||r==="gpu:exclusive"))?"busy":"free";
     }catch{return "unavailable";}
 }
 export async function admitTela(){
@@ -275,6 +322,6 @@ export async function ensureComfyForGeneration(verifyStrataTransitionIdle?:Strat
             if(!started)safe=true;
             else try {await verifyExclusiveGraphicsLease(lease);await stopComfy(()=>verifyExclusiveGraphicsLease(lease));await noGpuProcess();safe=true;}catch{}
         }
-        if(safe){await verifyExclusiveGraphicsLease(lease);await hive("/api/leases/"+lease.id,"DELETE");if((await hive("/api/resources/occupancy")).leases?.[lease.id])throw paused("Hive 启动租约释放未确认");}
+        if(safe){await verifyExclusiveGraphicsLease(lease);await hive("/api/leases/"+lease.id,"DELETE");if(occupancyLeases(await hive("/api/resources/occupancy"))[lease.id])throw paused("Hive 启动租约释放未确认");}
     }
 }
diff --git a/packages/server/src/models/tela-protocol.test.ts b/packages/server/src/models/tela-protocol.test.ts
index b56eb2d..939d91d 100644
--- a/packages/server/src/models/tela-protocol.test.ts
+++ b/packages/server/src/models/tela-protocol.test.ts
@@ -94,3 +94,19 @@ test("native async HTTP protocol submits, polls, downloads, deletes and validate
     assert.equal(deletes, 2);
     assert.throws(() => new TelaProtocol("http://example.com"));
 });
+
+test("instance guard runs before actual POST and prevents foreign poll or DELETE after replacement",async()=>{
+    const input={refs:[],prompt:"test",size:"1024x576",frames:243,seed:1,audio:"generate",out:join(tmpdir(),"unused-tela.mp4")};
+    const calls:string[]=[];
+    const request:typeof fetch=async(_url,opts)=>{
+        calls.push(opts?.method??"GET");
+        return new Response(JSON.stringify({id:"vid_owned",status:"queued",progress:0,frames:243}));
+    };
+    const client=new TelaProtocol("http://127.0.0.1:18765",request,1,null);
+    const signal=new AbortController().signal;
+    await assert.rejects(client.render(input,signal,undefined,async()=>{throw Error("foreign");}),/foreign/);
+    assert.deepEqual(calls,[]);
+    let checks=0;
+    await assert.rejects(client.render(input,signal,undefined,async()=>{if(++checks>1)throw Error("replacement");}),/replacement/);
+    assert.deepEqual(calls,["POST"]);assert.equal(checks,3);
+});
diff --git a/packages/server/src/models/tela-protocol.ts b/packages/server/src/models/tela-protocol.ts
index 7210345..76afcf6 100644
--- a/packages/server/src/models/tela-protocol.ts
+++ b/packages/server/src/models/tela-protocol.ts
@@ -90,11 +90,14 @@ export class TelaProtocol {
         if (!key) throw new ModelExecutionError("MODEL_CONFIG_MISSING", "Tela API Key 文件为空");
         return { ...(json ? { "Content-Type": "application/json" } : {}), Authorization: "Bearer " + key };
     }
-    private async json(route: string, signal: AbortSignal, body?: object, method?: "GET" | "POST" | "DELETE") {
+    private async json(route: string, signal: AbortSignal, body?: object, method?: "GET" | "POST" | "DELETE", beforeRequest?: () => Promise<void>) {
+        const headers = await this.authHeaders(body !== undefined);
+        await beforeRequest?.();
+        signal.throwIfAborted();
         const response = await this.request(this.base + route, {
             method: method ?? (body === undefined ? "GET" : "POST"),
             signal, redirect: "error",
-            headers: await this.authHeaders(body !== undefined),
+            headers,
             ...(body === undefined ? {} : { body: JSON.stringify(body) }),
         });
         if (!response.ok) {
@@ -106,20 +109,22 @@ export class TelaProtocol {
     async health(signal: AbortSignal) {
         return healthSchema.parse(await this.json("/health", signal));
     }
-    private async deleteJob(id: string) {
+    private async deleteJob(id: string, beforeRequest?: () => Promise<void>) {
+        const headers = await this.authHeaders();
+        await beforeRequest?.();
         const response = await this.request(this.base + "/v1/videos/" + encodeURIComponent(id), {
-            method: "DELETE", redirect: "error", signal: AbortSignal.timeout(5000), headers: await this.authHeaders(),
+            method: "DELETE", redirect: "error", signal: AbortSignal.timeout(5000), headers,
         });
         if (!response.ok && response.status !== 404) throw new ModelExecutionError("MODEL_TASK_FAILED", "Tela job cleanup HTTP " + response.status);
     }
-    async render(input: TelaRender, signal: AbortSignal, progress?: (v: LocalTaskProgress) => void) {
+    async render(input: TelaRender, signal: AbortSignal, progress?: (v: LocalTaskProgress) => void, beforeRequest?: () => Promise<void>) {
         const { out, ...payload } = input;
         let jobId: string | undefined;
         let downloaded = false;
         let tempPath: string | undefined;
         try {
             signal.throwIfAborted();
-            let job = videoJobSchema.parse(await this.json("/v1/videos", signal, payload, "POST"));
+            let job = videoJobSchema.parse(await this.json("/v1/videos", signal, payload, "POST", beforeRequest));
             jobId = job.id;
             let lastProgress = -1, lastStatus = "";
             for (let attempt = 0; job.status !== "completed" && attempt < 780; attempt++) {
@@ -136,7 +141,7 @@ export class TelaProtocol {
                     lastStatus = job.status;
                 }
                 await delay(this.pollIntervalMs, undefined, { signal });
-                job = videoJobSchema.parse(await this.json("/v1/videos/" + encodeURIComponent(jobId), signal));
+                job = videoJobSchema.parse(await this.json("/v1/videos/" + encodeURIComponent(jobId), signal, undefined, undefined, beforeRequest));
             }
             if (job.status !== "completed") throw new ModelExecutionError("MODEL_TASK_FAILED", "Tela 视频任务超时");
             const [width, height] = input.size.split("x").map(Number);
@@ -144,8 +149,11 @@ export class TelaProtocol {
                 throw new ModelExecutionError("MODEL_RESULT_MISSING", "Tela 成品与请求不匹配：请求 " + input.frames + " 帧 " + width + "x" + height + "，返回 " + job.frames + " 帧 " + job.width + "x" + job.height);
             }
             progress?.({ phase: "downloading" });
+            const headers = await this.authHeaders();
+            await beforeRequest?.();
+            signal.throwIfAborted();
             const response = await this.request(this.base + "/v1/videos/" + encodeURIComponent(jobId) + "/content", {
-                signal, redirect: "error", headers: await this.authHeaders(),
+                signal, redirect: "error", headers,
             });
             if (!response.ok) throw new ModelExecutionError("MODEL_TASK_FAILED", "Tela 视频下载 HTTP " + response.status);
             const contentType = response.headers.get("content-type")?.split(";")[0].trim();
@@ -164,7 +172,7 @@ export class TelaProtocol {
         } finally {
             if (tempPath) await rm(tempPath, { force: true }).catch(() => undefined);
             if (jobId) {
-                try { await this.deleteJob(jobId); }
+                try { await this.deleteJob(jobId, beforeRequest); }
                 catch (error) {
                     if (downloaded) throw new ModelExecutionError("MODEL_TASK_FAILED", "Tela 成品已下载，但任务清理失败");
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
