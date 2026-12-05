// Shared Story-level registry. Recycle is presentation/availability state,
 // never removal of immutable identities or blobs.
export const recycleSchema=`
CREATE TABLE IF NOT EXISTS recycle_items (
 project_id TEXT NOT NULL REFERENCES projects(id),
 kind TEXT NOT NULL,
 ref TEXT NOT NULL,
 deleted_at INTEGER NOT NULL,
 PRIMARY KEY(project_id,kind,ref)
);
PRAGMA user_version=15;
`;
