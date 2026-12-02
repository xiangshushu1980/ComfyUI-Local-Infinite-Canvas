import {createHash} from "node:crypto";
import {constants,openSync,closeSync,readFileSync,fstatSync,realpathSync,lstatSync} from "node:fs";
import {join,resolve} from "node:path";
import type {DatabaseSync} from "node:sqlite";
import {resolveShort,type ShortScope,type ShortResult} from "./business-resolver.js";
const digest=(v:unknown):v is string=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const identity=(v:unknown):v is string=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const hash=(b:Buffer|string)=>createHash("sha256").update(b).digest("hex");
type VersionRef={projectId:string;objectId:string;versionId:string};
type Reader=(ref:VersionRef)=>Buffer;
export type EvidenceDescriptor={ref:string;kind:string;sha256:string;bytes:number;recordId?:string;historical:true;members?:EvidenceDescriptor[]};
const descriptor=(ref:string,kind:string,b:Buffer|string,recordId?:string):EvidenceDescriptor=>({ref,kind,sha256:hash(b),bytes:Buffer.byteLength(b),historical:true,...(recordId?{recordId}:{})});
/** Only fixed server-owned names, never a user relative path. */
function local(root:string,...names:string[]){
 const p=join(root,...names);
 if(realpathSync(p)!==p||!lstatSync(p).isFile())throw Error("evidence path mismatch");
 const fd=openSync(p,constants.O_RDONLY|constants.O_NOFOLLOW);
 try{const stat=fstatSync(fd);if(!stat.isFile()||stat.size>256*1024*1024)throw Error("invalid evidence file");return readFileSync(fd)}finally{closeSync(fd)}
}
const names=["director-package.json","blocking.blend","blocking-receipt.json","reopen-receipt.json","source-c8.json","source-courtyard.json","reference-manifest.json","picture1.png","picture2.png","picture3.png","S01-proxy-projection.png","S02-proxy-projection.png"];
const members:Record<string,string>={"manifest":"manifest.json","blend":"blocking.blend","receipt":"blocking-receipt.json","S01/preview":"S01-proxy-projection.png","S02/preview":"S02-proxy-projection.png"};
function attempt(db:DatabaseSync,p:string,id:string){
 const a=db.prepare("SELECT * FROM attempts WHERE project_id=? AND id=?").get(p,id);
 if(!a||!identity(id)||typeof a.request_json!=="string"||hash(a.request_json)!==a.request_sha)throw Error("attempt request integrity mismatch");
 const q=JSON.parse(a.request_json);
 if(q.projectId!==p||q.taskId!==a.task_id||q.attemptId!==id||q.requestId!==a.request_id||q.executor!==a.executor)throw Error("attempt binding mismatch");
 return {a,q};
}
function receipt(a:Record<string,unknown>){
 if(typeof a.receipt_json!=="string")throw Error("receipt unavailable");
 const r=JSON.parse(a.receipt_json);
 if(!Array.isArray(r)||r[0]!==a.state||r[3]!==a.result_sha)throw Error("receipt binding mismatch");
 return r;
}
function artifact(db:DatabaseSync,root:string,p:string,id:string){
 const {a,q}=attempt(db,p,id),r=receipt(a);
 if(a.state!=="success"||!digest(a.result_sha))throw Error("accepted artifact unavailable");
 const ar=db.prepare("SELECT * FROM task_artifacts WHERE project_id=? AND attempt_id=?").get(p,id);
 if(!ar||ar.sha256!==a.result_sha||ar.object_id!==q.targetId)throw Error("artifact binding mismatch");
 const b=local(root,"blobs",a.result_sha),stored=db.prepare("SELECT bytes FROM blobs WHERE sha256=?").get(a.result_sha);
 if(hash(b)!==a.result_sha||stored?.bytes!==b.length||r[3]!==hash(b))throw Error("artifact SHA mismatch");
 if(ar.version_id!==null){
  const v=db.prepare("SELECT sha256 FROM versions WHERE project_id=? AND object_id=? AND id=?").get(p,String(ar.object_id),String(ar.version_id));
  if(v?.sha256!==ar.sha256)throw Error("artifact version mismatch");
 }
 return {a,q,r,ar,b};
}
function bundle(root:string,sha:string,planSha:string,sceneRevision:string,member:string){
 if(!digest(sha)||!digest(planSha)||!digest(sceneRevision)||!Object.hasOwn(members,member))throw Error("invalid blocking member");
 const raw=local(root,"blocking-bundles",sha,"manifest.json"),m=JSON.parse(raw.toString());
 if(hash(raw)!==sha||m.kind!=="blocking-bundle/1"||m.planSha256!==planSha||m.sceneRevision!==sceneRevision||m.assetId!=="old-courtyard"||
 !m.files||Object.keys(m.files).length!==names.length||m.files["director-package.json"]?.sha256!==planSha)throw Error("blocking manifest identity mismatch");
 let selected=raw;
 for(const name of names){
  const d=m.files[name],b=local(root,"blocking-bundles",sha,name);
  if(!d||!digest(d.sha256)||hash(b)!==d.sha256||b.length!==d.bytes)throw Error("blocking member integrity mismatch");
  if(name===members[member])selected=b;
 }
 return selected;
}
function checkedBlocking(db:DatabaseSync,root:string,scope:ShortScope,attemptId:string,read:Reader,member:string){
 const p=scope.projectId,{a,q,ar,b}=artifact(db,root,p,attemptId),v=JSON.parse(b.toString());
 if(ar.kind!=="shot-evidence"||ar.initial_applicable!==1||ar.simulated!==0||a.executor!=="blender-camera-cpu"||
 v.kind!=="shot-evidence/1"||v.evidenceKind!=="blender-cpu-blocking-review"||v.professional!==true||v.fixture!==false||v.requestSha!==a.request_sha||
 v.attemptId!==attemptId||v.projectId!==p||v.canvasId!==scope.canvasId||v.intent?.projectId!==scope.canvasId||
 v.intent?.motion!=="BLOCKING_REVIEW"||v.bundleSha256!==v.intent.bundleSha256||v.sceneRevision!==v.intent.sceneRevision||
 JSON.stringify(v.intent)!==JSON.stringify(JSON.parse(q.parameters).intent))throw Error("blocking evidence authority mismatch");
 for(const ref of [v.planRef,v.shotRef]){
  if(!ref||ref.projectId!==p||!q.inputs.some((i:any)=>i.projectId===p&&i.objectId===ref.objectId&&i.versionId===ref.versionId&&i.sha256===ref.sha256&&i.bytes===ref.bytes))throw Error("blocking frozen input mismatch");
  const bytes=read(ref);if(hash(bytes)!==ref.sha256||bytes.length!==ref.bytes)throw Error("blocking input SHA mismatch");
 }
 const plan=v.planRef,shot=v.shotRef;
 if(scope.sceneId&&scope.sceneId!==plan.objectId||shot.objectId!==ar.object_id||
 !db.prepare("SELECT 1 FROM plan_revisions WHERE project_id=? AND object_id=? AND version_id=?").get(p,plan.objectId,plan.versionId)||
 !db.prepare("SELECT 1 FROM shot_projections WHERE project_id=? AND scene_id=? AND plan_version_id=? AND shot_id=? AND shot_version_id=?").get(p,plan.objectId,plan.versionId,shot.objectId,shot.versionId))throw Error("blocking scene or projection mismatch");
 const bytes=bundle(root,v.bundleSha256,plan.sha256,v.sceneRevision,member);
 if(v.outputBlendSHA256!==JSON.parse(local(root,"blocking-bundles",v.bundleSha256,"manifest.json").toString()).files["blocking.blend"].sha256)throw Error("blocking result mismatch");
 return {bytes,sha:String(v.bundleSha256),scene:String(plan.objectId),planVersion:String(plan.versionId)};
}
/** Internal explicit registration from accepted professional evidence, not file discovery. */
export function registerBlocking(db:DatabaseSync,root:string,scope:ShortScope,attemptId:string,read:Reader){
 if(!db.prepare("SELECT 1 FROM projects WHERE id=? AND canvas_id=?").get(scope.projectId,scope.canvasId))throw Error("project/canvas mismatch");
 const p=scope.projectId,b=checkedBlocking(db,root,scope,attemptId,read,"manifest");
 const prior=db.prepare("SELECT * FROM blocking_ids WHERE project_id=? AND bundle_sha=?").get(p,b.sha);
 if(prior){
  if(prior.scene_id!==b.scene||prior.plan_version_id!==b.planVersion)throw Error("blocking registration conflict");
  return "BLK"+String(prior.ordinal).padStart(2,"0");
 }
 const n=Number(db.prepare("SELECT COALESCE(MAX(ordinal),0)+1 n FROM blocking_ids WHERE project_id=?").get(p)!.n);
 db.prepare("INSERT INTO blocking_ids VALUES (?,?,?,?,?,?)").run(p,n,b.sha,b.scene,b.planVersion,attemptId);
 return "BLK"+String(n).padStart(2,"0");
}
export function evidence(db:DatabaseSync,root:string,scope:ShortScope,ref:string,read:Reader):EvidenceDescriptor{
 if(typeof ref!=="string"||ref.length>160)throw Error("invalid evidence reference");
 // Deliberately exact member grammar; no caller-controlled path fragments.
 const m=/^((?:ST[0-9]+\/)?(?:BLK[0-9]+|B[0-9]+|T[0-9]+\.A[0-9]+|TAKE[0-9]+))\/(manifest|blend|receipt|S01\/preview|S02\/preview|request|artifact|history|media|review(?:\/(?:technical|director))?)$/.exec(ref);
 if(!m)throw Error("invalid evidence reference");
 const [,base,member]=m,r=resolveShort(db,scope,base),p=scope.projectId;
 if(r.kind==="blocking"){
  const b=checkedBlocking(db,root,{...scope,sceneId:r.sceneId},r.attemptId!,read,member);
  if(b.sha!==r.bundleSha256)throw Error("blocking registration mismatch");
  return descriptor(ref,"blocking-"+member,b.bytes,r.attemptId);
 }
 if(r.kind==="batch"&&member==="manifest"){
  const stored=db.prepare("SELECT manifest_json FROM batch_manifests WHERE project_id=? AND batch_id=?").get(p,r.batchId!);
  if(stored){
   const bytes=String(stored.manifest_json);
   if(hash(bytes)!==r.sha256)throw Error("frozen batch manifest mismatch");
   const q=JSON.parse(bytes);if(q.projectId!==p||q.taskId!==r.taskId)throw Error("batch binding mismatch");
   return descriptor(ref,"batch-manifest",bytes,r.batchId);
  }
  // Older approvals did not persist raw manifest; recover only from a hash-matched frozen request.
  const permits=db.prepare("SELECT attempt_id,manifest_sha FROM attempt_permits WHERE project_id=? AND batch_id=? ORDER BY attempt_id").all(p,r.batchId!);
  if(!permits.length)throw Error("frozen batch manifest unavailable");
  let bytes:string|undefined;
  for(const permit of permits){
   const {q,a}=attempt(db,p,String(permit.attempt_id));const {attemptId,requestId,...frozen}=q;
   const raw=JSON.stringify(frozen);
   if(a.task_id!==r.taskId||permit.manifest_sha!==r.sha256||hash(raw)!==r.sha256||bytes!==undefined&&bytes!==raw)throw Error("frozen batch manifest mismatch");
   bytes=raw;
  }
  return descriptor(ref,"batch-manifest",bytes!,r.batchId);
 }
 if(r.kind==="attempt"){
  const {a}=attempt(db,p,r.attemptId!);
  if(member==="request")return descriptor(ref,"request-metadata",String(a.request_json),r.attemptId);
  if(member==="receipt"){receipt(a);return descriptor(ref,"receipt-metadata",String(a.receipt_json),r.attemptId);}
  if(member==="artifact"){const ar=artifact(db,root,p,r.attemptId!);return descriptor(ref,"artifact",ar.b,r.attemptId);}
  if(member==="history"){
   const rr=receipt(a),m=/^native history ([a-f0-9]{64}) send ([a-f0-9]{64})$/.exec(String(rr[2]));
   if(a.executor!=="h3-native"||!m)throw Error("frozen native history unavailable");
   const b=local(root,"native-h3",r.attemptId!,"history.json"),send=local(root,"native-h3",r.attemptId!,"send.json");
   if(hash(b)!==m[1]||hash(send)!==m[2])throw Error("native history SHA mismatch");
   return descriptor(ref,"native-history-metadata",b,r.attemptId);
  }
 }
 if(r.kind==="take"){
  const ar=artifact(db,root,p,r.attemptId!);
  if(ar.ar.kind!=="take"||ar.ar.simulated!==0||ar.ar.version_id!==r.versionId||ar.ar.sha256!==r.sha256)throw Error("Take evidence mismatch");
  const reviews=db.prepare("SELECT * FROM take_assessments WHERE project_id=? AND attempt_id=? ORDER BY kind").all(p,r.attemptId!);
  if(reviews.some(x=>x.media_sha!==r.sha256))throw Error("Take assessment SHA mismatch");
  if(member==="media"){
   const t=reviews.find(x=>x.kind==="technical");if(!t||JSON.parse(String(t.details)).playable!==true)throw Error("verified playable media required");
   return descriptor(ref,"take-media",ar.b,r.attemptId);
  }
  if(member==="review"||member.startsWith("review/")){
   const wanted=member.split("/")[1],rows=reviews.filter(x=>!wanted||x.kind===wanted);
   if(!rows.length)throw Error("Take assessment unavailable");
   const children=rows.map(x=>descriptor(base+"/review/"+x.kind,"take-assessment",JSON.stringify(x),String(x.command_id)));
   return wanted?children[0]:{...descriptor(ref,"take-review-inventory",JSON.stringify(children)),members:children};
  }
 }
 throw Error("unsupported evidence member for type");
}

