"""WAR-108 V4 A/B: sampled visual QC, ROI crops and synchronized triple video."""
from pathlib import Path
import json,hashlib,cv2,numpy as np,subprocess
BASE=Path(__file__).resolve().parent
source=Path(json.loads((BASE/'A_generic/execution_freeze.json').read_text())['sourceVideo'])
variants=[('A generic',BASE/'A_generic'),('B targeted',BASE/'B_explicit')]
def sha(p):
 h=hashlib.sha256()
 with Path(p).open('rb') as f:
  for b in iter(lambda:f.read(1048576),b''):h.update(b)
 return h.hexdigest()
assert sha(source)==json.loads((BASE/'A_generic/execution_freeze.json').read_text())['sourceSha256']
paths=[('GS original',source)]
for label,d in variants:
 o=json.loads((d/'outcome.json').read_text())
 assert o['status']=='SUCCESS_HISTORY'
 p=Path(o['video']);assert sha(p)==o['sha256']
 paths.append((label,p))
def sample(path,t):
 cap=cv2.VideoCapture(str(path))
 assert cap.isOpened()
 cap.set(cv2.CAP_PROP_POS_MSEC,t*1000)
 ok,f=cap.read()
 cap.release()
 if not ok:raise RuntimeError('Missing sample '+str(path)+' t='+str(t))
 return cv2.resize(f,(1024,576),interpolation=cv2.INTER_AREA)
def labeled(im,label,size=(480,270)):
 im=cv2.resize(im,size,interpolation=cv2.INTER_AREA)
 cv2.rectangle(im,(0,0),(im.shape[1],32),(10,10,10),-1)
 cv2.putText(im,label,(9,23),cv2.FONT_HERSHEY_SIMPLEX,.60,(235,235,235),2)
 return im
times=[0.2,1.1,2.1,3.1,4.1,5.4]
rows=[]
metrics=[]
for t in times:
 cells=[]
 entry={'sec':t}
 for label,p in paths:
  f=sample(p,t)
  cells.append(labeled(f,label+' '+str(t)+'s'))
  # Constrained left roof/lower edge crop, excludes top sky in most images
  roi=f[225:455,0:320]
  hsv=cv2.cvtColor(roi,cv2.COLOR_BGR2HSV)
  entry[label]={'meanValue':round(float(hsv[:,:,2].mean()),2),
    'brightLowSatFraction':round(float(((hsv[:,:,2]>215)&(hsv[:,:,1]<55)).mean()),4),
    'meanSaturation':round(float(hsv[:,:,1].mean()),2)}
 rows.append(np.hstack(cells));metrics.append(entry)
sheet=np.vstack(rows)
cv2.imwrite(str(BASE/'GS_A_B_six_times.jpg'),sheet,[cv2.IMWRITE_JPEG_QUALITY,88])
for t in (0.2,2.1,5.4):
 crops=[]
 for label,p in paths:
  f=sample(p,t)
  roi=f[180:510,0:370]
  crops.append(labeled(roi,label+' t='+str(t),size=(555,495)))
 cv2.imwrite(str(BASE/('ROI_left_roof_t'+str(t).replace('.','_')+'.jpg')),np.hstack(crops),[cv2.IMWRITE_JPEG_QUALITY,91])
(BASE/'qc_metrics.json').write_text(json.dumps({'sourceSha256':sha(source),'samples':metrics,
 'warning':'Color-based proxy only. Visual QC required for actual removal, roof geometry and temporal stability.'},indent=2)+'\n')
# Video: exactly aligned clock for source/A/B, scaled once to 512x288 each.
w='[0:v]scale=512:288,drawtext=text=GS_SOURCE:x=10:y=10:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.7[v0];'
w+='[1:v]scale=512:288,drawtext=text=A_GENERIC:x=10:y=10:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.7[v1];'
w+='[2:v]scale=512:288,drawtext=text=B_EXPLICIT:x=10:y=10:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.7[v2];'
w+='[v0][v1][v2]hstack=inputs=3[v]'
cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(paths[0][1]),'-i',str(paths[1][1]),'-i',str(paths[2][1]),
 '-filter_complex',w,'-map','[v]','-an','-t','5.875','-r','24','-c:v','libx264','-preset','veryfast','-crf','24',
 '-pix_fmt','yuv420p','-movflags','+faststart',str(BASE/'GS_A_B_synced.mp4')]
subprocess.run(cmd,check=True,timeout=180)
print('QC contact:',BASE/'GS_A_B_six_times.jpg')
print('QC aligned:',BASE/'GS_A_B_synced.mp4')
print('metrics:',json.dumps(metrics,ensure_ascii=False))
