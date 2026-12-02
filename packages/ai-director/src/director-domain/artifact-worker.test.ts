import {RevisionStore} from "./revision-store.js";
const [root,identity,bindings,adapter,cut]=process.argv.slice(2);
const resource={},s=new RevisionStore(root,{user:{},reviewer:{},resource},JSON.parse(adapter),{bindings:JSON.parse(bindings),simulation:true,clock:()=>1000});
const a=JSON.parse(identity),content=Buffer.from(JSON.stringify({kind:"segment-manifest/1",prompt:"sample"}));
if(cut==="blob"){
    const put=s.blobs.put.bind(s.blobs);
    s.blobs.put=(data)=>{put(data);process.exit(91);};
}
s.recordAdapterReceipt(resource,{...a,outcome:"success",externalId:"ext-"+a.attemptId,evidence:"test-local-fixture",content});
if(cut==="commit") process.exit(92);
s.close();
