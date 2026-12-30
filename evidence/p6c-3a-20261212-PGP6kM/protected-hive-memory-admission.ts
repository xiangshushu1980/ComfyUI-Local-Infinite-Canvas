import { setTimeout as delay } from "node:timers/promises";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";

type MemoryStatus = "normal" | "warning" | "critical" | "unknown";
type AdmissionIO = {
    read(signal?:AbortSignal):Promise<unknown>;
    now():number;
    sleep(ms:number,signal?:AbortSignal):Promise<void>;
};
const maxWaitMs=20_000, pollMs=2_000, freshMs=10_000;
const defaultHive="http://127.0.0.1:3190";
export class HiveMemoryAdmissionError extends ModelExecutionError {
    constructor(status:MemoryStatus){
        super("MODEL_TASK_PAUSED",status==="critical"
            ?"WSL 内存压力持续过高，已暂停新的 GPU 工作；待 Hive 压力恢复后重试。"
            :"Hive 内存压力采样不可用或过期，无法确认新 GPU 工作的资源安全。");
    }
}
export function memoryAdmissionStatus(value:unknown,now:number):MemoryStatus{
    if(!value||typeof value!=="object")return "unknown";
    const v=value as Record<string,unknown>;
    const at=typeof v.sampledAt==="string"?Date.parse(v.sampledAt):NaN;
    if(!Number.isFinite(at)||now-at>freshMs||at-now>2_000)return "unknown";
    if(v.status!=="normal"&&v.status!=="warning"&&v.status!=="critical")return "unknown";
    for(const key of ["availableMb","swapInMiBps","swapOutMiBps","psiSomeAvg10","psiFullAvg10"]){
        const n=v[key];if(typeof n!=="number"||!Number.isFinite(n)||n<0)return "unknown";
    }
    return v.status;
}
/** Admission only, never an active-job watchdog. Hive owns the thresholds.
 * A transient critical sample can recover; stale/unavailable data cannot
 * silently authorize allocation. No memory budget or model setting changes. */
export async function waitForMemoryAdmission(io:AdmissionIO,signal?:AbortSignal):Promise<void>{
    const deadline=io.now()+maxWaitMs;
    let status:MemoryStatus="unknown";
    for(;;){
        signal?.throwIfAborted();
        try{status=memoryAdmissionStatus(await io.read(signal),io.now());}
        catch{signal?.throwIfAborted();status="unknown";}
        signal?.throwIfAborted();
        if(status==="normal"||status==="warning")return;
        const remaining=deadline-io.now();
        if(remaining<=0)throw new HiveMemoryAdmissionError(status);
        await io.sleep(Math.min(pollMs,remaining),signal);
    }
}
export async function awaitHiveMemoryReady(hiveUrl=defaultHive,signal?:AbortSignal):Promise<void>{
    await waitForMemoryAdmission({
        now:Date.now,
        async read(s){
            const timeout=AbortSignal.timeout(2_000);
            const response=await fetch(hiveUrl.replace(/\/$/,"")+"/api/resources/memory-pressure",{
                redirect:"error",signal:s?AbortSignal.any([s,timeout]):timeout,
            });
            if(!response.ok)throw Error("Hive memory HTTP "+response.status);
            return response.json();
        },
        sleep:(ms,s)=>delay(ms,undefined,{signal:s}),
    },signal);
}
