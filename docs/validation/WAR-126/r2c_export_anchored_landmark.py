#!/usr/bin/env python3
"""R2c Stone Lantern research scene map candidate. No certified Object or Collider."""
import json,hashlib
from pathlib import Path
R=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-126')
QA=json.loads((R/'r2c-stone-lantern-3d-consistency-qa.json').read_text())
mask=json.loads((R/'r2c-stone-lantern-seeded-qa.json').read_text())
scenario=next(x for x in QA['scenarioResults'] if x['depthBandBU']==0.4)
assert scenario['oneCandidateWithAllViews'] and len(mask['results'])==4
landmark={
 'id':'courtyard-semantic-landmark-stone-lantern-01',
 'displayLabel':'stone lantern (tentative, anchor-assisted)',
 'priorAnnotationSource':'WAR-105 S3 human-selected visible landmark top/bottom',
 'textGroundingSource':'Florence-2-base-ft local CPU, phrase stone lantern',
 'maskMethod':'OpenCV GrabCut with prior annotated foreground seeds; not zero-shot segmentation',
 'sourceCameraShots':['A_push:1','A_push:144','D_truck:1','D_truck:144'],
 'sourceImages':[x['sourcePng'] for x in mask['results']],
 'maskSources':[x['maskFile'] for x in mask['results']],
 'positionBlenderSourceBU':scenario['medianCenterXYZ_BU'],
 'positionEvidenceVsPriorProxyDistanceBU':scenario['centerDistanceToPriorWAR105S3AnchorBU'],
 'maxObservedCenterSpreadBU':scenario['maxWithinViewCenterSpreadBU'],
 'minimumPairSplatCoverage':min(p['minCoverage'] for p in scenario['pairEvidence']),
 'positionVerifiedAgainstIndependentGroundTruth':False,
 'identityStatus':'multi-view compatible candidate, not independent truth',
 'geometryVerified':False,'physicalDimensionsVerified':False,
 'occlusionVerified':False,'maskPixelIoUValidated':False,
 'coordinateSystem':'source courtyard Blender Z-up, BU not meters',
 'candidateOnly':True,'mayUseAsNamedCameraLookAtProposal':True,
 'cameraLineOfSightCertified':False,'collider':None,'mayUseForNavigation':False
}
out={'schema':'WAR126-SceneMap-R2c-Experimental-v0.1','sceneId':'OldCourtyard-HY',
 'stage':'R2c','dataStatus':'not production',
 'objects':[],'semanticLandmarkCandidates':[landmark],'colliders':[],
 'rooms':[],'floors':[],'portals':[],
 'previousUnverifiedRegionsArtifact':'r2-courtyard-unverified-region-scenemap.json',
 'validationNeeded':['Independent human pixel mask GT','No-anchor multi-view box selection',
   'Second camera baseline with independent visibility and occlusion tests',
   'Physics/collider & coordinate scale validation',
   'Blender Agent API integration'],
 'automaticFullSceneUnderstanding':False}
(R/'r2c-anchored-landmark-scenemap.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
print('R2C_SCENEMAP',landmark['id'],'xyz_BU',landmark['positionBlenderSourceBU'],'objects',len(out['objects']),'colliders',len(out['colliders']))
