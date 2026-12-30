#!/usr/bin/env python3
"""WAR126 R2e: SAM2 mask manifest for genuine segment-3gs lift, plus visual A/B.
NOTE Sam2's predicted IoU is model-estimated, not human GT accuracy.
No manual landmark/anatomical seed/3D oracle used for masks or identity.
"""
import json,hashlib,statistics,collections
from pathlib import Path
from PIL import Image,ImageDraw
import cv2,numpy as np
R=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-126')
s=json.loads((R/'r2e-sam2-masks.json').read_text())
old=json.loads((R/'r2d-anchorless-2d-mask-qa.json').read_text())
r2d={x['observationId']:x for x in old['candidates']}
assert len(s['results'])==44 and len(r2d)==44
assert all(not x['humanAnchorUsed'] for x in s['results'])
assert all(x['eligibleForExploratoryLift'] for x in s['results'])
records=[]
comparison=[]
groupby=collections.defaultdict(list)
for rec in s['results']:
 oid=rec['observationId'];o=r2d[oid]
 originalBB=np.asarray(o['bbox'],dtype=float).copy()
 originalBB[0::2]=np.clip(originalBB[0::2],0,959)
 originalBB[1::2]=np.clip(originalBB[1::2],0,539)
 assert np.allclose(originalBB,rec['inputBBox'],atol=.01),oid
 assert o['sourceImageSha256']==rec['sourceImageSHA256']
 new=np.asarray(Image.open(rec['maskPng']).convert('L'))>127
 prior=np.asarray(Image.open(o['maskPng']).convert('L'))>127
 inter=int(np.logical_and(new,prior).sum());union=int(np.logical_or(new,prior).sum())
 iou=inter/union if union else 0.
 row={
  'observationId':oid,'shot':rec['shot'],'frame':rec['frame'],
  'label':rec['label'],'instance':int(oid.rsplit('_b',1)[-1]),
  'confidence':rec['modelPredictedIoU'],'modelScoreSource':'SAM2 predicted IoU, not pixel GT',
  'maskBinary':rec['maskBinary'],'maskFile':rec['maskPng'],
  'sourceMaskSHA256':rec['maskSHA256'],
  'maskPixelCount':rec['pixelCount'],'boxXYXY':rec['inputBBox'],
  'sourcePng':rec['sourcePng'],'sourceImageSHA256':rec['sourceImageSHA256']
 }
 records.append(row)
 metrics={
  'observationId':oid,'label':rec['label'],'shot':rec['shot'],'frame':rec['frame'],
  'sam2PredIoUNotGT':rec['modelPredictedIoU'],
  'sam2MaskPixels':rec['pixelCount'],'r2dGrabCutPixels':o['maskPixels'],
  'sam2VsGrabcutIoU':round(iou,5),'oldGrabcutStatus':o['status'],
  'sam2OutsideBBoxPixels':rec['outsideOriginalBBoxPixels']
 }
 comparison.append(metrics)
 groupby[rec['label']].append(metrics)
manifest={
 'stage':'WAR126 R2e source masks for original segment-3gs',
 'resolution':[960,540],'maskEncoding':'uint8 255 foreground','instances':records,
 'model':'SAM2.1 Tiny prompted by Florence-2 BBox; no manual S3 anchor or point seed',
 'scoreSemantics':'model-estimated predicted mask IoU, not independent ground truth',
 'maskCalibrationVerified':False,'humanAnchorUsed':False,
 'sourceModelChecksum':s['checkpointSHA256']}
(R/'r2e-sam2-lift-input.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
stats={k:{
 'sampleN':len(rows),
 'medianSam2GrabcutIoU':round(statistics.median(x['sam2VsGrabcutIoU'] for x in rows),4),
 'medianSam2PredIOU':round(statistics.median(x['sam2PredIoUNotGT'] for x in rows),4),
 'nSam2FewerPixels':sum(x['sam2MaskPixels']<x['r2dGrabCutPixels'] for x in rows),
 'nSam2MorePixels':sum(x['sam2MaskPixels']>x['r2dGrabCutPixels'] for x in rows),
 'medianMaskPixels':int(statistics.median(x['sam2MaskPixels'] for x in rows)),
 'medianPriorMaskPixels':int(statistics.median(x['r2dGrabCutPixels'] for x in rows)),
} for k,rows in groupby.items()}
report={
 'stage':'R2e SAM2 vs R2d GrabCut diagnostic (not true pixel accuracy)',
 'nSam2Masks':len(records),'nOldGrabcut':len(old['candidates']),
 'nOldFailedBasicAreaHeuristic':sum(x['status']!='HEURISTIC_MASK_UNVERIFIED' for x in old['candidates']),
 'nSam2FailedBasicAreaHeuristic':sum(not x['eligibleForExploratoryLift'] for x in s['results']),
 'perCategory':stats,'perMask':comparison,
 'pixelGTExists':False,
 'warning':'SAM2-vs-GrabCut IoU measures two automated methods disagreement, not which is right.'
}
(R/'r2e-sam2-vs-grabcut-2d-qa.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
# Per frame 4-class overlay; 8 views with labels. Two visual QA contact sheets.
color={
 'small stone bridge':(20,220,40),
 'stone lantern':(255,120,30),
 'bamboo fence':(70,200,255),
 'traditional tiled roof':(175,75,225)}
for names,tag in [(['small stone bridge','stone lantern'],'bridge-lantern'),(['bamboo fence','traditional tiled roof'],'fence-roof')]:
 sheet=Image.new('RGB',(1920,2240),'white')
 for k,(shot,frame) in enumerate(sorted({(x['shot'],x['frame']) for x in s['results']})):
  same=[x for x in s['results'] if (x['shot'],x['frame'])==(shot,frame) and x['label'] in names]
  p=Path(same[0]['sourcePng']);img=np.asarray(Image.open(p).convert('RGB')).copy()
  for maskentry in same:
   m=np.asarray(Image.open(maskentry['maskPng']).convert('L'))>127
   col=np.array(color[maskentry['label']])
   img[m]=(img[m].astype(float)*.50+col*.50).astype('uint8')
  out=Image.fromarray(img)
  d=ImageDraw.Draw(out)
  for item in same:
   d.rectangle(item['inputBBox'],outline=color[item['label']],width=2)
   d.text((max(0,int(item['inputBBox'][0])),max(0,int(item['inputBBox'][1])-17)),
    item['label']+f" ({item['modelPredictedIoU']:.2f})",fill='white',stroke_fill='black',stroke_width=2)
  xx=(k%2)*960;yy=(k//2)*560
  sheet.paste(out,(xx,yy+20))
  ImageDraw.Draw(sheet).text((xx+6,yy+2),f'{shot} frame{frame} SAM2.1 (unverified)',fill='black')
 dest=R/f'r2e-sam2-{tag}-overlay-8views.jpg'
 sheet.save(dest,quality=90)
 print('CONTACT_SHEET',dest,flush=True)
print(json.dumps({'total':len(records),'categoryStats':stats},indent=2,ensure_ascii=False))
