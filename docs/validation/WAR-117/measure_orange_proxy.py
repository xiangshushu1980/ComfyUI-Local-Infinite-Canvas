#!/usr/bin/env python3
"""WAR-117 B2: reproducible orange-color proxy (not semantic wall segmentation)."""
from pathlib import Path
from PIL import Image
import subprocess,io,json,hashlib
import numpy as np
D=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-117')
cases={'with_background':D/'B_picture_equipment/B_picture_equipment_H3.mp4','rmbg_neutral':D/'B_clean_object/B_clean_object_H3.mp4'}
TIMES=[0.2,1.4,2.6,3.8,5.4]
ROI={'x_min':620,'x_max':1000,'y_min':80,'y_max':290}
HSV={'H_min':4,'H_max':31,'S_min':42,'V_min':55}
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def frame(p,t):
 raw=subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-ss',str(t),'-i',str(p),'-frames:v','1','-f','image2pipe','-vcodec','png','-'],capture_output=True,check=True,timeout=35).stdout
 return Image.open(io.BytesIO(raw)).convert('HSV')
samples=[]
for t in TIMES:
 record={'timestampSeconds':t}
 for name,p in cases.items():
  a=np.asarray(frame(p,t))[ROI['y_min']:ROI['y_max'],ROI['x_min']:ROI['x_max'],:]
  sel=(a[:,:,0]>=HSV['H_min'])&(a[:,:,0]<=HSV['H_max'])&(a[:,:,1]>=HSV['S_min'])&(a[:,:,2]>=HSV['V_min'])
  record[name+'_warm_pixel_fraction']=round(float(sel.mean()),6)
 samples.append(record)
key=['with_background_warm_pixel_fraction','rmbg_neutral_warm_pixel_fraction']
m=[sum(x[k] for x in samples)/len(samples) for k in key]
result={'definition':'ROI orange / warm pixels. Visual proxy only; ROI includes shelves/furniture/objects and does not isolate wall or causality.','ROI':ROI,'PIL_HSV_range':HSV,'cases':{n:sha(p) for n,p in cases.items()},'samples':samples,'meanBackgroundFraction':round(m[0],6),'meanRmbgFraction':round(m[1],6),'relativeReduction':round(1-m[1]/m[0],6)}
p=D/'B_clean_object/orange_proxy_5times.json'
assert not p.exists()
p.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print('METRIC',str(p),'mean_before',m[0],'mean_after',m[1],'relativeReduction',result['relativeReduction'],'sha',sha(p))
