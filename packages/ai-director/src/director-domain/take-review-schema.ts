export const takeReviewSchema = `
CREATE TABLE take_assessments (
 project_id TEXT NOT NULL, attempt_id TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('technical','director')),
 media_sha TEXT NOT NULL REFERENCES blobs(sha256), command_id TEXT NOT NULL, actor TEXT NOT NULL,
 verdict TEXT NOT NULL CHECK(verdict IN ('pass','fail')), details TEXT NOT NULL,
 PRIMARY KEY(project_id,attempt_id,kind), UNIQUE(project_id,command_id),
 FOREIGN KEY(project_id,attempt_id) REFERENCES task_artifacts(project_id,attempt_id)
) STRICT;
PRAGMA user_version=8;
`;
