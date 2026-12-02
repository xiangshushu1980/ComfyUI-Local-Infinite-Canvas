// Only server-owned review records are used by the frozen validator.
export const gateSchema = `
CREATE TABLE plan_revisions (
 project_id TEXT NOT NULL, object_id TEXT NOT NULL, version_id TEXT NOT NULL,
 plan_id TEXT NOT NULL, revision_id TEXT NOT NULL, plan_sha TEXT NOT NULL,
 PRIMARY KEY(project_id,object_id,version_id),
 UNIQUE(project_id,plan_id,revision_id),
 FOREIGN KEY(project_id,object_id,version_id) REFERENCES versions(project_id,object_id,id)
) STRICT;
CREATE TABLE plan_reviews (
 project_id TEXT NOT NULL, object_id TEXT NOT NULL, version_id TEXT NOT NULL,
 reviewer TEXT NOT NULL, checks_json TEXT NOT NULL, risks_json TEXT NOT NULL,
 PRIMARY KEY(project_id,object_id,version_id),
 FOREIGN KEY(project_id,object_id,version_id) REFERENCES plan_revisions(project_id,object_id,version_id)
) STRICT;
CREATE TABLE plan_decisions (
 project_id TEXT NOT NULL, object_id TEXT NOT NULL, version_id TEXT NOT NULL,
 id TEXT NOT NULL, reviewer TEXT NOT NULL, decision_json TEXT NOT NULL,
 PRIMARY KEY(project_id,object_id,version_id,id),
 FOREIGN KEY(project_id,object_id,version_id) REFERENCES plan_reviews(project_id,object_id,version_id)
) STRICT;
PRAGMA user_version=3;
`;
