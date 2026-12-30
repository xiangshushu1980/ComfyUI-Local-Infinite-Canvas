#!/usr/bin/env python3
"""Recheck S15 real Qwen candidate scoring at ORIGINAL native pixels; no inference."""
import json,hashlib
from pathlib import Path
import numpy as np,cv2
from PIL import Image,ImageDraw
import fit_qwen_s15 as F
P=Path(__file__).resolve().parent
R=json.loads((P/'real_image_fit_result.json').read_text())
native_target=F.mask_orig&~F.table_orig
H,W=native_target.shape
assert (W,H)==(1024,576)
def native_mask(kind,params):
 uv=F.project(F.shapes[kind],params)
 a=np.zeros((H,W),np.uint8)
 if uv is not None:
  for pts in uv:
   cv2.fillConvexPoly(a,cv2.convexHull(np.rint(pts*F.f).astype(np.int32)),1)
 return a.astype(bool)&~F.table_orig
result={}
for key,data in R['fixed_camera_mesh_candidate_results'].items():
 pred=native_mask(key,data['params'])
 iou=float((pred&native_target).sum()/max(1,(pred|native_target).sum()))
 result[key]=dict(native_1024x576_iou=iou,optimization_256x144_iou=data['iou'],
  prediction_pixels=int(pred.sum()),target_pixels=int(native_target.sum()),
  predicted_source=key,gt_error_not_available=True,
  estimate_camera_source='DA3 self-camera not calibrated GT')
 ar=np.asarray(Image.open(F.SRC).convert('RGB')).copy()
 edge=cv2.Canny((native_target.astype('uint8')*255),75,180)>0
 ar[edge]=[244,203,29]
 ar[pred]=(ar[pred].astype(np.float32)*.40+np.array([31,184,230])*.60).astype('uint8')
 Image.fromarray(ar).save(P/f'native_source_overlay_{key}.png')
print('NATIVE_1024_GATE',json.dumps(result,indent=2,ensure_ascii=False))
out=dict(status='VALIDATED_AT_UNRESIZED_QWEN_SOURCE_MASK',image_size=[W,H],
  source_sha256=hashlib.sha256(F.SRC.read_bytes()).hexdigest(),candidates=result,
  warning='All native scores are same-image YOLO pseudo-label matches, not independent reference GT or metric 3D truth')
(P/'native_resolution_audit.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
