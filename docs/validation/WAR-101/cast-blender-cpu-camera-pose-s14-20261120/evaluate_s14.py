#!/usr/bin/env python3
"""WAR-101 S14 real Blender mesh geometry + CPU render analysis.
Blender-produced Cycles CPU images are independent ground-truth pixel masks.
This script loads exported evaluated 3D mesh triangles and a camera matrix,
projects triangles independently, fits multiple Mesh/pose candidates by 2D IoU.
Not a learned CAST reconstruction; no GPU/ML/DA3/cloud.
"""
from __future__ import annotations
import hashlib, json, math, time
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
BASE=Path(__file__).resolve().parent
m=json.loads((BASE/'blender_manifest.json').read_text())
CAM=m['camera']
W=320;H=240;TRUE_FOV=CAM['fov_x_deg']
GT=m['chair_pose_gt']
CAM_INV=np.linalg.inv(np.asarray(CAM['matrix_world'],dtype=float))
variants={}
for kind in ('slats','panel','low'):
 a=json.loads((BASE/f'mesh_{kind}.json').read_text())
 variants[kind]=(np.asarray(a['vertices'],dtype=float),np.asarray(a['triangles'],dtype=np.int32))

def get_masks(name):
 im=Image.open(BASE/name).convert('RGB')
 ar=np.asarray(im,dtype=np.float32)
 # Include only color-coded red chair or blue occluder, independent of source box coords.
 red=(ar[:,:,0]>ar[:,:,1]*1.65)&(ar[:,:,0]>ar[:,:,2]*1.65)&(ar[:,:,0]>105)
 blue=(ar[:,:,2]>ar[:,:,0]*1.65)&(ar[:,:,2]>ar[:,:,1]*1.65)&(ar[:,:,2]>105)
 # Downsample binary mask; pixel bin >50% occupancy.
 def half(x):
  arr=np.asarray(Image.fromarray((x.astype(np.uint8)*255)).resize((W,H),Image.Resampling.BOX))
  return arr>=128
 return half(red),half(blue)
TARGET_OCC,OCCLUDER=get_masks('ref_occluded_blender_cycles_cpu.png')
TARGET_CLEAR,NO_OCCLUDER=get_masks('ref_clear_blender_cycles_cpu.png')
assert TARGET_OCC.sum()>500 and TARGET_CLEAR.sum()>500 and OCCLUDER.sum()>100

def transform(kind,pose):
 verts=variants[kind][0]*pose['scale']
 c,s=np.cos(np.radians(pose['yaw_deg'])),np.sin(np.radians(pose['yaw_deg']))
 xyz=np.empty_like(verts)
 xyz[:,0]=verts[:,0]*c-verts[:,1]*s+pose['x']
 xyz[:,1]=verts[:,0]*s+verts[:,1]*c+pose['y']
 xyz[:,2]=verts[:,2]+pose.get('z',0)  # scale already included
 return xyz

def projection(kind,pose,fov):
 verts=transform(kind,pose)
 # Camera coords = inverse(camera.matrix_world) @ homogeneous vertices.
 local=(np.c_[verts,np.ones(len(verts))]@CAM_INV.T)[:,:3]
 depth=-local[:,2]
 if depth.min()<=.02:return None
 fx=(W/2)/math.tan(math.radians(fov)/2)
 uv=np.empty((len(verts),2),dtype=float)
 uv[:,0]=W/2+fx*local[:,0]/depth
 uv[:,1]=H/2-fx*local[:,1]/depth
 return uv

def raster(kind,pose,fov):
 uv=projection(kind,pose,fov)
 if uv is None:return np.zeros((H,W),dtype=bool)
 im=Image.new('1',(W,H),0);d=ImageDraw.Draw(im)
 for i,j,k in variants[kind][1]:
  tri=[(float(uv[q,0]),float(uv[q,1])) for q in (i,j,k)]
  d.polygon(tri,fill=1)
 return np.asarray(im).astype(bool)

def mask_and_score(kind,pose,fov,mode='occluded'):
 a=raster(kind,pose,fov)
 if mode=='occluded': return a & ~OCCLUDER
 return a
def iou(a,b):
 return float(np.count_nonzero(a&b)/max(1,np.count_nonzero(a|b)))
counter=0
def score(kind,pose,fov,mode='occluded'):
 global counter
 counter+=1
 target=TARGET_OCC if mode=='occluded' else TARGET_CLEAR
 return iou(target,mask_and_score(kind,pose,fov,mode))

def overlay(name,actual,pred):
 a=np.empty((H,W,3),dtype=np.uint8);a[:]=[238,240,244]
 a[actual & pred]=[47,145,77]
 a[actual & ~pred]=[210,68,69]
 a[pred & ~actual]=[68,100,209]
 Image.fromarray(a).resize((640,480),Image.Resampling.NEAREST).save(BASE/name)

def fit(kind,fov,start,mode='occluded',levels=4):
 p=dict(start);best=score(kind,p,fov,mode)
 # Same fixed budget across shape candidates.
 for level in range(levels):
  steps={'x':.22*(.5**level),'y':.32*(.5**level),'yaw_deg':22*(.5**level),'scale':.14*(.5**level)}
  for sweep in range(6):
   changed=False
   for key,step in steps.items():
    for sign in [-1,1]:
     q=dict(p);q[key]+=sign*step
     if not (-1.2<=q['x']<=1.0 and -1<=q['y']<=1.5 and -110<=q['yaw_deg']<=110 and .65<=q['scale']<=1.5):continue
     val=score(kind,q,fov,mode)
     if val>best+1e-7:best,p=val,q;changed=True
   if not changed:break
 return p,best

start_pose=dict(x=-.18,y=.82,z=0.,yaw_deg=-8.,scale=.90)
def fit_multistart(kind,fov,mode='occluded'):
 best=None
 for yaw in (-60,0,60):
  for y0 in (-0.50,0.20,1.00):
   start=dict(start_pose,y=y0,yaw_deg=yaw)
   r=fit(kind,fov,start,mode)
   if best is None or r[1]>best[1]:best=r
 return best

def pose_error(p):
 return dict(x_abs=abs(p['x']-GT['x']),y_abs=abs(p['y']-GT['y']),
             yaw_abs_deg=abs(p['yaw_deg']-GT['yaw_deg']),
             scale_abs=abs(p['scale']-GT['scale']))

def run():
 global TARGET_OCC,OCCLUDER,CAM_INV
 t=time.perf_counter()
 true_model_consistency={}
 # Gate: known input Blender render must align to independently projected
 # Blender evaluated triangle mesh; if not, no pose claims.
 for mode,target in [('occluded',TARGET_OCC),('clear',TARGET_CLEAR)]:
  pred=mask_and_score('slats',GT,TRUE_FOV,mode)
  consistency=iou(target,pred)
  true_model_consistency[mode]=dict(iou=consistency,ref_pixels=int(target.sum()),
     candidate_pixels=int(pred.sum()),occluder_pixels=int(OCCLUDER.sum()) if mode=='occluded' else 0)
  overlay('audit_GT_'+mode+'.png',target,pred)
 # From actual Blender source K and fixed 3D geometry: only focal length changes.
 camera_sweep=[]
 for fov in (46.,52.,58.,64.,70.):
  val=score('slats',GT,fov,'occluded')
  camera_sweep.append(dict(fov_deg=fov,blender_mask_iou=val))
  overlay('fov_%02d.png'%int(fov),TARGET_OCC,mask_and_score('slats',GT,fov))
 shape_sweep=[]
 for mode in ('occluded','clear'):
  for kind in ('slats','panel','low'):
   val=score(kind,GT,TRUE_FOV,mode)
   shape_sweep.append(dict(visibility=mode,kind=kind,at_GT_pose_iou=val))
   target=TARGET_OCC if mode=='occluded' else TARGET_CLEAR
   overlay('shape_%s_%s.png'%(kind,mode),target,mask_and_score(kind,GT,TRUE_FOV,mode))
 camera_pose=[]
 for fov in (46.,58.,70.):
  pose,val=fit_multistart('slats',fov,'occluded')
  camera_pose.append(dict(fov_deg=fov,shape='slats',fit_iou=val,pose=pose,gt_errors=pose_error(pose)))
  overlay('pose_fit_fov_%02d.png'%int(fov),TARGET_OCC,mask_and_score('slats',pose,fov))
 # Fair shape comparison at fixed true K, same start and optimization budget.
 # use same optimized bad panel starting pose for all alternatives.
 wrong_init,wrong_init_iou=fit_multistart('panel',TRUE_FOV,'occluded')
 bad_pose,bad_score=fit('panel',TRUE_FOV,wrong_init,levels=4)
 oracle_pose,oracle_score=fit('slats',TRUE_FOV,wrong_init,levels=4)
 other_pose,other_score=fit('low',TRUE_FOV,wrong_init,levels=4)
 alt=dict(wrong_init);prev=None;trace=[];best_kind='panel'
 for k in range(4):
  scores={kind:score(kind,alt,TRUE_FOV) for kind in variants}
  best_kind=max(scores,key=scores.get)
  alt,fit_score=fit(best_kind,TRUE_FOV,alt,levels=4)
  trace.append(dict(round=k+1,before_fit_scores=scores,selected=best_kind,fit_iou=fit_score,
                    pose=alt,gt_errors=pose_error(alt)))
  if prev is not None and best_kind==prev and abs(fit_score-trace[-2]['fit_iou'])<.001:break
  prev=best_kind
 for tag,kind,p in [('fixed_wrong','panel',bad_pose),('true_oracle','slats',oracle_pose),
                    ('alternating',best_kind,alt)]:
  overlay('fair_'+tag+'.png',TARGET_OCC,mask_and_score(kind,p,TRUE_FOV))

 # Held-out real Blender side-view rendering: score pose/shape recovered from
 # the original camera WITHOUT using this second camera for fitting.
 original_inv=CAM_INV.copy()
 side_r=next(r for r in m['renders'] if r['name']=='ref_side_blender_cycles_cpu')
 TARGET_SIDE,SIDE_BLUE=get_masks('ref_side_blender_cycles_cpu.png')
 CAM_INV=np.linalg.inv(np.asarray(side_r['camera_matrix_world'],dtype=float))
 side_holdout={}
 for name,kind,p in [('gt','slats',GT),('wrong_panel','panel',bad_pose),
                      ('true_oracle','slats',oracle_pose),('alternating',best_kind,alt)]:
  mask=raster(kind,p,TRUE_FOV)&~SIDE_BLUE
  side_holdout[name]=dict(iou=iou(TARGET_SIDE,mask),
        mask_pixels=int(mask.sum()))
  overlay('side_holdout_'+name+'.png',TARGET_SIDE,mask)
 CAM_INV=original_inv

 # Two more independently Blender-rendered GT cases: changed yaw and changed
 # true Mesh shape; use the same mesh, camera, mask pipeline, pose optimizer.
 cross_cases=[]
 original_target=TARGET_OCC.copy()
 original_occ=OCCLUDER.copy()
 for label,image,shape,yaw in [
      ('negative_yaw','ref_negative_yaw_blender_cycles_cpu.png','slats',-35.),
      ('panel_true_shape','ref_panel_gt_blender_cycles_cpu.png','panel',25.)]:
  TARGET_OCC,OCCLUDER=get_masks(image)
  this_gt=dict(GT,yaw_deg=yaw)
  gate=score(shape,this_gt,TRUE_FOV)
  candidates={}
  for kind in ('slats','panel','low'):
   pose,fit_iou=fit_multistart(kind,TRUE_FOV,'occluded')
   candidates[kind]=dict(mask_iou=fit_iou,pose=pose,
       gt_errors=dict(x_abs=abs(pose['x']-GT['x']),y_abs=abs(pose['y']-GT['y']),
         yaw_abs_deg=abs(pose['yaw_deg']-yaw),scale_abs=abs(pose['scale']-GT['scale'])))
   overlay('cross_'+label+'_'+kind+'.png',TARGET_OCC,mask_and_score(kind,pose,TRUE_FOV))
  cross_cases.append(dict(case=label,true_shape=shape,true_yaw_deg=yaw,
     gt_mesh_projection_iou=gate,occluder_pixels=int(OCCLUDER.sum()),
     ref_pixels=int(TARGET_OCC.sum()),fit_candidates=candidates,
     best_shape=max(candidates,key=lambda k:candidates[k]['mask_iou'])))
 TARGET_OCC=original_target;OCCLUDER=original_occ
 # Check analytic K against saved Blender projection coordinates.
 K=np.asarray(CAM['Kpx']);max_proj_dev=0
 for mark in CAM['point_projection']:
  pt=np.asarray([*mark['world'],1.])
  v=CAM_INV@pt
  u=K[0,0]*v[0]/(-v[2])+K[0,2]
  y=K[1,2]-K[1,1]*v[1]/(-v[2])
  max_proj_dev=max(max_proj_dev,abs(u-mark['blender_u']),abs(y-mark['blender_v']))
 result=dict(experiment='WAR-101 S14 Blender 5.2.3 Cycles CPU actual Mesh GT, independent numpy/Pillow projection',
    valid_scope='synthetic 3D known ground truth only; real Qwen image and official CAST not run',
    blender_scene='S14_camera_mesh_gt.blend',
    fov_truth_deg=TRUE_FOV,gt_pose=GT,camera_px_K=CAM['Kpx'],image_render_size=[CAM['W'],CAM['H']],
    fit_size=[W,H],validation=dict(max_K_projection_error_pixels=float(max_proj_dev),
      true_mesh_blender_mask_IoU=true_model_consistency,
      gate_iou_threshold=.90,passed=min(x['iou'] for x in true_model_consistency.values())>=.90),
    side_view_heldout=side_holdout,cross_cases=cross_cases,
    camera_fixed_pose=camera_sweep,
    geometry_fixed_pose=shape_sweep,
    camera_pose_refit=camera_pose,
    fair_start_pose=wrong_init,wrong_initial_fit=wrong_init_iou,
    fair_candidates=dict(wrong_panel=dict(iou=bad_score,pose=bad_pose,gt_errors=pose_error(bad_pose)),
       true_slats_oracle=dict(iou=oracle_score,pose=oracle_pose,gt_errors=pose_error(oracle_pose)),
       low_shape=dict(iou=other_score,pose=other_pose,gt_errors=pose_error(other_pose)),
       alternating=dict(iou=trace[-1]['fit_iou'],kind=best_kind,pose=alt,gt_errors=pose_error(alt))),
    alternation_trace=trace,
    counter=dict(objective_evaluations=counter,elapsed_cpu_s=round(time.perf_counter()-t,3)),
    limitations=['Meshes were modeled in Blender and rendered via Cycles CPU, not naturally scanned assets',
       'Independent projected mask uses Pillow polygon union (no z-buffer) and fixed Blender occluder mask for occluded frame',
       'Ground truth camera and pose are known only because scene was constructed',
       'Optimized image mask IoU does not imply unique 3D shape/yaw/metric scale',
       'No external depth, MoGe, DA3, YOLO or trained CAST ObjectGen/AlignGen',
       'No material realism, photometric consistency, multi-view recovery or contact SDF tested'])
 (BASE/'result.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
 print('SUMMARY',json.dumps(dict(validation=result['validation'],camera=camera_sweep,shapes=shape_sweep,
    fov_fit=[{k:a[k] for k in ('fov_deg','fit_iou','gt_errors')} for a in camera_pose],
    side_holdout=side_holdout,
    cross_cases=[dict(case=c['case'],gt_iou=c['gt_mesh_projection_iou'],best_shape=c['best_shape'],
        candidate_ious={k:round(v['mask_iou'],3) for k,v in c['fit_candidates'].items()}) for c in cross_cases],
    fair={k:round(v['iou'],4) for k,v in result['fair_candidates'].items()},
    alternation=[{'selected':r['selected'],'iou':r['fit_iou']} for r in trace],
    counters=result['counter']),indent=2,ensure_ascii=False),flush=True)
if __name__=='__main__':run()
