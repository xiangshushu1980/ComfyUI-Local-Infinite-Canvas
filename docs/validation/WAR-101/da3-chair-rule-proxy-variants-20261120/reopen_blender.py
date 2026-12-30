"""S12 independent reopen. Four parametric candidates with 12 closed cuboid parts each."""
import bpy,hashlib,json
from pathlib import Path
H=Path(__file__).resolve().parent
P=H/"WAR101_S12_four_full_proxy_candidates.blend"
assert Path(bpy.data.filepath).name==P.name
names=["A_mask_only","B_all_DA3","C_stable_two","D_yaw_ambiguous"]
counts={n:len([o for o in bpy.data.objects if o.type=="MESH" and o.name.startswith(n+"_")]) for n in names}
assert all(v==12 for v in counts.values()),counts
assert len([o for o in bpy.data.objects if o.type=="CAMERA"])==2
assert all(len(o.data.polygons)==6 and len(o.data.vertices)==8 for o in bpy.data.objects if o.type=="MESH")
assert bpy.context.scene.camera.name=="CAM_DA3_ORIGINAL_PROJECTED"
j=json.loads((H/"blender-result.json").read_text())
assert hashlib.sha256(P.read_bytes()).hexdigest()==j["blendSHA256"]
r={"status":"REOPEN_PASS","meshCounts":counts,"sourceCamera":bpy.context.scene.camera.name,"sha256":j["blendSHA256"]}
assert not (H/"reopen-result.json").exists()
(H/"reopen-result.json").write_text(json.dumps(r,indent=2)+"\n")
print("WAR101_S12_REOPEN_PASS",json.dumps(r),flush=True)
