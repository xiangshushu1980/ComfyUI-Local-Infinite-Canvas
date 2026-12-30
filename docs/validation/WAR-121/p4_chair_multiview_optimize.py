#!/usr/bin/env python3
"""P4: conservative chair multi-view 3D box fit. Optimize on frames 1/24/48/71
and hold out frame 94/118/141; no manually labeled chair dimensions or location."""
import json,math
import numpy as np
from pathlib import Path
from scipy.optimize import differential_evolution, minimize
from PIL import Image,ImageDraw
P4=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P4-20261123')
R1=Path('/mnt/i/BlenderAssets/Incoming/WAR121-first-round-20261123')
C={d['frame']:d for d in json.load(open('/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p2-orbit45-20261122/studio11_orbit45_141f_camera.json'))['frames']}
cand=next(x for x in json.load(open(P4/'p4_multiview_furniture_candidates.json'))['candidates'] if x['highConfidenceGeometrySeed'])
observations={r['frame']:r for r in cand['perView']}
def rot(q):
 w,x,y,z=q
 return np.array([[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
 [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
 [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]])
def project(f,world):
 cam=C[f];RR=rot(cam['quat']);q=(world-np.array(cam['loc']))@RR
 dp=-q[:,2];fx=480/math.tan(cam['fov_x_rad']/2)
 return np.column_stack((480+fx*q[:,0]/dp,270-fx*q[:,1]/dp)),dp
def bbox(x):
 cx,cy,w,d,h=x
 p=np.array([[a,b,z] for a in (cx-w/2,cx+w/2) for b in (cy-d/2,cy+d/2) for z in (0,h)])
 return p
def projected_bbox(f,x):
 screen,d=project(f,bbox(x))
 if min(d)<=0:return np.array([0,0,0,0],dtype=float)
 return np.array([screen[:,0].min(),screen[:,1].min(),screen[:,0].max(),screen[:,1].max()])
def iou(a,b):
 a0=max(a[0],b[0]);b0=max(a[1],b[1]);a1=min(a[2],b[2]);b1=min(a[3],b[3])
 intersection=max(0,a1-a0)*max(0,b1-b0)
 areas=(a[2]-a[0])*(a[3]-a[1])+(b[2]-b[0])*(b[3]-b[1])-intersection
 return intersection/areas if areas>0 else 0
train=[1,24,48,71];hold=[94,118,141]
ref=np.array(cand['centerFootXY'])
def loss(x):
 cent=np.array(x[:2]);penalty=.15*(np.linalg.norm(cent-ref)/.45)**2
 errs=[]
 for f in train:
  obs=np.array(observations[f]['box'])
  proj=projected_bbox(f,x)
  errcenter=np.linalg.norm((obs[:2]+obs[2:]-proj[:2]-proj[2:])/2)
  errsize=np.linalg.norm((obs[2:]-obs[:2])-(proj[2:]-proj[:2]))
  errs.append((1-iou(obs,proj)) + .007*errcenter + .002*errsize)
 return float(np.mean(errs)+penalty)
bounds=[(ref[0]-.45,ref[0]+.45),(ref[1]-.45,ref[1]+.45),(.35,.95),(.35,.95),(.72,1.18)]
res=differential_evolution(loss,bounds,seed=121,popsize=12,maxiter=100,tol=1e-6,polish=True,workers=1)
x=res.x
out={'method':'Optimize 5D axis-aligned chair box using YOLO 2D bboxes in four visible views; two late views occluded holdouts','inputId':cand['id'],
'trainFrames':train,'holdoutFrames':hold,'params':{'x':float(x[0]),'y':float(x[1]),'widthX':float(x[2]),'widthY':float(x[3]),'height':float(x[4])},
'initialGroundContact':ref.tolist(),'optimizedDisplacement':float(np.linalg.norm(x[:2]-ref)),
'objective':float(res.fun),'evaluations':res.nfev,'frameMetrics':[]}
for f in observations:
 orig=np.array(observations[f]['box']);est=projected_bbox(f,x)
 inter=iou(est,orig)
 op=Image.open(R1/f'view_{f:04d}.jpg').convert('RGB');dr=ImageDraw.Draw(op)
 dr.rectangle(est.tolist(),outline='#ff5500',width=4)
 dr.rectangle(orig.tolist(),outline='#00e0f0',width=3)
 dr.text((12,15),f"Chair fit orange, YOLO detected cyan, IoU {inter:.3f}",fill='#ff5500')
 op.save(P4/f'p4_chair1_multiview_fit_f{f:04d}.jpg',quality=87)
 out['frameMetrics'].append({'frame':f,'train':f in train,'boxIoU':round(float(inter),4),'projectedBox':est.tolist(),'observedBox':orig.tolist(),
 'clipped':observations[f]['cropped']})
 print("FRAME_IOU",f,round(float(inter),3),'train',f in train,'clip',observations[f]['cropped'],flush=True)
out['trainMedianIoU']=float(np.median([r['boxIoU'] for r in out['frameMetrics'] if r['train']]))
out['holdoutMedianIoU']=float(np.median([r['boxIoU'] for r in out['frameMetrics'] if not r['train']]))
out['status']='ESTIMATED_3D_BOX_NOT_INDEPENDENT_TRUTH'
(P4/'p4_chair1_multiview_box_fit.json').write_text(json.dumps(out,indent=2))
print('FIT',json.dumps({k:v for k,v in out.items() if k!='frameMetrics'}),flush=True)
