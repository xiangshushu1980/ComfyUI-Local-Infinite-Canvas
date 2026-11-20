#!/usr/bin/env python3
"""WAR-101 CPU-only 3D-continuity seed expansion against previous GrabCut overgrowth.
Uses frozen DA3 GLB, source image, prior hand cores and GrabCut candidate; no inference.
"""
import ast,json,struct,hashlib,time
from pathlib import Path
from collections import deque
import cv2
import numpy as np
from PIL import Image,ImageDraw
H=Path(__file__).resolve().parent; ROOT=H.parents[3]
D=ROOT/'docs/validation/WAR-101'; BASE=ROOT/'docs/validation/WAR-96/experiment-012-dining-props'
PREV=D/'da3-chair-mask-pose-cpu-20261120';GRAB=D/'da3-grabcut-mask-cpu-20261120'
out=H/'result.json'
assert not out.exists()
t0=time.perf_counter();cv2.setNumThreads(1)
source=Image.open(BASE/'qwen_source.png').convert('RGB')
W,HH=source.size;raw=(BASE/'da3_run_01/surface.glb').read_bytes()
size=struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:20+size]);off=28+size
def get(k,n):
 a=g['accessors'][g['meshes'][0]['primitives'][0]['attributes'][k]]
 v=g['bufferViews'][a['bufferView']]
 return np.frombuffer(raw,dtype='<f4',count=a['count']*n,
     offset=off+v['byteOffset']+a.get('byteOffset',0)).reshape(-1,n).astype(float)
xyz=get('POSITION',3);uv=get('TEXCOORD_0',2)
iu=np.clip(np.rint(uv[:,0]*511).astype(int),0,511)
iv=np.clip(np.rint(uv[:,1]*287).astype(int),0,287)
nx,ny=512,288
grid=np.full((ny,nx,3),np.nan,dtype=float);grid[iv,iu]=xyz
valid=np.isfinite(grid[...,0])
# Reuse frozen manual polygons, no new semantic claims.
tree=ast.parse((PREV/'run.py').read_text());polys=None
for stmt in tree.body:
 if isinstance(stmt,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='POLY' for t in stmt.targets):
  polys=ast.literal_eval(stmt.value)
assert polys
core=np.zeros((HH,W),dtype=np.uint8)
for k,p in polys.items():
 if k.startswith('near_'):cv2.fillPoly(core,[np.asarray(p,np.int32)],255)
grabcut=np.asarray(Image.open(GRAB/'grabcut-visible-mask.png').convert('L'))>0
core2=cv2.resize(core,(nx,ny),interpolation=cv2.INTER_NEAREST)>0
grab2=cv2.resize(grabcut.astype('uint8'),(nx,ny),interpolation=cv2.INTER_NEAREST)>0
seed=core2&valid
# 2D image cap remains a conservative human constraint, not a new mask truth.
dist=cv2.distanceTransform((~core2).astype('uint8'),cv2.DIST_L2,cv2.DIST_MASK_PRECISE)
floor=json.loads((PREV/'result.json').read_text())['floorPlane']
floor_normal=np.array(floor['normalDA3']);floor_d=float(floor['offset'])
seat_poly=polys['near_seat'];seatmask=np.zeros((HH,W),dtype='uint8')
cv2.fillPoly(seatmask,[np.array(seat_poly,np.int32)],255)
seat2=cv2.resize(seatmask,(nx,ny),interpolation=cv2.INTER_NEAREST)>0
N=[(dy,dx) for dy in (-1,0,1) for dx in (-1,0,1) if dx!=0 or dy!=0]
def expand(threshold=0.015,cap=12):
 allowed=(grab2|core2)&valid&(dist<=cap)
 accepted=seed.copy()
 queue=deque(map(tuple,np.argwhere(seed)))
 while queue:
  y,x=queue.popleft()
  p=grid[y,x]
  for dy,dx in N:
   yy,xx=y+dy,x+dx
   if yy<0 or yy>=ny or xx<0 or xx>=nx or accepted[yy,xx] or not allowed[yy,xx]:continue
   # DA3 discontinuity / missing geometry cannot be traversed; scaled diagonal tolerance.
   if np.linalg.norm(p-grid[yy,xx])>threshold*(1.42 if (dx and dy) else 1.):continue
   accepted[yy,xx]=True;queue.append((yy,xx))
 return accepted
def seat_plane(accepted):
 s=accepted&seat2
 p=grid[s]
 if len(p)<10:return {'count':int(len(p))}
 _,sv,vt=np.linalg.svd(p-p.mean(0),full_matrices=False)
 normal=vt[-1]
 heights=p@floor_normal+floor_d
 centers=np.arange(.19,.33,.002)
 dens=int(max((np.abs(heights-h)<.006).sum() for h in centers))
 return {'count':int(len(p)),'planeVsFloorNormalAbsDot':float(abs(normal@floor_normal)),
  'heightSliceFraction':float(dens/len(p)),
  'pcaPlaneRmsDA3':float(sv[-1]/np.sqrt(len(p)))}
result={'status':'CPU_3D_CONTINUITY_DIAGNOSTIC_NOT_SEMANTIC_INSTANCE_MASK',
 'sourceSha256':hashlib.sha256((BASE/'qwen_source.png').read_bytes()).hexdigest(),
 'glbSha256':hashlib.sha256(raw).hexdigest(),
 'candidateSource':'fourth round GrabCut foreground + third round six manually labeled visible chair parts',
 'samplingGrid':[nx,ny], 'validGLBVertices':int(valid.sum()),
 'seedCellCount':int(seed.sum()),'grabcutCandidateCellCount':int(grab2.sum()),'variants':{},
 'limitations':['Distance-to-manual-seed cap is a conservative human prior, not a learned instance mask',
 '3D continuity is based on DA3 estimated depth and can split genuine chair parts / join close table pixels',
 'Outputs must be judged visually, not by point count as semantic segmentation accuracy',
 'No physical metric, hidden geometry, Blender or full chair pose optimization']}
for label,threshold,cap in [('strict',.009,8),('balanced',.015,12),('loose',.025,18)]:
 accepted=expand(threshold,cap)
 full=cv2.resize(accepted.astype('uint8'),(W,HH),interpolation=cv2.INTER_NEAREST)>0
 # Visually compare core/growth, with GrabCut original already a separate frame.
 view=np.array(source).copy()
 growth=full & (core==0)
 corevisible=full&(core>0)
 view[growth]=(view[growth]*.45+np.array([25,240,65])*.55).astype(np.uint8)
 view[corevisible]=(view[corevisible]*.55+np.array([245,210,30])*.45).astype(np.uint8)
 dst=Image.fromarray(view)
 dr=ImageDraw.Draw(dst)
 dr.text((14,14),label+'  green=3D-guided growth / yellow=manual core',
  fill=(15,15,15),stroke_width=2,stroke_fill=(255,255,255))
 dst.save(H/(label+'-depth-continuity-overlay.png'))
 res={'distance3DThresholdDA3':threshold,'maxGridDistanceFromSeed':cap,
   'gridCells':int(accepted.sum()),'expandedCellsBeyondSeed':int((accepted&~seed).sum()),
   'mappedGLBPoints':int(accepted[iv,iu].sum()),
   'seatPlane':seat_plane(accepted)}
 result['variants'][label]=res
 print(label,json.dumps(res,ensure_ascii=False),flush=True)
result['wallSeconds']=round(time.perf_counter()-t0,2)
out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print('COMPLETE',result['wallSeconds'],flush=True)
