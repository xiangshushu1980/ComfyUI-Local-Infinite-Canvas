import {createRequire} from "node:module";
import {writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
const require=createRequire(import.meta.url);
const {chromium}=require("/home/sean/.npm/_npx/e41f203b7505f1fb/node_modules/playwright");
const base="http://canvas.localhost",id="war170-e1-last-letter";
const health=await fetch("http://127.0.0.1:3000/health").then(r=>r.json());
if(health.clients>0)throw Error("User browser active; no automated interaction");
const browser=await chromium.launch({headless:true,executablePath:"/home/sean/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome",args:["--host-resolver-rules=MAP canvas.localhost 127.0.0.1","--no-proxy-server","--disable-gpu","--disable-background-networking","--no-first-run","--disable-dev-shm-usage"]});
try{
 const p=await browser.newPage({viewport:{width:1500,height:950}});
 const errors=[];p.on("pageerror",e=>errors.push(e.message));
 await p.goto(base+"/canvas/"+id);
 const read=async()=> (await fetch("http://127.0.0.1:3000/api/storage/projects/"+id).then(r=>r.json())).value;
 const summary=()=>read().then(x=>x.nodes.find(n=>n.metadata?.war170Projection==="overall"));
 await p.locator('[data-node-id="war170-script-overall"]').waitFor();
 for(let i=0;i<80;i++){if((await summary()).metadata.scriptLayout==="right-v1")break;await p.waitForTimeout(250);}
 const state=await read(),s=await summary();
 assert.equal(s.metadata.scriptLayout,"right-v1");
 assert.equal(s.metadata.projectionVersion,"N@5");
 assert.ok(state.connections.some(e=>e.kind==="business"&&e.toNodeId===s.id));
 const currentChapters=state.nodes.filter(n=>n.metadata?.scriptObjectKind==="chapter"&&n.metadata?.projectionStatus==="present");
 assert.ok(currentChapters.length>0);
 assert.ok(currentChapters.every(n=>state.connections.some(e=>e.kind==="business"&&e.fromNodeId===s.id&&e.toNodeId===n.id)));
 await p.screenshot({path:new URL("./deployed-smoke.png",import.meta.url).pathname});
 assert.deepEqual(errors,[]);
 const result={summary:s.metadata.projectionVersion,layout:s.metadata.scriptLayout,chapters:currentChapters.length,businessEdges:state.connections.filter(e=>e.kind==="business").length,pageErrors:errors,modelCalls:0};
 await writeFile(new URL("./deployed-smoke.json",import.meta.url),JSON.stringify(result,null,2));
 console.log(JSON.stringify(result));
}finally{await browser.close();}
