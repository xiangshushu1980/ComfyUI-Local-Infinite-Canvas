import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, openSync, writeFileSync, fsyncSync, closeSync, linkSync, unlinkSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { realpathSync, constants, fstatSync, lstatSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { recycleSchema } from "./recycle-schema.js";
import { taskSchema } from "./task-schema.js";
import { gateSchema } from "./gate-schema.js";
import { authSchema } from "./auth-schema.js";
import { revisionSchema } from "./revision-schema.js";
import { artifactSchema } from "./artifact-schema.js";
import { realResourceSchema } from "./real-resource-schema.js";
import { takeReviewSchema } from "./take-review-schema.js";
import { conflictScopeSchema } from "./conflict-scope-schema.js";
import { shortSchema,backfillShort,allocateShort,preferredNumber } from "./business-schema.js";
import { resolveShort,type ShortScope,type ShortResult } from "./business-resolver.js";
import { evidenceSchema,validatePublicationHistory } from "./business-evidence-schema.js";
import { evidence,registerBlocking } from "./business-evidence.js";
import {scriptSource,validateScriptCandidate,scriptObjectView,type ScriptSource,type ScriptCandidate} from "./script-knowledge.js";
import {professionalIdentitySchema,allocateProfessionalId,assignScriptIdentities,seedScriptIdentities,reserveProfessionalId} from "./professional-identities.js";
import {scriptObjectRevisionSchema,recordScriptObjectRevisions,listScriptObjectRevisions,scriptObjectHistory,readScriptObjectRevision,verifyScriptObjectRevision} from "./script-object-revisions.js";
import {scriptKnowledgeSchema,scriptSourceVersionsSchema,scriptSourceDirectorySchema} from "./script-knowledge-schema.js";
import {buildScriptDirectory,readScriptRange,type ChapterInput,type ScriptDirectory} from "./script-source-directory.js";
import {knowledgeDocumentSchema,professionalWorkSchema,creativeDecisionSchema,creativeDecisionInput,documentCommit,workCommit,knowledgeRef,knowledgeRole,type CreativeDecisionInput,type DocumentCommit,type WorkCommit,type KnowledgeRole} from "./knowledge-documents.js";

export type ObjectKind = "entity" | "scene" | "shot" | "segment" | "take";
export type VersionRef = { projectId: string; objectId: string; versionId: string };
export type BlobRef = { sha256: string; bytes: number };
export type SqlRow = Record<string, unknown>;
export const hash = (b: Uint8Array | string) => createHash("sha256").update(b).digest("hex");
export function id(value: string) {
    if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) throw new Error("invalid identity");
    return value;
}
const validDigest = (value: string) => /^[a-f0-9]{64}$/.test(value);
const parents: Record<ObjectKind, ObjectKind | null> = { entity: null, scene: null, shot: "scene", segment: "scene", take: "segment" };
const schema = `
CREATE TABLE projects (
 id TEXT PRIMARY KEY, canvas_id TEXT NOT NULL UNIQUE CHECK(id <> canvas_id)
) STRICT;
CREATE TABLE objects (
 project_id TEXT NOT NULL REFERENCES projects(id), id TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('entity','scene','shot','segment','take')),
 parent_id TEXT, current_version TEXT,
 PRIMARY KEY(project_id,id),
 FOREIGN KEY(project_id,parent_id) REFERENCES objects(project_id,id),
 FOREIGN KEY(project_id,id,current_version) REFERENCES versions(project_id,object_id,id)
) STRICT;
CREATE TABLE blobs (
 sha256 TEXT PRIMARY KEY, bytes INTEGER NOT NULL CHECK(bytes >= 0)
) STRICT;
CREATE TABLE versions (
 project_id TEXT NOT NULL, object_id TEXT NOT NULL, id TEXT NOT NULL,
 parent_id TEXT, sha256 TEXT NOT NULL REFERENCES blobs(sha256),
 PRIMARY KEY(project_id,object_id,id),
 FOREIGN KEY(project_id,object_id) REFERENCES objects(project_id,id),
 FOREIGN KEY(project_id,object_id,parent_id) REFERENCES versions(project_id,object_id,id)
) STRICT;
CREATE TABLE publications (
 seq INTEGER PRIMARY KEY, project_id TEXT NOT NULL, object_id TEXT NOT NULL, version_id TEXT NOT NULL,
 UNIQUE(project_id,object_id,version_id),
 FOREIGN KEY(project_id,object_id,version_id) REFERENCES versions(project_id,object_id,id)
) STRICT;
CREATE TABLE submissions (
 project_id TEXT NOT NULL REFERENCES projects(id), command_id TEXT NOT NULL, digest TEXT NOT NULL,
 object_id TEXT NOT NULL, version_id TEXT NOT NULL, changed INTEGER NOT NULL CHECK(changed IN (0,1)),
 PRIMARY KEY(project_id,command_id),
 FOREIGN KEY(project_id,object_id,version_id) REFERENCES versions(project_id,object_id,id)
) STRICT;
PRAGMA user_version=1;
`;

/** Server-owned local files. No paths or storage keys supplied by clients. */
export class ProjectBlobStore {
    private readonly directory: string;
    constructor(root: string, private readonly readOnly=false) {
        if(!readOnly)mkdirSync(root,{recursive:true});
        this.directory = join(realpathSync(root), "blobs");
        if(!readOnly)mkdirSync(this.directory, { recursive: true });
        if(realpathSync(this.directory)!==this.directory)throw Error("blob directory path mismatch");
    }
    private path(digest: string) {
        if (!validDigest(digest)) throw new Error("invalid digest");
        return join(this.directory, digest);
    }
    read(ref: BlobRef): Buffer {
        const path=this.path(ref.sha256);
        if(realpathSync(path)!==path||!lstatSync(path).isFile())throw Error("blob path mismatch");
        const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW);
        let data:Buffer;try{if(!fstatSync(fd).isFile())throw Error("blob path mismatch");data=readFileSync(fd);}finally{closeSync(fd);}
        if (data.length !== ref.bytes || hash(data) !== ref.sha256) throw new Error("blob integrity mismatch");
        return data;
    }
    put(input: Uint8Array): BlobRef {
        if(this.readOnly)throw Error("read-only Story blob store");
        const data = Buffer.from(input);
        const ref = { sha256: hash(data), bytes: data.length };
        const final = this.path(ref.sha256);
        const stage = join(this.directory, ".stage-" + randomUUID());
        const fd = openSync(stage, "wx", 0o600);
        try {
            try { writeFileSync(fd, data); fsyncSync(fd); } finally { closeSync(fd); }
            try { linkSync(stage, final); } catch (e) {
                if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
            }
            this.read(ref);
            const dir = openSync(this.directory, "r");
            try { fsyncSync(dir); } finally { closeSync(dir); }
        } finally { unlinkSync(stage); }
        return ref;
    }
}

export type EntityCommit = {
    projectId: string; canvasId: string; objectId: string; commandId: string;
    expectedParent: string | null; content: Uint8Array;
};
export type CommitResult = { versionId: string; changed: boolean };

/** Internal service boundary; never expose directly as an untrusted HTTP handler.
 * I1a only permits explicit user Entity saves. No Gate or Attempt authority yet.
 */
export class DomainStore {
    protected readonly db: DatabaseSync;
    readonly blobs: ProjectBlobStore;
    protected readonly evidenceRoot:string;
    private readonly readOnly: boolean;
    constructor(root: string, options: {readOnly?: boolean} = {}) {
        this.readOnly = options.readOnly === true;
        if (!this.readOnly) mkdirSync(root, { recursive: true });
        this.evidenceRoot=realpathSync(root);
        this.blobs = new ProjectBlobStore(root,this.readOnly);
        this.db = new DatabaseSync(join(root, "domain.sqlite"), {readOnly:this.readOnly});
        try {
            if (this.readOnly) {
                this.db.exec("PRAGMA query_only=ON; PRAGMA busy_timeout=5000;");
                if (Number(this.db.prepare("PRAGMA user_version").get()?.user_version)!==19) throw Error("read-only Story requires current schema");
                return;
            }
            this.db.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;");
            this.transaction(() => {
                const version = Number(this.db.prepare("PRAGMA user_version").get()?.user_version);
                if (version === 0) this.db.exec(schema);
                if (version === 0 || version === 1) this.db.exec(taskSchema);
                if (version >= 0 && version <= 2) this.db.exec(gateSchema);
                if (version >= 0 && version <= 3) this.db.exec(authSchema);
                if (version >= 0 && version <= 4) this.db.exec(revisionSchema);
                if (version >= 0 && version <= 5) this.db.exec(artifactSchema);
                if (version >= 0 && version <= 6) this.db.exec(conflictScopeSchema);
                if (version >= 0 && version <= 7) this.db.exec(takeReviewSchema);
                if (version >= 0 && version <= 8) this.db.exec(realResourceSchema);
                else if (version !== 9 && version !== 10 && version !== 11 && version !== 12 && version !== 13 && version !== 14 && version !== 15 && version !== 16 && version !== 17 && version !== 18 && version !== 19) throw new Error("unsupported domain schema version");
                if (version >= 0 && version <= 9) {
                    this.db.exec(shortSchema);
                    backfillShort(this.db,(projectId,objectId,versionId)=>this.readVersion({projectId,objectId,versionId}));
                }
                if(version>=0&&version<=10){validatePublicationHistory(this.db);this.db.exec(evidenceSchema);}
                if(version>=0&&version<=11)this.db.exec(scriptKnowledgeSchema);
                if(version>=0&&version<=12)this.db.exec(knowledgeDocumentSchema);
                if(version>=0&&version<=13)this.db.exec(professionalIdentitySchema);
                if(version>=0&&version<=14)this.db.exec(recycleSchema);
                if(version>=0&&version<=15)this.db.exec(professionalWorkSchema);
                if(version>=0&&version<=16)this.db.exec(creativeDecisionSchema);
                if(version>=0&&version<=17)this.db.exec(scriptObjectRevisionSchema);
            });
            if(Number(this.db.prepare("PRAGMA user_version").get()?.user_version)===18){
                this.db.exec("PRAGMA foreign_keys=OFF");
                try{
                    this.transaction(()=>{
                        // Recheck under the write lock (another opener may have migrated).
                        if(Number(this.db.prepare("PRAGMA user_version").get()?.user_version)===19)return;
                        if(!this.db.prepare("PRAGMA table_info(script_sources)").all().some(r=>r.name==="ordinal"))this.db.exec(scriptSourceVersionsSchema);
                        this.db.exec(scriptSourceDirectorySchema);
                        if(this.db.prepare("PRAGMA foreign_key_check").all().length)throw Error("source version migration foreign key mismatch");
                    });
                }finally{this.db.exec("PRAGMA foreign_keys=ON");}
            }
        } catch (e) { this.db.close(); throw e; }
    }
    close() { this.db.close(); }
    resolveBusiness(scope:ShortScope,ref:string,expected?:ShortResult["kind"]){
        return this.transaction(()=>this.resolveBusinessInTransaction(scope,ref,expected));
    }
    protected resolveBusinessInTransaction(scope:ShortScope,ref:string,expected?:ShortResult["kind"]){
            const r=resolveShort(this.db,scope,ref,expected);
            if(r.objectId&&r.versionId){const bytes=this.readVersion({projectId:r.projectId,objectId:r.objectId,versionId:r.versionId});if(r.kind!=="plan"&&r.sha256&&hash(bytes)!==r.sha256)throw Error("short version SHA mismatch");}
            return r;
    }
    registerBlockingEvidence(scope:ShortScope,attemptId:string){
        return this.transaction(()=>this.registerBlockingInTransaction(scope,attemptId));
    }
    protected registerBlockingInTransaction(scope:ShortScope,attemptId:string){
        return registerBlocking(this.db,this.evidenceRoot,scope,attemptId,ref=>this.readVersion(ref));
    }
    inspectBusinessEvidence(scope:ShortScope,ref:string){
        return this.transaction(()=>evidence(this.db,this.evidenceRoot,scope,ref,v=>this.readVersion(v)));
    }
    protected transaction<T>(fn: () => T): T {
        this.db.exec(this.readOnly ? "BEGIN" : "BEGIN IMMEDIATE");
        try { const value = fn(); this.db.exec("COMMIT"); return value; }
        catch (e) { this.db.exec("ROLLBACK"); throw e; }
    }
    createProject(projectId: string, canvasId: string) {
        this.db.prepare("INSERT INTO projects(id,canvas_id) VALUES (?,?)").run(id(projectId), id(canvasId));
    }
    protected binding(projectId: string, canvasId: string) {
        if (!this.db.prepare("SELECT id FROM projects WHERE id=? AND canvas_id=?").get(id(projectId), id(canvasId)))
            throw new Error("project/canvas mismatch");
    }
    protected object(projectId: string, objectId: string): SqlRow {
        const row = this.db.prepare("SELECT * FROM objects WHERE project_id=? AND id=?").get(id(projectId), id(objectId));
        if (!row) throw new Error("object not found in project");
        return row;
    }
    createObject(projectId: string, canvasId: string, objectId: string, kind: ObjectKind, parentId: string | null = null) {
        this.transaction(() => {
            this.binding(projectId, canvasId);
            if (!Object.hasOwn(parents, kind)) throw new Error("invalid object kind");
            const expected = parents[kind];
            if (expected === null ? parentId !== null : !parentId || this.object(projectId, parentId).kind !== expected)
                throw new Error("invalid object parent");
            this.db.prepare("INSERT INTO objects(project_id,id,kind,parent_id) VALUES (?,?,?,?)")
                .run(projectId, id(objectId), kind, parentId);
            if(kind==="shot") allocateShort(this.db,projectId,"shot",parentId!,objectId,preferredNumber(objectId,"S"));
        });
    }
    current(projectId: string, objectId: string): VersionRef | null {
        const versionId = this.object(projectId, objectId).current_version;
        return typeof versionId === "string" ? { projectId, objectId, versionId } : null;
    }
    readVersion(ref: VersionRef): Buffer {
        const row = this.db.prepare(`SELECT b.sha256,b.bytes FROM versions v JOIN blobs b ON b.sha256=v.sha256
            WHERE v.project_id=? AND v.object_id=? AND v.id=?`).get(id(ref.projectId), id(ref.objectId), id(ref.versionId));
        if (!row) throw new Error("version not found in project");
        return this.blobs.read({ sha256: String(row.sha256), bytes: Number(row.bytes) });
    }
    publications(projectId: string, after = 0) {
        return this.db.prepare("SELECT seq,object_id,version_id FROM publications WHERE project_id=? AND seq>? ORDER BY seq")
            .all(id(projectId), after);
    }
    /** Trusted owner import adapter: S@1 is immutable, repeated identical import is idempotent. */
    importScriptSource(projectId:string,canvasId:string,text:string):ScriptSource {
        this.binding(projectId,canvasId);
        const source=scriptSource(projectId,canvasId,text),blob=this.blobs.put(Buffer.from(text));
        if(Buffer.from(text).toString("utf8")!==text)throw Error("source encoding mismatch");
        return this.transaction(()=>{
            this.binding(projectId,canvasId);
            const current=this.db.prepare("SELECT sha256 FROM script_sources WHERE project_id=? AND ordinal=1").get(projectId);
            if(current&&current.sha256!==blob.sha256)throw Error("S@1 immutable");
            this.db.prepare("INSERT INTO blobs(sha256,bytes) VALUES (?,?) ON CONFLICT(sha256) DO NOTHING").run(blob.sha256,blob.bytes);
            this.db.prepare("INSERT INTO script_sources(project_id,ordinal,sha256) VALUES (?,1,?) ON CONFLICT(project_id,ordinal) DO NOTHING").run(projectId,blob.sha256);
            return this.readScriptSource(projectId,canvasId,"S@1")!;
        });
    }
    readScriptSource(projectId:string,canvasId:string,ref?:string):ScriptSource|null {
        this.binding(projectId,canvasId);
        if(ref!==undefined&&!/^S@[1-9][0-9]*$/.test(ref))throw Error("invalid source reference");
        const query="SELECT s.ordinal,b.sha256,b.bytes FROM script_sources s JOIN blobs b ON b.sha256=s.sha256 WHERE s.project_id=?";
        const row=ref?this.db.prepare(query+" AND s.ordinal=?").get(projectId,Number(ref.slice(2))):this.db.prepare(query+" ORDER BY s.ordinal DESC LIMIT 1").get(projectId);
        if(!row)return null;
        const source=scriptSource(projectId,canvasId,this.blobs.read({sha256:String(row.sha256),bytes:Number(row.bytes)}).toString("utf8"),"S@"+row.ordinal);
        if(source.sha256!==row.sha256)throw Error("source integrity mismatch");
        return source;
    }
    readScriptDirectory(projectId:string,canvasId:string,ref:string):ScriptDirectory|null {
        const source=this.readScriptSource(projectId,canvasId,ref);
        if(!source)return null;
        const row=this.db.prepare("SELECT directory FROM script_source_directories WHERE project_id=? AND ordinal=?").get(projectId,Number(ref.slice(2)));
        if(!row)return null;
        const stored=JSON.parse(String(row.directory)) as ScriptDirectory;
        const rebuilt=buildScriptDirectory(source,stored.chapters.map(({segments,...ch})=>ch));
        if(JSON.stringify(stored)!==JSON.stringify(rebuilt))throw Error("source directory integrity mismatch");
        return rebuilt;
    }
    freezeScriptDirectory(projectId:string,canvasId:string,ref:string,expectedSha:string,chapters:ChapterInput[]){
        return this.transaction(()=>{
            const source=this.readScriptSource(projectId,canvasId,ref);
            if(!source||source.sha256!==expectedSha)throw Error("stale source");
            const directory=buildScriptDirectory(source,chapters);
            const prior=this.readScriptDirectory(projectId,canvasId,ref);
            if(prior&&JSON.stringify(prior)!==JSON.stringify(directory))throw Error("source directory immutable");
            if(!prior)this.db.prepare("INSERT INTO script_source_directories VALUES (?,?,?)").run(projectId,Number(ref.slice(2)),JSON.stringify(directory));
            return directory;
        });
    }
    // Internal owner-only adapter. The caller supplies the exact complete source
    // and explicit new chapter boundaries. No automatic resegmentation or edit.
    appendScriptSource(projectId:string,canvasId:string,expectedParent:string,expectedSha:string,text:string,addedChapters:ChapterInput[]){
        return this.transaction(()=>{
            const parent=this.readScriptSource(projectId,canvasId);
            if(!parent||parent.ref!==expectedParent||parent.sha256!==expectedSha)throw Error("stale source parent");
            if(!text.startsWith(parent.text)||!text.slice(parent.text.length).trim())throw Error("source append must preserve nonempty exact prefix");
            const old=this.readScriptDirectory(projectId,canvasId,parent.ref);
            if(!old)throw Error("frozen parent chapter directory required");
            if(!addedChapters.length||addedChapters[0].start!==parent.text.length)throw Error("append must begin at chapter boundary");
            const ordinal=Number(parent.ref.slice(2))+1;
            const source=scriptSource(projectId,canvasId,text,"S@"+ordinal);
            const directory=buildScriptDirectory(source,[...old.chapters.map(({segments,...ch})=>ch),...addedChapters]);
            const blob=this.blobs.put(Buffer.from(text));
            if(blob.sha256!==source.sha256||Buffer.from(text).toString("utf8")!==text)throw Error("source encoding mismatch");
            this.db.prepare("INSERT INTO blobs(sha256,bytes) VALUES (?,?) ON CONFLICT(sha256) DO NOTHING").run(blob.sha256,blob.bytes);
            this.db.prepare("INSERT INTO script_sources(project_id,ordinal,sha256,parent_ordinal,append_start) VALUES (?,?,?,?,?)").run(projectId,ordinal,source.sha256,ordinal-1,parent.text.length);
            this.db.prepare("INSERT INTO script_source_directories VALUES (?,?,?)").run(projectId,ordinal,JSON.stringify(directory));
            return source;
        });
    }
    readScriptSourceRange(projectId:string,canvasId:string,ref:string,chapterKey:string,start:number,end:number){
        const source=this.readScriptSource(projectId,canvasId,ref),directory=this.readScriptDirectory(projectId,canvasId,ref);
        if(!source||!directory)throw Error("source directory required");
        return readScriptRange(source,directory,chapterKey,start,end);
    }
    /** Only accept an applicable successful script attempt. No Agent or owner can directly supply candidate bytes. */
    persistScriptCandidate(projectId:string,canvasId:string,attemptId:string){
        return this.transaction(()=>this.persistScriptCandidateInTransaction(projectId,canvasId,attemptId));
    }
    protected persistScriptCandidateInTransaction(projectId:string,canvasId:string,attemptId:string){
        this.binding(projectId,canvasId);
        const attempt=this.db.prepare(`SELECT a.id,a.result_sha,a.request_sha,a.state,a.disputed,a.applicable,a.task_id,t.role,t.executor,t.parameters,t.status,b.bytes
            FROM attempts a JOIN tasks t ON t.project_id=a.project_id AND t.id=a.task_id
            LEFT JOIN blobs b ON b.sha256=a.result_sha WHERE a.project_id=? AND a.id=?`).get(projectId,id(attemptId));
        if(!attempt||attempt.state!=="success"||attempt.disputed!==0||attempt.applicable!==1||attempt.role!=="script"||attempt.executor!=="native-professional-text"||attempt.status!=="succeeded"||typeof attempt.result_sha!=="string")throw Error("applicable script attempt required");
        const source=this.readScriptSource(projectId,canvasId);if(!source)throw Error("S@1 required");
        const params=JSON.parse(String(attempt.parameters));
        if(params.sourceSha!==source.sha256)throw Error("task source mismatch");
        const receipt=JSON.parse(this.blobs.read({sha256:attempt.result_sha,bytes:Number(attempt.bytes)}).toString("utf8"));
        if(receipt.role!=="script"||receipt.projectId!==projectId||receipt.canvasId!==canvasId||receipt.taskId!==attempt.task_id||receipt.attemptId!==attemptId||receipt.requestSha!==attempt.request_sha||receipt.approved!==false)throw Error("script receipt mismatch");
        const delivery=receipt.scriptDelivery;
        if(!delivery||delivery.role!=="script"||delivery.projectId!==projectId||delivery.canvasId!==canvasId||delivery.taskId!==attempt.task_id||delivery.attemptId!==attemptId||delivery.requestSha!==attempt.request_sha||delivery.sourceSha!==source.sha256||delivery.expectedParent!==(params.expectedKnowledge??null)||!/^([a-f0-9]{64})$/.test(delivery.sha256)||hash(JSON.stringify(delivery.candidate))!==delivery.sha256)throw Error("script tool delivery mismatch");
        const threadId=hash(JSON.stringify([canvasId,"script","professional-main"]));
        const expectedThread=threadId.slice(0,8)+"-"+threadId.slice(8,12)+"-4"+threadId.slice(13,16)+"-8"+threadId.slice(17,20)+"-"+threadId.slice(20,32);
        if(delivery.threadId!==expectedThread||delivery.runId!==attemptId)throw Error("script tool run mismatch");
        const candidate=validateScriptCandidate(source,delivery.candidate);
        {
            this.binding(projectId,canvasId);
            const current=this.db.prepare("SELECT a.applicable,a.disputed,t.status FROM attempts a JOIN tasks t ON t.project_id=a.project_id AND t.id=a.task_id WHERE a.project_id=? AND a.id=?").get(projectId,attemptId);
            if(!current||current.applicable!==1||current.disputed!==0||current.status!=="succeeded")throw Error("stale script attempt");
            const prior=this.db.prepare("SELECT ordinal,sha256 FROM script_candidates WHERE project_id=? AND attempt_id=?").get(projectId,attemptId);
            if(prior){const saved=this.readScriptCandidate(projectId,canvasId,"N@"+prior.ordinal);if(!saved||saved.sha256!==prior.sha256)throw Error("candidate payload conflict");return {ref:saved.ref,sha256:saved.sha256,approved:false as const};}
            const latest=this.db.prepare("SELECT coalesce(max(ordinal),0) AS ordinal FROM script_candidates WHERE project_id=?").get(projectId);
            const ordinal=Number(latest?.ordinal)+1;
            if((params.expectedKnowledge??null)!==(ordinal===1?null:"N@"+(ordinal-1)))throw Error("stale knowledge parent");
            const parent=ordinal===1?null:this.readScriptCandidate(projectId,canvasId,"N@"+(ordinal-1))!.candidate;
            // Seed old canonical numbers from immutable history before first allocation; no rewriting old blobs.
            if(!this.db.prepare("SELECT 1 FROM professional_identity_counters WHERE project_id=? AND kind='script-seeded'").get(projectId)){
                for(let i=1;i<ordinal;i++)seedScriptIdentities(this.db,projectId,this.readScriptCandidate(projectId,canvasId,"N@"+i)!.candidate);
                this.db.prepare("INSERT INTO professional_identity_counters VALUES (?,?,0)").run(projectId,"script-seeded");
            }
            const decision=params.interactiveRevision?.decision?creativeDecisionInput.parse(params.interactiveRevision.decision):null;
            if(decision)this.assertCreativeDecision(projectId,canvasId,decision);
            const assigned=validateScriptCandidate(source,assignScriptIdentities(candidate,parent,kind=>allocateProfessionalId(this.db,projectId,kind)));
            this.bindScriptDocuments(projectId,canvasId,attemptId,source,assigned,parent);
            this.assertScriptDocumentBindings(projectId,assigned);
            const blob=this.blobs.put(Buffer.from(JSON.stringify(assigned)));

            this.db.prepare("INSERT INTO blobs(sha256,bytes) VALUES (?,?) ON CONFLICT(sha256) DO NOTHING").run(blob.sha256,blob.bytes);
            this.db.prepare("INSERT INTO script_candidates(project_id,ordinal,source_sha,attempt_id,sha256) VALUES (?,?,?,?,?)").run(projectId,ordinal,source.sha256,attemptId,blob.sha256);
            recordScriptObjectRevisions(this.db,projectId,ordinal,assigned);
            if(decision)this.recordCreativeDecision(projectId,decision,"N@"+ordinal);
            return {ref:"N@"+ordinal,sha256:blob.sha256,approved:false as const};
        }
    }
    latestScriptCandidate(projectId:string,canvasId:string){
        this.binding(projectId,canvasId);
        const row=this.db.prepare("SELECT max(ordinal) AS ordinal FROM script_candidates WHERE project_id=?").get(projectId);
        return row?.ordinal?this.readScriptCandidate(projectId,canvasId,"N@"+row.ordinal):null;
    }
    readScriptCandidate(projectId:string,canvasId:string,ref:string){
        this.binding(projectId,canvasId);
        if(!/^N@[1-9][0-9]*$/.test(ref))throw Error("invalid knowledge reference");
        const row=this.db.prepare("SELECT c.attempt_id,c.source_sha,b.sha256,b.bytes FROM script_candidates c JOIN blobs b ON b.sha256=c.sha256 WHERE c.project_id=? AND c.ordinal=?").get(projectId,Number(ref.slice(2)));
        if(!row)return null;
        const sourceVersion=this.db.prepare("SELECT ordinal FROM script_sources WHERE project_id=? AND sha256=?").get(projectId,String(row.source_sha));
        const source=sourceVersion?this.readScriptSource(projectId,canvasId,"S@"+sourceVersion.ordinal):null;
        if(!source||source.sha256!==row.source_sha)throw Error("candidate source mismatch");
        const candidate=validateScriptCandidate(source,JSON.parse(this.blobs.read({sha256:String(row.sha256),bytes:Number(row.bytes)}).toString("utf8")));
        this.assertScriptDocumentBindings(projectId,candidate);
        return {ref,attemptId:String(row.attempt_id),sha256:String(row.sha256),approved:false as const,candidate};
    }
    listScriptObjectRevisions(projectId:string,canvasId:string,snapshotRef?:string){
        this.binding(projectId,canvasId);
        if(snapshotRef&&!this.readScriptCandidate(projectId,canvasId,snapshotRef))throw Error("script snapshot not found");
        return listScriptObjectRevisions(this.db,projectId,snapshotRef?Number(snapshotRef.slice(2)):undefined);
    }
    scriptObjectHistory(projectId:string,canvasId:string,objectRef:string){
        this.binding(projectId,canvasId);
        return scriptObjectHistory(this.db,projectId,objectRef);
    }
    readScriptObjectRevision(projectId:string,canvasId:string,ref:string){
        this.binding(projectId,canvasId);
        const revision=readScriptObjectRevision(this.db,projectId,ref);
        if(!revision)return null;
        const snapshot=this.readScriptCandidate(projectId,canvasId,revision.snapshotRef);
        if(!snapshot)throw Error("script object snapshot missing");
        return {...revision,body:verifyScriptObjectRevision(revision,snapshot.candidate)};
    }
    listCreativeDecisions(projectId:string,canvasId:string){
        this.binding(projectId,canvasId);
        return this.db.prepare("SELECT ordinal,input,applied_knowledge,created_at FROM creative_decisions WHERE project_id=? ORDER BY ordinal").all(projectId).map(r=>({...creativeDecisionInput.parse(JSON.parse(String(r.input))),ref:"CD-"+r.ordinal,appliedKnowledge:String(r.applied_knowledge),createdAt:Number(r.created_at)}));
    }
    assertCreativeDecision(projectId:string,canvasId:string,raw:CreativeDecisionInput){
        this.binding(projectId,canvasId);
        const v=creativeDecisionInput.parse(raw);
        const src=this.readScriptSource(projectId,canvasId),latest=this.latestScriptCandidate(projectId,canvasId);
        if(src?.sha256!==v.sourceSha||latest?.ref!==v.expectedKnowledge)throw Error("stale creative decision parent");
        if(v.target==="directory"||!scriptObjectView(latest.candidate,v.target))throw Error("invalid creative decision target");
        const candidate=this.readKnowledge(projectId,canvasId,v.candidateRef);
        if(!candidate||candidate.sha256!==v.candidateSha||"recycledAt" in candidate||!("workKind" in candidate)||candidate.workKind!=="candidate"||candidate.owner!=="script")throw Error("creative candidate unavailable");
        if(!candidate.sources.some((s:{ref:string;object?:string;relation?:string})=>s.relation==="target"&&s.ref.startsWith("N@")&&(s.object??"overall")===v.target))throw Error("candidate target mismatch");
        const thread=hash(JSON.stringify([canvasId,"script","professional-main"]));
        const main=thread.slice(0,8)+"-"+thread.slice(8,12)+"-4"+thread.slice(13,16)+"-8"+thread.slice(17,20)+"-"+thread.slice(20,32);
        if(v.threadId!==main)throw Error("script main thread required");
        return v;
    }
    private recordCreativeDecision(projectId:string,v:CreativeDecisionInput,appliedKnowledge:string){
        const commandId="decision-"+v.runId,digest=hash(JSON.stringify(v));
        const prior=this.db.prepare("SELECT ordinal,digest,applied_knowledge FROM creative_decisions WHERE project_id=? AND command_id=?").get(projectId,commandId);
        if(prior){
            if(prior.digest!==digest||prior.applied_knowledge!==appliedKnowledge)throw Error("creative decision command conflict");
            return {ref:"CD-"+prior.ordinal,appliedKnowledge,status:"committed" as const};
        }
        const ordinal=allocateProfessionalId(this.db,projectId,"decision");
        this.db.prepare("INSERT INTO creative_decisions VALUES (?,?,?,?,?,?,?,?)").run(projectId,ordinal,commandId,digest,v.candidateRef,appliedKnowledge,JSON.stringify(v),Date.now());
        return {ref:"CD-"+ordinal,appliedKnowledge,status:"committed" as const};
    }
    saveCreativeDecision(projectId:string,canvasId:string,raw:CreativeDecisionInput){
        const v=creativeDecisionInput.parse(raw);
        return this.transaction(()=>{
            this.binding(projectId,canvasId);
            const prior=this.db.prepare("SELECT ordinal,digest,applied_knowledge FROM creative_decisions WHERE project_id=? AND command_id=?").get(projectId,"decision-"+v.runId);
            if(prior){
                if(prior.digest!==hash(JSON.stringify(v)))throw Error("creative decision command conflict");
                return {ref:"CD-"+prior.ordinal,appliedKnowledge:String(prior.applied_knowledge),status:"committed" as const};
            }
            this.assertCreativeDecision(projectId,canvasId,v);
            return this.recordCreativeDecision(projectId,v,v.expectedKnowledge);
        });
    }
    /** Project-scoped directory, without loading any authoritative bodies. */
    knowledgeCatalog(projectId:string,canvasId:string,includeRecycled=false){
        this.binding(projectId,canvasId);
        const sources=this.db.prepare("SELECT ordinal,sha256,parent_ordinal,append_start FROM script_sources WHERE project_id=? ORDER BY ordinal").all(projectId);
        const candidates=this.db.prepare(`SELECT c.ordinal,c.sha256,c.source_sha,c.attempt_id,a.disputed,a.applicable,t.status
            FROM script_candidates c JOIN attempts a ON a.project_id=c.project_id AND a.id=c.attempt_id
            JOIN tasks t ON t.project_id=a.project_id AND t.id=a.task_id WHERE c.project_id=? ORDER BY c.ordinal`).all(projectId);
        const documents=this.db.prepare(`SELECT v.document_id,v.ordinal,v.parent_ordinal,v.title,v.sha256,v.sources,v.status,d.owner,w.origin_thread
            FROM knowledge_document_versions v JOIN knowledge_documents d ON d.project_id=v.project_id AND d.id=v.document_id
            LEFT JOIN professional_work_versions w ON w.project_id=v.project_id AND w.document_id=v.document_id AND w.ordinal=v.ordinal
            WHERE v.project_id=? ORDER BY v.document_id,v.ordinal`).all(projectId);
        const decisions=this.listCreativeDecisions(projectId,canvasId);
        const byCandidate=new Map(decisions.map(d=>[d.candidateRef,d.ref]));
        const recycled=new Map(this.db.prepare("SELECT ref,deleted_at FROM recycle_items WHERE project_id=? AND kind='knowledge-version'").all(projectId).map(r=>[String(r.ref),Number(r.deleted_at)]));
        const whole=new Map(this.db.prepare("SELECT ref,deleted_at FROM recycle_items WHERE project_id=? AND kind='professional-work'").all(projectId).map(r=>[String(r.ref).split("@")[0],Number(r.deleted_at)]));
        for(const d of documents)if(whole.has(String(d.document_id)))recycled.set(d.document_id+"@"+d.ordinal,whole.get(String(d.document_id))!);
        return {projectId,canvasId,decisions,entries:[
            ...sources.map(source=>({ref:"S@"+source.ordinal,kind:"source",format:"text",sha256:String(source.sha256),status:"immutable",...(source.parent_ordinal===null?{}:{parent:"S@"+source.parent_ordinal,appendStart:Number(source.append_start)})})),
            ...candidates.map(c=>({ref:"N@"+c.ordinal,kind:"script",format:"json",owner:"script",sha256:String(c.sha256),
                sourceSha:String(c.source_sha),attemptId:String(c.attempt_id),status:c.disputed?"disputed":c.applicable===1&&c.status==="succeeded"?"candidate":"superseded",approved:false})),
            ...documents.map(d=>({ref:d.document_id+"@"+d.ordinal,kind:"document",format:"markdown",owner:String(d.owner),title:String(d.title),
                ...(d.origin_thread?{workKind:String(d.document_id).startsWith("WK-")?"work":"candidate",originThread:String(d.origin_thread),...(byCandidate.has(d.document_id+"@"+d.ordinal)?{decisionRef:byCandidate.get(d.document_id+"@"+d.ordinal)}:{})}:{}),sha256:String(d.sha256),parent:d.parent_ordinal===null?null:d.document_id+"@"+d.parent_ordinal,sources:JSON.parse(String(d.sources)),status:String(d.status)}))
        ].filter(e=>includeRecycled||!recycled.has(e.ref)).map(e=>recycled.has(e.ref)?{...e,recycledAt:recycled.get(e.ref)}:e)};
    }
    readKnowledge(projectId:string,canvasId:string,ref:string){
        knowledgeRef.parse(ref);
        const entry=this.knowledgeCatalog(projectId,canvasId,true).entries.find(e=>e.ref===ref);
        if(!entry)return null;
        if(ref.startsWith("S@"))return {...entry,body:this.readScriptSource(projectId,canvasId,ref)!.text};
        if(ref.startsWith("N@"))return {...entry,body:this.readScriptCandidate(projectId,canvasId,ref)!.candidate};
        const at=ref.lastIndexOf("@");
        const row=this.db.prepare(`SELECT b.bytes FROM knowledge_document_versions v JOIN blobs b ON b.sha256=v.sha256
            WHERE v.project_id=? AND v.document_id=? AND v.ordinal=?`).get(projectId,ref.slice(0,at),Number(ref.slice(at+1)));
        if(!row)throw Error("knowledge document missing");
        return {...entry,body:this.blobs.read({sha256:entry.sha256,bytes:Number(row.bytes)}).toString("utf8")};
    }
    listRecycleItems(projectId:string,canvasId:string){
        this.binding(projectId,canvasId);
        const entries=new Map(this.knowledgeCatalog(projectId,canvasId,true).entries.map(e=>[e.ref,e]));
        return this.db.prepare("SELECT kind,ref,deleted_at FROM recycle_items WHERE project_id=? ORDER BY deleted_at DESC,kind,ref").all(projectId).map(row=>{
            const ref=String(row.ref),entry=entries.get(ref);
            return {kind:String(row.kind),ref,deletedAt:Number(row.deleted_at),objectType:entry?.kind??"unknown",title:entry&&"title" in entry?entry.title:ref.startsWith("N@")?"剧本分析":ref};
        });
    }
    recycleProfessionalWork(projectId:string,canvasId:string,ref:string,action:"recycle"|"restore"){
        if(!/^(WK|CP)-[1-9][0-9]*@[1-9][0-9]*$/.test(ref))throw Error("invalid work reference");
        return this.transaction(()=>{
            this.binding(projectId,canvasId);
            const doc=ref.split("@")[0];
            const all=this.knowledgeCatalog(projectId,canvasId,true).entries.filter(e=>e.ref.startsWith(doc+"@"));
            if(!all.length||all.at(-1)?.ref!==ref)throw Error("stale work recycle target");
            if(action==="recycle")this.db.prepare("INSERT INTO recycle_items(project_id,kind,ref,deleted_at) VALUES (?,'professional-work',?,?) ON CONFLICT(project_id,kind,ref) DO NOTHING").run(projectId,ref,Date.now());
            else this.db.prepare("DELETE FROM recycle_items WHERE project_id=? AND kind='professional-work' AND ref=?").run(projectId,ref);
            return {kind:"professional-work",ref,status:action==="recycle"?"recycled":"restored"};
        });
    }
    recycleKnowledgeVersion(projectId:string,canvasId:string,ref:string,action:"recycle"|"restore"){
        knowledgeRef.parse(ref);
        return this.transaction(()=>{
            this.binding(projectId,canvasId);
            const all=this.knowledgeCatalog(projectId,canvasId,true).entries;
            const item=all.find(e=>e.ref===ref);
            if(!item||item.kind==="source")throw Error("仅可回收历史知识版本");
            if(action==="recycle"){
                const latest=item.kind==="script"?all.filter(e=>e.kind==="script").at(-1):all.filter(e=>e.kind==="document"&&e.ref.slice(0,e.ref.lastIndexOf("@"))===ref.slice(0,ref.lastIndexOf("@"))).at(-1);
                if(latest?.ref===ref)throw Error("最新版本不可回收");
                this.db.prepare("INSERT INTO recycle_items(project_id,kind,ref,deleted_at) VALUES (?,'knowledge-version',?,?) ON CONFLICT(project_id,kind,ref) DO NOTHING").run(projectId,ref,Date.now());
            }else this.db.prepare("DELETE FROM recycle_items WHERE project_id=? AND kind='knowledge-version' AND ref=?").run(projectId,ref);
            return {kind:"knowledge-version",ref,status:action==="recycle"?"recycled":"restored"};
        });
    }
    /** Trusted caller supplies the authenticated role separately from payload.
     * Agent run authorization is attached in E1c-2, not inferred from inherited taskId. */
    saveKnowledgeDocument(projectId:string,canvasId:string,actor:KnowledgeRole,raw:DocumentCommit){
        this.binding(projectId,canvasId);
        knowledgeRole.parse(actor);
        const v=documentCommit.parse(raw);
        return this.commitKnowledgeDocument(projectId,canvasId,actor,v);
    }
    saveProfessionalWork(projectId:string,canvasId:string,actor:KnowledgeRole,raw:WorkCommit){
        const v=workCommit.parse(raw);
        if(actor!=="script"||v.status!==(v.documentId.startsWith("CP-")?"candidate":"working"))throw Error("work kind/owner mismatch");
        if(!v.sources.length)throw Error("work requires precise source");
        return this.commitKnowledgeDocument(projectId,canvasId,actor,v);
    }
    // Formal N documents are prepared and bound inside the existing N transaction.
    // The immutable candidate stores only the exact MD binding, not a second Markdown body.
    private bindScriptDocuments(projectId:string,canvasId:string,attemptId:string,source:ScriptSource,candidate:ScriptCandidate,parent:ScriptCandidate|null){
        for(const a of candidate.analysis){
            const doc=a.document;if(!doc)continue;
            const previous=parent?.analysis.find(x=>x.ref===a.ref);
            const prior=previous?.document;
            const old=prior?.status==="bound"?prior:null;
            if(doc.status==="bound"){
                if(!old||doc.ref!==old.ref||doc.sha256!==old.sha256||doc.title!==old.title||JSON.stringify(a.evidence)!==JSON.stringify(previous?.evidence))throw Error("unbound script document");
                continue;
            }
            const {markdown,status,...meta}=doc;
            const sources=a.evidence.length?a.evidence.map(anchor=>({ref:source.ref,sha256:source.sha256,anchor})):[{ref:source.ref,sha256:source.sha256}];
            const oldEntry=old?this.readKnowledge(projectId,canvasId,old.ref):null;
            if(old&&oldEntry&&"sources" in oldEntry&&old.sha256===hash(markdown)&&old.title===doc.title&&JSON.stringify(oldEntry.sources)===JSON.stringify(sources)){
                a.document={...meta,status:"bound",ref:old.ref,sha256:old.sha256};
                continue;
            }
            const input=documentCommit.parse({documentId:old?old.ref.split("@")[0]:"MD-New"+a.ref,commandId:"NMD-"+hash(attemptId+":"+a.ref),owner:"script",expectedParent:old?.ref??null,title:doc.title,markdown,sources,status:"working"});
            const saved=this.commitKnowledgeDocumentInTransaction(projectId,canvasId,"script",input);
            a.document={...meta,status:"bound",ref:saved.ref,sha256:saved.sha256};
        }
    }
    private assertScriptDocumentBindings(projectId:string,candidate:ScriptCandidate){
        for(const a of candidate.analysis){
            const d=a.document;if(!d)continue;
            if(d.status!=="bound")throw Error("unpublished script document");
            const [id,ordinal]=d.ref.split("@");
            const row=this.db.prepare("SELECT d.owner,v.title,v.sha256 FROM knowledge_document_versions v JOIN knowledge_documents d ON d.project_id=v.project_id AND d.id=v.document_id WHERE v.project_id=? AND v.document_id=? AND v.ordinal=?").get(projectId,id,Number(ordinal));
            if(!row||row.owner!=="script"||row.title!==d.title||row.sha256!==d.sha256)throw Error("script document binding mismatch");
        }
    }
    private commitKnowledgeDocument(projectId:string,canvasId:string,actor:KnowledgeRole,v:DocumentCommit|WorkCommit){
        return this.transaction(()=>this.commitKnowledgeDocumentInTransaction(projectId,canvasId,actor,v));
    }
    private commitKnowledgeDocumentInTransaction(projectId:string,canvasId:string,actor:KnowledgeRole,v:DocumentCommit|WorkCommit){
        this.binding(projectId,canvasId);
        knowledgeRole.parse(actor);
        if(v.owner!==actor)throw Error("knowledge owner mismatch");
        const digest=hash(JSON.stringify([canvasId,actor,v]));
            this.binding(projectId,canvasId);
            const prior=this.db.prepare("SELECT * FROM knowledge_document_commands WHERE project_id=? AND command_id=?").get(projectId,v.commandId);
            if(prior){
                if(prior.digest!==digest)throw Error("knowledge command conflict");
                return this.readKnowledge(projectId,canvasId,prior.document_id+"@"+prior.ordinal)!;
            }
            let documentId=v.documentId;
            const work="originThread" in v;
            if(work&&/^(WK|CP)-New[A-Za-z0-9_-]*$/.test(documentId)){
                if(v.expectedParent!==null)throw Error("new work requires empty parent");
                const prefix=documentId.slice(0,2);
                documentId=prefix+"-"+allocateProfessionalId(this.db,projectId,prefix==="WK"?"work":"candidate");
            }else if(/^MD-New[A-Za-z0-9_-]*$/.test(documentId)){
                if(v.expectedParent!==null)throw Error("new document requires empty parent");
                if(!this.db.prepare("SELECT 1 FROM professional_identity_counters WHERE project_id=? AND kind='document-seeded'").get(projectId)){
                    for(const row of this.db.prepare("SELECT id FROM knowledge_documents WHERE project_id=?").all(projectId)){
                        const m=/^MD-([1-9][0-9]*)$/.exec(String(row.id));
                        if(m&&Number(m[1])<=4294967295)reserveProfessionalId(this.db,projectId,"document",Number(m[1]));
                    }
                    this.db.prepare("INSERT INTO professional_identity_counters VALUES (?,?,0)").run(projectId,"document-seeded");
                }
                documentId="MD-"+allocateProfessionalId(this.db,projectId,"document");
            }
            const doc=this.db.prepare("SELECT owner FROM knowledge_documents WHERE project_id=? AND id=?").get(projectId,documentId);
            if(doc&&doc.owner!==actor)throw Error("knowledge owner mismatch");
            if(work&&!doc&&!/^(WK|CP)-New/.test(v.documentId))throw Error("new work requires New alias");
            if(work&&doc&&"recycledAt" in (this.readKnowledge(projectId,canvasId,v.expectedParent??documentId+"@1")??{}))throw Error("recycled work parent");
            const latest=this.db.prepare("SELECT max(ordinal) AS ordinal FROM knowledge_document_versions WHERE project_id=? AND document_id=?").get(projectId,documentId);
            const ordinal=Number(latest?.ordinal??0)+1;
            if(v.expectedParent!==(ordinal===1?null:documentId+"@"+(ordinal-1)))throw Error("stale knowledge document parent");
            for(const source of v.sources){
                const data=this.readKnowledge(projectId,canvasId,source.ref);
                if(!data||data.sha256!==source.sha256)throw Error("knowledge source mismatch");
                if(source.object&&(!source.ref.startsWith("N@")||source.object==="directory"||!scriptObjectView(data.body as ScriptCandidate,source.object)))throw Error("knowledge source object mismatch");
                if(source.relation==="derived"&&(!/^(WK|CP)-/.test(source.ref)||(!("owner" in data)||data.owner!==actor)))throw Error("work derivation source mismatch");
                if(source.anchor){
                    const {start,end,quote}=source.anchor;
                    if(typeof data.body!=="string"||start>=end||end>data.body.length||data.body.slice(start,end)!==quote)throw Error("knowledge source anchor mismatch");
                }
            }
            const blob=this.blobs.put(Buffer.from(v.markdown));
            this.db.prepare("INSERT INTO blobs(sha256,bytes) VALUES (?,?) ON CONFLICT(sha256) DO NOTHING").run(blob.sha256,blob.bytes);
            this.db.prepare("INSERT INTO knowledge_documents(project_id,id,owner) VALUES (?,?,?) ON CONFLICT(project_id,id) DO NOTHING").run(projectId,documentId,actor);
            this.db.prepare("INSERT INTO knowledge_document_versions VALUES (?,?,?,?,?,?,?,?)").run(projectId,documentId,ordinal,ordinal===1?null:ordinal-1,v.title,blob.sha256,JSON.stringify(v.sources),v.status);
            if(work)this.db.prepare("INSERT INTO professional_work_versions VALUES (?,?,?,?)").run(projectId,documentId,ordinal,v.originThread);
            this.db.prepare("INSERT INTO knowledge_document_commands VALUES (?,?,?,?,?)").run(projectId,v.commandId,digest,documentId,ordinal);
            return this.readKnowledge(projectId,canvasId,documentId+"@"+ordinal)!;
    }
    /** Trusted user command only. Stage verified bytes before CAS; orphan bytes are not accepted results. */
    saveEntity(command: EntityCommit): CommitResult {
        return this.saveVersion(command,"entity");
    }
    protected revisionAware():boolean {return false;}
    protected saveVersion(command: EntityCommit,kind:ObjectKind,onChanged?:(versionId:string)=>void,options?:{
        discriminator:string; before?:()=>void; equivalent?:(old:Buffer)=>boolean; after?:(versionId:string)=>void
    }): CommitResult {
        const { projectId, canvasId, objectId, commandId, expectedParent } = command;
        id(commandId);
        if (expectedParent !== null) id(expectedParent);
        this.binding(projectId, canvasId);
        if (this.object(projectId, objectId).kind !== kind) throw new Error("requires domain-specific adapter");
        const content = Buffer.from(command.content);
        const digest = hash(JSON.stringify([canvasId, objectId, expectedParent, hash(content), ...(options?[options.discriminator]:[])]));
        // Replaying an accepted command is a read, not an implicit repair of lost bytes.
        const accepted = this.db.prepare("SELECT * FROM submissions WHERE project_id=? AND command_id=?").get(projectId, commandId);
        if (accepted) {
            if (accepted.digest !== digest) throw new Error("command payload conflict");
            return { versionId: String(accepted.version_id), changed: Boolean(accepted.changed) };
        }
        const ref = this.blobs.put(content);
        return this.transaction(() => {
            this.binding(projectId, canvasId);
            if (!this.revisionAware() && this.db.prepare("SELECT 1 FROM revision_projects WHERE project_id=?").get(projectId)) throw new Error("revision-aware commit required");
            if (this.db.prepare("SELECT 1 FROM take_choices WHERE project_id=? AND command_id=?").get(projectId, commandId)) throw new Error("command payload conflict");
            if (this.db.prepare("SELECT id FROM processes WHERE project_id=? AND command_id=?").get(projectId, commandId)) throw new Error("command payload conflict");
            const prior = this.db.prepare("SELECT * FROM submissions WHERE project_id=? AND command_id=?").get(projectId, commandId);
            if (prior) {
                if (prior.digest !== digest) throw new Error("command payload conflict");
                return { versionId: String(prior.version_id), changed: Boolean(prior.changed) };
            }
            const object = this.object(projectId, objectId);
            if (object.kind !== kind) throw new Error("requires domain-specific adapter");
            if (object.current_version !== expectedParent) throw new Error("stale parent");
            options?.before?.();
            this.blobs.read(ref);
            let versionId = expectedParent;
            const previous = expectedParent === null ? undefined : this.db.prepare(
                "SELECT sha256 FROM versions WHERE project_id=? AND object_id=? AND id=?").get(projectId, objectId, expectedParent);
            const changed = previous?.sha256 !== ref.sha256 && !(expectedParent!==null && options?.equivalent?.(this.readVersion({projectId,objectId,versionId:expectedParent})));
            if (changed) {
                versionId = randomUUID();
                this.db.prepare("INSERT INTO blobs(sha256,bytes) VALUES (?,?) ON CONFLICT(sha256) DO NOTHING").run(ref.sha256, ref.bytes);
                this.db.prepare("INSERT INTO versions(project_id,object_id,id,parent_id,sha256) VALUES (?,?,?,?,?)")
                    .run(projectId, objectId, versionId, expectedParent, ref.sha256);
                const result = this.db.prepare("UPDATE objects SET current_version=? WHERE project_id=? AND id=? AND current_version IS ?")
                    .run(versionId, projectId, objectId, expectedParent);
                if (result.changes !== 1) throw new Error("stale parent");
                onChanged?.(versionId);
                options?.after?.(versionId);
                this.db.prepare("INSERT INTO publications(project_id,object_id,version_id) VALUES (?,?,?)").run(projectId, objectId, versionId);
            }
            if (!versionId) throw new Error("missing version");
            this.db.prepare("INSERT INTO submissions(project_id,command_id,digest,object_id,version_id,changed) VALUES (?,?,?,?,?,?)")
                .run(projectId, commandId, digest, objectId, versionId, Number(changed));
            return { versionId, changed };
        });
    }
}
