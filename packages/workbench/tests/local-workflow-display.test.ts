import {test} from "node:test";
import assert from "node:assert/strict";
import type {LocalWorkflowStatus} from "@infinite-canvas/shared/local-workflow";
import {localWorkflowDisplay,localWorkflowCompactVisibility} from "../src/lib/canvas/local-workflow-display";
const unavailable={state:"unavailable"} as const;
const base:LocalWorkflowStatus={checkedAt:"2026-12-05T00:00:00Z",comfy:"disabled",backend:"tela",service:"idle",active:false,hive:"free",queue:unavailable,gpu:unavailable,allocator:unavailable};
test("idle and starting hide connection; Tela running counts exactly one",()=>{
    assert.deepEqual(localWorkflowDisplay(base,false),{connected:undefined,queue:{running:0,pending:0},stale:false});
    assert.deepEqual(localWorkflowDisplay({...base,service:"starting",active:true},false),{connected:undefined,queue:{running:1,pending:0},stale:false});
    assert.deepEqual(localWorkflowDisplay({...base,service:"running",active:true},false),{connected:"tela",queue:{running:1,pending:0},stale:false});
});
test("Comfy shows actual queue without double counting the Canvas task",()=>{
    const status:LocalWorkflowStatus={...base,backend:"comfy",comfy:"available",active:true,queue:{state:"available",at:base.checkedAt,value:{running:1,pending:2}}};
    assert.deepEqual(localWorkflowDisplay(status,false),{connected:"comfy",queue:{running:1,pending:2},stale:false});
    assert.deepEqual(localWorkflowDisplay({...status,comfy:"unavailable",queue:{state:"stale",at:base.checkedAt,value:{running:1,pending:2}}},false),{connected:undefined,queue:{running:1,pending:2},stale:true});
    assert.equal(localWorkflowDisplay(status,true).connected,undefined);
});
test("unknown readings are not presented as zero and Hive occupancy is not a generated task",()=>{
    assert.equal(localWorkflowDisplay(undefined,false).queue,undefined);
    assert.deepEqual(localWorkflowDisplay({...base,hive:"busy"},false).queue,{running:0,pending:0});
});

test("compact status hides zero or unknown metrics independently and restores positive readings",()=>{
    const zeroGpu={state:"available",at:base.checkedAt,value:{name:"GPU",usedBytes:0,totalBytes:24*2**30}} as const;
    const usedGpu={...zeroGpu,value:{...zeroGpu.value,usedBytes:2**30}};
    const idle=localWorkflowDisplay(base,false);
    const active=localWorkflowDisplay({...base,active:true,service:"starting"},false);
    assert.deepEqual(localWorkflowCompactVisibility(idle,zeroGpu),{queue:false,gpu:false});
    assert.deepEqual(localWorkflowCompactVisibility(idle,unavailable),{queue:false,gpu:false});
    assert.deepEqual(localWorkflowCompactVisibility(localWorkflowDisplay(undefined,false),undefined),{queue:false,gpu:false});
    assert.deepEqual(localWorkflowCompactVisibility(active,zeroGpu),{queue:true,gpu:false});
    assert.deepEqual(localWorkflowCompactVisibility(idle,usedGpu),{queue:false,gpu:true});
    assert.deepEqual(localWorkflowCompactVisibility(active,usedGpu),{queue:true,gpu:true});
    assert.deepEqual(localWorkflowCompactVisibility(idle,{...usedGpu,state:"stale"}),{queue:false,gpu:true});
    const pending=localWorkflowDisplay({...base,backend:"comfy",comfy:"available",queue:{state:"available",at:base.checkedAt,value:{running:0,pending:1}}},false);
    assert.deepEqual(localWorkflowCompactVisibility(pending,zeroGpu),{queue:true,gpu:false});
});
