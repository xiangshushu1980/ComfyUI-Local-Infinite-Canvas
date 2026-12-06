import {test} from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";
import {mkdtempSync,rmSync,existsSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {PersonalCanvasPool} from "./personal-canvas-pool.js";
import {createDirectorReadServer} from "./read-http.js";
import {StoryRegistry} from "../director-domain/story-registry.js";

test("new personal canvases initialize explicitly, isolate sources, and recover after restart",async()=>{
    const root=mkdtempSync(join(tmpdir(),"d5-canvas-pool-"));
    let pool:PersonalCanvasPool|undefined;
    let server:ReturnType<typeof createDirectorReadServer>|undefined;
    const origin="http://canvas.localhost";
    try{
        pool=new PersonalCanvasPool(root);
        const registry=new StoryRegistry(join(root,"registry"));
        const lookup=pool.lookup;
        server=createDirectorReadServer({token:"",localPersonal:true,origin,lookup,prepareCanvas:pool.prepare,operator:{owner:"",reviewer:"",lookup}});
        server.listen(0,"127.0.0.1");await once(server,"listening");
        const base="http://127.0.0.1:"+(server.address() as {port:number}).port;
        const call=async(route:string,canvasId:string,input:object={},o=origin)=>{
            const res=await fetch(base+"/director/operator/"+route,{method:"POST",headers:{"content-type":"application/json",origin:o},body:JSON.stringify({canvasId,...input})});
            const body=await res.json();return {status:res.status,result:body.value?.result,error:body.error};
        };
        const first=await call("script/state","new-canvas-A");
        assert.deepEqual(first.result,{bound:false,sourceImported:false,complete:false,tasks:[],attempts:[]});
        assert.equal(registry.list().length,0);
        assert.equal((await call("script/prepare","new-canvas-A",{},"http://example.org")).status,403);
        assert.equal((await call("script/prepare","../other")).status,409);
        assert.equal((await call("script/import","new-canvas-A",{text:"原文 A"})).status,404);
        assert.equal(registry.list().length,0);
        assert.equal((await call("script/prepare","new-canvas-A")).result.bound,true);
        assert.equal((await call("script/prepare","new-canvas-A")).result.complete,false);
        assert.equal(registry.list().length,1);
        assert.equal((await call("script/import","new-canvas-A",{text:"原文 A"})).status,200);
        assert.equal((await call("script/state","new-canvas-A")).result.sourceImported,true);
        assert.equal((await call("script/state","new-canvas-B")).result.bound,false);
        assert.equal((await call("script/prepare","new-canvas-B")).result.bound,true);
        assert.equal((await call("script/import","new-canvas-B",{text:"原文 B"})).status,200);
        assert.equal((await call("script/source","new-canvas-A")).result.text,"原文 A");
        assert.equal((await call("script/source","new-canvas-B")).result.text,"原文 B");
        assert.equal((await call("script/import","new-canvas-A",{text:"改变冻结原文"})).status,409);
        assert.equal(registry.list().length,2);
        assert.equal(new Set(registry.list().map(e=>e.authorityRoot)).size,2);
        assert.ok(registry.list().every(e=>existsSync(join(e.authorityRoot!,"domain.sqlite"))));
        server.closeAllConnections();await new Promise<void>(r=>server!.close(()=>r()));server=undefined;
        await pool.stop();pool=new PersonalCanvasPool(root);
        assert.equal(pool.lookup("new-canvas-A")?.readScriptSource()?.text,"原文 A");
        assert.equal(pool.lookup("new-canvas-B")?.readScriptSource()?.text,"原文 B");
        assert.equal(pool.lookup("never-prepared"),undefined);
        assert.equal(pool.prepare("new-canvas-A"),pool.lookup("new-canvas-A"));
        assert.equal(registry.list().length,2);
    }finally{
        if(server){server.closeAllConnections();await new Promise<void>(r=>server!.close(()=>r()));}
        await pool?.stop();rmSync(root,{recursive:true,force:true});
    }
});
