import {scriptQueryInput} from "../../../ai-director/src/director-domain/script-query.js";
import {publicKnowledgeRef,internalKnowledgeRef,internalDocumentId,publicVersionPattern,nodeTalkIdentity} from "@infinite-canvas/shared/professional-ref";
// WAR-170 E0: bounded server-owned Director text adapter. Reuses native
// ToolLoopAgent, saved model channel and native chat archive. No domain writes.
import { createHash, randomUUID } from "node:crypto";
import { ToolLoopAgent, tool, stepCountIs, asSchema, InvalidToolInputError, type ToolSet, type ModelMessage } from "ai";
import type { CanvasDocument } from "@infinite-canvas/shared/canvas/schema/canvas";
import type { ModelChannel } from "@infinite-canvas/shared/channels";
import { compactCanvasState, readCanvasNodes } from "@infinite-canvas/shared/canvas/tools/tools";
import { toolInputSchemas, toolDescriptions } from "@infinite-canvas/shared/canvas/tools/schemas";
import type { CanvasSession } from "../canvas/session.js";
import { selectProfessionalModel, chatGPTProfessionalModels, strataProfessionalModel, type ProfessionalModelRoute } from "@infinite-canvas/shared/professional-model-route";
import { professionalProvider } from "./professional-provider.js";
import { strataFailureCode } from "./strata-failure.js";
import { listProfessionalModelCandidates, professionalExecutionIdentity, type ProfessionalModelPurpose } from "./professional-candidates.js";
import {stageHostInputSchema,stageHostBinding,type StageHostInput} from "../../../ai-director/src/director-service/professional-text.js";
import {scriptStagePlanSha,scriptStageThreadId,freezeStageTaskPack,stageTaskPackSha} from "../../../ai-director/src/director-domain/script-stage.js";
import {stageDefinition,stagePrompt,validateStageHostInput,type StageRunState} from "./script-stage-tools.js";
import { professionalUsage,professionalStepUsage } from "./professional-usage.js";
import { z } from "zod";
import {validateScriptIdentityInputs} from "../../../ai-director/src/director-domain/professional-identities.js";
import { scriptCandidateSchema, applyScriptPatch, scriptLegacyCandidatePartInput as scriptCandidatePartInput, scriptLegacyPatchModelSchema as scriptPatchModelSchema, resolveScriptPatches, mergeScriptDraft, removeScriptDraftRefs, finalizeScriptDraft, scriptDraftDirectory, type ScriptDraft, scriptObjectView } from "../../../ai-director/src/director-domain/script-knowledge.js";
import {scriptObjectVersionRef} from "../../../ai-director/src/director-domain/script-object-revisions.js";
import { documentCommit, workCommit, creativeDecisionInput, knowledgeRef, knowledgeSource } from "../../../ai-director/src/director-domain/knowledge-documents.js";
import { archiveThreadSchema, type ArchiveThread } from "@infinite-canvas/shared/chat";
import { chatSyncBaseline, nextRecordUpdatedAt, storedChatSyncRecord } from "@infinite-canvas/shared/storage-data";
import type { FsStorage } from "../storage/fs-storage.js";
import { findChannelGroup } from "./channels.js";
import {operationTargets,operationResultTargets} from "./professional-activity.js";
import {subscriptionLoginRequired,subscriptionRecoveryPrefix,subscriptionRecoveryText,type SubscriptionRecoveryStatus} from "@infinite-canvas/shared/subscription-status";

import {ProfessionalWorkContext,missingContext} from "./professional-work-context.js";
import {completeTextContext,conversationPrefix,forkEditedConversation,switchConversationBranch,retainContextBoundaries,initPrefix,sideMode,inheritedPrefix,inheritanceStatus,type InheritedPrefix} from "./professional-chat-fork.js";
export {completeTextContext} from "./professional-chat-fork.js";

const userKnowledgeRef=z.union([knowledgeRef,z.string().regex(publicVersionPattern)]);
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
/** Require an actual affirmative user instruction, never a model-created quote or preference.
 * Ambiguous/conditional/negative language stays in exploration and should be clarified. */
export function explicitCreativeAuthorization(prompt:string,quote:string){
    const user=prompt.trim(),q=quote.trim();
    return !!q&&user===q&&/^(?:(?:请|我决定|我们|就|直接|确认|同意)\s*)*(?:采用|选用|选定|选择|决定使用|授权你|你来决定|你决定|adopt\b|choose\b|use\b)/i.test(q)
        && !/(?:不采用|不要|不选|先不|暂不|不用|如果|是否|要不要|可以吗|怎么样|不错|[?？]|\bnot\b|\bif\b)/i.test(q);
}
// Two independent opaque hints, scoped to the local SIWC bridge. The thread
// key owns transport state; the stable group UUID only suggests cache affinity.
// Neither is added to model input or tool schemas.
export function siwcSessionHeaders(baseURL:string,run:{projectId:string;threadId:string;groupId:string;model:string;role:string;baseConfigHash?:string;sessionGeneration?:string}):Record<string,string> {
    if(new URL(baseURL).origin!=="http://127.0.0.1:17390")return {};
    const affinity=hash(JSON.stringify(run.baseConfigHash ? ["siwc-affinity-v2",run.groupId,run.role,run.model,run.baseConfigHash] : ["siwc-affinity-v1",run.groupId,run.projectId,run.role,run.model]));
    const affinityId=affinity.slice(0,8)+"-"+affinity.slice(8,12)+"-4"+affinity.slice(13,16)+"-8"+affinity.slice(17,20)+"-"+affinity.slice(20,32);
    return {
        "x-canvas-siwc-session":hash(JSON.stringify(["siwc-ws-v1",run.projectId,run.threadId,run.groupId,run.model,run.role,...(run.sessionGeneration?[run.sessionGeneration]:[])])),
        "x-canvas-siwc-affinity":affinityId,
    };
}
const key = (id: string) => "director-text-" + id;
const uuid = z.string().uuid();
const interactiveModels = [...chatGPTProfessionalModels, strataProfessionalModel] as const;
const modelSelectionSchema=z.object({groupId:z.string().min(1),model:z.enum(interactiveModels)}).strict();
const modelBinding=(route:ProfessionalModelRoute)=>({providerId:route.providerId,profileId:route.profileId,executionIdentity:professionalExecutionIdentity(route)});
const editRequest=z.object({itemId:z.string().min(1),updatedAt:z.string().datetime({offset:true})}).strict();
// Same deterministic main-session identity used by the existing Coordinator.
export function professionalMainThreadId(projectId:string,role:ProfessionalRole){
    const h=hash(JSON.stringify([projectId,role,"professional-main"]));
    return h.slice(0,8)+"-"+h.slice(8,12)+"-4"+h.slice(13,16)+"-8"+h.slice(17,20)+"-"+h.slice(20,32);
}
export const professionalRole = z.enum(["script", "entity", "director"]);
export type ProfessionalRole = z.infer<typeof professionalRole>;
export const professionalRoles = {
    script: { domain: "N", title: "剧本 Agent", skillTool: "script_skill" },
    entity: { domain: "W", title: "实体 Agent", skillTool: "entity_skill" },
    director: { domain: "D", title: "导演 Agent", skillTool: "director_skill" },
} as const;
export const directorTextRequest = z.object({
    projectId: z.string().min(1).max(128), threadId: uuid, runId: uuid,
    groupId: z.string().min(1), model: z.enum(interactiveModels),
    prompt: z.string().trim().min(1).max(16000),
    expectedRunId: uuid.optional(), parentThreadId: uuid.optional(), edit:editRequest.optional(),
    scriptSource: z.object({ref:z.literal("S@1"),sha256:z.string().regex(/^[a-f0-9]{64}$/),text:z.string().min(1).max(100000)}).strict().optional(),
    stageInput:stageHostInputSchema.optional(),
    interactive: z.boolean().optional(), allowCanvas: z.boolean().optional(),
    role: professionalRole.optional(), taskId: z.string().min(1).max(128).optional(),
    execution: z.object({projectId:z.string().min(1),canvasId:z.string().min(1),taskId:z.string().min(1),attemptId:uuid,requestSha:z.string().regex(/^[a-f0-9]{64}$/),sourceSha:z.string().regex(/^[a-f0-9]{64}$/),expectedParent:z.string().regex(/^N@[1-9][0-9]*$/).nullable()}).strict().optional(),
}).strict();
type Input = z.infer<typeof directorTextRequest>;
export type DirectorTextSkill = { markdown: string; sha256: string; agentsMarkdown?: string };
export type ProfessionalTextSkills = Partial<Record<ProfessionalRole, DirectorTextSkill>>;
export type ScriptAnalysisStage = "T0"|"T1"|"T2"|"T4";
export type ProfessionalSkillLoader = (role:ProfessionalRole,stage?:ScriptAnalysisStage)=>Promise<DirectorTextSkill|undefined>;
// Hash the ordered model-facing definition, not the project, thread, history,
// credentials or executable closures. MCP function tools enter the same manifest.
export async function professionalBaseConfigHash(role:ProfessionalRole,instructions:string,tools:ToolSet):Promise<string>{
    const manifest=await Promise.all(Object.entries(tools).map(async ([name,t])=>({
        name,type:t.type??"function",description:t.description,
        inputSchema:t.inputSchema?await asSchema(t.inputSchema).jsonSchema:undefined,
        providerOptions:t.providerOptions,
    })));
    return hash(JSON.stringify(["professional-base-v1",role,instructions,manifest]));
}
type Run = Omit<Input, "prompt" | "role" | "scriptSource" | "stageInput"> & StageRunState & {
    stageName?:ScriptAnalysisStage;stageBinding?:z.infer<typeof stageHostBinding>;
    role: ProfessionalRole; skillSha: string; fingerprint: string; baseConfigHash?:string; previousBaseConfigHash?:string;
    modelBinding?:ReturnType<typeof modelBinding>; sessionGeneration?:string;
    status: "idle" | "running" | "completed" | "failed" | "interrupted";
    activity?: string; title?: string; archived?: boolean;
    forkRevision?: string; inheritedPrefix?:InheritedPrefix; nodeTalk?:{identity:string;initialRef:string;prefixItems:number}; startedAt: number; finishedAt?: number;
    toolCalls?: { file: string; sha256: string }[];
    reusedInputs?: { file: string; sha256: string }[];
    usage?: ReturnType<typeof professionalUsage>;
    loadedSkillSha?: string;
    error?: string;
    resourceCleanupPending?:boolean; modelError?:string;
    deliveryTaskId?:string;
    revisionTaskId?:string;
    stagedScript?: {candidate:unknown;sha256:string;execution:NonNullable<Input["execution"]>};
    scriptDraft?: {candidate:ScriptDraft;sha256:string};
    diagnostics?: {text:string;tools:LiveItem[];finishReason?:string;terminalError?:{category?:string;status?:number}};

};
export class DirectorTextError extends Error {}
function reject(code: string): never { throw new DirectorTextError(code); }

/** Reuse only exact tool results already present in the effective native context.
 * The full conversation remains unchanged, including complete tool pairs.
 * A hash in old assistant prose or a previous run receipt alone is not sufficient.
 */
export function inheritedProfessionalInputs(
    messages: ArchiveThread["messages"], role: ProfessionalRole,
    skill: DirectorTextSkill, scriptSource?: Input["scriptSource"],
): NonNullable<Run["reusedInputs"]> {
    if (!completeTextContext(messages)) return [];
    const calls = new Map<string, string>();
    const inputs: NonNullable<Run["reusedInputs"]> = [];
    const add = (file: string, sha256: string) => {
        if (!inputs.some(x => x.file === file && x.sha256 === sha256)) inputs.push({file, sha256});
    };
    const skillTool = professionalRoles[role].skillTool;
    for (const message of messages) {
        if (typeof message.content === "string") continue;
        for (const part of message.content) {
            if (typeof part.toolCallId !== "string" || typeof part.toolName !== "string") continue;
            if (message.role === "assistant" && part.type === "tool-call")
                calls.set(part.toolCallId, part.toolName);
            if (message.role !== "tool" || part.type !== "tool-result" ||
                calls.get(part.toolCallId) !== part.toolName) continue;
            const output = z.object({type:z.literal("json"),value:z.unknown()}).safeParse(part.output);
            if (!output.success) continue;
            const value = output.data.value;
            if (!value || typeof value !== "object" || Array.isArray(value)) continue;
            const v = value as Record<string, unknown>;
            if (part.toolName === skillTool && v.file === "SKILL.md" &&
                v.sha256 === skill.sha256 && v.markdown === skill.markdown)
                add("SKILL.md", skill.sha256);
            if (role === "script" && scriptSource && part.toolName === "script_source" &&
                typeof v.ref==="string" && internalKnowledgeRef(v.ref) === scriptSource.ref && v.sha256 === scriptSource.sha256) {
                // The original line-offset evidence must be present too.
                let start = 0;
                const lines = scriptSource.text.split("\n").map(quote => {
                    const line = {quote, start, end: start + quote.length};
                    start = line.end + 1; return line;
                });
                const schema = z.array(z.object({quote:z.string(),start:z.number(),end:z.number()}).strict());
                const parsed = schema.safeParse(v.lines);
                const numbered=scriptSource.text.split("\n").map((quote,i)=>({line:i+1,quote}));
                if ((v.text===scriptSource.text&&parsed.success&&JSON.stringify(parsed.data)===JSON.stringify(lines))||
                    JSON.stringify(v.lines)===JSON.stringify(numbered))
                    add(scriptSource.ref, scriptSource.sha256);
            }
        }
    }
    return inputs;
}
type LiveItem = {id:string;role:"user"|"assistant"|"tool"|"notice"|"error";text:string;toolName?:string;toolInput?:unknown;toolOutput?:unknown;status?:"running"|"done"|"failed"};

export const spawnProfessionalAgentRequest=z.object({projectId:z.string().min(1).max(128),role:professionalRole,parentThreadId:uuid.optional(),nodeRef:z.string().regex(publicVersionPattern).optional(),groupId:z.string().optional(),model:z.enum(interactiveModels).optional()}).strict();
export const professionalChatRequest=z.object({projectId:z.string().min(1).max(128),threadId:uuid,prompt:z.string().trim().min(1).max(16000),allowCanvas:z.boolean().optional(),expectedRunId:uuid.optional(),edit:editRequest.optional()}).strict();
export const professionalBranchRequest=z.object({projectId:z.string().min(1).max(128),threadId:uuid,expectedRunId:uuid,updatedAt:z.string().datetime({offset:true}),branchId:uuid}).strict();
export const professionalManageRequest=z.object({projectId:z.string().min(1).max(128),threadId:uuid,expectedRunId:uuid,action:z.enum(["replace","delete"]),selection:modelSelectionSchema.optional()}).strict();
export const professionalStopRequest=z.object({projectId:z.string().min(1).max(128),threadId:uuid,expectedRunId:uuid}).strict();
export const subscriptionRecoveryRequest=z.object({projectId:z.string().min(1).max(128),threadId:uuid,expectedRunId:uuid}).strict();
type SubscriptionRecoveryInput=z.infer<typeof subscriptionRecoveryRequest>;
type ManageInput=z.infer<typeof professionalManageRequest>;
type SpawnInput=z.infer<typeof spawnProfessionalAgentRequest>;
type ChatInput=z.infer<typeof professionalChatRequest>;
export type ProfessionalModelExecution = <T>(input:{role:ProfessionalRole;model:string;baseURL:string;runId:string;projectId:string;threadId:string;taskId?:string},signal:AbortSignal,execute:(signal:AbortSignal)=>Promise<T>)=>Promise<T>;
export type DirectorInteractiveOptions={session?:CanvasSession;directorEndpoint?:string;loadSkill?:ProfessionalSkillLoader;withModelExecution?:ProfessionalModelExecution;strataStatus?:()=>Promise<import("@infinite-canvas/shared/local-workflow").StrataResourceStatus>};
function recoveredSubscriptionItems(items:ArchiveThread["items"]):{items:ArchiveThread["items"];noticeId?:string}{
    const last=items.at(-1);
    if(last?.role==="notice"&&last.id.startsWith(subscriptionRecoveryPrefix))return {items,noticeId:last.id};
    if(last?.role!=="error"||!subscriptionLoginRequired(last.text))return {items};
    const noticeId=subscriptionRecoveryPrefix+last.id;
    return {items:[...items,{id:noticeId,role:"notice",text:subscriptionRecoveryText}],noticeId};
}
export class DirectorTextRuns {
    private projected=new Set<string>();
    private presenting=new Set<string>();
    private projectionRetry=new Map<string,number>();
    private workers = new Map<string, { controller: AbortController; done: Promise<void> }>();
    private queue: Promise<unknown> = Promise.resolve();
    private closing = false;
    private live = new Map<string,{activity:string;items:LiveItem[];targets:string[];focusTarget?:string;commitInProgress?:boolean;stopping?:boolean}>();
    private workContext=new ProfessionalWorkContext((p,r,i)=>this.directorRead(p,r,i),(p,r)=>this.knowledgeRead(p,r));
    private responsibilityCache=new Map<string,{version:string;objects:{ref:string;label:string;target:string}[]}>();
    readonly ready: Promise<void>;
    private readonly skills: ProfessionalTextSkills;
    constructor(private storage: FsStorage, skill: DirectorTextSkill | ProfessionalTextSkills, private interactiveOptions:DirectorInteractiveOptions={}) {
        this.skills = "markdown" in skill ? {director: skill} : skill;
        for (const [role, entry] of Object.entries(this.skills)) {
            if (hash(entry.markdown) !== entry.sha256) throw Error(role.toUpperCase() + "_SKILL_SHA_MISMATCH");
        }
        this.ready = this.restore();
    }
    private async loadSkill(role:ProfessionalRole,stage?:ScriptAnalysisStage):Promise<DirectorTextSkill>{
        const skill=this.interactiveOptions.loadSkill?await this.interactiveOptions.loadSkill(role,stage):stage?undefined:this.skills[role];
        if(!skill)reject("ROLE_SKILL_UNAVAILABLE");
        if(hash(skill.markdown)!==skill.sha256)reject("ROLE_SKILL_SHA_MISMATCH");
        return {...skill};
    }
    private async identifyConfig(run:Run,skill:DirectorTextSkill){
        const d=run.stageName?stageDefinition(run.stageName,skill):this.agentDefinition(run,skill,"",new AbortController().signal,undefined,[],()=>{});
        return professionalBaseConfigHash(run.role,d.instructions,d.tools);
    }
    async modelCandidates(role:ProfessionalRole,purpose:ProfessionalModelPurpose){
        await this.ready;
        const channels=(await this.storage.read<ModelChannel[]>("privateChannels","channels"))?.value??[];
        return listProfessionalModelCandidates(channels,role,purpose,fetch,!!this.interactiveOptions.withModelExecution,this.interactiveOptions.strataStatus);
    }
    async stageProfiles(){
        await this.ready;
        const stages=["T0","T1","T2","T4"] as const;
        const entries=await Promise.all(stages.map(async stage=>{
            const skill=await this.loadSkill("script",stage),d=stageDefinition(stage,skill);
            return {stage,skill:skill.sha256,base:await professionalBaseConfigHash("script",d.instructions,d.tools)};
        }));
        return {skills:Object.fromEntries(entries.map(e=>[e.stage,e.skill])),baseConfigs:Object.fromEntries(entries.map(e=>[e.stage,e.base]))};
    }
    private async restore() {
        for (const row of await this.storage.list("privateConfig")) {
            if (!row.key.startsWith("director-text-")) continue;
            const run = row.value as Run | null;
            if(run?.resourceCleanupPending&&row.key===key(run.threadId)&&run.status!=="running"){
                // The model receipt is durable, but cleanup was never acknowledged.
                // Preserve the archive and do not advertise an unqualified success.
                await this.save({...run,resourceCleanupPending:undefined,modelError:run.error,status:"failed",error:"STRATA_MODEL_TASK_PAUSED",activity:"本地模型资源清理状态未确认"});
                continue;
            }
            if (run?.status === "running"&&row.key===key(run.threadId)) {
                // Crash between the durable archive CAS and terminal-state save.
                if(!this.validStagePack(run)){
                    await this.save({...run,status:"interrupted",finishedAt:Date.now(),error:"I8_TASK_PACK_MISMATCH"});continue;
                }
                const archive=run.stageName?(await this.storage.read<ArchiveThread>("chats",run.threadId))?.value:undefined;
                const last=archive?.items.at(-1);
                if(run.stageResult&&run.usage&&archive?.projectId===run.projectId&&archive.managedRole===run.role&&last?.role==="assistant"&&last.managedRunId===run.runId&&last.managedTaskId===run.taskId&&last.text.trim())
                    await this.save({...run,status:"completed",finishedAt:Date.now(),loadedSkillSha:run.skillSha,activity:"已恢复持久阶段回执"});
                else await this.save({ ...run, status: "interrupted", finishedAt: Date.now(), error: "HOST_RESTARTED" });
            }
        }
    }
    private validStagePack(run:Run){
        if(!run.stagePack&&!run.stagePackSha)return true; // historical I7 run
        const p=run.stagePack;
        return !!p&&stageTaskPackSha(p)===run.stagePackSha&&p.taskId===run.taskId&&p.threadId===run.threadId&&p.canvasId===run.projectId&&p.taskKey===run.stageBinding?.taskKey&&p.planSha===run.stageBinding?.planSha&&p.configuration.baseConfigSha===run.baseConfigHash&&p.configuration.skillSha===run.skillSha&&p.configuration.model===run.model&&p.configuration.groupId===run.groupId;
    }
    private stageDraftDigest(run:Run){
        return hash(JSON.stringify({taskId:run.taskId,runId:run.runId,binding:run.stageBinding,...(run.stagePackSha?{packSha:run.stagePackSha}:{}),baseConfigHash:run.baseConfigHash,skillSha:run.skillSha,draft:run.stageDraft,reads:run.stageReads}));
    }
    private async save(run: Run,updateStageDigest=false) {
        const before=run.stageDraftSha;
        if(updateStageDigest&&run.stageName&&(run.stageDraft||run.stageReads))run.stageDraftSha=this.stageDraftDigest(run);
        try{return await this.storage.save("privateConfig", key(run.threadId), run, "director-text");}
        catch(e){run.stageDraftSha=before;throw e;}
    }
    async read(projectId: string, threadId: string) {
        await this.ready;
        const run = (await this.storage.read<Run>("privateConfig", key(threadId)))?.value;
        if (!run || run.projectId !== projectId) reject("RUN_NOT_FOUND");
        if(!this.validStagePack(run))reject("I8_TASK_PACK_MISMATCH");
        const live=this.live.get(threadId);
        const cleaning=!!live&&run.resourceCleanupPending&&run.status!=="running";
        return {...run,...(live?{activity:live.activity,liveItems:live.items,operationTargets:live.targets,focusTarget:live.focusTarget}:{}),...(cleaning?{status:"running" as const,error:undefined,activity:"正在确认本地模型资源释放",liveItems:[]}: {})};
    }
    async stop(input:z.infer<typeof professionalStopRequest>){
        const run=await this.read(input.projectId,input.threadId);
        if(run.runId!==input.expectedRunId||run.archived)reject("STALE_OR_INCOMPATIBLE_THREAD");
        const worker=this.workers.get(run.threadId),live=this.live.get(run.threadId);
        if(run.status!=="running"||!worker||!live)reject("RUN_NOT_STOPPABLE");
        if(live.commitInProgress||run.resourceCleanupPending&&(await this.storage.read<Run>("privateConfig",key(run.threadId)))?.value?.status!=="running")reject("DELIVERY_PENDING");
        live.stopping=true;live.activity="已请求停止，等待执行器确认";
        worker.controller.abort("USER_STOPPED");
        return {status:"stop_requested" as const};
    }
    async listAgents(projectId:string){
        await this.ready;
        if (!(await this.storage.read("projects",projectId))?.value) reject("PROJECT_NOT_FOUND");
        const rows=await this.storage.list("privateConfig");
        const agents=rows.flatMap(row=>{
            const r=row.value as Run|null;
            if(!r||row.key!==key(r.threadId)||r.projectId!==projectId||!r.role)return [];
            const live=this.live.get(r.threadId);
            const {diagnostics,scriptDraft,stageDraft,stageReads,stageResult,stagePack,...publicRun}=r;
            const failureItems=diagnostics&&(r.status==="failed"||r.status==="interrupted")?[
                {id:r.runId+"-diagnostic",role:"notice" as const,text:"上次分析未提交。以下是保留的工具调用与模型回复，不代表正式知识。"},
                ...diagnostics.tools.map(item=>({...item,status:item.status==="running"?"failed" as const:item.status})),
                ...(diagnostics.text?[{id:r.runId+"-reply",role:"assistant" as const,text:diagnostics.text}]:[]),
            ]:undefined;
            const cleaning=!!live&&r.resourceCleanupPending&&r.status!=="running";
            return [{...publicRun,...(r.stageBinding?.executionSession==="task"?{archived:true}:{}),activity:live?.activity??r.activity,liveItems:live?.items??[],failureItems,operationTargets:live?.targets??[],focusTarget:live?.focusTarget,canStop:r.stageBinding?.executionSession!=="task"&&r.status==="running"&&!!live&&!live.commitInProgress&&!live.stopping,...(cleaning?{status:"running" as const,error:undefined,activity:"正在确认本地模型资源释放",liveItems:[],failureItems:undefined}: {})}];
        }).sort((a,b)=>Number(!!a.parentThreadId)-Number(!!b.parentThreadId)||a.startedAt-b.startedAt);
        // Presentation is driven by committed business versions, not by a
        // particular chat or task. Polling already exists for NPC state.
        const catalog=z.object({entries:z.array(z.object({ref:z.string(),kind:z.string(),sha256:z.string(),status:z.string(),owner:z.string().optional(),decisionRef:z.string().optional(),attemptId:z.string().optional()}))}).safeParse(await this.directorRead(projectId,"knowledge/catalog"));
        const entries=catalog.success?catalog.data.entries:[];
        const latest=entries.filter(e=>e.kind==="script").at(-1);
        const documents=new Map<string,typeof entries[number]>();
        for(const e of entries)if(e.kind==="document")documents.set(e.ref.slice(0,e.ref.lastIndexOf("@")),e);
        let responsibilities:{ref:string;label:string;target:string}[]|undefined;
        if(catalog.success){
            const version=latest?.ref+":"+latest?.sha256;
            let cached=this.responsibilityCache.get(projectId);
            if(!cached||cached.version!==version){
                const read=latest?await this.knowledgeRead(projectId,latest.ref):null;
                const indexed=latest?await this.directorRead(projectId,"script/objects",{snapshotRef:latest.ref}):null;
                const revisionRefs=new Map(z.array(z.object({objectRef:z.string(),ref:scriptObjectVersionRef,status:z.string()})).catch([]).parse(indexed).filter(o=>o.status==="present").map(o=>[o.objectRef,o.ref]));
                if(!latest||read?.status==="available"){
                    const c=latest?scriptCandidateSchema.safeParse((read as {result:{body:unknown}}).result.body):null;
                    if(!latest||c?.success){
                        const objects:{ref:string;label:string;target:string}[]=c?.success?[{ref:"N",label:"叙事总览",target:"script:overall"},...c.data.chapters.map(x=>({ref:x.ref,label:x.title,target:"script:"+x.ref})),...c.data.scenes.map(x=>({ref:x.ref,label:x.title,target:"script:"+x.ref})),...c.data.events.map(x=>({ref:x.ref,label:"事件",target:"script:"+x.ref}))]:[];
                        cached={version,objects:objects.map(o=>({...o,ref:revisionRefs.get(o.ref)??o.ref}))};this.responsibilityCache.set(projectId,cached);
                    }
                }
            }
            if(cached?.version===version)responsibilities=cached.objects.concat([...documents.values()].filter(e=>entries.some(d=>d.ref===e.ref&&(d as {owner?:string}).owner==="script")).map(e=>({ref:e.ref,label:e.ref.startsWith("WK-")?"工作分析":e.ref.startsWith("CP-")?"创作候选":"专业文档",target:"document:"+e.ref.slice(0,e.ref.lastIndexOf("@"))})));
        }
        const versions=[...(latest?.status==="candidate"?[latest]:[]),...documents.values(),...entries.filter(e=>e.decisionRef&&documents.get(e.ref.split("@")[0])?.ref!==e.ref)];
        if(this.interactiveOptions.session?.hasProject(projectId)&&!this.presenting.has(projectId)){
            const next=versions.find(v=>{const id=projectId+":"+v.ref+":"+v.sha256+(v.decisionRef?":"+v.decisionRef:"");return !this.projected.has(id)&&(this.projectionRetry.get(id)??0)<=Date.now();});
            if(next){
                const id=projectId+":"+next.ref+":"+next.sha256+(next.decisionRef?":"+next.decisionRef:"");
                this.presenting.add(projectId);
                void this.present(projectId,next.ref,next.sha256,"auto").then(result=>{
                    if((result.status==="presented"||result.status==="skipped")&&result.ref===next.ref){this.projected.add(id);this.projectionRetry.delete(id);}else this.projectionRetry.set(id,Date.now()+5000);
                }).catch(()=>{this.projectionRetry.set(id,Date.now()+5000);}).finally(()=>this.presenting.delete(projectId));
            }
        }
        const taskState=z.object({tasks:z.array(z.object({id:z.string(),role:z.string().optional(),executor:z.string().optional(),status:z.string(),reason:z.string().optional().nullable()})),attempts:z.array(z.object({id:z.string(),taskId:z.string(),state:z.string()})).optional()}).safeParse(await this.directorRead(projectId,"status"));
        const scriptTasks=taskState.success?taskState.data.tasks.filter(t=>t.role==="script"&&t.executor==="native-professional-text"):[];
        const currentTask=scriptTasks.find(t=>["waiting","active"].includes(t.status));
        const parents=new Map<string,Promise<ArchiveThread|undefined>>();
        const parentArchive=(id:string)=>{
            let read=parents.get(id);
            if(!read){read=this.storage.read<ArchiveThread>("chats",id).then(v=>v?.value??undefined);parents.set(id,read);}
            return read;
        };
        return Promise.all(agents.map(async original=>{
            if(original.parentThreadId||original.nodeTalk){
                return {...original,knowledgeVersion:latest?.ref,inheritanceStatus:original.parentThreadId?inheritanceStatus(original.inheritedPrefix,await parentArchive(original.parentThreadId)):undefined};
            }
            const formal=original.role==="script"&&!original.parentThreadId&&!original.archived&&currentTask;
            const target=currentTask?.id===original.revisionTaskId?(original.focusTarget??"script:overall"):"source:S";
            const r={...original,...(original.role==="script"&&!original.parentThreadId?{responsibilities,knowledgeVersion:latest?.ref}:{}),...(formal?{operationStatus:"working",operationTargets:[...new Set([target,...original.operationTargets])],focusTarget:original.focusTarget??target,activity:original.status==="running"?original.activity:(target==="source:S"?"剧本分析":"剧本修订")+" · "+(formal.status==="waiting"?"等待执行":"正在提交成果")}:{})};
            let taskId=r.revisionTaskId??r.deliveryTaskId??(r.execution?r.taskId:undefined);
            // A recovered first delivery uses the original model archive but a new Coordinator attempt.
            if(!r.parentThreadId&&!r.archived&&r.role==="script"&&latest?.attemptId&&taskState.success&&scriptTasks.some(t=>t.id===taskId&&t.status==="failed"&&t.reason==="invalid_script_candidate")){
                const committedAttempt=taskState.data.attempts?.find(a=>a.id===latest.attemptId&&a.state==="success");
                if(committedAttempt&&scriptTasks.some(t=>t.id===committedAttempt.taskId&&t.status==="succeeded"))taskId=committedAttempt.taskId;
            }
            if(r.archived||r.parentThreadId||!taskId)return r;
            try{
                const receipt=await this.directorCommand(r,"script/receipt",{taskId});
                const v=z.object({status:z.string(),ref:z.string().optional(),sha256:z.string().optional()}).passthrough().parse(receipt.result);
                if(v.status!=="committed"||!v.ref||!v.sha256)return {...r,...(r.status==="running"||"operationStatus" in r?{}:{activity:"知识提交状态 "+v.status}),deliveryStatus:v.status};
                const id=r.projectId+":"+v.ref+":"+v.sha256;
                const activity="已保存 "+v.ref+(latest&&latest.ref!==v.ref?" · 已有更新版本":this.projected.has(id)?" · 已呈现":" · 待呈现");
                return {...r,activity:r.status==="running"||"operationStatus" in r?r.activity:activity,deliveryStatus:activity};
            }catch{return {...r,...(r.status==="running"||"operationStatus" in r?{}:{activity:"保存状态待核对"})};}
        }));
    }
    private async present(projectId:string,ref:string|undefined,sha256:string|undefined,mode:"manual"|"auto",signal?:AbortSignal,scope?:"summary"|"existing"|"related"){
        const session=this.interactiveOptions.session;
        if(!session?.hasProject(projectId))throw Error("当前画布未连接，成果可在连接后呈现");
        const result=await session.callProjectPluginTool(projectId,"plugin_call_canvas-lab-director_script_present",{ref,sha256,mode,scope},signal);
        return z.object({status:z.string(),ref:z.string(),ops:z.number(),nodeIds:z.array(z.string()).optional()}).parse(result);
    }
    private async directorRead(projectId:string,route:"status"|"script/latest"|"script/source"|"script/objects"|"script/object"|"script/query"|"knowledge/catalog"|"knowledge/read",input:Record<string,unknown>={}){
        const base=this.interactiveOptions.directorEndpoint;
        if(!base)return null;
        try{
            const response=await fetch(base+"/director/operator/"+route,{method:"POST",headers:{"content-type":"application/json","origin":"http://canvas.localhost"},body:JSON.stringify({canvasId:projectId,...input}),signal:AbortSignal.timeout(3000)});
            if(!response.ok)return null;
            const body=await response.json() as {ok?:boolean;value?:{binding?:{canvasId?:string};result?:unknown}};
            return body.ok&&body.value?.binding?.canvasId===projectId?body.value.result:null;
        }catch{return null;}
    }
    private async knowledgeRead(projectId:string,ref?:string){
        const base=this.interactiveOptions.directorEndpoint;
        if(!base)return {status:"unavailable" as const};
        try{
            const response=await fetch(base+"/director/operator/"+(ref?"knowledge/read":"knowledge/catalog"),{method:"POST",headers:{"content-type":"application/json","origin":"http://canvas.localhost"},body:JSON.stringify({canvasId:projectId,...(ref?{ref}:{})}),signal:AbortSignal.timeout(3000)});
            if(response.status===404)return {status:"unbound" as const};
            if(!response.ok)return {status:"unavailable" as const};
            const body=await response.json() as {ok?:boolean;value?:{binding?:{canvasId?:string};result?:unknown}};
            if(!body.ok||body.value?.binding?.canvasId!==projectId)return {status:"binding_error" as const};
            if(ref&&body.value.result===null)return {status:"not_found" as const,ref};
            return {status:"available" as const,result:body.value.result};
        }catch{return {status:"unavailable" as const};}
    }
    /** Only the managed host constructs write commands from a live main run.
     * Never pass through caller-supplied identity, role, or inherited taskId. */
    private async directorCommand(run:Run,route:"script/revise"|"script/receipt"|"knowledge/document/save"|"knowledge/work/save"|"knowledge/decision/save",input:Record<string,unknown>){
        const base=this.interactiveOptions.directorEndpoint;
        if(!base)throw Error("Director unavailable");
        const response=await fetch(base+"/director/operator/"+route,{method:"POST",headers:{"content-type":"application/json","origin":"http://canvas.localhost"},body:JSON.stringify({canvasId:run.projectId,...input}),signal:AbortSignal.timeout(5000)});
        if(!response.ok)throw Error("Director command not confirmed: "+response.status);
        const body=await response.json() as {ok?:boolean;value?:{binding?:{canvasId?:string;projectId?:string};result?:unknown}};
        if(!body.ok||body.value?.binding?.canvasId!==run.projectId||!body.value.binding.projectId)throw Error("Director binding error");
        return {businessProjectId:body.value.binding.projectId,result:body.value.result};
    }
    private async workWrite(run:Run,signal:AbortSignal){
        signal.throwIfAborted();
        const current=(await this.storage.read<Run>("privateConfig",key(run.threadId)))?.value;
        if(run.role!=="script"||!run.interactive||run.execution||current?.runId!==run.runId||current.status!=="running"||current.role!==run.role||current.projectId!==run.projectId||current.archived)throw Error("live script interactive run required");
    }
    private async mainWrite(run:Run,signal:AbortSignal){
        signal.throwIfAborted();
        const current=(await this.storage.read<Run>("privateConfig",key(run.threadId)))?.value;
        if(!run.interactive||run.parentThreadId||run.nodeTalk||run.execution||run.threadId!==professionalMainThreadId(run.projectId,run.role)||current?.runId!==run.runId||current.status!=="running")throw Error("main interactive run required");
    }
    private async canvasSnapshot(projectId:string){
        const p=(await this.storage.read<CanvasDocument>("projects",projectId))?.value;
        if(!p)reject("PROJECT_NOT_FOUND");
        return {projectId,title:p.title,nodes:p.nodes,connections:p.connections,selectedNodeIds:[],viewport:{x:0,y:0,k:1}};
    }
    private async contextSummary(projectId:string,role:ProfessionalRole,loaded?:Awaited<ReturnType<ProfessionalWorkContext["load"]>>,query:{task?:string;offset?:number;limit?:number}={}){
        const [p,status,work]=await Promise.all([this.canvasSnapshot(projectId),this.directorRead(projectId,"status"),loaded??this.workContext.load(projectId)]);
        const domain=status as {tasks?:{shortId:string;role?:string;status:string;reason?:string;processId?:string;key?:string;stageBinding?:unknown;stageBudget?:unknown}[]}|null;
        const all=domain?.tasks??[];
        const score=(t:typeof all[number])=>t.status==="active"?0:t.status==="waiting"&&t.reason?1:t.status==="failed"?2:t.status==="waiting"?3:4;
        const ordered=[...all].sort((a,b)=>score(a)-score(b));
        const filtered=query.task?ordered.filter(t=>t.shortId===query.task):ordered;
        const offset=query.offset??0,limit=query.limit??20;
        const visible=filtered.slice(offset,offset+limit);
        const n=work.entries.filter(e=>e.kind==="script").at(-1);
        return {role,title:p.title,canvas:{nodeCount:p.nodes.length,professionalNodes:p.nodes.filter(x=>x.metadata?.war170Projection||x.metadata?.war170SourceRef).slice(0,20).map(x=>({title:x.title,ref:x.metadata?.war170Projection,source:x.metadata?.war170SourceRef,knowledge:x.metadata?.war170Knowledge}))},
            directorBound:!!status,workProgress:visible.map(t=>({task:t.shortId,role:t.role,status:t.status,reason:t.reason,processId:t.processId,stageKey:t.key,binding:t.stageBinding,budget:t.stageBudget})),workProgressTotal:filtered.length,workProgressOffset:offset,workProgressNextOffset:offset+limit<filtered.length?offset+limit:null,workProgressStatus:!status?"unavailable":query.task&&!filtered.length?"not_found":"available",
            scriptKnowledge:n?{ref:n.ref}:null,
            note:"画布为已保存快照，节点索引仅列前20项；需要实时对象或正文时调用工具，专业知识以权威数据为准。"};
    }
    recoverSubscription(input:SubscriptionRecoveryInput):Promise<SubscriptionRecoveryStatus>{
        const pending=this.queue.then(async()=>{
            const run=await this.read(input.projectId,input.threadId);
            if(this.closing||run.archived||run.runId!==input.expectedRunId||run.status!=="failed"||!subscriptionLoginRequired(run.error)||this.workers.has(run.threadId))return {ready:false};
            // The bridge must accept the exact saved channel key; do not trust a browser-supplied status.
            try{
                const {channel,group}=await findChannelGroup(this.storage,run.groupId);
                if(!group.apiKey||!group.models.some(m=>m.name===run.model&&m.scriptId==="canvas-lab-siwc-preview")||new URL(channel.baseUrl).origin!=="http://127.0.0.1:17390")return {ready:false};
                const response=await fetch("http://127.0.0.1:17390/v1/session-status",{headers:{authorization:"Bearer "+group.apiKey},signal:AbortSignal.timeout(2000),redirect:"error",cache:"no-store"});
                if(!response.ok||(await response.json() as {ready?:unknown}).ready!==true)return {ready:false};
            }catch{return {ready:false};}
            const raw=await this.storage.read<ArchiveThread>("chats",run.threadId);
            if(!raw?.value||raw.value.projectId!==run.projectId)return {ready:true};
            const source=raw.value;
            const result=recoveredSubscriptionItems(source.items);
            if(result.items!==source.items){
                const thread=archiveThreadSchema.parse({...source,updatedAt:nextRecordUpdatedAt(source.updatedAt),items:result.items});
                const before=hash(chatSyncBaseline(storedChatSyncRecord(raw)));
                if(await this.storage.writeManagedChat(run.threadId,storedChatSyncRecord({key:run.threadId,value:thread}),before)===false)reject("CHAT_CHANGED");
            }
            return {ready:true,noticeId:result.noticeId};
        });
        this.queue=pending.catch(()=>{});
        return pending;
    }
    manage(input:ManageInput):Promise<Run|null>{
        const pending=this.queue.then(()=>this.manageInternal(input));
        this.queue=pending.catch(()=>{});
        return pending;
    }
    private async manageInternal(input:ManageInput):Promise<Run|null>{
        await this.ready;
        if(this.closing)reject("HOST_CLOSING");
        const prior=await this.read(input.projectId,input.threadId);
        if(prior.runId!==input.expectedRunId||prior.stageBinding?.executionSession==="task")reject("STALE_OR_INCOMPATIBLE_THREAD");
        const isMain=!prior.archived&&!prior.nodeTalk&&!prior.parentThreadId&&prior.threadId===professionalMainThreadId(prior.projectId,prior.role);
        if(input.selection&&(!isMain||input.action!=="replace"))reject("MAIN_THREAD_REQUIRED");
        const channels=input.action==="replace"&&isMain?(await this.storage.read<ModelChannel[]>("privateChannels","channels"))?.value??[]:[];
        const replacementRoute=input.action==="replace"&&isMain?selectProfessionalModel(channels,prior.role,input.selection??prior,!!this.interactiveOptions.withModelExecution):undefined;
        if(input.action==="replace"&&isMain&&!replacementRoute)reject("CHANNEL_UNSUPPORTED");
        const changingModel=!!replacementRoute&&(replacementRoute.groupId!==prior.groupId||replacementRoute.model!==prior.model||!!prior.modelBinding&&prior.modelBinding.executionIdentity!==professionalExecutionIdentity(replacementRoute));
        if(input.action==="replace"&&prior.nodeTalk&&!prior.archived){
            if(prior.status==="running"||this.workers.has(prior.threadId))reject("THREAD_BUSY");
            return this.spawnInternal({projectId:prior.projectId,role:prior.role,nodeRef:prior.nodeTalk.initialRef,groupId:prior.groupId,model:prior.model},prior);
        }
        if(input.action==="replace"&&!isMain)reject("MAIN_THREAD_REQUIRED");
        const raw=await this.storage.read<ArchiveThread>("chats",prior.threadId);
        const rows=await this.storage.list("privateConfig");
        const related:Run[]=[];
        const ids=new Set([prior.threadId]);
        // Preserve legacy nested forks as history; new forks are one level only.
        for(let changed=true;changed;){
            changed=false;
            for(const row of rows){
                const r=row.value as Run|null;
                if(r&&row.key===key(r.threadId)&&r.projectId===prior.projectId&&r.role===prior.role&&!r.archived&&r.parentThreadId&&ids.has(r.parentThreadId)&&!ids.has(r.threadId)&&(!r.nodeTalk||changingModel)){
                    ids.add(r.threadId);related.push(r);changed=true;
                }
            }
        }
        if([prior,...related].some(r=>r.status==="running"||this.workers.has(r.threadId)))reject("THREAD_BUSY");
        if(changingModel){
            if(rows.some(row=>{const r=row.value as Run|null;return r&&row.key===key(r.threadId)&&r.projectId===prior.projectId&&r.role===prior.role&&r.status==="running";}))reject("THREAD_BUSY");
            const tasks=z.object({tasks:z.array(z.object({role:z.string().optional(),status:z.string()}))}).safeParse(await this.directorRead(prior.projectId,"status"));
            if(tasks.success&&tasks.data.tasks.some(t=>t.role===prior.role&&["waiting","active"].includes(t.status)))reject("THREAD_BUSY");
        }
        // The Coordinator must consume a completed model delivery before its stable slot is replaced.
        const taskId=prior.revisionTaskId??prior.deliveryTaskId??(prior.execution?prior.taskId:undefined);
        if(isMain&&taskId){
            const receipt=await this.directorCommand(prior,"script/receipt",{taskId}).catch(()=>null);
            const status=(receipt?.result as {status?:string}|undefined)?.status;
            if(!status||!["committed","failed","cancelled","skipped"].includes(status))reject("DELIVERY_PENDING");
        }
        const before=raw?hash(chatSyncBaseline(storedChatSyncRecord(raw))):null;
        let archivedId:string|undefined;
        let replacement:ArchiveThread|undefined;
        let fresh:Run|undefined;
        if(input.action==="replace"){
            const route=replacementRoute;
            if(!route)reject("CHANNEL_UNSUPPORTED");
            const skill=await this.loadSkill(prior.role);
            const work=await this.workContext.load(prior.projectId);
            const seed=initPrefix+"\n"+JSON.stringify(await this.contextSummary(prior.projectId,prior.role,work));
            const messages=[work.message,{role:"user" as const,content:seed}];
            const title=professionalRoles[prior.role].title+" · 主会话";
            replacement=archiveThreadSchema.parse({id:prior.threadId,projectId:prior.projectId,title,managedRole:prior.role,updatedAt:nextRecordUpdatedAt(raw?.value?.updatedAt??raw?.deletedAt),items:[{id:randomUUID(),role:"notice",text:"新主对话 · 已重新加载作品上下文，不继承旧聊天。"}],messages,contextMessages:messages});
            fresh={projectId:prior.projectId,role:prior.role,threadId:prior.threadId,runId:randomUUID(),groupId:route.groupId,model:route.model as Input["model"],modelBinding:modelBinding(route),sessionGeneration:randomUUID(),skillSha:skill.sha256,fingerprint:hash(JSON.stringify(input)),status:"idle",startedAt:Date.now(),title,activity:"新主对话 · 等待消息"};
            fresh.baseConfigHash=await this.identifyConfig({...fresh,interactive:true},skill);
            if(raw?.value){
                archivedId=randomUUID();
                const old=archiveThreadSchema.parse({...raw.value,id:archivedId,title:professionalRoles[prior.role].title+" · 历史主对话"});
                if(await this.storage.writeManagedChat(archivedId,storedChatSyncRecord({key:archivedId,value:old}),null)===false)reject("CHAT_CHANGED");
                await this.save({...prior,threadId:archivedId,title:old.title,archived:true});
            }
        }
        for(const r of related)await this.save({...r,archived:true,parentThreadId:r.parentThreadId===prior.threadId?(archivedId??prior.threadId):r.parentThreadId});
        if(replacement&&fresh){
            if(await this.storage.writeManagedChat(prior.threadId,storedChatSyncRecord({key:prior.threadId,value:replacement}),before)===false)reject("CHAT_CHANGED");
            await this.save(fresh);
            return fresh;
        }
        if(raw?.value){
            if(await this.storage.writeManagedChat(prior.threadId,{id:prior.threadId,projectId:prior.projectId,updatedAt:nextRecordUpdatedAt(raw.value.updatedAt),thread:null},before)===false)reject("CHAT_CHANGED");
        }
        await this.storage.save("privateConfig",key(prior.threadId),null,"director-text");
        return null;
    }
    private async assertBranchMutable(run:Run){
        if(run.archived||run.stageBinding?.executionSession==="task"||run.status==="running"||this.workers.has(run.threadId))reject("THREAD_BUSY");
        if(!run.parentThreadId&&!run.nodeTalk){
            const taskId=run.revisionTaskId??run.deliveryTaskId??(run.execution?run.taskId:undefined);
            if(taskId){
                const receipt=await this.directorCommand(run,"script/receipt",{taskId}).catch(()=>null);
                const status=(receipt?.result as {status?:string}|undefined)?.status;
                if(!status||!["committed","failed","cancelled","skipped"].includes(status))reject("DELIVERY_PENDING");
            }
        }
    }
    switchBranch(input:z.infer<typeof professionalBranchRequest>):Promise<Run>{
        const pending=this.queue.then(async()=>{
            await this.ready;
            if(this.closing)reject("HOST_CLOSING");
            const prior=await this.read(input.projectId,input.threadId);
            if(prior.runId!==input.expectedRunId)reject("STALE_OR_INCOMPATIBLE_THREAD");
            await this.assertBranchMutable(prior);
            const raw=await this.storage.read<ArchiveThread>("chats",prior.threadId);
            if(!raw?.value||raw.value.updatedAt!==input.updatedAt)reject("CHAT_CHANGED");
            const next=switchConversationBranch(raw.value,input.branchId);
            if(!next)reject("BRANCH_NOT_FOUND");
            if(next===raw.value)return prior;
            const before=hash(chatSyncBaseline(storedChatSyncRecord(raw)));
            if(await this.storage.writeManagedChat(prior.threadId,storedChatSyncRecord({key:prior.threadId,value:next}),before)===false)reject("CHAT_CHANGED");
            const fresh:Run={...prior,runId:randomUUID(),status:"idle",activity:"已切换对话分支",error:undefined,usage:undefined,execution:undefined,stagedScript:undefined,startedAt:Date.now(),finishedAt:undefined};
            await this.save(fresh);
            return fresh;
        });
        this.queue=pending.catch(()=>{});
        return pending;
    }
    spawn(input:SpawnInput):Promise<Run>{
        const pending=this.queue.then(()=>this.spawnInternal(input));
        this.queue=pending.catch(()=>{});
        return pending;
    }
    private async spawnInternal(input:SpawnInput,reset?:Run):Promise<Run>{
        await this.ready;
        if(this.closing)reject("HOST_CLOSING");
        const {projectId,role,nodeRef}=input;
        let {parentThreadId}=input;
        if(nodeRef&&!parentThreadId){
            const id=professionalMainThreadId(projectId,role);
            const main=(await this.storage.read<Run>("privateConfig",key(id)))?.value;
            if(main&&!main.archived&&!main.nodeTalk&&main.role===role&&main.projectId===projectId)parentThreadId=id;
        }
        const skill=await this.loadSkill(role);
        await this.canvasSnapshot(projectId);
        const threadId=reset?.threadId??(parentThreadId||nodeRef?randomUUID():professionalMainThreadId(projectId,role));
        const prior=(await this.storage.read<Run>("privateConfig",key(threadId)))?.value;
        if(prior&&!reset){if(prior.projectId!==projectId||prior.role!==role)reject("PROJECT_MISMATCH");if((input.groupId!==undefined||input.model!==undefined)&&(input.groupId!==prior.groupId||input.model!==prior.model))reject("STALE_OR_INCOMPATIBLE_THREAD");return prior;}
        const parent=parentThreadId?await this.read(projectId,parentThreadId):undefined;
        if(parent&&(parent.role!==role||(!reset&&(input.groupId!==undefined||input.model!==undefined)&&(input.groupId!==parent.groupId||input.model!==parent.model))))reject("FORK_CONFIG_MISMATCH");
        if(parent&&(parent.archived||parent.parentThreadId||parent.threadId!==professionalMainThreadId(projectId,role)))reject("MAIN_THREAD_REQUIRED");
        const identity=nodeRef?nodeTalkIdentity(nodeRef):undefined;
        if(nodeRef){
            if(!identity||role!=="script")reject("REFERENCE_UNAVAILABLE");
            const rows=await this.storage.list("privateConfig");
            const existing=rows.map(row=>({row,r:row.value as Run|null})).find(({row,r})=>r&&row.key===key(r.threadId)&&r.projectId===projectId&&r.role===role&&!r.archived&&r.nodeTalk?.identity===identity)?.r;
            if(existing&&!reset){if((input.groupId!==undefined||input.model!==undefined)&&(input.groupId!==existing.groupId||input.model!==existing.model))reject("FORK_CONFIG_MISMATCH");return existing;}
            if(reset&&existing?.threadId!==reset.threadId)reject("THREAD_CONFLICT");
            if(!reset){
                if(scriptObjectVersionRef.safeParse(nodeRef).success){
                    const revision=await this.directorRead(projectId,"script/object",{ref:nodeRef}) as {status?:string}|null;
                    if(revision?.status!=="present")reject("REFERENCE_UNAVAILABLE");
                }else if((await this.knowledgeRead(projectId,internalKnowledgeRef(nodeRef))).status!=="available")reject("REFERENCE_UNAVAILABLE");
            }
        }
        let old=parentThreadId?(await this.storage.read<ArchiveThread>("chats",parentThreadId))?.value:undefined;
        if(old&&(!completeTextContext(old.messages)||!completeTextContext(old.contextMessages??old.messages))){
            if(!identity)reject("INCOMPLETE_TEXT_CONTEXT");
            old=undefined; // A node can recover without a usable parent archive.
        }
        const channels=(await this.storage.read<ModelChannel[]>("privateChannels","channels"))?.value??[];
        const route=selectProfessionalModel(channels,role,parent??input,!!this.interactiveOptions.withModelExecution);
        if(route&&parent?.modelBinding&&parent.modelBinding.executionIdentity!==professionalExecutionIdentity(route))reject("MODEL_CONFIG_CHANGED");
        if(!route)reject("CHANNEL_UNSUPPORTED");
        const choice={groupId:route.groupId,model:route.model as Input["model"]};
        const forkRevision=old?hash(chatSyncBaseline(storedChatSyncRecord({key:old.id,value:old}))):undefined;
        const title=professionalRoles[role].title+(identity?" · Node Talk · "+identity:parentThreadId?" · Side Talk":" · 主会话");
        const run:Run={...choice,modelBinding:modelBinding(route),sessionGeneration:randomUUID(),projectId,threadId,runId:randomUUID(),role,skillSha:skill.sha256,fingerprint:hash(JSON.stringify(input)),status:"idle",startedAt:Date.now(),title,parentThreadId,taskId:parent?.taskId,forkRevision,inheritedPrefix:old?inheritedPrefix(old):undefined,...(identity&&nodeRef?{nodeTalk:{identity,initialRef:nodeRef,prefixItems:old?.items.length??0}}:{}),activity:"已就绪，等待对话"};
        run.baseConfigHash=await this.identifyConfig({...run,interactive:true},skill);
        const prefix=old?conversationPrefix(old):undefined;
        const work=await this.workContext.load(projectId);
        const inherited=prefix?.contextMessages??[];
        const seeds:ArchiveThread["messages"]=[];
        if(missingContext(inherited,work.message))seeds.push(work.message);
        if(!prefix)seeds.push({role:"user",content:initPrefix+"\n"+JSON.stringify(await this.contextSummary(projectId,role,work))});
        if(identity&&nodeRef){
            let node=await this.workContext.node(projectId,nodeRef,work,!reset);
            if(reset&&typeof node.content==="string"){
                const current=JSON.parse(node.content.slice(node.content.indexOf("\n")+1));
                if(current.currentStatus==="present"&&typeof current.currentRef==="string"&&nodeTalkIdentity(current.currentRef)===identity&&current.currentRef!==nodeRef){
                    run.nodeTalk!.initialRef=current.currentRef;
                    node=await this.workContext.node(projectId,current.currentRef,work);
                }
            }
            seeds.push(node);
        }
        const items:ArchiveThread["items"]=prefix?[...prefix.items,{id:randomUUID(),role:"notice",text:(identity?"Node Talk · "+nodeRef:"Side Talk")+" · 从主会话最近一次完整归档分叉；后续独立。"+(parent?.baseConfigHash&&parent.baseConfigHash!==run.baseConfigHash?" 当前基础配置已更新，使用新版本。":"")}]:[{id:randomUUID(),role:"notice",text:identity?"Node Talk · "+nodeRef+" · 无可继承主会话，已从作品知识独立初始化。":parentThreadId?"主会话尚无完整归档；按当前角色初始化。":"已初始化角色、画布及工作上下文；等待你的消息。"}];
        const messages=[...(prefix?.messages??[]),...seeds];
        const contextMessages=[...(prefix?.contextMessages??[]),...seeds];
        const previous=await this.storage.read<ArchiveThread>("chats",threadId);
        if(previous?.value&&!reset)reject("THREAD_CONFLICT");
        if(reset&&!previous?.value)reject("CHAT_CHANGED");
        const archive=archiveThreadSchema.parse({id:threadId,projectId,title,updatedAt:nextRecordUpdatedAt(previous?.value?.updatedAt??previous?.deletedAt??old?.updatedAt),managedRole:role,items,messages,contextMessages});
        if(reset&&previous?.value){
            const id=randomUUID(),historical=archiveThreadSchema.parse({...previous.value,id,title:previous.value.title+" · 历史"});
            if(await this.storage.writeManagedChat(id,storedChatSyncRecord({key:id,value:historical}),null)===false)reject("CHAT_CHANGED");
            await this.save({...reset,threadId:id,title:historical.title,archived:true});
        }
        if(await this.storage.writeManagedChat(threadId,storedChatSyncRecord({key:threadId,value:archive}),previous?hash(chatSyncBaseline(storedChatSyncRecord(previous))):null)===false)reject("CHAT_CHANGED");
        await this.save(run);
        return run;
    }
    async chat(input:ChatInput){
        const prior=await this.read(input.projectId,input.threadId);
        if(prior.archived||prior.stageBinding?.executionSession==="task")reject("ARCHIVED_THREAD");
        if(prior.status==="running")reject("THREAD_BUSY");
        if(input.edit&&input.expectedRunId!==prior.runId)reject("STALE_OR_INCOMPATIBLE_THREAD");
        if(prior.stageName&&!prior.parentThreadId)await this.assertBranchMutable(prior);

        const source=prior.role==="script"?await this.directorRead(input.projectId,"script/source"):null;
        const raw=source as {text?:string;sha256?:string;ref?:string}|null;
        const parsed=directorTextRequest.shape.scriptSource.safeParse(raw?{ref:raw.ref,text:raw.text,sha256:raw.sha256}:undefined);
        if(prior.role==="script"){
            const tokens=[...input.prompt.matchAll(/(?:^|[\s，。；、！？（(])@((?:CD[1-9][0-9]*|S\.v1|(?:MD|WK|CP)[1-9][0-9]*\.v[1-9][0-9]*|(?:N|(?:CH|SC|EV|RV|GP|AN)[1-9][0-9]*)\.v[1-9][0-9]*|N@[1-9][0-9]*:[A-Za-z][A-Za-z0-9.]*|S@1|(?:MD|WK|CP)-[A-Za-z0-9_-]+@[1-9][0-9]*))(?=$|[\s，。；、！？])/g)].map(m=>m[1]);
            for(const token of new Set(tokens)){
                if(/^CD[1-9][0-9]*$/.test(token)){
                    const read=await this.knowledgeRead(input.projectId);
                    if(read.status!=="available"||!z.object({decisions:z.array(z.object({ref:z.string()}))}).catch({decisions:[]}).parse(read.result).decisions.some(d=>d.ref===internalKnowledgeRef(token)))reject("REFERENCE_UNAVAILABLE");
                    continue;
                }
                if(scriptObjectVersionRef.safeParse(token).success){
                    const read=await this.directorRead(input.projectId,"script/object",{ref:token});
                    if(!read)reject("REFERENCE_UNAVAILABLE");
                    continue;
                }
                const [rawRef,object]=token.split(":");
                const ref=internalKnowledgeRef(rawRef);
                const read=await this.knowledgeRead(input.projectId,ref);
                if(read.status!=="available")reject("REFERENCE_UNAVAILABLE");
                if(object&&!scriptObjectView(scriptCandidateSchema.parse((read.result as {body:unknown}).body),object))reject("REFERENCE_UNAVAILABLE");
            }
        }
        return this.submit({projectId:prior.projectId,threadId:prior.threadId,runId:randomUUID(),groupId:prior.groupId,model:prior.model,role:prior.role,taskId:prior.taskId,expectedRunId:prior.runId,edit:input.edit,prompt:input.prompt,interactive:true,allowCanvas:true,...(parsed.success&&parsed.data?{scriptSource:parsed.data}:{})});
    }
    submit(input: Input): Promise<Run> {
        const pending = this.queue.then(() => this.start(input));
        this.queue = pending.catch(() => {});
        return pending;
    }
    private async start(input: Input): Promise<Run> {
        await this.ready;
        if (this.closing) reject("HOST_CLOSING");
        const { projectId, threadId, runId, groupId, model, prompt, expectedRunId, parentThreadId } = input;
        const fingerprint = hash(JSON.stringify(input));
        const role = input.role ?? "director";
        const stageInput=input.stageInput,stageName=stageInput?validateStageHostInput(stageInput).step.stage:undefined;
        const orchestration=stageInput?.plan.orchestration;
        if(orchestration&&(orchestration.model!==model||orchestration.groupId!==groupId||stageInput?.executionSession!=="task"))reject("STAGE_BINDING_MISMATCH");
        if(orchestration?.selection.template==="split")reject("I8_SPLIT_PROPOSAL_CONTRACT_PENDING");
        const skill = await this.loadSkill(role,stageName);
        const taskId = input.taskId;
        if(stageInput&&(role!=="script"||!taskId||input.interactive||input.parentThreadId||input.execution||input.scriptSource||input.edit||
            threadId!==scriptStageThreadId(projectId,taskId!,stageInput.executionSession)||stageInput.plan.canvasId!==projectId||stageInput.plan.skills[stageName!]!==skill.sha256))reject("STAGE_BINDING_MISMATCH");
        if(input.execution&&(input.interactive||input.parentThreadId||threadId!==professionalMainThreadId(projectId,role)||role!=="script"||input.execution.canvasId!==projectId||input.execution.taskId!==taskId||input.execution.attemptId!==runId||!input.scriptSource||input.scriptSource.sha256!==input.execution.sourceSha))reject("EXECUTION_BINDING_MISMATCH");
        if(!input.interactive&&role==="script"&&input.scriptSource&&!input.execution)reject("EXECUTION_BINDING_REQUIRED");
        if(input.scriptSource&&(role!=="script"||(!taskId&&!input.interactive)||input.scriptSource.sha256!==hash(input.scriptSource.text)))reject("SCRIPT_SOURCE_INVALID");
        if ((await this.storage.read("projects", projectId))?.value == null) reject("PROJECT_NOT_FOUND");
        const existing = (await this.storage.read<Run>("privateConfig", key(threadId)))?.value;
        if (existing && existing.projectId !== projectId) reject("PROJECT_MISMATCH");
        if(existing?.archived||existing?.stageBinding?.executionSession==="task"&&(!stageInput||stageInput.executionSession!=="task"||existing.taskId!==taskId))reject("ARCHIVED_THREAD");
        if(existing?.nodeTalk&&!input.interactive)reject("INTERACTIVE_REQUIRED");
        const pack=orchestration?freezeStageTaskPack(stageInput!.plan,stageInput!.taskKey,taskId!,stageInput!.settled):undefined;
        const packSha=pack?stageTaskPackSha(pack):undefined;
        if(pack&&existing&&(!existing.stagePack||stageTaskPackSha(existing.stagePack)!==packSha||existing.stagePackSha!==packSha))reject("I8_TASK_PACK_MISMATCH");
        if(pack&&!existing&&(stageInput!.attemptOrdinal!==1||stageInput!.retryOrigin))reject("I8_TASK_PACK_RETRY_ORIGIN");
        if (existing?.runId === runId) {
            if (existing.fingerprint !== fingerprint) reject("RUN_CONFLICT");
            return existing;
        }
        if (existing?.status === "running" || this.workers.has(threadId)) reject("THREAD_BUSY");
        if (this.workers.size >= 2) reject("TEXT_SLOTS_BUSY");
        const channels=(await this.storage.read<ModelChannel[]>("privateChannels","channels"))?.value??[];
        const route=selectProfessionalModel(channels,role,{groupId,model},!!input.interactive&&!!this.interactiveOptions.withModelExecution);
        if(!route)reject("CHANNEL_UNSUPPORTED");
        const group=channels.find(c=>c.id===route.channelId)?.groups.find(g=>g.id===route.groupId);
        if(!group||(route.providerId==="chatgpt-siwc"&&!group.apiKey))reject("CHANNEL_UNSUPPORTED");
        if(existing?.modelBinding&&existing.modelBinding.executionIdentity!==professionalExecutionIdentity(route))reject("MODEL_CONFIG_CHANGED");
        const current = await this.storage.read<ArchiveThread>("chats", threadId);
        if(current?.value&&current.value.projectId!==projectId)reject("PROJECT_MISMATCH");
        let source: ArchiveThread | undefined;
        let forkRevision: string | undefined;
        let inherited:InheritedPrefix|undefined;
        if (existing) {
            // Explicit new script task may recover a failed first run with no committed chat.
            // Do not replay interrupted or partially archived runs, or change role/model.
            const recoverable=existing.status==="failed"||(existing.status==="interrupted"&&(existing.error==="USER_STOPPED"||(existing.error==="HOST_RESTARTED"&&(!!current?.value?.activeBranch||!!existing.scriptDraft))));
            const explicitInteractiveRecovery=recoverable&&!!current?.value&&(!!input.interactive||(!existing.parentThreadId&&!!taskId&&taskId!==existing.taskId&&(!!existing.interactive||!!input.execution||(role==="script"&&!!input.scriptSource&&existing.error==="USER_STOPPED"))));
            const idle=existing.status==="idle"&&!!current?.value;
            const stageRetry=!!stageInput&&(existing.status==="failed"||existing.status==="interrupted"&&existing.error==="HOST_RESTARTED")&&existing.taskId===taskId&&existing.stageBinding?.planSha===scriptStagePlanSha(stageInput.plan)&&
                existing.stageBinding?.taskKey===stageInput.taskKey&&existing.stageBinding.attemptOrdinal+1===stageInput.attemptOrdinal&&existing.baseConfigHash===stageInput.baseConfigSha&&existing.skillSha===skill.sha256&&
                stageInput.retryOrigin?.attemptId===existing.runId&&stageInput.retryOrigin.requestSha===existing.stageBinding.requestSha;
            if(pack&&!stageRetry)reject("I8_TASK_PACK_RETRY_ORIGIN");
            if(pack&&(existing.stageDraft||existing.stageReads)&&(!existing.stageDraftSha||existing.stageDraftSha!==this.stageDraftDigest(existing)))reject("I8_TASK_PACK_DRAFT_MISMATCH");
            const emptyFailedScript = role === "script" && !!input.scriptSource && !!taskId &&
                recoverable && !current?.value && !existing.parentThreadId &&
                existing.taskId !== taskId;
            if (expectedRunId !== existing.runId || parentThreadId ||
                existing.model !== model || existing.groupId !== groupId || existing.role !== role ||
                (existing.parentThreadId !== undefined && existing.taskId !== taskId) || (!input.interactive && !input.execution && !stageInput && existing.skillSha !== skill.sha256) ||
                (!stageRetry && !emptyFailedScript && !idle && !explicitInteractiveRecovery && (existing.status !== "completed" || !current?.value || current.value.projectId !== projectId))) reject("STALE_OR_INCOMPATIBLE_THREAD");
            if (emptyFailedScript||explicitInteractiveRecovery||stageInput&&existing.stageName) {
                await this.storage.save("privateConfig", "director-text-history-" + existing.runId, existing, "director-text");
            }
            source = current?.value ?? undefined;
            forkRevision = existing.forkRevision;
            inherited=existing.inheritedPrefix;
        } else {
            if (expectedRunId || current?.value) reject("THREAD_CONFLICT");
            if (parentThreadId) {
                const parent = await this.read(projectId, parentThreadId);
                if(parent.archived||parent.stageBinding?.executionSession==="task"||parent.parentThreadId||parent.nodeTalk)reject("MAIN_THREAD_REQUIRED");
                if (parent.groupId !== groupId || parent.model !== model || parent.role !== role ||
                    (parent.modelBinding&&parent.modelBinding.executionIdentity!==professionalExecutionIdentity(route)) ||
                    parent.taskId !== taskId || (!input.interactive&&parent.skillSha !== skill.sha256)) reject("FORK_CONFIG_MISMATCH");
                source = (await this.storage.read<ArchiveThread>("chats", parentThreadId))?.value ?? undefined;
                if (!source || source.projectId !== projectId) reject("FORK_NO_COMPLETE_CONTEXT");
                forkRevision = hash(chatSyncBaseline(storedChatSyncRecord({ key: source.id, value: source })));
                inherited=inheritedPrefix(source);
            }
        }
        if(input.allowCanvas&&!input.interactive)reject("INTERACTIVE_REQUIRED");
        if (source && !conversationPrefix(source)) reject("INCOMPLETE_TEXT_CONTEXT");
        let baseline = current && hash(chatSyncBaseline(storedChatSyncRecord(current)));
        if(input.edit){
            if(!input.interactive||!existing||!source||!current?.value||source.updatedAt!==input.edit.updatedAt)reject("CHAT_CHANGED");
            await this.assertBranchMutable(existing);
            const edited=forkEditedConversation(source,input.edit.itemId);
            if(!edited)reject("EDIT_BOUNDARY_UNAVAILABLE");
            source=edited;
        }
        const reusedInputs = stageInput?[]:inheritedProfessionalInputs(source?.contextMessages ?? source?.messages ?? [], role, skill, input.scriptSource);
        const run: Run = { projectId, threadId, runId, groupId, model, ...(input.interactive||existing?.modelBinding?{modelBinding:modelBinding(route),sessionGeneration:existing?existing.sessionGeneration:randomUUID()}:{}), parentThreadId: parentThreadId ?? existing?.parentThreadId,
            expectedRunId, role, taskId,stageName,stageBinding:stageInput?{planSha:scriptStagePlanSha(stageInput.plan),taskKey:stageInput.taskKey,executionSession:stageInput.executionSession,requestSha:stageInput.requestSha,attemptOrdinal:stageInput.attemptOrdinal}:undefined, deliveryTaskId:input.execution||stageInput?taskId:existing?.deliveryTaskId??(existing?.execution?existing.taskId:undefined),revisionTaskId:input.execution?undefined:existing?.revisionTaskId, execution:input.execution, skillSha: skill.sha256, fingerprint, forkRevision, inheritedPrefix:inherited, nodeTalk:existing?.nodeTalk, reusedInputs, interactive:input.interactive,allowCanvas:input.allowCanvas,title:stageInput?.executionSession==="task"?"剧本 Agent · 执行 "+stageInput.taskKey:existing?.title,status: "running", activity:input.interactive?"正在处理你的消息":"正在执行专业分析",startedAt: Date.now() };
        // Reuse only a failed formal draft with exactly the same authority/source/parent.
        if(input.execution&&existing?.execution&&existing.scriptDraft&&(existing.status==="failed"||existing.status==="interrupted")&&
            existing.execution.projectId===input.execution.projectId&&existing.execution.canvasId===input.execution.canvasId&&
            existing.execution.sourceSha===input.execution.sourceSha&&existing.execution.expectedParent===input.execution.expectedParent&&
            existing.scriptDraft.sha256===hash(JSON.stringify(existing.scriptDraft.candidate))){
            run.scriptDraft=structuredClone(existing.scriptDraft);
        }
        run.baseConfigHash=await this.identifyConfig(run,skill);
        if(stageInput&&run.baseConfigHash!==stageInput.baseConfigSha)reject("STAGE_BASE_CONFIG_MISMATCH");
        if(stageInput){
            if(pack){run.stagePack=pack;run.stagePackSha=packSha;}
            run.stageBudget={maxSteps:pack?.budget.stepsPerAttempt??24,started:0,completed:0,batches:0,knownInputTokens:0,knownOutputTokens:0,unknownUsageSteps:0};
            if(stageInput.retryOrigin&&existing?.runId===stageInput.retryOrigin.attemptId&&existing.taskId===taskId&&existing.stageBinding?.requestSha===stageInput.retryOrigin.requestSha&&existing.stageBinding?.planSha===scriptStagePlanSha(stageInput.plan)&&existing.stageBinding.taskKey===stageInput.taskKey&&existing.stageBinding.attemptOrdinal+1===stageInput.attemptOrdinal&&existing.baseConfigHash===run.baseConfigHash&&existing.skillSha===skill.sha256){
                const old=existing.stageBudget,prior=existing.stagePriorBudget;
                if(old)run.stagePriorBudget={started:(prior?.started??0)+old.started,completed:(prior?.completed??0)+old.completed,batches:(prior?.batches??0)+old.batches,knownInputTokens:(prior?.knownInputTokens??0)+old.knownInputTokens,knownOutputTokens:(prior?.knownOutputTokens??0)+old.knownOutputTokens,unknownUsageSteps:(prior?.unknownUsageSteps??0)+old.unknownUsageSteps+Math.max(0,old.started-old.completed),knownCacheReadTokens:(prior?.knownCacheReadTokens??0)+(old.knownCacheReadTokens??0),unknownCacheSteps:(prior?.unknownCacheSteps??0)+(old.unknownCacheSteps??old.completed)+Math.max(0,old.started-old.completed)};
            }
            if(existing&&stageInput.retryOrigin?.attemptId===existing.runId&&stageInput.retryOrigin.requestSha===existing.stageBinding?.requestSha&&
                existing.taskId===taskId&&existing.stageBinding?.planSha===scriptStagePlanSha(stageInput.plan)&&existing.stageBinding.taskKey===stageInput.taskKey&&
                existing.stageBinding.attemptOrdinal+1===stageInput.attemptOrdinal&&existing.skillSha===skill.sha256&&existing.baseConfigHash===run.baseConfigHash&&
                (existing.status==="failed"||existing.status==="interrupted"&&existing.error==="HOST_RESTARTED")&&existing.stageDraftSha&&existing.stageDraftSha===this.stageDraftDigest(existing)){
                // Resume the exact local draft only, never accept the old result as a new receipt.
                run.stageDraft=structuredClone(existing.stageDraft);run.stageReads=structuredClone(existing.stageReads);
                run.stageResume={attemptId:existing.runId,requestSha:existing.stageBinding.requestSha,draftSha:existing.stageDraftSha};
            }
        }
        if(existing?.baseConfigHash&&existing.baseConfigHash!==run.baseConfigHash)run.previousBaseConfigHash=existing.baseConfigHash;
        if(input.edit&&source){
            const next=storedChatSyncRecord({key:threadId,value:source});
            if(await this.storage.writeManagedChat(threadId,next,baseline??null)===false)reject("CHAT_CHANGED");
            baseline=hash(chatSyncBaseline(next));
        }
        // An explicit first D7 execution initializes the ordinary main Agent,
        // never a stage transcript or a standalone Node Talk as its main.
        if(stageInput?.executionSession==="task"&&stageName==="T0"&&!existing){
            const mainId=professionalMainThreadId(projectId,"script");
            if(!(await this.storage.read<Run>("privateConfig",key(mainId)))?.value)
                await this.spawnInternal({projectId,role:"script",groupId,model});
        }
        await this.save(run,!!run.stageResume);
        this.live.set(threadId,{activity:run.activity!,targets:input.execution?["source:S"]:[],focusTarget:input.execution?"source:S":undefined,items:input.interactive?[{id:randomUUID(),role:"user",text:prompt}]:[]});
        const controller = new AbortController();
        const done = this.execute(run, skill, prompt, source && structuredClone(source), baseline ?? null, route, group.apiKey || "strata-loopback", controller.signal, input.scriptSource,stageInput)
            .finally(() => {this.workers.delete(threadId);this.live.delete(threadId);});
        this.workers.set(threadId, { controller, done });
        // Handle unexpected storage failures without claiming completion.
        void done.catch(() => {});
        return run;
    }
    private agentDefinition(run:Run,skill:DirectorTextSkill,prompt:string,signal:AbortSignal,scriptSource:Input["scriptSource"],calls:NonNullable<Run["toolCalls"]>,track:(targets:string[],focus?:boolean)=>void){
        const config=professionalRoles[run.role];
        const progress=this.live.get(run.threadId);
        const canvasTool=async(name:"canvas_get_state"|"canvas_get_nodes"|"canvas_create_text_nodes"|"canvas_apply_ops",input:unknown)=>{
            signal.throwIfAborted();
            const session=this.interactiveOptions.session;
            if(name==="canvas_apply_ops"){
                const ops=toolInputSchemas.canvas_apply_ops.parse(input);
                const allowed=new Set(["move_nodes","group_nodes","ungroup_nodes","set_group_members","set_viewport","select_nodes","delete_node"]);
                if(ops.ops.some(op=>!allowed.has(op.type)||op.type==="delete_node"&&!op.id&&!op.ids?.length))throw Error("仅允许布局或按明确节点 ID 删除画布视图；不修改权威内容或执行媒体生成");
            }
            if(session?.hasProject(run.projectId))return session.callProjectTool(run.projectId,name,input,signal);
            if(name==="canvas_create_text_nodes"||name==="canvas_apply_ops")throw Error("当前画布未连接，无法执行子任务写入");
            const snapshot=await this.canvasSnapshot(run.projectId);
            return name==="canvas_get_state"?compactCanvasState(snapshot,toolInputSchemas.canvas_get_state.parse(input)):readCanvasNodes(snapshot,toolInputSchemas.canvas_get_nodes.parse(input).ids);
        };
        const namespace={openai:{namespace:{name:"canvas_1",description:"Current canvas tools"}}};
        const resolveSource=async(source:{ref:string;object?:string;relation?:"target"|"derived"|"evidence";anchor?:{start:number;end:number;quote:string}})=>{
            let ref=internalKnowledgeRef(source.ref),object=source.object;
            if(scriptObjectVersionRef.safeParse(ref).success){
                const result=z.object({objectRef:z.string(),snapshotRef:knowledgeRef,sha256:z.string(),status:z.literal("present")}).parse(await this.directorRead(run.projectId,"script/object",{ref}));
                if(object)throw Error("对象引用不需要额外 object");
                ref=result.snapshotRef;object=result.objectRef==="N"?"overall":result.objectRef;
            }
            const r=await this.knowledgeRead(run.projectId,ref);
            if(r.status!=="available")throw Error("knowledge source unavailable");
            const data=z.object({sha256:z.string().regex(/^[a-f0-9]{64}$/)}).parse(r.result);
            return {...source,ref,object,sha256:data.sha256};
        };
        const publicSource=knowledgeSource.omit({sha256:true}).extend({ref:userKnowledgeRef.describe("精确版本引用。MD/WK/CP/S 直接用 ref，不附加 object；N@ 快照内对象才用 object。"),object:knowledgeSource.shape.object.describe("仅用于 N@ 快照内具体对象；精确 SC/CH 等版本引用、MD/WK/CP/S 引用均省略。")});
        const knowledgeTools={
            knowledge_catalog:tool({description:"查询当前作品知识目录，不读取正文；区分未绑定和不可用。",inputSchema:z.object({}),providerOptions:namespace,execute:async()=>{const read=await this.knowledgeRead(run.projectId);if(read.status!=="available")return read;const objectVersions=await this.directorRead(run.projectId,"script/objects");const v=read.result as {entries:{ref:string;kind:string;status:string;title?:string;owner?:string;workKind?:string;decisionRef?:string}[];decisions?:{ref:string;candidateRef:string;target:string;direction:string;appliedKnowledge:string}[]};return {status:"available",result:{objects:objectVersions,entries:v.entries.filter(e=>e.kind!=="script"||e===v.entries.filter(x=>x.kind==="script").at(-1)).map(({ref,kind,status,title,owner,workKind,decisionRef})=>({ref:publicKnowledgeRef(ref),kind,status:kind==="script"&&status==="candidate"?"current":status,title,owner,workKind,decisionRef:decisionRef?publicKnowledgeRef(decisionRef):undefined})),decisions:(v.decisions??[]).map(({ref,candidateRef,target,appliedKnowledge})=>({ref:publicKnowledgeRef(ref),candidateRef:publicKnowledgeRef(candidateRef),target,appliedKnowledge}))}};}}),
            ...(run.role==="script"?{
                    creative_decision_read:tool({description:"按 CD 短号读取正式创作决定及生效版本；不将决定当原文事实。",inputSchema:z.object({ref:z.string().regex(/^CD-?[1-9][0-9]*$/)}),providerOptions:namespace,execute:async({ref})=>{
                        const read=await this.knowledgeRead(run.projectId);if(read.status!=="available")return read;
                        const data=read.result as {decisions?:{ref:string;candidateRef:string;expectedKnowledge:string;target:string;direction:string;rationale:string;authorization:string;appliedKnowledge:string}[]};const d=data.decisions?.find(d=>d.ref===internalKnowledgeRef(ref));return d?{ref:publicKnowledgeRef(d.ref),candidateRef:publicKnowledgeRef(d.candidateRef),expectedKnowledge:d.expectedKnowledge,target:d.target,direction:d.direction,rationale:d.rationale,authorization:d.authorization,appliedKnowledge:d.appliedKnowledge}:{status:"not_found"};
                    }}),
            }:{}),
            knowledge_read:tool({description:"按精确版本读取；对象引用如 SC3.v2 或 CH1.v1，直接传 ref（不含 @），读取独立对象历史。N@ 内部快照支持 object=directory、overall 或具体对象短号；原文 S@版本可传 range={start,end}（UTF-16偏移、半开区间，最多12000字符），长原文默认返回首段并提示续读。",inputSchema:z.object({ref:userKnowledgeRef,object:z.string().optional(),range:z.object({start:z.number().int().nonnegative(),end:z.number().int().positive()}).strict().optional()}),providerOptions:namespace,execute:async({ref,object,range})=>{
                if(range&&!/^S@[1-9][0-9]*$/.test(internalKnowledgeRef(ref)))throw Error("range 仅用于原文精确版本");
                if(scriptObjectVersionRef.safeParse(ref).success){
                    if(object)throw Error("独立对象引用不再需要 object 参数");
                    const result=await this.directorRead(run.projectId,"script/object",{ref});
                    return result?{status:"available",result}:{status:"not_found_or_unavailable",ref};
                }
                ref=internalKnowledgeRef(ref);
                const read=await this.knowledgeRead(run.projectId,ref);
                if(read.status!=="available")return read;
                const v=read.result as {ref:string;kind:string;status:string;title?:string;owner?:string;body:unknown;workKind?:string;sources?:unknown;decisionRef?:string;recycledAt?:number};
                if(ref.startsWith("S@")&&typeof v.body==="string"&&(range||v.body.length>12000)){
                    const start=range?.start??0,end=range?.end??Math.min(12000,v.body.length);
                    if(start>=end||end>v.body.length||end-start>12000)throw Error("原文范围无效或超过12000字符");
                    return {status:"available",result:{ref:publicKnowledgeRef(v.ref),kind:v.kind,status:v.status,range:{start,end},sourceLength:v.body.length,truncated:start!==0||end!==v.body.length,body:v.body.slice(start,end)}};
                }
                const body=ref.startsWith("N@")?(object?scriptObjectView(scriptCandidateSchema.parse(v.body),object):(({role,domain,sourceRef,sourceSha,approved,...body})=>body)(scriptCandidateSchema.parse(v.body))):v.body;
                return body===null?{status:"not_found",ref,object}:{status:"available",result:{ref:publicKnowledgeRef(v.ref),kind:v.kind,status:v.recycledAt?"recycled":v.status,title:v.title,owner:v.owner,...(v.workKind?{workKind:v.workKind,sources:v.sources,decisionRef:v.decisionRef}:{}),body}};
            }}),
        };
        const interactiveTools=run.interactive?{
            knowledge_query:tool({description:"按正式N快照查询事件、主张、实体原文提及、时间约束、关系、揭示、缺口和MD引用。默认仅已发生事件；提及是原文表面称谓，不证明身份同一；未分析范围不等于未知或不存在。固定snapshotRef翻页。",inputSchema:scriptQueryInput,providerOptions:namespace,execute:async(input)=>{const result=await this.directorRead(run.projectId,"script/query",input);return result??{resultStatus:"unavailable",rows:[]};}}),
            agent_context:tool({description:"查询当前作品任务进度、绑定版本与预算；优先活动/阻塞任务，可按任务短号或 offset/limit 分页查询历史。只读，不创建 attempt。",inputSchema:z.object({task:z.string().optional(),offset:z.number().int().nonnegative().optional(),limit:z.number().int().min(1).max(50).optional()}),providerOptions:namespace,execute:(query)=>this.contextSummary(run.projectId,run.role,undefined,query)}),
            ...(run.role==="script"?{
                professional_work_save:tool({description:"按需保存独立工作分析 WK 或创作候选 CP，主/Side Talk 共享。不写权威知识、不代表采用。每个独立可选择方案只对应一个 CP；多个方案须分别创建 CP，不能将 A/B/C 合并成一个 CP；比较可写 WK。回复逐项给出真实短引用。新建 WKNew/CPNew 加批内唯一别名，expectedParent=null；细化已有对象需精确最新父版；派生新候选时 sources 列出多个精确来源并标 relation=derived，关联 N 对象时指定 object 和 relation=target。程序分配短号并保存；刷新后可重新呈现。",inputSchema:workCommit.omit({owner:true,originThread:true,commandId:true,sources:true}).extend({documentId:z.string().regex(/^(?:WK|CP)-?(?:New[A-Za-z0-9_-]*|[1-9][0-9]*)$/),expectedParent:userKnowledgeRef.nullable(),sources:z.array(publicSource).min(1).max(100)}),providerOptions:namespace,execute:async(input)=>{
                    await this.workWrite(run,signal);
                    input={...input,documentId:internalDocumentId(input.documentId),expectedParent:input.expectedParent===null?null:internalKnowledgeRef(input.expectedParent)};
                    if(input.expectedParent===null&&!/^(WK|CP)-New[A-Za-z0-9_-]*$/.test(input.documentId))throw Error("新工作对象需要 New 临时别名");
                    const bad=input.sources.find(s=>s.object&&!internalKnowledgeRef(s.ref).startsWith("N@"));
                    if(bad)return {status:"invalid",error:"WORK_SOURCE_OBJECT_MISMATCH",ref:bad.ref,hint:"仅 N@ 快照内对象允许 object；MD/WK/CP/S 或精确对象版本直接使用 ref，省略 object 后重新提交。未写入。"};
                    const sources=await Promise.all(input.sources.map(resolveSource));
                    await this.workWrite(run,signal);
                    const commandId="wk-"+hash(JSON.stringify([run.runId,input.documentId,input.expectedParent])).slice(0,48);
                    if(progress)progress.commitInProgress=true;
                    try{
                        const saved=await this.directorCommand(run,"knowledge/work/save",{...input,sources,owner:"script",originThread:run.threadId,commandId});
                        const result=z.object({ref:knowledgeRef,sha256:z.string().regex(/^[a-f0-9]{64}$/),owner:z.literal("script")}).passthrough().parse(saved.result);
                        let presentation="pending";
                        try{const presented=await this.present(run.projectId,result.ref,result.sha256,"auto",signal);if(presented.status==="presented"){presentation="presented";track(presented.nodeIds??[],false);}}catch{}
                        return {status:"committed",ref:publicKnowledgeRef(result.ref),presentation};
                    }finally{if(progress)progress.commitInProgress=false;}
                }})
            }:{}),
            ...{
                knowledge_document_save:tool({description:(run.role==="script"?"主会话可自主维护有依据的职责内专业 Markdown；创作方向不得擅自改变。":"仅用户明确要求保存/修订专业 Markdown 时调用。")+"新文档使用 MDNew 临时别名、expectedParent=null；已有文档用实际 MD整数或旧文档短号及父版。程序解析来源校验值，返回实际保存引用。",inputSchema:documentCommit.omit({owner:true,commandId:true,sources:true}).extend({documentId:z.string().regex(/^MD-?[A-Za-z0-9_-]{1,80}$/),expectedParent:userKnowledgeRef.nullable(),sources:z.array(publicSource).max(100)}),providerOptions:namespace,execute:async(input)=>{
                    await this.mainWrite(run,signal);
                    input={...input,documentId:internalDocumentId(input.documentId),expectedParent:input.expectedParent===null?null:internalKnowledgeRef(input.expectedParent)};
                    if(input.expectedParent===null&&!/^MD-New[A-Za-z0-9_-]*$/.test(input.documentId))throw Error("新文档使用 MDNew 临时别名，由程序分配短号");
                    const sources=await Promise.all(input.sources.map(resolveSource));
                    signal.throwIfAborted();if(progress)progress.commitInProgress=true;
                    const saved=await this.directorCommand(run,"knowledge/document/save",{...input,sources,owner:run.role,commandId:"md-"+hash(JSON.stringify([run.runId,input.documentId])).slice(0,48)});
                    const result=z.object({ref:knowledgeRef,sha256:z.string().regex(/^[a-f0-9]{64}$/),owner:z.literal(run.role)}).passthrough().parse(saved.result);
                    return {status:"committed",ref:publicKnowledgeRef(result.ref)};
                }}),
                ...(run.role==="script"?{
                    candidate_apply:tool({description:"仅当本轮用户明确采用某一精确 CP 版本或明确授权你决定时调用。普通偏好不是决定。先按需读取候选、当前 N 和目标，核对过期依据，重大语义变化询问。authorization 必须逐字复制整条当前用户消息；明确 direction 与 rationale，target 为当前 N 对象。无需修改 N 则 patches=[]；不得把改编、导演表演当原文事实。真实回执才代表生效。",inputSchema:creativeDecisionInput.omit({candidateSha:true,sourceSha:true,threadId:true,runId:true}).extend({candidateRef:z.string().regex(/^(?:CP-[1-9][0-9]*@[1-9][0-9]*|CP[1-9][0-9]*\.v[1-9][0-9]*)$/),patches:z.array(scriptPatchModelSchema).max(50)}),providerOptions:namespace,execute:async({patches,...input})=>{
                        await this.mainWrite(run,signal);
                        if(!scriptSource)throw Error("script source unavailable");
                        if(!explicitCreativeAuthorization(prompt,input.authorization))throw Error("本轮尚无明确创作采用/授权；请澄清后再应用");
                        input.candidateRef=internalKnowledgeRef(input.candidateRef);
                        const explicit=[...new Set((prompt.match(/(?:CP-[1-9][0-9]*@[1-9][0-9]*|CP[1-9][0-9]*\.v[1-9][0-9]*)/g)??[]).map(internalKnowledgeRef))];
                        if(explicit.length&&(explicit.length!==1||explicit[0]!==input.candidateRef))throw Error("明确候选版本不一致，请澄清");
                        const read=await this.knowledgeRead(run.projectId,input.candidateRef);
                        if(read.status!=="available")throw Error("candidate unavailable");
                        const cp=z.object({sha256:z.string().regex(/^[a-f0-9]{64}$/),workKind:z.literal("candidate"),recycledAt:z.number().optional()}).passthrough().parse(read.result);
                        if(cp.recycledAt)throw Error("candidate recycled");
                        const base=await this.knowledgeRead(run.projectId,input.expectedKnowledge);
                        if(base.status!=="available")throw Error("knowledge parent unavailable");
                        const old=scriptCandidateSchema.parse((base.result as {body:unknown}).body);
                        const valid=patches.length?applyScriptPatch({projectId:"bound",canvasId:run.projectId,...scriptSource},old,resolveScriptPatches({projectId:"bound",canvasId:run.projectId,...scriptSource},patches)):old;
                        const decision={...input,candidateSha:cp.sha256,sourceSha:scriptSource.sha256,threadId:run.threadId,runId:run.runId};
                        await this.mainWrite(run,signal);
                        if(progress)progress.commitInProgress=true;
                        try{
                            if(JSON.stringify(valid)===JSON.stringify(old)){
                                const saved=await this.directorCommand(run,"knowledge/decision/save",decision);
                                const result=z.object({ref:z.string(),appliedKnowledge:z.string(),status:z.literal("committed")}).parse(saved.result);
                                return {status:result.status,decisionRef:publicKnowledgeRef(result.ref),ref:result.appliedKnowledge};
                            }
                            const submitted=await this.directorCommand(run,"script/revise",{groupId:run.groupId,model:run.model,sourceSha:scriptSource.sha256,expectedKnowledge:input.expectedKnowledge,revision:{threadId:run.threadId,runId:run.runId,skillSha:run.skillSha,candidate:valid,decision}});
                            const taskId=z.object({tasks:z.array(z.object({id:z.string()})).length(1)}).parse(submitted.result).tasks[0].id;
                            run.revisionTaskId=taskId;await this.save(run);
                            for(let i=0;i<20;i++){
                                signal.throwIfAborted();
                                const receipt=await this.directorCommand(run,"script/receipt",{taskId});
                                if(receipt.businessProjectId!==submitted.businessProjectId)throw Error("Director binding changed");
                                const state=z.object({status:z.string(),ref:z.string().optional(),decisionRef:z.string().optional()}).parse(receipt.result);
                                if(!["waiting","active"].includes(state.status))return state.status==="committed"&&!state.decisionRef?{status:"unconfirmed"}:state;
                                await new Promise(r=>setTimeout(r,100));
                            }
                            return {status:"pending"};
                        }finally{if(progress)progress.commitInProgress=false;}
                    }}),
                    script_candidate_revise:tool({description:"主会话发现当前 N 中有原文证据能确定的错误或遗漏时必须使用本工具实际修正，核对型问题也适用，无需另请用户批准保存（明确仅讨论除外）；明确采用候选须使用 candidate_apply，不以本工具替代创作决定；不得改变原作事实、作者约束或已生效创作决定。普通问答无有效变化不提交。提供当前内部提交父版及对象级局部 patches；增删用 add/remove（新增 New 临时别名），移动/重组同时更新场次 chapter 及各章 scenes 顺序，章节顺序用 chapter_order；事件/揭示/因果必须完整处理。保持仍代表同一业务对象的原短号；不要重建未变化对象；拆分、合并新增对象通过 derivedFrom 列出同类型原身份，保留已有对象的派生记录。程序原子验证并保存；返回确定性提交状态。",inputSchema:z.object({expectedKnowledge:z.string().regex(/^N@[1-9][0-9]*$/),patches:z.array(scriptPatchModelSchema).min(1).max(50)}).strict(),providerOptions:namespace,execute:async({expectedKnowledge,patches})=>{
                        await this.mainWrite(run,signal);
                        if(!scriptSource)throw Error("script source unavailable");
                        const base=await this.knowledgeRead(run.projectId,expectedKnowledge);
                        if(base.status!=="available")throw Error("knowledge parent unavailable");
                        const valid=applyScriptPatch({projectId:"bound",canvasId:run.projectId,...scriptSource},(base.result as {body:unknown}).body,resolveScriptPatches({projectId:"bound",canvasId:run.projectId,...scriptSource},patches));
                        const latest=await this.directorRead(run.projectId,"script/latest") as {ref?:string}|null;
                        if(latest?.ref!==expectedKnowledge)throw Error("父版已变化，请重新读取最新版本");
                        if(JSON.stringify(valid)===JSON.stringify(scriptCandidateSchema.parse((base.result as {body:unknown}).body)))return {status:"unchanged",ref:expectedKnowledge};

                        signal.throwIfAborted();if(progress)progress.commitInProgress=true;
                        const submitted=await this.directorCommand(run,"script/revise",{groupId:run.groupId,model:run.model,sourceSha:scriptSource.sha256,expectedKnowledge,revision:{threadId:run.threadId,runId:run.runId,skillSha:run.skillSha,candidate:valid}});
                        const taskId=z.object({tasks:z.array(z.object({id:z.string()})).length(1)}).parse(submitted.result).tasks[0].id;
                        run.revisionTaskId=taskId;await this.save(run);
                        // This is a local Coordinator task; it never calls this model/thread.
                        // If delayed, return a task reference rather than claim a save.
                        for(let i=0;i<20;i++){
                            signal.throwIfAborted();
                            const receipt=await this.directorCommand(run,"script/receipt",{taskId});
                            if(receipt.businessProjectId!==submitted.businessProjectId)throw Error("Director binding changed");
                            const state=z.object({status:z.string()}).passthrough().parse(receipt.result);
                            if(!["waiting","active"].includes(state.status))return {status:state.status,...(typeof state.ref==="string"?{ref:state.ref}:{})};
                            await new Promise(r=>setTimeout(r,100));
                        }
                        return {status:"pending"};
                    }})
                }:{}),
            },
            canvas_get_state:tool({description:toolDescriptions.canvas_get_state,inputSchema:toolInputSchemas.canvas_get_state,providerOptions:namespace,execute:input=>canvasTool("canvas_get_state",input)}),
            canvas_get_nodes:tool({description:toolDescriptions.canvas_get_nodes,inputSchema:toolInputSchemas.canvas_get_nodes,providerOptions:namespace,execute:input=>canvasTool("canvas_get_nodes",input)}),
            ...{
                canvas_create_text_nodes:tool({description:toolDescriptions.canvas_create_text_nodes+" 仅创建独立的子任务草稿，不修改既有专业成果。",inputSchema:toolInputSchemas.canvas_create_text_nodes,providerOptions:namespace,execute:input=>canvasTool("canvas_create_text_nodes",input)}),
                canvas_apply_ops:tool({description:"执行明确授权的画布布局子任务，支持 move_nodes、group_nodes、ungroup_nodes、set_group_members、set_viewport、select_nodes；delete_node 仅按明确节点 ID 删除视图，不删除权威知识。不可修改权威内容或生成媒体。",inputSchema:toolInputSchemas.canvas_apply_ops,providerOptions:namespace,execute:input=>canvasTool("canvas_apply_ops",input)})
            },
            script_present:tool({description:"用户要求呈现/刷新专业知识节点时调用。省略 ref 即最新剧本；N@版本或 MD-文档@版本查看历史，MD-文档名刷新最新文档；scope related 补齐关联节点，existing 更新已呈现节点。程序化执行，不分析或修改知识。",inputSchema:z.object({ref:z.string().regex(/^(?:N@[1-9][0-9]*|(?:MD|WK|CP)-[A-Za-z0-9_-]{1,80}(?:@[1-9][0-9]*)?|(?:MD|WK|CP)[1-9][0-9]*(?:\.v[1-9][0-9]*)?)$/).optional(),scope:z.enum(["existing","related"]).optional()}),providerOptions:namespace,execute:async({ref,scope})=>{const r=await this.present(run.projectId,ref?internalDocumentId(internalKnowledgeRef(ref)):undefined,undefined,"manual",signal,scope);track(r.nodeIds??[],false);return {status:r.status,ref:r.ref,ops:r.ops};}}),
        }:{};
        return {
            instructions: "你是当前作品的" + config.title + "（" + config.domain + "）。自动接续当前专业会话。当前角色专业 Skill 已由宿主直接载入，不要调用 Skill 工具重新读取；仅当用户明确要求查看 Skill 时调用。已有原文工具结果时直接使用，缺失或版本变化时才读取。正式任务只暂存；"+(run.role==="script"?"交互主会话发现当前 N 有证据明确的专业错误或遗漏时必须用 script_candidate_revise 实际修正（包括用户要求核对时），无需另请保存授权，明确仅讨论除外；无有效变化的普通讨论不写；创作探索与生效决定分离，不擅改原作、作者约束或创作决定。主动发现问题、解释依据与反证、给出建议，关键不确定时询问。":"交互主会话仅在用户明确要求保存或修订时使用受控专业提交工具。")+"交互会话默认主会话；历史尾部出现【会话运行模式】Side Talk 标记时，严格按 Side Talk 工作，不调用主会话专属写工具。Side Talk 不写权威知识。工具返回未确认、暂存或待处理时不得声称已保存。当前作品已由宿主绑定。" + (skill.agentsMarkdown?"\n"+skill.agentsMarkdown:"") + "\n【当前角色专业 Skill】\n"+skill.markdown + (run.interactive?"\n自然地与用户聊天；初始化信息是快照，工作进度和知识按需查询。用户消息 @node:ID 是当前画布普通节点引用，按 ID（若有百分号编码先 URI 解码）调用 canvas_get_nodes 读取；不能用知识库工具解析普通节点，不猜不存在的节点。用户消息 @SC3.v2 等是独立对象的精确版本（调用 knowledge_read 时去掉开头 @）；所有业务引用使用单 @ 加类型短号及 .v版本，如 @S.v1、@WK1.v2、@CP1.v1；CD1 为不可变决定，内部 N@提交号只用于事务父版；不得混淆对象版本与快照版本。历史只读，修订前重新查询最新父版，冲突请说明。"+"仅按用户明确要求创建独立文本草稿、调整画布布局、按明确节点 ID 删除画布视图或呈现已保存成果；普通讨论无有效专业修订不修改权威数据，发现当前 N 明确事实性错误则主会话提交修正；剧本 Agent 可自主创建独立持久工作/候选，使用 professional_work_save，不用临时画布草稿代替。明确采用候选时主会话使用 candidate_apply，固定可见版本；偏好不采用。Side Talk / Node Talk 按需保存独立 WK/CP，供主会话日后查询，不自动交接、通知或派发，不能应用。":(run.execution?"\n本次正式剧本任务直接分析小说，调用 script_candidate_stage 分批暂存结构化 N；先 finalize=false 增量提交，最后 finalize=true 完整校验。可用 readDraft=true 查询暂存。该工具只暂存；最终是否保存以系统回执为准。完成后用自然语言汇报，不要输出机器 JSON 代替工具交付。":"\n仅完成本次正式专业任务，遵守输出契约。")),
            tools: { [config.skillTool]: tool({
                description: "当前角色 Skill 已由宿主自动载入。仅在用户明确要求查看该 Skill 时读取；不要作为初始化步骤调用。",
                inputSchema: z.object({ file: z.literal("SKILL.md") }),
                providerOptions: { openai: { namespace: { name: "canvas_1", description: "Current canvas tools" } } },
                execute: async ({file}) => { signal.throwIfAborted(); calls.push({file, sha256: skill.sha256}); return {file, ...skill}; },
        }), ...(run.role==="script"?{script_source:tool({
                description:"读取当前任务冻结的 S.v1 原文（按从1计数的行号排列，每行 quote 为原文）。长篇交互查询使用 knowledge_read 的精确 range；只读，不改变业务数据。",
                inputSchema:z.object({ref:z.enum(["S.v1","S@1"])}),
                providerOptions: { openai: { namespace: { name: "canvas_1", description: "Current canvas tools" } } },
                execute:async()=>{signal.throwIfAborted();if(!scriptSource)throw Error("script source unavailable; 使用 knowledge_read 查询精确原文版本");if(run.interactive&&scriptSource.text.length>12000)return {ref:publicKnowledgeRef(scriptSource.ref),sourceLength:scriptSource.text.length,truncated:true,note:"原文超过轻量交互读取限制；用 knowledge_read range 读取需要的范围。"};calls.push({file:"S@1",sha256:scriptSource.sha256});
                    const lines=scriptSource.text.split("\n").map((quote,i)=>({line:i+1,quote}));
                    return {ref:publicKnowledgeRef(scriptSource.ref),sha256:scriptSource.sha256,lines};}
            })}:{}), ...(run.execution?{script_candidate_stage:tool({
                description:"分批暂存小说 N 专业对象。candidate 可只含本批集合，同 ref 替换、其他保留；详细场次每批最多1–2场，避免一次超长输出；每批 finalize=false，最后 finalize=true（可不带 candidate）。空集合用 [] 明确提交。证据只提供 quote，重复时加 1-based line。readDraft=true 读取已有暂存。removeRefs 可删除尚未最终校验的错误临时引用。暂存不是正式保存。",
                inputSchema:z.object({candidate:scriptCandidatePartInput.optional(),finalize:z.boolean().optional(),readDraft:z.boolean().optional(),removeRefs:z.array(z.string().regex(/^[A-Za-z][A-Za-z0-9.]*$/)).max(50).optional()}).strict(),providerOptions:namespace,
                execute:async({candidate,finalize,readDraft,removeRefs})=>{
                    signal.throwIfAborted();
                    if(run.role!=="script"||!run.execution||!scriptSource)throw Error("script execution binding missing");
                    const source={projectId:run.execution.projectId,canvasId:run.projectId,...scriptSource};
                    const directory=()=>scriptDraftDirectory(run.scriptDraft?.candidate??{});
                    if(readDraft)return {status:"draft",committed:false,directory:directory(),candidate:run.scriptDraft?.candidate??{}};
                    try{
                        if(candidate||removeRefs?.length){
                            const base=removeRefs?.length?removeScriptDraftRefs(run.scriptDraft?.candidate??{},removeRefs):run.scriptDraft?.candidate;
                            const merged=mergeScriptDraft(source,base,candidate??{});
                            const sha256=hash(JSON.stringify(merged));
                            if(run.stagedScript&&sha256!==run.scriptDraft?.sha256)throw Error("staged candidate conflict");
                            run.scriptDraft={candidate:merged,sha256};await this.save(run);
                        }
                        // Complete legacy callers may omit finalize; new agents explicitly finalize.
                        const complete=Object.values(directory()).every(v=>v!==null&&v!==false);
                        if(!(finalize===true||finalize===undefined&&complete))return {status:"partial",committed:false,directory:directory()};
                        const validated=finalizeScriptDraft(source,run.scriptDraft?.candidate??{});
                        if(run.execution.expectedParent===null)validateScriptIdentityInputs(validated,null);
                        const staged={candidate:validated,sha256:hash(JSON.stringify(validated)),execution:run.execution};
                        if(run.stagedScript&&(run.stagedScript.sha256!==staged.sha256||JSON.stringify(run.stagedScript.execution)!==JSON.stringify(staged.execution)))throw Error("staged candidate conflict");
                        run.stagedScript=staged;calls.push({file:"script_candidate_stage",sha256:staged.sha256});await this.save(run);
                        return {status:"staged",committed:false};
                    }catch(e){
                        const errors=e instanceof z.ZodError?e.issues.map(i=>({path:i.path.join("."),message:i.message})): [{path:"candidate",message:e instanceof Error?e.message.slice(0,600):"VALIDATION_FAILED"}];
                        return {status:"invalid",committed:false,errors,directory:directory()};
                    }
                }
            })}:{}), ...knowledgeTools, ...interactiveTools },
        };
    }
    private async execute(run: Run, skill:DirectorTextSkill, prompt: string, source: ArchiveThread | undefined, baseline: string | null, route: ProfessionalModelRoute, apiKey: string, signal: AbortSignal, scriptSource?:Input["scriptSource"],stageInput?:StageHostInput,modelGateHeld=false) {
        const calls: NonNullable<Run["toolCalls"]> = [];
        const baseURL=route.baseURL;
        const config = professionalRoles[run.role];
        try {
            if(route.providerId==="strata"&&!this.interactiveOptions.withModelExecution)reject("STRATA_GATE_REQUIRED");
            if(!modelGateHeld&&this.interactiveOptions.withModelExecution){
                const local=route.providerId==="strata";
                if(local)run.resourceCleanupPending=true;
                await this.interactiveOptions.withModelExecution({role:run.role,model:run.model,baseURL,runId:run.runId,projectId:run.projectId,threadId:run.threadId,...(run.taskId?{taskId:run.taskId}:{})},signal,
                    modelSignal=>this.execute(run,skill,prompt,source,baseline,route,apiKey,modelSignal,scriptSource,stageInput,true));
                if(local){
                    const saved=(await this.storage.read<Run>("privateConfig",key(run.threadId)))?.value;
                    if(!saved||saved.runId!==run.runId||saved.status==="running")reject("STRATA_TERMINAL_RECEIPT_MISSING");
                    await this.save({...saved,resourceCleanupPending:undefined});
                }
                return;
            }
            const user = { role: "user" as const, content: (stageInput?stagePrompt(stageInput,run)+(run.stagePriorBudget?"\n之前 attempt 累计预算（已知值与未知步数）："+JSON.stringify(run.stagePriorBudget):"")+(run.stageResume?"\n已核验同一任务、源版本及配置的旧 attempt 暂存。先读取 stage_read_draft，保留有效批次，核查后重新显式 finalize；不要把旧检查点当正式知识。原 attempt 校验摘要："+run.stageResume.draftSha.slice(0,12):""):prompt)+(run.scriptDraft?"\n上次失败运行的有效暂存已恢复。先调用 script_candidate_stage(readDraft=true) 查看，保留已有总览及章节；后续每次只提交1–2个场次及其事件，不要一次生成所有场次。补齐或纠错后 finalize=true，不重复已完成分析。":"") };
            const inherited=stageInput?[]:source?.contextMessages??source?.messages??[];
            const initialized=inherited.some(m=>m.role==="user"&&typeof m.content==="string"&&m.content.startsWith(initPrefix));
            const seed:ArchiveThread["messages"]=[];
            if(run.interactive){
                const work=await this.workContext.load(run.projectId);
                if(missingContext(inherited,work.message))seed.push(work.message);
                if(!initialized)seed.push({role:"user",content:initPrefix+"\n"+JSON.stringify(await this.contextSummary(run.projectId,run.role,work))});
                if(run.nodeTalk){const node=await this.workContext.node(run.projectId,run.nodeTalk.initialRef,work);if(missingContext(inherited,node))seed.push(node);}
                if((run.parentThreadId||run.nodeTalk)&&!inherited.some(m=>m.role==="user"&&m.content===sideMode))seed.push({role:"user",content:sideMode});
            }
            const messages = [...(source?.messages ?? []), ...seed, user];
            const context = [...inherited, ...seed, user];
            const offset=messages.length-context.length;
            const contextStart=offset>=0&&JSON.stringify(messages.slice(offset))===JSON.stringify(context)?offset:undefined;
            const progress=this.live.get(run.threadId);
            const liveTools:LiveItem[]=[];
            const track=(targets:string[],focus=true)=>{
                if(!progress||!targets.length)return;
                progress.targets=[...new Set([...progress.targets,...targets])];
                if(focus)progress.focusTarget=targets[0];
            };
            const definition=stageInput?stageDefinition(run.stageName!,skill,{input:stageInput,taskId:run.taskId!,attemptId:run.runId,state:run,save:()=>this.save(run,true),signal,readDocument:(ref)=>this.knowledgeRead(run.projectId,ref)}):this.agentDefinition(run,skill,prompt,signal,scriptSource,calls,track);
            if(await professionalBaseConfigHash(run.role,definition.instructions,definition.tools)!==run.baseConfigHash)reject("BASE_CONFIG_CHANGED");
            const agent = new ToolLoopAgent({
                ...definition,
                ...professionalProvider({...route,effort:stageInput?.plan.orchestration?.effort??route.effort},apiKey,siwcSessionHeaders(baseURL,run)),
                include: {requestBody:true},
                ...(stageInput?{
                    prepareStep:()=>({toolChoice:run.stageResult?"none" as const:"required" as const}),
                    onStepStart:async()=>{const b=run.stageBudget!;b.started++;await this.save(run);},
                    onStepEnd:async(step)=>{const b=run.stageBudget!,u=professionalStepUsage(step);b.completed++;b.knownInputTokens+=u.inputTokens??0;b.knownOutputTokens+=u.outputTokens??0;if(u.cacheReadTokens===undefined)b.unknownCacheSteps=(b.unknownCacheSteps??0)+1;else {b.knownCacheReadTokens=(b.knownCacheReadTokens??0)+u.cacheReadTokens;b.unknownCacheSteps=b.unknownCacheSteps??0;}if(u.inputTokens===undefined||u.outputTokens===undefined)b.unknownUsageSteps++;await this.save(run);}
                }:{}),
                stopWhen: stepCountIs(run.interactive?12:run.execution||stageInput?24:scriptSource?8:4), toolCallConcurrency: 1, maxRetries: 0, onError: () => {},
            });
            let streamed="";
            const persistDiagnostic=async()=>{
                if(run.execution||stageInput){
                    run.diagnostics={text:streamed,tools:structuredClone(liveTools)};
                    run.toolCalls=[...calls];
                    await this.save(run);
                }
            };
            const runModel = async (modelSignal:AbortSignal) => {
                const result = await agent.stream({ messages: context as ModelMessage[], abortSignal: AbortSignal.any([modelSignal, AbortSignal.timeout(run.execution||stageInput?480000:scriptSource||run.interactive?300000:120000)]) });
                for await (const event of result.fullStream) {
                    if(event.type==="error")throw event.error;
                    if(event.type==="tool-call"){
                        const item:LiveItem={id:event.toolCallId,role:"tool",toolName:event.toolName,text:"调用 "+event.toolName,toolInput:event.input,status:"running"};
                        liveTools.push(item);
                        if(progress){progress.items.push(item);progress.activity=({script_skill:"读取专业方法",script_source:"核对剧本原文",knowledge_catalog:"查询知识目录",knowledge_read:"读取专业资料",script_candidate_stage:"校验并暂存剧本分析",script_candidate_revise:"修订并提交剧本成果",knowledge_document_save:"保存专业文档",professional_work_save:"保存专业工作成果",candidate_apply:"应用创作决定",creative_decision_read:"读取创作决定",script_present:"呈现已保存成果"} as Record<string,string>)[event.toolName]??("正在调用 "+event.toolName);track(operationTargets(event.toolName,event.input));}
                    }else if(event.type==="tool-result"){
                        const item=liveTools.find(x=>x.id===event.toolCallId);
                        if(item){item.status=event.output&&typeof event.output==="object"&&"status" in event.output&&event.output.status==="invalid"?"failed":"done";const encoded=JSON.stringify(event.output);item.toolOutput=encoded&&encoded.length>16000?{truncated:true,preview:encoded.slice(0,16000)}:event.output;}
                        if(progress){progress.activity="正在分析工具返回";track(operationResultTargets(event.toolName,event.output),false);}
                        await persistDiagnostic();
                    }else if(event.type==="tool-error"){
                        const item=liveTools.find(x=>x.id===event.toolCallId);
                        if(item){item.status="failed";item.text="工具调用失败："+event.toolName;item.toolOutput={error:event.error instanceof z.ZodError?event.error.issues.map(i=>({path:i.path.join("."),message:i.message})):stageInput&&InvalidToolInputError.isInstance(event.error)?event.error.message.slice(0,1500):event.error instanceof Error?event.error.name:"TOOL_ERROR"};}
                        if(progress)progress.activity="工具调用失败，正在处理";
                        await persistDiagnostic();
                    }else if(route.providerId==="strata"&&event.type==="reasoning-delta"){
                        if(progress){
                            progress.activity="本地模型正在思考";
                            const id="strata-reasoning-"+event.id;
                            let item=progress.items.find(x=>x.id===id);
                            if(!item){item={id,role:"notice",text:"本地模型思考：\n",status:"running"};progress.items.push(item);}
                            if(item.text.length<16000)item.text=(item.text+event.text).slice(0,16000);
                        }
                    }else if(route.providerId==="strata"&&event.type==="reasoning-end"){
                        const item=progress?.items.find(x=>x.id==="strata-reasoning-"+event.id);
                        if(item)item.status="done";
                    }else if(event.type==="text-delta"){
                        if(progress)progress.activity="正在组织回复";
                        streamed+=event.text;
                        if(run.execution||stageInput)run.diagnostics={text:streamed,tools:liveTools};
                        if(run.interactive&&progress){
                            const previous=progress.items.find(x=>x.role==="assistant");
                            if(previous)previous.text=streamed;
                            else progress.items.push({id:run.runId,role:"assistant",text:streamed,status:"running"});
                        }
                    }
                }
                return result;
            };
            const result = await runModel(signal);
            const text = await result.text, response = await result.responseMessages;
            const usage = professionalUsage(await result.totalUsage, await result.steps);
            const finishReason=await result.finishReason;
            if(run.execution||stageInput){run.usage=usage;run.diagnostics={text:text||streamed,tools:structuredClone(liveTools),finishReason};await this.save(run);}
            if (finishReason !== "stop" || !text.trim()) reject("TEXT_INCOMPLETE");
            const available = [...(run.reusedInputs ?? []), ...calls];
            if (run.execution && !run.stagedScript) reject("SCRIPT_DELIVERY_MISSING");
            if(stageInput&&!run.stageResult)reject("STAGE_DELIVERY_MISSING");
            if (scriptSource && !run.interactive && !available.some(x => x.file === scriptSource.ref && x.sha256 === scriptSource.sha256)) reject("SCRIPT_SOURCE_NOT_LOADED");
            signal.throwIfAborted();
            const thread = archiveThreadSchema.parse({
                id: run.threadId, projectId: run.projectId, managedRole: run.role, title: source?.id === run.threadId ? source.title : run.title??config.title + (run.parentThreadId ? " · Side Talk" : " · 主会话"),
                updatedAt: nextRecordUpdatedAt(source?.updatedAt),
                activeBranch:source?.id===run.threadId?source.activeBranch:undefined,branches:source?.id===run.threadId?source.branches:undefined,
                items: [...recoveredSubscriptionItems(source?(stageInput?retainContextBoundaries(source):source.items):[]).items, ...(run.previousBaseConfigHash?[{id:randomUUID(),role:"notice" as const,text:"基础配置已更新 · "+run.previousBaseConfigHash.slice(0,8)+" → "+run.baseConfigHash!.slice(0,8)+"；历史保留。"}]:[]), ...(seed.length?[{id:randomUUID(),role:"notice",text:"已核对并补充当前作品／节点知识或会话模式。"}]:[]), {id:randomUUID(),role:"user",text:user.content,modelBoundary:{messages:messages.length-1,context:context.length-1,...(contextStart!==undefined?{contextStart}:{})}},
                    ...(liveTools.length?liveTools.map(t=>({...t,status:t.status==="running"?"done":t.status})):calls.map(c => ({id:randomUUID(),role:"tool",toolName:c.file==="S@1"?"script_source":config.skillTool,text:"读取 " + c.file + " · " + c.sha256.slice(0,8)}))), {id:randomUUID(),role:"assistant",text,managedRunId:run.runId,managedTaskId:run.taskId,usage:{inputTokens:usage.inputTokens,outputTokens:usage.outputTokens,cacheReadTokens:usage.cacheReadTokens,reasoningTokens:usage.reasoningTokens,contextTokens:usage.contextTokens,stepCount:usage.steps.length},usageSteps:usage.steps.map(({request,...step})=>step)}],
                messages: [...messages, ...response], contextMessages: [...context, ...response], contextTokens: usage.contextTokens,
            });
            if (!completeTextContext(thread.messages) || !completeTextContext(thread.contextMessages!)) reject("INCOMPLETE_TEXT_CONTEXT");
            if(progress)progress.commitInProgress=true;
            if (await this.storage.writeManagedChat(run.threadId, storedChatSyncRecord({key:run.threadId,value:thread}), baseline) === false) reject("CHAT_CHANGED");
            await this.save({ ...run, status: "completed", activity:"本轮已完成",finishedAt: Date.now(), toolCalls: calls,
                loadedSkillSha: skill.sha256, usage });
        } catch (error) {
            // Record only bounded diagnostic metadata, not provider bodies, headers or credentials.
            const e = error as {statusCode?:unknown;name?:unknown;data?:{error?:{code?:unknown;type?:unknown}}};
            const status = typeof e?.statusCode === "number" && Number.isInteger(e.statusCode) && e.statusCode >= 400 && e.statusCode <= 599 ? e.statusCode : undefined;
            const category = typeof e?.name === "string" && /^[A-Za-z_]{1,80}$/.test(e.name) ? e.name : undefined;
            console.warn("DIRECTOR_TEXT_FAILURE", JSON.stringify({runId:run.runId,status,category}));
            if(run.execution||stageInput)run.diagnostics={...(run.diagnostics??{text:"",tools:[]}),terminalError:{category,status}};
            const reason=signal.aborted ? (signal.reason==="USER_STOPPED"?"USER_STOPPED":"HOST_STOPPED") : error instanceof DirectorTextError ? error.message : stageInput&&category==="AI_ToolChoiceViolationError" ? "STAGE_DELIVERY_MISSING" : route.providerId==="strata" ? strataFailureCode(error,status,category) : category === "TimeoutError" ? "MODEL_TIMEOUT" : status === 401 ? "CHATGPT_SUBSCRIPTION_RELOGIN_REQUIRED" : status ? "MODEL_HTTP_" + status : "MODEL_FAILED";
            if(route.providerId==="strata"&&!modelGateHeld){
                const saved=(await this.storage.read<Run>("privateConfig",key(run.threadId)))?.value;
                if(saved?.runId===run.runId&&saved.status!=="running"){
                    // Cleanup failed after the inner execution durably settled.
                    // Preserve its archive, usage and tool receipts; never replay
                    // the old baseline or overwrite them with the outer snapshot.
                    await this.save({...saved,resourceCleanupPending:undefined,modelError:saved.error,status:"failed",error:error instanceof DirectorTextError?error.message:strataFailureCode(error,status,category),activity:"本地模型资源清理未确认",finishedAt:Date.now()});
                    return;
                }
                run.resourceCleanupPending=undefined;
            }
            if(run.interactive&&source){
                const thread=archiveThreadSchema.parse({...source,updatedAt:nextRecordUpdatedAt(source.updatedAt),items:[...source.items,{id:randomUUID(),role:"user",text:prompt,modelBoundary:{messages:source.messages.length,context:(source.contextMessages??source.messages).length,failed:true}},{id:randomUUID(),role:"error",text:"本轮未完成："+reason}]});
                await this.storage.writeManagedChat(run.threadId,storedChatSyncRecord({key:run.threadId,value:thread}),baseline).catch(()=>{});
            }
            Object.assign(run,{status:signal.aborted?"interrupted":"failed",activity:signal.aborted?(signal.reason==="USER_STOPPED"?"用户已停止本轮":"执行已中断"):"执行失败，请查看原因",finishedAt:Date.now(),toolCalls:calls,error:reason});
            await this.save(run);
        }
    }
    async close() {
        this.closing = true;
        await this.queue;
        for (const worker of this.workers.values()) worker.controller.abort();
        await Promise.allSettled([...this.workers.values()].map(w => w.done));
    }
}
