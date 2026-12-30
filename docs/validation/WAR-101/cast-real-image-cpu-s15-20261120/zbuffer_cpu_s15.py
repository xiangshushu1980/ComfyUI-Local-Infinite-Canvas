#!/usr/bin/env python3
"""S15a: independent CPU perspective-correct triangle z-buffer (no GPU)
against frozen Blender S14 Cycles CPU renders. Only reads S14 files.
"""
import json,math,time
from pathlib import Path
import numpy as np
from PIL import Image
HERE=Path(__file__).resolve().parent
S14=HERE.parent/'cast-blender-cpu-camera-pose-s14-20261120'
M=json.loads((S14/'blender_manifest.json').read_text())
TABLE=json.loads((HERE/'table_occluder_mesh.json').read_text())
W,H=320,240
MESH={}
for k in ('slats','panel','low'):
 m=json.loads((S14/f'mesh_{k}.json').read_text())
 MESH[k]=(np.asarray(m['vertices'],float),np.asarray(m['triangles'],int))
TBL=(np.asarray(TABLE['vertices'],float),np.asarray(TABLE['triangles'],int))
def camera_project(world,camera_matrix,fov_deg=58):
 C=np.asarray(camera_matrix,float)
 local=np.c_[world,np.ones(len(world))]@np.linalg.inv(C).T
 z=-local[:,2]
 fx=(W/2)/math.tan(math.radians(fov_deg)/2)
 x=W/2+fx*local[:,0]/z;y=H/2-fx*local[:,1]/z
 return np.c_[x,y],z
def chair_verts(kind,pose):
 v=MESH[kind][0]*pose['scale']
 a=math.radians(pose['yaw_deg']);c,s=math.cos(a),math.sin(a)
 o=np.empty_like(v);o[:,0]=c*v[:,0]-s*v[:,1]+pose['x']
 o[:,1]=s*v[:,0]+c*v[:,1]+pose['y']
 o[:,2]=v[:,2]+pose['z']
 return o
def zbuffer(world,tri,cam):
 uv,z=camera_project(world,cam)
 invz=np.zeros((H,W),np.float32)
 if (z<=0.01).any():return invz
 for a,b,c in tri:
  x0,y0=uv[a];x1,y1=uv[b];x2,y2=uv[c]
  denom=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
  if abs(denom)<1e-6:continue
  # Viewport cells are treated as pixel-centered; triangle depth uses 1/Z interpolation.
  l=max(0,int(math.floor(min(x0,x1,x2))))
  r=min(W-1,int(math.ceil(max(x0,x1,x2))))
  t=max(0,int(math.floor(min(y0,y1,y2))))
  btm=min(H-1,int(math.ceil(max(y0,y1,y2))))
  if l>r or t>btm:continue
  yy,xx=np.ogrid[t:btm+1,l:r+1];xx=xx+.5;yy=yy+.5
  u=((y1-y2)*(xx-x2)+(x2-x1)*(yy-y2))/denom
  v=((y2-y0)*(xx-x2)+(x0-x2)*(yy-y2))/denom
  w=1-u-v
  inside=(u>=-1e-6)&(v>=-1e-6)&(w>=-1e-6)
  if not inside.any():continue
  depth=u/z[a]+v/z[b]+w/z[c]
  region=invz[t:btm+1,l:r+1]
  np.maximum(region,np.where(inside,depth,0),out=region)
 return invz
def mask(name,color):
 a=np.asarray(Image.open(S14/name).convert('RGB'),np.float32)
 if color=='red':m=(a[:,:,0]>1.65*a[:,:,1])&(a[:,:,0]>1.65*a[:,:,2])&(a[:,:,0]>105)
 else:m=(a[:,:,2]>1.65*a[:,:,0])&(a[:,:,2]>1.65*a[:,:,1])&(a[:,:,2]>105)
 return np.asarray(Image.fromarray(m.astype('uint8')*255).resize((W,H),Image.Resampling.BOX))>=128
def iou(x,y):return np.count_nonzero(x&y)/max(1,np.count_nonzero(x|y))
def image_overlay(file,source,guess):
 out=np.zeros((H,W,3),np.uint8);out[:]=[238,238,238]
 out[source&guess]=[55,142,75]
 out[source&~guess]=[209,71,67]
 out[guess&~source]=[67,115,209]
 Image.fromarray(out).resize((640,480),Image.Resampling.NEAREST).save(HERE/file)
def main():
 t=time.perf_counter()
 results=[]
 for case,shape,yaw,with_table in [
  ('ref_occluded_blender_cycles_cpu.png','slats',25,True),
  ('ref_clear_blender_cycles_cpu.png','slats',25,False),
  ('ref_side_blender_cycles_cpu.png','slats',25,True),
  ('ref_negative_yaw_blender_cycles_cpu.png','slats',-35,True),
  ('ref_panel_gt_blender_cycles_cpu.png','panel',25,True)]:
  render=next(r for r in M['renders'] if r['name']==case.removesuffix('.png'))
  cam=render['camera_matrix_world']
  pose=dict(M['chair_pose_gt'],yaw_deg=yaw)
  chair_depth=zbuffer(chair_verts(shape,pose),MESH[shape][1],cam)
  tbl_depth=zbuffer(TBL[0],TBL[1],cam) if with_table else np.zeros((H,W),np.float32)
  red_pred=(chair_depth>0)&(chair_depth>tbl_depth)
  # both masks have independent Blender true visible red/blue channels.
  red_gt=mask(case,'red')
  blue_gt=mask(case,'blue')
  blue_pred=(tbl_depth>0)&(tbl_depth>chair_depth)
  result=dict(case=case,shape=shape,yaw=yaw,triangle_depth_correct=True,
      red_iou=float(iou(red_gt,red_pred)),blue_iou=float(iou(blue_gt,blue_pred)) if with_table else None,
      ref_red_pixels=int(red_gt.sum()),pred_red_pixels=int(red_pred.sum()),
      ref_blue_pixels=int(blue_gt.sum()),pred_blue_pixels=int(blue_pred.sum()))
  results.append(result)
  image_overlay('zbuf_'+case,red_gt,red_pred)
 answer=dict(kind='S15a real Blender CPU render vs independent perspective-correct NumPy triangle depth buffer',
   pixel_size=[W,H],anti_alias='threshold Blender RGB mask resized BOX; depth per pixel center',
   results=results,elapsed_cpu_s=round(time.perf_counter()-t,3),
   caveats=['Masks are low-resolution and sRGB color-thresholded (not true Blender Object IDs)',
            'CPU z-buffer covers chair and table but not floor or arbitrary scene props',
            'No inference of real image geometry; all metrics on synthesized Blender mesh GT'])
 (HERE/'zbuffer_result.json').write_text(json.dumps(answer,indent=2)+'\n')
 print('ZBUFFER_S15A',json.dumps(dict(results=results,elapsed=answer['elapsed_cpu_s']),indent=2),flush=True)
if __name__=='__main__':main()
