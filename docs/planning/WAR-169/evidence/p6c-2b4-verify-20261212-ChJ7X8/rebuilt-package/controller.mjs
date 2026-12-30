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
