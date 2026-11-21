#!/home/sean/projects/ComfyUI/venv/bin/python
from pathlib import Path
import json,cv2,numpy as np
BASE=Path(__file__).resolve().parent
ROOT=BASE.parent
G1=Path(json.loads((BASE/'execution_freeze.json').read_text())['sourceVideo'])
V2=Path(json.loads((ROOT/'run_V2_flowering_shrub_swap_20261122/outcome.json').read_text())['video'])
V3=Path(json.loads((BASE/'outcome.json').read_text())['video'])
paths=[('G1 SOURCE',G1),('V2 TEXT ONLY',V2),('V3 IMAGE GUIDED',V3)]
def extract(p,t):
 c=cv2.VideoCapture(str(p));c.set(cv2.CAP_PROP_POS_MSEC,t*1000);ok,f=c.read();c.release()
 if not ok:raise RuntimeError('bad frame '+str(p))
 return cv2.resize(f,(400,225),interpolation=cv2.INTER_AREA)
def label(f,lab,t):
 cv2.rectangle(f,(0,0),(400,32),(8,8,8),-1)
 cv2.putText(f,f'{lab} | t={t:.1f}s',(10,22),cv2.FONT_HERSHEY_SIMPLEX,.56,(245,245,245),2)
 return f
rows=[]
for t in (0.5,1.5,2.5,3.5,4.5,5.5):
 tiles=[label(extract(p,t),lab,t) for lab,p in paths]
 rows.append(np.hstack(tiles))
img=np.vstack(rows)
out=BASE/'G1_V2_V3_six_times.jpg'
cv2.imwrite(str(out),img,[cv2.IMWRITE_JPEG_QUALITY,87])
print('triptych',out,'size',img.shape)
