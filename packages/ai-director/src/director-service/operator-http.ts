import {scriptQueryInput} from "../director-domain/script-query.js";
/** Compatibility adapters for existing Director business operations.
 * No task dispatch, model, resource API, generic RPC or Agent authority. */
import {z} from "zod";
import {timingSafeEqual} from "node:crypto";
import type {DirectorRuntime} from "./runtime.js";
import {stageSkillVersions} from "../director-domain/script-stage.js";
import {chapterInputs} from "../director-domain/script-source-directory.js";
import {textParameters,interactiveRevisionSchema} from "./professional-text.js";
import {scriptObjectId,scriptObjectVersionRef} from "../director-domain/script-object-revisions.js";
import {knowledgeRef,documentCommit,workCommit,creativeDecisionInput} from "../director-domain/knowledge-documents.js";
const identity=z.string().regex(/^[A-Za-z0-9_-]{1,128}$/);
const digest=z.string().regex(/^[a-f0-9]{64}$/);
const media=z.object({attemptId:identity,sha256:digest});
const gate=z.object({versionId:identity});
const save=z.object({commandId:identity,expectedParent:identity.nullable(),raw:z.string().min(1).max(2_000_000),choice:z.enum(["cancel","queue","hold"]).optional()}).strict();
const review=gate.extend({assessments:z.array(z.object({id:identity,gate:z.enum(["intentA","shotB"]),member:z.string().min(1).max(256),result:z.enum(["pass","fail"])}).strict()).min(1).max(100),risks:z.array(z.unknown()).max(100)}).strict();
const decision=gate.extend({decision:z.object({id:identity,gate:z.enum(["intentA","shotB"]),verdict:z.enum(["approved","rejected","conditionally_approved"]),checkIds:z.array(identity).max(100),rationale:z.string().max(4000).optional(),acceptedRisks:z.array(z.unknown()).max(100).optional()}).strict()}).strict();
const directorReview=media.extend({commandId:identity,verdict:z.enum(["pass","fail"]),notes:z.string().min(1).max(4000)}).strict();
const choose=media.extend({commandId:identity,expectedChoice:identity.nullable(),verdict:z.enum(["selected","rejected"])}).strict();
const revision=z.object({editId:identity,versionId:identity,choice:z.enum(["cancel","queue","hold"])}).strict();
const pause=z.object({processId:identity,paused:z.boolean()}).strict();
const cancel=z.object({taskId:identity,expectedAttemptId:identity.nullable()}).strict();
const empty=z.object({}).strict();
function route<T>(role:"owner"|"reviewer"|"read",schema:z.ZodType<T>,run:(runtime:DirectorRuntime,input:T)=>unknown){
    return {role,parse:(input:unknown)=>schema.parse(input),run:(runtime:DirectorRuntime,input:unknown)=>run(runtime,schema.parse(input))};
}
function scriptState(r:DirectorRuntime){
    const source=r.readScriptSource(),latest=r.latestScriptCandidate(),objects=r.listScriptObjectRevisions();
    const s=r.snapshot();
    return {bound:true,sourceImported:!!source,complete:!!latest&&objects.length>0,
        tasks:s.tasks,attempts:s.attempts.map(a=>({taskId:a.taskId,state:a.state,disputed:a.disputed}))};
}
export const operatorRoutes={
    "/director/operator/script/state":route("read",empty,r=>scriptState(r)),
    "/director/operator/script/prepare":route("owner",empty,r=>scriptState(r)),
    "/director/operator/recycle/list":route("read",empty,(r)=>r.listRecycleItems()),
    "/director/operator/recycle/change":route("owner",z.object({kind:z.enum(["knowledge-version","professional-work"]),ref:knowledgeRef,action:z.enum(["recycle","restore"])}).strict(),(r,v)=>v.kind==="professional-work"?r.recycleProfessionalWork(v.ref,v.action):r.recycleKnowledgeVersion(v.ref,v.action)),
    "/director/operator/knowledge/catalog":route("read",empty,(r)=>r.knowledgeCatalog()),
    "/director/operator/knowledge/read":route("read",z.object({ref:knowledgeRef}).strict(),(r,v)=>r.readKnowledge(v.ref)),
    // Explicit trusted owner route only. Professional Agent write grants follow in E1c-2.
    "/director/operator/knowledge/document/save":route("owner",documentCommit,(r,v)=>r.saveKnowledgeDocument(v.owner,v)),
    "/director/operator/knowledge/work/save":route("owner",workCommit,(r,v)=>r.saveProfessionalWork(v.owner,v)),
    "/director/operator/knowledge/decision/save":route("owner",creativeDecisionInput,(r,v)=>r.saveCreativeDecision(v)),
    "/director/operator/script/import":route("owner",z.object({text:z.string().min(1).max(100000)}).strict(),(r,v)=>r.importScriptSource(v.text)),
    "/director/operator/script/source":route("read",z.object({ref:z.string().regex(/^S@[1-9][0-9]*$/).optional()}).strict(),(r,v)=>r.readScriptSource(v.ref)),
    "/director/operator/script/query":route("read",scriptQueryInput,(r,v)=>r.queryScript(v)),
    "/director/operator/script/directory":route("read",z.object({ref:z.string().regex(/^S@[1-9][0-9]*$/)}).strict(),(r,v)=>r.readScriptDirectory(v.ref)),
    "/director/operator/script/append":route("owner",z.object({ref:z.string().regex(/^S@[1-9][0-9]*$/),sourceSha:digest,text:z.string().min(1).max(2000000),chapters:chapterInputs}).strict(),(r,v)=>r.appendScriptSource(v.ref,v.sourceSha,v.text,v.chapters)),
    "/director/operator/script/stages/directory":route("owner",z.object({ref:z.string().regex(/^S@[1-9][0-9]*$/),sourceSha:digest,chapters:chapterInputs}).strict(),(r,v)=>r.freezeScriptDirectory(v.ref,v.sourceSha,v.chapters)),
    "/director/operator/script/stages/start":route("owner",z.object({commandId:identity,groupId:z.string().min(1),model:z.enum(["gpt-6-luna","gpt-6.1-terra"]),sourceSha:digest,expectedKnowledge:z.string().regex(/^N@[1-9][0-9]*$/).nullable(),targetThrough:z.number().int().positive(),contractSha:digest,skills:stageSkillVersions,baseConfigs:stageSkillVersions,maxAttemptsPerStage:z.number().int().min(1).max(4)}).strict(),(r,v)=>r.startScriptStages(v)),
    "/director/operator/script/process":route("owner",z.object({commandId:identity,groupId:z.string().min(1),model:z.enum(["gpt-6-luna","gpt-6.1-terra"]),sourceSha:digest,expectedKnowledge:z.string().regex(/^N@[1-9][0-9]*$/).nullable()}).strict(),(r,v)=>r.startScriptAnalysis(v)),
    "/director/operator/script/revise":route("owner",z.object({groupId:z.string().min(1),model:z.enum(["gpt-6-luna","gpt-6.1-terra"]),sourceSha:digest,expectedKnowledge:z.string().regex(/^N@[1-9][0-9]*$/),revision:interactiveRevisionSchema}).strict(),(r,v)=>r.startScriptRevision(v)),
    "/director/operator/script/receipt":route("read",z.object({taskId:identity}).strict(),(r,v)=>r.scriptReceipt(v.taskId)),
    "/director/operator/script/latest":route("read",empty,(r)=>r.latestScriptCandidate()),
    "/director/operator/script/objects":route("read",z.object({snapshotRef:z.string().regex(/^N@[1-9][0-9]*$/).optional()}).strict(),(r,v)=>r.listScriptObjectRevisions(v.snapshotRef)),
    "/director/operator/script/object-history":route("read",z.object({objectRef:scriptObjectId}).strict(),(r,v)=>r.scriptObjectHistory(v.objectRef)),
    "/director/operator/script/object":route("read",z.object({ref:scriptObjectVersionRef}).strict(),(r,v)=>r.readScriptObjectRevision(v.ref)),
    "/director/operator/script/knowledge":route("read",z.object({ref:z.string().regex(/^N@[1-9][0-9]*$/)}).strict(),(r,v)=>r.readScriptCandidate(v.ref)),
    "/director/operator/professional-text/start":route("owner",textParameters.extend({commandId:identity}).strict(),(r,v)=>r.startProfessionalText(v)),
    "/director/operator/professional-text/read":route("read",z.object({attemptId:identity}).strict(),(r,v)=>r.readProfessionalText(v.attemptId)),
    "/director/operator/plan/read":route("read",gate.strict(),(r,v)=>{
        const s=r.snapshot();return {versionId:v.versionId,raw:r.readVersion({projectId:s.projectId,objectId:s.sceneId,versionId:v.versionId}).toString("utf8")};
    }),
    "/director/operator/gate/read":route("read",gate.strict(),(r,v)=>r.readGate(v.versionId)),
    "/director/operator/plan/save":route("owner",save,(r,v)=>r.savePlan(v.commandId,v.expectedParent,v.raw,v.choice)),
    "/director/operator/revision/choose":route("owner",revision,(r,v)=>r.chooseCurrentRevision(v.editId,v.versionId,v.choice)),
    "/director/operator/gate/review":route("reviewer",review,(r,v)=>r.reviewPlan(v.versionId,v.assessments,v.risks)),
    "/director/operator/gate/decision":route("owner",decision,(r,v)=>r.decidePlan(v.versionId,v.decision)),
    "/director/operator/take/media":route("read",media.strict(),(r,v)=>r.readTakeMedia(v.attemptId,v.sha256)),
    "/director/operator/take/technical":route("owner",media.strict(),(r,v)=>r.reviewTakeTechnical(v.attemptId,v.sha256)),
    "/director/operator/take/director":route("reviewer",directorReview,(r,v)=>r.reviewTakeDirector(v.attemptId,v.sha256,v.commandId,v.verdict,v.notes)),
    "/director/operator/take/choice":route("owner",choose,(r,v)=>r.chooseTake(v.attemptId,v.sha256,v.commandId,v.expectedChoice,v.verdict)),
    "/director/operator/task/pause":route("owner",pause,(r,v)=>{r.pause(v.processId,v.paused);return null;}),
    "/director/operator/task/cancel-unsent":route("owner",cancel,(r,v)=>{r.cancelUnsent(v.taskId,v.expectedAttemptId);return null;}),
    "/director/operator/status":route("read",empty,(r)=>{
        const s=r.snapshot();return {profile:s.profile,initialized:s.initialized,observation:s.observation,storyShortId:"storyShortId" in s?s.storyShortId:undefined,sceneShortId:"sceneShortId" in s?s.sceneShortId:undefined,revision:"revision" in s?s.revision:null,gate:"gate" in s?s.gate:null,objects:s.objects,processes:s.processes,tasks:s.tasks,attempts:s.attempts.map(a=>({id:a.id,shortId:a.shortId,taskId:a.taskId,state:a.state,disputed:a.disputed,cancelRequested:a.cancelRequested})),takes:s.takes.map(t=>({attemptId:t.attemptId,shortId:t.shortId,sha256:t.sha256,selectable:t.selectable,currentChoice:t.currentChoice}))};
    })
} as const;
export type OperatorConfig={owner:string;reviewer:string;lookup:(canvasId:string)=>DirectorRuntime|undefined};
export function validateOperatorConfig(config:OperatorConfig,readToken:string){
    if(![config.owner,config.reviewer].every(t=>/^[A-Za-z0-9_-]{32,128}$/.test(t))||new Set([config.owner,config.reviewer,readToken]).size!==3)throw Error("distinct Director authority credentials required");
}
export function operatorAuthorized(config:OperatorConfig,role:"owner"|"reviewer"|"read",header:unknown){
    if(role==="read")return true;
    const a=Buffer.from(typeof header==="string"?header:""),b=Buffer.from(config[role]);return a.length===b.length&&timingSafeEqual(a,b);
}
