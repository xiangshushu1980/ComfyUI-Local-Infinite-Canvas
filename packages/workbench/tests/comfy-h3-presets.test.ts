import {test} from "node:test";
import assert from "node:assert/strict";
import {comfyH3Presets,comfyH3SizeLabel,comfyH3FrameLabel} from "../src/lib/canvas/comfy-h3-presets";
import type {WorkflowField} from "@infinite-canvas/shared/local-workflow";
const fields:WorkflowField[]=[
    {key:"width",type:"number",min:256,max:1536,step:32},
    {key:"height",type:"number",min:256,max:1536,step:32},
    {key:"length",type:"number",min:96,max:355,step:1}
];
test("Comfy H3 uses same MP presets, filters frames by real descriptor and retains existing request",()=>{
    const p=comfyH3Presets(fields,{width:1024,height:576,length:121})!;
    assert.equal(p.sizes.length,18);assert.ok(p.sizes.includes("576x1024"));assert.ok(p.sizes.includes("640x1504"));
    assert.deepEqual(p.frames,[121,141,158,192,243,260,294,345]);
    assert.equal(p.selectedFrame,121);
    assert.match(comfyH3FrameLabel(121),/^124 帧.*原请求 121/);
    assert.match(comfyH3FrameLabel(243),/^243 帧/);
    assert.match(comfyH3SizeLabel("1344x736"),/^0.99 MP/);
    const old=comfyH3Presets(fields,{width:768,height:448,length:243})!;
    assert.ok(old.sizes.includes("768x448"));
    assert.equal(old.selectedSize,"768x448");
});
test("radio choices follow descriptor limits, not Tela performance limits",()=>{
    const limited=comfyH3Presets(fields.map(f=>f.key==="length"?{...f,max:200}:f),{})!;
    assert.deepEqual(limited.frames,[124,141,158,192]);
    assert.equal(comfyH3Presets(fields.slice(0,2),{}),undefined);
});

test("custom preferred frames use the real descriptor rather than hard-coded options",()=>{
    assert.deepEqual(comfyH3Presets(fields,{},[100,200,500])!.frames,[100,200]);
});
