import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { ModelExecutionError, type LocalTaskProgress } from "@infinite-canvas/shared/model-http";
import { FsStorage } from "../storage/fs-storage.js";
import type { LocalWorkflowExecutor } from "./local-workflows.js";
import { ModelTasks } from "./tasks.js";

test("native progress uses task changes without persistence, survives resume, and preserves idempotent submission", async t => {
    const dir = await mkdtemp(join(tmpdir(), "canvas-task-progress-"));
    const storage = await FsStorage.open(dir);
    const run = { runId: "frozen", plan: { output: { kind: "video" } } };
    const original = Promise.withResolvers<void>();
    const recovered = Promise.withResolvers<void>();
    const hooks: ((value: LocalTaskProgress) => void)[] = [];
    const executions: boolean[] = [];
    const executor = {
        recoveryPriority() {},
        prepare() { return run; },
        async execute(plan: unknown, taskId: string, target: unknown, signal: AbortSignal, recovering: boolean,
            update: (value: LocalTaskProgress) => void) {
            assert.deepEqual(plan, run);
            assert.equal(taskId, "task");
            assert.deepEqual(target, submission.target);
            executions.push(recovering);
            hooks.push(update);
            update({ phase: recovering ? "recovering" : "queued" });
            if (!recovering) {
                await original.promise;
                throw new ModelExecutionError("MODEL_TASK_PAUSED");
            }
            await recovered.promise;
            signal.throwIfAborted();
            return { key: "result", collection: "media", mimeType: "video/mp4" };
        },
    };
    const tasks = new ModelTasks(storage, executor as unknown as LocalWorkflowExecutor);
    t.after(async () => {
        original.resolve();
        recovered.resolve();
        await tasks.close();
        await storage.close();
        await rm(dir, { recursive: true, force: true });
    });
    const submission = {
        id: "task",
        request: { entryPoint: "native" as const, workflowId: "h3", revision: "r1", inputs: [], parameters: {} },
        target: { page: "canvas" as const, projectId: "project", nodeId: "video" },
    };
    const submit = () => tasks.submitLocal(submission.id, submission.request, submission.target);
    const read = (after?: string) => tasks.read(submission.id, after, AbortSignal.timeout(1000));
    const receipt = await submit();
    const queued = await read();
    assert.deepEqual(queued.localProgress, { phase: "queued" });
    assert.notEqual(queued.revision, receipt.revision);
    const next = read(queued.revision);
    hooks[0]({ phase: "sampling", sampled: { step: 3, total: 8 } });
    const sampling = await next;
    assert.deepEqual(sampling.localProgress, { phase: "sampling", sampled: { step: 3, total: 8 } });
    assert.deepEqual(await submit(), receipt);
    assert.equal(await tasks.cancel(submission.id), "waiting-only");
    assert(!JSON.stringify(await storage.read("task", submission.id)).includes("localProgress"));
    const terminal = read(sampling.revision);
    original.resolve();
    const paused = await terminal;
    assert.equal(paused.status, "paused");
    assert.equal(paused.localProgress, undefined);
    await tasks.resume(submission.id);
    const resumed = await read();
    assert.deepEqual(resumed.localProgress, { phase: "recovering" });
    assert.deepEqual(resumed.target, receipt.target);
    const complete = read(resumed.revision);
    recovered.resolve();
    const delivered = await complete;
    assert.equal(delivered.status, "completed");
    assert.deepEqual(delivered.result, { key: "result", collection: "media", mimeType: "video/mp4" });
    assert.equal(delivered.localProgress, undefined);
    assert.deepEqual(executions, [false, true]);
});
