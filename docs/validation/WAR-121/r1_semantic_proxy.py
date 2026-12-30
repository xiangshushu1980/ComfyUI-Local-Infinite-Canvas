#!/usr/bin/env python3
"""Semantic ROI + Gaussian height peak + multi-view plane voting. Human mask prototype, not SAM model."""
import runpy, numpy as np, json, math
from PIL import Image,ImageDraw
from pathlib import Path
v=runpy.run_path('/home/sean/projects/canvas-lab/docs/validation/WAR-121/r1_cpu_analysis.py')
P=v['P'];ROOT=v['ROOT'];top_polys=v['top_polys'];proj=v['proj'];W=v['W'];H=v['H']
sel=(v['votes']>=2)
hist,edges=np.histogram(P[sel,2],bins=np.arange(0.38,1.02,0.02))
ix=np.argsort(hist)[::-1][:12]
print('Z_PEAKS',[(round(float((edges[i]+edges[i+1])/2),3),int(hist[i])) for i in ix])
z=float((edges[ix[0]]+edges[ix[0]+1])/2)
print('PLANE_Z',z)
# For each plane cell, project to three views; points present in every manually annotated tabletop mask are the intersection silhouette.
from PIL import ImageDraw
maskImgs={}
for f,poly in top_polys.items():
 m=Image.new('1',(W,H),False);ImageDraw.Draw(m).polygon(poly,fill=True);maskImgs[f]=np.array(m)
xs=np.arange(-3.0,3.0,0.02); ys=np.arange(-3.2,0.0,0.02)
XX,YY=np.meshgrid(xs,ys)
grid=np.column_stack((XX.ravel(),YY.ravel(),np.full(XX.size,z)))
count=np.zeros(len(grid),dtype=np.uint8)
for f,m in maskImgs.items():
 uv,d=proj(f,grid); pix=np.round(uv).astype('int')
 inside=(d>0)&(pix[:,0]>=0)&(pix[:,0]<W)&(pix[:,1]>=0)&(pix[:,1]<H)
 ok=np.zeros(len(grid),bool); ids=np.where(inside)[0];ok[ids]=m[pix[ids,1],pix[ids,0]]
 count+=ok
for t in [1,2,3]:
 xyz=grid[count>=t]
 print('GRID_VOTES',t,'n',len(xyz),'bound',np.round(xyz.min(axis=0),3) if len(xyz) else None,np.round(xyz.max(axis=0),3) if len(xyz) else None)
cloud=grid[count==3]
if len(cloud)<100:raise RuntimeError('3-view silhouette empty')
xy=cloud[:,:2]
avg=np.mean(xy,axis=0)
cov=np.cov(xy.T);ev,vec=np.linalg.eigh(cov);main=vec[:,np.argmax(ev)]
if main[0]<0:main=-main
side=np.array([-main[1],main[0]])
a=(xy-avg)@main;b=(xy-avg)@side
alo,ahi=np.percentile(a,[2,98]);blo,bhi=np.percentile(b,[2,98])
ca,cb=(alo+ahi)/2,(blo+bhi)/2
center=avg+ca*main+cb*side
dims=[round(float(ahi-alo),3),round(float(bhi-blo),3)]
angle=math.degrees(math.atan2(main[1],main[0]))
print('SEMANTIC_TABLE','center',center,'dims',dims,'yaw',angle)
# Exact reconstructed proxy AABB footprint; sampled splat agreement vs bbox mask test
corners=np.array([center+da*main+db*side for da,db in [(-dims[0]/2,-dims[1]/2),(dims[0]/2,-dims[1]/2),(dims[0]/2,dims[1]/2),(-dims[0]/2,dims[1]/2)]])
for f in top_polys:
 img=Image.open(ROOT/f'view_{f:04d}.jpg').convert('RGB')
 uv,dep=proj(f,np.column_stack((corners,np.full(4,z))))
 p=[tuple(int(x) for x in v) for v in uv]
 ImageDraw.Draw(img).line(p+[p[0]],fill=(0,220,255),width=4)
 ImageDraw.Draw(img).polygon(p,outline=(0,220,255),width=3)
 img.save(ROOT/f'b_table_proxy_{f:04d}.jpg',quality=86)
# mask semantic candidate from PLY visible vs model, do not claim fused mesh accuracy
q=P[np.abs(P[:,2]-z)<0.055]
d0=(q[:,:2]-center)
ab=np.column_stack((d0@main,d0@side))
sl=(np.abs(ab[:,0])<dims[0]/2)&(np.abs(ab[:,1])<dims[1]/2)
print('GAUSSIAN_SURFACE_SUPPORT','candidate_points',int(sl.sum()),'percentiles',np.round(np.percentile(q[sl,:], [5,50,95],axis=0),3))
left=np.array(v['out']['doorway']['left_lintel']['xyz']);right=np.array(v['out']['doorway']['right_lintel']['xyz'])
delta=right-left
door_width=float(np.linalg.norm(delta[:2]))
out={
 'method':'manual multiview 2D masks + PLY height distribution + projective plane voting (CPU; NOT AUTOMATED SAM)',
 'sourceGaussians':500000,
 'table':{'name':'Table_01','center':[float(center[0]),float(center[1]),float(z)],'tabletopDimsXY':dims,'yawDegWorld':float(angle),'tabletopZ':z,'sourceMaskFrames':list(top_polys.keys()),'maskType':'human polygon','sourceSurfacePointsInOrientedBox':int(sl.sum()),'uncertainty':'floor/legs not segmented; bounding box estimated, no ground truth'},
 'doorway':{'name':'Door_Passage_01','openingTopLeft':left.tolist(),'openingTopRight':right.tolist(),'width':door_width,'heightAssumedFromFloor':float((left[2]+right[2])/2),'wallNormal':[1,0,0],'sourceFrames':[1,71,94,118,141],'uncertainty':'floorZ=0 and jamb thickness 0.12m assumptions; back-wall glass door excluded'},
 'tabletopFootprintCornersXY':corners.tolist()
}
(ROOT/'b_semantic_proxy.json').write_text(json.dumps(out,indent=2))
print('WRITTEN',ROOT/'b_semantic_proxy.json')
