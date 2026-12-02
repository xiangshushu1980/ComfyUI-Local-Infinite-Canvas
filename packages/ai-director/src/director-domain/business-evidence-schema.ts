import type {DatabaseSync} from "node:sqlite";
// Publication ordering is now a durable contract: historical rows cannot be edited,
// removed, or inserted before an existing publication of the same object.
export const evidenceSchema=`
CREATE TABLE batch_manifests(
 project_id TEXT NOT NULL, batch_id TEXT NOT NULL, manifest_json TEXT NOT NULL,
 PRIMARY KEY(project_id,batch_id),
 FOREIGN KEY(project_id,batch_id) REFERENCES generation_batches(project_id,id)
) STRICT;
CREATE TRIGGER bid_manifest_no_update BEFORE UPDATE ON batch_manifests BEGIN SELECT RAISE(ABORT,'immutable batch manifest'); END;
CREATE TRIGGER bid_manifest_no_delete BEFORE DELETE ON batch_manifests BEGIN SELECT RAISE(ABORT,'immutable batch manifest'); END;
CREATE TABLE blocking_ids(
 project_id TEXT NOT NULL REFERENCES projects(id), ordinal INTEGER NOT NULL CHECK(ordinal BETWEEN 1 AND 2147483647),
 bundle_sha TEXT NOT NULL CHECK(length(bundle_sha)=64), scene_id TEXT NOT NULL,
 plan_version_id TEXT NOT NULL, attempt_id TEXT NOT NULL,
 PRIMARY KEY(project_id,ordinal), UNIQUE(project_id,bundle_sha),
 FOREIGN KEY(project_id,scene_id,plan_version_id) REFERENCES plan_revisions(project_id,object_id,version_id),
 FOREIGN KEY(project_id,attempt_id) REFERENCES task_artifacts(project_id,attempt_id)
) STRICT;
CREATE TRIGGER bid_blocking_no_update BEFORE UPDATE ON blocking_ids BEGIN SELECT RAISE(ABORT,'immutable blocking identity'); END;
CREATE TRIGGER bid_blocking_no_delete BEFORE DELETE ON blocking_ids BEGIN SELECT RAISE(ABORT,'immutable blocking identity'); END;
CREATE TRIGGER bid_pub_no_update BEFORE UPDATE ON publications BEGIN SELECT RAISE(ABORT,'immutable publication'); END;
CREATE TRIGGER bid_pub_no_delete BEFORE DELETE ON publications BEGIN SELECT RAISE(ABORT,'immutable publication'); END;
CREATE TRIGGER bid_pub_order AFTER INSERT ON publications WHEN EXISTS(
 SELECT 1 FROM publications p WHERE p.project_id=NEW.project_id AND p.object_id=NEW.object_id AND p.seq>NEW.seq
) BEGIN SELECT RAISE(ABORT,'publication order regression'); END;
PRAGMA user_version=11;
`;
export function versionHistory(db:DatabaseSync,p:string,o:string){
 const rows=db.prepare(`SELECT v.id,v.parent_id,v.sha256,p.seq FROM versions v LEFT JOIN publications p
 ON p.project_id=v.project_id AND p.object_id=v.object_id AND p.version_id=v.id
 WHERE v.project_id=? AND v.object_id=? ORDER BY p.seq`).all(p,o);
 const seen=new Set<string>();
 for(const r of rows){
  if(!Number.isSafeInteger(r.seq)||Number(r.seq)<1||r.parent_id!==null&&!seen.has(String(r.parent_id)))throw Error("incomplete or unordered publication history");
  seen.add(String(r.id));
 }
 return rows;
}
export function validatePublicationHistory(db:DatabaseSync){
 for(const o of db.prepare("SELECT project_id,id FROM objects WHERE kind IN ('shot','segment')").all())versionHistory(db,String(o.project_id),String(o.id));
}

