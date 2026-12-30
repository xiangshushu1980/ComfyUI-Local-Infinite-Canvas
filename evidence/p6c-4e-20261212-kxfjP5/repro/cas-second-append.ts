test("C4e audit P1-2 main archive CAS success and fresh Run save failure leave mixed generation",async t=>{
 const {runs,storage,projectId}=await fixture(t);
 const main=await runs.spawn({projectId,role:"entity"});
 const before=(await storage.read<ArchiveThread>("chats",main.threadId))!.value!;
 const write=storage.save.bind(storage);
 t.mock.method(storage,"save",async(collection:string,key:string,value:any,...rest:any[])=>{
  if(collection==="privateConfig"&&key==="director-text-"+main.threadId&&value?.model==="gpt-6.1-terra")throw Error("fixture fresh Run save failed");
  return (write as any)(collection,key,value,...rest);
 });
 await assert.rejects(runs.manage({projectId,threadId:main.threadId,expectedRunId:main.runId,action:"replace",selection:{groupId:"g",model:"gpt-6.1-terra"}}),/fixture fresh Run save failed/);
 const current=(await storage.read<ArchiveThread>("chats",main.threadId))!.value!;
 assert.notDeepEqual(current,before);assert.match(current.items[0].text,/新主对话/);
 assert.equal((await runs.read(projectId,main.threadId)).runId,main.runId);
 assert.equal((await runs.read(projectId,main.threadId)).model,main.model);
 console.log("REPRO P1-2 new main archive with old run/model identity");
});
