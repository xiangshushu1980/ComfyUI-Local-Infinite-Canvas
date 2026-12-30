"""S10 real separate Blender process audit of editable A and B four-prop scene."""
import bpy,json,hashlib
from pathlib import Path
H=Path(__file__).resolve().parent
f=H/"WAR101_S10_four_props_AB.blend"
assert Path(bpy.data.filepath).name==f.name
data=json.loads((H/"blender-result.json").read_text())
assert hashlib.sha256(f.read_bytes()).hexdigest()==data["blendSHA256"]
A=[x for x in bpy.data.objects if x.type=="MESH" and x.name.startswith("A_2D_on_table_")]
B=[x for x in bpy.data.objects if x.type=="MESH" and x.name.startswith("B_plus_DA3_")]
assert len(A)==len(B)==4
assert all(len(o.data.polygons)>0 for o in A+B)
assert len([x for x in bpy.data.objects if x.type=="CAMERA"])==2
assert bpy.context.scene.camera.name=="CAM_DA3_ORIGINAL"
r={"status":"REOPEN_PASS","meshesA":len(A),"meshesB":len(B),
 "cameras":2,"sourceSHA256":hashlib.sha256(f.read_bytes()).hexdigest()}
out=H/"reopen-result.json";assert not out.exists()
out.write_text(json.dumps(r,indent=2)+"\n")
print("S10_REOPEN_PASS",json.dumps(r))
