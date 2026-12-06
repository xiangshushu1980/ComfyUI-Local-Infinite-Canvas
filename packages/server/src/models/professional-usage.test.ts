import test from "node:test";
import assert from "node:assert/strict";
import type { LanguageModelUsage } from "ai";
import { professionalStepUsage, professionalUsage } from "./professional-usage.js";
const use=(input:number,output:number,cached?:number):LanguageModelUsage=>({
    inputTokens:input,outputTokens:output,totalTokens:input+output,
    inputTokenDetails:{noCacheTokens:cached===undefined?input:input-cached,cacheReadTokens:cached??0,cacheWriteTokens:undefined},
    outputTokenDetails:{textTokens:output,reasoningTokens:0},
    raw:{input_tokens:input,output_tokens:output,...(cached===undefined?{}:{input_tokens_details:{cached_tokens:cached}})}
});
test("last request context is distinct from cumulative usage and provider cache is measured, not estimated",()=>{
    const step1={usage:use(7000,100,0),request:{body:{tools:[{name:"tool"}],instructions:"private instructions",input:[{content:"private story"}]}},toolCalls:[{toolName:"tool"}]};
    const step2={usage:use(8200,200,7168),request:{body:{tools:[{name:"tool"}],instructions:"private instructions",input:[{content:"private story"},{content:"tool result"}]}}};
    const totals=professionalUsage(use(15200,300,7168),[step1,step2]);
    assert.equal(totals.contextTokens,8400);
    assert.equal(totals.inputTokens,15200);
    assert.equal(totals.cacheReadTokens,7168);
    assert.equal(totals.steps[0].cacheReported,true);
    assert.equal(totals.steps[0].cacheReadTokens,0);
    assert.equal(totals.steps[0].request?.toolsSha,totals.steps[1].request?.toolsSha);
    assert.equal(totals.steps[0].request?.inputShas?.[0],totals.steps[1].request?.inputShas?.[0]);
    assert.doesNotMatch(JSON.stringify(totals),/private story|private instructions|tool result/);
    const unknown={usage:use(8200,200),request:{}};
    assert.equal(professionalStepUsage(unknown).cacheReadTokens,undefined);
    assert.equal(professionalUsage(use(15200,300,0),[step1,unknown]).cacheReadTokens,undefined);
});
