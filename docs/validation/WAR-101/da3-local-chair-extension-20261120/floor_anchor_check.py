#!/usr/bin/env python3
"""CPU test of whether visible floor anchors can constrain local chair geometry.
Does not create final model/pose or calibrate Blender coordinates. Reads frozen source and GLB.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np, json,struct
here=Path(__file__).resolve().parent
assert not (here/'floor-anchor-result.json').exists(), 'Frozen output exists; run in a fresh isolated directory'
base=here.parents[1]/'WAR-96'/'experiment-012-dining-props'
img=Image.open(base/'qwen_source.png').convert('RGB'); w,h=img.size
data=(base/'da3_run_01/surface.glb').read_bytes()
l=struct.unpack_from('<I',data,12)[0];j=json.loads(data[20:20+l]);off=20+l+8
def read(k,n):
 a=j['accessors'][j['meshes'][0]['primitives'][0]['attributes'][k]]
 v=j['bufferViews'][a['bufferView']]
 return np.frombuffer(data,dtype='<f4',count=a['count']*n,offset=off+v['byteOffset']+a.get('byteOffset',0)).reshape(-1,n).astype(float)
p=read('POSITION',3);uv=read('TEXCOORD_0',2)
pix=np.clip(np.round(uv*[w,h]).astype(int),[0,0],[w-1,h-1])
polys=[[(869,467),(1023,516),(1023,575),(859,575)],
       [(0,562),(118,519),(162,573),(0,575)]]
mask=Image.new('1',(w,h),False);md=ImageDraw.Draw(mask)
for poly in polys: md.polygon(poly,fill=True)
m=np.asarray(mask,dtype=bool)
sel=m[pix[:,1],pix[:,0]];points=p[sel];xy=pix[sel]
# PCA followed by deterministic RANSAC; stereo/surface noise may be large
rng=np.random.default_rng(101)
best=np.zeros(len(points),dtype=bool);best_n=None;best_d=None
for _ in range(200):
 ia=rng.choice(len(points),3,replace=False);v1=points[ia[1]]-points[ia[0]];v2=points[ia[2]]-points[ia[0]]
 n=np.cross(v1,v2);length=np.linalg.norm(n)
 if length<1e-7: continue
 n/=length;d=-n@points[ia[0]]
 mask2=np.abs(points@n+d)<0.008
 if mask2.sum()>best.sum():best=mask2;best_n=n;best_d=d
q=points[best];center=q.mean(axis=0);u,s,vh=np.linalg.svd(q-center,full_matrices=False)
n=vh[-1];d=-n@center
# Extract expected chair seat polygon from prior run's result; compute seat plane independently
poly=[(212,518),(332,466),(370,522),(274,563)]
ms=Image.new('1',(w,h),False);ImageDraw.Draw(ms).polygon(poly,fill=True)
ms=np.asarray(ms,dtype=bool);rgb=np.asarray(img,dtype=int)
r,g,b=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2];wood=(r>=58)&(r<205)&(r>g+13)&(g>b+4)&(b<145)
seats=p[ms[pix[:,1],pix[:,0]] & wood[pix[:,1],pix[:,0]]]
_,_,vs=np.linalg.svd(seats-seats.mean(0),full_matrices=False);seat_n=vs[-1]
out={'status':'FLOOR_ANCHOR_DIAGNOSTIC_ONLY_NOT_POSE',
 'floorSampleCount':len(points),'ransacInlierCount':len(q),
 'floorRansacInlierFraction':float(best.mean()),
 'floorPlaneNormalDa3Camera':n.tolist(),'floorPCAPlaneRMS':float(s[-1]/len(q)**.5),
 'seatVsFloorNormalAbsDot':float(abs(n@seat_n)),
 'seatCandidateCount':len(seats),
 'caveats':['hand-picked floor polygon, possible mixed geometry; fitted plane is not independently calibrated',
            'DA3 units are not meter coordinates; floor/seat fit does not establish a complete chair pose',
            'one frame and hand-drawn regions; no automatic instance segmentation or Blender model fit']}
(here/'floor-anchor-result.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
viz=img.copy();dr=ImageDraw.Draw(viz)
for poly in polys:dr.line(poly+[poly[0]],fill=(8,240,60),width=3)
for x,y in xy[best][::max(1,len(q)//600)]:
 dr.ellipse((x-1,y-1,x+1,y+1),fill=(20,50,240))
viz.save(here/'floor-anchor-visible-geometry-overlay.png')
print(json.dumps(out,ensure_ascii=False,indent=2))
