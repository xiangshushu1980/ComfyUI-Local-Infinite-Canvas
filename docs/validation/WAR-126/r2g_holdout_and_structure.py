#!/usr/bin/env python3
"""R2g leave-one-frame-out stability and hierarchical *unverified* structure representation.
Full baseline only for scoring; each leave-one-frame-out prediction uses reduced input.
"""
import json,hashlib,statistics
from itertools import combinations
from pathlib import Path
from collections import Counter
import numpy as np
import r1d_scenemap_store as store
R=Path(__file__).parent
prev=json.loads((R/'r2g-baseline-and-filter-qa.json').read_text())
lift=json.loads((R/'r2f-bc-lift-results.json').read_text())['observations']
exclude=set(prev['removedRoofCandidates'])
res=[]
for band in ('0.20','0.40','0.80','1.60'):
 raw={}
 for o in lift:
  if o['observationId'] in exclude:continue
  x=o['byBand'][band];ii=np.fromfile(x['indicesPath'],dtype='<u4')
  if len(ii)==0:continue
  raw[o['observationId']]=dict(observationId=o['observationId'],frame=o['cameraKey'],label=o['label'],
   selectedSplatCount=len(ii),centroidBlenderXYZ=x['centroidBlenderXYZ'],
   indicesSha256=hashlib.sha256(ii.tobytes()).hexdigest(),indicesZlibB64=store.encode_indices(ii))
 allgroups=store.partition(raw)
 def memberships(groups):
  return {k:ix for ix,g in enumerate(groups) for k in g}
 allm=memberships(allgroups)
 fkeys=sorted({x['frame'] for x in raw.values()})
 tests=[]
 for frame in fkeys:
  obs={k:x for k,x in raw.items() if x['frame']!=frame}
  groups=store.partition(obs);m=memberships(groups)
  nAgree=nDiff=0;violations=[]
  for x,y in combinations(sorted(obs),2):
   expected=allm[x]==allm[y]
   actual=m[x]==m[y]
   if expected==actual:nAgree+=1
   else:
    nDiff+=1
    violations.append(dict(a=x,b=y,wasTogether=expected,nowTogether=actual))
  classes={}
  for name in ('small stone bridge','stone lantern','bamboo fence','traditional tiled roof'):
   groupsClass=[g for g in groups if raw[g[0]]['label']==name]
   classes[name]=sorted((len(g) for g in groupsClass),reverse=True)
  tests.append(dict(heldoutFrame=frame,nObservations=len(obs),nGroups=len(groups),
    pairwiseAgreementWithAllData=round(nAgree/(nAgree+nDiff),6),
    pairwiseChanged=nDiff,disagreements=violations[:8],viewsPerGroup=classes))
 res.append(dict(depthBandBU=float(band),nAllInputs=len(raw),nGroups=len(allgroups),
                 frameHoldouts=tests,nHoldoutsWithChanges=sum(x['pairwiseChanged']>0 for x in tests),
                 worstHoldoutChangedPairs=max(x['pairwiseChanged'] for x in tests),
                 minAgreement=min(x['pairwiseAgreementWithAllData'] for x in tests)))
allc=next(x for x in prev['fourBands'] if x['depthBandBU']==.4)['candidateClustersAfter']
fence=[x for x in allc if x['label']=='bamboo fence']
roof=[x for x in allc if x['label']=='traditional tiled roof']
# Candidate structure parent holds fragments, not a single automatically certified instance.
proposal=dict(stage='R2g unverified hierarchical STRUCTURE candidate only',
 scene='WAR105 old courtyard',units='BU unscaled, NOT meters',
  unverifiedStructuralParents=[
   dict(parentCandidateId='structure-fence-unverified-01',semanticHypothesis='bamboo fence',
      observedPatches=[dict(patchId='fence-patch-'+str(k+1).zfill(2),
        observationIds=x['members'],centroidXYZ_BU=x['centerBU'],
        viewCount=x['nViews'],maxRayAngleDeg=x['maxRayAngleDeg'],
        geometricallyConnectedToParent=None) for k,x in enumerate(fence)],
      patchCount=len(fence),parentIdentityProven=False,planeFitVerified=False,
      navigationUsable=False,collider=None),
   dict(parentCandidateId='structure-roof-unverified-01',semanticHypothesis='traditional tiled roof',
      observedPatches=[dict(patchId='roof-patch-'+str(k+1).zfill(2),
       observationIds=x['members'],centroidXYZ_BU=x['centerBU'],viewCount=x['nViews']) for k,x in enumerate(roof)],
      patchCount=len(roof),parentIdentityProven=False,planeFitVerified=False,
      semanticConflictsRemoved=prev['removedRoofCandidates'],navigationUsable=False,collider=None)
  ],objects=[],rooms=[],floors=[],portals=[],colliders=[],
  note='Parent objects are indexing hypotheses, NOT joined Gaussian geometry; no fake adjacency or spatial connectivity.')
(R/'r2g-unverified-structural-hierarchy.json').write_text(json.dumps(proposal,indent=2,ensure_ascii=False)+'\n')
report=dict(stage='R2g frozen-mask CPU six-frame holdout across 4 depth bands',bands=res,
 structuralPatchHierarchy='r2g-unverified-structural-hierarchy.json',
 noIndependentIdentityGT=True,noColliderCertification=True,
 evaluationIsInternalSelfConsistencyNotAccuracy=True)
(R/'r2g-holdout-qa.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
for r in res:
 print('BAND',r['depthBandBU'],'changedHoldouts',r['nHoldoutsWithChanges'],'worstChangedPairs',r['worstHoldoutChangedPairs'],'minAgreement',r['minAgreement'])
 for t in r['frameHoldouts']:
  print(' ',t['heldoutFrame'],'changes',t['pairwiseChanged'],'views',t['viewsPerGroup']['small stone bridge'],t['viewsPerGroup']['stone lantern'])
print('STRUCTURE patches fence',len(fence),'roof',len(roof),'certified',len(proposal['objects']))
