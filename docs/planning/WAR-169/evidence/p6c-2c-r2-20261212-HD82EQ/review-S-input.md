You are the independent lead reviewer of WAR-169 C2c-R2, frozen commit 39308f7. No tools, commands, file writes or delegation; review supplied original independent A/B/C opinions and selected original code excerpts. Adjudicate each concrete issue: accept as P1, accept as P2, defer as explicit deployment prerequisite, or reject with code evidence. Do not count duplicate findings twice. The goal is safe local shared single-GPU resource use, preserve existing native PI socket activation, no new controller. Actual production remains old and must not be activated. Tests controlled only (164 latest, prior 104 baseline). If a source issue predated this change but now directly affects C2 safety/availability, state that. Avoid blanket rearchitecture. In particular distinguish definitive non-dispatch/nonacceptance from lost ACK, owner-specific service instance from just a GPU lease, and service-stop ordering from automatic recovery. Compare actual read-only systemctl observation (inactive Tela is not identical to inactive PI) with proposed --all compatibility fix. Return TARGETED-REVISION / ACCEPT / BLOCK / UNKNOWN and prioritized minimum repair/test plan, max 650 words. No production acceptance.

=== INDEPENDENT A ORIGINAL REPORT ===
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
=== INDEPENDENT B ORIGINAL REPORT ===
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
=== INDEPENDENT C ORIGINAL REPORT ===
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
=== SYSTEMCTL OBSERVATION ===
systemctl version
systemd 255 (255.4-1ubuntu8.18)
Default explicit properties
MainPID=0
ControlGroup=
KillMode=control-group
TriggeredBy=
LoadState=not-found
ActiveState=inactive
SubState=dead
NeedDaemonReload=no
InvocationID=
Same with --all
MainPID=0
ControlGroup=
KillMode=control-group
TriggeredBy=
LoadState=not-found
ActiveState=inactive
SubState=dead
NeedDaemonReload=no
InvocationID=

=== packages/server/src/models/strata-lease-protocol.ts ===
150:     };
151:     const occupied=async(l:LeaseIdentity,signal?:AbortSignal)=>{signal?.throwIfAborted();const v=lookup(await options.io.occupancy(signal),l.id);signal?.throwIfAborted();return v;};
152:     const live=async(l:LeaseIdentity,signal?:AbortSignal)=>{
153:         const v=await occupied(l,signal),current=own(v.current);
154:         if(!sameLeaseIdentity(current,l)||Date.parse(current.expiresAt)<=now()||v.gpuIds.length!==1||v.gpuIds[0]!==l.id)throw paused("Hive 独占租约身份或有效期不匹配");
155:         return current;
156:     };
157:     const locked=<T>(work:(check:()=>void)=>Promise<T>,signal?:AbortSignal)=>withStrataLeaseLock(file,async check=>{privateDirectory(journal);return work(check);},{timeoutMs:options.lockTimeoutMs,signal});
158:     const publishLocked=async(l:LeaseIdentity,check:()=>void,signal?:AbortSignal)=>{
159:         const current=await live(l),old=readRecovery(l),p=readPointer();
160:         if(old&&old.phase!=="held")throw paused("租约已进入释放流程");
161:         if(p&&p.id===l.id&&!matches(p,l))throw paused("共享租约凭据身份不匹配");
162:         check();signal?.throwIfAborted();blockHandoff();save(current,"held");privateWrite(file,pointer(current));return current;
163:     };
164:     const findAcquired=async(r:AcquireIdentity)=>{
165:         const raw=await options.io.occupancy(),all=lookup(raw,"");
166:         if(!record(raw)||!record(raw.leases))throw paused("Hive 占用状态不可确认");
167:         const found=Object.values(raw.leases).filter(v=>record(v)&&v.owner===r.owner);
168:         if(found.length===0)return undefined;
169:         if(found.length!==1)throw paused("获取租约身份重复");
170:         const l=own(found[0]);
171:         if(!sameRequest(l,r)||Date.parse(l.expiresAt)<=now()||all.gpuIds.length!==1||all.gpuIds[0]!==l.id)throw paused("获取租约身份或独占状态不匹配");
172:         return l;
173:     };
174:     return {
175:         /** Durable intent before the single POST. A lost response is reconciled
176:          * only against exact identity; no retry on absence (a late POST may land). */
177:         async acquire(request:AcquireIdentity,send:()=>Promise<unknown>,signal?:AbortSignal){
178:             const r=validateRequest(request);
179:             return locked(async check=>{
180:                 if(readIntent())throw paused("存在未确认获取租约意图，禁止重复发送");
181:                 const other=options.caller==="canvas-lab"?"strata-caller":"canvas-lab";
182:                 if(privateRead(join(journal,"acquire-"+other+".json"))!==undefined)throw paused("其他调用者存在未确认获取意图");
183:                 if(options.requireHandoffIdentity&&!verifiedHandoffLocked(file,journal,await options.requireHandoffIdentity(),check))throw paused("旧 Strata 控制动作或初始运行边界未确认");
184:                 if(lookup(await options.io.occupancy(),"").gpuIds.length)throw paused("Hive GPU 已有租约");
185:                 check();signal?.throwIfAborted();
186:                 const previousProof=privateRead(handoff);
187:                 blockHandoff();privateWrite(intentPath,{version:1,request:r});
188:                 let response:unknown,responded=false,sendError:unknown;
189:                 try{response=await send();responded=true;}catch(e){sendError=e;}
190:                 const current=await findAcquired(r);
191:                 // Only the exact reviewed Hive RESOURCE_BUSY rejection can
192:                 // establish that POST was not accepted. Never infer it from timeout.
193:                 if(!current&&!responded&&record(sendError)&&sendError.definitelyNotAcquired===true){
194:                     check();clearIntent();if(previousProof!==undefined)privateWrite(handoff,previousProof);
195:                     throw sendError;
196:                 }
197:                 if(!current)throw paused("获取租约结果未确认，保留意图");
198:                 if(responded&&!sameLeaseIdentity(own(response),current))throw paused("获取租约响应身份不匹配");
199:                 // Even if caller cancelled after POST, record the acquired lease so
200:                 // Lifecycle can safely release it rather than lose custody.
201:                 const result=await publishLocked(current,check);
202:                 check();clearIntent();return result;
203:             },signal);
204:         },
205:         /** Read/reconcile only an exact pending intent; never issue a new POST.
206:          * Authorization to adopt/recover a dead owner is checked by Lifecycle. */
207:         async pendingAcquire(){
208:             return locked(async()=>readIntent());
209:         },
210:         async recoverAcquire(allow:(r:AcquireIdentity)=>Promise<boolean>){
211:             return locked(async check=>{
212:                 const r=readIntent();if(!r)return undefined;
213:                 if(!await allow(r))throw paused("未确认获取租约意图所有权");
214:                 const current=await findAcquired(r);
215:                 if(!current)throw paused("获取租约意图仍未确认，禁止重发");
216:                 const result=await publishLocked(current,check);check();clearIntent();return result;
217:             });
218:         },
219:         async check(lease:unknown){
220:             const l=own(lease);
221:             return locked(async()=>{
222:                 const old=readRecovery(l),p=readPointer();
360:  * deployment receipt, not a health sample or a generated lease. */
361: function verifiedHandoffLocked(file:string,journal:string,identity:DrainIdentity,check:()=>void):boolean{
362:     const expected=drainIdentity(identity);
363:     if(privateRead(file)!==undefined)return false;
364:     privateStat(lstatSync(journal),"directory");
365:     if(realpathSync(journal)!==journal)return false;
366:     for(const caller of ["canvas-lab","strata-caller"])if(privateRead(join(journal,"acquire-"+caller+".json"))!==undefined)return false;
367:     const proof=privateRead(join(journal,"graphics-handoff.json"));
368:     if(!record(proof)||proof.version!==1||!["initial-unloaded","unloaded"].includes(String(proof.state))||!sameDrain(expected,drainIdentity(proof.identity)))return false;
369:     for(const name of readdirSync(journal)){
370:         if(name==="graphics-handoff.json")continue;
371:         if(!name.endsWith(".json")||!idPattern.test(name.slice(0,-5)))return false;
372:         const r=privateRead(join(journal,name));
373:         if(!record(r)||r.version!==1||r.phase!=="released"||!record(r.lease)||!record(r.lease.metadata))return false;
374:         const l=readLeaseIdentity(r.lease,r.lease.metadata.caller as StrataCaller);
375:         if(name!==l.id+".json")return false;
376:     }
377:     if(proof.state==="initial-unloaded"){check();return true;}
378:     if(proof.state!=="unloaded"||!record(proof.lease)||!record(proof.lease.metadata))return false;
379:     const l=readLeaseIdentity(proof.lease,proof.lease.metadata.caller as StrataCaller);
380:     const r=privateRead(join(journal,l.id+".json"));
381:     check();
382:     return record(r)&&r.version===1&&r.phase==="released"&&sameLeaseIdentity(l,readLeaseIdentity(r.lease,l.metadata.caller));
383: }
384: 
385: /** Positive proof for an already owned graphics lease. Runtime contract
386:  * attestation must be supplied by the reviewed activation boundary. */
387: export async function verifyStrataGraphicsHandoff(options:{leaseFile:string;identity:DrainIdentity}):Promise<boolean>{
388:     const file=resolve(options.leaseFile),journal=file+".recovery";
389:     try{return await withStrataLeaseLock(file,async check=>verifiedHandoffLocked(file,journal,options.identity,check));}
390:     catch{return false;}
391: }
392: 
393: /** First migration only: called by an explicitly authorized deployment
394:  * procedure after BOTH old writers and the old controller are stopped and
395:  * reviewed fresh lazy instances started. verifyFreshStart is the deployment
396:  * authority, never a status-only inference. No clearing of existing evidence.
397:  * This API has no runtime/startup caller. */
398: export async function establishInitialStrataHandoff(options:{leaseFile:string;verifyFreshStart:()=>Promise<DrainIdentity>;assertEmptyHiveAndGpu:()=>Promise<void>}){
399:     const file=resolve(options.leaseFile),journal=file+".recovery";
400:     return withStrataLeaseLock(file,async check=>{
401:         privateDirectory(journal);
402:         if(privateRead(file)!==undefined||readdirSync(journal).length!==0)throw paused("旧资源证据仍存在，不能初始化");
403:         const identity=drainIdentity(await options.verifyFreshStart());
404:         await options.assertEmptyHiveAndGpu();
405:         const after=drainIdentity(await options.verifyFreshStart());
406:         if(!sameDrain(identity,after))throw paused("初始控制实例变化");
407:         check();privateWrite(join(journal,"graphics-handoff.json"),{version:1,state:"initial-unloaded",identity});
408:         return identity;
409:     });
410: }
411: 
412: /** Explicit OFFLINE epoch rotation only. The deployment authority must prove
413:  * the old controller and both old writers (including their children) have
414:  * terminated, and a different reviewed lazy controller has started. It must
415:  * keep new writers inactive for computation during this operation. This
416:  * function does not stop services, delete Hive leases, or guess POST finality.
417:  * Unknown acquire intents are NEVER archived by this route.
418:  */
419: export async function archiveStoppedStrataEpoch(options:{
420:     leaseFile:string;previous:DrainIdentity;
421:     verifyOldRuntimeStopped:()=>Promise<void>;
422:     ownerAlive:(identity:LeaseIdentity["metadata"])=>Promise<boolean>;
423:     verifyFreshStart:()=>Promise<DrainIdentity>;
424:     assertEmptyHiveAndGpu:()=>Promise<void>;
425: }){
426:     const file=resolve(options.leaseFile),journal=file+".recovery",old=drainIdentity(options.previous);
427:     return withStrataLeaseLock(file,async check=>{
428:         privateStat(lstatSync(journal),"directory");
429:         if(realpathSync(journal)!==journal)throw paused("恢复目录身份无效");
430:         const names=readdirSync(journal),owned:LeaseIdentity[]=[];
431:         if(!names.length)throw paused("没有待封存旧运行记录");
432:         for(const name of names){
433:             const v=privateRead(join(journal,name));
434:             if(name.startsWith("acquire-"))throw paused("未确认获取请求必须先由 Hive 对账，禁止封存");
435:             if(name==="graphics-handoff.json"){
436:                 if(!record(v)||v.version!==1||!["blocked","unloaded","initial-unloaded"].includes(String(v.state)))throw paused("旧交接记录无效");
437:                 if(v.state!=="blocked"&&!sameDrain(old,drainIdentity(v.identity)))throw paused("旧交接实例不匹配");
438:                 continue;
439:             }
440:             if(!idPattern.test(name.slice(0,-5))||!name.endsWith(".json")||!record(v)||v.version!==1||!["held","draining","barrier-intent","drained","release-intent","released"].includes(String(v.phase))||!record(v.lease)||!record(v.lease.metadata))throw paused("未知恢复记录，禁止封存");
441:             const l=readLeaseIdentity(v.lease,v.lease.metadata.caller as StrataCaller);
442:             if(name!==l.id+".json")throw paused("恢复记录身份不匹配");
443:             owned.push(l);
444:         }
445:         const raw=privateRead(file),p=raw===undefined?undefined:hookReceipt(raw);
446:         if(p&&!owned.some(l=>l.id===p.id&&l.owner===p.owner))throw paused("存在未知 Hook 凭据，禁止封存");
447:         const boundary=async()=>{
448:             await options.verifyOldRuntimeStopped();
449:             for(const l of owned)if(await options.ownerAlive(l.metadata))throw paused("旧租约所有者仍在运行");
450:             const fresh=drainIdentity(await options.verifyFreshStart());
451:             if(old.invocation===fresh.invocation||(old.bootId===fresh.bootId&&old.pid===fresh.pid&&old.pidStartTime===fresh.pidStartTime))throw paused("没有确认不同的控制实例");
452:             await options.assertEmptyHiveAndGpu();
453:             return fresh;
454:         };
455:         const fresh=await boundary();
456:         check();
457:         // Preserve evidence by rename; never unlink it. A partial crash
458:         // leaves an unrecognized record or missing proof, hence fails closed.
459:         const archive=journal+"-archive-"+randomUUID();
460:         privateWrite(join(journal,"offline-recovery.json"),{version:1,previous:old,next:fresh});
461:         if(p){renameSync(file,join(journal,"archived-hook-receipt.json"));syncDir(dirname(file));syncDir(journal);}
462:         renameSync(journal,archive);syncDir(dirname(journal));
463:         privateDirectory(journal);
464:         const after=await boundary();
465:         if(!sameDrain(fresh,after))throw paused("封存后运行边界发生变化");
466:         check();privateWrite(join(journal,"graphics-handoff.json"),{version:1,state:"initial-unloaded",identity:fresh});
467:         return {archive,identity:fresh};
468:     });
469: }

=== packages/server/src/models/strata-real-io.ts ===
20:     const {contract,caller}=options,request=options.request??fetch,gpu=options.gpu??createGpuAdmissionProbe(),ttl=options.ttlMs??1_200_000;
21:     const json=async(base:string,path:string,method="GET",body?:object,timeout=10_000,signal?:AbortSignal)=>{
22:         const budget=AbortSignal.timeout(timeout);
23:         const r=await request(base+path,{method,redirect:"error",signal:signal?AbortSignal.any([signal,budget]):budget,...(body?{headers:{"content-type":"application/json"},body:JSON.stringify(body)}:{})});
24:         const value=await r.json();
25:         if(!r.ok){
26:             const e=paused("本地资源接口 HTTP "+r.status);
27:             if(base===hive&&path==="/api/leases"&&method==="POST"&&r.status===409&&value?.code==="RESOURCE_BUSY")Object.assign(e,{definitelyNotAcquired:true});
28:             throw e;
29:         }
30:         return value;
31:     };
32:     const occupancy=async(signal?:AbortSignal)=>{
33:         const x=await json(hive,"/api/resources/occupancy","GET",undefined,10_000,signal);
34:         if(!x?.leases||typeof x.leases!=="object"||Array.isArray(x.leases))throw paused("Hive 占用不可确认");
35:         return x;
36:     };
37:     const protocolIO:LeaseProtocolIO={
38:         occupancy,
39:         heartbeat:(l,signal)=>json(hive,"/api/leases/"+encodeURIComponent(l.id)+"/heartbeat","POST",{ttlMs:ttl},10_000,signal),
40:         async deleteLease(l){await json(hive,"/api/leases/"+encodeURIComponent(l.id),"DELETE");}
41:     };
42:     const protocol=createStrataLeaseProtocol({leaseFile:options.leaseFile,caller,io:protocolIO,requireHandoffIdentity:contract.identity});
43:     const health=async():Promise<StrataHealth>=>{
44:         const x=await json(strata,"/health");
45:         if(x?.status!=="ok"||x.service!=="strata"||x.model!==contract.model||typeof x.loaded!=="boolean"||x.image_generation!==false)throw paused("Strata 健康/模型身份不可确认");
46:         return x;
47:     };
48:     const drain=createStrataDrainBarrier({endpoint:strata,model:contract.model,identity:contract.identity,assertGpuIdle:gpu.assertGpuIdle,request});
49:     const io:StrataLifecycleIO={
50:         async acquire(r,ttlMs){
51:             // Contract verified under acquire lock before durable intent. No
52:             // side-effect on contract failure or uncertain prior handoff.
53:             await contract.identity();
54:             return json(hive,"/api/leases","POST",{...r,kind:"job",ttlMs});
55:         },
56:         async listLeases(){return Object.values((await occupancy()).leases);},
57:         async processIdentity(){const p=await linuxProcessIdentity(process.pid);if(!p)throw paused("调用进程身份不可确认");return p;},
58:         ownerAlive:linuxOwnerAlive,health,
59:         async assertBackendIdle(){
60:             // Only a preflight/busy check. Final cleanup MUST use the FIFO
61:             // barrier; protocol refuses held-lease release in activated mode.
62:             await contract.identity();
63:             const x=await json(strata,"/status");
64:             if(x?.busy!==false||x.queued!==0)throw paused("Strata 后端仍忙或状态未知");
65:         },
66:         async assertGpuIdle(){await gpu.assertStrataAdmission();},
67:         assertStrataGpuOnly:gpu.assertStrataGpuOnly,
68:         assertNoStrataGpuProcess:gpu.assertNoStrataGpuProcess,
69:         async load(signal){
70:             await contract.identity();signal.throwIfAborted();
71:             const x=await json(strata,"/load","POST",{},300_000,signal);
72:             if(x?.status!=="loaded"||!(await health()).loaded)throw paused("Strata 加载未确认");
73:             await contract.identity();
74:         },
75:         async unload(){throw paused("真实 Strata 卸载仅允许经共享 FIFO 屏障");},
76:         drain
77:     };
78:     const gate=createStrataExecutionGate(io,{caller,model:contract.model,protocol,resident:options.resident,ttlMs:ttl,heartbeatMs:options.heartbeatMs});
79:     return {gate,protocol,io,recover:()=>recoverStaleStrataLeases(io,{caller,model:contract.model,protocol})};
80: }
81: /** Same predicate for native Comfy and Tela. Caller must already hold the
82:  * exclusive graphics lease. Only explicit trusted activation may enable it. */
83: export function createStrataTransitionVerifier(contract:Contract,leaseFile:string){
84:     return async(service:ServiceIdentity,health:unknown)=>{
85:         try{
86:             const h=health as {status?:unknown;service?:unknown;model?:unknown;loaded?:unknown;image_generation?:unknown};
87:             if(h?.status!=="ok"||h.service!=="strata"||h.model!==contract.model||h.loaded!==false||h.image_generation!==false)return false;
88:             const identity=await contract.forGraphics(service);
89:             if(!await verifyStrataGraphicsHandoff({leaseFile,identity}))return false;

=== comfyui-gateway/src/hive-execution-gate.js ===
125:   async function submit(base,workflow,send,{clientId,requestId}={}){
126:     const r=context.getStore();
127:     if(!r)throw error("hive_missing_run");
128:     if(typeof clientId!=="string"||!clientId)throw error("hive_missing_client_id");
129:     if(r.inFlight||r.freeInFlight||r.record.attempts.some(a=>a.state!=="terminal")||r.record.state==="reconcile")throw error("hive_unresolved_submit");
130:     if(r.record.attempts.length>=r.record.maxPrompts)throw error("hive_prompt_budget");
131:     r.inFlight=true;
132:     try{
133:       await acquire(r);await twoIdle(r,base);await verify(r,base);
134:       const attempt={ordinal:r.record.attempts.length+1,state:"intent",clientId,requestId:requestId||null,intentAt:new Date(now()).toISOString(),workflowSha256:graphHash(workflow),graphHashVersion:2};
135:       // Only the explicitly configured current ComfyUI protocol supports
136:       // client-assigned IDs and echoed extra_data receipts. Old journals and
137:       // legacy fixtures keep exact graph matching, with no automatic upgrade.
138:       const contract=typeof provider.submissionContractFor==="function"
139:         ?await provider.submissionContractFor(r.record.instance)
140:         :provider.submissionContract;
141:       if(typeof provider.submissionContractFor==="function"&&contract!=="comfy-receipt-v1")throw error("hive_submission_contract_unverified");
142:       if(contract==="comfy-receipt-v1"){
143:         attempt.graphHashVersion=3;
144:         attempt.expectedPromptId=randomUUID();
145:         attempt.receipt={version:1,nonce:randomUUID(),requestGraphSha256:attempt.workflowSha256};
146:       }
147:       // New compute admission is deliberately separate from verify(), which
148:       // also protects cancel/free/receipt reconciliation/release. A denied
149:       // preflight is not an ambiguous submission: no intent was sent.
150:       if(typeof provider.verifyGpuAdmission==="function"){
151:         await verify(r,base);
152:         if(await provider.verifyGpuAdmission(r.lease) !== true)throw error("hive_gpu_admission_unverified");
153:         await verify(r,base);
154:       }
155:       r.record.attempts.push(attempt);persist(r);
156:       try{
157:         await verify(r,base);
158:         const result=await send(attempt.receipt?{prompt_id:attempt.expectedPromptId,extra_data:{canvas_lab_gateway_receipt:structuredClone(attempt.receipt)}}:undefined);
159:         if(typeof result?.promptId!=="string"||!result.promptId||prompts.has(result.promptId)||(attempt.expectedPromptId&&result.promptId!==attempt.expectedPromptId))throw error("hive_missing_or_duplicate_prompt");
160:         attempt.promptId=result.promptId;attempt.state="submitted";prompts.set(result.promptId,{r,attempt});persist(r);
161:         return result;
162:       }catch(e){
163:         attempt.state="unknown";r.record.state="reconcile";r.record.reason=e.code||String(e);persist(r);throw e;
164:       }
165:     }finally{r.inFlight=false;}
166:   }
167:   function matchingHistory(a,id,h){
168:     const p=h?.prompt;
169:     if(!Array.isArray(p)||p[1]!==id||p[3]?.client_id!==a.clientId||!p[2]||typeof p[2]!=="object"||Array.isArray(p[2]))return false;
170:     if(a.graphHashVersion===3){
171:       const receipt=p[3]?.canvas_lab_gateway_receipt;
172:       // The receipt establishes provenance at the trusted instance, not
280:     const records=journal.unresolved();
281:     if(records.length!==1)throw error("hive_reconcile_ambiguous");
282:     const record=records[0];
283:     if(record.baseUrl!==baseUrl||!record.instance||record.freeIntent)throw error("hive_reconcile_unproven");
284:     const r=active||{record,lease:record.leaseId?{id:record.leaseId}:null,closed:true};
285:     if(r.record.id!==record.id)throw error("hive_reconcile_ambiguous");
286:     acquiring=true;
287:     try{
288:       if(await provider.instance()!==record.instance)throw error("hive_wrong_instance");
289:       if(!r.lease){
290:         if(record.attempts.length||typeof provider.findOwned!=="function")throw error("hive_reconcile_unproven");
291:         const leases=await provider.findOwned(record.owner);
292:         if(!Array.isArray(leases)||leases.length!==1)throw error("hive_reconcile_unproven");
293:         r.lease=leases[0];r.record.leaseId=r.lease.id;persist(r);
294:       }
295:       const missing=!(await provider.lookup(r.lease.id));
296:       if(missing&&!record.releaseRequested)throw error("hive_invalid_lease");
297:       if(!missing)await verify(r,baseUrl,{recovery:true});
298:       const history=await provider.historyAll();
299:       if(!history||typeof history!=="object"||Array.isArray(history))throw error("hive_reconcile_unproven");
300:       for(const a of r.record.attempts){
301:         const matches=Object.entries(history).filter(([,h])=>h?.prompt?.[3]?.client_id===a.clientId);
302:         if(matches.length!==1||!matchingHistory(a,...matches[0])||!terminal(matches[0][1])||(a.promptId&&a.promptId!==matches[0][0]))throw error("hive_reconcile_unproven");
303:         const [id,h]=matches[0];
304:         rememberAcceptedGraph(a,h.prompt);
305:         a.promptId=id;a.state="terminal";a.terminalStatus=h.status;
306:         a.historySha256=createHash("sha256").update(JSON.stringify(h)).digest("hex");
307:       }
308:       // A durable release intent plus exact terminal evidence and authoritative
309:       // absence can settle a lost DELETE response, without issuing a second DELETE.
310:       if(missing){
311:         r.finished=true;clearInterval(r.timer);
312:         while(r.beating)await delay(5);
313:         for(let i=0;i<2;i++){
314:           if(await provider.instance()!==record.instance||!idle(await provider.queue())||await provider.lookup(r.lease.id))throw error("hive_reconcile_unproven");
315:           if(i===0)await delay(idleGapMs);
316:         }
317:       }else{
318:         r.fault=false;
319:         await twoIdle(r,baseUrl);
320:         r.record.state="release_intent";r.record.releaseRequested=true;persist(r);
321:         r.finished=true;clearInterval(r.timer);
322:         while(r.beating)await delay(5);
323:         await verify(r,baseUrl);
324:         await provider.release(r.lease.id);
325:         if(await provider.lookup(r.lease.id))throw error("hive_release_unconfirmed");
326:       }
327:       r.record.state="released";persist(r);active=null;
328:       for(const a of r.record.attempts)if(a.promptId)prompts.delete(a.promptId);
329:       return {id:r.record.id,state:"released"};
330:     }catch(e){r.record.state="reconcile";r.record.reason=e.code||String(e);persist(r);throw e;}
331:     finally{acquiring=false;}
332:   }
333:   // Fresh process recovery under the standalone journal flock. Keep the
334:   // original *valid* lease alive; never acquire, submit, cancel or replay work.
335:   // Absence of a prompt in a snapshot is not evidence it was never accepted.
336:   async function recoverInFlight({signal,onStatus=()=>{},pollMs=5000}={}){
337:     if(!provider||!journal||typeof provider.historyAll!=="function")throw blocked();
338:     if(active||acquiring)throw error("hive_unresolved_or_busy");
339:     const records=journal.unresolved();
340:     if(!records.length)return {state:"clean"};
341:     if(records.length!==1)throw error("hive_reconcile_ambiguous");
342:     let record=records[0];
343:     if(record.baseUrl!==baseUrl||!Array.isArray(record.attempts))throw error("hive_reconcile_unproven");
344:     // acquire() durably advances to acquire_intent *before* sending the
345:     // request. The exact pre-intent crash cannot have acquired any lease.
346:     if(record.state==="acquiring"&&!record.leaseId&&!record.attempts.length&&!record.freeIntent&&!record.releaseRequested){
347:       record.state="released";record.reason="pre_acquire_intent_crash";journal.write(record);
348:       return {id:record.id,state:"released"};
349:     }
350:     if(!record.instance||record.freeIntent||record.attempts.some(a=>!a.clientId||!a.workflowSha256))throw error("hive_reconcile_unproven");
351:     if(new Set(record.attempts.map(a=>a.clientId)).size!==record.attempts.length)throw error("hive_reconcile_ambiguous");
352:     if(!record.leaseId&&record.attempts.length)throw error("hive_reconcile_unproven");
353:     const r={record,lease:record.leaseId?{id:record.leaseId}:null,closed:true};
354:     acquiring=true;
355:     let lastState="";
356:     function status(state){
357:       if(state!==lastState){lastState=state;onStatus({id:record.id,state});}
358:     }
359:     const fatal=e=>["hive_invalid_lease","hive_wrong_instance","hive_gate_unavailable","hive_reconcile_ambiguous"].includes(e?.code);
360:     async function retryReconcile(){

=== packages/server/src/models/tela-lifecycle.ts ===
65:     const s=await state(unit);
66:     if(s.ActiveState!=="active" || !s.ControlGroup)return false;
67:     const pids=[...new Set([...String(await sockets("18765")).matchAll(/pid=(\d+)/g)].map(m=>m[1]))];
68:     return pids.length===1 && (await readFile("/proc/"+pids[0]+"/cgroup","utf8")).split("\n").some(v=>v.endsWith(":"+s.ControlGroup));
69: }
70: export type TelaLifecycle = {
71:     acquire(owner:string):Promise<Lease>;
72:     check(lease:Lease):Promise<void>;
73:     renew(lease:Lease):Promise<void>;
74:     release(lease:Lease):Promise<void>;
75:     ensureNoTela():Promise<void>;
76:     admitCompute(allowed?:GraphicsTarget):Promise<void>;
77:     stopComfy(beforeStop?:()=>Promise<void>):Promise<void>;
78:     gpuIdle():Promise<void>;
79:     start(args:string[],log:string,beforeStart?:()=>Promise<void>):Promise<void>;
80:     ready(signal:AbortSignal):Promise<void>;
81:     render: (...args:[...Parameters<TelaDriver>,beforeRender?:()=>Promise<void>])=>ReturnType<TelaDriver>;
82:     stop(beforeStop?:()=>Promise<void>):Promise<void>;
83: };
84: /** One execution lease owns a bounded systemd service. A process crash cannot
85:  * leave an indefinitely running service after the lease TTL. No auto fallback. */
86: export function createTelaDriver(io:TelaLifecycle):TelaDriver{
87:     let busy=false;
88:     return async (profile,input,signal,progress)=>{
89:         if(busy)throw new ModelExecutionError("MODEL_BUSY","Tela 正在执行");
90:         busy=true;
91:         let lease:Lease|undefined, started=false, confirmed=false;
92:         const abort=new AbortController();
93:         const combined=AbortSignal.any([signal,abort.signal]);
94:         let heartbeat:ReturnType<typeof setInterval>|undefined;
95:         let renewing:Promise<void>|undefined;
96:         try{
97:             combined.throwIfAborted();
98:             await io.ensureNoTela();
99:             lease=await io.acquire("canvas-lab-tela-"+randomUUID());
100:             await io.check(lease);
101:             heartbeat=setInterval(()=>{
102:                 if(renewing)return;
103:                 renewing=io.renew(lease!).then(()=>io.check(lease!)).catch(e=>{abort.abort(e);}).finally(()=>{renewing=undefined;});
104:             },30_000);
105:             await io.ensureNoTela();
106:             await io.admitCompute("comfy");
107:             await io.check(lease);
108:             combined.throwIfAborted();
109:             await io.stopComfy(()=>io.check(lease!));
110:             await io.gpuIdle();
111:             await io.admitCompute();
112:             await io.check(lease);
113:             combined.throwIfAborted();
114:             // Record intent before systemd launch; a lost response still requires stop.
115:             started=true;
116:             await io.start(telaServeArgs(profile),join(dirname(input.out),"tela-server.log"),()=>io.check(lease!));
117:             await io.ready(combined);
118:             await io.admitCompute("tela");
119:             await io.check(lease);
120:             combined.throwIfAborted();
121:             progress({phase:"sampling"});
122:             return await io.render(profile,input,combined,progress,()=>io.check(lease!));
123:         }catch(error){
124:             if(signal.aborted)throw new ModelExecutionError("MODEL_TASK_CANCELLED","Tela 已终止");
125:             throw error;
126:         }finally{
127:             try{
128:                 if(started){await io.check(lease!);await io.stop(()=>io.check(lease!));await io.gpuIdle();confirmed=true;}
129:                 else confirmed=true;
130:                 if(heartbeat)clearInterval(heartbeat);
131:                 await renewing;
132:                 if(lease&&confirmed){await io.check(lease);await io.release(lease);}
133:             }finally{
134:                 if(heartbeat)clearInterval(heartbeat);
135:                 busy=false;
136:             }
137:         }
138:     };
139: }
140: export function realTelaLifecycle(verifyStrataTransitionIdle?:StrataVerifier):TelaLifecycle{
141:     const graphicsAdmission=createGpuAdmissionProbe({verifyStrataTransitionIdle});
142:     const protocol=new TelaProtocol(endpoint);
143:     return {
144:         async acquire(owner){
145:             return verifyLease(await hive("/api/leases","POST",{owner,resources:["gpu:0"],kind:"job",ttlMs,metadata:{pid:process.pid,serviceId:"tela",caller:"canvas-lab"}}),owner);
146:         },
147:         async check(l){await verifyExclusiveGraphicsLease(l);},
148:         async renew(l){verifyLease(await hive("/api/leases/"+l.id+"/heartbeat","POST",{ttlMs}),l.owner);},
149:         async release(l){await hive("/api/leases/"+l.id,"DELETE");if((await hive("/api/resources/occupancy")).leases?.[l.id])throw paused("Hive 租约释放未确认");},
150:         ensureNoTela:noTela,stopComfy,gpuIdle:noGpuProcess,
151:         async admitCompute(allowed){await graphicsAdmission.assertGraphics("tela",allowed);},
152:         async start(args,log,beforeStart){
153:             await writeFile(log,"",{flag:"wx",mode:0o600});
154:             await beforeStart?.();
155:             await command("/usr/bin/systemd-run",["--user","--unit="+unit,"--collect","--property=RuntimeMaxSec=900s","--property=TimeoutStopSec=20s","--property=KillMode=control-group","--property=StandardOutput=append:"+log,"--property=StandardError=inherit","--setenv=CUDA_VISIBLE_DEVICES="+gpu,"--setenv=PATH=/home/sean/.local/bin:/usr/bin:/bin",join(telaRoot,"install-v0.5.19/bin/tela"),...args]);
156:         },
157:         async ready(signal){
158:             for(let i=0;i<300;i++){
159:                 signal.throwIfAborted();
160:                 if(stopped(await state(unit)))throw paused("Tela 启动失败");
161:                 if(await listenerOwned().catch(()=>false)){
162:                     const h=await protocol.health(AbortSignal.any([signal,AbortSignal.timeout(3000)])).catch(()=>undefined);
163:                     if(h?.ready&&h.gpu.includes("4090"))return;
164:                 }
165:                 await delay(1000,undefined,{signal});
166:             }
167:             throw paused("Tela 启动超时");
168:         },
169:         async render(profile,input,signal,progress,beforeRender){
170:             if(!await listenerOwned() || !stopped(await state(comfy)) || await sockets("8188"))throw paused("Tela 与 ComfyUI 互斥条件不成立");
171:             const log=join(dirname(input.out),"tela-server.log");
172:             let position=(await readFile(log,"utf8")).length,tail="",windowed=false;
173:             let reading=Promise.resolve();
174:             const poll=()=>{
175:                 reading=reading.then(async()=>{
176:                     const data=await readFile(log,"utf8");
177:                     const lines=(tail+data.slice(position)).split("\n");position=data.length;tail=lines.pop()??"";
178:                     for(const line of lines){if(/context_window|window_step|auto.window/i.test(line))windowed=true;const p=telaLogProgress(line);if(p)progress(p);}
179:                 }).catch(()=>{});
180:             };
181:             const timer=setInterval(poll,500);
182:             try{
183:                 await beforeRender?.();signal.throwIfAborted();
184:                 const result=await protocol.render({...input,refs:input.refs.map(ref=>ref+":0.34mp")},signal,progress);
185:                 poll();await reading;
186:                 progress({phase:"downloading"});
187:                 if(windowed!==(profile.mode==="window"))throw paused("Tela 实际窗口模式与冻结配置不符");
188:                 return result;
189:             }finally{clearInterval(timer);await reading;}
190:         },
191:         async stop(beforeStop){
192:             if(!stopped(await state(unit))){await beforeStop?.();await systemctl("stop",unit);}
193:             if(!stopped(await state(unit)) || await sockets("18765"))throw paused("Tela 进程终态无法确认，不释放租约");
194:         },
195:     };
196: }
197: 
198: async function verifyExclusiveGraphicsLease(lease:Lease){
199:     const v=await hive("/api/resources/occupancy");
200:     if(!v.leases||typeof v.leases!=="object"||Array.isArray(v.leases))throw paused("Hive 状态不可确认");
201:     const current=verifyLease(v.leases[lease.id],lease.owner);
202:     if(current.id!==lease.id||Object.values(v.leases).some(l=>!l||typeof l!=="object"||!Array.isArray((l as Lease).resources)))throw paused("Hive 租约身份不可确认");
203:     const active=(Object.values(v.leases) as Lease[]).filter(l=>l.resources.some(r=>r==="gpu:0"||r==="gpu:exclusive"));
204:     if(active.length!==1||active[0].id!==lease.id)throw paused("Hive GPU 独占租约无法确认");
205: }
206: /** Hive owns resource truth. Service state and global GPU memory are independent. */
207: export async function readHiveGpuOccupancy():Promise<"free"|"busy"|"unavailable">{
208:     try {
209:         const v=await hive("/api/resources/occupancy");
210:         if(!v.leases||typeof v.leases!=="object"||Array.isArray(v.leases))return "unavailable";
211:         const leases=Object.values(v.leases) as {resources?:string[]}[];
212:         return leases.some(l=>l.resources?.some(r=>r==="gpu:0"||r==="gpu:exclusive"))?"busy":"free";
213:     }catch{return "unavailable";}
214: }
215: export async function admitTela(){
216:     const occupancy=await readHiveGpuOccupancy();
217:     if(occupancy!=="free")throw new ModelExecutionError(occupancy==="busy"?"MODEL_BUSY":"MODEL_UNAVAILABLE",occupancy==="busy"?"Hive GPU 已被占用":"Hive 资源状态不可用");

=== packages/server/src/models/strata-runtime-contract.ts ===
80:         if(service.state!=="running")throw paused();
81:         const i=await identity();
82:         if(i.invocation!==service.invocation||i.pid!==service.main.pid||i.bootId!==service.main.boot||i.pidStartTime!==service.main.start||service.listener.pid!==i.pid)throw paused();
83:         return i;
84:     }};
85: }
86: const exec=promisify(execFile);
87: export function realStrataRuntimeIO(request:typeof fetch=fetch):RuntimeIO{
88:     const probe=createGpuAdmissionProbe();
89:     const json=async(path:string)=>{
90:         const r=await request("http://127.0.0.1:8083"+path,{redirect:"error",signal:AbortSignal.timeout(3000)});
91:         if(!r.ok)throw paused();return r.json();
92:     };
93:     const fields=async(unit:string,names:string[])=>{
94:         const raw=(await exec("/usr/bin/systemctl",["--user","show",unit,...names.flatMap(k=>["-p",k])],{timeout:5000,encoding:"utf8"})).stdout;
95:         const entries=raw.trim().split("\n").map(s=>{const i=s.indexOf("=");return [s.slice(0,i),s.slice(i+1)];});
96:         if(entries.some(([k])=>!names.includes(k))||new Set(entries.map(([k])=>k)).size!==names.length)throw paused();
97:         return Object.fromEntries(entries);
98:     };
99:     const piService=()=>fields(units[1],["ActiveState","SubState","MainPID","ControlGroup","InvocationID","NeedDaemonReload","LoadState","KillMode","TriggeredBy"]);
100:     const piSocket=()=>fields("strata-caller.socket",["ActiveState","SubState","NeedDaemonReload","LoadState","Triggers"]);
101:     const unitDigest=async()=>digest((await exec("/usr/bin/systemctl",["--user","cat",units[1],"strata-caller.socket"],{timeout:5000,encoding:"utf8",maxBuffer:1024*1024})).stdout);
102:     const runtime:RuntimeIO={
103:         async piLaunch(){
104:             const a=await piService(),sock=await piSocket(),hash=await unitDigest();
105:             if(a.LoadState!=="loaded"||a.NeedDaemonReload!=="no"||!["control-group","mixed"].includes(a.KillMode)||a.TriggeredBy!=="strata-caller.socket"||sock.LoadState!=="loaded"||sock.NeedDaemonReload!=="no"||sock.ActiveState!=="active"||!["listening","running"].includes(sock.SubState)||sock.Triggers!==units[1])throw paused();
106:             let result:PiLaunchObservation;
107:             if(a.ActiveState==="inactive"&&a.SubState==="dead"&&a.MainPID==="0"&&!a.ControlGroup&&sock.SubState==="listening")result={unitSha256:hash,state:"stopped"};
108:             else if(a.ActiveState==="active"&&a.SubState==="running"){
109:                 const i=await runtime.instance(units[1]);
110:                 if(i.pid!==Number(a.MainPID)||i.invocation!==a.InvocationID)throw paused();
111:                 result={unitSha256:hash,state:"running",instance:i};
112:             }else throw paused();
113:             if(JSON.stringify(a)!==JSON.stringify(await piService())||JSON.stringify(sock)!==JSON.stringify(await piSocket())||hash!==await unitDigest())throw paused();
114:             return result;
115:         },
116:         async instance(unit){
117:             const raw=(await exec("/usr/bin/systemctl",["--user","show",unit,"-p","ActiveState","-p","MainPID","-p","InvocationID","-p","ControlGroup"],{timeout:5000,encoding:"utf8"})).stdout;
118:             const f=Object.fromEntries(raw.trim().split("\n").map(s=>{const i=s.indexOf("=");return [s.slice(0,i),s.slice(i+1)];}));
119:             const pid=Number(f.MainPID);
120:             if(f.ActiveState!=="active"||!Number.isSafeInteger(pid)||pid<=0||!hex(f.InvocationID,32)||!f.ControlGroup?.startsWith("/"))throw paused();
121:             const first=await linuxProcessIdentity(pid);
122:             const cgroup=await readFile("/proc/"+pid+"/cgroup","utf8"),cmdline=await readFile("/proc/"+pid+"/cmdline");
123:             const second=await linuxProcessIdentity(pid);
124:             if(!first||!second||first.bootId!==second.bootId||first.pidStartTime!==second.pidStartTime||!cgroup.split("\n").some(s=>s==="0::"+f.ControlGroup))throw paused();
125:             if(unit===units[0]){
126:                 const s=await probe.unit("strata");
127:                 if(s.state!=="running"||s.invocation!==f.InvocationID||s.main.pid!==pid||s.listener.pid!==pid||s.main.start!==first.pidStartTime||s.main.boot!==first.bootId)throw paused();
128:             }
129:             return {...first,invocation:f.InvocationID,cmdlineSha256:digest(cmdline)};
130:         },
131:         async artifact(path){
132:             const s=await lstat(path);
133:             if(!s.isFile()||s.isSymbolicLink()||await realpath(path)!==path)throw paused();
134:             return readFile(path);
135:         },
136:         health:()=>json("/health"),status:()=>json("/v1/status")
137:     };
138:     return runtime;
139: }
140: 
141: /** Read only a private explicit deployment receipt. This does not issue one.

=== scripts/strata-caller/server.mjs ===
122:   try{
123:     if(await caller.reconcile())console.log("external unload reconciled: lease released");
124:     lastFault="";
125:     if(!connections&&!pending.size&&!caller.busy()&&!caller.localState().leaseId)await shutdown("no resident backend");
126:   }catch(e){
127:     const message=String(e.message||e);
128:     if(message!==lastFault){console.error("idle reconciliation refused:",message);lastFault=message}
129:   }finally{polling=false}
130: },5000);
131: async function shutdown(reason){
132:   if(stopping)return;
133:   stopping=true;clearInterval(timer);stop.abort(Error(reason));server.close();
134:   await Promise.allSettled([...pending]);
135:   while(caller.busy())await delay(100);
136:   if(caller.localState().leaseId){
137:     try{await caller.unload()}catch(e){console.error("shutdown cleanup not confirmed",String(e.message||e));process.exitCode=1}
138:   }
139:   console.log("caller exit",reason,caller.localState().state);
140: }
141: for(const s of ["SIGTERM","SIGINT"])process.once(s,()=>void shutdown(s));

=== scripts/strata-caller/README.md ===
25: ```
26: Missing/invalid receipt denies running Strata handoff. Do not create a receipt
27: at host startup. Actual Canvas Strata execution is disabled until the approved
28: routing and activation integration. Preserve existing native paths until C5.
29: 
30: ## Cutover and recovery boundaries
31: 1. Require separate approval. Quiesce work and stop accepting requests,
32:    including the old socket before its service. Let existing owners release
33:    through their own protocol; never steal a lease. Verify empty GPU and Hive.
34: 2. Stop both old writers and old controller, verify old process incarnations
35:    and children are gone. Preserve original receipts, journals, bundle, unit
36:    configuration, runtime data and immutable release rollback evidence.
37: 3. Install reviewed fixed artifacts/units; start fresh lazy Strata and native
38:    host with compute disabled. PI socket may be listening with service absent.
39:    Verify the actual loaded launch contract and complete manifest, then issue
40:    the private v2 receipt as an explicit deployment operation. The receipt
41:    includes the expected PI command line digest from the reviewed launcher,
42:    not an arbitrary future PID. Verify old writers are no longer callable.
43: 4. Only then establish initial handoff with the approved initializer while
44:    no GPU lease, pointer or prior journal exists. Verify before permitting
45:    new tasks. Any failure keeps new compute disabled.
46: 5. For a known prior epoch with unknown unload ACK or stale lease evidence,
47:    archiveStoppedStrataEpoch is an explicit offline operation: prove the old
48:    runtime and old lease owners ended, a different reviewed controller is
49:    running, all GPU/Hive resources are empty, and compute is quiesced.
50:    It preserves the old journal/pointer and establishes a new boundary.
51:    It cannot stop services or delete Hive leases. A pending acquire intent
52:    remains blocked until authoritative Hive acceptance/nonacceptance is
53:    established; a timeout or an empty occupancy sample is insufficient.
54:    Partial rotation failures stay blocked. No automatic force-clear.
55: 6. Rollback is another separately approved quiescent cutover: stop new
56:    writers/socket, revoke activation, preserve evidence, verify no outstanding
57:    operations or leases, then restore the exact previous immutable launcher
58:    and compatible resource state. Never run both versions concurrently.
59:    Do not roll back user-created data. Actual recovery and deployment receipts
60:    are not produced by this package; production procedure must be independently
61:    reviewed and explicitly authorized. Revalidate after a controller or
62:    Canvas host restart; do not assume the old receipt is still valid.

=== scripts/strata-caller/build-gate.sh ===
1: #!/bin/bash
2: # Offline candidate packaging. No installation, systemd or GPU operations.
3: set -euo pipefail
4: umask 077
5: test "$#" -eq 3 || { echo "usage: build-gate.sh <repo> <full-reviewed-SHA> <new-output-dir>" >&2; exit 2; }
6: repo=$(realpath "$1"); rev=$2; out=$(realpath -m "$3")
7: [[ $rev =~ ^[0-9a-f]{40}$ ]] && test "$(git -C "$repo" rev-parse "$rev^{commit}")" = "$rev"
8: test ! -e "$out"
9: mkdir -m700 "$out"
10: tmp=$(mktemp -d)
11: trap 'rm -rf -- "$tmp"' EXIT
12: cd "$tmp"
13: git -C "$repo" archive "$rev" packages/server/src/models/strata-runtime-contract.ts packages/server/src/models/strata-real-io.ts packages/server/src/models/strata-lease-protocol.ts packages/server/src/models/strata-lifecycle.ts packages/server/src/models/strata-drain-barrier.ts packages/shared/src/model-http.ts comfyui-gateway/src/gpu-admission.js scripts/strata-before-load.mjs scripts/strata-caller/{server,controller}.mjs | tar -xf -
14: find packages comfyui-gateway scripts -type f -print0 | sort -z | xargs -0 sha256sum > "$out/SOURCE-SHA256SUMS"
15: mkdir -p node_modules/@infinite-canvas/shared/src
16: cp packages/shared/src/model-http.ts node_modules/@infinite-canvas/shared/src/
17: printf '%s\n' '{"type":"module","exports":{"./*":"./src/*.ts"}}' > node_modules/@infinite-canvas/shared/package.json
18: cp -aL "$repo/packages/shared/node_modules/zod" node_modules/zod
19: test "$(node -p "require('./node_modules/zod/package.json').version")" = 3.25.76
20: printf '%s\n' 'export * from "./packages/server/src/models/strata-runtime-contract.ts";' 'export * from "./packages/server/src/models/strata-real-io.ts";' 'export * from "./packages/server/src/models/strata-lease-protocol.ts";' > entry.ts
21: mkdir -m700 "$out/.build"
