// Authorization is separate from creative Gate and actual executor receipts.
export const authSchema = `
ALTER TABLE processes ADD COLUMN managed INTEGER NOT NULL DEFAULT 0 CHECK(managed IN (0,1));
CREATE TABLE workflow_grants (
 project_id TEXT NOT NULL, process_id TEXT NOT NULL, task_id TEXT NOT NULL, actor TEXT NOT NULL, process_digest TEXT NOT NULL,
 PRIMARY KEY(project_id,task_id),
 FOREIGN KEY(project_id,process_id) REFERENCES processes(project_id,id),
 FOREIGN KEY(project_id,task_id) REFERENCES tasks(project_id,id)
) STRICT;
CREATE TABLE generation_batches (
 project_id TEXT NOT NULL, id TEXT NOT NULL, task_id TEXT NOT NULL, manifest_sha TEXT NOT NULL,
 actor TEXT NOT NULL, max_attempts INTEGER NOT NULL CHECK(max_attempts>0),
 retry_allowed INTEGER NOT NULL CHECK(retry_allowed IN (0,1)),
 release_not_accepted INTEGER NOT NULL CHECK(release_not_accepted IN (0,1)),
 PRIMARY KEY(project_id,id),
 FOREIGN KEY(project_id,task_id) REFERENCES tasks(project_id,id)
) STRICT;
CREATE TABLE resource_grants (
 project_id TEXT NOT NULL, id TEXT NOT NULL, task_id TEXT NOT NULL, manifest_sha TEXT NOT NULL,
 resource TEXT NOT NULL, owner TEXT NOT NULL, expires_at INTEGER NOT NULL,
 mode TEXT NOT NULL CHECK(mode='simulated'),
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
CREATE TABLE reconciliation_notes (
 seq INTEGER PRIMARY KEY, project_id TEXT NOT NULL, attempt_id TEXT NOT NULL, actor TEXT NOT NULL,
 receipt_sha TEXT NOT NULL, evidence TEXT NOT NULL,
 FOREIGN KEY(project_id,attempt_id) REFERENCES attempts(project_id,id)
) STRICT;
PRAGMA user_version=4;
`;
