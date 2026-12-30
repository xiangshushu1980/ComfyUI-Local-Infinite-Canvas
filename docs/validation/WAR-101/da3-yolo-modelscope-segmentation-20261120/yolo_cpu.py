"""WAR-101 CPU-only YOLO11 segmentation of frozen Qwen source, no DA3 inference."""
import os
os.environ["CUDA_VISIBLE_DEVICES"]="-1"
os.environ["YOLO_CONFIG_DIR"]="/tmp/war101-yolo-config"
import hashlib, json, time
from pathlib import Path
from ultralytics import YOLO
import numpy as np
from PIL import Image, ImageDraw

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[3]
SRC=ROOT/"docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png"
MODEL=Path(os.environ.get("WAR101_MODEL","/home/sean/projects/ComfyUI/models/ultralytics/segm/yolo11n-seg.pt"))
LABEL=MODEL.stem
OUT=HERE/LABEL
OUT.mkdir(exist_ok=True)
assert SRC.exists() and MODEL.is_file()
assert not (OUT/"result.json").exists(), "Do not overwrite frozen evidence"
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
t0=time.perf_counter()
yolo=YOLO(str(MODEL))
res=yolo.predict(source=str(SRC),device="cpu",imgsz=1024,conf=0.12,iou=0.5,
                 retina_masks=True,max_det=100,verbose=False)[0]
im=np.asarray(Image.open(SRC).convert("RGB"))
H,W=im.shape[:2]
overlay=Image.fromarray(im.copy()); layer=Image.new("RGBA",(W,H),(0,0,0,0))
out=[]
masks=res.masks.data.cpu().numpy() if res.masks is not None else []
boxes=res.boxes
names=res.names
for i,(cls,conf,box) in enumerate(zip(boxes.cls.tolist(),boxes.conf.tolist(),boxes.xyxy.tolist())):
    idx=int(cls)
    name=names[idx]
    r={"index":i,"classId":idx,"className":name,"confidence":round(float(conf),4),
       "bboxXYXY":[round(float(x),1) for x in box]}
    if i<len(masks):
        m=Image.fromarray((masks[i]>0.5).astype("uint8")*255)
        if m.size!=(W,H):m=m.resize((W,H),Image.Resampling.NEAREST)
        r["maskPixels"]=int(np.asarray(m).astype(bool).sum())
        if name in ("chair","dining table"):
            r["maskFile"]=f"{name.replace(' ','_')}_{i:02d}.png"
            m.save(OUT/r["maskFile"])
            c=(255,148,45,125) if name=="chair" else (32,200,220,125)
            layer.paste(c,(0,0,W,H),m)
    out.append(r)
overlay=Image.alpha_composite(overlay.convert("RGBA"),layer).convert("RGB")
draw=ImageDraw.Draw(overlay)
for r in out:
    if r["className"] not in ("chair","dining table"):continue
    x1,y1,x2,y2=r["bboxXYXY"]
    c=(255,127,40) if r["className"]=="chair" else (5,160,170)
    draw.rectangle((x1,y1,x2,y2),outline=c,width=3)
    draw.text((x1+2,max(0,y1-15)),f'{r["index"]}:{r["className"]} {r["confidence"]:.2f}',fill=c,stroke_width=2,stroke_fill="black")
overlay.save(OUT/"source-mask-overlay.png")
meta={"status":"YOLO11_CPU_TEST","model":str(MODEL),"modelSha256":sha(MODEL),"sourceSha256":sha(SRC),
      "size":[W,H],"inferenceSeconds":round(time.perf_counter()-t0,3),
      "allDetections":len(out),"chairs":sum(x["className"]=="chair" for x in out),
      "tables":sum(x["className"]=="dining table" for x in out),
      "detections":out,"modelFamily":"COCO pretrained instance segmentation, independent RGB masks only",
      "limitations":"Mask may merge occluded chairs; no reliable hidden geometry, metric scale, or ground-truth mask."}
(OUT/"result.json").write_text(json.dumps(meta,ensure_ascii=False,indent=2))
print(json.dumps({k:v for k,v in meta.items() if k!="detections"},ensure_ascii=False))
print("instances",[(x["className"],x["confidence"],x.get("maskPixels")) for x in out])
