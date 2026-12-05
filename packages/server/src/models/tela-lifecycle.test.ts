import assert from "node:assert/strict";
import { test } from "node:test";
import { createTelaDriver, type TelaLifecycle } from "./tela-lifecycle.js";
import { telaDefaultProfile } from "./tela-protocol.js";
const input = {refs:[],prompt:"test",size:"1024x576",frames:243,seed:1,audio:"generate" as const,out:"/tmp/tela-test/output.mp4"};
function fixture(){
    const calls:string[]=[];
    const io:TelaLifecycle={
        async acquire(owner){calls.push("acquire");return {id:"test",owner,resources:["gpu:0"],expiresAt:"2099-01-01"};},
        async check(){calls.push("check");},
        async renew(){calls.push("renew");},
        async release(){calls.push("release");},
        async ensureNoTela(){calls.push("noTela");},
        async stopComfy(){calls.push("stopComfy");},
        async gpuIdle(){calls.push("gpuIdle");},
        async start(){calls.push("start");},
        async ready(){calls.push("ready");},
        async render(){calls.push("render");return {out:input.out,frames:243,width:1024,height:576};},
        async stop(){calls.push("stop");},
    };
    return {calls,io};
}
test("exclusive lifecycle verifies lease, stops Comfy, starts Tela, stops then releases",async()=>{
    const {calls,io}=fixture();
    const result=await createTelaDriver(io)(telaDefaultProfile,input,new AbortController().signal,()=>{});
    assert.equal(result.frames,243);
    assert.deepEqual(calls,["noTela","acquire","check","noTela","stopComfy","gpuIdle","check","start","ready","check","render","stop","gpuIdle","release"]);
});
test("Comfy busy prevents Tela startup and releases unspent lease",async()=>{
    const {calls,io}=fixture();
    io.stopComfy=async()=>{throw Error("busy");};
    await assert.rejects(createTelaDriver(io)(telaDefaultProfile,input,new AbortController().signal,()=>{}),/busy/);
    assert(!calls.includes("start"));assert.equal(calls.at(-1),"release");
});
test("cancel requires stop and GPU confirmation; stop failure does not release",async()=>{
    const {calls,io}=fixture();
    const controller=new AbortController();
    io.render=async()=>{controller.abort();throw Error("HTTP aborted");};
    await assert.rejects(createTelaDriver(io)(telaDefaultProfile,input,controller.signal,()=>{}),{code:"MODEL_TASK_CANCELLED"});
    assert.deepEqual(calls.slice(-3),["stop","gpuIdle","release"]);
    const bad=fixture();
    const cancel=new AbortController();
    bad.io.render=async()=>{cancel.abort();throw Error("HTTP aborted");};
    bad.io.stop=async()=>{throw Error("stop not verified");};
    await assert.rejects(createTelaDriver(bad.io)(telaDefaultProfile,input,cancel.signal,()=>{}),/stop not verified/);
    assert(!bad.calls.includes("release"));
});
test("unconfirmed startup is stopped before lease release",async()=>{
    const {calls,io}=fixture();
    io.start=async()=>{throw Error("start receipt lost");};
    await assert.rejects(createTelaDriver(io)(telaDefaultProfile,input,new AbortController().signal,()=>{}),/start receipt lost/);
    assert.deepEqual(calls.slice(-3),["stop","gpuIdle","release"]);
});
