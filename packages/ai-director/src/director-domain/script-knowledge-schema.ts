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

// Rebuild only the source parent table; existing candidate FKs keep their target.
// Called in a separate transaction with foreign_keys disabled, followed by a
// mandatory foreign_key_check before commit. Never rewrite candidate blobs.
export const scriptSourceVersionsSchema = `
CREATE TABLE script_sources_v19 (
 project_id TEXT NOT NULL REFERENCES projects(id), ordinal INTEGER NOT NULL CHECK(ordinal>0),
 sha256 TEXT NOT NULL REFERENCES blobs(sha256), parent_ordinal INTEGER,
 append_start INTEGER,
 PRIMARY KEY(project_id,ordinal), UNIQUE(project_id,sha256),
 FOREIGN KEY(project_id,parent_ordinal) REFERENCES script_sources_v19(project_id,ordinal),
 CHECK((ordinal=1 AND parent_ordinal IS NULL AND append_start IS NULL) OR
       (ordinal>1 AND parent_ordinal IS NOT NULL AND parent_ordinal=ordinal-1 AND append_start IS NOT NULL AND append_start>0))
) STRICT;
INSERT INTO script_sources_v19(project_id,ordinal,sha256) SELECT project_id,1,sha256 FROM script_sources;
DROP TABLE script_sources;
ALTER TABLE script_sources_v19 RENAME TO script_sources;
`;
export const scriptSourceDirectorySchema = `
CREATE TABLE IF NOT EXISTS script_source_directories (
 project_id TEXT NOT NULL, ordinal INTEGER NOT NULL, directory TEXT NOT NULL,
 PRIMARY KEY(project_id,ordinal),
 FOREIGN KEY(project_id,ordinal) REFERENCES script_sources(project_id,ordinal)
) STRICT;
PRAGMA user_version=19;
`;
