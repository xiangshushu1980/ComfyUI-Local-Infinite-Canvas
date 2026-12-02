import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { createServer } from "node:http";
import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, cp } from "node:fs/promises";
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
const videoBytes = Buffer.from("synthetic-video-fixture-not-playable");
async function fixture(t: TestContext) {
    const dir = await mkdtemp(join(tmpdir(), "canvas-local-workflow-"));
    const journal = join(dir, "journal"), workspace = join(dir, "workspace"), web = join(dir, "web");
    await mkdir(web); await writeFile(join(web, "index.html"), "<!doctype html><title>fixture</title>");
    let lease: any = null, prompt: any = null, complete = false, allowContract = true, ackMode: "normal" | "hold" | "drop" = "normal";
    const workflowDir = join(dir,"workflows");
    await cp(fileURLToPath(new URL("../../../../comfyui-gateway/workflows",import.meta.url)),workflowDir,{recursive:true});
    const graphFiles=["image-qwen21-t2i.json","image-qwen21-edit-turbo.json","image-qwen21-inpaint.json","image-qwen21-outpaint.json"];
    const info:Record<string,any>={LoraLoaderModelOnly:{input:{required:{lora_name:[["Qwen21-fixture.safetensors","other.safetensors"]]}}}};
    for(const name of graphFiles) for(const node of Object.values(JSON.parse(await readFile(join(workflowDir,name),"utf8"))) as any[]) {
        info[node.class_type]??={input:{required:{}}};
        for(const [key,value] of Object.entries(node.inputs)) if(/(?:unet|clip|vae|ckpt|lora|model)_name$/.test(key)&&typeof value==="string") {
            const opts=info[node.class_type].input.required[key]??=[[]];
            if(!opts[0].includes(value))opts[0].push(value);
        }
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
                    if(body.prompt["1"].class_type==="TestFixtureOnly")assert.equal(body.prompt["1"].inputs.seed,42);
                    else {assert.equal(body.prompt["1"].class_type,"LoadImage");assert.equal(body.prompt["1"].inputs.image,uploads[0].name);assert.equal(body.prompt["2"].inputs.image,uploads[1].name);assert.equal(body.prompt["7"].inputs.prompt,"change coat");assert.equal(body.prompt["9"].inputs.cfg,2.5);assert.equal(body.prompt["10"].inputs.noise_seed,42);assert(Object.values(body.prompt).some((n:any)=>n.class_type==="LoraLoaderModelOnly"&&n.inputs.lora_name==="Qwen21-fixture.safetensors"));}
                    prompt = [1, body.prompt_id, body.prompt, { ...body.extra_data, client_id: body.client_id }, []];
                    if (ackMode === "hold") return;
                    if (ackMode === "drop") { res.socket!.destroy(); return; }
                    return json({ prompt_id: prompt[1] });
                case "/queue": return json({ queue_running: prompt && !complete ? [prompt] : [], queue_pending: [] });
                case "/history": case "/history/" + prompt?.[1]:
                    return json(prompt && complete ? { [prompt[1]]: { prompt, status: { status_str: "success", completed: true }, outputs: { [prompt[2]["1"].class_type==="TestFixtureOnly"?"1":"16"]: prompt[2]["1"].inputs.kind === "video" ? { videos: [{ filename: "output.mp4", type: "output" }] } : { images: [{ filename: "output.png", type: "output" }] } } } } : {});
                case "/view":
                    assert(complete); downloads++;
                    if (prompt[2]["1"].inputs.kind === "video") { assert.equal(url.searchParams.get("filename"), "output.mp4"); res.setHeader("content-type", "video/mp4"); return res.end(videoBytes); }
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
    return { start, kill, stop, until, submission, route, snapshot, dir, journal, workspace, workflowDir, uploads, info, counts: () => ({ prompts, acquires, releases, downloads, heartbeats }), complete: () => { complete = true; }, hold: () => { ackMode = "hold"; }, drop: () => { ackMode = "drop"; }, denyContract: () => { allowContract = false; } };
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
    const catalog=await read();assert.deepEqual(catalog.map(d=>d.id).sort(),["image-qwen21:edit","image-qwen21:inpaint","image-qwen21:t2i"]);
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

test("optional actual browser: native ComfyUI plugin Qwen parameters, refs, result and re-open", {timeout:60000,skip:!process.env.WAR169_BROWSER_TEST}, async t=>{
    const f=await fixture(t);
    const root=fileURLToPath(new URL("../../../../",import.meta.url));
    const pluginDir=join(f.workspace,"plugins","canvas-lab-gateway");
    await mkdir(pluginDir,{recursive:true});
    for(const name of ["package.json","plugin.json","icon.svg","GUIDE.md","dist"])await cp(join(root,"plugins","canvas-lab-gateway",name),join(pluginDir,name),{recursive:true});
    const store=await FsStorage.open(f.workspace);
    const manager=new PluginManager(store);
    const projectId="cs4a-browser-project";
    try {
        await manager.enable("canvas-lab-gateway",true);
        for(const [key,bytes] of [["source",png],["mask",maskPng]] as const)await store.saveAsset("images",key,Readable.from(bytes),"image/png","fixture");
        const date=new Date().toISOString();
        await store.save("projects",projectId,{schemaVersion:1,id:projectId,title:"CS4a Browser",createdAt:date,updatedAt:date,nodes:[
            {id:"workflow",type:"canvas-lab-gateway:workflow",title:"ComfyUI 工作流",position:{x:590,y:100},width:260,height:150,metadata:{}},
            ...[["source","原图"],["mask","黑白蒙版"]].map(([id,title],i)=>({id,type:"image",title,position:{x:240,y:100+i*200},width:160,height:150,metadata:{storageKey:id,mimeType:"image/png",naturalWidth:2,naturalHeight:2,status:"success"}}))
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
        await open();
        await page.getByLabel("ComfyUI 工作流",{exact:true}).selectOption("image-qwen21:inpaint");
        await page.getByLabel("prompt",{exact:true}).fill("change coat");
        await page.getByLabel("cfg",{exact:true}).fill("2.5");
        await page.getByLabel("seed",{exact:true}).fill("42");
        await page.getByLabel("source",{exact:true}).selectOption("source");
        await page.getByRole("button",{name:"添加",exact:true}).first().click();
        await page.getByLabel("mask",{exact:true}).selectOption("mask");
        await page.getByRole("button",{name:"添加",exact:true}).last().click();
        const lora=page.getByLabel("Qwen21-fixture.safetensors",{exact:false});
        await lora.scrollIntoViewIfNeeded();
        console.log("LORA_GEOMETRY",await lora.evaluate((e:HTMLElement)=>{let p:HTMLElement|null=e;const data=[];while(p&&data.length<10){const r=p.getBoundingClientRect(),s=getComputedStyle(p);data.push({tag:p.tagName,cls:p.className,rect:[r.x,r.y,r.width,r.height],scroll:[p.scrollTop,p.scrollHeight,p.clientHeight],overflow:[s.overflowX,s.overflowY],position:s.position,transform:s.transform});p=p.parentElement;}return data;}));
        if(process.env.WAR169_BROWSER_EVIDENCE)await page.screenshot({path:join(process.env.WAR169_BROWSER_EVIDENCE,"browser-layout-r5.png")});
        await lora.check();
        await page.getByRole("button",{name:"执行本地工作流",exact:true}).click();
        await f.until(f.counts,v=>v.prompts===1);
        f.complete();
        await page.getByRole("button",{name:"插入原生素材节点",exact:true}).waitFor();
        const img=page.getByAltText("ComfyUI 图片结果");
        await img.waitFor();await page.waitForFunction(()=>{const e=document.querySelector('img[alt="ComfyUI 图片结果"]') as HTMLImageElement|null;return e?.complete&&e.naturalWidth===2});
        if(process.env.WAR169_BROWSER_EVIDENCE)await page.screenshot({path:join(process.env.WAR169_BROWSER_EVIDENCE,"browser-qwen-result-r5.png")});
        await page.getByRole("button",{name:"插入原生素材节点",exact:true}).click();
        await f.until(()=>page.locator("[data-node-id]").count(),n=>n===4);
        const persisted=await f.until(async()=>{const r=await host.request("/api/storage/projects/"+projectId);return r.json()},v=>v.value?.nodes?.length===4);
        const resultKey=persisted.value.nodes.find((n:any)=>n.id==="workflow").metadata.localWorkflowRun.asset.key;
        assert(persisted.value.nodes.some((n:any)=>n.id!=="workflow"&&n.type==="image"&&n.metadata.storageKey===resultKey));
        await page.reload();
        await page.getByAltText("ComfyUI 图片结果").waitFor();
        await f.until(()=>page.locator("[data-node-id]").count(),n=>n===4);
        assert.equal(f.counts().prompts,1);assert.equal(f.counts().acquires,1);assert.equal(f.counts().releases,1);
        console.log("BROWSER_QWEN_NATIVE_PASS",JSON.stringify({projectId,...f.counts(),uploads:f.uploads.length}));
    }finally{await browser.close()}
    await f.stop(host.child);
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
