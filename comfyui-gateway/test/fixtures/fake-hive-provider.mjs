import { randomUUID } from "node:crypto";
// Test-only provider. No Hive API, credentials, GPU or production instance.
export function fakeHiveProvider({baseUrl,now=Date.now,queue=async()=>({queue_running:[],queue_pending:[]})}={}) {
 let live=null;
 const calls=[];
 const state={ownerOverride:null,expired:false,instance:"fake-instance",eligible:true,scopedCancel:true,heartbeatFailure:false};
 return {calls,state,canConfirmFree:async()=>true,
  instance:async()=>state.instance,eligible:async()=>state.eligible,
  queue:async()=>{calls.push("queue");return queue();},
  acquire:async({owner,resource})=>{calls.push("acquire");if(live)throw Error("occupied");live={id:randomUUID(),owner,resources:[resource],expiresAt:new Date(now()+600000).toISOString()};return {...live};},
  lookup:async(id)=>live?.id===id?{...live,owner:state.ownerOverride||live.owner,expiresAt:state.expired?new Date(now()-1).toISOString():live.expiresAt}:null,
  heartbeat:async(id)=>{calls.push("heartbeat");if(state.heartbeatFailure||live?.id!==id)throw Error("heartbeat failed");live.expiresAt=new Date(now()+600000).toISOString();},
  release:async(id)=>{calls.push("release");if(live?.id!==id)throw Error("wrong id");live=null;},
  canCancelScoped:async()=>state.scopedCancel,
  live:()=>live,
 };
}
