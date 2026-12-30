test("C4e audit P1-5 formal selection accepts same group/model with different identity",()=>{
 const candidate={...luna,executionIdentity:"b"};
 const old={...luna,modelBinding:{providerId:"chatgpt-siwc",executionIdentity:"a"}};
 assert.equal(selectFormalModel([candidate],old),candidate);
 console.log("REPRO P1-5 old bound identity a, formal candidate b accepted");
});
