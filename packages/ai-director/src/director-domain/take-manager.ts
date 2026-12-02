import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RevisionStore } from "./revision-store.js";
import { hash,id,type VersionRef } from "./store.js";

type Verdict="pass"|"fail";
type ReviewKind="technical"|"director";
type Assessment={kind:ReviewKind;commandId:string;mediaSha:string;actor:string;verdict:Verdict;details:Record<string,unknown>};
type ExpectedMedia={width:number;height:number;fps:number;frames:number;audio:boolean};
type Technical={playable:boolean;codec?:string;audioCodec?:string|null;width?:number;height?:number;fps?:number;frames?:number;seconds?:number;expected:ExpectedMedia|null;issues:string[]};
const maxBytes=128*1024*1024;
const digest=(v:string)=>/^[a-f0-9]{64}$/.test(v);
function expectedMedia(bytes:Buffer):ExpectedMedia|null {
    const m=JSON.parse(bytes.toString("utf8"));
    if(m.expectedMedia===undefined)return null;
    const e=m.expectedMedia;
    if(!e||![e.width,e.height,e.fps,e.frames].every((x:unknown)=>Number.isSafeInteger(x)&&Number(x)>0)||typeof e.audio!=="boolean")
        throw Error("invalid frozen expectedMedia");
    return {width:e.width,height:e.height,fps:e.fps,frames:e.frames,audio:e.audio};
}
/** Real CPU probe/decode; not a director review or evidence of a new generation. */
export function inspectTakeMedia(bytes:Buffer,expected:ExpectedMedia|null):Technical {
    if(!bytes.length||bytes.length>maxBytes)throw Error("Take media exceeds supported local size");
    const dir=mkdtempSync(join(tmpdir(),"canvas-take-qc-")),file=join(dir,"candidate.mp4");
    try{
        writeFileSync(file,bytes,{mode:0o600});
        const result=spawnSync("ffprobe",["-v","error","-show_format","-show_streams","-count_frames","-of","json",file],{encoding:"utf8",timeout:30000,maxBuffer:1024*1024});
        if(result.error)throw Error("ffprobe unavailable or timed out");
        if(result.status!==0)return {playable:false,expected,issues:["INVALID_MEDIA"]};
        const data=JSON.parse(result.stdout),streams=Array.isArray(data.streams)?data.streams:[];
        const video=streams.filter((s:any)=>s.codec_type==="video"),audio=streams.filter((s:any)=>s.codec_type==="audio");
        const v=video[0],a=audio[0];
        const [n,d]=String(v?.avg_frame_rate||"0/0").split("/").map(Number);
        const fps=n/d,frames=Number(v?.nb_read_frames),seconds=Number(data.format?.duration);
        if(video.length!==1||audio.length>1||!String(data.format?.format_name).split(",").includes("mp4")||v?.codec_name!=="h264"||
            (a&&a.codec_name!=="aac")||!Number.isFinite(fps)||fps<=0||!Number.isSafeInteger(frames)||frames<=0||
            !Number.isFinite(seconds)||seconds<=0||!Number.isSafeInteger(v?.width)||v.width<=0||!Number.isSafeInteger(v?.height)||v.height<=0)
            return {playable:false,expected,issues:["UNSUPPORTED_OR_INVALID_MP4"]};
        const decode=spawnSync("ffmpeg",["-nostdin","-v","error","-xerror","-hwaccel","none","-threads","2","-i",file,"-map","0:v:0","-map","0:a?","-f","null","-"],{encoding:"utf8",timeout:30000,maxBuffer:1024*1024});
        if(decode.error)throw Error("ffmpeg unavailable or timed out");
        const issues:string[]=[];
        if(decode.status!==0||decode.stderr.trim())issues.push("DECODE_FAILED");
        if(expected){
            if(v.width!==expected.width||v.height!==expected.height)issues.push("DIMENSIONS_MISMATCH");
            if(Math.abs(fps-expected.fps)>0.001)issues.push("FPS_MISMATCH");
            if(frames!==expected.frames)issues.push("FRAME_COUNT_MISMATCH");
            if(!!a!==expected.audio)issues.push("AUDIO_PRESENCE_MISMATCH");
        }
        return {playable:!issues.includes("DECODE_FAILED"),codec:v.codec_name,audioCodec:a?.codec_name??null,width:v.width,height:v.height,fps,frames,seconds,expected,issues};
    }finally{rmSync(dir,{recursive:true,force:true});}
}

/** One DB, one existing Take/Attempt identity, separate append-only assessment records.
 * First release: one finalized assessment per kind/immutable candidate; no review edits.
 */
export class TakeManagerStore extends RevisionStore {
    private fixtureSelection=false;
    enableFixtureSelectionForTest(){this.fixtureSelection=true;}
    private take(p:string,attemptId:string){
        const a=this.attempt(p,id(attemptId));
        const ar=this.db.prepare("SELECT * FROM task_artifacts WHERE project_id=? AND attempt_id=? AND kind='take'").get(p,a.id);
        if(!ar||a.state!=="success"||!a.result_sha||ar.sha256!==a.result_sha||hash(a.request_json)!==a.request_sha)
            throw Error("Take receipt or manifest unavailable");
        const target=this.object(p,String(ar.object_id)),segmentId=String(target.parent_id);
        const manifest=JSON.parse(a.request_json);
        const refs:VersionRef[]=[...manifest.inputs,...manifest.dependencies.flatMap((d:{version?:VersionRef})=>d.version?[d.version]:[])];
        const versions=[...new Set(refs.filter(r=>r.projectId===p&&r.objectId===segmentId).map(r=>r.versionId))];
        if(versions.length!==1)throw Error("Take has no unique frozen Segment");
        const segment={projectId:p,objectId:segmentId,versionId:versions[0]};
        const versionId=typeof ar.version_id==="string"?ar.version_id:null;
        const sha=String(ar.sha256);
        return {a,ar,sha,segment,versionId,objectId:String(ar.object_id),simulated:ar.simulated===1};
    }
    private assessment(p:string,attemptId:string,kind:ReviewKind):Assessment|null{
        const r=this.db.prepare("SELECT * FROM take_assessments WHERE project_id=? AND attempt_id=? AND kind=?").get(p,attemptId,kind);
        return r?{kind,commandId:String(r.command_id),mediaSha:String(r.media_sha),actor:String(r.actor),verdict:r.verdict as Verdict,details:JSON.parse(String(r.details))}:null;
    }
    private writeAssessment(p:string,attemptId:string,sha:string,kind:ReviewKind,commandId:string,actor:string,verdict:Verdict,details:Record<string,unknown>){
        id(commandId);id(actor);
        if(!["pass","fail"].includes(verdict))throw Error("invalid review verdict");
        const raw=JSON.stringify(details);
        return this.transaction(()=>{
            const take=this.take(p,attemptId);
            if(take.sha!==sha)throw Error("Take media SHA mismatch");
            const prior=this.assessment(p,attemptId,kind);
            if(prior){
                if(prior.commandId!==commandId||prior.mediaSha!==sha||prior.actor!==actor||prior.verdict!==verdict||JSON.stringify(prior.details)!==raw)throw Error("assessment already finalized");
                return prior;
            }
            this.db.prepare("INSERT INTO take_assessments VALUES (?,?,?,?,?,?,?,?)").run(p,attemptId,kind,sha,commandId,actor,verdict,raw);
            return this.assessment(p,attemptId,kind)!;
        });
    }
    technicalReview(user:object,p:string,c:string,attemptId:string,sha:string){
        this.requireAuthority("user",user);this.binding(p,c);
        const t=this.take(p,attemptId);if(!digest(sha)||t.sha!==sha)throw Error("Take media SHA mismatch");
        const bytes=this.readAttemptResult(p,attemptId);
        const prior=this.assessment(p,attemptId,"technical");if(prior){if(prior.mediaSha!==sha)throw Error("assessment SHA mismatch");return prior;}
        const expected=expectedMedia(this.readVersion(t.segment));
        const details=inspectTakeMedia(bytes,expected);
        return this.writeAssessment(p,attemptId,sha,"technical","tech-"+attemptId,"ffprobe-ffmpeg",details.issues.length?"fail":"pass",details);
    }
    directorReview(reviewer:object,p:string,c:string,attemptId:string,sha:string,commandId:string,verdict:Verdict,notes:string){
        this.requireAuthority("reviewer",reviewer);this.binding(p,c);
        const t=this.take(p,attemptId);if(!digest(sha)||t.sha!==sha)throw Error("Take media SHA mismatch");
        if(typeof notes!=="string"||!notes.trim()||notes.length>4000)throw Error("director review evidence required");
        this.readAttemptResult(p,attemptId);
        const tech=this.assessment(p,attemptId,"technical");
        if(tech?.mediaSha!==sha||tech.details.playable!==true)throw Error("playable technical evidence required");
        return this.writeAssessment(p,attemptId,sha,"director",commandId,"manual-director-review",verdict,{notes:notes.trim()});
    }
    protected beforeTakeSelection(p:string,attemptId:string,sha:string){
        const t=this.take(p,attemptId);
        if(t.sha!==sha||t.a.disputed||t.simulated&&!this.fixtureSelection)throw Error("simulated or disputed Take cannot be selected");
        const tech=this.assessment(p,attemptId,"technical"),director=this.assessment(p,attemptId,"director");
        if(tech?.mediaSha!==sha||tech.verdict!=="pass"||(!t.simulated&&!tech.details.expected)||director?.mediaSha!==sha||director.verdict!=="pass")throw Error("both Take assessments must pass");
    }
    /** Internal short-reference adapter: delegate to the existing playable-media guard. */
    readBusinessMedia(scope:import("./business-resolver.js").ShortScope,ref:string){
        const take=this.resolveBusiness(scope,ref,"take");
        return this.readTakeMedia(take.projectId,take.attemptId!,take.sha256!);
    }
    readTakeMedia(p:string,attemptId:string,sha:string){
        const t=this.take(p,attemptId),tech=this.assessment(p,attemptId,"technical");
        if(t.sha!==sha||tech?.mediaSha!==sha||tech.details.playable!==true)throw Error("verified playable media required");
        return this.readAttemptResult(p,attemptId);
    }
    chooseReviewedTake(user:object,p:string,c:string,attemptId:string,sha:string,commandId:string,expectedChoice:string|null,verdict:"selected"|"rejected"){
        this.requireAuthority("user",user);this.binding(p,c);
        const t=this.take(p,attemptId);
        if(t.sha!==sha||!t.versionId)throw Error("Take version or SHA mismatch");
        return this.chooseTake(user,p,c,commandId,t.segment,{projectId:p,objectId:t.objectId,versionId:t.versionId},expectedChoice,verdict,"local-owner");
    }
    takeViews(p:string){
        return this.artifacts(p).filter(r=>r.kind==="take").map(r=>{
            const attemptId=r.attempt_id;
            try{
                const t=this.take(p,attemptId),technical=this.assessment(p,attemptId,"technical"),director=this.assessment(p,attemptId,"director");
                let available=false;try{this.readAttemptResult(p,attemptId);available=true;}catch{}
                const choice=this.takeChoice(p,t.segment.objectId);
                const history=this.takeChoiceHistory(p,t.segment.objectId).map(x=>({commandId:String(x.command_id),takeId:String(x.take_id),takeVersionId:String(x.take_version_id),segmentVersionId:String(x.segment_version_id),verdict:String(x.verdict)}));
                const choiceRecord=history.find(h=>h.commandId===choice?.command_id);
                const selectable=!!r.selectable&&available&&!!t.versionId&&(!t.simulated||this.fixtureSelection)&&technical?.verdict==="pass"&&technical.mediaSha===t.sha&&(t.simulated||!!technical.details.expected)&&director?.verdict==="pass"&&director.mediaSha===t.sha;
                return {attemptId,objectId:t.objectId,versionId:t.versionId,segmentId:t.segment.objectId,segmentVersionId:t.segment.versionId,sha256:t.sha,
                    simulated:t.simulated,available,applicable:r.applicable,selectable,technical,director,
                    currentChoice:choice?{commandId:String(choice.command_id),takeId:choiceRecord?.takeId??"",verdict:choiceRecord?.verdict??"",applicable:choice.applicable&&choiceRecord?.takeId===t.objectId&&choiceRecord.takeVersionId===t.versionId&&selectable}:null,
                    history,externalIds:this.db.prepare("SELECT namespace,external_id FROM attempt_external_ids WHERE project_id=? AND attempt_id=? ORDER BY namespace").all(p,attemptId)};
            }catch{
                return {attemptId,objectId:String((r as Record<string,unknown>).object_id),versionId:r.version_id,sha256:String((r as Record<string,unknown>).sha256),simulated:r.simulated===1,available:false,applicable:false,selectable:false,error:"Take provenance unavailable"};
            }
        });
    }
}
