import { GateStore } from "./gate-store.js";
import type { Authority, AdapterConfig } from "./gate-store.js";
import { hash, id } from "./store.js";
import type { ObjectKind } from "./store.js";
import type { TaskRow, AttemptRow, AttemptIdentity, Receipt, ResultKind, ExternalIds } from "./task-store.js";
import { terminal } from "./task-decisions.js";

export type RoleBinding={role:string;executor:string;policy:"local"|"gate"|"gpu";targetKind:ObjectKind;resource?:string;resultKind?:ResultKind};
export type LiveLease={id:string;owner:string;resource:string;expiresAt:number};
export type RealResource={verify:(lease:LiveLease)=>boolean};
type AuthConfig={bindings:RoleBinding[];simulation?:boolean;realResource?:RealResource;clock?:()=>number;readOnly?:boolean};
type BatchInput={batchId:string;manifestSha:string;maxAttempts:number;retryAllowed:boolean;releaseNotAccepted:boolean};
type LeaseInput={id:string;manifestSha:string;resource:string;owner:string;expiresAt:number};
const active = "('claimed','intent','running','unknown')";

/** Separate simulated and live resource permits; live verification is provided only by the trusted adapter. */
export class AuthorizedStore extends GateStore {
    #resource:object;
    #bindings:RoleBinding[];
    #simulation:boolean;
    #clock:()=>number;
    #real?:RealResource;
    constructor(root:string,authority:Authority&{resource:object},adapter:AdapterConfig,config:AuthConfig){
        if(!authority.resource||authority.resource===authority.user||authority.resource===authority.reviewer) throw new Error("distinct resource authority required");
        if(config.simulation&&config.realResource)throw Error("resource modes must be exclusive");
        super(root,authority,adapter,{readOnly:config.readOnly});
        this.#resource=authority.resource;
        this.#bindings=config.bindings.map(b=>({...b}));
        this.#simulation=config.simulation===true;
        this.#clock=config.clock??Date.now;this.#real=config.realResource;
    }
    protected managedMode(){return 1;}
    private resourceAuthority(capability:object){
        if(capability!==this.#resource) throw new Error("untrusted resource authority");
    }
    protected roleBinding(p:string,t:TaskRow){
        const kind=this.object(p,t.target_id).kind;
        if(t.result_kind==="segment"&&(kind!=="segment"||t.policy==="gpu")) return null;
        if(t.result_kind==="take"&&(kind!=="take"||t.policy!=="gpu"||typeof t.gate_scene_id!=="string")) return null;
        if(t.result_kind==="plan-candidate"&&(kind!=="scene"||t.policy==="gpu")) return null;
        if(t.result_kind==="shot-evidence"&&(kind!=="shot"||t.policy==="gpu")) return null;
        const candidates=this.#bindings.filter(b=>b.role===t.role&&b.executor===t.executor&&b.policy===t.policy&&b.targetKind===this.object(p,t.target_id).kind&&(b.resultKind??"receipt")===t.result_kind);
        return candidates.length===1?candidates[0]:null;
    }
    private processDigest(p:string,processId:string){
        this.processAccess(p,processId);
        return String(this.db.prepare("SELECT digest FROM processes WHERE project_id=? AND id=?").get(p,processId)?.digest);
    }
    /** User approves explicitly enumerated tasks of a particular immutable process command. */
    approveWorkflow(capability:object,p:string,canvasId:string,processId:string,expectedDigest:string,taskIds:string[],actor:string){
        this.requireAuthority("user",capability);id(actor);
        this.transaction(()=>{
            this.binding(p,canvasId);
            if(this.processDigest(p,processId)!==expectedDigest) throw new Error("process digest mismatch");
            if(!taskIds.length||new Set(taskIds).size!==taskIds.length) throw new Error("invalid workflow scope");
            for(const taskId of taskIds){
                const t=this.task(p,taskId);
                if(t.process_id!==processId||!this.roleBinding(p,t)) throw new Error("task outside trusted role/scope");
                const prior=this.db.prepare("SELECT * FROM workflow_grants WHERE project_id=? AND task_id=?").get(p,taskId);
                if(prior){
                    if(prior.process_id!==processId||prior.process_digest!==expectedDigest||prior.actor!==actor) throw new Error("workflow approval conflict");
                }else this.db.prepare("INSERT INTO workflow_grants VALUES (?,?,?,?,?)").run(p,processId,taskId,actor,expectedDigest);
            }
        });
    }
    protected manifest(p:string,t:TaskRow){
        return {...super.manifest(p,t),...(typeof t.gate_scene_id==="string"?{gateVersion:this.current(p,t.gate_scene_id)}:{}),executionMode:t.policy==="gpu"?(this.#real?"real":"simulated"):"local"};
    }
    previewManifest(p:string,taskId:string){
        return this.transaction(()=>{
            const t=this.task(p,taskId),reason=this.inputReason(p,t);
            if(reason) throw new Error(reason);
            const manifest=this.manifest(p,t);
            return {manifest,manifestSha:hash(JSON.stringify(manifest))};
        });
    }
    private manifestSha(p:string,t:TaskRow){return hash(JSON.stringify(this.manifest(p,t)));}
    private workflow(p:string,t:TaskRow){
        const g=this.db.prepare("SELECT * FROM workflow_grants WHERE project_id=? AND task_id=?").get(p,t.id);
        return !!g&&g.process_id===t.process_id&&g.process_digest===this.processDigest(p,t.process_id);
    }
    protected planGate(p:string,t:TaskRow){
        if(typeof t.gate_scene_id==="string"){
            let target=this.object(p,t.target_id);
            while(target.kind!=="scene"&&typeof target.parent_id==="string") target=this.object(p,target.parent_id);
            if(target.kind!=="scene"||target.id!==t.gate_scene_id) return false;
            const ref=this.current(p,t.gate_scene_id);
            try{return ref!==null&&this.evaluateGate(ref).wholePlan===true;}catch{return false;}
        }
        const refs=this.inputs(p,t).filter(r=>this.object(p,r.objectId).kind==="scene");
        if(this.object(p,t.target_id).kind==="scene"&&t.expected_parent!==null&&!refs.some(r=>r.objectId===t.target_id))
            refs.push({projectId:p,objectId:t.target_id,versionId:t.expected_parent});
        if(refs.length!==1) return false;
        let target=this.object(p,t.target_id);
        while(target.kind!=="scene"&&typeof target.parent_id==="string") target=this.object(p,target.parent_id);
        if(target.kind!=="scene"||target.id!==refs[0].objectId) return false;
        try{return this.evaluateGate(refs[0]).wholePlan===true;}catch{return false;}
    }
    approveBatch(capability:object,p:string,canvasId:string,taskId:string,actor:string,input:BatchInput){
        this.requireAuthority("user",capability);id(actor);
        return this.transaction(()=>{
            this.binding(p,canvasId);
            const t=this.task(p,taskId);
            if(t.policy!=="gpu"||!this.workflow(p,t)||!this.roleBinding(p,t)) throw new Error("workflow not authorized");
            if(this.inputReason(p,t)||this.manifestSha(p,t)!==input.manifestSha) throw new Error("manifest mismatch");
            if(!Number.isSafeInteger(input.maxAttempts)||input.maxAttempts<=0||typeof input.retryAllowed!=="boolean"||typeof input.releaseNotAccepted!=="boolean") throw new Error("invalid batch");
            if(this.#real&&(!this.planGate(p,t)||input.maxAttempts!==1||input.retryAllowed||input.releaseNotAccepted))throw Error("real batch requires current Gate and exactly one nonretryable attempt");
            const batchId=id(input.batchId);
            const prior=this.db.prepare("SELECT * FROM generation_batches WHERE project_id=? AND id=?").get(p,batchId);
            if(prior){
                if(prior.task_id!==taskId||prior.manifest_sha!==input.manifestSha||prior.actor!==actor||
                   prior.max_attempts!==input.maxAttempts||prior.retry_allowed!==Number(input.retryAllowed)||
                   prior.release_not_accepted!==Number(input.releaseNotAccepted)) throw new Error("batch approval conflict");
                return batchId;
            }
            if(this.#real&&this.db.prepare("SELECT 1 FROM generation_batches WHERE project_id=? AND task_id=?").get(p,t.id))throw Error("real batch already exists");
            this.db.prepare("INSERT INTO generation_batches VALUES (?,?,?,?,?,?,?,?)").run(p,batchId,t.id,input.manifestSha,actor,
                input.maxAttempts,Number(input.retryAllowed),Number(input.releaseNotAccepted));
            const frozen=JSON.stringify(this.manifest(p,t));
            if(hash(frozen)!==input.manifestSha)throw Error("frozen manifest mismatch");
            this.db.prepare("INSERT INTO batch_manifests VALUES (?,?,?)").run(p,batchId,frozen);
            return batchId;
        });
    }
    grantSimulatedLease(capability:object,p:string,taskId:string,input:LeaseInput){
        this.resourceAuthority(capability);
        if(!this.#simulation)throw Error("real resource adapter unavailable");
        return this.grantLease(p,taskId,input,"simulated");
    }
    grantRealLease(capability:object,p:string,taskId:string,input:LeaseInput){
        this.resourceAuthority(capability);
        if(!this.#real||!this.#real.verify(input))throw Error("live Hive lease not verified");
        return this.grantLease(p,taskId,input,"real");
    }
    private grantLease(p:string,taskId:string,input:LeaseInput,mode:"simulated"|"real"){
        this.transaction(()=>{
            const t=this.task(p,taskId),binding=this.roleBinding(p,t);
            if(t.policy!=="gpu"||!binding||binding.resource!==input.resource) throw new Error("resource binding mismatch");
            if(this.inputReason(p,t)||this.manifestSha(p,t)!==input.manifestSha) throw new Error("manifest mismatch");
            if(!Number.isSafeInteger(input.expiresAt)||input.expiresAt<=this.#clock()) throw new Error("expired resource lease");
            id(input.id);id(input.owner);
            if(mode==="real"&&(!this.workflow(p,t)||!this.planGate(p,t)||!this.pickBatch(p,t,input.manifestSha)))throw Error("real lease requires current approved batch and Gate");
            const prior=this.db.prepare("SELECT * FROM resource_grants WHERE project_id=? AND id=?").get(p,input.id);
            if(prior){
                if(prior.mode!==mode||prior.task_id!==taskId||prior.manifest_sha!==input.manifestSha||prior.resource!==input.resource||prior.owner!==input.owner||Number(prior.expires_at)>input.expiresAt)
                    throw new Error("lease identity mismatch");
                this.db.prepare("UPDATE resource_grants SET expires_at=? WHERE project_id=? AND id=?").run(input.expiresAt,p,input.id);
            }else this.db.prepare("INSERT INTO resource_grants VALUES (?,?,?,?,?,?,?,?)").run(p,input.id,taskId,input.manifestSha,input.resource,input.owner,input.expiresAt,mode);
        });
    }
    private usage(p:string,batchId:string){
        return Number(this.db.prepare(`SELECT count(*) AS n FROM attempt_permits ap JOIN attempts a ON a.project_id=ap.project_id AND a.id=ap.attempt_id
            WHERE ap.project_id=? AND ap.batch_id=? AND (ap.released=0 OR a.disputed=1)`).get(p,batchId)?.n);
    }
    budget(p:string,batchId:string){
        const row=this.db.prepare("SELECT max_attempts FROM generation_batches WHERE project_id=? AND id=?").get(id(p),id(batchId));
        if(!row) throw new Error("batch not found");
        return {max:Number(row.max_attempts),used:this.usage(p,batchId)};
    }
    private resourceBusy(resource:string,except:string|null){
        return !!this.db.prepare(`SELECT 1 FROM resource_grants rg JOIN attempt_permits ap ON ap.project_id=rg.project_id AND ap.lease_id=rg.id
            JOIN attempts a ON a.project_id=ap.project_id AND a.id=ap.attempt_id
            WHERE rg.resource=? AND (a.state IN ${active} OR a.disputed=1) AND a.id IS NOT ? LIMIT 1`).get(resource,except);
    }
    private pickBatch(p:string,t:TaskRow,sha:string){
        const rows=this.db.prepare("SELECT * FROM generation_batches WHERE project_id=? AND task_id=? AND manifest_sha=? ORDER BY rowid").all(p,t.id,sha);
        const retry=this.hasSentAttempt(p,t.id);
        return rows.find(b=>(!retry||b.retry_allowed===1)&&this.usage(p,String(b.id))<Number(b.max_attempts));
    }
    private validLease(l:Record<string,unknown>|undefined){
        if(!l||Number(l.expires_at)<=this.#clock())return false;
        if(l.mode==="simulated")return this.#simulation;
        if(l.mode!=="real"||!this.#real)return false;
        try{return this.#real.verify({id:String(l.id),owner:String(l.owner),resource:String(l.resource),expiresAt:Number(l.expires_at)});}catch{return false;}
    }
    private pickLease(p:string,t:TaskRow,sha:string,resource:string){
        if(this.resourceBusy(resource,null)) return undefined;
        return this.db.prepare(`SELECT rg.* FROM resource_grants rg WHERE rg.project_id=? AND rg.task_id=? AND rg.manifest_sha=? AND rg.resource=? AND rg.expires_at>?
            AND NOT EXISTS(SELECT 1 FROM attempt_permits ap WHERE ap.project_id=rg.project_id AND ap.lease_id=rg.id)
            ORDER BY rg.rowid`).all(p,t.id,sha,resource,this.#clock()).find(l=>this.validLease(l));
    }
    protected authorizationReason(p:string,t:TaskRow,attemptId:string|null):string|null{
        const binding=this.roleBinding(p,t);
        if(!binding||!this.workflow(p,t)) return "workflow_authorization";
        if(t.policy==="local") return null;
        if(!this.planGate(p,t)) return "gate";
        if(t.policy==="gate") return null;
        if(!this.#simulation&&!this.#real) return "real_resource_unavailable";
        if(!binding.resource) return "resource";
        const sha=this.manifestSha(p,t);
        if(attemptId){
            const permit=this.db.prepare("SELECT * FROM attempt_permits WHERE project_id=? AND attempt_id=?").get(p,attemptId);
            if(!permit||permit.manifest_sha!==sha||permit.released!==0) return "authorization";
            const b=this.db.prepare("SELECT * FROM generation_batches WHERE project_id=? AND id=? AND task_id=? AND manifest_sha=?").get(p,String(permit.batch_id),t.id,sha);
            if(!b||this.usage(p,String(b.id))>Number(b.max_attempts)) return "authorization";
            const l=this.db.prepare("SELECT * FROM resource_grants WHERE project_id=? AND id=? AND task_id=? AND manifest_sha=? AND resource=?").get(p,String(permit.lease_id),t.id,sha,binding.resource);
            if(!this.validLease(l)||this.resourceBusy(binding.resource,attemptId)) return "resource";
            return null;
        }
        if(!this.pickBatch(p,t,sha)) return "authorization";
        if(!this.pickLease(p,t,sha,binding.resource)) return "resource";
        return null;
    }
    protected receiptApplicable(p:string,t:TaskRow,a:AttemptRow){
        if(!this.roleBinding(p,t)||!this.workflow(p,t)) return false;
        if(t.policy!=="local"&&!this.planGate(p,t)) return false;
        try{return hash(JSON.stringify({...this.manifest(p,t),attemptId:a.id,requestId:a.request_id}))===a.request_sha;}catch{return false;}
    }
    protected reserveAttempt(p:string,t:TaskRow,attemptId:string){
        if(t.policy!=="gpu") return;
        const sha=this.manifestSha(p,t),binding=this.roleBinding(p,t);
        // The current attempt has just been inserted; exclude it from the retry test.
        const rows=this.db.prepare("SELECT * FROM generation_batches WHERE project_id=? AND task_id=? AND manifest_sha=? ORDER BY rowid").all(p,t.id,sha);
        const retry=this.hasSentAttempt(p,t.id,attemptId);
        const batch=rows.find(b=>(!retry||b.retry_allowed===1)&&this.usage(p,String(b.id))<Number(b.max_attempts));
        const lease=binding?.resource?this.pickLease(p,t,sha,binding.resource):undefined;
        if(!batch||!lease) throw new Error("authorization changed before reserve");
        this.db.prepare("INSERT INTO attempt_permits(project_id,attempt_id,batch_id,lease_id,manifest_sha) VALUES (?,?,?,?,?)")
            .run(p,attemptId,String(batch.id),String(lease.id),sha);
    }
    protected settleAttempt(p:string,a:AttemptRow,state:string){
        // Conservative: only proved unsent or explicit notAccepted can release if the batch allows it.
        if(state!=="notAccepted"&&!(state==="cancelled"&&a.state==="claimed")) return;
        this.db.prepare(`UPDATE attempt_permits SET released=1 WHERE project_id=? AND attempt_id=?
            AND batch_id IN (SELECT id FROM generation_batches WHERE project_id=? AND release_not_accepted=1)`).run(p,a.id,p);
    }
    protected retryAllowed(p:string,t:TaskRow,a:AttemptRow){
        if(t.policy!=="gpu") return true;
        const row=this.db.prepare(`SELECT b.retry_allowed FROM attempt_permits ap JOIN generation_batches b ON b.project_id=ap.project_id AND b.id=ap.batch_id
            WHERE ap.project_id=? AND ap.attempt_id=?`).get(p,a.id);
        return row?.retry_allowed===1;
    }
    setPaused(_p:string,_canvasId:string,_processId:string,_paused:boolean){throw new Error("trusted user command required");}
    cancel(_p:string,_canvasId:string,_taskId:string){throw new Error("trusted user command required");}
    retryNotAccepted(_p:string,_canvasId:string,_taskId:string,_expectedAttemptId:string){throw new Error("trusted user command required");}
    pauseByUser(capability:object,p:string,canvasId:string,processId:string,paused:boolean){
        this.requireAuthority("user",capability);super.setPaused(p,canvasId,processId,paused);
    }
    cancelByUser(capability:object,p:string,canvasId:string,taskId:string){
        this.requireAuthority("user",capability);super.cancel(p,canvasId,taskId);
    }
    retryByUser(capability:object,p:string,canvasId:string,taskId:string,expectedAttemptId:string){
        this.requireAuthority("user",capability);super.retryNotAccepted(p,canvasId,taskId,expectedAttemptId);
    }
    recordReceipt(_r:Receipt):ReturnType<GateStore["recordReceipt"]>{throw new Error("trusted adapter receipt required");}
    bindExternal(_ref:AttemptIdentity,_externalId:string):ReturnType<GateStore["bindExternal"]>{throw new Error("trusted adapter identity required");}
    protected realPermit(p:string,a:AttemptRow){
        const row=this.db.prepare(`SELECT rg.*,ap.released,ap.manifest_sha AS permit_sha FROM attempt_permits ap JOIN resource_grants rg
          ON rg.project_id=ap.project_id AND rg.id=ap.lease_id WHERE ap.project_id=? AND ap.attempt_id=?`).get(p,a.id);
        if(row?.mode!=="real"||row.released!==0||row.manifest_sha!==row.permit_sha||hash(a.request_json)!==a.request_sha)return undefined;
        const m=JSON.parse(a.request_json),{attemptId,requestId,...manifest}=m;
        if(m.executionMode!=="real"||attemptId!==a.id||requestId!==a.request_id||hash(JSON.stringify(manifest))!==row.permit_sha||row.task_id!==a.task_id)return undefined;
        return row;
    }
    recordAdapterReceipt(capability:object,r:Receipt){
        this.resourceAuthority(capability);
        if(JSON.parse(this.checked(r).request_json).executionMode==="real")throw Error("real receipt requires native adapter");
        return super.recordReceipt(r);
    }
    /** Trusted native adapter only, after matching actual backend history and output bytes.
     * Do not require a still-live lease at terminal receipt: expired computation may be reconciled,
     * but never resubmitted. This is not a caller-provided HTTP assertion. */
    recordRealAdapterReceipt(capability:object,r:Receipt){
        this.resourceAuthority(capability);
        const a=this.checked(r);
        if(!this.#real||!this.realPermit(r.projectId,a)||!r.externalIds?.comfyPromptId||r.externalIds.gatewayTaskId!==undefined||r.externalId!==null||!["success","failed"].includes(r.outcome))throw Error("real receipt identity or permit missing");
        return super.recordReceipt(r);
    }
    bindAdapterExternal(capability:object,ref:AttemptIdentity,externalId:string){
        this.resourceAuthority(capability);return super.bindExternal(ref,externalId);
    }
    bindAdapterExternalIds(capability:object,ref:AttemptIdentity,ids:ExternalIds){
        this.resourceAuthority(capability);return this.bindNamedExternal(ref,ids);
    }
    /** Manual unknown receipt reconciliation from a trusted adapter/operator. Preserves exact identity. */
    reconcileUnknown(capability:object,r:Receipt,actor:string,evidence:string){
        this.resourceAuthority(capability);id(actor);
        if(JSON.parse(this.checked(r).request_json).executionMode==="real")throw Error("real reconciliation requires native adapter");
        if(!evidence.trim()) throw new Error("reconciliation evidence required");
        return this.acceptReceipt(r,(a,canonical)=>{
            if(a.state!=="unknown") throw new Error("attempt not unknown");
            this.db.prepare("INSERT INTO reconciliation_notes(project_id,attempt_id,actor,receipt_sha,evidence) VALUES (?,?,?,?,?)")
                .run(r.projectId,a.id,actor,hash(canonical),evidence);
        });
    }
    /** Limited manual adjudication: confirm an already recorded terminal receipt.
     * Ambiguous external identity collisions are deliberately left frozen.
     */
    confirmRecordedReceipt(user:object,resource:object,ref:AttemptIdentity,expectedReceiptSha:string,actor:string,evidence:string){
        this.requireAuthority("user",user);this.resourceAuthority(resource);id(actor);
        if(!evidence.trim()) throw new Error("reconciliation evidence required");
        this.transaction(()=>{
            const a=this.checked(ref),p=ref.projectId;
            if(!a.disputed||!terminal(a.state)||!a.receipt_json||hash(a.receipt_json)!==expectedReceiptSha) throw new Error("receipt not confirmable");
            const conflicts=this.db.prepare("SELECT detail FROM receipt_conflicts WHERE project_id=? AND attempt_id=?").all(p,a.id);
            // V6 may have recorded the collision marker only on the other participant.
            const reciprocal=this.db.prepare("SELECT detail FROM receipt_conflicts WHERE attempt_id<>?").all(a.id).some(r=>{
                try{
                    const d=JSON.parse(String(r.detail));
                    return (d[0]==="external collision"&&d[1]===a.id)||(d[0]==="external named collision"&&d[2]===a.id);
                }catch{return false;}
            });
            if(reciprocal||conflicts.some(r=>String(r.detail).includes('"external collision"')||String(r.detail).startsWith('["external')||String(r.detail).startsWith('["late external')))
                throw new Error("external identity dispute requires further reconciliation");
            this.db.prepare("INSERT INTO reconciliation_notes(project_id,attempt_id,actor,receipt_sha,evidence) VALUES (?,?,?,?,?)").run(p,a.id,actor,expectedReceiptSha,evidence);
            this.db.prepare("UPDATE attempts SET disputed=0 WHERE project_id=? AND id=?").run(p,a.id);
            const t=this.task(p,a.task_id);
            if(!this.disputed(p,t.id)&&t.reason==="receipt_conflict") this.taskState(p,t.id,t.status,"reconciled");
        });
    }
}
