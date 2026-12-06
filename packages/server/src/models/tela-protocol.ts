import { z } from "zod";
import { ModelExecutionError, type LocalTaskProgress } from "@infinite-canvas/shared/model-http";

export const telaRoot = "/home/sean/projects/tela";
export type TelaProfile = {
    text: "int8" | "int4";
    mode: "direct" | "window";
    budget: string;
    windowFrames?: number;
    loras: readonly { name: string; strength: number }[];
};
export const telaDefaultProfile: TelaProfile = {
    text: "int8", mode: "direct", budget: "auto", loras: [],
};
const lightX = "minimax_h3_ref2v_turbo_8step_v1.0_768p_comfyui_bf16.safetensors";
const knots = "1.000000000,0.988235294,0.972972973,0.952380952,0.923076923,0.878048780,0.800000000,0.631578947,0.000000000";

/** Only server-resolved profiles; never accept arbitrary executable flags. */
export function telaServeArgs(profile: TelaProfile, root = telaRoot) {
    const args = [
        "serve", "--models", root + "/models",
        "--checkpoint", "minimax_h3_ref2va_pruned_int8_convrot.safetensors",
        "--quant", "dit=int8", "--quant", "text=" + profile.text,
        "--quant", "attn-dense=fp8", "--quant", "vae-video-enc=int8",
        "--quant", "vae-video-dec=int8", "--shift", "12/3", "--cfg", "1",
        "--lora", "none", "--step-cache", "off", "--cuda-graph", "off",
        "--preview", "off", "--sampler", "euler", "--knots", knots,
        "--lora", lightX + ":1.0", "--spark", "off",
        "--vram-budget", profile.budget, "--window-frames",
        profile.mode === "window" ? String(profile.windowFrames??243) : "0",
        "--listen", "127.0.0.1:18765",
    ];
    for (const lora of profile.loras) args.push("--lora", lora.name + ":" + lora.strength);
    if (profile.mode === "window") args.push("--window-overlap", "39", "--window-blend", profile.windowFrames===141?"pin":"auto", "--window-rope", "local");
    return args;
}

export type TelaRender = {
    refs: readonly string[];
    prompt: string;
    size: string;
    frames: number;
    seed: number;
    audio: string; // resolved mode or server-staged external audio path
    out: string;
};
const healthSchema = z.object({
    ok: z.literal(true), ready: z.boolean(), abi_version: z.literal(2),
    gpu: z.string(), renders: z.number().int().nonnegative(),
    vram_free_mb: z.number().nonnegative(), vram_total_mb: z.number().positive(),
}).passthrough();
const resultSchema = z.object({
    ok: z.literal(true), out: z.string(), frames: z.number().int().positive(),
    width: z.number().int().positive(), height: z.number().int().positive(),
    audio_samples: z.number().nonnegative().optional(), audio_rate: z.number().nonnegative().optional(),
    wall_ms: z.number().nonnegative(), dit_ms: z.number().nonnegative(),
}).passthrough();

/** A synchronous HTTP call, not a task queue. A transport failure or abort
 * after dispatch is not proof that the GPU job stopped. No automatic retry. */
export class TelaProtocol {
    private readonly base: string;
    constructor(base = "http://127.0.0.1:18765", private readonly request = fetch) {
        const url = new URL(base);
        if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || url.origin !== base) throw Error("Invalid Tela loopback endpoint");
        this.base = base;
    }
    private async json(route: string, signal: AbortSignal, body?: object) {
        const response = await this.request(this.base + route, {
            signal, redirect: "error",
            ...(body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
        });
        if (!response.ok) throw new ModelExecutionError("MODEL_TASK_FAILED", "Tela HTTP " + response.status);
        return response.json();
    }
    async health(signal: AbortSignal) {
        return healthSchema.parse(await this.json("/health", signal));
    }
    async render(input: TelaRender, signal: AbortSignal) {
        const result = resultSchema.parse(await this.json("/render", signal, input));
        if(input.audio!=="none"&&(!(result.audio_samples!>0)||!(result.audio_rate!>0)))throw new ModelExecutionError("MODEL_RESULT_MISSING","Tela 缺少音频成品");
        const [width, height] = input.size.split("x").map(Number);
        if (result.out !== input.out || result.frames !== input.frames ||
            result.width !== width || result.height !== height) {
            throw new ModelExecutionError("MODEL_RESULT_MISSING", "Tela 成品与请求不匹配");
        }
        return result;
    }
    async free(signal: AbortSignal) {
        return z.object({ ok: z.literal(true), vram_free_mb: z.number().nonnegative(), vram_total_mb: z.number().positive() })
            .parse(await this.json("/free", signal, {}));
    }
}

/** v0.4.4 T6 emits these exact window events. T8 direct logs did not
 * expose per-step events; show an indeterminate phase instead of guessing. */
export function telaLogProgress(line: string): LocalTaskProgress | undefined {
    const match = /^window_step window=(\d+)\/(\d+) step=(\d+)\/(\d+)\b/.exec(line);
    if (match) {
        const [window, windows, step, steps] = match.slice(1).map(Number);
        const total = windows * steps;
        if (![window, windows, step, steps, total].every(Number.isSafeInteger) ||
            window < 1 || window > windows || step < 1 || step > steps) return;
        return { phase: "sampling", sampled: { step: (window - 1) * steps + step, total } };
    }
    if (/^context_window\b/.test(line)) return { phase: "sampling" };
    if (/^decode video_vae:/.test(line)) return { phase: "downloading" };
}
