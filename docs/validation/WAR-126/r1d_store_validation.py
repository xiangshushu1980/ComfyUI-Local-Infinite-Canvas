#!/usr/bin/env python3
"""WAR-126 R1d validation. Pure CPU/WSL isolated files, never edits Studio11.
Tests fixed ID across incremental views, replay, reload, CAS conflict and
stale-writer race, self-contained evidence & migration to final candidate JSON.
No P4 evaluation labels are read.
"""
import copy, hashlib, json, math, multiprocessing, os, shutil, tempfile, time
from pathlib import Path
import r1d_scenemap_store as store

ROOT=Path(__file__).resolve().parent
R1C=json.loads((ROOT/"r1c-auto-associations.json").read_text())
sha=hashlib.sha256(store.PLY.read_bytes()).hexdigest()
assert sha==store.PLY_SHA,"Frozen Studio11 PLY changed"
o=store.mask_input_from_r1c()
assert len(o)==20
byframe={}
for row in o:byframe.setdefault(row["frame"],[]).append(row)
assert len(byframe)==6 and sorted(byframe)==[1,24,48,71,94,141]
def stateGroups(s):
 return sorted(tuple(sorted(obj["observationIds"])) for obj in s["objects"])
r1cGroups=sorted(tuple(sorted(obj["observations"])) for obj in R1C["objects"])
def id_map(s):
 return {oid:obj["id"] for obj in s["objects"] for oid in obj["observationIds"]}
def race_worker(path, row, expected, queue):
 try:
  r,changed=store.commit(Path(path),[row],expected)
  queue.put(("SUCCESS",r["revision"],changed))
 except Exception as e:queue.put((type(e).__name__,str(e),None))
t0=time.perf_counter()
with tempfile.TemporaryDirectory(prefix="war126-r1d-") as work:
 folder=Path(work);path=folder/"state.json"
 # initialize first frame, then add 24+48, 71, 94+141; this order is true time progression.
 stages=[[1],[24,48],[71],[94,141]]
 revisions=[];membersBefore={}
 for stage in stages:
  incoming=[row for f in stage for row in byframe[f]]
  cur=json.loads(path.read_text()) if path.exists() else store.blank_state()
  old_map=id_map(cur)
  new,changed=store.commit(path,incoming,cur["revision"])
  assert changed
  for oid,stable in old_map.items():assert id_map(new)[oid]==stable,(oid,stable,id_map(new).get(oid))
  assert new["revision"]==cur["revision"]+1
  revisions.append({"revision":new["revision"],"frames":stage,"objects":len(new["objects"]),"objectsIds":[x["id"] for x in new["objects"]],"observations":len(new["observations"])})
  membersBefore=new
  # replay with reverse order: idempotent, revision unchanged.
  repeated,repeatedChange=store.commit(path,list(reversed(incoming)),new["revision"])
  assert not repeatedChange and repeated["revision"]==new["revision"]
  # Simulate independent process reload: read JSON from disk again, verify evidence.
  fromdisk=json.loads(path.read_text())
  for row in fromdisk["observations"].values():
   assert len(store.decode_indices(row))==row["selectedSplatCount"]
 final=json.loads(path.read_text())
 assert len(final["observations"])==20
 assert len(final["objects"])==5
 assert stateGroups(final)==r1cGroups, "R1d full repartition differs from R1c"
 assert all(obj["collider"] is None and not obj["mayUseForNavigation"] for obj in final["objects"])
 assert sum(obj["independentViewCount"]==1 for obj in final["objects"])==1
 # Verify complete embedded evidence: restage from stored JSON without reading /tmp lift files or blind manifest.
 restored=store.blank_state()
 all_embedded=list(final["observations"].values())
 restored,changed=store.apply_update(restored,all_embedded,0)
 assert changed and stateGroups(restored)==stateGroups(final)
 assert len(restored["objects"])==5
 # CAS stale write must be rejected (no lost update).
 stale=False
 try:store.commit(path,[o[0]],final["revision"]-1)
 except RuntimeError as e:stale="CAS_CONFLICT" in str(e)
 assert stale
 # Tampered existing observation ID must be rejected.
 altered=copy.deepcopy(o[0]);altered["score"]=round(altered["score"]+.01,5)
 conflict=False
 try:store.commit(path,[altered],final["revision"])
 except RuntimeError as e:conflict="OBSERVATION_ID_CONTENT_CONFLICT" in str(e)
 assert conflict
 # Renamed same mask from same frame must be detected.
 duplicate=copy.deepcopy(o[0]);duplicate["observationId"]="forged-duplicate-mask"
 renamed=False
 try:store.commit(path,[duplicate],final["revision"])
 except RuntimeError as e:renamed="IDENTICAL_MASK_RENAMED" in str(e)
 assert renamed
 # Even exact duplicate geometry/labels but from DIFFERENT same-frame masks cannot merge.
 cloned=copy.deepcopy(o[0]);cloned["observationId"]="synthetic-sameframe-different-mask";cloned["maskSha256"]="f"*64
 trial,_=store.apply_update(final,[cloned],final["revision"])
 cid=id_map(trial)[cloned["observationId"]]
 assert cid!=id_map(trial)[o[0]["observationId"]]
 # No new 3D geometry/Collider cert on synthetic data.
 assert next(x for x in trial["objects"] if x["id"]==cid)["collider"] is None
 # Two truly concurrent writers with same rev; only one succeeds, the loser must retry.
 concurrency=folder/"race.json"
 a=store.blank_state()
 a,_=store.commit(concurrency,byframe[1],0)
 start=a["revision"]
 writer_rows=byframe[24][:2]
 assert len(writer_rows)==2
 ctx=multiprocessing.get_context("fork");queue=ctx.Queue()
 p1=ctx.Process(target=race_worker,args=(str(concurrency),writer_rows[0],start,queue))
 p2=ctx.Process(target=race_worker,args=(str(concurrency),writer_rows[1],start,queue))
 p1.start();p2.start()
 p1.join(15);p2.join(15)
 assert p1.exitcode==0 and p2.exitcode==0
 race=[queue.get(timeout=2),queue.get(timeout=2)]
 assert sum(x[0]=="SUCCESS" for x in race)==1,race
 assert sum(x[0]=="RuntimeError" and "CAS_CONFLICT" in x[1] for x in race)==1,race
 winner=json.loads(concurrency.read_text())
 assert winner["revision"]==start+1
 loser=[x for x in writer_rows if x["observationId"] not in winner["observations"]]
 assert len(loser)==1
 recovered,_=store.commit(concurrency,loser,winner["revision"])
 assert recovered["revision"]==start+2 and all(x["observationId"] in recovered["observations"] for x in writer_rows)
 # The final independent artifact is exactly the stage-replayed, not synthetic/race copy.
 shutil.copy2(path,ROOT/"r1d-scenemap-state-v1.json")
 finalhash=hashlib.sha256((ROOT/"r1d-scenemap-state-v1.json").read_bytes()).hexdigest()
 qa={
  "stage":"R1d",
  "scenario":"offline append-only SceneMap evidence, stable IDs and atomic CAS",
  "sourcePlySha256":sha,
  "onlyUsedStudio11Data":True,"usedP4Oracle":False,
  "stages":revisions,"finalObjectCount":len(final["objects"]),
  "r1cGroupEquality":True,"persistentOldObjectIdsSurvivedAllUpdates":True,
  "revisionCasRejectsStale":stale,"idempotentReplayNoRevision":True,
  "tamperedObservationRejected":conflict,"renamedIdenticalMaskRejected":renamed,
  "sameFrameCloneCannotJoin":True,"embeddedEvidenceRestoredWithoutTmpIndices":True,
  "raceTwoWriters":{"results":race,"oneSuccessOneConflict":True,
      "bothAcceptedAfterLoserRetry":True},
  "artifact":"r1d-scenemap-state-v1.json","artifactSHA256":finalhash,
  "runtimeSeconds":round(time.perf_counter()-t0,3),
  "gpuUsed":False,"rendered":False,"blenderAgentInvoked":False,
  "caveats":["Only Studio11; no second-scene semantic association passed",
            "Stable ID is preservation within persistent append-only scene history, not cross-project identity",
            "Atomic file CAS on WSL local filesystem requires single filesystem and supports flock in these tests",
            "No actually reliable Room, Portal, Floor, NavMesh or collider certified"]
 }
 (ROOT/"r1d-state-validation.json").write_text(json.dumps(qa,indent=2)+"\n")
 print(json.dumps(qa,indent=2))
