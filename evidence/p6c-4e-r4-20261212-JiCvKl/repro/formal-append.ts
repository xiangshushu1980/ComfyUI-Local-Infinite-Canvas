test("R4 F4 definite pre-send model mismatch escapes terminal failure classification",async()=>{
 let posts=0;
 const server=createServer((req,res)=>{
   if(req.method==="POST")posts++;
   res.writeHead(200,{"content-type":"application/json"});
   res.end(JSON.stringify({projectId:"canvas",threadId:roleThreadId("canvas","script"),role:"script",groupId:"fixture",model:"gpt-6.1-terra",status:"idle",skillSha:"b".repeat(64),runId:randomUUID()}));
 });
 server.listen(0,"127.0.0.1");await once(server,"listening");
 try{
  const run=nativeTextExecutor("http://127.0.0.1:"+(server.address() as {port:number}).port);
  await assert.rejects(run({role:"script",projectId:"story",canvasId:"canvas",groupId:"fixture",model:"gpt-6-luna",prompt:"fixture",requestSha:"a".repeat(64),taskId:randomUUID(),attemptId:randomUUID()}),e=>e instanceof Error&&!(e instanceof NativeTextTerminalError)&&e.message==="native main thread unavailable");
  assert.equal(posts,0);
 }finally{server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));}
});
