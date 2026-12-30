import {createRequire} from "node:module";
import {writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
const require=createRequire(import.meta.url);
const {chromium}=require("/home/sean/.npm/_npx/e41f203b7505f1fb/node_modules/playwright");
const id="war170-e1-last-letter";
const base="http://127.0.0.1:3000";
const read=async()=> (await fetch(base+"/api/storage/projects/"+id).then(r=>r.json())).value;
const latest=(await fetch("http://127.0.0.1:17380/director/operator/script/latest",{method:"POST",headers:{"content-type":"application/json",origin:"http://canvas.localhost"},body:JSON.stringify({canvasId:id})}).then(r=>r.json())).value.result;
const before=await read(),summary=before.nodes.find(n=>n.metadata?.war170Projection==="overall");
assert.equal(summary.metadata.projectionVersion,latest.ref,"Do not switch an intentionally selected historical view");
const browser=await chromium.launch({headless:true,executablePath:"/home/sean/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome",args:["--host-resolver-rules=MAP canvas.localhost 127.0.0.1","--no-proxy-server","--disable-gpu","--disable-background-networking","--no-first-run","--disable-dev-shm-usage"]});
try{
 const p=await browser.newPage({viewport:{width:1500,height:950}});
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 const client=new Promise(resolve=>p.on("response",r=>{try{const u=new URL(r.url());if(u.pathname==="/canvas/state"&&r.status()===200){const d=r.request().postDataJSON();if(d.snapshot?.projectId===id&&d.pluginTools===true)resolve(u.searchParams.get("clientId"));}}catch{}}));
 await p.goto("http://canvas.localhost/canvas/"+id);
 const clientId=await Promise.race([client,new Promise((_,reject)=>setTimeout(()=>reject(Error("Fresh client not registered")),12000))]);
 assert.ok(clientId);
 // Explicitly address only the fresh client. This changes the managed presentation, not the authoritative source/knowledge.
 const result=await p.evaluate(async({id,clientId,ref,sha256})=>{
   const post=async(path,data)=>{const r=await fetch(path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data)});if(!r.ok)throw Error(path+" "+r.status);return (await r.json()).result;};
   let tool;
   for(let i=0;i<25;i++){const descriptors=await post("/api/tools/list",{clientId,projectId:id});tool=descriptors.find(x=>x.name==="plugin_call_canvas-lab-director_script_present");if(tool)break;await new Promise(r=>setTimeout(r,400));}
   if(!tool)throw Error("New projection plugin unavailable");
   return post("/api/tools",{clientId,projectId:id,name:tool.name,input:{binding:tool.binding,input:{ref,sha256,mode:"auto",scope:"related"}}});
 },{id,clientId,ref:latest.ref,sha256:latest.sha256});
 const refs=["overall",...latest.candidate.chapters.map(c=>c.ref),...latest.candidate.scenes.map(s=>s.ref)];
 const after=await read(),ns=after.nodes.filter(n=>n.metadata?.war170Projection);
 assert.equal(ns.length,refs.length);
 assert.ok(ns.every(n=>n.metadata.projectionVersion===latest.ref&&n.metadata.scriptLayout==="right-v2"&&n.metadata.projectionStatus==="present"&&refs.includes(n.metadata.war170Projection)));
 assert.equal(after.connections.filter(e=>e.kind==="business").length,refs.length);
 const hints=ns[0].metadata.scriptSemanticTerms.filter(t=>t.kind==="person").map(t=>t.text);
 assert.deepEqual(hints.sort(),["林雨","陈默"].sort());
 assert.deepEqual(errors,[]);
 const proof={version:latest.ref,nodes:ns.length,businessEdges:after.connections.filter(e=>e.kind==="business").length,stale:0,personTerms:hints,tool:result.status,pageErrors:errors,modelCalls:0};
 await writeFile(new URL("./deployed-smoke.json",import.meta.url),JSON.stringify(proof,null,2));
 console.log(JSON.stringify(proof));
}finally{await browser.close();}
