import { randomUUID } from "node:crypto";
import { DomainStore, hash, id } from "./store.js";
import type { SqlRow, VersionRef, BlobRef } from "./store.js";
import { decideClaim, decideSend, decideRetry, terminal } from "./task-decisions.js";

export type ResultKind = "receipt"|"segment"|"take"|"plan-candidate"|"shot-evidence";
export type TaskSpec = {
    key: string; role: string; executor: string; targetId: string; expectedParent: string | null;
    policy: "local" | "gate" | "gpu"; parameters: string; inputs: VersionRef[]; dependencies: string[];
    dependencyMode?: "exact"|"unknown"; gateSceneId?:string; resultKind?:ResultKind;
    completedFrameDependencies?:{taskId:string;attemptId:string;sha256:string}[];
};
export type ProcessCommand = { projectId: string; canvasId: string; commandId: string; tasks: TaskSpec[] };
export type AttemptIdentity = { projectId: string; attemptId: string; executor: string; requestId: string; requestSha: string };
export type ExternalIds={gatewayTaskId?:string;comfyPromptId?:string};
export type Receipt = AttemptIdentity & { outcome: "success" | "failed" | "cancelled" | "notAccepted"; externalId: string | null; evidence: string; content?: Uint8Array; externalIds?:ExternalIds };
export type TaskRow = SqlRow & { id:string; process_id:string; role:string; executor:string; target_id:string; expected_parent:string|null; status:string; policy:string; parameters:string };
export type AttemptRow = SqlRow & { id:string; task_id:string; executor:string; request_id:string; request_sha:string; request_json:string; state:string; external_id:string|null; result_sha:string|null; receipt_json:string|null; disputed:number; cancel_requested:number; applicable:number };
const active = "('claimed','intent','running','unknown')";

/** Internal coordinator, trusted service entry only. No real executor invocation or approval authority in I1b. */
export class TaskStore extends DomainStore {
    hasProcessCommand(projectId:string,commandId:string){return !!this.db.prepare("SELECT 1 FROM processes WHERE project_id=? AND command_id=?").get(id(projectId),id(commandId));}
    protected managedMode():number { return 0; }
    protected processAccess(projectId:string,processId:string) {
        if(!this.revisionAware()&&this.db.prepare("SELECT 1 FROM revision_projects WHERE project_id=?").get(projectId)) throw new Error("revision-aware process required");
        const row=this.db.prepare("SELECT managed FROM processes WHERE project_id=? AND id=?").get(projectId,processId);
        if(!row||Number(row.managed)!==this.managedMode()) throw new Error("wrong process authority");
    }
    protected task(projectId:string, taskId:string): TaskRow {
        const row=this.db.prepare("SELECT * FROM tasks WHERE project_id=? AND id=?").get(id(projectId),id(taskId));
        if(!row) throw new Error("task not found in project");
        this.processAccess(projectId,String(row.process_id));
        return row as TaskRow;
    }
    protected attempt(projectId:string, attemptId:string): AttemptRow {
        const row=this.db.prepare("SELECT * FROM attempts WHERE project_id=? AND id=?").get(id(projectId),id(attemptId));
        if(!row) throw new Error("attempt not found in project");
        this.task(projectId,String(row.task_id));
        return row as AttemptRow;
    }
    protected checked(ref:AttemptIdentity) {
        const a=this.attempt(ref.projectId,ref.attemptId);
        if(a.executor!==ref.executor || a.request_id!==ref.requestId || a.request_sha!==ref.requestSha) throw new Error("attempt identity mismatch");
        return a;
    }
    snapshot(projectId:string) {
        return {
            processes:this.db.prepare("SELECT * FROM processes WHERE project_id=? ORDER BY id").all(id(projectId)),
            tasks:this.db.prepare("SELECT * FROM tasks WHERE project_id=? ORDER BY task_key").all(projectId),
            attempts:this.db.prepare("SELECT * FROM attempts WHERE project_id=? ORDER BY task_id,ordinal").all(projectId),
            conflicts:this.db.prepare("SELECT * FROM receipt_conflicts WHERE project_id=? ORDER BY seq").all(projectId)
        };
    }
    /** Explicit trusted user workflow command. Dependencies must refer to earlier tasks (acyclic fixed chain). */
    startProcess(c:ProcessCommand) {
        const {projectId:p,canvasId,commandId}=c;
        id(commandId);
        const specs=c.tasks.map(t=>({
            key:id(t.key),role:id(t.role),executor:id(t.executor),targetId:id(t.targetId),
            expectedParent:t.expectedParent===null?null:id(t.expectedParent), policy:t.policy,
            parameters:t.parameters, inputs:t.inputs.map(r=>({projectId:id(r.projectId),objectId:id(r.objectId),versionId:id(r.versionId)})),
            dependencies:t.dependencies.map(id),...(t.completedFrameDependencies===undefined?{}:{completedFrameDependencies:t.completedFrameDependencies.map(d=>({taskId:id(d.taskId),attemptId:id(d.attemptId),sha256:d.sha256}))}),...(t.dependencyMode===undefined?{}:{dependencyMode:t.dependencyMode}),...(t.gateSceneId===undefined?{}:{gateSceneId:id(t.gateSceneId)}),...(t.resultKind===undefined?{}:{resultKind:t.resultKind})
        }));
        const digest=hash(JSON.stringify([canvasId,specs]));
        return this.transaction(()=>{
            this.binding(p,canvasId);
            if(!this.revisionAware()&&this.db.prepare("SELECT 1 FROM revision_projects WHERE project_id=?").get(p)) throw new Error("revision-aware process required");
            if(this.db.prepare("SELECT 1 FROM take_choices WHERE project_id=? AND command_id=?").get(p,commandId)) throw new Error("command payload conflict");
            if(this.db.prepare("SELECT command_id FROM submissions WHERE project_id=? AND command_id=?").get(p,commandId)) throw new Error("command payload conflict");
            const prior=this.db.prepare("SELECT id,digest FROM processes WHERE project_id=? AND command_id=?").get(p,commandId);
            if(prior) {
                if(prior.digest!==digest) throw new Error("command payload conflict");
                this.processAccess(p,String(prior.id));
                return this.processResult(p,String(prior.id));
            }
            if(!specs.length) throw new Error("empty process");
            const processId=randomUUID(), keys=new Map<string,string>();
            this.db.prepare("INSERT INTO processes(project_id,id,command_id,digest,managed) VALUES (?,?,?,?,?)").run(p,processId,commandId,digest,this.managedMode());
            for(const t of specs){
                if(keys.has(t.key)||!["local","gate","gpu"].includes(t.policy)||typeof t.parameters!=="string") throw new Error("invalid task spec");
                if(this.object(p,t.targetId).current_version!==t.expectedParent) throw new Error("stale parent");
                if(t.dependencyMode!==undefined&&!["exact","unknown"].includes(t.dependencyMode)) throw new Error("invalid dependency mode");
                if(t.gateSceneId!==undefined&&(t.policy==="local"||this.object(p,t.gateSceneId).kind!=="scene")) throw new Error("invalid gate scene");
                if(t.resultKind!==undefined&&!["receipt","segment","take","plan-candidate","shot-evidence"].includes(t.resultKind)) throw new Error("invalid result kind");
                if(t.resultKind&&t.resultKind!=="receipt"&&!this.revisionAware()) throw new Error("revision-aware artifact required");
                const taskId=randomUUID();
                this.db.prepare(`INSERT INTO tasks(project_id,id,process_id,task_key,role,executor,target_id,expected_parent,policy,parameters,status,dependency_mode,gate_scene_id,result_kind)
                    VALUES (?,?,?,?,?,?,?,?,?,?,'waiting',?,?,?)`).run(p,taskId,processId,t.key,t.role,t.executor,t.targetId,t.expectedParent,t.policy,t.parameters,t.dependencyMode??"unknown",t.gateSceneId??null,t.resultKind??"receipt");
                for(const r of t.inputs){
                    if(r.projectId!==p) throw new Error("cross-project input");
                    this.readVersion(r);
                    if(this.current(p,r.objectId)?.versionId!==r.versionId) throw new Error("stale input");
                    this.db.prepare("INSERT INTO task_inputs VALUES (?,?,?,?)").run(p,taskId,r.objectId,r.versionId);
                }
                for(const key of t.dependencies){
                    const dep=keys.get(key);
                    if(!dep) throw new Error("unknown or forward dependency");
                    this.db.prepare("INSERT INTO task_deps VALUES (?,?,?)").run(p,taskId,dep);
                }
                // Explicit completed camera evidence from earlier workflows;
                // retain lineage in the existing dependency table.
                if(t.completedFrameDependencies!==undefined){
                    if(t.executor!=="h3-compiler-offline"||t.resultKind!=="segment"||t.policy!=="local"||t.completedFrameDependencies.length!==2||new Set(t.completedFrameDependencies.map(d=>d.taskId)).size!==2)throw Error("invalid completed frame dependencies");
                    for(const d of t.completedFrameDependencies){
                        const dep=this.task(p,d.taskId),a=this.latest(p,dep.id);
                        if(dep.process_id===processId||dep.executor!=="blender-camera-cpu"||dep.result_kind!=="shot-evidence"||dep.status!=="succeeded"||
                            !a||a.id!==d.attemptId||a.state!=="success"||a.disputed||!a.applicable||a.result_sha!==d.sha256||this.inputReason(p,dep)||this.attemptProvenanceReason(p,a))throw Error("completed frame dependency stale or invalid");
                        this.db.prepare("INSERT INTO task_deps VALUES (?,?,?)").run(p,taskId,dep.id);
                    }
                }
                keys.set(t.key,taskId);
            }
            return this.processResult(p,processId);
        });
    }
    private processResult(p:string,processId:string){
        return {processId,tasks:this.db.prepare("SELECT id,task_key FROM tasks WHERE project_id=? AND process_id=? AND id NOT IN (SELECT new_task_id FROM task_revisions WHERE project_id=tasks.project_id AND new_task_id IS NOT NULL) ORDER BY task_key").all(p,processId)};
    }
    setPaused(p:string,canvasId:string,processId:string,paused:boolean){
        this.transaction(()=>{
            this.binding(p,canvasId);
            this.processAccess(p,processId);
            if(this.db.prepare("UPDATE processes SET paused=? WHERE project_id=? AND id=?").run(Number(paused),p,id(processId)).changes!==1) throw new Error("process not found");
        });
    }
    protected inputs(p:string,t:TaskRow) {
        const rows=this.db.prepare("SELECT object_id,version_id FROM task_inputs WHERE project_id=? AND task_id=? ORDER BY object_id").all(p,t.id);
        return rows.map(r=>({projectId:p,objectId:String(r.object_id),versionId:String(r.version_id)}));
    }
    protected blob(sha:string): BlobRef {
        const r=this.db.prepare("SELECT bytes FROM blobs WHERE sha256=?").get(sha);
        if(!r) throw new Error("missing blob record");
        return {sha256:sha,bytes:Number(r.bytes)};
    }
    readAttemptResult(p:string,attemptId:string):Buffer {
        const a=this.attempt(p,attemptId);
        if(a.state!=="success"||!a.result_sha) throw new Error("no accepted result bytes");
        return this.blobs.read(this.blob(a.result_sha));
    }
    protected dependencies(p:string,t:TaskRow) {
        return this.db.prepare("SELECT dependency_id FROM task_deps WHERE project_id=? AND task_id=? ORDER BY dependency_id").all(p,t.id).map(r=>String(r.dependency_id));
    }
    protected latest(p:string,taskId:string) {
        return this.db.prepare("SELECT * FROM attempts WHERE project_id=? AND task_id=? ORDER BY ordinal DESC LIMIT 1").get(p,taskId) as AttemptRow|undefined;
    }
    protected disputed(p:string,taskId:string) {
        return !!this.db.prepare("SELECT 1 FROM attempts WHERE project_id=? AND task_id=? AND disputed=1").get(p,taskId);
    }
    /** Historical provenance is not current-pointer applicability. A superseded version
     * may be an explicit immutable input of its replacement; disputes and missing bytes
     * still propagate through that actual consumed lineage. */
    protected attemptProvenanceReason(p:string,a:AttemptRow,seen=new Set<string>()):string|null{
        const key="attempt:"+a.id;
        if(seen.has(key)) return "dependency_cycle";
        const path=new Set(seen).add(key);
        if(a.state!=="success"||a.disputed||!a.result_sha) return "dependency_receipt_conflict";
        const t=this.task(p,a.task_id);
        // A contradicted released generation reservation makes its retry chain uncertain.
        if(t.policy==="gpu"&&this.disputed(p,t.id)) return "dependency_receipt_conflict";
        try{
            try{this.readAttemptResult(p,a.id);}catch{return "missing_dependency";}
            if(hash(a.request_json)!==a.request_sha) return "request_integrity";
            const m=JSON.parse(a.request_json);
            if(["scene","shot"].includes(String(this.object(p,t.target_id).kind))&&t.expected_parent!==null){
                const reason=this.versionProvenanceReason(p,{projectId:p,objectId:t.target_id,versionId:t.expected_parent},path);
                if(reason) return reason;
            }
            for(const ref of m.inputs as VersionRef[]){
                const reason=this.versionProvenanceReason(p,ref,path);
                if(reason) return reason;
            }
            for(const d of m.dependencies as {attemptId:string}[]){
                const reason=this.attemptProvenanceReason(p,this.attempt(p,d.attemptId),path);
                if(reason) return reason;
            }
        }catch{return "missing_input";}
        return null;
    }
    protected versionProvenanceReason(p:string,ref:VersionRef,seen=new Set<string>()):string|null{
        if(ref.projectId!==p) return "cross_project_input";
        const key="version:"+ref.objectId+":"+ref.versionId;
        if(seen.has(key)) return "dependency_cycle";
        const path=new Set(seen).add(key);
        try{
            this.readVersion(ref);
            const obj=this.object(p,ref.objectId);
            if(obj.kind==="segment"||obj.kind==="take"){
                const ar=this.db.prepare("SELECT attempt_id,initial_applicable FROM task_artifacts WHERE project_id=? AND object_id=? AND version_id=?").get(p,ref.objectId,ref.versionId);
                if(!ar||ar.initial_applicable!==1) return "missing_artifact_provenance";
                return this.attemptProvenanceReason(p,this.attempt(p,String(ar.attempt_id)),path);
            }
            // A Shot inherits the actual introducing Plan's candidate acceptance,
            // not every later Plan that happens to reuse the identical Shot.
            let planVersion:string|null=null,scene:string|null=null;
            if(obj.kind==="scene"){scene=ref.objectId;planVersion=ref.versionId;}
            if(obj.kind==="shot"&&this.db.prepare("SELECT 1 FROM revision_projects WHERE project_id=?").get(p)){
                scene=String(obj.parent_id);
                const origin=this.db.prepare(`SELECT sp.plan_version_id FROM shot_projections sp
                    JOIN publications pub ON pub.project_id=sp.project_id AND pub.object_id=sp.scene_id AND pub.version_id=sp.plan_version_id
                    WHERE sp.project_id=? AND sp.shot_id=? AND sp.shot_version_id=? ORDER BY pub.seq LIMIT 1`).get(p,ref.objectId,ref.versionId);
                if(!origin) return "missing_shot_provenance";
                planVersion=String(origin.plan_version_id);
            }
            if(planVersion!==null&&scene!==null){
                const accepted=this.db.prepare(`SELECT ca.attempt_id FROM plan_candidate_acceptances ca JOIN task_artifacts ar
                    ON ar.project_id=ca.project_id AND ar.attempt_id=ca.attempt_id
                    WHERE ca.project_id=? AND ca.version_id=? AND ar.object_id=?`).get(p,planVersion,scene);
                if(accepted) return this.attemptProvenanceReason(p,this.attempt(p,String(accepted.attempt_id)),path);
            }
        }catch{return "missing_input";}
        return null;
    }
    // Default is strict current-pointer equality. A scoped service may retain a
    // completed immutable input only with an explicit proof of unchanged content.
    protected retainedInput(_p:string,_t:TaskRow,_old:VersionRef,_current:VersionRef):boolean{return false;}
    protected inputReason(p:string,t:TaskRow,seen=new Set<string>()):string|null {
        if(seen.has(t.id)) return "dependency_cycle";
        const path=new Set(seen).add(t.id);
        if(this.db.prepare("SELECT 1 FROM output_invalidations WHERE project_id=? AND task_id=?").get(p,t.id)) return "superseded";
        if(this.db.prepare("SELECT 1 FROM task_revisions WHERE project_id=? AND old_task_id=?").get(p,t.id)) return "superseded";
        if(t.dependency_mode!=="exact"&&this.db.prepare("SELECT 1 FROM revision_projects WHERE project_id=?").get(p)) return "dependency_unknown";
        const rev=this.db.prepare("SELECT choice FROM revision_task_scope WHERE project_id=? AND task_id=?").get(p,t.id);
        if(rev){
            if(rev.choice==="hold") return "held";
            if(rev.choice==="pending") return "conflict_choice";
            const blockers=this.db.prepare(`SELECT a.state,a.disputed FROM revision_task_blockers b JOIN attempts a ON a.project_id=b.project_id AND a.task_id=b.blocker_id
                WHERE b.project_id=? AND b.task_id=? AND (a.state IN ${active} OR a.disputed=1)`).all(p,t.id);
            if(blockers.length) return "conflict_wait";
        }
        const output=this.db.prepare(`SELECT ar.version_id FROM task_artifacts ar JOIN attempts a ON a.project_id=ar.project_id AND a.id=ar.attempt_id
            WHERE ar.project_id=? AND a.task_id=? AND ar.version_id IS NOT NULL AND a.applicable=1 AND a.disputed=0`).get(p,t.id);
        const current=this.object(p,t.target_id).current_version;
        const ownOutput=typeof output?.version_id==="string"&&current===output.version_id;
        if(current!==t.expected_parent&&!ownOutput) return "stale_parent";
        try{
            if(ownOutput) this.readVersion({projectId:p,objectId:t.target_id,versionId:String(output!.version_id)});
            if(t.expected_parent!==null){
                this.readVersion({projectId:p,objectId:t.target_id,versionId:t.expected_parent});
                if(["scene","shot"].includes(String(this.object(p,t.target_id).kind))){
                    const reason=this.versionProvenanceReason(p,{projectId:p,objectId:t.target_id,versionId:t.expected_parent});
                    if(reason) return reason;
                }
            }
            for(const r of this.inputs(p,t)){
                const currentInput=this.current(p,r.objectId);
                if(currentInput?.versionId!==r.versionId&&!(ownOutput&&r.objectId===t.target_id&&r.versionId===t.expected_parent)&&
                    !(currentInput&&this.retainedInput(p,t,r,currentInput))) return "stale_input";
                const provenance=this.versionProvenanceReason(p,r);
                if(provenance) return provenance;
                if(ownOutput&&r.objectId===t.target_id&&r.versionId===t.expected_parent) continue;
                const producer=this.db.prepare(`SELECT a.task_id,a.applicable,a.disputed FROM task_artifacts ar JOIN attempts a ON a.project_id=ar.project_id AND a.id=ar.attempt_id
                    WHERE ar.project_id=? AND ar.object_id=? AND ar.version_id=?`).get(p,r.objectId,r.versionId);
                if(producer){
                    if(producer.applicable!==1||producer.disputed===1) return "stale_artifact";
                    const reason=this.inputReason(p,this.task(p,String(producer.task_id)),path);
                    if(reason) return reason;
                }else if(["segment","take"].includes(String(this.object(p,r.objectId).kind))) return "missing_artifact_provenance";
            }
        }catch{return "missing_input";}
        for(const depId of this.dependencies(p,t)){
            const dep=this.task(p,depId), a=this.latest(p,depId);
            if(this.disputed(p,depId)) return "dependency_receipt_conflict";
            if(dep.status!=="succeeded"||!a||a.state!=="success"||!a.applicable||!a.result_sha) return "dependency";
            const provenance=this.attemptProvenanceReason(p,a);
            if(provenance) return provenance;
            const reason=this.inputReason(p,dep,path);
            if(reason) return reason;
            try{this.blobs.read(this.blob(a.result_sha));}catch{return "missing_dependency";}
        }
        return null;
    }
    protected manifest(p:string,t:TaskRow) {
        return {projectId:p,processId:t.process_id,taskId:t.id,role:t.role,executor:t.executor,
            ...(t.result_kind==="receipt"?{}:{resultKind:t.result_kind}),targetId:t.target_id,expectedParent:t.expected_parent,parentBlob:t.expected_parent===null?null:(()=>{const b=this.readVersion({projectId:p,objectId:t.target_id,versionId:t.expected_parent});return {sha256:hash(b),bytes:b.length};})(),policy:t.policy,parameters:t.parameters,
            inputs:this.inputs(p,t).map(r=>{const b=this.readVersion(r);return {...r,sha256:hash(b),bytes:b.length};}),
            dependencies:this.dependencies(p,t).map(d=>{const a=this.latest(p,d)!;
                const v=this.db.prepare("SELECT object_id,version_id FROM task_artifacts WHERE project_id=? AND attempt_id=? AND version_id IS NOT NULL").get(p,a.id);
                return {taskId:d,attemptId:a.id,result:this.blob(a.result_sha!),...(v?{version:{projectId:p,objectId:String(v.object_id),versionId:String(v.version_id)}}:{})};})};
    }
    protected authorizationReason(_p:string,t:TaskRow,_attemptId:string|null):string|null {
        return t.policy==="local"?null:t.policy==="gate"?"gate":"authorization";
    }
    protected reserveAttempt(_p:string,_t:TaskRow,_a:string):void {}
    protected settleAttempt(_p:string,_a:AttemptRow,_state:string):void {}
    protected receiptApplicable(_p:string,_t:TaskRow,_a:AttemptRow):boolean {return true;}
    protected acceptArtifact(_p:string,_t:TaskRow,_a:AttemptRow,_sha:string,_applicable:boolean):void {}
    protected hasSentAttempt(p:string,taskId:string,exclude:string|null=null){
        return !!this.db.prepare("SELECT 1 FROM attempts WHERE project_id=? AND task_id=? AND id IS NOT ? AND NOT(state='cancelled' AND receipt_json IS NULL) LIMIT 1").get(p,taskId,exclude);
    }
    protected retryAllowed(_p:string,_t:TaskRow,_a:AttemptRow):boolean {return true;}
    protected facts(p:string,t:TaskRow,excludeAttempt:string|null=null){
        const paused=!!this.db.prepare("SELECT paused FROM processes WHERE project_id=? AND id=?").get(p,t.process_id)?.paused;
        const slotReady=!this.db.prepare(`SELECT 1 FROM attempts WHERE executor=? AND (state IN ${active} OR disputed=1)
            AND id IS NOT ? LIMIT 1`).get(t.executor,excludeAttempt);
        const dependencyReason=this.inputReason(p,t);
        return {status:t.status,paused,parentCurrent:this.object(p,t.target_id).current_version===t.expected_parent,
            dependencyReason,policy:t.policy,authorizationReason:dependencyReason?null:this.authorizationReason(p,t,excludeAttempt),disputed:this.disputed(p,t.id),slotReady};
    }
    protected taskState(p:string,t:string,status:string,reason:string){
        this.db.prepare("UPDATE tasks SET status=?,reason=? WHERE project_id=? AND id=?").run(status,reason,p,t);
    }
    claim(p:string,taskId:string): AttemptIdentity|null {
        return this.transaction(()=>{
            const t=this.task(p,taskId),reason=decideClaim(this.facts(p,t));
            if(reason){if(t.status==="waiting") this.taskState(p,t.id,"waiting",reason);return null;}
            const a=this.latest(p,t.id), ordinal=a?Number(a.ordinal)+1:1;
            const attemptId=randomUUID(),requestId=randomUUID();
            const request=JSON.stringify({...this.manifest(p,t),attemptId,requestId});
            const requestSha=hash(request);
            this.db.prepare(`INSERT INTO attempts(project_id,id,task_id,ordinal,executor,request_id,request_json,request_sha,state)
                VALUES (?,?,?,?,?,?,?,?,'claimed')`).run(p,attemptId,t.id,ordinal,t.executor,requestId,request,requestSha);
            this.reserveAttempt(p,t,attemptId);
            this.taskState(p,t.id,"active","");
            return {projectId:p,attemptId,executor:t.executor,requestId,requestSha};
        });
    }
    /** A stale, provably unsent claim must not hold a resource indefinitely. */
    private retireChangedClaim(p:string,t:TaskRow,a:AttemptRow):boolean{
        if(a.state==="claimed"&&!a.disputed&&!this.disputed(p,t.id)&&!a.cancel_requested&&t.status==="active"){
            const inputReason=this.inputReason(p,t);
            if(inputReason==="dependency_receipt_conflict"||inputReason==="conflict_wait"){
                // No durable send intent exists. Park the task, not the resource;
                // a new claim must pass all input, manifest, batch and lease checks.
                this.db.prepare("UPDATE attempts SET state='cancelled' WHERE project_id=? AND id=?").run(p,a.id);
                this.settleAttempt(p,a,"cancelled");
                this.taskState(p,t.id,"waiting",inputReason);
                return true;
            }
            if(inputReason!==null) return false;
            if(hash(a.request_json)!==a.request_sha) throw new Error("request integrity mismatch");
            const old=JSON.parse(a.request_json),next={...this.manifest(p,t),attemptId:a.id,requestId:a.request_id};
            if(hash(JSON.stringify(next))!==a.request_sha){
                const {gateVersion:oldGate,...oldRest}=old;
                const {gateVersion:newGate,...newRest}=next as typeof next&{gateVersion?:VersionRef};
                const gateOnly=JSON.stringify(oldRest)===JSON.stringify(newRest)&&JSON.stringify(oldGate)!==JSON.stringify(newGate);
                this.db.prepare("UPDATE attempts SET state='cancelled' WHERE project_id=? AND id=?").run(p,a.id);
                this.settleAttempt(p,a,"cancelled");
                this.taskState(p,t.id,gateOnly?"waiting":"superseded","frozen_manifest_changed");
                return true;
            }
        }
        return false;
    }
    /** Only the caller receiving this one-time persisted intent may call the adapter once.
     * Recovered intent is NEVER a new send permit. I2 must bind the real adapter to this boundary.
     */
    beginSend(ref:AttemptIdentity): string|null {
        return this.transaction(()=>{
            const a=this.checked(ref),t=this.task(ref.projectId,a.task_id);
            const p=ref.projectId;
            if(this.retireChangedClaim(p,t,a)) return null;
            const reason=decideSend({...this.facts(p,t,a.id),state:a.state,cancelRequested:!!a.cancel_requested});
            if(reason){
                if(a.state==="claimed"){
                    if(reason==="stale_parent"||reason==="stale_input"||reason==="superseded"){
                        this.db.prepare("UPDATE attempts SET state='cancelled' WHERE project_id=? AND id=?").run(ref.projectId,a.id);
                        this.settleAttempt(ref.projectId,a,"cancelled");
                        this.taskState(ref.projectId,t.id,"superseded",reason);
                    }else this.taskState(ref.projectId,t.id,"active",reason);
                }
                return null;
            }
            if(hash(a.request_json)!==a.request_sha) throw new Error("request integrity mismatch");
            const expected=JSON.stringify({...this.manifest(ref.projectId,t),attemptId:a.id,requestId:a.request_id});
            if(hash(expected)!==a.request_sha){
                this.db.prepare("UPDATE attempts SET state='cancelled' WHERE project_id=? AND id=?").run(ref.projectId,a.id);
                this.settleAttempt(ref.projectId,a,"cancelled");
                this.taskState(ref.projectId,t.id,"superseded","frozen_manifest_changed");
                return null;
            }
            this.db.prepare("UPDATE attempts SET state='intent' WHERE project_id=? AND id=?").run(ref.projectId,a.id);
            return a.request_json;
        });
    }
    /** Explicit isolated recovery: caller has stopped the previous dispatch loop. Does not resend. */
    recover(p:string){
        this.transaction(()=>{
            if(!this.revisionAware()&&this.db.prepare("SELECT 1 FROM revision_projects WHERE project_id=?").get(p)) throw new Error("revision-aware process required");
            const claims=this.db.prepare(`SELECT a.* FROM attempts a JOIN tasks t ON t.project_id=a.project_id AND t.id=a.task_id
                JOIN processes pr ON pr.project_id=t.project_id AND pr.id=t.process_id
                WHERE a.project_id=? AND a.state='claimed' AND pr.managed=?`).all(p,this.managedMode()) as AttemptRow[];
            for(const a of claims) this.retireChangedClaim(p,this.task(p,a.task_id),a);
            this.db.prepare("UPDATE attempts SET state='unknown' WHERE project_id=? AND state IN ('intent','running') AND task_id IN (SELECT t.id FROM tasks t JOIN processes pr ON pr.project_id=t.project_id AND pr.id=t.process_id WHERE t.project_id=? AND pr.managed=?)").run(id(p),p,this.managedMode());
            this.db.prepare("UPDATE tasks SET reason='unknown_receipt' WHERE project_id=? AND status='active' AND id IN (SELECT task_id FROM attempts WHERE project_id=? AND state='unknown') AND reason<>'receipt_conflict' AND process_id IN (SELECT id FROM processes WHERE project_id=? AND managed=?)").run(p,p,p,this.managedMode());
        });
    }
    protected conflict(p:string,a:AttemptRow,detail:string){
        this.db.prepare("INSERT OR IGNORE INTO receipt_conflicts(project_id,attempt_id,detail) VALUES (?,?,?)").run(p,a.id,detail);
        this.db.prepare("UPDATE attempts SET disputed=1 WHERE project_id=? AND id=?").run(p,a.id);
        this.db.prepare("UPDATE tasks SET reason='receipt_conflict' WHERE project_id=? AND id=?").run(p,a.task_id);
        return "conflict" as const;
    }
    protected externalConflict(p:string,a:AttemptRow,externalId:string|null){
        if(externalId!==null && typeof externalId!=="string") throw new Error("invalid external id");
        if(externalId!==null&&!externalId.trim()) throw new Error("invalid external id");
        if(externalId!==null){
            const other=this.db.prepare("SELECT * FROM attempts WHERE executor=? AND external_id=? AND id<>?").get(a.executor,externalId,a.id);
            if(other){this.conflict(String(other.project_id),other as AttemptRow,JSON.stringify(["external collision",a.id,externalId]));return true;}
        }
        return a.external_id!==null && externalId!==a.external_id;
    }
    bindExternal(ref:AttemptIdentity,externalId:string){
        if(typeof externalId!=="string"||!externalId.trim()) throw new Error("invalid external id");
        return this.transaction(()=>{
            const a=this.checked(ref),p=ref.projectId;
            if(a.state==="claimed") throw new Error("no send intent");
            if(this.externalConflict(p,a,externalId)) return this.conflict(p,a,JSON.stringify(["external",externalId]));
            if(a.disputed) return "conflict";
            if(terminal(a.state)) return a.external_id===externalId?"duplicate":this.conflict(p,a,JSON.stringify(["late external",externalId]));
            this.db.prepare("UPDATE attempts SET state='running',external_id=? WHERE project_id=? AND id=?").run(externalId,p,a.id);
            if(!this.db.prepare("SELECT 1 FROM task_revisions WHERE project_id=? AND old_task_id=?").get(p,a.task_id)&&!this.db.prepare("SELECT 1 FROM output_invalidations WHERE project_id=? AND task_id=?").get(p,a.task_id)) this.taskState(p,a.task_id,"active",a.cancel_requested?"cancel_requested":"");
            return "bound";
        });
    }
    protected normalizedExternalIds(value:ExternalIds|undefined):ExternalIds{
        if(value===undefined) return {};
        if(!value||typeof value!=="object"||Array.isArray(value)||Object.keys(value).some(k=>k!=="gatewayTaskId"&&k!=="comfyPromptId")) throw new Error("invalid named external ids");
        const result:ExternalIds={};
        for(const key of ["gatewayTaskId","comfyPromptId"] as const){
            if(value[key]!==undefined){
                if(typeof value[key]!=="string"||!value[key]!.trim()) throw new Error("invalid named external id");
                result[key]=value[key];
            }
        }
        return result;
    }
    private namedIdsConflict(p:string,a:AttemptRow,ids:ExternalIds,requireAll:boolean){
        let collision=false;
        for(const key of ["gatewayTaskId","comfyPromptId"] as const){
            const own=this.db.prepare("SELECT external_id FROM attempt_external_ids WHERE project_id=? AND attempt_id=? AND namespace=?").get(p,a.id,key);
            const value=ids[key];
            if(own&&(value!==undefined?own.external_id!==value:requireAll)) collision=true;
            if(value!==undefined){
                const other=this.db.prepare("SELECT project_id,attempt_id FROM attempt_external_ids WHERE namespace=? AND external_id=? AND NOT(project_id=? AND attempt_id=?)").get(key,value,p,a.id);
                if(other){
                    const oa=this.db.prepare("SELECT * FROM attempts WHERE project_id=? AND id=?").get(String(other.project_id),String(other.attempt_id)) as AttemptRow;
                    this.conflict(String(other.project_id),oa,JSON.stringify(["external named collision",key,a.id,value]));
                    collision=true;
                }
            }
        }
        return collision;
    }
    private storeNamedIds(p:string,a:AttemptRow,ids:ExternalIds){
        for(const key of ["gatewayTaskId","comfyPromptId"] as const) if(ids[key]!==undefined)
            this.db.prepare("INSERT OR IGNORE INTO attempt_external_ids VALUES (?,?,?,?)").run(p,a.id,key,ids[key]!);
    }
    protected bindNamedExternal(ref:AttemptIdentity,provided:ExternalIds){
        const ids=this.normalizedExternalIds(provided);
        if(!Object.keys(ids).length) throw new Error("named external ids required");
        return this.transaction(()=>{
            const a=this.checked(ref),p=ref.projectId;
            if(a.state==="claimed") throw new Error("no send intent");
            if(this.namedIdsConflict(p,a,ids,false)) return this.conflict(p,a,JSON.stringify(["external named mismatch",ids]));
            if(a.disputed) return "conflict";
            if(terminal(a.state)){
                const exact=Object.entries(ids).every(([key,value])=>this.db.prepare("SELECT external_id FROM attempt_external_ids WHERE project_id=? AND attempt_id=? AND namespace=?").get(p,a.id,key)?.external_id===value);
                if(exact) return "duplicate";
                if(a.receipt_json!==null&&a.state!=="notAccepted"){
                    this.storeNamedIds(p,a,ids);
                    return "bound";
                }
                return this.conflict(p,a,JSON.stringify(["late external named id",ids]));
            }
            this.storeNamedIds(p,a,ids);
            this.db.prepare("UPDATE attempts SET state='running' WHERE project_id=? AND id=?").run(p,a.id);
            return "bound";
        });
    }
    externalIds(p:string,attemptId:string){
        this.attempt(p,attemptId);
        return Object.fromEntries(this.db.prepare("SELECT namespace,external_id FROM attempt_external_ids WHERE project_id=? AND attempt_id=? ORDER BY namespace").all(p,attemptId).map(r=>[String(r.namespace),String(r.external_id)]));
    }
    /** A verified adapter supplies evidence; no inference from timeout/queue emptiness. Real adapter verification is I2/I3. */
    recordReceipt(r:Receipt){ return this.acceptReceipt(r); }
    protected afterReceiptSettled(_r:Receipt,_t:TaskRow,_applicable:boolean):void {}
    protected acceptReceipt(r:Receipt,onAccepted?:(a:AttemptRow,canonical:string)=>void){
        if(!["success","failed","cancelled","notAccepted"].includes(r.outcome)||typeof r.evidence!=="string"||!r.evidence.trim()) throw new Error("invalid receipt evidence");
        if(r.externalId!==null&&(typeof r.externalId!=="string"||!r.externalId.trim())) throw new Error("invalid external id");
        if((r.outcome==="success")!== (r.content!==undefined)) throw new Error("success requires result bytes");
        const initial=this.checked(r);
        if(initial.state==="claimed") throw new Error("no send intent");
        const data=r.content===undefined?null:Buffer.from(r.content);
        const resultSha=data===null?null:hash(data);
        const ids=this.normalizedExternalIds(r.externalIds);
        const canonical=JSON.stringify([r.outcome,r.externalId,r.evidence,resultSha,...(Object.keys(ids).length?[ids]:[])]);
        // Duplicate receipt is a read, not an implicit repair.
        const blob=initial.receipt_json===null&&data!==null?this.blobs.put(data):null;
        return this.transaction(()=>{
            const a=this.checked(r),p=r.projectId,t=this.task(p,a.task_id);
            if(a.receipt_json!==null){
                if(a.receipt_json!==canonical){
                    const external=this.externalConflict(p,a,r.externalId);
                    const named=this.namedIdsConflict(p,a,ids,false);
                    if(external||named) return this.conflict(p,a,JSON.stringify(["external receipt identity mismatch",canonical]));
                    const old=JSON.parse(a.receipt_json),next=JSON.parse(canonical);
                    const alreadyBound=Object.entries(ids).every(([key,value])=>this.db.prepare("SELECT external_id FROM attempt_external_ids WHERE project_id=? AND attempt_id=? AND namespace=?").get(p,a.id,key)?.external_id===value);
                    if(JSON.stringify(old.slice(0,4))===JSON.stringify(next.slice(0,4))&&alreadyBound) return a.disputed?"conflict":"duplicate";
                    return this.conflict(p,a,canonical);
                }
                return a.disputed?"conflict":"duplicate";
            }
            if(a.disputed||this.externalConflict(p,a,r.externalId)) return this.conflict(p,a,canonical);
            if(this.namedIdsConflict(p,a,ids,true)) return this.conflict(p,a,JSON.stringify(["external named mismatch",ids,canonical]));
            if(a.state==="claimed"||terminal(a.state)) throw new Error("invalid receipt state");
            if(r.outcome==="notAccepted"&&(a.external_id!==null||r.externalId!==null||Object.keys(ids).length>0||this.db.prepare("SELECT 1 FROM attempt_external_ids WHERE project_id=? AND attempt_id=?").get(p,a.id))) return this.conflict(p,a,canonical);
            this.storeNamedIds(p,a,ids);
            if(blob){
                this.blobs.read(blob);
                this.db.prepare("INSERT INTO blobs VALUES (?,?) ON CONFLICT(sha256) DO NOTHING").run(blob.sha256,blob.bytes);
            }
            const applicable=r.outcome==="success" && this.inputReason(p,t)===null && this.latest(p,t.id)?.id===a.id && !this.disputed(p,t.id) && this.receiptApplicable(p,t,a);
            this.db.prepare(`UPDATE attempts SET state=?,external_id=?,receipt_json=?,result_sha=?,applicable=?
                WHERE project_id=? AND id=?`).run(r.outcome,r.externalId,canonical,resultSha,Number(applicable),p,a.id);
            if(r.outcome==="success"&&resultSha!==null) this.acceptArtifact(p,t,a,resultSha,applicable);
            this.settleAttempt(p,a,r.outcome);
            onAccepted?.(a,canonical);
            this.taskState(p,t.id,r.outcome==="success"?(applicable?"succeeded":"superseded"):r.outcome==="cancelled"?"cancelled":"failed",
                r.outcome==="success"&&!applicable?"stale_result":r.outcome==="failed"&&t.executor==="native-professional-text"?r.evidence:"");
            this.afterReceiptSettled(r,t,applicable);
            return "recorded";
        });
    }
    cancel(p:string,canvasId:string,taskId:string){
        this.transaction(()=>{
            this.binding(p,canvasId);
            const t=this.task(p,taskId),a=this.latest(p,t.id);
            if(t.status==="waiting"){this.taskState(p,t.id,"cancelled","");return;}
            if(t.status!=="active"||!a||terminal(a.state)) return;
            this.db.prepare("UPDATE attempts SET cancel_requested=1 WHERE project_id=? AND id=?").run(p,a.id);
            if(a.state==="claimed"){
                this.db.prepare("UPDATE attempts SET state='cancelled' WHERE project_id=? AND id=?").run(p,a.id);
                this.settleAttempt(p,a,"cancelled");
                this.taskState(p,t.id,"cancelled","");
            }else this.taskState(p,t.id,"active","cancel_requested");
        });
    }
    retryNotAccepted(p:string,canvasId:string,taskId:string,expectedAttemptId:string){
        this.transaction(()=>{
            this.binding(p,canvasId);
            const t=this.task(p,taskId),a=this.latest(p,t.id);
            if(!a||a.id!==id(expectedAttemptId)||!decideRetry({state:a.state,status:t.status,disputed:this.disputed(p,t.id),cancelled:!!a.cancel_requested})||this.inputReason(p,t)!==null||!this.retryAllowed(p,t,a)) throw new Error("retry not permitted");
            this.taskState(p,t.id,"waiting","");
        });
    }
}
