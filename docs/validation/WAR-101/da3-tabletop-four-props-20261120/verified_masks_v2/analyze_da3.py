"""WAR-101 S10 / four table props: precheck DA3 3D surface against tabletop. No inference."""
import json,hashlib,struct
from pathlib import Path
import numpy as np, cv2
from PIL import Image,ImageDraw
H=Path(__file__).resolve().parent;ROOT=H.parents[4]
BASE=ROOT/"docs/validation/WAR-96/experiment-012-dining-props"
GLB=BASE/"da3_run_01/surface.glb"
S7=ROOT/"docs/validation/WAR-101/da3-yolo-modelscope-segmentation-20261120/yolo11m-seg"
Y=json.loads((S7/"result.json").read_text())
raw=GLB.read_bytes(); assert raw[:4]==b"glTF"
jsonlen=struct.unpack_from("<I",raw,12)[0];j=json.loads(raw[20:20+jsonlen]);binoff=20+jsonlen+8
g=j["meshes"][0]["primitives"][0]
def acc(i):
 a=j["accessors"][i];v=j["bufferViews"][a["bufferView"]]
 dt=np.dtype({5126:"<f4",5125:"<u4",5123:"<u2"}[a["componentType"]])
 k={"SCALAR":1,"VEC2":2,"VEC3":3}[a["type"]]
 off=binoff+v.get("byteOffset",0)+a.get("byteOffset",0)
 stride=v.get("byteStride",dt.itemsize*k)
 return np.ndarray((a["count"],k),dtype=dt,buffer=raw,offset=off,strides=(stride,dt.itemsize)).copy()
xyz=acc(g["attributes"]["POSITION"]).astype(float)
uv=acc(g["attributes"]["TEXCOORD_0"]).astype(float)
faces=acc(g["indices"]).astype(np.int32).reshape(-1,3)
u=uv[faces].mean(axis=1); pts=xyz[faces].mean(axis=1)
W,HH=1024,576
pixels=np.stack([np.clip(np.rint(u[:,0]*W).astype(int),0,W-1),
                np.clip(np.rint(u[:,1]*HH).astype(int),0,HH-1)],axis=1)
maskdef={
"napkin":{"poly":[(368,288),(386,254),(414,240),(433,232),(465,226),(486,229),(488,240),(468,272),(480,286),(470,303),(407,307),(371,297)],"detection":"manual-polygon"},
"plate":{"poly":[(493,280),(504,265),(527,256),(556,250),(591,253),(618,263),(635,279),(630,301),(618,314),(593,326),(561,332),(529,322),(506,304)],"detection":"manual-polygon"},
"fork":{"poly":[(471,281),(479,278),(488,289),(486,298),(492,305),(514,324),(552,342),(551,353),(536,347),(507,337),(484,317),(473,302)],"detection":"YOLO bbox 0.9346 + human polygon"},
"cup":{"poly":[(588,184),(604,178),(621,181),(630,189),(627,219),(624,250),(615,257),(596,255),(589,246),(587,207)],"detection":"YOLO bbox 0.9012 + human polygon"}
}
masks={}
for name,meta in maskdef.items():
 m=np.zeros((HH,W),np.uint8)
 cv2.fillPoly(m,[np.array(meta["poly"],np.int32)],1)
 masks[name]=m
top=np.zeros((HH,W),np.uint8)
cv2.fillPoly(top,[np.array([(197,285),(511,180),(798,258),(489,448),(192,340)],np.int32)],1)
for m in masks.values():top[m>0]=0
# keep mainly visually empty tabletop near central open regions.
keep=cv2.erode(top,np.ones((9,9),np.uint8),iterations=1)
sel=keep[pixels[:,1],pixels[:,0]]>0
obs=pts[sel]
print("tablept candidates",len(obs))
assert len(obs)>800
rng=np.random.default_rng(101)
# floor normal is frozen prior, check table plane in geometric RANSAC to avoid semantic overfitting.
floor=np.asarray(json.loads((ROOT/"docs/validation/WAR-101/da3-chair-mask-pose-cpu-20261120/result.json").read_text())["floorPlane"]["normalDA3"])
floor/=np.linalg.norm(floor)
trials=1600;threshold=.006
best=None
for i in range(trials):
 x=obs[rng.choice(len(obs),3,replace=False)]
 normal=np.cross(x[1]-x[0],x[2]-x[0]);norm=np.linalg.norm(normal)
 if norm<1e-9:continue
 normal/=norm
 if np.dot(normal,floor)<0:normal=-normal
 ds=np.abs((obs-x[0])@normal)
 count=(ds<threshold).sum()
 if best is None or count>best[0]:best=(int(count),normal.copy(),x[0].copy())
n=best[1];pt=best[2]
inl=np.abs((obs-pt)@n)<threshold
_,_,vv=np.linalg.svd(obs[inl]-obs[inl].mean(axis=0),full_matrices=False)
n=vv[-1]
if n@floor<0:n=-n
pt=np.mean(obs[inl],axis=0)
tableDot=float(n@floor)
def field(P):return (P-pt)@n
print("table plane",len(obs),int(inl.sum()),"normal",n.tolist(),"dot floor",tableDot)
summary={}
for name,meta in maskdef.items():
 m=masks[name];s=m[pixels[:,1],pixels[:,0]]>0
 q=pts[s]
 hg=field(q) if len(q) else np.array([])
 ys,xs=np.nonzero(m)
 # 3D coordinate medians produce camera projection
 med=np.median(q,axis=0)
 ext=np.percentile(q,[10,50,90],axis=0)
 vv={
  "maskKind":meta["detection"],"pixels":int(m.sum()),"triangles":int(s.sum()),
  "surfaceMedianXYZDA3":med.tolist(),
  "planeSignedHeightDistributionRelativeUnits":np.quantile(hg,[.1,.25,.5,.75,.9]).tolist(),
  "surfaceHeightSpreadP90P10DA3":float(np.quantile(hg,.9)-np.quantile(hg,.1)),
  "imageBBox":[int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max())],
  "imagePixelCentroid":[float(xs.mean()),float(ys.mean())],
  "medianXYZProjectedUV":[float(718.20271666*med[0]/(-med[2])+512.50097),
                          float(-719.29754*med[1]/(-med[2])+288.50174)],
  "geometryPercentilesXYZDA3":ext.tolist()
 }
 summary[name]=vv
 print(name,"surface sampled",vv["triangles"],"height",np.round(vv["planeSignedHeightDistributionRelativeUnits"],4),"bbox",vv["imageBBox"])
# source reference overlay
src=np.asarray(Image.open(BASE/"qwen_source.png").convert("RGB"))
paint=Image.fromarray(src)
draw=ImageDraw.Draw(paint,"RGBA")
colors={"cup":(40,189,255,80),"plate":(247,171,52,80),"fork":(62,255,145,100),"napkin":(249,44,199,85)}
for k,meta in maskdef.items():
 draw.polygon(meta["poly"],fill=colors[k],outline=(*colors[k][:3],255),width=3)
 x,y,*_=summary[k]["imageBBox"];draw.text((x,max(0,y-16)),k,fill=(255,255,255,255),stroke_fill=(0,0,0,255),stroke_width=2)
paint.save(H/"four_proposals_overlay.png")
for k,m in masks.items():Image.fromarray(m*255).save(H/(k+"_candidate_mask.png"))
result={"status":"DA3_RAW_OBJECT_SURFACE_INSPECTION","sourceGLBSHA":hashlib.sha256(GLB.read_bytes()).hexdigest(),
"model":"DA3 Base fp16 single image","coordinateBasis":"DA3 native camera, Blender=(x,-z,y)",
"floorNormal":floor.tolist(),"tablePlane":{"point":pt.tolist(),"normal":n.tolist(),"dotFloorNormal":tableDot,
 "inliers":int(inl.sum()),"samples":len(obs),"thresholdRelative":threshold},
"maskSource":"cup/fork YOLO bounding boxes, all four visualization/test polygons manually defined, NOT YOLO plate/napkin segmentation",
"objects":summary,"scale":"DA3-relative units, not meters",
"limitations":["No 3D ground truth","Mask polygons approximate; are not verified segmentation","DA3 visible-face depth cannot recover hidden tabletop or mug interior","Table plane measured from DA3 itself, not independent ground truth"]}
out=H/"inspect-result.json";assert not out.exists();out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
print("RESULT",out)
