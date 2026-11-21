#!/home/sean/projects/ComfyUI/venv/bin/python
"""WAR-108 local garden ROI side-by-side inspection at sampled times."""
from pathlib import Path
import cv2, json, numpy as np
BASE=Path(__file__).resolve().parent
orig=Path(json.loads((BASE/'execution_freeze.json').read_text())['sourceVideo'])
edited=Path(json.loads((BASE/'outcome.json').read_text())['video'])
rois={
  'Bridge / rocks':(0,175,395,575),
  'Stone path / flowers':(370,140,850,575),
  'Bamboo / right background':(680,0,1024,340),
  'Pine / fence':(0,0,455,300),
}
def read(path,t):
 cap=cv2.VideoCapture(str(path));cap.set(cv2.CAP_PROP_POS_MSEC,t*1000);ok,f=cap.read();cap.release()
 if not ok:raise RuntimeError(f'no frame {path} {t}')
 return f
def tile(im,label):
 im=cv2.resize(im,(420,245),interpolation=cv2.INTER_AREA)
 cv2.rectangle(im,(0,0),(420,30),(15,15,15),-1)
 cv2.putText(im,label,(10,21),cv2.FONT_HERSHEY_SIMPLEX,.6,(235,235,235),2)
 return im
for t in (1.5,4.5):
 a=read(orig,t);b=read(edited,t);rows=[]
 for name,(x1,y1,x2,y2) in rois.items():
  rows.append(np.hstack([tile(a[y1:y2,x1:x2].copy(),'G1 - '+name),tile(b[y1:y2,x1:x2].copy(),'EDIT - '+name)]))
 out=np.vstack(rows)
 p=BASE/('ROIs_t'+str(t).replace('.','_')+'.jpg')
 cv2.imwrite(str(p),out,[cv2.IMWRITE_JPEG_QUALITY,90])
 print(p)
