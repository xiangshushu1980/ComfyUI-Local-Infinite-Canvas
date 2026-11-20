#!/usr/bin/env python3
"""WAR-101 CPU-only seeded GrabCut of visibly exposed near-left chair, with table exclusion.

Does not infer hidden surfaces, generate a chair, invoke GPU, or modify WAR-96.
"""
from pathlib import Path
import ast,json,hashlib,struct,time
import numpy as np
import cv2
from PIL import Image,ImageDraw
H=Path(__file__).resolve().parent
SRC=H.parents[1]/'WAR-96'/'experiment-012-dining-props/qwen_source.png'
GLB=H.parents[1]/'WAR-96'/'experiment-012-dining-props/da3_run_01/surface.glb'
OLD=H.parent/'da3-chair-mask-pose-cpu-20261120'
assert not (H/'grabcut-result.json').exists()
t0=time.perf_counter()
cv2.setNumThreads(1);cv2.setRNGSeed(101)
im=cv2.imread(str(SRC),cv2.IMREAD_COLOR);height,width=im.shape[:2]
# Parse exact prior hand-guided core polygons, used as seeded foreground scribbles.
tree=ast.parse((OLD/'run.py').read_text());POLY=None
for stmt in tree.body:
 if isinstance(stmt,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='POLY' for t in stmt.targets):
  POLY=ast.literal_eval(stmt.value)
assert POLY and width==1024 and height==576
seed=np.zeros((height,width),dtype=np.uint8)
for k,poly in POLY.items():
 if k.startswith('near_'):
  cv2.fillPoly(seed,[np.array(poly,dtype=np.int32)],255)
hard=cv2.erode(seed,np.ones((5,5),dtype=np.uint8),iterations=1)>0
# Source table 2D top surface (manual background reference). This is a separate object.
table=np.zeros((height,width),dtype=np.uint8)
table_poly=np.array([(193,270),(515,182),(807,255),(484,445)],dtype=np.int32)
cv2.fillPoly(table,[table_poly],255)
# Hard spatial bounds/known background, probabilistic band around chair visible cores.
mask=np.full((height,width),cv2.GC_BGD,dtype=np.uint8)
mask[274:576,109:385]=cv2.GC_PR_BGD
dilate=cv2.dilate(seed,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(31,31)))>0
mask[dilate]=cv2.GC_PR_FGD
mask[seed>0]=cv2.GC_PR_FGD
# Exclude obvious tabletop and re-add only hard trusted chair cores not overlapping table.
# If table polygon masks out genuine chair pixels, this is a human-guide failure mode.
table_exclusion=(table>0)&(~hard)
mask[table_exclusion]=cv2.GC_BGD
mask[hard]=cv2.GC_FGD
# Background/foreground models are learned locally from this one image, no downloaded model.
bg=np.zeros((1,65),np.float64);fg=np.zeros((1,65),np.float64)
cv2.grabCut(im,mask,(0,0,0,0),bg,fg,7,cv2.GC_INIT_WITH_MASK)
found=(mask==cv2.GC_FGD)|(mask==cv2.GC_PR_FGD)
# Keep every connected component containing trusted core; hidden pieces may be disconnected.
count,lab,stats,_=cv2.connectedComponentsWithStats(found.astype(np.uint8),8)
ids=set(int(x) for x in np.unique(lab[hard]) if x!=0)
kept=np.isin(lab,list(ids))
skipped=int(found.sum()-kept.sum())
# All original 3D points are processed locally, no DA3 inference repeated.
raw=GLB.read_bytes();l=struct.unpack_from('<I',raw,12)[0]
g=json.loads(raw[20:20+l]);off=28+l
def load(k,dim):
 a=g['accessors'][g['meshes'][0]['primitives'][0]['attributes'][k]]
 v=g['bufferViews'][a['bufferView']]
 return np.frombuffer(raw,dtype='<f4',count=a['count']*dim,offset=off+v['byteOffset']+a.get('byteOffset',0)).reshape(-1,dim).astype(float)
xyz=load('POSITION',3);uv=load('TEXCOORD_0',2)
pix=np.clip(np.rint(uv*[width,height]).astype(int),[0,0],[width-1,height-1])
selected=kept[pix[:,1],pix[:,0]]
pts=xyz[selected]
with (H/'grabcut-visible-points.ply').open('w') as fo:
 fo.write('ply\nformat ascii 1.0\nelement vertex '+str(len(pts))+'\nproperty float x\nproperty float y\nproperty float z\nend_header\n')
 for p in pts:fo.write('%.8f %.8f %.8f\n'%tuple(p))
seat_poly=POLY['near_seat']
seatmask=np.zeros((height,width),dtype=np.uint8)
cv2.fillPoly(seatmask,[np.array(seat_poly,dtype=np.int32)],255)
# The prior manual core + brown filter and new segmentation: compare same region.
rgb=cv2.cvtColor(im,cv2.COLOR_BGR2RGB).astype(np.int16)
r,gc,b=rgb[:,:,0],rgb[:,:,1],rgb[:,:,2]
wood=(r>=58)&(r<205)&(r>gc+13)&(gc>b+4)&(b<145)
before=(seatmask>0)&wood
after=(seatmask>0)&kept
oldpts=xyz[before[pix[:,1],pix[:,0]]]
newpts=xyz[after[pix[:,1],pix[:,0]]]
floor=json.loads((OLD/'result.json').read_text())['floorPlane']
normal=np.array(floor['normalDA3']);offset=float(floor['offset'])
def geom(p):
 if len(p)<20:return {'count':int(len(p))}
 _,s,vh=np.linalg.svd(p-p.mean(0),full_matrices=False)
 plane=vh[-1]
 heights=p@normal+offset
 modegrid=np.arange(.19,.32,.002)
 occ=[(np.abs(heights-h)<.006).sum() for h in modegrid]
 return {'count':int(len(p)),'planeNormalVsFloorAbsDot':float(abs(plane@normal)),
   'planeRMSDa3':float(s[-1]/len(p)**.5),
   'maxFloorParallel006':int(max(occ)),
   'maxFloorParallel006Fraction':float(max(occ)/len(p)),
   'floorHeightQ05Q50Q95Da3':np.percentile(heights,[5,50,95]).tolist()}
# Pixel diagnostics; table hard exclusion is a design constraint, not an independent accuracy metric.
out=np.asarray(Image.open(SRC).convert('RGB')).copy()
alpha=np.zeros_like(out,dtype=np.float32)
grow=kept & (seed==0);intr=kept & (seed>0)
out[grow]=(out[grow]*.50+np.array([20,255,30])*.50).astype(np.uint8)
out[intr]=(out[intr]*.6+np.array([255,235,10])*.4).astype(np.uint8)
pil=Image.fromarray(out);draw=ImageDraw.Draw(pil)
draw.line([tuple(a) for a in table_poly]+[tuple(table_poly[0])],fill=(255,70,20),width=3)
draw.text((20,15),'Green = GrabCut growth; yellow = manual core; orange = table exclusion',fill=(20,20,20),stroke_width=2,stroke_fill=(255,255,255))
pil.save(H/'grabcut-chair-overlay.png')
Image.fromarray(kept.astype('uint8')*255).save(H/'grabcut-visible-mask.png')
res={'status':'CPU_GUIDED_GRABCUT_INSTANCE_MASK_DIAGNOSTIC_NOT_AUTO_FULL_OBJECT',
 'inputImageSha256':hashlib.sha256(SRC.read_bytes()).hexdigest(),
 'inputGlbSha256':hashlib.sha256(raw).hexdigest(),
 'cv2Version':cv2.__version__,'opencvThreads':1,'iterations':7,
 'manualGuides':{'nearPartPolygons':int(sum(k.startswith('near_') for k in POLY)),
   'nearVisibleCorePixels':int((seed>0).sum()),'hardCorePixels':int(hard.sum()),
   'tableExclusionPolygon':table_poly.tolist(),'bbox':[109,274,385,576]},
 'pixelResults':{'rawGrabCutPixels':int(found.sum()),'keptChairedPixels':int(kept.sum()),
   'gainedPixelsBeyondCore':int(grow.sum()),
   'removedConnectedNoisePixels':skipped,'keptComponents':len(ids),
   'overlapHardTableInteriorPixels':int((kept & (table>0) & (~hard)).sum())},
 'pointResults':{'selectedVisibleGlbPoints':int(len(pts)),
   'seatOldWoodCore':geom(oldpts),'seatGrabCut':geom(newpts)},
 'limitations':['This is user-guided foreground seeds + explicit table exclusion, NOT independent learned semantic instance segmentation.',
    'Table overlap is zero by construction; not validation of segmentation precision.',
    'A single-view depth mesh only covers visible surfaces; missing seat/legs cannot be solved by GrabCut.',
    'Judge seat normal and source overlay before any further full chair optimization; no original Agent comparison.'],
 'wallSeconds':round(time.perf_counter()-t0,3)}
(H/'grabcut-result.json').write_text(json.dumps(res,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(res,ensure_ascii=False))
