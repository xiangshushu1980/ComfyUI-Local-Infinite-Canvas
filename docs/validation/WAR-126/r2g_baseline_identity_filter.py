#!/usr/bin/env python3
"""R2g: no GPU; inspect independently informative camera baseline and CPU 3D candidate rejection.
Only detects structural conflict. No 3D object identities supplied to prediction.
"""
import json,math,hashlib
from pathlib import Path
from itertools import combinations
from collections import defaultdict,Counter
import numpy as np
import r1d_scenemap_store as store
R=Path(__file__).parent
T=R.parent/'WAR-105'/'s4-camera-basics-20261121'
lift=json.loads((R/'r2f-bc-lift-results.json').read_text())['observations']
masks=json.loads((R/'r2f-bc-sam2-masks.json').read_text())['results']
conflicts=json.loads((R/'r2f-structure-semantic-qa.json').read_text())['roofFencePairs']
gt=json.loads((R/'r2f-sparse-pixel-region-qa.json').read_text())['results']
maskBy={x['observationId']:x for x in masks}
pose={}
for shot in ('A_push','B_pull','C_pan','D_truck'):
 d=json.loads((T/f'{shot}_trajectory.json').read_text())['frames']
 for item in d:pose[shot,item['frame']]=np.array(item['xyz'],dtype=float)
def sep(a,b,c):
 u=pose[a[0],a[1]]-c
 v=pose[b[0],b[1]]-c
 n=np.linalg.norm(u)*np.linalg.norm(v)
 return float(np.rad2deg(np.arccos(np.clip(float(np.dot(u,v)/n),-1,1)))) if n>1e-8 else None
def dist(a,b):return float(np.linalg.norm(pose[a]-pose[b]))
# Exact reversal with sampling and camera centers, not a new baseline.
reverse=[]
for f in range(1,145):
 g=145-f
 reverse.append({'AFrame':f,'BFrame':g,'cameraCenterDistanceBU':dist(('A_push',f),('B_pull',g))})
# Filter only rooftop candidates with >85% overlap with fence candidate in same RGB frame
deny={x['roof'] for x in conflicts if x['smallerMaskOverlapFraction']>=.85}
# Manual sampled scores corroborate one image only, not full-mask quality
observed=[x for x in gt if x['observationId'] in deny]
res=[]
for depth in ('0.20','0.40','0.80','1.60'):
 obs={}
 for r in lift:
  part=r['byBand'][depth];ix=np.fromfile(part['indicesPath'],dtype='<u4')
  if len(ix)==0:continue
  obs[r['observationId']]=dict(observationId=r['observationId'],frame=r['cameraKey'],
        label=r['label'],selectedSplatCount=len(ix),
        centroidBlenderXYZ=part['centroidBlenderXYZ'],
        indicesSha256=hashlib.sha256(ix.tobytes()).hexdigest(),indicesZlibB64=store.encode_indices(ix))
 def assign(o):
  gr=store.partition(o);out=[]
  for j,g in enumerate(gr):
   x=[o[k] for k in g];c=np.median([i['centroidBlenderXYZ'] for i in x],axis=0)
   refs=[(z['frame'].split(':')[0],int(z['frame'].split(':')[1])) for z in x]
   angles=[sep(a,b,c) for a,b in combinations(refs,2)]
   valid=[a for a in angles if a is not None]
   centers=[pose[a] for a in refs]
   distances=[np.linalg.norm(a-b) for a,b in combinations(centers,2)]
   out.append(dict(label=x[0]['label'],members=g,nViews=len(g),
      nDifferentShots=len({z[0] for z in refs}),
      maxRayAngleDeg=round(max(valid),3) if valid else None,
      maxCameraBaselineBU=round(float(max(distances)),4) if distances else 0.,
      nUniqueCameraCenters=len({tuple(np.round(z,4)) for z in centers}),
      centerBU=c.tolist()))
  return out
 before=assign(obs);after=assign({k:v for k,v in obs.items() if k not in deny})
 def summ(gr):
  return dict(nClusters=len(gr),nMultiView=sum(x['nViews']>=2 for x in gr),
              nClustersByLabel=dict(Counter(x['label'] for x in gr)),
              nMasksByLabel=dict(Counter(k for x in gr for k in [x['label']]*x['nViews'])),
              bridgeViews=sorted([x['nViews'] for x in gr if x['label']=='small stone bridge'],reverse=True),
              lanternViews=sorted([x['nViews'] for x in gr if x['label']=='stone lantern'],reverse=True),
              roofViews=sorted([x['nViews'] for x in gr if x['label']=='traditional tiled roof'],reverse=True))
 res.append(dict(depthBandBU=float(depth),before=summ(before),after=summ(after),
                 unchangedNonRoofPartitions=sorted([tuple(sorted(x['members'])) for x in before if x['label']!='traditional tiled roof'])==
                    sorted([tuple(sorted(x['members'])) for x in after if x['label']!='traditional tiled roof']),
                 candidateClustersAfter=after))
main=next(x for x in res if x['depthBandBU']==.4)
rayStats={}
for kind in ('small stone bridge','stone lantern','bamboo fence','traditional tiled roof'):
 rows=[x for x in main['candidateClustersAfter'] if x['label']==kind]
 rayStats[kind]=[{k:v for k,v in row.items() if k!='members'} for row in sorted(rows,key=lambda x:-x['nViews'])]
report=dict(stage='R2g CPU geometric baseline and conservative semantic conflict gate',
    input='R2f real B/C SAM2 lift at 4 BU bands; no rerender, no models, no new GPU',
    exactReversePathCheck=dict(nFrames=len(reverse),maxCenterDifferenceBU=max(x['cameraCenterDistanceBU'] for x in reverse),meanCenterDifferenceBU=float(np.mean([x['cameraCenterDistanceBU'] for x in reverse])),nWithin0p001BU=sum(x['cameraCenterDistanceBU']<.001 for x in reverse)),
    cPanCenterDriftBU=float(max(np.linalg.norm(pose['C_pan',f]-pose['C_pan',1]) for f in range(1,145))),
    removedRoofCandidates=sorted(deny),roofCandidateCount=sum(x['label']=='traditional tiled roof' for x in masks),
    conflictGate=dict(overlapThreshold=.85,source='SAM2 roof-fence overlap; not independent pixel GT',usesHumanMasksForDecision=False,posthocManualRegionScores=observed),
    fourBands=res,rayStatsAt0p40BU=rayStats,limits=['Ray angles computed from tentative splat-cluster centers, not physical object truth','A/B reversed trajectory cannot count as independent baselines','SceneMap Object/Room/Floor/Portal/Collider MUST remain empty'])
(R/'r2g-baseline-and-filter-qa.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print('REVERSAL',report['exactReversePathCheck'],'C_pan_drift',report['cPanCenterDriftBU'])
print('REJECT',len(deny),sorted(deny))
for row in res:print('DEPTH',row['depthBandBU'],'BEFORE',row['before'],'AFTER',row['after'],'nonRoofStable',row['unchangedNonRoofPartitions'])
print('ANGLE',json.dumps(rayStats,ensure_ascii=False))
