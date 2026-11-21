#!/home/sean/projects/ComfyUI/venv/bin/python
"""WAR-108 V1 static contact-sheet and motion review preparation."""
from pathlib import Path
import json, subprocess, hashlib, statistics
import cv2, numpy as np
BASE=Path(__file__).resolve().parent
FREEZE=json.loads((BASE/'execution_freeze.json').read_text())
G1=Path(FREEZE['sourceVideo'])
OUT=json.loads((BASE/'outcome.json').read_text())
G2=Path(OUT['video'])
def sha(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  for b in iter(lambda:f.read(1048576),b''): h.update(b)
 return h.hexdigest()
assert sha(G1)==FREEZE['sourceSha256'] and sha(G2)==OUT['sha256']
def run(args):
 subprocess.run(args,check=True,timeout=180)
for name,vid in [('source',G1),('V1_surface',G2)]:
 run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(vid),'-vf','fps=1,scale=480:-2,tile=3x2','-frames:v','1',str(BASE/(name+'_contact.jpg'))])
comparison=BASE/'G1_vs_V1.mp4'
run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(G1),'-i',str(G2),'-filter_complex',
  "[0:v]scale=640:360,drawtext=text='G1 DAYLIGHT SOURCE':x=12:y=12:fontsize=21:fontcolor=black:box=1:boxcolor=white@0.85[a];[1:v]scale=640:360,drawtext=text='V1 SURFACE EDIT':x=12:y=12:fontsize=21:fontcolor=black:box=1:boxcolor=white@0.85[b];[a][b]hstack=inputs=2[v]",
  '-map','[v]','-an','-r','24','-t','5.875','-c:v','libx264','-preset','veryfast','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart',str(comparison)])
def frames(path):
 cap=cv2.VideoCapture(str(path))
 assert cap.isOpened()
 samples=[]
 for sec in (0.5,1.5,2.5,3.5,4.5,5.5):
  cap.set(cv2.CAP_PROP_POS_MSEC,sec*1000)
  ok,f=cap.read()
  if not ok: continue
  hsv=cv2.cvtColor(f,cv2.COLOR_BGR2HSV)
  samples.append({'time':sec,'meanBGR':[round(float(v),2) for v in f.mean(axis=(0,1))],
     'meanValue':round(float(hsv[:,:,2].mean()),2),'medianValue':round(float(np.median(hsv[:,:,2])),2),
     'blueRedRatio':round(float((f[:,:,0].mean()+1)/(f[:,:,2].mean()+1)),3)})
 cap.release();return samples
data={'reference':{'path':str(G1),'sha256':sha(G1),'samples':frames(G1)},
      'edited':{'path':str(G2),'sha256':sha(G2),'samples':frames(G2)},
      'comparison':{'path':str(comparison),'sha256':sha(comparison)},
      'note':'Luminance/hue summaries are diagnostics only; human review required for spatial preservation and motion quality.'}
(BASE/'qc_metrics.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'V1':OUT,'luminance':{'source':[x['meanValue'] for x in data['reference']['samples']],'V1':[x['meanValue'] for x in data['edited']['samples']]},'blueRedRatio':{'source':[x['blueRedRatio'] for x in data['reference']['samples']],'V1':[x['blueRedRatio'] for x in data['edited']['samples']]},'comparison':str(comparison)},ensure_ascii=False))
