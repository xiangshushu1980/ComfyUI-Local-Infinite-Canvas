#!/usr/bin/env python3
"""WAR121 P5 existing-view inventory: extract 75-degree Studio11 orbit video
frames and run same YOLO11m-seg CPU. No new GPU render.
"""
import os
os.environ['CUDA_VISIBLE_DEVICES']=''
os.environ['ULTRALYTICS_SETTINGS_DIR']='/home/sean/.cache/war121-p5-yolo'
import cv2,json,time,hashlib
from pathlib import Path
import numpy as np
from PIL import Image
from ultralytics import YOLO
O=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P5-20261123')
O.mkdir(parents=True,exist_ok=True)
VIDEO=Path('/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/render-orbit75-20261122/WAR116_Studio11_AutoCamOrbit75_141f_24fps.mp4')
MODEL=Path('/home/sean/projects/models/comfy/ultralytics/segm/yolo11m-seg.pt')
cam=Path('/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/studio11_orbit75_141f_camera.json')
a=cv2.VideoCapture(str(VIDEO))
assert a.isOpened()
frames=[1,13,25,37,49,61,73,85,97,109,121,133,141]
m=YOLO(str(MODEL));m.to('cpu')
out={'inputVideo':str(VIDEO),'sourceVideoSHA256':hashlib.sha256(VIDEO.read_bytes()).hexdigest(),
'camera':str(cam),'sourceModel':str(MODEL),'sourceModelSHA256':hashlib.sha256(MODEL.read_bytes()).hexdigest(),
'inputFrames':frames,'targetClasses':['chair','couch','dining table'],'res':[]}
start=time.perf_counter()
for f in frames:
 a.set(cv2.CAP_PROP_POS_FRAMES,f-1);ok,img=a.read();assert ok,f
 assert img.shape[:2]==(540,960),img.shape
 im=Image.fromarray(cv2.cvtColor(img,cv2.COLOR_BGR2RGB))
 im.save(O/f'p5_orbit75_frame_{f:04d}.jpg',quality=93)
 r=m.predict(im,imgsz=960,device='cpu',conf=.12,iou=.55,retina_masks=True,verbose=False)[0]
 items=[]
 for i,bb in enumerate(r.boxes):
  cl=r.names[int(bb.cls[0])];conf=float(bb.conf[0])
  if cl not in ('chair','couch','dining table'):continue
  mask=r.masks.data[i].cpu().numpy().astype('uint8')
  assert mask.shape==(540,960)
  maskfile=f'p5_mask_{cl.replace(" ","_")}_f{f:04d}_i{i:02d}.png'
  Image.fromarray(mask*255).save(O/maskfile)
  box=bb.xyxy[0].tolist()
  items.append({'class':cl,'conf':round(conf,5),'box':[round(float(v),1) for v in box],
    'maskFile':maskfile,'maskPixels':int(mask.sum()),'instance':i,
    'croppedLeft':box[0]<3,'croppedRight':box[2]>957,'croppedBottom':box[3]>537})
 out['res'].append({'frame':f,'items':items})
 print('F',f,[(q['class'],round(q['conf'],2),q['croppedLeft'],q['croppedRight'],q['croppedBottom']) for q in items],flush=True)
out['totalSec']=round(time.perf_counter()-start,3)
(O/'p5_orbit75_yolo_instances.json').write_text(json.dumps(out,indent=2))
print('P5_DONE',out['totalSec'],flush=True)
