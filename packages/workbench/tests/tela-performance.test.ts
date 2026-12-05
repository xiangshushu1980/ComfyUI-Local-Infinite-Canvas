import { test } from "node:test";
import assert from "node:assert/strict";
import { telaPerformance, telaProfileIssue, telaWindowFrames } from "@infinite-canvas/shared/tela-performance";
test("Tela performance boundary follows measured resident-layer cliff",()=>{
    assert.equal(telaPerformance({size:"1024x576",frames:243}).warning,undefined);
    assert.match(telaPerformance({size:"1024x576",frames:260}).warning!,/层卸载/);
    assert.equal(telaPerformance({size:"1344x736",frames:141}).warning,undefined);
    assert.match(telaPerformance({size:"1344x736",frames:158}).warning!,/层卸载/);
    assert.match(telaPerformance({size:"1344x736",frames:243}).reference!,/221s/);
    assert.equal(telaWindowFrames("1344x736"),141);
    assert.equal(telaProfileIssue("1344x736",345,"window"),undefined);
    assert.ok(telaProfileIssue("1344x736",345,"direct"));
});
test("Tela uses exact-profile completed history rather than claiming an estimate for a different profile",()=>{
    const sample={size:"1024x576" as const,frames:243,mode:"direct" as const,text:"int8" as const,refs:1,elapsedMs:128000};
    assert.match(telaPerformance({frames:243},1,[sample]).reference!,/128s.*端到端/);
    assert.match(telaPerformance({frames:243},2,[sample]).reference!,/历史 render/);
});
