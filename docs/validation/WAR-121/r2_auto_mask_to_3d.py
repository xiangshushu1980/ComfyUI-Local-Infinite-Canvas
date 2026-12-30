#!/usr/bin/env python3
"""R2 automatic dining-table mask -> 3D footprint, CPU only."""
import json,math,numpy as np
from pathlib import Path
from PIL import Image,ImageDraw
from scipy.ndimage import label,binary_closing
R=Path("/mnt/i/BlenderAssets/Incoming/WAR121-first-round-20261123")
O=Path("/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123")
F={v['frame']:v for v in json.load(open("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p2-orbit45-20261122/studio11_orbit45_141f_camera.json"))['frames']}
D=json.loads((O/"yolo_cpu_detection.json").read_text())
H,W=540,960
masks={}; picked={}
for data in D['results']:
 f=data['frame']; cs=[a for a in data['detections'] if a['label']=='dining table' and a['maskPresent']]
 v=max(cs,key=lambda a:a['confidence']);picked[f]=v
 masks[f]=np.asarray(Image.open(O/f"yolo_table_{f:04d}_inst{v['instance']:02d}.png").convert('L'))>127
 print("AUTO_MASK",f,v['confidence'],v['maskPixels'],flush=True)
def rot(q):
 w,x,y,z=q
 return np.array([[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],
 [2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],
 [2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]])
def project(f,p):
 cam=F[f]; r=rot(cam['quat']);q=(p-np.array(cam['loc']))@r
 dp=-q[:,2];fc=480/math.tan(cam['fov_x_rad']/2)
 return np.column_stack((480+fc*q[:,0]/dp,270-fc*q[:,1]/dp)),dp
ply=Path("/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply")
with ply.open("rb") as f:
 while not f.readline().startswith(b"end_header"):pass
 p=np.fromfile(f,dtype="<f4",count=500000*17).reshape(500000,17)[:,:3].copy()
votes=np.zeros(len(p),np.uint8)
for f in (1,24,48,71,94):
 uv,dep=project(f,p);uv=np.rint(uv).astype(int)
 inside=(dep>.03)&(uv[:,0]>=0)&(uv[:,0]<W)&(uv[:,1]>=0)&(uv[:,1]<H)
 ids=np.where(inside)[0]; votes[ids]+=masks[f][uv[ids,1],uv[ids,0]]
z=p[votes>=3,2];hist,edges=np.histogram(z,bins=np.arange(.58,1.01,.01))
zi=np.argsort(hist)[::-1][:8]
zpeak=float((edges[zi[0]]+edges[zi[0]+1])*.5)
print("Z_PEAK",zpeak,"TOP",[(round(float((edges[i]+edges[i+1])/2),3),int(hist[i])) for i in zi],flush=True)
xs=np.arange(-2.5,3.3,.02);ys=np.arange(-3.3,.5,.02)
xx,yy=np.meshgrid(xs,ys);grid=np.column_stack((xx.ravel(),yy.ravel(),np.full(xx.size,zpeak)))
vote=np.zeros(len(grid),np.uint8)
for f in (1,24,48,71,94):
 uv,dep=project(f,grid); uv=np.rint(uv).astype(int)
 inside=(dep>.03)&(uv[:,0]>=0)&(uv[:,0]<W)&(uv[:,1]>=0)&(uv[:,1]<H)
 ids=np.where(inside)[0];vote[ids]+=masks[f][uv[ids,1],uv[ids,0]]
print("VOTE_COUNTS",[(t,int((vote>=t).sum())) for t in (2,3,4,5)],flush=True)
mask=binary_closing(vote.reshape(xx.shape)>=4,iterations=2)
lab,num=label(mask)
n=np.bincount(lab.ravel());n[0]=0
assert num and max(n)>40,(num,n)
xy=grid[(lab==np.argmax(n)).ravel(),:2]
avg=xy.mean(0);vals,vec=np.linalg.eigh(np.cov((xy-avg).T))
u=vec[:,np.argmax(vals)]
if u[0]<0:u=-u
v=np.array([-u[1],u[0]])
a=(xy-avg)@u;b=(xy-avg)@v
al,ah=np.percentile(a,[2,98]);bl,bh=np.percentile(b,[2,98])
center=avg+(al+ah)/2*u+(bl+bh)/2*v
dims=np.array([ah-al,bh-bl]);yaw=math.degrees(math.atan2(u[1],u[0]))
corners=np.array([center+sx*dims[0]/2*u+sy*dims[1]/2*v for sx,sy in [(-1,-1),(1,-1),(1,1),(-1,1)]])
for f in masks:
 im=Image.open(R/f'view_{f:04d}.jpg').convert('RGB');draw=ImageDraw.Draw(im)
 world=np.column_stack((corners,np.full(4,zpeak)));pixels,_=project(f,world)
 poly=[tuple(map(int,x)) for x in pixels];draw.line(poly+[poly[0]],fill=(245,90,0),width=4)
 im.save(O/f"r2_auto_table_fit_{f:04d}.jpg",quality=87)
 tint=Image.new('RGBA',im.size,(245,60,0,0))
 tint.putalpha(Image.fromarray(masks[f].astype('uint8')*125))
 overlay=Image.alpha_composite(Image.open(R/f'view_{f:04d}.jpg').convert('RGBA'),tint)
 overlay.convert('RGB').save(O/f"r2_auto_table_mask_{f:04d}.jpg",quality=87)
old=json.load(open(R/'b_semantic_proxy.json'))['table']
c=np.array([*center,zpeak]);diff=float(np.linalg.norm(c-np.array(old['center'])))
out={'method':'CPU YOLO11m-seg dining table label, 5 mask plane voting >=4, largest component','automaticSemantic':True,'noManualMasks':True,'model':D['model'],'modelSHA256':D['model_sha256'],'zPeakM':zpeak,
 'table':{'centerXYZ':c.tolist(),'dimsXY':dims.tolist(),'yawPcaDeg':yaw,'maskCells':int(max(n)), 'cornerXYZ':world.tolist()},
 'manualComparison':{'r1TableCenter':old['center'],'centerDistanceM':diff,'dimsDelta':(dims-np.array(old['tabletopDimsXY'])).tolist(),'yawDeltaDeg':yaw-old['yawDegWorld']},
 'detections':{str(k):{'confidence':v['confidence'],'instance':v['instance'],'maskPixels':v['maskPixels']} for k,v in picked.items()},
 'limitations':['COCO table mask covers legs and top, not a true tabletop-only contour','Z mode selected from sample Gaussian PLY, not depth ground truth','PCA yaw may be unstable for connected coarse surfaces']}
(O/'r2_auto_segmentation_3d.json').write_text(json.dumps(out,indent=2))
print("R2_AUTO_3D",json.dumps({'table':out['table'],'diff':out['manualComparison']}),flush=True)
