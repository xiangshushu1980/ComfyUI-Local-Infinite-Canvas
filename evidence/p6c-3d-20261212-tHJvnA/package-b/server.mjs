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
