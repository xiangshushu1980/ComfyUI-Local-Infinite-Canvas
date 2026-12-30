#!/usr/bin/env python3
"""WAR-121 P4 R0: derive rough floor contact hypotheses from existing R2 YOLO chair/couch
bbox bottom rays, before rerunning segmentation. No trained depth inference.
Only candidates with geometric support will be accepted.
"""
from pathlib import Path
import json,numpy as np,math
A=Path("/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123")
P=Path("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p2-orbit45-20261122/studio11_orbit45_141f_camera.json")
C={f['frame']:f for f in json.loads(P.read_text())['frames']}
detections=json.loads((A/"yolo_cpu_detection.json").read_text())
def rot(q):
 w,x,y,z=q
 return np.array([[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
 [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
 [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]])
def world_floor(f,x,y,z=.015):
 cam=C[f];o=np.array(cam['loc']);R=rot(cam['quat'])
 fx=480/math.tan(cam['fov_x_rad']/2)
 ray=R @ np.array([(x-480)/fx,-(y-270)/fx,-1.])
 if ray[2]>=-.0001:return None
 t=(z-o[2])/ray[2]
 if t<=0:return None
 p=o+ray*t
 return [round(float(p[0]),3),round(float(p[1]),3),round(float(t),3)]
out=[]
for fr in detections['results']:
 f=fr['frame']
 for d in fr['detections']:
  if d['label'] not in ('chair','couch') or d['confidence']<.30:continue
  b=d['box'];cx=(b[0]+b[2])/2
  foot=world_floor(f,cx,min(539,b[3]))
  item={'frame':f,'instance':d['instance'],'label':d['label'],'score':d['confidence'],'box':b,'clippedBottom':b[3]>=537,'clippedLeft':b[0]<4,'floorHypothesisXYDist':foot}
  out.append(item)
  print(f,item['label'],round(item['score'],2),item['instance'],'floor',foot, 'bottomCROP',item['clippedBottom'],'leftCROP',item['clippedLeft'],flush=True)
(A/"p4_floor_hypotheses.json").write_text(json.dumps(out,indent=2))
