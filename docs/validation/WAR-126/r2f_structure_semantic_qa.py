#!/usr/bin/env python3
"""CPU-only candidate QA: image-space overlap and connected components, no object certification."""
from pathlib import Path
import numpy as np,json,cv2,collections,hashlib
R=Path(__file__).parent
rows=json.loads((R/'r2f-bc-sam2-masks.json').read_text())['results']
def mask(r):return cv2.imread(r['maskPng'],0)>127
byframe=collections.defaultdict(list)
for r in rows:byframe[(r['shot'],r['frame'])].append(r)
out=[];risks=[]
for (shot,frame),rs in sorted(byframe.items()):
 for r in rs:
  m=mask(r).astype('uint8')
  n,cc,stats,centroids=cv2.connectedComponentsWithStats(m,8)
  parts=sorted([int(x) for x in stats[1:,4] if x>=25],reverse=True)
  big=sum(x>=100 for x in parts)
  out.append(dict(observationId=r['observationId'],componentsAtLeast25px=len(parts),componentsAtLeast100px=big,largestFraction=round(parts[0]/max(1,int(m.sum())),4) if parts else 0))
 for x in rs:
  for y in rs:
   if x['label']!='traditional tiled roof' or y['label']!='bamboo fence':continue
   mx,my=mask(x),mask(y)
   overlap=int((mx&my).sum());den=min(int(mx.sum()),int(my.sum()))
   if not den:continue
   risks.append(dict(shot=shot,frame=frame,roof=x['observationId'],fence=y['observationId'],sharedPixels=overlap,smallerMaskOverlapFraction=round(overlap/den,4),roofModelSelfScore=x['modelPredictedIoU'],classConflict=bool(overlap/den>=0.5)))
report=dict(stage='R2f CPU image-only structure/semantic diagnostics',not3DIdentityValidation=True,perMask=out,roofFencePairs=risks,overlapFlags=sum(x['classConflict'] for x in risks))
(R/'r2f-structure-semantic-qa.json').write_text(json.dumps(report,indent=2)+'\n')
print('nMasks',len(out),'roofFencePairs',len(risks),'conflicts',report['overlapFlags'])
print('largest same-class components',sorted(out,key=lambda x:x['componentsAtLeast100px'],reverse=True)[:8])
print('high roof fence overlap',sorted(risks,key=lambda x:x['smallerMaskOverlapFraction'],reverse=True)[:8])
