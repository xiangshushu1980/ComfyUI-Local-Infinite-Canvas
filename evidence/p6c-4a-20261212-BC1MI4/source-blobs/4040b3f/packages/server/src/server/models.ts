import type { Express } from "express";
import type { StrataResourceStatus } from "@infinite-canvas/shared/local-workflow";
import { z } from "zod";
import { createParser } from "eventsource-parser";
import { fetchChannelModels } from "@infinite-canvas/model-runtime/channels";
import { buildModelApiUrl } from "@infinite-canvas/model-runtime/script";
import { channelsSchema, type ModelChannel } from "@infinite-canvas/shared/channels";
import { taskSubmissionSchema, localModelRequestSchema, modelErrorMessages, ModelExecutionError } from "@infinite-canvas/shared/model-http";
import { StorageError } from "@infinite-canvas/shared/storage-data";
import type { ModelCallUpstream } from "@infinite-canvas/shared/model-calls";
import { findChannelGroup, publicChannels, saveChannels } from "../models/channels.js";
import { executeModel } from "../models/execute.js";
import type { FsStorage } from "../storage/fs-storage.js";
import { ModelTasks, modelErrorInfo } from "../models/tasks.js";
import { localWorkflowSubmissionSchema, LocalWorkflowAdmissionError } from "../models/local-workflows.js";

import { appendFile } from "node:fs/promises";
import path from "node:path";
import { requestSignal } from "./request-signal.js";

/** 模型失败的完整诊断只写私有日志；页面只收到错误码与模型服务返回的错误说明。 */
async function logModelFailure(storage: FsStorage, line: string) {
    try { await appendFile(path.join(storage.directory, "private", "model-diagnostics.log"), `${new Date().toISOString()} ${line.slice(0, 1000)}\n`, "utf8"); }
    catch { /* 诊断日志失败不影响请求 */ }
}

export type StrataExecutionControl = {status:()=>Promise<StrataResourceStatus>;release:(expectedLeaseId?:string)=>Promise<void>};
export function mountModels(app: Express, storage: FsStorage, tasks: ModelTasks, strata?: StrataExecutionControl) {
    app.get("/api/models/local-workflow/status", async (_req, res) => {
        const [local,resource]=await Promise.all([tasks.localStatus(),strata?.status()]);
        res.set("Cache-Control", "no-store").json({...local,...resource?{strata:resource}:{}});
    });
    app.post("/api/models/strata/release",async(req,res)=>{
        const input=z.object({leaseId:z.string().uuid()}).strict().safeParse(req.body);
        if(!input.success)return void res.status(400).json({error:{code:"MODEL_CONFIG_MISSING"}});
        if(!strata)return void res.status(503).json({error:{code:"MODEL_UNAVAILABLE"}});
        try{await strata.release(input.data.leaseId);res.json(await strata.status());}
        catch(error){const info=modelErrorInfo(error);res.status(409).json({error:info});}
    });
    app.get("/api/models/local-workflow/catalog", async (_req, res) => {
        try { res.json(await tasks.localCatalog()); }
        catch (error) { res.status(400).json({ error: modelErrorInfo(error) }); }
    });
    app.post("/api/models/local-workflow/manage", async (req,res)=>{
        const input=z.discriminatedUnion("op",[
            z.object({op:z.literal("import"),source:z.string().min(1).max(1024)}).strict(),
            z.object({op:z.literal("sync"),id:z.string().min(1).max(200)}).strict(),
        ]).safeParse(req.body);
        if(!input.success)return void res.status(400).json({error:{code:"MODEL_CONFIG_MISSING"}});
        try{res.json(await tasks.manageLocal(input.data))}
        catch(error){res.status(400).json({error:modelErrorInfo(error)})}
    });
    app.post("/api/models/local-workflow/task", async (req, res) => {
        const input = localWorkflowSubmissionSchema.safeParse(req.body);
        if (!input.success) return void res.status(400).json({ error: { code: "MODEL_CONFIG_MISSING" }, admitted: false });
        try { res.status(202).json(await tasks.submitLocal(input.data.taskId, input.data.request, input.data.target)); }
        catch (error) {
            const info = modelErrorInfo(error);
            res.status(info.code === "MODEL_TASK_CONFLICT" || info.code === "MODEL_BUSY" ? 409 : 400).json({ error: info, ...(error instanceof LocalWorkflowAdmissionError ? { admitted: false } : {}) });
        }
    });
    app.post("/api/models/task", async (req, res) => {
        const input = taskSubmissionSchema.safeParse(req.body);
        if (!input.success) return void res.status(400).json({ error: { code: "MODEL_CONFIG_MISSING" } });
        try { res.status(202).json(await tasks.submit(input.data.taskId, input.data.request, input.data.target)); }
        catch (error) {
            const info = modelErrorInfo(error);
            res.status(info.code === "MODEL_TASK_CONFLICT" ? 409 : 400).json({ error: info });
        }
    });
    app.post("/api/models/task/changes", async (req, res) => {
        const input = z.array(z.object({ taskId: z.string(), revision: z.string() })).nonempty().safeParse(req.body);
        if (!input.success) return void res.status(400).json({ error: { code: "MODEL_CONFIG_MISSING" } });
        const controller = new AbortController();
        const signal = AbortSignal.any([requestSignal(res), controller.signal]);
        try {
            res.json(await Promise.race(input.data.map(({ taskId, revision }) => tasks.read(taskId, revision, signal))));
        } catch (error) {
            if (!signal.aborted) res.status(503).json({ error: modelErrorInfo(error) });
        } finally {
            controller.abort();
        }
    });
    app.get("/api/models/task/:taskId", async (req, res) => {
        const signal = requestSignal(res);
        try { res.json(await tasks.read(req.params.taskId, typeof req.query.after === "string" ? req.query.after : undefined, signal)); }
        catch (error) {
            if (signal.aborted) return;
            const info = modelErrorInfo(error);
            res.status(info.code === "MODEL_TASK_MISSING" ? 404 : 503).json({ error: info });
        }
    });
    app.post("/api/models/task/:taskId/resume", async (req, res) => {
        try { await tasks.resume(req.params.taskId); res.sendStatus(204); }
        catch (error) { res.status(400).json({ error: modelErrorInfo(error) }); }
    });
    app.post("/api/models/task/:taskId/cancel", async (req, res) => {
        const disposition = await tasks.cancel(req.params.taskId);
        if (disposition === "waiting-only") return void res.status(202).json({ status: "waiting-only", remoteCancelled: false });
        res.sendStatus(204);
    });
    app.get("/api/channels", async (req, res) => {
        const saved = await storage.read<ModelChannel[]>("privateChannels", "channels");
        res.json(saved?.value ? { channels: publicChannels(saved.value) } : null);
    });
    app.put("/api/channels", async (req, res) => {
        const input = z.object({ channels: channelsSchema, clientId: z.string() }).safeParse(req.body);
        if (!input.success) throw new StorageError("STORAGE_INVALID");
        res.json(await saveChannels(storage, input.data.channels, input.data.clientId));
    });
    app.post("/api/channels/elevenlabs/voices", async (req, res) => {
        const input = z.object({ groupId: z.string() }).safeParse(req.body);
        if (!input.success) return void res.sendStatus(400);
        try {
            const { channel, group } = await findChannelGroup(storage, input.data.groupId);
            if (channel.baseUrl.replace(/\/+$/, "") !== "https://api.elevenlabs.io" || !group.apiKey) return void res.status(400).json({ error: "请先配置 ElevenLabs API Key" });
            const signal = AbortSignal.any([requestSignal(res), AbortSignal.timeout(20000)]);
            const voices: { id: string; name: string; preview?: string; description?: string }[] = [];
            let next: string | undefined;
            do {
                const url = new URL("https://api.elevenlabs.io/v2/voices");
                url.searchParams.set("page_size", "100");
                if (next) url.searchParams.set("next_page_token", next);
                const response = await fetch(url, { headers: { "xi-api-key": group.apiKey }, signal });
                if (!response.ok) return void res.status(response.status).json({ error: "ElevenLabs 音色读取失败 (" + response.status + ")" });
                const data = await response.json();
                for (const voice of data.voices ?? []) voices.push({ id: voice.voice_id, name: voice.name, preview: voice.preview_url, description: voice.description });
                next = data.has_more ? data.next_page_token : undefined;
            } while (next && voices.length < 1000);
            res.set("Cache-Control", "no-store").json({ voices });
        } catch { if (!res.headersSent) res.status(502).json({ error: "ElevenLabs 音色读取失败，请检查密钥和网络" }); }
    });
    app.post("/api/channels/elevenlabs/design", async (req, res) => {
        const schema = z.discriminatedUnion("action", [
            z.object({ action: z.literal("preview"), groupId: z.string(), description: z.string().trim().min(20).max(1000), text: z.string().trim().min(100).max(1000).optional(), model: z.enum(["eleven_ttv_v3", "eleven_multilingual_ttv_v2"]) }),
            z.object({ action: z.literal("save"), groupId: z.string(), description: z.string().trim().min(20).max(1000), name: z.string().trim().min(1).max(100), generatedId: z.string().min(1).max(200) }),
        ]);
        const input = schema.safeParse(req.body);
        if (!input.success) return void res.status(400).json({ error: "音色设计参数不符合要求" });
        try {
            const data = input.data;
            const { channel, group } = await findChannelGroup(storage, data.groupId);
            if (channel.baseUrl.replace(/\/+$/, "") !== "https://api.elevenlabs.io" || !group.apiKey) return void res.status(400).json({ error: "请先配置 ElevenLabs API Key" });
            const preview = data.action === "preview";
            const endpoint = preview ? "/v1/text-to-voice/design?output_format=mp3_44100_128" : "/v1/text-to-voice";
            const body = data.action === "preview" ? { voice_description: data.description, model_id: data.model, ...(data.text ? { text: data.text } : { auto_generate_text: true }) } : { voice_name: data.name, voice_description: data.description, generated_voice_id: data.generatedId };
            const response = await fetch("https://api.elevenlabs.io" + endpoint, { method: "POST", headers: { "xi-api-key": group.apiKey, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.any([requestSignal(res), AbortSignal.timeout(120000)]) });
            const result = await response.json();
            if (!response.ok) {
                const detail = result.detail;
                return void res.status(response.status).json({ error: "ElevenLabs (" + response.status + ") " + String(detail?.message || detail?.status || "请求失败").slice(0, 500) });
            }
            res.set("Cache-Control", "no-store").json(preview ? { previews: (result.previews ?? []).map((p: { generated_voice_id: string; audio_base_64: string; media_type: string }) => ({ id: p.generated_voice_id, audio: p.audio_base_64, mime: p.media_type })), text: result.text } : { voice: { id: result.voice_id, name: result.name || (data.action === "save" ? data.name : ""), preview: result.preview_url, description: result.description } });
        } catch { if (!res.headersSent) res.status(502).json({ error: "ElevenLabs 音色设计失败，请检查连接和权限" }); }
    });
    app.post("/api/channels/models", async (req, res) => {
        const input = z.object({ groupId: z.string(), format: z.enum(["openai", "gemini"]) }).safeParse(req.body);
        if (!input.success) return void res.sendStatus(400);
        const signal = requestSignal(res);
        try {
            const { channel, group } = await findChannelGroup(storage, input.data.groupId);
            res.json(await fetchChannelModels(channel.baseUrl, group.apiKey, input.data.format, (url) => url, signal));
        } catch (error) {
            if (signal.aborted) return;
            if (error instanceof ModelExecutionError) return void res.status(502).json({ error: { code: error.code } });
            if (error instanceof Error && error.message === "MODEL_CONFIG_MISSING") return void res.status(400).json({ error: { code: "MODEL_CONFIG_MISSING" } });
            throw error instanceof StorageError ? error : new StorageError("STORAGE_UNAVAILABLE");
        }
    });
    app.post("/api/models/execute", async (req, res) => {
        const input = localModelRequestSchema.safeParse(req.body);
        if (!input.success || input.data.action === "video" || input.data.action === "video-query") return void res.status(400).json({ error: { code: "MODEL_CONFIG_MISSING" } });
        const signal = requestSignal(res);
        res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", "X-Accel-Buffering": "no" });
        res.flushHeaders();
        const send = (event: unknown) => { if (!signal.aborted) res.write(`data: ${JSON.stringify(event)}\n\n`); };
        const upstream: ModelCallUpstream[] = [];
        const sendUpstream = () => { if (upstream.length) send({ type: "upstream", upstream }); };
        try {
            const result = await executeModel(storage, input.data, signal, (text) => send({ type: "text", text }), { onUpstream: (entry) => upstream.push(entry) });
            sendUpstream();
            send({ type: "result", result });
        } catch (error) {
            if (!signal.aborted) {
                sendUpstream();
                const detail = error instanceof Error ? error.message : String(error);
                console.error("[models] execute failed", input.data.action, input.data.call.model, detail);
                await logModelFailure(storage, `${input.data.action} ${input.data.call.model} ${detail}`);
                send({ type: "error", ...modelErrorInfo(error) });
            }
        } finally {
            res.end();
        }
    });
    app.post("/api/models/agent", async (req, res) => {
        const input = z.object({ groupId: z.string(), model: z.string(), protocol: z.enum(["responses", "chat-completions", "anthropic", "gemini"]), protocolHeaders: z.object({ "anthropic-version": z.string().optional(), "anthropic-beta": z.string().optional(), "openai-beta": z.string().optional() }), stream: z.boolean(), body: z.record(z.unknown()) }).safeParse(req.body);
        if (!input.success) return void res.sendStatus(400);
        const signal = requestSignal(res);
        const { groupId, model, protocol, stream, body } = input.data;
        const failure = { error: { type: "api_error", code: "MODEL_FAILED", message: modelErrorMessages.MODEL_FAILED } };
        try {
            const { channel, group } = await findChannelGroup(storage, groupId);
            if (!group.apiKey || !group.models.some((item) => item.name === model && item.capability === "text")) throw new ModelExecutionError("MODEL_CONFIG_MISSING");
            const base = channel.baseUrl.replace(/\/+$/, "");
            const googleRoot = /\/v1(?:beta)?$/.test(base) ? base : `${base}/v1beta`;
            const url = protocol === "gemini" ? `${googleRoot}/models/${encodeURIComponent(model)}:${stream ? "streamGenerateContent?alt=sse" : "generateContent"}` : buildModelApiUrl(base, protocol === "responses" ? "/responses" : protocol === "anthropic" ? "/messages" : "/chat/completions");
            const headers = protocol === "gemini" ? { "x-goog-api-key": group.apiKey } : protocol === "anthropic" ? { "x-api-key": group.apiKey, "anthropic-version": "2023-06-01" } : { Authorization: `Bearer ${group.apiKey}` };
            const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers, ...input.data.protocolHeaders }, body: JSON.stringify(protocol === "gemini" ? body : { ...body, model }), signal });
            if (!response.ok) return void res.status(response.status).type(response.headers.get("content-type") ?? "application/json").send(await response.text());
            if (!response.headers.get("content-type")?.includes("text/event-stream")) {
                const data = await response.json();
                return void res.json(data);
            }
            res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", "X-Accel-Buffering": "no" });
            res.flushHeaders();
            const parser = createParser({ onEvent: (event) => {
                if (event.data === "[DONE]") { res.write("data: [DONE]\n\n"); return; }
                const data = JSON.parse(event.data);
                res.write(`${event.event ? `event: ${event.event}\n` : ""}data: ${JSON.stringify(data)}\n\n`);
            } });
            const decoder = new TextDecoder();
            const reader = response.body!.getReader();
            try {
                for (;;) {
                    const chunk = await reader.read();
                    if (chunk.done) break;
                    parser.feed(decoder.decode(chunk.value, { stream: true }));
                }
                parser.feed(decoder.decode());
                parser.reset({ consume: true });
            } finally { await reader.cancel(); reader.releaseLock(); }
            res.end();
        } catch (error) {
            if (signal.aborted) return;
            const detail = error instanceof Error ? `${error.message} ${String((error.cause as { code?: string } | undefined)?.code ?? "")}` : String(error);
            console.error("[models] agent failed", protocol, model, detail);
            await logModelFailure(storage, `agent ${protocol} ${model} ${detail}`);
            modelErrorInfo(error);
            if (res.headersSent) {
                const event = protocol === "anthropic" ? { type: "error", ...failure } : protocol === "gemini" ? { error: { code: 500, status: "INTERNAL", message: modelErrorMessages.MODEL_FAILED } } : { type: "error", ...failure };
                res.end(`event: error\ndata: ${JSON.stringify(event)}\n\n`);
            } else res.status(502).json(failure);
        }
    });
}
