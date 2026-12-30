#!/usr/bin/env python3
"""Read-only adversarial regression. Writes ONLY new R2j QA artifact if invoked as a script."""
import copy
import importlib.util
import json
import math
from pathlib import Path
R=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("strict",R/"r2j_strict_readonly_scenemap.py")
q=importlib.util.module_from_spec(spec);spec.loader.exec_module(q)
raw=json.loads(q.QA_FILE.read_text());structure=json.loads(q.STRUCTURE_FILE.read_text())
s=q.load_frozen()
tests=[]
def record(name,ok,detail=""):
    tests.append({"name":name,"pass":ok,"detail":detail})
    if not ok:raise AssertionError(name+" "+detail)
def expect_reject(name,fn,reason):
    try:fn()
    except q.QueryRejected as e:record(name,e.reason==reason,e.reason)
    else:record(name,False,"accepted unsafe input")
def req(action,**kw):
    return {"action":action,"sceneId":s["sceneId"],"sceneRevision":s["sceneRevision"],**kw}
def label(l):return [c for c in s["candidates"] if c["label"]==l]
bridge=label("small stone bridge")[0]
lanterns=label("stone lantern")
r=q.query(s,req("find",label="石灯笼"))
record("three_lanterns_find",len(r["candidates"])==3 and r["mayExecute"] is False)
record("immutable_source_trace",r["sourceQAsha256"]==q.QA_SHA and r["sourceStructureSHA256"]==q.STRUCTURE_SHA)
record("source_coordinate_safety",not r["coordinates"]["metricScaleCalibrated"] and not r["coordinates"]["targetBlendTransformVerified"])
record("certified_zero_does_not_mean_empty",r["certified"]["certificationStatus"]=="NOT_EVALUATED_NOT_EMPTY_SPACE")
record("door_known_absent",q.query(s,req("find",label="door"))["status"]=="NO_MATCH")
expect_reject("unknown_category_rejected",lambda:q.query(s,req("find",label="potato")),"UNKNOWN_LABEL")
n=q.query(s,req("nearest",label="石灯笼",anchorId=bridge["candidateId"],distanceMetric="xyz"))
record("nearest_real_result",len(n["candidates"])==3 and abs(n["candidates"][0]["estimatedCenterDistance_BU"]-.6432)<.0002)
record("raw_distance_not_premature_round",len(str(n["candidates"][0]["estimatedCenterDistance_BU"]))>6)
record("distance_uncertainty_explicit",all(v["distanceUncertaintyBU"] is None for v in n["candidates"]))
record("no_execution",not n["mayExecute"] and n["cameraPathVerified"] is False)
record("self_excluded",q.query(s,req("nearest",label="石桥",anchorId=bridge["candidateId"],distanceMetric="xy"))["status"]=="NO_MATCH")
a=q.query(s,req("camera-target",candidateId=bridge["candidateId"]))
record("aim_not_executable",a["status"]=="REVIEW_ONLY_AIM_ESTIMATE" and a["cameraCommand"] is None)
expect_reject("stale_scene_revision",lambda:q.query(s,{**req("find",label="石桥"),"sceneRevision":"old"}),"STALE_OR_UNKNOWN_SCENE_REVISION")
expect_reject("wrong_scene",lambda:q.query(s,{**req("find",label="石桥"),"sceneId":"WAR121-Studio11"}),"SCENE_MISMATCH")
expect_reject("arbitrary_python_code_field",lambda:q.query(s,{**req("find",label="石桥"),"code":"import bpy"}),"PARAMETERS_NOT_ALLOWED_OR_MISSING")
expect_reject("file_path_field",lambda:q.query(s,{**req("find",label="石桥"),"outputPath":"/tmp/write"}),"PARAMETERS_NOT_ALLOWED_OR_MISSING")
expect_reject("action_navigation",lambda:q.query(s,{**req("find",label="石桥"),"action":"navigation"}),"ACTION_NOT_ALLOWED")
expect_reject("missing_label",lambda:q.query(s,req("find")),"PARAMETERS_NOT_ALLOWED_OR_MISSING")
expect_reject("missing_anchor",lambda:q.query(s,req("nearest",label="石灯笼",distanceMetric="xyz")),"PARAMETERS_NOT_ALLOWED_OR_MISSING")
expect_reject("ambiguous_label_as_id",lambda:q.query(s,req("camera-target",candidateId="石灯笼")),"INVALID_CANDIDATE_ID")
expect_reject("unknown_id",lambda:q.query(s,req("camera-target",candidateId="war126:"+s["sceneRevision"][:16]+":stone-lantern:"+"0"*16)),"STALE_OR_UNKNOWN_CANDIDATE")
expect_reject("invalid_distance_metric",lambda:q.query(s,req("nearest",label="石灯笼",anchorId=bridge["candidateId"],distanceMetric="meters")),"INVALID_DISTANCE_METRIC")
expect_reject("label_injection_type",lambda:q.query(s,req("find",label={"code":"eval"})),"INVALID_LABEL")
expect_reject("unknown_output_paths",lambda:q.query(s,{**req("structures",label="篱笆"),"path":"/tmp"}),"PARAMETERS_NOT_ALLOWED_OR_MISSING")
result=q.query(s,req("structures",label="篱笆"))
record("structure_parent_not_certified",not result["connectedTopologyVerified"])
record("structure_patches_are_versioned",len(result["structuralHypotheses"])==1 and len(result["structuralHypotheses"][0]["visiblePatches"])==8 and all(x["candidateId"] in {y["candidateId"] for y in s["candidates"]} for x in result["structuralHypotheses"][0]["visiblePatches"]))
groups=raw["fourBands"][1]["candidateClustersAfter"]
shuffled=copy.deepcopy(raw);shuffled["fourBands"][1]["candidateClustersAfter"]=list(reversed(shuffled["fourBands"][1]["candidateClustersAfter"]))
ss=q.build_snapshot(shuffled,structure,q.QA_SHA,q.STRUCTURE_SHA)
record("group_order_does_not_change_candidate_id",sorted(x["candidateId"] for x in ss["candidates"])==sorted(x["candidateId"] for x in s["candidates"]))
changed=copy.deepcopy(raw)
old=changed["fourBands"][1]["candidateClustersAfter"][0]["members"][0]
changed["fourBands"][1]["candidateClustersAfter"][0]["members"][0]=old+"_changed"
expect_reject("patch_source_change_requires_structural_reconcile",lambda:q.build_snapshot(changed,structure,q.QA_SHA,q.STRUCTURE_SHA),"PATCH_NOT_MAPPED_TO_CANDIDATE")
changed_structure=copy.deepcopy(structure)
for parent in changed_structure["unverifiedStructuralParents"]:
 for patch in parent["observedPatches"]:
  patch["observationIds"]=[old+"_changed" if x==old else x for x in patch["observationIds"]]
ss=q.build_snapshot(changed,changed_structure,q.QA_SHA,q.STRUCTURE_SHA)
record("member_change_changes_id",sorted(x["candidateId"] for x in ss["candidates"])!=sorted(x["candidateId"] for x in s["candidates"]))
duplicate=copy.deepcopy(raw);duplicate["fourBands"][1]["candidateClustersAfter"][0]["members"].append(duplicate["fourBands"][1]["candidateClustersAfter"][0]["members"][0]);duplicate["fourBands"][1]["candidateClustersAfter"][0]["nViews"]+=1
expect_reject("duplicate_observation",lambda:q.build_snapshot(duplicate,structure,q.QA_SHA,q.STRUCTURE_SHA),"DUPLICATE_OBSERVATION")
double=copy.deepcopy(raw);double["fourBands"][1]["candidateClustersAfter"][0]["members"]=[groups[1]["members"][0]]
expect_reject("same_observation_in_two_groups",lambda:q.build_snapshot(double,structure,q.QA_SHA,q.STRUCTURE_SHA),"OBSERVATION_IN_MULTIPLE_CANDIDATES")
bad_structure=copy.deepcopy(structure);bad_structure["colliders"]=[{"id":"fake"}]
expect_reject("unexpected_certified_collider_fail_closed",lambda:q.build_snapshot(raw,bad_structure,q.QA_SHA,q.STRUCTURE_SHA),"UNEXPECTED_CERTIFIED_FIELD_COLLIDERS")
bad_nan=copy.deepcopy(raw);bad_nan["fourBands"][1]["candidateClustersAfter"][0]["centerBU"][0]=float("nan")
expect_reject("nan_coordinate",lambda:q.build_snapshot(bad_nan,structure,q.QA_SHA,q.STRUCTURE_SHA),"INVALID_COORDINATES")
too_many=copy.deepcopy(raw);too_many["fourBands"][1]["candidateClustersAfter"][0]["nUniqueCameraCenters"]=100
expect_reject("independent_camera_overclaim",lambda:q.build_snapshot(too_many,structure,q.QA_SHA,q.STRUCTURE_SHA),"CAMERA_COUNT_MISMATCH")
record("no_false_independent_translation_count",all(x["independentTranslationViews"] is None for x in s["candidates"]))
record("source_digest_revision",len(s["sceneRevision"])==64)
# Deliberate rank crossing case: nearest uses XYZ or XY explicitly.
fake=copy.deepcopy(s)
anchor=bridge["estimatedCenterXYZ_BU"]
for k,p in enumerate([x for x in fake["candidates"] if x["label"]=="stone lantern"]):
    p["estimatedCenterXYZ_BU"]=[anchor[0]+(.1 if k==0 else .2 if k==1 else .3),anchor[1],anchor[2]+(100 if k==0 else 0 if k==1 else 50)]
xy=q.query(fake,req("nearest",label="stone lantern",anchorId=bridge["candidateId"],distanceMetric="xy"))
xyz=q.query(fake,req("nearest",label="stone lantern",anchorId=bridge["candidateId"],distanceMetric="xyz"))
record("metric_switch_changes_rank",xy["candidates"][0]["candidate"]["candidateId"]!=xyz["candidates"][0]["candidate"]["candidateId"])
record("exact_distances_unrounded",abs(xy["candidates"][0]["estimatedCenterDistance_BU"]-.1)<1e-8)
revision_before=s["sceneRevision"]
original=json.dumps(s,sort_keys=True)
q.query(s,req("find",label="石桥"))
record("pure_query_no_snapshot_mutation",original==json.dumps(s,sort_keys=True) and revision_before==s["sceneRevision"])
out={"stage":"R2j Astra-driven strict frozen SceneMap query smoke","pass":len(tests),"fail":0,"sourceQAsha256":q.QA_SHA,"cases":tests}
(R/"r2j-strict-query-regression.json").write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
print("R2J_PASS",len(tests),"CASES",len(s["candidates"]),flush=True)
