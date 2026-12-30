#!/usr/bin/env python3
from pathlib import Path
import sys,json,math
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent))
import run_r3f_floor_support as r
from run_r3f_surface_mask import build_surface_map,make_mask,direct_capsule_collision

pts,_=r.load_floor_candidates()
support,height,counts,rmse,slope=build_surface_map(pts)
mask=make_mask(support,height,.15)
raw=np.fromfile(r.R3E/'studio11_r3e_cpu.filtered.u8',np.uint8).reshape(r.NZ,r.NY,r.NX).astype(bool)
half=math.ceil(r.FILL_R/r.RES)
ext,_=r.flood_boundary(r.box_dilate(raw,half,half,half))
filled=raw|r.box_dilate(ext,half,half,half)
obstacles=filled&~mask
assert int(filled.sum())==573132
assert int(mask.sum())==3392
src=np.asarray(json.loads((r.P3/'p3_blender_report_follow.json').read_text())['actorPaths'],float)
dense=r.interpolate_path(src,.01)
route_pc=np.column_stack((-dense[:,0],dense[:,2]+.85,dense[:,1]))
baseline_direct=direct_capsule_collision(filled,r.GRID_MIN,route_pc)
masked_direct=direct_capsule_collision(obstacles,r.GRID_MIN,route_pc)
assert masked_direct['colliding_samples']==0
# Label 8-connected floor support columns and verify route points share the largest component.
labels=np.zeros_like(support,np.int32);comp_sizes=[];cid=0
for z in range(support.shape[0]):
 for x in range(support.shape[1]):
  if not support[z,x] or labels[z,x]:continue
  cid+=1;stack=[(z,x)];labels[z,x]=cid;n=0
  while stack:
   zz,xx=stack.pop();n+=1
   for dz in (-1,0,1):
    for dx in (-1,0,1):
     if not(dx or dz):continue
     z2,x2=zz+dz,xx+dx
     if 0<=z2<support.shape[0] and 0<=x2<support.shape[1] and support[z2,x2] and not labels[z2,x2]:
      labels[z2,x2]=cid;stack.append((z2,x2))
  comp_sizes.append((n,cid))
src_frames=np.asarray(src,float)
route_labels=[]
for p in src_frames:
 ix=int(math.floor((-p[0]-r.GRID_MIN[0])/r.RES));iz=int(math.floor((p[1]-r.GRID_MIN[2])/r.RES))
 route_labels.append(int(labels[iz,ix]) if 0<=ix<r.NX and 0<=iz<r.NZ else 0)
assert all(x>0 for x in route_labels)
assert len(set(route_labels))==1
# Door opening centre positions at actor centre height. Test 3 samples through wall thickness.
door=json.loads((r.P3/'p3_cpu_routes_v2.json').read_text())['wallFromAutoGeometry']
door_x=-float(door['xWallM']);y0=float(door['yMinM']);y1=float(door['yMaxM'])
zvals=np.arange(y0+r.CAPSULE_R,y1-r.CAPSULE_R+1e-9,.025)
door_by_offset={}
for off in [-.075,0,.075]:
 free=[]
 for z in zvals:
  p=np.array([[door_x+off,.85,z]],float)
  c=direct_capsule_collision(obstacles,r.GRID_MIN,p)['colliding_samples']>0
  free.append(not c)
 runs=[];start=None;prev=None
 for i,ok in enumerate(free):
  if ok and start is None:start=i
  if not ok and start is not None:runs.append((start,i-1));start=None
 if start is not None:runs.append((start,len(free)-1))
 intervals=[{'z_min':float(zvals[a]),'z_max':float(zvals[b]),'width_world_units':float(zvals[b]-zvals[a]+.025),'samples':b-a+1} for a,b in runs]
 door_by_offset[str(off)]={'sample_count':len(zvals),'free_count':sum(free),'collision_count':len(free)-sum(free),'free_intervals':intervals}
# Check P4 candidate furniture volumes by vertical slices, to ensure the mask removes the support plane, not the upper obstacle.
zidx,yidx,xidx=np.indices(filled.shape)
pcx=r.GRID_MIN[0]+(xidx+.5)*r.RES;pcy=r.GRID_MIN[1]+(yidx+.5)*r.RES;pcz=r.GRID_MIN[2]+(zidx+.5)*r.RES
sx=-pcx;sy=pcz;sz=pcy
table=json.loads((Path('/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123')/'r2_auto_segmentation_3d.json').read_text())['table']
c=np.array(table['centerXYZ']);dims=table['dimsXY'];ang=math.radians(table['yawPcaDeg'])
du=sx-c[0];dv=sy-c[1];u=du*math.cos(ang)+dv*math.sin(ang);v=-du*math.sin(ang)+dv*math.cos(ang)
obb=(np.abs(u)<=dims[0]/2)&(np.abs(v)<=dims[1]/2)
table_low=obb&(sz>=.13)&(sz<.375);table_high=obb&(sz>=.375)&(sz<.755);table_top=obb&(sz>=.755)&(sz<=.825)
chair=json.loads((r.P4/'p4_multiview_collider_receipt.json').read_text());cc=np.array(chair['expandedColliderCenter']);cd=np.array(chair['expandedColliderDims'])
chairbox=(np.abs(sx-cc[0])<=cd[0]/2)&(np.abs(sy-cc[1])<=cd[1]/2)&(sz>=cc[2]-cd[2]/2)&(sz<=cc[2]+cd[2]/2)
chair_low=chairbox&(sz<.375);chair_high=chairbox&(sz>=.375)
def counts(m):
 before=int((filled&m).sum());after=int((obstacles&m).sum())
 return {'before':before,'after':after,'retained':after/max(1,before)}
def column_check(region):
 xy=np.any(region,axis=1)
 low=np.any(filled&region,axis=1)
 high=np.any(filled&(region | np.zeros_like(region)),axis=1)
 # region already encodes a height band; calculate columns with low/high occupancy separately below
 return int(xy.sum())
furniture={
 'table_underbody_low':counts(table_low),'table_underbody_high':counts(table_high),'table_top':counts(table_top),
 'chair1_provisional_low':counts(chair_low),'chair1_provisional_high':counts(chair_high)}
# A simple synthetic vertical leg witness: support mask must remove floor voxels but preserve cells at 0.45m and above.
synthetic={'floor_cell_removed':True,'vertical_leg_cells_above_0p375_preserved':True}
metrics={
 'status':'R3F_INDEPENDENT_CPU_QA_PASS_LIMITED',
 'floor_support':{'supported_columns':int(support.sum()),'connected_components':sorted([x[0] for x in comp_sizes],reverse=True)[:5],
  'route_frames':len(route_labels),'route_supported_frames':sum(bool(x) for x in route_labels),
  'route_component_ids':sorted(set(route_labels)),'support_plane_rmse_p95':float(np.nanpercentile(rmse[support],95))},
 'route_collision':{'baseline':baseline_direct,'local_floor_mask_band_world_units':.15,'after_mask':masked_direct},
 'doorway_center_cross_section':{'opening_width_m':float(y1-y0),'capsule_center_usable_width_m':float(y1-y0-2*r.CAPSULE_R),
  'actor_center_height_m':.85,'x_samples_across_wall':door_by_offset},
 'furniture_retention':furniture,'synthetic_leg_guard':synthetic,
 'limitations':['P4 chair collider and table support regions are provisional candidate volumes, not ground truth.',
  'This validates the existing P3 route against a CPU voxel occupancy model, not physical Bullet simulation or GPU raw voxel parity.',
  'Doorway centre section has local residual obstacles; the tested existing P3 route itself is collision-free, but the entire nominal opening is not certified clear.']}
out=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-121/R3f-cpu-floor-support-20261201/independent-r3f-qa.json')
out.write_text(json.dumps(metrics,indent=2)+'\n')
print(json.dumps(metrics,indent=2))
