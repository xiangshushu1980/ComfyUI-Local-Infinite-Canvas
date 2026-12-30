#!/usr/bin/env python3
"""WAR-126 R2h: read-only candidate SceneMap tool for Blender Agent.
No Blender mutation, production services, physical geometry, navigation or fabricated confidence.
"""
import argparse, hashlib, json, math
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "r2g-baseline-and-filter-qa.json"
STRUCTURE = ROOT / "r2g-unverified-structural-hierarchy.json"
NAMES = {"stone bridge": "small stone bridge", "bridge": "small stone bridge",
         "石桥": "small stone bridge", "灯笼": "stone lantern", "石灯笼": "stone lantern",
         "lantern": "stone lantern", "篱笆": "bamboo fence", "竹篱笆": "bamboo fence",
         "fence": "bamboo fence", "屋檐": "traditional tiled roof",
         "roof": "traditional tiled roof"}
FIELDS = ("objects", "rooms", "floors", "portals", "colliders")

def load_map():
    qa = json.loads(SOURCE.read_text())
    structure = json.loads(STRUCTURE.read_text())
    band = next(x for x in qa["fourBands"] if x["depthBandBU"] == .4)
    assert set(qa["removedRoofCandidates"]) == {
        "B_pull_f0001_traditional-tiled-roof_b00",
        "B_pull_f0001_traditional-tiled-roof_b01"}
    assert all(structure[k] == [] for k in FIELDS)
    rows = []
    counters = {}
    for group in band["candidateClustersAfter"]:
        label = group["label"]
        counters[label] = counters.get(label, 0) + 1
        n = counters[label]
        kind = {"small stone bridge":"bridge", "stone lantern":"lantern",
                "bamboo fence":"fence-patch", "traditional tiled roof":"roof-patch"}[label]
        nViews = group["nViews"]
        center = [round(float(q),6) for q in group["centerBU"]]
        rows.append({
            "candidateId":f"war126-r2h-{kind}-{n:02d}",
            "semanticCandidate":label,
            "estimatedCenterXYZ_BU":center,
            "evidence":{"sourceObservationIds":group["members"],
                        "observedViews":nViews,
                        "uniqueCameraPositions":group["nUniqueCameraCenters"],
                        "maxRayAngleDegreesEstimate":group["maxRayAngleDeg"],
                        "maxCameraBaselineBU":group["maxCameraBaselineBU"]},
            "confidenceTier":"multi_view_tentative" if nViews>=2 else "single_view_insufficient",
            "geometryVerified":False,"identityGroundTruth":False,
            "safeForNavigation":False,"collider":None
        })
    assert len(rows) == 15 and sum(x["semanticCandidate"]=="small stone bridge" for x in rows)==1
    assert len([x for x in rows if x["semanticCandidate"]=="stone lantern"])==3
    scene = {"sceneId":"WAR105-OldCourtyard-R2g",
             "schema":"WAR-126/SceneMap-AgentReadOnly-v0.1",
             "unit":"BU (source Blender units, physical metric scale unverified)",
             "sourceQAsha256":hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
             "sourceStructureSHA256":hashlib.sha256(STRUCTURE.read_bytes()).hexdigest(),
             "coordinateSystem":"Blender XYZ as defined by source courtyard PLY",
             "candidates":rows, "unverifiedStructures":structure["unverifiedStructuralParents"],
             "objects":[],"rooms":[],"floors":[],"portals":[],"colliders":[]}
    return scene

def normalize(label):
    if not label:return None
    return NAMES.get(label.strip().lower(),label.strip().lower())

def query(scene,action,target=None,relative_to=None):
    # Query only: no point is marked safe for movement or occupancy.
    catalog = scene["candidates"]
    matched = [x for x in catalog if x["semanticCandidate"]==normalize(target)]
    result = {"status":"CANDIDATES_REQUIRE_REVIEW","sceneId":scene["sceneId"],
              "query":{"action":action,"target":target,"relativeTo":relative_to},
              "unit":scene["unit"],"safeForNavigation":False,
              "visibilityVerified":False,"freePathVerified":False,
              "candidateCenterIsNotPhysicalGeometry":True}
    if action=="find":
        result["candidates"] = matched
    elif action=="nearest":
        anchors = [x for x in catalog if x["semanticCandidate"]==normalize(relative_to)]
        if len(anchors)!=1:
            result.update(status="AMBIGUOUS_OR_MISSING_ANCHOR",matchingAnchors=len(anchors),candidates=[])
        else:
            anchor = anchors[0]
            ranked = []
            for c in matched:
                d = math.dist(c["estimatedCenterXYZ_BU"], anchor["estimatedCenterXYZ_BU"])
                dxy = math.dist(c["estimatedCenterXYZ_BU"][:2], anchor["estimatedCenterXYZ_BU"][:2])
                ranked.append({"candidateId":c["candidateId"],
                    "semanticCandidate":c["semanticCandidate"],
                    "estimatedCenterXYZ_BU":c["estimatedCenterXYZ_BU"],
                    "centerDistance3D_BU":round(d,4),"centerDistanceXY_BU":round(dxy,4),
                    "confidenceTier":c["confidenceTier"],
                    "evidence":c["evidence"]})
            result.update(status="TENTATIVE_CENTER_DISTANCE_ONLY",anchor=anchor["candidateId"],
                          candidates=sorted(ranked,key=lambda x:(x["centerDistance3D_BU"],x["candidateId"])))
    elif action=="camera-target":
        if len(matched)!=1:
            result.update(status="AMBIGUOUS_OR_MISSING_TARGET",candidates=matched)
        else:
            result.update(status="CANDIDATE_AIM_ONLY",targetXYZ_BU=matched[0]["estimatedCenterXYZ_BU"],
                          selectedCandidate=matched[0],validatedCameraPath=False)
    elif action=="structures":
        result["candidates"] = scene["unverifiedStructures"]
    elif action in ("navigation","collider","portal","floor","room"):
        result.update(status="NOT_VERIFIED",reason="No certified physical geometry, clearance, room/floor/portal topology")
    else:raise ValueError("Unsupported read-only action")
    return result

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--action",choices=["find","nearest","camera-target","structures","navigation","collider","room","floor","portal"],default="nearest")
    p.add_argument("--target",default="stone lantern")
    p.add_argument("--relative-to",default="stone bridge")
    p.add_argument("--out",help="Optional isolated output file")
    args=p.parse_args()
    result=query(load_map(),args.action,args.target,args.relative_to)
    payload=json.dumps(result,ensure_ascii=False,indent=2)
    if args.out:Path(args.out).write_text(payload+"\n")
    print(payload)
if __name__=="__main__":main()
