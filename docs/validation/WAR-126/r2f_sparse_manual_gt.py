#!/usr/bin/env python3
"""Independent human-chosen high-confidence visible polygons; ignored pixels remain unknown.
Polygons manually identified from source RGB frames, not from SAM masks; sampled-region IoU only.
"""
import json,hashlib
from collections import defaultdict
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
R=Path(__file__).parent
SRC=R/"r2f-bc-sam2-masks.json"
P=R/"r2f-sparse-manual-pixel-gt.json"
# 960x540 original image coordinates. Human inspection of unmasked RGB at B_pull:1 and C_pan:144.
# Explicit pos/neg valid regions, all other pixels ignored. Small interiors, not complete contours.
annotations=[
 ("B_pull",1,"bamboo fence",
  [[[174,281],[247,280],[245,322],[177,323]],[[498,272],[558,275],[552,314],[500,313]]],
  [[[510,420],[551,422],[551,453],[510,449]],[[176,50],[249,50],[249,91],[176,91]]]),
 ("B_pull",1,"traditional tiled roof",
  [[[1,178],[24,186],[34,209],[1,225]]],
  [[[490,284],[560,285],[558,326],[490,328]],[[720,58],[760,58],[760,97],[720,97]]]),
 ("B_pull",1,"stone lantern",
  [[[447,344],[456,344],[461,354],[456,361],[459,372],[443,372],[446,360],[441,355]]],
  [[[501,342],[519,342],[519,373],[501,373]],[[350,60],[365,60],[365,75],[350,75]]]),
 ("B_pull",1,"small stone bridge",
  [[[268,452],[310,444],[332,451],[332,462],[306,460],[268,465]]],
  [[[262,514],[310,514],[310,533],[262,533]],[[530,305],[570,305],[570,335],[530,335]]]),
 ("C_pan",144,"bamboo fence",
  [[[175,279],[248,281],[246,326],[175,329]],[[504,283],[562,285],[560,315],[503,317]]],
  [[[514,430],[545,430],[545,460],[514,460]],[[180,52],[220,52],[220,92],[180,92]]]),
 ("C_pan",144,"traditional tiled roof",
  [[[1,163],[20,175],[36,199],[1,226]]],
  [[[490,275],[561,275],[559,327],[491,327]],[[720,63],[760,63],[760,100],[720,100]]]),
 ("C_pan",144,"stone lantern",
  [[[422,334],[432,335],[436,350],[432,360],[438,367],[417,367],[420,359],[416,350]]],
  [[[470,334],[490,334],[490,363],[470,363]],[[300,60],[320,60],[320,80],[300,80]]]),
 ("C_pan",144,"small stone bridge",
  [[[260,453],[294,448],[316,453],[317,463],[289,461],[260,467]]],
  [[[255,518],[311,518],[311,533],[255,533]],[[512,307],[540,307],[540,335],[512,335]]])
]
def raster(polys):
 im=Image.new('1',(960,540),0);d=ImageDraw.Draw(im)
 for polygon in polys:d.polygon([tuple(pt) for pt in polygon],fill=1)
 return np.asarray(im).astype(bool)
records=[]
for shot,frame,label,pos,neg in annotations:
 source=R.parent/"WAR-105"/"s4-camera-basics-20261121"/f"{shot}_preflight_{frame:04d}.png"
 sha=hashlib.sha256(source.read_bytes()).hexdigest()
 a,b=raster(pos),raster(neg)
 assert (a&b).sum()==0
 records.append(dict(shot=shot,frame=frame,label=label,positivePolygons=pos,negativePolygons=neg,positivePixelCount=int(a.sum()),negativePixelCount=int(b.sum()),sourceImageSha256=sha))
P.write_text(json.dumps(dict(annotationType="human-chosen sparse high-confidence pixel regions (NOT full segmentation contours)",source="RGB image alone viewed before mask scoring",annotator="ChatGPT visual manual polygons",unknownPixelsIgnored=True,records=records),ensure_ascii=False,indent=2)+"\n")
allrows=json.loads(SRC.read_text())["results"]
results=[]
for rec in records:
 candidates=[r for r in allrows if (r["shot"],r["frame"],r["label"])==(rec["shot"],rec["frame"],rec["label"])]
 pos=raster(rec["positivePolygons"]);neg=raster(rec["negativePolygons"])
 for row in candidates:
  mask=np.asarray(Image.open(row["maskPng"]).convert('L'))>127
  tp=int((mask&pos).sum());fn=int((~mask&pos).sum());fp=int((mask&neg).sum());tn=int((~mask&neg).sum())
  precision=tp/(tp+fp) if tp+fp else None
  recall=tp/(tp+fn) if tp+fn else None
  iou=tp/(tp+fn+fp) if tp+fn+fp else None
  results.append(dict(observationId=row["observationId"],tp=tp,fn=fn,fp=fp,tn=tn,precision=precision,recall=recall,sampledRegionIoU=iou,modelPredictedIoU=row["modelPredictedIoU"]))
out=dict(stage="R2f sparse human RGB pixel-region validation",labelingScope="8 category/frame samples from 2 frames; multiple candidates scored without winner selection",metricNotFullMaskIoU=True,unlabeledPixelsIgnored=True,results=results)
(R/"r2f-sparse-pixel-region-qa.json").write_text(json.dumps(out,indent=2)+"\n")
for row in results:print(row["observationId"],"sampleIoU",round(row["sampledRegionIoU"],3),"recall",round(row["recall"],3),"falsePositivePixels",row["fp"])
