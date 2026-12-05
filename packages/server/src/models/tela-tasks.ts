import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { z } from "zod";
import { ModelExecutionError, type LocalTaskProgress, type ModelAsset, type ModelTaskTarget } from "@infinite-canvas/shared/model-http";
import type { FsStorage } from "../storage/fs-storage.js";
import { type TelaRender, type TelaProfile, telaDefaultProfile } from "./tela-protocol.js";
import { telaSizes, telaSizeDefault, telaWindowFrames, telaSizeTier } from "@infinite-canvas/shared/tela-performance";
import { browserVideo } from "./video-delivery.js";
const sha = (v: string | Buffer) => createHash("sha256").update(v).digest("hex");
const paused = (message: string) => new ModelExecutionError("MODEL_TASK_PAUSED", message);
const exec = promisify(execFile);
export const telaRequestSchema = z.object({
    prompt: z.string().trim().min(1).max(60000),
    refs: z.array(z.string().min(1).max(200)).max(9),
    frames: z.number().int().min(48).max(481).default(243),
    size: z.enum(telaSizes).default(telaSizeDefault),
    seed: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    mode: z.enum(["direct", "window"]).default("direct"),
    text: z.enum(["int8", "int4"]).default("int8"),
}).strict().refine(v => v.mode === "window" ? v.frames<=(telaSizeTier(v.size)==="0.99"?345:481) : v.frames <= (telaSizeTier(v.size)==="0.99"?243:362));
export type TelaTaskRequest = z.input<typeof telaRequestSchema>;
type FrozenRef = { key: string; sha256: string; mime: string };
export type TelaRun = { runId: string; request: z.output<typeof telaRequestSchema>; refs: FrozenRef[]; profile: TelaProfile; digest: string };
export type TelaDriver = (profile: TelaProfile, input: TelaRender, signal: AbortSignal, progress: (v: LocalTaskProgress) => void) => Promise<{out:string; frames:number; width:number; height:number; wall_ms?:number; dit_ms?:number}>;
export function validTelaTarget(target: ModelTaskTarget | undefined) {
    return target?.page === "canvas" && !!target.projectId && !!target.nodeId && target.slotId === undefined;
}
/** E1b: dependency-injected execution only. E2 supplies exclusive Hive/process custody.
 * No production instance may be constructed until E2. Recovery never calls driver. */
export class TelaTaskExecutor {
    constructor(private storage: FsStorage, private driver: TelaDriver, readonly canCancel = false, readonly admit?: () => Promise<void>) {}
    private dir(runId: string) {
        if (!/^[0-9a-f-]{36}$/.test(runId)) throw paused("Tela 执行身份无效");
        return join(this.storage.directory, "private", "tela-runs", runId);
    }
    private async asset(key: string) {
        const source = await this.storage.openAsset("images", key);
        if (!source) throw new ModelExecutionError("MODEL_REFERENCE_MISSING");
        try {
            if (!["image/png","image/jpeg","image/webp"].includes(source.mime)) throw new ModelExecutionError("MODEL_CONFIG_MISSING", "Tela 参考图格式不支持");
            const bytes = await source.handle.readFile();
            if (!bytes.length) throw new ModelExecutionError("MODEL_REFERENCE_MISSING");
            return { bytes, mime: source.mime };
        } finally { await source.handle.close(); }
    }
    async prepare(input: TelaTaskRequest): Promise<TelaRun> {
        const parsed = telaRequestSchema.safeParse(input);
        if (!parsed.success) throw new ModelExecutionError("MODEL_CONFIG_MISSING", "Tela 参数无效或未验证");
        const request = parsed.data;
        const refs: FrozenRef[] = [];
        for (const key of request.refs) {
            const {bytes,mime} = await this.asset(key);
            refs.push({key,mime,sha256:sha(bytes)});
        }
        const plan = { runId: randomUUID(), request, refs, profile: {...telaDefaultProfile, mode: request.mode, text: request.text, windowFrames:telaWindowFrames(request.size)} };
        return {...plan,digest:sha(JSON.stringify(plan))};
    }
    async execute(run: TelaRun, taskId: string, target: ModelTaskTarget | undefined, signal: AbortSignal, recovering: boolean, progress: (v: LocalTaskProgress) => void, timing?: (v:{renderMs?:number;ditMs?:number})=>void): Promise<ModelAsset> {
        const {digest,...plan} = run;
        if (!validTelaTarget(target) || sha(JSON.stringify(plan)) !== digest) throw paused("Tela 原始任务绑定无法验证");
        const size=run.request.size??telaSizeDefault;
        const [width,height]=size.split("x").map(Number);
        const dir = this.dir(run.runId), out = join(dir,"output.mp4"), receiptPath = join(dir,"receipt.json");
        const binding = sha(JSON.stringify([taskId,target,run.digest]));
        if (!recovering) {
            await mkdir(join(dir,"refs"),{recursive:true,mode:0o700});
            const paths: string[] = [];
            for (const [index,ref] of run.refs.entries()) {
                signal.throwIfAborted();
                const {bytes,mime} = await this.asset(ref.key);
                if (mime !== ref.mime || sha(bytes) !== ref.sha256) throw paused("Tela 参考图已变更");
                const path = join(dir,"refs",index+"."+({"image/png":"png","image/jpeg":"jpg","image/webp":"webp"}[mime] ?? "bin"));
                await writeFile(path,bytes,{flag:"wx"});
                paths.push(path);
            }
            // Durable dispatch marker prevents accidental replay even after lost HTTP response.
            await writeFile(join(dir,"dispatch.json"),JSON.stringify({binding}),{flag:"wx",mode:0o600});
            progress({phase:"loading"});
            const result = await this.driver(run.profile,{refs:paths,prompt:run.request.prompt,size,frames:run.request.frames,seed:run.request.seed,audio:"generate",out},signal,progress);
            if(result.out!==out || result.frames!==run.request.frames || result.width!==width || result.height!==height) throw paused("Tela 响应与原任务不一致");
            const bytes = await readFile(out);
            if (!bytes.length) throw paused("Tela 成品为空");
            await writeFile(receiptPath+".tmp",JSON.stringify({binding,sha256:sha(bytes),renderMs:result.wall_ms,ditMs:result.dit_ms}),{mode:0o600});
            await rename(receiptPath+".tmp",receiptPath);
        } else progress({phase:"recovering"});
        // A file alone is not proof of completed execution. Without a matching
        // receipt the task stays paused, not submitted again.
        const receipt = await readFile(receiptPath,"utf8").then(s=>JSON.parse(s)).catch(()=>null);
        if (receipt?.binding !== binding) throw paused("Tela 缺少原执行回执，不会自动重新生成");
        const raw = await readFile(out);
        if (receipt.sha256 !== sha(raw)) throw paused("Tela 原视频内容已变化");
        progress({phase:"downloading"});
        const {stdout} = await exec(process.env.FFPROBE_BIN || "ffprobe",["-v","error","-count_frames","-show_entries","stream=codec_type,width,height,nb_read_frames,r_frame_rate","-of","json",out],{signal,timeout:120000});
        const streams = JSON.parse(stdout).streams as {codec_type:string;width?:number;height?:number;nb_read_frames?:string;r_frame_rate?:string}[];
        const video = streams.find(v=>v.codec_type==="video");
        if (video?.width!==width || video.height!==height || Number(video.nb_read_frames)!==run.request.frames || video.r_frame_rate!=="24/1" || !streams.some(v=>v.codec_type==="audio")) throw paused("Tela 视频帧数、尺寸、帧率或音频核验失败");
        const key = "tela-"+binding.slice(0,48);
        const delivered = await browserVideo(raw,signal);
        const existing = await this.storage.openAsset("media",key);
        if (existing) {
            try { if(existing.mime!=="video/mp4" || sha(await existing.handle.readFile())!==sha(delivered)) throw paused("Tela 素材交付冲突"); }
            finally { await existing.handle.close(); }
        } else {
            await this.storage.saveAsset("media",key,Readable.from(delivered),"video/mp4","models");
        }
        timing?.({renderMs:receipt.renderMs,ditMs:receipt.ditMs});
        return {collection:"media",key,mimeType:"video/mp4"};
    }
}
