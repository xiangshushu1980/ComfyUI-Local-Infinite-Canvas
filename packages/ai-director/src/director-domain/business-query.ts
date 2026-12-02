import {createHash} from "node:crypto";
import type {DatabaseSync} from "node:sqlite";
import {shortLabel,type ShortKind} from "./business-schema.js";
import {versionHistory} from "./business-evidence-schema.js";
import type {ShortScope,ShortResult} from "./business-resolver.js";
export const queryKinds=["story","scene","plan","shot","segment","task","attempt","take","batch","blocking"] as const;
export type QueryKind=typeof queryKinds[number];
export type ListQuery={kind?:QueryKind;history?:boolean;offset?:number;limit?:number};
export type BusinessListItem={kind:QueryKind;ref:string;current?:boolean;status?:string;versionRef?:string};
export function businessList(db:DatabaseSync,s:ShortScope,opts:ListQuery){
 const p=s.projectId,scene=s.sceneId;
 const st=s.registry?"ST"+String(s.registry.read(p,s.canvasId).ordinal).padStart(2,"0"):undefined;
 const rows=db.prepare("SELECT kind,scope,target_id,ordinal FROM business_ids WHERE project_id=? ORDER BY kind,scope,ordinal").all(p);
 const scRow=rows.find(r=>r.kind==="scene"&&r.target_id===scene);
 const sc=scRow?shortLabel("scene",Number(scRow.ordinal)):undefined;
 const qualify=(ref:string,inScene=false)=>[st,inScene?sc:undefined,ref].filter(Boolean).join("/");
 const items:BusinessListItem[]=[];
 if(st)items.push({kind:"story",ref:st});
 if(sc)items.push({kind:"scene",ref:qualify(sc)});
 for(const r of rows){
  const kind=r.kind as ShortKind,base=shortLabel(kind,Number(r.ordinal)),target=String(r.target_id);
  if(kind==="scene")continue;
  if(["plan","shot","segment"].includes(kind)&&r.scope!==scene)continue;
  if(kind==="plan"){
   const current=!!db.prepare("SELECT 1 FROM objects WHERE project_id=? AND id=? AND current_version=?").get(p,scene!,target);
   if(opts.history||current)items.push({kind,ref:qualify(base,true),current});
  }else if(kind==="shot"||kind==="segment"){
   const o=db.prepare("SELECT current_version FROM objects WHERE project_id=? AND id=? AND kind=?").get(p,target,kind);
   if(!o)throw Error("short identity target mismatch");
   const versions=versionHistory(db,p,target),i=versions.findIndex(v=>v.id===o.current_version);
   if(o.current_version!==null&&i<0)throw Error("version not found");
   const current=i>=0;
   if(current||opts.history||versions.length===0)items.push({kind,ref:qualify(base,true),current,...(current?{versionRef:qualify(base+".V"+(i+1),true)}:{})});
   if(opts.history)versions.forEach((v,j)=>items.push({kind,ref:qualify(base+".V"+(j+1),true),current:v.id===o.current_version}));
  }else if(kind==="task"){
   const t=db.prepare("SELECT status FROM tasks WHERE project_id=? AND id=?").get(p,target);
   if(!t)throw Error("short task target mismatch");
   items.push({kind,ref:qualify(base),status:String(t.status)});
   for(const a of db.prepare("SELECT ordinal,state FROM attempts WHERE project_id=? AND task_id=? ORDER BY ordinal").all(p,target))
    items.push({kind:"attempt",ref:qualify(base+".A"+a.ordinal),status:String(a.state)});
  }else if(kind==="take"){
   const a=db.prepare("SELECT a.applicable FROM attempts a JOIN task_artifacts t ON t.project_id=a.project_id AND t.attempt_id=a.id WHERE a.project_id=? AND a.id=? AND t.kind='take' AND t.simulated=0 AND t.version_id IS NOT NULL").get(p,target);
   if(!a)throw Error("short take target mismatch");
   items.push({kind,ref:qualify(base),status:"recorded"});
  }else items.push({kind,ref:qualify(base)});
 }
 for(const b of db.prepare("SELECT ordinal FROM blocking_ids WHERE project_id=? ORDER BY ordinal").all(p))items.push({kind:"blocking",ref:qualify("BLK"+String(b.ordinal).padStart(2,"0"))});
 const filtered=items.filter(x=>!opts.kind||x.kind===opts.kind);
 const offset=opts.offset??0,limit=opts.limit??30;
 return {binding:{projectId:p,canvasId:s.canvasId,sceneId:scene,storyShortId:st,sceneShortId:sc},items:filtered.slice(offset,offset+limit),total:filtered.length,nextOffset:offset+limit<filtered.length?offset+limit:null,observationOnly:true};
}
/** A deliberately narrow allowlist. Never return raw parameters, request/receipt text,
 * owner/lease credentials, private paths, or the private contents of review notes. */
type ArtifactObservation={available:boolean;applicable:boolean;storedApplicable:boolean};
export function inspectResolved(db:DatabaseSync,r:ShortResult,readVersion:(ref:{projectId:string;objectId:string;versionId:string})=>Buffer,observe:(attemptId:string)=>ArtifactObservation|null){
 const p=r.projectId;
 const one=(sql:string,...ids:string[])=>db.prepare(sql).get(p,...ids);
 const all=(sql:string,...ids:string[])=>db.prepare(sql).all(p,...ids);
 const status=(a:Record<string,unknown>)=>{
    const storedApplicable=a.applicable===1,artifact=observe(String(a.id));
    return {...a,storedApplicable,currentApplicable:artifact?.applicable??null,artifactAvailable:artifact?.available??null,applicable:artifact?Number(artifact.applicable):null};
 };
 const task=(id:string)=>({
    record:one("SELECT id,process_id,task_key,role,executor,target_id,expected_parent,policy,status,reason,result_kind FROM tasks WHERE project_id=? AND id=?",id),
    inputs:all("SELECT object_id,version_id FROM task_inputs WHERE project_id=? AND task_id=? ORDER BY object_id",id),
    dependencies:all("SELECT dependency_id FROM task_deps WHERE project_id=? AND task_id=? ORDER BY dependency_id",id),
    revisions:all("SELECT old_task_id,new_task_id,edit_id,reason FROM task_revisions WHERE project_id=? AND (old_task_id=? OR new_task_id=?) ORDER BY edit_id",id,id),
    attempts:all("SELECT id,ordinal,state,applicable,disputed,request_sha,result_sha FROM attempts WHERE project_id=? AND task_id=? ORDER BY ordinal LIMIT 100",id).map(status)
 });
 const details:Record<string,unknown>={};
 if(r.objectId){
    details.object=one("SELECT id,kind,parent_id,current_version FROM objects WHERE project_id=? AND id=?",r.objectId);
    if(r.versionId){
        const v=one("SELECT id,parent_id,sha256 FROM versions WHERE project_id=? AND object_id=? AND id=?",r.objectId,r.versionId);
        if(!v)throw Error("version not found");
        details.version=v;
        details.current=(details.object as {current_version?:unknown})?.current_version===r.versionId;
        details.versionRead={projectId:p,canvasId:r.canvasId,objectId:r.objectId,versionId:r.versionId};
        // Read the exact frozen version, never the current Plan for a historical Shot.
        if(["plan","shot","segment"].includes(r.kind)){
            const raw=JSON.parse(readVersion({projectId:p,objectId:r.objectId,versionId:r.versionId}).toString());
            const shortText=(v:unknown)=>typeof v==="string"?v.slice(0,1200):undefined;
            const shot=(v:any)=>({id:shortText(v?.id),purpose:shortText(v?.primaryPurpose),description:shortText(v?.visualDesign?.description),seconds:typeof v?.timing?.estimatedSeconds==="number"?v.timing.estimatedSeconds:undefined});
            if(r.kind==="plan"){
                details.contentSummary={planId:shortText(raw.plan?.planId),revisionId:shortText(raw.plan?.revisionId),shots:Array.isArray(raw.plan?.shots)?raw.plan.shots.slice(0,30).map(shot):[]};
            }else if(r.kind==="shot"){
                const targets=raw.closure?.scope?.targetRefs,objects=raw.closure?.resolvedObjects;
                const entry=Array.isArray(targets)&&targets.length===1&&Array.isArray(objects)?objects.find((v:any)=>v.ref===targets[0]):undefined;
                details.contentSummary=shot(entry?.value??raw.shot??{});
            }else details.contentSummary={kind:shortText(raw.kind),professional:raw.professional===true,executionEnabled:raw.executionEnabled===true};
        }
    }
 }
 if(r.kind==="plan"&&r.objectId&&r.versionId){
    details.projections=all("SELECT shot_id,shot_version_id FROM shot_projections WHERE project_id=? AND scene_id=? AND plan_version_id=? ORDER BY shot_id",r.objectId,r.versionId);
    details.gateRead={projectId:p,canvasId:r.canvasId,versionId:r.versionId};
 }
 if(r.taskId)details.task=task(r.taskId);
 if(r.attemptId){
    const a=one("SELECT id,task_id,ordinal,executor,state,request_sha,result_sha,applicable,disputed,cancel_requested,receipt_json IS NOT NULL AS receipt_recorded FROM attempts WHERE project_id=? AND id=?",r.attemptId);
    if(!a)throw Error("attempt not found");
    details.attempt=status(a);
    details.artifact=one("SELECT object_id,kind,sha256,version_id,initial_applicable,simulated FROM task_artifacts WHERE project_id=? AND attempt_id=?",r.attemptId);
    const frozen=one("SELECT request_json,request_sha,request_id,task_id,executor FROM attempts WHERE project_id=? AND id=?",r.attemptId);
    if(!frozen||typeof frozen.request_json!=="string"||createHash("sha256").update(frozen.request_json).digest("hex")!==frozen.request_sha)throw Error("attempt request integrity mismatch");
    const q=JSON.parse(frozen.request_json);
    if(q.projectId!==p||q.attemptId!==r.attemptId||q.taskId!==frozen.task_id||q.requestId!==frozen.request_id||q.executor!==frozen.executor)throw Error("attempt binding mismatch");
    details.frozenInputs=q.inputs.map((x:any)=>({objectId:x.objectId,versionId:x.versionId,sha256:x.sha256,bytes:x.bytes}));
    details.frozenDependencies=q.dependencies.map((x:any)=>({taskId:x.taskId,attemptId:x.attemptId,sha256:x.result.sha256,bytes:x.result.bytes}));
 }
 if(r.kind==="take"&&r.attemptId){
    details.assessments=all("SELECT kind,command_id,media_sha,verdict FROM take_assessments WHERE project_id=? AND attempt_id=? ORDER BY kind",r.attemptId);
    details.choices=all("SELECT c.command_id,c.segment_id,c.segment_version_id,c.take_version_id,c.verdict,(cur.command_id=c.command_id) AS current_choice FROM take_choices c LEFT JOIN current_take_choices cur ON cur.project_id=c.project_id AND cur.segment_id=c.segment_id WHERE c.project_id=? AND c.attempt_id=? ORDER BY c.command_id LIMIT 100",r.attemptId);
    // Do not suggest the generic raw version endpoint for media: use the existing guarded media endpoint.
    delete details.versionRead;
    details.mediaRead={projectId:p,canvasId:r.canvasId,attemptId:r.attemptId,sha256:r.sha256};
 }
 if(r.batchId)details.batch=one("SELECT id,task_id,manifest_sha,max_attempts,retry_allowed FROM generation_batches WHERE project_id=? AND id=?",r.batchId);
 if(r.kind==="blocking")details.bundle=one("SELECT bundle_sha,scene_id,plan_version_id,attempt_id FROM blocking_ids WHERE project_id=? AND bundle_sha=?",r.bundleSha256!);
 return {identity:r,details,observationOnly:true,authorityGranted:false};
}

