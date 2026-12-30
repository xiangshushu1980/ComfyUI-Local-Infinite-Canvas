test("R4 F8 contradictory idle and invalid resident identity accepted",async t=>{
 let result:unknown;
 t.mock.method(globalThis,"fetch",async()=>Response.json(result));
 result={state:"idle",canRelease:false,leaseId:"11111111-1111-4111-8111-111111111111"};
 assert.deepEqual(await readStrataStatus(),result);
 result={state:"resident",canRelease:true,leaseId:"not-a-uuid"};
 assert.equal(canReleaseStrata(await readStrataStatus()),true);
});
