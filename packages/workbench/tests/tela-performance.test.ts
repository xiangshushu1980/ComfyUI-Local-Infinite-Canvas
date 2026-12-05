import { test } from "node:test";
import assert from "node:assert/strict";
import { telaPerformance, telaProfileIssue, telaWindowFrames, telaFrameChoices, telaProfileSelection, h3SizePresets, h3SizeInfo, telaSizes } from "@infinite-canvas/shared/tela-performance";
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

test("resolution and mode radios choose measured defaults and keep admitted legacy choices visible",()=>{
    assert.deepEqual(telaFrameChoices("1024x576","direct"),[124,192,243,260,294,362]);
    assert.deepEqual(telaFrameChoices("1344x736","direct"),[141,158,243]);
    assert.deepEqual(telaFrameChoices("1344x736","window"),[345]);
    assert.deepEqual(telaFrameChoices("1344x736","direct",124),[124,141,158,243]);
    assert.equal(telaProfileSelection({size:"1024x576",frames:243,mode:"direct"},"size","1344x736").frames,141);
    assert.equal(telaProfileSelection({size:"1344x736",frames:141,mode:"direct"},"mode","window").frames,345);
    assert.equal(telaProfileSelection({size:"1344x736",frames:345,mode:"window"},"size","1024x576").frames,481);
    assert.match(telaPerformance({size:"1344x736",frames:141}).summary,/141 帧/);
});

test("native ratio presets respect 32-pixel alignment and measured tier budget; new aspect timing is labeled",()=>{
    for(const [tier,ratios] of Object.entries(h3SizePresets))for(const [ratio,size] of Object.entries(ratios)){
        const [w,h]=size.split("x").map(Number);
        assert.equal(w%32,0);assert.equal(h%32,0);
        assert.ok(w*h<=(tier==="0.59"?1024*576:1344*736));
        assert.equal(h3SizeInfo(size)?.ratio,ratio);
    }
    assert.equal(telaSizes.length,18);
    assert.equal(telaWindowFrames("736x1344"),141);
    assert.match(telaPerformance({size:"736x1344",frames:141}).warning!,/尚未实测/);
    assert.match(telaPerformance({size:"736x1344",frames:141}).reference!,/同档横屏参考/);
    assert.ok(telaProfileIssue("736x1344",362,"direct"));
});
