#!/usr/bin/env python3
"""S15b: frozen Qwen/YOLO/S9 DA3-K image -> CPU candidate full-Mesh silhouettes.
All input assets read-only. 2D evidence ONLY; camera K and geometry units unknown.
Use existing scipy/cv2 installed in Eric ComfyUI venv for CPU math, no model load.
"""
from __future__ import annotations
import hashlib,json,math,time
from pathlib import Path
import numpy as np,cv2
from scipy.optimize import differential_evolution,minimize
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[4]
HERE=Path(__file__).resolve().parent
S7=ROOT/'docs/validation/WAR-101/da3-yolo-modelscope-segmentation-20261120/yolo11m-seg'
S9=ROOT/'docs/validation/WAR-101/da3-chair-yolo-spatial-pose-20261120'
S14=ROOT/'docs/validation/WAR-101/cast-blender-cpu-camera-pose-s14-20261120'
SRC=ROOT/'docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png'
S7JSON=json.loads((S7/'result.json').read_text())
S9JSON=json.loads((S9/'result.json').read_text())
assert hashlib.sha256(SRC.read_bytes()).hexdigest()==S7JSON['sourceSha256']
assert S9JSON['inputSHA256']['QwenSource']==S7JSON['sourceSha256']
assert S7JSON['size']==[1024,576]
f=4; W,H=1024//f,576//f
item=next(z for z in S7JSON['detections'] if z.get('index')==1 and z.get('maskFile')=='chair_01.png')
mask_orig=np.asarray(Image.open(S7/item['maskFile']).convert('L'))>127
table_orig=np.asarray(Image.open(S7/'dining_table_02.png').convert('L'))>127
gt=cv2.resize(mask_orig.astype('uint8'),(W,H),interpolation=cv2.INTER_NEAREST).astype(bool)
valid=~cv2.resize(table_orig.astype('uint8'),(W,H),interpolation=cv2.INTER_NEAREST).astype(bool)
gt=gt & valid
K=S9JSON['cameraDA3']; B=np.asarray(S9JSON['floorPlaneDA3']['frameBasis'])
O=np.asarray(S9JSON['floorPlaneDA3']['origin'])
s9a=S9JSON['fits']['A_mask_only']['params']
# canonical complete mesh: S14 unit size is different from original S9 assumed chair,
# so explicitly normalize approximate width/depth/height to same S9 *assumed* bounding box.
shapes={}
for kind in ('slats','panel','low'):
 m=json.loads((S14/f'mesh_{kind}.json').read_text())
 v=np.asarray(m['vertices'],float)
 v=v*np.array([.53/.86, -.52/.73,1.045/1.425])
 parts=[];i=0
 for x in m['parts']:
  parts.append(v[i:i+x['vertices']])
  i+=x['vertices']
 assert i==len(v)
 shapes[kind]=parts
def primitive_box(center,size):
 cx,cy,cz=center;dx,dy,dz=np.array(size)/2
 return np.array([(cx+x*dx,cy+y*dy,cz+z*dz)
    for x in (-1,1) for y in (-1,1) for z in (-1,1)],float)
# Exactly S9 hand-programmed complete-chair family (not new model), included as a control.
b=[]
b.append(primitive_box((0,0,.455),(.48,.48,.075)))
for x in (-.175,.175):
 for y in (-.18,.18):b.append(primitive_box((x,y,.21),(.045,.045,.42)))
for x in (-.225,.225):b.append(primitive_box((x,-.257,.735),(.045,.058,.56)))
b.append(primitive_box((0,-.258,1.01),(.53,.065,.07)))
b.append(primitive_box((0,-.258,.64),(.47,.044,.046)))
for x in (-.11,0,.11):b.append(primitive_box((x,-.258,.83),(.037,.042,.33)))
assert len(b)==12
shapes['S9_original_proxy']=b

def project(parts,p,fx_factor=1.):
 x,y,yaw,scale=p;c,s=np.cos(yaw),np.sin(yaw)
 rotation=np.array([[c,-s,0],[s,c,0],[0,0,1]])
 out=[]
 for part in parts:
  world=(part*scale)@rotation.T+np.array([x,y,0.])
  da3=world@B+O
  z=-da3[:,2]
  if z.min()<.02:return None
  uv=np.stack([(K['fx']*fx_factor*da3[:,0]/z+K['cx'])/f,
         (-K['fy']*fx_factor*da3[:,1]/z+K['cy'])/f],axis=-1)
  if not np.isfinite(uv).all() or np.max(np.abs(uv))>20000:return None
  out.append(uv)
 return out
def raster(kind,p,fx_factor=1.):
 uv=project(shapes[kind],p,fx_factor)
 if uv is None:return np.zeros((H,W),dtype=bool)
 out=np.zeros((H,W),np.uint8)
 for x in uv:
  # each Blender part (cube/rod/bevel mesh) is convex and independent;
  # its projected convex hull equals its visible silhouette when no per-part occluder depth is known.
  pts=np.rint(x).astype(np.int32)
  if len(pts)<3:continue
  hull=cv2.convexHull(pts)
  cv2.fillConvexPoly(out,hull,1)
 return out.astype(bool)&valid
calls=0
def getscore(kind,p,fac=1.):
 global calls
 calls+=1
 q=raster(kind,p,fac)
 return np.count_nonzero(q&gt)/max(1,np.count_nonzero(q|gt))
def loss(kind,p,fac=1.):
 sc=getscore(kind,p,fac)
 return 1-sc
def fit(kind,seed,fac=1.,maxiter=42):
 bounds=[(-.7,.35),(.1,1.2),(-math.pi,math.pi),(.22,.70)]
 # fixed seeded DE and budget for fair candidate comparison.
 t=time.perf_counter()
 r=differential_evolution(lambda p:loss(kind,p,fac),bounds,seed=seed,
      maxiter=maxiter,popsize=6,tol=.004,polish=False,workers=1)
 opt=minimize(lambda p:loss(kind,p,fac),r.x,method='Powell',bounds=bounds,
      options={'maxiter':65,'xtol':.0003,'ftol':.0002})
 candidates=[r.x,np.array(s9a)]
 if np.isfinite(opt.fun):candidates.append(opt.x)
 scores=[getscore(kind,p,fac) for p in candidates]
 j=int(np.argmax(scores))
 return dict(kind=kind,fx_factor=fac,iou=float(scores[j]),
    params=candidates[j].tolist(),yaw_deg=float(np.degrees(candidates[j][2])),
    scale=float(candidates[j][3]),seconds=round(time.perf_counter()-t,2),
    de_nfev=int(r.nfev),candidate_source=['DE','S9_A_pose_only','Powell'][j])
def draw_overlay(name,kind,p):
 s=np.array(Image.open(SRC).convert('RGB'))
 target=mask_orig
 pred=np.array(Image.fromarray(raster(kind,p).astype('uint8')*255).resize((1024,576),Image.Resampling.NEAREST))>127
 color=[50,175,255]
 paint=s.copy()
 paint[pred]=(paint[pred].astype(float)*.45+np.array(color)*.55).astype('uint8')
 contours,_=cv2.findContours(target.astype('uint8'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
 cv2.drawContours(paint,contours,-1,(255,205,34),2)
 Image.fromarray(paint).save(HERE/name)
def draw_dif(name,kind,p):
 src=raster(kind,p)
 a=np.zeros((H,W,3),np.uint8);a[:]=[242,242,242]
 a[src&gt]=[70,165,81]
 a[gt&~src]=[230,72,68]
 a[src&~gt]=[65,107,205]
 Image.fromarray(a).resize((1024,576),Image.Resampling.NEAREST).save(HERE/name)
def main():
 t=time.perf_counter()
 base={}
 for kind in shapes:
  base[kind]=getscore(kind,s9a)
 print('INITIAL_S9_POSE_SAME_K',base,flush=True)
 fitres={}
 for kind in ('S9_original_proxy','slats','panel','low'):
  ans=fit(kind,101,maxiter=42)
  fitres[kind]=ans
  print('FIT_CANDIDATE',kind,ans['iou'],ans['yaw_deg'],ans['seconds'],flush=True)
  draw_overlay('frozen_qwen_'+kind+'.png',kind,ans['params'])
  draw_dif('error_mask_'+kind+'.png',kind,ans['params'])
 order=sorted(fitres,key=lambda k:-fitres[k]['iou'])
 # No per-instance camera freedom in base comparison. FOV sensitivity recorded
 # using only fixed best candidate pose (not retuned: no independent true K).
 best=order[0]
 fov_sweep=[]
 for scale in (.9,1.,1.1):
  val=getscore(best,fitres[best]['params'],scale)
  fov_sweep.append(dict(fx_scale=scale,mask_iou=float(val)))
 out=dict(status='S15_FROZEN_QWEN_ONE_CHAIR_CPU_CANDIDATE_FIT',
 source_sha256=hashlib.sha256(SRC.read_bytes()).hexdigest(),
 yolo_mask_sha256=hashlib.sha256((S7/item['maskFile']).read_bytes()).hexdigest(),
 selected_instance=dict(detection_index=1,confidence=item['confidence'],
   original_mask_px=int(mask_orig.sum()),table_overlap_px=int((mask_orig&table_orig).sum()),
   scaled_target_pixels=int(gt.sum()),all_high_conf_chairs=3),
 camera_source='S9 DA3 estimated self-camera, NOT calibrated photographic camera',
 K_px=K,ground_floor_frame=S9JSON['floorPlaneDA3'],
 source_size=[1024,576],score_size=[W,H],
 same_initial_pose_scores=base,
 old_frozen_S9_A_YOLO_IoU_reported_512x288=S9JSON['fits']['A_mask_only']['YOLOVisibleMaskIoU'],
 fixed_camera_mesh_candidate_results=fitres,ranked_candidates=order,
 fixed_pose_fx_sensitivity=fov_sweep,
 timing=dict(total_s=round(time.perf_counter()-t,2),scored_calls=calls),
 limitations=[
 'Single known front-left chair only, no new chair count predicted; 3 YOLO chairs retained',
 'YOLO mask is a model prediction, not manual reference image truth',
 'DA3 intrinsic/self-camera and scale are estimates, no real photographic GT',
 'All full chair candidates are pre-made geometry hypotheses, not inferred visible geometry',
 'FOV not jointly optimized; different geometry may compensate incorrect K',
 'Source table mask barely overlaps chair_01; cannot infer actual depth ordering from that semantic mask',
 'Convex hull per independent Blender Mesh part approximates outline; no genuine scene z-buffer on Qwen photograph',
 'Same image used for candidate fit and score; no held-out real-view ground truth',
 'S9 prior uses same floor and K; difference in score or optimizer alone does not prove CAST generative benefit',
 'No ObjectGen, AlignGen, DA3, YOLO inference, GPU, cloud or production integration'])
 (HERE/'real_image_fit_result.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
 print('RESULT',json.dumps(dict(base=base,fit={k:{t:v[t] for t in ('iou','yaw_deg','scale','seconds')} for k,v in fitres.items()},
 rank=order,fx=fov_sweep,total=out['timing']),ensure_ascii=False,indent=2),flush=True)
if __name__=='__main__':main()
