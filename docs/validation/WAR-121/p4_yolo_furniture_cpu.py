#!/usr/bin/env python3
"""WAR-121 P4: save reproducible CPU-only YOLO11m-seg chair/couch masks for 7 existing Studio11 views.
No GPU / models downloaded. Inputs and matching metadata frozen against R2. 
"""
import os
os.environ["CUDA_VISIBLE_DEVICES"]=""
os.environ["ULTRALYTICS_SETTINGS_DIR"]="/home/sean/.cache/war121-p4-ultralytics"
import json,hashlib,time
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
from ultralytics import YOLO,__version__ as ultraver
BASE=Path("/mnt/i/BlenderAssets/Incoming/WAR121-first-round-20261123")
R2=Path("/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123")
P4=Path("/mnt/i/BlenderAssets/Incoming/WAR121-P4-20261123")
P4.mkdir(parents=True,exist_ok=True)
D=json.loads((R2/"yolo_cpu_detection.json").read_text())
model=Path(D["model"])
assert model.is_file()
h=hashlib.sha256(model.read_bytes()).hexdigest()
assert h==D["model_sha256"],"Existing model changed; cannot compare"
net=YOLO(str(model));net.to("cpu")
report={"source":"frozen YOLO11m-seg R2 RGB views 960x540","modelSHA256":h,"modelPath":str(model),
"modelPackage":ultraver,"device":"cpu","frames":[],"results":[]}
total=time.perf_counter()
for old in D["results"]:
 frame=old["frame"];src=BASE/f"view_{frame:04d}.jpg"
 img=Image.open(src).convert("RGB")
 t=time.perf_counter()
 r=net.predict(img,device="cpu",imgsz=960,conf=.10,iou=.55,retina_masks=True,verbose=False)[0]
 boxes=[]
 for i,b in enumerate(r.boxes):
  label=r.names[int(b.cls[0].item())]
  if label not in ("chair","couch"):continue
  score=float(b.conf[0])
  if score<.12:continue
  a=np.array(r.masks.data[i].cpu().numpy(),dtype=np.uint8)
  assert a.shape==(540,960),a.shape
  maskname=f"p4_{label}_f{frame:04d}_i{i:02d}.png"
  Image.fromarray(a*255).save(P4/maskname)
  box=[round(float(v),1) for v in b.xyxy[0]]
  candidates=[q for q in old['detections'] if q['instance']==i]
  matched=bool(candidates and candidates[0]['label']==label and abs(score-candidates[0]['confidence'])<.012)
  if not matched:raise RuntimeError(f"R2 detection order differs {frame=} {i=} {label=}")
  rec={"frame":frame,"label":label,"instance":i,"confidence":round(score,5),"box":box,
  "maskPixels":int(a.sum()),"maskFile":maskname}
  boxes.append(rec)
  report["results"].append(rec)
 report["frames"].append({"frame":frame,"seconds":round(time.perf_counter()-t,4),"instances":len(boxes)})
 print("P4_CLASS_MASKS",frame,[(z["label"],z["instance"],z["confidence"],z["maskPixels"]) for z in boxes],flush=True)
report["totalSeconds"]=round(time.perf_counter()-total,3)
(P4/"p4_yolo_furniture_masks.json").write_text(json.dumps(report,indent=2))
print("P4_MASKS_COMPLETE",len(report["results"]),report["totalSeconds"],flush=True)
