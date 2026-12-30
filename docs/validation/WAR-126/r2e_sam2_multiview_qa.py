#!/usr/bin/env python3
"""WAR126 R2e comparative same-prompt same-frame multi-view Gaussian clustering.

R1d partition baseline is reused unchanged: minCoverage=.55, XY<=.45 BU,
complete-link, same-camera exclusivity, class gate. Old R2d overlap comparison
is not any independent GT; split/merge is evaluated only post prediction.
"""
from pathlib import Path
from collections import Counter
from itertools import combinations
import hashlib,json,time,statistics
import numpy as np
import r1d_scenemap_store as store
R=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-126')
sam=json.loads((R/'r2e-sam2-lift-results.json').read_text())
grab=json.loads((R/'r2d-anchorless-lift-results.json').read_text())
m=json.loads((R/'r2e-sam2-lift-input.json').read_text())
s=json.loads((R/'r2e-sam2-masks.json').read_text())
assert len(sam['observations'])==len(m['instances'])==len(s['results'])==44
assert len(grab['observations'])==43
gids={x['observationId'] for x in grab['observations']}
assert gids.issubset({x['observationId'] for x in sam['observations']})
def predicted(source,band,allowed=None):
 rows=[]
 for o in source['observations']:
  oid=o['observationId']
  if allowed is not None and oid not in allowed:continue
  part=o['byBand'][band]
  idx=np.fromfile(part['indicesPath'],dtype='<u4')
  if len(idx)==0:continue
  rows.append({'observationId':oid,'frame':o['cameraKey'],
      'label':o['label'],'selectedSplatCount':len(idx),
      'centroidBlenderXYZ':part['centroidBlenderXYZ'],
      'indicesSha256':hashlib.sha256(idx.tobytes()).hexdigest(),
      'indicesZlibB64':store.encode_indices(idx)})
 byid={x['observationId']:x for x in rows}
 groups=store.partition(byid)
 clusters=[]
 for ix,ids in enumerate(groups):
  x=[byid[o] for o in ids]
  a=np.array([r['centroidBlenderXYZ'] for r in x])
  center=np.median(a,axis=0)
  assert len({r['frame'] for r in x})==len(x)
  assert len({r['label'] for r in x})==1
  clusters.append({'clusterId':f'candidate-{ix:02d}','labelPrompt':x[0]['label'],
    'views':len(x),'members':ids,
    'medianXYZ_Bu':center.tolist(),
    'maxViewCenterDispersionBU':round(float(np.max(np.linalg.norm(a-center,axis=1))),4),
    'objectPhysicalDimensionsVerified':False,'collider':None})
 return clusters,byid

def pairAgreement(left,right,ids):
 a={oid:i for i,g in enumerate(left) for oid in g['members']}
 b={oid:i for i,g in enumerate(right) for oid in g['members']}
 assert set(a)==set(b)==ids
 TP=FP=FN=TN=0
 for x,y in combinations(sorted(ids),2):
  p=a[x]==a[y];q=b[x]==b[y]
  if p and q:TP+=1
  elif p and not q:FP+=1
  elif not p and q:FN+=1
  else:TN+=1
 return {'sameGroupByBoth':TP,'samTogetherGrabApart':FP,
   'grabTogetherSamApart':FN,'separateByBoth':TN,
   'pairwiseF1VsR2d':round(2*TP/max(1,2*TP+FP+FN),4)}
bands=['0.20','0.40','0.80','1.60']
out=[]
start=time.perf_counter()
for band in bands:
 sam44,_=predicted(sam,band)
 sam43,_=predicted(sam,band,gids)
 grab43,_=predicted(grab,band)
 for groups in [sam44,sam43,grab43]:
  assert sum(len(x['members']) for x in groups)==(44 if groups is sam44 else 43)
 def extract(groups):
  bridge=[g for g in groups if g['labelPrompt']=='small stone bridge']
  lantern=[g for g in groups if g['labelPrompt']=='stone lantern']
  return {
   'nClusters':len(groups),'nMultiViewClusters':sum(g['views']>=2 for g in groups),
   'byLabel':dict(Counter(g['labelPrompt'] for g in groups)),
   'bridgeViews':sorted(g['views'] for g in bridge),
   'lanternViews':sorted((g['views'] for g in lantern),reverse=True),
   'bridgeRegionCentersBU':[g['medianXYZ_Bu'] for g in bridge],
   'lanternClusters':[{'id':g['clusterId'],'views':g['views'],
     'members':g['members'],'centroidXYZ_Bu':g['medianXYZ_Bu']} for g in lantern],
  }
 out.append({'depthBandBU':float(band),
  'sam44':extract(sam44),'sam43Common':extract(sam43),
  'grabcut43Baseline':extract(grab43),
  'pairAgreementForSame43Observations':pairAgreement(sam43,grab43,gids),
  'sam44Clusters':sam44,'sam43Clusters':sam43,
 })
base=next(x for x in out if x['depthBandBU']==.4)
result={
 'stage':'WAR126 R2e actual SAM2.1 fine masks 3D fusion compared to R2d GrabCut',
 'sourceScene':'OldCourtyard-HY','sceneUnits':'Blender BU uncalibrated, NOT meters',
 'SAM2SourceSnapshot':'Meta source 2b90b9f5ceec907a1c18123530e92e794ad901a4',
 'SAM2CheckpointSHA256':s['checkpointSHA256'],
 'pixelGroundTruth':None,'objectIdentityGroundTruth':None,
 'SAM2ViewInput':8,'SAM2Masks':44,'R2dMasks':43,
 'thresholdsReusedWithoutTuning':{'maxXYBU':.45,'minSplatCoverage':.55},
 'SAM2MaskPredIoUIsNotIndependentGT':True,
 'humanS3AnchorUsedInPrediction':False,
 'sourceMasksDifferOnlyInSegmentation':'SAM2 bbox masks vs R2d GrabCut bbox masks; Florence bbox input from same images/prompts',
 'perBand':out,'groupingSeconds':round(time.perf_counter()-start,3),
 'safeForNavigation':False,'collidersCertified':0,'actualSemanticObjectAccuracyVerified':False,
 'sam2CandidatesNotProductionObjects':True,
}
(R/'r2e-sam2-multiview-ab-qa.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
scene={
 'schema':'WAR126/R2e-ResearchInstanceEvidence-v0.1','sceneId':'OldCourtyard-HY',
 'source':'SAM2.1 Tiny 44 Florence prompted masks and actual Gaussian lift',
 'units':'Blender source BU, not meters',
 'noHumanLandmarkSeed':True,'notProductionInput':True,
 'objects':[],'unverified3dInstances':base['sam44Clusters'],
 'rooms':[],'floors':[],'portals':[],'colliders':[],
 'noCollisionOrNavigationProof':True
}
(R/'r2e-sam2-unverified-scenemap.json').write_text(json.dumps(scene,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({
 'byDepth':[{'band':v['depthBandBU'],
   'sam44':{k:v['sam44'][k] for k in ('nClusters','nMultiViewClusters','bridgeViews','lanternViews')},
   'sam43':{k:v['sam43Common'][k] for k in ('nClusters','bridgeViews','lanternViews')},
   'grab43':{k:v['grabcut43Baseline'][k] for k in ('nClusters','bridgeViews','lanternViews')},
   'pairwise':v['pairAgreementForSame43Observations']} for v in out],
 'roundRuntimeSec':result['groupingSeconds'],'promotedObjects':0
},ensure_ascii=False,indent=2))
