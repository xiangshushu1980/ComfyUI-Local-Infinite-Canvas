test("C4e audit P1-4 actual SDK consumes incomplete wrong-MIME Responses",async()=>{
 const msg={type:"message",id:"msg_fixture"};
 const partial=[{type:"response.created",response:{id:"resp_fixture",created_at:1,model:strata.model}},{type:"response.output_item.added",output_index:0,item:msg},{type:"response.output_text.delta",item_id:msg.id,output_index:0,delta:"partial answer"},{type:"response.output_item.done",output_index:0,item:msg}].map(frame).join("");
 for(const mime of ["text/plain",""]){
  let calls=0;
  const provider=professionalProvider(strata,"",{},async()=>{calls++;return new Response(new TextEncoder().encode(partial+"data: [DONE]\n\n"),{headers:mime?{"content-type":mime}:{}});});
  const result=streamText({...provider,prompt:"fixture",maxRetries:0,onError:()=>{}});
  const errors:string[]=[];
  try{for await(const p of result.fullStream)if(p.type==="error")errors.push(strataFailureCode(p.error));}catch(e){errors.push(strataFailureCode(e));}
  let finish="",text="";
  try{finish=await result.finishReason;text=await result.text;}catch(e){errors.push(strataFailureCode(e));}
  console.log("OBSERVE P1-4 "+JSON.stringify({mime:mime||"absent",calls,finish,text,errors}));
  assert.equal(calls,1);
 }
});
