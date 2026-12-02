import {test} from "node:test";
import assert from "node:assert/strict";
import {hash} from "../director-domain/store.js";
import {proveLocalLensPlan,localBlockingIntent,type LocalBlockingIntent} from "./blocking-local-contract.js";
const h="a".repeat(64),j=(x:unknown)=>Buffer.from(JSON.stringify(x));
const base={contractVersion:"0.1.0",sourceSnapshots:[{sourceId:"source:BLOCKING",text:"immutable"}],plan:{planId:"P",sceneId:"SC",revisionId:"R2",actions:[{id:"A"}],state:{},shots:[{id:"S01",visualDesign:{description:"40mm"},timing:{estimatedSeconds:4}},{id:"S02",visualDesign:{description:"女方固定48mm近景",cameraMove:"固定"},timing:{estimatedSeconds:4}}]}};
const frames=[{shot:"S01",frame:1,lens:40},{shot:"S01",frame:96,lens:40},{shot:"S02",frame:97,lens:48},{shot:"S02",frame:192,lens:48}];
const intent:LocalBlockingIntent={projectId:"canvas",shotId:"S02",motion:"BLOCKING_LOCAL_LENS",seconds:4,bundleSha256:h,basePlanSha256:hash(j(base)),sceneRevision:h,lensMM:52};
const changed=()=>{const x=structuredClone(base);x.plan.revisionId="R3";x.plan.shots[1].visualDesign.description="女方固定52mm近景";return x};
const prove=(x:unknown,i=intent,rows:unknown=frames)=>proveLocalLensPlan(j(base),j(x),rows,i,h,h);
test("local typed lens delta binds original shared package and new exact Plan bytes",()=>{
    const next=changed(),p=prove(next);
    assert.equal(p.currentPlanSha256,hash(j(next)));
    assert.equal(p.basePlanSha256,hash(j(base)));
    assert.equal(p.sharedBundleSha256,h);
    assert.equal(p.unchangedS01Sha256,hash(JSON.stringify(base.plan.shots[0])));
    assert.equal(p.baseLensMM,48);assert.equal(p.lensMM,52);
    assert.deepEqual(prove(next),p);
});
test("local scope refuses shared changes, source changes, S01, reorder, other S02 fields",()=>{
    for(const mutate of [
        (x:any)=>x.plan.actions.push({id:"B"}),
        (x:any)=>x.sourceSnapshots[0].text="changed",
        (x:any)=>x.plan.shots[0].visualDesign.description="changed",
        (x:any)=>x.plan.shots.reverse(),
        (x:any)=>x.plan.shots[1].timing.estimatedSeconds=5,
        (x:any)=>x.plan.shots[1].visualDesign.cameraMove="pan",
        (x:any)=>x.plan.shots[1].visualDesign.description+=" and move",
        (x:any)=>x.plan.planId="OTHER",
    ]){const x=changed();mutate(x);assert.throws(()=>prove(x));}
});
test("local scope refuses no-op, wrong digest, wrong lens, untyped or extra parameters",()=>{
    assert.throws(()=>prove(base));
    assert.throws(()=>prove(changed(),{...intent,basePlanSha256:"b".repeat(64)}));
    assert.throws(()=>prove(changed(),{...intent,lensMM:48}));
    assert.throws(()=>prove(changed(),{...intent,lensMM:51}));
    assert.throws(()=>localBlockingIntent.parse({...intent,shotId:"S01"}));
    assert.throws(()=>localBlockingIntent.parse({...intent,location:[0,0,0]}));
    assert.throws(()=>localBlockingIntent.parse({...intent,lensMM:55}));
    assert.throws(()=>prove(changed(),intent,frames.slice(0,3)));
    assert.throws(()=>prove(changed(),intent,frames.map((f,n)=>n===3?{...f,lens:49}:f)));
});
