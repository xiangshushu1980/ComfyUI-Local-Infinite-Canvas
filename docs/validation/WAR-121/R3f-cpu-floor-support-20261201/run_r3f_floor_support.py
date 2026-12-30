#!/usr/bin/env python3
from pathlib import Path
import json, math, hashlib, time
import numpy as np

ROOT=Path('/home/sean/projects/canvas-lab')
DOC=ROOT/'docs/validation/WAR-121/R3f-cpu-floor-support-20261201'
OUT=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3f-cpu-floor-support-20261201')
R3E=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3e-cpu-3d-reference-20261201')
P3=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P3-20261123')
P4=Path('/mnt/i/BlenderAssets/Incoming/WAR121-P4-20261123')
PLY=Path('/mnt/i/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123/Studio11_500k_sample_world_gaussian.ply')
RES=.15
NX,NY,NZ=112,64,84
NBX,NBY,NBZ=28,16,21
GRID_MIN=np.array([-9.6,-4.2,-6.0],float)
BLOCK=.6
HALF=.075
FLOOR_Z=(-.04,.075)
NORMAL_Z_MIN=.90
PLANAR_RATIO_MAX=.15
SUPPORT_RADIUS=.23
SUPPORT_MIN=18
CAPSULE_R=.28
CAPSULE_H=1.70
FILL_R=1.60
CORRECTED_SEED_PC=(-.1,.85,-.6)

def sha(p):
 h=hashlib.sha256()
 with open(p,'rb') as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()

def load_floor_candidates():
 with PLY.open('rb') as f:
  while f.readline().strip()!=b'end_header': pass
  a=np.fromfile(f,dtype='<f4',count=500000*17).reshape(-1,17)
 q=a[:,13:17].astype(np.float64)
 q/=np.maximum(np.linalg.norm(q,axis=1)[:,None],1e-20)
 w,x,y,z=q.T
 c0=np.column_stack((1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)))
 c1=np.column_stack((2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)))
 c2=np.column_stack((2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)))
 cols=np.stack((c0,c1,c2),axis=1)
 scales=np.exp(a[:,10:13].astype(np.float64))
 mi=np.argmin(scales,axis=1)
 normal=cols[np.arange(len(a)),mi]
 nz=np.abs(normal[:,2])
 ordered=np.sort(scales,axis=1)
 ratio=ordered[:,0]/np.maximum(np.sqrt(ordered[:,1]*ordered[:,2]),1e-12)
 band=(a[:,2]>=FLOOR_Z[0])&(a[:,2]<=FLOOR_Z[1])
 candidate=band&(nz>=NORMAL_Z_MIN)&(ratio<=PLANAR_RATIO_MAX)
 pts=a[candidate,:3].astype(np.float64)
 sens={}
 for nzmin,rmax in [(.85,.15),(.90,.15),(.95,.15),(.90,.10),(.90,.25)]:
  sens[f'nz{nzmin:.2f}_ratio{rmax:.2f}']=int((band&(nz>=nzmin)&(ratio<=rmax)).sum())
 return pts,{'ply_count':len(a),'floor_band_count':int(band.sum()),
  'candidate_count':int(candidate.sum()),'normal_z_quantiles':np.percentile(nz[band],[10,50,90,99]).tolist(),
  'planar_ratio_quantiles':np.percentile(ratio[band],[10,50,90]).tolist(),
  'threshold_sensitivity':sens}

def local_support(route_xy,pts):
 counts=[];rmse=[];slopes=[];zmed=[]
 for p in route_xy:
  d=pts[:,:2]-p
  ds=np.einsum('ij,ij->i',d,d)
  sel=pts[ds<=SUPPORT_RADIUS**2]
  counts.append(len(sel))
  if len(sel)>=3:
   A=np.column_stack((sel[:,0],sel[:,1],np.ones(len(sel))))
   coeff=np.linalg.lstsq(A,sel[:,2],rcond=None)[0]
   resid=sel[:,2]-A@coeff
   rmse.append(float(np.sqrt(np.mean(resid**2))))
   slopes.append(float(np.hypot(coeff[0],coeff[1])))
   zmed.append(float(np.median(sel[:,2])))
  else:
   rmse.append(None);slopes.append(None);zmed.append(None)
 return {'samples':len(route_xy),'support_radius':SUPPORT_RADIUS,'min_required':SUPPORT_MIN,
  'count_min':int(min(counts)),'count_p10':float(np.percentile(counts,10)),
  'count_median':float(np.median(counts)),'count_max':int(max(counts)),
  'samples_meeting_min':int(np.count_nonzero(np.asarray(counts)>=SUPPORT_MIN)),
  'plane_rmse_p95':float(np.percentile([x for x in rmse if x is not None],95)),
  'plane_rmse_max':float(max(x for x in rmse if x is not None)),
  'plane_slope_max':float(max(x for x in slopes if x is not None)),
  'floor_z_median_range':[float(min(x for x in zmed if x is not None)),float(max(x for x in zmed if x is not None))],
  'per_sample_count':counts}

def interpolate_path(path,max_step=.05):
 out=[path[0].copy()]
 for a,b in zip(path[:-1],path[1:]):
  dist=float(np.linalg.norm(b-a))
  n=max(1,int(math.ceil(dist/max_step)))
  for i in range(1,n+1):out.append(a+(b-a)*(i/n))
 return np.asarray(out,float)

def dilate_axis(a,r,axis):
 if r<=0:return a.copy()
 pads=[(0,0)]*3;pads[axis]=(r,r)
 p=np.pad(a.astype(np.uint8),pads,constant_values=0)
 cs=np.cumsum(p,axis=axis,dtype=np.int32)
 sh=list(cs.shape);sh[axis]=1
 cs0=np.concatenate([np.zeros(sh,dtype=np.int32),cs],axis=axis)
 hi=[slice(None)]*3;lo=[slice(None)]*3
 hi[axis]=slice(2*r+1,None);lo[axis]=slice(None,-(2*r+1))
 return (cs0[tuple(hi)]-cs0[tuple(lo)])>0

def box_dilate(a,rx,ry,rz):
 return dilate_axis(dilate_axis(dilate_axis(a,rx,2),ry,1),rz,0)

def cleanup(a):
 b=a.reshape(NBZ,4,NBY,4,NBX,4).transpose(0,2,4,1,3,5)
 anyv=b.any(axis=(3,4,5));allv=b.all(axis=(3,4,5));mixed=anyv&~allv
 pad=np.pad(a,1,constant_values=False)
 any6=(pad[1:-1,1:-1,2:]|pad[1:-1,1:-1,:-2]|
       pad[1:-1,2:,1:-1]|pad[1:-1,:-2,1:-1]|
       pad[2:,1:-1,1:-1]|pad[:-2,1:-1,1:-1])
 all6=(pad[1:-1,1:-1,2:]&pad[1:-1,1:-1,:-2]&
       pad[1:-1,2:,1:-1]&pad[1:-1,:-2,1:-1]&
       pad[2:,1:-1,1:-1]&pad[:-2,1:-1,1:-1])
 candidate=(a&any6)|(~a&all6)
 mixed_vox=np.repeat(np.repeat(np.repeat(mixed,4,axis=0),4,axis=1),4,axis=2)
 out=np.where(mixed_vox,candidate,a)
 return out,{'raw_occupied':int(a.sum()),'filtered_occupied':int(out.sum()),
  'removed':int((a&~out).sum()),'added':int((~a&out).sum()),
  'mixed_blocks':int(mixed.sum()),'solid_blocks':int(allv.sum()),'empty_blocks':int((~anyv).sum())}

def flood_boundary(blocked):
 nz,ny,nx=blocked.shape
 flat=blocked.ravel();vis=np.zeros(flat.size,bool);q=np.empty(flat.size,np.int32);h=t=0
 def add(i):
  nonlocal t
  if not flat[i] and not vis[i]:vis[i]=1;q[t]=i;t+=1
 plane=nx*ny
 for z in range(nz):
  base=z*plane
  for y in range(ny):add(base+y*nx);add(base+y*nx+nx-1)
  for x in range(nx):add(base+x);add(base+(ny-1)*nx+x)
 for y in range(ny):
  base=y*nx
  for x in range(nx):add(base+x);add((nz-1)*plane+base+x)
 while h<t:
  i=int(q[h]);h+=1;z=i//plane;rem=i-z*plane;y=rem//nx;x=rem-y*nx
  if x>0:add(i-1)
  if x<nx-1:add(i+1)
  if y>0:add(i-nx)
  if y<ny-1:add(i+nx)
  if z>0:add(i-plane)
  if z<nz-1:add(i+plane)
 return vis.reshape(blocked.shape),t

def crop_to_non_solid(a,bmin):
 b=a.reshape(NBZ,4,NBY,4,NBX,4).transpose(0,2,4,1,3,5)
 allv=b.all(axis=(3,4,5));coords=np.argwhere(~allv)
 if not len(coords):raise RuntimeError('no non-solid blocks')
 lo=coords.min(axis=0);hi=coords.max(axis=0)+1
 lo=np.maximum(0,lo-1);hi=np.minimum(np.array([NBZ,NBY,NBX]),hi+1)
 z0,y0,x0=lo;z1,y1,x1=hi
 mn=bmin+np.array([x0,y0,z0])*BLOCK
 return a[z0*4:z1*4,y0*4:y1*4,x0*4:x1*4].copy(),mn,{'lo_zyx':lo.tolist(),'hi_zyx':hi.tolist()}

def fill_grid(occ,label):
 half=math.ceil(FILL_R/RES)
 dil=box_dilate(occ,half,half,half)
 exterior,ext_count=flood_boundary(dil)
 seed=np.asarray(CORRECTED_SEED_PC,float)
 si=tuple(int(math.floor((seed[i]-GRID_MIN[i])/RES)) for i in range(3))
 x,y,z=si
 if not (0<=x<NX and 0<=y<NY and 0<=z<NZ):
  return None,{'label':label,'status':'seed_outside_grid'}
 if exterior[z,y,x]:
  filled=occ.copy();applied=False;decision='seed_reachable_from_outside_skip';new=0
 else:
  filled0=occ|box_dilate(exterior,half,half,half)
  new=int((filled0&~occ).sum());filled=filled0;applied=True;decision='interior_seed_fill_exterior'
 crop,bmin,cropmeta=crop_to_non_solid(filled,GRID_MIN)
 return (crop,bmin),{'label':label,'status':'ok','fill_applied':applied,'fill_decision':decision,
  'exterior_reachable_voxels':int(ext_count),'new_fill_voxels':new,'filled_occupied':int(filled.sum()),
  'crop_shape_zyx':list(crop.shape),'crop_bounds_min_pc':bmin.tolist(),
  'crop_bounds_max_pc':(bmin+np.array([crop.shape[2],crop.shape[1],crop.shape[0]])*RES).tolist(),
  'crop_blocks':cropmeta}

def capsule_center_dilate(a,radius,height):
 cyl=height/2-radius
 maxy=math.ceil((cyl+radius)/RES);maxx=math.ceil(radius/RES)
 out=np.zeros_like(a,bool);nz,ny,nx=a.shape
 for dy in range(-maxy,maxy+1):
  yex=max(abs(dy)*RES-cyl,0.0)
  for dz in range(-maxx,maxx+1):
   for dx in range(-maxx,maxx+1):
    if (dx*RES)**2+(dz*RES)**2+yex*yex>radius*radius+1e-9:continue
    sz=slice(max(0,-dz),min(nz,nz-dz));dzs=slice(max(0,dz),min(nz,nz+dz))
    sy=slice(max(0,-dy),min(ny,ny-dy));dys=slice(max(0,dy),min(ny,ny+dy))
    sx=slice(max(0,-dx),min(nx,nx-dx));dxs=slice(max(0,dx),min(nx,nx+dx))
    out[dzs,dys,dxs]|=a[sz,sy,sx]
 return out

def capsule_voxel_cube_dilate(a,radius,height):
 # Exact AABB-to-capsule test for each occupied voxel cube (half-size RES/2).
 cyl=height/2-radius;half=RES/2
 maxx=math.ceil((radius+half)/RES);maxy=math.ceil((cyl+radius+half)/RES)
 out=np.zeros_like(a,bool);nz,ny,nx=a.shape
 for dy in range(-maxy,maxy+1):
  gy=max(abs(dy)*RES-half-cyl,0.0)
  for dz in range(-maxx,maxx+1):
   gz=max(abs(dz)*RES-half,0.0)
   for dx in range(-maxx,maxx+1):
    gx=max(abs(dx)*RES-half,0.0)
    if gx*gx+gy*gy+gz*gz>radius*radius+1e-12:continue
    sz=slice(max(0,-dz),min(nz,nz-dz));dzs=slice(max(0,dz),min(nz,nz+dz))
    sy=slice(max(0,-dy),min(ny,ny-dy));dys=slice(max(0,dy),min(ny,ny+dy))
    sx=slice(max(0,-dx),min(nx,nx-dx));dxs=slice(max(0,dx),min(nx,nx+dx))
    out[dzs,dys,dxs]|=a[sz,sy,sx]
 return out

def snap_seed(blocked,bmin,seed,maxr=12):
 nz,ny,nx=blocked.shape
 si=tuple(int(math.floor((seed[i]-bmin[i])/RES)) for i in range(3))
 x0,y0,z0=si
 if not (0<=x0<nx and 0<=y0<ny and 0<=z0<nz):return None,None,si
 if not blocked[z0,y0,x0]:return si,0,si
 for r in range(1,maxr+1):
  for dz in range(-r,r+1):
   for dy in range(-r,r+1):
    for dx in range(-r,r+1):
     if abs(dx)!=r and abs(dy)!=r and abs(dz)!=r:continue
     x,y,z=x0+dx,y0+dy,z0+dz
     if 0<=x<nx and 0<=y<ny and 0<=z<nz and not blocked[z,y,x]:
      return (x,y,z),r,si
 return None,None,si

def bfs(blocked,seedidx):
 free=~blocked;nz,ny,nx=free.shape
 vis=np.zeros_like(free,bool)
 if seedidx is None:return vis,0
 sx,sy,sz=seedidx
 if not(0<=sx<nx and 0<=sy<ny and 0<=sz<nz) or not free[sz,sy,sx]:return vis,0
 q=np.empty(free.size,np.int32);h=t=0;plane=nx*ny
 q[t]=sx+nx*(sy+ny*sz);t+=1;vis[sz,sy,sx]=1
 while h<t:
  i=int(q[h]);h+=1;z=i//plane;rem=i-z*plane;y=rem//nx;x=rem-y*nx
  if x>0 and free[z,y,x-1] and not vis[z,y,x-1]:vis[z,y,x-1]=1;q[t]=i-1;t+=1
  if x<nx-1 and free[z,y,x+1] and not vis[z,y,x+1]:vis[z,y,x+1]=1;q[t]=i+1;t+=1
  if y>0 and free[z,y-1,x] and not vis[z,y-1,x]:vis[z,y-1,x]=1;q[t]=i-nx;t+=1
  if y<ny-1 and free[z,y+1,x] and not vis[z,y+1,x]:vis[z,y+1,x]=1;q[t]=i+nx;t+=1
  if z>0 and free[z-1,y,x] and not vis[z-1,y,x]:vis[z-1,y,x]=1;q[t]=i-plane;t+=1
  if z<nz-1 and free[z+1,y,x] and not vis[z+1,y,x]:vis[z+1,y,x]=1;q[t]=i+plane;t+=1
 return vis,t

def evaluate_variant(label,filled,bmin,kernel):
 blocked=kernel(filled,CAPSULE_R,CAPSULE_H)
 snap,shell,seedidx=snap_seed(blocked,bmin,CORRECTED_SEED_PC)
 vis,nvis=bfs(blocked,snap)
 routes=json.loads((P3/'p3_blender_report_follow.json').read_text())
 src=np.asarray(routes['actorPaths'],float)
 pc=np.column_stack((-src[:,0],src[:,2]+.85,src[:,1]))
 interp_src=interpolate_path(src,.05)
 interp_pc=np.column_stack((-interp_src[:,0],interp_src[:,2]+.85,interp_src[:,1]))
 nz,ny,nx=blocked.shape
 def counts(points):
  free=reach=inside=0;unique=set()
  for p in points:
   idx=tuple(int(math.floor((p[i]-bmin[i])/RES)) for i in range(3))
   x,y,z=idx
   if 0<=x<nx and 0<=y<ny and 0<=z<nz:
    inside+=1;unique.add((x,y,z))
    if not blocked[z,y,x]:
     free+=1
     if vis[z,y,x]:reach+=1
  return {'samples':len(points),'inside':inside,'free':free,'reachable':reach,'unique_voxels':len(unique)}
 route=counts(pc);route_interp=counts(interp_pc)
 rts=json.loads((P3/'p3_cpu_routes_v2.json').read_text())
 door=rts['wallFromAutoGeometry'];dx=-float(door['xWallM']);y0=float(door['yMinM']);y1=float(door['yMaxM'])
 doorpts=np.asarray([(dx,h,y) for h in np.arange(.075,1.70,RES) for y in np.arange(y0+RES/2,y1,RES)],float)
 door_result=counts(doorpts)
 return {'variant':label,'kernel':kernel.__name__,'blocked_voxels':int(blocked.sum()),
  'seed_index':list(seedidx),'seed_snap_index':list(snap) if snap else None,'seed_snap_shell':shell,
  'reachable_free_voxels':int(nvis),'route_frame_samples':route,'route_interpolated_max_step_0p05bu':route_interp,
  'door_cross_section':door_result}

def source_region_counts(a,filtered):
 # Voxel centers transformed PC -> source: (-pcX, pcZ, pcY).
 zidx,yidx,xidx=np.indices(a.shape)
 sx=-(GRID_MIN[0]+(xidx+.5)*RES)
 sz=GRID_MIN[1]+(yidx+.5)*RES
 sy=GRID_MIN[2]+(zidx+.5)*RES
 def count(mask):
  return {'raw_or_filtered':int(mask.sum()),'source_z_min':float(sz[mask].min()) if mask.any() else None,
   'source_z_max':float(sz[mask].max()) if mask.any() else None}
 table=json.loads((Path('/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123')/'r2_auto_segmentation_3d.json').read_text())['table']
 c=np.array(table['centerXYZ']);dims=table['dimsXY'];ang=math.radians(table['yawPcaDeg'])
 du=sx-c[0];dv=sy-c[1]
 u=du*math.cos(ang)+dv*math.sin(ang)
 v=-du*math.sin(ang)+dv*math.cos(ang)
 table_top=(np.abs(u)<=dims[0]/2)&(np.abs(v)<=dims[1]/2)&(sz>=.755)&(sz<=.825)
 table_under=(np.abs(u)<=dims[0]/2)&(np.abs(v)<=dims[1]/2)&(sz>=.13)&(sz<.755)
 chair=json.loads((P4/'p4_multiview_collider_receipt.json').read_text())
 cc=np.array(chair['expandedColliderCenter']);cd=np.array(chair['expandedColliderDims'])
 chair_box=(np.abs(sx-cc[0])<=cd[0]/2)&(np.abs(sy-cc[1])<=cd[1]/2)&(sz>=cc[2]-cd[2]/2)&(sz<=cc[2]+cd[2]/2)
 def compare(mask):
  return {'original_filtered':int((filtered&mask).sum()),'nonfloor_filtered':int((a&mask).sum()),
   'retained_fraction':float((a&mask).sum()/max(1,(filtered&mask).sum()))}
 return {'table_top_obb':compare(table_top),'table_underbody_candidate_region_not_ground_truth':compare(table_under),
  'p4_chair1_provisional_collider_box_not_ground_truth':compare(chair_box)}

def main():
 t0=time.time()
 # Verify the R3e baseline files and retain them unchanged.
 raw=np.fromfile(R3E/'studio11_r3e_cpu.raw.u8',np.uint8).reshape(NZ,NY,NX).astype(bool)
 original=np.fromfile(R3E/'studio11_r3e_cpu.filtered.u8',np.uint8).reshape(NZ,NY,NX).astype(bool)
 floor_raw=np.fromfile(OUT/'floor.raw.u8',np.uint8).reshape(NZ,NY,NX).astype(bool)
 nonfloor_raw=np.fromfile(OUT/'nonfloor.raw.u8',np.uint8).reshape(NZ,NY,NX).astype(bool)
 assert int(raw.sum())==16327 and int(original.sum())==16344
 floor_f,floor_clean=cleanup(floor_raw)
 nonfloor_f,nonfloor_clean=cleanup(nonfloor_raw)
 assert not np.any(nonfloor_f&~original), 'nonfloor filtered unexpectedly adds voxels absent from baseline'
 floor_only=floor_f&~nonfloor_f
 obstacle_filtered=original&~floor_only
 assert np.array_equal(obstacle_filtered,original&~floor_only)
 np.save(OUT/'floor-support-mask.npy',floor_only.astype(np.uint8))
 np.save(OUT/'nonfloor-filtered.npy',nonfloor_f.astype(np.uint8))
 np.save(OUT/'floor-filtered.npy',floor_f.astype(np.uint8))
 region=source_region_counts(nonfloor_f,original)

 # Candidate floor support coverage: existing 169 route frames and denser path interpolation.
 pts,floor_stats=load_floor_candidates()
 p3=json.loads((P3/'p3_blender_report_follow.json').read_text())
 src=np.asarray(p3['actorPaths'],float)
 interp=interpolate_path(src,.05)
 support_frames=local_support(src[:,:2],pts)
 support_interp=local_support(interp[:,:2],pts)

 # Three fill strategies: baseline fill then subtract exclusive floor; remove floor before fill;
 # floor removed from the filled grid only. These are CPU-only diagnostics, not production.
 filled_base,base_fill=fill_grid(original,'baseline_original')
 filled_nonfloor,nonfloor_fill=fill_grid(nonfloor_f,'nonfloor_before_fill')
 if filled_base is None or filled_nonfloor is None:raise RuntimeError('fill failed')
 base_grid,base_min=filled_base
 nonfloor_grid,nonfloor_min=filled_nonfloor
 # For subtract-after-fill, re-create full-grid R3b fill and remove only floor-exclusive voxels.
 half=math.ceil(FILL_R/RES)
 ext,_=flood_boundary(box_dilate(original,half,half,half))
 filled_full=original|box_dilate(ext,half,half,half)
 subtract_full=filled_full&~floor_only
 subtract_grid,subtract_min,subtract_crop=crop_to_non_solid(subtract_full,GRID_MIN)
 subtract_fill={'label':'baseline_fill_then_subtract_exclusive_floor','status':'ok',
  'fill_applied':True,'new_fill_voxels':int((filled_full&~original).sum()),
  'filled_occupied':int(filled_full.sum()),'floor_exclusive_removed':int(floor_only.sum()),
  'crop_shape_zyx':list(subtract_grid.shape),'crop_bounds_min_pc':subtract_min.tolist(),
  'crop_bounds_max_pc':(subtract_min+np.array([subtract_grid.shape[2],subtract_grid.shape[1],subtract_grid.shape[0]])*RES).tolist(),
  'crop_blocks':subtract_crop}
 variants=[]
 for label,grid,bmin in [('baseline_original',base_grid,base_min),
                         ('nonfloor_before_fill',nonfloor_grid,nonfloor_min),
                         ('baseline_fill_then_subtract_exclusive_floor',subtract_grid,subtract_min)]:
  variants.append(evaluate_variant(label,grid,bmin,capsule_center_dilate))
  variants.append(evaluate_variant(label+'_voxel_cube_conservative',grid,bmin,capsule_voxel_cube_dilate))

 # Synthetic guard: run the same quaternion/minor-axis classifier used for real splats.
 def synthetic_candidate(center_z,scale,q):
  qw,qx,qy,qz=q
  R=np.array([
   [1-2*(qy*qy+qz*qz),2*(qx*qy-qz*qw),2*(qx*qz+qy*qw)],
   [2*(qx*qy+qz*qw),1-2*(qx*qx+qz*qz),2*(qy*qz-qx*qw)],
   [2*(qx*qz-qy*qw),2*(qy*qz+qx*qw),1-2*(qx*qx+qy*qy)]],float)
  mi=int(np.argmin(scale));normal_z=abs(float(R[2,mi]))
  ordered=np.sort(np.asarray(scale,float))
  ratio=float(ordered[0]/math.sqrt(ordered[1]*ordered[2]))
  return FLOOR_Z[0]<=center_z<=FLOOR_Z[1] and normal_z>=NORMAL_Z_MIN and ratio<=PLANAR_RATIO_MAX
 q_identity=(1.,0.,0.,0.)
 synthetic={
  'horizontal_floor_patch':synthetic_candidate(.01,[.4,.4,.005],q_identity),
  'vertical_leg_near_floor':synthetic_candidate(.01,[.005,.05,.05],q_identity),
  'table_top_above_floor':synthetic_candidate(.80,[.4,.4,.005],q_identity),
  'chair_seat_above_floor':synthetic_candidate(.45,[.4,.4,.005],q_identity)}
 assert synthetic['horizontal_floor_patch'] and not any(v for k,v in synthetic.items() if k!='horizontal_floor_patch')

 metrics={
  'status':'R3F_CPU_FLOOR_SUPPORT_EXPERIMENT_COMPLETE',
  'scope':'CPU-only isolated research; no GPU/Hive/ComfyUI/Blender/H3/production writes',
  'inputs':{
   'ply':str(PLY),'ply_sha256':sha(PLY),
   'r3e_raw_sha256':sha(R3E/'studio11_r3e_cpu.raw.u8'),
   'r3e_filtered_sha256':sha(R3E/'studio11_r3e_cpu.filtered.u8'),
   'p3_route_sha256':sha(P3/'p3_blender_report_follow.json'),
   'p3_floor_rule_sha256':sha(P3/'p3_cpu_routes_v2.json'),
   'floor_raw_sha256':sha(OUT/'floor.raw.u8'),'nonfloor_raw_sha256':sha(OUT/'nonfloor.raw.u8')},
  'floor_classifier':{**floor_stats,'rule':{'source_z_range':list(FLOOR_Z),'abs_min_scale_axis_world_vertical_gte':NORMAL_Z_MIN,
   'min_scale_over_geomean_other_scales_lte':PLANAR_RATIO_MAX}},
  'floor_voxel_partition':{
   'original_raw':int(raw.sum()),'original_filtered':int(original.sum()),
   'floor_raw':int(floor_raw.sum()),'floor_filtered':int(floor_f.sum()),
   'nonfloor_raw':int(nonfloor_raw.sum()),'nonfloor_filtered':int(nonfloor_f.sum()),
   'floor_exclusive_filtered_voxels':int(floor_only.sum()),
   'original_filtered_after_floor_exclusion':int(obstacle_filtered.sum()),
   'overlap_floor_nonfloor_filtered':int((floor_f&nonfloor_f).sum()),
   'nonfloor_subset_of_original':bool(np.all(~nonfloor_f|original)),
   'cleanup_floor':floor_clean,'cleanup_nonfloor':nonfloor_clean},
  'route_floor_support':{'existing_169_frames':support_frames,'interpolated_max_0p05m':support_interp},
  'obstacle_retention_checks':region,
  'synthetic_classifier_guard':synthetic,
  'fill_variants':[base_fill,nonfloor_fill,subtract_fill],
  'capsule_clearance_variants':variants,
  'interpretation':[
   'A floor-support Gaussian is a geometric candidate, not semantic ground truth; the classifier requires source-space floor height, a near-vertical minimum-scale axis and strong planarity.',
   'The floor-exclusive voxel mask removes only occupancy explained by floor-candidate splats and not independently occupied by non-floor splats.',
   'The P4 chair collider and table underbody region are provisional candidate volumes, not independent ground-truth furniture meshes.',
   '169 route frames are retained for comparison, but the interpolated path samples at <=0.05 BU spacing are the denser continuous-space check.',
   'The voxel-cube capsule kernel is a conservative AABB-to-capsule test; it is stricter than testing voxel centres alone.',
   'CPU voxelization remains a reference approximation; Astra P2 found a synthetic broad-phase float32 counterexample and no GPU raw intermediate occupancy was retained.'
  ],
  'elapsed_seconds':round(time.time()-t0,3)}
 (DOC/'r3f-floor-support-metrics.json').write_text(json.dumps(metrics,indent=2)+'\n')
 (OUT/'r3f-floor-support-metrics.json').write_text(json.dumps(metrics,indent=2)+'\n')
 (DOC/'run-output.json').write_text(json.dumps({'status':metrics['status'],'elapsed_seconds':metrics['elapsed_seconds'],
  'floor_exclusive_voxels':int(floor_only.sum()),'variants':len(variants)},indent=2)+'\n')
 print(json.dumps({'status':metrics['status'],'floor_classifier':metrics['floor_classifier'],
  'voxel_partition':metrics['floor_voxel_partition'],'support_frames':{k:v for k,v in support_frames.items() if k!='per_sample_count'},
  'support_interpolated':{k:v for k,v in support_interp.items() if k!='per_sample_count'},
  'obstacle_retention':region,'fill':metrics['fill_variants'],'capsule':variants,
  'elapsed_seconds':metrics['elapsed_seconds']},indent=2))

if __name__=='__main__':main()
