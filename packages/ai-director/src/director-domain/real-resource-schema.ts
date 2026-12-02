// Preserve v8 grants and permits exactly; change only the allowed provenance mode.
export const realResourceSchema = `
CREATE TEMP TABLE saved_resource_grants AS SELECT * FROM resource_grants;
CREATE TEMP TABLE saved_attempt_permits AS SELECT * FROM attempt_permits;
DROP TABLE attempt_permits;
DROP TABLE resource_grants;
CREATE TABLE resource_grants (
 project_id TEXT NOT NULL, id TEXT NOT NULL, task_id TEXT NOT NULL, manifest_sha TEXT NOT NULL,
 resource TEXT NOT NULL, owner TEXT NOT NULL, expires_at INTEGER NOT NULL,
 mode TEXT NOT NULL CHECK(mode IN ('simulated','real')),
 PRIMARY KEY(project_id,id), UNIQUE(id),
 FOREIGN KEY(project_id,task_id) REFERENCES tasks(project_id,id)
) STRICT;
CREATE TABLE attempt_permits (
 project_id TEXT NOT NULL, attempt_id TEXT NOT NULL, batch_id TEXT NOT NULL, lease_id TEXT NOT NULL,
 manifest_sha TEXT NOT NULL, released INTEGER NOT NULL DEFAULT 0 CHECK(released IN (0,1)),
 PRIMARY KEY(project_id,attempt_id),
 FOREIGN KEY(project_id,attempt_id) REFERENCES attempts(project_id,id),
 FOREIGN KEY(project_id,batch_id) REFERENCES generation_batches(project_id,id),
 FOREIGN KEY(project_id,lease_id) REFERENCES resource_grants(project_id,id)
) STRICT;
INSERT INTO resource_grants SELECT * FROM saved_resource_grants;
INSERT INTO attempt_permits SELECT * FROM saved_attempt_permits;
DROP TABLE saved_attempt_permits;
DROP TABLE saved_resource_grants;
PRAGMA user_version=9;
`;
