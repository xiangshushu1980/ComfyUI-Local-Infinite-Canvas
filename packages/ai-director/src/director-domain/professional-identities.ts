// ADC: independent uint32 counters per project/type. Only call within the domain write transaction.
import type {DatabaseSync} from "node:sqlite";
import type {ScriptCandidate} from "./script-knowledge.js";
import {mapScriptDetailRefs} from "./script-narrative-details.js";
export const professionalIdentitySchema=`
CREATE TABLE IF NOT EXISTS professional_identity_counters (
 project_id TEXT NOT NULL REFERENCES projects(id), kind TEXT NOT NULL,
 last_id INTEGER NOT NULL CHECK(last_id BETWEEN 0 AND 4294967295),
 PRIMARY KEY(project_id,kind)
) STRICT;
PRAGMA user_version=14;
`;
export const UINT32_MAX=4294967295;
export const prefixes={chapters:"CH",scenes:"SC",events:"EV",reveal:"RV",gaps:"GP",analysis:"AN"} as const;
export type ScriptCollection=keyof typeof prefixes;
export function reserveProfessionalId(db:DatabaseSync,projectId:string,kind:string,last:number){
 if(!Number.isInteger(last)||last<0||last>UINT32_MAX)throw Error("invalid professional identity");
 db.prepare("INSERT INTO professional_identity_counters VALUES (?,?,?) ON CONFLICT(project_id,kind) DO UPDATE SET last_id=max(last_id,excluded.last_id)").run(projectId,kind,last);
}
export function allocateProfessionalId(db:DatabaseSync,projectId:string,kind:string){
 const current=Number(db.prepare("SELECT last_id FROM professional_identity_counters WHERE project_id=? AND kind=?").get(projectId,kind)?.last_id??0);
 if(current>=UINT32_MAX)throw Error("professional identity exhausted");
 reserveProfessionalId(db,projectId,kind,current+1);
 return current+1;
}
export function seedScriptIdentities(db:DatabaseSync,projectId:string,c:ScriptCandidate){
 for(const kind of Object.keys(prefixes) as ScriptCollection[]){
  for(const item of c[kind]){
   const m=new RegExp("^"+prefixes[kind]+"([1-9][0-9]*)$").exec(item.ref);
   if(m&&Number(m[1])<=UINT32_MAX)reserveProfessionalId(db,projectId,kind,Number(m[1]));
  }
 }
}
export function assignScriptIdentities(c:ScriptCandidate,parent:ScriptCandidate|null,allocate:(kind:ScriptCollection)=>number){
 const next=structuredClone(c),mapping=new Map<string,string>();
 for(const kind of Object.keys(prefixes) as ScriptCollection[]){
  const existing=new Set(parent?.[kind].map(x=>x.ref)??[]);
  for(const item of next[kind]){
   const input=item.ref;
   if(existing.has(input)){
    const old=parent![kind].find(x=>x.ref===input)!;
    if(JSON.stringify(old.derivedFrom??[])!==JSON.stringify(item.derivedFrom??[]))throw Error("existing lineage is immutable");
    mapping.set(input,input);continue;
   }
   if(item.derivedFrom&&(new Set(item.derivedFrom).size!==item.derivedFrom.length||item.derivedFrom.some(r=>!existing.has(r))))throw Error("lineage requires distinct parent objects of the same type");
   // First publication: every validated ref is a local alias, even if it looks like a formal number.
   // Revisions: existing numbers are preserved only from the exact parent; new refs use New aliases.
   if(parent!==null&&!/^New[A-Za-z0-9.]+$/.test(input))throw Error("new professional object requires New alias: "+input);
   item.ref=prefixes[kind]+allocate(kind);
   mapping.set(input,item.ref);
  }
 }
 const ref=(r:string)=>{const n=mapping.get(r);if(!n)throw Error("unmapped professional reference");return n;};
 for(const ch of next.chapters)ch.scenes=ch.scenes.map(ref);
 for(const sc of next.scenes)sc.chapter=ref(sc.chapter);
 for(const ev of next.events){ev.scene=ref(ev.scene);ev.causes=ev.causes.map(ref);}
 for(const rv of next.reveal)rv.scene=ref(rv.scene);
 if(next.coverage){next.coverage.targetChapters=next.coverage.targetChapters.map(ref);for(const ch of next.coverage.chapters)ch.ref=ref(ch.ref);}
 mapScriptDetailRefs(next,ref);
 return next;
}

export function validateScriptIdentityInputs(c:ScriptCandidate,parent:ScriptCandidate|null){
 for(const kind of Object.keys(prefixes) as ScriptCollection[]){
  const existing=new Set(parent?.[kind].map(x=>x.ref)??[]);
  for(const item of c[kind]){
   if(!existing.has(item.ref)){
    if(parent!==null&&!/^New[A-Za-z0-9.]+$/.test(item.ref))throw Error("new professional object requires New alias: "+item.ref);
    if(item.derivedFrom&&(new Set(item.derivedFrom).size!==item.derivedFrom.length||item.derivedFrom.some(r=>!existing.has(r))))throw Error("lineage requires distinct parent objects of the same type");
   }else if(JSON.stringify(parent![kind].find(x=>x.ref===item.ref)!.derivedFrom??[])!==JSON.stringify(item.derivedFrom??[]))throw Error("existing lineage is immutable");
  }
 }
}
