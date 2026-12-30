for(const contradiction of [{status:"failed"},{status:"completed",error:{code:"server_error",message:"fixture"}}])test("C4e audit P1-4 full host archives contradictory terminal "+contradiction.status,async t=>{
 const f=await fixture(t,strataProfessionalModel);await f.initialize();
 const storage=await initStorage(join(f.root,"data")),local=f.make("canvas-lab",false);
 const runs=new DirectorTextRuns(storage,skills,{strata:local});await runs.ready;
 try{
  const main=await runs.spawn({projectId,role:"entity",...localSelection});
  f.onResponses(async()=>{
   const item={type:"message",id:"msg_fixture"};
   return sse([created,{type:"response.output_item.added",output_index:0,item},{type:"response.output_text.delta",item_id:item.id,output_index:0,delta:"fixture partial"},{type:"response.output_item.done",output_index:0,item},{type:"response.completed",response:{usage,...contradiction}}]);
  });
  await runs.chat({projectId,threadId:main.threadId,prompt:"fixture contradictory"});
  const done=await waitRun(runs,main.threadId);
  assert.equal(done.status,"completed",done.error);
  const saved=(await storage.read<ArchiveThread>("chats",main.threadId))!.value!;
  assert.equal(saved.items.at(-1)?.role,"assistant");assert.equal(saved.items.at(-1)?.text,"fixture partial");
  assert.equal(models(f),1);
  console.log("REPRO P1-4 contradictory terminal archived as success "+JSON.stringify(contradiction));
 }finally{await runs.close();await storage.close();}
});
