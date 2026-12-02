import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";

export type ShortKind = "scene"|"shot"|"segment"|"plan"|"task"|"take"|"batch";
const prefixes: Record<ShortKind,string>={scene:"SC",shot:"S",segment:"SEG",plan:"R",task:"T",take:"TAKE",batch:"B"};
export const shortLabel=(kind:ShortKind,n:number)=>prefixes[kind]+String(n).padStart(kind==="plan"?1:2,"0");
export function preferredNumber(raw:string,prefix:string):number|null {
    const m=new RegExp("^"+prefix+"([0-9]+)$").exec(raw);
    if(!m)return null;
    const n=Number(m[1]);return Number.isSafeInteger(n)&&n>0&&n<=2147483647&&raw===prefix+String(n).padStart(prefix==="R"?1:2,"0")?n:null;
}
export function allocateShort(db:DatabaseSync,p:string,kind:ShortKind,scope:string,key:string,preferred:number|null=null){
    const prior=db.prepare("SELECT ordinal FROM business_ids WHERE project_id=? AND kind=? AND scope=? AND target_id=?").get(p,kind,scope,key);
    if(prior)return Number(prior.ordinal);
    const free=preferred!==null&&!db.prepare("SELECT 1 FROM business_ids WHERE project_id=? AND kind=? AND scope=? AND ordinal=?").get(p,kind,scope,preferred);
    const n=free?preferred:Number(db.prepare("SELECT COALESCE(MAX(ordinal),0)+1 AS n FROM business_ids WHERE project_id=? AND kind=? AND scope=?").get(p,kind,scope)!.n);
    db.prepare("INSERT INTO business_ids VALUES (?,?,?,?,?)").run(p,kind,scope,key,n);
    return n;
}
const trigger=(name:string,table:string,condition:string,kind:ShortKind,scope:string,target:string,preferred?:string)=>`
CREATE TRIGGER bid_${name} AFTER INSERT ON ${table} WHEN ${condition} BEGIN
 INSERT INTO business_ids(project_id,kind,scope,target_id,ordinal)
 VALUES(NEW.project_id,'${kind}',${scope},${target},
 ${preferred? "CASE WHEN "+preferred+" BETWEEN 1 AND 2147483647 AND NOT EXISTS(SELECT 1 FROM business_ids WHERE project_id=NEW.project_id AND kind='"+kind+"' AND scope="+scope+" AND ordinal="+preferred+") THEN "+preferred+" ELSE ":""}
 (SELECT COALESCE(MAX(ordinal),0)+1 FROM business_ids WHERE project_id=NEW.project_id AND kind='${kind}' AND scope=${scope})${preferred?" END":""});
END;`;
const numericR="CASE WHEN NEW.revision_id GLOB 'R[1-9]*' AND NEW.revision_id = 'R'||CAST(substr(NEW.revision_id,2) AS INTEGER) THEN CAST(substr(NEW.revision_id,2) AS INTEGER) ELSE NULL END";
export const shortSchema=`
CREATE TABLE business_ids(
 project_id TEXT NOT NULL REFERENCES projects(id), kind TEXT NOT NULL CHECK(kind IN ('scene','shot','segment','plan','task','take','batch')),
 scope TEXT NOT NULL, target_id TEXT NOT NULL, ordinal INTEGER NOT NULL CHECK(ordinal BETWEEN 1 AND 2147483647),
 PRIMARY KEY(project_id,kind,scope,target_id), UNIQUE(project_id,kind,scope,ordinal)
) STRICT;
CREATE TRIGGER bid_no_update BEFORE UPDATE ON business_ids BEGIN SELECT RAISE(ABORT,'immutable business identity'); END;
CREATE TRIGGER bid_no_delete BEFORE DELETE ON business_ids BEGIN SELECT RAISE(ABORT,'immutable business identity'); END;
`+trigger("scene","objects","NEW.kind='scene'","scene","''","NEW.id")
+trigger("segment","objects","NEW.kind='segment'","segment","NEW.parent_id","NEW.id")
+trigger("task","tasks","1","task","''","NEW.id")
+trigger("batch","generation_batches","1","batch","''","NEW.id")
+trigger("plan","plan_revisions","1","plan","NEW.object_id","NEW.version_id",numericR)
+trigger("take","task_artifacts","NEW.kind='take' AND NEW.version_id IS NOT NULL AND NEW.simulated=0","take","''","NEW.attempt_id")
+"PRAGMA user_version=10;";
export function backfillShort(db:DatabaseSync, readPlan:(p:string,o:string,v:string)=>Buffer){
    const rows=(sql:string)=>db.prepare(sql).all();
    const objects=rows("SELECT * FROM objects ORDER BY project_id,kind,id");
    for(const o of objects)if(o.kind==="scene"||o.kind==="segment")
        allocateShort(db,String(o.project_id),o.kind,o.kind==="scene"?"":String(o.parent_id),String(o.id));
    const plans=rows("SELECT r.* FROM plan_revisions r JOIN publications p ON p.project_id=r.project_id AND p.object_id=r.object_id AND p.version_id=r.version_id ORDER BY p.seq");
    if(plans.length!==Number(db.prepare("SELECT count(*) n FROM plan_revisions").get()!.n))throw Error("incomplete plan publications");
    // Reserve existing numeric revisions before allocating aliases for legacy revisions.
    for(const r of [...plans.filter(r=>preferredNumber(String(r.revision_id),"R")!==null),...plans.filter(r=>preferredNumber(String(r.revision_id),"R")===null)])
        allocateShort(db,String(r.project_id),"plan",String(r.object_id),String(r.version_id),preferredNumber(String(r.revision_id),"R"));
    const shots=new Map<string,{p:string;s:string;id:string;local:string}>();
    for(const r of plans){
        const p=String(r.project_id),s=String(r.object_id);
        const raw=JSON.parse(readPlan(p,s,String(r.version_id)).toString("utf8"));
        if(!Array.isArray(raw.plan?.shots))throw Error("missing formal shot inventory");
        for(const shot of raw.plan.shots){
            if(typeof shot.id!=="string")throw Error("invalid formal shot identity");
            const key="shot-"+createHash("sha256").update(JSON.stringify([s,shot.id])).digest("hex").slice(0,40);
            const object=db.prepare("SELECT kind,parent_id FROM objects WHERE project_id=? AND id=?").get(p,key);
            if(!object)continue; // GateStore plans without projections are valid historical data.
            if(object.kind!=="shot"||object.parent_id!==s)throw Error("shot identity mismatch");
            shots.set(JSON.stringify([p,key]),{p,s,id:key,local:shot.id});
        }
    }
    for(const shot of [...shots.values()].sort((a,b)=>Number(preferredNumber(b.local,"S")!==null)-Number(preferredNumber(a.local,"S")!==null)))
        allocateShort(db,shot.p,"shot",shot.s,shot.id,preferredNumber(shot.local,"S"));
    for(const o of objects)if(o.kind==="shot")allocateShort(db,String(o.project_id),"shot",String(o.parent_id),String(o.id),preferredNumber(String(o.id),"S"));
    for(const t of rows("SELECT project_id,id FROM tasks ORDER BY project_id,id"))allocateShort(db,String(t.project_id),"task","",String(t.id));
    for(const b of rows("SELECT project_id,id FROM generation_batches ORDER BY project_id,id"))allocateShort(db,String(b.project_id),"batch","",String(b.id));
    for(const t of rows("SELECT a.project_id,a.attempt_id FROM task_artifacts a JOIN publications p ON p.project_id=a.project_id AND p.object_id=a.object_id AND p.version_id=a.version_id WHERE a.kind='take' AND a.simulated=0 ORDER BY p.seq"))
        allocateShort(db,String(t.project_id),"take","",String(t.attempt_id));
}

