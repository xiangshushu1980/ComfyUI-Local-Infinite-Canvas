import {z} from "zod";
export const knowledgeRole=z.enum(["script","entity","director"]);
export type KnowledgeRole=z.infer<typeof knowledgeRole>;
export const documentId=z.string().regex(/^MD-[A-Za-z0-9_-]{1,80}$/);
export const knowledgeRef=z.string().regex(/^(?:S@[1-9][0-9]*|N@[1-9][0-9]*|(?:MD|WK|CP)-[A-Za-z0-9_-]{1,80}@[1-9][0-9]*)$/);
export const knowledgeSource=z.object({ref:knowledgeRef,sha256:z.string().regex(/^[a-f0-9]{64}$/),
    object:z.string().regex(/^[A-Za-z][A-Za-z0-9.]*$/).optional(),relation:z.enum(["target","derived","evidence"]).optional(),anchor:z.object({start:z.number().int().nonnegative(),end:z.number().int().positive(),quote:z.string().min(1)}).strict().optional()}).strict();
export const documentCommit=z.object({
    documentId,commandId:z.string().regex(/^[A-Za-z0-9_-]{1,128}$/),
    owner:knowledgeRole,expectedParent:knowledgeRef.nullable(),
    title:z.string().trim().min(1).max(256),markdown:z.string().min(1).max(2000000),
    sources:z.array(knowledgeSource).max(100),status:z.enum(["working","candidate"])
}).strict();
export type DocumentCommit=z.infer<typeof documentCommit>;
export const workCommit=documentCommit.extend({
    documentId:z.string().regex(/^(?:WK|CP)-(?:New[A-Za-z0-9_-]*|[1-9][0-9]*)$/),
    owner:z.literal("script"),
    originThread:z.string().min(1).max(160),
}).strict();
export type WorkCommit=z.infer<typeof workCommit>;
export const creativeDecisionInput=z.object({
    candidateRef:z.string().regex(/^CP-[1-9][0-9]*@[1-9][0-9]*$/),
    candidateSha:z.string().regex(/^[a-f0-9]{64}$/),
    expectedKnowledge:z.string().regex(/^N@[1-9][0-9]*$/),
    sourceSha:z.string().regex(/^[a-f0-9]{64}$/),
    target:z.string().regex(/^[A-Za-z][A-Za-z0-9.]*$/),
    direction:z.string().trim().min(1).max(12000),
    rationale:z.string().trim().min(1).max(12000),
    authorization:z.string().trim().min(1).max(14000),
    threadId:z.string().uuid(),runId:z.string().uuid(),
}).strict();
export type CreativeDecisionInput=z.infer<typeof creativeDecisionInput>;
export const creativeDecisionSchema=`
CREATE TABLE IF NOT EXISTS creative_decisions (
 project_id TEXT NOT NULL REFERENCES projects(id), ordinal INTEGER NOT NULL CHECK(ordinal>0),
 command_id TEXT NOT NULL,digest TEXT NOT NULL, candidate_ref TEXT NOT NULL,
 applied_knowledge TEXT NOT NULL, input TEXT NOT NULL, created_at INTEGER NOT NULL,
 PRIMARY KEY(project_id,ordinal), UNIQUE(project_id,command_id)
) STRICT;
PRAGMA user_version=17;
`;
export const professionalWorkSchema=`
CREATE TABLE IF NOT EXISTS professional_work_versions (
 project_id TEXT NOT NULL, document_id TEXT NOT NULL, ordinal INTEGER NOT NULL,
 origin_thread TEXT NOT NULL,
 PRIMARY KEY(project_id,document_id,ordinal),
 FOREIGN KEY(project_id,document_id,ordinal) REFERENCES knowledge_document_versions(project_id,document_id,ordinal)
) STRICT;
PRAGMA user_version=16;
`;
export const knowledgeDocumentSchema=`
CREATE TABLE IF NOT EXISTS knowledge_documents (
 project_id TEXT NOT NULL REFERENCES projects(id), id TEXT NOT NULL,
 owner TEXT NOT NULL CHECK(owner IN ('script','entity','director')),
 PRIMARY KEY(project_id,id)
) STRICT;
CREATE TABLE IF NOT EXISTS knowledge_document_versions (
 project_id TEXT NOT NULL, document_id TEXT NOT NULL, ordinal INTEGER NOT NULL CHECK(ordinal>0),
 parent_ordinal INTEGER, title TEXT NOT NULL, sha256 TEXT NOT NULL REFERENCES blobs(sha256),
 sources TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('working','candidate')),
 PRIMARY KEY(project_id,document_id,ordinal),
 FOREIGN KEY(project_id,document_id) REFERENCES knowledge_documents(project_id,id),
 FOREIGN KEY(project_id,document_id,parent_ordinal) REFERENCES knowledge_document_versions(project_id,document_id,ordinal),
 CHECK((ordinal=1 AND parent_ordinal IS NULL) OR (ordinal>1 AND parent_ordinal=ordinal-1))
) STRICT;
CREATE TABLE IF NOT EXISTS knowledge_document_commands (
 project_id TEXT NOT NULL, command_id TEXT NOT NULL, digest TEXT NOT NULL,
 document_id TEXT NOT NULL, ordinal INTEGER NOT NULL,
 PRIMARY KEY(project_id,command_id),
 FOREIGN KEY(project_id,document_id,ordinal) REFERENCES knowledge_document_versions(project_id,document_id,ordinal)
) STRICT;
PRAGMA user_version=13;
`;
