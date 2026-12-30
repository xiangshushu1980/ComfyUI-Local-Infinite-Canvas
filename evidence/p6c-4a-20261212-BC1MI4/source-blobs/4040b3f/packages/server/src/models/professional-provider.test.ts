import test from "node:test";
import assert from "node:assert/strict";
import type { ModelChannel } from "@infinite-canvas/shared/channels";
import { professionalModelCandidates, selectProfessionalModel, strataProfessionalModel } from "@infinite-canvas/shared/professional-model-route";

const chat: ModelChannel = {id:"chat",name:"ChatGPT",baseUrl:"http://127.0.0.1:17390",groups:[{id:"chat-group",name:"Subscription",apiKey:"fixture",models:[{name:"gpt-6-luna",capability:"text",scriptId:"canvas-lab-siwc-preview"},{name:"gpt-6.1-terra",capability:"text",scriptId:"canvas-lab-siwc-preview"}]}]};
const strata: ModelChannel = {id:"local",name:"Strata",baseUrl:"http://127.0.0.1:8083",groups:[{id:"local-group",name:"512K",apiKey:"",models:[{name:strataProfessionalModel,capability:"text"}]}]};
test("professional route defaults to ChatGPT and never falls back for an explicit invalid model",()=>{
    assert.equal(selectProfessionalModel([strata,chat],"script")?.model,"gpt-6-luna");
    assert.equal(selectProfessionalModel([chat],"script",{groupId:"missing",model:"gpt-6-luna"}),undefined);
    assert.equal(selectProfessionalModel([strata],"script",undefined,true),undefined);
    assert.equal(professionalModelCandidates([chat,strata],"script").length,2);
});
test("Strata registry is limited to enabled loopback profile and analysis roles",()=>{
    const selection={groupId:"local-group",model:strataProfessionalModel};
    for(const role of ["script","entity"] as const){
        const route=selectProfessionalModel([chat,strata],role,selection,true);
        assert.equal(route?.effort,"xhigh");
        assert.equal(route?.contextWindow,524288);
        assert.equal(route?.profileId,"qwen4-512k");
        assert.equal(route?.providerId,"strata");
        assert.equal(route?.health,"unknown");
        assert.equal(route?.capabilities.reasoningStream,"adapter-required");
        assert.equal(route?.baseURL,"http://127.0.0.1:8083/v1");
        assert.ok(!JSON.stringify(route).includes("apiKey"));
    }
    assert.equal(selectProfessionalModel([strata],"director",selection,true),undefined);
    for(const baseUrl of ["http://127.0.0.1:8082","http://localhost:8083","http://127.0.0.1:8083/wrong","https://example.com","http://127.0.0.1:8083/?key=bad"]){
        assert.equal(selectProfessionalModel([{...strata,baseUrl}],"script",selection,true),undefined);
    }
});
test("ambiguous group and model cannot resolve",()=>{
    assert.equal(professionalModelCandidates([chat,{...chat,id:"other"}],"script").length,0);
});
