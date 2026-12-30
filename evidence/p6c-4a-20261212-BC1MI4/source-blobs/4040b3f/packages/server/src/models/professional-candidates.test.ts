import test from "node:test";
import assert from "node:assert/strict";
import type { ModelChannel } from "@infinite-canvas/shared/channels";
import { strataProfessionalModel } from "@infinite-canvas/shared/professional-model-route";
import { listProfessionalModelCandidates, professionalExecutionIdentity, professionalProviderHealth } from "./professional-candidates.js";
import { selectProfessionalModel } from "@infinite-canvas/shared/professional-model-route";

const chat: ModelChannel = {id:"chat",name:"ChatGPT",baseUrl:"http://127.0.0.1:17390",groups:[{id:"chat-group",name:"Subscription",apiKey:"fixture-secret",models:[{name:"gpt-6-luna",capability:"text",scriptId:"canvas-lab-siwc-preview"}]}]};
const strata: ModelChannel = {id:"local",name:"Strata",baseUrl:"http://127.0.0.1:8083",groups:[{id:"local-group",name:"512K",apiKey:"",models:[{name:strataProfessionalModel,capability:"text"}]}]};
const health = {status:"ok",service:"strata",model:strataProfessionalModel,max_context:524288,loaded:false};
const fake:typeof fetch = async (url, options) => {
    if(String(url).includes("17390")) {
        assert.equal((options?.headers as Record<string,string>).authorization,"Bearer fixture-secret");
        return Response.json({ready:true});
    }
    assert.deepEqual(options?.headers,{});
    return Response.json(health);
};

test("interactive and frozen candidates are distinct; no credential disclosure or implicit local admission",async()=>{
    const interactive=await listProfessionalModelCandidates([strata,chat],"script","interactive",fake);
    assert.equal(interactive.length,2);
    assert.equal(interactive.find(r=>r.isDefault)?.providerId,"chatgpt-siwc");
    assert.equal(interactive.find(r=>r.providerId==="strata")?.admitted,false);
    assert.ok(interactive.every(r=>r.health==="ready"));
    assert.ok(!JSON.stringify(interactive).includes("fixture-secret"));
    assert.equal((await listProfessionalModelCandidates([strata,chat],"script","coordinator",fake)).length,1);
    assert.equal((await listProfessionalModelCandidates([strata,chat],"director","interactive",fake)).length,1);
});

test("health is independent of immutable execution identity; unavailable and invalid profiles fail closed",async()=>{
    const route=selectProfessionalModel([strata],"entity",{groupId:"local-group",model:strataProfessionalModel},true)!;
    assert.equal(await professionalProviderHealth(route,"",async()=>{throw Error("offline")}),"unavailable");
    assert.equal(await professionalProviderHealth(route,"",async()=>Response.json({...health,loaded:true})),"resource-busy");
    assert.equal(await professionalProviderHealth(route,"",async()=>Response.json({...health,max_context:262144})),"configuration-error");
    assert.equal(await professionalProviderHealth(route,"",async()=>new Response(null,{status:401})),"auth-error");
    assert.equal(professionalExecutionIdentity(route),professionalExecutionIdentity({...route}));
    assert.notEqual(professionalExecutionIdentity(route),professionalExecutionIdentity({...route,contextWindow:262144}));
    assert.notEqual(professionalExecutionIdentity(route),professionalExecutionIdentity({...route,effort:"medium"}));
});

test("only verified local residency makes a loaded Strata candidate ready",async()=>{
    const route=selectProfessionalModel([strata],"entity",{groupId:"local-group",model:strataProfessionalModel},true)!;
    const loaded:typeof fetch=async()=>Response.json({...health,loaded:true});
    assert.equal(await professionalProviderHealth(route,"",loaded,{state:"resident",leaseId:"lease-1"}),"ready");
    assert.equal(await professionalProviderHealth(route,"",loaded,{state:"idle"}),"resource-busy");
    assert.equal(await professionalProviderHealth(route,"",fake,{state:"busy"}),"resource-busy");
    assert.equal(await professionalProviderHealth(route,"",fake,{state:"faulted"}),"resource-busy");
});
