test("C4e audit P1-3 final loaded=false profile sample still permits dispatch",async t=>{
 const f=await fixture(t,strataProfessionalModel);await f.initialize();
 const local=f.make("canvas-lab",false);
 const profile=local.io.assertDispatchProfile!;
 let sends=0;
 local.io.assertDispatchProfile=async s=>{f.overrideHealth(false);try{await profile(s);}finally{f.overrideHealth(undefined);}};
 await local.gate(run,signal(),async(_s,dispatch)=>dispatch(async()=>{sends++;return 1;}));
 assert.equal(sends,1);
 console.log("REPRO P1-3 latest profile loaded=false; send callback dispatched");
});
test("C4e audit P1-3 final loaded=true profile sample still submits cold load",async t=>{
 const f=await fixture(t,strataProfessionalModel);await f.initialize();
 const local=f.make("canvas-lab",false),load=local.io.load;
 local.io.load=async(s,p)=>{f.overrideHealth(true);try{await load(s,p);}finally{f.overrideHealth(undefined);}};
 await local.gate(run,signal(),async()=>1);
 assert.equal(f.calls.filter(x=>x==="POST 8083/load").length,1);
 console.log("REPRO P1-3 latest profile loaded=true; cold load POST dispatched");
});
