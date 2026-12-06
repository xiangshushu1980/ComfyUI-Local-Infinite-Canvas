import { createHash } from "node:crypto";
import type { LanguageModelUsage } from "ai";

const digest = (v: unknown) => createHash("sha256").update(JSON.stringify(v ?? null)).digest("hex");
export function professionalStepUsage(step: { usage: LanguageModelUsage; request: { body?: unknown }; toolCalls?: readonly { toolName: string }[] }) {
    const u = step.usage;
    // OpenAI SDK normalizes a missing cached_tokens to zero. Preserve the
    // distinction between an explicitly reported zero and an unknown value.
    const details = u.raw?.input_tokens_details;
    const reported = details && typeof details === "object" && !Array.isArray(details) ? details.cached_tokens : undefined;
    const cacheReadTokens = typeof reported === "number" && Number.isFinite(reported) && reported >= 0 ? reported : undefined;
    let raw = step.request.body;
    if (typeof raw === "string") {
        try { raw = JSON.parse(raw); } catch { raw = undefined; }
    }
    const body = raw && typeof raw === "object" && !Array.isArray(raw) ? raw as Record<string, unknown> : undefined;
    return {
        inputTokens: u.inputTokens, outputTokens: u.outputTokens, totalTokens: u.totalTokens,
        cacheReadTokens, cacheReported: cacheReadTokens !== undefined,
        reasoningTokens: u.outputTokenDetails.reasoningTokens,
        toolsCalled: step.toolCalls?.map(t => t.toolName) ?? [],
        // Diagnostics only: hashes, never provider request contents, headers or credentials.
        ...(body ? { request: {
            toolsSha: digest(body.tools), instructionsSha: digest(body.instructions),
            settingsSha: digest({model:body.model,reasoning:body.reasoning,store:body.store,tool_choice:body.tool_choice,prompt_cache_key:body.prompt_cache_key}),
            inputShas: Array.isArray(body.input) ? body.input.map(digest) : undefined,
        }} : {}),
    };
}
export type ProfessionalStepUsage = ReturnType<typeof professionalStepUsage>;
export function professionalUsage(total: LanguageModelUsage, steps: readonly Parameters<typeof professionalStepUsage>[0][]) {
    const last = steps.at(-1)?.usage;
    const measured = steps.map(professionalStepUsage);
    return {
        inputTokens: total.inputTokens, outputTokens: total.outputTokens, totalTokens: total.totalTokens,
        cacheReadTokens: measured.length && measured.every(s=>s.cacheReadTokens!==undefined)
            ? measured.reduce((sum,s)=>sum+s.cacheReadTokens!,0) : undefined,
        reasoningTokens: total.outputTokenDetails.reasoningTokens,
        // Last completed request's actual input+output, not the sum of repeated inputs.
        contextTokens: last?.inputTokens !== undefined && last.outputTokens !== undefined
            ? last.inputTokens + last.outputTokens : undefined,
        steps: measured,
    };
}
