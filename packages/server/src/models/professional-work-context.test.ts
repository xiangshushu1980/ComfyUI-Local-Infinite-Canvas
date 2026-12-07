import {test} from "node:test";
import assert from "node:assert/strict";
import {ProfessionalWorkContext,missingContext,workContextPrefix,nodeContextPrefix} from "./professional-work-context.js";

test("versioned work context is deterministic, scoped, bounded and invalidates only changed knowledge",async()=>{
    const candidate={role:"script",domain:"N",sourceRef:"S@1",sourceSha:"a".repeat(64),approved:false,
        overall:{story:"小说背景",theme:"主题",arc:"人物变化",structure:"结构",reveal:"揭示"},
        chapters:[{ref:"CH1",title:"第一章",function:"章功能",scenes:["SC1"]}],
        scenes:[{ref:"SC1",chapter:"CH1",title:"场景",location:"未知",goal:"目标",evidence:[{quote:"证据",start:0,end:2}]}],
        events:[],reveal:[],gaps:[],analysis:[]};
    let n=1,source=1,reads=0,objects=0,catalogs=0,docReads=0,docVersion=1,down=false,removed=false;
    const context=new ProfessionalWorkContext(async(_p,route,input)=>{
        if(route==="knowledge/catalog"){
            catalogs++;
            if(down)return null;
            return {entries:[
                {ref:"S@"+source,kind:"source",sha256:"a".repeat(64),status:"immutable"},
                {ref:"N@"+n,kind:"script",sha256:String(n).repeat(64),status:"candidate"},
                {ref:"MD-1@"+docVersion,kind:"document",sha256:String(docVersion).repeat(64),status:"working",title:"节点文档"}
            ]};
        }
        objects++;
        assert.equal(input?.snapshotRef,"N@"+n);
        return [{objectRef:"N",ref:"N.v"+n,status:"present"},{objectRef:"CH1",ref:"CH1.v1",status:"present"},{objectRef:"SC1",ref:"SC1.v"+(removed?2:1),status:removed?"removed":"present"}];
    },async(_p,ref)=>{
        if(ref.startsWith("MD-")){docReads++;return {status:"available",result:{ref,body:"文档".repeat(1000),title:"节点文档",status:"working"}};}
        reads++;
        return {status:"available",result:{ref,sha256:String(n).repeat(64),body:{...candidate,overall:{...candidate.overall,theme:"主题"+n}}}};
    });
    const a=await context.load("a"),b=await context.load("a");
    assert.deepEqual(a.message,b.message);
    assert.equal(reads,1);assert.equal(objects,1);assert.equal(catalogs,2);
    assert.ok(!missingContext([a.message],b.message));
    assert.ok((a.message.content as string).startsWith(workContextPrefix));
    const node=await context.node("a","SC1.v1",a);
    assert.ok((node.content as string).startsWith(nodeContextPrefix));
    assert.ok((node.content as string).includes("证据"));
    assert.deepEqual(node,await context.node("a","SC1.v1",b));
    const d=await context.node("a","MD1.v1",a);
    assert.ok((d.content as string).includes("截短"));
    assert.deepEqual(d,await context.node("a","MD1.v1",b));
    assert.equal(docReads,1);
    docVersion=2;
    const c=await context.load("a");
    assert.deepEqual(a.message,c.message);assert.equal(reads,1);
    const newDoc=await context.node("a","MD1.v1",c);
    assert.ok(missingContext([d],newDoc));assert.equal(docReads,2);
    assert.ok((newDoc.content as string).includes("MD1.v2"));
    n=2;removed=true;
    const changed=await context.load("a");
    assert.ok(missingContext([a.message],changed.message));
    assert.equal(reads,2);
    const gone=await context.node("a","SC1.v1",changed);
    assert.ok((gone.content as string).includes('"currentStatus":"removed"'));
    assert.ok((gone.content as string).includes("SC1.v1"));
    source=2;
    const appended=await context.load("a");
    assert.ok(missingContext([changed.message],appended.message));
    assert.ok((appended.message.content as string).includes('"analyzedSource":"S@1"'));
    assert.equal(reads,2);
    await context.load("b");assert.equal(reads,3);
    down=true;
    const failed=await context.load("a");
    assert.ok((failed.message.content as string).includes('"status":"unavailable"'));
    assert.ok(!failed.cache);
    assert.equal(reads,3);
});
