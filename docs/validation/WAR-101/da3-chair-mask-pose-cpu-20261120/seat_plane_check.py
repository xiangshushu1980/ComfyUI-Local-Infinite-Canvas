#!/usr/bin/env python3
"""WAR-101 CPU-only seat plane gating; preserve all original rough points for comparison."""
from pathlib import Path
import json,struct,ast,time
import numpy as np
from PIL import Image,ImageDraw
h=Path(__file__).resolve().parent
assert not (h/'seat-plane-result.json').exists()
t0=time.perf_counter()
base=h.parents[1]/'WAR-96'/'experiment-012-dining-props'
im=Image.open(base/'qwen_source.png').convert('RGB')
raw=(base/'da3_run_01/surface.glb').read_bytes();jl=struct.unpack_from('<I',raw,12)[0]
g=json.loads(raw[20:20+jl]);off=28+jl
def get(key,n):
 a=g['accessors'][g['meshes'][0]['primitives'][0]['attributes'][key]]
 v=g['bufferViews'][a['bufferView']]
 return np.frombuffer(raw,dtype='<f4',count=a['count']*n,offset=off+v['byteOffset']+a.get('byteOffset',0)).reshape(-1,n).astype(float)
P=get('POSITION',3);uv=get('TEXCOORD_0',2)
px=np.clip(np.rint(uv*np.array(im.size)).astype(int),[0,0],[im.width-1,im.height-1])
rgb=np.asarray(im,dtype=int);r,g,b=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2]
wood=(r>=58)&(r<205)&(r>g+13)&(g>b+4)&(b<145)
# Read exact frozen polygon literal from run.py without evaluating the script itself.
tree=ast.parse((h/'run.py').read_text())
polys=None
for statement in tree.body:
 if isinstance(statement,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='POLY' for t in statement.targets):
  polys=ast.literal_eval(statement.value)
assert polys
poly=polys['near_seat'];mask=Image.new('1',im.size,False)
ImageDraw.Draw(mask).polygon(poly,fill=True);ms=np.asarray(mask,dtype=bool)
sel=wood[px[:,1],px[:,0]]&ms[px[:,1],px[:,0]]
p=P[sel];q=px[sel]
j=json.loads((h/'result.json').read_text());floor=j['floorPlane']
n=np.asarray(floor['normalDA3']);d=float(floor['offset'])
heights=p@n+d
# Robust floor-PARALLEL slice based on max occupancy, not a proof that plane is the chair seat.
centers=np.arange(.19,.32,.002)
cnts=np.asarray([int(np.count_nonzero(np.abs(heights-x)<.006)) for x in centers])
idx=int(np.argmax(cnts));mode=float(centers[idx])
counts={str(t):int(np.count_nonzero(abs(heights-mode)<t)) for t in [.003,.006,.010,.015]}
# 3D unrestricted RANSAC plane: fit whatever dominant local surface occurs, test its angle to floor.
rng=np.random.default_rng(101);best=np.zeros(len(p),dtype=bool);best_n=None
for _ in range(300):
 a=p[rng.choice(len(p),3,replace=False)]
 nr=np.cross(a[1]-a[0],a[2]-a[0]); mag=np.linalg.norm(nr)
 if mag<1e-8:continue
 nr/=mag;dd=-nr@a[0]
 inl=np.abs(p@nr+dd)<.006
 if inl.sum()>best.sum():best=inl;best_n=nr
# Fraction of candidate remaining after parallel plane gating, not objective mask precision.
kept=np.abs(heights-mode)<.006
out=im.copy();draw=ImageDraw.Draw(out)
draw.line(poly+[poly[0]],fill=(255,80,10),width=3)
for (x,y),flag in zip(q[::2],kept[::2]):
 c=(20,240,65) if flag else (230,20,45)
 draw.ellipse((int(x)-1,int(y)-1,int(x)+1,int(y)+1),fill=c)
out.save(h/'seat-plane-slice-overlay.png')
j2={'status':'SEAT_PLANE_INCONSISTENT_CANDIDATE',
  'candidatePoints':int(len(p)), 'floorParallelModalHeightDA3':mode,
  'floorParallelSliceCounts':counts, 'sliceFractionAt006':float(kept.mean()),
  'unrestrictedPlaneBestInliers006':int(best.sum()),
  'unrestrictedPlaneNormalVsFloorAbsDot':float(abs(best_n@n)),
  'unrestrictedPlaneInlierFraction':float(best.mean()),
  'floorParallelHeightQ05Q50Q95':np.percentile(heights,[5,50,95]).tolist(),
  'method':'Use exact refined seat ROI wood candidates; compare floor-parallel modal band to arbitrary RANSAC plane; source-relative DA3 only.',
  'limits':['Not a new chair segmentation model','RANSAC best plane may be tilted because DA3 seat is warped or ROI mixes other wood/occlusion',
            'No physical scale or trustworthy full-seat contact derived'] ,
  'wallSeconds':round(time.perf_counter()-t0,3)}
(h/'seat-plane-result.json').write_text(json.dumps(j2,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(j2,ensure_ascii=False))
