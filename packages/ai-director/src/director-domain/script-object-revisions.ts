// Object revisions reference the existing atomic script snapshots; no duplicated bodies.
import type {DatabaseSync} from "node:sqlite";
import {createHash} from "node:crypto";
import {z} from "zod";
import {scriptObjectView,type ScriptCandidate} from "./script-knowledge.js";
export const scriptObjectRevisionSchema=`
CREATE TABLE IF NOT EXISTS script_object_revisions (
 project_id TEXT NOT NULL, object_ref TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision>0),
 snapshot_ordinal INTEGER NOT NULL, content_sha TEXT,
 PRIMARY KEY(project_id,object_ref,revision),
 FOREIGN KEY(project_id,snapshot_ordinal) REFERENCES script_candidates(project_id,ordinal)
) STRICT;
PRAGMA user_version=18;
`;
export const scriptObjectId=z.string().regex(/^(?:N|(?:CH|SC|EV|RV|GP|AN)[1-9][0-9]*)$/);
export const scriptObjectVersionRef=z.string().regex(/^(?:N|(?:CH|SC|EV|RV|GP|AN)[1-9][0-9]*)\.v[1-9][0-9]*$/);
export type ScriptObjectRevision={objectRef:string;version:number;ref:string;snapshotRef:string;sha256:string|null;status:"present"|"removed"};
const sha=(value:unknown)=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
export function scriptObjectBody(candidate:ScriptCandidate,ref:string){
    return scriptObjectView(candidate,ref==="N"?"overall":ref);
}
function rowRevision(row:Record<string,unknown>):ScriptObjectRevision{
    return {objectRef:String(row.object_ref),version:Number(row.revision),ref:row.object_ref+".v"+row.revision,
        snapshotRef:"N@"+row.snapshot_ordinal,sha256:row.content_sha===null?null:String(row.content_sha),status:row.content_sha===null?"removed":"present"};
}
export function listScriptObjectRevisions(db:DatabaseSync,projectId:string,snapshotOrdinal=Number.MAX_SAFE_INTEGER){
    return db.prepare(`SELECT r.* FROM script_object_revisions r WHERE r.project_id=? AND r.snapshot_ordinal<=? AND r.revision=(
        SELECT max(x.revision) FROM script_object_revisions x WHERE x.project_id=r.project_id AND x.object_ref=r.object_ref AND x.snapshot_ordinal<=?
    ) ORDER BY r.object_ref`).all(projectId,snapshotOrdinal,snapshotOrdinal).map(rowRevision);
}
export function scriptObjectHistory(db:DatabaseSync,projectId:string,objectRef:string){
    scriptObjectId.parse(objectRef);
    return db.prepare("SELECT * FROM script_object_revisions WHERE project_id=? AND object_ref=? ORDER BY revision DESC").all(projectId,objectRef).map(rowRevision);
}
export function readScriptObjectRevision(db:DatabaseSync,projectId:string,ref:string){
    scriptObjectVersionRef.parse(ref);
    const [object,version]=ref.split(".v");
    const row=db.prepare("SELECT * FROM script_object_revisions WHERE project_id=? AND object_ref=? AND revision=?").get(projectId,object,Number(version));
    return row?rowRevision(row):null;
}
// Called inside the existing Coordinator commit transaction, after inserting the N snapshot.
// Unchanged objects keep the exact same revision, even when another object is modified.
export function recordScriptObjectRevisions(db:DatabaseSync,projectId:string,ordinal:number,candidate:ScriptCandidate){
    const previous=new Map(listScriptObjectRevisions(db,projectId).map(r=>[r.objectRef,r]));
    const refs=["N",...candidate.chapters.map(x=>x.ref),...candidate.scenes.map(x=>x.ref),...candidate.events.map(x=>x.ref),...candidate.reveal.map(x=>x.ref),...candidate.gaps.map(x=>x.ref),...candidate.analysis.map(x=>x.ref)];
    const seen=new Set(refs);
    const insert=db.prepare("INSERT INTO script_object_revisions(project_id,object_ref,revision,snapshot_ordinal,content_sha) VALUES (?,?,?,?,?)");
    for(const ref of refs){
        scriptObjectId.parse(ref);
        const body=scriptObjectBody(candidate,ref);
        if(body===null)throw Error("script object body missing");
        const digest=sha(body),prior=previous.get(ref);
        if(prior?.status==="removed")throw Error("removed script identity cannot be reused");
        if(prior?.sha256!==digest)insert.run(projectId,ref,(prior?.version??0)+1,ordinal,digest);
    }
    for(const prior of previous.values()){
        if(!seen.has(prior.objectRef)&&prior.status!=="removed")insert.run(projectId,prior.objectRef,prior.version+1,ordinal,null);
    }
    return listScriptObjectRevisions(db,projectId);
}
export function verifyScriptObjectRevision(revision:ScriptObjectRevision,candidate:ScriptCandidate){
    const body=scriptObjectBody(candidate,revision.objectRef);
    if(revision.sha256===null){if(body!==null)throw Error("removed script object exists");return null;}
    if(body===null||sha(body)!==revision.sha256)throw Error("script object revision integrity mismatch");
    return body;
}
