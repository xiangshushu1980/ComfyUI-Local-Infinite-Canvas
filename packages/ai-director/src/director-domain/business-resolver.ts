import type { DatabaseSync } from "node:sqlite";
import { shortLabel,type ShortKind } from "./business-schema.js";
import { versionHistory } from "./business-evidence-schema.js";
import type { StoryRegistry } from "./story-registry.js";
export type ShortScope={projectId:string;canvasId:string;sceneId?:string;registry?:StoryRegistry};
export type ShortResult={kind:ShortKind|"attempt"|"story"|"blocking";projectId:string;canvasId:string;shortId:string;sceneId?:string;objectId?:string;versionId?:string;taskId?:string;attemptId?:string;batchId?:string;sha256?:string;revisionId?:string;versionShortId?:string;bundleSha256?:string;current?:boolean};
function parse(s:string,prefix:string,padded=true){
    const m=new RegExp("^"+prefix+"([0-9]+)$").exec(s);if(!m)throw Error("invalid short identity");
    const n=Number(m[1]);
    if(!Number.isSafeInteger(n)||n<1||n>2147483647||s!==prefix+String(n).padStart(padded?2:1,"0"))throw Error("invalid short identity");
    return n;
}
export function resolveShort(db:DatabaseSync,scope:ShortScope,ref:string,expected?:ShortResult["kind"]):ShortResult{
    const {projectId:p,canvasId:c}=scope;
    if(!db.prepare("SELECT 1 FROM projects WHERE id=? AND canvas_id=?").get(p,c))throw Error("project/canvas mismatch");
    if(typeof ref!=="string"||ref.length>128)throw Error("invalid short reference");
    const parts=ref.split("/");
    const result=(kind:ShortResult["kind"],shortId:string,details:Partial<ShortResult>={}):ShortResult=>{
        if(expected&&expected!==kind)throw Error("short identity type mismatch");
        return {kind,projectId:p,canvasId:c,shortId,...details};
    };
    const lookup=(kind:ShortKind,scope:string,n:number)=>{
        const row=db.prepare("SELECT target_id FROM business_ids WHERE project_id=? AND kind=? AND scope=? AND ordinal=?").get(p,kind,scope,n);
        if(!row)throw Error("short identity not found");return String(row.target_id);
    };
    const object=(key:string,kind:string,parent?:string)=>{
        const o=db.prepare("SELECT * FROM objects WHERE project_id=? AND id=? AND kind=?").get(p,key,kind);
        if(!o||(parent!==undefined&&o.parent_id!==parent))throw Error("short identity target mismatch");return o;
    };
    if(parts[0].startsWith("ST")){
        const n=parse(parts.shift()!,"ST");
        if(!scope.registry||scope.registry.read(p,c).ordinal!==n)throw Error("story scope mismatch");
        if(!parts.length)return result("story","ST"+String(n).padStart(2,"0"));
    }
    let scene=scope.sceneId;
    let explicitScene=false;
    if(scene)object(scene,"scene");
    if(parts[0]?.startsWith("SC")){
        explicitScene=true;
        const n=parse(parts.shift()!,"SC"),key=lookup("scene","",n);object(key,"scene");
        if(scene&&scene!==key)throw Error("scene scope mismatch");
        scene=key;
        if(!parts.length)return result("scene",shortLabel("scene",n),{sceneId:key,objectId:key});
    }
    if(parts.length!==1)throw Error("invalid short reference");
    const local=parts[0],m=/^(SEG|TAKE|BLK|T|B|R|S)([0-9]+)(?:\.([AV])([0-9]+))?$/.exec(local);
    if(!m)throw Error("invalid short identity");
    const [_,prefix,num,suffix,ordinal]=m,n=parse(prefix+num,prefix,prefix!=="R");
    if(explicitScene&&!["S","SEG","R"].includes(prefix))throw Error("unexpected scene qualifier");
    if(suffix==="A"&&prefix!=="T"||suffix==="V"&&!["S","SEG"].includes(prefix))throw Error("invalid short suffix");
    const attempt=suffix==="A"?ordinal:undefined;
    if(prefix==="S"||prefix==="SEG"||prefix==="R"){
        if(!scene)throw Error("scene scope required");
        const kind=prefix==="S"?"shot":prefix==="SEG"?"segment":"plan",key=lookup(kind,scene,n);
        if(kind==="plan"){
            const row=db.prepare("SELECT revision_id,plan_sha FROM plan_revisions WHERE project_id=? AND object_id=? AND version_id=?").get(p,scene,key);
            if(!row)throw Error("short plan target mismatch");
            return result(kind,local,{sceneId:scene,objectId:scene,versionId:key,revisionId:String(row.revision_id),sha256:String(row.plan_sha)});
        }
        const o=object(key,kind,scene),history=versionHistory(db,p,key);
        const i=suffix==="V"?parse("V"+ordinal,"V",false)-1:history.findIndex(v=>v.id===o.current_version);
        if(o.current_version!==null&&!history.some(v=>v.id===o.current_version)||suffix==="V"&&!history[i])throw Error("version not found");
        const v=history[i];
        return result(kind,local,{sceneId:scene,objectId:key,...(v?{versionId:String(v.id),sha256:String(v.sha256),versionShortId:shortLabel(kind,n)+".V"+(i+1),current:v.id===o.current_version}:{})});
    }
    if(prefix==="T"){
        const key=lookup("task","",n);
        if(!db.prepare("SELECT 1 FROM tasks WHERE project_id=? AND id=?").get(p,key))throw Error("short task target mismatch");
        if(attempt){
            const a=db.prepare("SELECT id FROM attempts WHERE project_id=? AND task_id=? AND ordinal=?").get(p,key,parse("A"+attempt,"A",false));
            if(!a)throw Error("attempt not found");return result("attempt",local,{taskId:key,attemptId:String(a.id)});
        }
        return result("task",local,{taskId:key});
    }
    if(prefix==="BLK"){
        const b=db.prepare("SELECT * FROM blocking_ids WHERE project_id=? AND ordinal=?").get(p,n);
        if(!b)throw Error("blocking identity not found");
        return result("blocking",local,{sceneId:String(b.scene_id),bundleSha256:String(b.bundle_sha),sha256:String(b.bundle_sha),attemptId:String(b.attempt_id)});
    }
    if(prefix==="B"){
        const key=lookup("batch","",n),b=db.prepare("SELECT task_id,manifest_sha FROM generation_batches WHERE project_id=? AND id=?").get(p,key);
        if(!b)throw Error("short batch target mismatch");return result("batch",local,{batchId:key,taskId:String(b.task_id),sha256:String(b.manifest_sha)});
    }
    const key=lookup("take","",n),t=db.prepare("SELECT a.*,at.task_id FROM task_artifacts a JOIN attempts at ON at.project_id=a.project_id AND at.id=a.attempt_id WHERE a.project_id=? AND a.attempt_id=? AND a.kind='take' AND a.simulated=0 AND a.version_id IS NOT NULL").get(p,key);
    if(!t)throw Error("short take target mismatch");
    object(String(t.object_id),"take");
    return result("take",local,{objectId:String(t.object_id),versionId:String(t.version_id),attemptId:key,taskId:String(t.task_id),sha256:String(t.sha256)});
}

