#!/usr/bin/env python3
"""WAR-126 R2 · Old Courtyard existing S4 frames CPU-only YOLO11m-seg screen.
Outputs only in WAR-126 and /tmp. No model download, GPU use or new rendering.
COCO model does not provide fence/lantern semantic categories; preserve negatives.
"""
import os
os.environ["CUDA_VISIBLE_DEVICES"]=""
os.environ["ULTRALYTICS_SETTINGS_DIR"]="/home/sean/.cache/war126-r2-ultralytics"
os.environ["OMP_NUM_THREADS"]="4"
os.environ["OPENBLAS_NUM_THREADS"]="4"
import json, hashlib, time
from pathlib import Path
from PIL import Image
import numpy as np
from ultralytics import YOLO,__version__ as uv
ROOT=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-126")
BASE=Path("/mnt/i/BlenderAssets/Incoming/WAR105-s4-camera-basics-20261121")
MODEL=Path("/home/sean/projects/models/comfy/ultralytics/segm/yolo11m-seg.pt")
MASKS=ROOT/"r2-courtyard-yolo-masks"
MASKS.mkdir(exist_ok=True)
modelsha=hashlib.sha256(MODEL.read_bytes()).hexdigest()
assert modelsha=="cae284928de8047016bb8aa2b37197a1125e1a5eff05cc5b6af78f55e70aa179", "Existing YOLO weight changed"
net=YOLO(str(MODEL))
net.to("cpu")
frames=[("A_push",1),("A_push",48),("A_push",96),("A_push",144),("D_truck",1),("D_truck",48),("D_truck",96),("D_truck",144)]
out={"stage":"WAR-126 R2 independent Courtyard CPU YOLO multi-view sample",
 "input":"WAR-105 S4 previously rendered 960x540 PNG and camera JSON, read-only",
 "modelVersion":"YOLO11m-seg","ultralytics":uv,"modelSHA256":modelsha,"modelPath":str(MODEL),
 "device":"cpu","confThreshold":.12,"iouThreshold":.55,"imgsz":960,
 "images":[],"detections":[]}
start=time.perf_counter()
for shot,frame in frames:
 src=BASE/shot/"frames"/f"frame_{frame:04d}.png"
 assert src.is_file(),src
 srcsha=hashlib.sha256(src.read_bytes()).hexdigest()
 im=Image.open(src).convert("RGB"); assert im.size==(960,540)
 t=time.perf_counter()
 results=net.predict(im,device="cpu",imgsz=960,conf=.12,iou=.55,retina_masks=True,verbose=False)[0]
 per=[]
 for i,box in enumerate(results.boxes):
  lab=results.names[int(box.cls[0].item())]
  conf=float(box.conf[0])
  bbox=[round(float(v),2) for v in box.xyxy[0]]
  if results.masks is None:continue
  mask=np.array(results.masks.data[i].cpu().numpy(),dtype=np.uint8)
  assert mask.shape==(540,960),mask.shape
  pix=int(mask.sum())
  name=f"{shot}_f{frame:04d}_{lab.replace(' ','-')}_i{i:02d}.png"
  Image.fromarray(mask*255).save(MASKS/name)
  rec={"shot":shot,"frame":frame,"instance":i,"label":lab,"confidence":round(conf,5),
   "boxXYXY":bbox,"maskPixelCount":pix,
   "maskFile":str(MASKS/name),"sourcePng":str(src),
   "sourceImageSHA256":srcsha}
  out["detections"].append(rec)
  per.append({k:rec[k] for k in ("instance","label","confidence","maskPixelCount")})
 out["images"].append({"shot":shot,"frame":frame,"imagePath":str(src),
   "imageSHA256":srcsha,"allDetections":per,"elapsedSeconds":round(time.perf_counter()-t,3)})
 print("COURTYARD_CPU_YOLO",shot,frame,"detections",per,"elapsed_s",out["images"][-1]["elapsedSeconds"],flush=True)
out["totalSeconds"]=round(time.perf_counter()-start,3)
out["status"]="PROBED_COCO_CATEGORIES_NOT_COMPLETE_SEMANTIC_MAP"
out["caveats"]=[
 "COCO model excludes fence, lantern and many landscape/architectural items",
 "A_push and D_truck may see similar directions; distinct camera trajectories are not independent semantic instances",
 "No manual object truth or trustworthy mesh is available; any detections must be compared across frames before lift",
 "No GPU, rendering or download used"]
(ROOT/"r2-courtyard-yolo-cpu.json").write_text(json.dumps(out,indent=2)+"\n")
print("R2_YOLO_DONE",len(out["detections"]),out["totalSeconds"])
