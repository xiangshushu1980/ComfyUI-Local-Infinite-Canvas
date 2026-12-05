import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";
import { ModelExecutionError, type LocalTaskProgress, type ModelAsset, type ModelTaskTarget } from "@infinite-canvas/shared/model-http";
import { localWorkflowRequestSchema, nativeWorkflowRequestSchema, type LocalWorkflowRequest } from "@infinite-canvas/shared/local-workflow";
import { createLocalWorkflowStatus } from "./local-workflow-status.js";
import { browserVideo } from "./video-delivery.js";
import type { FsStorage } from "../storage/fs-storage.js";
import { createExecutionJournal, createHiveExecutionGate, createComfyClient, createPreviewHub, estimateStepPlan, samplerNodeIds, lockStandaloneHiveJournal, type Graph, type Provider, type JournalRecord, type ComfyHistory, type ComfyFile } from "../../../../comfyui-gateway/src/local-workflow-runtime.js";

const identifier = z.string().min(1).max(200);
export const localWorkflowSubmissionSchema = z.object({
    taskId: identifier,
    request: localWorkflowRequestSchema.refine(request => request.entryPoint !== "native" || nativeWorkflowRequestSchema.safeParse(request).success),
    target: z.object({ page: z.literal("canvas"), projectId: identifier, nodeId: identifier, slotId: identifier.optional() }).strict(),
}).strict();
export class LocalWorkflowAdmissionError extends ModelExecutionError {
    readonly admitted = false;
    constructor(code: ConstructorParameters<typeof ModelExecutionError>[0], detail?: string) { super(code, detail); }
}
export type { LocalWorkflowRequest };

export function validLocalTarget(target: ModelTaskTarget | undefined, request: LocalWorkflowRequest, kind: "image" | "video") {
    if (target?.page !== "canvas" || !target.projectId || !target.nodeId) return false;
    if (request.entryPoint === "native" && kind === "video") return target.slotId === undefined;
    return !!target.slotId || kind === "video";
}
export type FrozenWorkflowInput = { source: LocalWorkflowRequest["inputs"][number]; filename: string; sha256: string; mime: string };
export type LocalWorkflowPlan = { uploads?: FrozenWorkflowInput[]; graph: Graph; output: { kind: "image" | "video"; nodeId: string; field: string } };
export type LocalWorkflowRun = { runId: string; baseUrl: string; request: LocalWorkflowRequest; plan: LocalWorkflowPlan; graphSha: string };
/** Process-owned configuration. Never populated from a request or a plugin script.
 * Real activation requires an explicit workspace and current receipt.
 */
export type LocalWorkflowConfig = {
    baseUrl: string; journalDirectory: string; provider: Provider;
    resolve(request: LocalWorkflowRequest, context: { runId: string; storage: FsStorage }): LocalWorkflowPlan | Promise<LocalWorkflowPlan>;
    catalog?: () => Promise<unknown>;
    management?: () => Promise<unknown>;
    manage?: (action: {op:"import";source:string}|{op:"sync";id:string}) => Promise<unknown>;
    pollMs?: number;
    verifyAdmission?: () => Promise<boolean>;
    activate?: () => Promise<void>;
};
const sha = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
const canonical = (value: unknown): unknown => Array.isArray(value) ? value.map(canonical) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).sort().map(([key, item]) => [key, canonical(item)])) : value;
const graphSha = (graph: Graph) => sha(JSON.stringify(canonical(graph)));
const paused = (message: string) => new ModelExecutionError("MODEL_TASK_PAUSED", message);
const invalid = (message: string) => new ModelExecutionError("MODEL_CONFIG_MISSING", message);
function terminal(history: ComfyHistory | null) {
    return history && (history.status?.status_str === "success" && history.status.completed === true || history.status?.status_str === "error" && history.status.completed === false);
}
function resultFile(history: ComfyHistory, plan: LocalWorkflowPlan): ComfyFile {
    if (history.status.status_str !== "success" || !history.status.completed) throw new ModelExecutionError("MODEL_TASK_FAILED", "ComfyUI 工作流执行失败");
    const files = history.outputs?.[plan.output.nodeId]?.[plan.output.field];
    if (!Array.isArray(files) || files.length !== 1) throw new ModelExecutionError("MODEL_RESULT_MISSING", "此阶段仅支持已登记的单个输出");
    const file = files[0];
    if (!file || typeof file.filename !== "string" || !file.filename || file.type !== "output") throw new ModelExecutionError("MODEL_RESULT_MISSING", "无有效成品输出");
    return file;
}

export class LocalWorkflowExecutor {
    private unlock?: () => void;
    private busy = false;
    private preparedRun?: string;
    private readonly journal;
    readonly status: ReturnType<typeof createLocalWorkflowStatus>;
    readonly disabledReason?: string;
    constructor(private storage: FsStorage, private config: LocalWorkflowConfig) {
        const endpoint = new URL(config.baseUrl);
        if (endpoint.protocol !== "http:" || endpoint.hostname !== "127.0.0.1" || endpoint.origin !== config.baseUrl || typeof config.provider.submissionContractFor !== "function") throw invalid("本地工作流必须使用明确的受控实例");
        this.status = createLocalWorkflowStatus(config.baseUrl);
        try { this.unlock = lockStandaloneHiveJournal(config.journalDirectory); }
        catch { this.disabledReason = "本地工作流执行权已被占用或不可用"; }
        try { this.journal = createExecutionJournal(config.journalDirectory); }
        catch (error) { this.close(); throw error; }
    }
    close() { this.unlock?.(); this.unlock = undefined; this.preparedRun = undefined; }
    get inUse() { return this.busy || !!this.preparedRun || this.journal.unresolved().length > 0; }
    async catalog() {
        if (!this.config.catalog) throw invalid("本地工作流目录未配置");
        return { executionAvailable: !!this.unlock && (!!this.config.activate || !this.config.verifyAdmission || await this.config.verifyAdmission()), catalog: await this.config.catalog(), ...(this.config.management ? {management:await this.config.management()}:{}) };
    }
    async manage(action: {op:"import";source:string}|{op:"sync";id:string}) {
        if(!this.unlock||!this.config.manage)throw invalid("自由工作流管理未启用");
        return this.config.manage(action);
    }
    recoveryPriority() {
        if (!this.unlock) return undefined;
        try { const records = this.journal.unresolved(); return records.length === 1 ? records[0].id : undefined; }
        catch { return undefined; }
    }
    releasePreparation(runId: string) { if (this.preparedRun === runId) this.preparedRun = undefined; }
    async prepare(request: LocalWorkflowRequest): Promise<LocalWorkflowRun> {
        if (!this.unlock) throw invalid(this.disabledReason ?? "本地工作流未启用");
        if (this.busy || this.preparedRun || this.journal.unresolved().length) throw new ModelExecutionError("MODEL_BUSY", "本地工作流正在执行或待对账");
        const runId = randomUUID();
        this.preparedRun = runId;
        try {
            await this.config.activate?.();
            if(this.config.verifyAdmission&&!await this.config.verifyAdmission())throw invalid("当前 ComfyUI 实例回执未验证");
            const plan = JSON.parse(JSON.stringify(await this.config.resolve(request, { runId, storage: this.storage }))) as LocalWorkflowPlan;
            if (!plan?.graph || !Object.keys(plan.graph).length || !["image", "video"].includes(plan.output?.kind) || !plan.graph[plan.output.nodeId] || !plan.output.field) throw invalid("无有效工作流执行计划");
            return { runId, baseUrl: this.config.baseUrl, request, plan, graphSha: graphSha(plan.graph) };
        } catch (error) { this.releasePreparation(runId); throw error; }
    }
    private readJournal(run: LocalWorkflowRun): JournalRecord | null {
        if (!/^[0-9a-f-]{36}$/.test(run.runId)) throw invalid("无效执行身份");
        try { return JSON.parse(readFileSync(path.join(this.config.journalDirectory, run.runId + ".json"), "utf8")) as JournalRecord; }
        catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") return null; throw error; }
    }
    private verifyBinding(record: JournalRecord, run: LocalWorkflowRun, taskId: string) {
        if (record.id !== run.runId || record.baseUrl !== run.baseUrl || record.attempts.length > 1 || record.attempts.some(a => a.requestId !== taskId || a.graphHashVersion !== 3 || a.workflowSha256 !== run.graphSha)) throw paused("原任务执行身份不匹配");
    }
    async execute(run: LocalWorkflowRun, taskId: string, target: ModelTaskTarget | undefined, signal: AbortSignal, recovering: boolean, progress: (value: LocalTaskProgress) => void): Promise<ModelAsset[] | ModelAsset> {
        if (!this.unlock || this.busy || this.preparedRun && this.preparedRun !== run.runId) throw paused(this.disabledReason ?? "本地执行权当前不可用");
        this.releasePreparation(run.runId);
        if (run.baseUrl !== this.config.baseUrl || run.graphSha !== graphSha(run.plan.graph) || !validLocalTarget(target, run.request, run.plan.output.kind)) throw paused("本地任务原始绑定不可验证");
        this.busy = true;
        let uploadInstance: string | undefined;
        const provider = { ...this.config.provider, instance: async () => {
            const current = await this.config.provider.instance();
            if (uploadInstance && current !== uploadInstance) throw paused("素材上传后执行实例已变化");
            return current;
        }};
        const gate = createHiveExecutionGate({ provider, journal: this.journal, baseUrl: run.baseUrl, uuid: () => run.runId });
        const native = run.request.entryPoint === "native";
        const preview = native ? createPreviewHub({ comfyUrl: run.baseUrl, strictProgress: true }) : undefined;
        const report = (value: LocalTaskProgress) => { if (native) progress(value); };
        const pollMs = this.config.pollMs ?? 1000;
        let timer: ReturnType<typeof setInterval> | undefined;
        function watch(identity: { promptId: string; clientId: string }, fallback: "queued" | "recovering") {
            if (!preview) return;
            if (timer) clearInterval(timer);
            const plan = { ...estimateStepPlan(run.plan.graph), samplers: samplerNodeIds(run.plan.graph) };
            let reconnecting = false;
            const tick = () => {
                if (signal.aborted) return;
                const { clientId, promptId } = identity;
                const event = preview.getByRequest(taskId);
                if (!preview.connected(clientId)) {
                    report({ phase: "recovering" });
                    if (!reconnecting) {
                        reconnecting = true;
                        void preview.ensure(clientId).then(ok => {
                            if (ok && !signal.aborted) preview.bindPrompt(clientId, promptId, { requestId: taskId, plan });
                        }).catch(() => {}).finally(() => { reconnecting = false; });
                    }
                } else if (event?.clientId === clientId && event.promptId === promptId && event.state === "running") {
                    report(event.sampling
                        ? { phase: "sampling", ...(event.measured && event.total > 0 ? { sampled: { step: event.step, total: event.total } } : {}) }
                        : { phase: "loading" });
                } else if (event?.clientId === clientId && event.promptId === promptId && event.state === "queued") {
                    report({ phase: fallback });
                } else report({ phase: "recovering" });
            };
            tick();
            timer = setInterval(tick, pollMs);
        }
        const downloading = () => {
            if (timer) clearInterval(timer);
            preview?.close();
            report({ phase: "downloading" });
        };
        const recoverProgress = async (record: JournalRecord) => {
            report({ phase: "recovering" });
            const attempt = record.attempts[0];
            if (preview && attempt?.clientId && attempt.expectedPromptId && record.instance &&
                (await this.config.provider.instance().catch(() => undefined)) === record.instance) {
                watch({ clientId: attempt.clientId, promptId: attempt.expectedPromptId }, "recovering");
            }
        };
        try {
            report({ phase: recovering ? "recovering" : "accepted" });
            const comfy = createComfyClient({ baseUrl: run.baseUrl, executionGate: gate, retryAttempts: 1, previewHub: preview });
            let captured: { file: ComfyFile; buffer: Buffer; contentType: string } | undefined;
            const original = this.readJournal(run);
            if (recovering || original) {
                if (!original) throw new ModelExecutionError("MODEL_TASK_INTERRUPTED", "没有已提交回执；不会自动重新生成");
                this.verifyBinding(original, run, taskId);
                if (original.state !== "released") {
                    const unresolved = this.journal.unresolved();
                    if (unresolved.length !== 1 || unresolved[0].id !== run.runId) throw paused("存在其他待对账任务");
                    await recoverProgress(original);
                    const settled = await gate.recoverInFlight({ signal, pollMs: this.config.pollMs });
                    if (settled.state !== "released" || settled.id !== run.runId) throw paused("远端执行尚未完成对账");
                }
            } else {
                if (this.journal.unresolved().length) throw paused("存在待对账任务");
                try {
                    if (run.plan.uploads?.length) {
                        uploadInstance = await provider.instance();
                        if (await provider.submissionContractFor(uploadInstance) !== "comfy-receipt-v1") throw invalid("执行实例回执契约未验证");
                        // Upload only uniquely named, frozen local assets. Never reuse
                        // a user-supplied ComfyUI input path or silently accept a rename.
                        for (const input of run.plan.uploads) {
                            signal.throwIfAborted();
                            const asset = await this.storage.openAsset(input.source.collection, input.source.key);
                            if (!asset) throw new ModelExecutionError("MODEL_REFERENCE_MISSING");
                            let bytes: Buffer;
                            try {
                                bytes = await asset.handle.readFile();
                                if (asset.mime !== input.mime || sha(bytes) !== input.sha256) throw invalid("参考素材在提交前已变化");
                            } finally { await asset.handle.close(); }
                            await provider.instance();
                            const uploaded = await comfy.uploadImage(bytes, input.filename, input.mime);
                            if (uploaded.name !== input.filename || uploaded.subfolder || uploaded.type !== "input") throw invalid("参考素材上传回执不一致");
                            await provider.instance();
                        }
                    }
                    await gate.run({ maxPrompts: 1 }, async () => {
                        const identity = await comfy.submit(run.plan.graph, { requestId: taskId, signal });
                        const { promptId } = identity;
                        watch(identity, "queued");
                        while (true) {
                            signal.throwIfAborted();
                            const history = await comfy.history(promptId, { signal });
                            if (terminal(history)) {
                                if (timer) clearInterval(timer);
                                if (history!.status.status_str === "success") {
                                    downloading();
                                    const file = resultFile(history!, run.plan);
                                    captured = { file, ...await comfy.view(file, { signal }) };
                                }
                                break;
                            }
                            await delay(pollMs, undefined, { signal });
                        }
                    });
                } catch (error) {
                    // Same worker transfers the original closed gate's heartbeat
                    // to recovery. Never acquire/submit again for this task.
                    const pending = this.readJournal(run);
                    if (!pending || pending.state === "released" && !pending.attempts.length) throw new ModelExecutionError("MODEL_TASK_INTERRUPTED", "执行前置校验未通过，未提交工作流");
                    if (signal.aborted || pending.state === "released") throw error;
                    this.verifyBinding(pending, run, taskId);
                    await gate.suspendClosedRun();
                    const unresolved = this.journal.unresolved();
                    if (unresolved.length !== 1 || unresolved[0].id !== run.runId) throw paused("存在其他待对账任务");
                    await recoverProgress(pending);
                    const settled = await gate.recoverInFlight({ signal, pollMs: this.config.pollMs });
                    if (settled.state !== "released" || settled.id !== run.runId) throw paused("远端执行尚未完成对账");
                }
            }
            // Resource custody and business delivery are separate. A released record
            // is still required to prove which output belongs to this task.
            const record = this.readJournal(run);
            if (!record || record.state !== "released") throw paused("远端执行终态尚未确认");
            this.verifyBinding(record, run, taskId);
            const attempt = record.attempts[0];
            if (!attempt) throw new ModelExecutionError("MODEL_TASK_INTERRUPTED", "执行前已中止；不会自动重新生成");
            if (attempt.state !== "terminal" || !attempt.promptId || attempt.promptId !== attempt.expectedPromptId || !attempt.historySha256 || !record.instance || await this.config.provider.instance() !== record.instance) throw paused("无法核实原执行实例和回执");
            const history = await comfy.history(attempt.promptId, { signal, observe: false });
            if (!history || sha(JSON.stringify(history)) !== attempt.historySha256) throw paused("原任务终态证据不可用");
            const file = resultFile(history, run.plan);
            if (captured && JSON.stringify(captured.file) !== JSON.stringify(file)) throw paused("原任务输出身份不一致");
            downloading();
            const { buffer, contentType } = captured ?? await comfy.view(file, { signal });
            const recordedOutput = attempt.outputs?.find(item => item.filename === file.filename && item.subfolder === (file.subfolder ?? ""));
            if (recordedOutput && (recordedOutput.sha256 !== sha(buffer) || recordedOutput.bytes !== buffer.length)) throw paused("原任务输出内容不一致");
            signal.throwIfAborted();
            if (await this.config.provider.instance() !== record.instance) throw paused("获取输出期间执行实例已改变");
            let mime = contentType.split(";")[0].trim();
            if (!buffer.length || !mime.startsWith(run.plan.output.kind + "/")) throw new ModelExecutionError("MODEL_RESULT_MISSING", "输出素材类型不匹配");
            let delivered=buffer;
            if(run.plan.output.kind==="video"&&(run.plan.output.field==="gifs"||run.plan.graph[run.plan.output.nodeId]?.class_type==="SaveVideo")){
                // Keep the original bytes under a separate deterministic key,
                // so delivery conversion never overwrites upstream evidence.
                const rawKey="comfy-raw-"+sha(JSON.stringify([taskId,target,run.runId,0])).slice(0,48);
                const raw=await this.storage.openAsset("media",rawKey);
                if(raw){try{if(raw.mime!==mime||sha(await raw.handle.readFile())!==sha(buffer))throw paused("原始视频证据冲突");}finally{await raw.handle.close();}}
                else await this.storage.saveAsset("media",rawKey,Readable.from(buffer),mime,"models");
                try{delivered=await browserVideo(buffer,signal);mime="video/mp4";}
                catch(error){if(signal.aborted)throw error;throw paused("视频兼容转码未完成，可恢复原任务；不会重新生成");}
            }
            const collection = run.plan.output.kind === "image" ? "images" : "media";
            const key = "comfy-" + sha(JSON.stringify([taskId, target, run.runId, 0])).slice(0, 48);
            const existing = await this.storage.openAsset(collection, key);
            if (existing) {
                try { if (existing.mime !== mime || sha(await existing.handle.readFile()) !== sha(delivered)) throw paused("原任务素材内容冲突"); }
                finally { await existing.handle.close(); }
            } else await this.storage.saveAsset(collection, key, Readable.from(delivered), mime, "models");
            const asset: ModelAsset = { collection, key, mimeType: mime };
            return collection === "images" ? [asset] : asset;
        } finally {
            if (timer) clearInterval(timer);
            preview?.close();
            try { await gate.suspendClosedRun(); } finally { this.busy = false; }
        }
    }
}
