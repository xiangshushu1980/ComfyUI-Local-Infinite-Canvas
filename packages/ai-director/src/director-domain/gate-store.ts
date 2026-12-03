import { spawnSync } from "node:child_process";
import { TextDecoder, isDeepStrictEqual } from "node:util";
import { TaskStore } from "./task-store.js";
import { id } from "./store.js";
import type { EntityCommit, VersionRef } from "./store.js";

type PlanTarget={planId:string;revisionId:string;planContentSha256:string;hashRule:string};
type PlanIdentity={target:PlanTarget;sceneId:string};
export type CheckAssessment={id:string;gate:"intentA"|"shotB";member:string;result:string};
export type DecisionInput={id:string;gate:"intentA"|"shotB";verdict:string;checkIds:string[];rationale?:string;acceptedRisks?:unknown[]};
type ReviewItem={id:string;targetRefs:string[]};
type ReviewRecords={checks:ReviewItem[];risks:ReviewItem[];target:PlanTarget};
export type GateResult={intentA?:boolean;shotB?:boolean;wholePlan:boolean;reason?:string};
export type Authority={user:object;reviewer:object};
export type AdapterConfig={python:string;script:string};
const utf8=new TextDecoder("utf-8",{fatal:true});

/** Trusted in-process service wiring only. I2 must supply real authenticated user/reviewer
 * handlers; an Agent or HTTP payload never receives the capability objects or raw store.
 * No GPU permissions are granted by this class.
 */
export class GateStore extends TaskStore {
    #authority:Authority;
    #adapter:AdapterConfig;
    constructor(root:string,authority:Authority,adapter:AdapterConfig,options:{readOnly?:boolean}={}){
        if(!authority.user||!authority.reviewer||authority.user===authority.reviewer) throw new Error("distinct authority required");
        super(root,options);
        this.#authority={...authority};this.#adapter={...adapter};
    }
    protected requireAuthority(kind:keyof Authority,capability:object){
        if(capability!==this.#authority[kind]) throw new Error("untrusted "+kind+" authority");
    }
    protected call<T>(raw:string,op:string,extra:Record<string,unknown>={}):T{
        const proc=spawnSync(this.#adapter.python,[this.#adapter.script],{
            input:JSON.stringify({...extra,raw,op}),encoding:"utf8",timeout:15000,maxBuffer:8*1024*1024
        });
        if(proc.error||proc.status!==0) throw new Error("WAR-35 validator unavailable");
        const result=JSON.parse(proc.stdout);
        if(result.ok!==true) throw new Error("WAR-35: "+String(result.error));
        return result.value as T;
    }
    /** Explicit user submission. Plan is stored exactly once as the scene version, not a second authority. */
    savePlan(capability:object,command:EntityCommit){
        return this.savePlanWithOptions(capability,command);
    }
    protected savePlanWithOptions(capability:object,command:EntityCommit,options?:{
        discriminator:string; before?:()=>void; equivalent?:(old:Buffer)=>boolean; after?:(versionId:string)=>void
    }){
        this.requireAuthority("user",capability);
        const content=Buffer.from(command.content);
        const info=this.call<PlanIdentity>(utf8.decode(content),"plan");
        if(info.sceneId!==command.objectId) throw new Error("plan scene mismatch");
        return this.saveVersion({...command,content},"scene",versionId=>{
            const prior=this.db.prepare("SELECT plan_id FROM plan_revisions WHERE project_id=? AND object_id=? LIMIT 1").get(command.projectId,command.objectId);
            if(prior&&prior.plan_id!==info.target.planId) throw new Error("plan identity changed");
            if(this.db.prepare("SELECT 1 FROM plan_revisions WHERE project_id=? AND plan_id=? AND object_id<>?").get(command.projectId,info.target.planId,command.objectId))
                throw new Error("plan identity belongs to another scene");
            this.db.prepare("INSERT INTO plan_revisions VALUES (?,?,?,?,?,?)").run(command.projectId,command.objectId,versionId,
                info.target.planId,info.target.revisionId,info.target.planContentSha256);
        },options);
    }
    private currentPlan(ref:VersionRef){
        if(this.current(ref.projectId,ref.objectId)?.versionId!==ref.versionId) throw new Error("stale plan");
        const row=this.db.prepare("SELECT * FROM plan_revisions WHERE project_id=? AND object_id=? AND version_id=?").get(ref.projectId,ref.objectId,ref.versionId);
        if(!row) throw new Error("not a formal plan");
        return utf8.decode(this.readVersion(ref));
    }
    /** Cumulative review inventory. Prior records are immutable; only new members/risks
     * in undecided scope may be added by the same reviewer. Decisions remain version-bound.
     */
    recordReview(capability:object,ref:VersionRef,reviewer:string,assessments:CheckAssessment[],risks:unknown[]){
        this.requireAuthority("reviewer",capability);id(reviewer);
        return this.transaction(()=>{
            const raw=this.currentPlan(ref),records=this.call<ReviewRecords>(raw,"review",{assessments,risks});
            const previous=this.db.prepare("SELECT reviewer,checks_json,risks_json FROM plan_reviews WHERE project_id=? AND object_id=? AND version_id=?").get(ref.projectId,ref.objectId,ref.versionId);
            if(previous){
                if(previous.reviewer!==reviewer)throw Error("reviewer identity conflict");
                const priorChecks=JSON.parse(String(previous.checks_json)) as ReviewItem[];
                const priorRisks=JSON.parse(String(previous.risks_json)) as ReviewItem[];
                // A request is a cumulative snapshot, never a replacement or partial patch.
                // The adapter has already validated member uniqueness, IDs, target and risk shape.
                const additions=(prior:ReviewItem[],next:ReviewItem[])=>{
                    const byId=new Map(next.map(item=>[item.id,item]));
                    if(prior.some(item=>!isDeepStrictEqual(item,byId.get(item.id))))
                        throw Error("review history missing or changed");
                    const ids=new Set(prior.map(item=>item.id));
                    return next.filter(item=>!ids.has(item.id));
                };
                const checks=additions(priorChecks,records.checks),newRisks=additions(priorRisks,records.risks);
                const merged={...records,checks:[...priorChecks,...checks],risks:[...priorRisks,...newRisks]};
                if(!checks.length&&!newRisks.length)return merged;
                const decisions=this.db.prepare("SELECT decision_json FROM plan_decisions WHERE project_id=? AND object_id=? AND version_id=?").all(ref.projectId,ref.objectId,ref.versionId).map(row=>JSON.parse(String(row.decision_json)) as DecisionInput);
                const decided=new Set(decisions.map(d=>d.gate));
                if(decided.size){
                    const plan=JSON.parse(raw).plan;
                    const gates=new Map<string,string>([
                        ...plan.intents.map((x:{id:string})=>["intent:"+x.id,"intentA"]),
                        ...plan.shots.map((x:{id:string})=>["shot:"+x.id,"shotB"])
                    ]);
                    const overlaps=(item:ReviewItem)=>item.targetRefs.some(member=>{
                        const gate=gates.get(member);
                        return gate===undefined||decided.has(gate as DecisionInput["gate"]);
                    });
                    // Even a rejected or incomplete decision locks its scope; no backfilling
                    // a previously issued authorization. Unknown risk scope fails closed.
                    if(checks.some(item=>overlaps(item)||decisions.some(d=>d.checkIds.includes(item.id)))||
                        newRisks.some(overlaps))throw Error("review scope already decided; new Plan revision required");
                }
                this.db.prepare("UPDATE plan_reviews SET checks_json=?,risks_json=? WHERE project_id=? AND object_id=? AND version_id=?")
                    .run(JSON.stringify(merged.checks),JSON.stringify(merged.risks),ref.projectId,ref.objectId,ref.versionId);
                return merged;
            }
            this.db.prepare("INSERT INTO plan_reviews VALUES (?,?,?,?,?,?)").run(ref.projectId,ref.objectId,ref.versionId,reviewer,
                JSON.stringify(records.checks),JSON.stringify(records.risks));
            return records;
        });
    }
    /** Explicit trusted user decision; target and review data cannot be supplied by the caller. */
    recordDecision(capability:object,ref:VersionRef,reviewer:string,input:DecisionInput){
        this.requireAuthority("user",capability);id(reviewer);
        return this.transaction(()=>{
            const raw=this.currentPlan(ref);
            const review=this.db.prepare("SELECT 1 FROM plan_reviews WHERE project_id=? AND object_id=? AND version_id=?").get(ref.projectId,ref.objectId,ref.versionId);
            if(!review) throw new Error("review missing");
            const decision=this.call<{id:string}>(raw,"decision",{decision:input});
            const previous=this.db.prepare("SELECT reviewer,decision_json FROM plan_decisions WHERE project_id=? AND object_id=? AND version_id=? AND id=?").get(ref.projectId,ref.objectId,ref.versionId,decision.id);
            if(previous){
                if(previous.reviewer!==reviewer||previous.decision_json!==JSON.stringify(decision))throw Error("decision identity conflict");
                return decision;
            }
            this.db.prepare("INSERT INTO plan_decisions VALUES (?,?,?,?,?,?)").run(ref.projectId,ref.objectId,ref.versionId,decision.id,reviewer,JSON.stringify(decision));
            return decision;
        });
    }
    gate(ref:VersionRef):GateResult {
        try{return this.transaction(()=>this.evaluateGate(ref));}catch(e){return {wholePlan:false,reason:e instanceof Error?e.message:String(e)};}
    }
    protected evaluateGate(ref:VersionRef):GateResult {
        const raw=this.currentPlan(ref);
        const provenance=this.versionProvenanceReason(ref.projectId,ref);
        if(provenance) return {wholePlan:false,reason:provenance};
        const review=this.db.prepare("SELECT * FROM plan_reviews WHERE project_id=? AND object_id=? AND version_id=?").get(ref.projectId,ref.objectId,ref.versionId);
        if(!review) return {wholePlan:false,reason:"review missing"};
        const decisions=this.db.prepare("SELECT decision_json FROM plan_decisions WHERE project_id=? AND object_id=? AND version_id=? ORDER BY id").all(ref.projectId,ref.objectId,ref.versionId);
        return this.call<GateResult>(raw,"evaluate",{checks:JSON.parse(String(review.checks_json)),risks:JSON.parse(String(review.risks_json)),
            decisions:decisions.map(d=>JSON.parse(String(d.decision_json)))});
    }
}
