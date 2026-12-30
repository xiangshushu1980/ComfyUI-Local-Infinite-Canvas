import bpy,json,math
from pathlib import Path
from mathutils import Vector
S=bpy.context.scene
expected=["DOLLY","CRANE","Truck","Pull","PanTilt","Follow"]
r={"blender":bpy.app.version_string,"file":bpy.data.filepath,"factory_no_addons":len(bpy.context.preferences.addons)==0,"cameras":{}}
for kind in expected:
 name="WAR116_P4_"+kind+"_Camera" if kind in ("DOLLY","CRANE") else "WAR116_"+kind
 ob=bpy.data.objects[name]
 assert ob.type=="CAMERA"
 loc=[]
 for f in (1,71,141):
  S.frame_set(f);loc.append(list(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world.translation))
 delta=(Vector(loc[2])-Vector(loc[0])).length
 assert (delta<1e-5 if kind=="PanTilt" else delta>0.15)
 r["cameras"][kind]={"first":loc[0],"last":loc[2],"distance":delta}
assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
r["status"]="PASS"
out=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p4-movement-suite-20261122/reopen-factory.json")
out.write_text(json.dumps(r,indent=2),encoding="utf8")
print("P4_REOPEN_PASS",json.dumps({k:round(v["distance"],3) for k,v in r["cameras"].items()}),flush=True)
