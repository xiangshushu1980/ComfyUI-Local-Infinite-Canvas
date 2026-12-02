import {test} from "node:test";
import assert from "node:assert/strict";
import {assertVerifiedCameraPair} from "./blocking-pair.js";
import type {CameraEvidenceRef} from "./professional-frame.js";
const h=(x:string)=>x.repeat(64);
const a:CameraEvidenceRef={attemptId:"a",taskId:"ta",artifactSha256:h("a"),shotId:"S01",shotVersion:"v1",sceneRevision:h("b"),outputBlendSHA256:h("c"),bundleSha256:h("d")};
const old:CameraEvidenceRef={...a,attemptId:"old",taskId:"to",shotId:"S02"};
const b:CameraEvidenceRef={...old,attemptId:"b",taskId:"tb",shotVersion:"v2",outputBlendSHA256:h("e"),local:{kind:"blocking-local-lens/1",basePlanSha256:h("1"),currentPlanSha256:h("2"),baseBlendSHA256:h("c"),sourceBlendSHA256:h("3"),sharedPlanScopeSha256:h("4"),unchangedS01Sha256:h("5"),proofSha256:h("6"),lensMM:52}};
const base={firstEvidenceKind:"blender-cpu-blocking-review",firstPlanSha256:h("1"),firstPlanVersion:"r2",registeredBasePlanVersion:"r2",secondPlanSha256:h("2"),firstSourceBlendSha256:h("3")};
test("verified local pair requires exact registered base Plan, bundle, source and base Blend",()=>{
    assert.doesNotThrow(()=>assertVerifiedCameraPair(a,b,base));
    for(const bad of [
        {...base,firstPlanVersion:"other-version"},
        {...base,firstPlanSha256:h("0")},
        {...base,secondPlanSha256:h("0")},
        {...base,firstEvidenceKind:"blender-cpu-camera-review"},
        {...base,firstSourceBlendSha256:h("0")}
    ])assert.throws(()=>assertVerifiedCameraPair(a,b,bad));
    for(const bad of [{...b,bundleSha256:h("0")},{...b,sceneRevision:h("0")},{...b,outputBlendSHA256:a.outputBlendSHA256},{...b,attemptId:a.attemptId},{...b,shotId:"S01"}])assert.throws(()=>assertVerifiedCameraPair(a,bad,base));
    assert.throws(()=>assertVerifiedCameraPair({...a,local:b.local},b,base));
    assert.throws(()=>assertVerifiedCameraPair(a,b));
});
test("legacy shared pair retains its exact same bundle and Blend requirement",()=>{
    assert.doesNotThrow(()=>assertVerifiedCameraPair(a,old));
    assert.throws(()=>assertVerifiedCameraPair(a,{...old,bundleSha256:h("0")}));
    assert.throws(()=>assertVerifiedCameraPair(a,{...old,outputBlendSHA256:h("0")}));
    assert.throws(()=>assertVerifiedCameraPair(a,{...old,bundleSha256:undefined}));
    assert.doesNotThrow(()=>assertVerifiedCameraPair({...a,bundleSha256:undefined},{...old,bundleSha256:undefined,outputBlendSHA256:h("f")}));
});
