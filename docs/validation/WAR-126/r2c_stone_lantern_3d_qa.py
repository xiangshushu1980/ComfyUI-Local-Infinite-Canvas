#!/usr/bin/env python3
"""WAR-126 R2c QA: four human-anchor-assisted Florence boxes→GrabCut→GS lift.
No independent pixel GT / new cameras; physical units BU not meters.
"""
import json,math,hashlib,statistics,itertools
from pathlib import Path
import numpy as np
import r1d_scenemap_store as store
R=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-126')
l=json.loads((R/'r2c-stone-lantern-lift-results.json').read_text())
rois=json.loads((R/'r2c-stone-lantern-seeded-qa.json').read_text())['results']
assert len(l['observations'])==len(rois)==4
cam={x['observationId']:x for x in rois}
bands=['0.20','0.40','0.80','1.60']
s3=json.loads(Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/s3-scale-calibration-20261120/anchor_measurements.json').read_text())
a=next(x for x in s3['anchors'] if x['name']=='stone_lantern')
s3center=np.mean([a['top']['medianXYZ'],a['bottom']['medianXYZ']],axis=0)
scenarios=[]
for band in bands:
    rows=[];index={}
    for o in l['observations']:
        info=o['byBand'][band]
        path=Path(info['indicesPath'])
        arr=np.fromfile(path,dtype='<u4')
        assert len(arr)==info['count']
        assert len(arr)>0
        id=o['shot']+':'+str(o['frame'])
        rows.append({'observationId':id,'label':'stone lantern','frame':id,
            'centroidBlenderXYZ':info['centroidBlenderXYZ'],'selectedSplatCount':len(arr),
            'indicesZlibB64':store.encode_indices(arr),'indicesSha256':hashlib.sha256(arr.tobytes()).hexdigest(),
            'maskWeightPlaceholderNotModelScore':True,'provenance':'prior WAR105 S3 anchor selected Florence bbox + seeded GrabCut'})
        index[id]=arr
    groups=store.partition({o['observationId']:o for o in rows})
    pairs=[]
    for x,y in itertools.combinations(rows,2):
        aa=index[x['observationId']];bb=index[y['observationId']]
        n=int(np.intersect1d(aa,bb,assume_unique=True).size)
        cov=n/min(len(aa),len(bb))
        xy=math.dist(x['centroidBlenderXYZ'][:2],y['centroidBlenderXYZ'][:2])
        pairs.append({'a':x['observationId'],'b':y['observationId'],
            'overlapSplats':n,'minCoverage':round(cov,4),'xyCenterDistanceBU':round(xy,4)})
    centers=np.array([x['centroidBlenderXYZ'] for x in rows])
    centroid=np.median(centers,axis=0)
    spread=np.linalg.norm(centers-centroid,axis=1)
    scenarios.append({
        'depthBandBU':float(band),'clusters':len(groups),'groups':groups,
        'pairEvidence':pairs,
        'medianCenterXYZ_BU':centroid.tolist(),
        'maxWithinViewCenterSpreadBU':round(float(spread.max()),4),
        'centerDistanceToPriorWAR105S3AnchorBU':round(float(np.linalg.norm(centroid-s3center)),4),
        'sourceViews':len(rows),
        'oneCandidateWithAllViews':len(groups)==1 and len(groups[0])==4,
    })
res={
 'stage':'WAR-126 R2c Florence + prior anchor + seeded GrabCut + original segment-3gs 3D lift',
 'semantics':'Stone lantern phrase passed to Florence2; prior S3 3D landmark used to select box and seed mask, not independent GT',
 'fullyAutomaticOpenVocabularySegmentation':False,
 'maskQualityIndependentGT':False,
 'modelScoreAvailable':False,
 'maskScoreOneIsSyntheticLiftWeightNotConfidence':True,
 'noGPU':True,'noNewRendering':True,'noNewDownloads':True,
 'sourceImages':'WAR105 S4 pre-existing A_push/D_truck frames 1/144',
 'sourceSceneUnits':'Courtyard Blender BU; not metric meters',
 'priorAnchorCenterXYZ':s3center.tolist(),
 'bboxResidualsVsPriorAnchorPixels':{x['shot']+':'+str(x['frame']):x['bboxCenterResidualVsPriorAnchorPx'] for x in rois},
 'selectedForegroundPixels':{x['shot']+':'+str(x['frame']):x['pixels'] for x in rois},
 'scenarioResults':scenarios,
 'geometryCertified':False,'colliderCertified':False,'agentNavCertified':False,
 'limitations':['Same Gaussian source and similar two camera paths, small baseline; cannot prove occlusion robustness',
  'Prior position seeds bias both box selection and GrabCut; location agreement is not independent 3D truth',
  'GrabCut masks inspected visually but not pixel-wise scored; physically disconnected foreground cannot be ruled out',
  'Did not evaluate other target classes with pixel mask or second real-world scene']
}
p=R/'r2c-stone-lantern-3d-consistency-qa.json'
p.write_text(json.dumps(res,indent=2,ensure_ascii=False)+'\n')
print(json.dumps({
 'bboxResiduals':res['bboxResidualsVsPriorAnchorPixels'],
 'priorAnchorXYZ':s3center.tolist(),
 'scenarios':[{
  'depthBandBU':x['depthBandBU'],'clusters':x['clusters'],
  'oneCandidateAllViews':x['oneCandidateWithAllViews'],
  'medianCenterXYZ_BU':x['medianCenterXYZ_BU'],
  'maxWithinViewCenterSpreadBU':x['maxWithinViewCenterSpreadBU'],
  'centerDistanceToPriorAnchorBU':x['centerDistanceToPriorWAR105S3AnchorBU'],
  'minPairCoverage':min(p['minCoverage'] for p in x['pairEvidence']),
  'maxPairXYDistanceBU':max(p['xyCenterDistanceBU'] for p in x['pairEvidence'])} for x in scenarios]
 },ensure_ascii=False,indent=2))
