#!/usr/bin/env python3
"""Independent capsule/AABB collision implementation; does not import the R3f collision helper."""
from pathlib import Path
import json,math,hashlib
import numpy as np

DOC=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-121/R3f-cpu-floor-support-20261201')
OUT=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3f-cpu-floor-support-20261201')
R3E=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3e-cpu-3d-reference-20261201')
P3=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P3-20261123')
RES=.15;NX,NY,NZ=112,64,84
ORIGIN=np.array([-9.6,-4.2,-6.0],float)
R=.28;H=1.70;CYL=H/2-R;HALF=RES/2
def sha(p):
 h=hashlib.sha256()
 with open(p,'rb') as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
def collide(grid,points):
 nz,ny,nx=grid.shape;hits=[];tests=0
 for si,p in enumerate(points):
  # Candidate voxel index bounds from the capsule's world-space AABB expanded by voxel half-size.
  lo=np.floor((p-np.array([R+HALF,CYL+R+HALF,R+HALF])-ORIGIN)/RES).astype(int)
  hi=np.floor((p+np.array([R+HALF,CYL+R+HALF,R+HALF])-ORIGIN)/RES).astype(int)
  hit=None
  for iz in range(max(0,lo[2]),min(nz-1,hi[2])+1):
   z0=ORIGIN[2]+iz*RES;z1=z0+RES
   dz=max(z0-p[2],0.0,p[2]-z1)
   for iy in range(max(0,lo[1]),min(ny-1,hi[1])+1):
    if not grid[iz,iy].any():continue
    y0=ORIGIN[1]+iy*RES;y1=y0+RES
    seg0=p[1]-CYL;seg1=p[1]+CYL
    dy=max(y0-seg1,0.0,seg0-y1)
    for ix in range(max(0,lo[0]),min(nx-1,hi[0])+1):
     if not grid[iz,iy,ix]:continue
     x0=ORIGIN[0]+ix*RES;x1=x0+RES
     dx=max(x0-p[0],0.0,p[0]-x1)
     tests+=1
     d2=dx*dx+dy*dy+dz*dz
     if d2<=R*R+1e-12:
      hit={'sample':si,'point_pc':p.tolist(),'voxel_xyz':[ix,iy,iz],'distance_sq':float(d2)}
      break
    if hit:break
   if hit:break
  if hit:hits.append(hit)
 return {'samples':len(points),'colliding_samples':len(hits),'free_samples':len(points)-len(hits),
  'first_collisions':hits[:5],'occupied_voxel_tests':tests}
def main():
 mask=np.load(OUT/'floor-surface-mask-band-150bu-protect-vertical-columns.npy').astype(bool)
 raw=np.fromfile(R3E/'studio11_r3e_cpu.filtered.u8',np.uint8).reshape(NZ,NY,NX).astype(bool)
 half=int(math.ceil(1.6/RES))
 def dil(a,r):
  for axis in (2,1,0):
   pads=[(0,0)]*3;pads[axis]=(r,r)
   p=np.pad(a.astype(np.uint8),pads)
   cs=np.cumsum(p,axis=axis,dtype=np.int32)
   sh=list(cs.shape);sh[axis]=1
   c0=np.concatenate([np.zeros(sh,np.int32),cs],axis=axis)
   hi=[slice(None)]*3;lo=[slice(None)]*3
   hi[axis]=slice(2*r+1,None);lo[axis]=slice(None,-(2*r+1))
   a=(c0[tuple(hi)]-c0[tuple(lo)])>0
  return a
 blocked=dil(raw,half)
 # independent boundary flood fill
 ext=np.zeros_like(blocked,bool);q=[(0,0,0)];ext[0,0,0]=True
 head=0
 while head<len(q):
  z,y,x=q[head];head+=1
  for dz,dy,dx in ((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)):
   zz,yy,xx=z+dz,y+dy,x+dx
   if 0<=zz<NZ and 0<=yy<NY and 0<=xx<NX and not blocked[zz,yy,xx] and not ext[zz,yy,xx]:
    ext[zz,yy,xx]=True;q.append((zz,yy,xx))
 filled=raw|dil(ext,half)
 assert int(filled.sum())==573132
 obstacle=filled&~mask
 route=np.asarray(json.loads((P3/'p3_blender_report_follow.json').read_text())['actorPaths'],float)
 # 0.01 BU polyline sampling, independent interpolation.
 dense=[route[0]]
 for a,b in zip(route[:-1],route[1:]):
  n=max(1,int(math.ceil(np.linalg.norm(b-a)/.01)))
  for j in range(1,n+1):dense.append(a+(b-a)*(j/n))
 dense=np.asarray(dense)
 points=np.column_stack((-dense[:,0],dense[:,2]+.85,dense[:,1]))
 baseline=collide(filled,points);after=collide(obstacle,points)
 assert baseline['colliding_samples']==len(points)
 assert after['colliding_samples']==0
 door=json.loads((P3/'p3_cpu_routes_v2.json').read_text())['wallFromAutoGeometry']
 x=-float(door['xWallM']);y0=float(door['yMinM']);y1=float(door['yMaxM'])
 zvals=np.arange(y0+R,y1-R+1e-9,.025)
 cross={}
 for off in (-.075,0,.075):
  p=np.column_stack((np.full(len(zvals),x+off),np.full(len(zvals),.85),zvals))
  d=collide(obstacle,p)
  cross[str(off)]={'free':d['free_samples'],'total':d['samples']}
 result={'status':'INDEPENDENT_CAPSULE_AABB_CHECK_PASS',
  'implementation':'distance between voxel AABB and capsule centreline segment; separate implementation from main R3f helper',
  'units':'Blender world units (BU), not physically calibrated metres',
  'capsule':{'radius':R,'total_height':H,'centreline_half_length':CYL},
  'filled_voxels':int(filled.sum()),'mask_voxels':int(mask.sum()),'obstacle_voxels':int(obstacle.sum()),
  'route_dense_spacing':.01,'route_baseline':baseline,'route_after_mask':after,
  'doorway_centre_section':cross,
  'mask_sha256':sha(OUT/'floor-surface-mask-band-150bu-protect-vertical-columns.npy')}
 (DOC/'independent-collision-check.json').write_text(json.dumps(result,indent=2)+'\n')
 (OUT/'independent-collision-check.json').write_text(json.dumps(result,indent=2)+'\n')
 print(json.dumps(result,indent=2))
if __name__=='__main__':main()
