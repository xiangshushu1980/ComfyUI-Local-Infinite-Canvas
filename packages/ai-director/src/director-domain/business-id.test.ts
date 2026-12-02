import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync,mkdirSync,readFileSync,writeFileSync,unlinkSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawn} from "node:child_process";
import {DatabaseSync} from "node:sqlite";
import {DomainStore} from "./store.js";
import {TaskStore} from "./task-store.js";
import {StoryRegistry} from "./story-registry.js";
const p="story",c="canvas",sc="scene";
const scope={projectId:p,canvasId:c,sceneId:sc};
function fixture(){
 const root=mkdtempSync(join(tmpdir(),"war162-bid-")),s=new TaskStore(root);
 s.createProject(p,c);s.createObject(p,c,sc,"scene");s.createObject(p,c,"S02","shot",sc);
 s.createObject(p,c,"segment","segment",sc);
 return {root,s,clean:()=>{s.close();rmSync(root,{recursive:true,force:true})}};
}
const spec={key:"one",role:"director",executor:"codex",targetId:sc,expectedParent:null,policy:"local" as const,parameters:"{}",inputs:[],dependencies:[]};
test("scope, canonical IDs, replay, failed transaction and immutable mappings",()=>{
 const f=fixture(),s=f.s;
 try{
  assert.equal(s.resolveBusiness(scope,"S02").objectId,"S02");
  assert.equal(s.resolveBusiness(scope,"SC01/SEG01").objectId,"segment");
  const command={projectId:p,canvasId:c,commandId:"task1",tasks:[spec]};
  const a=s.startProcess(command);assert.deepEqual(s.startProcess(command),a);
  assert.equal(s.resolveBusiness(scope,"T01").taskId,a.tasks[0].id);
  const claim=s.claim(p,String(a.tasks[0].id));assert.ok(claim);
  assert.equal(s.resolveBusiness(scope,"T01.A1").attemptId,claim.attemptId);
  assert.throws(()=>s.startProcess({...command,commandId:"bad",tasks:[{...spec,key:"first"},{...spec,key:"second",dependencies:["absent"]}]}));
  const b=s.startProcess({...command,commandId:"task2"});
  assert.equal(s.resolveBusiness(scope,"T02").taskId,b.tasks[0].id);
  s.createObject(p,c,"scene2","scene");s.createObject(p,c,"S02b","shot","scene2");
  assert.throws(()=>s.resolveBusiness(scope,"SC02/S01"),/scope mismatch/);
  assert.throws(()=>s.resolveBusiness({...scope,sceneId:undefined},"S02"),/scope required/);
  for(const bad of ["S2","S002","T01.A01","T01.A0","SC01/T01","ST01/T01","T03","T01/../B01"])assert.throws(()=>s.resolveBusiness(scope,bad),undefined,bad);
  assert.throws(()=>s.resolveBusiness(scope,"T01","take"),/type mismatch/);
  assert.throws(()=>s.resolveBusiness({...scope,canvasId:"wrong"},"T01"),/binding|mismatch/);
  const d=new DatabaseSync(join(f.root,"domain.sqlite"));
  try{assert.throws(()=>d.exec("UPDATE business_ids SET ordinal=9 WHERE kind='task'"),/immutable/);assert.throws(()=>d.exec("DELETE FROM business_ids WHERE kind='task'"),/immutable/)}finally{d.close()}
  const reopened=new DomainStore(f.root);try{assert.deepEqual(reopened.resolveBusiness(scope,"T01.A1"),s.resolveBusiness(scope,"T01.A1"));assert.equal(reopened.resolveBusiness(scope,"T02").taskId,b.tasks[0].id)}finally{reopened.close()}
 }finally{f.clean()}
});
test("workspace registry explicit creation, replay, mismatched binding and missing/corrupt fail closed",()=>{
 const root=mkdtempSync(join(tmpdir(),"war162-workspace-"));
 try{
  const r=new StoryRegistry(root);assert.throws(()=>r.read(p,c));r.initialize();r.initialize();
  assert.equal(r.register(p,c).ordinal,1);assert.equal(r.register(p,c).ordinal,1);
  assert.equal(r.register("other","canvas2").ordinal,2);
  assert.throws(()=>r.register("other",c),/binding mismatch/);
  assert.throws(()=>r.read(p,"canvas2"),/binding mismatch/);
  const file=join(root,"stories.json"),old=readFileSync(file);
  writeFileSync(file,"broken");assert.throws(()=>r.read(p,c));assert.throws(()=>r.register("third","canvas3"));assert.equal(readFileSync(file,"utf8"),"broken");
  writeFileSync(file,old);unlinkSync(file);assert.throws(()=>r.initialize());assert.throws(()=>r.register(p,c));
 }finally{rmSync(root,{recursive:true,force:true})}
});
function child(code:string,args:string[]){
 return new Promise<string>((resolve,reject)=>{
  const cp=spawn(process.execPath,["--import","tsx","--input-type=module","-e",code,...args],{stdio:["ignore","pipe","pipe"]});
  let out="",err="";cp.stdout.on("data",x=>out+=x);cp.stderr.on("data",x=>err+=x);cp.on("error",reject);cp.on("exit",n=>n===0?resolve(out.trim()):reject(Error(err)));
 });
}
test("real concurrent Story registration and scoped lookup",async()=>{
 const root=mkdtempSync(join(tmpdir(),"war162-reg-race-")),f=fixture();
 try{
  const r=new StoryRegistry(root);r.initialize();
  const code="import {StoryRegistry} from './src/director-domain/story-registry.ts';const [root,p,c]=process.argv.slice(1);console.log(new StoryRegistry(root).register(p,c).ordinal)";
  const keys=[0,1,2,3,4,5,0,1,2,3,4,5];
  const values=await Promise.all(keys.map(i=>child(code,[root,"p"+i,"c"+i])));
  assert.equal(new Set(values).size,6);for(let i=0;i<6;i++)assert.equal(values[i],values[i+6]);
  const entry=r.register(p,c);const ss={...scope,registry:r};
  assert.equal(f.s.resolveBusiness(ss,"ST"+String(entry.ordinal).padStart(2,"0")+"/SC01/S02").objectId,"S02");
  assert.throws(()=>f.s.resolveBusiness(ss,"ST01/SC01/S02"),/story scope mismatch/);
 }finally{f.clean();rmSync(root,{recursive:true,force:true})}
});
test("real concurrent domain object allocation",async()=>{
 const f=fixture();
 try{
  const code="import {DomainStore} from './src/director-domain/store.ts';const [root,key]=process.argv.slice(1);const s=new DomainStore(root);try{s.createObject('story','canvas',key,'segment','scene')}finally{s.close()}";
  await Promise.all(Array.from({length:6},(_,i)=>child(code,[f.root,"seg"+i])));
  const d=new DatabaseSync(join(f.root,"domain.sqlite"),{readOnly:true});
  try{const rows=d.prepare("SELECT ordinal,target_id FROM business_ids WHERE kind='segment' ORDER BY ordinal").all();assert.deepEqual(rows.map(r=>r.ordinal),[1,2,3,4,5,6,7]);assert.equal(new Set(rows.map(r=>r.target_id)).size,7)}finally{d.close()}
 }finally{f.clean()}
});

