import test from "node:test";
import assert from "node:assert/strict";
import { normalizeStrataResponses, strataResponsesFetch } from "./strata-responses.js";

const raw = {type:"response.reasoning_text.delta",item_id:"rs_1",output_index:0,content_index:0,delta:"推理"};
const summary = {type:"response.reasoning_summary_text.delta",item_id:"rs_1",output_index:0,summary_index:0,delta:"重复"};
const text = {type:"response.output_text.delta",item_id:"msg_1",output_index:1,content_index:0,delta:"正文"};
const finish = {type:"response.completed",response:{usage:{input_tokens:10,output_tokens:5}}};
const frame = (v:object) => "event: "+(v as {type:string}).type+"\r\ndata: "+JSON.stringify(v)+"\r\n\r\n";
function stream(input:string) {
    const bytes=new TextEncoder().encode(input);
    let i=0;
    return new Response(new ReadableStream<Uint8Array>({pull(c){if(i===bytes.length)c.close();else c.enqueue(bytes.slice(i,i+=1));}}),{headers:{"content-type":"text/event-stream","content-length":String(bytes.length)}});
}
const payloads=async(r:Response)=>(await r.text()).split("\n").filter(l=>l.startsWith("data: ")).map(l=>l.slice(6)).map(l=>l==="[DONE]"?l:JSON.parse(l));

test("Strata maps fragmented UTF-8 reasoning SSE and preserves tool, text, usage, DONE",async()=>{
    const tool={type:"response.function_call_arguments.delta",item_id:"fc_1",output_index:1,delta:"{}"};
    const r=normalizeStrataResponses(stream(frame(raw)+frame(summary)+frame(tool)+frame(text)+frame(finish)+"data: [DONE]\n\n"));
    assert.equal(r.headers.has("content-length"),false);
    assert.deepEqual(await payloads(r),[{...raw,type:summary.type,summary_index:0},tool,text,finish,"[DONE]"]);
});
test("native summary first stays intact; raw fallback is per output item",async()=>{
    const second={...raw,item_id:"rs_2"};
    assert.deepEqual(await payloads(normalizeStrataResponses(stream(frame(summary)+frame(raw)+frame(second)+frame(finish)))),[summary,{...second,type:summary.type,summary_index:0},finish]);
});
test("HTTP errors and non-SSE responses pass through without consuming body",async()=>{
    for(const r of [new Response("busy",{status:503}),new Response("{}",{headers:{"content-type":"application/json"}})]) assert.equal(normalizeStrataResponses(r),r);
});
test("upstream error and cancellation propagate without retry",async()=>{
    let count=0;
    const signal=AbortSignal.abort("cancelled");
    const upstream:typeof fetch=async(_input,init)=>{count++;assert.equal(init?.signal,signal);throw signal.reason;};
    await assert.rejects(strataResponsesFetch(upstream)("http://127.0.0.1:8083/v1/responses",{signal}),e=>e==="cancelled");
    assert.equal(count,1);
    let cancelled=false;
    const r=normalizeStrataResponses(new Response(new ReadableStream<Uint8Array>({cancel(){cancelled=true;}}),{headers:{"content-type":"text/event-stream"}}));
    await r.body!.cancel();
    for(let i=0;i<10&&!cancelled;i++)await new Promise(r=>setTimeout(r,1));
    assert.equal(cancelled,true);
});

test("stream interruption propagates rather than manufacturing a completed response",async()=>{
    let pulls=0;
    const input=new ReadableStream<Uint8Array>({pull(c){
        if(pulls++===0)c.enqueue(new TextEncoder().encode(frame(raw)));
        else c.error(new Error("connection reset"));
    }});
    const r=normalizeStrataResponses(new Response(input,{headers:{"content-type":"text/event-stream"}}));
    await assert.rejects(r.text(),/connection reset/);
});


test("graceful EOF, including bare DONE, must not pass as a completed Responses stream",async()=>{
    for(const tail of ["","data: [DONE]\n\n","data: {"]) {
        await assert.rejects(normalizeStrataResponses(stream(frame(text)+tail)).text(),{name:"StrataProtocolError"});
    }
});
test("explicit incomplete and failed terminal receipts reach SDK intact",async()=>{
    for(const type of ["response.incomplete","response.failed","error"]){
        const event={type,response:{status:"failed"}};
        assert.deepEqual(await payloads(normalizeStrataResponses(stream(frame(event)))),[event]);
    }
});
