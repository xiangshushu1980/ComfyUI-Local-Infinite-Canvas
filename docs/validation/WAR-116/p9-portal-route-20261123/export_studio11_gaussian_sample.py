import bpy,numpy as np,math,json,time,hashlib
from pathlib import Path
start=__import__("time").monotonic()
o=bpy.data.objects["Studio11_Gaussian_5M"]
d=o.data
N=len(d.points)
STEP=10
def get(name,prop,cols):
 a=d.attributes[name]
 arr=np.empty(len(a.data)*cols,dtype=np.float32)
 a.data.foreach_get(prop,arr)
 return arr.reshape((-1,cols))[::STEP].copy()
pos=get("position","vector",3)
scale=get("scale","vector",3)
q=get("rotation","value",4)
rad=get("radiance:base","vector",4)
# Apply world matrix of source gaussian object, so collision proxy coordinates are Blender world XYZ.
mat=np.array(o.matrix_world,dtype=np.float32)
pos=pos@mat[:3,:3].T+mat[:3,3]
# Standard PLY quaternion is w,x,y,z. Apply world rotation quaternion by left multiplication.
qw=np.array(o.matrix_world.to_quaternion(),dtype=np.float32)
w,x,y,z=qw
aw,ax,ay,az=q.T
q=np.stack((w*aw-x*ax-y*ay-z*az,w*ax+x*aw+y*az-z*ay,w*ay-x*az+y*aw+z*ax,w*az+x*ay-y*ax+z*aw),axis=1).astype(np.float32)
q/=np.maximum(np.linalg.norm(q,axis=1,keepdims=True),1.e-8)
alpha=np.clip(rad[:,3],1.e-5,1-1.e-5)
fields=["x","y","z","nx","ny","nz","f_dc_0","f_dc_1","f_dc_2","opacity","scale_0","scale_1","scale_2","rot_0","rot_1","rot_2","rot_3"]
cols=[pos[:,0],pos[:,1],pos[:,2],np.zeros(len(pos)),np.zeros(len(pos)),np.zeros(len(pos)),rad[:,0],rad[:,1],rad[:,2],np.log(alpha/(1-alpha)),np.log(np.maximum(scale[:,0],1.e-8)),np.log(np.maximum(scale[:,1],1.e-8)),np.log(np.maximum(scale[:,2],1.e-8)),q[:,0],q[:,1],q[:,2],q[:,3]]
arr=np.empty(len(pos),dtype=[(field,"<f4") for field in fields])
for field,col in zip(fields,cols):arr[field]=col
base=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123")
base.mkdir(parents=True,exist_ok=True)
file=base/"Studio11_500k_sample_world_gaussian.ply"
with file.open("wb") as f:
 f.write(("ply\nformat binary_little_endian 1.0\ncomment Generated from read-only Blender5.3 gaussian PointCloud; every 10th source splat; world coords applied\nelement vertex "+str(len(arr))+"\n"+"".join("property float "+x+"\n" for x in fields)+"end_header\n").encode())
 arr.tofile(f)
report={"sourceObject":o.name,"sourceBlenderFile":bpy.data.filepath,"totalPoints":N,"sampledPoints":len(pos),"sampleStep":STEP,"ply":str(file),"bytes":file.stat().st_size,"sha256":hashlib.sha256(file.read_bytes()).hexdigest(),"mins":pos.min(axis=0).tolist(),"maxes":pos.max(axis=0).tolist(),"alphaRange":[float(alpha.min()),float(alpha.max())],"scaleRange":[float(scale.min()),float(scale.max())],"worldMatrix":mat.tolist(),"seconds":round(time.monotonic()-start,3)}
(base/"studio11_sample_export_receipt.json").write_text(json.dumps(report,indent=2))
print("GAUSSIAN_SAMPLE_EXPORT_PASS",json.dumps(report),flush=True)
