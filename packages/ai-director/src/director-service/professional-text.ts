// Existing DirectorRuntime owns tasks/attempts; the native host owns LLM calls/archive.
// This adapter has no model credentials and never writes domain objects.
import {createHash} from "node:crypto";
import {z} from "zod";
import {creativeDecisionInput} from "../director-domain/knowledge-documents.js";
import {scriptCandidateSchema,scriptSourceSchema} from "../director-domain/script-knowledge.js";

export const textRole=z.enum(["script","entity","director"]);
export type TextRole=z.infer<typeof textRole>;
export const textParameters=z.object({role:textRole,groupId:z.string().min(1),model:z.enum(["gpt-6-luna","gpt-6.1-terra"]),prompt:z.string().trim().min(1).max(14000)}).strict();
export type TextParameters=z.infer<typeof textParameters>;
export const interactiveRevisionSchema=z.object({threadId:z.string().uuid(),runId:z.string().uuid(),skillSha:z.string().regex(/^[a-f0-9]{64}$/),candidate:scriptCandidateSchema,decision:creativeDecisionInput.optional()}).strict();
import {scriptStagePlanSchema,stageCheckpointSchema,stagePayload,stageSkillVersions,scriptStagePlanSha,type ParentSnapshot,type ScriptStagePlan,type StageCheckpoint,type StageStep} from "../director-domain/script-stage.js";
import {chapterInputs,type ScriptDirectory,type readScriptRange} from "../director-domain/script-source-directory.js";
export const stageExecutionSchema=z.object({plan:scriptStagePlanSchema,taskKey:z.string(),baseConfigSha:z.string().regex(/^[a-f0-9]{64}$/)}).strict();
export type StageExecution=z.infer<typeof stageExecutionSchema>;
export const stageRetryOrigin=z.object({attemptId:z.string().uuid(),requestSha:z.string().regex(/^[a-f0-9]{64}$/),ordinal:z.number().int().positive()}).strict();
// Frozen local transport envelope. The host receives source bytes privately;
// only explicitly scoped tool reads reach the model.
export const stageHostInputSchema=z.object({
    plan:scriptStagePlanSchema,taskKey:z.string(),baseConfigSha:z.string().regex(/^[a-f0-9]{64}$/),
    attemptOrdinal:z.number().int().positive(),requestSha:z.string().regex(/^[a-f0-9]{64}$/),retryOrigin:stageRetryOrigin.optional(),
    source:scriptSourceSchema,chapters:chapterInputs,settled:z.array(stageCheckpointSchema),
    parent:z.object({ref:z.string(),sha256:z.string(),candidate:scriptCandidateSchema,source:scriptSourceSchema}).strict().nullable()
}).strict();
export type StageHostInput=z.infer<typeof stageHostInputSchema>;
export const stageReadProof=z.object({sourceRef:z.string(),sourceSha:z.string(),chapterKey:z.string(),start:z.number().int(),end:z.number().int(),sha256:z.string()}).strict();
export const stageHostBinding=z.object({planSha:z.string(),taskKey:z.string(),requestSha:z.string(),attemptOrdinal:z.number().int()}).strict();
export const stageHostResult=z.object({payload:stagePayload,reads:z.array(stageReadProof),sha256:z.string().regex(/^[a-f0-9]{64}$/)}).strict();
export type ScriptStageJob={
    plan:ScriptStagePlan; step:StageStep; directory:ScriptDirectory; source:z.infer<typeof scriptSourceSchema>; parent:ParentSnapshot|null; settled:StageCheckpoint[]; groupId:string; model:TextParameters["model"];
    taskId:string; attemptId:string; requestSha:string; attemptOrdinal:number; baseConfigSha:string; recoveryOnly?:boolean; retryOrigin?:z.infer<typeof stageRetryOrigin>;
    previous:{taskKey:string;attemptId:string;sha256:string;summary:string}[];
    readRange:(chapterKey:string,start:number,end:number)=>ReturnType<typeof readScriptRange>;
    readCheckpoint:(taskKey:string)=>StageCheckpoint;
    readParent:()=>unknown;
};
export type ScriptStageExecutor=(job:ScriptStageJob)=>Promise<{skillSha:string;baseConfigSha:string;payload:unknown;text:string;usage:unknown}>;
export const frozenTextParameters=textParameters.extend({stageExecution:stageExecutionSchema.optional(),interactiveRevision:interactiveRevisionSchema.optional(),sourceSha:z.string().regex(/^[a-f0-9]{64}$/).optional(),expectedKnowledge:z.string().regex(/^N@[1-9][0-9]*$/).nullable().optional()}).strict();
export type FrozenTextParameters=z.infer<typeof frozenTextParameters>;
export type DeliveryRecovery={taskId:string;attemptId:string;requestSha:string};
export type TextJob=FrozenTextParameters & {recoverDeliveries?:DeliveryRecovery[];scriptSource?:{ref:"S@1";sha256:string;text:string};canvasId:string;projectId:string;taskId:string;attemptId:string;requestSha:string};
export type ScriptDelivery={projectId:string;canvasId:string;role:"script";threadId:string;runId:string;taskId:string;attemptId:string;requestSha:string;sourceSha:string;expectedParent:string|null;candidate:unknown;sha256:string};
export type TextResult={role:TextRole;projectId:string;canvasId:string;taskId:string;attemptId:string;requestSha:string;threadId:string;runId:string;skillSha:string;model:string;usage:unknown;toolCalls:unknown[];reusedInputs?:unknown[];text:string;interactiveOrigin?:{threadId:string;runId:string};recoveryOrigin?:DeliveryRecovery & {threadId:string;candidateSha:string;usage:unknown};scriptDelivery?:ScriptDelivery};
export type TextExecutor=(job:TextJob)=>Promise<TextResult>;
export function roleThreadId(projectId:string,role:TextRole){
    const h=createHash("sha256").update(JSON.stringify([projectId,role,"professional-main"])).digest("hex");
    return h.slice(0,8)+"-"+h.slice(8,12)+"-4"+h.slice(13,16)+"-8"+h.slice(17,20)+"-"+h.slice(20,32);
}
const deliverySchema=z.object({candidate:z.unknown(),sha256:z.string().regex(/^[a-f0-9]{64}$/),execution:z.object({projectId:z.string(),canvasId:z.string(),taskId:z.string(),attemptId:z.string(),requestSha:z.string().regex(/^[a-f0-9]{64}$/),sourceSha:z.string().regex(/^[a-f0-9]{64}$/),expectedParent:z.string().nullable()}).strict()}).strict();
const statusSchema=z.object({projectId:z.string(),threadId:z.string(),runId:z.string(),role:textRole,taskId:z.string().optional(),groupId:z.string(),model:z.string(),status:z.enum(["idle","running","completed","failed","interrupted"]),skillSha:z.string().regex(/^[a-f0-9]{64}$/),loadedSkillSha:z.string().regex(/^[a-f0-9]{64}$/).optional(),interactive:z.boolean().optional(),error:z.string().optional(),toolCalls:z.array(z.object({file:z.string(),sha256:z.string()})).optional(),reusedInputs:z.array(z.object({file:z.string(),sha256:z.string()})).optional(),usage:z.unknown().optional(),stagedScript:deliverySchema.optional()});
export class NativeTextTerminalError extends Error {
    constructor(readonly status:"failed"|"interrupted",readonly reason?:string,readonly usage?:unknown){super("native text terminal: "+status);}
}
export function validateScriptDelivery(job:TextJob,threadId:string,runId:string,raw:unknown):ScriptDelivery{
    if(!job.scriptSource)throw new NativeTextTerminalError("failed");
    try{
        const staged=deliverySchema.parse(raw);
        const e=staged.execution;
        if(e.projectId!==job.projectId||e.canvasId!==job.canvasId||e.taskId!==job.taskId||e.attemptId!==job.attemptId||e.requestSha!==job.requestSha||e.sourceSha!==job.scriptSource.sha256||e.expectedParent!==(job.expectedKnowledge??null)||staged.sha256!==createHash("sha256").update(JSON.stringify(staged.candidate)).digest("hex"))throw new Error("mismatch");
        return {...e,role:"script",threadId,runId,candidate:staged.candidate,sha256:staged.sha256};
    }catch{throw new NativeTextTerminalError("failed");}
}
const archiveSchema=z.object({value:z.object({id:z.string(),projectId:z.string(),managedRole:textRole,items:z.array(z.object({role:z.string(),text:z.string(),managedRunId:z.string().optional(),managedTaskId:z.string().optional()}))})});
export function nativeTextExecutor(base="http://127.0.0.1:3000"):TextExecutor{
    return async job=>{
        const threadId=roleThreadId(job.canvasId,job.role),runId=job.attemptId;
        const path="/api/models/director-text/"+encodeURIComponent(job.canvasId)+"/"+threadId;
        const get=async()=>{
            const res=await fetch(base+path,{signal:AbortSignal.timeout(5000)});
            if(res.status===404)return null;
            if(!res.ok)throw Error("native text state unavailable");
            return statusSchema.parse(await res.json());
        };
        const prior=await get();
        const recoverFailedScript=(prior?.status==="failed"||prior?.status==="interrupted"&&(prior.error==="USER_STOPPED"||prior.error==="HOST_RESTARTED"))&&prior.taskId!==job.taskId&&(!!prior.interactive||job.role==="script"&&!!job.scriptSource);
        if(prior&&(prior.role!==job.role||prior.groupId!==job.groupId||prior.model!==job.model||(prior.status!=="completed"&&prior.status!=="idle"&&!recoverFailedScript)))throw Error("native main thread unavailable");
        // Recover only a Coordinator-confirmed rejected first delivery. The original
        // completed model run and archive are immutable; the new receipt records provenance.
        const recovery=job.expectedKnowledge===null&&job.scriptSource&&prior?.status==="completed"?
            job.recoverDeliveries?.find(x=>x.taskId===prior.taskId&&x.attemptId===prior.runId):undefined;
        if(recovery&&prior){
            if(prior.projectId!==job.canvasId||prior.threadId!==threadId)throw new NativeTextTerminalError("failed");
            const oldJob={...job,taskId:recovery.taskId,attemptId:recovery.attemptId,requestSha:recovery.requestSha};
            const old=validateScriptDelivery(oldJob,threadId,prior.runId,prior.stagedScript);
            const archive=await fetch(base+"/api/storage/chats/"+threadId,{signal:AbortSignal.timeout(5000)});
            if(!archive.ok)throw new NativeTextTerminalError("failed");
            const thread=archiveSchema.parse(await archive.json()).value,last=thread.items.at(-1);
            if(thread.id!==threadId||thread.projectId!==job.canvasId||thread.managedRole!==job.role||last?.role!=="assistant"||last.managedRunId!==prior.runId||last.managedTaskId!==recovery.taskId||!last.text.trim())throw new NativeTextTerminalError("failed");
            const calls=prior.toolCalls??[],reusedInputs=prior.reusedInputs??[],available=[...calls,...reusedInputs];
            if(!calls.some(c=>c.file==="script_candidate_stage"&&c.sha256===old.sha256)||
                !available.some(c=>c.file==="S@1"&&c.sha256===job.scriptSource!.sha256)||
                (prior.loadedSkillSha!==prior.skillSha&&!available.some(c=>c.file==="SKILL.md"&&c.sha256===prior.skillSha)))throw new NativeTextTerminalError("failed");
            const scriptDelivery={...old,taskId:job.taskId,attemptId:runId,runId,requestSha:job.requestSha};
            return {role:job.role,projectId:job.projectId,canvasId:job.canvasId,taskId:job.taskId,attemptId:runId,requestSha:job.requestSha,threadId,runId,skillSha:prior.skillSha,model:prior.model,usage:{inputTokens:0,outputTokens:0,recovered:true},toolCalls:calls,reusedInputs,text:last.text,scriptDelivery,recoveryOrigin:{...recovery,threadId,candidateSha:old.sha256,usage:prior.usage}};
        }
        const res=await fetch(base+"/api/models/director-text",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({projectId:job.canvasId,threadId,runId,taskId:job.taskId,role:job.role,groupId:job.groupId,model:job.model,prompt:job.prompt,...(job.scriptSource?{scriptSource:job.scriptSource,execution:{projectId:job.projectId,canvasId:job.canvasId,taskId:job.taskId,attemptId:job.attemptId,requestSha:job.requestSha,sourceSha:job.scriptSource.sha256,expectedParent:job.expectedKnowledge??null}}:{}),...(prior?{expectedRunId:prior.runId}:{})}),signal:AbortSignal.timeout(5000)});
        if(!res.ok)throw Error("native text submit rejected: "+res.status);
        let state=statusSchema.parse(await res.json());
        const check=()=>{
            if(!state||state.projectId!==job.canvasId||state.role!==job.role||state.taskId!==job.taskId||state.threadId!==threadId||state.runId!==runId||state.groupId!==job.groupId||state.model!==job.model)throw Error("native text task mismatch");
        };
        check();
        // Allow the native host to finish its script-analysis deadline and persist the terminal receipt.
        const deadline=Date.now()+(job.scriptSource?495000:130000);
        while(state.status==="running"&&Date.now()<deadline){
            await new Promise(r=>setTimeout(r,500));
            const next=await get();if(!next)throw Error("native text state missing");state=next;check();
        }
        if(state.status==="failed"||state.status==="interrupted")throw new NativeTextTerminalError(state.status);
        if(state.status!=="completed")throw Error("native text not completed: "+state.status);
        const archive=await fetch(base+"/api/storage/chats/"+threadId,{signal:AbortSignal.timeout(5000)});
        if(!archive.ok)throw Error("native archive unavailable");
        const thread=archiveSchema.parse(await archive.json()).value;
        const last=thread.items.at(-1);
        if(thread.id!==threadId||thread.projectId!==job.canvasId||thread.managedRole!==job.role||last?.role!=="assistant"||last.managedRunId!==runId||last.managedTaskId!==job.taskId||!last.text.trim())throw Error("native archive mismatch");
        const calls=state.toolCalls??[],reusedInputs=state.reusedInputs??[];
        if(!prior&&reusedInputs.length)throw Error("unexpected inherited input for new main thread");
        const available=[...calls,...reusedInputs];
        if(state.loadedSkillSha!==state.skillSha&&!available.some(c=>c.file==="SKILL.md"&&c.sha256===state.skillSha))throw Error("role Skill not available in native context");
        if(job.scriptSource&&!available.some(c=>c.file==="S@1"&&c.sha256===job.scriptSource!.sha256))throw Error("script source not available in native context");
        const staged=state.stagedScript;
        const scriptDelivery=job.scriptSource?validateScriptDelivery(job,threadId,runId,staged):undefined;
        return {role:job.role,projectId:job.projectId,canvasId:job.canvasId,taskId:job.taskId,attemptId:job.attemptId,requestSha:job.requestSha,threadId,runId,skillSha:state.skillSha,model:state.model,usage:state.usage,toolCalls:calls,reusedInputs,text:last.text,...(scriptDelivery?{scriptDelivery}:{})};
    };
}

// Explicit stage adapter. No model credentials or new task system; the native
// host archives the attempt and the Coordinator replays the exact read receipts.
export async function nativeStageProfiles(base="http://127.0.0.1:3000"){
    const r=await fetch(base+"/api/models/director-text/stage-config",{signal:AbortSignal.timeout(5000)});
    if(!r.ok)throw Error("native stage configuration unavailable");
    return z.object({skills:stageSkillVersions,baseConfigs:stageSkillVersions}).strict().parse(await r.json());
}
export function nativeScriptStageExecutor(base="http://127.0.0.1:3000"):ScriptStageExecutor{
    return async job=>{
        const threadId=roleThreadId(job.plan.canvasId,"script"),runId=job.attemptId;
        const path="/api/models/director-text/"+encodeURIComponent(job.plan.canvasId)+"/"+threadId;
        const schema=statusSchema.extend({baseConfigHash:z.string().optional(),stageResult:stageHostResult.optional(),stageBinding:stageHostBinding.optional()});
        const get=async()=>{
            const r=await fetch(base+path,{signal:AbortSignal.timeout(5000)});
            if(r.status===404)return null;
            if(!r.ok)throw Error("native stage state unavailable");
            return schema.parse(await r.json());
        };
        let state=await get();
        if(state?.runId!==runId){
            if(job.recoveryOnly)throw Error("native stage receipt not found; no resend");
            const envelope=stageHostInputSchema.parse({plan:job.plan,taskKey:job.step.key,baseConfigSha:job.baseConfigSha,attemptOrdinal:job.attemptOrdinal,
                requestSha:job.requestSha,retryOrigin:job.retryOrigin,source:job.source,chapters:job.directory.chapters.map(({segments,...ch})=>ch),settled:job.settled,parent:job.parent?{ref:job.parent.ref,sha256:job.parent.sha256,candidate:job.parent.candidate,source:job.parent.source}:null});
            const res=await fetch(base+"/api/models/director-text",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({
                projectId:job.plan.canvasId,threadId,runId,taskId:job.taskId,role:"script",groupId:job.groupId,model:job.model,
                prompt:"执行冻结阶段 "+job.step.key,stageInput:envelope,...(state?{expectedRunId:state.runId}:{})
            }),signal:AbortSignal.timeout(5000)});
            if(!res.ok)throw Error("native stage submit rejected: "+res.status);
            state=schema.parse(await res.json());
        }
        const check=()=>{
            if(!state||state.projectId!==job.plan.canvasId||state.threadId!==threadId||state.runId!==runId||state.taskId!==job.taskId||
                state.role!=="script"||state.model!==job.model||state.groupId!==job.groupId||state.skillSha!==job.plan.skills[job.step.stage]||
                state.baseConfigHash!==job.baseConfigSha||state.stageBinding?.planSha!==scriptStagePlanSha(job.plan)||state.stageBinding.taskKey!==job.step.key||state.stageBinding.requestSha!==job.requestSha||state.stageBinding.attemptOrdinal!==job.attemptOrdinal)throw Error("native stage task/config mismatch");
        };
        check();
        const deadline=Date.now()+495000;
        while(state!.status==="running"&&Date.now()<deadline){
            await new Promise(r=>setTimeout(r,500));state=await get();check();
        }
        if(state!.status==="failed"||state!.status==="interrupted")throw new NativeTextTerminalError(state!.status,state!.error,state!.usage);
        if(state!.status!=="completed")throw Error("native stage not completed");
        const result=stageHostResult.parse(state!.stageResult);
        if(state!.loadedSkillSha!==state!.skillSha||result.sha256!==createHash("sha256").update(JSON.stringify({payload:result.payload,reads:result.reads})).digest("hex"))
            throw Error("native stage receipt mismatch");
        for(const proof of result.reads){
            const {text,...actual}=job.readRange(proof.chapterKey,proof.start,proof.end);
            if(JSON.stringify(stageReadProof.parse(actual))!==JSON.stringify(proof))throw Error("native stage range mismatch");
        }
        const archive=await fetch(base+"/api/storage/chats/"+threadId,{signal:AbortSignal.timeout(5000)});
        if(!archive.ok)throw Error("native stage archive unavailable");
        const thread=archiveSchema.parse(await archive.json()).value,last=thread.items.at(-1);
        if(thread.id!==threadId||thread.projectId!==job.plan.canvasId||thread.managedRole!=="script"||last?.role!=="assistant"||
            last.managedRunId!==runId||last.managedTaskId!==job.taskId||!last.text.trim())throw Error("native stage archive mismatch");
        return {skillSha:state!.skillSha,baseConfigSha:state!.baseConfigHash!,payload:result.payload,text:last.text,usage:state!.usage};
    };
}
