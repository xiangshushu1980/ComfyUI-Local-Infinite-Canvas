"""Unoptimized pixel IoU from Blender 3D primitive projection vs S10 approximate 2D annotations.
Comparisons use exactly identical object image mask, dimensions, table plane and projection.
Only per-object height changes between A and B.
"""
import json,hashlib
from pathlib import Path
import numpy as np,cv2
from PIL import Image,ImageDraw
H=Path(__file__).resolve().parent
J=json.loads((H/"projected_shapes.json").read_text())
C=json.loads((H/"compare-result.json").read_text())
I=json.loads((H/"inspect-result.json").read_text())
src=np.asarray(Image.open(H.parents[2]/"WAR-96/experiment-012-dining-props/qwen_source.png").convert("RGB"))
# H is verified_masks_v2, H.parents[4] is root canvas-lab; path above H.parent.parent.parent.parent = WAR-96? inspect via full path instead if needed
W,HH=1024,576
colors={"napkin":(249,44,199),"plate":(247,171,52),"fork":(62,255,145),"cup":(40,189,255)}
res={}
layer={}
for mode in ("A_2D_on_table","B_plus_DA3"):
 stats={}
 paint=src.copy()
 canvas=np.zeros((HH,W,3),np.uint8)
 for name,poly in J["objects"][mode].items():
    roi=(np.asarray(Image.open(H/(name+"_candidate_mask.png")).convert("L"))>127)
    proxy=np.zeros((HH,W),np.uint8)
    for face in poly:
       p=np.rint(np.asarray(face)).astype(np.int32)
       if np.max(np.abs(p))>20000:continue
       cv2.fillPoly(proxy,[p],1)
    intersection=int(np.count_nonzero(roi & (proxy>0)))
    union=int(np.count_nonzero(roi | (proxy>0)))
    iou=intersection/max(union,1)
    stats[name]={"candidateMaskPixels":int(roi.sum()),"proxyProjectedPixels":int(proxy.sum()),
       "intersectionPixels":intersection,"unionPixels":union,"pseudoIoUAgainstManualMask":iou,
       "AorBHeight":C["objects"][name]["poses"][mode]["heightDA3Relative"]}
    # overlay: annotation boundary yellow; colored proxy coverage
    col=colors[name]
    paint[proxy>0]=(paint[proxy>0].astype(float)*.55+np.array(col)*.45).astype(np.uint8)
    contours,_=cv2.findContours(roi.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(paint,contours,-1,(255,245,10),2)
 layer[mode]=Image.fromarray(paint)
 layer[mode].save(H/(mode+"_source_overlay.png"))
 res[mode]=stats
out={"status":"S10_VISUAL_DIAGNOSTIC_COMPLETE",
 "method":"project independent saved Blender objects into same source camera; compare to manually sketched mask",
 "warnings":["Pseudo IoU uses approximate human polygons, not independent GT or automatic instance segmentation",
             "2D mask and A share inputs, so cannot infer real 3D accuracy or DA3 model quality from pseudo IoU",
             "both A and B use DA3 common self camera/table plane; only B adds per-object DA3 surface height p90"],
 "objects":res,
 "tablePlaneInlierRatio":float(I["tablePlane"]["inliers"]/I["tablePlane"]["samples"]),
 "tablePlaneNormalAlignment":I["tablePlane"]["dotFloorNormal"],
 "cupTopPixelResidualA":C["objects"]["cup"]["A_imageCupTopResidualPixels"],
 "cupTopPixelResidualB":C["objects"]["cup"]["B_imageCupTopResidualPixels"]}
f=H/"evaluation.json";assert not f.exists();f.write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
sheet=Image.new("RGB",(2048,640),(15,15,15))
sheet.paste(layer["A_2D_on_table"],(0,48));sheet.paste(layer["B_plus_DA3"],(1024,48))
draw=ImageDraw.Draw(sheet)
draw.text((15,12),"A / Image outline + shared DA3 table plane (no object depth)",fill=(245,245,245))
draw.text((1039,12),"B / Same position & shape + DA3 object surface height",fill=(245,245,245))
sheet.save(H/"four_props_AB_source_contact_sheet.png")
print("S10_EVAL",json.dumps({m:{n:round(p["pseudoIoUAgainstManualMask"],4) for n,p in stats.items()} for m,stats in res.items()}))
