#!/usr/bin/env python3
"""WAR-121 R1: CPU-only geometry inspection, manual image mask prototypes. No GPU inference."""
import numpy as np, json, math, struct
from pathlib import Path
from PIL import Image, ImageDraw
ROOT=Path('/mnt/i/BlenderAssets/Incoming/WAR121-first-round-20261123')
PLY=Path('/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply')
CAM=Path('/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p2-orbit45-20261122/studio11_orbit45_141f_camera.json')
frames={d['frame']:d for d in json.loads(CAM.read_text())['frames']}
W,H=960,540
def rot(q):
 w,x,y,z=q
 return np.array([[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
 [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
 [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]])
def rays(f,pix):
 cam=frames[f]; R=rot(cam['quat']); fx=(W/2)/math.tan(cam['fov_x_rad']/2)
 x,y=pix; dr=R @ np.array([(x-W/2)/fx,-(y-H/2)/fx,-1])
 return np.array(cam['loc']),dr/np.linalg.norm(dr)
def proj(f,P):
 cam=frames[f]; R=rot(cam['quat'])
 p=(P-np.array(cam['loc'])) @ R
 depth=-p[:,2]; fx=(W/2)/math.tan(cam['fov_x_rad']/2)
 xy=np.column_stack((W/2+fx*p[:,0]/depth,H/2-fx*p[:,1]/depth))
 return xy, depth
def tri(obs):
 A=np.zeros((3,3));b=np.zeros(3)
 for f,pix in obs:
  C,d=rays(f,pix);M=np.eye(3)-np.outer(d,d);A+=M;b+=M@C
 P=np.linalg.solve(A,b); errors=[]
 for f,pix in obs:
  q,_=proj(f,np.array([P]));errors.append(round(float(np.linalg.norm(q[0]-pix)),2))
 return [round(float(x),3) for x in P],errors
with PLY.open('rb') as f:
 header=b''
 while not header.endswith(b'end_header\n'):header+=f.read(1)
 a=np.fromfile(f,dtype='<f4',count=500000*17).reshape(500000,17)
P=a[:,:3].copy();rgb=a[:,6:9]
print('SPLATS',len(P),'XYZ_bnds',np.round(P.min(axis=0),3),np.round(P.max(axis=0),3))
top_polys={
 1:[(528,379),(576,356),(710,339),(769,354),(767,389),(725,416),(582,417),(528,400)],
 71:[(440,374),(478,355),(582,335),(645,348),(642,382),(578,417),(467,415)],
 94:[(404,377),(446,353),(528,334),(587,350),(580,384),(524,413),(421,412)]
}
masks={}
for f,poly in top_polys.items():
 m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon(poly,fill=255);masks[f]=np.asarray(m).astype(bool)
 xy,depth=proj(f,P);uv=np.round(xy).astype(int);in_bounds=(depth>0.05)&(uv[:,0]>=0)&(uv[:,0]<W)&(uv[:,1]>=0)&(uv[:,1]<H)
 ok=np.zeros(len(P),bool);idx=np.where(in_bounds)[0];ok[idx]=masks[f][uv[idx,1],uv[idx,0]]
 print('mask',f,'points',ok.sum(),'xyz-percentile',np.round(np.percentile(P[ok],(5,50,95),axis=0),2) if ok.any() else None)
 bg=Image.open(ROOT/f'view_{f:04d}.jpg').convert('RGB');ImageDraw.Draw(bg).line(poly+[poly[0]],fill=(244,39,47),width=3);bg.save(ROOT/f'tabletop_roi_{f:04d}.jpg')
 masks[f]=ok
votes=sum(masks.values())
for t in (1,2,3):
 p=P[votes>=t]
 print('votes',t,'n',len(p),'minmax',np.round(p.min(0),2) if len(p) else [],np.round(p.max(0),2) if len(p) else [],'quantiles',np.round(np.percentile(p,[5,25,50,75,95],axis=0),2) if len(p) else [])
# visual top corners in first room-to-dining open passage, manually marked on rendered multi-view images
corners={
 'left_lintel':[(1,(414,110)),(71,(386,99)),(94,(373,96)),(118,(368,91)),(141,(367,91))],
 'right_lintel':[(1,(773,24)),(71,(808,41)),(94,(801,60)),(118,(790,74)),(141,(781,79))]
}
out={'tabletop':{},'doorway':{},'method':'Manual 2D polygon / points supplied by visual review; not automatic semantic segmentation'}
for k,obs in corners.items():
 val,errors=tri(obs);print('TRI',k,val,'pix_errors',errors)
 out['doorway'][k]={'xyz':val,'residualPixels':errors,'observations':[{'frame':f,'px':list(px)} for f,px in obs]}
 for f,px in obs:
  im=Image.open(ROOT/f'view_{f:04d}.jpg').convert('RGB'); ImageDraw.Draw(im).ellipse((px[0]-6,px[1]-6,px[0]+6,px[1]+6),fill=(247,44,51));im.save(ROOT/f'doorcorner_{f:04d}_{k}.jpg')
for t in (2,3):
 p=P[votes>=t]
 if len(p):
  out['tabletop'][str(t)]={'n':len(p),'quantile05':np.percentile(p,5,axis=0).tolist(),'quantile50':np.percentile(p,50,axis=0).tolist(),'quantile95':np.percentile(p,95,axis=0).tolist()}
np.savez(ROOT/'semantic_mask_points.npz',points=P[votes>=2],votes=votes[votes>=2])
(ROOT/'r1_cpu_mask_triage.json').write_text(json.dumps(out,indent=2))
print('COMPLETE',ROOT/'r1_cpu_mask_triage.json')
