#!/usr/bin/env python3
"""WAR-126 R1c evidence-tier SceneMap candidate and offline query smoke.
No oracle labels, no Blender/GPU/network. Not a production artifact.
"""
import json,math,statistics
from pathlib import Path
R=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-126')
pred=json.loads((R/'r1c-auto-associations.json').read_text())
blind=json.loads((R/'r1c-observations-blind.json').read_text())
features={x["observationId"]:x for x in json.loads((R/'r1c-features.json').read_text())["rows"]}
source={x["observationId"]:x for x in blind["observations"] if x["score"]>=0.5}
assert set(source)==set(features), "Only accepted >=0.5 observations belong in R1c evidence map"
objects=[]
for obj in pred["objects"]:
    rows=[source[oid] for oid in obj["observations"]]
    views=obj["independentViewCount"]
    crop=sum(o["edgeCropped"] for o in rows)
    center=obj["positionEstimateXYZ"]
    # 3D assignment is plausible/retained for querying, but not metric ground truth.
    observationsXYZ=[features[o["observationId"]]["perBand"]["0.75"]["centroidBlenderXYZ"] for o in rows]
    spread=math.sqrt(sum(math.dist(c,center)**2 for c in observationsXYZ)/len(observationsXYZ)) if center else None
    confidence={
      "semantic":{"state":"multi-view-identified" if views>=2 else "single-frame-unconfirmed",
         "mean2DMaskScore":obj["meanMaskConfidence"],"evidenceViews":views,
         "independentHumanLabelValidation":False},
      "position":{"state":"multiview-position-candidate" if views>=2 and obj["twoViewVotedCount"]>100 else "insufficient-evidence",
         "source":"3D Gaussian visible-center votes, not occupancy ground truth",
         "centerObservationRmsM":round(spread,4) if spread is not None else None,
         "maskBboxTouchesImageEdgeCount":crop,"allMasksTouchImageEdge":crop==len(rows),
         "occlusionByOtherObjects":"UNVERIFIED","fullShapeVisibilityVerified":False},
      "geometry":{"state":"not-verified","visibleBoundsOnly":True,
          "objectDimensionsVerified":False,"hiddenSurfaceRecovered":False},
      "collider":{"state":"none","physicsCertified":False,"safeForNavigation":False},
    }
    objects.append({
      "id":obj['id'],"label":obj['label'],"objectKind":"semantic-instance-candidate",
      "temporaryId":True,"roomId":None,"positionBlenderXYZM":center,
      "positionBasis":"Gaussian vote evidence", "visibleSplatBoundsBlenderXYZM":obj['visibleSplatBounds'],
      "orientation":None, "classAndFrameObservations":[{"frame":o["frame"],"maskScore":o["score"],"maskSource":o["maskFile"],
        "cropped":o["edgeCropped"],"observationId":o["observationId"]} for o in rows],
      "splatEvidence":{"visibleCount":obj['selectedSplatCount'],"multiViewVotedCount":obj['twoViewVotedCount'],
        "depthBandM":0.75,"gaussianSampling":500000,"occlusionAware":False},
      "confidence":confidence,
      "collider":None,"mayUseForAgentSelection":views>=2,
      "mayUseForNavigation":False,"mayUseAsKnownPhysicalGeometry":False
    })
coords=[o for o in objects if o["positionBlenderXYZM"] is not None]
relations=[]
for i,a in enumerate(coords):
 for b in coords[i+1:]:
    pa=a["positionBlenderXYZM"];pb=b["positionBlenderXYZM"]
    dxy=math.hypot(pa[0]-pb[0],pa[1]-pb[1])
    relations.append({"a":a["id"],"b":b["id"],"observedCenterXYDistanceM":round(dxy,4),
      "relationConfidence":"derived-from-tentative-centers","freePathVerified":False})
scene={"schema":"WAR-126/SceneMap-Evidence-v0.1","project":"Canvas Lab","sceneId":"Studio11",
  "coordinateSystem":"Blender RH Z-up, meters","sourceSample":"500k splat world PLY","status":"research_candidate_no_agent_contract",
  "rooms":[],"floors":[],"portals":[],"objects":objects,"relations":relations,
  "confidenceSemantics":["semantic identification and 2D model score","spatial center tentative/occluded",
   "geometry physical size unverified","collider forbidden until separately certified"],
  "notAnAutomatedCompleteSemanticMap":True,"notForProduction":True,"noGpuInference":True}
(R/"r1c-scenemap-evidence-v1.json").write_text(json.dumps(scene,ensure_ascii=False,indent=2)+"\n")

def search_by_label(label):
 return [o for o in objects if o["label"]==label]
def nearest(label,anchorlabel):
 anchors=search_by_label(anchorlabel)
 target=search_by_label(label)
 if len(anchors)!=1:return {"status":"AMBIGUOUS_ANCHOR","candidates":[]}
 an=anchors[0]
 rows=sorted([{"id":o["id"],
  "centerXYDistanceM":round(math.dist(an["positionBlenderXYZM"][:2],o["positionBlenderXYZM"][:2]),3),
  "positionConfidence":o["confidence"]["position"]["state"],
  "allMasksTouchImageEdge":o["confidence"]["position"]["allMasksTouchImageEdge"],
  "occlusionUnknown":True,
  "safeForNavigation":o["mayUseForNavigation"]} for o in target],key=lambda v:v["centerXYDistanceM"])
 return {"status":"TENTATIVE_RANKING_REQUIRES_REVIEW","anchorId":an["id"],"candidates":rows}
queries=[
 {"query":"查找全部椅子","result":{"status":"CANDIDATES_NOT_VERIFIED","count":len(search_by_label('chair')),
  "ids":[o["id"] for o in search_by_label('chair')]}},
 {"query":"查找餐桌旁距离最近的椅子","result":nearest('chair','dining table')},
]
(R/"r1c-offline-query-smoke.json").write_text(json.dumps({"sceneId":"Studio11","source":"candidate scene map, no live Blender Agent integration","queries":queries},ensure_ascii=False,indent=2)+"\n")
print(json.dumps({"objects":[{"id":o["id"],"views":len(o["classAndFrameObservations"]),
   "allMasksTouchImageEdge":o["confidence"]["position"]["allMasksTouchImageEdge"],
   "geometry":o["confidence"]["geometry"]["state"]} for o in objects],
   "relations":len(relations),"query":queries[1],"roomCount":0,"portalCount":0},ensure_ascii=False,indent=2))
