#!/usr/bin/env python3
"""WAR-126 R2: provenance-safe cross-scene SceneMap read-only query contract smoke.
Studio11: R1d automatic 3DGS lift + instance association.
Courtyard: prior WAR-105 S3 manually/visually marked landmarks only.
DOES NOT claim courtyard automatic segmentation, real meters, navmesh, or Agent API.
"""
import json, math, hashlib
from pathlib import Path
R=Path(__file__).resolve().parent
S4=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/s4-camera-basics-20261121')
anchorPath=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/s3-scale-calibration-20261120/anchor_measurements.json')
anchors=json.loads(anchorPath.read_text())
base=json.loads((R/'r1d-scenemap-state-v1.json').read_text())
assert base['revision']==4 and len(base['objects'])==5
assert not anchors["actualPhysicalDimensionsAvailable"]
studio={
 'schema':'WAR-126/SceneMap-Query-v0.1','sceneId':'Studio11',
 'source':'R1d true 500k Gaussian automatic blind multi-view instance candidates',
 'unit':'m (Studio11 Blender world, source experiment convention)',
 'automaticSemanticObjectAssociation':True,
 'rooms':[],'floors':[],'portals':[],
 'objects':[{
   'id':o['id'],'label':o['label'],'centerXYZ':o['estimatedCenterXYZ'],
   'evidenceKind':'multi-view-Gaussian-votes','sourceFrames':o['sourceFrames'],
   'independentViewCount':o['independentViewCount'],
   'confidence':o['confidence'],
   'status':'tentative' if o['independentViewCount']>1 else 'insufficient',
   'physicalBoundsVerified':False,'collider':None,'mayUseForNavigation':False,
 } for o in base['objects']]
}
courtyard={
 'schema':'WAR-126/SceneMap-Query-v0.1','sceneId':'OldCourtyard-HY',
 'source':'WAR105 S3 existing annotated visual landmark samples (NOT automatic segmentation)',
 'unit':'BU (uncalibrated source scene units; NOT meters)',
 'automaticSemanticObjectAssociation':False,
 'rooms':[],'floors':[],'portals':[],'objects':[]
}
for a in anchors['anchors']:
 top=a.get('top');bottom=a.get('bottom')
 if not isinstance(top,dict) or not top.get('valid'):continue
 if not isinstance(bottom,dict) or not bottom.get('valid'):continue
 A=top.get('medianXYZ');B=bottom.get('medianXYZ')
 if not A or not B:continue
 pos=[round((A[i]+B[i])/2,6) for i in range(3)]
 name=a['name']
 item={
  'id':'anchor-'+name.replace('_','-'),'label':a.get('semantic') or name.split('_')[0],
  'centerXYZ':pos,'evidenceKind':'WAR105-S3 manually selected image landmark rays + Gaussian anchors',
  'sourceFrames':['WAR105 S3 single prior camera'],'independentViewCount':1,
  'confidence':{
   'semantic':{'status':'manual-visual-proxy-not-independent-truth'},
   'position':{'status':'candidate-3D-anchor','confidence':'low' if 'LOW_CONFIDENCE' in name else 'unverified-visual'},
   'geometry':{'status':'not-verified'},'collider':{'status':'none'}
  },
  'physicalBoundsVerified':False,'collider':None,'mayUseForNavigation':False,
  'warning':'Prior human-curated landmark; no auto segmentation or true object extent'
 }
 courtyard['objects'].append(item)
assert courtyard['objects'], 'S3 no usable landmark data'
(R/'r2-courtyard-anchored-scenemap.json').write_text(json.dumps(courtyard,ensure_ascii=False,indent=2)+'\n')
def query(scene,action,label=None,anchor=None):
 rows=[o for o in scene['objects'] if o['label']==label] if label is not None else []
 if action=='find':
  return dict(status='CANDIDATES_REQUIRE_REVIEW',objects=[{
    'id':o['id'],'positionXYZ':o['centerXYZ'],'sourceEvidence':o['evidenceKind'],
    'physicalGeometryCertified':False} for o in rows],units=scene['unit'])
 if action=='nearest':
  roots=[o for o in scene['objects'] if o['label']==anchor]
  if len(roots)!=1:return dict(status='AMBIGUOUS_OR_MISSING_ANCHOR',anchor=anchor,matchingAnchors=len(roots))
  target=roots[0]['centerXYZ']
  distances=sorted([{
   'id':o['id'],'centerDistanceXY':round(math.dist(o['centerXYZ'][:2],target[:2]),4)
  } for o in rows],key=lambda x:x['centerDistanceXY'])
  return dict(status='TENTATIVE_DISTANCE_ONLY',unit=scene['unit'],target=anchor,candidates=distances,
     lineOfSightVerified=False,freePathVerified=False)
 if action=='navigation':return dict(status='UNKNOWN_NOT_VERIFIED',reason='No portal/floor occupancy or collider certification')
 if action=='camera-target':
  if len(rows)!=1:return dict(status='AMBIGUOUS_OR_MISSING_TARGET')
  return dict(status='CANDIDATE_TARGET_ONLY',targetXYZ=rows[0]['centerXYZ'],unit=scene['unit'],
    validatedCameraPath=False,validatedVisibility=False)
 raise ValueError(action)
cases=[
 ("Studio11",studio,'find','chair',None),
 ("Studio11",studio,'nearest','chair','dining table'),
 ("OldCourtyard-HY",courtyard,'find','lantern',None),
 ("OldCourtyard-HY",courtyard,'find','fence',None),
 ("OldCourtyard-HY",courtyard,'nearest','fence','lantern'),
 ("OldCourtyard-HY",courtyard,'navigation',None,None),
 ("OldCourtyard-HY",courtyard,'camera-target','lantern',None),
 ("OldCourtyard-HY",courtyard,'find','door',None),
]
results=[{'sceneId':s,'action':act,'label':label,'anchor':anchor,'result':query(map_,act,label,anchor)} for s,map_,act,label,anchor in cases]
assert len(studio['objects'])==5
assert len([x for x in studio['objects'] if x['label']=='chair'])==3
assert courtyard['automaticSemanticObjectAssociation'] is False
assert all(not o['mayUseForNavigation'] and o['collider'] is None for o in studio['objects']+courtyard['objects'])
assert results[2]['result']['objects'] and results[3]['result']['objects']
assert results[-1]['result']['objects']==[]
assert results[5]['result']['status']=='UNKNOWN_NOT_VERIFIED'
assert results[6]['result']['status']=='CANDIDATE_TARGET_ONLY'
out={
 'stage':'WAR-126 R2 cross-scene query contract',
 'sourceSceneSchemas':['R1d auto-semantic scene state','WAR105 S3 human landmark evidence'],
 'independentSceneModelLoading':True,
 'automaticSemanticGeneralizationVerified':False,
 'blenderAgentAPIIntegrated':False,
 'floorPortalNavmeshVerified':False,
 'cases':results,'sceneObjectCounts':{'Studio11':len(studio['objects']),'OldCourtyard-HY':len(courtyard['objects'])},
 'notes':['This query runtime is offline Python only; no Blender Agent or Canvas Agent connection',
  'Courtyard labels come from human S3 landmark measurements, not automatic masks',
  'Units differ: Studio11 uses experimental Blender m; courtyard BU is uncalibrated',
  'No doors, rooms, floor or colliders validated']
}
(R/'r2-cross-scene-query-smoke.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'scenes':out['sceneObjectCounts'],'cases':[{'scene':x['sceneId'],'action':x['action'],
 'status':x['result']['status']} for x in results],'semanticGeneralizationVerified':False},ensure_ascii=False,indent=2))
