export const revisionSchema = `
ALTER TABLE tasks ADD COLUMN dependency_mode TEXT NOT NULL DEFAULT 'unknown' CHECK(dependency_mode IN ('exact','unknown'));
ALTER TABLE tasks ADD COLUMN gate_scene_id TEXT;
CREATE TABLE revision_projects (
 project_id TEXT PRIMARY KEY REFERENCES projects(id)
) STRICT;
CREATE TABLE revision_edits (
 project_id TEXT NOT NULL REFERENCES projects(id), id TEXT NOT NULL, object_id TEXT NOT NULL, version_id TEXT NOT NULL,
 choice TEXT NOT NULL CHECK(choice IN ('auto','pending','cancel','queue','hold')),
 changes_json TEXT NOT NULL,
 PRIMARY KEY(project_id,id), FOREIGN KEY(project_id,object_id,version_id) REFERENCES versions(project_id,object_id,id)
) STRICT;
CREATE TABLE task_revisions (
 project_id TEXT NOT NULL, edit_id TEXT NOT NULL, old_task_id TEXT NOT NULL, new_task_id TEXT,
 reason TEXT NOT NULL,
 PRIMARY KEY(project_id,old_task_id), UNIQUE(project_id,new_task_id),
 FOREIGN KEY(project_id,edit_id) REFERENCES revision_edits(project_id,id),
 FOREIGN KEY(project_id,old_task_id) REFERENCES tasks(project_id,id),
 FOREIGN KEY(project_id,new_task_id) REFERENCES tasks(project_id,id)
) STRICT;
CREATE TABLE revision_blockers (
 project_id TEXT NOT NULL, edit_id TEXT NOT NULL, task_id TEXT NOT NULL,
 PRIMARY KEY(project_id,edit_id,task_id),
 FOREIGN KEY(project_id,edit_id) REFERENCES revision_edits(project_id,id),
 FOREIGN KEY(project_id,task_id) REFERENCES tasks(project_id,id)
) STRICT;
CREATE TABLE shot_projections (
 project_id TEXT NOT NULL, scene_id TEXT NOT NULL, plan_version_id TEXT NOT NULL,
 shot_id TEXT NOT NULL, shot_version_id TEXT,
 PRIMARY KEY(project_id,scene_id,plan_version_id,shot_id),
 FOREIGN KEY(project_id,scene_id,plan_version_id) REFERENCES plan_revisions(project_id,object_id,version_id),
 FOREIGN KEY(project_id,shot_id,shot_version_id) REFERENCES versions(project_id,object_id,id)
) STRICT;
PRAGMA user_version=5;
`;
