#!/usr/bin/env python3
"""Independent post-hoc evaluation against WAR-121 P4/R2 reference group labels.
This script is NOT imported by r1c_auto_instances.py, and its labels are never
passed into clustering or threshold selection. P4 group is a prior inference,
not a manual ground-truth 3D identity annotation.
"""
import itertools, json
from collections import Counter, defaultdict
from pathlib import Path

R=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-126")
pred=json.loads((R/"r1c-auto-associations.json").read_text())
all_ref=json.loads((R/"r1c-evaluation-reference.json").read_text())["labels"]
p={}
for obj in pred["objects"]:
  for oid in obj["observations"]:
    assert oid not in p
    p[oid]=obj["id"]
assert set(p).issubset(set(all_ref)), f"Missing reference labels {set(p)-set(all_ref)}"
ref={oid:all_ref[oid] for oid in p}  # model correctly filtered score <0.5; eval only accepted observations
aids=sorted(p)
tp=fp=fn=tn=0
for a,b in itertools.combinations(aids,2):
    psame=p[a]==p[b]
    rsame=ref[a]["referenceGroup"]==ref[b]["referenceGroup"]
    if psame and rsame:tp+=1
    elif psame and not rsame:fp+=1
    elif not psame and rsame:fn+=1
    else:tn+=1
precision=tp/(tp+fp) if tp+fp else None
recall=tp/(tp+fn) if tp+fn else None
f1=2*tp/(2*tp+fp+fn) if 2*tp+fp+fn else None
# Adjusted Rand Index from sklearn pair-count identity:
from math import comb
n=len(aids)
counts_pred=Counter(p.values())
counts_ref=Counter(ref[o]["referenceGroup"] for o in aids)
cont=Counter((p[o],ref[o]["referenceGroup"]) for o in aids)
sumij=sum(comb(v,2) for v in cont.values() if v>=2)
sumpr=sum(comb(v,2) for v in counts_pred.values() if v>=2)
sumref=sum(comb(v,2) for v in counts_ref.values() if v>=2)
expected=sumpr*sumref/comb(n,2)
maximum=(sumpr+sumref)/2
ari=(sumij-expected)/(maximum-expected) if maximum!=expected else 1.0
holdout=pred["heldoutAssignments"]
holdoutCorrect=holdoutWrong=abstain=0
predictionRows=[]
for row in holdout:
  oid=row["observationId"]
  truth=ref[oid]["referenceGroup"]
  assignment=row["assignment"]
  if assignment is None:
    abstain+=1
    predictionRows.append(dict(obs=oid,oracleGroup=truth,decision="ABSTAIN"))
    continue
  matches={ref[trainid]["referenceGroup"] for trainid in assignment["referenceTrainObservations"]}
  good=matches=={truth}
  if good:holdoutCorrect+=1
  else:holdoutWrong+=1
  predictionRows.append(dict(obs=oid,oracleGroup=truth,decision="MATCH",correctAgainstP4=good,
    matchedTrainingSourceGroups=sorted(matches)))
groups=defaultdict(list)
for oid,cluster in p.items():
    groups[cluster].append(ref[oid]["referenceGroup"])
confusion={k:dict(Counter(v)) for k,v in groups.items()}
# Reference-group counts and per-class identities not independent gold truth.
res={
 "stage":"WAR-126 R1c independent post-hoc evaluation",
 "reference":"WAR-121 P4 candidate associations plus R2 table identity; not independent physical ground truth",
 "leakageGuard":"reference file only read in this evaluator, never clustering",
 "nObservations":n,"referenceGroups":dict(counts_ref),"predictedGroups":dict(counts_pred),
 "pairwise":{"tp":tp,"fp":fp,"fn":fn,"tn":tn,"precision":precision,"recall":recall,"f1":f1,"ARI":ari},
 "objectPurityAgainstP4":confusion,
 "heldout":{"total":len(holdout),"correct":holdoutCorrect,"wrong":holdoutWrong,
   "abstained":abstain,"coverage":(holdoutCorrect+holdoutWrong)/len(holdout),
   "accuracyOnAccepted":holdoutCorrect/max(1,holdoutCorrect+holdoutWrong),
   "rows":predictionRows},
 "limitations":["P4 reference association is itself estimated and not independent 3D ground truth",
 "No R2 second scene, no Blender Agent natural-language test",
 "Association hyperparameters selected using Studio11 geometry, not blind held-out scene",
 "Single-view unseen objects intentionally abstain instead of asserting identity"]
}
(R/"r1c-posthoc-evaluation.json").write_text(json.dumps(res,indent=2)+"\n")
print(json.dumps({k:v for k,v in res.items() if k!="objectPurityAgainstP4" and k!="limitations" and k!="heldout" and k!="predictedGroups" and k!="referenceGroups"},indent=2))
print("OBJECT PURITY",json.dumps(confusion,indent=2))
print("HOLDOUT",json.dumps({k:v for k,v in res["heldout"].items() if k!="rows"},indent=2))
print("ABSTAINS",[r for r in predictionRows if r["decision"]=="ABSTAIN"])
