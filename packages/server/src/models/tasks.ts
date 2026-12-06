import { createHash, randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { ModelExecutionError, type LocalModelRequest, type ModelTaskTarget, type ModelTask, type LocalTaskProgress, type ModelErrorCode } from "@infinite-canvas/shared/model-http";
import type { ModelCallUpstream } from "@infinite-canvas/shared/model-calls";
import type { FsStorage } from "../storage/fs-storage.js";
import { logger } from "../utils/logger.js";
import { toModelError } from "@infinite-canvas/model-runtime/execute";
import { executeModel, type RemoteVideo } from "./execute.js";
import { LocalWorkflowAdmissionError, validLocalTarget, type LocalWorkflowExecutor, type LocalWorkflowRequest, type LocalWorkflowRun } from "./local-workflows.js";

import { disabledLocalWorkflowStatus } from "./local-workflow-status.js";

import { type TelaRun, type TelaTaskRequest, type TelaTaskExecutor, validTelaTarget } from "./tela-tasks.js";

import { readHiveGpuOccupancy, readTelaStatus } from "./tela-lifecycle.js";
import { telaSizeDefault, type TelaTimingSample } from "@infinite-canvas/shared/tela-performance";
import { telaCatalog, telaNativeRequest } from "./tela-catalog.js";
import { telaWorkflowId, type NativeWorkflowDescriptor } from "@infinite-canvas/shared/local-workflow";

type TaskRecord = { snapshot: ModelTask; fingerprint: string; remote?: RemoteVideo; local?: LocalWorkflowRun; tela?: TelaRun };
type Worker = { controller: AbortController; started: Promise<void>; done: Promise<void> };

/** 页面展示用的错误码与模型服务说明。 */
export function modelErrorInfo(error: unknown): { code: ModelErrorCode; message?: string } {
    const mapped = toModelError(error);
    const { code, detail } = mapped instanceof ModelExecutionError ? mapped : new ModelExecutionError("MODEL_FAILED");
    logger.warn("Model execution failed", { name: error instanceof Error ? error.name : "Error", code });
    return { code, message: detail };
}

export class ModelTasks {
    private workers = new Map<string, Worker>();
    private opening = new Map<string, Promise<ModelTask>>();
    private closing = false;
    private activeLocalTask?: { id:string; backend:"comfy"|"tela" };
    private claimLocal(id:string,backend:"comfy"|"tela"){
        if(this.activeLocalTask && this.activeLocalTask.id!==id)throw new LocalWorkflowAdmissionError("MODEL_BUSY","本地生成任务正在执行，不排队");
        this.activeLocalTask={id,backend};
    }
    private releaseLocal(id:string){if(this.activeLocalTask?.id===id)this.activeLocalTask=undefined;}
    private writeFailures = new Set<string>();
    private localProgress = new Map<string, { revision: string; value: LocalTaskProgress }>();
    private observers = new Map<string, Set<() => void>>();
    readonly ready: Promise<void>;

    constructor(private storage: FsStorage, private localWorkflows?: LocalWorkflowExecutor, private tela?: TelaTaskExecutor) {
        this.ready = this.restore();
    }

    private async restore() {
        const rows = await this.storage.list("task");
        const priority = this.localWorkflows?.recoveryPriority();
        // Recovery owns one machine-level execution slot; prefer the original
        // unresolved journal. Other incomplete jobs stay visible for explicit resume.
        if (priority) rows.sort((a, b) => Number((b.value as TaskRecord).local?.runId === priority) - Number((a.value as TaskRecord).local?.runId === priority));
        let recoveringLocal = false;
        for (const row of rows) {
            const record = row.value as TaskRecord;
            const { status, code } = record.snapshot;
            if (record.tela) {
                if (status === "running") {
                    await this.storage.save("task", row.key, { ...record, snapshot: { ...record.snapshot, status: "paused", code: "MODEL_TASK_PAUSED", message: "Tela 原任务待对账，不会自动重新生成", revision: randomUUID(), updatedAt: Date.now() } }, "models");
                }
                continue;
            }
            if (record.local) {
                if (status === "running" || status === "paused") {
                    if (this.localWorkflows && !recoveringLocal && (!priority || record.local.runId === priority)) {
                        recoveringLocal = true;
                        this.launch(record);
                    } else await this.storage.save("task", row.key, { ...record, snapshot: { ...record.snapshot, status: "paused", code: "MODEL_TASK_PAUSED", message: "本地工作流未启用或其他任务正在恢复，请稍后查询", revision: randomUUID(), updatedAt: Date.now() } }, "models");
                }
                continue;
            }
            if (record.remote && !record.remote.channelFingerprint && (status === "running" || status === "paused")) {
                if (status !== "paused" || code !== "MODEL_LOCAL_VIDEO_CONNECTION_UNVERIFIED") await this.storage.save("task", row.key, { ...record, snapshot: { ...record.snapshot, status: "paused", code: "MODEL_LOCAL_VIDEO_CONNECTION_UNVERIFIED", updatedAt: Date.now(), revision: randomUUID() } }, "models");
                continue;
            }
            if (record.snapshot.status !== "running") continue;
            if (record.remote) this.launch(record);
            else await this.storage.save("task", row.key, { ...record, snapshot: { ...record.snapshot, status: "interrupted", code: "MODEL_TASK_INTERRUPTED", updatedAt: Date.now(), revision: randomUUID() } }, "models");
        }
    }

    async submit(taskId: string, request: LocalModelRequest, target?: ModelTaskTarget): Promise<ModelTask> {
        await this.ready;
        if (this.closing) throw new ModelExecutionError("MODEL_UNAVAILABLE");
        if (request.action === "video-query") throw new ModelExecutionError("MODEL_CONFIG_MISSING");
        const fingerprint = createHash("sha256").update(JSON.stringify([request, target])).digest("hex");
        const opening = this.opening.get(taskId);
        if (opening) await opening;
        const action = request.action;
        const create = async () => {
            const existing = await this.storage.read<TaskRecord>("task", taskId);
            if (existing?.value) {
                if (existing.value.fingerprint !== fingerprint) throw new ModelExecutionError("MODEL_TASK_CONFLICT");
                return existing.value.snapshot;
            }
            const createdAt = Date.now();
            const snapshot: ModelTask = { taskId, action, status: "running", model: request.call.model, target, createdAt, updatedAt: createdAt, revision: randomUUID() };
            const record: TaskRecord = { snapshot, fingerprint };
            await this.storage.save("task", taskId, record, "models");
            this.launch(record, request);
            return snapshot;
        };
        const pending = create();
        this.opening.set(taskId, pending);
        try { return await pending; } finally { if (this.opening.get(taskId) === pending) this.opening.delete(taskId); }
    }

    async localStatus() {
        const active=this.activeLocalTask;
        if(this.tela){
            const [tela,comfy]=await Promise.all([readTelaStatus(active?.backend==="tela"),this.localWorkflows?.status()]);
            if(tela.service==="running")return tela;
            if(comfy?.comfy==="available")return {...comfy,backend:"comfy" as const,service:"running" as const,hive:tela.hive,gpu:tela.gpu,active:!!active};
            if(active?.backend==="comfy")return {...tela,backend:"comfy" as const,service:"starting" as const,active:true,comfy:"unavailable" as const};
            return tela;
        }
        if(!this.localWorkflows)return disabledLocalWorkflowStatus();
        const [status,hive]=await Promise.all([this.localWorkflows.status(),readHiveGpuOccupancy()]);
        return {...status,backend:"comfy" as const,hive,active:!!active};
    }

    async localCatalog() {
        const samples:TelaTimingSample[]=[];
        if(this.tela){
            const rows=(await this.storage.list("task")).map(row=>row.value as TaskRecord)
                .filter(r=>r.tela&&r.snapshot.status==="completed"&&r.snapshot.generationTiming?.elapsedMs)
                .sort((a,b)=>b.snapshot.updatedAt-a.snapshot.updatedAt).slice(0,100);
            for(const row of rows){
                const r=row.tela!.request, timing=row.snapshot.generationTiming!;
                if(r.video||r.audioRef||r.audio==="none")continue;
                samples.push({size:r.size??telaSizeDefault,frames:r.frames,mode:r.mode,text:r.text,refs:r.refs.length,elapsedMs:timing.elapsedMs!,renderMs:timing.renderMs,ditMs:timing.ditMs});
            }
        }
        const tela=this.tela?telaCatalog(samples):undefined;
        if(!this.localWorkflows){
            if(tela)return tela;
            throw new ModelExecutionError("MODEL_UNAVAILABLE");
        }
        const comfy=await this.localWorkflows.catalog();
        return {...comfy,telaSamples:tela?.telaSamples,executionAvailable:comfy.executionAvailable||!!tela?.executionAvailable,catalog:[...(comfy.catalog as NativeWorkflowDescriptor[]),...(tela?.catalog??[])]};
    }

    async manageLocal(action: {op:"import";source:string}|{op:"sync";id:string}) {
        await this.ready;
        if(this.closing||!this.localWorkflows)throw new ModelExecutionError("MODEL_UNAVAILABLE");
        return this.localWorkflows.manage(action);
    }
    async submitLocal(taskId: string, request: LocalWorkflowRequest, target: ModelTaskTarget): Promise<ModelTask> {
        await this.ready;
        if (request.workflowId === telaWorkflowId) {
            let input: TelaTaskRequest;
            try { input = telaNativeRequest(request); }
            catch (error) { if(error instanceof ModelExecutionError)throw new LocalWorkflowAdmissionError(error.code,error.detail);throw error; }
            return this.submitTela(taskId,input,target);
        }
        const fingerprint = createHash("sha256").update(JSON.stringify(["local-workflow", request, target])).digest("hex");
        const opening = this.opening.get(taskId);
        if (opening) await opening;
        const create = async () => {
            const existing = await this.storage.read<TaskRecord>("task", taskId);
            if (existing?.value) {
                if (!existing.value.local || existing.value.fingerprint !== fingerprint) throw new ModelExecutionError("MODEL_TASK_CONFLICT");
                return existing.value.snapshot;
            }
            if (this.closing || !this.localWorkflows) throw new LocalWorkflowAdmissionError("MODEL_UNAVAILABLE");
            if (target.page !== "canvas") throw new LocalWorkflowAdmissionError("MODEL_CONFIG_MISSING");
            this.claimLocal(taskId,"comfy");
            const createdAt = Date.now();
            try {
                let local: LocalWorkflowRun;
                try { local = await this.localWorkflows!.prepare(request); }
                catch (error) {
                    // No task record or remote request exists at this point.
                    if (error instanceof ModelExecutionError) throw new LocalWorkflowAdmissionError(error.code, error.detail);
                    throw new LocalWorkflowAdmissionError("MODEL_CONFIG_MISSING", "工作流配置无法解析，请刷新");
                }
                if (!validLocalTarget(target, request, local.plan.output.kind)) {
                    this.localWorkflows.releasePreparation(local.runId);
                    throw new LocalWorkflowAdmissionError("MODEL_CONFIG_MISSING", "工作流输出与画布目标不匹配");
                }
                const snapshot: ModelTask = { taskId, action: local.plan.output.kind, status: "running", model: request.workflowId, target, createdAt, updatedAt: createdAt, revision: randomUUID() };
                const record: TaskRecord = { snapshot, fingerprint, local };
                try {
                    await this.storage.save("task", taskId, record, "models");
                    this.launch(record, undefined, true);
                    return snapshot;
                } catch (error) {
                    this.localWorkflows!.releasePreparation(local.runId);
                    throw error;
                }
            } catch(error) { this.releaseLocal(taskId);throw error; }
        };
        const pending = create();
        this.opening.set(taskId, pending);
        try { return await pending; } finally { if (this.opening.get(taskId) === pending) this.opening.delete(taskId); }
    }

    async submitTela(taskId: string, request: TelaTaskRequest, target: ModelTaskTarget): Promise<ModelTask> {
        await this.ready;
        const fingerprint = createHash("sha256").update(JSON.stringify(["tela", request, target])).digest("hex");
        const opening = this.opening.get(taskId);
        if (opening) await opening;
        const create = async () => {
            const existing = await this.storage.read<TaskRecord>("task", taskId);
            if (existing?.value) {
                if (!existing.value.tela || existing.value.fingerprint !== fingerprint) throw new ModelExecutionError("MODEL_TASK_CONFLICT");
                return existing.value.snapshot;
            }
            if (this.closing || !this.tela) throw new LocalWorkflowAdmissionError("MODEL_UNAVAILABLE");
            if (!validTelaTarget(target)) throw new LocalWorkflowAdmissionError("MODEL_CONFIG_MISSING");
            if(this.localWorkflows?.inUse)throw new LocalWorkflowAdmissionError("MODEL_BUSY","ComfyUI 正在执行或有待对账任务");
            this.claimLocal(taskId,"tela");
            try {
                let tela: TelaRun;
                try { await this.tela.admit?.(); tela = await this.tela.prepare(request); }
                catch(error) { if(error instanceof ModelExecutionError)throw new LocalWorkflowAdmissionError(error.code,error.detail);throw error; }
                const createdAt = Date.now();
                const snapshot: ModelTask = { taskId, action: "video", status: "running", model: telaWorkflowId, target, createdAt, updatedAt: createdAt, revision: randomUUID() };
                const record: TaskRecord = { snapshot, fingerprint, tela };
                await this.storage.save("task", taskId, record, "models");
                this.launch(record, undefined, true);
                return snapshot;
            } catch(error) { this.releaseLocal(taskId);throw error; }
        };
        const pending = create();
        this.opening.set(taskId, pending);
        try { return await pending; } finally { if (this.opening.get(taskId) === pending) this.opening.delete(taskId); }
    }

    private launch(record: TaskRecord, request?: LocalModelRequest, newLocal = false) {
        const { taskId } = record.snapshot;
        const active = this.workers.get(taskId);
        if (active || this.closing) return active?.started;
        if(record.local||record.tela)this.claimLocal(taskId,record.tela?"tela":"comfy");
        const controller = new AbortController();
        const { signal } = controller;
        const save = async (patch: Partial<ModelTask>) => {
            const snapshot = { ...record.snapshot, ...patch, updatedAt: Date.now(), revision: randomUUID() };
            await this.storage.save("task", taskId, { ...record, snapshot }, "models");
            record.snapshot = snapshot;
            for (const wake of this.observers.get(taskId) ?? []) wake();
        };
        const started = request || newLocal ? Promise.resolve() : save({ status: "running", code: undefined, message: undefined });
        const run = async () => {
            let pendingWrite = Promise.resolve();
            let latestText = record.snapshot.text;
            // 只保存提交阶段的请求；后续查询按固定间隔重复，不写入任务记录。
            const upstream: ModelCallUpstream[] = [];
            const onText = (text: string) => {
                latestText = text;
                pendingWrite = pendingWrite.then(async () => {
                    if (latestText !== record.snapshot.text) await save({ text: latestText });
                });
                void pendingWrite.catch(() => {});
            };
            try {
                await started;
                if (record.tela) {
                    if (!this.tela) throw new ModelExecutionError("MODEL_UNAVAILABLE");
                    let timing:ModelTask["generationTiming"];
                    const result = await this.tela.execute(record.tela, taskId, record.snapshot.target, signal, !newLocal, value => {
                        this.localProgress.set(taskId, { revision: randomUUID(), value });
                        for (const wake of this.observers.get(taskId) ?? []) wake();
                    },value=>{timing=value;});
                    const generationTiming={...record.snapshot.generationTiming,...timing,...(newLocal?{elapsedMs:Date.now()-record.snapshot.createdAt}:{})};
                    await save({ status: "completed", result, code: undefined, message: undefined, generationTiming });
                    return;
                }
                if (record.local) {
                    if (!this.localWorkflows) throw new ModelExecutionError("MODEL_UNAVAILABLE");
                    const result = await this.localWorkflows.execute(record.local, taskId, record.snapshot.target, signal, !newLocal, value => {
                        const previous = this.localProgress.get(taskId)?.value;
                        if (previous?.phase === value.phase && previous.sampled?.step === value.sampled?.step &&
                            previous.sampled?.total === value.sampled?.total) return;
                        this.localProgress.set(taskId, { revision: randomUUID(), value });
                        for (const wake of this.observers.get(taskId) ?? []) wake();
                    });
                    await save({ status: "completed", result, code: undefined, message: undefined, ...(newLocal?{generationTiming:{elapsedMs:Date.now()-record.snapshot.createdAt}}:{}) });
                    return;
                }
                if (request) {
                    const result = await executeModel(this.storage, request, signal, onText, { taskId, onUpstream: (entry) => upstream.push(entry) });
                    await pendingWrite;
                    if (typeof result === "object" && "upstreamId" in result) {
                        record.remote = result;
                        await save({ upstream });
                    } else {
                        if (typeof result === "object" && "pending" in result) throw new ModelExecutionError("MODEL_RESULT_MISSING");
                        await save({ status: "completed", result, upstream });
                        return;
                    }
                }
                const remote = record.remote!;
                for (let attempt = 0; attempt < 120; attempt++) {
                    signal.throwIfAborted();
                    const result = await executeModel(this.storage, { action: "video-query", call: remote.call }, signal, onText, { taskId, remote });
                    if (typeof result === "object" && "collection" in result) {
                        await save({ status: "completed", result });
                        return;
                    }
                    if (attempt < 119) await delay(2500, undefined, { signal });
                }
                await save({ status: "paused", code: "MODEL_TASK_PAUSED" });
            } catch (error) {
                await pendingWrite.catch(() => {});
                if (record.tela) {
                    const info = modelErrorInfo(error);
                    await save(info.code === "MODEL_TASK_CANCELLED" && !this.closing ? { status: "cancelled", code: info.code, message: info.message } : { status: "paused", code: "MODEL_TASK_PAUSED", message: info.message ?? "Tela 原任务待对账，不会自动重新生成" });
                    return;
                }
                if (record.local) {
                    const info = modelErrorInfo(error);
                    const final = info.code === "MODEL_TASK_FAILED" || info.code === "MODEL_TASK_INTERRUPTED";
                    await save({ status: final ? "failed" : "paused", code: final ? info.code : "MODEL_TASK_PAUSED", message: info.message ?? "本地工作流结果待对账，不会自动重新提交" });
                    return;
                }
                if (signal.aborted) {
                    if (this.closing && record.remote) return;
                    await save(this.closing ? { status: "interrupted", code: "MODEL_TASK_INTERRUPTED" } : { status: "cancelled", code: "MODEL_TASK_CANCELLED" });
                } else {
                    const { code, message } = modelErrorInfo(error);
                    const pauseCode = code === "MODEL_VIDEO_CONNECTION_CHANGED" || code === "MODEL_LOCAL_VIDEO_CONNECTION_UNVERIFIED" ? code : "MODEL_TASK_PAUSED";
                    await save(record.remote && code !== "MODEL_TASK_FAILED" ? { status: "paused", code: pauseCode, message: undefined } : { status: "failed", code, message, ...(request && { upstream }) });
                }
            }
        };
        const done = run().catch((error) => {
            this.writeFailures.add(taskId);
            for (const wake of this.observers.get(taskId) ?? []) wake();
            logger.error("Task could not be saved", { taskId, error });
        }).finally(() => {
            this.localProgress.delete(taskId);
            this.workers.delete(taskId);
            if(record.local||record.tela)this.releaseLocal(taskId);
        });
        this.workers.set(taskId, { controller, started, done });
        return started;
    }

    async read(taskId: string, after: string | undefined, signal: AbortSignal): Promise<ModelTask> {
        await this.ready;
        // 先订阅再读，终态即使恰好写在两者之间也不会漏掉。
        let wake!: () => void;
        const changed = new Promise<void>((resolve) => { wake = resolve; });
        const observers = this.observers.get(taskId) ?? new Set();
        this.observers.set(taskId, observers);
        observers.add(wake);
        signal.addEventListener("abort", wake, { once: true });
        try {
            signal.throwIfAborted();
            const row = await this.storage.read<TaskRecord>("task", taskId);
            if (!row?.value) throw new ModelExecutionError("MODEL_TASK_MISSING");
            if (this.writeFailures.has(taskId)) throw new ModelExecutionError("MODEL_UNAVAILABLE");
            const task = this.withProgress(row.value.snapshot);
            if (task.status !== "running" || task.revision !== after) return task;
            await changed;
            signal.throwIfAborted();
            if (this.writeFailures.has(taskId)) throw new ModelExecutionError("MODEL_UNAVAILABLE");
            return this.withProgress((await this.storage.read<TaskRecord>("task", taskId))!.value!.snapshot);
        } finally {
            observers.delete(wake);
            if (!observers.size) this.observers.delete(taskId);
            signal.removeEventListener("abort", wake);
        }
    }

    private withProgress(task: ModelTask): ModelTask {
        const progress = task.status === "running" ? this.localProgress.get(task.taskId) : undefined;
        return progress ? { ...task, localProgress: progress.value, revision: `${task.revision}.${progress.revision}` } : task;
    }

    async resume(taskId: string) {
        await this.ready;
        const row = await this.storage.read<TaskRecord>("task", taskId);
        if (!row?.value) throw new ModelExecutionError("MODEL_TASK_MISSING");
        if (row.value.snapshot.status === "paused" && (row.value.remote?.channelFingerprint || row.value.local && this.localWorkflows || row.value.tela && this.tela)) {
            await this.workers.get(taskId)?.done;
            const latest = await this.storage.read<TaskRecord>("task", taskId);
            if (latest?.value?.snapshot.status === "paused") await this.launch(latest.value);
        }
    }

    async cancel(taskId: string) {
        await this.ready;
        await this.opening.get(taskId);
        const row = await this.storage.read<TaskRecord>("task", taskId);
        // Local waiting can stop without cancelling the remote job or its custody.
        if (row?.value?.local) return "waiting-only" as const;
        if (row?.value?.tela) {
            if (!this.tela?.canCancel) return "waiting-only" as const;
            const worker = this.workers.get(taskId);
            worker?.controller.abort();
            await worker?.done;
            const latest = await this.storage.read<TaskRecord>("task", taskId);
            return latest?.value?.snapshot.status === "cancelled" ? "cancelled" as const : "waiting-only" as const;
        }
        const worker = this.workers.get(taskId);
        worker?.controller.abort();
        await worker?.done;
        return "cancelled" as const;
    }

    async close() {
        this.closing = true;
        await this.ready;
        await Promise.allSettled(this.opening.values());
        for (const worker of this.workers.values()) worker.controller.abort();
        await Promise.allSettled([...this.workers.values()].map((worker) => worker.done));
    }
}
