import {DirectorLoopLock} from "./director-loop-lock.js";
import {DatabaseSync} from "node:sqlite";
import {realpathSync,lstatSync,readFileSync} from "node:fs";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {StoryRegistry} from "./story-registry.js";
import {validatePublicationHistory} from "./business-evidence-schema.js";
type Root={story:string;workspace:string};
type Binding={projectId:string;canvasId:string};
const sha=(x:Buffer|string)=>createHash("sha256").update(x).digest("hex");
function checkedFile(p:string){
 if(realpathSync(p)!==p||!lstatSync(p).isFile())throw Error("noncanonical recovery file");
 return p;
}
// Offline operator preflight, not a live service or an automatic restore mechanism.
// Both roots must be stopped. Current authority must be independently trusted and
// must not be rolled back together with the candidate.
function inventory(root:Root,b:Binding){
 const story=realpathSync(root.story),workspace=realpathSync(root.workspace);
 const file=checkedFile(join(story,"domain.sqlite"));
 const registry=new StoryRegistry(workspace);
 const entry=registry.read(b.projectId,b.canvasId);
 const registryRaw=readFileSync(checkedFile(join(workspace,"stories.json")));
 const d=new DatabaseSync(file,{readOnly:true});
 try{
  d.exec("PRAGMA query_only=ON; BEGIN");
  if(d.prepare("PRAGMA user_version").get()?.user_version!==19)throw Error("recovery requires migrated V19 candidate; older schemas must remain isolated");
  if(d.prepare("PRAGMA quick_check").get()?.quick_check!=="ok"||d.prepare("PRAGMA foreign_key_check").all().length)throw Error("recovery database integrity mismatch");
  const projects=d.prepare("SELECT id,canvas_id FROM projects ORDER BY id").all();
  if(projects.length!==1||projects[0].id!==b.projectId||projects[0].canvas_id!==b.canvasId)throw Error("recovery binding mismatch");
  validatePublicationHistory(d);
  // Exact identities, not mutable status. A superseded or removed object remains
  // part of this history. Include underlying version/attempt identities and
  // digests so a conflicting ordinal cannot silently be accepted.
  const queries={
   business:"SELECT project_id,kind,scope,target_id,ordinal FROM business_ids ORDER BY project_id,kind,scope,ordinal",
   recycleItems:"SELECT * FROM recycle_items ORDER BY project_id,kind,ref",
   professionalCounters:"SELECT * FROM professional_identity_counters ORDER BY project_id,kind",
   scriptSources:"SELECT * FROM script_sources ORDER BY project_id,ordinal",
   scriptSourceDirectories:"SELECT * FROM script_source_directories ORDER BY project_id,ordinal",
   scriptCandidates:"SELECT * FROM script_candidates ORDER BY project_id,ordinal",
   scriptObjectRevisions:"SELECT * FROM script_object_revisions ORDER BY project_id,object_ref,revision",
   knowledgeDocuments:"SELECT * FROM knowledge_documents ORDER BY project_id,id",
   knowledgeDocumentVersions:"SELECT * FROM knowledge_document_versions ORDER BY project_id,document_id,ordinal",
   knowledgeDocumentCommands:"SELECT * FROM knowledge_document_commands ORDER BY project_id,command_id",
   professionalWorkVersions:"SELECT * FROM professional_work_versions ORDER BY project_id,document_id,ordinal",
   creativeDecisions:"SELECT * FROM creative_decisions ORDER BY project_id,ordinal",
   blocking:"SELECT * FROM blocking_ids ORDER BY project_id,ordinal",
   objects:"SELECT project_id,id,kind,parent_id FROM objects ORDER BY project_id,id",
   versions:"SELECT * FROM versions ORDER BY project_id,object_id,id",
   publications:"SELECT * FROM publications ORDER BY seq",
   plans:"SELECT * FROM plan_revisions ORDER BY project_id,object_id,version_id",
   tasks:"SELECT project_id,id,process_id,task_key FROM tasks ORDER BY project_id,id",
   attempts:"SELECT project_id,id,task_id,ordinal,request_id,request_sha FROM attempts ORDER BY project_id,task_id,ordinal",
   batches:"SELECT project_id,id,task_id,manifest_sha FROM generation_batches ORDER BY project_id,id",
   artifacts:"SELECT project_id,attempt_id,object_id,kind,sha256,version_id,simulated FROM task_artifacts ORDER BY project_id,attempt_id",
   submissions:"SELECT * FROM submissions ORDER BY project_id,command_id",
   choices:"SELECT * FROM take_choices ORDER BY project_id,command_id",
   assessments:"SELECT project_id,attempt_id,kind,media_sha,command_id,verdict FROM take_assessments ORDER BY project_id,attempt_id,kind"
  };
  const histories=Object.fromEntries(Object.entries(queries).map(([k,q])=>[k,d.prepare(q).all()]));
  d.exec("COMMIT");
  // Same workspace inventory must be quiescent while inspected.
  if(!registryRaw.equals(readFileSync(checkedFile(join(workspace,"stories.json")))))throw Error("registry changed during recovery verification");
  return {story,workspace,entry,registrySha:sha(registryRaw),histories};
 }finally{d.close()}
}
function verify(current:Root,candidate:Root,binding:Binding){
 const a=inventory(current,binding),b=inventory(candidate,binding);
 if(a.story===b.story||a.workspace===b.workspace)throw Error("recovery candidate must be independently staged");
 const differences:string[]=[];
 if(a.registrySha!==b.registrySha)differences.push("workspace registry history differs");
 for(const [k,rows] of Object.entries(a.histories)){
  if(JSON.stringify(rows)!==JSON.stringify(b.histories[k]))differences.push(k+" identity history differs");
 }
 if(differences.length)throw Error("original identity continuation refused: "+differences.join("; "));
 return {binding,storyShortId:"ST"+String(a.entry.ordinal).padStart(2,"0"),registrySha256:a.registrySha,historySha256:sha(JSON.stringify(a.histories)),counts:Object.fromEntries(Object.entries(a.histories).map(([k,v])=>[k,v.length])),identityHistoryMatches:true,observationOnly:true};
}


function withStoryLocks<T>(roots:string[],fn:(locks:DirectorLoopLock[])=>T):T{
 const canonical=roots.map(r=>realpathSync(r));
 if(new Set(canonical).size!==canonical.length)throw Error("recovery candidate must be independently staged");
 const locks:DirectorLoopLock[]=[];
 try{for(const root of canonical.sort())locks.push(new DirectorLoopLock(root));return fn(locks);}
 finally{for(const lock of locks.reverse())lock.close();}
}
export function verifyIdentityRestore(current:Root,candidate:Root,binding:Binding){
 return withStoryLocks([current.story,candidate.story],()=>verify(current,candidate,binding));
}

/** Explicit stopped-root transfer. Locks serialize against runtime startup; registry
 * compare-and-swap rejects changes between verification and atomic commit. */
export function transferIdentityRestore(current:Root,candidate:Root,binding:Binding){
 const oldRoot=realpathSync(current.story),newRoot=realpathSync(candidate.story);
 const workspace=realpathSync(current.workspace),candidateWorkspace=realpathSync(candidate.workspace);
 if(oldRoot===newRoot||workspace===candidateWorkspace)throw Error("recovery candidate must be independently staged");
 const registry=new StoryRegistry(workspace);
 registry.assertAuthority(binding.projectId,binding.canvasId,oldRoot);
 return withStoryLocks([oldRoot,newRoot],locks=>{
  // Re-check while both roots are locked. The candidate registry is a copy of the
  // original ledger, not an independently rebound workspace.
  registry.assertAuthority(binding.projectId,binding.canvasId,oldRoot);
  const proof=verify({story:oldRoot,workspace},{story:newRoot,workspace:candidateWorkspace},binding);
  const entry=registry.commitVerifiedTransfer(binding.projectId,binding.canvasId,oldRoot,newRoot,proof.registrySha256,locks.find(l=>l.root===oldRoot)!,locks.find(l=>l.root===newRoot)!);
  return {...proof,observationOnly:false,authorityTransferred:true,storyShortId:"ST"+String(entry.ordinal).padStart(2,"0")};
 });
}
