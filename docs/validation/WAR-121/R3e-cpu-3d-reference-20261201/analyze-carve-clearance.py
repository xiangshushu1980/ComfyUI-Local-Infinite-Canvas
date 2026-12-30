from pathlib import Path
from collections import deque
import numpy as np, json, math, time
RES=.15; NX,NY,NZ=112,64,84
GRID_MIN=np.array([-9.6,-4.2,-6.0])
DOC=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-121/R3e-cpu-3d-reference-20261201')
OUT=Path('/mnt/i/BlenderAssets/Incoming/WAR121-R3e-cpu-3d-reference-20261201')
a=np.fromfile(OUT/'studio11_r3e_cpu.filtered.u8',np.uint8).reshape(NZ,NY,NX).astype(bool)

def dilate_axis(a,r,axis):
 if r<=0:return a.copy()
 pads=[(0,0)]*3;pads[axis]=(r,r)
 p=np.pad(a.astype(np.uint8),pads)
 cs=np.cumsum(p,axis=axis,dtype=np.int32)
 sh=list(cs.shape);sh[axis]=1
 cs0=np.concatenate([np.zeros(sh,np.int32),cs],axis=axis)
 hi=[slice(None)]*3;lo=[slice(None)]*3
 hi[axis]=slice(2*r+1,None);lo[axis]=slice(None,-(2*r+1))
 return (cs0[tuple(hi)]-cs0[tuple(lo)])>0
def box_dilate(a,rx,ry,rz):
 return dilate_axis(dilate_axis(dilate_axis(a,rx,2),ry,1),rz,0)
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
 return vis.reshape(blocked.shape)
def crop_fill(grid):
 nbz,nby,nbx=NZ//4,NY//4,NX//4
 b=grid.reshape(nbz,4,nby,4,nbx,4).transpose(0,2,4,1,3,5)
 allv=b.all(axis=(3,4,5)); coords=np.argwhere(~allv)
 lo=coords.min(axis=0);hi=coords.max(axis=0)+1
 lo=np.maximum(0,lo-1);hi=np.minimum([nbz,nby,nbx],hi+1)
 z0,y0,x0=lo;z1,y1,x1=hi
 mn=GRID_MIN+np.array([x0,y0,z0])*.6
 return grid[z0*4:z1*4,y0*4:y1*4,x0*4:x1*4].copy(),mn
# Reconstruct R3b fill (actual external-fill 1.6m).
r=math.ceil(1.6/RES)
ext=flood_boundary(box_dilate(a,r,r,r))
filled0=a|box_dilate(ext,r,r,r)
filled,bmin=crop_fill(filled0)
nz,ny,nx=filled.shape
route=np.asarray(json.load(open('/mnt/i/BlenderAssets/Incoming/WAR121-P3-20261123/p3_blender_report_follow.json'))['actorPaths'],float)
if np.median(route[:,2])<.4: zcent=route[:,2]+.85
else:zcent=route[:,2]
route_pc=np.column_stack((-route[:,0],zcent,route[:,1]))
routes=json.load(open('/mnt/i/BlenderAssets/Incoming/WAR121-P3-20261123/p3_cpu_routes_v2.json'))
door=routes['wallFromAutoGeometry'];dx=-float(door['xWallM']);y0=float(door['yMinM']);y1=float(door['yMaxM'])
door_points=[(dx,z,y) for z in np.arange(.075,1.70,RES) for y in np.arange(y0+RES/2,y1,RES)]
def idx(p):
 return tuple(int(math.floor((float(p[i])-bmin[i])/RES)) for i in range(3))
def counts(blocked):
 free_route=0;inside_route=0
 for p in route_pc:
  x,y,z=idx(p)
  if 0<=x<nx and 0<=y<ny and 0<=z<nz:
   inside_route+=1
   if not blocked[z,y,x]:free_route+=1
 door_free=door_inside=0
 for p in door_points:
  x,y,z=idx(p)
  if 0<=x<nx and 0<=y<ny and 0<=z<nz:
   door_inside+=1
   if not blocked[z,y,x]:door_free+=1
 return {'route_free':free_route,'route_inside':inside_route,'door_free':door_free,'door_inside':door_inside}
def disk_dilate_xz(a,radius):
 maxr=math.ceil(radius/RES)
 out=np.zeros_like(a,bool)
 for dz in range(-maxr,maxr+1):
  for dx in range(-maxr,maxr+1):
   if (dx*RES)**2+(dz*RES)**2>radius**2+1e-9:continue
   srcz=slice(max(0,-dz),min(a.shape[0],a.shape[0]-dz))
   dstz=slice(max(0,dz),min(a.shape[0],a.shape[0]+dz))
   srcx=slice(max(0,-dx),min(a.shape[2],a.shape[2]-dx))
   dstx=slice(max(0,dx),min(a.shape[2],a.shape[2]+dx))
   out[dstz,:,dstx]|=a[srcz,:,srcx]
 return out
def capsule_kernel_dilate(a,radius,height):
 # Exact capsule on voxel-centre offsets: cylinder half-length = height/2 - radius.
 cyl=height/2-radius
 maxy=math.ceil((cyl+radius)/RES)
 maxx=math.ceil(radius/RES)
 out=np.zeros_like(a,bool)
 nz,ny,nx=a.shape
 for dy in range(-maxy,maxy+1):
  yex=max(abs(dy)*RES-cyl,0.0)
  for dz in range(-maxx,maxx+1):
   for dx in range(-maxx,maxx+1):
    if (dx*RES)**2+(dz*RES)**2+yex*yex>radius*radius+1e-9:continue
    srcz=slice(max(0,-dz),min(nz,nz-dz));dstz=slice(max(0,dz),min(nz,nz+dz))
    srcy=slice(max(0,-dy),min(ny,ny-dy));dsty=slice(max(0,dy),min(ny,ny+dy))
    srcx=slice(max(0,-dx),min(nx,nx-dx));dstx=slice(max(0,dx),min(nx,nx+dx))
    out[dstz,dsty,dstx]|=a[srcz,srcy,srcx]
 return out
variants={}
variants['no_clearance']=filled.copy()
variants['horizontal_box_only_rx2_ry0_rz2']=box_dilate(filled,2,0,2)
variants['vertical_only_rx0_ry6_rz0']=box_dilate(filled,0,6,0)
variants['full_box_rx2_ry6_rz2']=box_dilate(filled,2,6,2)
variants['horizontal_disk_0.28m_plus_vertical_box6']=dilate_axis(disk_dilate_xz(filled,.28),6,1)
variants['true_capsule_r0.28_h1.70']=capsule_kernel_dilate(filled,.28,1.70)
variants['box_y5']=box_dilate(filled,2,5,2)
variants['box_y4']=box_dilate(filled,2,4,2)
# Remove the floor-support layer as a diagnostic only.
floor_idx=int(math.floor((0.0-GRID_MIN[1])/RES))-int(math.floor((bmin[1]-GRID_MIN[1])/RES))
floor_stats={}
for yi in range(ny):
 floor_stats[str(yi)]=int(filled[:,yi,:].sum())
for k in [floor_idx-1,floor_idx,floor_idx+1]:
 if 0<=k<ny:
  nofloor=filled.copy(); nofloor[:,k,:]=False
  variants[f'full_box_excluding_floor_layer_{k}']=box_dilate(nofloor,2,6,2)
nofloorband=filled.copy()
nofloorband[:,max(0,floor_idx-1):min(ny,floor_idx+2),:]=False
variants['full_box_excluding_floor_support_band_3_layers']=box_dilate(nofloorband,2,6,2)
variants['horizontal_disk_vertical6_excluding_floor_support_band']=dilate_axis(disk_dilate_xz(nofloorband,.28),6,1)
variants['true_capsule_excluding_floor_support_band']=capsule_kernel_dilate(nofloorband,.28,1.70)
# Height sweep: shift actor centre but preserve the actual blocked grid.
height_sweep={}
for h in [0.75,0.85,0.95,1.00,1.10,1.20,1.30,1.40]:
 pts=np.column_stack((-route[:,0],np.full(len(route),h),route[:,1]))
 n=0
 blocked=variants['full_box_rx2_ry6_rz2']
 for p in pts:
  x,y,z=idx(p)
  if 0<=x<nx and 0<=y<ny and 0<=z<nz and not blocked[z,y,x]:n+=1
 height_sweep[str(h)]=n
results={k:counts(v) for k,v in variants.items()}

def snap_nearest(blocked,seed,maxr=12):
 sx,sy,sz=idx(seed)
 if not (0<=sx<nx and 0<=sy<ny and 0<=sz<nz):return None,None
 if not blocked[sz,sy,sx]:return (sx,sy,sz),0
 for r in range(1,maxr+1):
  for dz in range(-r,r+1):
   for dy in range(-r,r+1):
    for dx in range(-r,r+1):
     if abs(dx)!=r and abs(dy)!=r and abs(dz)!=r:continue
     x,y,z=sx+dx,sy+dy,sz+dz
     if 0<=x<nx and 0<=y<ny and 0<=z<nz and not blocked[z,y,x]:return (x,y,z),r
 return None,None

def bfs_local(blocked,seed_idx):
 free=~blocked;vis=np.zeros_like(free,bool)
 sx,sy,sz=seed_idx
 q=np.empty(free.size,np.int32);head=tail=0
 if not (0<=sx<nx and 0<=sy<ny and 0<=sz<nz) or not free[sz,sy,sx]:return vis,0
 q[tail]=sx+nx*(sy+ny*sz);tail+=1;vis[sz,sy,sx]=1
 plane=nx*ny
 while head<tail:
  i=int(q[head]);head+=1;z=i//plane;rem=i-z*plane;y=rem//nx;x=rem-y*nx
  if x>0 and free[z,y,x-1] and not vis[z,y,x-1]:vis[z,y,x-1]=1;q[tail]=i-1;tail+=1
  if x<nx-1 and free[z,y,x+1] and not vis[z,y,x+1]:vis[z,y,x+1]=1;q[tail]=i+1;tail+=1
  if y>0 and free[z,y-1,x] and not vis[z,y-1,x]:vis[z,y-1,x]=1;q[tail]=i-nx;tail+=1
  if y<ny-1 and free[z,y+1,x] and not vis[z,y+1,x]:vis[z,y+1,x]=1;q[tail]=i+nx;tail+=1
  if z>0 and free[z-1,y,x] and not vis[z-1,y,x]:vis[z-1,y,x]=1;q[tail]=i-plane;tail+=1
  if z<nz-1 and free[z+1,y,x] and not vis[z+1,y,x]:vis[z+1,y,x]=1;q[tail]=i+plane;tail+=1
 return vis,tail

connectivity={}
for label,seed in [('actual_R3b_seed',(0.1,.85,.6)),('corrected_P3_seed',(-.1,.85,-.6))]:
 blocked=variants['true_capsule_excluding_floor_support_band']
 snap,shell=snap_nearest(blocked,seed)
 if snap is None:
  connectivity[label]={'snap':None}
  continue
 vis,nvis=bfs_local(blocked,snap)
 route_reach=0
 for p0 in route_pc:
  x,y,z=idx(p0)
  if 0<=x<nx and 0<=y<ny and 0<=z<nz and vis[z,y,x]:route_reach+=1
 door_reach=0
 for p0 in door_points:
  x,y,z=idx(p0)
  if 0<=x<nx and 0<=y<ny and 0<=z<nz and vis[z,y,x]:door_reach+=1
 connectivity[label]={'seed_pc':list(seed),'snap_local_xyz':list(snap),'snap_pc_xyz':[float(bmin[0]+(snap[0]+.5)*RES),float(bmin[1]+(snap[1]+.5)*RES),float(bmin[2]+(snap[2]+.5)*RES)],
  'snap_shell_voxels':shell,'reachable_free_voxels':nvis,'route_reachable':route_reach,'route_total':len(route_pc),'door_reachable':door_reach,'door_total':len(door_points)}

# Seed snap positions for actual and corrected PC seeds with full box.
blocked=variants['full_box_rx2_ry6_rz2']
def seed_snap(seed):
 ix,iy,iz=idx(seed)
 if not (0<=ix<nx and 0<=iy<ny and 0<=iz<nz):return None
 if not blocked[iz,iy,ix]:return {'index':[ix,iy,iz],'world':[float(bmin[0]+(ix+.5)*RES),float(bmin[1]+(iy+.5)*RES),float(bmin[2]+(iz+.5)*RES)],'shell':0}
 for r in range(1,13):
  for dz in range(-r,r+1):
   for dy in range(-r,r+1):
    for dx in range(-r,r+1):
     if abs(dx)!=r and abs(dy)!=r and abs(dz)!=r:continue
     x,y,z=ix+dx,iy+dy,iz+dz
     if 0<=x<nx and 0<=y<ny and 0<=z<nz and not blocked[z,y,x]:
      return {'index':[x,y,z],'world':[float(bmin[0]+(x+.5)*RES),float(bmin[1]+(y+.5)*RES),float(bmin[2]+(z+.5)*RES)],'shell':r}
 return None
result={'fill_grid_shape_zyx':list(filled.shape),'fill_grid_bounds_pc_min':bmin.tolist(),
 'fill_occupied_voxels':int(filled.sum()),'new_fill_voxels':int((filled0&~a).sum()),
 'route_actor_source_z_range':[float(route[:,2].min()),float(route[:,2].max())],
 'route_center_height_used_m':float(zcent[0]),
 'floor_grid_y_index':floor_idx,'floor_layer_occupied_counts':{k:floor_stats.get(str(k)) for k in [floor_idx-1,floor_idx,floor_idx+1]},
 'axis_clearance_results':results,'route_center_height_sweep':height_sweep,
 'floor_band_removed_true_capsule_connectivity':connectivity,
 'actual_seed_pc_snap':seed_snap((.1,.85,.6)),'correct_seed_pc_snap':seed_snap((-.1,.85,-.6)),
 'interpretation':'Diagnostic comparisons only. Removing floor layers and shifting centre height are not approved solutions.'}
(DOC/'r3e-carve-axis-clearance.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps(result,indent=2))
