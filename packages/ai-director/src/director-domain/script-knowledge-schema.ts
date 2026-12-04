// Additive migration; existing object and attempt identities are unchanged.
export const scriptKnowledgeSchema = `
CREATE TABLE IF NOT EXISTS script_sources (
 project_id TEXT PRIMARY KEY REFERENCES projects(id), sha256 TEXT NOT NULL REFERENCES blobs(sha256),
 UNIQUE(project_id,sha256)
) STRICT;
CREATE TABLE IF NOT EXISTS script_candidates (
 project_id TEXT NOT NULL, ordinal INTEGER NOT NULL CHECK(ordinal>0),
 source_sha TEXT NOT NULL, attempt_id TEXT NOT NULL, sha256 TEXT NOT NULL REFERENCES blobs(sha256),
 PRIMARY KEY(project_id,ordinal), UNIQUE(project_id,attempt_id),
 FOREIGN KEY(project_id,source_sha) REFERENCES script_sources(project_id,sha256),
 FOREIGN KEY(project_id,attempt_id) REFERENCES attempts(project_id,id)
) STRICT;
PRAGMA user_version=12;
`;
