// WAR-170 E0: bounded server-owned Director text adapter. Reuses native
// ToolLoopAgent, saved model channel and native chat archive. No domain writes.
import { createHash, randomUUID } from "node:crypto";
import { ToolLoopAgent, tool, stepCountIs, type ModelMessage } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";
import { archiveThreadSchema, type ArchiveThread } from "@infinite-canvas/shared/chat";
import { chatSyncBaseline, nextRecordUpdatedAt, storedChatSyncRecord } from "@infinite-canvas/shared/storage-data";
import type { FsStorage } from "../storage/fs-storage.js";
import { findChannelGroup } from "./channels.js";

const hash = (value: string) => createHash("sha256").update(value).digest("hex");
const key = (id: string) => "director-text-" + id;
const uuid = z.string().uuid();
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
    role: professionalRole.optional(), taskId: z.string().min(1).max(128).optional(),
}).strict();
type Input = z.infer<typeof directorTextRequest>;
export type DirectorTextSkill = { markdown: string; sha256: string };
export type ProfessionalTextSkills = Partial<Record<ProfessionalRole, DirectorTextSkill>>;
type Run = Omit<Input, "prompt" | "role" | "scriptSource"> & {
    role: ProfessionalRole; skillSha: string; fingerprint: string;
    status: "running" | "completed" | "failed" | "interrupted";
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
export class DirectorTextRuns {
    private workers = new Map<string, { controller: AbortController; done: Promise<void> }>();
    private queue: Promise<unknown> = Promise.resolve();
    private closing = false;
    readonly ready: Promise<void>;
    private readonly skills: ProfessionalTextSkills;
    constructor(private storage: FsStorage, skill: DirectorTextSkill | ProfessionalTextSkills) {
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
        return run;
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
        if(input.scriptSource&&(role!=="script"||!taskId||input.scriptSource.sha256!==hash(input.scriptSource.text)))reject("SCRIPT_SOURCE_INVALID");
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
        let source: ArchiveThread | undefined;
        let forkRevision: string | undefined;
        if (existing) {
            // Explicit new script task may recover a failed first run with no committed chat.
            // Do not replay interrupted or partially archived runs, or change role/model.
            const emptyFailedScript = role === "script" && !!input.scriptSource && !!taskId &&
                existing.status === "failed" && !current?.value && !existing.parentThreadId &&
                existing.taskId !== taskId;
            if (expectedRunId !== existing.runId || parentThreadId ||
                existing.model !== model || existing.groupId !== groupId || existing.role !== role ||
                (existing.parentThreadId !== undefined && existing.taskId !== taskId) || existing.skillSha !== skill.sha256 ||
                (!emptyFailedScript && (existing.status !== "completed" || !current?.value || current.value.projectId !== projectId))) reject("STALE_OR_INCOMPATIBLE_THREAD");
            if (emptyFailedScript) {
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
        if (source && (!completeTextContext(source.messages) || !completeTextContext(source.contextMessages ?? source.messages))) reject("INCOMPLETE_TEXT_CONTEXT");
        const baseline = current && hash(chatSyncBaseline(storedChatSyncRecord(current)));
        const reusedInputs = inheritedProfessionalInputs(source?.contextMessages ?? source?.messages ?? [], role, skill, input.scriptSource);
        const run: Run = { projectId, threadId, runId, groupId, model, parentThreadId: parentThreadId ?? existing?.parentThreadId,
            expectedRunId, role, taskId, skillSha: skill.sha256, fingerprint, forkRevision, reusedInputs, status: "running", startedAt: Date.now() };
        await this.save(run);
        const controller = new AbortController();
        const done = this.execute(run, prompt, source && structuredClone(source), baseline ?? null, address.href, group.apiKey, controller.signal, input.scriptSource)
            .finally(() => this.workers.delete(threadId));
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
            const messages = [...(source?.messages ?? []), user];
            const context = [...(source?.contextMessages ?? source?.messages ?? []), user];
            const agent = new ToolLoopAgent({
                model: createOpenAI({ baseURL: baseURL.replace(/\/$/, ""), apiKey }).responses(run.model),
                instructions: "你是当前作品的" + config.title + "（" + config.domain + "）。自动接续当前专业会话。上下文中已包含当前版本的 Skill 或原文工具结果时直接使用，不要重复调用；缺失或版本变化时才读取相应工具。仅使用提供的只读专业知识工具，不执行业务写入。当前项目：" + run.projectId,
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
                })}:{}) },
                providerOptions: { openai: { store: false, forceReasoning: true, systemMessageMode: "developer", reasoningEffort: "medium", reasoningSummary: "detailed" } },
                stopWhen: stepCountIs(scriptSource?8:4), toolCallConcurrency: 1, maxRetries: 0, onError: () => {},
            });
            const result = await agent.stream({ messages: context as ModelMessage[], abortSignal: AbortSignal.any([signal, AbortSignal.timeout(scriptSource ? 300000 : 120000)]) });
            for await (const event of result.fullStream) if (event.type === "error") throw event.error;
            const text = await result.text, response = await result.responseMessages, usage = await result.totalUsage;
            if (await result.finishReason !== "stop" || !text.trim()) reject("TEXT_INCOMPLETE");
            const available = [...(run.reusedInputs ?? []), ...calls];
            if (!available.some(x => x.file === "SKILL.md" && x.sha256 === skill.sha256)) reject("SKILL_NOT_LOADED");
            if (scriptSource && !available.some(x => x.file === scriptSource.ref && x.sha256 === scriptSource.sha256)) reject("SCRIPT_SOURCE_NOT_LOADED");
            signal.throwIfAborted();
            const thread = archiveThreadSchema.parse({
                id: run.threadId, projectId: run.projectId, managedRole: run.role, title: source?.id === run.threadId ? source.title : config.title + (run.parentThreadId ? " · Side Talk" : " · 主会话"),
                updatedAt: nextRecordUpdatedAt(source?.updatedAt),
                items: [...(source?.items ?? []), {id:randomUUID(),role:"user",text:prompt},
                    ...calls.map(c => ({id:randomUUID(),role:"tool",toolName:c.file==="S@1"?"script_source":config.skillTool,text:"读取 " + c.file + " · " + c.sha256.slice(0,8)})), {id:randomUUID(),role:"assistant",text,managedRunId:run.runId,managedTaskId:run.taskId}],
                messages: [...messages, ...response], contextMessages: [...context, ...response], contextTokens: usage.inputTokens === undefined || usage.outputTokens === undefined ? undefined : usage.inputTokens + usage.outputTokens,
            });
            if (!completeTextContext(thread.messages) || !completeTextContext(thread.contextMessages!)) reject("INCOMPLETE_TEXT_CONTEXT");
            if (await this.storage.writeManagedChat(run.threadId, storedChatSyncRecord({key:run.threadId,value:thread}), baseline) === false) reject("CHAT_CHANGED");
            await this.save({ ...run, status: "completed", finishedAt: Date.now(), toolCalls: calls,
                usage: { inputTokens: usage.inputTokens, outputTokens: usage.outputTokens, totalTokens: usage.totalTokens, cacheReadTokens: usage.inputTokenDetails.cacheReadTokens } });
        } catch (error) {
            // Record only bounded diagnostic metadata, not provider bodies, headers or credentials.
            const e = error as {statusCode?:unknown;name?:unknown;data?:{error?:{code?:unknown;type?:unknown}}};
            const status = typeof e?.statusCode === "number" && Number.isInteger(e.statusCode) && e.statusCode >= 400 && e.statusCode <= 599 ? e.statusCode : undefined;
            const category = typeof e?.name === "string" && /^[A-Za-z_]{1,80}$/.test(e.name) ? e.name : undefined;
            console.warn("DIRECTOR_TEXT_FAILURE", JSON.stringify({runId:run.runId,status,category}));
            await this.save({ ...run, status: signal.aborted ? "interrupted" : "failed", finishedAt: Date.now(), toolCalls: calls,
                error: error instanceof DirectorTextError ? error.message : signal.aborted ? "HOST_STOPPED" : category === "TimeoutError" ? "MODEL_TIMEOUT" : status ? "MODEL_HTTP_" + status : "MODEL_FAILED" });
        }
    }
    async close() {
        this.closing = true;
        await this.queue;
        for (const worker of this.workers.values()) worker.controller.abort();
        await Promise.allSettled([...this.workers.values()].map(w => w.done));
    }
}
