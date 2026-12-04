// WAR-170 E0: bounded server-owned Director text adapter. Reuses native
// ToolLoopAgent, saved model channel and native chat archive. No domain writes.
import { createHash, randomUUID } from "node:crypto";
import { ToolLoopAgent, tool, stepCountIs, type ModelMessage } from "ai";
import type { CanvasDocument } from "@infinite-canvas/shared/canvas/schema/canvas";
import type { ModelChannel } from "@infinite-canvas/shared/channels";
import { compactCanvasState, readCanvasNodes } from "@infinite-canvas/shared/canvas/tools/tools";
import { toolInputSchemas, toolDescriptions } from "@infinite-canvas/shared/canvas/tools/schemas";
import type { CanvasSession } from "../canvas/session.js";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";
import { archiveThreadSchema, type ArchiveThread } from "@infinite-canvas/shared/chat";
import { chatSyncBaseline, nextRecordUpdatedAt, storedChatSyncRecord } from "@infinite-canvas/shared/storage-data";
import type { FsStorage } from "../storage/fs-storage.js";
import { findChannelGroup } from "./channels.js";

const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const key = (id: string) => "director-text-" + id;
const uuid = z.string().uuid();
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
    groupId: z.string().min(1), model: z.enum(["gpt-6-luna", "gpt-6.1-terra"]),
    prompt: z.string().trim().min(1).max(16000),
    expectedRunId: uuid.optional(), parentThreadId: uuid.optional(),
    scriptSource: z.object({ref:z.literal("S@1"),sha256:z.string().regex(/^[a-f0-9]{64}$/),text:z.string().min(1).max(100000)}).strict().optional(),
    interactive: z.boolean().optional(), allowCanvas: z.boolean().optional(),
    role: professionalRole.optional(), taskId: z.string().min(1).max(128).optional(),
}).strict();
type Input = z.infer<typeof directorTextRequest>;
export type DirectorTextSkill = { markdown: string; sha256: string; agentsMarkdown?: string };
export type ProfessionalTextSkills = Partial<Record<ProfessionalRole, DirectorTextSkill>>;
type Run = Omit<Input, "prompt" | "role" | "scriptSource"> & {
    role: ProfessionalRole; skillSha: string; fingerprint: string;
    status: "idle" | "running" | "completed" | "failed" | "interrupted";
    activity?: string; title?: string;
    forkRevision?: string; startedAt: number; finishedAt?: number;
    toolCalls?: { file: string; sha256: string }[];
    reusedInputs?: { file: string; sha256: string }[];
    usage?: { inputTokens?: number; outputTokens?: number; totalTokens?: number; cacheReadTokens?: number };
    error?: string;
};
export class DirectorTextError extends Error {}
function reject(code: string): never { throw new DirectorTextError(code); }

// Never inherit half a tool exchange or an unsupported media message.
export function completeTextContext(messages: ArchiveThread["messages"]): boolean {
    const pending = new Set<string>();
    for (const message of messages) {
        if (typeof message.content === "string") {
            if (pending.size || message.role === "tool") return false;
            continue;
        }
        if (pending.size && message.role !== "tool") return false;
        for (const part of message.content) {
            if (part.type === "file" || part.type === "image") return false;
            if (part.type === "tool-call") {
                if (message.role !== "assistant" || typeof part.toolCallId !== "string" || pending.has(part.toolCallId)) return false;
                pending.add(part.toolCallId);
            }
            if (part.type === "tool-result") {
                if (message.role !== "tool" || typeof part.toolCallId !== "string" || !pending.delete(part.toolCallId)) return false;
            }
        }
    }
    return pending.size === 0;
}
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
                v.ref === scriptSource.ref && v.sha256 === scriptSource.sha256 &&
                v.text === scriptSource.text) {
                // The original line-offset evidence must be present too.
                let start = 0;
                const lines = scriptSource.text.split("\n").map(quote => {
                    const line = {quote, start, end: start + quote.length};
                    start = line.end + 1; return line;
                });
                const schema = z.array(z.object({quote:z.string(),start:z.number(),end:z.number()}).strict());
                const parsed = schema.safeParse(v.lines);
                if (parsed.success && JSON.stringify(parsed.data) === JSON.stringify(lines))
                    add(scriptSource.ref, scriptSource.sha256);
            }
        }
    }
    return inputs;
}
type LiveItem = {id:string;role:"user"|"assistant"|"tool"|"notice"|"error";text:string;toolName?:string;toolInput?:unknown;toolOutput?:unknown;status?:"running"|"done"|"failed"};
const initPrefix="【Agent 工作初始化】";
export const spawnProfessionalAgentRequest=z.object({projectId:z.string().min(1).max(128),role:professionalRole,parentThreadId:uuid.optional(),groupId:z.string().optional(),model:z.enum(["gpt-6-luna","gpt-6.1-terra"]).optional()}).strict();
export const professionalChatRequest=z.object({projectId:z.string().min(1).max(128),threadId:uuid,prompt:z.string().trim().min(1).max(16000),allowCanvas:z.boolean().optional()}).strict();
type SpawnInput=z.infer<typeof spawnProfessionalAgentRequest>;
type ChatInput=z.infer<typeof professionalChatRequest>;
export type DirectorInteractiveOptions={session?:CanvasSession;directorEndpoint?:string};
export class DirectorTextRuns {
    private workers = new Map<string, { controller: AbortController; done: Promise<void> }>();
    private queue: Promise<unknown> = Promise.resolve();
    private closing = false;
    private live = new Map<string,{activity:string;items:LiveItem[]}>();
    readonly ready: Promise<void>;
    private readonly skills: ProfessionalTextSkills;
    constructor(private storage: FsStorage, skill: DirectorTextSkill | ProfessionalTextSkills, private interactiveOptions:DirectorInteractiveOptions={}) {
        this.skills = "markdown" in skill ? {director: skill} : skill;
        for (const [role, entry] of Object.entries(this.skills)) {
            if (hash(entry.markdown) !== entry.sha256) throw Error(role.toUpperCase() + "_SKILL_SHA_MISMATCH");
        }
        this.ready = this.restore();
    }
    private async restore() {
        for (const row of await this.storage.list("privateConfig")) {
            if (!row.key.startsWith("director-text-")) continue;
            const run = row.value as Run | null;
            if (run?.status === "running") await this.save({ ...run, status: "interrupted", finishedAt: Date.now(), error: "HOST_RESTARTED" });
        }
    }
    private save(run: Run) { return this.storage.save("privateConfig", key(run.threadId), run, "director-text"); }
    async read(projectId: string, threadId: string) {
        await this.ready;
        const run = (await this.storage.read<Run>("privateConfig", key(threadId)))?.value;
        if (!run || run.projectId !== projectId) reject("RUN_NOT_FOUND");
        const live=this.live.get(threadId);
        return {...run,...(live?{activity:live.activity,liveItems:live.items}:{})};
    }
    async listAgents(projectId:string){
        await this.ready;
        if (!(await this.storage.read("projects",projectId))?.value) reject("PROJECT_NOT_FOUND");
        const rows=await this.storage.list("privateConfig");
        return rows.flatMap(row=>{
            const r=row.value as Run|null;
            if(!r||row.key!==key(r.threadId)||r.projectId!==projectId||!r.role)return [];
            const live=this.live.get(r.threadId);
            return [{...r,activity:live?.activity??r.activity,liveItems:live?.items??[]}];
        }).sort((a,b)=>Number(!!a.parentThreadId)-Number(!!b.parentThreadId)||a.startedAt-b.startedAt);
    }
    private async directorRead(projectId:string,route:"status"|"script/latest"|"script/source"){
        const base=this.interactiveOptions.directorEndpoint;
        if(!base)return null;
        try{
            const response=await fetch(base+"/director/operator/"+route,{method:"POST",headers:{"content-type":"application/json","origin":"http://canvas.localhost"},body:JSON.stringify({canvasId:projectId}),signal:AbortSignal.timeout(3000)});
            if(!response.ok)return null;
            const body=await response.json() as {ok?:boolean;value?:{binding?:{canvasId?:string};result?:unknown}};
            return body.ok&&body.value?.binding?.canvasId===projectId?body.value.result:null;
        }catch{return null;}
    }
    private async canvasSnapshot(projectId:string){
        const p=(await this.storage.read<CanvasDocument>("projects",projectId))?.value;
        if(!p)reject("PROJECT_NOT_FOUND");
        return {projectId,title:p.title,nodes:p.nodes,connections:p.connections,selectedNodeIds:[],viewport:{x:0,y:0,k:1}};
    }
    private async contextSummary(projectId:string,role:ProfessionalRole){
        const [p,status,knowledge]=await Promise.all([this.canvasSnapshot(projectId),this.directorRead(projectId,"status"),this.directorRead(projectId,"script/latest")]);
        const domain=status as {tasks?:{shortId:string;role?:string;status:string;reason?:string}[]}|null;
        const n=knowledge as {ref?:string;sha256?:string;candidate?:{overall?:unknown;chapters?:unknown;approved?:boolean}}|null;
        return {role,projectId,title:p.title,canvas:{nodeCount:p.nodes.length,nodes:p.nodes.slice(0,80).map(x=>({id:x.id,title:x.title,type:x.type,ref:x.metadata?.war170Projection,source:x.metadata?.war170SourceRef,knowledge:x.metadata?.war170Knowledge})),truncated:p.nodes.length>80},
            directorBound:!!status,workProgress:(domain?.tasks??[]).slice(-20).map(t=>({task:t.shortId,role:t.role,status:t.status,reason:t.reason})),
            scriptKnowledge:n?{ref:n.ref,sha256:n.sha256,overall:n.candidate?.overall,chapters:n.candidate?.chapters,approved:n.candidate?.approved??false}:null,
            note:"画布为已保存快照；需要实时对象或正文时调用工具，专业知识以权威数据为准。"};
    }
    spawn(input:SpawnInput):Promise<Run>{
        const pending=this.queue.then(()=>this.spawnInternal(input));
        this.queue=pending.catch(()=>{});
        return pending;
    }
    private async spawnInternal(input:SpawnInput):Promise<Run>{
        await this.ready;
        if(this.closing)reject("HOST_CLOSING");
        const {projectId,role,parentThreadId}=input;
        const skill=this.skills[role];if(!skill)reject("ROLE_SKILL_UNAVAILABLE");
        await this.canvasSnapshot(projectId);
        const threadId=parentThreadId?randomUUID():professionalMainThreadId(projectId,role);
        const prior=(await this.storage.read<Run>("privateConfig",key(threadId)))?.value;
        if(prior){if(prior.projectId!==projectId||prior.role!==role)reject("PROJECT_MISMATCH");return prior;}
        const parent=parentThreadId?await this.read(projectId,parentThreadId):undefined;
        if(parent&&(parent.role!==role||parent.skillSha!==skill.sha256))reject("FORK_CONFIG_MISMATCH");
        const old=parentThreadId?(await this.storage.read<ArchiveThread>("chats",parentThreadId))?.value:undefined;
        if(old&&(!completeTextContext(old.messages)||!completeTextContext(old.contextMessages??old.messages)))reject("INCOMPLETE_TEXT_CONTEXT");
        const channels=(await this.storage.read<ModelChannel[]>("privateChannels","channels"))?.value??[];
        const choices=channels.flatMap(c=>c.groups.flatMap(g=>g.apiKey?g.models.filter(m=>m.capability==="text"&&m.scriptId==="canvas-lab-siwc-preview"&&["gpt-6-luna","gpt-6.1-terra"].includes(m.name)).map(m=>({groupId:g.id,model:m.name as Input["model"]})):[]));
        const choice=parent?{groupId:parent.groupId,model:parent.model}:choices.find(m=>m.groupId===input.groupId&&m.model===input.model)??choices.find(m=>m.model==="gpt-6-luna")??choices[0];
        if(!choice)reject("CHANNEL_UNSUPPORTED");
        const forkRevision=old?hash(chatSyncBaseline(storedChatSyncRecord({key:old.id,value:old}))):undefined;
        const title=professionalRoles[role].title+(parentThreadId?" · Side Talk":" · 主会话");
        const run:Run={...choice,projectId,threadId,runId:randomUUID(),role,skillSha:skill.sha256,fingerprint:hash(JSON.stringify(input)),status:"idle",startedAt:Date.now(),title,parentThreadId,taskId:parent?.taskId,forkRevision,activity:"已就绪，等待对话"};
        const seed=old?null:initPrefix+"\n"+JSON.stringify(await this.contextSummary(projectId,role));
        const items:ArchiveThread["items"]=old?[...old.items,{id:randomUUID(),role:"notice",text:"Side Talk · 从主会话最近一次完整归档分叉；后续独立。"}]:[{id:randomUUID(),role:"notice",text:parentThreadId?"主会话尚无完整归档；按当前角色初始化。":"已初始化角色、画布及工作上下文；等待你的消息。"}];
        const messages=old?old.messages:[{role:"user" as const,content:seed!}];
        const contextMessages=old?(old.contextMessages??old.messages):messages;
        const archive=archiveThreadSchema.parse({id:threadId,projectId,title,updatedAt:nextRecordUpdatedAt(old?.updatedAt),managedRole:role,items,messages,contextMessages});
        if(await this.storage.writeManagedChat(threadId,storedChatSyncRecord({key:threadId,value:archive}),null)===false)reject("CHAT_CHANGED");
        await this.save(run);
        return run;
    }
    async chat(input:ChatInput){
        const prior=await this.read(input.projectId,input.threadId);
        if(prior.status==="running")reject("THREAD_BUSY");
        if(input.allowCanvas&&!prior.parentThreadId)reject("SIDE_TALK_REQUIRED");
        const source=prior.role==="script"?await this.directorRead(input.projectId,"script/source"):null;
        const raw=source as {text?:string;sha256?:string;ref?:string}|null;
        const parsed=directorTextRequest.shape.scriptSource.safeParse(raw?{ref:"S@1",text:raw.text,sha256:raw.sha256}:undefined);
        return this.submit({projectId:prior.projectId,threadId:prior.threadId,runId:randomUUID(),groupId:prior.groupId,model:prior.model,role:prior.role,taskId:prior.taskId,expectedRunId:prior.runId,prompt:input.prompt,interactive:true,allowCanvas:!!input.allowCanvas,...(parsed.success&&parsed.data?{scriptSource:parsed.data}:{})});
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
        const skill = this.skills[role];
        if (!skill) reject("ROLE_SKILL_UNAVAILABLE");
        const taskId = input.taskId;
        if(input.scriptSource&&(role!=="script"||(!taskId&&!input.interactive)||input.scriptSource.sha256!==hash(input.scriptSource.text)))reject("SCRIPT_SOURCE_INVALID");
        if ((await this.storage.read("projects", projectId))?.value == null) reject("PROJECT_NOT_FOUND");
        const existing = (await this.storage.read<Run>("privateConfig", key(threadId)))?.value;
        if (existing && existing.projectId !== projectId) reject("PROJECT_MISMATCH");
        if (existing?.runId === runId) {
            if (existing.fingerprint !== fingerprint) reject("RUN_CONFLICT");
            return existing;
        }
        if (existing?.status === "running" || this.workers.has(threadId)) reject("THREAD_BUSY");
        if (this.workers.size >= 2) reject("TEXT_SLOTS_BUSY");
        const { channel, group } = await findChannelGroup(this.storage, groupId);
        const configured = group.models.find(m => m.name === model && m.capability === "text");
        if (!configured || configured.scriptId !== "canvas-lab-siwc-preview" || !group.apiKey) reject("CHANNEL_UNSUPPORTED");
        const address = new URL(channel.baseUrl);
        if (!["127.0.0.1", "localhost"].includes(address.hostname)) reject("CHANNEL_UNSUPPORTED");
        if (!/\/v1\/?$/.test(address.pathname)) address.pathname += (address.pathname.endsWith("/") ? "" : "/") + "v1";
        const current = await this.storage.read<ArchiveThread>("chats", threadId);
        if(current?.value&&current.value.projectId!==projectId)reject("PROJECT_MISMATCH");
        let source: ArchiveThread | undefined;
        let forkRevision: string | undefined;
        if (existing) {
            // Explicit new script task may recover a failed first run with no committed chat.
            // Do not replay interrupted or partially archived runs, or change role/model.
            const explicitInteractiveRecovery=existing.status==="failed"&&!!current?.value&&(!!input.interactive||(!!existing.interactive&&!existing.parentThreadId&&taskId!==existing.taskId));
            const idle=existing.status==="idle"&&!!current?.value;
            const emptyFailedScript = role === "script" && !!input.scriptSource && !!taskId &&
                existing.status === "failed" && !current?.value && !existing.parentThreadId &&
                existing.taskId !== taskId;
            if (expectedRunId !== existing.runId || parentThreadId ||
                existing.model !== model || existing.groupId !== groupId || existing.role !== role ||
                (existing.parentThreadId !== undefined && existing.taskId !== taskId) || existing.skillSha !== skill.sha256 ||
                (!emptyFailedScript && !idle && !explicitInteractiveRecovery && (existing.status !== "completed" || !current?.value || current.value.projectId !== projectId))) reject("STALE_OR_INCOMPATIBLE_THREAD");
            if (emptyFailedScript||explicitInteractiveRecovery) {
                await this.storage.save("privateConfig", "director-text-history-" + existing.runId, existing, "director-text");
            }
            source = current?.value ?? undefined;
            forkRevision = existing.forkRevision;
        } else {
            if (expectedRunId || current) reject("THREAD_CONFLICT");
            if (parentThreadId) {
                const parent = await this.read(projectId, parentThreadId);
                if (parent.groupId !== groupId || parent.model !== model || parent.role !== role ||
                    parent.taskId !== taskId || parent.skillSha !== skill.sha256) reject("FORK_CONFIG_MISMATCH");
                source = (await this.storage.read<ArchiveThread>("chats", parentThreadId))?.value ?? undefined;
                if (!source || source.projectId !== projectId) reject("FORK_NO_COMPLETE_CONTEXT");
                forkRevision = hash(chatSyncBaseline(storedChatSyncRecord({ key: source.id, value: source })));
            }
        }
        if(input.allowCanvas&&(!input.interactive||!(existing?.parentThreadId??parentThreadId)))reject("SIDE_TALK_REQUIRED");
        if (source && (!completeTextContext(source.messages) || !completeTextContext(source.contextMessages ?? source.messages))) reject("INCOMPLETE_TEXT_CONTEXT");
        const baseline = current && hash(chatSyncBaseline(storedChatSyncRecord(current)));
        const reusedInputs = inheritedProfessionalInputs(source?.contextMessages ?? source?.messages ?? [], role, skill, input.scriptSource);
        const run: Run = { projectId, threadId, runId, groupId, model, parentThreadId: parentThreadId ?? existing?.parentThreadId,
            expectedRunId, role, taskId, skillSha: skill.sha256, fingerprint, forkRevision, reusedInputs, interactive:input.interactive,allowCanvas:input.allowCanvas,title:existing?.title,status: "running", activity:input.interactive?"正在处理你的消息":"正在执行专业分析",startedAt: Date.now() };
        await this.save(run);
        this.live.set(threadId,{activity:run.activity!,items:input.interactive?[{id:randomUUID(),role:"user",text:prompt}]:[]});
        const controller = new AbortController();
        const done = this.execute(run, prompt, source && structuredClone(source), baseline ?? null, address.href, group.apiKey, controller.signal, input.scriptSource)
            .finally(() => {this.workers.delete(threadId);this.live.delete(threadId);});
        this.workers.set(threadId, { controller, done });
        // Handle unexpected storage failures without claiming completion.
        void done.catch(() => {});
        return run;
    }
    private async execute(run: Run, prompt: string, source: ArchiveThread | undefined, baseline: string | null, baseURL: string, apiKey: string, signal: AbortSignal, scriptSource?:Input["scriptSource"]) {
        const calls: NonNullable<Run["toolCalls"]> = [];
        const config = professionalRoles[run.role];
        const skill = this.skills[run.role]!;
        try {
            const user = { role: "user" as const, content: prompt };
            const inherited=source?.contextMessages??source?.messages??[];
            const initialized=inherited.some(m=>m.role==="user"&&typeof m.content==="string"&&m.content.startsWith(initPrefix));
            const seed=run.interactive&&!initialized?[{role:"user" as const,content:initPrefix+"\n"+JSON.stringify(await this.contextSummary(run.projectId,run.role))}]:[];
            const messages = [...(source?.messages ?? []), ...seed, user];
            const context = [...inherited, ...seed, user];
            const progress=this.live.get(run.threadId);
            const liveTools:LiveItem[]=[];
            const canvasTool=async(name:"canvas_get_state"|"canvas_get_nodes"|"canvas_create_text_nodes"|"canvas_apply_ops",input:unknown)=>{
                signal.throwIfAborted();
                const session=this.interactiveOptions.session;
                if(name==="canvas_apply_ops"){
                    const ops=toolInputSchemas.canvas_apply_ops.parse(input);
                    const allowed=new Set(["move_nodes","group_nodes","ungroup_nodes","set_group_members","set_viewport","select_nodes"]);
                    if(ops.ops.some(op=>!allowed.has(op.type)))throw Error("子任务仅允许普通布局操作；不修改权威内容或执行媒体生成");
                }
                if(session?.hasProject(run.projectId))return session.callProjectTool(run.projectId,name,input,signal);
                if(name==="canvas_create_text_nodes"||name==="canvas_apply_ops")throw Error("当前画布未连接，无法执行子任务写入");
                const snapshot=await this.canvasSnapshot(run.projectId);
                return name==="canvas_get_state"?compactCanvasState(snapshot,toolInputSchemas.canvas_get_state.parse(input)):readCanvasNodes(snapshot,toolInputSchemas.canvas_get_nodes.parse(input).ids);
            };
            const namespace={openai:{namespace:{name:"canvas_1",description:"Current canvas tools"}}};
            const interactiveTools=run.interactive?{
                agent_context:tool({description:"查询当前项目、角色、真实任务进度、作品摘要及知识引用。",inputSchema:z.object({}),providerOptions:namespace,execute:()=>this.contextSummary(run.projectId,run.role)}),
                script_knowledge:tool({description:"读取当前剧本专业知识候选 N，按场次或作品范围选择。不可写。",inputSchema:z.object({scene:z.string().optional()}),providerOptions:namespace,execute:async({scene})=>{
                    const data=await this.directorRead(run.projectId,"script/latest") as {ref:string;sha256:string;candidate:Record<string,unknown>}|null;
                    if(!data||!scene)return data;
                    const c=data.candidate,select=(x:unknown)=>Array.isArray(x)?x.filter(y=>y?.scene===scene||y?.ref===scene):[];
                    return {ref:data.ref,sha256:data.sha256,overall:c.overall,scenes:select(c.scenes),events:select(c.events),reveal:select(c.reveal),gaps:c.gaps};
                }}),
                canvas_get_state:tool({description:toolDescriptions.canvas_get_state,inputSchema:toolInputSchemas.canvas_get_state,providerOptions:namespace,execute:input=>canvasTool("canvas_get_state",input)}),
                canvas_get_nodes:tool({description:toolDescriptions.canvas_get_nodes,inputSchema:toolInputSchemas.canvas_get_nodes,providerOptions:namespace,execute:input=>canvasTool("canvas_get_nodes",input)}),
                ...(run.allowCanvas?{
                    canvas_create_text_nodes:tool({description:toolDescriptions.canvas_create_text_nodes+" 仅创建独立的子任务草稿，不修改既有专业成果。",inputSchema:toolInputSchemas.canvas_create_text_nodes,providerOptions:namespace,execute:input=>canvasTool("canvas_create_text_nodes",input)}),
                    canvas_apply_ops:tool({description:"执行明确授权的画布布局子任务，仅支持 move_nodes、group_nodes、ungroup_nodes、set_group_members、set_viewport、select_nodes。不可删除、修改内容或生成媒体。",inputSchema:toolInputSchemas.canvas_apply_ops,providerOptions:namespace,execute:input=>canvasTool("canvas_apply_ops",input)})
                }:{}),
            }:{};
            const agent = new ToolLoopAgent({
                model: createOpenAI({ baseURL: baseURL.replace(/\/$/, ""), apiKey }).responses(run.model),
                instructions: "你是当前作品的" + config.title + "（" + config.domain + "）。自动接续当前专业会话。上下文中已包含当前版本的 Skill 或原文工具结果时直接使用，不要重复调用；缺失或版本变化时才读取相应工具。不执行业务权威数据写入。当前项目：" + run.projectId + (skill.agentsMarkdown?"\n"+skill.agentsMarkdown:"") + (run.interactive?"\n自然地与用户聊天；初始化信息是快照，工作进度和知识按需查询。"+(run.allowCanvas?"用户允许本次 Side Talk 创建独立文本草稿和调整画布布局。":"本次只读，不修改画布。"):"仅完成本次正式专业任务，遵守输出契约。"),
                tools: { [config.skillTool]: tool({
                    description: "读取当前角色的专业 Skill；只读专业知识。",
                    inputSchema: z.object({ file: z.literal("SKILL.md") }),
                    providerOptions: { openai: { namespace: { name: "canvas_1", description: "Current canvas tools" } } },
                    execute: async ({file}) => { signal.throwIfAborted(); calls.push({file, sha256: skill.sha256}); return {file, ...skill}; },
                }), ...(scriptSource?{script_source:tool({
                    description:"读取当前任务冻结的 S@1 原文和精确行范围。只读，不改变业务数据。",
                    inputSchema:z.object({ref:z.literal("S@1")}),
                    providerOptions: { openai: { namespace: { name: "canvas_1", description: "Current canvas tools" } } },
                    execute:async()=>{signal.throwIfAborted();calls.push({file:"S@1",sha256:scriptSource.sha256});
                        let start=0;const lines=scriptSource.text.split("\n").map(quote=>{const line={quote,start,end:start+quote.length};start=line.end+1;return line;});
                        return {...scriptSource,lines};}
                })}:{}), ...interactiveTools },
                providerOptions: { openai: { store: false, forceReasoning: true, systemMessageMode: "developer", reasoningEffort: "medium", reasoningSummary: "detailed" } },
                stopWhen: stepCountIs(run.interactive?12:scriptSource?8:4), toolCallConcurrency: 1, maxRetries: 0, onError: () => {},
            });
            const result = await agent.stream({ messages: context as ModelMessage[], abortSignal: AbortSignal.any([signal, AbortSignal.timeout(scriptSource||run.interactive ? 300000 : 120000)]) });
            let streamed="";
            for await (const event of result.fullStream) {
                if(event.type==="error")throw event.error;
                if(event.type==="tool-call"){
                    const item:LiveItem={id:event.toolCallId,role:"tool",toolName:event.toolName,text:"调用 "+event.toolName,toolInput:event.input,status:"running"};
                    liveTools.push(item);
                    if(progress){progress.items.push(item);progress.activity="正在调用 "+event.toolName;}
                }else if(event.type==="tool-result"){
                    const item=liveTools.find(x=>x.id===event.toolCallId);
                    if(item){item.status="done";const encoded=JSON.stringify(event.output);item.toolOutput=encoded&&encoded.length>16000?{truncated:true,preview:encoded.slice(0,16000)}:event.output;}
                    if(progress)progress.activity="正在分析工具返回";
                }else if(event.type==="tool-error"){
                    const item=liveTools.find(x=>x.id===event.toolCallId);
                    if(item){item.status="failed";item.text="工具调用失败："+event.toolName;}
                    if(progress)progress.activity="工具调用失败，正在处理";
                }else if(event.type==="text-delta"){
                    if(progress)progress.activity="正在组织回复";
                    if(run.interactive&&progress){
                        streamed+=event.text;
                        const previous=progress.items.find(x=>x.role==="assistant");
                        if(previous)previous.text=streamed;
                        else progress.items.push({id:run.runId,role:"assistant",text:streamed,status:"running"});
                    }
                }
            }
            const text = await result.text, response = await result.responseMessages, usage = await result.totalUsage;
            if (await result.finishReason !== "stop" || !text.trim()) reject("TEXT_INCOMPLETE");
            const available = [...(run.reusedInputs ?? []), ...calls];
            if (!available.some(x => x.file === "SKILL.md" && x.sha256 === skill.sha256)) reject("SKILL_NOT_LOADED");
            if (scriptSource && !run.interactive && !available.some(x => x.file === scriptSource.ref && x.sha256 === scriptSource.sha256)) reject("SCRIPT_SOURCE_NOT_LOADED");
            signal.throwIfAborted();
            const thread = archiveThreadSchema.parse({
                id: run.threadId, projectId: run.projectId, managedRole: run.role, title: source?.id === run.threadId ? source.title : run.title??config.title + (run.parentThreadId ? " · Side Talk" : " · 主会话"),
                updatedAt: nextRecordUpdatedAt(source?.updatedAt),
                items: [...(source?.items ?? []), ...(seed.length?[{id:randomUUID(),role:"notice",text:"已加载当前角色、画布及工作进度初始化上下文。"}]:[]), {id:randomUUID(),role:"user",text:prompt},
                    ...(liveTools.length?liveTools.map(t=>({...t,status:t.status==="running"?"done":t.status})):calls.map(c => ({id:randomUUID(),role:"tool",toolName:c.file==="S@1"?"script_source":config.skillTool,text:"读取 " + c.file + " · " + c.sha256.slice(0,8)}))), {id:randomUUID(),role:"assistant",text,managedRunId:run.runId,managedTaskId:run.taskId,usage:{inputTokens:usage.inputTokens,outputTokens:usage.outputTokens,cacheReadTokens:usage.inputTokenDetails.cacheReadTokens}}],
                messages: [...messages, ...response], contextMessages: [...context, ...response], contextTokens: usage.inputTokens === undefined || usage.outputTokens === undefined ? undefined : usage.inputTokens + usage.outputTokens,
            });
            if (!completeTextContext(thread.messages) || !completeTextContext(thread.contextMessages!)) reject("INCOMPLETE_TEXT_CONTEXT");
            if (await this.storage.writeManagedChat(run.threadId, storedChatSyncRecord({key:run.threadId,value:thread}), baseline) === false) reject("CHAT_CHANGED");
            await this.save({ ...run, status: "completed", activity:"本轮已完成",finishedAt: Date.now(), toolCalls: calls,
                usage: { inputTokens: usage.inputTokens, outputTokens: usage.outputTokens, totalTokens: usage.totalTokens, cacheReadTokens: usage.inputTokenDetails.cacheReadTokens } });
        } catch (error) {
            // Record only bounded diagnostic metadata, not provider bodies, headers or credentials.
            const e = error as {statusCode?:unknown;name?:unknown;data?:{error?:{code?:unknown;type?:unknown}}};
            const status = typeof e?.statusCode === "number" && Number.isInteger(e.statusCode) && e.statusCode >= 400 && e.statusCode <= 599 ? e.statusCode : undefined;
            const category = typeof e?.name === "string" && /^[A-Za-z_]{1,80}$/.test(e.name) ? e.name : undefined;
            console.warn("DIRECTOR_TEXT_FAILURE", JSON.stringify({runId:run.runId,status,category}));
            const reason=error instanceof DirectorTextError ? error.message : signal.aborted ? "HOST_STOPPED" : category === "TimeoutError" ? "MODEL_TIMEOUT" : status ? "MODEL_HTTP_" + status : "MODEL_FAILED";
            if(run.interactive&&source){
                const thread=archiveThreadSchema.parse({...source,updatedAt:nextRecordUpdatedAt(source.updatedAt),items:[...source.items,{id:randomUUID(),role:"user",text:prompt},{id:randomUUID(),role:"error",text:"本轮未完成："+reason}]});
                await this.storage.writeManagedChat(run.threadId,storedChatSyncRecord({key:run.threadId,value:thread}),baseline).catch(()=>{});
            }
            await this.save({ ...run, status: signal.aborted ? "interrupted" : "failed", activity:signal.aborted?"执行已中断":"执行失败，请查看原因",finishedAt: Date.now(), toolCalls: calls,error:reason });
        }
    }
    async close() {
        this.closing = true;
        await this.queue;
        for (const worker of this.workers.values()) worker.controller.abort();
        await Promise.allSettled([...this.workers.values()].map(w => w.done));
    }
}
