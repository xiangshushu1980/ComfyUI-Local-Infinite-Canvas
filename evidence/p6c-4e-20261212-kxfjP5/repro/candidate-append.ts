test("C4e audit P2-1 registry accepts known SIWC wrong path while health refuses",async()=>{
 const ch={...chat,baseUrl:"http://127.0.0.1:17390/private"};
 const route=selectProfessionalModel([ch],"script")!;
 assert.ok(route);assert.equal(route.baseURL,"http://127.0.0.1:17390/private/v1");
 assert.equal(await professionalProviderHealth(route,"fixture",fake),"configuration-error");
 console.log("REPRO P2-1 accepted default with configuration-error health");
});
test("C4e audit P2-4 unresolved local probe blocks entire remote candidate list",async()=>{
 let resume!:()=>void;const wait=new Promise<void>(r=>resume=r);let settled=false;
 const result=listProfessionalModelCandidates([strata,chat],"script","interactive",fake,true,async()=>{await wait;return {state:"idle"};}).then(v=>{settled=true;return v;});
 await new Promise(r=>setTimeout(r,100));assert.equal(settled,false);resume();const rows=await result;assert.equal(rows.find(r=>r.providerId==="chatgpt-siwc")?.health,"ready");
 console.log("REPRO P2-4 remote candidates remain blocked by pending local status");
});
