import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { createServer } from "node:http";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, cp, utimes, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { Readable } from "node:stream";
import { FsStorage } from "../storage/fs-storage.js";
import { PluginManager } from "../plugins/manager.js";
import { createWorkflowCatalog } from "./workflow-catalog.js";

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAAAAABX3VL4AAAADklEQVR4nGOwsWGwsQEAAtYA8YC9I4oAAAAASUVORK5CYII=", "base64");
const maskPng = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAAAAABX3VL4AAAADklEQVR4nGP4/5/h/38AC/oD/eAlihAAAAAASUVORK5CYII=", "base64");
const paintSource=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAAAAAB5Gfe6AAAB+0lEQVR4nO3QQREAAAiAMIPZP5cx9pAl4Jh9bnSA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AFaA3SA1gAdoDVAB2gN0AHaAd18A4VDh+DKAAAAAElFTkSuQmCC","base64");
const fastPrompt="subject_definitions: <Picture 1> subject, <Picture 2> scene.\nsummary: test.\nretention_analysis: preserve.\ndetailed_description: test motion.\noverall_soundscape: ambience.\nnon_diegetic_music: none.";
const videoBytes = Buffer.from("synthetic-video-fixture-not-playable");
async function fixture(t: TestContext) {
    const dir = await mkdtemp(join(tmpdir(), "canvas-local-workflow-"));
    const journal = join(dir, "journal"), workspace = join(dir, "workspace"), web = join(dir, "web");
    await mkdir(web); await writeFile(join(web, "index.html"), "<!doctype html><title>fixture</title>");
    let lease: any = null, prompt: any = null, complete = false, allowContract = true, ackMode: "normal" | "hold" | "drop" = "normal";
    const workflowDir = join(dir,"workflows");
    await cp(fileURLToPath(new URL("../../../../comfyui-gateway/workflows",import.meta.url)),workflowDir,{recursive:true});
    const graphFiles=["image-qwen21-t2i.json","image-qwen21-edit-turbo.json","image-qwen21-inpaint.json","image-qwen21-outpaint.json","h3-ref2va-drama.json","fixed/h3-fast-v1.api.json"];
    const info:Record<string,any>={LoraLoaderModelOnly:{input:{required:{lora_name:[["Qwen21-fixture.safetensors","other.safetensors"]]}}}};
    for(const name of graphFiles) for(const node of Object.values(JSON.parse(await readFile(join(workflowDir,name),"utf8"))) as any[]) {
        info[node.class_type]??={input:{required:{}}};
        for(const [key,value] of Object.entries(node.inputs)) if(/(?:unet|clip|vae|ckpt|lora|model)_name$/.test(key)||["encoder","decoder","upscaler_model","tiny_vae","pdd_file"].includes(key)) if(typeof value==="string") {
            const opts=info[node.class_type].input.required[key]??=[[]];
            if(!opts[0].includes(value))opts[0].push(value);
        }
    }
    info.VHS_LoadVideo={input:{required:{}}};info.LoadAudio={input:{required:{}}};
    const h3Media=process.env.WAR169_H3_FIXTURE?await readFile(join(process.env.WAR169_H3_FIXTURE,"synthetic-hevc.mp4")):null;
    const h3Audio=process.env.WAR169_H3_FIXTURE?await readFile(join(process.env.WAR169_H3_FIXTURE,"synthetic-audio.wav")):null;
    const sources=join(dir,"sources");await mkdir(sources);
    if(process.env.WAR169_KREA_FIXTURE){
        const e=process.env.WAR169_KREA_FIXTURE;
        await cp(join(e,"krea-source-ui.json"),join(sources,"Krea2-fourview.json"));
        const actual=JSON.parse(await readFile(join(e,"krea-object-info.json"),"utf8"));
        for(const [cls,item] of Object.entries(actual)) info[cls]=item;
    }
    const uploads:{name:string;body:Buffer}[]=[];
    let prompts = 0, acquires = 0, releases = 0, downloads = 0, heartbeats = 0;
    const server = createServer(async (req, res) => {
        const url = new URL(req.url!, "http://127.0.0.1");
        const chunks: Buffer[] = []; for await (const c of req) chunks.push(c);
        const raw = Buffer.concat(chunks);
        const body = chunks.length && url.pathname!=="/upload/image" ? JSON.parse(raw.toString()) : {};
        const json = (o: unknown) => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(o)); };
        try {
            switch (url.pathname) {
                case "/object_info": return json(info);
                case "/upload/image": {
                    assert.match(req.headers["content-type"]??"",/multipart\/form-data/);
                    const name=raw.toString("latin1").match(/filename="([^"]+)"/)?.[1];assert(name);
                    uploads.push({name,body:raw});return json({name,subfolder:"",type:"input"});
                }
                case "/mock-hive/instance": return json("fixture-instance");
                case "/mock-hive/contract": return json(allowContract && body.instance === "fixture-instance" ? "comfy-receipt-v1" : null);
                case "/mock-hive/eligible": return json(true);
                case "/mock-hive/lookup": return json(lease?.id === body.id ? lease : null);
                case "/mock-hive/owned": return json(lease?.owner === body.owner ? [lease] : []);
                case "/mock-hive/acquire":
                    assert.equal(lease, null); acquires++; lease = { id: randomUUID(), owner: body.owner, resources: ["gpu:0"], expiresAt: new Date(Date.now() + 60000).toISOString() }; return json(lease);
                case "/mock-hive/heartbeat":
                    assert.equal(body.id, lease?.id); heartbeats++; lease.expiresAt = new Date(Date.now() + 60000).toISOString(); return json(lease);
                case "/mock-hive/release":
                    assert.equal(body.id, lease?.id); assert(complete || !prompt); releases++; lease = null; return json({});
                case "/prompt":
                    assert(lease); assert.equal(prompt, null); prompts++; assert(body.prompt_id && body.extra_data.canvas_lab_gateway_receipt.nonce);
                    if(body.prompt["1"]?.class_type==="TestFixtureOnly")assert.equal(body.prompt["1"].inputs.seed,42);
                    else if(body.prompt["17"]?.class_type==="SaveVideo"){
                        const g=body.prompt;assert.equal(g["9"].inputs.prompt,fastPrompt);
                        assert.equal(g["9"].inputs.width,1024);assert.equal(g["9"].inputs.height,576);assert.equal(g["9"].inputs.length,192);
                        assert.equal(g["12"].inputs.noise_seed,42);assert.equal(g["6"].inputs.strength_model,1);assert.equal(g["19"].inputs.sigmas.split(",").length,9);
                        assert.deepEqual(g["16"].inputs.audio,["18",0]);assert.deepEqual(g["14"].inputs.sigmas,["19",0]);
                        assert.equal(uploads.length,2);
                        for(let i=0;i<2;i++){assert.deepEqual(g["9"].inputs["ref_images.ref_image_"+i],["ref_"+i,0]);assert.equal(g["ref_"+i].inputs.image,uploads[i].name);}
                    }
                    else if(body.prompt["80"]?.class_type==="VHS_VideoCombine"){
                        const g=body.prompt,c=g["76"].inputs;
                        assert.equal(c.width,768);assert.equal(c.height,512);assert.equal(c.length,124);assert.equal(g["78"].inputs.seed,42);
                        assert.equal(g["80"].inputs.format,"video/h265-mp4");
                        const check=(key:string,index:number,cls:string,input:string)=>{const link=c[key];assert.equal(g[link[0]].class_type,cls);assert.equal(g[link[0]].inputs[input],uploads[index].name);};
                        if(c.task_type==="T2VA")assert.equal(uploads.length,0);
                        else if(c.task_type==="I2VA"){assert.equal(uploads.length,1);check("first_frame",0,"LoadImage","image");assert(!c.last_frame);}
                        else if(c.task_type==="L2VA"){assert.equal(uploads.length,1);check("last_frame",0,"LoadImage","image");assert(!c.first_frame);}
                        else if(c.task_type==="FL2VA"){assert.equal(uploads.length,2);check("first_frame",0,"LoadImage","image");check("last_frame",1,"LoadImage","image");}
                        else {assert.equal(c.task_type,"Ref2VA");assert.equal(uploads.length,3);check("ref_images.ref_image_0",0,"LoadImage","image");check("ref_videos.ref_video_0",1,"VHS_LoadVideo","video");check("ref_audios.ref_audio_0",2,"LoadAudio","audio");assert.deepEqual(c["ref_video_audios.ref_video_audio_0"],[c["ref_videos.ref_video_0"][0],2]);assert.equal(g[c["ref_videos.ref_video_0"][0]].inputs.force_rate,24);assert(uploads[1].body.includes(h3Media!));assert(uploads[2].body.includes(h3Audio!));}
                    }
                    else if(body.prompt["29"]?.class_type==="SaveImage"){
                        assert.equal(body.prompt["72"].inputs.image,uploads[0].name);
                        assert.equal(body.prompt["53"].inputs.steps,12);
                        assert.equal(body.prompt["135"].inputs.width,1280);
                        assert.equal(body.prompt["123"].inputs.width,1024);
                        assert.equal(body.prompt["135"].inputs.batch_size,1);
                        assert.equal(body.prompt["119"].inputs.prompt,"four view test");
                        assert(!body.prompt["126"]);
                    }
                    else if(body.prompt["17"]?.class_type==="SaveImage"){
                        assert.equal(body.prompt["1"].inputs.image,uploads[0].name);
                        assert.equal(body.prompt["2"].inputs.right,64);
                        assert.equal(body.prompt["2"].inputs.bottom,32);
                        assert.equal(body.prompt["18"].inputs.width,66);
                        assert.equal(body.prompt["18"].inputs.height,34);
                        assert.equal(body.prompt["4"].inputs.megapixels,0.1);
                        assert.equal(body.prompt["10"].inputs.resolution,0);
                    }
                    else if(body.prompt["12"]?.class_type==="SaveImage"){
                        assert.equal(body.prompt["7"].inputs.noise_seed,42);
                        if(uploads.length===0){
                            assert.equal(body.prompt["13"].inputs.width,768);
                            assert.equal(body.prompt["13"].inputs.height,1024);
                            assert.deepEqual(body.prompt["10"].inputs.latent_image,["14",0]);
                        }else{
                            assert.equal(uploads.length,2);
                            const links=body.prompt["5"].inputs;
                            assert.equal(body.prompt[links["images.image_1"][0]].inputs.image,uploads[1].name);
                            assert.equal(body.prompt[links["images.image_2"][0]].inputs.image,uploads[0].name);
                            assert.match(links.prompt,/修改图片2，参考图片1/);
                        }
                    }
                    else {assert.equal(body.prompt["1"].class_type,"LoadImage");assert.equal(body.prompt["1"].inputs.image,uploads[0].name);assert.equal(body.prompt["2"].inputs.image,uploads[1].name);assert.equal(body.prompt["7"].inputs.prompt,"change coat");assert.equal(body.prompt["9"].inputs.cfg,2.5);assert.equal(body.prompt["10"].inputs.noise_seed,42);assert(Object.values(body.prompt).some((n:any)=>n.class_type==="LoraLoaderModelOnly"&&n.inputs.lora_name==="Qwen21-fixture.safetensors"));}
                    prompt = [1, body.prompt_id, body.prompt, { ...body.extra_data, client_id: body.client_id }, []];
                    if (ackMode === "hold") return;
                    if (ackMode === "drop") { res.socket!.destroy(); return; }
                    return json({ prompt_id: prompt[1] });
                case "/queue": return json({ queue_running: prompt && !complete ? [prompt] : [], queue_pending: [] });
                case "/history": case "/history/" + prompt?.[1]:
                    return json(prompt && complete ? { [prompt[1]]: { prompt, status: { status_str: "success", completed: true }, outputs: prompt[2]["17"]?.class_type==="SaveVideo"?{"17":{animated:[true],images:[{filename:"output.mp4",type:"output",subfolder:"fixed",id:"fixture-output",metadata:{kind:"video",width:64,height:64,duration:2,fps:24,frame_count:48}}]}}:prompt[2]["80"]?.class_type==="VHS_VideoCombine"?{"80":{gifs:[{filename:"output.mp4",type:"output",subfolder:"MiniMaxH3",format:"video/h265-mp4"}]}}:{ [prompt[2]["1"]?.class_type==="TestFixtureOnly"?"1":Object.keys(prompt[2]).find(id=>prompt[2][id].class_type==="SaveImage")!]: prompt[2]["1"]?.inputs.kind === "video" ? { videos: [{ filename: "output.mp4", type: "output" }] } : { images: [{ filename: "output.png", type: "output" }] } } } } : {});
                case "/view":
                    assert(complete); downloads++;
                    if(prompt[2]["17"]?.class_type==="SaveVideo"){assert.equal(url.searchParams.get("subfolder"),"fixed");assert.equal(url.searchParams.get("filename"),"output.mp4");res.setHeader("content-type","video/mp4");return res.end(await readFile(join(process.env.WAR169_H3_FIXTURE!,"delivery-ref2va.mp4")));}
                    if(prompt[2]["80"]?.class_type==="VHS_VideoCombine"){assert(h3Media);assert.equal(url.searchParams.get("subfolder"),"MiniMaxH3");res.setHeader("content-type","video/mp4");return res.end(h3Media);}
                    if (prompt[2]["1"]?.inputs.kind === "video") { assert.equal(url.searchParams.get("filename"), "output.mp4"); res.setHeader("content-type", "video/mp4"); return res.end(videoBytes); }
                    assert.equal(url.searchParams.get("filename"), "output.png"); res.setHeader("content-type", "image/png"); return res.end(png);
                default: res.statusCode = 404; return json({ error: "unknown fixture route" });
            }
        } catch (error) { res.statusCode = 400; return json({ error: String(error) }); }
    });
    await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
    const base = "http://127.0.0.1:" + (server.address() as any).port;
    const children: ChildProcess[] = [];
    t.after(async () => {
        for (const child of children) if (child.exitCode === null && child.signalCode === null) { const e = once(child, "exit"); child.kill("SIGKILL"); await e; }
        server.closeAllConnections(); await new Promise<void>(r => server.close(() => r()));
        await rm(dir, { recursive: true, force: true });
    });
    async function start(directory = workspace, mode = "normal") {
        const child = spawn(process.execPath, ["--import", import.meta.resolve("tsx"), fileURLToPath(new URL("./fixtures/local-workflow-host.mts", import.meta.url)), directory, journal, web, base, mode], { stdio: ["ignore", "pipe", "pipe"] });
        children.push(child); let output = "", stderr = "";
        child.stderr!.on("data", b => { stderr += b; });
        const origin = await new Promise<string>((resolve, reject) => {
            const timer = setTimeout(() => reject(Error("host startup timeout " + stderr)), 10000);
            child.stdout!.on("data", b => { output += b; const line = output.split("\n").find(s => s.startsWith("HOST ")); if (line) { clearTimeout(timer); resolve(line.slice(5)); } });
            child.once("exit", code => { clearTimeout(timer); reject(Error("host exit " + code + " " + stderr)); });
        });
        async function request(route: string, data?: unknown, originOverride?: string) {
            return fetch(origin + route, data === undefined ? {} : { method: "POST", headers: { "content-type": "application/json", ...(originOverride ? { origin: originOverride } : {}) }, body: JSON.stringify(data) });
        }
        return { child, origin, request, get output() { return output; } };
    }
    async function until<T>(fn: () => T | Promise<T>, pred: (v: T) => boolean, timeout = 10000): Promise<T> {
        const deadline = Date.now() + timeout;
        while (true) { const val = await fn(); if (pred(val)) return val; if (Date.now() > deadline) throw Error("timeout: " + JSON.stringify(val)); await sleep(20); }
    }
    async function kill(child: ChildProcess) { const e = once(child, "exit"); child.kill("SIGKILL"); assert.equal((await e)[1], "SIGKILL"); }
    async function stop(child: ChildProcess) { const e = once(child, "exit"); child.kill("SIGTERM"); assert.equal((await e)[0], 0); }
    const submission = { taskId: "fixture-task", request: { workflowId: "fixture-only", revision: "v1", parameters: { seed: 42 }, inputs: [] }, target: { page: "canvas", projectId: "project", nodeId: "node", slotId: "slot" } };
    const route = "/api/models/local-workflow/task";
    const snapshot = async (host: Awaited<ReturnType<typeof start>>) => (await host.request("/api/models/task/" + submission.taskId)).json();
    return { start, kill, stop, until, submission, route, snapshot, dir, journal, workspace, workflowDir, sources, uploads, info, h3Media, h3Audio, counts: () => ({ prompts, acquires, releases, downloads, heartbeats }), complete: () => { complete = true; }, hold: () => { ackMode = "hold"; }, drop: () => { ackMode = "drop"; }, denyContract: () => { allowContract = false; } };
}

test("native HTTP local workflow: same-origin, strict request, single owner, idempotent task and waiting-only cancel", { timeout: 20000 }, async t => {
    const f = await fixture(t);
    const host = await f.start(), other = await f.start(join(f.dir, "other"));
    assert.equal((await other.request("/health")).status, 200);
    assert.equal((await other.request("/api/channels")).status, 200);
    assert.equal((await other.request(f.route, f.submission)).status, 400);
    assert.equal((await host.request(f.route, f.submission, "https://not-local.invalid")).status, 403);
    assert.equal((await host.request(f.route, { ...f.submission, graph: {} })).status, 400);
    const res = await host.request(f.route, f.submission); assert.equal(res.status, 202);
    await f.until(f.counts, v => v.prompts === 1);
    assert.equal((await host.request(f.route, f.submission)).status, 202);
    assert.equal((await host.request(f.route, { ...f.submission, request: { ...f.submission.request, parameters: { seed: 43 } } })).status, 409);
    assert.equal((await host.request(f.route, { ...f.submission, taskId: "another" })).status, 409);
    const cancel = await host.request("/api/models/task/fixture-task/cancel", {});
    assert.equal(cancel.status, 202); assert.deepEqual(await cancel.json(), { status: "waiting-only", remoteCancelled: false });
    assert.equal((await f.snapshot(host)).status, "running"); assert.equal(f.counts().releases, 0);
    f.complete();
    const done = await f.until(() => f.snapshot(host), v => v.status === "completed");
    assert.deepEqual(done.target, f.submission.target);
    assert.deepEqual(Buffer.from(await (await host.request("/api/assets/images/" + done.result[0].key)).arrayBuffer()), png);
    assert.deepEqual(f.counts(), { prompts: 1, acquires: 1, releases: 1, downloads: 1, heartbeats: 0 });
    await f.stop(host.child); await f.stop(other.child);
});
test("real host SIGKILL after accepted/no ACK; native startup resumes original receipt and delivers once", { timeout: 20000 }, async t => {
    const f = await fixture(t); f.hold(); const host = await f.start();
    assert.equal((await host.request(f.route, f.submission)).status, 202);
    await f.until(f.counts, v => v.prompts === 1);
    const [file] = (await readdir(f.journal)).filter(n => n.endsWith(".json"));
    const pre = JSON.parse(await readFile(join(f.journal, file), "utf8"));
    assert.equal(pre.attempts[0].state, "intent"); assert.equal(pre.attempts[0].promptId, undefined);
    await f.kill(host.child);
    const restarted = await f.start(); await f.until(f.counts, v => v.heartbeats >= 1);
    assert.equal(f.counts().releases, 0); f.complete();
    const done = await f.until(() => f.snapshot(restarted), v => v.status === "completed");
    assert.deepEqual(done.target, f.submission.target);
    assert.deepEqual(Buffer.from(await (await restarted.request("/api/assets/images/" + done.result[0].key)).arrayBuffer()), png);
    await f.stop(restarted.child);
    const reopened = await f.start();
    assert.equal((await f.snapshot(reopened)).result[0].key, done.result[0].key);
    assert.equal((await reopened.request(f.route, f.submission)).status, 202);
    assert.equal(f.counts().prompts, 1); assert.equal(f.counts().acquires, 1); assert.equal(f.counts().releases, 1); assert.equal(f.counts().downloads, 1);
    await f.stop(reopened.child);
});
test("live lost ACK transfers custody to same worker recovery without resubmission", { timeout: 15000 }, async t => {
    const f = await fixture(t); f.drop(); const host = await f.start();
    assert.equal((await host.request(f.route, f.submission)).status, 202);
    await f.until(f.counts, v => v.heartbeats >= 1);
    assert.equal(f.counts().releases, 0); f.complete();
    await f.until(() => f.snapshot(host), v => v.status === "completed");
    assert.equal(f.counts().prompts, 1); assert.equal(f.counts().acquires, 1); assert.equal(f.counts().releases, 1);
    await f.stop(host.child);
});
test("unverified receipt contract fails before lease and prompt", { timeout: 15000 }, async t => {
    const f = await fixture(t); f.denyContract(); const host = await f.start();
    assert.equal((await host.request(f.route, f.submission)).status, 202);
    const denied = await f.until(() => f.snapshot(host), v => v.status !== "running");
    assert.equal(denied.status, "failed");
    assert.deepEqual(f.counts(), { prompts: 0, acquires: 0, releases: 0, downloads: 0, heartbeats: 0 });
    await f.stop(host.child);
});

test("real host SIGKILL after native asset saved but before task completion; stable asset reused", { timeout: 20000 }, async t => {
    const f = await fixture(t); const host = await f.start(f.workspace, "hold-completion");
    assert.equal((await host.request(f.route, f.submission)).status, 202);
    await f.until(f.counts, v => v.prompts === 1);
    f.complete();
    await f.until(() => host.output, v => v.includes("BEFORE_COMPLETE"));
    const assetDir = join(f.workspace, "assets", "images");
    const original = (await readdir(assetDir)).filter(n => n.endsWith(".json"));
    assert.equal(original.length, 1);
    const assetRecord = JSON.parse(await readFile(join(assetDir, original[0]), "utf8"));
    assert.equal((await f.snapshot(host)).status, "running");
    assert.equal(f.counts().releases, 1);
    await f.kill(host.child);
    const reopened = await f.start();
    const done = await f.until(() => f.snapshot(reopened), v => v.status === "completed");
    assert.equal(done.result[0].key, assetRecord.key);
    assert.deepEqual(done.target, f.submission.target);
    assert.deepEqual((await readdir(assetDir)).filter(n => n.endsWith(".json")), original);
    assert.deepEqual(Buffer.from(await (await reopened.request("/api/assets/images/" + done.result[0].key)).arrayBuffer()), png);
    assert.equal(f.counts().prompts, 1); assert.equal(f.counts().acquires, 1); assert.equal(f.counts().releases, 1); assert.equal(f.counts().downloads, 2);
    await f.stop(reopened.child);
});

test("local single-video result uses the native media collection; default host stays disabled", { timeout: 20000 }, async t => {
    const f = await fixture(t);
    const disabled = await f.start(join(f.dir, "disabled"), "disabled");
    assert.equal((await disabled.request("/health")).status, 200);
    assert.equal((await disabled.request("/api/channels")).status, 200);
    assert.equal((await disabled.request(f.route, f.submission)).status, 400);
    const host = await f.start();
    assert.equal((await host.request(f.route, { ...f.submission, request: { ...f.submission.request, workflowId: "unregistered" } })).status, 400);
    assert.equal((await host.request(f.route, { ...f.submission, request: { ...f.submission.request, workflowId: "fixture-video" } })).status, 202);
    await f.until(f.counts, v => v.prompts === 1);
    f.complete();
    const done = await f.until(() => f.snapshot(host), v => v.status === "completed");
    assert.equal(done.action, "video"); assert.equal(done.result.collection, "media"); assert.equal(done.result.mimeType, "video/mp4");
    assert.deepEqual(Buffer.from(await (await host.request("/api/assets/media/" + done.result.key)).arrayBuffer()), videoBytes);
    assert.equal(f.counts().prompts, 1); assert.equal(f.counts().acquires, 1); assert.equal(f.counts().releases, 1);
    await f.stop(host.child); await f.stop(disabled.child);
});


test("actual Qwen registry descriptor, ordered distinct assets, LoRA and native HTTP result; content revision changes", {timeout:20000}, async t=>{
    const f=await fixture(t);const host=await f.start(f.workspace,"catalog");
    const catalogRoute="/api/models/local-workflow/catalog";
    const read=async()=>{const r=await host.request(catalogRoute);assert.equal(r.status,200);return (await r.json()).catalog as any[]};
    const catalog=await read();assert.deepEqual(catalog.filter(d=>d.id.startsWith("image-qwen21")).map(d=>d.id).sort(),["image-qwen21:edit","image-qwen21:inpaint","image-qwen21:outpaint","image-qwen21:t2i"]);
    const d=catalog.find(d=>d.id==="image-qwen21:inpaint");
    assert.equal(d.resourceState,"ready");assert(d.loras.includes("Qwen21-fixture.safetensors"));assert(!d.loras.includes("other.safetensors"));assert(d.loras.every((name:string)=>/Qwen21|qwen_image_2.1|Qwen-Image-2.1/i.test(name)));
    const png2=maskPng;
    for(const [key,bytes] of [["source",png],["mask",png2]] as const) {
      assert.equal((await fetch(host.origin+"/api/assets/images/"+key,{method:"PUT",headers:{"content-type":"image/png","x-canvas-client-id":"fixture"},body:bytes})).status,200);
    }
    const request={workflowId:d.id,revision:d.revision,parameters:{prompt:"change coat",cfg:2.5,seed:42,loras:[{name:"Qwen21-fixture.safetensors",strength:0.5}]},inputs:[{role:"source",kind:"image",collection:"images",key:"source"},{role:"mask",kind:"image",collection:"images",key:"mask"}]};
    const submit=(req:any)=>host.request(f.route,{...f.submission,request:req});
    assert.equal((await submit({...request,inputs:[...request.inputs].reverse()})).status,400);
    assert.equal((await submit({...request,parameters:{...request.parameters,cfg:999}})).status,400);
    assert.equal((await submit({...request,parameters:{...request.parameters,unknown:1}})).status,400);
    const stale=await submit({...request,revision:"stale"});assert.equal(stale.status,400);assert.equal((await stale.json()).admitted,false);
    assert.equal(f.uploads.length,0);assert.equal(f.counts().prompts,0);
    const response=await submit(request);assert.equal(response.status,202,await response.text());
    await f.until(f.counts,v=>v.prompts===1);
    assert.equal(f.uploads.length,2);assert(f.uploads[0].body.includes(png));assert(f.uploads[1].body.includes(png2));
    // Edit registry after submit. New revision is visible without affecting the frozen task.
    const registryPath=join(f.workflowDir,"registry.json");const registry=JSON.parse(await readFile(registryPath,"utf8"));
    registry.workflows.find((e:any)=>e.id==="image-qwen21").parameters.find((p:any)=>p.key==="cfg").default=3;
    await writeFile(registryPath,JSON.stringify(registry));
    const changed=(await read()).find(x=>x.id===d.id);assert.notEqual(changed.revision,d.revision);assert.equal(changed.parameters.find((p:any)=>p.key==="cfg").default,3);
    f.complete();const done=await f.until(()=>f.snapshot(host),v=>v.status==="completed");assert.deepEqual(done.target,f.submission.target);
    assert.deepEqual(Buffer.from(await(await host.request("/api/assets/images/"+done.result[0].key)).arrayBuffer()),png);
    assert.equal(f.counts().prompts,1);assert.equal(f.counts().releases,1);
    await f.stop(host.child);
});

for(const family of ["Qwen","Krea2","Qwen-outpaint","Qwen-edit","Qwen-t2i","Qwen-mask-export","H3-ref2va","H3-frames","H3-t2v","H3-fast"] as const) test("optional actual browser: native ComfyUI plugin "+family+" parameters, refs, result and re-open", {timeout:process.env.WAR169_LONG_BROWSER_TEST?120000:60000,skip:!process.env.WAR169_BROWSER_TEST||(family==="Krea2"&&!process.env.WAR169_KREA_FIXTURE)||family.startsWith("H3-")&&!process.env.WAR169_H3_FIXTURE}, async t=>{
    const f=await fixture(t);
    const root=fileURLToPath(new URL("../../../../",import.meta.url));
    const pluginDir=join(f.workspace,"plugins","canvas-lab-gateway");
    await mkdir(pluginDir,{recursive:true});
    for(const name of ["package.json","plugin.json","icon.svg","GUIDE.md","dist"])await cp(join(root,"plugins","canvas-lab-gateway",name),join(pluginDir,name),{recursive:true});
    const store=await FsStorage.open(f.workspace);
    const manager=new PluginManager(store);
    const isH3=family.startsWith("H3-");
    const projectId="cs4a-browser-project";
    try {
        await manager.enable("canvas-lab-gateway",true);
        for(const [key,bytes] of [["source",family==="Qwen-mask-export"?paintSource:png],["mask",maskPng]] as const)await store.saveAsset("images",key,Readable.from(bytes),"image/png","fixture");
        if(isH3){
            await store.saveAsset("media","video",Readable.from(f.h3Media!),"video/mp4","fixture");
            await store.saveAsset("media","audio",Readable.from(f.h3Audio!),"audio/wav","fixture");
        }
        const date=new Date().toISOString();
        await store.save("projects",projectId,{schemaVersion:1,id:projectId,title:"CS4a Browser",createdAt:date,updatedAt:date,nodes:[
            {id:"workflow",type:"canvas-lab-gateway:workflow",title:"ComfyUI 工作流",position:{x:590,y:100},width:260,height:150,metadata:{}},
            ...[["source","原图"],["mask","黑白蒙版"]].map(([id,title],i)=>({id,type:"image",title,position:{x:240,y:100+i*200},width:160,height:150,metadata:{storageKey:id,mimeType:"image/png",naturalWidth:family==="Qwen-mask-export"&&id==="source"?256:2,naturalHeight:family==="Qwen-mask-export"&&id==="source"?256:2,status:"success"}}))
            ,...(isH3?[{id:"video",type:"video",title:"参考视频",position:{x:240,y:500},width:160,height:120,metadata:{storageKey:"video",mimeType:"video/mp4",naturalWidth:64,naturalHeight:64,durationMs:2000,status:"success"}},{id:"audio",type:"audio",title:"参考音频",position:{x:240,y:700},width:160,height:100,metadata:{storageKey:"audio",mimeType:"audio/wav",durationMs:2000,status:"success"}}]:[])
        ],connections:[]},"fixture");
    }finally{await manager.close();await store.close()}
    const host=await f.start(f.workspace,"catalog-ui");
    const {chromium}=createRequire(import.meta.url)(process.env.WAR169_PLAYWRIGHT!);
    const browser=await chromium.launch({headless:true,executablePath:process.env.WAR169_CHROMIUM,args:["--disable-gpu","--disable-background-networking","--no-first-run","--disable-sync","--use-gl=angle","--use-angle=swiftshader"]});
    try{
        const context=await browser.newContext({viewport:{width:1440,height:1000}});
        await context.route("**/*",(r:any)=>{const u=new URL(r.request().url());return u.origin===host.origin||["blob:","data:","about:"].includes(u.protocol)?r.continue():r.abort()});
        const page=await context.newPage();
        page.setDefaultTimeout(12000);
        page.on("pageerror",(e:Error)=>console.log("PAGEERROR",e.message));
        await page.goto(host.origin+"/canvas/"+projectId);
        const open=async()=>{await page.locator('[data-node-id="workflow"]').waitFor();await page.locator('[data-node-id="workflow"]').dblclick();await page.getByLabel("ComfyUI 工作流",{exact:true}).waitFor()};
        if(isH3){
            await open();
            const mode=family.slice(3);
            await page.getByLabel("ComfyUI 工作流",{exact:true}).selectOption(mode==="fast"?"h3-fast-v1":"video-h3-"+mode+"-novdn");
            await page.getByLabel("prompt",{exact:true}).fill(mode==="fast"?fastPrompt:"test H3");
            await page.getByLabel("width",{exact:true}).fill(mode==="fast"?"1024":"768");
            await page.getByLabel("height",{exact:true}).fill(mode==="fast"?"576":"512");
            if(mode==="fast")await page.getByLabel("length",{exact:true}).fill("192");
            await page.getByLabel("seed",{exact:true}).fill("42");
            const add=async(role:string,id:string)=>{
                const select=page.getByLabel(role,{exact:true});
                await select.selectOption(id);
                await select.locator("..").getByRole("button",{name:"添加",exact:true}).click();
            };
            if(mode==="fast"){await add("reference","source");await add("reference","mask")}
            if(mode==="frames"){await add("first","source");await add("last","mask")}
            if(mode==="ref2va"){await add("reference","source");await add("video","video");await add("audio","audio")}
        }else if(family==="Krea2"){
            const sidebar=page.getByRole("button",{name:"ComfyUI",exact:true});
            await page.locator('[data-node-id="workflow"]').waitFor();
            if(!await sidebar.count()){
                const expand=page.getByRole("button",{name:"展开面板",exact:true});
                if(await expand.count())await expand.first().click();
            }
            await sidebar.click();
            await page.getByRole("button",{name:"导入",exact:true}).click();
            await page.getByText("工作流已保存",{exact:true}).waitFor();
            const source=join(f.sources,"Krea2-fourview.json");
            const raw=await readFile(source,"utf8");
            await writeFile(source,raw.replace("215782529644523","215782529644524"));
            await page.getByRole("button",{name:"刷新 ComfyUI 目录",exact:true}).click();
            await page.getByText("Krea2-fourview · 源已变化",{exact:true}).click();
            await page.getByRole("button",{name:"同步来源",exact:true}).click();
            await page.getByText("Krea2-fourview · 源一致",{exact:true}).waitFor();
            const d=(await(await host.request("/api/models/local-workflow/catalog")).json()).catalog.find((x:any)=>x.id.startsWith("free:"));
            assert(d);
            await sidebar.click();
            await open();
            await page.getByLabel("ComfyUI 工作流",{exact:true}).selectOption(d.id);
            await page.getByLabel("119.prompt",{exact:true}).fill("four view test");
            await page.getByLabel("53.steps",{exact:true}).fill("12");
            await page.getByLabel("135.width",{exact:true}).fill("1280");
            assert.equal(await page.getByLabel("123.width",{exact:true}).inputValue(),"1024");
            await page.getByLabel("image-1",{exact:true}).selectOption("source");
            await page.getByRole("button",{name:"添加",exact:true}).click();
        }else if(["Qwen-outpaint","Qwen-edit","Qwen-t2i"].includes(family)){
            await open();
            const mode=family.slice(5);
            await page.getByLabel("ComfyUI 工作流",{exact:true}).selectOption("image-qwen21:"+mode);
            await page.getByLabel("prompt",{exact:true}).fill(mode==="edit"?"修改图1，参考图2":"test");
            await page.getByLabel("seed",{exact:true}).fill("42");
            if(mode==="t2i"){
                await page.getByLabel("width",{exact:true}).fill("768");
                await page.getByLabel("height",{exact:true}).fill("1024");
            }else{
                await page.getByLabel("source",{exact:true}).selectOption("source");
                await page.getByRole("button",{name:"添加",exact:true}).first().click();
                if(mode==="outpaint"){
                    await page.getByLabel("right",{exact:true}).fill("64");
                    await page.getByLabel("bottom",{exact:true}).fill("32");
                    await page.waitForFunction(()=>document.querySelector<HTMLInputElement>('[aria-label="outpaintWidth"]')?.value==="66");
                    assert.equal(await page.getByLabel("outpaintHeight",{exact:true}).inputValue(),"34");
                    // Distortion guard must prevent submission.
                    await page.getByLabel("outpaintHeight",{exact:true}).fill("80");
                    await page.getByRole("button",{name:"执行本地工作流",exact:true}).click();
                    await page.getByText("Error: 最终尺寸需保持扩展后比例，避免拉伸",{exact:true}).waitFor();
                    assert.equal(f.counts().prompts,0);
                    await page.getByRole("button",{name:"输出尺寸跟随扩展画布",exact:true}).click();
                }else{
                    await page.getByLabel("reference",{exact:true}).selectOption("mask");
                    await page.getByRole("button",{name:"添加",exact:true}).last().click();
                }
            }
        }else{
        let maskId="mask";
        if(family==="Qwen-mask-export"){
            await page.locator('[data-node-id="source"]').click();
            await page.waitForTimeout(500);
            console.log("TOOLBAR",await page.locator('[data-node-toolbar]').evaluateAll(es=>es.map(e=>({node:e.getAttribute("data-node-toolbar"),actions:[...e.querySelectorAll("button")].map(b=>[b.getAttribute("data-canvas-action"),b.getAttribute("aria-label")])}))));
            await page.getByRole("button",{name:"添加蒙版遮罩后局部修改",exact:true}).click();
            const dialog=page.getByRole("dialog");
            await dialog.getByRole("button",{name:"导出黑白蒙版",exact:true}).waitFor();
            const paint=dialog.locator("canvas.cursor-none");
            if(!await paint.count())await dialog.getByRole("button",{name:"加载图片预览",exact:true}).click();
            await paint.waitFor();
            const r=await paint.boundingBox();assert(r);
            await page.mouse.move(r.x+r.width*0.25,r.y+r.height*0.25);
            await page.mouse.down();await page.mouse.move(r.x+r.width*0.45,r.y+r.height*0.35,{steps:5});await page.mouse.up();
            await dialog.getByRole("button",{name:"导出黑白蒙版",exact:true}).click();
            const data=await f.until(async()=>{const r=await host.request("/api/storage/projects/"+projectId);return r.json()},v=>v.value?.nodes?.some((n:any)=>n.metadata?.maskSourceKey==="source"));
            const mask=data.value.nodes.find((n:any)=>n.metadata?.maskSourceKey==="source");
            maskId=mask.id;
            assert.equal(mask.metadata.naturalWidth,256);assert.equal(mask.metadata.naturalHeight,256);
            const stats=await page.evaluate(async(key:string)=>{
                const b=await createImageBitmap(await(await fetch("/api/assets/images/"+encodeURIComponent(key))).blob());
                const c=document.createElement("canvas");c.width=b.width;c.height=b.height;
                const ctx=c.getContext("2d")!;ctx.drawImage(b,0,0);b.close();const p=ctx.getImageData(0,0,c.width,c.height).data;
                let white=0,black=0,other=0;for(let i=0;i<p.length;i+=4){if(p[i]===255&&p[i+1]===255&&p[i+2]===255&&p[i+3]===255)white++;else if(p[i]===0&&p[i+1]===0&&p[i+2]===0&&p[i+3]===255)black++;else other++}
                return {white,black,other};
            },mask.metadata.storageKey);
            assert(stats.white>0&&stats.black>0&&stats.other===0,JSON.stringify(stats));
            console.log("MASK_PIXELS",JSON.stringify(stats));
            assert.equal(f.counts().prompts,0);
        }
        await open();
        await page.getByLabel("ComfyUI 工作流",{exact:true}).selectOption("image-qwen21:inpaint");
        await page.getByLabel("prompt",{exact:true}).fill("change coat");
        await page.getByLabel("cfg",{exact:true}).fill("2.5");
        await page.getByLabel("seed",{exact:true}).fill("42");
        await page.getByLabel("source",{exact:true}).selectOption("source");
        await page.getByRole("button",{name:"添加",exact:true}).first().click();
        await page.getByLabel("mask",{exact:true}).selectOption(family==="Qwen-mask-export"?"mask":maskId);
        await page.getByRole("button",{name:"添加",exact:true}).last().click();
        if(family==="Qwen-mask-export"){
            // A 2x2 mask cannot edit the 256x256 original.
            await page.getByRole("button",{name:"执行本地工作流",exact:true}).click();
            await page.getByText("Error: 黑白蒙版尺寸必须与原图一致",{exact:true}).waitFor();
            assert.equal(f.counts().prompts,0);
            await page.getByRole("button",{name:"移除",exact:true}).last().click();
            await page.getByLabel("mask",{exact:true}).selectOption(maskId);
            await page.getByRole("button",{name:"添加",exact:true}).last().click();
        }
        const lora=page.getByLabel("Qwen21-fixture.safetensors",{exact:false});
        await lora.scrollIntoViewIfNeeded();
        console.log("LORA_GEOMETRY",await lora.evaluate((e:HTMLElement)=>{let p:HTMLElement|null=e;const data=[];while(p&&data.length<10){const r=p.getBoundingClientRect(),s=getComputedStyle(p);data.push({tag:p.tagName,cls:p.className,rect:[r.x,r.y,r.width,r.height],scroll:[p.scrollTop,p.scrollHeight,p.clientHeight],overflow:[s.overflowX,s.overflowY],position:s.position,transform:s.transform});p=p.parentElement;}return data;}));
        if(process.env.WAR169_BROWSER_EVIDENCE)await page.screenshot({path:join(process.env.WAR169_BROWSER_EVIDENCE,"browser-"+family+"-layout.png")});
        await lora.check();
        }
        await page.getByRole("button",{name:"执行本地工作流",exact:true}).click();
        await f.until(f.counts,v=>v.prompts===1);
        if(process.env.WAR169_LONG_BROWSER_TEST){
            // Hold the original task beyond the former 120×500ms cap.
            await new Promise(resolve=>setTimeout(resolve,70000));
            assert.equal(f.counts().prompts,1);
            console.log("LONG_TASK_STILL_SINGLE_SUBMIT",70000);
        }
        f.complete();
        await page.getByRole("button",{name:"插入原生素材节点",exact:true}).waitFor();
        if(isH3){
            const player=page.getByLabel("ComfyUI 视频结果",{exact:true});
            await player.waitFor();
            await page.waitForFunction(()=>{const v=document.querySelector<HTMLVideoElement>('video[aria-label="ComfyUI 视频结果"]');return v&&v.videoWidth===64&&v.videoHeight===64&&v.duration>1.9});
            await player.evaluate(async(v:HTMLVideoElement)=>{v.muted=true;await v.play()});
            await page.waitForFunction(()=>{const v=document.querySelector<HTMLVideoElement>('video[aria-label="ComfyUI 视频结果"]');return v&&v.currentTime>0.2});
            await player.evaluate((v:HTMLVideoElement)=>v.pause());
        }else{
            const img=page.getByAltText("ComfyUI 图片结果");
            await img.waitFor();await page.waitForFunction(()=>{const e=document.querySelector('img[alt="ComfyUI 图片结果"]') as HTMLImageElement|null;return e?.complete&&e.naturalWidth===2});
        }
        if(process.env.WAR169_BROWSER_EVIDENCE)await page.screenshot({path:join(process.env.WAR169_BROWSER_EVIDENCE,"browser-"+family+"-result.png")});
        await page.getByRole("button",{name:"插入原生素材节点",exact:true}).click();
        const expected=isH3?6:family==="Qwen-mask-export"?5:4;
        await f.until(()=>page.locator("[data-node-id]").count(),n=>n===expected);
        const persisted=await f.until(async()=>{const r=await host.request("/api/storage/projects/"+projectId);return r.json()},v=>v.value?.nodes?.length===expected);
        const resultKey=persisted.value.nodes.find((n:any)=>n.id==="workflow").metadata.localWorkflowRun.asset.key;
        assert(persisted.value.nodes.some((n:any)=>n.id!=="workflow"&&n.type===(isH3?"video":"image")&&n.metadata.storageKey===resultKey));
        await page.reload();
        if(isH3)await page.getByLabel("ComfyUI 视频结果",{exact:true}).waitFor();
        else await page.getByAltText("ComfyUI 图片结果").waitFor();
        await f.until(()=>page.locator("[data-node-id]").count(),n=>n===expected);
        assert.equal(f.counts().prompts,1);assert.equal(f.counts().acquires,1);assert.equal(f.counts().releases,1);
        console.log("BROWSER_"+family+"_NATIVE_PASS",JSON.stringify({projectId,...f.counts(),uploads:f.uploads.length}));
    }finally{await browser.close()}
    await f.stop(host.child);
});

test("catalog shares concurrent reads, exposes timeout diagnostics, and resolves against fresh resources", {timeout:15000}, async t=>{
    const f=await fixture(t);
    const storage=await FsStorage.open(f.workspace);
    try{
        let calls=0, offline=false;
        const catalog=createWorkflowCatalog({directory:f.workflowDir,objectInfo:async()=>{
            calls++;await sleep(100);
            if(offline)throw new DOMException("timeout","TimeoutError");
            return f.info;
        }});
        const [a,b]=await Promise.all([catalog.list(),catalog.list()]);
        assert.equal(calls,1);assert.deepEqual(a,b);
        const d=a.find(x=>x.id==="image-qwen21:t2i")!;
        assert.equal(d.resourceState,"ready");
        offline=true;
        const c=await catalog.list();assert.equal(calls,2);
        assert.equal(c.length,a.length);
        assert.equal(c.find(x=>x.id===d.id)!.resourceState,"unknown");
        assert.match(c.find(x=>x.id===d.id)!.missingResources.join(";"),/超时/);
        await assert.rejects(()=>catalog.resolve({workflowId:d.id,revision:d.revision,parameters:{prompt:"test",seed:42},inputs:[]},{runId:randomUUID(),storage}),/超时/);
        assert.equal(calls,3);
        offline=false;
        assert.equal((await catalog.list()).find(x=>x.id===d.id)!.resourceState,"ready");
        assert.equal(calls,4);
    }finally{await storage.close()}
});

test("Qwen plan variants and an added registry parameter require no new panel code; missing resources block", {timeout:15000}, async t=>{
    const f=await fixture(t);
    const storage=await FsStorage.open(f.workspace);
    try {
    const catalog=createWorkflowCatalog({directory:f.workflowDir,objectInfo:async()=>f.info});
    const list=await catalog.list();
    const t2i=list.find(d=>d.id.endsWith(":t2i"))!,edit=list.find(d=>d.id.endsWith(":edit"))!;
    const context={runId:randomUUID(),storage};
    const text=await catalog.resolve({workflowId:t2i.id,revision:t2i.revision,parameters:{prompt:"test",seed:42,width:768,height:1024},inputs:[]},context);
    assert.equal(text.graph["13"].inputs.width,768);assert.equal(text.graph["13"].inputs.height,1024);assert.deepEqual(text.graph["10"].inputs.latent_image,["14",0]);
    for(const [key,bytes] of [["source",png],["ref",maskPng]] as const)await storage.saveAsset("images",key,Readable.from(bytes),"image/png","fixture");
    const multi=await catalog.resolve({workflowId:edit.id,revision:edit.revision,parameters:{prompt:"修改图1，参考图2",seed:42},inputs:[{kind:"image",role:"source",collection:"images",key:"source"},{kind:"image",role:"reference",collection:"images",key:"ref"}]},context);
    const link1=multi.graph["5"].inputs["images.image_1"] as string[],link2=multi.graph["5"].inputs["images.image_2"] as string[];
    assert.equal(multi.graph[link1[0]].inputs.image,multi.uploads![1].filename);assert.equal(multi.graph[link2[0]].inputs.image,multi.uploads![0].filename);
    assert.match(String(multi.graph["5"].inputs.prompt),/修改图片2，参考图片1/);
    const file=join(f.workflowDir,"registry.json"),reg=JSON.parse(await readFile(file,"utf8"));
    const inpaint=reg.workflows.find((w:any)=>w.id==="image-qwen21").variants.inpaint;
    inpaint.bindings.expand={node:"4",input:"mask_expand_pixels",from:"params.expand",default:32};
    await writeFile(file,JSON.stringify(reg));
    const fresh=(await catalog.list()).find(d=>d.id.endsWith(":inpaint"))!;
    assert(fresh.parameters.some(p=>p.key==="expand"&&p.type==="number"&&p.default===32));
    const req={workflowId:fresh.id,revision:fresh.revision,parameters:{prompt:"test",seed:42,expand:64},inputs:[{kind:"image" as const,role:"source",collection:"images" as const,key:"source"},{kind:"image" as const,role:"mask",collection:"images" as const,key:"ref"}]};
    const changed=await catalog.resolve(req,context);
    assert.equal(changed.graph["4"].inputs.mask_expand_pixels,64);
    const opts=f.info.UNETLoader.input.required.unet_name[0];opts.splice(0,opts.length);
    const missing=(await catalog.list()).find(d=>d.id===fresh.id)!;
    assert.equal(missing.resourceState,"missing");
    await assert.rejects(()=>catalog.resolve(req,context),/缺少工作流资源/);
    const offline=createWorkflowCatalog({directory:f.workflowDir,objectInfo:async()=>{throw Error("offline")}});
    assert.equal((await offline.list()).find(d=>d.id===fresh.id)!.resourceState,"unknown");
    await assert.rejects(()=>offline.resolve(req,context),/资源状态未知/);
    } finally { await storage.close(); }
});

test("actual Krea2 UI source import/sync, native single-output graph execution and restart", {timeout:25000,skip:!process.env.WAR169_KREA_FIXTURE}, async t=>{
    const f=await fixture(t), host=await f.start(f.workspace,"catalog");
    const list=async(h=host)=>{const r=await h.request("/api/models/local-workflow/catalog");assert.equal(r.status,200);return r.json()};
    const manage=async(body:any,h=host)=>{const r=await h.request("/api/models/local-workflow/manage",body);assert.equal(r.status,200,await r.clone().text());return r.json()};
    const source="Krea2-fourview.json",file=join(f.sources,source);
    assert((await list()).management.sources.some((s:any)=>s.relative===source&&s.format==="ui"));
    assert.equal((await host.request("/api/models/local-workflow/manage",{op:"import",source:"../workflows/registry.json"})).status,400);
    const imported=await manage({op:"import",source});
    assert.equal(imported.changed,true);
    const again=await manage({op:"import",source});
    assert.equal(again.id,imported.id);assert.equal(again.changed,false);
    const catalog=await list();
    const id="free:"+imported.id,d=catalog.catalog.find((x:any)=>x.id===id);
    assert(d,JSON.stringify(catalog.management));
    assert.equal(d.resourceState,"ready",JSON.stringify(d.missingResources));
    assert(d.parameters.some((p:any)=>p.key==="123.width"&&p.default===1024));
    assert(d.parameters.some((p:any)=>p.key==="135.width"&&p.default===1536));
    assert(d.parameters.some((p:any)=>p.key==="53.steps"&&p.default===10));
    assert.equal(d.output.nodeId,"29");
    assert.deepEqual(d.inputs.map((r:any)=>r.role),["image-1"]);
    assert.equal((await manage({op:"sync",id:imported.id})).changed,false);
    // Change only source bytes, with same size and restored mtime; digest detects it.
    const old=await readFile(file,"utf8"),st=await stat(file);
    const next=old.replace("215782529644523","215782529644524");
    assert.notEqual(next,old);assert.equal(next.length,old.length);
    await writeFile(file,next);await utimes(file,st.atime,st.mtime);
    const stale=await list();assert(stale.management.imported[0].sourceChanged);assert.equal(stale.catalog.find((x:any)=>x.id===id).resourceState,"missing");
    const sync=await manage({op:"sync",id:imported.id});assert.equal(sync.changed,true);
    const fresh=(await list()).catalog.find((x:any)=>x.id===id);
    assert.notEqual(fresh.revision,d.revision);
    assert.equal(fresh.parameters.find((p:any)=>p.key==="53.seed").default,215782529644524);
    assert.equal((await fetch(host.origin+"/api/assets/images/source",{method:"PUT",headers:{"content-type":"image/png","x-canvas-client-id":"fixture"},body:png})).status,200);
    const request={workflowId:id,revision:fresh.revision,parameters:{"119.prompt":"four view test","53.steps":12,"135.width":1280},inputs:[{kind:"image",role:"image-1",collection:"images",key:"source"}]};
    const staleSubmit=await host.request(f.route,{...f.submission,request:{...request,revision:d.revision}});assert.equal(staleSubmit.status,400);
    const res=await host.request(f.route,{...f.submission,request});assert.equal(res.status,202,await res.clone().text());
    await f.until(f.counts,v=>v.prompts===1);f.complete();
    const done=await f.until(()=>f.snapshot(host),v=>v.status==="completed");
    assert.equal(done.result[0].collection,"images");
    assert.deepEqual(Buffer.from(await(await host.request("/api/assets/images/"+done.result[0].key)).arrayBuffer()),png);
    await f.stop(host.child);
    const reopened=await f.start(f.workspace,"catalog");
    assert.equal((await list(reopened)).catalog.find((x:any)=>x.id===id).revision,fresh.revision);
    assert.equal((await f.snapshot(reopened)).result[0].key,done.result[0].key);
    assert.deepEqual(f.counts(),{prompts:1,acquires:1,releases:1,downloads:1,heartbeats:0});
    console.log("KREA_UI_NATIVE_PASS",JSON.stringify({fields:fresh.parameters.length,refs:fresh.inputs.length,...f.counts()}));
    await f.stop(reopened.child);
});

test("API-format free workflow import keeps registered bindings, rejects multiple outputs and retains saved source", {timeout:15000}, async t=>{
    const f=await fixture(t);
    const graph={"1":{class_type:"LoadImage",inputs:{image:"old.png"}},"2":{class_type:"ImageScale",inputs:{image:["1",0],width:512,height:768}},"3":{class_type:"SaveImage",inputs:{images:["2",0],filename_prefix:"test"}}};
    f.info.ImageScale={input:{required:{width:["INT",{min:64,max:4096}],height:["INT",{min:64,max:4096}]}}};
    await writeFile(join(f.sources,"resize.json"),JSON.stringify(graph));
    await writeFile(join(f.sources,"unsupported.json"),JSON.stringify({...graph,"4":{...graph["3"]}}));
    const catalog=createWorkflowCatalog({directory:f.workflowDir,objectInfo:async()=>f.info,free:{sourceDirectory:f.sources,dataDirectory:join(f.dir,"free-data")}});
    const imported=await catalog.manage({op:"import",source:"resize.json"});
    const unsupported=await catalog.manage({op:"import",source:"unsupported.json"});
    const descriptors=await catalog.list();
    const d=descriptors.find(x=>x.id==="free:"+imported.id)!;
    assert.equal(d.resourceState,"ready");assert(!descriptors.some(x=>x.id==="free:"+unsupported.id));
    assert((await catalog.management()).imported.some(x=>x.id===unsupported.id));
    const storage=await FsStorage.open(f.workspace);
    try{
        await storage.saveAsset("images","ref",Readable.from(png),"image/png","fixture");
        const request={workflowId:d.id,revision:d.revision,parameters:{"2.width":1024},inputs:[{role:"image-1",kind:"image" as const,collection:"images" as const,key:"ref"}]};
        const p=await catalog.resolve(request,{storage,runId:randomUUID()});
        assert.equal(p.graph["2"].inputs.width,1024);assert.equal(p.graph["2"].inputs.height,768);assert.equal(p.graph["1"].inputs.image,p.uploads![0].filename);
        await assert.rejects(()=>catalog.resolve({...request,parameters:{"2.width":9999}},{storage,runId:randomUUID()}),/数值参数无效/);
        await writeFile(join(f.sources,"resize.json"),"invalid");
        await assert.rejects(()=>catalog.manage({op:"sync",id:imported.id}));
        assert.equal((await catalog.list()).find(x=>x.id===d.id)?.revision,d.revision);
        assert.equal((await catalog.list()).find(x=>x.id===d.id)?.resourceState,"missing");
    }finally{await storage.close()}
});

for(const mode of ["t2v","first","last","both","ref2va"])test("H3 native HTTP "+mode+" with real synthetic video delivery",{timeout:30000,skip:!process.env.WAR169_H3_FIXTURE},async t=>{
    const f=await fixture(t),host=await f.start(f.workspace,"catalog");
    const catalog=(await(await host.request("/api/models/local-workflow/catalog")).json()).catalog;
    const id="video-h3-"+(["first","last","both"].includes(mode)?"frames":mode)+"-novdn";
    const d=catalog.find((d:any)=>d.id===id);assert(d);assert.equal(d.resourceState,"ready",JSON.stringify(d.missingResources));
    for(const [collection,key,mime,bytes] of [["images","first","image/png",png],["images","last","image/png",maskPng],["media","video","video/mp4",f.h3Media!],["media","audio","audio/wav",f.h3Audio!]] as const)assert.equal((await fetch(host.origin+"/api/assets/"+collection+"/"+key,{method:"PUT",headers:{"content-type":mime,"x-canvas-client-id":"fixture"},body:bytes})).status,200);
    const image=(role:string,key:string)=>({role,kind:"image",collection:"images",key});
    const inputs=mode==="t2v"?[]:mode==="first"?[image("first","first")]:mode==="last"?[image("last","last")]:mode==="both"?[image("first","first"),image("last","last")]:[image("reference","first"),{role:"video",kind:"video",collection:"media",key:"video"},{role:"audio",kind:"audio",collection:"media",key:"audio"}];
    const request={workflowId:id,revision:d.revision,parameters:{prompt:"test H3",width:768,height:512,seconds:5,seed:42},inputs};
    const submit=(request:any)=>host.request(f.route,{...f.submission,request});
    assert.equal((await submit({...request,parameters:{...request.parameters,seconds:16}})).status,400);
    assert.equal((await submit({...request,inputs:[{role:"audio",kind:"audio",collection:"media",key:"video"}]})).status,400);
    if(mode!=="t2v")assert.equal((await submit({...request,inputs:[]})).status,400);
    if(mode==="ref2va"){
        assert.equal((await fetch(host.origin+"/api/assets/media/bad-video",{method:"PUT",headers:{"content-type":"video/mp4","x-canvas-client-id":"fixture"},body:Buffer.from("invalid")})).status,200);
        const invalid=await submit({...request,inputs:inputs.map(x=>x.kind==="video"?{...x,key:"bad-video"}:x)});
        assert.equal(invalid.status,400);assert.equal((await invalid.json()).admitted,false);
        assert.equal((await submit({...request,inputs:[...inputs,...inputs]})).status,400);
    }
    assert.equal(f.counts().prompts,0);assert.equal(f.uploads.length,0);
    const res=await submit(request);assert.equal(res.status,202,await res.clone().text());
    await f.until(f.counts,v=>v.prompts===1);f.complete();
    const done=await f.until(()=>f.snapshot(host),v=>v.status==="completed");
    assert.equal(done.result.collection,"media");assert.equal(done.result.mimeType,"video/mp4");
    const bytes=Buffer.from(await(await host.request("/api/assets/media/"+done.result.key)).arrayBuffer());
    assert.notDeepEqual(bytes,f.h3Media);assert(bytes.length>100);
    const output=join(process.env.WAR169_H3_FIXTURE!,"delivery-"+mode+".mp4");await writeFile(output,bytes,{flag:"wx"});
    assert.equal(f.counts().prompts,1);assert.equal(f.counts().releases,1);
    console.log("H3_HTTP_PASS",mode,JSON.stringify({...f.counts(),uploads:f.uploads.length,bytes:bytes.length}));
    await f.stop(host.child);
});

test("fixed H3 shared definition, ordered reference binding, exact model checks and immutable version", {timeout:15000},async t=>{
    const f=await fixture(t),catalog=createWorkflowCatalog({directory:f.workflowDir,objectInfo:async()=>f.info});
    const d=(await catalog.list()).find(x=>x.id==="h3-fast-v1")!;
    assert(d);assert.equal(d.resourceState,"ready");assert.deepEqual(d.output,{kind:"video",nodeId:"17",field:"images"});
    assert.equal(d.parameters.find(p=>p.key==="length")?.default,121);
    const storage=await FsStorage.open(f.workspace);
    try{
        await storage.saveAsset("images","a",Readable.from(png),"image/png","fixture");await storage.saveAsset("images","b",Readable.from(maskPng),"image/png","fixture");
        const req={workflowId:d.id,revision:d.revision,parameters:{prompt:fastPrompt,width:1024,height:576,length:192,seed:42},inputs:["a","b"].map(key=>({role:"reference",kind:"image" as const,collection:"images" as const,key}))};
        const context={storage,runId:randomUUID()};
        const plan=await catalog.resolve(req,context);
        const vertical=await catalog.resolve({...req,parameters:{...req.parameters,width:736,height:1344,length:141}},context);
        assert.equal(vertical.graph["9"].inputs.width,736);assert.equal(vertical.graph["9"].inputs.height,1344);
        await assert.rejects(()=>catalog.resolve({...req,parameters:{...req.parameters,width:1536,height:1536}},context),/像素数/);
        assert.equal(plan.graph["9"].inputs.length,192);assert.equal(plan.graph["12"].inputs.noise_seed,42);assert.equal(plan.graph["6"].inputs.strength_model,1);assert.equal(plan.graph["19"].inputs.sigmas.split(",").length,9);
        assert.deepEqual(plan.graph["16"].inputs.audio,["18",0]);assert.deepEqual(plan.graph["9"].inputs["ref_images.ref_image_0"],["ref_0",0]);assert.equal(plan.graph.ref_0.inputs.image,plan.uploads![0].filename);
        assert.equal(plan.graph.ref_1.inputs.image,plan.uploads![1].filename);
        assert.equal((await catalog.resolve({...req,parameters:{...req.parameters,prompt:"ordinary prompt"}},context)).graph["9"].inputs.prompt,"ordinary prompt");
        await catalog.resolve({...req,parameters:{...req.parameters,prompt:fastPrompt.replace("<Picture 2>","scene")}},context);
        for(const params of [{length:95},{width:2048},{width:1025},{seed:9007199254740992},{steps:9},{length:121.5}]){
            await assert.rejects(()=>catalog.resolve({...req,parameters:{...req.parameters,...params}},context));
        }
        const old=f.info.LoraLoaderModelOnly.input.required.lora_name[0];
        f.info.LoraLoaderModelOnly.input.required.lora_name[0]=[];
        assert.equal((await catalog.list()).find(x=>x.id===d.id)?.resourceState,"missing");
        await assert.rejects(()=>catalog.resolve(req,context),/缺少工作流资源/);
        f.info.LoraLoaderModelOnly.input.required.lora_name[0]=old;
        const graph=join(f.workflowDir,"fixed","h3-fast-v1.api.json");
        await writeFile(graph,(await readFile(graph,"utf8"))+" ");
        await assert.rejects(()=>catalog.resolve(req,context),/来源哈希/);
    }finally{await storage.close()}
});
test("native registration publishes only two workflows; dynamic fixed fields and disabled and invalid entries stay isolated", {timeout:15000}, async t=>{
    const f=await fixture(t);
    const storage=await FsStorage.open(f.workspace);
    const catalog=createWorkflowCatalog({directory:f.workflowDir,objectInfo:async()=>f.info});
    try{
        const list=await catalog.list();
        assert.deepEqual(list.filter(d=>d.nativeGeneration?.enabled).map(d=>[d.id,d.nativeGeneration?.kind]),[["image-qwen21:t2i","image"],["h3-fast-v1","video"]]);
        const q=list.find(d=>d.id==="image-qwen21:t2i")!,h=list.find(d=>d.id==="h3-fast-v1")!;
        assert.equal(q.parameters.find(p=>p.key==="resolution")?.label,"基础分辨率");
        assert.equal(q.parameters.find(p=>p.key==="steps")?.default,8);
        assert.equal(q.parameters.find(p=>p.key==="seed")?.default,undefined);
        assert.deepEqual(h.inputs.map(r=>[r.kind,r.min,r.max]),[["image",0,9],["video",0,3],["audio",0,3]]);
        const ctx={storage,runId:randomUUID()};
        const prompt=fastPrompt.replace("<Picture 1>","subject").replace("<Picture 2>","scene");
        const request={entryPoint:"native" as const,workflowId:h.id,revision:h.revision,parameters:{prompt},inputs:[]};
        await catalog.resolve(request,ctx);
        await assert.rejects(()=>catalog.resolve({...request,parameters:{prompt:fastPrompt}},ctx),/越界/);
        const file=join(f.workflowDir,"fixed","h3-fast-v1.json");
        const def=JSON.parse(await readFile(file,"utf8"));
        def.parameters.shift={type:"number",default:12,minimum:8,maximum:16,multipleOf:0.5,target:["5","shift_video"]};
        def.parameters.length.default=144;def.parameters.length.maximum=200;
        await writeFile(file,JSON.stringify(def));
        const current=(await catalog.list()).find(d=>d.id===h.id)!;
        assert.notEqual(current.revision,h.revision);
        assert.equal(current.parameters.find(p=>p.key==="shift")?.default,12);
        assert.equal(current.parameters.find(p=>p.key==="length")?.default,144);
        assert.equal(current.parameters.find(p=>p.key==="length")?.max,200);
        await assert.rejects(()=>catalog.resolve(request,ctx),/版本已变化/);
        const updated={...request,revision:current.revision,parameters:{prompt,shift:13.5}};
        const plan=await catalog.resolve(updated,ctx);
        assert.equal(plan.graph["5"].inputs.shift_video,13.5);
        assert.equal(plan.graph["9"].inputs.length,144);
        await assert.rejects(()=>catalog.resolve({...updated,parameters:{prompt,shift:17}},ctx),/数值参数无效/);
        def.nativeGeneration.enabled=false;
        await writeFile(file,JSON.stringify(def));
        const disabled=(await catalog.list()).find(d=>d.id===h.id)!;
        assert.equal(disabled.nativeGeneration?.enabled,false);
        assert.equal(disabled.resourceState,"ready");
        const stopped={...updated,revision:disabled.revision};
        await assert.rejects(()=>catalog.resolve(stopped,ctx),/未启用原生/);
        const {entryPoint,...pluginRequest}=stopped;
        await catalog.resolve(pluginRequest,ctx);
        def.parameters.shift.target=["16","fps"];
        await writeFile(file,JSON.stringify(def));
        const corrupt=await catalog.list();
        assert.equal(corrupt.find(d=>d.id===q.id)?.resourceState,"ready");
        const bad=corrupt.find(d=>d.id===h.id)!;
        assert.equal(bad.resourceState,"unknown");assert.match(bad.configurationError??"",/帧率/);
        await assert.rejects(()=>catalog.resolve(stopped,ctx),/帧率/);
    }finally{await storage.close()}
});

test("fixed H3 SaveVideo native HTTP delivery and restart", {timeout:30000,skip:!process.env.WAR169_H3_FIXTURE},async t=>{
    const f=await fixture(t),host=await f.start(f.workspace,"catalog");
    const d=(await(await host.request("/api/models/local-workflow/catalog")).json()).catalog.find((x:any)=>x.id==="h3-fast-v1");
    assert.equal(d.resourceState,"ready");
    for(const [key,bytes] of [["a",png],["b",maskPng]] as const)assert.equal((await fetch(host.origin+"/api/assets/images/"+key,{method:"PUT",headers:{"content-type":"image/png","x-canvas-client-id":"fixture"},body:bytes})).status,200);
    const req={workflowId:d.id,revision:d.revision,parameters:{prompt:fastPrompt,width:1024,height:576,length:192,seed:42},inputs:["a","b"].map(key=>({role:"reference",kind:"image",collection:"images",key}))};
    const submit=(request:any)=>host.request(f.route,{...f.submission,request});
    assert.equal((await submit({...req,parameters:{...req.parameters,prompt:"bad"}})).status,400);assert.equal(f.counts().prompts,0);assert.equal(f.uploads.length,0);
    const res=await submit(req);assert.equal(res.status,202,await res.clone().text());
    await f.until(f.counts,v=>v.prompts===1);f.complete();
    const done=await f.until(()=>f.snapshot(host),v=>v.status==="completed");
    assert.equal(done.result.collection,"media");assert.equal(done.result.mimeType,"video/mp4");
    const bytes=Buffer.from(await(await host.request("/api/assets/media/"+done.result.key)).arrayBuffer());
    assert.deepEqual(bytes,await readFile(join(process.env.WAR169_H3_FIXTURE!,"delivery-ref2va.mp4")));
    const rawKey=done.result.key.replace(/^comfy-/,"comfy-raw-");
    assert.notEqual(rawKey,done.result.key);
    const raw=await host.request("/api/assets/media/"+rawKey);
    assert.equal(raw.status,200);
    const rawBytes=Buffer.from(await raw.arrayBuffer());
    assert.deepEqual(rawBytes,await readFile(join(process.env.WAR169_H3_FIXTURE!,"delivery-ref2va.mp4")));
    await f.stop(host.child);
    const reopened=await f.start(f.workspace,"catalog");
    assert.equal((await f.snapshot(reopened)).result.key,done.result.key);
    assert.deepEqual(Buffer.from(await(await reopened.request("/api/assets/media/"+rawKey)).arrayBuffer()),rawBytes);
    assert.deepEqual(Buffer.from(await(await reopened.request("/api/assets/media/"+done.result.key)).arrayBuffer()),bytes);
    assert.equal(f.counts().prompts,1);assert.equal(f.counts().acquires,1);assert.equal(f.counts().releases,1);
    console.log("H3_FIXED_HTTP_PASS",JSON.stringify({...f.counts(),uploads:f.uploads.length,bytes:bytes.length}));
    await f.stop(reopened.child);
});

test("native local target follows resolved output, releases rejected preparation, and reuses task identity", { timeout: 20000 }, async t => {
    const f = await fixture(t);
    const host = await f.start();
    const { slotId: _slot, ...wholeNode } = f.submission.target;
    const request = { ...f.submission.request, entryPoint: "native" };
    const submit = (workflowId: string, target: object) => host.request(f.route, {
        ...f.submission, request: { ...request, workflowId }, target,
    });
    for (const [workflowId, target] of [
        ["fixture-only", wholeNode], ["fixture-video", f.submission.target],
        ["fixture-video", { ...wholeNode, sourceId: "foreign" }],
    ] as const) {
        const rejected = await submit(workflowId, target);
        assert.equal(rejected.status, 400);
        assert.equal((await rejected.json()).admitted, false);
        assert.equal((await host.request("/api/models/task/" + f.submission.taskId)).status, 404);
    }
    assert.equal(f.counts().prompts, 0);
    const accepted = await submit("fixture-video", wholeNode);
    assert.equal(accepted.status, 202, await accepted.clone().text());
    f.complete();
    const done = await f.until(() => f.snapshot(host), task => task.status === "completed");
    assert.deepEqual(done.target, wholeNode);
    assert.equal(done.result.collection, "media");
    assert.equal((await submit("fixture-video", wholeNode)).status, 202);
    assert.equal(f.counts().prompts, 1);
    await f.stop(host.child);
});

test("fixed H3 resolves real CPU media references and independent ordinals", {timeout:20000},async t=>{
    const f=await fixture(t),catalog=createWorkflowCatalog({directory:f.workflowDir,objectInfo:async()=>f.info});
    const d=(await catalog.list()).find(x=>x.id==="h3-fast-v1")!;
    assert.equal(d.resourceState,"ready");
    assert.deepEqual(d.inputs.map(r=>[r.kind,r.max]),[["image",9],["video",3],["audio",3]]);
    const storage=await FsStorage.open(f.workspace);
    const dir=await mkdtemp(join(tmpdir(),"h3-mixed-media-"));
    try{
        const {execFileSync}=await import("node:child_process");
        const ffmpeg=process.env.FFMPEG_BIN||"ffmpeg";
        const vid=join(dir,"v.mp4"),aud=join(dir,"a.wav");
        execFileSync(ffmpeg,["-v","error","-f","lavfi","-i","color=c=blue:s=64x64:r=24","-t","3","-an","-c:v","libx264","-threads","1",vid]);
        execFileSync(ffmpeg,["-v","error","-f","lavfi","-i","sine=frequency=440:sample_rate=32000","-t","2","-c:a","pcm_s16le",aud]);
        await storage.saveAsset("images","a",Readable.from(png),"image/png","fixture");
        await storage.saveAsset("media","v",Readable.from(await readFile(vid)),"video/mp4","fixture");
        await storage.saveAsset("media","a",Readable.from(await readFile(aud)),"audio/wav","fixture");
        const prompt=fastPrompt.replace("<Picture 2> scene","<Video 1> motion; <Audio 1> voice");
        const inputs=[{kind:"image",role:"reference",collection:"images",key:"a"},{kind:"video",role:"video",collection:"media",key:"v"},{kind:"audio",role:"audio",collection:"media",key:"a"}] as const;
        const req={workflowId:d.id,revision:d.revision,parameters:{prompt,width:1024,height:576,length:192,seed:42},inputs:[...inputs]};
        const context={storage,runId:randomUUID()};
        const plan=await catalog.resolve(req,context);
        assert.equal(plan.uploads?.length,3);
        assert.deepEqual(plan.graph["9"].inputs["ref_videos.ref_video_0"],["ref_video_0",0]);
        assert.deepEqual(plan.graph["9"].inputs["ref_audios.ref_audio_0"],["ref_audio_0",0]);
        await assert.rejects(()=>catalog.resolve({...req,inputs:[...inputs.slice(0,2)]},context),/参考音频/);
        await assert.rejects(()=>catalog.resolve({...req,inputs:[inputs[1],inputs[0],inputs[2]]},context),/顺序/);
        await assert.rejects(()=>catalog.resolve({...req,inputs:[inputs[0],inputs[1],{...inputs[2],key:"v"}]},context),/参考素材格式/);
    }finally{await storage.close();await rm(dir,{recursive:true,force:true});}
});
