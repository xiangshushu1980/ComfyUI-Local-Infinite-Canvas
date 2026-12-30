#!/usr/bin/env python3
"""WAR126 R2 diagnostic region SceneMap. No unverified class promotion.
Manual visual QA of r2-courtyard-yolo-overlay-4views.jpg indicated
- clipped courtyard foliage/topiary detected as COCO 'potted plant'
- roof edge misclassified umbrella at low confidence
Neither is sufficient for certified object semantics or geometry.
"""
import json,hashlib,statistics
from pathlib import Path
R=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-126')
q=json.loads((R/'r2-courtyard-semantic-association-qa.json').read_text())
l=json.loads((R/'r2-courtyard-lift-results.json').read_text())
baseline=q['baseline04Score025']
raw={x['observationId']:x for x in l['observations']}
regions=[]
for i,g in enumerate(baseline['groups'],1):
 observations=[raw[x] for x in g['members']]
 ids=g['members']
 centers=[o['byBand']['0.40']['centroidBlenderXYZ'] for o in observations]
 avg=[statistics.median(c[k] for c in centers) for k in range(3)]
 evidence={
   'cameraViews':[o['shot']+':'+str(o['frame']) for o in observations],
   'distinctViewCount':len(observations),
   'sourceMasks':[o['maskFile'] for o in observations],
   'maskScores':[o['confidence'] for o in observations],
   'splatLiftCounts':[o['byBand']['0.40']['count'] for o in observations],
   'sourceGaussianSampleSize':180185,'sampleStride':10,
   'depthBandInSourceUnits':0.40,
 }
 regions.append({
   'id':f'courtyard-region-{i:02d}',
   'status':'UNVERIFIED_REGION_NOT_SEMANTIC_OBJECT',
   'rawModelLabel':'potted plant',
   'rawLabelConfidence':'COCO label low transfer reliability; visual QA sees garden foliage/topiary without visible containers',
   'confirmedObjectClass':None,
   'positionBlenderSourceUnitsXYZ':avg,
   'positionStatus':'estimated Gaussian visible-region centroid; not physical geometry',
   'coordinateSystem':'Original Courtyard BU (scale to meters not certified)',
   'identityStatus':'multi-view candidate' if len(ids)>=2 else 'single-view only',
   'geometryStatus':'UNVERIFIED',
   'semanticStatus':'UNVERIFIED',
   'sourceEvidence':evidence,
   'occlusionVerified':False,
   'roomId':None,'collider':None,'safeForNavigation':False,
   'mayBeShownAsReferenceRegion':True,
 })
scenemap={
  'schema':'WAR126/SceneMap-Research-Regions-v0.1','sceneId':'OldCourtyard-HY',
  'input':'Old 1.8M Gaussian PLY sampled 1/10 + WAR-105 S4 8 PNGs + YOLO CPU labels',
  'automatic3DRegionFusion':True,
  'automaticReliableSemanticObjectRecognition':False,
  'notProductionInput':True,
  'coordinateSystem':'Blender Z-up; source BU only, not meters',
  'rooms':[],'floors':[],'portals':[],
  'objects':[],
  'unverifiedRegions':regions,
  'colliders':[],
  'spatialNavigationCertified':False,
  'warnings':[
     'No manual GT; class potted plant unreliable on this domain',
     'Two multi-view regions are not automatically actual physical objects',
     'Weak umbrella detections correspond to roof in visual QA, not promoted to objects',
     'No dynamic object or collision volume should be generated from Gaussian center votes'
  ],
}
p=R/'r2-courtyard-unverified-region-scenemap.json'
p.write_text(json.dumps(scenemap,indent=2,ensure_ascii=False)+'\n')
print('SCENEMAP_SAFE',p,'regions',len(regions),'multiview',sum(x['identityStatus']=='multi-view candidate' for x in regions),'semanticObjects',len(scenemap['objects']),'colliders',len(scenemap['colliders']))
