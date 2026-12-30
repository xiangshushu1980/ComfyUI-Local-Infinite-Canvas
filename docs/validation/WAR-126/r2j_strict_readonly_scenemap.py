#!/usr/bin/env python3
"""WAR-126 R2j. Fixed-data, typed, pure SceneMap queries. Not production authorization.
No code, file-path, output-path, Blender, network or mutation actions.
"""
from __future__ import annotations
import hashlib
import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
QA_FILE = ROOT / "r2g-baseline-and-filter-qa.json"
STRUCTURE_FILE = ROOT / "r2g-unverified-structural-hierarchy.json"
QA_SHA = "39eb96fa96bf52d16f89513b8006f97b21ba68277b81c7b26d1ddd3fa94de54e"
STRUCTURE_SHA = "06a483c665f79da3a335c2f8f0cf1e51494442d683255dd9c00535555606e960"
SCENE = "WAR105-OldCourtyard-R2g"
ALIASES = {
    "石桥":"small stone bridge","bridge":"small stone bridge","stone bridge":"small stone bridge",
    "石灯笼":"stone lantern","灯笼":"stone lantern","lantern":"stone lantern",
    "竹篱笆":"bamboo fence","篱笆":"bamboo fence","fence":"bamboo fence",
    "屋檐":"traditional tiled roof","roof":"traditional tiled roof"
}
LABELS = {"small stone bridge","stone lantern","bamboo fence","traditional tiled roof","door"}
ACTIONS = {"find","nearest","camera-target","structures"}
REQUIRED = {"find":{"action","sceneId","sceneRevision","label"},
            "nearest":{"action","sceneId","sceneRevision","label","anchorId","distanceMetric"},
            "camera-target":{"action","sceneId","sceneRevision","candidateId"},
            "structures":{"action","sceneId","sceneRevision","label"}}
CANDIDATE_ID = re.compile(r"^war126:([0-9a-f]{16}):([a-z-]+):([0-9a-f]{16})$")

class QueryRejected(ValueError):
    def __init__(self, reason):
        super().__init__(reason)
        self.reason = reason

def _sha(b):return hashlib.sha256(b).hexdigest()

def _check(cond, reason):
    if not cond:raise QueryRejected(reason)

def _candidate_id(revision, label, members):
    normalized = json.dumps([label, sorted(members)], separators=(",",":"),ensure_ascii=False)
    kind = label.replace(" ","-")
    return "war126:"+revision[:16]+":"+kind+":"+_sha(normalized.encode())[:16]

def build_snapshot(qa, structural, qa_digest, structure_digest):
    _check(isinstance(qa,dict) and isinstance(structural,dict),"INVALID_DOCUMENT")
    _check(qa.get("removedRoofCandidates")==[
        "B_pull_f0001_traditional-tiled-roof_b00",
        "B_pull_f0001_traditional-tiled-roof_b01"],"FILTER_EVIDENCE_CHANGED")
    for key in ("objects","rooms","floors","portals","colliders"):
        _check(structural.get(key)==[],"UNEXPECTED_CERTIFIED_FIELD_"+key.upper())
    band=[x for x in qa.get("fourBands",[]) if x.get("depthBandBU")==.4]
    _check(len(band)==1,"DEPTH_BAND_INVALID")
    groups=band[0].get("candidateClustersAfter",[])
    _check(isinstance(groups,list) and len(groups)==15,"CANDIDATE_COUNT_CHANGED")
    revision=_sha((qa_digest+":"+structure_digest+":SceneMap-R2j-v0.2").encode())
    out=[]
    used=set()
    for g in groups:
        label=g.get("label");mem=g.get("members")
        _check(label in LABELS,"UNKNOWN_LABEL")
        _check(isinstance(mem,list) and bool(mem) and all(isinstance(x,str) and x for x in mem),"INVALID_OBSERVATIONS")
        _check(len(set(mem))==len(mem),"DUPLICATE_OBSERVATION")
        _check(not any(x in used for x in mem),"OBSERVATION_IN_MULTIPLE_CANDIDATES")
        used.update(mem)
        loc=g.get("centerBU")
        _check(isinstance(loc,list) and len(loc)==3 and all(isinstance(n,(int,float)) and not isinstance(n,bool) and math.isfinite(n) for n in loc),"INVALID_COORDINATES")
        n=g.get("nViews")
        _check(isinstance(n,int) and n==len(mem),"VIEW_COUNT_MISMATCH")
        camera_count=g.get("nUniqueCameraCenters")
        _check(isinstance(camera_count,int) and 1<=camera_count<=n,"CAMERA_COUNT_MISMATCH")
        cid=_candidate_id(revision,label,mem)
        out.append({
            "candidateId":cid,"label":label,"estimatedCenterXYZ_BU":list(loc),
            "evidence":{"observationIds":sorted(mem),"observationCount":n,
                "cameraCenterCount":camera_count,
                "maxRayAngleDegFromEstimatedCenter":g.get("maxRayAngleDeg"),
                "maxCameraBaselineBU":g.get("maxCameraBaselineBU")},
            "semanticSupport":"MODEL_CANDIDATE_UNVERIFIED",
            "positionSupport":"GAUSSIAN_ESTIMATE_UNCALIBRATED",
            "identitySupport":"NO_INDEPENDENT_IDENTITY_GT",
            "geometrySupport":"NO_PHYSICAL_GEOMETRY_GT",
            "independentTranslationViews":None,
            "mayUseForNavigation":False,"collider":None
        })
    _check(len({x["candidateId"] for x in out})==len(out),"ID_COLLISION")
    _check(isinstance(structural.get("unverifiedStructuralParents"),list) and len(structural["unverifiedStructuralParents"])==2,"STRUCTURE_CHANGED")
    # Never treat the hypothesis parent as merged physical geometry.
    by_members={(c["label"],tuple(sorted(c["evidence"]["observationIds"]))):c for c in out}
    hypotheses=[]
    for h in structural["unverifiedStructuralParents"]:
        label=h.get("semanticHypothesis")
        _check(label in {"bamboo fence","traditional tiled roof"},"INVALID_PARENT_LABEL")
        patches=[]
        for p in h.get("observedPatches",[]):
            obs=p.get("observationIds")
            _check(isinstance(obs,list) and len(obs)>0,"INVALID_PATCH_EVIDENCE")
            key=(label,tuple(sorted(obs)))
            _check(key in by_members,"PATCH_NOT_MAPPED_TO_CANDIDATE")
            candidate=by_members[key]
            patches.append({"candidateId":candidate["candidateId"],"observationIds":sorted(obs),
                            "connectedToOtherPatches":None,"sharedPhysicalStructureVerified":False})
        _check(len(patches)==len({x["candidateId"] for x in patches}),"DUPLICATE_PATCH")
        hypotheses.append({"hypothesisId":"war126:"+revision[:16]+":structure:"+
            _sha((label+":"+",".join(sorted(x["candidateId"] for x in patches))).encode())[:16],
            "semanticHypothesis":label,"visiblePatches":patches,
            "parentIdentityProven":False,"physicalConnectivityVerified":False,
            "mayUseForNavigation":False,"collider":None})
    return {"schema":"WAR-126/SceneMap-ReadOnly-v0.2","sceneId":SCENE,
        "sceneRevision":revision,"sourceQAsha256":qa_digest,"sourceStructureSHA256":structure_digest,
        "coordinates":{"frame":"WAR105-OldCourtyard source Blender XYZ",
                       "unit":"BU","metricScaleCalibrated":False,
                       "targetBlendTransformVerified":False},
        "certified":{"objects":0,"rooms":0,"floors":0,"portals":0,"colliders":0,
                      "certificationStatus":"NOT_EVALUATED_NOT_EMPTY_SPACE"},
        "candidates":out,
        "structuralHypotheses":hypotheses,
        "allowedUse":"HUMAN_REVIEW_ONLY","mayExecute":False}

def load_frozen():
    qb=QA_FILE.read_bytes();sb=STRUCTURE_FILE.read_bytes()
    _check(_sha(qb)==QA_SHA and _sha(sb)==STRUCTURE_SHA,"FROZEN_SHA_MISMATCH")
    return build_snapshot(json.loads(qb),json.loads(sb),_sha(qb),_sha(sb))

def _label(value):
    _check(isinstance(value,str) and 0<len(value)<=70,"INVALID_LABEL")
    return ALIASES.get(value.strip().lower(),value.strip().lower())

def query(snapshot,request):
    _check(type(request)==dict,"INVALID_REQUEST")
    action=request.get("action")
    _check(action in ACTIONS,"ACTION_NOT_ALLOWED")
    _check(set(request)==REQUIRED[action],"PARAMETERS_NOT_ALLOWED_OR_MISSING")
    _check(request["sceneId"]==snapshot["sceneId"],"SCENE_MISMATCH")
    _check(request["sceneRevision"]==snapshot["sceneRevision"],"STALE_OR_UNKNOWN_SCENE_REVISION")
    by_id={x["candidateId"]:x for x in snapshot["candidates"]}
    result={"schema":snapshot["schema"],"sceneId":snapshot["sceneId"],
        "sceneRevision":snapshot["sceneRevision"],
        "sourceQAsha256":snapshot["sourceQAsha256"],
        "sourceStructureSHA256":snapshot["sourceStructureSHA256"],
        "coordinates":snapshot["coordinates"],"certified":snapshot["certified"],
        "action":action,"allowedUse":"HUMAN_REVIEW_ONLY",
        "mayExecute":False,"cameraPathVerified":False,
        "visibilityVerified":False,"clearanceVerified":False,
        "identityGroundTruthVerified":False}
    if action in {"find","nearest","structures"}:
        label=_label(request["label"])
        _check(label in LABELS,"UNKNOWN_LABEL")
    if action=="find":
        rows=sorted([o for o in snapshot["candidates"] if o["label"]==label],key=lambda x:x["candidateId"])
        result.update(status="CANDIDATES_REQUIRE_REVIEW" if rows else "NO_MATCH",
                      candidates=rows)
    elif action=="nearest":
        _check(request["distanceMetric"] in ("xyz","xy"),"INVALID_DISTANCE_METRIC")
        root=request["anchorId"]
        _check(type(root)==str and bool(CANDIDATE_ID.fullmatch(root)),"INVALID_ANCHOR_ID")
        _check(root in by_id,"STALE_OR_UNKNOWN_CANDIDATE")
        anchor=by_id[root]
        rows=[]
        for x in snapshot["candidates"]:
            if x["label"]!=label or x["candidateId"]==root:continue
            d=math.dist(x["estimatedCenterXYZ_BU"][:(3 if request["distanceMetric"]=="xyz" else 2)],
                        anchor["estimatedCenterXYZ_BU"][:(3 if request["distanceMetric"]=="xyz" else 2)])
            rows.append((d,x))
        rows.sort(key=lambda pair:(pair[0],pair[1]["candidateId"]))
        result.update(status="TENTATIVE_CENTER_DISTANCE_ONLY" if rows else "NO_MATCH",
                      anchorCandidateId=root,distanceMetric=request["distanceMetric"],
                      candidates=[{"candidate":x,"estimatedCenterDistance_BU":d,
                        "distanceUncertaintyBU":None,"physicalClearanceVerified":False} for d,x in rows])
    elif action=="camera-target":
        cid=request["candidateId"]
        _check(type(cid)==str and bool(CANDIDATE_ID.fullmatch(cid)),"INVALID_CANDIDATE_ID")
        _check(cid in by_id,"STALE_OR_UNKNOWN_CANDIDATE")
        x=by_id[cid]
        result.update(status="REVIEW_ONLY_AIM_ESTIMATE",candidate=x,
            estimatedAimXYZ_BU=x["estimatedCenterXYZ_BU"],cameraCommand=None)
    elif action=="structures":
        rows=[p for p in snapshot["structuralHypotheses"] if p.get("semanticHypothesis")==label]
        result.update(status="UNVERIFIED_STRUCTURAL_HYPOTHESES" if rows else "NO_MATCH",
            structuralHypotheses=rows,connectedTopologyVerified=False)
    return result

if __name__=="__main__":
    # No user-specified filesystem paths or arbitrary code are ever accepted here.
    import argparse
    p=argparse.ArgumentParser()
    p.add_argument("--self-test",action="store_true")
    args=p.parse_args()
    _check(args.self_test,"USE_LIBRARY_TYPED_REQUEST_API")
    s=load_frozen()
    print(json.dumps({"sceneId":s["sceneId"],"sceneRevision":s["sceneRevision"],
        "candidateCount":len(s["candidates"]),"formalObjects":s["certified"]["objects"]},ensure_ascii=False))
