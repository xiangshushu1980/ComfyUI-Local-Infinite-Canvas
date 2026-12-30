test("R4 F2 acknowledged load contradicted by immediate health still unloads",async t=>{
 const f=await fixture(t);await f.initialize();f.flipAfterLoad();
 const local=f.make("canvas-lab",true);
 await assert.rejects(local.gate(run,signal(),async()=>assert.fail("unexpected execution")));
 assert.equal(f.calls.filter(c=>c==="POST 8083/load").length,1);
 assert.equal(f.calls.filter(c=>c==="POST 8083/unload").length,1);
 assert.equal(Object.keys(f.leases).length,0);
});
test("R4 F2 lost resident observation followed by admission rejection still unloads",async t=>{
 const f=await fixture(t);await f.initialize();
 const local=f.make("canvas-lab",true);
 await local.gate(run,signal(),async()=>1);
 f.setLoaded(false);
 local.io.waitMemory=async()=>{f.setLoaded(true);throw Error("fixture memory refusal");};
 await assert.rejects(local.gate(run,signal(),async()=>assert.fail("unexpected execution")));
 assert.equal(f.calls.filter(c=>c==="POST 8083/load").length,1);
 assert.equal(f.calls.filter(c=>c==="POST 8083/unload").length,1);
 assert.equal(Object.keys(f.leases).length,0);
});
