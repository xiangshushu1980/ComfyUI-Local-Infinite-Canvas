"""Independent Blender saved scene reopen check for WAR-101 S9."""
import bpy,json,hashlib
from pathlib import Path
H=Path(__file__).resolve().parent
p=H/"WAR101_S9_two_parametric_chair_variants.blend"
assert p.exists()
bpyfile=Path(bpy.data.filepath)
assert bpyfile.name==p.name
a=[o for o in bpy.data.objects if o.name.startswith("A_mask_only_") and o.type=="MESH"]
b=[o for o in bpy.data.objects if o.name.startswith("B_mask_plus_DA3_") and o.type=="MESH"]
assert len(a)==len(b)==12,(len(a),len(b))
assert len([o for o in bpy.data.objects if o.type=="CAMERA"])==2
assert bpy.context.scene.camera.name=="CAM_DA3_ORIGINAL_PROJECTED"
assert all(len(o.data.vertices)==8 and len(o.data.polygons)==6 for o in a+b)
r={"status":"REOPEN_PASS","meshesA":len(a),"meshesB":len(b),"cameras":2,
 "savedCamera":bpy.context.scene.camera.name,
 "originalBlendSHA256":hashlib.sha256(p.read_bytes()).hexdigest()}
assert r["originalBlendSHA256"]==json.loads((H/"blender-result.json").read_text())["blendSHA256"]
out=H/"reopen-result.json"
assert not out.exists();out.write_text(json.dumps(r,indent=2)+"\n")
print("WAR101_S9_REOPEN_PASS",json.dumps(r))
