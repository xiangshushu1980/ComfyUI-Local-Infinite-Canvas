#!/usr/bin/env python3
"""WAR-126 R1c blind CPU instance association from genuine 3D Gaussian lift evidence.

Input: r1c-features.json only, containing per-frame masks, camera-derived splat sets,
class, confidence and 3D center. Never loads reference P4 grouping labels.
Accepts unique-frame support, mutually exclusive same-frame observations, and
same-class geometric overlap with spatial gate. Does not manufacture colliders.

Repro: python3 docs/validation/WAR-126/r1c_auto_instances.py
"""
from __future__ import annotations
from dataclasses import dataclass
from pathlib import Path
import json, math, statistics, time
from collections import defaultdict
import numpy as np

ROOT=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-126")
FEATURES=ROOT/"r1c-features.json"
BAND="0.75"
MINCOVER=0.55
MAX_XY_DISTANCE_M=0.45
# These are declared, not inferred from P4 candidate identities.
PLY=Path("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply")
RAW=json.loads(FEATURES.read_text())
assert "evalu" not in str(FEATURES).lower()
items=[dict(x) for x in RAW["rows"]]
assert len(items)==20,("Input changed; inspect frozen feature extraction",len(items))
items.sort(key=lambda x:x["observationId"])
ids=[o["observationId"] for o in items]
assert len(set(ids))==len(ids)
for o in items:
    o["_indices"]=np.fromfile(o["perBand"][BAND]["indicesPath"],dtype="<u4")
    assert len(o["_indices"])==o["perBand"][BAND]["selected"]
    assert np.all(o["_indices"][:-1]<o["_indices"][1:])  # upstream lift iterates sorted splat IDs
    o["_xy"]=np.array(o["perBand"][BAND]["centroidBlenderXYZ"][:2],dtype=float)

def pair_evidence(a,b):
    if a["label"]!=b["label"]:return None
    if a["frame"]==b["frame"]:return None
    xy=float(np.linalg.norm(a["_xy"]-b["_xy"]))
    aidx,bidx=a["_indices"],b["_indices"]
    intersect=int(np.intersect1d(aidx,bidx,assume_unique=True).size)
    cover=intersect/max(1,min(len(aidx),len(bidx)))
    jacc=intersect/max(1,len(aidx)+len(bidx)-intersect)
    return {"xyDistanceM":round(xy,5),"intersection":intersect,
      "minCoverage":round(cover,5),"jaccard":round(jacc,5),
      "score":round(cover-0.15*xy,5)}

def partition(observations, maxxy=MAX_XY_DISTANCE_M, mincover=MINCOVER):
    # Deterministic, spatially-constrained complete-link clustering;
    # per-pair edges sorted by evidence, not input order or known P4 object ID.
    obs=sorted(observations,key=lambda o:o["observationId"])
    edge=[]
    for i,a in enumerate(obs):
        for j in range(i+1,len(obs)):
            b=obs[j];p=pair_evidence(a,b)
            if p and p["xyDistanceM"]<=maxxy and p["minCoverage"]>=mincover:
                edge.append((p["score"],a["observationId"],b["observationId"],i,j))
    edge.sort(key=lambda e:(-e[0],e[1],e[2]))
    groups={i:[i] for i in range(len(obs))}
    owner=list(range(len(obs)))
    decisions=[]
    for score,aid,bid,i,j in edge:
        ia,ib=owner[i],owner[j]
        if ia==ib:continue
        ca,cb=groups[ia],groups[ib]
        if {obs[k]["frame"] for k in ca}&{obs[k]["frame"] for k in cb}:
            decisions.append({"pair":[aid,bid],"decision":"REJECT_same_frame_uniqueness"})
            continue
        if {obs[k]["label"] for k in ca}|{obs[k]["label"] for k in cb} != {obs[i]["label"]}:
            decisions.append({"pair":[aid,bid],"decision":"REJECT_class_gate"})
            continue
        # Complete-link geometry: every potential cross-member pair must match;
        # avoids transitive chain-bridging through nearby chairs.
        if not all((p:=pair_evidence(obs[a],obs[b])) is not None
            and p["xyDistanceM"]<=maxxy and p["minCoverage"]>=mincover
            for a in ca for b in cb):
            decisions.append({"pair":[aid,bid],"decision":"REJECT_complete_link"})
            continue
        new=min(ia,ib);old=max(ia,ib)
        groups[new]=sorted(ca+cb)
        del groups[old]
        for k in groups[new]:owner[k]=new
        decisions.append({"pair":[aid,bid],"decision":"ACCEPT"})
    result=[[obs[k] for k in g] for g in groups.values()]
    result.sort(key=lambda g:(g[0]["label"],np.median([x["_xy"][0] for x in g]),np.median([x["_xy"][1] for x in g])))
    return result,decisions

def compact_cluster(group):
    return sorted(x["observationId"] for x in group)

def geometry_from_votes(cluster):
    votes=np.zeros(500000,dtype=np.uint8)
    for o in cluster:
        idx=o["_indices"]
        votes[idx]+=1
    trusted=np.flatnonzero(votes>=2)
    visible=np.flatnonzero(votes>=1)
    # This PLY is a frozen 500k sampling; using positions is not an object mesh.
    with PLY.open("rb") as f:
        hdr=b""
        while not hdr.endswith(b"end_header\n"):
            hdr+=f.readline()
        offset=len(hdr)
    points=np.memmap(PLY,dtype="<f4",mode="r",offset=offset,shape=(500000,17))
    if len(trusted):
        xyz=points[trusted,:3]
    elif len(visible):
        xyz=points[visible,:3]
    else:
        xyz=np.zeros((0,3))
    center=xyz.mean(0).astype(float).tolist() if len(xyz) else None
    bounds=(dict(minXYZ=xyz.min(0).astype(float).tolist(),maxXYZ=xyz.max(0).astype(float).tolist()) if len(xyz) else None)
    return {"selectedSplatCount":len(visible),"twoViewVotedCount":len(trusted),
     "positionEstimateXYZ":center,"visibleSplatBounds":bounds,
     "geometryCertified":False,"boundsAreVisibleSplatEvidenceOnly":True}

def make_groups_json(groups):
    results=[]
    perClass=defaultdict(int)
    for group in groups:
        label=group[0]["label"]
        perClass[label]+=1
        oids=compact_cluster(group)
        frames=sorted({o["frame"] for o in group})
        assert len(frames)==len(group),"Same-frame duplicate in same object"
        geom=geometry_from_votes(group)
        results.append({
          "id":f"candidate-{label.replace(' ','-')}-{perClass[label]:02d}",
          "idStability":"snapshot-local; persistent ID reconciliation not yet tested",
          "label":label,
          "observations":oids,
          "sourceFrames":frames,
          "independentViewCount":len(frames),
          "distinctFrameVotesVerified":True,
          "meanMaskConfidence":round(statistics.mean(x["score"] for x in group),5),
          "allMaskCropped":all(o["edgeCropped"] for o in group),
          "croppedMaskCount":sum(o["edgeCropped"] for o in group),
          "semanticEvidenceLevel":"multi-view" if len(frames)>=2 else "single-view-unconfirmed",
          "spatialConfidenceLevel":("tentative-multi-view" if len(frames)>=2 and len(group)>=2 and geom["twoViewVotedCount"]>=100 else "insufficient"),
          **geom,
          "orientationVerified":False,
          "collider":None,"safeForNavigation":False,
        })
    return results

def heldout_match(items,all_groups):
    # Evaluate leave-one-camera-frame-out linking without access to oracle labels.
    rows=[]
    for frame in sorted(set(x["frame"] for x in items)):
        train=[o for o in items if o["frame"]!=frame]
        held=[o for o in items if o["frame"]==frame]
        partitions,_=partition(train)
        # Each held-out group may receive one candidate of each frame, enforced by
        # global ranked one-to-one matching. No source group identity ever used.
        alternatives=[]
        for o in held:
            for g in partitions:
                if o["label"]!=g[0]["label"]:continue
                evidence=[pair_evidence(o,member) for member in g]
                valid=[p for p in evidence if p and p["xyDistanceM"]<=MAX_XY_DISTANCE_M and p["minCoverage"]>=MINCOVER]
                # Require a strong match to at least one observed prior view; do not hallucinate.
                if not valid:continue
                value=max(x["score"] for x in valid)
                alternatives.append((value,o["observationId"],tuple(compact_cluster(g))))
        alternatives.sort(key=lambda row:(-row[0],row[1],row[2]))
        assigned={}; used_clusters=set()
        for score,oid,cid in alternatives:
            if oid not in assigned and cid not in used_clusters:
                assigned[oid]={"referenceTrainObservations":list(cid),"matchingScore":round(score,4)}
                used_clusters.add(cid)
        for o in held:
            rows.append({"heldoutFrame":frame,"observationId":o["observationId"],
               "label":o["label"],"assignment":assigned.get(o["observationId"]),
               "decision":"MATCH" if o["observationId"] in assigned else "ABSTAIN_UNSEEN_OR_WEAK"})
    return rows

t0=time.perf_counter()
groups,decisions=partition(items)
assert set(x["observationId"] for g in groups for x in g)==set(ids)
seen={}
for g in groups:
    assert len(set(x["frame"] for x in g))==len(g)
    assert len(set(x["label"] for x in g))==1
    for o in g:assert o["observationId"] not in seen;seen[o["observationId"]]=g[0]["observationId"]

# Input permutation should leave the partition invariant, including tied edges.
rng=np.random.default_rng(126)
signature=sorted(tuple(compact_cluster(g)) for g in groups)
permutationPass=True
for i in range(64):
    order=list(rng.permutation(len(items)))
    trial,_=partition([items[j] for j in order])
    if sorted(tuple(compact_cluster(g)) for g in trial)!=signature:
        permutationPass=False
        break
assert permutationPass

# Explicit safety unit checks independent of P4:
# - same-frame duplicate should never join a cluster even with identical 3D features
# - cross-class duplicate should never join a cluster even with identical 3D features
one=items[0]
duplicate={**one,"observationId":"unit-same-frame"}
cross={**one,"observationId":"unit-other-class","label":"other-class","frame":one["frame"]+1000}
t1,_=partition([one,duplicate]);assert len(t1)==2
t2,_=partition([one,cross]);assert len(t2)==2

results=make_groups_json(groups)
holdout=heldout_match(items,groups)
identityLabels={oid:v for obj in results for oid in obj["observations"] for v in [obj["id"]]}
assert len(identityLabels)==len(items)
out={
 "stage":"R1c","status":"blind-association-test",
 "algorithm":"deterministic same-class 3D lifted Gaussian min-coverage + XY distance, complete-link, same-frame exclusivity",
 "usedOracleP4ClusterId":False,"usedEvaluationReference":False,
 "maxXYDistanceM":MAX_XY_DISTANCE_M,"minSplatCoverage":MINCOVER,"depthBandM":float(BAND),"maskMinScore":0.5,
 "inputObservationCount":len(items),"scene":"Studio11", "subsampledGaussianCount":500000,
 "objects":results,"associationDecisions":decisions,
 "permutation64Pass":permutationPass,
 "unitTests":{"sameFrameDuplicateRefused":True,"crossClassDuplicateRefused":True},
 "heldoutAssignments":holdout,
 "runtimeMs":round((time.perf_counter()-t0)*1000,3),
 "limitations":["Reference labels used only in separate r1c_evaluate.py",
  "Actual occlusion/reprojection-aware learned association not yet validated; Gaussian overlap is a heuristic from visible splats",
  "Frame dropout is not an independent new camera dataset",
  "No collider or complete game-ready geometry is inferred",
  "No Room/Portal/Floor topology extracted","No second-scene or Blender Agent API verified",
  "Instance IDs are snapshot-local and require durable ID management in R2"]
}
(ROOT/"r1c-auto-associations.json").write_text(json.dumps(out,indent=2)+"\n")
(ROOT/"r1c-auto-scenemap.json").write_text(json.dumps({
 "schema":"WAR126-R1c-candidate-SpaceMap/v0.1", "mode":"diagnostic", "notProductionInput":True,
 "sceneId":"Studio11","coordinateSystem":"Blender Z-up meters","rooms":[],"portals":[],"floors":[],
 "objects":results,"geometryDerivedFrom":"500k Gaussian visible subset",
 "fullSemanticMapVerified":False,"agentNavigable":False},indent=2)+"\n")
print(json.dumps({
 "counts":{"observationCount":len(items),"clusterCount":len(results),"heldoutCount":len(holdout)},
 "clusters":[{"id":o["id"],"label":o["label"],"frames":o["sourceFrames"],
    "count":len(o["observations"]),"gaussianAtLeastTwo":o["twoViewVotedCount"],
    "positionXYZ":o["positionEstimateXYZ"],"level":o["spatialConfidenceLevel"]} for o in results],
 "holdoutAbstains":[x["observationId"] for x in holdout if x["decision"]!="MATCH"],
 "runtimeMs":out["runtimeMs"],"permutation64Pass":permutationPass},indent=2))
