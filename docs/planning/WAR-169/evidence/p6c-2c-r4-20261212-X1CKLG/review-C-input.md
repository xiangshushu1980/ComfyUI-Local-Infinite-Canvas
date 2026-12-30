Independent incremental code review WAR-169 C2c-R4, frozen edb62a109b1d6c3f14302e2eeeebd85ef72d4380, R2 reviewed base 39308f7e, main 0d7064a. Read only supplied source, delta, original review and evidence. No tools, commands, writes or delegation. Local single GPU Hive exclusive resource, no new controller, no real deployment or GPU authorization. Review actual implementation and regressions, distinguish candidate defects from explicitly required coordinated deployment constraints. Assess whether prior R2 findings in assigned scope are fixed and identify any newly introduced concrete P0/P1/P2. Cite function and sequence, smallest actionable fix/regression. Particularly consider final side-effect identity checks, unknown ACKs, recovery and normal operation. Do not equate tests with real deployment. Return ACCEPT / TARGETED-REVISION / BLOCK / UNKNOWN with prioritized findings, max 700 words. Prior R3c resource suite 185/185 and fixed SHA package reproducible; R4 regression running independently. Do not assume its result.
Scope C
Prior review:
**TARGETED-REVISION** — Scope C, frozen `39308f7e`. Three P1 findings and one P2. No demonstrated P0.

### P1 — Socket-idle PI can prevent activation and subsequent Canvas use

`strata-runtime-contract.ts` — `realStrataRuntimeIO.fields()`, `piLaunch()`.

`systemctl show` omits empty properties by default. An inactive socket-activated service can have empty `ControlGroup` and `InvocationID`. `fields()` requires every requested property to appear, so it can reject the observation before `piLaunch()` reaches its explicitly supported stopped branch.

Sequence: PI exits normally → socket remains listening → Canvas verifies identity or deployment initializes handoff → missing properties cause rejection. PI's intended idle state becomes an availability failure.

**Fix:** Add `--all` to the property query, retaining strict field validation. Regression-test actual systemctl-shaped inactive output, followed by a fresh running PI incarnation and another idle exit.

### P1 — Coordinated PI shutdown can prevent its own cleanup

`server.mjs` — `shutdown()`; `strata-runtime-contract.ts` — `piLaunch()`; `strata-real-io.ts` — drain identity wiring.

Sequence: PI owns a resident lease → systemd stops the service, entering `deactivating`, or the socket is stopped first → SIGTERM invokes `shutdown()` → `caller.unload()` requires a drain identity → `piLaunch()` rejects the service/socket state. Cleanup fails before terminal proof, leaving custody unresolved. The README's socket-first cutover exposes this conflict if applied while an activated PI owns a lease.

**Fix:** Explicitly require successful owned unload and authoritative release verification while the service and socket are still active, before stopping either. For ordinary systemd stops, provide an equivalent pre-stop quiescence procedure or narrowly verified cleanup-only path. Preserve admission denial during shutdown.

**Regression:** Simulate resident PI shutdown with both service deactivation and socket-first stopping. Verify successful pre-stop release or durable refusal without claiming clean shutdown.

### P1 — A pre-POST contract failure permanently blocks ordinary acquisition

`strata-lease-protocol.ts` — `acquire()`; `strata-real-io.ts` — `io.acquire()`.

Sequence: initial identity verification succeeds → handoff becomes blocked and acquire intent is persisted → redundant `contract.identity()` fails, for example during PI restart → no Hive POST occurs → occupancy finds nothing → intent remains. Both callers and graphics handoff are blocked. `recoverAcquire()` cannot reconcile absence, and offline archival expressly rejects pending intents.

**Fix:** Distinguish proven pre-dispatch failure from uncertain POST delivery. Restore prior proof and clear intent under the lock only for the former, or eliminate the redundant verification if the existing locked check suffices.

**Regression:** Fail the second identity check, assert zero POSTs and subsequent successful acquisition. Preserve blocking for genuine lost POST responses.

### P2 — Release SHA validation can be bypassed

`build-gate.sh` — initial revision validation.

The regex is the left operand of `&&`. Bash `set -e` does not terminate on its failure there. A symbolic revision such as `HEAD` can therefore reach `git archive`, undermining the frozen-release requirement.

**Fix:** Use separate mandatory checks or an explicit rejection branch. Test `HEAD`, abbreviated SHA, branch names and the reviewed full SHA.

### Deployment boundary

The disabled Canvas execution path, independently authorized receipt issuance, immutable artifact verification, coordinated legacy shutdown and offline recovery authority remain explicit deployment prerequisites. The supplied files do not establish their production completion. The controlled test counts do not resolve the systemd integration findings.

**No production acceptance or activation recommendation.**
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
diff --git a/packages/server/src/models/strata-real-io.test.ts b/packages/server/src/models/strata-real-io.test.ts
index c633824..e93e12e 100644
--- a/packages/server/src/models/strata-real-io.test.ts
+++ b/packages/server/src/models/strata-real-io.test.ts
@@ -27,11 +27,12 @@ async function fixture(t:TestContext){
     const instance=(pid:number,invocation:string):RuntimeInstance=>({invocation:invocation.repeat(32),pid,bootId:boot,pidStartTime:"42",cmdlineSha256:"f".repeat(64)});
     const instances={[unit]:instance(31,"a"),[pi]:instance(41,"b"),[web]:instance(51,"c")};
     const receipt:StrataActivationReceipt={version:2,protocol:"fenced-fifo-v1",release:"d".repeat(40),model,instances:{[unit]:structuredClone(instances[unit]),[web]:structuredClone(instances[web])},piLaunch:{unitSha256:"1".repeat(64),cmdlineSha256:instances[pi].cmdlineSha256},artifacts:Object.fromEntries(Object.keys(files).map(path=>[path.split("/").at(-1),{path,sha256:sha(files[path])}])) as StrataActivationReceipt["artifacts"]};
-    let piStopped=false,piUnitHash=receipt.piLaunch.unitSha256;
+    let piStopped=false,piShutdown=false,piUnitHash=receipt.piLaunch.unitSha256;
+    let occupancyFailAfterConflict=false,occupancyFault=false;
     let loaded=false,loadFailure=false,unloadFailure=false,acquireConflict=false,unknownAcquire=false,concurrency=1,extraGpu=false,number=0;
     const leases:Record<string,LeaseIdentity>={},calls:string[]=[];
     const health=()=>({status:"ok",service:"strata",model,loaded,image_generation:false});
-    const piLaunch=async()=>piStopped?{unitSha256:piUnitHash,state:"stopped" as const}:{unitSha256:piUnitHash,state:"running" as const,instance:structuredClone(instances[pi])};
+    const piLaunch=async()=>{if(piShutdown)throw Error("PI service or socket deactivating");return piStopped?{unitSha256:piUnitHash,state:"stopped" as const}:{unitSha256:piUnitHash,state:"running" as const,instance:structuredClone(instances[pi])};};
     const contract=createStrataRuntimeContract(receipt,{piLaunch,instance:async u=>structuredClone(instances[u]),artifact:async path=>files[path],health:async()=>health(),status:async()=>({concurrency:{requested:concurrency,serving:concurrency}})});
     const service=()=>({state:"running" as const,invocation:instances[unit].invocation,group:"/fixture",main:{pid:instances[unit].pid,start:instances[unit].pidStartTime,boot,group:"/fixture"},listener:{pid:instances[unit].pid,start:instances[unit].pidStartTime,boot,group:"/fixture"}});
     const gpu={
@@ -45,9 +46,9 @@ async function fixture(t:TestContext){
         assert.equal(u.hostname,"127.0.0.1");assert.equal(init?.redirect,"error");
         const ok=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status});
         if(u.port==="3190"){
-            if(u.pathname==="/api/resources/occupancy")return ok({leases});
+            if(u.pathname==="/api/resources/occupancy"){if(occupancyFault)throw Error("occupancy temporarily unavailable");return ok({leases});}
             if(method==="POST"&&u.pathname==="/api/leases"){
-                if(acquireConflict)return ok({code:"RESOURCE_BUSY"},409);
+                if(acquireConflict){if(occupancyFailAfterConflict)occupancyFault=true;return ok({code:"RESOURCE_BUSY"},409);}
                 if(unknownAcquire)throw Error("lost acquire ACK");
                 const r=JSON.parse(String(init?.body));assert.equal(r.kind,"job");assert.deepEqual(r.resources,["gpu:0"]);
                 const l={...r,id:number++===0?id:next,expiresAt:new Date(Date.now()+1_200_000).toISOString()};
@@ -71,7 +72,7 @@ async function fixture(t:TestContext){
     const initialize=()=>initializeActivatedStrataHandoff({contract,leaseFile,request,gpu});
     const make=(caller:"canvas-lab"|"strata-caller"="canvas-lab",resident=false)=>createActivatedStrataResources({contract,leaseFile,caller,request,gpu,resident});
     const verify=()=>createStrataTransitionVerifier(contract,leaseFile)(service(),health());
-    return {piLaunch,stopPi:()=>piStopped=true,startPi:()=>piStopped=false,changePiUnit:()=>piUnitHash="2".repeat(64),root,leaseFile,cfg,files,instances,receipt,contract,make,initialize,verify,calls,leases,health,service,conflict:(v:boolean)=>acquireConflict=v,unknown:()=>unknownAcquire=true,loseLoad:()=>loadFailure=true,loseUnload:()=>unloadFailure=true,concurrent:()=>concurrency=2,foreignGpu:()=>extraGpu=true};
+    return {piLaunch,shutdownPi:()=>piShutdown=true,stopPi:()=>piStopped=true,startPi:()=>piStopped=false,changePiUnit:()=>piUnitHash="2".repeat(64),root,leaseFile,cfg,files,instances,receipt,contract,make,initialize,verify,calls,leases,health,service,conflict:(v:boolean)=>acquireConflict=v,failOccupancyAfterConflict:()=>occupancyFailAfterConflict=true,restoreOccupancy:()=>{occupancyFault=false;occupancyFailAfterConflict=false;},unknown:()=>unknownAcquire=true,loseLoad:()=>loadFailure=true,loseUnload:()=>unloadFailure=true,concurrent:()=>concurrency=2,foreignGpu:()=>extraGpu=true};
 }
 test("fresh explicit activation, Canvas and PI acquire/drain/release through same real HTTP adapter",async t=>{
     const f=await fixture(t);
@@ -188,3 +189,74 @@ test("private activation reader rejects missing, symlinked or permissive receipt
     await chmod(file,0o600);const link=join(f.root,"linked.json");await symlink(file,link);
     await assert.rejects(readStrataActivationReceipt(link));
 });
+
+test("R3a: proven pre-dispatch attestation failure restores handoff with no POST",async t=>{
+    const f=await fixture(t);await f.initialize();
+    const orig=f.contract.identity;let checks=0;
+    f.contract.identity=async()=>{if(++checks===2)throw Error("pre-dispatch attestation failed");return orig();};
+    const a=f.make();
+    await assert.rejects(a.gate(run,signal(),async()=>0));
+    assert.equal(checks,2);
+    assert.equal(f.calls.filter(x=>x==="POST 3190/api/leases").length,0);
+    assert.equal(await a.protocol.pendingAcquire(),undefined);
+    assert.equal(await f.verify(),true);
+    await f.make("strata-caller").gate(run,signal(),async()=>1);
+    assert.equal(await f.verify(),true);
+});
+test("R3a: exact 409 refusal settles intent even if subsequent occupancy is unavailable",async t=>{
+    const f=await fixture(t);await f.initialize();
+    f.conflict(true);f.failOccupancyAfterConflict();
+    const a=f.make();
+    await assert.rejects(a.gate(run,signal(),async()=>0));
+    assert.equal(f.calls.filter(x=>x==="POST 3190/api/leases").length,1);
+    assert.equal(await a.protocol.pendingAcquire(),undefined);
+    assert.equal(await f.verify(),true);
+    f.restoreOccupancy();f.conflict(false);
+    await f.make("strata-caller").gate(run,signal(),async()=>1);
+    assert.equal(await f.verify(),true);
+});
+
+test("R3c: actual systemctl-shaped PI idle-running-idle with strict socket trigger validation",async()=>{
+    const {realStrataRuntimeIO}=await import("./strata-runtime-contract.js");
+    let active=false,wrongTrigger=false,missing=false,duplicate=false,socketStopped=false,deactivating=false;
+    const i={invocation:"b".repeat(32),pid:41,bootId:boot,pidStartTime:"42",cmdlineSha256:"f".repeat(64)};
+    const runtime=realStrataRuntimeIO(async()=>{throw Error("unexpected HTTP");},async args=>{
+        if(args[0]==="cat")return "fixed reviewed units";
+        assert.deepEqual(args.slice(0,2),["show","--all"]);
+        const service=args[2]===pi;
+        const fields:Record<string,string>=service?{ActiveState:deactivating?"deactivating":active?"active":"inactive",SubState:active?"running":"dead",MainPID:active?"41":"0",ControlGroup:active?"/fixture":"",InvocationID:active?i.invocation:"",NeedDaemonReload:"no",LoadState:"loaded",KillMode:"mixed",TriggeredBy:wrongTrigger?"other.socket":"strata-caller.socket"}:
+            {ActiveState:socketStopped?"inactive":"active",SubState:socketStopped?"dead":active?"running":"listening",NeedDaemonReload:"no",LoadState:"loaded",Triggers:pi};
+        const lines=Object.entries(fields).filter(([k])=>!(missing&&k==="InvocationID")).map(([k,v])=>k+"="+v);
+        if(duplicate)lines.push(lines[0]);
+        return lines.join("\n")+"\n";
+    });
+    runtime.instance=async()=>i;
+    assert.equal((await runtime.piLaunch()).state,"stopped");
+    active=true;assert.deepEqual(await runtime.piLaunch(),{state:"running",unitSha256:sha(Buffer.from("fixed reviewed units")),instance:i});
+    deactivating=true;await assert.rejects(runtime.piLaunch());deactivating=false;
+    socketStopped=true;await assert.rejects(runtime.piLaunch());socketStopped=false;
+    active=false;assert.equal((await runtime.piLaunch()).state,"stopped");
+    wrongTrigger=true;await assert.rejects(runtime.piLaunch());wrongTrigger=false;
+    missing=true;await assert.rejects(runtime.piLaunch());missing=false;
+    duplicate=true;await assert.rejects(runtime.piLaunch());
+});
+test("R3c: resident PI pre-stop release succeeds before service/socket shutdown",async t=>{
+    const f=await fixture(t);await f.initialize();
+    const p=f.make("strata-caller",true);await p.gate(run,signal(),async()=>1);
+    const l=structuredClone(f.leases[id]);await p.gate.release(id);
+    assert.equal(f.health().loaded,false);assert.deepEqual(f.leases,{});
+    assert.equal((await p.protocol.recovery(l))?.phase,"released");
+    assert.equal(await f.verify(),true);
+    f.shutdownPi();assert.equal(await f.verify(),false);
+    assert.equal(f.calls.filter(x=>x==="POST 8083/unload").length,1);
+    assert.equal(f.calls.filter(x=>x.startsWith("DELETE 3190/")).length,1);
+});
+test("R3c: unexpected PI deactivation refuses release and retains durable custody",async t=>{
+    const f=await fixture(t);await f.initialize();
+    const p=f.make("strata-caller",true);await p.gate(run,signal(),async()=>1);
+    const l=structuredClone(f.leases[id]);f.shutdownPi();
+    await assert.rejects(p.gate.release(id));
+    assert.ok(f.leases[id]);assert.ok((await p.protocol.recovery(l))?.phase!=="released");
+    assert.equal(await f.verify(),false);
+    assert.ok(!f.calls.includes("POST 8083/unload"));assert.ok(!f.calls.some(x=>x.startsWith("DELETE 3190/")));
+});
diff --git a/packages/server/src/models/strata-runtime-contract.ts b/packages/server/src/models/strata-runtime-contract.ts
index 0554e3e..543f88a 100644
--- a/packages/server/src/models/strata-runtime-contract.ts
+++ b/packages/server/src/models/strata-runtime-contract.ts
@@ -84,21 +84,22 @@ export function createStrataRuntimeContract(receipt:StrataActivationReceipt,io:R
     }};
 }
 const exec=promisify(execFile);
-export function realStrataRuntimeIO(request:typeof fetch=fetch):RuntimeIO{
+export function realStrataRuntimeIO(request:typeof fetch=fetch,readUnit=async(args:string[])=>
+    (await exec("/usr/bin/systemctl",["--user",...args],{timeout:5000,encoding:"utf8",maxBuffer:1024*1024})).stdout):RuntimeIO{
     const probe=createGpuAdmissionProbe();
     const json=async(path:string)=>{
         const r=await request("http://127.0.0.1:8083"+path,{redirect:"error",signal:AbortSignal.timeout(3000)});
         if(!r.ok)throw paused();return r.json();
     };
     const fields=async(unit:string,names:string[])=>{
-        const raw=(await exec("/usr/bin/systemctl",["--user","show",unit,...names.flatMap(k=>["-p",k])],{timeout:5000,encoding:"utf8"})).stdout;
+        const raw=await readUnit(["show","--all",unit,...names.flatMap(k=>["-p",k])]);
         const entries=raw.trim().split("\n").map(s=>{const i=s.indexOf("=");return [s.slice(0,i),s.slice(i+1)];});
-        if(entries.some(([k])=>!names.includes(k))||new Set(entries.map(([k])=>k)).size!==names.length)throw paused();
+        if(entries.length!==names.length||entries.some(([k])=>!names.includes(k))||new Set(entries.map(([k])=>k)).size!==names.length)throw paused();
         return Object.fromEntries(entries);
     };
     const piService=()=>fields(units[1],["ActiveState","SubState","MainPID","ControlGroup","InvocationID","NeedDaemonReload","LoadState","KillMode","TriggeredBy"]);
     const piSocket=()=>fields("strata-caller.socket",["ActiveState","SubState","NeedDaemonReload","LoadState","Triggers"]);
-    const unitDigest=async()=>digest((await exec("/usr/bin/systemctl",["--user","cat",units[1],"strata-caller.socket"],{timeout:5000,encoding:"utf8",maxBuffer:1024*1024})).stdout);
+    const unitDigest=async()=>digest(await readUnit(["cat",units[1],"strata-caller.socket"]));
     const runtime:RuntimeIO={
         async piLaunch(){
             const a=await piService(),sock=await piSocket(),hash=await unitDigest();
diff --git a/scripts/strata-caller/README.md b/scripts/strata-caller/README.md
index ae1876e..3098fc1 100644
--- a/scripts/strata-caller/README.md
+++ b/scripts/strata-caller/README.md
@@ -28,10 +28,17 @@ at host startup. Actual Canvas Strata execution is disabled until the approved
 routing and activation integration. Preserve existing native paths until C5.
 
 ## Cutover and recovery boundaries
-1. Require separate approval. Quiesce work and stop accepting requests,
-   including the old socket before its service. Let existing owners release
-   through their own protocol; never steal a lease. Verify empty GPU and Hive.
-2. Stop both old writers and old controller, verify old process incarnations
+1. Require separate approval. Quiesce ingress at the task submitters (Canvas,
+   PI callers and schedulers); do not stop the PI socket or service yet.
+   Confirm no new submissions and no operations in flight. While both PI
+   units remain active, invoke the existing owner's unload/release operation
+   if resident. Require success, terminal proof as applicable, no unresolved
+   shared intent, authoritative absence of the owned lease, and empty GPU/Hive.
+   Never steal a lease or use a timeout as proof. If ingress cannot be
+   quiesced or release cannot be verified, abort the cutover.
+2. Only after step 1, stop the PI socket before its service to prevent
+   reactivation, then stop the other old writer and old controller. Verify
+   old process incarnations
    and children are gone. Preserve original receipts, journals, bundle, unit
    configuration, runtime data and immutable release rollback evidence.
 3. Install reviewed fixed artifacts/units; start fresh lazy Strata and native
@@ -48,15 +55,29 @@ routing and activation integration. Preserve existing native paths until C5.
    runtime and old lease owners ended, a different reviewed controller is
    running, all GPU/Hive resources are empty, and compute is quiesced.
    It preserves the old journal/pointer and establishes a new boundary.
+   Private regular temporary files matching known journal targets and the
+   atomic-write UUID suffix are retained byte-for-byte, never parsed as
+   committed evidence. Online admission still rejects them.
    It cannot stop services or delete Hive leases. A pending acquire intent
    remains blocked until authoritative Hive acceptance/nonacceptance is
    established; a timeout or an empty occupancy sample is insufficient.
    Partial rotation failures stay blocked. No automatic force-clear.
-6. Rollback is another separately approved quiescent cutover: stop new
-   writers/socket, revoke activation, preserve evidence, verify no outstanding
-   operations or leases, then restore the exact previous immutable launcher
+6. Rollback is another separately approved quiescent cutover: repeat the
+   pre-stop ingress quiescence, owned unload and authoritative release checks
+   from step 1 while both PI units and activation are valid. Only then stop
+   socket before service and the other writer, revoke activation, preserve
+   evidence, verify no outstanding operations or leases, and restore the exact previous immutable launcher
    and compatible resource state. Never run both versions concurrently.
    Do not roll back user-created data. Actual recovery and deployment receipts
    are not produced by this package; production procedure must be independently
    reviewed and explicitly authorized. Revalidate after a controller or
    Canvas host restart; do not assume the old receipt is still valid.
+
+Unexpected SIGTERM or socket loss is not the approved pre-stop procedure.
+The existing shutdown handler attempts owned cleanup only under the unchanged
+runtime contract. Deactivating service or stopped socket refuses identity;
+a failed cleanup must retain custody/recovery evidence and report failure.
+Do not interpret process exit or a vacant GPU as a clean release. Stop
+migration and recover under the separately approved offline procedure if
+needed. This candidate does not add a new ingress gate or orchestrator;
+the operator must establish and verify quiescence of all submitters.
diff --git a/scripts/strata-caller/build-gate.sh b/scripts/strata-caller/build-gate.sh
index 95d1b9d..d43a6d8 100755
--- a/scripts/strata-caller/build-gate.sh
+++ b/scripts/strata-caller/build-gate.sh
@@ -4,7 +4,8 @@ set -euo pipefail
 umask 077
 test "$#" -eq 3 || { echo "usage: build-gate.sh <repo> <full-reviewed-SHA> <new-output-dir>" >&2; exit 2; }
 repo=$(realpath "$1"); rev=$2; out=$(realpath -m "$3")
-[[ $rev =~ ^[0-9a-f]{40}$ ]] && test "$(git -C "$repo" rev-parse "$rev^{commit}")" = "$rev"
+[[ $rev =~ ^[0-9a-f]{40}$ ]] || { echo "full reviewed commit SHA required" >&2; exit 2; }
+test "$(git -C "$repo" rev-parse --verify "$rev^{commit}")" = "$rev" || { echo "reviewed commit not found" >&2; exit 2; }
 test ! -e "$out"
 mkdir -m700 "$out"
 tmp=$(mktemp -d)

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
export function realStrataRuntimeIO(request:typeof fetch=fetch,readUnit=async(args:string[])=>
    (await exec("/usr/bin/systemctl",["--user",...args],{timeout:5000,encoding:"utf8",maxBuffer:1024*1024})).stdout):RuntimeIO{
    const probe=createGpuAdmissionProbe();
    const json=async(path:string)=>{
        const r=await request("http://127.0.0.1:8083"+path,{redirect:"error",signal:AbortSignal.timeout(3000)});
        if(!r.ok)throw paused();return r.json();
    };
    const fields=async(unit:string,names:string[])=>{
        const raw=await readUnit(["show","--all",unit,...names.flatMap(k=>["-p",k])]);
        const entries=raw.trim().split("\n").map(s=>{const i=s.indexOf("=");return [s.slice(0,i),s.slice(i+1)];});
        if(entries.length!==names.length||entries.some(([k])=>!names.includes(k))||new Set(entries.map(([k])=>k)).size!==names.length)throw paused();
        return Object.fromEntries(entries);
    };
    const piService=()=>fields(units[1],["ActiveState","SubState","MainPID","ControlGroup","InvocationID","NeedDaemonReload","LoadState","KillMode","TriggeredBy"]);
    const piSocket=()=>fields("strata-caller.socket",["ActiveState","SubState","NeedDaemonReload","LoadState","Triggers"]);
    const unitDigest=async()=>digest(await readUnit(["cat",units[1],"strata-caller.socket"]));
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
1. Require separate approval. Quiesce ingress at the task submitters (Canvas,
   PI callers and schedulers); do not stop the PI socket or service yet.
   Confirm no new submissions and no operations in flight. While both PI
   units remain active, invoke the existing owner's unload/release operation
   if resident. Require success, terminal proof as applicable, no unresolved
   shared intent, authoritative absence of the owned lease, and empty GPU/Hive.
   Never steal a lease or use a timeout as proof. If ingress cannot be
   quiesced or release cannot be verified, abort the cutover.
2. Only after step 1, stop the PI socket before its service to prevent
   reactivation, then stop the other old writer and old controller. Verify
   old process incarnations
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
   Private regular temporary files matching known journal targets and the
   atomic-write UUID suffix are retained byte-for-byte, never parsed as
   committed evidence. Online admission still rejects them.
   It cannot stop services or delete Hive leases. A pending acquire intent
   remains blocked until authoritative Hive acceptance/nonacceptance is
   established; a timeout or an empty occupancy sample is insufficient.
   Partial rotation failures stay blocked. No automatic force-clear.
6. Rollback is another separately approved quiescent cutover: repeat the
   pre-stop ingress quiescence, owned unload and authoritative release checks
   from step 1 while both PI units and activation are valid. Only then stop
   socket before service and the other writer, revoke activation, preserve
   evidence, verify no outstanding operations or leases, and restore the exact previous immutable launcher
   and compatible resource state. Never run both versions concurrently.
   Do not roll back user-created data. Actual recovery and deployment receipts
   are not produced by this package; production procedure must be independently
   reviewed and explicitly authorized. Revalidate after a controller or
   Canvas host restart; do not assume the old receipt is still valid.

Unexpected SIGTERM or socket loss is not the approved pre-stop procedure.
The existing shutdown handler attempts owned cleanup only under the unchanged
runtime contract. Deactivating service or stopped socket refuses identity;
a failed cleanup must retain custody/recovery evidence and report failure.
Do not interpret process exit or a vacant GPU as a clean release. Stop
migration and recover under the separately approved offline procedure if
needed. This candidate does not add a new ingress gate or orchestrator;
the operator must establish and verify quiescence of all submitters.

===== scripts/strata-caller/build-gate.sh =====
#!/bin/bash
# Offline candidate packaging. No installation, systemd or GPU operations.
set -euo pipefail
umask 077
test "$#" -eq 3 || { echo "usage: build-gate.sh <repo> <full-reviewed-SHA> <new-output-dir>" >&2; exit 2; }
repo=$(realpath "$1"); rev=$2; out=$(realpath -m "$3")
[[ $rev =~ ^[0-9a-f]{40}$ ]] || { echo "full reviewed commit SHA required" >&2; exit 2; }
test "$(git -C "$repo" rev-parse --verify "$rev^{commit}")" = "$rev" || { echo "reviewed commit not found" >&2; exit 2; }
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
