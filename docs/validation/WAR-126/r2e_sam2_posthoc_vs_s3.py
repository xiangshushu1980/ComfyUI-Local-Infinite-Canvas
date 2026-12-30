#!/usr/bin/env python3
"""WAR126 R2e post-hoc ONLY QA: compare SAM2 bbox mask hypotheses with old S3
landmark and R2c human-seeded GrabCut masks. NEVER called by clustering.
R2c seeded mask is reference baseline, not independently labeled pixel GT.
"""
from pathlib import Path
from PIL import Image
from scipy.spatial.transform import Rotation
import numpy as np,json,math,statistics
R=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-126')
s3=json.loads(Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/s3-scale-calibration-20261120/anchor_measurements.json').read_text())
a=next(x for x in s3['anchors'] if x['name']=='stone_lantern')
t=np.array(a['top']['medianXYZ']);b=np.array(a['bottom']['medianXYZ']);ground=(t+b)/2
cameraRoot=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/s4-camera-basics-20261121')
m=json.loads((R/'r2e-sam2-lift-input.json').read_text())
clusters=json.loads((R/'r2e-sam2-multiview-ab-qa.json').read_text())['perBand']
baseline=next(x for x in clusters if x['depthBandBU']==.4)
old=json.loads((R/'r2c-stone-lantern-seeded-qa.json').read_text())['results']
camdata={s:json.loads((cameraRoot/f'{s}_trajectory.json').read_text())['frames'] for s in ['A_push','D_truck']}
rows=[]
def getProjection(shot,frame,pt):
 c=next(x for x in camdata[shot] if x['frame']==frame)
 w,x,y,z=c['quatWXYZ']
 cam=Rotation.from_quat([x,y,z,w]).inv().apply(pt-np.array(c['xyz']))
 assert cam[2]<0
 f=960*28/36
 return np.array([480+f*cam[0]/(-cam[2]),270-f*cam[1]/(-cam[2])])
for ref in old:
 shot,frame=ref['shot'],ref['frame']
 candidates=[x for x in m['instances'] if (x['shot'],x['frame'],x['label'])==(shot,frame,'stone lantern')]
 target=(getProjection(shot,frame,t)+getProjection(shot,frame,b))/2
 cand=sorted(candidates,key=lambda x:np.linalg.norm(np.array([
   (x['boxXYXY'][0]+x['boxXYXY'][2])/2,(x['boxXYXY'][1]+x['boxXYXY'][3])/2])-target))
 assert cand
 chosen=cand[0]
 seed=np.asarray(Image.open(ref['maskFile']).convert('L'))>127
 free=np.asarray(Image.open(chosen['maskFile']).convert('L'))>127
 intersect=int((seed & free).sum());union=int((seed | free).sum())
 iou=intersect/union if union else 0
 rows.append({
   'shot':shot,'frame':frame,'humanPriorAnchorOnlyHereForPosthocBBoxChoice':True,
   'priorAnchoredInputId':ref['observationId'],
   'selectedAnchorFreeObservationId':chosen['observationId'],
   'maskIoUVsPriorSeededHeuristic':round(iou,4),
   'pixelsPriorSeeded':int(seed.sum()),'pixelsAnchorFree':int(free.sum()),
   'bboxCenterVsPriorLandmarkProjectionPx':round(float(np.linalg.norm(
    np.array([(chosen['boxXYXY'][0]+chosen['boxXYXY'][2])/2,(chosen['boxXYXY'][1]+chosen['boxXYXY'][3])/2])-target)),3),
 })
membership={}
for c in baseline['sam44Clusters']:
 for oid in c['members']:
  assert oid not in membership
  membership[oid]=c['clusterId']
for row in rows:
 row['predictedClusterId']=membership[row['selectedAnchorFreeObservationId']]
# Extra S3 association consistency only diagnostic: group closest to prior anchor,
# not used to select/mutate 3D candidate map.
lantern=[x for x in baseline['sam44Clusters'] if x['labelPrompt']=='stone lantern']
distances=sorted([{
 'clusterId':x['clusterId'],'views':x['views'],
 'centerDistanceToPriorS3AnchorBU':round(float(np.linalg.norm(np.array(x['medianXYZ_Bu'])-ground)),4),
 'centerXYZ_Bu':x['medianXYZ_Bu']
} for x in lantern],key=lambda d:d['centerDistanceToPriorS3AnchorBU'])
out={'stage':'WAR126 R2e independent-after-prediction posthoc comparison',
 'independentMaskGroundTruth':False,'referenceBaseline':'R2c human-anchor-seeded GrabCut, not GT',
 'priorHumanLandmarkUsedInPrediction':False,
 'priorHumanLandmarkUsedInThisEvaluator':True,
 'priorCenterBU':ground.tolist(),
 'r2eLanternClusterCentersComparedToPrior':distances,
 'fourSharedImageMaskIoUHeuristicComparison':rows,
 'maskIoUMedianVsOldHeuristic':round(statistics.median(x['maskIoUVsPriorSeededHeuristic'] for x in rows),4),
 'numberOfPredictedClustersForPriorSelected4Views':len({x['predictedClusterId'] for x in rows}),
 'honesty':'These comparisons measure consistency to an old human-assisted mask, NOT real pixel mask accuracy.'}
(R/'r2e-sam2-posthoc-vs-s3.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'priorCenterBU':out['priorCenterBU'],'threeNearbyLanternPredictions':distances,
 'oldMaskHeuristicIoUPerFrame':[{'camera':r['shot']+':'+str(r['frame']),'iou':r['maskIoUVsPriorSeededHeuristic'],'predictedGroup':r['predictedClusterId']} for r in rows],
 'medianHeuristicIoU':out['maskIoUMedianVsOldHeuristic'],
 'predictedClustersForOldSeededObject':out['numberOfPredictedClustersForPriorSelected4Views'],
 'notIndependentGT':True},ensure_ascii=False,indent=2))
