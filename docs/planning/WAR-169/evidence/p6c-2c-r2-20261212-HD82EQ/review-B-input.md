Independent code review WAR-169 C2c-R2 frozen Git 39308f7e1f8a23e528d12e38085be30f838562d4, base 0d7064a. Review ONLY assigned scope from supplied original files, no tools, commands, delegation or writes. Context: personal local Canvas and native PI share one RTX4090 Hive exclusive resource; one canonical lifecycle, no new controller; strict existing v1 before_load Hook, Strata control 0.1.78 single FIFO, CPU vision, lazy. POST /unload nonblocking FIFO returns 409 busy or 200 unloaded/not loaded; health/status alone not terminal. Production legacy PI still running, no real activation; approved future coordinated deployment only. Candidate tests latest resource 164/164, prior base104/104, TypeScript three pre-existing diagnostics. Previous P1 fixes independent watchdog and no late permit publication, reconcile absent dead-owner release-intent. Tests are mock/controlled not production. Identify concrete P0/P1 safety or normal usability bugs and P2 separately, cite file/function and exact sequence, propose smallest fix and regression. Distinguish candidate logic, explicit deployment prerequisites and genuine production blockers; avoid speculative issues or architecture expansion. Return ACCEPT / TARGETED-REVISION / BLOCK / UNKNOWN, max 650 words. Do not claim production acceptance.
Assigned scope B: Graphics compute admission, actual service and GPU identity, lease revalidation, prompt receipt and recovery, separate cleanup; preserve Tela API behavior and default disabled activation

===== comfyui-gateway/src/gpu-admission.js =====
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {readFile} from "node:fs/promises";
const exec=promisify(execFile);
const gpu="GPU-96dab581-460c-8495-1f64-3edb36b3af91";
const units={strata:{name:"strata-qwen4-512k.service",port:8083},comfy:{name:"comfyui.service",port:8188},tela:{name:"canvas-lab-tela.service",port:18765}};
const deny=()=>Object.assign(Error("GPU service or execution state not verified"),{code:"hive_gpu_admission_unverified"});
const record=v=>v&&typeof v==="object"&&!Array.isArray(v);
const positive=v=>typeof v==="string"&&/^\d+$/.test(v)&&Number.isSafeInteger(Number(v))&&Number(v)>0;
const groupMember=(actual,expected)=>actual===expected||actual.startsWith(expected+"/");
export function parseGpuPids(raw){
 const lines=String(raw).trim().split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(lines.some(s=>!positive(s)))throw deny();
 return [...new Set(lines.map(Number))].sort((a,b)=>a-b);
}
function parseFields(raw){
 const fields={};
 for(const line of String(raw).trim().split("\n")){
  const i=line.indexOf("=");if(i<1)throw deny();
  const key=line.slice(0,i);if(Object.hasOwn(fields,key))throw deny();fields[key]=line.slice(i+1);
 }
 return fields;
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function createGpuAdmissionProbe({execute=exec,readText=p=>readFile(p,"utf8"),request=fetch,
 // A healthy unloaded server is necessary but not sufficient when a previous
 // control request may still be in flight. Explicit attestation is required.
 verifyStrataTransitionIdle=async()=>false}={}){
 const command=async(file,args)=>String((await execute(file,args,{timeout:5000,encoding:"utf8"})).stdout).trim();
 async function processIdentity(pid){
  if(!positive(String(pid)))throw deny();
  const [raw,cgroup,boot]=await Promise.all([readText("/proc/"+pid+"/stat"),readText("/proc/"+pid+"/cgroup"),readText("/proc/sys/kernel/random/boot_id")]);
  const close=raw.lastIndexOf(")"),start=raw.slice(close+1).trim().split(/\s+/)[19];
  const groups=String(cgroup).trim().split("\n").filter(s=>s.startsWith("0::")).map(s=>s.slice(3));
  if(close<0||raw.slice(0,raw.indexOf(" "))!==String(pid)||!/^\d+$/.test(start??"")||groups.length!==1||!groups[0].startsWith("/")||! /^[a-f0-9-]{36}$/i.test(boot.trim()))throw deny();
  return {pid:Number(pid),start,boot:boot.trim(),group:groups[0]};
 }
 async function unit(key){
  const spec=units[key];if(!spec)throw deny();
  const f=parseFields(await command("/usr/bin/systemctl",["--user","show",spec.name,"-p","ActiveState","-p","MainPID","-p","ControlGroup","-p","InvocationID"]));
  const sockets=await command("/usr/bin/ss",["-H","-ltnp","sport","=",":"+spec.port]);
  if(["inactive","failed"].includes(f.ActiveState)&&f.MainPID==="0"&&!sockets&&!f.ControlGroup)return {state:"stopped"};
  if(f.ActiveState!=="active"||!positive(f.MainPID)||!f.ControlGroup?.startsWith("/")||! /^[a-f0-9]{32}$/i.test(f.InvocationID)||!sockets)throw deny();
  const pids=[...new Set([...sockets.matchAll(/pid=(\d+)/g)].map(m=>m[1]))];
  if(pids.length!==1||sockets.split("\n").some(s=>!s.includes("pid="+pids[0]+",")))throw deny();
  const main=await processIdentity(Number(f.MainPID)),listener=await processIdentity(Number(pids[0]));
  if(!groupMember(main.group,f.ControlGroup)||!groupMember(listener.group,f.ControlGroup))throw deny();
  return {state:"running",invocation:f.InvocationID,group:f.ControlGroup,main,listener};
 }
 async function gpuProcesses(){
  const pids=parseGpuPids(await command("/usr/lib/wsl/lib/nvidia-smi",["-i",gpu,"--query-compute-apps=pid","--format=csv,noheader,nounits"]));
  return Promise.all(pids.map(processIdentity));
 }
 async function get(url){
  const r=await request(url,{redirect:"error",signal:AbortSignal.timeout(3000)});
  if(!r.ok)throw deny();return r.json();
 }
 async function observe(target,allowed){
  const strata=await unit("strata"),other=await unit(target==="tela"?"comfy":"tela");
  const permitted=allowed?await unit(allowed):undefined;
  if(other.state!=="stopped"&&allowed!==(target==="tela"?"comfy":"tela"))throw deny();
  const processes=await gpuProcesses();
  if(processes.length&&(!permitted||permitted.state!=="running"||processes.some(p=>!groupMember(p.group,permitted.group))))throw deny();
  if(strata.state==="running"){
   const h=await get("http://127.0.0.1:8083/health");
   if(!record(h)||h.status!=="ok"||h.service!=="strata"||typeof h.model!=="string"||!h.model||h.loaded!==false)throw deny();
   // This proof must be tied to the same invocation. No name-only /status
   // inference, no implicit override. Stopped+no listener is independent proof.
   if(await verifyStrataTransitionIdle(strata,h)!==true)throw deny();
  }
  const again=await unit("strata"),otherAgain=await unit(target==="tela"?"comfy":"tela");
  const permittedAgain=allowed?await unit(allowed):undefined;
  if(!same(strata,again)||!same(other,otherAgain)||!same(permitted,permittedAgain)||!same(processes,await gpuProcesses()))throw deny();
  return true;
 }
 return {
  // Before stopComfy: a known Comfy invocation may have resident weights.
  // After stop, require no GPU processes. For a render/submit, only the
  // respective bound graphics service may own GPU processes.
  assertGraphics:async(target,allowed)=>{if(!["comfy","tela"].includes(target)||!(allowed===undefined||allowed===target||(target==="tela"&&allowed==="comfy")))throw deny();return observe(target,allowed);},
  async assertStrataAdmission(){
   const strata=await unit("strata"),comfy=await unit("comfy"),tela=await unit("tela");
   if(strata.state!=="running"||tela.state!=="stopped"||(await gpuProcesses()).length)throw deny();
   if(comfy.state==="running"){
    const queue=await get("http://127.0.0.1:8188/queue");
    if(!Array.isArray(queue?.queue_running)||!Array.isArray(queue?.queue_pending)||queue.queue_running.length||queue.queue_pending.length)throw deny();
   }
   if(!same(strata,await unit("strata"))||!same(comfy,await unit("comfy"))||!same(tela,await unit("tela"))||(await gpuProcesses()).length)throw deny();
  },
  async assertStrataGpuOnly(){
   const s=await unit("strata"),p=await gpuProcesses();
   if(s.state!=="running"||!p.length||p.some(v=>!groupMember(v.group,s.group)))throw deny();
   if(!same(s,await unit("strata"))||!same(p,await gpuProcesses()))throw deny();
  },
  async assertGpuIdle(){if((await gpuProcesses()).length)throw deny();},
  // No /health requirement for cleanup. Unknown processes are never treated as idle.
  async assertNoStrataGpuProcess(){
   const s=await unit("strata"),p=await gpuProcesses();
   if(p.length)throw deny();if(!same(s,await unit("strata"))||!same(p,await gpuProcesses()))throw deny();
  },
  unit,gpuProcesses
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
      try{
        await verify(r,base);
        const result=await send(attempt.receipt?{prompt_id:attempt.expectedPromptId,extra_data:{canvas_lab_gateway_receipt:structuredClone(attempt.receipt)}}:undefined);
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

===== comfyui-gateway/src/hive-service-provider.js =====
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import {createGpuAdmissionProbe} from "./gpu-admission.js";
const exec=promisify(execFile);
const loopback = value => {
 const url=new URL(value);
 if(url.protocol!=="http:"||url.hostname!=="127.0.0.1"||url.username||url.password||url.search||url.hash||url.pathname!=="/")throw Error("Expected fixed local HTTP endpoint");
 return url.origin;
};
const leaseId=id=>{
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id||""))throw Error("Invalid Hive lease id");
 return id;
};

// Only a protocol adapter to the existing Hive policy/daemon.
// Not enabled in the standalone Gateway entrypoint in this stage.
export function createHiveServiceProvider({baseUrl,readinessConfig,cliPath,resourceBase="http://127.0.0.1:3190",hive0Base="http://127.0.0.1:3198",ttlMs=300000,request=fetch,execute=exec,readText=file=>fs.readFile(file,"utf8"),verifyScopedCancel=async()=>false,verifyReceiptContract=async()=>false,verifyExclusivePromptIds=async()=>false,verifyStrataTransitionIdle}={}){
 const base=loopback(baseUrl), resource=loopback(resourceBase), hive=loopback(hive0Base);
 if(!readinessConfig?.startsWith("/")||!cliPath?.startsWith("/")||!Number.isInteger(ttlMs)||ttlMs<60000||ttlMs>3600000)throw Error("Invalid explicit Hive configuration");
 async function checkConfig(){
  const c=JSON.parse(await readText(readinessConfig)), service=c.services?.comfyui;
  if(c.schemaVersion!==1||!service||loopback(service.endpoint)!==base||service.lifecycle?.provider!=="hive0"||service.lifecycle?.key!=="comfy"||!service.resources?.includes("gpu:0"))throw Error("Hive backend does not match Gateway instance");
 }
 async function json(origin,route,{method="GET",body}={}){
  const response=await request(origin+route,{method,headers:body?{"content-type":"application/json"}:undefined,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(10000),redirect:"error"});
  const data=await response.json();
  if(!response.ok){
   const e=Error("Hive endpoint failed: "+response.status);e.code=data?.code;e.status=response.status;
   // Explicit daemon conflict means no lease granted; all other uncertain errors retain intent.
   if(route==="/api/leases"&&method==="POST"&&response.status===409&&data?.code==="RESOURCE_BUSY")e.definitelyNotAcquired=true;
   throw e;
  }
  return data;
 }
 async function instance(){
  await checkConfig();
  const {service}=await json(hive,"/__hive/services/comfy");
  if(service?.runtime?.status!=="running"||service?.runtime?.source!=="systemd-user:comfyui.service"||Number(service.port)!==Number(new URL(base).port))throw Error("Hive ComfyUI service not running at configured port");
  // Hive0 runtime status alone is not an instance identity. Bind invocation +
  // actual listener PID and process membership to the existing user systemd unit.
  const {stdout}=await execute("/usr/bin/systemctl",["--user","show","comfyui.service","-p","ActiveState","-p","MainPID","-p","InvocationID","-p","ControlGroup"],{timeout:5000,encoding:"utf8"});
  const fields=Object.fromEntries(String(stdout).trim().split("\n").map(line=>{const i=line.indexOf("=");return [line.slice(0,i),line.slice(i+1)];}));
  if(fields.ActiveState!=="active"||!/^\d+$/.test(fields.MainPID)||Number(fields.MainPID)<1||! /^[0-9a-f]{32}$/i.test(fields.InvocationID)||!fields.ControlGroup?.startsWith("/"))throw Error("Unknown ComfyUI systemd invocation");
  const {stdout:sockets}=await execute("/usr/bin/ss",["-H","-ltnp","sport","=",":"+new URL(base).port],{timeout:5000,encoding:"utf8"});
  const ids=[...new Set([...String(sockets).matchAll(/pid=(\d+)/g)].map(m=>m[1]))];
  if(ids.length!==1)throw Error("Unknown or ambiguous ComfyUI listener");
  const pid=ids[0], cgroup=await readText("/proc/"+pid+"/cgroup");
  if(!String(cgroup).split("\n").some(line=>line.split(":").at(-1)===fields.ControlGroup))throw Error("Listener not owned by ComfyUI systemd unit");
  return [base,fields.InvocationID,pid].join("|");
 }
 const gpuAdmission=createGpuAdmissionProbe({request,execute,readText,verifyStrataTransitionIdle});
 async function eligible(){
  await checkConfig();
  const {stdout}=await execute(cliPath,["inspect","--for","comfyui","--config",readinessConfig,"--json"],{timeout:30000,encoding:"utf8",maxBuffer:4*1024*1024});
  const v=JSON.parse(stdout);
  return v.serviceId==="comfyui"&&v.execution?.status==="eligible"&&v.runtime?.status==="running"&&v.workload?.status==="idle"&&v.health?.status==="healthy"&&v.requirements?.resources?.includes("gpu:0");
 }
 return {
  instance,eligible,
  async verifyGpuAdmission(expected){
   if(base!=="http://127.0.0.1:8188")return false;
   const v=await json(resource,"/api/resources/occupancy");
   if(!v.leases||typeof v.leases!=="object"||Array.isArray(v.leases))return false;
   const all=Object.entries(v.leases);
   if(all.some(([id,l])=>!l||l.id!==id||!Array.isArray(l.resources)||!l.resources.every(r=>typeof r==="string")))return false;
   const active=all.map(([,l])=>l).filter(l=>l.resources.some(r=>r==="gpu:0"||r==="gpu:exclusive"));
   if(active.length!==1||active[0].id!==expected?.id||active[0].owner!==expected?.owner||!(Date.parse(active[0].expiresAt)>Date.now()))return false;
   return gpuAdmission.assertGraphics("comfy","comfy");
  },
  // A configured deployment must attest this precise invocation before any
  // acquire/submit. No version guess, default flag, or environment override.
  async submissionContractFor(expectedInstance){
   if(!expectedInstance||await instance()!==expectedInstance)return null;
   if(!await verifyReceiptContract(expectedInstance))return null;
   return await instance()===expectedInstance?"comfy-receipt-v1":null;
  },
  queue:()=>json(base,"/queue"),
  historyAll:()=>json(base,"/history"),
  async findOwned(owner){
   const result=await json(resource,"/api/resources/occupancy");
   if(!result.leases||typeof result.leases!=="object"||Array.isArray(result.leases))throw Error("Invalid Hive occupancy");
   return Object.values(result.leases).filter(l=>l?.owner===owner&&l.resources?.includes("gpu:0"));
  },
  // ComfyUI /free only sets asynchronous flags; queue idle is not a completion ACK.
  canConfirmFree:async()=>false,
  async lookup(id){
   const result=await json(resource,"/api/resources/occupancy");
   if(!result.leases||typeof result.leases!=="object"||Array.isArray(result.leases))throw Error("Invalid Hive occupancy");
   return result.leases[leaseId(id)]||null;
  },
  async acquire({owner,resource:requested}){
   if(!/^canvas-lab-gateway-[0-9a-f-]{36}$/i.test(owner)||requested!=="gpu:0")throw Error("Invalid Gateway run identity");
   const v=await json(resource,"/api/leases",{method:"POST",body:{owner,resources:["gpu:0"],kind:"job",ttlMs,metadata:{pid:process.pid,serviceId:"comfyui",caller:"canvas-lab-gateway"}}});
   leaseId(v.id);
   return v;
  },
  heartbeat:id=>json(resource,"/api/leases/"+leaseId(id)+"/heartbeat",{method:"POST",body:{ttlMs}}),
  release:id=>json(resource,"/api/leases/"+leaseId(id),{method:"DELETE"}),
  // A production verifier must attest the exact installed backend implementation;
  // default denies scoped interrupt. No env flag can assert this capability.
  async canCancelScoped(expectedInstance){
   if(!expectedInstance||await instance()!==expectedInstance)return false;
   // Atomic by ID alone does not prove ID non-reuse by other writers.
   if(!await verifyReceiptContract(expectedInstance)||!await verifyScopedCancel(expectedInstance)||
      !await verifyExclusivePromptIds(expectedInstance))return false;
   return await instance()===expectedInstance;
  },
 };
}

===== comfyui-gateway/src/local-workflow-runtime.d.ts =====
export type Graph = Record<string, { class_type: string; inputs: Record<string, unknown>; [key: string]: unknown }>;
export type ComfyFile = { filename: string; subfolder?: string; type: string };
export type ComfyHistory = { prompt: unknown[]; status: { status_str: string; completed: boolean }; outputs?: Record<string, Record<string, ComfyFile[]>> };
export type Lease = { id: string; owner: string; resources: string[]; expiresAt: string };
export type Queue = { queue_running: unknown[]; queue_pending: unknown[] };
export type Provider = {
    instance(): Promise<string>; eligible(): Promise<boolean>;
    verifyGpuAdmission?(lease:Lease): Promise<boolean>;
    lookup(id: string): Promise<Lease | null>; acquire(input: { owner: string; resource: string }): Promise<Lease>;
    heartbeat(id: string): Promise<unknown>; release(id: string): Promise<unknown>;
    queue(): Promise<Queue>; historyAll(): Promise<Record<string, ComfyHistory>>;
    findOwned(owner: string): Promise<Lease[]>;
    submissionContractFor(instance: string): Promise<string | null>;
};
export type JournalAttempt = { requestId?: string; clientId?: string; state: string; graphHashVersion: number; workflowSha256: string; expectedPromptId?: string; promptId?: string; historySha256?: string; terminalStatus?: ComfyHistory["status"]; outputs?: { filename: string; subfolder: string; sha256: string; bytes: number }[] };
export type JournalRecord = { id: string; baseUrl: string; instance?: string; state: string; attempts: JournalAttempt[] };
export type Journal = { unresolved(): JournalRecord[] };
export type Gate = {
    run<T>(options: { maxPrompts: number }, fn: () => Promise<T>): Promise<T>;
    suspendClosedRun(): Promise<void>;
    recoverInFlight(options: { signal: AbortSignal; pollMs?: number }): Promise<{ state: string; id?: string }>;
};
export function createExecutionJournal(dir: string): Journal;
export function createHiveExecutionGate(options: { provider: Provider; journal: Journal; baseUrl: string; uuid: () => string; idleGapMs?: number; heartbeatMs?: number }): Gate;
export function lockStandaloneHiveJournal(dir: string): () => void;
export function createComfyClient(options: { baseUrl: string; executionGate?: Gate; retryAttempts?: number; previewHub?: PreviewHub; pinned?: boolean }): {
    uploadImage(buffer: Buffer, filename: string, mimeType: string): Promise<{ name: string; subfolder: string; type: string }>;
    queue(): Promise<Queue>;
    systemStats(): Promise<{ system?: object; devices?: ComfyDevice[] }>;
    objectInfo(): Promise<Record<string, unknown>>;
    submit(graph: Graph, options: { requestId: string; signal: AbortSignal }): Promise<{ promptId: string; clientId: string }>;
    history(id: string, options: { signal: AbortSignal; observe?: boolean }): Promise<ComfyHistory | null>;
    view(file: ComfyFile, options: { signal: AbortSignal }): Promise<{ buffer: Buffer; contentType: string }>;
};
export type Binding = { node: string; input: string; from?: string; default?: unknown; random?: boolean; required?: boolean; array?: boolean; imageIndex?: number; min?: number; max?: number };
export type Parameter = { key: string; label?: string; type?: string; min?: number; max?: number; step?: number; default?: unknown; options?: (string|number|boolean)[]; description?: string };
export type RegistryEntry = { id: string; name: string; label?: string; type: string; description?: string; hidden?: boolean; nativeGeneration?: unknown; workflow: Graph; bindings: Record<string, Binding>; defaults?: Record<string, unknown>; parameters?: Parameter[]; presets?: Record<string, unknown>; lora?: { filter?: string; source?: string; loader?: string }; variants?: Record<string, RegistryEntry>; outputSize?: Record<string, unknown> };
export function createRegistry(options: { dir: string; logger?: {warn(message: string): void} }): {
    load(): Promise<void>; list(): { id: string; hidden?: boolean }[]; resolve(id: string): RegistryEntry | null;
    resolveForMode(entry: RegistryEntry, mode: string): RegistryEntry;
};
export function isApiWorkflow(value: unknown): value is Graph;
export function buildContext(options: Record<string, unknown>): Record<string, unknown>;
export function applyBindings(graph: Graph, entry: RegistryEntry, context: Record<string, unknown>, options?: {logger?: {warn(message: string): void}}): Graph;
export function reorderQwenEditFiles<T>(files: T[]): T[];
export function reorderQwenEditPrompt(prompt: string, count: number): string;
export function applyLoraChain(graph: Graph, params: Record<string, unknown>, options: { available: string[]; filter?: string; sourceNode?: string; loaderClass?: string }): { workflow: Graph; applied: unknown[] };

export type FreeBindings = { textInputs: {node:string;input:string;label:string;default:string}[]; images:{node:string;input:string;title:string}[]; warnings:string[] };
export type FreeEntry = { id:string;name:string;sourceRel:string;sourceFormat:string;workflow:Graph;bindings:FreeBindings;warnings:string[];archivedAt?:string|null };
export type FreeSource = {relative:string;name:string;format:string};
export type FreePublic = {id:string;name:string;sourceRel:string;sourceChanged:boolean;sourceMissing:boolean;archived:boolean;warnings:string[]};
export function createFreeWorkflowStore(options:{dataDir:string;comfyWorkflowsDir:string;comfy:{objectInfo():Promise<unknown>};strict?:boolean}): {
 load():Promise<void>; listSources():Promise<FreeSource[]>; list(options?:{archived?:boolean}):Promise<FreePublic[]>; get(id:string):FreeEntry|null; importSource(relative:string):Promise<FreeEntry>; sync(id:string):Promise<{changed:boolean;entry:FreeEntry}>;
};
export function detectFreeBindings(graph:Graph, info?:unknown):FreeBindings;

export function createHiveServiceProvider(options:{baseUrl:string;readinessConfig:string;cliPath:string;verifyReceiptContract?:(instance:string)=>Promise<boolean>;verifyStrataTransitionIdle?:(service:import("./gpu-admission.js").ServiceIdentity,health:unknown)=>Promise<boolean>}):Provider & {canCancelScoped(instance:string):Promise<boolean>;canConfirmFree():Promise<boolean>};

export type ComfyDevice = { type?: string; name?: string; uuid?: string; pci_bus_id?: string; torch_vram_total?: number; torch_vram_free?: number };
export type GpuStats = { gpuAt: string | null; gpuStale: boolean; gpu: { name: string; uuid?: string; pciBusId?: string; memoryUsedMb: number; memoryTotalMb: number }[] };
export function readSystemStats(): Promise<GpuStats>;
type StepPlan = { total: number; steps: Record<string, number>; absolute: Record<string, boolean>; samplers?: string[] };
export function estimateStepPlan(graph: Graph): StepPlan;
export function samplerNodeIds(graph: Graph): string[];
type PreviewHub = {
    ensure(clientId: string): Promise<boolean>;
    bindPrompt(clientId: string, promptId: string, options: { requestId: string; plan: StepPlan }): void;
    getByRequest(requestId: string): { promptId: string; clientId: string; state: string; sampling: boolean; measured: boolean; step: number; total: number } | null;
    connected(clientId: string): boolean;
    close(): void;
};
export function createPreviewHub(options: { comfyUrl: string; strictProgress?: boolean }): PreviewHub;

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
    if(!l || !/^[a-f0-9-]{36}$/.test(l.id) || l.owner!==owner || !l.resources?.includes("gpu:0") || !(Date.parse(l.expiresAt)>Date.now()))throw paused("Hive GPU 租约无法确认");
    return l;
}
async function state(name:string){
    return Object.fromEntries((await systemctl("show",name,"-p","ActiveState","-p","MainPID","-p","ControlGroup")).split("\n").map(s=>s.split("="))) as Record<string,string>;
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
    start(args:string[],log:string,beforeStart?:()=>Promise<void>):Promise<void>;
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
            // Record intent before systemd launch; a lost response still requires stop.
            started=true;
            await io.start(telaServeArgs(profile),join(dirname(input.out),"tela-server.log"),()=>io.check(lease!));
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
export function realTelaLifecycle(verifyStrataTransitionIdle?:StrataVerifier):TelaLifecycle{
    const graphicsAdmission=createGpuAdmissionProbe({verifyStrataTransitionIdle});
    const protocol=new TelaProtocol(endpoint);
    return {
        async acquire(owner){
            return verifyLease(await hive("/api/leases","POST",{owner,resources:["gpu:0"],kind:"job",ttlMs,metadata:{pid:process.pid,serviceId:"tela",caller:"canvas-lab"}}),owner);
        },
        async check(l){await verifyExclusiveGraphicsLease(l);},
        async renew(l){verifyLease(await hive("/api/leases/"+l.id+"/heartbeat","POST",{ttlMs}),l.owner);},
        async release(l){await hive("/api/leases/"+l.id,"DELETE");if((await hive("/api/resources/occupancy")).leases?.[l.id])throw paused("Hive 租约释放未确认");},
        ensureNoTela:noTela,stopComfy,gpuIdle:noGpuProcess,
        async admitCompute(allowed){await graphicsAdmission.assertGraphics("tela",allowed);},
        async start(args,log,beforeStart){
            await writeFile(log,"",{flag:"wx",mode:0o600});
            await beforeStart?.();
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
        async render(profile,input,signal,progress,beforeRender){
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
                await beforeRender?.();signal.throwIfAborted();
                const result=await protocol.render({...input,refs:input.refs.map(ref=>ref+":0.34mp")},signal,progress);
                poll();await reading;
                progress({phase:"downloading"});
                if(windowed!==(profile.mode==="window"))throw paused("Tela 实际窗口模式与冻结配置不符");
                return result;
            }finally{clearInterval(timer);await reading;}
        },
        async stop(beforeStop){
            if(!stopped(await state(unit))){await beforeStop?.();await systemctl("stop",unit);}
            if(!stopped(await state(unit)) || await sockets("18765"))throw paused("Tela 进程终态无法确认，不释放租约");
        },
    };
}

async function verifyExclusiveGraphicsLease(lease:Lease){
    const v=await hive("/api/resources/occupancy");
    if(!v.leases||typeof v.leases!=="object"||Array.isArray(v.leases))throw paused("Hive 状态不可确认");
    const current=verifyLease(v.leases[lease.id],lease.owner);
    if(current.id!==lease.id||Object.values(v.leases).some(l=>!l||typeof l!=="object"||!Array.isArray((l as Lease).resources)))throw paused("Hive 租约身份不可确认");
    const active=(Object.values(v.leases) as Lease[]).filter(l=>l.resources.some(r=>r==="gpu:0"||r==="gpu:exclusive"));
    if(active.length!==1||active[0].id!==lease.id)throw paused("Hive GPU 独占租约无法确认");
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
        if(safe){await verifyExclusiveGraphicsLease(lease);await hive("/api/leases/"+lease.id,"DELETE");if((await hive("/api/resources/occupancy")).leases?.[lease.id])throw paused("Hive 启动租约释放未确认");}
    }
}

===== packages/server/src/models/real-local-workflows.ts =====
import { createHash, randomUUID } from "node:crypto";
import { readFile, realpath, rename, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { z } from "zod";
import { createHiveServiceProvider, createExecutionJournal, createHiveExecutionGate, createComfyClient, type Graph, type ComfyHistory } from "../../../../comfyui-gateway/src/local-workflow-runtime.js";
import { setTimeout as delay } from "node:timers/promises";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import { ensureComfyForGeneration } from "./tela-lifecycle.js";
import type {ServiceIdentity} from "../../../../comfyui-gateway/src/gpu-admission.js";
import { createWorkflowCatalog } from "./workflow-catalog.js";
import type { LocalWorkflowConfig } from "./local-workflows.js";

const base = "http://127.0.0.1:8188";
const uuid = z.string().uuid();
const schema = z.object({
    version: z.literal(1),
    workspace: z.string().min(1),
    workflowDirectory: z.string().min(1),
    sourceDirectory: z.string().min(1),
    instance: z.string().regex(/^http:\/\/127\.0\.0\.1:8188\|[a-f0-9]{32}\|[1-9][0-9]*$/i),
    receiptRunId: uuid.nullable(),
}).strict();
export type RealWorkflowSettings = z.infer<typeof schema>;
const sourceHashes: Record<string,string> = {
    "comfy_execution/jobs.py":"7f6ffd59be21ea953085721f79f3db5ad753918cd88113b401e34fcd52557699",
    "execution.py":"b5b6c2bb2329733af194e55058aefb1da5b94f3a51b61933f15717f7dd0994a1",
    "server.py":"f0e76068391a1827d361281a599f8043811a6d82fc8ecb3d8d58efb9c348b9d2",
    "app/node_replace_manager.py":"f621413846ac4901e2bcd332ba2e2807580492cf3dc6a6df97d07e9d329a2c9a",
    "main.py":"441ea859b2458c37ec965f502acbd664e69ce3d09b54616551b3a9da1d982c2e",
    "comfy/model_management.py":"8a4d38171a7e8b7a67a699000f6a763c2ba9f71f4f518dc69c9202dea2bfde36",
    "comfy_extras/nodes_text.py":"d7de11f4528efa02e3fe8806fe76480876ed81bdf5d47898456a2a733b043395",
    "comfy_extras/nodes_primitive.py":"329963dd20fbf8985539b7b990780291f4b82ee9cfd42b96b571288b77eaa47a",
};
// 0.47.0: reviewed v0.46.2..4ff9e843 changes in the three changed
// files; receipt/prompt/history and queue handlers are unchanged.
const sourceHashes0470:Record<string,string> = {...sourceHashes,
    "server.py":"d002868baa85fed8802c67c928df52ad354aa957940a5f9655d224326442d3e8",
    "main.py":"def6a35dca4d5619847cd5b2716052cf1e29fbfa5d6ca2e5b4623f426624263e",
    "comfy/model_management.py":"84b64cc225006653c402eed8242638706c0e563bb737fa371c4b656712daeba7",
};
const sha=(value:string|Buffer)=>createHash("sha256").update(value).digest("hex");
const canonical=(value:unknown):unknown=>Array.isArray(value)?value.map(canonical):value&&typeof value==="object"?Object.fromEntries(Object.entries(value).sort().map(([k,v])=>[k,canonical(v)])):value;
const hashGraph=(g:unknown)=>sha(JSON.stringify(canonical(g)));
const get=async (url:string)=>{
    const res=await fetch(url,{method:"GET",redirect:"error",signal:AbortSignal.timeout(15000)});
    if(!res.ok)throw Error("Local backend metadata unavailable");
    return res.json();
};
export function realPaths(home=homedir()){
    return {comfyRoot:path.join(home,"projects/ComfyUI"),readinessConfig:path.join(home,"projects/hivemind/config/resource-backends.json"),cliPath:path.join(home,"projects/hivemind/bin/hive-resource"),journalDirectory:path.join(home,".local/state/canvas-lab/gateway-hive-execution")};
}
/** Static contract evidence from P5b-3b4, not a live receipt authorization.
 * Re-check the actual process, source and device; callers must separately
 * bind the current provider instance and successful CPU receipt. */
export async function verifyBackendSources(instance:string,home=homedir()){
    try{
        const pid=instance.split("|")[2];
        if(!/^\d+$/.test(pid)||!instance.startsWith(base+"|"))return false;
        const {comfyRoot}=realPaths(home);
        if(await realpath("/proc/"+pid+"/cwd")!==await realpath(comfyRoot))return false;
        // Read only the known device selector. Never log process environment.
        if(!(await readFile("/proc/"+pid+"/environ","utf8")).split("\0").includes("CUDA_VISIBLE_DEVICES=GPU-96dab581-460c-8495-1f64-3edb36b3af91"))return false;
        const stats=await get(base+"/system_stats");
        const version=stats.system?.comfyui_version;
        const hashes=version==="0.46.2"?sourceHashes:version==="0.47.0"?sourceHashes0470:undefined;
        if(!hashes||stats.devices?.length!==1||!String(stats.devices[0].name).includes("4090"))return false;
        for(const [name,digest] of Object.entries(hashes))if(sha(await readFile(path.join(comfyRoot,name)))!==digest)return false;
        return true;
    }catch{return false}
}
/** Validate actual released CPU smoke record and live history, not an
 * "enabled" boolean, a copied old proof, or a successful GPU job. */
export function verifyCpuReceipt(record:any,history:any,instance:string,runId:string){
    try{
        if(!uuid.safeParse(runId).success||record.id!==runId||record.owner!=="canvas-lab-gateway-"+runId||record.baseUrl!==base||record.instance!==instance||record.state!=="released"||record.releaseRequested!==true||record.submissionContract!=="comfy-receipt-v1"||record.allowFree!==false||record.maxPrompts!==1||record.attempts?.length!==1||!uuid.safeParse(record.leaseId).success)return false;
        const a=record.attempts[0],p=history.prompt,g=p?.[2],receipt=p?.[3]?.canvas_lab_gateway_receipt;
        if(a.state!=="terminal"||a.graphHashVersion!==3||!uuid.safeParse(a.promptId).success||a.promptId!==a.expectedPromptId||p[1]!==a.promptId||p[3]?.client_id!==a.clientId||a.receipt?.version!==1||!uuid.safeParse(a.receipt.nonce).success||receipt?.version!==1||receipt.nonce!==a.receipt.nonce||receipt.requestGraphSha256!==a.workflowSha256||a.receipt.requestGraphSha256!==a.workflowSha256||a.acceptedGraphSha256!==hashGraph(g)||a.workflowSha256!==hashGraph(g)||a.historySha256!==sha(JSON.stringify(history)))return false;
        if(history.status?.status_str!=="success"||history.status.completed!==true||a.terminalStatus?.status_str!=="success"||a.terminalStatus.completed!==true)return false;
        // The attestation smoke has exactly two CPU-only nodes and an
        // unambiguous token returned by SaveText. No model-bearing graph.
        const token="WAR-169 CS5 CPU receipt "+runId;
        const expected={"1":{class_type:"PrimitiveString",inputs:{value:token}},"2":{class_type:"SaveText",inputs:{text:["1",0],filename_prefix:"WAR169-CS5-"+runId+"/receipt",format:"txt"}}};
        const output=history.outputs?.["2"];
        return hashGraph(g)===hashGraph(expected)&&output?.text?.length===1&&output.text[0]===token&&output.files?.length===1&&output.files[0].type==="output"&&output.files[0].subfolder==="WAR169-CS5-"+runId&&output.files[0].filename==="receipt_00001.txt";
    }catch{return false}
}
export async function readRealWorkflowSettings(file:string,workspace:string):Promise<RealWorkflowSettings>{
    const s=schema.parse(JSON.parse(await readFile(file,"utf8")));
    if(![s.workspace,s.workflowDirectory,s.sourceDirectory].every(p=>path.isAbsolute(p))||path.resolve(s.workspace)!==path.resolve(workspace))throw Error("Local workflow config must match explicit workspace");
    return s;
}
export function createRealWorkflowConfig(s:RealWorkflowSettings,home=homedir(),onDemand=false,settingsFile?:string,verifyStrataTransitionIdle?:(service:ServiceIdentity,health:unknown)=>Promise<boolean>):LocalWorkflowConfig{
    const paths=realPaths(home);
    let instanceId=s.instance,receiptRunId=s.receiptRunId;
    const provider=createHiveServiceProvider({baseUrl:base,readinessConfig:paths.readinessConfig,cliPath:paths.cliPath,verifyStrataTransitionIdle,verifyReceiptContract:async instance=>{
        if(instance!==instanceId||!receiptRunId||!await verifyBackendSources(instance,home))return false;
        try{
            const record=JSON.parse(await readFile(path.join(paths.journalDirectory,receiptRunId+".json"),"utf8"));
            const id=record.attempts?.[0]?.promptId;
            if(!uuid.safeParse(id).success)return false;
            const history=(await get(base+"/history/"+id))[id];
            return verifyCpuReceipt(record,history,instance,receiptRunId)&&await provider.lookup(record.leaseId)===null;
        }catch{return false}
    }});
    const catalog=createWorkflowCatalog({directory:s.workflowDirectory,objectInfo:()=>get(base+"/object_info"),free:{sourceDirectory:s.sourceDirectory,dataDirectory:path.join(s.workspace,"local-workflows")}});
    const verifyAdmission=async()=>{try{return await provider.submissionContractFor(instanceId)==="comfy-receipt-v1"}catch{return false}};
    // Called only under LocalWorkflowExecutor's journal lock and preparation slot.
    const activate=async()=>{
        await ensureComfyForGeneration(verifyStrataTransitionIdle);
        const instance=await provider.instance();
        if(instance===instanceId&&await verifyAdmission())return;
        if(!await verifyBackendSources(instance,home))throw new ModelExecutionError("MODEL_CONFIG_MISSING","ComfyUI 当前实例源码未验证");
        const journal=createExecutionJournal(paths.journalDirectory);
        if(journal.unresolved().length)throw new ModelExecutionError("MODEL_BUSY","ComfyUI 有待对账任务");
        const runId=randomUUID(),token="WAR-169 CS5 CPU receipt "+runId;
        const proofProvider=createHiveServiceProvider({baseUrl:base,readinessConfig:paths.readinessConfig,cliPath:paths.cliPath,verifyStrataTransitionIdle,verifyReceiptContract:async i=>i===instance&&await verifyBackendSources(i,home)});
        const gate=createHiveExecutionGate({provider:proofProvider,journal,baseUrl:base,uuid:()=>runId});
        const client=createComfyClient({baseUrl:base,executionGate:gate,retryAttempts:1});
        const graph:Graph={"1":{class_type:"PrimitiveString",inputs:{value:token}},"2":{class_type:"SaveText",inputs:{text:["1",0],filename_prefix:"WAR169-CS5-"+runId+"/receipt",format:"txt"}}};
        let history:ComfyHistory|null=null;
        try{
            await gate.run({maxPrompts:1},async()=>{
                const ack=await client.submit(graph,{requestId:runId,signal:AbortSignal.timeout(30000)});
                for(let i=0;i<100;i++){
                    history=await client.history(ack.promptId,{signal:AbortSignal.timeout(10000)});
                    if(["success","error"].includes(history?.status?.status_str??""))break;
                    await delay(200);
                }
                if(!history?.status.completed||history.status.status_str!=="success")throw Error("CPU receipt failed");
                const file=history.outputs?.["2"]?.files?.[0];
                if(!file||file.subfolder!=="WAR169-CS5-"+runId||file.filename!=="receipt_00001.txt"||await readFile(path.join(paths.comfyRoot,"output",file.subfolder,file.filename),"utf8")!==token)throw Error("CPU output mismatch");
            });
            const record=JSON.parse(await readFile(path.join(paths.journalDirectory,runId+".json"),"utf8"));
            if(!verifyCpuReceipt(record,history,instance,runId)||await provider.lookup(record.leaseId)!==null||journal.unresolved().length)throw Error("CPU receipt not verified");
            instanceId=instance;receiptRunId=runId;
            if(!await verifyAdmission())throw Error("ComfyUI instance changed");
            if(settingsFile){
                const next=settingsFile+"."+runId+".tmp";
                await writeFile(next,JSON.stringify({...s,instance:instanceId,receiptRunId},null,2),{mode:0o600,flag:"wx"});
                await rename(next,settingsFile);
            }
        }finally{await gate.suspendClosedRun();}
    };
    const list=async()=> (await catalog.list()).map(d=>onDemand&&d.nativeGeneration?.enabled?{...d,startable:true,nativeGeneration:{...d.nativeGeneration,label:d.nativeGeneration.label+" · ComfyUI"}}:d);
    return {baseUrl:base,journalDirectory:paths.journalDirectory,provider,resolve:catalog.resolve,catalog:onDemand?list:catalog.list,management:catalog.management,manage:catalog.manage,verifyAdmission,...(onDemand?{activate}:{})};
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
