// Additive migration. No existing domain rows are rewritten.
export const taskSchema = `
CREATE TABLE processes (
 project_id TEXT NOT NULL REFERENCES projects(id), id TEXT NOT NULL,
 command_id TEXT NOT NULL, digest TEXT NOT NULL, paused INTEGER NOT NULL DEFAULT 0 CHECK(paused IN (0,1)),
 PRIMARY KEY(project_id,id), UNIQUE(project_id,command_id)
) STRICT;
CREATE TABLE tasks (
 project_id TEXT NOT NULL, id TEXT NOT NULL, process_id TEXT NOT NULL, task_key TEXT NOT NULL,
 role TEXT NOT NULL, executor TEXT NOT NULL, target_id TEXT NOT NULL, expected_parent TEXT,
 policy TEXT NOT NULL CHECK(policy IN ('local','gate','gpu')), parameters TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('waiting','active','succeeded','failed','cancelled','superseded')),
 reason TEXT NOT NULL DEFAULT '', retry INTEGER NOT NULL DEFAULT 0 CHECK(retry IN (0,1)),
 PRIMARY KEY(project_id,id), UNIQUE(project_id,process_id,task_key),
 FOREIGN KEY(project_id,process_id) REFERENCES processes(project_id,id),
 FOREIGN KEY(project_id,target_id) REFERENCES objects(project_id,id),
 FOREIGN KEY(project_id,target_id,expected_parent) REFERENCES versions(project_id,object_id,id)
) STRICT;
CREATE TABLE task_inputs (
 project_id TEXT NOT NULL, task_id TEXT NOT NULL, object_id TEXT NOT NULL, version_id TEXT NOT NULL,
 PRIMARY KEY(project_id,task_id,object_id),
 FOREIGN KEY(project_id,task_id) REFERENCES tasks(project_id,id),
 FOREIGN KEY(project_id,object_id,version_id) REFERENCES versions(project_id,object_id,id)
) STRICT;
CREATE TABLE task_deps (
 project_id TEXT NOT NULL, task_id TEXT NOT NULL, dependency_id TEXT NOT NULL,
 PRIMARY KEY(project_id,task_id,dependency_id),
 FOREIGN KEY(project_id,task_id) REFERENCES tasks(project_id,id),
 FOREIGN KEY(project_id,dependency_id) REFERENCES tasks(project_id,id)
) STRICT;
CREATE TABLE attempts (
 project_id TEXT NOT NULL, id TEXT NOT NULL, task_id TEXT NOT NULL, ordinal INTEGER NOT NULL,
 executor TEXT NOT NULL, request_id TEXT NOT NULL UNIQUE, request_json TEXT NOT NULL, request_sha TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('claimed','intent','running','unknown','success','failed','cancelled','notAccepted')),
 external_id TEXT, cancel_requested INTEGER NOT NULL DEFAULT 0 CHECK(cancel_requested IN (0,1)),
 disputed INTEGER NOT NULL DEFAULT 0 CHECK(disputed IN (0,1)),
 receipt_json TEXT, result_sha TEXT REFERENCES blobs(sha256), applicable INTEGER NOT NULL DEFAULT 0 CHECK(applicable IN (0,1)),
 PRIMARY KEY(project_id,id), UNIQUE(project_id,task_id,ordinal),
 FOREIGN KEY(project_id,task_id) REFERENCES tasks(project_id,id)
) STRICT;
CREATE UNIQUE INDEX attempt_active_task ON attempts(project_id,task_id) WHERE state IN ('claimed','intent','running','unknown');
CREATE UNIQUE INDEX attempt_external ON attempts(executor,external_id) WHERE external_id IS NOT NULL;
CREATE TABLE receipt_conflicts (
 seq INTEGER PRIMARY KEY, project_id TEXT NOT NULL, attempt_id TEXT NOT NULL, detail TEXT NOT NULL,
 UNIQUE(project_id,attempt_id,detail),
 FOREIGN KEY(project_id,attempt_id) REFERENCES attempts(project_id,id)
) STRICT;
PRAGMA user_version=2;
`;
