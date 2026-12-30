"""CPU YOLO segmentation from existing WAR105 strong dolly stills; no new renderer."""
import os
os.environ['CUDA_VISIBLE_DEVICES']=''
os.environ['ULTRALYTICS_SETTINGS_DIR']='/home/sean/.cache/war121-p5-yolo'
import json,time,hashlib
from pathlib import Path
from PIL import Image
import numpy as np
from ultralytics import YOLO
root=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P5-20261123')
source=Path('/mnt/i/BlenderAssets/Incoming/WAR105-studio11-strong-edit-20261122/frames')
model=Path('/home/sean/projects/models/comfy/ultralytics/segm/yolo11m-seg.pt')
fnums=[1,13,25,37,49,61,73,85,97,109,121,133,141]
net=YOLO(str(model));net.to('cpu')
data={'sourceFrames':str(source),'sourceCamera':str(root/'p5_strong_truckdolly_141_camera.json'),
 'sourceModel':str(model),'sourceModelSHA256':hashlib.sha256(model.read_bytes()).hexdigest(),'res':[]}
t=time.perf_counter()
for f in fnums:
 img=Image.open(source/f'frame_{f:04d}.png').convert('RGB')
 assert img.size==(960,540)
 img.save(root/f'p5_strong105_frame_{f:04d}.jpg',quality=94)
 res=net.predict(img,device='cpu',imgsz=960,conf=.12,iou=.55,retina_masks=True,verbose=False)[0]
 det=[]
 for i,bb in enumerate(res.boxes):
  cl=res.names[int(bb.cls[0].item())]
  if cl not in ('chair','couch'):continue
  box=bb.xyxy[0].tolist()
  mask=res.masks.data[i].cpu().numpy().astype('uint8')
  assert mask.shape==(540,960)
  name=f'p5_strong105_mask_{cl}_f{f:04d}_i{i:02d}.png'
  Image.fromarray(mask*255).save(root/name)
  det.append({'class':cl,'conf':float(bb.conf[0]),'box':[float(v) for v in box],
   'maskFile':name,'maskPixels':int(mask.sum()),'instance':i,'croppedLeft':box[0]<3,
   'croppedRight':box[2]>957,'croppedBottom':box[3]>535})
 data['res'].append({'frame':f,'items':det})
 print('STRONG_F',f,[(p['class'],round(p['conf'],2),p['croppedLeft'],p['croppedBottom']) for p in det],flush=True)
data['totalSec']=round(time.perf_counter()-t,3)
(root/'p5_strong105_yolo_instances.json').write_text(json.dumps(data,indent=2))
print('P5_STRONG_COMPLETE',data['totalSec'],flush=True)
