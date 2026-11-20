#!/usr/bin/env python3
"""WAR-101 CPU-only DA3 visible-geometry feasibility audit; no full chair-pose claim."""
import hashlib, json, struct
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
here=Path(__file__).resolve().parent
base=here.parents[1]/'WAR-96'/'experiment-012-dining-props'
src=base/'qwen_source.png'; glb=base/'da3_run_01/surface.glb'
assert not (here/'result.json').exists()
img=Image.open(src).convert('RGB'); w,h=img.size
data=glb.read_bytes()
assert data[:4]==b'glTF'
jlen=struct.unpack_from('<I',data,12)[0]; g=json.loads(data[20:20+jlen])
off=20+jlen+8; a=g['accessors']; views=g['bufferViews']
attrib=g['meshes'][0]['primitives'][0]['attributes']
def get(key,n):
 t=a[attrib[key]]; v=views[t['bufferView']]
 return np.frombuffer(data,dtype='<f4',count=t['count']*n,
       offset=off+v['byteOffset']+t.get('byteOffset',0)).reshape(-1,n).astype('float64')
p=get('POSITION',3); uv=get('TEXCOORD_0',2)
assert len(p)>1000 and np.all(p[:,2]<0)
inds=np.arange(len(p)); train=inds%7!=0; test=~train
camera={}
for axis,dim in [(0,w),(1,h)]:
 t=p[:,axis]/(-p[:,2])
 k,c=np.polyfit(t[train],uv[train,axis],1)
 camera['xy'[axis]]={'focalNormalized':float(k),'principalNormalized':float(c),
  'heldOutRmsPx':float(np.sqrt(np.mean((k*t[test]+c-uv[test,axis])**2))*dim)}
def projection(v):
 return np.stack([(camera['x']['focalNormalized']*v[:,0]/(-v[:,2])+camera['x']['principalNormalized'])*w,
  (camera['y']['focalNormalized']*v[:,1]/(-v[:,2])+camera['y']['principalNormalized'])*h],axis=1)
pix=np.round(uv*np.array([w,h])).astype(int)
pix[:,0]=np.clip(pix[:,0],0,w-1);pix[:,1]=np.clip(pix[:,1],0,h-1)
poly=[(226,174),(353,143),(363,151),(369,181),(240,213),(229,188)]
m=Image.new('L',(w,h));ImageDraw.Draw(m).polygon(poly,fill=255)
roi=np.asarray(m)>0
rgb=np.asarray(img,dtype=np.int16)
r,green,blue=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2]
wood=(r>=58)&(r<205)&(r>green+13)&(green>blue+4)&(blue<145)
sel=roi[pix[:,1],pix[:,0]]&wood[pix[:,1],pix[:,0]]
q=p[sel]
if len(q)<60: raise ValueError('Insufficient chair samples '+str(len(q)))
center=q.mean(axis=0)
_,sv,axes=np.linalg.svd(q-center,full_matrices=False)
local=(q-center)@axes[:2].T
lo=np.percentile(local,5,axis=0);hi=np.percentile(local,95,axis=0)
corners=np.array([center+a*axes[0]+b*axes[1] for a,b in
                  [(lo[0],lo[1]),(hi[0],lo[1]),(hi[0],hi[1]),(lo[0],hi[1])]])
with (here/'backrail-visible-proxy.obj').open('w') as f:
 f.write('# Only a visible chair-back rail, in arbitrary DA3 coordinates, not a chair mesh\n')
 for v in corners:f.write('v %.8f %.8f %.8f\n'%tuple(v))
 f.write('f 1 2 3 4\n')
with (here/'chair-back-visible-points.ply').open('w') as f:
 f.write('ply\nformat ascii 1.0\nelement vertex %d\n'%len(q))
 f.write('property float x\nproperty float y\nproperty float z\nend_header\n')
 for v in q:f.write('%.7f %.7f %.7f\n'%tuple(v))
out=img.copy();dr=ImageDraw.Draw(out)
dr.line(poly+[poly[0]],fill=(255,0,0),width=3)
seluv=uv[sel]*[w,h]
for x,y in seluv[::max(1,len(q)//500)]:
 dr.ellipse((x-1,y-1,x+1,y+1),fill=(0,255,0))
pr=projection(corners);dr.line([tuple(v) for v in pr]+[tuple(pr[0])],fill=(0,100,255),width=3)
out.save(here/'chair-back-local-geometry-overlay.png')
sha=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
result={'status':'PARTIAL_FEASIBILITY_PASS_NOT_POSE_ALIGNMENT',
 'sourceSha256':sha(src),'glbSha256':sha(glb),'imageSize':[w,h],
 'glbVertexCount':len(p),'nativeGlbCameraNode':bool(g.get('cameras')),
 'cameraFit':camera,'chairRegion':'human polygon of far-left chair upper back rail + brown filter, NOT full chair mask',
 'selectedVisibleChairRailVertices':len(q),
 'chairRailMedianDa3XYZ':[float(x) for x in np.median(q,axis=0)],
 'chairRailRangeP05P95Da3':np.percentile(q,[5,95],axis=0).tolist(),
 'planeSingularValues':sv.tolist(),
 'proxyCornersProjectedPx':pr.tolist(),
 'limitations':['Camera fit verifies GLB internal UV/XYZ self-consistency only, not correct 3D recovery.',
 'Extracted geometry is partial visible backrail, not an independently posed complete chair.',
 'DA3 coordinates not aligned to Blender Agent room; no Agent baseline improvement measurement.',
 'Source polygon manually selected; depth/noise and unseen geometry uncertain.',
 'No Blender render, production change, new inference, GPU or cloud generation.']}
(here/'result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(result,ensure_ascii=False,indent=2))
