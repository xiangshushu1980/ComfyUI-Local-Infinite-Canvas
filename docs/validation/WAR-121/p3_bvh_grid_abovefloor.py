import bpy,json,math,time,numpy as np
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
O=Path("I:/BlenderAssets/Incoming/WAR121-P3-20261123")
p=json.loads((O/"p3_cpu_routes.json").read_text())
raw=next(o for o in bpy.data.objects if o.name.startswith("WAR116_P10_Studio11_GS_Collision"))
bvh=BVHTree.FromObject(raw,bpy.context.evaluated_depsgraph_get())
inv=raw.matrix_world.inverted()
xs=np.arange(-.8,4.71,.10);ys=np.arange(-3.0,.61,.10)
mesh=np.column_stack(np.meshgrid(xs,ys,indexing='ij')).reshape(-1,2) if False else None
nx,ny=len(xs),len(ys);per=np.zeros((nx,ny),np.float32);cam=np.zeros((nx,ny),np.float32)
t=time.perf_counter()
for i,x in enumerate(xs):
 for j,y in enumerate(ys):
  per_ds=[];cam_ds=[]
  for z in (.75,1.10,1.40,1.60):
   point=Vector((float(x),float(y),float(z)))
   q=bvh.find_nearest(inv@point)
   dist=(raw.matrix_world@q[0]-point).length if q[0] is not None else 10.
   if z<1.5:per_ds.append(dist)
   else:cam_ds.append(dist)
  per[i,j]=min(per_ds)
  cam[i,j]=min(cam_ds)
np.savez_compressed(str(O/"p3_coarse_bvh_clearance_grid_abovefloor.npz"),xs=xs,ys=ys,person=per,camera=cam)
print("BVH_GRID_COMPLETE",nx,ny,"sec",round(time.perf_counter()-t,2),
 "min",float(per.min()),float(cam.min()),
 "personBlocked",int((per<.32).sum()),"cameraBlocked",int((cam<.24).sum()),"cells",per.size,flush=True)
