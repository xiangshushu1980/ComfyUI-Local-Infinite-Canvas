import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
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
export function createHiveServiceProvider({baseUrl,readinessConfig,cliPath,resourceBase="http://127.0.0.1:3190",hive0Base="http://127.0.0.1:3198",ttlMs=300000,request=fetch,execute=exec,readText=file=>fs.readFile(file,"utf8"),verifyScopedCancel=async()=>false,verifyReceiptContract=async()=>false,verifyExclusivePromptIds=async()=>false}={}){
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
 async function eligible(){
  await checkConfig();
  const {stdout}=await execute(cliPath,["inspect","--for","comfyui","--config",readinessConfig,"--json"],{timeout:30000,encoding:"utf8",maxBuffer:4*1024*1024});
  const v=JSON.parse(stdout);
  return v.serviceId==="comfyui"&&v.execution?.status==="eligible"&&v.runtime?.status==="running"&&v.workload?.status==="idle"&&v.health?.status==="healthy"&&v.requirements?.resources?.includes("gpu:0");
 }
 return {
  instance,eligible,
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
