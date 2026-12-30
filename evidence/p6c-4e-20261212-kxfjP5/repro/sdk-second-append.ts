test("C4e audit contradictory terminal and trailing event behavior in actual SDK",async()=>{
 const msg={type:"message",id:"msg_fixture"};
 const partial=[{type:"response.created",response:{id:"resp_fixture",created_at:1,model:strata.model}},{type:"response.output_item.added",output_index:0,item:msg},{type:"response.output_text.delta",item_id:msg.id,output_index:0,delta:"fixture partial"},{type:"response.output_item.done",output_index:0,item:msg}].map(frame).join("");
 const completed=frame({type:"response.completed",response:{usage,status:"completed"}});
 const failed=frame({type:"response.failed",sequence_number:6,response:{usage,status:"failed",error:{code:"server_error",message:"fixture"}}});
 for(const [name,mime,tail] of [
  ["completed-failed-status","text/event-stream",frame({type:"response.completed",response:{usage,status:"failed"}})],
  ["completed-error","text/event-stream",frame({type:"response.completed",response:{usage,status:"completed",error:{code:"server_error",message:"fixture"}}})],
  ["completed-then-failed","text/event-stream",completed+failed],
  ["completed-done-trailing","text/event-stream",completed+"data: [DONE]\n\n"+failed],
  ["wrong-mime-completed-failed","text/plain",completed+failed]
 ]){
  const provider=professionalProvider(strata,"",{},async()=>new Response(partial+tail,{headers:{"content-type":mime}}));
  const result=streamText({...provider,prompt:"fixture",maxRetries:0,onError:()=>{}});
  const errors:string[]=[];try{for await(const p of result.fullStream)if(p.type==="error")errors.push(strataFailureCode(p.error));}catch(e){errors.push(strataFailureCode(e));}
  let finish="",text="";try{finish=await result.finishReason;text=await result.text;}catch(e){errors.push(strataFailureCode(e));}
  console.log("OBSERVE terminal "+JSON.stringify({name,finish,text,errors}));
 }
});
