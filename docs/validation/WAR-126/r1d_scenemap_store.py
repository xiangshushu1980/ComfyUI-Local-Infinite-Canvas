#!/usr/bin/env python3
"""WAR-126 R1d: persistent offline SceneMap evidence + stable object IDs.
- Preserves observations and zlib-compressed per-view Gaussian indices in JSON:
  reloads without /tmp/r1c-lifts or the R1c blind feature files.
- Monotonic stable object IDs, incremental view ingest, revision-CAS under flock,
  atomic write, duplicate no-op, same-frame exclusivity, class gate.
- Scope: Studio11 500k PLY CPU sample; not production Blender Agent API.
- NEVER imports or reads P4 oracle/reference labels.
"""
from __future__ import annotations
import base64, copy, hashlib, json, os, tempfile, zlib, fcntl, math
from pathlib import Path
from collections import Counter
import numpy as np

ROOT=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-126")
PLY=Path("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply")
PLY_SHA="397256399e87946e5d438406f80c94b2b72ad2910e1a6e345380f2a8a5d502ba"
MAX_XY=.45
MINCOVER=.55
DEPTH_BAND=.75
SAMPLE_N=500000
STRIDE_BYTES=68
SCHEMA="WAR126/SceneMap-State-v0.2"
def hash_bytes(b:bytes)->str:return hashlib.sha256(b).hexdigest()
def encode_indices(a:np.ndarray)->str:
 a=np.sort(np.asarray(a,dtype="<u4"))
 assert np.all(a[:-1]<a[1:])
 return base64.b64encode(zlib.compress(a.tobytes(),level=9)).decode("ascii")
def decode_indices(o:dict)->np.ndarray:
 raw=zlib.decompress(base64.b64decode(o["indicesZlibB64"]))
 assert hash_bytes(raw)==o["indicesSha256"], "Corrupted embedded splat evidence"
 a=np.frombuffer(raw,dtype="<u4")
 assert len(a)==o["selectedSplatCount"] and np.all(a[:-1]<a[1:])
 return a
def as_frozen_observation(row:dict,blind:dict,band="0.75")->dict:
 assert row["observationId"]==blind["observationId"]
 path=Path(row["perBand"][band]["indicesPath"])
 idx=np.fromfile(path,dtype="<u4")
 assert len(idx)==row["perBand"][band]["selected"]
 raw=idx.astype("<u4",copy=False).tobytes()
 assert len(idx)>0
 o={
  "observationId":row["observationId"],"frame":row["frame"],"label":row["label"],
  "score":row["score"],"edgeCropped":blind["edgeCropped"],
  "bbox":row["bbox"],"maskSha256":blind["maskSha256"],"sourceMask":blind["maskFile"],
  "centroidBlenderXYZ":row["perBand"][band]["centroidBlenderXYZ"],
  "selectedSplatCount":len(idx),"indicesSha256":hash_bytes(raw),
  "indicesZlibB64":encode_indices(idx),
  "cameraSource":"WAR116 P2 orbit45 141f frozen camera JSON",
  "evidenceKind":"measured visible Gaussian mask backprojection",
 }
 return o
def match_pair(a:dict,b:dict,arrays:dict)->dict|None:
 if a["label"]!=b["label"] or a["frame"]==b["frame"]:return None
 aa=np.array(a["centroidBlenderXYZ"][:2],dtype=float)
 bb=np.array(b["centroidBlenderXYZ"][:2],dtype=float)
 xy=float(np.linalg.norm(aa-bb))
 ai=arrays[a["observationId"]];bi=arrays[b["observationId"]]
 overlap=int(np.intersect1d(ai,bi,assume_unique=True).size)
 cover=overlap/max(1,min(len(ai),len(bi)))
 return dict(xy=xy,cover=cover,overlap=overlap,score=cover-.15*xy)
def partition(data:dict)->list[list[str]]:
 observations=sorted(data.values(),key=lambda x:x["observationId"])
 if not observations:return []
 arrays={x["observationId"]:decode_indices(x) for x in observations}
 edges=[]
 for i,a in enumerate(observations):
  for j in range(i+1,len(observations)):
   b=observations[j];s=match_pair(a,b,arrays)
   if s and s["xy"]<=MAX_XY and s["cover"]>=MINCOVER:
    edges.append((s["score"],a["observationId"],b["observationId"],i,j))
 edges.sort(key=lambda x:(-x[0],x[1],x[2]))
 groups={i:[i] for i in range(len(observations))}
 owner=list(range(len(observations)))
 for _,aid,bid,i,j in edges:
  x,y=owner[i],owner[j]
  if x==y:continue
  left,right=groups[x],groups[y]
  if {observations[k]["frame"] for k in left}&{observations[k]["frame"] for k in right}:continue
  if {observations[k]["label"] for k in left}|{observations[k]["label"] for k in right}!={observations[i]["label"]}:continue
  if not all((s:=match_pair(observations[a],observations[b],arrays)) is not None
   and s["xy"]<=MAX_XY and s["cover"]>=MINCOVER
   for a in left for b in right):continue
  keep=min(x,y);lose=max(x,y)
  groups[keep]=sorted(left+right)
  del groups[lose]
  for k in groups[keep]:owner[k]=keep
 result=[sorted(observations[k]["observationId"] for k in group) for group in groups.values()]
 result.sort(key=lambda group:(group[0],len(group)))
 return result
def ply_xyz_memmap()->np.memmap:
 with PLY.open("rb") as f:
  header=b""
  while not header.endswith(b"end_header\n"):
   line=f.readline()
   if not line:raise ValueError("Missing PLY end_header")
   header+=line
 assert PLY.stat().st_size-len(header)==SAMPLE_N*STRIDE_BYTES, "Frozen PLY shape changed"
 return np.memmap(PLY,offset=len(header),dtype="<f4",mode="r",shape=(SAMPLE_N,17))
def group_geometry(data:dict,member_ids:list[str],points:np.memmap)->dict:
 vote=np.zeros(SAMPLE_N,dtype=np.uint8)
 views=set()
 for oid in member_ids:
  o=data[oid]
  assert o["frame"] not in views,"same camera double counted"
  views.add(o["frame"])
  vote[decode_indices(o)]+=1
 ids=np.flatnonzero(vote>=2) if len(views)>1 else np.flatnonzero(vote>=1)
 allids=np.flatnonzero(vote>0)
 xyz=np.asarray(points[ids,:3],dtype=np.float64) if len(ids) else np.zeros((0,3))
 return {
  "observedSplatCount":int(len(allids)),
  "multiViewSupportedSplatCount":int(np.count_nonzero(vote>=2)),
  "estimatedCenterXYZ":xyz.mean(0).tolist() if len(xyz) else None,
  "visibleSplatBoundsXYZ":{"min":xyz.min(0).tolist(),"max":xyz.max(0).tolist()} if len(xyz) else None,
  "boundsAreVisibleSplatOnly":True,
  "geometryVerified":False
 }
def blank_state()->dict:
 return {"schema":SCHEMA,"sceneId":"Studio11","revision":0,"nextObjectSeq":1,
  "sourcePlySha256":PLY_SHA,
  "policy":{"maxXYDistanceM":MAX_XY,"minSplatCoverage":MINCOVER,"depthBandM":DEPTH_BAND,"maskMinScore":.5,
   "strictSameFrameUniqueness":True,"crossClassMergeForbidden":True},
  "observations":{},"objects":[],"aliases":[],"events":[]}
def stable_assign(old_objects:list[dict],groups:list[list[str]],next_seq:int):
 # Given new partitions and prior IDs, maximize observation continuity.
 candidates=[]
 for gi,group in enumerate(groups):
  gs=set(group)
  for old in old_objects:
   overlap=len(gs&set(old["observationIds"]))
   if overlap:
    candidates.append((-overlap,old["createdRevision"],old["id"],gi))
 candidates.sort()
 assigned={}
 used_old=set()
 for neg,rev,oid,gi in candidates:
  if gi not in assigned and oid not in used_old:
   assigned[gi]=oid;used_old.add(oid)
 new=[]
 for i,g in enumerate(groups):
  if i not in assigned:
   assigned[i]=f"obj-{next_seq:04d}"
   next_seq+=1
 return assigned,next_seq
def rebuild(previous:dict,changed:dict,new_rev:int)->tuple[list[dict],list[dict]]:
 groups=partition(changed)
 assign,next_seq=stable_assign(previous["objects"],groups,previous["nextObjectSeq"])
 oldmap={o["id"]:o for o in previous["objects"]}
 points=ply_xyz_memmap()
 objects=[]
 for idx,members in enumerate(groups):
  oid=assign[idx];old=oldmap.get(oid)
  rows=[changed[k] for k in members]
  frames=[x["frame"] for x in rows]
  assert len(frames)==len(set(frames)),(oid,"duplicate frame")
  label=rows[0]["label"]
  assert len({x["label"] for x in rows})==1
  geo=group_geometry(changed,members,points)
  objects.append({
   "id":oid,"label":label,"observationIds":members,
   "createdRevision":old["createdRevision"] if old else new_rev,
   "lastUpdatedRevision":new_rev,
   "sourceFrames":sorted(frames),"independentViewCount":len(frames),
   "confidence":{"semantic":{"status":"multi-view" if len(frames)>=2 else "single-view-unconfirmed",
     "meanMaskScore":round(sum(x["score"] for x in rows)/len(rows),4)},
     "position":{"status":"tentative-multiview" if len(frames)>=2 and geo["multiViewSupportedSplatCount"]>100 else "insufficient",
       "internalOcclusion":"UNKNOWN","edgeCroppedViewCount":sum(bool(x["edgeCropped"]) for x in rows)},
     "geometry":{"status":"unverified"},"collider":{"status":"none"}},
   **geo,"roomId":None,"collider":None,"mayUseForNavigation":False
  })
 oldids=set(oldmap)
 currentids={o["id"] for o in objects}
 aliases=[]
 for oid in sorted(oldids-currentids):
  prior=set(oldmap[oid]["observationIds"])
  links=sorted(((len(prior&set(g)),assign[i]) for i,g in enumerate(groups)),reverse=True)
  to=links[0][1] if links and links[0][0] else None
  aliases.append({"retiredId":oid,"replacedBy":to,"reason":"MERGE_OR_REPARTITION","revision":new_rev,
                  "doNotSilentlyRedirect":True})
 previous["nextObjectSeq"]=next_seq
 return sorted(objects,key=lambda x:x["id"]),aliases
def apply_update(state:dict,incoming:list[dict],expected_revision:int)->tuple[dict,bool]:
 if state["revision"]!=expected_revision:raise RuntimeError(f"CAS_CONFLICT expected={expected_revision} actual={state['revision']}")
 if state["schema"]!=SCHEMA or state["sourcePlySha256"]!=PLY_SHA:raise RuntimeError("Source/Schema mismatch")
 old=state["observations"]
 new=copy.deepcopy(state)
 changed=0
 seen_ids=set()
 for row in incoming:
  oid=row["observationId"]
  if oid in seen_ids:raise RuntimeError("DUPLICATE_OBSERVATION_IN_BATCH "+oid)
  seen_ids.add(oid)
  if row["score"]<new["policy"]["maskMinScore"]:raise RuntimeError("INVALID_LOW_SCORE "+oid)
  if len(decode_indices(row))<=0:raise RuntimeError("EMPTY_GAUSSIAN_LIFT")
  if oid in old:
   if old[oid]!=row:raise RuntimeError("OBSERVATION_ID_CONTENT_CONFLICT "+oid)
   continue
  if any(x["frame"]==row["frame"] and x["maskSha256"]==row["maskSha256"] for x in new["observations"].values()):
   raise RuntimeError("IDENTICAL_MASK_RENAMED "+oid)
  new["observations"][oid]=row;changed+=1
 if not changed:return state,False
 new_rev=state["revision"]+1
 objects,aliases=rebuild(new,new["observations"],new_rev)
 new["objects"]=objects
 new["aliases"].extend(aliases)
 new["revision"]=new_rev
 new["events"].append({"revision":new_rev,"acceptedObservations":changed,"objectCount":len(objects),
  "activeObjectIds":[o["id"] for o in objects],"retired":aliases})
 return new,True
def commit(path:Path,incoming:list[dict],expected_revision:int)->tuple[dict,bool]:
 path.parent.mkdir(parents=True,exist_ok=True)
 with (path.with_suffix(path.suffix+".lock")).open("a+") as lock:
  fcntl.flock(lock,fcntl.LOCK_EX)
  state=json.loads(path.read_text()) if path.is_file() else blank_state()
  # Optional source read-only guard; the full hash check is performed by the validation harness.
  if PLY.stat().st_size!=34000527:raise RuntimeError("Frozen source changed length")
  updated,changed=apply_update(state,incoming,expected_revision)
  if changed:
   tmp=path.with_suffix(path.suffix+".tmp")
   with tmp.open("w") as f:
    json.dump(updated,f,indent=2,ensure_ascii=False)
    f.write("\n")
    f.flush();os.fsync(f.fileno())
   os.replace(tmp,path)
  return updated,changed
def current_objects(path:Path)->list[dict]:
 return json.loads(path.read_text())["objects"]
def mask_input_from_r1c()->list[dict]:
 features=json.loads((ROOT/"r1c-features.json").read_text())
 blind=json.loads((ROOT/"r1c-observations-blind.json").read_text())
 rows={x["observationId"]:x for x in features["rows"]}
 b={x["observationId"]:x for x in blind["observations"]}
 assert set(rows).issubset(set(b))
 return [as_frozen_observation(rows[oid],b[oid]) for oid in sorted(rows)]
if __name__=="__main__":
 print("Library for offline atomic SceneMap state store. Run r1d_store_validation.py for validation.")
