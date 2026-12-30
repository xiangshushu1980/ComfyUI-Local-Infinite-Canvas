#!/usr/bin/env python3
from pathlib import Path
import sys,json,math,hashlib,time
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent))
import run_r3f_floor_support as r

DOC=r.DOC;OUT=r.OUT;P3=r.P3;P4=r.P4;Ply=r.PLY
def build_surface_map(pts):
 buckets={}
 ix=np.floor((-pts[:,0]-r.GRID_MIN[0])/r.RES).astype(int)
 iz=np.floor((pts[:,1]-r.GRID_MIN[2])/r.RES).astype(int)
 for i,(x,z) in enumerate(zip(ix,iz)):
  if 0<=x<r.NX and 0<=z<r.NZ:buckets.setdefault((x,z),[]).append(i)
 support=np.zeros((r.NZ,r.NX),bool)
 height=np.full((r.NZ,r.NX),np.nan,float)
 counts=np.zeros((r.NZ,r.NX),np.uint16)
 rmse=np.full((r.NZ,r.NX),np.nan,float)
 slope=np.full((r.NZ,r.NX),np.nan,float)
 for iz0 in range(r.NZ):
  sy=r.GRID_MIN[2]+(iz0+.5)*r.RES
  for ix0 in range(r.NX):
   sx=-(r.GRID_MIN[0]+(ix0+.5)*r.RES)
   ids=[]
   for dz in range(-2,3):
    for dx in range(-2,3):
     ids.extend(buckets.get((ix0+dx,iz0+dz),[]))
   if not ids:continue
   sel=pts[np.asarray(ids,dtype=np.int32)]
   d=sel[:,:2]-np.array([sx,sy])
   ds=np.einsum('ij,ij->i',d,d)
   sel=sel[ds<=r.SUPPORT_RADIUS**2]
   counts[iz0,ix0]=len(sel)
   if len(sel)<r.SUPPORT_MIN:continue
   A=np.column_stack((sel[:,0],sel[:,1],np.ones(len(sel))))
   coeff=np.linalg.lstsq(A,sel[:,2],rcond=None)[0]
   resid=sel[:,2]-A@coeff
   e=float(np.sqrt(np.mean(resid**2)))
   sl=float(np.hypot(coeff[0],coeff[1]))
   rmse[iz0,ix0]=e;slope[iz0,ix0]=sl
   if e<=.02 and sl<=.15:
    support[iz0,ix0]=True
    height[iz0,ix0]=float(coeff[0]*sx+coeff[1]*sy+coeff[2])
 return support,height,counts,rmse,slope

def connected_components(mask):
 nz,nx=mask.shape
 seen=np.zeros_like(mask,bool);sizes=[]
 for z in range(nz):
  for x in range(nx):
   if not mask[z,x] or seen[z,x]:continue
   stack=[(z,x)];seen[z,x]=1;n=0
   while stack:
    zz,xx=stack.pop();n+=1
    for dz in (-1,0,1):
     for dx in (-1,0,1):
      if not(dx or dz):continue
      z2,x2=zz+dz,xx+dx
      if 0<=z2<nz and 0<=x2<nx and mask[z2,x2] and not seen[z2,x2]:
       seen[z2,x2]=1;stack.append((z2,x2))
   sizes.append(n)
 return sorted(sizes,reverse=True)

def make_mask(support,height,band):
 mask=np.zeros((r.NZ,r.NY,r.NX),bool)
 for iy in range(r.NY):
  srcz=r.GRID_MIN[1]+(iy+.5)*r.RES
  good=support & (np.abs(srcz-height)<=band)
  mask[:,iy,:]=good
 return mask

def direct_capsule_collision(grid,bmin,points,radius=r.CAPSULE_R,height=r.CAPSULE_H):
 cyl=height/2-radius;half=r.RES/2
 nz,ny,nx=grid.shape
 maxx=math.ceil((radius+half)/r.RES)+1
 maxy=math.ceil((cyl+radius+half)/r.RES)+1
 hits=[];total_checks=0
 for si,p in enumerate(points):
  ix=int(math.floor((p[0]-bmin[0])/r.RES))
  iy=int(math.floor((p[1]-bmin[1])/r.RES))
  iz=int(math.floor((p[2]-bmin[2])/r.RES))
  collision=None
  for z in range(max(0,iz-maxx),min(nz,iz+maxx+1)):
   cz=bmin[2]+(z+.5)*r.RES
   gz=max(abs(cz-p[2])-half,0.0)
   for y in range(max(0,iy-maxy),min(ny,iy+maxy+1)):
    cy=bmin[1]+(y+.5)*r.RES
    gy=max(abs(cy-p[1])-half-cyl,0.0)
    for x in range(max(0,ix-maxx),min(nx,ix+maxx+1)):
     if not grid[z,y,x]:continue
     cx=bmin[0]+(x+.5)*r.RES
     gx=max(abs(cx-p[0])-half,0.0)
     total_checks+=1
     d2=gx*gx+gy*gy+gz*gz
     if d2<=radius*radius+1e-12:
      collision={'sample':si,'point_pc':p.tolist(),'voxel_xyz':[x,y,z],
       'voxel_center_pc':[float(cx),float(cy),float(cz)],'distance_sq':float(d2)}
      break
    if collision:break
   if collision:break
  if collision:hits.append(collision)
 return {'samples':len(points),'colliding_samples':len(hits),'free_samples':len(points)-len(hits),
  'collision_examples':hits[:8],'occupied_voxel_tests':total_checks}

def source_region_metrics(grid,bmin,mask):
 # Region checks use world/source coordinates; report only occupancy counts.
 nz,ny,nx=grid.shape
 zidx,yidx,xidx=np.indices(grid.shape)
 pcx=bmin[0]+(xidx+.5)*r.RES;pcy=bmin[1]+(yidx+.5)*r.RES;pcz=bmin[2]+(zidx+.5)*r.RES
 sx=-pcx;sy=pcz;sz=pcy
 table=json.loads((Path('/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123')/'r2_auto_segmentation_3d.json').read_text())['table']
 c=np.array(table['centerXYZ']);dims=table['dimsXY'];ang=math.radians(table['yawPcaDeg'])
 du=sx-c[0];dv=sy-c[1];u=du*math.cos(ang)+dv*math.sin(ang);v=-du*math.sin(ang)+dv*math.cos(ang)
 obb=(np.abs(u)<=dims[0]/2)&(np.abs(v)<=dims[1]/2)
 table_top=obb&(sz>=.755)&(sz<=.825)
 table_under_low=obb&(sz>=.13)&(sz<.375)
 table_under_high=obb&(sz>=.375)&(sz<.755)
 chair=json.loads((P4/'p4_multiview_collider_receipt.json').read_text())
 cc=np.array(chair['expandedColliderCenter']);cd=np.array(chair['expandedColliderDims'])
 chairbox=(np.abs(sx-cc[0])<=cd[0]/2)&(np.abs(sy-cc[1])<=cd[1]/2)&(sz>=cc[2]-cd[2]/2)&(sz<=cc[2]+cd[2]/2)
 chair_low=chairbox&(sz<.375);chair_high=chairbox&(sz>=.375)
 def comp(m):
  before=int((grid&m).sum());after=int((grid&~mask&m).sum())
  return {'before':before,'after':after,'retained_fraction':after/max(1,before)}
 return {'table_top':comp(table_top),'table_underbody_low_0p13_0p375_candidate_region':comp(table_under_low),
  'table_underbody_high_0p375_0p755_candidate_region':comp(table_under_high),
  'p4_chair1_low_below_0p375_provisional_box':comp(chair_low),
  'p4_chair1_upper_above_0p375_provisional_box':comp(chair_high)}

def main():
 t0=time.time()
 pts,floor_stats=r.load_floor_candidates()
 support,height,counts,rmse,slope=build_surface_map(pts)
 p3=json.loads((P3/'p3_blender_report_follow.json').read_text())
 src=np.asarray(p3['actorPaths'],float)
 interp=r.interpolate_path(src,.01)
 route_pc=np.column_stack((-interp[:,0],interp[:,2]+.85,interp[:,1]))
 route_support=[]
 for p in src:
  ix=int(math.floor((-p[0]-r.GRID_MIN[0])/r.RES));iz=int(math.floor((p[1]-r.GRID_MIN[2])/r.RES))
  route_support.append(bool(0<=ix<r.NX and 0<=iz<r.NZ and support[iz,ix]))
 comp=connected_components(support)
 # Rebuild the exact R3b 1.6m fill on the original filtered occupancy.
 original=np.fromfile(r.R3E/'studio11_r3e_cpu.filtered.u8',np.uint8).reshape(r.NZ,r.NY,r.NX).astype(bool)
 half=math.ceil(r.FILL_R/r.RES)
 exterior,ext_count=r.flood_boundary(r.box_dilate(original,half,half,half))
 filled_full=original|r.box_dilate(exterior,half,half,half)
 assert int(filled_full.sum())==573132
 seed=np.asarray(r.CORRECTED_SEED_PC,float)
 variants=[]
 for band in [.15,.225,.30,.375,.45]:
  mask=make_mask(support,height,band)
  masked=filled_full&~mask
  crop,bmin,cropmeta=r.crop_to_non_solid(masked,r.GRID_MIN)
  for kernel in [r.capsule_center_dilate,r.capsule_voxel_cube_dilate]:
   nav=r.evaluate_variant(f'local_floor_plane_band_{band:.3f}',crop,bmin,kernel)
   # Direct continuous collision against the full masked volume, not grid-centre lookup.
   direct_frames=direct_capsule_collision(masked,r.GRID_MIN,np.column_stack((-src[:,0],src[:,2]+.85,src[:,1])))
   direct_dense=direct_capsule_collision(masked,r.GRID_MIN,route_pc)
   rts=json.loads((P3/'p3_cpu_routes_v2.json').read_text())
   door=rts['wallFromAutoGeometry'];dx=-float(door['xWallM']);y0=float(door['yMinM']);y1=float(door['yMaxM'])
   doorpts=np.asarray([(dx,h,y) for h in np.arange(.075,1.70,.05) for y in np.arange(y0+.025,y1,.05)],float)
   direct_door=direct_capsule_collision(masked,r.GRID_MIN,doorpts)
   variants.append({'band_world_units':band,'kernel':kernel.__name__,
    'surface_mask_voxels':int(mask.sum()),'filled_before':int(filled_full.sum()),
    'filled_after':int(masked.sum()),'removed_fraction':float(mask.sum()/filled_full.sum()),
    'crop_bounds_min_pc':bmin.tolist(),'crop_shape_zyx':list(crop.shape),
    'grid_route':nav,'direct_route_frames':direct_frames,'direct_route_dense_0p01bu':direct_dense,
    'direct_door_grid_0p05bu':direct_door,
    'obstacle_retention':source_region_metrics(filled_full,r.GRID_MIN,mask)})
  np.save(OUT/f'floor-surface-mask-band-{int(band*1000):03d}bu.npy',mask.astype(np.uint8))
 np.save(OUT/'floor-surface-support-map.npy',support.astype(np.uint8))
 np.save(OUT/'floor-surface-height-map.npy',height.astype(np.float32))
 np.save(OUT/'floor-surface-support-counts.npy',counts.astype(np.uint16))
 metrics={
  'status':'R3F_LOCAL_FLOOR_SURFACE_MASK_CPU_EXPERIMENT_COMPLETE',
  'scope':'CPU-only isolated experiment; all distances are Blender world units (BU), not physically calibrated metres; original R3e artifacts untouched',
  'inputs':{'ply_sha256':r.sha(Ply),'r3e_filtered_sha256':r.sha(r.R3E/'studio11_r3e_cpu.filtered.u8'),
   'p3_route_sha256':r.sha(P3/'p3_blender_report_follow.json')},
  'classifier':floor_stats,
  'local_surface_map':{
   'grid_columns':int(support.size),'supported_columns':int(support.sum()),
   'supported_fraction':float(support.mean()),'largest_8_connected_components':comp[:10],
   'supported_route_frames':sum(route_support),'route_frames':len(route_support),
   'support_count_min':int(counts[support].min()) if support.any() else None,
   'support_count_p10':float(np.percentile(counts[support],10)) if support.any() else None,
   'support_count_median':float(np.median(counts[support])) if support.any() else None,
   'plane_rmse_p95':float(np.nanpercentile(rmse[support],95)) if support.any() else None,
   'plane_rmse_max':float(np.nanmax(rmse[support])) if support.any() else None,
   'plane_slope_max':float(np.nanmax(slope[support])) if support.any() else None,
   'route_support_per_frame':route_support},
  'fill':{'external_fill_radius_m':r.FILL_R,'half_extent_voxels':half,'boundary_reachable_voxels':int(ext_count),
   'filled_occupied_before_mask':int(filled_full.sum()),'baseline_crop_shape_zyx':[56,32,88]},
  'variants':variants,
  'interpretation':[
   'The mask is a locally fitted Gaussian floor-support plane, not a global height-layer deletion.',
   'The slab band is swept to find the minimum floor-support thickness that removes floor collision while preserving nearby vertical obstacles.',
   'Direct route checks test the continuous capsule against occupied voxel cubes at world-space sample positions; they do not rely only on mapping route samples to voxel centres.',
   'P4 chair and table underbody volumes are provisional candidate regions, not independent ground-truth geometry.',
   'This remains a CPU reference over the R3e voxel baseline, not a proven GPU/SplatTransform intermediate parity result.'
  ],
  'elapsed_seconds':round(time.time()-t0,3)}
 (DOC/'r3f-local-floor-surface-mask-metrics.json').write_text(json.dumps(metrics,indent=2)+'\n')
 (OUT/'r3f-local-floor-surface-mask-metrics.json').write_text(json.dumps(metrics,indent=2)+'\n')
 (DOC/'surface-mask-run-output.json').write_text(json.dumps({'status':metrics['status'],'elapsed_seconds':metrics['elapsed_seconds'],
  'supported_columns':metrics['local_surface_map']['supported_columns'],'variants':len(variants)},indent=2)+'\n')
 print(json.dumps({'status':metrics['status'],'local_surface_map':{k:v for k,v in metrics['local_surface_map'].items() if k!='route_support_per_frame'},
  'variants':variants,'elapsed_seconds':metrics['elapsed_seconds']},indent=2))

if __name__=='__main__':main()
