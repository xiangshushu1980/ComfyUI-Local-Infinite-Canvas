import test from "node:test";
import assert from "node:assert/strict";
import { strataFailureCode } from "./strata-failure.js";
import { ModelExecutionError } from "@infinite-canvas/shared/model-http";
import { subscriptionLoginRequired } from "@infinite-canvas/shared/subscription-status";
test("Strata HTTP errors remain local, including authentication and busy",()=>{
    for(const status of [400,401,403,404,429,500,502,503,504]){
        const code=strataFailureCode(Error("provider error"),status,"AI_APICallError");
        assert.equal(code,"STRATA_HTTP_"+status);assert.equal(subscriptionLoginRequired(code),false);
    }
});
test("Strata resource, timeout, malformed stream and network failures remain distinct",()=>{
    assert.equal(strataFailureCode(new ModelExecutionError("MODEL_BUSY")),"STRATA_MODEL_BUSY");
    assert.equal(strataFailureCode(new ModelExecutionError("MODEL_TASK_PAUSED")),"STRATA_MODEL_TASK_PAUSED");
    assert.equal(strataFailureCode(new Error("timeout"),undefined,"TimeoutError"),"STRATA_MODEL_TIMEOUT");
    assert.equal(strataFailureCode(new Error("malformed"),undefined,"AI_TypeValidationError"),"STRATA_PROTOCOL_ERROR");
    assert.equal(strataFailureCode(new Error("network"),undefined,"AI_APICallError"),"STRATA_MODEL_NETWORK");
    assert.equal(strataFailureCode(new Error("unknown")),"STRATA_FAILED");
    assert.equal(subscriptionLoginRequired("CHATGPT_SUBSCRIPTION_RELOGIN_REQUIRED"),true);
});
