#!/home/sean/projects/ComfyUI/venv/bin/python
"""WAR-108 V3 flower-region color-change audit (indicative, not semantic segmentation)."""
from pathlib import Path
import cv2,json,numpy as np
BASE=Path(__file__).resolve().parent
src=Path(json.loads((BASE/'execution_freeze.json').read_text())['sourceVideo'])
dst=Path(json.loads((BASE/'outcome.json').read_text())['video'])
def sample(path,t):
 c=cv2.VideoCapture(str(path));c.set(cv2.CAP_PROP_POS_MSEC,t*1000);ok,frame=c.read();c.release()
 if not ok:raise RuntimeError('missing frame')
 return frame
def flower_features(frame):
 # Garden foreground/right bushes, deliberately approximate; not a true flower mask.
 h,w=frame.shape[:2]; roi=frame[int(.30*h):h,int(.42*w):int(.92*w)]
 hsv=cv2.cvtColor(roi,cv2.COLOR_BGR2HSV);hue,sat,val=cv2.split(hsv)
 magenta=((hue>=135)&(hue<=175)&(sat>95)&(val>65)).mean()
 white=((sat<55)&(val>145)).mean()
 return {'magentaFraction':round(float(magenta),4),'paleFraction':round(float(white),4)}
res=[]
for t in (0.5,1.5,2.5,3.5,4.5,5.5):
 res.append({'t':t,'source':flower_features(sample(src,t)),'V3':flower_features(sample(dst,t))})
(BASE/'flower_roi_stats.json').write_text(json.dumps({'samples':res,'note':'Color-region proxy only; do not infer replacement success without visual review.'},indent=2)+'\n')
print(json.dumps(res))
