// E0 bounded technical probe: same installed SDK, channel and native CallScript
// Responses settings. No browser globals, no channel mutation, no business writes.
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { ToolLoopAgent, tool, stepCountIs } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";
import type { ModelChannel } from "@infinite-canvas/shared/channels";

const workspace = process.argv[2];
const requestedModel = process.argv[3] ?? "gpt-6-luna";
if (!workspace || !["gpt-6-luna", "gpt-6.1-terra"].includes(requestedModel)) throw new Error("workspace and approved model required");
const t0 = Date.now();
try {
    const saved = JSON.parse(await readFile(workspace + "/private/channels/channels.json", "utf8")) as { value: ModelChannel[] };
    const channel = saved.value.find(c => c.groups.some(g => g.models.some(m => m.name === requestedModel && m.capability === "text")));
    const group = channel?.groups.find(g => g.models.some(m => m.name === requestedModel && m.capability === "text"));
    if (!channel || !group?.apiKey) throw new Error("CHANNEL_UNAVAILABLE");
    const model = group.models.find(m => m.name === requestedModel && m.capability === "text")!;
    if (model.scriptId !== "canvas-lab-siwc-preview") throw new Error("UNEXPECTED_CALL_SCRIPT");
    const address = new URL(channel.baseUrl);
    if (address.hostname !== "127.0.0.1" && address.hostname !== "localhost") throw new Error("UNEXPECTED_CHANNEL_HOST");
    if (!/\/v1\/?$/.test(address.pathname)) address.pathname += (address.pathname.endsWith("/") ? "" : "/") + "v1";
    const skills = JSON.parse(await readFile(new URL("../../../plugins/canvas-lab-director/src/skills.json", import.meta.url), "utf8"));
    const skill = skills["SKILL.md"] as { markdown: string; sha256: string };
    if (createHash("sha256").update(skill.markdown).digest("hex") !== skill.sha256) throw new Error("SKILL_SHA_MISMATCH");
    const calls: { file: string; sha256: string }[] = [];
    const agent = new ToolLoopAgent({
        model: createOpenAI({ apiKey: group.apiKey, baseURL: address.href.replace(/\/$/, "") }).responses(requestedModel),
        tools: {
            director_skill: tool({
                description: "读取已有 Director Skill；仅返回专业知识，不授予写入权限。",
                inputSchema: z.object({ file: z.literal("SKILL.md") }),
                providerOptions: { openai: { namespace: { name: "canvas_1", description: "Current canvas tools" } } },
                execute: async ({ file }) => { calls.push({ file, sha256: skill.sha256 }); return { file, markdown: skill.markdown, sha256: skill.sha256 }; },
            }),
        },
        providerOptions: { openai: { store: false, forceReasoning: true, systemMessageMode: "developer", reasoningEffort: "medium", reasoningSummary: "detailed" } },
        stopWhen: stepCountIs(3),
        toolCallConcurrency: 1,
        maxRetries: 0,
        onError: () => {},
        // Subscription bridge accepts the native CallScript fields only.
    });
    const result = await agent.stream({
        messages: [{ role: "user", content: "请调用 director_skill 读取 SKILL.md，随后仅用两句中文说明导演 Intent 与 Beat 的区别。不要执行任何写操作。" }],
        abortSignal: AbortSignal.timeout(120_000),
    });
    for await (const event of result.fullStream) {
        if (event.type === "error") throw event.error;
    }
    const text = await result.text;
    const usage = await result.totalUsage;
    const finishReason = await result.finishReason;
    const messages = await result.responseMessages;
    const ok = calls.length === 1 && Boolean(text.trim()) && finishReason === "stop";
    console.log(JSON.stringify({ ok, model: requestedModel, scriptId: model.scriptId, calls, text, usage, finishReason, messageRoles: messages.map(m => m.role), elapsedMs: Date.now() - t0 }, null, 2));
    if (!ok) process.exitCode = 1;
} catch (e) {
    // Never log provider error body, request headers, credentials or raw upstream diagnostics.
    const err = e as { name?: string; statusCode?: number; code?: string };
    console.log(JSON.stringify({ ok: false, model: requestedModel, errorName: err.name, statusCode: err.statusCode, elapsedMs: Date.now() - t0 }));
    process.exitCode = 1;
}
