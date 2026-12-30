#!/usr/bin/env python3
"""WAR-126 R2 3D CPU multi-view label-consistency and instance-association stress.
Input: existing CPU YOLO masks lifted by original segment-3gs; no frozen P4 oracle,
no GPU/new model. Unit is old courtyard BU, NOT meters.
"""
import json,hashlib,math,statistics
from pathlib import Path
from collections import Counter
import numpy as np
import r1d_scenemap_store as store
R=Path(__file__).resolve().parent
source=json.loads((R/"r2-courtyard-lift-results.json").read_text())
items=source["observations"]
assert len(items)==34
def prepare(band,score):
 rows=[]
 for x in items:
  if x['confidence']<score:continue
  part=x["byBand"][band]
  if not part["count"]:continue
  arr=np.fromfile(part["indicesPath"],dtype="<u4")
  if not len(arr):continue
  rows.append({
   "observationId":x["observationId"],"frame":x["cameraKey"],
   "label":x["label"],"score":x["confidence"],
   "centroidBlenderXYZ":part["centroidBlenderXYZ"],
   "selectedSplatCount":len(arr),
   "indicesSha256":hashlib.sha256(arr.tobytes()).hexdigest(),
   "indicesZlibB64":store.encode_indices(arr),
  })
 return rows
records=[]
for band in ["0.20","0.40","0.80","1.60"]:
 for score in [.12,.20,.25,.30]:
  rows=prepare(band,score)
  # R1d partition routine uses the same geometry agreement from Studio11,
  # but its threshold units are BU in courtyard; never label m.
  groups=store.partition({x["observationId"]:x for x in rows})
  groups_map={x["observationId"]:x for x in rows}
  paired=[g for g in groups if len(g)>=2]
  mixed=0;sameframe=0
  for g in groups:
   labels={groups_map[k]["label"] for k in g}
   frames={groups_map[k]["frame"] for k in g}
   if len(labels)>1:mixed+=1
   if len(frames)!=len(g):sameframe+=1
  assert not mixed and not sameframe
  records.append({
   "depthBandBU":float(band),"confidenceThreshold":score,
   "observationCount":len(rows),
   "categories":dict(Counter(o["label"] for o in rows)),
   "numberOfClusters":len(groups),
   "multiViewClusters":len(paired),
   "multiViewObservations":sum(len(g) for g in paired),
   "singletons":len(groups)-len(paired),
   "crossClassMerges":mixed,
   "sameCameraDuplicateMerges":sameframe,
   "groups":[{"members":g,"label":groups_map[g[0]]["label"],
     "distinctCameraViews":len(g),
     "coordsBU":[groups_map[k]["centroidBlenderXYZ"] for k in g]} for g in groups]
  })
# Track same observed regions across A,D, and same track through time.
baseline=next(r for r in records if r["depthBandBU"]==.4 and r["confidenceThreshold"]==.25)
byBand={r["depthBandBU"]:r for r in records if r["confidenceThreshold"]==.25}
validPositions=[x for x in items if x["label"]=="potted plant" and x["confidence"]>=.25]
movement={
 "sameClass2DCount":len(validPositions),
 "plantLabelConfidenceRange":[min(x['confidence'] for x in validPositions),max(x['confidence'] for x in validPositions)],
 "plantCandidateCentroidBoundsBU":{
  "X":[min(x['byBand']['0.40']['centroidBlenderXYZ'][0] for x in validPositions),max(x['byBand']['0.40']['centroidBlenderXYZ'][0] for x in validPositions)],
  "Y":[min(x['byBand']['0.40']['centroidBlenderXYZ'][1] for x in validPositions),max(x['byBand']['0.40']['centroidBlenderXYZ'][1] for x in validPositions)]
 }}
report={
 "stage":"WAR-126 R2 second scene automatic class/mask lift and cautious clustering",
 "classificationTrusted":False,
 "sourceClassWarnings":[
  "YOLO COCO category potted plant may match garden shrubs; outdoor large vegetation or decorative plants are not potted plants",
  "Weak umbrella can be a falsely named roof/foliage structure; no independent labeled 3D truth",
  "Instance association tested numerically against same source frames, not independent ground truth",
  "All thresholds re-used from Studio11 may be incorrect in old courtyard BU scale"],
 "secondScene":"Old Courtyard / 1.8M source Gaussian",
 "source2DImages":8,"allDetections":len(items),
 "liftsMadeByOriginalSegment3GS":True,
 "useSameLabelAcrossDifferentInstancesOnlyAfterSpatialCheck":True,
 "modelInferenceCPU":True,"gpuUsed":False,
 "gridXYZSampleCount":180185,
 "bandAndThresholdResults":records,
 "score025Summary":{
  "results":{str(k):{"clusters":v["numberOfClusters"],"multiView":v["multiViewClusters"],
   "singletons":v["singletons"],"observationCount":v["observationCount"]} for k,v in byBand.items()},
  "posBounds":movement
 },
 "baseline04Score025":baseline,
 "conclusion":"Mask/3D lift real, but no independent verified semantics or correct-instance ground truth. Does NOT pass automatic SceneMap generalization.",
}
(R/"r2-courtyard-semantic-association-qa.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({"images":8,"detections":34,"baseline":{k:baseline[k] for k in [
 'depthBandBU','confidenceThreshold','observationCount','categories','numberOfClusters',
 'multiViewClusters','multiViewObservations','singletons','crossClassMerges','sameCameraDuplicateMerges']},
 "bandSensitivity":report["score025Summary"]["results"],
 "baselineGroups":[{"label":g["label"],"members":g["members"]} for g in baseline["groups"]]},ensure_ascii=False,indent=2))
