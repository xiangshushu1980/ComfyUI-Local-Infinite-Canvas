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
