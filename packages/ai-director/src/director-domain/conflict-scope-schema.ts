// V6 records are conservatively migrated with their original edit-wide choice/blockers.
// New edits persist the exact scope per replacement task. R3 stores stable potential
// blockers here, including prior terminal sends; dispatch checks their current state.
export const conflictScopeSchema = `
CREATE TABLE revision_task_scope (
 project_id TEXT NOT NULL, task_id TEXT NOT NULL,
 choice TEXT NOT NULL CHECK(choice IN ('auto','pending','cancel','queue','hold')),
 PRIMARY KEY(project_id,task_id),
 FOREIGN KEY(project_id,task_id) REFERENCES tasks(project_id,id)
) STRICT;
CREATE TABLE revision_task_blockers (
 project_id TEXT NOT NULL, task_id TEXT NOT NULL, blocker_id TEXT NOT NULL,
 PRIMARY KEY(project_id,task_id,blocker_id),
 FOREIGN KEY(project_id,task_id) REFERENCES revision_task_scope(project_id,task_id),
 FOREIGN KEY(project_id,blocker_id) REFERENCES tasks(project_id,id)
) STRICT;
INSERT INTO revision_task_scope SELECT r.project_id,r.new_task_id,e.choice FROM task_revisions r
 JOIN revision_edits e ON e.project_id=r.project_id AND e.id=r.edit_id WHERE r.new_task_id IS NOT NULL;
INSERT INTO revision_task_blockers SELECT r.project_id,r.new_task_id,b.task_id FROM task_revisions r
 JOIN revision_blockers b ON b.project_id=r.project_id AND b.edit_id=r.edit_id WHERE r.new_task_id IS NOT NULL;
PRAGMA user_version=7;
`;
