#!/usr/bin/env python3
"""WAR-121 R2: frozen YOLO11m-seg COCO CPU-only auto-mask benchmark. No GPU and no human image prompt."""
import os
os.environ["CUDA_VISIBLE_DEVICES"]=""
os.environ["ULTRALYTICS_SETTINGS_DIR"]="/home/sean/.cache/war121-r2-ultralytics"
from pathlib import Path
from datetime import datetime, timezone
import time, json, hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from ultralytics import YOLO, __version__ as ultra_version
import torch
ROOT=Path("/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123")
SRC=Path("/mnt/i/BlenderAssets/Incoming/WAR121-first-round-20261123")
MODEL=Path("/home/sean/projects/models/comfy/ultralytics/segm/yolo11m-seg.pt")
ROOT.mkdir(parents=True,exist_ok=True)
frames=(1,24,48,71,94,118,141)
start=time.perf_counter()
def sha(p):
 h=hashlib.sha256()
 with open(p,"rb") as f:
  for b in iter(lambda:f.read(1048576),b""):h.update(b)
 return h.hexdigest()
metadata={"date":datetime.now(timezone.utc).isoformat(),"model":str(MODEL),"model_sha256":sha(MODEL),"ultralytics":ultra_version,"torch":torch.__version__,"cuda_visible":os.getenv("CUDA_VISIBLE_DEVICES"),"inference_device":"cpu","imgsz":960,"conf":0.10,"iou":0.55,"frames":frames,"images_sha256":{},"results":[]}
m=YOLO(str(MODEL))
m.to("cpu")
print("MODEL_LOADED",MODEL,flush=True)
for fr in frames:
 img=SRC/f"view_{fr:04d}.jpg"; metadata["images_sha256"][str(fr)]=sha(img)
 im=Image.open(img).convert("RGB"); t=time.perf_counter()
 r=m.predict(im,device="cpu",imgsz=960,conf=.10,iou=.55,retina_masks=True,verbose=False)[0]
 frame={"frame":fr,"elapsed_sec":round(time.perf_counter()-t,3),"size":im.size,"detections":[]}
 draw=ImageDraw.Draw(im,"RGBA")
 classes=r.names
 table_count=0
 if r.boxes is not None:
  for idx,bb in enumerate(r.boxes):
   typ=classes[int(bb.cls[0].item())];co=float(bb.conf[0].item())
   box=[round(float(x),1) for x in bb.xyxy[0].tolist()]
   a={"label":typ,"confidence":round(co,5),"box":box,"maskPresent":False,"instance":idx}
   if r.masks is not None and idx<len(r.masks.data):
    mask=r.masks.data[idx].cpu().numpy().astype(bool)
    if mask.shape!=(im.height,im.width):
     # Retina masks expected full-resolution; no interpolation accepted in evaluation
     a["maskShapeMismatch"]=list(mask.shape)
    else:
     a["maskPresent"]=True; a["maskPixels"]=int(mask.sum())
     if typ=="dining table":
      table_count+=1
      Image.fromarray(mask.astype("uint8")*255).save(ROOT/f"yolo_table_{fr:04d}_inst{idx:02d}.png")
      layer=Image.new("RGBA", im.size,(0,0,0,0));layer.putalpha(Image.fromarray(mask.astype("uint8")*100));im=Image.alpha_composite(im.convert("RGBA"),layer).convert("RGB");draw=ImageDraw.Draw(im,"RGBA")
   draw.rectangle(box,outline=(0,220,255,255),width=3)
   draw.text((max(0,box[0]),max(0,box[1]-18)),f"{typ} {co:.2f}",fill=(0,25,0,255))
   frame["detections"].append(a)
 im.save(ROOT/f"yolo_detections_{fr:04d}.jpg",quality=90)
 metadata["results"].append(frame)
 (ROOT/"yolo_cpu_detection.json").write_text(json.dumps(metadata,indent=2))
 print("FRAME_DONE",fr,"sec",frame["elapsed_sec"],"labels",[(x["label"],x["confidence"],x["maskPixels"] if x["maskPresent"] else 0) for x in frame["detections"]],"table_count",table_count,flush=True)
metadata["total_sec"]=round(time.perf_counter()-start,3)
metadata["status"]="COMPLETE"
(ROOT/"yolo_cpu_detection.json").write_text(json.dumps(metadata,indent=2))
print("COMPLETE",metadata["total_sec"],flush=True)
