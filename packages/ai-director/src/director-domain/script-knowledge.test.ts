import {test} from "node:test";
import assert from "node:assert/strict";
import {scriptSource,validateScriptCandidate} from "./script-knowledge.js";
const source=scriptSource("story","canvas","甲说你好。");
const a={quote:"你好",start:2,end:4};
const candidate=()=>({role:"script",domain:"N",sourceRef:"S@1",sourceSha:source.sha256,approved:false,
  overall:{story:"故事",theme:"候选主题",arc:"候选弧光",structure:"结构",reveal:"揭示"},
  chapters:[{ref:"C1",title:"章节",function:"引入",scenes:["SC1"]}],
  scenes:[{ref:"SC1",chapter:"C1",title:"场次",location:"室内",seconds:10,goal:"交流",conflict:"未知",turn:"说话",inState:"未知",outState:"已说话",continuity:"未知",evidence:[a]}],
  events:[{ref:"E1",kind:"fact",text:"说你好",scene:"SC1",causes:[],evidence:[a]}],reveal:[],
  gaps:[{ref:"G1",kind:"unknown",text:"动机未知",evidence:[]}],analysis:[]});
test("valid S@1 candidate uses traceable evidence and stays unapproved",()=>assert.deepEqual(validateScriptCandidate(source,candidate()),candidate()));
test("stale source, role, approval and tampering rejected",()=>{
  assert.throws(()=>validateScriptCandidate(scriptSource("story","canvas","不同文本"),candidate()),/stale source/);
  assert.throws(()=>validateScriptCandidate({...source,text:"tampered"},candidate()),/integrity/);
  assert.throws(()=>validateScriptCandidate(source,{...candidate(),role:"entity"}));
  assert.throws(()=>validateScriptCandidate(source,{...candidate(),approved:true}));
});
test("facts require exact source anchors and valid chapter/event refs",()=>{
  const c=candidate();
  assert.throws(()=>validateScriptCandidate(source,{...c,events:[{...c.events[0],evidence:[]}]}),/fact requires/);
  assert.throws(()=>validateScriptCandidate(source,{...c,events:[{...c.events[0],evidence:[{...a,quote:"伪造"}]}]}),/anchor mismatch/);
  assert.throws(()=>validateScriptCandidate(source,{...c,events:[{...c.events[0],causes:["E2"]}]}),/causal ref/);
  assert.throws(()=>validateScriptCandidate(source,{...c,chapters:[{...c.chapters[0],scenes:["SC2"]}]}),/order mismatch/);
  assert.throws(()=>validateScriptCandidate(source,{...c,gaps:[{...c.gaps[0],ref:"E1"}]}),/duplicate/);
});
import {DomainStore} from "./store.js";
import {DatabaseSync} from "node:sqlite";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
test("S@1 persists, is idempotent, immutable, scoped and reopens",()=>{
  const root=mkdtempSync(join(tmpdir(),"war170-source-"));
  try{
    let store=new DomainStore(root);
    try{
      store.createProject("story","canvas");store.createProject("other","canvas2");
      assert.equal(store.readScriptSource("story","canvas"),null);
      assert.deepEqual(store.importScriptSource("story","canvas",source.text),source);
      assert.deepEqual(store.importScriptSource("story","canvas",source.text),source);
      assert.throws(()=>store.importScriptSource("story","canvas","new"),/immutable/);
      assert.throws(()=>store.readScriptSource("story","canvas2"),/mismatch/);
      assert.equal(store.readScriptSource("other","canvas2"),null);
      assert.throws(()=>store.persistScriptCandidate("story","canvas","fake"),/applicable script attempt/);
    }finally{store.close();}
    store=new DomainStore(root,{readOnly:true});
    try{assert.deepEqual(store.readScriptSource("story","canvas"),source);assert.equal(store.readScriptCandidate("story","canvas","N@1"),null);}finally{store.close();}
  }finally{rmSync(root,{recursive:true,force:true});}
});

test("E1c V12 migration, Markdown authority, exact version and role/project boundaries",()=>{
  const root=mkdtempSync(join(tmpdir(),"war170-document-"));
  try{
    let store=new DomainStore(root);
    store.createProject("story","canvas");store.createProject("other","canvas2");
    const original=store.importScriptSource("story","canvas","甲😀说你好。");
    store.close();
    // Recreate the V12 layout; no new documents exist at this point.
    const db=new DatabaseSync(join(root,"domain.sqlite"));
    db.exec("DROP TABLE knowledge_document_commands; DROP TABLE knowledge_document_versions; DROP TABLE knowledge_documents; PRAGMA user_version=12");
    const before=db.prepare("SELECT * FROM script_sources").all();db.close();
    store=new DomainStore(root);
    try{
      assert.deepEqual(store.readScriptSource("story","canvas"),original);
      const input={documentId:"MD-script-notes",commandId:"note1",owner:"script" as const,expectedParent:null,
          title:"场次研究",markdown:"# 观察\n你好。",status:"working" as const,sources:[{ref:"S@1",sha256:original.sha256,anchor:{start:1,end:3,quote:"😀"}}]};
      const one=store.saveKnowledgeDocument("story","canvas","script",input);
      assert.equal(one.ref,"MD-script-notes@1");assert.equal(one.body,input.markdown);
      assert.deepEqual(store.saveKnowledgeDocument("story","canvas","script",input),one);
      assert.throws(()=>store.saveKnowledgeDocument("story","canvas","script",{...input,markdown:"冲突"}),/command conflict/);
      assert.throws(()=>store.saveKnowledgeDocument("story","canvas","entity",input),/owner mismatch/);
      assert.throws(()=>store.saveKnowledgeDocument("story","canvas","entity",{...input,owner:"entity",commandId:"different"}),/owner mismatch/);
      assert.throws(()=>store.saveKnowledgeDocument("story","canvas","script",{...input,commandId:"stale"}),/stale/);
      assert.throws(()=>store.saveKnowledgeDocument("story","canvas","script",{...input,commandId:"bad",expectedParent:one.ref,sources:[{...input.sources[0],anchor:{start:1,end:2,quote:"😀"}}]}),/anchor mismatch/);
      assert.throws(()=>store.saveKnowledgeDocument("story","canvas","script",{...input,commandId:"badsha",expectedParent:one.ref,sources:[{...input.sources[0],sha256:"0".repeat(64)}]}),/source mismatch/);
      const two=store.saveKnowledgeDocument("story","canvas","script",{...input,commandId:"note2",expectedParent:one.ref,markdown:"# 修订",status:"candidate"});
      assert.equal(two.ref,"MD-script-notes@2");assert.equal(two.body,"# 修订");
      assert.deepEqual(store.readKnowledge("story","canvas",one.ref),one);
      assert.equal(store.readKnowledge("other","canvas2",one.ref),null);
      assert.throws(()=>store.readKnowledge("story","canvas2",one.ref),/mismatch/);
      assert.throws(()=>store.saveKnowledgeDocument("other","canvas2","script",{...input,commandId:"other"}),/source mismatch/);
      const catalog=store.knowledgeCatalog("story","canvas");
      assert.deepEqual(catalog.entries.map(e=>e.ref),["S@1",one.ref,two.ref]);
      assert.ok(catalog.entries.every(e=>!("body" in e)));
    }finally{store.close();}
    const checked=new DatabaseSync(join(root,"domain.sqlite"),{readOnly:true});
    assert.equal(checked.prepare("PRAGMA user_version").get()?.user_version,19);
    assert.deepEqual(checked.prepare("SELECT * FROM script_sources").all(),before);
    assert.deepEqual(checked.prepare("PRAGMA foreign_key_check").all(),[]);checked.close();
    store=new DomainStore(root,{readOnly:true});
    try{assert.equal(store.readKnowledge("story","canvas","MD-script-notes@1")?.body,"# 观察\n你好。");
        assert.equal(store.readKnowledge("story","canvas","MD-script-notes@2")?.body,"# 修订");}
    finally{store.close();}
  }finally{rmSync(root,{recursive:true,force:true});}
});

test("ADC typed local patch preserves other objects and validates source",async()=>{
 const {applyScriptPatch,scriptObjectView}=await import("./script-knowledge.js");
 const old=validateScriptCandidate(source,candidate());
 const updated=applyScriptPatch(source,old,[{kind:"scene",ref:"SC1",changes:{turn:"新转折"}}]);
 assert.equal(updated.scenes[0].turn,"新转折");
 assert.deepEqual(updated.chapters,old.chapters);assert.deepEqual(updated.events,old.events);
 assert.equal(old.scenes[0].turn,"说话");
 assert.deepEqual(scriptObjectView(updated,"SC1"),{kind:"scene",object:updated.scenes[0]});
 assert.equal(scriptObjectView(updated,"SC99"),null);
 assert.throws(()=>applyScriptPatch(source,old,[{kind:"scene",ref:"SC1",changes:{ref:"SC2"}}]));
 assert.throws(()=>applyScriptPatch(source,old,[{kind:"event",ref:"E1",changes:{evidence:[]}}]),/fact requires/);
});
test("ADC project/type uint32 allocation, rollback, aliases and exhaustion",async()=>{
 const {professionalIdentitySchema,allocateProfessionalId,reserveProfessionalId,assignScriptIdentities,UINT32_MAX}=await import("./professional-identities.js");
 const db=new DatabaseSync(":memory:");
 try{
  db.exec("CREATE TABLE projects(id TEXT PRIMARY KEY); INSERT INTO projects VALUES ('a'),('b');"+professionalIdentitySchema);
  const allocate=(kind:string)=>allocateProfessionalId(db,"a",kind);
  const c=validateScriptCandidate(source,candidate());
  const aliases=JSON.parse(JSON.stringify(c).replaceAll('"C1"','"NewC1"').replaceAll('"SC1"','"NewSC1"').replaceAll('"E1"','"NewE1"').replaceAll('"G1"','"NewG1"'));
  db.exec("BEGIN");
  const first=assignScriptIdentities(aliases,null,allocate);
  assert.equal(first.chapters[0].ref,"CH1");assert.equal(first.scenes[0].ref,"SC1");assert.equal(first.events[0].ref,"EV1");
  assert.deepEqual(first.chapters[0].scenes,["SC1"]);
  db.exec("COMMIT");
  assert.deepEqual(assignScriptIdentities(first,first,()=>{throw Error("unexpected allocation")}),first);
  db.exec("BEGIN");assert.equal(allocate("scenes"),2);db.exec("ROLLBACK");
  assert.equal(allocate("scenes"),2);assert.equal(allocateProfessionalId(db,"b","scenes"),1);
  reserveProfessionalId(db,"a","events",UINT32_MAX);
  assert.throws(()=>allocate("events"),/exhausted/);
 }finally{db.close();}
});

test("Recycle registry hides old MD versions, preserves references, protects newest, restores exact ID after reopen",()=>{
 const root=mkdtempSync(join(tmpdir(),"war170-recycle-"));
 try{
  let store=new DomainStore(root);
  store.createProject("story","canvas");store.createProject("other","canvas2");
  const src=store.importScriptSource("story","canvas",source.text);
  const input={documentId:"MD-New",commandId:"doc1",owner:"script" as const,expectedParent:null,title:"原文笔记",markdown:"first",status:"working" as const,sources:[{ref:"S@1",sha256:src.sha256}]};
  const one=store.saveKnowledgeDocument("story","canvas","script",input);
  const two=store.saveKnowledgeDocument("story","canvas","script",{...input,documentId:"MD-1",commandId:"doc2",expectedParent:one.ref,markdown:"second",sources:[{ref:one.ref,sha256:one.sha256}]});
  assert.throws(()=>store.recycleKnowledgeVersion("story","canvas",two.ref,"recycle"),/最新版本/);
  assert.throws(()=>store.recycleKnowledgeVersion("story","canvas","S@1","recycle"),/历史/);
  assert.throws(()=>store.recycleKnowledgeVersion("story","canvas2",one.ref,"recycle"),/mismatch/);
  assert.throws(()=>store.recycleKnowledgeVersion("other","canvas2",one.ref,"recycle"),/历史/);
  assert.equal(store.recycleKnowledgeVersion("story","canvas",one.ref,"recycle").status,"recycled");
  store.recycleKnowledgeVersion("story","canvas",one.ref,"recycle");
  assert.deepEqual(store.knowledgeCatalog("story","canvas").entries.map(x=>x.ref),["S@1",two.ref]);
  const deleted=store.readKnowledge("story","canvas",one.ref)!;
  assert.equal(deleted.body,"first");assert.equal(deleted.sha256,one.sha256);assert.ok("recycledAt" in deleted);
  assert.deepEqual(store.readKnowledge("story","canvas",two.ref),two);
  assert.equal(store.listRecycleItems("story","canvas").length,1);
  assert.equal(store.listRecycleItems("other","canvas2").length,0);
  store.close();
  store=new DomainStore(root);
  try{
   assert.equal(store.listRecycleItems("story","canvas")[0].ref,one.ref);
   const three=store.saveKnowledgeDocument("story","canvas","script",{...input,documentId:"MD-1",commandId:"doc3",expectedParent:two.ref,markdown:"third"});
   assert.equal(three.ref,"MD-1@3");
   assert.equal(store.recycleKnowledgeVersion("story","canvas",one.ref,"restore").status,"restored");
   assert.deepEqual(store.readKnowledge("story","canvas",one.ref),one);
   assert.deepEqual(store.listRecycleItems("story","canvas"),[]);
  }finally{store.close();}
 }finally{rmSync(root,{recursive:true,force:true});}
});

test("D4 work and candidates share durable versioned documents without changing S@1 or MD, validate role and parent",()=>{
 const root=mkdtempSync(join(tmpdir(),"war170-d4-work-"));
 try{
  let store=new DomainStore(root);
  store.createProject("story","canvas");
  const src=store.importScriptSource("story","canvas",source.text);
  const base={documentId:"WK-New",commandId:"work1",owner:"script" as const,originThread:"main",expectedParent:null,title:"结尾分析",markdown:"# 原文留白",status:"working" as const,sources:[{ref:"S@1",sha256:src.sha256}]};
  const work=store.saveProfessionalWork("story","canvas","script",base);
  assert.equal(work.ref,"WK-1@1");assert.equal(work.workKind,"work");
  assert.equal(work.originThread,"main");
  assert.deepEqual(store.saveProfessionalWork("story","canvas","script",base),work);
  assert.throws(()=>store.saveProfessionalWork("story","canvas","script",{...base,markdown:"other"}),/command conflict/);
  assert.throws(()=>store.saveProfessionalWork("story","canvas","entity",base),/owner mismatch/);
  const cp={...base,documentId:"CP-NewA",commandId:"cp1",status:"candidate" as const,originThread:"side",title:"候选 A",markdown:"保留开放结尾"};
  const one=store.saveProfessionalWork("story","canvas","script",cp);
  assert.equal(one.ref,"CP-1@1");assert.equal(one.workKind,"candidate");
  const two=store.saveProfessionalWork("story","canvas","script",{...cp,documentId:"CP-1",commandId:"cp2",expectedParent:one.ref,markdown:"细化 A",originThread:"main"});
  assert.equal(two.ref,"CP-1@2");
  assert.throws(()=>store.saveProfessionalWork("story","canvas","script",{...cp,documentId:"CP-1",commandId:"stale",expectedParent:one.ref}),/stale/);
  const derived=store.saveProfessionalWork("story","canvas","script",{...cp,documentId:"CP-NewB",commandId:"cp3",sources:[{ref:one.ref,sha256:one.sha256,relation:"derived"},{ref:work.ref,sha256:work.sha256,relation:"derived"}]});
  assert.equal(derived.ref,"CP-2@1");
  assert.throws(()=>store.saveProfessionalWork("story","canvas","script",{...cp,documentId:"CP-99",commandId:"fake"}),/New alias/);
  assert.throws(()=>store.saveKnowledgeDocument("story","canvas","script",{...base,documentId:"CP-1"} as any));
  store.close();store=new DomainStore(root);
  try{
   assert.deepEqual(store.readKnowledge("story","canvas",one.ref),one);
   assert.deepEqual(store.readKnowledge("story","canvas",derived.ref),derived);
   assert.equal(store.readScriptSource("story","canvas")?.sha256,src.sha256);
   assert.equal(store.latestScriptCandidate("story","canvas"),null);
   const md=store.saveKnowledgeDocument("story","canvas","script",{documentId:"MD-New",commandId:"md1",owner:"script",expectedParent:null,title:"old",markdown:"ordinary",status:"working",sources:[]});
   assert.equal(md.ref,"MD-1@1");
   assert.equal(store.recycleKnowledgeVersion("story","canvas",one.ref,"recycle").status,"recycled");
   assert.equal(store.recycleKnowledgeVersion("story","canvas",one.ref,"restore").status,"restored");
   assert.deepEqual(store.readKnowledge("story","canvas",one.ref),one);
  }finally{store.close();}
 }finally{rmSync(root,{recursive:true,force:true});}
});

test("independent script revisions preserve unchanged objects, exact history and removal",async()=>{
 const {scriptObjectRevisionSchema,recordScriptObjectRevisions,readScriptObjectRevision,verifyScriptObjectRevision}=await import("./script-object-revisions.js");
 const {assignScriptIdentities}=await import("./professional-identities.js");
 const db=new DatabaseSync(":memory:");
 try{
  db.exec("PRAGMA foreign_keys=ON; CREATE TABLE script_candidates(project_id TEXT,ordinal INTEGER,PRIMARY KEY(project_id,ordinal)); INSERT INTO script_candidates VALUES ('a',1),('a',2),('a',3),('a',4),('b',1);"+scriptObjectRevisionSchema);
  const original=validateScriptCandidate(source,candidate());
  const aliases=JSON.parse(JSON.stringify(original).replaceAll('"C1"','"NewC1"').replaceAll('"SC1"','"NewSC1"').replaceAll('"E1"','"NewE1"').replaceAll('"G1"','"NewG1"'));
  const first=assignScriptIdentities(aliases,null,()=>1);
  const one=recordScriptObjectRevisions(db,"a",1,first);
  assert.equal(one.find(x=>x.objectRef==="SC1")?.ref,"SC1.v1");
  const changed=structuredClone(first);changed.scenes[0].turn="新的转折";
  const two=recordScriptObjectRevisions(db,"a",2,changed);
  assert.equal(two.find(x=>x.objectRef==="SC1")?.ref,"SC1.v2");
  assert.equal(two.find(x=>x.objectRef==="CH1")?.ref,"CH1.v1");
  assert.equal(two.find(x=>x.objectRef==="EV1")?.ref,"EV1.v1");
  assert.equal(two.find(x=>x.objectRef==="N")?.ref,"N.v1");
  assert.deepEqual(recordScriptObjectRevisions(db,"a",3,changed),two);
  assert.deepEqual(verifyScriptObjectRevision(readScriptObjectRevision(db,"a","SC1.v1")!,first),{kind:"scene",object:first.scenes[0]});
  assert.throws(()=>verifyScriptObjectRevision(readScriptObjectRevision(db,"a","SC1.v1")!,changed),/integrity/);
  const removed=structuredClone(changed);removed.gaps=[];
  const four=recordScriptObjectRevisions(db,"a",4,removed);
  assert.equal(four.find(x=>x.objectRef==="GP1")?.status,"removed");
  assert.equal(verifyScriptObjectRevision(readScriptObjectRevision(db,"a","GP1.v2")!,removed),null);
  assert.notEqual(verifyScriptObjectRevision(readScriptObjectRevision(db,"a","GP1.v1")!,first),null);
  assert.equal(readScriptObjectRevision(db,"b","SC1.v1"),null);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(),[]);
 }finally{db.close();}
});

test("D5 structural patches add, move, reorder and retire objects in a validated batch",async()=>{
 const {applyScriptPatch}=await import("./script-knowledge.js");
 const old=validateScriptCandidate(source,candidate());
 const next=applyScriptPatch(source,old,[
   {kind:"add",object:{kind:"chapter",value:{ref:"NewC2",title:"二",function:"转折",scenes:["SC1"]}}},
   {kind:"add",object:{kind:"scene",value:{...old.scenes[0],ref:"NewS2",derivedFrom:["SC1"],title:"新场"}}},
   {kind:"chapter",ref:"C1",changes:{scenes:["NewS2"]}},
   {kind:"scene",ref:"SC1",changes:{chapter:"NewC2"}},
   {kind:"chapter_order",refs:["NewC2","C1"]},
   {kind:"remove",collection:"gap",ref:"G1"},
 ]);
 assert.deepEqual(next.scenes.map(s=>s.ref),["SC1","NewS2"]);
 assert.equal(next.events[0].scene,"SC1");
 assert.equal(next.gaps.length,0);
 assert.equal(old.scenes[0].chapter,"C1");
 assert.deepEqual(next.scenes[1].derivedFrom,["SC1"]);
 assert.throws(()=>applyScriptPatch(source,old,[{kind:"remove",collection:"scene",ref:"SC1"}]),/order mismatch/);
 assert.throws(()=>applyScriptPatch(source,old,[{kind:"add",object:{kind:"scene",value:{...old.scenes[0],ref:"SC9"}}}]),/New alias/);
});

test("D6 exact quotation resolution uses UTF-16 offsets and rejects ambiguous quotes",async()=>{
  const {resolveScriptEvidence}=await import("./script-knowledge.js");
  const novel=scriptSource("story","canvas","😀他说你好。\n她也说你好。");
  assert.deepEqual(resolveScriptEvidence(novel,{quote:"你好",line:1},"scenes.NewS1.evidence.0"),{quote:"你好",start:4,end:6});
  assert.throws(()=>resolveScriptEvidence(novel,{quote:"你好"},"events.NewE1.evidence.0"),/AMBIGUOUS_QUOTE.*1,2/);
  assert.throws(()=>resolveScriptEvidence(novel,{quote:"你好",line:3},"test"),/QUOTE_NOT_FOUND/);
  assert.throws(()=>resolveScriptEvidence(novel,{quote:"不存在"},"test"),/QUOTE_NOT_FOUND/);
});
test("D6 incremental candidate validates evidence per batch, then references atomically",async()=>{
  const {mergeScriptDraft,finalizeScriptDraft,resolveScriptPatches,applyScriptPatch}=await import("./script-knowledge.js");
  const c=candidate(),{role,domain,sourceRef,sourceSha,approved,scenes,events,...body}=c;
  const {seconds,...sc}=scenes[0];
  const a=mergeScriptDraft(source,undefined,{overall:body.overall,chapters:body.chapters});
  assert.throws(()=>finalizeScriptDraft(source,a));
  const b=mergeScriptDraft(source,a,{scenes:[{...sc,storyTime:"未知",eventDuration:"未知",narrativeMode:"present",evidence:[{quote:"你好"}]}]});
  assert.throws(()=>mergeScriptDraft(source,b,{events:[{...events[0],evidence:[{quote:"错误"}]}]}),/QUOTE_NOT_FOUND/);
  assert.equal(b.events,undefined);
  const full=mergeScriptDraft(source,b,{events:[{...events[0],evidence:[{quote:"你好"}]}],reveal:[],gaps:[],analysis:[]});
  const n=finalizeScriptDraft(source,full);
  assert.equal(n.scenes[0].seconds,undefined);assert.equal(n.scenes[0].storyTime,"未知");
  assert.deepEqual(n.scenes[0].evidence,[{quote:"你好",start:2,end:4}]);
  const next=applyScriptPatch(source,n,resolveScriptPatches(source,[{kind:"scene",ref:"SC1",changes:{evidence:[{quote:"甲说"}],storyTime:"当日"}}]));
  assert.equal(next.scenes[0].storyTime,"当日");assert.equal(next.scenes[0].evidence[0].start,0);
  assert.deepEqual(next.events,n.events);
});

test("D6 first publication accepts arbitrary local short aliases but revisions cannot claim new formal IDs",async()=>{
 const {validateScriptIdentityInputs,assignScriptIdentities}=await import("./professional-identities.js");
 const c=validateScriptCandidate(source,candidate());
 validateScriptIdentityInputs(c,null);
 const assigned=assignScriptIdentities(c,null,()=>1);
 assert.equal(assigned.chapters[0].ref,"CH1");
 assert.equal(assigned.scenes[0].ref,"SC1");
 assert.equal(assigned.events[0].ref,"EV1");
 assert.deepEqual(assigned.chapters[0].scenes,["SC1"]);
 assert.equal(assigned.events[0].scene,"SC1");
 assert.throws(()=>validateScriptIdentityInputs(c,assigned),/requires New alias/);
 const bad=structuredClone(c);bad.scenes[0].derivedFrom=["SC1"];
 assert.throws(()=>validateScriptIdentityInputs(bad,null),/lineage/);
});

test("WAR-174 I1a: embedded claims keep attribution, stable keys, exact anchors and typed references",async()=>{
 const {mergeScriptDraft,finalizeScriptDraft}=await import("./script-knowledge.js");
 const {assignScriptIdentities}=await import("./professional-identities.js");
 const {isD7OccurredEvent}=await import("./script-narrative-details.js");
 const {role,domain,sourceRef,sourceSha,approved,...input}=candidate();
 const {seconds,...scene}=input.scenes[0];
 const quote=[{quote:"你好"}];
 const raw={...input,scenes:[{...scene,evidence:quote,details:{
   mentions:[{key:"speaker",surface:"甲",category:"person",evidence:[{quote:"甲"}]}],
   perspectives:[{key:"p",focalizer:{object:"SC1",key:"speaker"},access:"仅言语",evidence:quote}]
 }}],events:[{...input.events[0],evidence:quote,details:{
   eventKind:"speech",status:"occurred",participants:[{mention:{object:"SC1",key:"speaker"},role:"发言者"}],
   claims:[{key:"c",proposition:"你好",attribution:"甲",mode:"assertion",polarity:"affirm",truthStatus:"asserted",evidence:quote}],
   storyTimes:[],links:[]
 }}],reveal:[],gaps:input.gaps,analysis:[]};
 const result=finalizeScriptDraft(source,mergeScriptDraft(source,undefined,raw));
 assert.equal(result.scenes[0].details?.mentions[0].evidence[0].start,0);
 assert.equal(result.events[0].details?.claims[0].evidence[0].end,4);
 assert.equal(isD7OccurredEvent(result.events[0]),true);
 assert.equal(isD7OccurredEvent(validateScriptCandidate(source,candidate()).events[0]),false);
 const assigned=validateScriptCandidate(source,assignScriptIdentities(result,null,()=>2));
 assert.deepEqual(assigned.events[0].details?.participants[0].mention,{object:"SC2",key:"speaker"});
 assert.equal(assigned.events[0].details?.claims[0].truthStatus,"asserted");
 const report=structuredClone(result);
 report.events[0].details!.status="reported";
 assert.throws(()=>validateScriptCandidate(source,report),/fact\/status mismatch/);
 report.events[0].kind="unknown";
 assert.equal(isD7OccurredEvent(validateScriptCandidate(source,report).events[0]),false);
 const dangling=structuredClone(result);
 dangling.events[0].details!.participants[0].mention.key="missing";
 assert.throws(()=>validateScriptCandidate(source,dangling),/invalid script local ref/);
 const duplicated=structuredClone(result);
 duplicated.scenes[0].details!.mentions.push(duplicated.scenes[0].details!.mentions[0]);
 assert.throws(()=>validateScriptCandidate(source,duplicated),/duplicate script local key/);
 const tampered=structuredClone(result);
 tampered.events[0].details!.claims[0].evidence[0].quote="伪造";
 assert.throws(()=>validateScriptCandidate(source,tampered),/detail source anchor mismatch/);
});

test("WAR-174 I1 coverage separates reads from analysis and pins unique chapter/scene Markdown",async()=>{
 const {assignScriptIdentities}=await import("./professional-identities.js");
 const {mergeScriptDraft}=await import("./script-knowledge.js");
 const text="甲说你好。\n后文未分析。";
 const s=scriptSource("story","canvas",text);
 const base=candidate();
 const {function:oldFunction,...ch}=base.chapters[0];
 const {goal,conflict,turn,inState,outState,continuity,seconds,...sc}=base.scenes[0];
 const doc=(ref:string,target:string)=>({ref,kind:"inference",text:"短结论",evidence:[a],document:{status:"draft",title:"功能",method:"scene_function",scope:[{object:target}],dependencies:[],markdown:"# 功能\n依据与限制。"}});
 const raw={...base,sourceSha:s.sha256,chapters:[{...ch,functionRef:"A1"}],scenes:[{...sc,functionRef:"A2",details:{mentions:[],perspectives:[]}}],events:[],gaps:[],analysis:[doc("A1","C1"),doc("A2","SC1")],coverage:{
   sourceLength:text.length,targetChapters:["C1"],chapters:[{ref:"C1",kind:"analytical",range:{start:0,end:6},reads:[{start:0,end:6}],dispositions:[{start:0,end:5,status:"analyzed"},{start:5,end:6,status:"whitespace"}]}]
 }};
 const c=validateScriptCandidate(s,raw);
 let seq=0;
 const assigned=validateScriptCandidate(s,assignScriptIdentities(c,null,kind=>kind==="analysis"?++seq:1));
 assert.equal(assigned.coverage?.chapters[0].ref,"CH1");
 assert.equal(assigned.chapters[0].functionRef,"AN1");
 assert.equal(assigned.scenes[0].functionRef,"AN2");
 assert.deepEqual(assigned.analysis[1].document?.scope,[{object:"SC1"}]);
 const readGap=structuredClone(c);
 readGap.coverage!.chapters[0].reads=[{start:0,end:5}];
 assert.throws(()=>validateScriptCandidate(s,readGap),/read coverage incomplete/);
 const semanticGap=structuredClone(c);
 semanticGap.coverage!.chapters[0].dispositions.pop();
 assert.throws(()=>validateScriptCandidate(s,semanticGap),/semantic coverage incomplete/);
 const outside=structuredClone(c);
 outside.analysis[0].evidence=[{quote:"后文",start:6,end:8}];
 assert.throws(()=>validateScriptCandidate(s,outside),/outside published coverage/);
 const duplicate=structuredClone(c);
 duplicate.chapters[0].function="重复正文";
 assert.throws(()=>validateScriptCandidate(s,duplicate),/one authority/);
 assert.throws(()=>mergeScriptDraft(s,undefined,{coverage:c.coverage}),/Unrecognized key/);
});

test("I3 source versions retain immutable chapters, range receipts and exact historical documents",()=>{
 const root=mkdtempSync(join(tmpdir(),"war174-source-"));
 try{
  let store=new DomainStore(root);
  const text="第一章\n甲😀说话。\n",tail="第二章\n乙回答。",last="第三章\n丙离开。";
  const one={key:"C1",kind:"author" as const,title:"第一章",start:0,end:text.length};
  const two={key:"C2",kind:"author" as const,title:"第二章",start:text.length,end:text.length+tail.length};
  const three={key:"C3",kind:"author" as const,title:"第三章",start:two.end,end:two.end+last.length};
  store.createProject("story","canvas");
  const a=store.importScriptSource("story","canvas",text);
  assert.throws(()=>store.appendScriptSource("story","canvas",a.ref,a.sha256,text+tail,[two]),/directory required/);
  const d=store.freezeScriptDirectory("story","canvas",a.ref,a.sha256,[one]);
  assert.equal(d.chapters[0].segments.length,2);
  assert.throws(()=>store.freezeScriptDirectory("story","canvas",a.ref,a.sha256,[{...one,title:"changed"}]),/immutable/);
  assert.throws(()=>store.appendScriptSource("story","canvas",a.ref,a.sha256,"x"+text+tail,[two]),/prefix/);
  assert.throws(()=>store.appendScriptSource("story","canvas",a.ref,a.sha256,text+tail,[{...two,start:two.start+1}]),/chapter boundary/);
  assert.throws(()=>store.appendScriptSource("story","canvas",a.ref,a.sha256,text+tail,[{...two,key:one.key}]),/boundary or key/);
  const md=store.saveKnowledgeDocument("story","canvas","script",{documentId:"MD-source",commandId:"old",owner:"script",expectedParent:null,title:"旧原文",markdown:"旧笔记",status:"working",sources:[{ref:a.ref,sha256:a.sha256}]});
  const b=store.appendScriptSource("story","canvas",a.ref,a.sha256,text+tail,[two]);
  assert.equal(b.ref,"S@2");
  assert.throws(()=>store.appendScriptSource("story","canvas",a.ref,a.sha256,text+tail,[two]),/stale source parent/);
  assert.deepEqual(store.readScriptDirectory("story","canvas",b.ref)?.chapters[0],d.chapters[0]);
  assert.equal(store.readScriptSourceRange("story","canvas",b.ref,two.key,two.start,two.end).text,tail);
  const emoji=text.indexOf("😀");
  assert.throws(()=>store.readScriptSourceRange("story","canvas",a.ref,one.key,emoji+1,emoji+2),/invalid source range/);
  assert.throws(()=>store.readScriptSourceRange("story","canvas",b.ref,one.key,two.start,two.end),/invalid source range/);
  const c=store.appendScriptSource("story","canvas",b.ref,b.sha256,text+tail+last,[three]);
  assert.equal(c.ref,"S@3");
  assert.deepEqual(store.readScriptSource("story","canvas"),c);
  assert.deepEqual(store.importScriptSource("story","canvas",text),a);
  assert.equal(store.readKnowledge("story","canvas","S@1")?.body,text);
  assert.equal(store.readKnowledge("story","canvas","S@2")?.body,text+tail);
  assert.equal(store.readKnowledge("story","canvas",md.ref)?.body,"旧笔记");
  assert.throws(()=>store.readScriptSource("story","wrong","S@1"),/mismatch/);
  store.close();
  store=new DomainStore(root,{readOnly:true});
  try{assert.deepEqual(store.readScriptSource("story","canvas","S@1"),a);assert.deepEqual(store.readScriptSource("story","canvas"),c);assert.deepEqual(store.readScriptDirectory("story","canvas","S@1"),d);}finally{store.close();}
  const db=new DatabaseSync(join(root,"domain.sqlite"));
  try{assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(),[]);}finally{db.close();}
 }finally{rmSync(root,{recursive:true,force:true});}
});

test("I3 stage plans freeze scope and ordered receipts, with observed reads and independent T4",async()=>{
 const {buildScriptDirectory,readScriptRange}=await import("./script-source-directory.js");
 const {freezeScriptStagePlan,scriptStageSteps,scriptStagePlanSha,scriptCheckpointSha,validateStageCheckpoint}=await import("./script-stage.js");
 const s=scriptSource("story","canvas","甲说你好。\n后文未分析。");
 const d=buildScriptDirectory(s,[{key:"C1",kind:"analytical",title:"第一章",start:0,end:6},{key:"C2",kind:"analytical",title:"第二章",start:6,end:s.text.length}]);
 const config={contractSha:"a".repeat(64),skills:{T0:"0".repeat(64),T1:"1".repeat(64),T2:"2".repeat(64),T4:"4".repeat(64)},maxAttemptsPerStage:4};
 const plan=freezeScriptStagePlan(s,d,null,1,config);
 assert.deepEqual(scriptStageSteps(plan).map(x=>x.key),["T0","T1-1","T2","T4"]);
 assert.deepEqual(scriptStageSteps(freezeScriptStagePlan(s,d,null,2,config)).map(x=>x.key),["T0","T1-1","T1-2","T2","T4"]);
 assert.throws(()=>freezeScriptStagePlan(s,d,null,3,config),/invalid cumulative target/);
 const {text,...read}=readScriptRange(s,d,"C1",0,6);
 const dispositions=[{start:0,end:5,status:"analyzed" as const},{start:5,end:6,status:"whitespace" as const}];
 const {role,domain,sourceRef,sourceSha,approved,overall,...rest}=candidate();
 const {function:_f,...chapter}=rest.chapters[0];
 const {seconds,goal,conflict,turn,inState,outState,continuity,...scene}=rest.scenes[0];
 const draft={chapters:[{...chapter,ref:"NewC1.Ch",scenes:["NewC1.Sc"]}],scenes:[{...scene,ref:"NewC1.Sc",chapter:"NewC1.Ch",details:{mentions:[],perspectives:[]}}],events:[],reveal:[],gaps:[],analysis:[]};
 const integrated={role,domain,sourceRef,sourceSha:s.sha256,approved,overall,...draft,coverage:{sourceLength:s.text.length,targetChapters:["NewC1.Ch"],chapters:[{ref:"NewC1.Ch",kind:"analytical",range:{start:0,end:6},reads:[{start:0,end:6}],dispositions}]}};
 const doc=(ref:string,target:string)=>({ref,kind:"inference",text:"短结论",evidence:[a],document:{status:"draft",title:"功能",method:"scene_function",scope:[{object:target}],dependencies:[],markdown:"# 功能\n依据与限制。"}});
 const full={...integrated,chapters:[{...draft.chapters[0],functionRef:"NewC1.A1"}],scenes:[{...draft.scenes[0],functionRef:"NewC1.A2"}],analysis:[doc("NewC1.A1","NewC1.Ch"),doc("NewC1.A2","NewC1.Sc")]};
 const settled:import("./script-stage.js").StageCheckpoint[]=[];
 function make(taskKey:string,payload:unknown){
  const step=scriptStageSteps(plan).find(x=>x.key===taskKey)!;
  const attempt={taskKey,taskId:"task-"+taskKey,attemptId:"attempt-"+taskKey,requestSha:"b".repeat(64),ordinal:1,baseConfigSha:"c".repeat(64),...(step.stage==="T1"?{observedReads:[read]}:{})};
  const raw={planSha:scriptStagePlanSha(plan),taskKey,taskId:attempt.taskId,attemptId:attempt.attemptId,requestSha:attempt.requestSha,attemptOrdinal:1,skillSha:plan.skills[step.stage],baseConfigSha:attempt.baseConfigSha,inputs:step.dependencies.map(k=>{const cp=settled.find(x=>x.taskKey===k)!;return {taskKey:k,attemptId:cp.attemptId,sha256:scriptCheckpointSha(cp)};}),payload};
  return {raw,attempt,accept:()=>validateStageCheckpoint(raw,plan,s,d,null,settled,attempt)};
 }
 const t0=make("T0",{stage:"T0",summary:"目录确认",directorySha:plan.directorySha,targetKeys:plan.targetKeys});
 assert.throws(()=>validateStageCheckpoint({...t0.raw,skillSha:"f".repeat(64)},plan,s,d,null,settled,t0.attempt),/stage attempt binding/);
 assert.throws(()=>validateStageCheckpoint(t0.raw,plan,s,d,null,settled,{...t0.attempt,baseConfigSha:"f".repeat(64)}),/stage attempt binding/);
 assert.throws(()=>validateStageCheckpoint({...t0.raw,attemptOrdinal:5},plan,s,d,null,settled,{...t0.attempt,ordinal:5}),/stage attempt binding/);
 settled.push(t0.accept());
 const t1=make("T1-1",{stage:"T1",chapterKey:"C1",summary:"局部发现",reads:[read],dispositions,draft});
 assert.throws(()=>validateStageCheckpoint(t1.raw,plan,s,d,null,[],t1.attempt),/preceding stage/);
 assert.throws(()=>validateStageCheckpoint(t1.raw,plan,s,d,null,settled,{...t1.attempt,observedReads:[]}),/actual read receipt/);
 const badRead=structuredClone(t1.raw) as any;badRead.payload.reads[0].sha256="f".repeat(64);
 assert.throws(()=>validateStageCheckpoint(badRead,plan,s,d,null,settled,{...t1.attempt,observedReads:badRead.payload.reads}),/read receipt mismatch/);
 const badScope=structuredClone(t1.raw) as any;badScope.payload.draft.scenes[0].ref="Other.Sc";
 assert.throws(()=>validateStageCheckpoint(badScope,plan,s,d,null,settled,t1.attempt),/alias namespace/);
 const gap=structuredClone(t1.raw) as any;gap.payload.dispositions.pop();
 assert.throws(()=>validateStageCheckpoint(gap,plan,s,d,null,settled,t1.attempt),/semantic coverage incomplete/);
 const duplicateLocal=structuredClone(t1.raw) as any;
 duplicateLocal.payload.draft.scenes[0].details.mentions=[{key:"m1",surface:"甲",category:"person",evidence:[{quote:"甲",start:0,end:1}]}];
 duplicateLocal.payload.draft.scenes[0].details.perspectives=[{key:"m1",access:"甲所见",evidence:[{quote:"甲",start:0,end:1}]}];
 assert.throws(()=>validateStageCheckpoint(duplicateLocal,plan,s,d,null,settled,t1.attempt),/duplicate script local key/);
 const badMention=structuredClone(t1.raw) as any;
 badMention.payload.draft.scenes[0].details.perspectives=[{key:"p1",focalizer:{object:"NewC1.Sc"},access:"未知",evidence:[{quote:"甲",start:0,end:1}]}];
 assert.throws(()=>validateStageCheckpoint(badMention,plan,s,d,null,settled,t1.attempt),/script local key required/);
 settled.push(t1.accept());
 const t2=make("T2",{stage:"T2",summary:"跨章整合",candidate:integrated,impacts:[]});
 settled.push(t2.accept());
 assert.throws(()=>validateScriptCandidate(s,integrated),/one authority|function binding/);
 const t4=make("T4",{stage:"T4",summary:"独立深化",candidate:full,impacts:[]});
 const noL2=make("T4",{stage:"T4",summary:"缺少深化",candidate:integrated,impacts:[]});
 assert.throws(()=>noL2.accept(),/one authority|function binding/);
 assert.throws(()=>validateStageCheckpoint(t4.raw,plan,s,d,null,settled.slice(1),t4.attempt),/preceding stage/);
 const stale=structuredClone(t4.raw);stale.inputs[0].sha256="f".repeat(64);
 assert.throws(()=>validateStageCheckpoint(stale,plan,s,d,null,settled,t4.attempt),/dependency receipt mismatch/);
 assert.equal(t4.accept().payload.stage,"T4");

 // New source version, existing published prefix and independent suffix target.
 const {assignScriptIdentities}=await import("./professional-identities.js");
 const {createHash}=await import("node:crypto");
 let count=0;
 const old=validateScriptCandidate(s,assignScriptIdentities(validateScriptCandidate(s,full),null,k=>k==="analysis"?++count:1));
 const parent={ref:"N@1",sha256:createHash("sha256").update(JSON.stringify(old)).digest("hex"),source:s,candidate:old};
 const next=scriptSource("story","canvas",s.text+"末章。","S@2");
 const directory=buildScriptDirectory(next,[...d.chapters.map(({segments,...ch})=>ch),{key:"C3",kind:"analytical",title:"第三章",start:s.text.length,end:next.text.length}]);
 const nextPlan=freezeScriptStagePlan(next,directory,parent,2,config);
 assert.deepEqual(nextPlan.previousKeys,["C1"]);
 assert.deepEqual(nextPlan.targetKeys,["C2"]);
 assert.deepEqual(nextPlan.cumulativeKeys,["C1","C2"]);
 assert.throws(()=>freezeScriptStagePlan(next,directory,parent,1,config),/invalid cumulative target/);
 const {text:nextText,...nextRead}=readScriptRange(next,directory,"C2",6,s.text.length);
 const nextDisposition=[{start:6,end:s.text.length,status:"analyzed" as const}];
 const nextDraft={...draft,chapters:[{ref:"NewC2.Ch",title:"第二章",scenes:["NewC2.Sc"]}],scenes:[{...draft.scenes[0],ref:"NewC2.Sc",chapter:"NewC2.Ch",evidence:[{quote:"后文",start:6,end:8}]}]};
 const nextCandidate={...old,sourceRef:next.ref,sourceSha:next.sha256,chapters:[...old.chapters,...nextDraft.chapters],scenes:[...old.scenes,...nextDraft.scenes],coverage:{sourceLength:next.text.length,targetChapters:["NewC2.Ch"],chapters:[...old.coverage!.chapters,{ref:"NewC2.Ch",kind:"analytical",range:{start:6,end:s.text.length},reads:[{start:6,end:s.text.length}],dispositions:nextDisposition}]}};
 const prior:import("./script-stage.js").StageCheckpoint[]=[];
 function nextReceipt(taskKey:string,payload:unknown){
  const step=scriptStageSteps(nextPlan).find(x=>x.key===taskKey)!;
  const attempt={taskKey,taskId:"next-task-"+taskKey,attemptId:"next-attempt-"+taskKey,requestSha:"d".repeat(64),ordinal:1,baseConfigSha:"e".repeat(64),...(step.stage==="T1"?{observedReads:[nextRead]}:{})};
  const raw={planSha:scriptStagePlanSha(nextPlan),taskKey,taskId:attempt.taskId,attemptId:attempt.attemptId,requestSha:attempt.requestSha,attemptOrdinal:1,skillSha:nextPlan.skills[step.stage],baseConfigSha:attempt.baseConfigSha,inputs:step.dependencies.map(k=>{const cp=prior.find(x=>x.taskKey===k)!;return {taskKey:k,attemptId:cp.attemptId,sha256:scriptCheckpointSha(cp)};}),payload};
  return validateStageCheckpoint(raw,nextPlan,next,directory,parent,prior,attempt);
 }
 prior.push(nextReceipt("T0",{stage:"T0",summary:"追加计划",directorySha:nextPlan.directorySha,targetKeys:nextPlan.targetKeys}));
 prior.push(nextReceipt("T1-1",{stage:"T1",chapterKey:"C2",summary:"追加发现",reads:[nextRead],dispositions:nextDisposition,draft:nextDraft}));
 const global={object:"N",action:"reviewed",reason:"新增章不改变全局暂定结论",evidence:[{start:6,end:8}]};
 assert.throws(()=>nextReceipt("T2",{stage:"T2",summary:"未检查全局",candidate:nextCandidate,impacts:[]}),/global conclusion review required/);
 const changed=structuredClone(nextCandidate);changed.scenes[0].title="擅改旧场";
 assert.throws(()=>nextReceipt("T2",{stage:"T2",summary:"旧场未说明",candidate:changed,impacts:[global]}),/undeclared prior object impact/);
 const wrong=structuredClone(nextCandidate);wrong.chapters[1].ref="NewC2.Other";wrong.coverage.chapters[1].ref="NewC2.Other";
 assert.throws(()=>nextReceipt("T2",{stage:"T2",summary:"错误别名",candidate:wrong,impacts:[global]}),/chapter checkpoint identity mismatch/);
 prior.push(nextReceipt("T2",{stage:"T2",summary:"累计整合",candidate:nextCandidate,impacts:[global]}));
 assert.equal(prior.at(-1)!.payload.stage,"T2");
});

test("I4 query keeps occurred separate from claims, exact mention conjunction, temporal constraints and unpublished tail",async()=>{
 const {queryScriptSnapshot}=await import("./script-query.js");
 const s=scriptSource("story","canvas","甲对乙说你好。");
 const head={...scriptSource("story","canvas",s.text+"后来情况未明。"),ref:"S@2"};
 const e={quote:s.text,start:0,end:s.text.length};
 const legacy=validateScriptCandidate(source,candidate());
 const c={...legacy,sourceSha:s.sha256,sourceRef:s.ref,
  coverage:{sourceLength:s.text.length,targetChapters:["C1"],chapters:[{ref:"C1",kind:"author",range:{start:0,end:s.text.length},reads:[{start:0,end:s.text.length}],dispositions:[{start:0,end:s.text.length,status:"analyzed"}]}]},
  scenes:[{...legacy.scenes[0],evidence:[e],details:{mentions:[{key:"a",surface:"甲",category:"person",evidence:[e]},{key:"b",surface:"乙",category:"person",evidence:[e]}],perspectives:[]}}],
  events:[{...legacy.events[0],evidence:[e],details:{eventKind:"speech",status:"occurred",participants:[{mention:{object:"SC1",key:"a"},role:"speaker"},{mention:{object:"SC1",key:"b"},role:"recipient"}],claims:[{key:"claim1",proposition:"已进入",attribution:"甲",mode:"report",polarity:"affirm",truthStatus:"asserted",contentTime:"此前",evidence:[e]}],storyTimes:[{key:"t1",expression:"现在",status:"known",evidence:[e]}],links:[{key:"l1",target:{object:"E2"},type:"before",basis:"explicit",evidence:[e]}]}},{...legacy.events[0],ref:"E2",kind:"candidate",evidence:[e],details:{eventKind:"action",status:"reported",participants:[],claims:[],storyTimes:[],links:[]}}],
  analysis:[{ref:"A1",kind:"inference",text:"分析",evidence:[e],document:{status:"bound",title:"功能",method:"scene_function",scope:[{object:"SC1"}],dependencies:[],ref:"MD-1@2",sha256:"a".repeat(64)}}]
 } as import("./script-knowledge.js").ScriptCandidate;
 const snapshot={ref:"N@1",sha256:"b".repeat(64),candidate:c};
 const revs=["SC1","E1","E2","A1"].map(objectRef=>({objectRef,ref:objectRef+".v2",version:2,snapshotRef:"N@1",sha256:"c".repeat(64),status:"present" as const}));
 const query=(raw:unknown)=>queryScriptSnapshot(snapshot,s,head,revs,raw);
 const occurred=query({view:"events"});assert.equal(occurred.total,1);assert.equal(occurred.coverage.status,"partially_analyzed");
 assert.equal((occurred.rows[0] as any).ref.version,"E1.v2");
 assert.equal(query({view:"events",eventStatus:"all"}).total,2);
 assert.equal(query({view:"events",mentions:["甲","乙"]}).total,1);
 assert.equal(query({view:"events",mentions:["甲","丙"]}).total,0);
 assert.equal(query({view:"events",mentions:["甲","丙"],match:"or"}).total,1);
 assert.equal(query({view:"mentions",mentions:["甲","乙"]}).total,2);
 const claim=query({view:"claims"}).rows[0] as any;
 assert.equal(claim.ref.key,"claim1");assert.equal(claim.contentTime,"此前");assert.equal(claim.speechTimes[0].expression,"现在");
 assert.equal((query({view:"relations"}).rows[0] as any).confirmed,false);
 assert.equal((query({view:"documents"}).rows[0] as any).document.ref,"MD-1@2");
 assert.equal(query({view:"events",scope:{start:s.text.length,end:head.text.length}}).resultStatus,"not_analyzed");
 assert.equal(query({view:"events",snapshotRef:"N@1",mentions:["丙"]}).resultStatus,"no_matches");
 assert.equal(query({view:"events",eventStatus:"all",limit:1}).nextOffset,1);
 assert.equal(query({view:"events",offset:99}).resultStatus,"page_out_of_range");
 assert.throws(()=>query({view:"events",snapshotRef:"N@9"}),/snapshot not found/);
 assert.equal(queryScriptSnapshot(null,head,head,[],{view:"events"}).resultStatus,"not_analyzed");
 assert.equal(queryScriptSnapshot({ref:"N@1",sha256:"",candidate:legacy},source,source,[],{view:"events"}).resultStatus,"legacy_unverified");
});
