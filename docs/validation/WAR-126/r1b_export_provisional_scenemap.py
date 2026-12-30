#!/usr/bin/env python3
"""WAR-126 R1b: export strictly provisional semantic candidates from CPU fusion.
NOT an accepted spatial map, navmesh, or collider.
"""
import json,hashlib
from pathlib import Path
ROOT=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-126')
data=json.loads((ROOT/'r1b-multiview-qa-results.json').read_text())
manifest=json.loads(Path('/tmp/war126-r1b-masks/manifest.json').read_text())
report=next(r for r in data['reports'] if r['minScore']==0.5 and r['depthBand']==0.75)
def to_blender_bounds(p):
    a=p['min']; b=p['max']
    return {'minXYZ':[a[0],-b[2],a[1]],'maxXYZ':[b[0],-a[2],b[1]]}
objects=[]
for g in report['independentGroupResults']:
    group=g['group']
    if not g['objects']:continue
    obj=g['objects'][0]
    accepted=[m for m in manifest['observations'] if m['group']==group and m['score']>=0.5]
    sourceIdentity='single class scene object selected in WAR-121' if group=='table' else 'WAR-121 P4 candidate association, not auto recovered by segment-3gs'
    objects.append({
      'id':'studio11_'+group.lower().replace('p4_','').replace('_','-'),
      'label':obj['label'], 'sourceCluster':group,
      'identitySource':sourceIdentity,'status':'PROVISIONAL_VISUAL_SEMANTIC_CANDIDATE',
      'classEvidence':'preexisting YOLO11m-seg masks',
      'inferenceThisRound':False,'cameraFrames':[m['frame'] for m in accepted],
      'sourceMaskCount':len(accepted),'sourceMaskPaths':[m['maskFile'] for m in accepted],
      'croppedObservations':sum(bool(m['cropped']) for m in accepted),
      'splatMembershipCount':obj['splatCount'],'voteAtLeast2Candidates':obj['voteAtLeast2'],
      'candidateCentroidWorldBlenderM':obj['centerBlenderXYZ'],
      'selectedSplatBoundsWorldBlenderM':to_blender_bounds(obj['aabbPlayCanvas']),
      'boundsAreVisibleSplatEvidenceOnly':True,
      'geometryVerified':False,'orientationVerified':False,'volumeVerified':False,
      'collider':None,'safeForAutomaticNavigation':False,
      'evidenceStatus':'UNVERIFIED unless separately certified by WAR-121 P4; this output never activates a collider'
    })
out={
  'schema':'war126-r1b-provisional-scenemap/v0',
  'verifiedForAgentUse':False,'notProductionInput':True,
  'sceneId':'Studio11','sourceGitRevision':data['upstreamSha'],
  'coordinateSystem':'Blender RH Z-up, meters',
  'identityMode':'P4 associative labels provided as known clusters; no autonomous re-identification',
  'fusion':{'depthBandM':0.75,'minMaskScore':0.5,'upstreamFunctions':['SplatGrid.fromSplatEntity','liftMask','SegmentationRegistry.upsert']},
  'rooms':[], 'portals':[],'floors':[], 'objects':objects,
  'missingCapabilities':['room and portal topology','reliable object extent','occlusion-aware instance association','collider geometry','cross-scene generalization'],
  'warning':'An R1b diagnostic preview only. Do not use this as full semantic map or physics/navigation ground truth.'
}
p=ROOT/'r1b-provisional-scenemap.json'
p.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'file':str(p),'objects':[(o['id'],o['splatMembershipCount'],o['croppedObservations'],o['sourceMaskCount']) for o in objects],'rooms':len(out['rooms']),'portals':len(out['portals']),'safeForNavigation':any(o['safeForAutomaticNavigation'] for o in objects)},ensure_ascii=False,indent=2))
