import {test} from "node:test";
import assert from "node:assert/strict";
import {applyOps} from "../../packages/shared/src/canvas/ops/apply.js";
import type {CanvasSnapshot} from "@infinite-canvas/plugin-sdk";
import {projectDocument} from "./src/document-projection.js";
import {projectionIdentity,projectionDataChanged} from "../../packages/shared/src/canvas/ops/projection.js";
import {projectScript,scriptSemanticTerms,sceneSourceTime,type ScriptKnowledge} from "./src/script-projection.js";
const key=(x:string)=>"war170-script-"+x;
const source={id:"source",type:"text",title:"S@1",position:{x:0,y:0},width:300,height:200,metadata:{content:"原文",war170SourceSha:"a".repeat(64)}};
const initial={projectId:"fixture",revision:0,nodes:[source],connections:[],selection:{nodeIds:[],connectionId:null},viewport:{x:0,y:0,k:1},canUndo:false,canRedo:false} as CanvasSnapshot;
const chapters=[1,2].map(n=>({ref:"C"+n,title:"chapter "+n,function:"function",scenes:[1,2].map(i=>"SC"+((n-1)*2+i))}));
const scenes=chapters.flatMap(c=>c.scenes.map(ref=>({ref,chapter:c.ref,title:ref,location:"house",seconds:5,goal:"goal",conflict:"conflict",turn:"turn",inState:"in",outState:"out",continuity:"continuity",evidence:[{quote:"原文",start:0,end:2}]})));
const k:ScriptKnowledge={ref:"N@2",sha256:"b".repeat(64),candidate:{overall:{story:"story",theme:"theme",arc:"arc",structure:"structure",reveal:"reveal"},chapters,scenes,events:[],reveal:[],gaps:[],analysis:[]}};
const apply=(s:CanvasSnapshot,ops:ReturnType<typeof projectScript>)=>applyOps(s as any,ops) as CanvasSnapshot;
test("E1c-3 real native ops: seven cards/seven native business edges, exact ref/SHA, idempotence, manual partial/all restoration",()=>{
    const ops=projectScript(initial,"source",k);
    assert.equal(ops.filter(x=>x.type==="add_node").length,7);
    assert.equal(ops.filter(x=>x.type==="group_nodes").length,0);
    assert.equal(ops.filter(x=>x.type==="connect_nodes").length,7);
    const first=apply(initial,ops);
    assert.equal(first.nodes.length,8);
    assert.equal(first.connections.length,7);
    assert.ok(first.connections.every(e=>e.kind==="business"));
    for(const e of first.connections){const a=first.nodes.find(n=>n.id===e.fromNodeId)!,b=first.nodes.find(n=>n.id===e.toNodeId)!;assert.ok(b.position.x>=a.position.x+a.width);}
    const c1=first.nodes.find(n=>n.id===key("C1"))!,c2=first.nodes.find(n=>n.id===key("C2"))!;
    assert.equal(c1.position.x,c2.position.x);assert.ok(c2.position.y>c1.position.y+c1.height);

    assert.equal(projectScript(first,"source",k).length,0);
    const moved=apply(first,[{type:"update_node",id:key("SC1"),patch:{position:{x:2500,y:2300},width:880,height:400}}]);
    const newer={...k,ref:"N@3",sha256:"c".repeat(64)};
    const next=apply(moved,projectScript(moved,"source",newer));
    const old=moved.nodes.find(n=>n.id===key("SC1"))!,fresh=next.nodes.find(n=>n.id===old.id)!;
    assert.deepEqual(fresh.position,old.position);assert.equal(fresh.width,880);assert.equal(fresh.height,400);
    assert.equal(fresh.metadata?.war170Knowledge,"N@3");
    assert.equal(apply(next,[{type:"delete_node",ids:[key("SC2")]}]).nodes.length,next.nodes.length-1);
    assert.equal(apply(next,[{type:"replace_graph",graph:{nodes:next.nodes.filter(n=>n.id!==key("SC2")),connections:[]}}]).nodes.length,next.nodes.length-1);
    // Simulate a missing legacy snapshot, not an allowed user deletion.
    const partial=apply(next,[{type:"delete_node",ids:[key("SC2")]}]);
    const restored=apply(partial,projectScript(partial,"source",k));
    assert.equal(restored.nodes.length,8);assert.equal(restored.nodes.find(n=>n.id===key("SC1"))?.metadata?.war170Knowledge,"N@2");
    assert.equal(projectScript(restored,"source",k).length,0);
    assert.throws(()=>projectScript({...restored,nodes:restored.nodes.filter(n=>n.id!=="source"),connections:[]},"source",k),/找不到原文/);
});
test("E1c-3 preserves user group and rejects collisions",()=>{
    const first=apply(initial,projectScript(initial,"source",k));
    const user=apply(first,[{type:"group_nodes",ids:[key("SC1"),"source"],id:"user-group",title:"User group"}]);
    const next=apply(user,projectScript(user,"source",{...k,ref:"N@3"}));
    assert.equal(next.nodes.find(n=>n.id===key("SC1"))?.metadata?.groupId,"user-group");
    assert.deepEqual(next.nodes.find(n=>n.id==="user-group"),user.nodes.find(n=>n.id==="user-group"));
    const collision=apply(initial,[{type:"add_node",node:{...source,id:key("overall")}}]);
    assert.throws(()=>projectScript(collision,"source",k),/冲突/);
});

test("R4 summary, expanded related projection, history, remove absent views and binding protection",()=>{
    const summary=apply(initial,projectScript(initial,"source",k,"existing"));
    assert.equal(summary.nodes.length,2);
    const expanded=apply(summary,projectScript(summary,"source",k,"related"));
    assert.equal(expanded.nodes.length,8);
    assert.equal(projectScript(expanded,"source",k).length,0);
    const nextKnowledge={...k,ref:"N@3",candidate:{...k.candidate,chapters:[k.candidate.chapters[0]],scenes:k.candidate.scenes.slice(0,2)}};
    const next=apply(expanded,projectScript(expanded,"source",nextKnowledge,"existing"));
    assert.equal(next.nodes.length,5);
    assert.equal(next.nodes.find(n=>n.id===key("SC4")),undefined);
    const previous=apply(next,projectScript(next,"source",k,"related","N@3"));
    assert.equal(previous.nodes.find(n=>n.id===key("SC4"))?.metadata?.projectionStatus,"present");
    assert.equal(previous.nodes.find(n=>n.id===key("overall"))?.metadata?.projectionLatest,"N@3");
    assert.equal(new Set(previous.nodes.map(projectionIdentity).filter(Boolean)).size,7);
    const sc=previous.nodes.find(n=>n.id===key("SC1"))!;
    assert.throws(()=>apply(previous,[{type:"add_node",node:{...sc,id:"duplicate"}}]),/PROJECTION_ID_EXISTS/);
    assert.equal(apply(previous,[{type:"delete_node",ids:[key("SC1"),"source"]}]).nodes.length,previous.nodes.length-2);
    assert.throws(()=>apply(previous,[{type:"update_node",id:sc.id,metadata:{businessProjection:"fake"}}]),/PROJECTION_PROTECTED/);
    assert.equal(projectionDataChanged(previous,apply(previous,[{type:"move_nodes",items:[{id:sc.id,dx:40}]}])),false);
    assert.equal(projectionDataChanged(previous,next),true);
    const doc={ref:"MD-note@1",sha256:"e".repeat(64),status:"working",owner:"script",title:"note",body:"# note"};
    const withDoc=apply(previous,projectDocument(previous,doc));
    const doc2={...doc,ref:"MD-note@2",body:"# changed",sha256:"f".repeat(64)};
    const updated=apply(withDoc,projectDocument(withDoc,doc2));
    assert.equal(updated.nodes.length,withDoc.nodes.length);
    assert.equal(updated.nodes.find(n=>n.id==="war170-document-MD-note")?.metadata?.projectionVersion,"MD-note@2");
    assert.equal(projectDocument(updated,doc2).length,0);
    assert.equal(apply(updated,[{type:"delete_node",ids:["war170-document-MD-note"]}]).nodes.length,updated.nodes.length-1);
});

test("D2 remembered range creates only requested chapter scenes and restores deletion",async()=>{
 const {rangeAfterAction,collapsedScriptIds}=await import("./src/script-projection.js");
 const none={chapters:false,expanded:[]};
 const summary=apply(initial,projectScript(initial,"source",k,"related",k.ref,none));
 assert.equal(summary.nodes.length,2);
 const ch=rangeAfterAction(none,{ref:"overall",action:"expand"},k);
 const chaptersOnly=apply(summary,projectScript(summary,"source",k,"related",k.ref,ch));
 assert.equal(chaptersOnly.nodes.length,4);
 const range=rangeAfterAction(ch,{ref:"C2",action:"expand"},k);
 const expanded=apply(chaptersOnly,projectScript(chaptersOnly,"source",k,"related",k.ref,range));
 assert.equal(expanded.nodes.length,6);assert.ok(!expanded.nodes.some(n=>n.id===key("SC1")));
 const deleted=apply(expanded,[{type:"delete_node",ids:[key("SC3")]}]);
 const restored=apply(deleted,projectScript(deleted,"source",k,"related",k.ref,range));
 assert.ok(restored.nodes.some(n=>n.id===key("SC3")));
 const collapsed=rangeAfterAction(range,{ref:"C2",action:"collapse"},k);
 const ids=collapsedScriptIds(restored,k,collapsed);
 const closed=apply(restored,[{type:"delete_node",ids}]);
 assert.equal(apply(closed,projectScript(closed,"source",k,"related",k.ref,collapsed)).nodes.length,4);
});

test("R1 migrates only legacy auto groups, preserves user edges and layouts after migration",()=>{
 const first=apply(initial,projectScript(initial,"source",k));
 const legacy=apply(first,[
   ...first.nodes.filter(n=>n.metadata?.war170Projection).map(n=>({type:"update_node" as const,id:n.id,metadata:{scriptLayout:"old"}})),
   {type:"group_nodes",ids:[key("C1"),key("SC1"),key("SC2")],id:key("group-C1"),title:"legacy"},
   {type:"update_node",id:key("group-C1"),metadata:{war170ProjectionGroup:"C1"}},
   {type:"connect_nodes",connection:{id:"manual-link",fromNodeId:"source",toNodeId:key("overall")}},
 ]);
 const next=apply(legacy,projectScript(legacy,"source",k));
 assert.ok(!next.nodes.some(n=>n.id===key("group-C1")));
 assert.equal(next.connections.filter(e=>e.kind==="business").length,7);
 assert.ok(next.connections.some(e=>e.id==="manual-link"&&!e.kind));
 assert.equal(projectScript(next,"source",k).length,0);
 const moved=apply(next,[{type:"move_nodes",items:[{id:key("SC1"),dx:900,dy:400}]}]);
 assert.deepEqual(apply(moved,projectScript(moved,"source",{...k,ref:"N@3"})).nodes.find(n=>n.id===key("SC1"))?.position,moved.nodes.find(n=>n.id===key("SC1"))?.position);
 const userLinked=apply(legacy,[{type:"connect_nodes",connection:{id:"group-link",fromNodeId:key("group-C1"),toNodeId:key("C2")}}]);
 const keep=apply(userLinked,projectScript(userLinked,"source",k));
 assert.ok(keep.nodes.some(n=>n.id===key("group-C1")));
 assert.ok(keep.connections.some(e=>e.id==="group-link"));
});

test("R2 every selected version has only its valid refs, stale views and edges removed, source/doc unaffected",()=>{
 const first=apply(initial,projectScript(initial,"source",k));
 const doc={ref:"MD-note@1",sha256:"e".repeat(64),status:"working",owner:"script",title:"note",body:"# note"};
 const both=apply(first,projectDocument(first,doc));
 const newCh={...k.candidate.chapters[0],ref:"CH9",scenes:["SC9"]};
 const newScene={...k.candidate.scenes[0],ref:"SC9",chapter:"CH9"};
 const newer={...k,ref:"N@7",sha256:"c".repeat(64),candidate:{...k.candidate,chapters:[newCh],scenes:[newScene]}};
 const current=apply(both,projectScript(both,"source",newer));
 const refs=current.nodes.filter(n=>n.metadata?.war170Projection).map(n=>n.metadata?.war170Projection);
 assert.deepEqual(refs,["overall","CH9","SC9"]);
 assert.ok(current.nodes.filter(n=>n.metadata?.war170Projection).every(n=>n.metadata?.projectionVersion==="N@7"));
 assert.equal(current.connections.filter(e=>e.kind==="business").length,3);
 assert.ok(current.nodes.some(n=>n.id==="war170-document-MD-note"));
 const old=apply(current,projectScript(current,"source",k,"related","N@7"));
 assert.equal(old.nodes.filter(n=>n.metadata?.war170Projection).length,7);
 assert.ok(old.nodes.filter(n=>n.metadata?.war170Projection).every(n=>n.metadata?.projectionVersion==="N@2"&&n.metadata?.projectionStatus==="present"));
 assert.equal(old.connections.filter(e=>e.kind==="business").length,7);
});
test("R2 semantic terms derive only from explicit scene metadata, time header and source hints",()=>{
 const scene={...k.candidate.scenes[0],location:"咖啡馆，窗边",seconds:20,evidence:[{quote:"- SC1 咖啡馆/傍晚/20秒：林雨坐在窗边。",start:0,end:25}]};
 const knowledge={...k,candidate:{...k.candidate,scenes:[scene],events:[{ref:"EV1",kind:"fact",text:"交信",scene:scene.ref,causes:[]}]}};
 const hints=[{kind:"person" as const,text:"林雨"}];
 const terms=scriptSemanticTerms(knowledge,hints);
 assert.equal(sceneSourceTime(scene.evidence),"傍晚");
 for(const term of [{kind:"person",text:"林雨"},{kind:"location",text:"咖啡馆"},{kind:"time",text:"傍晚"},{kind:"time",text:"20 秒"},{kind:"event",text:"EV1"}])assert.ok(terms.some(t=>t.kind===term.kind&&t.text===term.text));
 assert.equal(sceneSourceTime([{quote:"没有明确时间",start:0,end:7}]),"");
});

test("object revisions display natural titles and update only the changed object's revision metadata",()=>{
    const first={...k,objectVersions:{N:"N.v1",C1:"CH1.v1",C2:"CH2.v1",SC1:"SC1.v1",SC2:"SC2.v1",SC3:"SC3.v1",SC4:"SC4.v1"}};
    const view=apply(initial,projectScript(initial,"source",first));
    const old=view.nodes.find(n=>n.id===key("SC1"))!;
    assert.equal(old.metadata?.scriptObjectVersion,"SC1.v1");
    assert.equal(old.title,scenes[0].title);
    const next={...first,ref:"N@3",objectVersions:{...first.objectVersions,SC1:"SC1.v2"},candidate:{...k.candidate,scenes:[{...scenes[0],turn:"changed"},...scenes.slice(1)]}};
    const updated=apply(view,projectScript(view,"source",next));
    assert.equal(updated.nodes.find(n=>n.id===key("SC1"))?.metadata?.scriptObjectVersion,"SC1.v2");
    assert.equal(updated.nodes.find(n=>n.id===key("SC2"))?.metadata?.scriptObjectVersion,"SC2.v1");
    assert.deepEqual(updated.nodes.find(n=>n.id===key("SC1"))?.position,old.position);
    assert.deepEqual(projectScript(updated,"source",next),[]);
});

test("D6 novel scene uses story time and duration without inventing playback seconds",()=>{
    const novel={...k,candidate:{...k.candidate,scenes:k.candidate.scenes.map(({seconds,...scene})=>({...scene,storyTime:"三年前",eventDuration:"未知",narrativeMode:"memory"}))}};
    const view=apply(initial,projectScript(initial,"source",novel));
    const scene=view.nodes.find(n=>n.id===key("SC1"))!;
    assert.match(JSON.stringify(scene.metadata),/三年前/);
    assert.match(JSON.stringify(scene.metadata),/事件持续时间/);
    assert.doesNotMatch(JSON.stringify(scene.metadata),/undefined 秒/);
    assert.ok(scriptSemanticTerms(novel).some(t=>t.text==="三年前"));
    assert.ok(!scriptSemanticTerms(novel).some(t=>t.text==="undefined 秒"||t.text==="未知"));
});

test("I4 D7 projects bound chapter/scene functions without undefined legacy fields or source drift",()=>{
 const chapter={ref:"C1",title:"新章",scenes:["SC1"],functionRef:"A1"};
 const scene={ref:"SC1",chapter:"C1",title:"新场",location:"室内",evidence:[{quote:"原文",start:0,end:2}],functionRef:"A2"};
 const docs=[1,2].map(n=>({ref:"A"+n,kind:"inference",text:"功能摘要",document:{status:"bound",ref:"MD-"+n+"@2",sha256:"d".repeat(64)}}));
 const d7:ScriptKnowledge={...k,ref:"N@3",candidate:{...k.candidate,sourceRef:"S@2",coverage:{sourceLength:10,chapters:[{range:{start:0,end:2}}]},chapters:[chapter],scenes:[scene],analysis:docs}};
 const result=apply(initial,projectScript(initial,"source",d7));
 const card=result.nodes.find(n=>n.id===key("SC1"))!;
 assert.match(String(card.metadata?.scriptDetail),/MD-2@2/);
 assert.match(String(card.metadata?.scriptDetail),/原文依据 S@2/);
 assert.ok(!JSON.stringify(result.nodes).includes("undefined"));
 assert.match(String(result.nodes.find(n=>n.id===key("overall"))?.metadata?.content),/尾部未分析/);
 assert.equal(projectScript(result,"source",d7).length,0);
});
