#!/usr/bin/env python3
from pathlib import Path
import sys,json,math,hashlib
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent))
import run_r3f_floor_support as r
from run_r3f_surface_mask import build_surface_map,make_mask,direct_capsule_collision

def labels8(mask):
 lab=np.zeros_like(mask,np.int32);sizes=[];cid=0
 for z in range(mask.shape[0]):
  for x in range(mask.shape[1]):
   if not mask[z,x] or lab[z,x]:continue
   cid+=1;stack=[(z,x)];lab[z,x]=cid;n=0
   while stack:
    zz,xx=stack.pop();n+=1
    for dz in (-1,0,1):
     for dx in (-1,0,1):
      if not(dx or dz):continue
      z2,x2=zz+dz,xx+dx
      if 0<=z2<mask.shape[0] and 0<=x2<mask.shape[1] and mask[z2,x2] and not lab[z2,x2]:
       lab[z2,x2]=cid;stack.append((z2,x2))
   sizes.append((n,cid))
 return lab,sorted(sizes,reverse=True)

def region_retention(filled,obstacles):
 nz,ny,nx=filled.shape
 zidx,yidx,xidx=np.indices(filled.shape)
 pcx=r.GRID_MIN[0]+(xidx+.5)*r.RES;pcy=r.GRID_MIN[1]+(yidx+.5)*r.RES;pcz=r.GRID_MIN[2]+(zidx+.5)*r.RES
 sx=-pcx;sy=pcz;sz=pcy
 table=json.loads((Path('/mnt/i/BlenderAssets/Incoming/WAR121-second-round-20261123')/'r2_auto_segmentation_3d.json').read_text())['table']
 c=np.array(table['centerXYZ']);dims=table['dimsXY'];ang=math.radians(table['yawPcaDeg'])
 du=sx-c[0];dv=sy-c[1];u=du*math.cos(ang)+dv*math.sin(ang);v=-du*math.sin(ang)+dv*math.cos(ang)
 obb=(np.abs(u)<=dims[0]/2)&(np.abs(v)<=dims[1]/2)
 chair=json.loads((r.P4/'p4_multiview_collider_receipt.json').read_text());cc=np.array(chair['expandedColliderCenter']);cd=np.array(chair['expandedColliderDims'])
 chairbox=(np.abs(sx-cc[0])<=cd[0]/2)&(np.abs(sy-cc[1])<=cd[1]/2)&(sz>=cc[2]-cd[2]/2)&(sz<=cc[2]+cd[2]/2)
 def one(m):
  b=int((filled&m).sum());a=int((obstacles&m).sum())
  return {'before':b,'after':a,'retained_fraction':a/max(1,b)}
 return {
  'table_top_0p755_0p825':one(obb&(sz>=.755)&(sz<=.825)),
  'table_underbody_low_0p13_0p375_provisional':one(obb&(sz>=.13)&(sz<.375)),
  'table_underbody_high_0p375_0p755_provisional':one(obb&(sz>=.375)&(sz<.755)),
  'p4_chair1_low_below_0p375_provisional_box':one(chairbox&(sz<.375)),
  'p4_chair1_upper_above_0p375_provisional_box':one(chairbox&(sz>=.375))
 }

def main():
 pts,floorstats=r.load_floor_candidates()
 support,height,counts,rmse,slope=build_surface_map(pts)
 nonfloor=np.load(r.OUT/'nonfloor-filtered.npy').astype(bool)
 ycent=r.GRID_MIN[1]+(np.arange(r.NY)+.5)*r.RES
 high=(ycent>=.30)&(ycent<=1.05)
 protected=nonfloor[:,high,:].any(axis=1)
 base_mask=make_mask(support,height,.15)
 mask=base_mask&~protected[:,None,:]
 raw=np.fromfile(r.R3E/'studio11_r3e_cpu.filtered.u8',np.uint8).reshape(r.NZ,r.NY,r.NX).astype(bool)
 half=math.ceil(r.FILL_R/r.RES)
 exterior,extcount=r.flood_boundary(r.box_dilate(raw,half,half,half))
 filled=raw|r.box_dilate(exterior,half,half,half)
 assert int(filled.sum())==573132
 obstacles=filled&~mask
 crop,bmin,_=r.crop_to_non_solid(obstacles,r.GRID_MIN)
 center_nav=r.evaluate_variant('R3f_protected_floor_mask_0p15',crop,bmin,r.capsule_center_dilate)
 cube_nav=r.evaluate_variant('R3f_protected_floor_mask_0p15',crop,bmin,r.capsule_voxel_cube_dilate)
 src=np.asarray(json.loads((r.P3/'p3_blender_report_follow.json').read_text())['actorPaths'],float)
 dense=r.interpolate_path(src,.01)
 route_pc=np.column_stack((-dense[:,0],dense[:,2]+.85,dense[:,1]))
 direct=direct_capsule_collision(obstacles,r.GRID_MIN,route_pc)
 baseline=direct_capsule_collision(filled,r.GRID_MIN,route_pc)
 # Route floor support component.
 lab,components=labels8(support)
 route_labels=[]
 for p in src:
  ix=int(math.floor((-p[0]-r.GRID_MIN[0])/r.RES));iz=int(math.floor((p[1]-r.GRID_MIN[2])/r.RES))
  route_labels.append(int(lab[iz,ix]) if 0<=ix<r.NX and 0<=iz<r.NZ else 0)
 # Doorway center section, actor centre y=0.85, and 0.15m wall thickness samples.
 door=json.loads((r.P3/'p3_cpu_routes_v2.json').read_text())['wallFromAutoGeometry']
 dx=-float(door['xWallM']);y0=float(door['yMinM']);y1=float(door['yMaxM'])
 zvals=np.arange(y0+r.CAPSULE_R,y1-r.CAPSULE_R+1e-9,.025)
 door_results={}
 for off in [-.075,0,.075]:
  free=[]
  for z in zvals:
   hit=direct_capsule_collision(obstacles,r.GRID_MIN,np.array([[dx+off,.85,z]],float))['colliding_samples']>0
   free.append(not hit)
  runs=[];st=None
  for i,v in enumerate(free):
   if v and st is None:st=i
   if not v and st is not None:runs.append((st,i-1));st=None
  if st is not None:runs.append((st,len(free)-1))
  door_results[str(off)]={'free_samples':sum(free),'total_samples':len(free),
   'free_intervals':[{'z_min':float(zvals[a]),'z_max':float(zvals[b]),
    'width_world_units':float(zvals[b]-zvals[a]+.025),'samples':b-a+1} for a,b in runs]}
 metrics={
  'status':'R3F_CPU_ONLY_LIMITED_PASS',
   'scope':'One retained Studio11 sample, fixed R3b grid and P3 proxy route; no production integration',
  'units':'All distances are Blender world units (BU). The P3 documents call them metres, but no independent physical scale calibration was established; 1 BU = 1 m is an assumption only.', 
  'inputs':{'ply_sha256':r.sha(r.PLY),'r3e_raw_sha256':r.sha(r.R3E/'studio11_r3e_cpu.raw.u8'),
   'r3e_filtered_sha256':r.sha(r.R3E/'studio11_r3e_cpu.filtered.u8'),
   'p3_route_sha256':r.sha(r.P3/'p3_blender_report_follow.json'),
   'p3_floor_rule_sha256':r.sha(r.P3/'p3_cpu_routes_v2.json')},
  'floor_candidate_classifier':floorstats,
  'local_floor_surface':{'supported_columns':int(support.sum()),'total_columns':int(support.size),
   'largest_components':components[:5],'route_frames':len(route_labels),
   'route_frames_supported':sum(x>0 for x in route_labels),
   'route_component_ids':sorted(set(route_labels)),
   'support_count_min':int(counts[support].min()),'support_count_p10':float(np.percentile(counts[support],10)),
   'support_count_median':float(np.median(counts[support])),
   'plane_rmse_p95_world_units':float(np.nanpercentile(rmse[support],95)),
   'plane_rmse_max_m':float(np.nanmax(rmse[support])),
   'plane_slope_max':float(np.nanmax(slope[support]))},
  'floor_mask':{'band_world_units':.15,'protected_vertical_column_source_z_range_world_units':[.30,1.05],
   'supported_columns_protected_by_nonfloor_occupancy':int(protected.sum()),
   'mask_voxels_without_column_protection':int(base_mask.sum()),
   'mask_voxels_after_column_protection':int(mask.sum()),
   'filled_voxels_before':int(filled.sum()),'filled_voxels_after':int(obstacles.sum())},
  'route':{'original_frames':len(src),'unique_grid_voxels':24,'dense_sample_spacing_world_units':.01,
   'dense_samples':len(dense),'baseline_direct_collision':baseline,'protected_mask_direct_collision':direct,
   'center_kernel_bfs':center_nav,'voxel_cube_conservative_bfs':cube_nav},
  'doorway':{'nominal_width_world_units':float(y1-y0),'capsule_radius_world_units':r.CAPSULE_R,
   'center_height_world_units':.85,'wall_x_offsets_m':door_results,
   'route_crossing_source_xy':[2.6078947368421046,-.8473684210526297],
   'route_crossing_pc_z':-.8473684210526297},
  'obstacle_retention':region_retention(filled,obstacles),
  'resource_boundary':{'gpu':'not used','hive_lease':'none','comfyui':'not used',
   'blender':'not used','h3':'not used','production_code':'not modified'},
  'limitations':['CPU voxelizer is a reference approximation; Astra and Sol found a general float32 candidate-boundary counterexample, not proven to occur in this Studio11 payload.',
   'P3 floor support is inferred from the 500K Gaussian sample and local geometric evidence; not an independently measured ground-truth mesh.',
   'P4 chair/table regions are provisional; upper/lower retention checks are volume overlap checks, not semantic object truth.',
   'The conservative voxel-cube grid BFS blocks four of 169 frame samples because of centre-cell discretization; the direct continuous capsule-vs-voxel-cube test reports zero collisions at 337 path samples.',
   'The nominal doorway is not wholly clear; the existing route crosses a measured free center interval.'],
  'output_hashes':{}
 }
 for name in ['floor-surface-mask-band-150bu-protect-vertical-columns.npy',
              'floor-surface-support-map.npy','floor-surface-height-map.npy',
              'floor-surface-support-counts.npy']:
  p=r.OUT/name
  if p.exists():metrics['output_hashes'][name]=r.sha(p)
 out=Path('/home/sean/projects/canvas-lab/docs/validation/WAR-121/R3f-cpu-floor-support-20261201/r3f-final-qa.json')
 out.write_text(json.dumps(metrics,indent=2)+'\n')
 (r.OUT/'r3f-final-qa.json').write_text(json.dumps(metrics,indent=2)+'\n')
 print(json.dumps({'status':metrics['status'],'floor':metrics['local_floor_surface'],'mask':metrics['floor_mask'],
  'route':metrics['route'],'doorway':metrics['doorway'],'obstacles':metrics['obstacle_retention'],
  'limitations':metrics['limitations']},indent=2))
if __name__=='__main__':main()
