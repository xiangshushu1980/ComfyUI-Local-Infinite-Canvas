#!/usr/bin/env python3
"""WAR-126 R1c CPU offline parameter stress.
Runs immutable source copies in /tmp on the *blind* feature file. P4 labels are
read only after every prediction has been generated. Never rewrites R1c baseline.
"""
import json,shutil,subprocess,time
from pathlib import Path
from itertools import combinations
from collections import defaultdict
R=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-126")
tmp=Path("/tmp/war126-r1c-stress")
tmp.mkdir(exist_ok=True)
source=(R/"r1c_auto_instances.py").read_text()
features=R/"r1c-features.json"
base='ROOT=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-126")'
assert source.count(base)==1
parameters=[(.75,.45,cov) for cov in (.45,.55,.70)]
parameters +=[(.75,xy,.55) for xy in (.30,.35,.55,.65)]
parameters +=[(band,.45,.55) for band in (.35,1.25,2.5)]
seen=set()
parameters=[x for x in parameters if not (x in seen or seen.add(x))]
modelOut=[]
for band,xy,cov in parameters:
  key=f"d{band:.2f}-xy{xy:.2f}-cov{cov:.2f}"
  loc=tmp/key;loc.mkdir(exist_ok=True)
  shutil.copy2(features,loc/"r1c-features.json")
  v=source.replace(base,f'ROOT=Path("{loc}")')
  assert 'BAND="0.75"' in v
  v=v.replace('BAND="0.75"',f'BAND="{band:.2f}"')
  assert 'MINCOVER=0.55' in v
  v=v.replace('MINCOVER=0.55',f'MINCOVER={cov}')
  assert 'MAX_XY_DISTANCE_M=0.45' in v
  v=v.replace('MAX_XY_DISTANCE_M=0.45',f'MAX_XY_DISTANCE_M={xy}')
  (loc/"variant.py").write_text(v)
  t0=time.perf_counter()
  p=subprocess.run(["python3",str(loc/"variant.py")],capture_output=True,text=True,timeout=40)
  if p.returncode!=0:
   modelOut.append(dict(depthBand=band,maxXY=xy,minCoverage=cov,error=p.stderr[-1000:]))
  else:
   result=json.loads((loc/"r1c-auto-associations.json").read_text())
   modelOut.append(dict(depthBand=band,maxXY=xy,minCoverage=cov,prediction={oid:c["id"] for c in result["objects"] for oid in c["observations"]},
      predictedObjects=len(result["objects"]),singletonObjects=sum(len(c["observations"])==1 for c in result["objects"]),
      heldoutAbstentions=sum(x["assignment"] is None for x in result["heldoutAssignments"]),
      ms=round((time.perf_counter()-t0)*1000,2)))
# Strictly post-hoc independent reference evaluation:
labels=json.loads((R/"r1c-evaluation-reference.json").read_text())["labels"]
scores=[]
for r in modelOut:
  if 'error' in r:
    scores.append(r);continue
  p=r.pop('prediction');ids=sorted(p)
  tp=fp=fn=tn=0
  for a,b in combinations(ids,2):
   same=p[a]==p[b]
   oracle=labels[a]["referenceGroup"]==labels[b]["referenceGroup"]
   if same and oracle:tp+=1
   elif same and not oracle:fp+=1
   elif not same and oracle:fn+=1
   else:tn+=1
  f1=2*tp/(2*tp+fp+fn) if 2*tp+fp+fn else None
  scores.append({**r,"pairwiseF1VsP4":f1,"fp":fp,"fn":fn})
output={"stage":"R1c","source":"frozen R1c 20 observations / existing masks; no inference",
  "algorithmRetunedUsingP4Labels":False,"oracleUsedInAutoClustering":False,
  "evaluationUsesP4OnlyAfterPrediction":True,"parameterScenarios":scores}
(R/"r1c-parameter-stress.json").write_text(json.dumps(output,indent=2)+"\n")
print(json.dumps(scores,indent=2))
