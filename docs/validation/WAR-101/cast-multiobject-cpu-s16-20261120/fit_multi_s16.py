#!/usr/bin/env python3
"""WAR101 S16: 3 frozen chairs + 1 table; 4 candidate geometry models;
shared frozen S9 DA3 estimated camera. CPU-only, same-image YOLO pseudo-label.
"""
from pathlib import Path
import sys,json,hashlib,time,math
import numpy as np,cv2
from scipy.optimize import differential_evolution,minimize
from PIL import Image
P=Path(__file__).resolve().parent
S15=P.parent/'cast-real-image-cpu-s15-20261120'
sys.path.insert(0,str(S15))
import fit_qwen_s15 as f
SRC=f.SRC; D=f.S7JSON; W,H=256,144
IDS={'chair_front_right':0,'chair_front_left':1,'chair_back_left':5,'dining_table':2}
assert D['sourceSha256']==hashlib.sha256(SRC.read_bytes()).hexdigest()
det={d['index']:d for d in D['detections']}
assert sum(det[i]['className']=='chair' for i in IDS.values())==3
original=np.asarray(Image.open(SRC).convert('RGB'))
gt={}
native={}
for k,i in IDS.items():
 native[k]=np.asarray(Image.open(f.S7/det[i]['maskFile']).convert('L'))>127
 gt[k]=cv2.resize(native[k].astype(np.uint8),(W,H),interpolation=cv2.INTER_NEAREST)>0
def cube(c,dim):
 c=np.asarray(c,float);dim=np.asarray(dim,float)*.5
 return np.array([c+[x*dim[0],y*dim[1],z*dim[2]] for x in (-1,1) for y in (-1,1) for z in (-1,1)],float)
def table(style):
 p=[cube((0,0,.67),(1.54,1.,.07))]
 for x in (-.7,.7):
  for y in (-.42,.42):p.append(cube((x,y,.31),(.075,.075,.62)))
 if style=='tablecloth':p.append(cube((0,0,.54),(1.54,1.,.28)))
 return p
SHAPES={**f.shapes,'bare_table':table('bare_table'),'tablecloth':table('tablecloth')}
f.shapes=SHAPES
BOUNDS={
 'chair_front_right':[(.04,1.4),(.08,2.15),(-math.pi,math.pi),(.2,.95)],
 'chair_back_left':[(-1.3,.35),(.6,3.7),(-math.pi,math.pi),(.12,.85)],
 'dining_table':[(-.75,.75),(.35,3.),(-math.pi,math.pi),(.25,1.35)]}
def pred(shape,p,scale=1):
 uv=f.project(SHAPES[shape],p)
 arr=np.zeros((H,W),np.uint8)
 if uv is not None:
  for points in uv:
   cv2.fillConvexPoly(arr,cv2.convexHull(np.rint(points).astype(np.int32)),1)
 return arr.astype(bool)
def iou(a,b):return float((a&b).sum()/max(1,int((a|b).sum())))
def scoring(obj,shape,params):
 out=pred(shape,params)
 target=gt[obj]
 if obj.startswith('chair'):
  valid=~gt['dining_table'];out=out&valid;target=target&valid
 return iou(out,target)
def optimize(obj,shape):
 count=[0]
 def loss(p):
  count[0]+=1
  return 1-scoring(obj,shape,p)
 t=time.perf_counter()
 r=differential_evolution(loss,BOUNDS[obj],seed=1616,maxiter=62,popsize=7,tol=.003,polish=False)
 z=minimize(loss,r.x,method='Powell',bounds=BOUNDS[obj],
  options={'maxiter':80,'xtol':.0001,'ftol':.0001})
 options=[r.x]
 if np.isfinite(z.fun):options.append(z.x)
 scores=[scoring(obj,shape,p) for p in options]
 p=options[int(np.argmax(scores))]
 return dict(shape=shape,params=p.tolist(),iou256=float(max(scores)),
  yaw_deg=float(np.rad2deg(p[2])),nfev=count[0],
  elapsed_s=round(time.perf_counter()-t,3))
def native_project(shape,p):
 uv=f.project(SHAPES[shape],p)
 arr=np.zeros((576,1024),np.uint8)
 if uv is not None:
  for points in uv:
   cv2.fillConvexPoly(arr,cv2.convexHull(np.rint(points*4).astype(np.int32)),1)
 return arr.astype(bool)
def view_file(name,output_mask,gt_mask):
 color=np.asarray([40,165,238],float);bg=original.astype(float).copy()
 bg[output_mask]=bg[output_mask]*.44+color*.56
 im=np.uint8(np.clip(bg,0,255))
 edges,_=cv2.findContours(gt_mask.astype('uint8'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
 cv2.drawContours(im,edges,-1,(255,210,38),2)
 Image.fromarray(im).save(P/name)
def main():
 start=time.perf_counter()
 scores={};choice={}
 prev=json.loads((S15/'real_image_fit_result.json').read_text())
 front=prev['fixed_camera_mesh_candidate_results']['slats']
 choice['chair_front_left']=dict(shape='slats',params=front['params'],origin='S15 frozen pose not refit')
 scores['chair_front_left']={'slats':dict(shape='slats',params=front['params'],iou256=front['iou'],source='S15')}
 for obj in ('chair_front_right','chair_back_left','dining_table'):
  scores[obj]={}
  names=('bare_table','tablecloth') if obj=='dining_table' else ('S9_original_proxy','slats','panel','low')
  for kind in names:
   a=optimize(obj,kind);scores[obj][kind]=a
   print('S16_FIT',obj,kind,round(a['iou256'],4),round(a['yaw_deg'],1),a['elapsed_s'],flush=True)
  k=max(scores[obj],key=lambda k:scores[obj][k]['iou256'])
  choice[obj]=dict(shape=k,params=scores[obj][k]['params'],origin='S16 CPU YOLO mask fit')
 native_metrics={};projections={}
 for obj in IDS:
  k=choice[obj]['shape'];p=choice[obj]['params']
  pr=native_project(k,p);projections[obj]=pr
  target=native[obj]
  if obj.startswith('chair'):
   pr=pr&~native['dining_table'];target=target&~native['dining_table']
  native_metrics[obj]=dict(shape=k,iou_native_1024=float(iou(pr,target)),
   gt_mask_pixels=int(target.sum()),pred_mask_pixels=int(pr.sum()),
   rootXY_relative=[float(p[0]),float(p[1])],
   yaw_deg=float(np.rad2deg(p[2])),scale_relative=float(p[3]),
   camera_is_DA3_estimate_not_true=True)
  view_file('overlay_'+obj+'.png',pr,native[obj])
 tally=np.zeros((576,1024),np.uint8)
 for m in projections.values():tally+=m.astype('uint8')
 sheet=original.astype(float).copy()
 colors={'chair_front_right':[48,153,229],'chair_front_left':[239,132,42],
         'chair_back_left':[247,193,49],'dining_table':[61,201,119]}
 for obj,mask in projections.items():
  sel=mask&(tally==1)
  sheet[sel]=sheet[sel]*.46+np.asarray(colors[obj])*.54
 conflicted=(tally>1)
 sheet[conflicted]=sheet[conflicted]*.20+np.array([240,37,204])*.80
 Image.fromarray(np.uint8(np.clip(sheet,0,255))).save(P/'four_object_projection_conflicts_magenta.png')
 pairs=[]
 objects=list(IDS)
 for n,a in enumerate(objects):
  for b in objects[n+1:]:
   pa=np.asarray(choice[a]['params']);pb=np.asarray(choice[b]['params'])
   pairs.append(dict(a=a,b=b,distance_roots_DA3_relative=float(np.linalg.norm(pa[:2]-pb[:2])),
    projected_overlap_pixels=int((projections[a]&projections[b]).sum()),
    frozen_YOLO_mask_overlap_pixels=int((native[a]&native[b]).sum()),
    occlusion_order='UNKNOWN',physical_collision='UNKNOWN'))
 out=dict(status='S16_MULTI_OBJECT_CPU_EVIDENCE',selected=choice,scores=scores,
  native_mask_fit_metrics=native_metrics,pairwise_diagnostics=pairs,
  projected_overlap_pixels=int(conflicted.sum()),expected_source_instances={'chairs':3,'dining_table':1},
  global_camera_K_DA3_estimate=f.K,source_sha256=D['sourceSha256'],
  relative_floor_frame=f.S9JSON['floorPlaneDA3'],
  elapsed_s=round(time.perf_counter()-start,2),
  limits=['All YOLO segmentation masks are same-image prediction targets, not 3D GT',
         'Four collections are four distinct objects: 3 chairs + 1 table',
         'Only front-left reuses frozen S15 root; others independently optimize silhouette',
         'No physical collision, support, or true 3D occlusion constraints used in fitting',
         'All geometry and hidden surfaces are assumed priors, not CAST ObjectGen',
         'DA3 shared camera is estimated not calibrated; yaw, depth and scale non-unique',
         'Color magenta means unresolved independent 3D projected-mask overlap',
         'Rejected chair_06 confidence .3719 not added as fourth chair',
         'No GPU, image model inference, cloud or service changes'])
 (P/'multi_object_result.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
 print('S16_FINAL',json.dumps(dict(native={k:round(v['iou_native_1024'],4) for k,v in native_metrics.items()},
  choices={k:v['shape'] for k,v in choice.items()},overlap=out['projected_overlap_pixels'],s=out['elapsed_s']),ensure_ascii=False),flush=True)
if __name__=='__main__':main()
