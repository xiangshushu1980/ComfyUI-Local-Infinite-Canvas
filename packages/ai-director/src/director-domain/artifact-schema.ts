export const artifactSchema = `
ALTER TABLE tasks ADD COLUMN result_kind TEXT NOT NULL DEFAULT 'receipt' CHECK(result_kind IN ('receipt','segment','take','plan-candidate','shot-evidence'));
CREATE TABLE task_artifacts (
 project_id TEXT NOT NULL, attempt_id TEXT NOT NULL, object_id TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('segment','take','plan-candidate','shot-evidence')),
 sha256 TEXT NOT NULL REFERENCES blobs(sha256), version_id TEXT,
 initial_applicable INTEGER NOT NULL CHECK(initial_applicable IN (0,1)),
 simulated INTEGER NOT NULL CHECK(simulated IN (0,1)),
 PRIMARY KEY(project_id,attempt_id),
 FOREIGN KEY(project_id,attempt_id) REFERENCES attempts(project_id,id),
 FOREIGN KEY(project_id,object_id) REFERENCES objects(project_id,id),
 FOREIGN KEY(project_id,object_id,version_id) REFERENCES versions(project_id,object_id,id)
) STRICT;
CREATE TABLE output_invalidations (
 project_id TEXT NOT NULL, task_id TEXT NOT NULL, cause_attempt_id TEXT NOT NULL,
 PRIMARY KEY(project_id,task_id),
 FOREIGN KEY(project_id,task_id) REFERENCES tasks(project_id,id),
 FOREIGN KEY(project_id,cause_attempt_id) REFERENCES attempts(project_id,id)
) STRICT;
CREATE TABLE take_choices (
 project_id TEXT NOT NULL, command_id TEXT NOT NULL, digest TEXT NOT NULL,
 segment_id TEXT NOT NULL, segment_version_id TEXT NOT NULL,
 take_id TEXT NOT NULL, take_version_id TEXT NOT NULL, attempt_id TEXT NOT NULL,
 verdict TEXT NOT NULL CHECK(verdict IN ('selected','rejected')),
 previous_choice TEXT, actor TEXT NOT NULL,
 PRIMARY KEY(project_id,command_id),
 FOREIGN KEY(project_id,segment_id,segment_version_id) REFERENCES versions(project_id,object_id,id),
 FOREIGN KEY(project_id,take_id,take_version_id) REFERENCES versions(project_id,object_id,id),
 FOREIGN KEY(project_id,attempt_id) REFERENCES task_artifacts(project_id,attempt_id),
 FOREIGN KEY(project_id,previous_choice) REFERENCES take_choices(project_id,command_id)
) STRICT;
CREATE TABLE current_take_choices (
 project_id TEXT NOT NULL, segment_id TEXT NOT NULL, command_id TEXT NOT NULL,
 PRIMARY KEY(project_id,segment_id),
 FOREIGN KEY(project_id,command_id) REFERENCES take_choices(project_id,command_id)
) STRICT;
CREATE TABLE plan_candidate_acceptances (
 project_id TEXT NOT NULL, attempt_id TEXT NOT NULL, version_id TEXT NOT NULL, command_id TEXT NOT NULL,
 PRIMARY KEY(project_id,attempt_id), UNIQUE(project_id,command_id),
 FOREIGN KEY(project_id,attempt_id) REFERENCES task_artifacts(project_id,attempt_id)
) STRICT;
CREATE TABLE attempt_external_ids (
 project_id TEXT NOT NULL, attempt_id TEXT NOT NULL,
 namespace TEXT NOT NULL CHECK(namespace IN ('gatewayTaskId','comfyPromptId')), external_id TEXT NOT NULL,
 PRIMARY KEY(project_id,attempt_id,namespace), UNIQUE(namespace,external_id),
 FOREIGN KEY(project_id,attempt_id) REFERENCES attempts(project_id,id)
) STRICT;
PRAGMA user_version=6;
`;
