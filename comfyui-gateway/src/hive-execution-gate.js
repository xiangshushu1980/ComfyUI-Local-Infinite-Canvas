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
