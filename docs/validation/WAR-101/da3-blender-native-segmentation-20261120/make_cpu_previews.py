"""Pure CPU evidence plots from frozen GLB and exact Blender run's UV polygon policy.
Not Blender screenshots; no new inference; not semantic segmentation GT."""
import ast,struct,json,hashlib,math
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
H=Path(__file__).resolve().parent
root=H.parents[3]
data=(root/"docs/validation/WAR-96/experiment-012-dining-props/da3_run_01/surface.glb").read_bytes()
jlen=struct.unpack_from("<I",data,12)[0];g=json.loads(data[20:20+jlen]);boff=20+jlen+8
pr=g["meshes"][0]["primitives"][0]
def arr(idx):
 a=g["accessors"][idx];view=g["bufferViews"][a["bufferView"]]
 dtype={5126:"<f4",5125:"<u4",5123:"<u2"}[a["componentType"]]
 n={"SCALAR":1,"VEC2":2,"VEC3":3}[a["type"]]
 return np.frombuffer(data,dtype=dtype,count=a["count"]*n,offset=boff+view["byteOffset"]+a.get("byteOffset",0)).reshape(-1,n)
xyz=arr(pr["attributes"]["POSITION"]);uv=arr(pr["attributes"]["TEXCOORD_0"])
ix=arr(pr["indices"]).reshape(-1,3)
pol={}
for node in ast.parse((H/"run_blender_v2.py").read_text()).body:
 if isinstance(node,ast.Assign):
  for target in node.targets:
   if isinstance(target,ast.Name) and target.id in ("NEAR","FAR","FLOOR"):pol[target.id]=ast.literal_eval(node.value)
assert len(pol)==3
def inside(x,y,p):
 j=len(p)-1;out=False
 for i,(xi,yi) in enumerate(p):
  xj,yj=p[j]
  if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi:out=not out
  j=i
 return out
uvmid=uv[ix].mean(1)*np.array([1024,576])
face_tags=np.zeros(len(ix),dtype=np.uint8)
for i,pt in enumerate(uvmid):
 for k,name in enumerate(("NEAR","FAR","FLOOR"),1):
  if any(inside(pt[0],pt[1],pp) for pp in pol[name]):
   face_tags[i]=k;break
colors={1:(240,127,29),2:(33,217,243),3:(80,224,110)}
source=Image.open(root/"docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png").convert("RGB")
im=source.copy()
draw=ImageDraw.Draw(im,"RGBA")
# Show sparse exact vertex samples from triangles classified by original UV polygons.
for tag in (3,2,1):
 ids=np.unique(ix[face_tags==tag])
 step=max(1,len(ids)//2400)
 pts=(uv[ids[::step]]*np.array([1024,576])).astype(int)
 c=colors[tag]
 for x,y in pts:
  if 0<=x<1024 and 0<=y<576:draw.ellipse((x-1,y-1,x+1,y+1),fill=(*c,176))
draw.rectangle((8,8,640,52),fill=(10,18,28,218))
draw.text((16,16),"DA3 native UV: orange near-chair parts | cyan far-chair parts | green floor",fill="white")
out1=H/"proof-over-source.png"; assert not out1.exists();im.save(out1)
# Oblique CPU 3D point plot; no depth fabrication, object geometry is the SAME frozen GLB.
canvas=Image.new("RGB",(1180,680),(19,28,38));d=ImageDraw.Draw(canvas)
# Blender basis X,Y,Z = DA3 X,-Z,Y.
points=np.stack([xyz[:,0],-xyz[:,2],xyz[:,1]],axis=1)
yaw=math.radians(33);el=math.radians(24)
h=points[:,0]*math.cos(yaw)-points[:,1]*math.sin(yaw)
v=points[:,2]*math.cos(el)-(points[:,0]*math.sin(yaw)+points[:,1]*math.cos(yaw))*math.sin(el)
sel=face_tags!=0
all_ids=np.unique(ix[sel])
xmin,xmax=np.percentile(h[all_ids],[1,99]);vmin,vmax=np.percentile(v[all_ids],[1,99])
scale=min(1030/(xmax-xmin),530/(vmax-vmin))
def xy(i):
 return (int(590+(h[i]-(xmin+xmax)/2)*scale),int(370-(v[i]-(vmin+vmax)/2)*scale))
for tag in (3,2,1):
 ids=np.unique(ix[face_tags==tag]);step=max(1,len(ids)//2800)
 for i in ids[::step]:
  x,y=xy(i)
  if 20<x<1160 and 70<y<650:d.ellipse((x-1,y-1,x+1,y+1),fill=colors[tag])
d.text((24,25),"CPU OBLIQUE 3D VIEW  /  DA3 RELATIVE SPACE  /  MANUAL PART REGIONS ONLY",fill=(235,240,244))
d.text((24,45),"Original object coordinates are unchanged; missing chair surfaces remain missing",fill=(173,186,199))
out2=H/"proof-oblique-3d.png";assert not out2.exists();canvas.save(out2)
report=json.loads((H/"result-v2.json").read_text())
counts={name:int((face_tags==k).sum()) for k,name in enumerate(("other","near","far","floor"))}
assert counts==report["facesPartition"],(counts,report["facesPartition"])
print(json.dumps({"status":"CPU_PROOF_IMAGES_CREATED","countsVerified":counts,"images":[str(out1),str(out2)]}))
