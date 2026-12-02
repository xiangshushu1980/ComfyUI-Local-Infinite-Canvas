import { randomUUID } from "node:crypto";
import { TextDecoder } from "node:util";
import { AuthorizedStore } from "./authorized-store.js";
import { hash,id } from "./store.js";
import { allocateShort,preferredNumber } from "./business-schema.js";
import type { EntityCommit,VersionRef } from "./store.js";
import type { TaskRow,ProcessCommand,AttemptRow,AttemptIdentity } from "./task-store.js";

type Choice="pending"|"cancel"|"queue"|"hold";
type Change={objectId:string;versionId:string|null;previous:string|null};
type Projections={semanticSha:string;coverageSha:string;shots:{id:string;canonical:string|null}[]};
const utf8=new TextDecoder("utf-8",{fatal:true});
const choices=["pending","cancel","queue","hold"];
export function shotObjectId(sceneId:string,localId:string){
    return "shot-"+hash(JSON.stringify([sceneId,localId])).slice(0,40);
}

/** Fixed known dependencies only; unknown scope is never inferred safe.
 * Shot objects are derived views of the canonical Plan, not editable copies.
 */
export class RevisionStore extends AuthorizedStore {
    protected revisionAware(){return true;}
    createProject(projectId:string,canvasId:string){
        this.transaction(()=>{
            super.createProject(projectId,canvasId);
            this.db.prepare("INSERT INTO revision_projects VALUES (?)").run(projectId);
        });
    }
    private enabled(p:string){
        if(!this.db.prepare("SELECT 1 FROM revision_projects WHERE project_id=?").get(p))
            throw new Error("revision project requires explicit migration");
    }
    startProcess(command:ProcessCommand){this.enabled(command.projectId);return super.startProcess(command);}
    saveEntity(_command:EntityCommit):ReturnType<AuthorizedStore["saveEntity"]>{throw new Error("explicit revision command required");}
    savePlan(user:object,command:EntityCommit){return this.revisePlan(user,command,"pending");}
    reviseEntity(user:object,command:EntityCommit,choice:Choice="pending"){
        this.requireAuthority("user",user);this.enabled(command.projectId);this.checkChoice(choice);
        return this.saveVersion(command,"entity",undefined,{discriminator:"revision:"+choice,after:versionId=>{
            this.invalidate(command,versionId,[{objectId:command.objectId,previous:command.expectedParent,versionId}],choice);
        }});
    }
    private checkChoice(choice:string){if(!choices.includes(choice)) throw new Error("invalid conflict choice");}
    shotRef(p:string,sceneId:string,localId:string):VersionRef|null{
        return this.current(p,shotObjectId(sceneId,localId));
    }
    revisePlan(user:object,command:EntityCommit,choice:Choice="pending"){return this.revisePlanInternal(user,command,choice);}
    private revisePlanInternal(user:object,command:EntityCommit,choice:Choice,candidate?:AttemptIdentity){
        this.requireAuthority("user",user);this.enabled(command.projectId);this.checkChoice(choice);
        const content=Buffer.from(command.content);
        const next=this.call<Projections>(utf8.decode(content),"projections");
        if(new Set(next.shots.map(x=>x.id)).size!==next.shots.length) throw new Error("duplicate shot identity");
        const staged=new Map<string,string|null>();
        for(const shot of next.shots) staged.set(shotObjectId(command.objectId,shot.id),shot.canonical);
        return this.savePlanWithOptions(user,{...command,content},{
            discriminator:"revision:"+choice+(candidate?":"+candidate.attemptId:""),
            before:candidate?()=>{
                const a=this.checked(candidate),t=this.task(command.projectId,a.task_id);
                if(!this.artifactIsCurrent(command.projectId,a)||!this.receiptApplicable(command.projectId,t,a)||t.result_kind!=="plan-candidate"||t.target_id!==command.objectId||a.result_sha!==hash(content))
                    throw new Error("candidate not applicable");
                if(command.expectedParent!==null&&this.call<Projections>(utf8.decode(this.readVersion({projectId:command.projectId,objectId:command.objectId,versionId:command.expectedParent})),"projections").semanticSha===next.semanticSha)
                    throw new Error("candidate has no semantic change");
            }:undefined,
            equivalent:old=>this.call<Projections>(utf8.decode(old),"projections").semanticSha===next.semanticSha,
            after:versionId=>{
                const changes:Change[]=[{objectId:command.objectId,previous:command.expectedParent,versionId}];
                const p=command.projectId,scene=command.objectId;
                const prior=this.db.prepare("SELECT id,current_version FROM objects WHERE project_id=? AND kind='shot' AND parent_id=?").all(p,scene);
                for(const row of prior) if(!staged.has(String(row.id))) staged.set(String(row.id),null);
                for(const [shotId,canonical] of staged){
                    const content=canonical===null?null:Buffer.from(canonical);
                    const digest=content===null?null:hash(content);
                    const existing=this.db.prepare("SELECT * FROM objects WHERE project_id=? AND id=?").get(p,shotId);
                    if(existing&&(existing.kind!=="shot"||existing.parent_id!==scene)) throw new Error("shot projection identity conflict");
                    if(!existing) this.db.prepare("INSERT INTO objects(project_id,id,kind,parent_id) VALUES (?,?,'shot',?)").run(p,shotId,scene);
                    const local=next.shots.find(x=>shotObjectId(scene,x.id)===shotId)?.id;
                    allocateShort(this.db,p,"shot",scene,shotId,local?preferredNumber(local,"S"):null);
                    const previous=typeof existing?.current_version==="string"?existing.current_version:null;
                    let v=previous;
                    if(content===null){
                        v=null;
                        // A missing/removed projection is not a usable current version.
                        this.db.prepare("UPDATE objects SET current_version=NULL WHERE project_id=? AND id=?").run(p,shotId);
                    }else{
                        const priorSha=previous===null?null:this.db.prepare("SELECT sha256 FROM versions WHERE project_id=? AND object_id=? AND id=?").get(p,shotId,previous)?.sha256;
                        if(priorSha!==digest){
                            const blob=this.blobs.put(content);
                            v=randomUUID();
                            this.db.prepare("INSERT INTO blobs VALUES (?,?) ON CONFLICT(sha256) DO NOTHING").run(blob.sha256,blob.bytes);
                            this.db.prepare("INSERT INTO versions(project_id,object_id,id,parent_id,sha256) VALUES (?,?,?,?,?)").run(p,shotId,v,previous,blob.sha256);
                            this.db.prepare("UPDATE objects SET current_version=? WHERE project_id=? AND id=? AND current_version IS ?").run(v,p,shotId,previous);
                            this.db.prepare("INSERT INTO publications(project_id,object_id,version_id) VALUES (?,?,?)").run(p,shotId,v);
                        }else if(previous!==null){
                            try{this.readVersion({projectId:p,objectId:shotId,versionId:previous});}catch{v=null;this.db.prepare("UPDATE objects SET current_version=NULL WHERE project_id=? AND id=?").run(p,shotId);}
                        }
                    }
                    this.db.prepare("INSERT INTO shot_projections VALUES (?,?,?,?,?)").run(p,scene,versionId,shotId,v);
                    if(v!==previous||content===null) changes.push({objectId:shotId,previous,versionId:v});
                }
                const old=command.expectedParent===null?null:this.call<Projections>(utf8.decode(this.readVersion({
                    projectId:p,objectId:scene,versionId:command.expectedParent})),"projections");
                const uncertain=old!==null&&old.coverageSha!==next.coverageSha;
                if(candidate) this.db.prepare("INSERT INTO plan_candidate_acceptances VALUES (?,?,?,?)").run(p,candidate.attemptId,versionId,command.commandId);
                this.invalidate(command,versionId,changes,choice,uncertain);
            }
        });
    }
    private sceneOf(p:string,objectId:string):string|null{
        const o=this.object(p,objectId);
        if(o.kind==="scene") return objectId;
        if(o.kind==="entity") return null;
        return typeof o.parent_id==="string"?this.sceneOf(p,o.parent_id):null;
    }
    private invalidate(command:EntityCommit,versionId:string,changes:Change[],choice:Choice,uncertainPlan=false){
        const p=command.projectId,editId=command.commandId;
        const map=new Map(changes.map(c=>[c.objectId,c]));
        const scene=this.sceneOf(p,command.objectId);
        const tasks=this.db.prepare(`SELECT t.* FROM tasks t JOIN processes pr ON pr.project_id=t.project_id AND pr.id=t.process_id
            WHERE t.project_id=? AND pr.managed=1 AND t.status<>'cancelled'
            AND NOT EXISTS(SELECT 1 FROM task_revisions r WHERE r.project_id=t.project_id AND r.old_task_id=t.id)
            AND NOT EXISTS(SELECT 1 FROM output_invalidations r WHERE r.project_id=t.project_id AND r.task_id=t.id)`).all(p) as TaskRow[];
        const impacted=new Map<string,boolean>();
        for(const t of tasks){
            const refs=this.inputs(p,t);
            const direct=map.has(t.target_id)||refs.some(r=>{
                const change=map.get(r.objectId);
                return !!change&&!(change.versionId!==null&&this.retainedInput(p,t,r,{...r,versionId:change.versionId}));
            });
            const inScope=scene===null||this.sceneOf(p,t.target_id)===scene||direct;
            const uncertain=(t.dependency_mode!=="exact"||uncertainPlan)&&inScope;
            if(direct||uncertain){
                const missing=map.get(t.target_id)?.versionId===null||refs.some(r=>map.get(r.objectId)?.versionId===null);
                impacted.set(t.id,uncertain||missing);
            }
        }
        let changed=true;
        while(changed){
            changed=false;
            for(const t of tasks){
                const deps=this.dependencies(p,t).filter(d=>impacted.has(d));
                const fixedAffected=this.inputs(p,t).some(r=>{
                    const producer=this.db.prepare(`SELECT a.task_id FROM task_artifacts ar JOIN attempts a ON a.project_id=ar.project_id AND a.id=ar.attempt_id
                        WHERE ar.project_id=? AND ar.object_id=? AND ar.version_id=?`).get(p,r.objectId,r.versionId);
                    return !!producer&&impacted.has(String(producer.task_id));
                });
                if(!deps.length&&!fixedAffected) continue;
                const unknown=fixedAffected||t.dependency_mode!=="exact"||deps.some(d=>impacted.get(d)===true)||impacted.get(t.id)===true;
                if(!impacted.has(t.id)||impacted.get(t.id)!==unknown){impacted.set(t.id,unknown);changed=true;}
            }
        }
        const selected=tasks.filter(t=>impacted.has(t.id));
        // Persist stable predecessor/competitor relations, including proved terminal
        // sends. A later contradictory receipt can reopen uncertainty after this edit.
        const unsettled=(tid:string)=>!!this.db.prepare(`SELECT 1 FROM attempts
            WHERE project_id=? AND task_id=? AND (state IN ('intent','running','unknown') OR disputed=1)`).get(p,tid);
        const scopes=new Map<string,{tracked:Set<string>;hold:boolean;pending:boolean}>();
        for(const t of selected){
            const tracked=new Set<string>();
            if(unsettled(t.id)||this.db.prepare(`SELECT 1 FROM attempts WHERE project_id=? AND task_id=?
                AND state<>'claimed' AND NOT(state='cancelled' AND receipt_json IS NULL)`).get(p,t.id)) tracked.add(t.id);
            // Same output and same CAS predecessor are competing writes; keep the
            // existing conservative check for any still-live writer to this output.
            for(const row of this.db.prepare(`SELECT DISTINCT old.id FROM tasks old JOIN attempts a
                ON a.project_id=old.project_id AND a.task_id=old.id
                WHERE old.project_id=? AND old.target_id=? AND old.id<>?
                AND ((old.expected_parent IS ? AND a.state<>'claimed'
                    AND NOT(a.state='cancelled' AND a.receipt_json IS NULL))
                    OR a.state IN ('intent','running','unknown') OR a.disputed=1)`).all(p,t.target_id,t.id,t.expected_parent)){
                tracked.add(String(row.id));
            }
            const prior=this.db.prepare("SELECT choice FROM revision_task_scope WHERE project_id=? AND task_id=?").get(p,t.id);
            for(const b of this.db.prepare("SELECT blocker_id FROM revision_task_blockers WHERE project_id=? AND task_id=?").all(p,t.id)){
                tracked.add(String(b.blocker_id));
            }
            scopes.set(t.id,{tracked,hold:prior?.choice==="hold",pending:prior?.choice==="pending"});
        }
        // Propagate stable relations along actual predecessor dependencies.
        let propagated=true;
        while(propagated){
            propagated=false;
            for(const t of selected){
                const scope=scopes.get(t.id)!;
                for(const dep of this.dependencies(p,t)){
                    const other=scopes.get(dep);
                    if(!other) continue;
                    for(const b of other.tracked) if(!scope.tracked.has(b)){scope.tracked.add(b);propagated=true;}
                    if(other.hold&&!scope.hold){scope.hold=true;propagated=true;}
                    if(other.pending&&!scope.pending){scope.pending=true;propagated=true;}
                }
            }
        }
        const isBlocked=(scope:{tracked:Set<string>})=>[...scope.tracked].some(unsettled);
        const scopeChoice=(scope:{tracked:Set<string>;hold:boolean;pending:boolean})=>
            choice==="hold"||(choice==="pending"&&scope.hold)?"hold":
            isBlocked(scope)?choice:choice==="pending"&&scope.pending?"pending":"auto";
        const blockers=new Set([...scopes.values()].flatMap(scope=>[...scope.tracked].filter(unsettled)));
        const scopedChoices=[...scopes.values()].map(scopeChoice);
        const actual=choice==="hold"||scopedChoices.includes("hold")?"hold":
            scopedChoices.includes("pending")?"pending":blockers.size?choice:"auto";
        this.db.prepare("INSERT INTO revision_edits VALUES (?,?,?,?,?,?)").run(p,editId,command.objectId,versionId,actual,JSON.stringify(changes));
        for(const b of blockers) this.db.prepare("INSERT INTO revision_blockers VALUES (?,?,?)").run(p,editId,b);
        const newIds=new Map<string,string|null>(),pending=new Map(selected.map(t=>[t.id,t]));
        while(pending.size){
            const ready=[...pending.values()].filter(t=>this.dependencies(p,t).every(d=>!pending.has(d)));
            if(!ready.length) throw new Error("cyclic revision dependency");
            for(const t of ready){
                pending.delete(t.id);
                const deps=this.dependencies(p,t);
                const refs=this.inputs(p,t);
                let unknown=t.executor==="blender-camera-cpu"||(t.executor==="h3-compiler-offline"&&deps.some(d=>this.task(p,d).executor==="blender-camera-cpu"))||t.result_kind==="plan-candidate"||impacted.get(t.id)===true||deps.some(d=>newIds.has(d)&&newIds.get(d)===null);
                const currentParent=this.object(p,t.target_id).current_version as string|null;
                const own=this.db.prepare(`SELECT ar.version_id FROM task_artifacts ar JOIN attempts a ON a.project_id=ar.project_id AND a.id=ar.attempt_id
                    WHERE ar.project_id=? AND a.task_id=? AND ar.version_id=? AND a.disputed=0`).get(p,t.id,currentParent);
                if(!map.has(t.target_id)&&currentParent!==t.expected_parent&&!own) unknown=true;
                const inputs:VersionRef[]=[];
                for(const r of refs){
                    const next=map.get(r.objectId);
                    const v=next?next.versionId:r.versionId;
                    if(v===null||this.current(p,r.objectId)?.versionId!==v){unknown=true;continue;}
                    try{this.readVersion({...r,versionId:v});}catch{unknown=true;}
                    inputs.push({...r,versionId:v});
                }
                // A formal Plan as a content dependency is valid but coarse; it is not silently dropped.
                const nextId=unknown?null:randomUUID();
                if(nextId){
                    const scope=scopes.get(t.id)!, taskChoice=scopeChoice(scope);
                    let nextTarget=t.target_id,nextParent=currentParent;
                    if(t.result_kind==="take"){
                        nextTarget="take-"+nextId;
                        this.db.prepare("INSERT INTO objects(project_id,id,kind,parent_id) VALUES (?,?,'take',?)").run(p,nextTarget,String(this.object(p,t.target_id).parent_id));
                        nextParent=null;
                    }
                    this.db.prepare(`INSERT INTO tasks(project_id,id,process_id,task_key,role,executor,target_id,expected_parent,policy,parameters,status,reason,dependency_mode,gate_scene_id,result_kind)
                        VALUES (?,?,?,?,?,?,?,?,?,?,'waiting',?,'exact',?,?)`).run(p,nextId,t.process_id,"rev-"+nextId,t.role,t.executor,nextTarget,nextParent,t.policy,t.parameters,
                            taskChoice==="hold"?"held":taskChoice==="pending"?"conflict_choice":isBlocked(scope)?"conflict_wait":"revision_ready",t.gate_scene_id as string|null,String(t.result_kind));
                    this.db.prepare("INSERT INTO revision_task_scope VALUES (?,?,?)").run(p,nextId,taskChoice);
                    for(const b of scope.tracked) this.db.prepare("INSERT INTO revision_task_blockers VALUES (?,?,?)").run(p,nextId,b);
                    for(const r of inputs) this.db.prepare("INSERT INTO task_inputs VALUES (?,?,?,?)").run(p,nextId,r.objectId,r.versionId);
                    for(const d of deps) this.db.prepare("INSERT INTO task_deps VALUES (?,?,?)").run(p,nextId,newIds.get(d)??d);
                    // Inherit only the existing explicit workflow scope; never a generation batch or lease.
                    this.db.prepare(`INSERT INTO workflow_grants(project_id,process_id,task_id,actor,process_digest)
                        SELECT project_id,process_id,?,actor,process_digest FROM workflow_grants WHERE project_id=? AND task_id=?`).run(nextId,p,t.id);
                }
                newIds.set(t.id,nextId);
                this.db.prepare("INSERT INTO task_revisions VALUES (?,?,?,?,?)").run(p,editId,t.id,nextId,unknown?"dependency_unknown":"input_changed");
                this.db.prepare("UPDATE attempts SET applicable=0 WHERE project_id=? AND task_id=?").run(p,t.id);
                const a=this.latest(p,t.id);
                if(a?.state==="claimed"&&!a.disputed){
                    this.db.prepare("UPDATE attempts SET state='cancelled',cancel_requested=1 WHERE project_id=? AND id=?").run(p,a.id);
                    this.settleAttempt(p,a,"cancelled");
                }
                this.taskState(p,t.id,"superseded",unknown?"dependency_unknown":"revision_superseded");
            }
        }
        if(actual==="cancel") this.requestCancellation(p,editId);
    }
    private artifactScope(p:string,t:TaskRow){
        if(this.object(p,t.target_id).kind==="shot"&&t.expected_parent===null) return false;
        if(t.result_kind==="shot-evidence"){
            return t.expected_parent!==null&&this.current(p,t.target_id)?.versionId===t.expected_parent;
        }
        if(t.result_kind==="segment"){
            const scene=this.sceneOf(p,t.target_id);
            const shots=this.inputs(p,t).filter(r=>this.object(p,r.objectId).kind==="shot");
            return shots.length>0&&shots.every(r=>this.sceneOf(p,r.objectId)===scene);
        }
        if(t.result_kind==="take"){
            const target=this.object(p,t.target_id);
            if(t.expected_parent!==null) return false; // one immutable Take per generation
            const parent=String(target.parent_id);
            const refs=this.inputs(p,t).filter(r=>r.objectId===parent&&this.object(p,r.objectId).kind==="segment");
            for(const dep of this.dependencies(p,t)){
                const a=this.latest(p,dep);
                if(!a||a.state!=="success"||!a.applicable||a.disputed) continue;
                const ar=this.db.prepare("SELECT object_id,version_id FROM task_artifacts WHERE project_id=? AND attempt_id=? AND kind='segment' AND version_id IS NOT NULL").get(p,a.id);
                if(ar?.object_id===parent) refs.push({projectId:p,objectId:parent,versionId:String(ar.version_id)});
            }
            const versions=new Set(refs.map(r=>r.versionId));
            return versions.size===1&&versions.has(this.current(p,parent)?.versionId??"");
        }
        return true;
    }
    protected authorizationReason(p:string,t:TaskRow,attemptId:string|null):string|null{
        if(!this.artifactScope(p,t)) return "artifact_scope";
        return super.authorizationReason(p,t,attemptId);
    }
    protected receiptApplicable(p:string,t:TaskRow,a:AttemptRow){
        return this.artifactScope(p,t)&&super.receiptApplicable(p,t,a);
    }
    protected acceptArtifact(p:string,t:TaskRow,a:AttemptRow,sha:string,applicable:boolean){
        if(t.result_kind==="receipt") return;
        const data=this.blobs.read(this.blob(sha));
        if(!data.length) throw new Error("empty professional artifact");
        const simulated=t.policy==="gpu"&&!this.realPermit(p,a);
        if(t.result_kind==="segment"){
            const json=JSON.parse(utf8.decode(data));
            if(!json||json.kind!=="segment-manifest/1"||typeof json.prompt!=="string"||!json.prompt.trim()) throw new Error("invalid segment manifest");
        }
        if(t.result_kind==="plan-candidate"){
            const result=this.call<{sceneId:string}>(utf8.decode(data),"plan");
            if(result.sceneId!==t.target_id) throw new Error("candidate scene mismatch");
        }
        let versionId:string|null=null;
        if(applicable&&(t.result_kind==="segment"||t.result_kind==="take")){
            versionId=randomUUID();
            this.db.prepare("INSERT INTO versions(project_id,object_id,id,parent_id,sha256) VALUES (?,?,?,?,?)")
                .run(p,t.target_id,versionId,t.expected_parent,sha);
            if(this.db.prepare("UPDATE objects SET current_version=? WHERE project_id=? AND id=? AND current_version IS ?")
                .run(versionId,p,t.target_id,t.expected_parent).changes!==1) throw new Error("stale artifact parent");
            this.db.prepare("INSERT INTO publications(project_id,object_id,version_id) VALUES (?,?,?)").run(p,t.target_id,versionId);
        }
        this.db.prepare("INSERT INTO task_artifacts VALUES (?,?,?,?,?,?,?,?)").run(p,a.id,t.target_id,String(t.result_kind),sha,versionId,Number(applicable),Number(simulated));
        if(versionId!==null) this.invalidateOutputConsumers(p,t,a);
    }
    /** A professional output cannot silently rebind consumers of its old version.
     * Other producers/consumers are held for a new explicit workflow, not auto-rerun.
     */
    private invalidateOutputConsumers(p:string,winner:TaskRow,a:AttemptRow){
        const tasks=this.db.prepare(`SELECT t.* FROM tasks t JOIN processes pr ON pr.project_id=t.project_id AND pr.id=t.process_id
            WHERE t.project_id=? AND pr.managed=1 AND t.id<>? AND t.status NOT IN ('superseded','cancelled')
            AND NOT EXISTS(SELECT 1 FROM task_revisions r WHERE r.project_id=t.project_id AND r.old_task_id=t.id)`).all(p,winner.id) as TaskRow[];
        const impacted=new Set(tasks.filter(t=>t.target_id===winner.target_id||this.inputs(p,t).some(r=>r.objectId===winner.target_id)).map(t=>t.id));
        let changed=true;
        while(changed){changed=false;for(const t of tasks) if(!impacted.has(t.id)&&this.dependencies(p,t).some(d=>impacted.has(d))){impacted.add(t.id);changed=true;}}
        for(const t of tasks.filter(t=>impacted.has(t.id))){
            this.db.prepare("INSERT OR IGNORE INTO output_invalidations VALUES (?,?,?)").run(p,t.id,a.id);
            this.db.prepare("UPDATE attempts SET applicable=0 WHERE project_id=? AND task_id=?").run(p,t.id);
            const old=this.latest(p,t.id);
            if(old?.state==="claimed"&&!old.disputed){
                this.db.prepare("UPDATE attempts SET state='cancelled',cancel_requested=1 WHERE project_id=? AND id=?").run(p,old.id);
                this.settleAttempt(p,old,"cancelled");
            }
            this.taskState(p,t.id,"superseded","output_replaced");
        }
    }
    private artifactIsCurrent(p:string,a:AttemptRow){
        return a.state==="success"&&a.applicable===1&&!a.disputed&&this.attemptProvenanceReason(p,a)===null&&this.inputReason(p,this.task(p,a.task_id))===null;
    }
    protected readArtifactObservation(p:string,a:AttemptRow):Buffer{return this.readAttemptResult(p,a.id);}
    private observeArtifact(p:string,row:Record<string,unknown>){
        const a=this.attempt(p,String(row.attempt_id));
        let available=false,applicable=false;
        try{this.readArtifactObservation(p,a);this.blobs.read(this.blob(String(row.sha256)));available=a.result_sha===row.sha256;}catch{}
        try{applicable=available&&this.artifactIsCurrent(p,a);}catch{}
        const t=this.task(p,a.task_id);
        const selectable=row.kind==="take"&&applicable&&this.planGate(p,t);
        return {...row,attempt_id:String(row.attempt_id),version_id:row.version_id===null?null:String(row.version_id),kind:String(row.kind),simulated:Number(row.simulated),storedApplicable:a.applicable===1,available,applicable,selectable};
    }
    artifactObservation(p:string,attemptId:string){
        const row=this.db.prepare("SELECT * FROM task_artifacts WHERE project_id=? AND attempt_id=?").get(id(p),id(attemptId));
        return row?this.observeArtifact(p,row):null;
    }
    artifacts(p:string){
        return this.db.prepare("SELECT * FROM task_artifacts WHERE project_id=? ORDER BY rowid").all(id(p)).map(row=>this.observeArtifact(p,row));
    }
    acceptPlanCandidate(user:object,ref:AttemptIdentity,canvasId:string,commandId:string,choice:Choice="pending"){
        this.requireAuthority("user",user);this.binding(ref.projectId,canvasId);
        const a=this.checked(ref),t=this.task(ref.projectId,a.task_id);
        if(t.result_kind!=="plan-candidate"||a.state!=="success"||!a.result_sha) throw new Error("not a plan candidate");
        return this.revisePlanInternal(user,{projectId:ref.projectId,canvasId,commandId,objectId:t.target_id,expectedParent:t.expected_parent,content:this.readAttemptResult(ref.projectId,a.id)},choice,ref);
    }
    private frozenSegment(a:AttemptRow,segment:VersionRef){
        if(hash(a.request_json)!==a.request_sha) return false;
        const m=JSON.parse(a.request_json);
        const refs=[...m.inputs,...m.dependencies.flatMap((d:{version?:VersionRef})=>d.version?[d.version]:[])];
        return refs.some((r:VersionRef)=>r.projectId===segment.projectId&&r.objectId===segment.objectId&&r.versionId===segment.versionId);
    }
    // Professional service can require media/review evidence inside the same choice transaction.
    protected beforeTakeSelection(_p:string,_attemptId:string,_sha:string) {}
    /** User decision is separate from artifact receipt and uses a CAS choice history. */
    chooseTake(user:object,p:string,canvasId:string,commandId:string,segment:VersionRef,take:VersionRef,expectedChoice:string|null,verdict:"selected"|"rejected",actor:string){
        this.requireAuthority("user",user);id(commandId);id(actor);
        if(segment.projectId!==p||take.projectId!==p||!["selected","rejected"].includes(verdict)) throw new Error("invalid take choice scope");
        const digest=hash(JSON.stringify([canvasId,segment,take,expectedChoice,verdict,actor]));
        return this.transaction(()=>{
            this.binding(p,canvasId);
            const prior=this.db.prepare("SELECT * FROM take_choices WHERE project_id=? AND command_id=?").get(p,commandId);
            if(prior){if(prior.digest!==digest) throw new Error("command payload conflict");return prior;}
            if(this.db.prepare("SELECT 1 FROM submissions WHERE project_id=? AND command_id=?").get(p,commandId)||this.db.prepare("SELECT 1 FROM processes WHERE project_id=? AND command_id=?").get(p,commandId)) throw new Error("command payload conflict");
            if(this.object(p,take.objectId).parent_id!==segment.objectId||this.object(p,segment.objectId).kind!=="segment") throw new Error("take belongs to another segment");
            const previous=this.db.prepare("SELECT command_id FROM current_take_choices WHERE project_id=? AND segment_id=?").get(p,segment.objectId)?.command_id??null;
            if(previous!==expectedChoice) throw new Error("stale take choice");
            const ar=this.db.prepare("SELECT * FROM task_artifacts WHERE project_id=? AND object_id=? AND version_id=? AND kind='take'").get(p,take.objectId,take.versionId);
            if(!ar) throw new Error("take artifact missing");
            const a=this.attempt(p,String(ar.attempt_id)),t=this.task(p,a.task_id);
            if(!this.frozenSegment(a,segment)) throw new Error("take segment version mismatch");
            if(verdict==="selected"){
                if(this.current(p,segment.objectId)?.versionId!==segment.versionId||this.current(p,take.objectId)?.versionId!==take.versionId||!this.artifactIsCurrent(p,a)||!this.planGate(p,t))
                    throw new Error("take no longer applicable");
                this.readVersion(segment);this.readVersion(take);
                this.beforeTakeSelection(p,a.id,String(ar.sha256));
            }
            this.db.prepare("INSERT INTO take_choices VALUES (?,?,?,?,?,?,?,?,?,?,?)").run(p,commandId,digest,segment.objectId,segment.versionId,take.objectId,take.versionId,a.id,verdict,expectedChoice,actor);
            const previousTake=previous===null?null:this.db.prepare("SELECT take_id FROM take_choices WHERE project_id=? AND command_id=?").get(p,String(previous))?.take_id;
            if(verdict==="selected"||previous===null||previousTake===take.objectId)
                this.db.prepare(`INSERT INTO current_take_choices VALUES (?,?,?) ON CONFLICT(project_id,segment_id) DO UPDATE SET command_id=excluded.command_id`).run(p,segment.objectId,commandId);
            return this.db.prepare("SELECT * FROM take_choices WHERE project_id=? AND command_id=?").get(p,commandId);
        });
    }
    takeChoiceHistory(p:string,segmentId:string){
        if(this.object(p,segmentId).kind!=="segment") throw new Error("not a segment");
        return this.db.prepare("SELECT * FROM take_choices WHERE project_id=? AND segment_id=? ORDER BY rowid").all(id(p),id(segmentId));
    }
    takeChoice(p:string,segmentId:string){
        const row=this.db.prepare(`SELECT c.* FROM current_take_choices ptr JOIN take_choices c ON c.project_id=ptr.project_id AND c.command_id=ptr.command_id
            WHERE ptr.project_id=? AND ptr.segment_id=?`).get(id(p),id(segmentId));
        if(!row) return null;
        let applicable=false;
        try{
            const a=this.attempt(p,String(row.attempt_id)),t=this.task(p,a.task_id);
            if(row.verdict==="selected"&&this.current(p,segmentId)?.versionId===row.segment_version_id&&this.current(p,String(row.take_id))?.versionId===row.take_version_id&&this.artifactIsCurrent(p,a)&&this.planGate(p,t)){
                this.readVersion({projectId:p,objectId:segmentId,versionId:String(row.segment_version_id)});
                this.readVersion({projectId:p,objectId:String(row.take_id),versionId:String(row.take_version_id)});
                applicable=true;
            }
        }catch{/* historical selection remains readable */}
        return {...row,command_id:String(row.command_id),applicable};
    }
    private requestCancellation(p:string,editId:string){
        this.db.prepare(`UPDATE attempts SET cancel_requested=1 WHERE project_id=? AND state IN ('intent','running','unknown')
            AND task_id IN (SELECT task_id FROM revision_blockers WHERE project_id=? AND edit_id=?)`).run(p,p,editId);
    }
    chooseRevision(user:object,p:string,canvasId:string,editId:string,choice:Exclude<Choice,"pending">){
        this.requireAuthority("user",user);this.checkChoice(choice);
        if(String(choice)==="pending") throw new Error("explicit conflict choice required");
        this.transaction(()=>{
            this.binding(p,canvasId);
            const row=this.db.prepare("SELECT choice FROM revision_edits WHERE project_id=? AND id=?").get(p,id(editId));
            if(!row) throw new Error("revision not found");
            if(row.choice===choice) return;
            if(row.choice!=="pending"&&row.choice!=="hold") throw new Error("revision choice already committed");
            this.db.prepare("UPDATE revision_edits SET choice=? WHERE project_id=? AND id=?").run(choice,p,editId);
            if(choice==="cancel") this.requestCancellation(p,editId);
            this.db.prepare(`UPDATE revision_task_scope SET choice=? WHERE project_id=? AND choice IN ('pending','hold')
                AND task_id IN (SELECT new_task_id FROM task_revisions WHERE project_id=? AND edit_id=?)`).run(choice,p,p,editId);
            this.db.prepare(`UPDATE tasks SET reason=? WHERE project_id=? AND status='waiting' AND id IN
                (SELECT r.new_task_id FROM task_revisions r JOIN revision_task_scope sc ON sc.project_id=r.project_id AND sc.task_id=r.new_task_id
                 WHERE r.project_id=? AND r.edit_id=? AND sc.choice<>'auto')`).run(choice==="hold"?"held":"revision_ready",p,p,editId);
        });
    }
    revisionState(p:string,editId:string){
        const edit=this.db.prepare("SELECT * FROM revision_edits WHERE project_id=? AND id=?").get(id(p),id(editId));
        if(!edit) return null;
        return {edit,revisions:this.db.prepare("SELECT * FROM task_revisions WHERE project_id=? AND edit_id=? ORDER BY old_task_id").all(p,editId),
            blockers:this.db.prepare("SELECT task_id FROM revision_blockers WHERE project_id=? AND edit_id=? ORDER BY task_id").all(p,editId),
            scopes:this.db.prepare(`SELECT s.* FROM revision_task_scope s JOIN task_revisions r ON r.project_id=s.project_id AND r.new_task_id=s.task_id
                WHERE r.project_id=? AND r.edit_id=? ORDER BY s.task_id`).all(p,editId).map(s=>({...s,task_id:String(s.task_id),blockers:this.db.prepare(`SELECT DISTINCT b.blocker_id FROM revision_task_blockers b JOIN attempts a
                    ON a.project_id=b.project_id AND a.task_id=b.blocker_id
                    WHERE b.project_id=? AND b.task_id=? AND (a.state IN ('claimed','intent','running','unknown') OR a.disputed=1)
                    ORDER BY b.blocker_id`).all(p,String(s.task_id)),
                tracked:this.db.prepare("SELECT blocker_id FROM revision_task_blockers WHERE project_id=? AND task_id=? ORDER BY blocker_id").all(p,String(s.task_id))}))};
    }
}
