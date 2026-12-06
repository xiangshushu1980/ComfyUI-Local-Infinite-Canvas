import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, rm, readFile, copyFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { FsStorage } from "../storage/fs-storage.js";
import { ModelTasks } from "./tasks.js";
import { TelaTaskExecutor, telaRequestSchema, type TelaDriver } from "./tela-tasks.js";
const target = {page:"canvas" as const,projectId:"p",nodeId:"v"};
const request = {prompt:"test",refs:["b","a"],frames:48,seed:1};
test("Tela only admits bounded verified profiles",()=>{
    assert.equal(telaRequestSchema.safeParse({...request,frames:481}).success,false);
    assert.equal(telaRequestSchema.safeParse({...request,frames:481,mode:"window"}).success,true);
    assert.equal(telaRequestSchema.safeParse({...request,refs:Array(10).fill("a")}).success,false);
    assert.equal(telaRequestSchema.safeParse({...request,out:"/tmp/foo"}).success,false);
});
test("ModelTasks Tela freeze, ordered refs, real CPU media, idempotence and recovery without replay",async t=>{
    const root=await mkdtemp(join(tmpdir(),"tela-task-test-"));
    const storage=await FsStorage.open(join(root,"workspace"));
    const fixture=join(root,"fixture.mp4");
    await promisify(execFile)("ffmpeg",["-v","error","-f","lavfi","-i","color=size=1024x576:rate=24:duration=2","-f","lavfi","-i","anullsrc=r=32000:cl=stereo","-frames:v","48","-t","2","-c:v","libx264","-threads","2","-pix_fmt","yuv420p","-c:a","aac",fixture]);
    for(const key of ["a","b"])await storage.saveAsset("images",key,Readable.from(Buffer.from(key)),"image/png","models");
    let calls=0, lose=false;
    const driver:TelaDriver=async (_profile,input,_signal,report)=>{
        calls++;
        assert.deepEqual(await Promise.all(input.refs.map(p=>readFile(p,"utf8"))),["b","a"]);
        report({phase:"sampling"});
        await copyFile(fixture,input.out);
        if(lose)throw Error("lost HTTP reply");
        return {out:input.out,width:1024,height:576,frames:48,wall_ms:123,dit_ms:98};
    };
    const executor=new TelaTaskExecutor(storage,driver);
    const tasks=new ModelTasks(storage,undefined,executor);
    t.after(async()=>{await tasks.close();await storage.close();await rm(root,{recursive:true,force:true});});
    async function terminal(id:string){
        for(let i=0;i<200;i++){
            const result=await tasks.read(id,undefined,AbortSignal.timeout(2000));
            if(result.status!=="running")return result;
            await new Promise(r=>setTimeout(r,20));
        }throw Error("timeout");
    }
    await tasks.submitTela("ok",request,target);
    const done=await terminal("ok");
    assert.equal(done.status,"completed");
    assert.equal(calls,1);
    assert.equal(done.generationTiming?.renderMs,123);
    assert.equal(done.generationTiming?.ditMs,98);
    assert.ok(done.generationTiming?.elapsedMs!>0);
    const samples=(await tasks.localCatalog()).telaSamples!;
    assert.equal(samples.length,1);assert.equal(samples[0].size,"1024x576");assert.equal(samples[0].refs,2);
    assert.deepEqual(await tasks.submitTela("ok",request,target),done);
    await assert.rejects(tasks.submitTela("ok",{...request,seed:2},target));
    const record=await storage.read<any>("task","ok");
    assert.deepEqual(record?.value.tela.refs.map((r:any)=>r.key),["b","a"]);
    const result=done.result as {key:string};
    const media=await storage.openAsset("media",result.key);
    assert.ok(media);
    await media.handle.close();
    // Simulate interruption after receipt but before publishing terminal state.
    await storage.save("task","ok",{...record?.value,snapshot:{...done,status:"paused"}},"models");
    await tasks.resume("ok");
    assert.equal((await terminal("ok")).status,"completed");
    assert.equal(calls,1);
    lose=true;
    await tasks.submitTela("lost",request,target);
    assert.equal((await terminal("lost")).status,"paused");
    await tasks.resume("lost");
    assert.equal((await terminal("lost")).status,"paused");
    assert.equal(calls,2);
    assert.equal(await tasks.cancel("lost"),"waiting-only");
});

test("Tela typed media staging and audio mode dispatch using real CPU media",async t=>{
    const root=await mkdtemp(join(tmpdir(),"tela-media-"));
    const storage=await FsStorage.open(join(root,"workspace"));
    t.after(async()=>{await storage.close();await rm(root,{recursive:true,force:true});});
    const av=join(root,"av.mp4"),silent=join(root,"silent.mp4"),wav=join(root,"voice.wav");
    const ff=promisify(execFile);
    await ff("ffmpeg",["-v","error","-f","lavfi","-i","color=size=1024x576:rate=24","-f","lavfi","-i","anullsrc=r=32000:cl=stereo","-frames:v","48","-t","2","-c:v","libx264","-threads","2","-pix_fmt","yuv420p","-c:a","aac",av]);
    await ff("ffmpeg",["-v","error","-i",av,"-an","-c:v","copy",silent]);
    await ff("ffmpeg",["-v","error","-i",av,"-vn",wav]);
    for(const [key,path,mime] of [["clip",av,"video/mp4"],["silent",silent,"video/mp4"],["voice",wav,"audio/wav"]])await storage.saveAsset("media",key,Readable.from(await readFile(path)),mime,"models");
    await storage.saveAsset("images","pic",Readable.from(Buffer.from("pic")),"image/png","models");
    const dispatched:string[]=[];
    const driver:TelaDriver=async (_,input)=>{
        dispatched.push(input.audio);
        if(input.refs.length)assert.match(input.refs[0],/\.png$/);
        if(input.refs.length===2)assert.deepEqual(await readFile(input.refs[1]),await readFile(av));
        if(input.audio.endsWith(".wav"))assert.deepEqual(await readFile(input.audio),await readFile(wav));
        await copyFile(input.audio==="none"?silent:av,input.out);
        return {out:input.out,width:1024,height:576,frames:48};
    };
    const executor=new TelaTaskExecutor(storage,driver);
    for(const params of [
        {...request,refs:["pic"],video:"clip",audioRef:"voice",audio:"auto" as const},
        {...request,refs:["pic"],video:"clip",audio:"forced" as const},
        {...request,refs:[],audio:"none" as const},
        {...request,refs:[],audio:"generate" as const},
    ]){
        const run=await executor.prepare(params);
        const result=await executor.execute(run,run.runId,target,new AbortController().signal,false,()=>{});
        assert.equal(result.mimeType,"video/mp4");
    }
    assert.match(dispatched[0],/\.wav$/);assert.deepEqual(dispatched.slice(1),["forced","none","generate"]);
    assert.equal((await executor.prepare({...request,refs:[],video:"silent",audio:"auto"})).request.audio,"generate");
    await assert.rejects(executor.prepare({...request,refs:[],video:"silent",audio:"forced"}));
    await assert.rejects(executor.prepare({...request,refs:[],video:"voice"}));
    await assert.rejects(executor.prepare({...request,refs:[],audioRef:"clip"}));
});

test("Tela does not enforce the historical 2–15s input duration limits",async t=>{
    const root=await mkdtemp(join(tmpdir(),"tela-duration-"));
    const storage=await FsStorage.open(join(root,"workspace"));
    t.after(async()=>{await storage.close();await rm(root,{recursive:true,force:true});});
    const ff=promisify(execFile), short=join(root,"short.mp4"),long=join(root,"long.mp4"),audio=join(root,"long.wav");
    for(const [file,duration] of [[short,"1"],[long,"16"]])await ff("ffmpeg",["-v","error","-f","lavfi","-i","color=size=64x64:rate=24","-t",duration,"-c:v","libx264","-threads","1",file]);
    await ff("ffmpeg",["-v","error","-f","lavfi","-i","anullsrc=r=8000:cl=mono","-t","16",audio]);
    for(const [key,file,mime] of [["short",short,"video/mp4"],["long",long,"video/mp4"],["audio",audio,"audio/wav"]])await storage.saveAsset("media",key,Readable.from(await readFile(file)),mime,"models");
    const executor=new TelaTaskExecutor(storage,async()=>{throw Error("must not dispatch");});
    for(const video of ["short","long"])assert.equal((await executor.prepare({...request,refs:[],video})).request.video,video);
    assert.equal((await executor.prepare({...request,refs:[],audioRef:"audio"})).request.audio,"external");
});
