#!/usr/bin/env python3
"""WAR-126 R2c GPU A/B audit and 8-frame S3 anchor-projection consistency.
CPU/GPU compare exact prompts with original image hashes. Prior S3 anchors only
evaluate closest box; they do not establish ground truth or segmentation accuracy.
"""
import json,statistics,math,hashlib
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation

R=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-126')
CAM=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/s4-camera-basics-20261121')
cpu=json.loads((R/'r2c-florence-multiview-grounding.json').read_text())
gpu=json.loads((R/'r2c-florence-multiview-gpu-grounding.json').read_text())
middle=json.loads((R/'r2c-florence-middle-frames-gpu-grounding.json').read_text())
assert len(cpu['results'])==len(gpu['results'])==16
assert len(middle['results'])==24
assert cpu['modelSha256']==gpu['modelSha256']==middle['modelSha256']
diff=[]
for a,b in zip(cpu['results'],gpu['results']):
    key=lambda r:(r['shot'],r['frame'],r['prompt'],r['imageSha256'])
    assert key(a)==key(b)
    identicalRaw=a['rawText']==b['rawText']
    aBoxes=a['boxes'];bBoxes=b['boxes']
    boxesEqual=len(aBoxes)==len(bBoxes)
    maxCoord=max((abs(x-y) for p,q in zip(aBoxes,bBoxes) for x,y in zip(p,q)),default=0.0)
    if not identicalRaw or not boxesEqual or maxCoord>0.001:
        diff.append({'source':list(key(a)),'rawTextSame':identicalRaw,'countSame':boxesEqual,'maxDiffPx':maxCoord})
allrows=gpu['results']+middle['results']
assert len({(o['shot'],o['frame'],o['prompt']) for o in allrows})==40
frames={(o['shot'],o['frame']) for o in allrows}
assert len(frames)==8
reports=[]
s3=json.loads(Path('/home/sean/projects/canvas-lab/docs/validation/WAR-105/s3-scale-calibration-20261120/anchor_measurements.json').read_text())
anchor=next(x for x in s3['anchors'] if x['name']=='stone_lantern')
top=np.array(anchor['top']['medianXYZ']);bottom=np.array(anchor['bottom']['medianXYZ'])
f=960*28/36
camera_cache={}
for shot,frame in sorted(frames):
    path=CAM/f'{shot}_trajectory.json'
    cameras=camera_cache.setdefault(shot,json.loads(path.read_text())['frames'])
    info=next(c for c in cameras if c['frame']==frame)
    w,x,y,z=info['quatWXYZ'];rotation=Rotation.from_quat([x,y,z,w])
    def project(world):
        p=rotation.inv().apply(world-np.array(info['xyz']))
        assert p[2]<0
        return np.array((480+f*p[0]/(-p[2]),270-f*p[1]/(-p[2])))
    midpoint=(project(top)+project(bottom))/2
    o=next(o for o in allrows if (o['shot'],o['frame'],o['prompt'])==(shot,frame,'stone lantern'))
    assert len(o['boxes'])>0
    residuals=[]
    for box in o['boxes']:
        center=np.array([(box[0]+box[2])/2,(box[1]+box[3])/2])
        residuals.append(float(np.linalg.norm(center-midpoint)))
    score=min(residuals)
    reports.append({'shot':shot,'frame':frame,'stoneLanternBoxes':len(o['boxes']),
        'closestBoxCenterResidualToPriorS3AnchorPx':round(score,3),
        'priorAnchorUsedOnlyForPostHocScoring':True})
# Tentative categories: some model box outputs are huge / semantically misleading.
classes={}
for prompt in sorted(set(o['prompt'] for o in allrows)):
   rows=[o for o in allrows if o['prompt']==prompt]
   areas=[(b[2]-b[0])*(b[3]-b[1])/(960*540) for o in rows for b in o['boxes']]
   classes[prompt]={
      'frameCount':len(rows),'returnedBoxes':sum(len(o['boxes']) for o in rows),
      'emptyFrames':sum(not o['boxes'] for o in rows),
      'maxBoxImageFraction':round(max(areas,default=0),3),
      'largeBoxOverHalfFrame':sum(a>0.5 for a in areas),
      'requiresIndependentPixelGT':True
   }
out={
 'stage':'WAR-126 R2c GPU acceleration A/B and expanded 8-frame grounding',
 'gpuDevice':'NVIDIA RTX 4090 (Eric)',
 'weightSHA256':gpu['modelSha256'],
 'sameImageAndPromptCpuGpuPairs':16,
 'gpuCpuMismatches':diff,
 'maxBoundingBoxPixelDifference':0 if not diff else None,
 'allRawGeneratedStringsIdentical':all(a['rawText']==b['rawText'] for a,b in zip(cpu['results'],gpu['results'])),
 'cpuTotalSeconds':cpu['totalSeconds'],'gpuTotalSeconds':gpu['totalSeconds'],
 'overallSpeedupX':round(cpu['totalSeconds']/gpu['totalSeconds'],3),
 'cpuMedianTaskSeconds':round(statistics.median(o['seconds'] for o in cpu['results']),3),
 'gpuMedianTaskSeconds':round(statistics.median(o['seconds'] for o in gpu['results']),3),
 'gpuTorchPeakAllocatedMiB':gpu['torchMaxMemoryAllocatedMiB'],
 'gpuTorchPeakReservedMiB':gpu['torchMaxMemoryReservedMiB'],
 'cpuInference':True,'gpuInference':True,'gpuOnlyNewRequests':len(middle['results']),
 'middleFramesSeconds':middle['totalSeconds'],
 'middlePromptClasses':6,'middleFramesCount':4,
 'eightDistinctCameraFrames':len(frames),'allGroundingRequests':len(allrows),
 'groundingObjectCategoryDiagnostics':classes,
 'stoneLanternClosestBoxToPriorS3AnchorPxByFrame':reports,
 'minStoneLanternAnchorResidualPx':min(x['closestBoxCenterResidualToPriorS3AnchorPx'] for x in reports),
 'maxStoneLanternAnchorResidualPx':max(x['closestBoxCenterResidualToPriorS3AnchorPx'] for x in reports),
 'modelInferenceAlreadyInExistingS4Scenes':True,
 'resourceLeaseUsedAndReleased':True,
 'noGPUPipelineForGaussianLiftNecessary':True,
 'noProductionServiceRestart':True,
 'autoSemanticObjectGTValidated':False,
 'maskValidated':False,
 'landmarkNewIndependentGT':False,
 'visualReviewNotes':[
   'Stone lantern boxes appear to cover relevant visible lanterns; multiple candidate boxes per frame',
   'Bamboo fence and roof generally align but boxes include occluders/background',
   'Stone bridge box visually aligns with bridge in four middle frames',
   'Stone pathway box sometimes covers broad bottom frame or bridge itself; not a certified navigable path',
   'Trimmed pine tree boxes tend to capture tall willow/bamboo rather than deliberately pruned topiary; class ambiguous'
 ],
 'caution':'Bounding box consistency is not instance GT, pixelseg, verified world geometry, or collider authorization.'
}
(R/'r2c-gpu-ab-audit.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({
 'speedup':out['overallSpeedupX'],'CPU':out['cpuTotalSeconds'],'GPU':out['gpuTotalSeconds'],
 'GPU_median':out['gpuMedianTaskSeconds'],'CPU_median':out['cpuMedianTaskSeconds'],
 'mismatches':len(diff),'gpuPeakAllocatedMiB':out['gpuTorchPeakAllocatedMiB'],
 'newGPURequests':out['gpuOnlyNewRequests'],'newGPUSeconds':out['middleFramesSeconds'],
 'lanternAnchorMinMax':(out['minStoneLanternAnchorResidualPx'],out['maxStoneLanternAnchorResidualPx']),
 'categories':classes},ensure_ascii=False,indent=2))
