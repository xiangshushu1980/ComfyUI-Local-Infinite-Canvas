import {queryScriptSnapshot,scriptQueryInput} from "../director-domain/script-query.js";
import { randomUUID } from "node:crypto";
import { businessList,inspectResolved,type ListQuery,type QueryKind } from "../director-domain/business-query.js";
import type { ShortScope } from "../director-domain/business-resolver.js";
import { StoryRegistry } from "../director-domain/story-registry.js";
import { shortLabel,type ShortKind } from "../director-domain/business-schema.js";
import { versionHistory } from "../director-domain/business-evidence-schema.js";
import { spawnSync } from "node:child_process";
import { closeSync, mkdirSync, openSync, readFileSync, unlinkSync, existsSync, writeFileSync, fsyncSync, renameSync, realpathSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { TakeManagerStore } from "../director-domain/take-manager.js";
import { hash, id, type VersionRef } from "../director-domain/store.js";
import type { AttemptIdentity, TaskSpec, TaskRow, AttemptRow, Receipt } from "../director-domain/task-store.js";
import { TextDecoder, isDeepStrictEqual } from "node:util";
import type { DirectorTurnRunner, DirectorEmit } from "./turn-runner.js";
import { compileProfessional,verifyProfessionalHandoff,type WorkflowRunner } from "./professional-compiler.js";
import type { CheckAssessment,DecisionInput } from "../director-domain/gate-store.js";
import {expectedOwner,readHiveLease,verifyHiveLease,runNative,terminalReceipt,type NativeH3Config} from "./native-h3.js";
import {verifyLocalLensPlan,localBlockingIntent,type LocalBlockingIntent} from "./blocking-local-contract.js";
import {assertVerifiedCameraPair} from "./blocking-pair.js";
import {executeLocalLens,verifyLocalLensEvidence} from "./blocking-local-execution.js";
import {verifyBlockingBundle,type BlockingIntent} from "./blocking-review.js";
import {cameraWorkerSha,executeProfessionalFrame,verifyCameraEvidence,type CameraIntent,type CameraEvidenceRef} from "./professional-frame.js";
import type { RoleBinding } from "../director-domain/authorized-store.js";
import {validateScriptIdentityInputs} from "../director-domain/professional-identities.js";
import {scriptAnalysisPrompt,validateScriptCandidate} from "../director-domain/script-knowledge.js";
import {freezeScriptStagePlan,scriptStageSteps,scriptStagePlanSha,scriptCheckpointSha,validateStageCheckpoint,stageSkillVersions,type StageCheckpoint,type ScriptStagePlan} from "../director-domain/script-stage.js";
import type {ChapterInput,readScriptRange} from "../director-domain/script-source-directory.js";
import {textParameters,frozenTextParameters,roleThreadId,NativeTextTerminalError,type TextExecutor,type TextParameters,type FrozenTextParameters,type ScriptStageExecutor,type StageExecution} from "./professional-text.js";

const contractRoot = fileURLToPath(new URL("../../director-contract/", import.meta.url));
export function preflightDirector(python: string) {
    if (Number(process.versions.node.split(".")[0]) < 24) throw new Error("Director runtime requires Node 24+");
    const script = join(contractRoot, "gate_adapter.py");
    const raw = readFileSync(join(contractRoot, "war35/cross-shot-once.example.v0.1.0.json"), "utf8");
    const proc = spawnSync(python, [script], {input:JSON.stringify({op:"plan",raw}), encoding:"utf8", timeout:15000, maxBuffer:8*1024*1024});
    if (proc.error || proc.status !== 0) throw new Error("Director WAR-35 runtime unavailable");
    const result = JSON.parse(proc.stdout);
    if (result.ok !== true || result.value?.target?.planContentSha256 !== "8b163c5db47ef392da2181b3801fef051eb63a0012f773021d434c036df261ac")
        throw new Error("Director WAR-35 runtime preflight failed");
    return {python,script};
}

type Scope = { projectId:string; canvasId:string; sceneId:string };
type StartInput = { commandId:string; shot1Version:string; shot2Version:string; segmentParent:string|null; takeParent:string|null };
type FrozenInput = VersionRef & {sha256:string;bytes:number};
type FrozenDependency = {taskId:string;attemptId:string;result:{sha256:string;bytes:number};version?:VersionRef};
type FixtureOptions={professionalText?:TextExecutor;scriptStage?:ScriptStageExecutor;storyWorkspace?:string;cameraCPU?:string;cameraLocalCPU?:string;nativeH3?:NativeH3Config;professional?:boolean;workflowRunner?:WorkflowRunner;takeReviewFixture?:boolean;frameDelayMs?:number;receiptCut?:(cut:"before-receipt"|"after-receipt")=>void};
type FrozenRequest = AttemptIdentity & { taskId:string; role:string; policy:string; parameters:string; inputs:FrozenInput[]; dependencies:FrozenDependency[] };
const SEGMENT = "segment-main", TAKE = "take-main";
const baseBindings:RoleBinding[] = [
    {role:"frame",executor:"cpu-frame",policy:"local",targetKind:"shot",resultKind:"shot-evidence"},
    {role:"frame",executor:"blender-camera-cpu",policy:"local",targetKind:"shot",resultKind:"shot-evidence"},
    {role:"compiler",executor:"cpu-compiler",policy:"local",targetKind:"segment",resultKind:"segment"},
    {role:"compiler",executor:"h3-compiler-offline",policy:"local",targetKind:"segment",resultKind:"segment"},
    {role:"h3",executor:"h3-disabled",policy:"gpu",targetKind:"take",resultKind:"take",resource:"gpu:0"},
];
type CodexOptions={model:string;effort:"low"|"medium";cwd:string;emit:DirectorEmit;clients:()=>number;acquire:()=>boolean;release:()=>void;fixtureDelayMs?:number;runTurn:DirectorTurnRunner};
const utf8=new TextDecoder("utf-8",{fatal:true});
const outputSchema={type:"object",additionalProperties:false,required:["prompt","shotSummary"],properties:{prompt:{type:"string"},shotSummary:{type:"string"}}};
function durableJson(file:string,value:unknown,replace=false){
    const target=replace?file+".tmp":file;
    const fd=openSync(target,replace?"w":"wx",0o600);
    try{writeFileSync(fd,JSON.stringify(value,null,2));fsyncSync(fd);}finally{closeSync(fd);}
    if(replace)renameSync(target,file);
    const dir=openSync(resolve(file,".."),"r");try{fsyncSync(dir);}finally{closeSync(dir);}
}
// The existing RevisionStore remains the only writer. This subclass adds read-only scoped DTOs
// and idempotent initialization of the configured new story; no new schema or task authority.
export class ServiceStore extends TakeManagerStore {
    // I4: preserve a *completed* camera result across an unrelated Shot edit.
    // The immutable original Plan stays in the request and provenance chain.
    // Any shared package/source change, unknown scope, running attempt or
    // changed target projection remains subject to ordinary invalidation.
    protected retainedInput(p:string,t:TaskRow,old:VersionRef,current:VersionRef):boolean{
        try{
            if(t.executor!=="blender-camera-cpu"||t.role!=="frame"||t.policy!=="local"||
                t.result_kind!=="shot-evidence"||t.dependency_mode!=="exact"||t.status!=="succeeded"||
                old.projectId!==p||current.projectId!==p||old.objectId!==current.objectId||
                old.versionId===current.versionId||this.object(p,old.objectId).kind!=="scene"||
                this.object(p,t.target_id).parent_id!==old.objectId||this.current(p,old.objectId)?.versionId!==current.versionId||
                !t.expected_parent||this.current(p,t.target_id)?.versionId!==t.expected_parent||
                this.disputed(p,t.id)||this.dependencies(p,t).length!==0)return false;
            const a=this.latest(p,t.id),refs=this.inputs(p,t);
            if(!a||a.state!=="success"||a.applicable!==1||a.disputed||!a.result_sha||
                refs.length!==2||!refs.some(r=>r.objectId===old.objectId&&r.versionId===old.versionId)||
                !refs.some(r=>r.objectId===t.target_id&&r.versionId===t.expected_parent))return false;
            const artifact=this.db.prepare("SELECT initial_applicable,sha256,kind FROM task_artifacts WHERE project_id=? AND attempt_id=?").get(p,a.id);
            if(artifact?.initial_applicable!==1||artifact.sha256!==a.result_sha||artifact.kind!=="shot-evidence")return false;
            if(this.attemptProvenanceReason(p,a)||this.versionProvenanceReason(p,current))return false;
            const intent=JSON.parse(t.parameters).intent;
            const shotId=intent?.shotId;
            if(!["S01","S02"].includes(shotId)||this.shotRef(p,old.objectId,shotId)?.objectId!==t.target_id)return false;
            const oldPkg=JSON.parse(utf8.decode(this.readVersion(old))),newPkg=JSON.parse(utf8.decode(this.readVersion(current)));
            const scope=(pkg:any)=>{
                const {revisionId,shots,...shared}=pkg.plan;
                if(!Array.isArray(shots)||shots.length!==2||!shots.some((s:any)=>s.id===shotId))throw Error("unknown camera scope");
                return {...pkg,plan:{...shared,shots:shots.map((s:any)=>s.id===shotId?s:{id:s.id})}};
            };
            // All shared fields/source snapshots and shot order/identity must
            // match, not merely a convenient visual description fingerprint.
            return isDeepStrictEqual(scope(oldPkg),scope(newPkg));
        }catch{return false;}
    }
    protected authorizationReason(p:string,t:TaskRow,attemptId:string|null):string|null{
        const reason=super.authorizationReason(p,t,attemptId);
        if(reason)return reason;
        if(t.executor==="h3-compiler-offline"&&!this.planGate(p,t))return "gate";
        if(t.executor==="native-professional-text"&&t.role==="script"){
            const stage=frozenTextParameters.parse(JSON.parse(t.parameters)).stageExecution;
            if(stage){
                try{this.stageContext(p,t,stage);}catch{return "stage_scope_stale";}
                const count=Number(this.db.prepare("SELECT count(*) AS n FROM attempts WHERE project_id=? AND task_id=?").get(p,t.id)?.n??0);
                if(count>=stage.plan.maxAttemptsPerStage&&!attemptId)return "stage_budget_exhausted";
            }
        }
        return null;
    }
    protected receiptApplicable(p:string,t:TaskRow,a:AttemptRow){
        if(!super.receiptApplicable(p,t,a)||(t.executor==="h3-compiler-offline"&&!this.planGate(p,t)))return false;
        if(t.executor==="native-professional-text"&&t.role==="script"){
            const params=frozenTextParameters.parse(JSON.parse(t.parameters));
            if(params.sourceSha){
                const canvasId=String(this.db.prepare("SELECT canvas_id FROM projects WHERE id=?").get(p)?.canvas_id);
                const source=this.readScriptSource(p,canvasId);
                if(source?.sha256!==params.sourceSha||(this.latestScriptCandidate(p,canvasId)?.ref??null)!==(params.expectedKnowledge??null))return false;
                if(params.interactiveRevision?.decision){try{this.assertCreativeDecision(p,canvasId,params.interactiveRevision.decision);}catch{return false;}}
                return true;
            }
        }
        return true;
    }
    protected afterReceiptSettled(r:Receipt,t:TaskRow,applicable:boolean){
        super.afterReceiptSettled(r,t,applicable);
        if(r.outcome==="failed"&&t.executor==="native-professional-text"&&t.role==="script"){
            const stage=frozenTextParameters.parse(JSON.parse(t.parameters)).stageExecution;
            const a=this.latest(r.projectId,t.id);
            // Only verified deterministic delivery failures are eligible for bounded retry.
            if(stage&&a&&!a.disputed&&!a.cancel_requested&&Number(a.ordinal)<stage.plan.maxAttemptsPerStage&&
                ["invalid_script_stage_checkpoint","native_stage_failed:STAGE_DELIVERY_MISSING","native_stage_failed:TEXT_INCOMPLETE","native_stage_interrupted:HOST_RESTARTED"].includes(r.evidence))
                this.taskState(r.projectId,t.id,"waiting","stage_retry");
        }
        if(applicable&&t.executor==="native-professional-text"&&t.role==="script"&&frozenTextParameters.parse(JSON.parse(t.parameters)).sourceSha){
            const canvasId=String(this.db.prepare("SELECT canvas_id FROM projects WHERE id=?").get(r.projectId)?.canvas_id);
            const params=frozenTextParameters.parse(JSON.parse(t.parameters));
            if(!params.stageExecution||params.stageExecution.taskKey==="T4")this.persistScriptCandidateInTransaction(r.projectId,canvasId,r.attemptId);
        }
    }
    stageParent(s:{projectId:string;canvasId:string},ref:string|null){
        if(!ref)return null;
        const c=this.readScriptCandidate(s.projectId,s.canvasId,ref);
        if(!c)throw Error("stage parent unavailable");
        const source=this.readScriptSource(s.projectId,s.canvasId,c.candidate.sourceRef);
        if(!source||source.sha256!==c.candidate.sourceSha)throw Error("stage parent source unavailable");
        return {...c,source};
    }
    stageContext(p:string,task:TaskRow,stage:StageExecution){
        const plan=stage.plan,steps=scriptStageSteps(plan),step=steps.find(x=>x.key===stage.taskKey);
        if(plan.projectId!==p||!step||step.key!==task.task_key)throw Error("stage task scope mismatch");
        this.binding(p,plan.canvasId);
        const source=this.readScriptSource(p,plan.canvasId,plan.sourceRef),directory=this.readScriptDirectory(p,plan.canvasId,plan.sourceRef);
        const parent=this.stageParent(plan,plan.expectedParent);
        if(!source||!directory||this.readScriptSource(p,plan.canvasId)?.sha256!==plan.sourceSha||
            (this.latestScriptCandidate(p,plan.canvasId)?.ref??null)!==plan.expectedParent||
            scriptStagePlanSha(freezeScriptStagePlan(source,directory,parent,plan.cumulativeKeys.length,{contractSha:plan.contractSha,skills:plan.skills,maxAttemptsPerStage:plan.maxAttemptsPerStage}))!==scriptStagePlanSha(plan))throw Error("stage scope stale");
        const settled:StageCheckpoint[]=[];
        for(const prior of steps.slice(0,steps.indexOf(step))){
            const row=this.db.prepare("SELECT * FROM tasks WHERE project_id=? AND process_id=? AND task_key=?").get(p,task.process_id,prior.key) as TaskRow|undefined;
            if(!row||row.status!=="succeeded")throw Error("preceding stage not settled");
            const a=this.latest(p,row.id);
            if(!a||a.state!=="success"||a.disputed||!a.applicable||this.attemptProvenanceReason(p,a))throw Error("stage receipt not applicable");
            const params=frozenTextParameters.parse(JSON.parse(row.parameters));
            const receipt=JSON.parse(this.readAttemptResult(p,a.id).toString("utf8"));
            if(!params.stageExecution||params.stageExecution.taskKey!==prior.key||scriptStagePlanSha(params.stageExecution.plan)!==scriptStagePlanSha(plan)||
                receipt.role!=="script"||receipt.projectId!==p||receipt.canvasId!==plan.canvasId||receipt.approved!==false||receipt.taskId!==row.id||receipt.attemptId!==a.id||receipt.requestSha!==a.request_sha)throw Error("prior stage receipt binding mismatch");
            settled.push(validateStageCheckpoint(receipt.stageCheckpoint,plan,source,directory,parent,settled,{
                taskKey:prior.key,taskId:row.id,attemptId:a.id,requestSha:a.request_sha,ordinal:Number(a.ordinal),baseConfigSha:params.stageExecution.baseConfigSha,observedReads:receipt.observedReads
            }));
        }
        return {source,directory,parent,settled,step};
    }
    protected readArtifactObservation(p:string,a:AttemptRow):Buffer {
        const bytes=super.readArtifactObservation(p,a);
        const v=JSON.parse(a.request_json),intent=JSON.parse(v.parameters).intent;
        if(a.executor==="blender-camera-cpu"&&intent?.motion==="BLOCKING_LOCAL_LENS"){
            const plan=v.inputs.find((x:FrozenInput)=>x.objectId!==v.targetId),shot=v.inputs.find((x:FrozenInput)=>x.objectId===v.targetId);
            const canvasId=String(this.db.prepare("SELECT canvas_id FROM projects WHERE id=?").get(p)?.canvas_id);
            // Historical observations can verify frozen local bytes without
            // requiring them to be the current Plan. Current applicability
            // remains the existing independent domain judgment.
            verifyLocalLensEvidence(this.evidenceRoot,a.id,bytes,{requestSha:String(a.request_sha),planRef:plan,shotRef:shot,canvasId},this.readVersion(plan));
        }
        return bytes;
    }
    protected acceptArtifact(p:string,t:TaskRow,a:AttemptRow,sha:string,applicable:boolean){
        if(t.executor==="blender-camera-cpu"&&JSON.parse(t.parameters).intent?.motion==="BLOCKING_LOCAL_LENS"){
            const q=JSON.parse(String(a.request_json)),plan=q.inputs.find((x:FrozenInput)=>x.objectId!==t.target_id),shot=q.inputs.find((x:FrozenInput)=>x.objectId===t.target_id);
            const b=this.blobs.read(this.blob(sha));
            verifyLocalLensEvidence(this.evidenceRoot,a.id,b,{requestSha:String(a.request_sha),planRef:plan,shotRef:shot,canvasId:String(this.db.prepare("SELECT canvas_id FROM projects WHERE id=?").get(p)?.canvas_id)},this.readVersion(plan));
        }

        super.acceptArtifact(p,t,a,sha,applicable);
        // Register only an accepted professional Blocking result in the same receipt transaction.
        // The original execution verifier and authority remain mandatory.
        if(applicable&&t.executor==="blender-camera-cpu"&&t.result_kind==="shot-evidence"&&JSON.parse(t.parameters).intent?.motion==="BLOCKING_REVIEW"){
            const binding=this.db.prepare("SELECT canvas_id FROM projects WHERE id=?").get(p);
            this.registerBlockingInTransaction({projectId:p,canvasId:String(binding?.canvas_id)},a.id);
        }
    }
    assertScope(s:Scope) { this.binding(s.projectId,s.canvasId); }
    ensureNativeTake(s:Scope,target:string){
        const found=this.db.prepare("SELECT kind,parent_id FROM objects WHERE project_id=? AND id=?").get(s.projectId,target);
        if(!found)this.createObject(s.projectId,s.canvasId,target,"take",SEGMENT);
        else if(found.kind!=="take"||found.parent_id!==SEGMENT)throw Error("native Take binding mismatch");
    }
    nativeTask(p:string,t:string){
        const row=this.task(p,t);
        if(row.executor!=="h3-native"||row.policy!=="gpu"||row.result_kind!=="take")throw Error("not a native H3 task");
        return row;
    }
    nativeAttempt(p:string,attemptId:string){
        const a=this.attempt(p,attemptId);
        this.nativeTask(p,a.task_id);
        const permit=this.realPermit(p,a);
        if(!permit)throw Error("native permit unavailable");
        return {row:a,permit,ref:{projectId:p,attemptId:a.id,executor:a.executor,requestId:a.request_id,requestSha:a.request_sha}};
    }
    nativeBatch(p:string,t:string,batchId:string,sha:string){
        this.nativeTask(p,t);
        const b=this.db.prepare("SELECT * FROM generation_batches WHERE project_id=? AND id=? AND task_id=? AND manifest_sha=?").get(p,batchId,t,sha);
        if(!b||b.max_attempts!==1||b.retry_allowed!==0||b.release_not_accepted!==0)throw Error("exact native batch approval missing");
        return this.budget(p,batchId);
    }
    // Verify registered original Plan and current exact projected Shot in one scoped DB.
    currentRevision(s:Scope){
        const current=this.current(s.projectId,s.sceneId);
        if(!current)return null;
        const row=this.db.prepare("SELECT id FROM revision_edits WHERE project_id=? AND object_id=? AND version_id=? ORDER BY rowid DESC LIMIT 1").get(s.projectId,s.sceneId,current.versionId);
        if(!row)return null;
        const state=this.revisionState(s.projectId,String(row.id))!;
        const blockers=this.professionalBlockers(s.projectId,s.sceneId,"generation");
        const scopedBlockers={S01:this.professionalBlockers(s.projectId,s.sceneId,"camera",this.shotRef(s.projectId,s.sceneId,"S01")?.objectId),
            S02:this.professionalBlockers(s.projectId,s.sceneId,"camera",this.shotRef(s.projectId,s.sceneId,"S02")?.objectId),
            compile:this.professionalBlockers(s.projectId,s.sceneId,"compile"),generation:blockers};
        return {editId:String(row.id),versionId:current.versionId,choice:String(state.edit.choice),
            changes:JSON.parse(String(state.edit.changes_json)) as {objectId:string;versionId:string|null;previous:string|null}[],
            impacted:state.revisions.map(r=>({oldTaskId:String(r.old_task_id),newTaskId:r.new_task_id===null?null:String(r.new_task_id),reason:String(r.reason)})),blockers,scopedBlockers};
    }
    // Only exclude a writer whose trusted, exact professional task shape
    // proves that it writes an independent Shot or a downstream object.
    // Unknown shapes remain conservative, as do all generation preparations.
    professionalBlockers(p:string,scene:string,operation:"camera"|"compile"|"generation",shot?:string,exclude?:string){
        const rows=this.db.prepare(`SELECT DISTINCT t.* FROM tasks t JOIN attempts a ON a.project_id=t.project_id AND a.task_id=t.id
            WHERE t.project_id=? AND (a.state IN ('claimed','intent','running','unknown') OR a.disputed=1)
            AND EXISTS(SELECT 1 FROM revision_edits e WHERE e.project_id=t.project_id AND e.object_id=? AND
              (EXISTS(SELECT 1 FROM task_revisions r WHERE r.project_id=e.project_id AND r.edit_id=e.id AND r.old_task_id=t.id)
               OR EXISTS(SELECT 1 FROM revision_blockers b WHERE b.project_id=e.project_id AND b.edit_id=e.id AND b.task_id=t.id)))
            ORDER BY t.id`).all(p,scene) as TaskRow[];
        const s1=this.shotRef(p,scene,"S01")?.objectId,s2=this.shotRef(p,scene,"S02")?.objectId;
        const exact=(t:TaskRow,objects:(string|undefined)[])=>{
            const refs=this.inputs(p,t);return t.dependency_mode==="exact"&&objects.every(Boolean)&&refs.length===objects.length&&objects.every(o=>refs.some(r=>r.objectId===o));
        };
        return rows.filter(t=>{
            if(t.id===exclude)return false;
            if(operation==="generation"||!s1||!s2)return true;
            if(t.executor==="h3-native"&&t.role==="h3"&&t.policy==="gpu"&&t.result_kind==="take"&&t.gate_scene_id===scene&&
                exact(t,[scene,SEGMENT])&&this.object(p,t.target_id).kind==="take"&&this.object(p,t.target_id).parent_id===SEGMENT&&this.dependencies(p,t).length===0)return false;
            if(operation==="camera"&&(shot===s1||shot===s2)){
                if(t.executor==="blender-camera-cpu"&&t.role==="frame"&&t.policy==="local"&&t.result_kind==="shot-evidence"&&
                    (t.target_id===s1||t.target_id===s2)&&t.target_id!==shot&&exact(t,[scene,t.target_id])&&this.dependencies(p,t).length===0)return false;
                if(t.executor==="h3-compiler-offline"&&t.role==="compiler"&&t.policy==="local"&&t.result_kind==="segment"&&t.target_id===SEGMENT&&exact(t,[scene,s1,s2]))return false;
            }
            return true;
        }).map(t=>t.id);
    }
    protected inputReason(p:string,t:TaskRow,seen=new Set<string>()):string|null{
        const reason=super.inputReason(p,t,seen);
        if(reason)return reason;
        const operation=t.executor==="blender-camera-cpu"?"camera":t.executor==="h3-compiler-offline"?"compile":t.executor==="h3-native"?"generation":null;
        if(!operation)return null;
        const scenes=this.inputs(p,t).filter(r=>this.object(p,r.objectId).kind==="scene");
        if(scenes.length!==1)return "dependency_unknown";
        // This is also used by claim, beginSend, receipt applicability and
        // dependency inspection. A late contradictory old receipt cannot
        // slip through a one-time preparation check.
        return this.professionalBlockers(p,scenes[0].objectId,operation,t.target_id,t.id).length?"conflict_wait":null;
    }
    registeredBasePlanVersion(s:Scope,bundleSha:string){
        this.binding(s.projectId,s.canvasId);
        const b=this.db.prepare("SELECT plan_version_id FROM blocking_ids WHERE project_id=? AND bundle_sha=? AND scene_id=?").get(s.projectId,bundleSha,s.sceneId);
        if(!b)throw Error("registered local base required");
        return String(b.plan_version_id);
    }
    localPlanProof(s:Scope,root:string,plan:VersionRef,shot:VersionRef,intent:LocalBlockingIntent){
        this.binding(s.projectId,s.canvasId);
        const b=this.db.prepare("SELECT * FROM blocking_ids WHERE project_id=? AND bundle_sha=? AND scene_id=?").get(s.projectId,intent.bundleSha256,s.sceneId);
        if(!b||plan.objectId!==s.sceneId||plan.projectId!==s.projectId||shot.projectId!==s.projectId||intent.projectId!==s.canvasId)throw Error("registered local base required");
        const base={projectId:s.projectId,objectId:s.sceneId,versionId:String(b.plan_version_id)};
        if(hash(this.readVersion(base))!==intent.basePlanSha256)throw Error("registered local Plan mismatch");
        const pr=(v:VersionRef)=>this.db.prepare("SELECT shot_id,shot_version_id FROM shot_projections WHERE project_id=? AND scene_id=? AND plan_version_id=? ORDER BY shot_id").all(s.projectId,s.sceneId,v.versionId);
        const a=pr(base),n=pr(plan);
        if(a.length!==2||n.length!==2||!a.every((x,i)=>x.shot_id===n[i].shot_id)||!n.some(x=>x.shot_id===shot.objectId&&x.shot_version_id===shot.versionId)||
           !a.every((x,i)=>x.shot_id===shot.objectId?x.shot_version_id!==n[i].shot_version_id:x.shot_version_id===n[i].shot_version_id))throw Error("local projection mismatch");
        return verifyLocalLensPlan(root,intent,this.readVersion(plan));
    }
    initialize(s:Scope) {
        const found=this.db.prepare("SELECT id,canvas_id FROM projects").all();
        if (!found.length) this.createProject(s.projectId,s.canvasId);
        else if(found.length!==1 || found[0].id!==s.projectId || found[0].canvas_id!==s.canvasId) throw new Error("director storage scope mismatch");
        for(const [objectId,kind,parent] of [[s.sceneId,"scene",null],[SEGMENT,"segment",s.sceneId],[TAKE,"take",SEGMENT]] as const) {
            const row=this.db.prepare("SELECT kind,parent_id FROM objects WHERE project_id=? AND id=?").get(s.projectId,objectId);
            if(!row) this.createObject(s.projectId,s.canvasId,objectId,kind,parent);
            else if(row.kind!==kind||row.parent_id!==parent) throw new Error("director object binding mismatch");
        }
    }
    workflowApproved(p:string,processId:string) {
        return !this.db.prepare("SELECT 1 FROM tasks t WHERE t.project_id=? AND t.process_id=? AND NOT EXISTS (SELECT 1 FROM task_revisions r WHERE r.project_id=t.project_id AND r.new_task_id=t.id) AND NOT EXISTS (SELECT 1 FROM workflow_grants g WHERE g.project_id=t.project_id AND g.task_id=t.id AND g.process_id=t.process_id) LIMIT 1").get(p,processId);
    }
    relations(p:string) {
        return {
            inputs:this.db.prepare("SELECT task_id,object_id,version_id FROM task_inputs WHERE project_id=? ORDER BY task_id,object_id").all(p).map(r=>({taskId:r.task_id,objectId:r.object_id,versionId:r.version_id})),
            dependencies:this.db.prepare("SELECT task_id,dependency_id FROM task_deps WHERE project_id=? ORDER BY task_id,dependency_id").all(p).map(r=>({taskId:r.task_id,dependencyId:r.dependency_id})),
        };
    }
    hasProject(s:Scope) {
        const rows=this.db.prepare("SELECT id,canvas_id FROM projects").all();
        if(!rows.length) return false;
        if(rows.length!==1||rows[0].id!==s.projectId||rows[0].canvas_id!==s.canvasId) throw new Error("director storage scope mismatch");
        return true;
    }
    listBusiness(s:ShortScope,opts:ListQuery){
        this.binding(s.projectId,s.canvasId);
        return this.transaction(()=>businessList(this.db,s,opts));
    }
    inspectBusiness(s:ShortScope,ref:string,expected?:QueryKind){
        // Member references have an explicit suffix; ordinary scoped references
        // must still pass the exact Resolver grammar.
        if(/\/(manifest|blend|receipt|S01\/preview|S02\/preview|request|artifact|history|media|review(?:\/(?:technical|director))?)$/.test(ref)){
            if(expected)throw Error("expected type not supported for evidence member");
            return {evidence:this.inspectBusinessEvidence(s,ref),observationOnly:true,authorityGranted:false};
        }
        return this.transaction(()=>{
            const observations=new Map<string,ReturnType<ServiceStore["artifactObservation"]>>();
            return inspectResolved(this.db,this.resolveBusinessInTransaction(s,ref,expected),v=>this.readVersion(v),id=>{
                if(!observations.has(id))observations.set(id,this.artifactObservation(s.projectId,id));
                return observations.get(id)!;
            });
        });
    }
    businessLabels(s:Scope){
        this.assertScope(s);
        const p=s.projectId;
        const ids=this.db.prepare("SELECT kind,scope,target_id,ordinal FROM business_ids WHERE project_id=?").all(p);
        const label=(kind:ShortKind,target:string)=>{const rows=ids.filter(r=>r.kind===kind&&r.target_id===target);return rows.length===1?shortLabel(kind,Number(rows[0].ordinal)):undefined;};
        const versionLabels=new Map<string,string>();
        const key=(o:unknown,v:unknown)=>JSON.stringify([o,v]);
        for(const o of this.db.prepare("SELECT id,kind FROM objects WHERE project_id=? AND kind IN ('scene','shot','segment')").all(p)){
            const oid=String(o.id),kind=String(o.kind);
            if(kind==="scene"){
                for(const row of ids.filter(r=>r.kind==="plan"&&r.scope===oid))versionLabels.set(key(oid,row.target_id),shortLabel("plan",Number(row.ordinal)));
            }else{
                const base=label(kind as ShortKind,oid);
                if(base)versionHistory(this.db,p,oid).forEach((v,i)=>versionLabels.set(key(oid,v.id),base+".V"+(i+1)));
            }
        }
        const version=(o:unknown,v:unknown)=>versionLabels.get(key(o,v));
        const attempts=this.db.prepare("SELECT id,task_id,ordinal FROM attempts WHERE project_id=?").all(p);
        const attempt=(id:unknown)=>{const a=attempts.find(a=>a.id===id),t=a&&label("task",String(a.task_id));return t?t+".A"+a!.ordinal:undefined;};
        const takeRows=this.db.prepare("SELECT attempt_id,object_id,version_id FROM task_artifacts WHERE project_id=? AND kind='take' AND simulated=0").all(p);
        const take=(id:unknown)=>label("take",String(id));
        const takeObject=(o:unknown,v:unknown)=>{const r=takeRows.filter(a=>a.object_id===o&&a.version_id===v);return r.length===1?take(r[0].attempt_id):undefined;};
        const blocks=this.db.prepare("SELECT ordinal,bundle_sha,scene_id,plan_version_id,attempt_id FROM blocking_ids WHERE project_id=? ORDER BY ordinal").all(p).map(r=>({shortId:"BLK"+String(r.ordinal).padStart(2,"0"),bundleSha256:String(r.bundle_sha),sceneId:String(r.scene_id),planVersionId:String(r.plan_version_id),attemptId:String(r.attempt_id)}));
        const batches=this.db.prepare("SELECT id,task_id,manifest_sha FROM generation_batches WHERE project_id=? ORDER BY id").all(p).map(r=>({id:String(r.id),taskId:String(r.task_id),shortId:label("batch",String(r.id)),sha256:String(r.manifest_sha)}));
        return {label,version,attempt,take,takeObject,blocks,batches};
    }
    objects(s:Scope) {
        this.assertScope(s);
        return this.db.prepare("SELECT id,kind,parent_id,current_version FROM objects WHERE project_id=? ORDER BY id").all(s.projectId).map(r=>{
            let available=false;
            if(typeof r.current_version==="string") try {this.readVersion({projectId:s.projectId,objectId:String(r.id),versionId:r.current_version});available=true;}catch{}
            const v=typeof r.current_version==="string"?this.db.prepare("SELECT sha256 FROM versions WHERE project_id=? AND object_id=? AND id=?").get(s.projectId,String(r.id),r.current_version):undefined;
            return {id:r.id,kind:r.kind,parentId:r.parent_id,versionId:r.current_version,versionSha256:v?.sha256,available};
        });
    }
}
export class DirectorRuntime {
    readonly #scope:Scope;
    readonly #store:ServiceStore;
    readonly #user={};
    readonly #reviewer={};
    readonly #resource={};
    readonly #lock:string;
    readonly #dir:string;
    readonly #python:string;
    readonly #codex?:CodexOptions;
    #running:Promise<void>|undefined;
    #nativeRunning=false;
    #dirty=false;
    readonly #epoch=randomUUID();
    #sequence=0;
    readonly #fixture:FixtureOptions;
    readonly #storyShortId?:string;
    readonly #storyRegistry?:StoryRegistry;
    readonly #listeners=new Set<()=>void>();
    #scheduled:ReturnType<typeof setImmediate>|undefined;
    #closed=false;
    #fault:string|null=null;
    #waitingSlot:string|null=null;
    #slotAttempt:string|null=null;
    #recovery:{attemptId:string;state:string}[]=[];
    constructor(root:string,scope:Scope,python:string,codex?:CodexOptions,fixture:FixtureOptions={}) {
        this.#scope={projectId:id(scope.projectId),canvasId:id(scope.canvasId),sceneId:id(scope.sceneId)};
        if(scope.projectId===scope.canvasId||[SEGMENT,TAKE].includes(scope.sceneId)) throw new Error("invalid director scope");
        if(fixture.professional&&(!fixture.workflowRunner||fixture.takeReviewFixture||codex))throw Error("professional mode requires a pinned runner and cannot use fixture/Codex probe");
        if(fixture.cameraLocalCPU&&!fixture.cameraCPU)throw Error("local camera requires original CPU mode");
        if(fixture.cameraCPU&&!fixture.professional)throw Error("camera CPU requires professional mode");
        // Historical camera scripts and SceneMap bindings are not part of the migrated service.
        // Refuse before storage or task admission until a portable camera adapter is installed.
        if(fixture.cameraCPU)throw Error("Director camera adapter not integrated");
        if(fixture.nativeH3&&!fixture.professional)throw Error("native H3 requires professional mode");
        if(codex&&typeof codex.runTurn!=="function")throw Error("Director runner must be explicitly injected");
        const adapter=preflightDirector(python);
        const dir=resolve(root);this.#dir=dir;this.#python=python;this.#codex=codex;this.#fixture=fixture;
        mkdirSync(dir,{recursive:true,mode:0o700});
        if(fixture.nativeH3&&realpathSync(dir)!==dir)throw Error("native storage root must be canonical");
        this.#lock=join(dir,"director-loop.lock");
        // An unclean process exit intentionally leaves the lock. The operator must verify
        // the old loop is stopped before removing it; never steal based on timeout.
        closeSync(openSync(this.#lock,"wx",0o600));
        let store:ServiceStore|undefined;
        try {
            if(fixture.storyWorkspace){
                this.#storyRegistry=new StoryRegistry(fixture.storyWorkspace);
                const r=this.#storyRegistry.assertAuthority(scope.projectId,scope.canvasId,dir);
                this.#storyShortId="ST"+String(r.ordinal).padStart(2,"0");
            }
            const marker=join(dir,"director-scope.json");
            const scopeJson=JSON.stringify({...this.#scope,...(codex?{executor:"codex",model:codex.model,effort:codex.effort,cwd:resolve(codex.cwd)}:{}),...(fixture.takeReviewFixture?{takeReviewFixture:true}:{}),...(fixture.professional?{professional:true,workflowRunner:fixture.workflowRunner}:{}) ,...(fixture.nativeH3?{nativeH3:fixture.nativeH3}:{}),...(fixture.cameraCPU?{cameraCPU:fixture.cameraCPU}:{}) ,...(fixture.cameraLocalCPU?{cameraLocalCPU:fixture.cameraLocalCPU}:{})});
            if(existsSync(marker)){if(readFileSync(marker,"utf8")!==scopeJson) throw new Error("director storage scope mismatch");}
            else {if(existsSync(join(dir,"domain.sqlite"))) throw new Error("existing unmarked director database refused");writeFileSync(marker,scopeJson,{flag:"wx",mode:0o600});}
            const bindings=[...baseBindings,...((fixture.professionalText?["script","entity","director"]:fixture.scriptStage?["script"]:[]).map(role=>({role,executor:"native-professional-text",policy:"local" as const,targetKind:"scene" as const,resultKind:"receipt" as const})))].map(b=>codex&&b.executor==="cpu-compiler"?{...b,executor:"codex-compiler"}:fixture.nativeH3&&b.executor==="h3-disabled"?{...b,executor:"h3-native"}:b);
            store=new ServiceStore(dir,{user:this.#user,reviewer:this.#reviewer,resource:this.#resource},adapter,{bindings,simulation:false,...(fixture.nativeH3?{realResource:{verify:l=>verifyHiveLease(fixture.nativeH3!,l)}}:{})});
            if(fixture.takeReviewFixture)store.enableFixtureSelectionForTest();
            this.#store=store;
            if(store.hasProject(this.#scope)){store.initialize(this.#scope);store.recover(scope.projectId);this.recoverCompleted();}
            this.kick();
        }catch(e){store?.close();unlinkSync(this.#lock);throw e;}
    }
    check(projectId:string,canvasId:string) {
        if(this.#closed||projectId!==this.#scope.projectId||canvasId!==this.#scope.canvasId) throw new Error("project/canvas mismatch");
    }
    bindingForCanvas(canvasId:string) {this.check(this.#scope.projectId,canvasId);return {...this.#scope};}
    private businessScope(input:{projectId?:string;canvasId:string;sceneId?:string}):ShortScope{
        this.check(input.projectId??this.#scope.projectId,input.canvasId);
        if(input.sceneId!==undefined&&input.sceneId!==this.#scope.sceneId)throw Error("scene scope mismatch");
        if(!this.#store.hasProject(this.#scope))throw Error("director story not initialized");
        if(this.#storyRegistry){
            const entry=this.#storyRegistry.assertAuthority(this.#scope.projectId,this.#scope.canvasId,this.#dir);
            if("ST"+String(entry.ordinal).padStart(2,"0")!==this.#storyShortId)throw Error("story scope mismatch");
        }
        return {...this.#scope,registry:this.#storyRegistry};
    }
    listBusiness(input:{projectId?:string;canvasId:string;sceneId?:string}&ListQuery){
        return this.#store.listBusiness(this.businessScope(input),input);
    }
    resolveBusiness(input:{projectId:string;canvasId:string;sceneId?:string;ref:string;expected?:QueryKind}){
        const identity=this.#store.resolveBusiness(this.businessScope(input),input.ref,input.expected);
        return {identity,sha256Kind:identity.sha256?(identity.kind==="plan"?"canonical-plan":identity.kind==="batch"||identity.kind==="blocking"?"frozen-manifest":identity.kind==="take"?"media":"version-blob"):undefined,observationOnly:true,authorityGranted:false};
    }
    inspectBusiness(input:{projectId:string;canvasId:string;sceneId?:string;ref:string;expected?:QueryKind}){
        return this.#store.inspectBusiness(this.businessScope(input),input.ref,input.expected);
    }

    subscribe(listener:()=>void){this.#listeners.add(listener);return ()=>this.#listeners.delete(listener);}
    observation(){return {epoch:this.#epoch,sequence:this.#sequence};}
    private notify(){this.#sequence++;for(const listener of this.#listeners){try{listener();}catch{this.#listeners.delete(listener);}}}
    initialize() { this.#store.initialize(this.#scope); this.notify();return this.snapshot(); }
    savePlan(commandId:string,expectedParent:string|null,raw:string,choice:"pending"|"cancel"|"queue"|"hold"="pending") {
        const s=this.#scope;
        this.#store.assertScope(s);
        const result=this.#store.revisePlan(this.#user,{...s,objectId:s.sceneId,commandId,expectedParent,content:Buffer.from(raw)},choice);
        this.notify();this.kick();return result;
    }
    chooseCurrentRevision(editId:string,versionId:string,choice:"cancel"|"queue"|"hold"){
        const s=this.#scope;this.#store.assertScope(s);
        const current=this.#store.currentRevision(s);
        if(!current||current.editId!==id(editId)||current.versionId!==id(versionId))throw Error("current revision required");
        this.#store.chooseRevision(this.#user,s.projectId,s.canvasId,editId,choice);
        this.notify();this.kick();return this.#store.currentRevision(s);
    }
    private requireProfessionalRevisionReady(operation:"camera"|"compile"|"generation",shot?:string){
        const r=this.#store.currentRevision(this.#scope);
        if(r?.choice==="hold"||r?.choice==="pending")throw Error("revision held; choose execution policy first");
        if(this.#store.professionalBlockers(this.#scope.projectId,this.#scope.sceneId,operation,shot).length)throw Error("revision waiting for prior task settlement");
    }
    start(input:StartInput) {
        if(this.#fixture.professional)throw Error("legacy fixture flow disabled in professional mode");
        const s=this.#scope,p=s.projectId;
        this.#store.assertScope(s);
        const shot1={projectId:p,objectId:this.#shotId("S01"),versionId:id(input.shot1Version)};
        const shot2={projectId:p,objectId:this.#shotId("S02"),versionId:id(input.shot2Version)};
        const specs:TaskSpec[]=[
            {key:"T1",role:"frame",executor:"cpu-frame",targetId:shot2.objectId,expectedParent:shot2.versionId,policy:"local",parameters:'{"fixture":"shot-evidence"}',inputs:[shot2],dependencies:[],dependencyMode:"exact",resultKind:"shot-evidence"},
            {key:"T2",role:"compiler",executor:this.#codex?"codex-compiler":"cpu-compiler",targetId:SEGMENT,expectedParent:input.segmentParent,policy:"local",parameters:this.#codex?JSON.stringify({kind:"text-compiler-probe",model:this.#codex.model,effort:this.#codex.effort}):'{"fixture":"segment-manifest"}',inputs:[shot1,shot2],dependencies:["T1"],dependencyMode:"exact",resultKind:"segment"},
            {key:"T3",role:"h3",executor:"h3-disabled",targetId:TAKE,expectedParent:input.takeParent,policy:"gpu",parameters:'{"fixture":"no-send"}',inputs:[],dependencies:["T2"],dependencyMode:"exact",resultKind:"take",gateSceneId:s.sceneId},
        ];
        const result=this.#store.startProcess({projectId:p,canvasId:s.canvasId,commandId:input.commandId,tasks:specs});
        const process=this.#store.snapshot(p).processes.find(r=>r.id===result.processId)!;
        // Explicit start approves only this fixed workflow, not Gate or GPU batch/lease.
        this.#store.approveWorkflow(this.#user,p,s.canvasId,result.processId,String(process.digest),result.tasks.map(t=>String(t.id)),"local-owner");
        this.notify();this.kick();return result;
    }
    /** Explicit owner-started text-only proof, against this already-bound Story.
     * Result bytes are a candidate receipt, never a Plan publication. */
    startProfessionalText(input:TextParameters & {commandId:string}){
        if(!this.#fixture.professionalText)throw Error("native professional text unavailable");
        const {commandId,...params}=input;
        return this.startFrozenText(commandId,textParameters.parse(params));
    }
    importScriptSource(text:string){const s=this.#scope;return this.#store.importScriptSource(s.projectId,s.canvasId,text);}
    readScriptSource(ref?:string){const s=this.#scope;return this.#store.readScriptSource(s.projectId,s.canvasId,ref);}
    queryScript(raw:unknown){
        const q=scriptQueryInput.parse(raw),head=this.readScriptSource();
        if(!head)return {resultStatus:"no_source",rows:[]};
        const n=q.snapshotRef?this.readScriptCandidate(q.snapshotRef):this.latestScriptCandidate();
        if(q.snapshotRef&&!n)throw Error("script snapshot not found");
        const source=n?this.readScriptSource(n.candidate.sourceRef):head;
        if(!source)throw Error("query source missing");
        return queryScriptSnapshot(n,source,head,n?this.listScriptObjectRevisions(n.ref):[],q);
    }
    readScriptDirectory(ref:string){const s=this.#scope;return this.#store.readScriptDirectory(s.projectId,s.canvasId,ref);}
    readScriptCandidate(ref:string){const s=this.#scope;return this.#store.readScriptCandidate(s.projectId,s.canvasId,ref);}
    knowledgeCatalog(){const s=this.#scope;return this.#store.knowledgeCatalog(s.projectId,s.canvasId);}
    listRecycleItems(){const s=this.#scope;return this.#store.listRecycleItems(s.projectId,s.canvasId);}
    recycleProfessionalWork(ref:string,action:"recycle"|"restore"){const s=this.#scope;return this.#store.recycleProfessionalWork(s.projectId,s.canvasId,ref,action);}
    recycleKnowledgeVersion(ref:string,action:"recycle"|"restore"){const s=this.#scope;return this.#store.recycleKnowledgeVersion(s.projectId,s.canvasId,ref,action);}
    readKnowledge(ref:string){const s=this.#scope;return this.#store.readKnowledge(s.projectId,s.canvasId,ref);}
    saveKnowledgeDocument(actor:import("../director-domain/knowledge-documents.js").KnowledgeRole,input:import("../director-domain/knowledge-documents.js").DocumentCommit){
        const s=this.#scope;return this.#store.saveKnowledgeDocument(s.projectId,s.canvasId,actor,input);
    }
    saveProfessionalWork(actor:import("../director-domain/knowledge-documents.js").KnowledgeRole,input:import("../director-domain/knowledge-documents.js").WorkCommit){
        const s=this.#scope;return this.#store.saveProfessionalWork(s.projectId,s.canvasId,actor,input);
    }
    latestScriptCandidate(){const s=this.#scope;return this.#store.latestScriptCandidate(s.projectId,s.canvasId);}
    listScriptObjectRevisions(snapshotRef?:string){const s=this.#scope;return this.#store.listScriptObjectRevisions(s.projectId,s.canvasId,snapshotRef);}
    scriptObjectHistory(objectRef:string){const s=this.#scope;return this.#store.scriptObjectHistory(s.projectId,s.canvasId,objectRef);}
    readScriptObjectRevision(ref:string){const s=this.#scope;return this.#store.readScriptObjectRevision(s.projectId,s.canvasId,ref);}
    freezeScriptDirectory(ref:string,sha:string,chapters:ChapterInput[]){const s=this.#scope;return this.#store.freezeScriptDirectory(s.projectId,s.canvasId,ref,sha,chapters);}
    appendScriptSource(ref:string,sha:string,text:string,chapters:ChapterInput[]){const s=this.#scope;
        if(this.#store.snapshot(s.projectId).tasks.some(t=>t.role==="script"&&["waiting","active"].includes(String(t.status))))throw Error("script task already pending");
        return this.#store.appendScriptSource(s.projectId,s.canvasId,ref,sha,text,chapters);
    }
    startScriptStages(input:{commandId:string;groupId:string;model:TextParameters["model"];sourceSha:string;expectedKnowledge:string|null;targetThrough:number;contractSha:string;skills:ScriptStagePlan["skills"];baseConfigs:ScriptStagePlan["skills"];maxAttemptsPerStage:number}){
        if(!this.#fixture.scriptStage)throw Error("D7 stage executor unavailable");
        const s=this.#scope,p=s.projectId,source=this.readScriptSource();
        const data=this.#store.snapshot(p);
        if(!source||source.sha256!==input.sourceSha||(this.latestScriptCandidate()?.ref??null)!==input.expectedKnowledge)throw Error("stale stage source or parent");
        if(data.tasks.some(t=>t.role==="script"&&["waiting","active"].includes(String(t.status)))&&!this.#store.hasProcessCommand(p,input.commandId))throw Error("script task already pending");
        if(data.attempts.some(a=>a.executor==="native-professional-text"&&(a.disputed||a.state==="unknown")))throw Error("unresolved professional task");
        const directory=this.#store.readScriptDirectory(p,s.canvasId,source.ref);
        if(!directory)throw Error("frozen source directory required");
        const {contractSha,skills,maxAttemptsPerStage}=input,baseConfigs=stageSkillVersions.parse(input.baseConfigs);
        const plan=freezeScriptStagePlan(source,directory,this.#store.stageParent(s,input.expectedKnowledge),input.targetThrough,{contractSha,skills,maxAttemptsPerStage});
        const tasks=scriptStageSteps(plan).map(step=>({
            key:step.key,role:"script",executor:"native-professional-text",targetId:s.sceneId,expectedParent:this.#store.current(p,s.sceneId)?.versionId??null,
            policy:"local" as const,parameters:JSON.stringify(frozenTextParameters.parse({role:"script",groupId:input.groupId,model:input.model,
                prompt:"执行冻结的剧本分析阶段 "+step.key,sourceSha:source.sha256,expectedKnowledge:plan.expectedParent,stageExecution:{plan,taskKey:step.key,baseConfigSha:baseConfigs[step.stage]}})),
            inputs:[],dependencies:step.dependencies,dependencyMode:"exact" as const,resultKind:"receipt" as const
        }));
        const result=this.#store.startProcess({projectId:p,canvasId:s.canvasId,commandId:input.commandId,tasks});
        const process=this.#store.snapshot(p).processes.find(r=>r.id===result.processId)!;
        this.#store.approveWorkflow(this.#user,p,s.canvasId,result.processId,String(process.digest),result.tasks.map(t=>String(t.id)),"local-owner");
        this.notify();this.kick();return result;
    }
    startScriptAnalysis(input:{commandId:string;groupId:string;model:TextParameters["model"];sourceSha:string;expectedKnowledge:string|null}){
        const source=this.readScriptSource();if(!source||source.sha256!==input.sourceSha)throw Error("stale source");
        if(source.ref!=="S@1")throw Error("D7 stage execution not enabled");
        const replay=this.#store.hasProcessCommand(this.#scope.projectId,input.commandId);
        if((this.latestScriptCandidate()?.ref??null)!==input.expectedKnowledge&&!replay)throw Error("stale knowledge parent");
        if(this.#store.snapshot(this.#scope.projectId).tasks.some(t=>t.role==="script"&&["waiting","active"].includes(String(t.status)))&&!replay)throw Error("script task already pending");
        return this.startFrozenText(input.commandId,frozenTextParameters.parse({role:"script",groupId:input.groupId,model:input.model,prompt:scriptAnalysisPrompt(source.sha256),sourceSha:source.sha256,expectedKnowledge:input.expectedKnowledge}));
    }
    /** User-requested revision from a current main conversation. The local
     * Coordinator performs a new real task/attempt, with no model dispatch. */
    saveCreativeDecision(input:import("../director-domain/knowledge-documents.js").CreativeDecisionInput){
        const s=this.#scope,p=s.projectId;
        if(this.#store.snapshot(p).tasks.some(t=>t.role==="script"&&["waiting","active"].includes(String(t.status))))throw Error("script task already pending");
        return this.#store.saveCreativeDecision(p,s.canvasId,input);
    }
    startScriptRevision(input:{groupId:string;model:TextParameters["model"];sourceSha:string;expectedKnowledge:string;revision:NonNullable<FrozenTextParameters["interactiveRevision"]>}){
        const s=this.#scope,p=s.projectId,source=this.readScriptSource();
        if(!source||source.sha256!==input.sourceSha)throw Error("stale source");
        if(source.ref!=="S@1")throw Error("D7 stage execution not enabled");
        if(input.revision.threadId!==roleThreadId(s.canvasId,"script"))throw Error("script main thread required");
        const candidate=validateScriptCandidate(source,input.revision.candidate);
        const commandId="revision-"+input.revision.runId;
        const replay=this.#store.hasProcessCommand(p,commandId);
        if(input.revision.decision&&(input.revision.decision.threadId!==input.revision.threadId||input.revision.decision.runId!==input.revision.runId||input.revision.decision.expectedKnowledge!==input.expectedKnowledge||input.revision.decision.sourceSha!==input.sourceSha))throw Error("creative decision binding mismatch");
        if(!replay){
            if(input.revision.decision)this.#store.assertCreativeDecision(p,s.canvasId,input.revision.decision);
            if(this.latestScriptCandidate()?.ref!==input.expectedKnowledge)throw Error("stale knowledge parent");
            const data=this.#store.snapshot(p);
            if(data.tasks.some(t=>t.role==="script"&&["waiting","active"].includes(String(t.status)))||data.attempts.some(a=>a.executor==="native-professional-text"&&(a.disputed||a.state==="unknown")))throw Error("unresolved professional task");
        }
        return this.startFrozenText(commandId,frozenTextParameters.parse({role:"script",groupId:input.groupId,model:input.model,prompt:"显式交互修订：本地提交已验证候选，不调用模型",sourceSha:source.sha256,expectedKnowledge:input.expectedKnowledge,interactiveRevision:{...input.revision,candidate}}));
    }
    scriptReceipt(taskId:string){
        const s=this.#scope,data=this.#store.snapshot(s.projectId),task=data.tasks.find(t=>t.id===taskId&&t.role==="script"&&t.executor==="native-professional-text");
        if(!task)throw Error("script task not found");
        const attempts=data.attempts.filter(a=>a.task_id===taskId),attempt=attempts.at(-1);
        const entry=this.#store.knowledgeCatalog(s.projectId,s.canvasId,true).entries.find(e=>"attemptId" in e&&e.attemptId===attempt?.id);
        if(entry&&entry.status==="candidate"&&task.status==="succeeded"&&!attempt?.disputed){
            const decision=this.#store.listCreativeDecisions(s.projectId,s.canvasId).find(d=>d.appliedKnowledge===entry.ref&&d.expectedKnowledge!==entry.ref);
            return {status:"committed",taskId,attemptId:String(attempt?.id),ref:entry.ref,sha256:entry.sha256,...(decision?{decisionRef:decision.ref}:{}),approved:false};
        }
        return {status:attempt?.disputed?"disputed":attempt?.state==="unknown"?"unknown":task.status==="succeeded"?"unconfirmed":String(task.status),taskId,attemptId:attempt?String(attempt.id):null};
    }
    private startFrozenText(commandId:string,parameters:FrozenTextParameters){
        if(!this.#fixture.professionalText)throw Error("native professional text unavailable");
        const s=this.#scope,p=s.projectId;
        this.#store.assertScope(s);
        const plan=this.#store.current(p,s.sceneId);
        if(!plan&&!parameters.sourceSha)throw Error("current target required");
        const result=this.#store.startProcess({projectId:p,canvasId:s.canvasId,commandId,tasks:[{
            key:parameters.role,role:parameters.role,executor:"native-professional-text",targetId:s.sceneId,
            expectedParent:plan?.versionId??null,policy:"local",parameters:JSON.stringify(parameters),inputs:[],dependencies:[],dependencyMode:"exact",resultKind:"receipt"
        }]});
        const process=this.#store.snapshot(p).processes.find(r=>r.id===result.processId)!;
        this.#store.approveWorkflow(this.#user,p,s.canvasId,result.processId,String(process.digest),result.tasks.map(t=>String(t.id)),"local-owner");
        this.notify();this.kick();return result;
    }
    readProfessionalText(attemptId:string){
        const p=this.#scope.projectId,s=this.#store.snapshot(p),a=s.attempts.find(r=>r.id===attemptId);
        if(!a||a.executor!=="native-professional-text"||a.state!=="success"||a.disputed)throw Error("professional result unavailable");
        return {candidate:JSON.parse(this.#store.readAttemptResult(p,id(attemptId)).toString("utf8")),applicable:a.applicable===1&&s.tasks.some(t=>t.id===a.task_id&&t.status==="succeeded"),approved:false};
    }
    private planRef(versionId:string):VersionRef{
        if(!this.#fixture.professional)throw Error("professional mode required");
        this.#store.assertScope(this.#scope);
        return {projectId:this.#scope.projectId,objectId:this.#scope.sceneId,versionId:id(versionId)};
    }
    readGate(versionId:string){return this.#store.gate(this.planRef(versionId));}
    reviewPlan(versionId:string,assessments:CheckAssessment[],risks:unknown[]){
        const result=this.#store.recordReview(this.#reviewer,this.planRef(versionId),"manual-plan-review",assessments,risks);
        this.notify();this.kick();return result;
    }
    decidePlan(versionId:string,decision:DecisionInput){
        const result=this.#store.recordDecision(this.#user,this.planRef(versionId),"local-owner",decision);
        this.notify();this.kick();return result;
    }
    private frozenRef(ref:VersionRef):FrozenInput{
        const b=this.#store.readVersion(ref);return {projectId:ref.projectId,objectId:ref.objectId,versionId:ref.versionId,sha256:hash(b),bytes:b.length};
    }
    startProfessionalFrame(input:{commandId:string;planVersion:string;shotVersion:string;shotId:"S01"|"S02";intent:Omit<Extract<CameraIntent,{motion:"PAN_TILT"}>,"projectId"|"shotId">|Omit<BlockingIntent,"projectId"|"shotId">|Omit<LocalBlockingIntent,"projectId"|"shotId">}){
        this.requireProfessionalRevisionReady("camera",this.#shotId(input.shotId));
        if(!this.#fixture.cameraCPU)throw Error("professional camera CPU disabled");
        const s=this.#scope,p=s.projectId,plan=this.planRef(input.planVersion);
        const shot={projectId:p,objectId:this.#shotId(input.shotId),versionId:id(input.shotVersion)};
        if(this.#store.current(p,plan.objectId)?.versionId!==plan.versionId||this.#store.current(p,shot.objectId)?.versionId!==shot.versionId)throw Error("stale camera Plan or Shot");
        const source=JSON.parse(utf8.decode(this.#store.readVersion(plan))),formal=source.plan?.shots?.find((x:any)=>x.id===input.shotId);
        if(!formal||formal.timing.estimatedSeconds!==input.intent.seconds)throw Error("camera duration differs from formal Shot");
        const intent={...input.intent,projectId:s.canvasId,shotId:input.shotId};
        if(intent.motion==="BLOCKING_REVIEW")verifyBlockingBundle(this.#dir,intent,hash(this.#store.readVersion(plan)));
        if(intent.motion==="BLOCKING_LOCAL_LENS"){
            if(!this.#fixture.cameraLocalCPU)throw Error("local camera CPU disabled");
            this.#store.localPlanProof(s,this.#dir,plan,shot,localBlockingIntent.parse(intent));
        }
        const result=this.#store.startProcess({projectId:p,canvasId:s.canvasId,commandId:input.commandId,tasks:[{
            key:"Camera-"+input.shotId,role:"frame",executor:"blender-camera-cpu",targetId:shot.objectId,expectedParent:shot.versionId,policy:"local",
            parameters:JSON.stringify({intent}),inputs:[plan,shot],dependencies:[],dependencyMode:"exact",resultKind:"shot-evidence"}]});
        const process=this.#store.snapshot(p).processes.find(r=>r.id===result.processId)!;
        this.#store.approveWorkflow(this.#user,p,s.canvasId,result.processId,String(process.digest),result.tasks.map(t=>String(t.id)),"local-owner");
        this.notify();this.kick();return result;
    }
    private frameDependencies(ids:string[],plan:VersionRef,shots:VersionRef[]){
        const p=this.#scope.projectId;
        if(plan.projectId!==p||plan.objectId!==this.#scope.sceneId||this.#store.current(p,plan.objectId)?.versionId!==plan.versionId||
            shots.length!==2||new Set(shots.map(x=>x.objectId)).size!==2||shots.some(x=>x.projectId!==p||this.#store.current(p,x.objectId)?.versionId!==x.versionId)||
            !["S01","S02"].every(k=>shots.some(x=>x.objectId===this.#shotId(k))))throw Error("current exact camera pair scope required");
        if(ids.length!==2||new Set(ids).size!==2)throw Error("two distinct current camera evidence Attempts required");
        const snap=this.#store.snapshot(p);
        const out=ids.map(attemptId=>{
            const a=snap.attempts.find(r=>r.id===id(attemptId)),ar=this.#store.artifactObservation(p,attemptId);
            const shot=shots.find(r=>r.objectId===(ar as Record<string,unknown>|undefined)?.object_id);
            if(!a||a.executor!=="blender-camera-cpu"||!ar||ar.kind!=="shot-evidence"||!ar.applicable||!shot||a.state!=="success"||a.disputed)throw Error("camera evidence not current or wrong Shot");
            // Read and verify the original frozen lineage, not a relabelled
            // current Plan. artifacts() already checked current applicability.
            const request=JSON.parse(String(a.request_json)) as FrozenRequest;
            if(hash(String(a.request_json))!==a.request_sha)throw Error("camera request integrity");
            const original=request.inputs.find(r=>r.objectId===plan.objectId);
            const originalShot=request.inputs.find(r=>r.objectId===shot.objectId);
            if(!original||!originalShot||originalShot.versionId!==shot.versionId||
                original.projectId!==p||originalShot.projectId!==p)throw Error("camera frozen lineage mismatch");
            const planRef=this.frozenRef(original),shotRef=this.frozenRef(originalShot);
            if(planRef.sha256!==original.sha256||planRef.bytes!==original.bytes||
                shotRef.sha256!==originalShot.sha256||shotRef.bytes!==originalShot.bytes)throw Error("camera frozen bytes mismatch");
            const b=this.#store.readAttemptResult(p,attemptId),raw=JSON.parse(b.toString()),expected={requestSha:String(a.request_sha),planRef,shotRef,canvasId:this.#scope.canvasId};
            if(raw.shotId!==(shot.objectId===this.#shotId("S01")?"S01":"S02"))throw Error("camera result Shot binding mismatch");
            const local=raw.evidenceKind==="blender-cpu-blocking-local-lens";
            let v:any;
            if(local){
                if(!this.#fixture.cameraLocalCPU||planRef.versionId!==plan.versionId)throw Error("local camera pair requires exact current Plan");
                const proof=this.#store.localPlanProof(this.#scope,this.#dir,planRef,shotRef,localBlockingIntent.parse(raw.intent));
                v=verifyLocalLensEvidence(this.#dir,attemptId,b,expected,this.#store.readVersion(planRef));
                if(!isDeepStrictEqual(v.localProof,proof))throw Error("local camera pair proof mismatch");
            }else v=verifyCameraEvidence(this.#dir,attemptId,b,expected);
            const ref:CameraEvidenceRef={attemptId,taskId:String(a.task_id),artifactSha256:hash(b),shotId:v.shotId,shotVersion:shot.versionId,sceneRevision:v.sceneRevision,outputBlendSHA256:v.outputBlendSHA256,...(v.bundleSha256?{bundleSha256:v.bundleSha256}:{}),...(local?{local:{kind:"blocking-local-lens/1",basePlanSha256:v.localProof.basePlanSha256,currentPlanSha256:v.localProof.currentPlanSha256,baseBlendSHA256:v.baseBlendSHA256,sourceBlendSHA256:v.sourceBlendSHA256,sharedPlanScopeSha256:v.localProof.sharedPlanScopeSha256,unchangedS01Sha256:v.localProof.unchangedS01Sha256,proofSha256:hash(JSON.stringify(v.localProof)),lensMM:v.localProof.lensMM}}:{})};
            return {ref,v,planRef};
        }).sort((a,b)=>a.ref.shotId.localeCompare(b.ref.shotId));
        const [first,second]=out,[a,b]=out.map(x=>x.ref);
        assertVerifiedCameraPair(a,b,b.local?{firstEvidenceKind:first.v.evidenceKind,firstPlanSha256:first.planRef.sha256,
            firstPlanVersion:first.planRef.versionId,registeredBasePlanVersion:this.#store.registeredBasePlanVersion(this.#scope,b.bundleSha256!),
            secondPlanSha256:second.planRef.sha256,firstSourceBlendSha256:first.v.sourceBlendSHA256}:undefined);
        return [a,b];
    }
    previewCameraPair(input:{planVersion:string;shot1Version:string;shot2Version:string;frameAttemptIds:string[]}){
        if(!this.#fixture.cameraCPU)throw Error("professional camera CPU disabled");
        const p=this.#scope.projectId,plan=this.planRef(input.planVersion);
        const shots=["S01","S02"].map((k,i)=>({projectId:p,objectId:this.#shotId(k),versionId:id(i===0?input.shot1Version:input.shot2Version)}));
        const cameraEvidence=this.frameDependencies(input.frameAttemptIds,plan,shots);
        const inputs=[plan,...shots].map(x=>this.frozenRef(x));
        const gate=this.#store.gate(plan);
        return {kind:"segment-camera-input-preview/1",observationOnly:true,authorityGranted:false,executionEnabled:false,
            inputs,cameraEvidence,inputSha256:hash(JSON.stringify({inputs,cameraEvidence})),gateApproved:gate.wholePlan===true};
    }
    professionalPreparation(input:{planVersion:string;shot1Version:string;shot2Version:string;frameAttemptIds:string[];handoffSha256?:string}){
        if(!this.#fixture.professional)throw Error("professional mode required");
        const s=this.#scope,p=s.projectId,plan=this.planRef(input.planVersion);
        const shots=["S01","S02"].map((k,i)=>({projectId:p,objectId:this.#shotId(k),versionId:id(i===0?input.shot1Version:input.shot2Version)}));
        if(this.#store.current(p,s.sceneId)?.versionId!==plan.versionId||shots.some(x=>this.#store.current(p,x.objectId)?.versionId!==x.versionId))throw Error("current exact inputs required");
        const revision=this.#store.currentRevision(s),gate=this.#store.gate(plan),inputs=[plan,...shots].map(x=>this.frozenRef(x));
        const segmentParent=this.#store.current(p,SEGMENT)?.versionId??null;
        const blockers:string[]=[];
        if(revision?.choice==="hold"||revision?.choice==="pending")blockers.push("revision_held");
        if(this.#store.professionalBlockers(p,s.sceneId,"compile").length)blockers.push("prior_task_unsettled");
        if(this.#fault||this.#running)blockers.push("executor_busy_or_faulted");
        if(!gate.wholePlan)blockers.push("gate_pending");
        let cameraEvidence:CameraEvidenceRef[]|null=null;
        if(!this.#fixture.cameraCPU)blockers.push("camera_disabled");
        else if(input.frameAttemptIds.length!==2)blockers.push("camera_pair_missing");
        else try{cameraEvidence=this.frameDependencies(input.frameAttemptIds,plan,shots);}catch{blockers.push("camera_pair_rejected");}
        let handoffVerified=false;
        if(input.handoffSha256)try{verifyProfessionalHandoff(this.#dir,input.handoffSha256,this.#store.readVersion(plan));handoffVerified=true;}catch{blockers.push("handoff_rejected");}
        else blockers.push("handoff_missing");
        const compileInput={projectId:s.projectId,canvasId:s.canvasId,planVersion:plan.versionId,shot1Version:shots[0].versionId,shot2Version:shots[1].versionId,segmentParent,frameAttemptIds:cameraEvidence?.map(x=>x.attemptId)??[],handoffSha256:input.handoffSha256??null};
        return {kind:"professional-preparation/1",observationOnly:true,authorityGranted:false,executionEnabled:false,
            inputs,gate,blockers,cameraEvidence,handoffVerified,compileInput,operatorReviewReady:blockers.length===0,
            inputSha256:hash(JSON.stringify({inputs,cameraEvidence,compileInput})),nativeEnabled:this.nativeEnabled()};
    }
    private segmentCameraEvidence(segment:VersionRef,plan:VersionRef){
        const m=JSON.parse(utf8.decode(this.#store.readVersion(segment)));
        if(!Array.isArray(m.cameraEvidence)||m.cameraEvidence.length!==2)throw Error("frame-bound professional Segment required");
        const shots=["S01","S02"].map(k=>this.#store.current(this.#scope.projectId,this.#shotId(k))!);
        const refs=this.frameDependencies(m.cameraEvidence.map((v:CameraEvidenceRef)=>v.attemptId),plan,shots);
        if(JSON.stringify(refs)!==JSON.stringify(m.cameraEvidence))throw Error("Segment camera evidence changed");
        return refs;
    }
    startProfessionalCompile(input:Omit<StartInput,"takeParent">&{planVersion:string;handoffSha256:string;frameAttemptIds?:string[]}){
        this.requireProfessionalRevisionReady("compile");
        const s=this.#scope,p=s.projectId,plan=this.planRef(input.planVersion);
        if(!this.#store.gate(plan).wholePlan)throw Error("current formal Plan Gate required");
        const shot1={projectId:p,objectId:this.#shotId("S01"),versionId:id(input.shot1Version)};
        const shot2={projectId:p,objectId:this.#shotId("S02"),versionId:id(input.shot2Version)};
        const frames=this.#fixture.cameraCPU?this.frameDependencies(input.frameAttemptIds??[],plan,[shot1,shot2]):undefined;
        if(input.frameAttemptIds&&!this.#fixture.cameraCPU)throw Error("professional camera CPU disabled");
        if(!/^[a-f0-9]{64}$/.test(input.handoffSha256))throw Error("invalid handoff SHA");
        const result=this.#store.startProcess({projectId:p,canvasId:s.canvasId,commandId:input.commandId,tasks:[{
            key:"Compile",role:"compiler",executor:"h3-compiler-offline",targetId:SEGMENT,expectedParent:input.segmentParent,policy:"local",
            parameters:JSON.stringify({handoffSha256:input.handoffSha256,...(frames?{cameraEvidence:frames}:{})}),inputs:[plan,shot1,shot2],dependencies:[],...(frames?{completedFrameDependencies:frames.map(f=>({taskId:f.taskId,attemptId:f.attemptId,sha256:f.artifactSha256}))}:{}),dependencyMode:"exact",resultKind:"segment"}]});
        const process=this.#store.snapshot(p).processes.find(r=>r.id===result.processId)!;
        this.#store.approveWorkflow(this.#user,p,s.canvasId,result.processId,String(process.digest),result.tasks.map(t=>String(t.id)),"local-owner");
        this.notify();this.kick();return result;
    }
    nativeEnabled(){return !!this.#fixture.nativeH3;}
    professionalEnabled(){return !!this.#fixture.professional;}
    private requireNative(){
        if(!this.#fixture.nativeH3||this.#closed)throw Error("native H3 disabled");
        this.#store.assertScope(this.#scope);
        return this.#fixture.nativeH3;
    }
    prepareGeneration(input:{commandId:string;planVersion:string;segmentVersion:string;segmentSha256:string}){
        this.requireProfessionalRevisionReady("generation");
        this.requireNative();
        const s=this.#scope,p=s.projectId,plan=this.planRef(input.planVersion);
        const segment={projectId:p,objectId:SEGMENT,versionId:id(input.segmentVersion)};
        if(!this.#store.gate(plan).wholePlan||this.#store.current(p,SEGMENT)?.versionId!==segment.versionId)throw Error("current approved Plan and Segment required");
        const bytes=this.#store.readVersion(segment),m=JSON.parse(utf8.decode(bytes));
        if(hash(bytes)!==input.segmentSha256||m.planSha256!==hash(this.#store.readVersion(plan))||m.professional!==true||m.executionEnabled!==false||
            m.compiled?.units?.length!==1||m.compiled.units[0].target!=="h3-fast-v1"||m.workflowPlan?.status!=="planned"||
            !this.#store.artifacts(p).some(a=>a.kind==="segment"&&a.version_id===segment.versionId&&a.applicable))throw Error("verified current professional Segment required");
        if(this.#fixture.cameraCPU)this.segmentCameraEvidence(segment,plan);
        const target="take-"+hash(JSON.stringify([p,input.commandId])).slice(0,32);
        this.#store.ensureNativeTake(s,target);
        const result=this.#store.startProcess({projectId:p,canvasId:s.canvasId,commandId:input.commandId,tasks:[{
            key:"Generate",role:"h3",executor:"h3-native",targetId:target,expectedParent:null,policy:"gpu",
            parameters:JSON.stringify({kind:"native-h3/1",segmentSha256:input.segmentSha256,workflowSha256:m.workflowPlan.files["workflow.json"].sha256,definitionSha256:m.workflowPlan.definitionSha256,templateSha256:m.workflowPlan.templateSha256}),
            inputs:[plan,segment],dependencies:[],dependencyMode:"exact",gateSceneId:s.sceneId,resultKind:"take"}]});
        const process=this.#store.snapshot(p).processes.find(r=>r.id===result.processId)!;
        const taskId=String(result.tasks[0].id);
        this.#store.approveWorkflow(this.#user,p,s.canvasId,result.processId,String(process.digest),[taskId],"local-owner");
        this.notify();
        return {...result,...this.generationManifest(taskId)};
    }
    generationManifest(taskId:string){
        this.requireNative();const p=this.#scope.projectId;
        this.#store.nativeTask(p,taskId);
        return {...this.#store.previewManifest(p,taskId),taskId,requiredLeaseOwner:expectedOwner(taskId),maxAttempts:1,retryAllowed:false};
    }
    approveGeneration(taskId:string,batchId:string,manifestSha:string){
        this.requireNative();const s=this.#scope;
        this.#store.nativeTask(s.projectId,taskId);
        const result=this.#store.approveBatch(this.#user,s.projectId,s.canvasId,taskId,"local-owner",{batchId,manifestSha,maxAttempts:1,retryAllowed:false,releaseNotAccepted:false});
        this.notify();return {batchId:result,...this.#store.budget(s.projectId,result)};
    }
    dispatchGeneration(taskId:string,batchId:string,manifestSha:string,leaseId:string){
        const config=this.requireNative(),p=this.#scope.projectId;
        if(this.#running||this.#fault)throw Error("director executor busy or faulted");
        const t=this.#store.nativeTask(p,taskId);
        if(t.status!=="waiting"||this.#store.nativeBatch(p,taskId,batchId,manifestSha).used!==0||
            this.#store.previewManifest(p,taskId).manifestSha!==manifestSha)throw Error("native task or batch no longer dispatchable");
        const lease=readHiveLease(config,leaseId,expectedOwner(taskId));
        const preview=this.#store.previewManifest(p,taskId).manifest;
        const segment=preview.inputs.find(r=>r.objectId===SEGMENT),plan=preview.inputs.find(r=>r.objectId===this.#scope.sceneId);
        if(!this.#fixture.cameraCPU||!segment||!plan)throw Error("frame-bound native execution required");
        this.segmentCameraEvidence(segment,plan);
        this.#store.grantRealLease(this.#resource,p,taskId,{...lease,manifestSha});
        const a=this.#store.claim(p,taskId);
        if(!a)throw Error("native claim blocked; verify original lease before release");
        const request=this.#store.beginSend(a);
        if(request===null)throw Error("native send blocked; no worker started");
        try{
            const m=JSON.parse(request),segment=m.inputs.find((x:FrozenInput)=>x.objectId===SEGMENT);
            const bytes=this.#store.readVersion(segment);
            if(hash(bytes)!==segment.sha256)throw Error("native Segment bytes changed");
            const dir=join(this.#dir,"native-h3",a.attemptId);
            mkdirSync(join(this.#dir,"native-h3"),{recursive:true,mode:0o700});
            mkdirSync(dir,{mode:0o700});
            durableJson(join(dir,"context.json"),{attemptId:a.attemptId,requestSha:a.requestSha,request,segmentSha:segment.sha256,segment:utf8.decode(bytes),leaseId,owner:lease.owner});
            this.launchNative(a,request,segment.sha256,leaseId,dir,"submit");
        }catch(e){this.#store.recover(p);this.notify();throw e;}
        return {attemptId:a.attemptId,state:"intent",requestSha:a.requestSha,leaseId};
    }
    reconcileGeneration(attemptId:string){
        this.requireNative();const p=this.#scope.projectId;
        if(this.#running||this.#fault)throw Error("director executor busy or faulted");
        const {row,permit,ref}=this.#store.nativeAttempt(p,attemptId);
        if(!["intent","running","unknown"].includes(row.state)||row.disputed)throw Error("native Attempt not reconcilable");
        const m=JSON.parse(row.request_json),segment=m.inputs.find((x:FrozenInput)=>x.objectId===SEGMENT);
        const dir=join(this.#dir,"native-h3",ref.attemptId);
        // Recovery never creates a missing context or send intent.
        const context=JSON.parse(readFileSync(join(dir,"context.json"),"utf8"));
        if(context.request!==row.request_json||context.requestSha!==ref.requestSha||context.segmentSha!==segment.sha256||hash(context.segment)!==segment.sha256||
           context.leaseId!==permit.id||context.owner!==permit.owner||!existsSync(join(dir,"send.json")))throw Error("native send evidence unavailable; do not resubmit");
        this.launchNative(ref,row.request_json,segment.sha256,String(permit.id),dir,"recover");
        return {attemptId,state:"reconciling"};
    }
    private launchNative(a:AttemptIdentity,request:string,segmentSha:string,leaseId:string,dir:string,action:"submit"|"recover"){
        if(this.#scheduled){clearImmediate(this.#scheduled);this.#scheduled=undefined;}
        this.#nativeRunning=true;
        this.#running=(async()=>{
            try{
                await runNative(this.#fixture.nativeH3!,this.#fixture.workflowRunner!,this.#python,dir,action);
                const r=terminalReceipt(dir,a,request,segmentSha,leaseId);
                const status=this.#store.recordRealAdapterReceipt(this.#resource,r);
                this.#recovery.push({attemptId:a.attemptId,state:"native_"+status});
            }catch{
                // A timeout, lost ack, changed evidence or unavailable output is never proof of no computation.
                this.#store.recover(a.projectId);
                this.#recovery.push({attemptId:a.attemptId,state:"native_unresolved_keep_lease"});
            }
        })().finally(()=>{this.#nativeRunning=false;this.#running=undefined;this.notify();this.kick();});
        this.notify();
    }
    #shotId(localId:string) { return "shot-"+hash(JSON.stringify([this.#scope.sceneId,localId])).slice(0,40); }
    pause(processId:string,paused:boolean) {const s=this.#scope;this.#store.pauseByUser(this.#user,s.projectId,s.canvasId,processId,paused);this.notify();this.kick();}
    cancelUnsent(taskId:string,expectedAttemptId:string|null) {
        const s=this.#scope,p=s.projectId;
        this.#store.assertScope(s);
        // Synchronous snapshot+command on the sole runtime writer, without an await.
        const data=this.#store.snapshot(p),task=data.tasks.find(t=>t.id===id(taskId));
        const attempts=data.attempts.filter(a=>a.task_id===taskId);
        const active=attempts.find(a=>["claimed","intent","running","unknown"].includes(String(a.state)));
        if(!task||!((task.status==="waiting"&&!active&&!attempts.some(a=>a.disputed)&&expectedAttemptId===null)||
            (task.status==="active"&&active?.state==="claimed"&&!active.disputed&&!active.cancel_requested&&active.id===expectedAttemptId)))
            throw new Error("task no longer provably unsent; refresh activity");
        this.#store.cancelByUser(this.#user,p,s.canvasId,taskId);this.notify();this.kick();
    }
    private instanceId(role:string){return "instance-"+hash(JSON.stringify([this.#scope.projectId,this.#scope.canvasId,this.#scope.sceneId,role])).slice(0,32);}
    private sessionRef(){
        const file=join(this.#dir,"codex-evidence","compiler-session.json");
        if(!existsSync(file))return undefined;
        const v=JSON.parse(readFileSync(file,"utf8"));
        if(v.projectId!==this.#scope.projectId||v.role!=="compiler"||typeof v.threadId!=="string"||!v.threadId||
            (v.instanceId!==undefined&&v.instanceId!==this.instanceId("compiler"))||
            (v.cwd!==undefined&&v.cwd!==resolve(this.#codex!.cwd)))throw Error("director session scope mismatch");
        return v.threadId as string;
    }
    private instances(){
        let sessionId:string|null=null,sessionState="none";
        if(this.#codex)try{sessionId=this.sessionRef()??null;sessionState=sessionId?"referenced":"none";}catch{sessionState="invalid";}
        return baseBindings.filter(b=>b.executor!=="h3-compiler-offline"&&b.executor!=="blender-camera-cpu").map(b=>({id:this.instanceId(b.role),role:b.role,executor:b.role==="frame"&&this.#fixture.cameraCPU?"blender-camera-cpu":b.role==="h3"&&this.#fixture.nativeH3?"h3-native":b.role==="compiler"&&this.#fixture.professional?"h3-compiler-offline":b.role==="compiler"&&this.#codex?"codex-compiler":b.executor,
            slot:b.role==="compiler"&&this.#codex?"codex-shared":b.role==="h3"?(this.#fixture.nativeH3?"gpu:0":null):"cpu-local",
            sessionId:b.role==="compiler"?sessionId:null,sessionState:b.role==="compiler"?sessionState:"none",
            waitingAttemptId:b.role==="compiler"?this.#waitingSlot:null,slotAttemptId:b.role==="compiler"?this.#slotAttempt:null}));
    }
    snapshot() {
        const s=this.#scope,p=s.projectId;
        if(!this.#store.hasProject(s)) return {...s,profile:this.#fixture.professional?"professional":"fixture",observation:this.observation(),initialized:false,fault:this.#fault,instances:this.instances(),recovery:this.#recovery,objects:[],tasks:[],processes:[],attempts:[],publications:[],artifacts:[],takes:[],relations:{inputs:[],dependencies:[]}};
        const data=this.#store.snapshot(p),labels=this.#store.businessLabels(s),artifacts=this.#store.artifacts(p);
        const sceneShortId=labels.label("scene",s.sceneId),revision=this.#store.currentRevision(s);
        const plan=this.#store.current(p,s.sceneId);
        const gate=this.#fixture.professional&&plan?this.#store.gate(plan):undefined;
        return {...s,storyShortId:this.#storyShortId,sceneShortId,revision,gate,batches:labels.batches,blockingBundles:labels.blocks,profile:this.#fixture.professional?"professional":"fixture",observation:this.observation(),initialized:true,fault:this.#fault,instances:this.instances(),recovery:this.#recovery,objects:this.#store.objects(s).map(o=>({...o,shortId:o.kind==="take"?labels.takeObject(o.id,o.versionId):labels.label(o.kind as ShortKind,String(o.id)),versionShortId:labels.version(o.id,o.versionId),shotId:o.id===this.#shotId("S01")?"S01":o.id===this.#shotId("S02")?"S02":null})),
            relations:this.#store.relations(p),
            processes:data.processes.map(r=>({id:r.id,commandId:r.command_id,paused:!!r.paused,workflowApproved:this.#store.workflowApproved(p,String(r.id))})),
            tasks:data.tasks.map(r=>({...(r.executor==="native-professional-text"&&r.role==="script"?(()=>{
                const stage=frozenTextParameters.parse(JSON.parse(String(r.parameters))).stageExecution;
                if(!stage)return {};
                const used=data.attempts.filter(a=>a.task_id===r.id).length;
                return {stageBudget:{maxAttempts:stage.plan.maxAttemptsPerStage,usedAttempts:used,remainingAttempts:Math.max(0,stage.plan.maxAttemptsPerStage-used),maxStepsPerAttempt:24}};
            })():{}),id:r.id,shortId:labels.label("task",String(r.id)),processId:r.process_id,key:r.task_key,role:r.role,instanceId:this.instanceId(String(r.role)),targetId:r.target_id,status:r.status,reason:r.reason,policy:r.policy,resultKind:r.result_kind,executor:r.executor,expectedParent:r.expected_parent})),
            attempts:data.attempts.map(r=>{
                // Only verified persisted request metadata; never expose raw prompts or arbitrary receipt text.
                const valid=typeof r.request_json==="string"&&hash(r.request_json)===r.request_sha;
                const m=valid?JSON.parse(String(r.request_json)) as FrozenRequest:null;
                const artifact=artifacts.find(a=>a.attempt_id===r.id);
                return {id:r.id,shortId:labels.attempt(r.id),taskId:r.task_id,ordinal:r.ordinal,executor:r.executor,state:r.state,requestSha:r.request_sha,
                    externalId:r.external_id,disputed:!!r.disputed,storedApplicable:!!r.applicable,currentApplicable:artifact?.applicable??null,artifactAvailable:artifact?.available??null,applicable:artifact?.applicable??false,cancelRequested:!!r.cancel_requested,
                    resultSha:r.result_sha,receiptRecorded:r.receipt_json!==null,manifestValid:valid,
                    frozenInputs:m?.inputs.map(x=>({objectId:x.objectId,versionId:x.versionId,versionShortId:labels.version(x.objectId,x.versionId),sha256:x.sha256,bytes:x.bytes}))??[],
                    frozenDependencies:m?.dependencies.map(x=>({taskId:x.taskId,attemptId:x.attemptId,shortId:labels.attempt(x.attemptId),sha256:x.result.sha256,bytes:x.result.bytes}))??[]};
            }),
            publications:this.#store.publications(p),
            takes:this.#store.takeViews(p).map(t=>({...t,shortId:labels.take(t.attemptId),segmentVersionShortId:labels.version(t.segmentId,t.segmentVersionId),attemptShortId:labels.attempt(t.attemptId)})),
            artifacts:artifacts.map(r=>{
                const available=r.available;let bundleShortId:string|undefined,bundleSha256:string|undefined;
                try{
                    const bytes=this.#store.readAttemptResult(p,r.attempt_id);
                    if(r.kind==="shot-evidence"){
                        const v=JSON.parse(bytes.toString());
                        if((v.evidenceKind==="blender-cpu-blocking-review"||v.evidenceKind==="blender-cpu-blocking-local-lens")&&v.attemptId===r.attempt_id){
                            const b=labels.blocks.find(b=>b.bundleSha256===v.bundleSha256&&b.sceneId===v.planRef?.objectId&&(v.evidenceKind==="blender-cpu-blocking-local-lens"?v.localProof?.basePlanSha256&&b.bundleSha256===v.localProof.sharedBundleSha256:b.planVersionId===v.planRef?.versionId));
                            bundleShortId=b?.shortId;bundleSha256=b?.bundleSha256;
                        }
                    }
                }catch{}
                const a=data.attempts.find(a=>a.id===r.attempt_id),t=a&&data.tasks.find(t=>t.id===a.task_id),objectId=(r as Record<string,unknown>).object_id;
                return {attemptId:r.attempt_id,shortId:labels.attempt(r.attempt_id),objectId,versionId:r.version_id,sourceVersionId:r.kind==="shot-evidence"?t?.expected_parent:undefined,versionShortId:labels.version(objectId,r.version_id??(r.kind==="shot-evidence"?t?.expected_parent:null)),kind:r.kind,sha256:(r as Record<string,unknown>).sha256,available,applicable:r.applicable,storedApplicable:r.storedApplicable,bundleShortId,bundleSha256};
            })};
    }
    readVersion(ref:VersionRef) { this.#store.assertScope(this.#scope);if(ref.projectId!==this.#scope.projectId) throw new Error("project mismatch");return this.#store.readVersion(ref); }
    readArtifact(attemptId:string) {this.#store.assertScope(this.#scope);return this.#store.readAttemptResult(this.#scope.projectId,id(attemptId));}
    reviewTakeTechnical(attemptId:string,sha:string){
        const s=this.#scope;const result=this.#store.technicalReview(this.#user,s.projectId,s.canvasId,attemptId,sha);this.notify();return result;
    }
    reviewTakeDirector(attemptId:string,sha:string,commandId:string,verdict:"pass"|"fail",notes:string){
        const s=this.#scope;const result=this.#store.directorReview(this.#reviewer,s.projectId,s.canvasId,attemptId,sha,commandId,verdict,notes);this.notify();return result;
    }
    chooseTake(attemptId:string,sha:string,commandId:string,expectedChoice:string|null,verdict:"selected"|"rejected"){
        const s=this.#scope;const result=this.#store.chooseReviewedTake(this.#user,s.projectId,s.canvasId,attemptId,sha,commandId,expectedChoice,verdict);this.notify();return result;
    }
    readTakeMedia(attemptId:string,sha:string){this.#store.assertScope(this.#scope);return this.#store.readTakeMedia(this.#scope.projectId,attemptId,sha);}
    private kick() {
        if(this.#closed||this.#fault)return;
        if(this.#running){this.#dirty=true;return;}
        if(this.#scheduled)return;
        this.#scheduled=setImmediate(()=>{
            this.#scheduled=undefined;
            let more=false;
            this.#running=this.step().then(v=>{more=v;}).catch(e=>{
                this.#fault=e instanceof Error?e.message:"director loop failed";
                // Only this loop owns dispatch; no new send after an ambiguous failure.
                this.#store.recover(this.#scope.projectId);
            }).finally(()=>{this.#running=undefined;this.notify();const again=more||this.#dirty;this.#dirty=false;if(again)this.kick();});
        });
    }
    private async step() {
        const s=this.#scope,p=s.projectId;
        if(!this.#store.hasProject(s)) return false;
        const data=this.#store.snapshot(p);
        for(const row of data.tasks) {
            // Real GPU claims only occur in the explicit owner dispatch command, never on a timer/restart.
            if(row.executor==="h3-native")continue;
            const taskId=String(row.id);
            let a:AttemptIdentity|null=null;
            let recovering=false;
            if(row.status==="waiting") a=this.#store.claim(p,taskId);
            else if(row.status==="active"){
                const claimed=data.attempts.find(r=>r.task_id===taskId&&r.state==="claimed");
                if(claimed) a={projectId:p,attemptId:String(claimed.id),executor:String(claimed.executor),requestId:String(claimed.request_id),requestSha:String(claimed.request_sha)};
                else if(row.executor==="native-professional-text"&&this.#fixture.scriptStage&&frozenTextParameters.parse(JSON.parse(String(row.parameters))).stageExecution){
                    const unknown=data.attempts.find(r=>r.task_id===taskId&&r.state==="unknown"&&!r.disputed);
                    if(unknown){a={projectId:p,attemptId:String(unknown.id),executor:String(unknown.executor),requestId:String(unknown.request_id),requestSha:String(unknown.request_sha)};recovering=true;}
                }
            }
            if(!a) continue;
            this.notify();
            // No GPU adapter exists in I2b. The store must deny it before a send intent.
            if(row.policy!=="local") throw new Error("non-local claim unexpectedly permitted");
            if(a.executor==="codex-compiler"){
                const sent=await this.executeCodex(a);
                if(sent)return true;
                continue;
            }
            const frameDelay=this.#fixture.frameDelayMs??this.#codex?.fixtureDelayMs??0;
            if(frameDelay&&a.executor==="cpu-frame") await new Promise(r=>setTimeout(r,frameDelay));
            if(this.#closed)return false;
            const request=recovering?String(data.attempts.find(r=>r.id===a!.attemptId)!.request_json):this.#store.beginSend(a);
            if(request===null) continue;
            this.notify();
            if(a.executor==="native-professional-text"){
                const {m}=this.frozen(a,request),params=frozenTextParameters.parse(JSON.parse(m.parameters));
                if(m.role!==params.role||row.role!==params.role||row.result_kind!=="receipt")throw Error("professional role mismatch");
                if(params.stageExecution){
                    const stage=params.stageExecution,executor=this.#fixture.scriptStage;
                    if(!executor)throw Error("D7 stage executor unavailable");
                    const ctx=this.#store.stageContext(p,row as TaskRow,stage);
                    const current=this.#store.snapshot(p).attempts.find(x=>x.id===a.attemptId)!;
                    const ordinal=Number(current.ordinal);
                    if(ordinal>stage.plan.maxAttemptsPerStage)throw Error("stage attempt budget exhausted");
                    const prior=ordinal>1?data.attempts.find(x=>x.task_id===row.id&&Number(x.ordinal)===ordinal-1&&x.state==="failed"&&!x.disputed&&x.receipt_json!==null):undefined;
                    const retryOrigin=prior?{attemptId:String(prior.id),requestSha:String(prior.request_sha),ordinal:Number(prior.ordinal)}:undefined;
                    const observedReads:Omit<ReturnType<typeof readScriptRange>,"text">[]=[];
                    const record=(receipt:Receipt)=>recovering?this.#store.reconcileUnknown(this.#resource,receipt,"director-recovery","Verified exact native stage run, configuration and archive"):this.#store.recordAdapterReceipt(this.#resource,receipt);
                    let received=false,accepting=false;
                    try{
                        const output=await executor({plan:stage.plan,step:ctx.step,directory:ctx.directory,source:ctx.source,parent:ctx.parent,settled:ctx.settled,groupId:params.groupId,model:params.model,
                            taskId:m.taskId,attemptId:a.attemptId,requestSha:a.requestSha,attemptOrdinal:ordinal,baseConfigSha:stage.baseConfigSha,recoveryOnly:recovering,retryOrigin,
                            previous:ctx.settled.map(c=>({taskKey:c.taskKey,attemptId:c.attemptId,sha256:scriptCheckpointSha(c),summary:c.payload.summary})),
                            readRange:(chapterKey,start,end)=>{
                                if(!stage.plan.cumulativeKeys.includes(chapterKey)||ctx.step.stage==="T1"&&chapterKey!==ctx.step.chapterKey)throw Error("stage read outside scope");
                                const result=this.#store.readScriptSourceRange(p,s.canvasId,stage.plan.sourceRef,chapterKey,start,end);
                                const {text,...proof}=result;observedReads.push(proof);return result;
                            },
                            readCheckpoint:(key)=>{const cp=ctx.settled.find(c=>c.taskKey===key);if(!cp)throw Error("stage checkpoint unavailable");return structuredClone(cp);},
                            readParent:()=>ctx.parent?structuredClone(ctx.parent.candidate):null
                        });
                        received=true;
                        if(!output.text.trim())throw Error("stage result empty");
                        const cp=validateStageCheckpoint({
                            planSha:scriptStagePlanSha(stage.plan),taskKey:ctx.step.key,taskId:m.taskId,attemptId:a.attemptId,requestSha:a.requestSha,
                            attemptOrdinal:ordinal,skillSha:output.skillSha,baseConfigSha:output.baseConfigSha,
                            inputs:ctx.step.dependencies.map(k=>{const c=ctx.settled.find(x=>x.taskKey===k)!;return {taskKey:k,attemptId:c.attemptId,sha256:scriptCheckpointSha(c)};}),
                            payload:output.payload
                        },stage.plan,ctx.source,ctx.directory,ctx.parent,ctx.settled,{taskKey:ctx.step.key,taskId:m.taskId,attemptId:a.attemptId,requestSha:a.requestSha,ordinal,baseConfigSha:stage.baseConfigSha,observedReads});
                        const threadId=roleThreadId(s.canvasId,"script");
                        let scriptDelivery;
                        if(cp.payload.stage==="T4"){
                            const candidate=cp.payload.candidate;
                            validateScriptIdentityInputs(candidate,ctx.parent?.candidate??null);
                            scriptDelivery={role:"script",projectId:p,canvasId:s.canvasId,taskId:m.taskId,attemptId:a.attemptId,requestSha:a.requestSha,threadId,runId:a.attemptId,sourceSha:ctx.source.sha256,expectedParent:stage.plan.expectedParent,candidate,sha256:hash(JSON.stringify(candidate))};
                        }
                        accepting=true;
                        record({...a,outcome:"success",externalId:a.attemptId,evidence:"D7 verified stage checkpoint",content:Buffer.from(JSON.stringify({role:"script",projectId:p,canvasId:s.canvasId,taskId:m.taskId,attemptId:a.attemptId,requestSha:a.requestSha,threadId,runId:a.attemptId,stageCheckpoint:cp,observedReads,text:output.text,usage:output.usage,approved:false,...(scriptDelivery?{scriptDelivery}:{})}))});
                    }catch(e){
                        // A completed adapter response can be rejected deterministically; a
                        // transport or publication transaction fault remains ambiguous.
                        if(accepting||(!received&&!(e instanceof NativeTextTerminalError))){
                            if(recovering){
                                this.#recovery.push({attemptId:a.attemptId,state:"stage_receipt_unresolved"});
                                return false; // no positive evidence; remain unknown, never resend
                            }
                            throw e;
                        }
                        record({...a,outcome:"failed",externalId:a.attemptId,evidence:e instanceof NativeTextTerminalError?"native_stage_"+e.status+(e.reason?":"+e.reason:""):"invalid_script_stage_checkpoint"});
                    }
                    return true;
                }
                if(!this.#fixture.professionalText)throw Error("native professional text unavailable");
                // A transport failure after send intent is ambiguous: the existing loop
                // marks unknown and stops dispatch; it must not blindly resubmit.
                const source=params.sourceSha?this.readScriptSource():null;
                if(params.sourceSha&&(!source||source.ref!=="S@1"||source.sha256!==params.sourceSha||params.role!=="script"))throw Error("script source mismatch");
                let output:Awaited<ReturnType<TextExecutor>>;
                try{
                    if(params.interactiveRevision){
                        const r=params.interactiveRevision;
                        if(!source||r.threadId!==roleThreadId(s.canvasId,"script"))throw Error("revision binding mismatch");
                        const candidate=validateScriptCandidate(source,r.candidate),sha256=hash(JSON.stringify(candidate));
                        const scriptDelivery={role:"script" as const,projectId:p,canvasId:s.canvasId,taskId:m.taskId,attemptId:a.attemptId,requestSha:a.requestSha,threadId:r.threadId,runId:a.attemptId,sourceSha:source.sha256,expectedParent:params.expectedKnowledge??null,candidate,sha256};
                        output={role:"script",projectId:p,canvasId:s.canvasId,taskId:m.taskId,attemptId:a.attemptId,requestSha:a.requestSha,threadId:r.threadId,runId:a.attemptId,skillSha:r.skillSha,model:params.model,usage:{},toolCalls:[{file:"script_candidate_stage",sha256}],text:"用户显式修订的本地验证与提交",interactiveOrigin:{threadId:r.threadId,runId:r.runId},scriptDelivery};
                     }else {
                        const rejected=new Set(data.tasks.filter(t=>t.role==="script"&&t.executor==="native-professional-text"&&t.status==="failed"&&t.reason==="invalid_script_candidate").map(t=>String(t.id)));
                        const recoverDeliveries=source&&params.expectedKnowledge===null?data.attempts.filter(x=>rejected.has(String(x.task_id))&&x.state==="failed"&&!x.disputed).map(x=>({taskId:String(x.task_id),attemptId:String(x.id),requestSha:String(x.request_sha)})):undefined;
                        output=await this.#fixture.professionalText({...params,...(recoverDeliveries?.length?{recoverDeliveries}:{}),...(source?{scriptSource:{ref:"S@1" as const,sha256:source.sha256,text:source.text}}:{}),projectId:p,canvasId:s.canvasId,taskId:m.taskId,attemptId:a.attemptId,requestSha:a.requestSha});}
                }catch(e){
                    if(!(e instanceof NativeTextTerminalError))throw e;
                    this.#store.recordAdapterReceipt(this.#resource,{...a,outcome:"failed",externalId:a.attemptId,evidence:"native_text_"+e.status});
                    return true;
                }
                if(output.role!==m.role||output.projectId!==p||output.canvasId!==s.canvasId||output.taskId!==m.taskId||
                   output.attemptId!==a.attemptId||output.runId!==a.attemptId||output.requestSha!==a.requestSha||
                   output.threadId!==roleThreadId(s.canvasId,params.role)||output.model!==params.model||!output.text.trim())throw Error("professional result binding mismatch");
                if(source){
                    try{
                        if(output.recoveryOrigin){
                            const origin=output.recoveryOrigin,old=data.attempts.find(x=>x.id===origin.attemptId&&x.task_id===origin.taskId&&x.request_sha===origin.requestSha&&x.state==="failed"&&!x.disputed);
                            const task=data.tasks.find(t=>t.id===origin.taskId&&t.status==="failed"&&t.reason==="invalid_script_candidate"&&t.role==="script"&&t.executor==="native-professional-text");
                            if(params.expectedKnowledge!==null||!old||!task||origin.threadId!==output.threadId||origin.candidateSha!==output.scriptDelivery?.sha256)throw Error("invalid recovery origin");
                        }
                        const delivery=output.scriptDelivery;
                        if(!delivery||delivery.role!=="script"||delivery.projectId!==p||delivery.canvasId!==s.canvasId||delivery.threadId!==output.threadId||delivery.runId!==output.runId||delivery.taskId!==m.taskId||delivery.attemptId!==a.attemptId||delivery.requestSha!==a.requestSha||delivery.sourceSha!==source.sha256||delivery.expectedParent!==(params.expectedKnowledge??null)||delivery.sha256!==hash(JSON.stringify(delivery.candidate))||!output.toolCalls.some(c=>(c as {file?:string}).file==="script_candidate_stage"))throw Error("script tool delivery binding mismatch");
                        validateScriptIdentityInputs(validateScriptCandidate(source,delivery.candidate),params.expectedKnowledge?this.readScriptCandidate(params.expectedKnowledge)?.candidate??null:null);
                    }
                    catch(e){
                        console.warn("SCRIPT_CANDIDATE_REJECTED",JSON.stringify({runId:output.runId,category:e instanceof Error?e.name:"Error"}));
                        this.#store.recordAdapterReceipt(this.#resource,{...a,outcome:"failed",externalId:output.runId,evidence:"invalid_script_candidate"});
                        return true;
                    }
                }
                this.#store.recordAdapterReceipt(this.#resource,{...a,outcome:"success",externalId:output.runId,evidence:"Native professional text archive",content:Buffer.from(JSON.stringify({...output,approved:false}))});
                return true;
            }
            if(a.executor==="blender-camera-cpu"){
                let output:Buffer;
                try{
                    const {m,inputs}=this.frozen(a,request),{intent}=JSON.parse(m.parameters);
                    const plan=inputs.find(x=>x.objectId===s.sceneId),shot=inputs.find(x=>x.objectId===this.#shotId(intent.shotId));
                    if(!plan||!shot||intent.projectId!==s.canvasId)throw Error("camera frozen input mismatch");
                    const {content:planContent,...planRef}=plan,{content:shotContent,...shotRef}=shot;
                    const dir=join(this.#dir,"camera-evidence",a.attemptId);
                    mkdirSync(join(this.#dir,"camera-evidence"),{recursive:true,mode:0o700});mkdirSync(dir,{mode:0o700});
                    const localProof=intent.motion==="BLOCKING_LOCAL_LENS"?this.#store.localPlanProof(s,this.#dir,planRef,shotRef,localBlockingIntent.parse(intent)):undefined;
                    durableJson(join(dir,"context.json"),{attemptId:a.attemptId,requestSha:a.requestSha,request,projectId:p,canvasId:s.canvasId,shotId:intent.shotId,planRef,shotRef,intent,...(localProof?{localProof}:{})});
                    const expected={requestSha:a.requestSha,planRef,shotRef,canvasId:s.canvasId};
                    if(localProof){
                        if(!this.#fixture.cameraLocalCPU)throw Error("local camera CPU disabled");
                        output=await executeLocalLens(this.#dir,this.#python,a.attemptId,this.#fixture.cameraLocalCPU,expected,Buffer.from(planContent));
                        // Validate against the accepted frozen inputs before recording the result.
                        this.#store.localPlanProof(s,this.#dir,planRef,shotRef,localBlockingIntent.parse(intent));
                    }else output=await executeProfessionalFrame(this.#dir,this.#python,a.attemptId,this.#fixture.cameraCPU!,expected);
                }catch(e){
                    this.#store.recordAdapterReceipt(this.#resource,{...a,outcome:"failed",externalId:"camera-"+a.attemptId,evidence:"actual CPU camera review failed; inspect private attempt evidence"});
                    return true;
                }
                this.#store.recordAdapterReceipt(this.#resource,{...a,outcome:"success",externalId:"camera-"+a.attemptId,evidence:"WAR-151 actual Blender CPU assembly and reopen",content:output});
                return true;
            }
            if(a.executor==="h3-compiler-offline"){
                let output:Buffer;
                try{
                    const {m,inputs,dependencies}=this.frozen(a,request);
                    const plan=inputs.find(x=>x.objectId===this.#scope.sceneId);
                    if(!plan||!this.#store.gate({projectId:p,objectId:plan.objectId,versionId:plan.versionId}).wholePlan)throw Error("formal Plan Gate changed");
                    const parameters=JSON.parse(m.parameters);
                    const frames=this.#fixture.cameraCPU?this.frameDependencies(dependencies.map(d=>d.attemptId),plan,inputs.filter(x=>x.objectId!==s.sceneId)):undefined;
                    if(frames&&JSON.stringify(frames)!==JSON.stringify(parameters.cameraEvidence))throw Error("frozen camera evidence mismatch");
                    output=compileProfessional(this.#dir,this.#python,this.#fixture.workflowRunner!,parameters.handoffSha256,Buffer.from(plan.content),a.requestSha,frames);
                    if(frames?.some(f=>f.local)){
                        const after=this.frameDependencies(dependencies.map(d=>d.attemptId),plan,inputs.filter(x=>x.objectId!==s.sceneId));
                        if(!isDeepStrictEqual(after,frames)||!this.#store.gate(plan).wholePlan)throw Error("local camera dependencies changed during compile");
                    }
                }catch(e){
                    this.#store.recordAdapterReceipt(this.#resource,{...a,outcome:"failed",externalId:"compile-"+a.attemptId,evidence:e instanceof Error?e.message:"professional compiler failed"});
                    return true;
                }
                this.#store.recordAdapterReceipt(this.#resource,{...a,outcome:"success",externalId:"compile-"+a.attemptId,evidence:"WAR-38 actual offline compiler",content:output});
                return true;
            }
            const output=this.executeCpu(a,request);
            this.#store.recordAdapterReceipt(this.#resource,{...a,outcome:"success",externalId:"cpu-"+a.attemptId,evidence:"I2b deterministic CPU fixture",content:output});
            return true;
        }
        return false;
    }
    private frozen(a:AttemptIdentity,request:string) {
        if(hash(request)!==a.requestSha) throw new Error("frozen request mismatch");
        const m=JSON.parse(request) as FrozenRequest;
        if(m.projectId!==a.projectId||m.attemptId!==a.attemptId||m.requestId!==a.requestId||m.executor!==a.executor||m.policy!=="local") throw new Error("executor identity mismatch");
        const check=(bytes:Buffer,ref:{sha256:string;bytes:number})=>{
            if(bytes.length!==ref.bytes||hash(bytes)!==ref.sha256) throw new Error("actual input mismatch");
            return {sha256:hash(bytes),bytes:bytes.length};
        };
        const inputs=m.inputs.map(r=>{const bytes=this.#store.readVersion(r);return {...r,...check(bytes,r),content:utf8.decode(bytes)};});
        const dependencies=m.dependencies.map(d=>{const bytes=this.#store.readAttemptResult(a.projectId,d.attemptId);return {...d,actual:check(bytes,d.result),content:utf8.decode(bytes)};});
        return {m,inputs,dependencies};
    }
    private executeCpu(a:AttemptIdentity,request:string) {
        const {m,inputs:actualInputs,dependencies:actualDeps}=this.frozen(a,request);
        const inputs=actualInputs.map(({content,...r})=>r),dependencies=actualDeps.map(({content,...d})=>d);
        // parentBlob is CAS metadata only; do not read it as input.
        const kind=m.executor==="cpu-frame"?"shot-evidence/1":m.executor==="cpu-compiler"?"segment-manifest/1":null;
        if(!kind) throw new Error("unknown CPU executor");
        return Buffer.from(JSON.stringify({kind,fixture:true,...(kind==="segment-manifest/1"?{prompt:"CPU fixture only; not a generation prompt"}:{}),requestSha:a.requestSha,parameters:JSON.parse(m.parameters),inputs,dependencies}));
    }
    private async executeCodex(a:AttemptIdentity){
        const c=this.#codex;if(!c)throw new Error("Codex executor not configured");
        while(!this.#closed&&!c.acquire()){
            if(this.#waitingSlot!==a.attemptId){this.#waitingSlot=a.attemptId;this.notify();}
            await new Promise(r=>setTimeout(r,100));
        }
        this.#waitingSlot=null;
        if(this.#closed)return false;
        this.#slotAttempt=a.attemptId;this.notify();
        try{return await this.executeCodexLocked(a,c);}finally{this.#slotAttempt=null;c.release();this.notify();}
    }
    private async executeCodexLocked(a:AttemptIdentity,c:CodexOptions){
        const dir=join(this.#dir,"codex-evidence");mkdirSync(dir,{recursive:true,mode:0o700});
        const sessionFile=join(dir,"compiler-session.json");
        const prior=this.sessionRef();
        const base=join(dir,a.attemptId);
        let threadId="",turnId="",sent=false;
        let audit:ReturnType<DirectorRuntime["frozen"]>|undefined;
        const result=await c.runTurn({cwd:c.cwd,threadId:prior,model:c.model,effort:c.effort,emit:c.emit,schema:outputSchema,
            onThread:thread=>{threadId=thread;durableJson(sessionFile,{threadId,role:"compiler",projectId:a.projectId,instanceId:this.instanceId("compiler"),cwd:resolve(c.cwd)},true);this.notify();},
            beforeSend:()=>{
                if(this.#closed)return null;
                const request=this.#store.beginSend(a);
                if(request===null)return null;
                sent=true;audit=this.frozen(a,request);
                const {m}=audit;
                if(m.executor!=="codex-compiler"||JSON.stringify(JSON.parse(m.parameters))!==JSON.stringify({kind:"text-compiler-probe",model:c.model,effort:c.effort}))throw new Error("frozen model parameters mismatch");
                const prompt=this.compilerPrompt(audit);
                durableJson(base+".send.json",{attempt:a,threadId,request,prompt,promptSha:hash(prompt),clients:c.clients(),at:Date.now()});
                return prompt;
            },
            onTurn:turn=>{
                if(turnId){if(turnId===turn)return;throw Error("director turn identity changed");}
                if(!turn||!threadId)throw Error("director turn identity missing");
                turnId=turn;
                durableJson(base+".turn.json",{attempt:a,threadId,turnId,at:Date.now()});
                const bound=this.#store.bindAdapterExternal(this.#resource,a,threadId+":"+turnId);
                if(bound==="conflict")throw new Error("Codex identity conflict");
                this.notify();
            }
        });
        if(!sent||result===null)return false;
        const r=result as {output?:string;status?:string;threadId?:string;turnId?:string};
        if(!audit||!turnId||r.threadId!==threadId||r.turnId!==turnId||r.status!=="completed"||!r.output)throw new Error("Codex completion not established");
        const output=this.compilerOutput(a,audit,threadId,turnId,r.output);
        durableJson(base+".result.json",{attempt:a,threadId,turnId,at:Date.now(),status:"completed",raw:r.output,output:output.toString("utf8"),outputSha:hash(output)});
        this.#fixture.receiptCut?.("before-receipt");
        const receipt=this.#store.recordAdapterReceipt(this.#resource,{...a,outcome:"success",externalId:threadId+":"+turnId,evidence:"Codex structured completed turn",content:output});
        if(receipt==="conflict")throw new Error("Codex receipt conflict");
        this.#fixture.receiptCut?.("after-receipt");
        return true;
    }
    private compilerPrompt(audit:ReturnType<DirectorRuntime["frozen"]>){
        const {m,inputs,dependencies}=audit;
        return "Compile a short two-shot video planning text from these frozen data only. This is a non-generation integration probe, not media approval. Return a concise English prompt and shotSummary. Do not call tools. Data:\n"+JSON.stringify({parameters:JSON.parse(m.parameters),inputs,dependencies});
    }
    private compilerOutput(a:AttemptIdentity,audit:ReturnType<DirectorRuntime["frozen"]>,threadId:string,turnId:string,raw:string){
        const parsed=JSON.parse(raw) as {prompt?:unknown;shotSummary?:unknown};
        if(!parsed||typeof parsed.prompt!=="string"||!parsed.prompt.trim()||typeof parsed.shotSummary!=="string"||!parsed.shotSummary.trim()||Object.keys(parsed).length!==2)throw Error("invalid Codex compiler output");
        return Buffer.from(JSON.stringify({kind:"segment-manifest/1",probe:true,prompt:parsed.prompt,shotSummary:parsed.shotSummary,
            requestSha:a.requestSha,parameters:JSON.parse(audit.m.parameters),inputs:audit.inputs.map(({content,...x})=>x),dependencies:audit.dependencies.map(({content,...x})=>x),threadId,turnId}));
    }
    // Only locally persisted completed-turn evidence from this exact attempt is trusted.
    // Missing or contradictory files leave the attempt unknown; never initiate another turn.
    private recoverCompleted(){
        if(!this.#codex)return;
        const p=this.#scope.projectId;
        for(const r of this.#store.snapshot(p).attempts.filter(x=>x.state==="unknown"&&x.executor==="codex-compiler")){
            const a:AttemptIdentity={projectId:p,attemptId:String(r.id),executor:String(r.executor),requestId:String(r.request_id),requestSha:String(r.request_sha)};
            const base=join(this.#dir,"codex-evidence",id(a.attemptId));
            if(!existsSync(base+".result.json")){this.#recovery.push({attemptId:a.attemptId,state:"no_completed_result"});continue;}
            try{
                const read=(suffix:string)=>JSON.parse(readFileSync(base+suffix+".json","utf8"));
                const send=read(".send"),turn=read(".turn"),result=read(".result");
                const match=(v:any)=>v&&v.projectId===a.projectId&&v.attemptId===a.attemptId&&v.executor===a.executor&&v.requestId===a.requestId&&v.requestSha===a.requestSha;
                if(r.disputed||r.receipt_json!==null||![send,turn,result].every(x=>match(x.attempt)))throw Error("receipt identity");
                const {threadId,turnId}=turn;
                if(typeof threadId!=="string"||!threadId||typeof turnId!=="string"||!turnId||send.threadId!==threadId||result.threadId!==threadId||result.turnId!==turnId||
                    r.external_id!==threadId+":"+turnId||result.status!=="completed"||send.request!==r.request_json)throw Error("receipt scope");
                const audit=this.frozen(a,send.request);
                if(JSON.stringify(JSON.parse(audit.m.parameters))!==JSON.stringify({kind:"text-compiler-probe",model:this.#codex.model,effort:this.#codex.effort}))throw Error("receipt parameters");
                const prompt=this.compilerPrompt(audit);
                if(send.prompt!==prompt||send.promptSha!==hash(prompt))throw Error("receipt prompt");
                const output=this.compilerOutput(a,audit,threadId,turnId,result.raw);
                if(result.output!==output.toString("utf8")||result.outputSha!==hash(output))throw Error("receipt output");
                const status=this.#store.reconcileUnknown(this.#resource,{...a,outcome:"success",externalId:r.external_id,evidence:"Codex structured completed turn",content:output},"director-recovery","Verified durable completed-turn sidecars "+result.outputSha);
                this.#recovery.push({attemptId:a.attemptId,state:status});
            }catch{this.#recovery.push({attemptId:a.attemptId,state:"evidence_unverified"});}
        }
    }
    async stop(){
        if(this.#closed)return;
        this.#closed=true;if(this.#scheduled)clearImmediate(this.#scheduled);
        await this.#running;
        this.#store.close();unlinkSync(this.#lock);
    }
    close() {
        if(this.#nativeRunning)throw Error("native worker still running; use stop");
        if(this.#closed)return;
        this.#closed=true;if(this.#scheduled)clearImmediate(this.#scheduled);
        this.#store.close();unlinkSync(this.#lock);
    }
}
