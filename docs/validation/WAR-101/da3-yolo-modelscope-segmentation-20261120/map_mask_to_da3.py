"""Map high-confidence YOLO11m instance masks to frozen DA3 surface.glb UV triangles. CPU-only."""
import hashlib,json,struct
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[3]
SRC=ROOT/"docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png"
GLB=ROOT/"docs/validation/WAR-96/experiment-012-dining-props/da3_run_01/surface.glb"
IN=HERE/"yolo11m-seg"
OUT=IN/"da3-mapping"
OUT.mkdir(exist_ok=True)
assert not (OUT/"result.json").exists(), "Do not overwrite evidence"
r=json.loads((IN/"result.json").read_text())
W,H=r["size"]
selected=[x for x in r["detections"] if x["className"] in ("chair","dining table") and x["confidence"]>=0.6]
assert len(selected)==4 and sum(x["className"]=="chair" for x in selected)==3
selected.sort(key=lambda x:-x["confidence"])
raw=GLB.read_bytes()
assert raw[:4]==b"glTF"
jlen=struct.unpack_from("<I",raw,12)[0]
g=json.loads(raw[20:20+jlen])
bin0=20+jlen+8
p=g["meshes"][0]["primitives"][0]
def accessor(idx):
    a=g["accessors"][idx];v=g["bufferViews"][a["bufferView"]]
    dtype={5126:"<f4",5125:"<u4",5123:"<u2"}[a["componentType"]]
    comp={"SCALAR":1,"VEC2":2,"VEC3":3}[a["type"]]
    offset=bin0+v.get("byteOffset",0)+a.get("byteOffset",0)
    dt=np.dtype(dtype);stride=v.get("byteStride",dt.itemsize*comp)
    return np.ndarray((a["count"],comp),dtype=dt,buffer=raw,offset=offset,strides=(stride,dt.itemsize)).copy()
xyz=accessor(p["attributes"]["POSITION"]).astype(np.float32)
uv=accessor(p["attributes"]["TEXCOORD_0"]).astype(np.float32)
faces=accessor(p["indices"]).reshape(-1,3).astype(np.int32)
assert len(xyz)==132307 and len(faces)==257148
pts=uv[faces].mean(axis=1)
px=np.clip(np.floor(pts[:,0]*W).astype(np.int32),0,W-1)
py=np.clip(np.floor(pts[:,1]*H).astype(np.int32),0,H-1)
labels=np.full(len(faces),-1,dtype=np.int16)
masks=[];cov=[]
for i,d in enumerate(selected):
    m=np.asarray(Image.open(IN/d["maskFile"]).convert("L"))>127
    hit=m[py,px]
    cov.append(hit)
    labels[hit&(labels<0)]=i
    masks.append(m)
blender=np.stack([xyz[:,0],-xyz[:,2],xyz[:,1]],axis=1)
np.savez_compressed(OUT/"uv-labeled-mesh.npz",coords=blender,faces=faces,labels=labels)
colors=[(234,113,42),(46,169,236),(42,195,136),(231,191,40)]
base=Image.open(SRC).convert("RGB")
layer=Image.new("RGBA",(W,H),(0,0,0,0))
pixel_ids=np.full((H,W),-1,dtype=np.int16)
for i,m in enumerate(masks):
    only=m&(pixel_ids<0)
    pixel_ids[only]=i
    layer.paste((*colors[i],145),(0,0,W,H),Image.fromarray(only.astype("uint8")*255))
vis=Image.alpha_composite(base.convert("RGBA"),layer).convert("RGB")
dr=ImageDraw.Draw(vis)
for i,d in enumerate(selected):
    x,y,xx,yy=d["bboxXYXY"]
    dr.rectangle((x,y,xx,yy),outline=colors[i],width=4)
    dr.text((x+5,max(0,y-22)),f'{i+1} {d["className"]} {d["confidence"]:.2f}',fill=colors[i],stroke_width=2,stroke_fill=(0,0,0))
vis.save(OUT/"3chairs-1table-mask-overlay.png")
instances=[]
for i,d in enumerate(selected):
    instances.append({"label":i,"sourceDetectionIndex":d["index"],"className":d["className"],
                      "confidence":d["confidence"],"maskPixels":d["maskPixels"],
                      "originalTrianglesCoveredByMask":int(cov[i].sum()),
                      "assignedTrianglesAfterPriority":int((labels==i).sum())})
report={"status":"UV_INSTANCE_SPLIT_CPU_DONE","inputModel":"yolo11m-seg","inputGLBSha256":hashlib.sha256(raw).hexdigest(),
 "coordinateBasis":"Blender XYZ = (DA3.x,-DA3.z,DA3.y), no individual object transforms",
 "sourceTriangles":len(faces),"assignedTriangles":int((labels>=0).sum()),
 "unassignedTriangles":int((labels<0).sum()),
 "triangleConflicts":int((np.stack(cov).sum(axis=0)>1).sum()),"instances":instances,
 "selectionRule":"chair/dining table confidence >= .60; overlapping triangle assigned to highest confidence",
 "limitations":["2D instance boundary projection, not full 3D objects","DA3 visible surfaces only","no geometry completion or metric calibration","not ground truth"]}
(OUT/"result.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps(report,ensure_ascii=False))
