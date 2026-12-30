# WAR-116 P0 persistence and no-add-on camera check (Blender 5.3, no render)
import bpy, json, math, time
from pathlib import Path
from mathutils import Vector, Quaternion
OUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122")
baseline=json.loads((OUT/"p0_report.json").read_text(encoding="utf-8"))
S=bpy.context.scene
# AutoCam bake deliberately excludes its source rig collection from the ViewLayer.
# Re-enable only in this in-memory verifier before inspecting editable rig matrices.
def reveal_collection(layer):
    if layer.collection.name=="AutoCam_Rig01":
        layer.exclude=False
        print("WAR116 reactivated hidden rig layer for editable-rig QC",flush=True)
        return True
    return any(reveal_collection(child) for child in layer.children)
reveal_collection(bpy.context.view_layer.layer_collection)
bpy.context.view_layer.update()
frames=[1,37,73,109,145]
def capture(cam):
    samples={}
    for f in frames:
        S.frame_set(f)
        d=bpy.context.evaluated_depsgraph_get()
        m=cam.evaluated_get(d).matrix_world
        samples[str(f)]={"loc":list(m.translation),"quat":list(m.to_quaternion()),"lens":float(cam.data.lens)}
    return samples
def compare(current,expected):
    dx=[]; da=[]; dl=[]
    for f in sorted(set(current).intersection(expected), key=int):
        a=current[str(f)]; b=expected[str(f)]
        dx.append((Vector(a["loc"])-Vector(b["loc"])).length)
        da.append(math.degrees(Quaternion(a["quat"]).rotation_difference(Quaternion(b["quat"])).angle))
        dl.append(abs(a["lens"]-b["lens"]))
    return {"max_position_error":max(dx),"max_rotation_error_deg":max(da),"max_lens_error_mm":max(dl)}
result={"blender":bpy.app.version_string,"loaded_file":bpy.data.filepath,"addon_keys":[k for k in bpy.context.preferences.addons.keys() if 'autocam' in k or 'camera_rigs' in k]}
bak=bpy.data.objects["AutoCam_Rig01_Camera_Baked"]
assert bak.animation_data and bak.animation_data.action,"Baked action missing"
assert not any(c.type in ("COPY_TRANSFORMS","FOLLOW_PATH") for c in bak.constraints),"Baked camera still depends on motion constraint"
result["baked"]=compare(capture(bak),baseline["baseline_baked_samples"])
assert result["baked"]["max_position_error"]<0.0001,result["baked"]
assert result["baked"]["max_rotation_error_deg"]<0.01,result["baked"]
assert result["baked"]["max_lens_error_mm"]<0.0001,result["baked"]
if 'bl_ext.blender_org.autocam' in bpy.context.preferences.addons:
    result["autocam_rig"]=compare(capture(bpy.data.objects["AutoCam_Rig01_Camera"]),baseline["baseline_rig_samples"])
    assert result["autocam_rig"]["max_position_error"]<0.001,result["autocam_rig"]
    result["dolly"]=compare(capture(bpy.data.objects["WAR116_DollyCamera"]),baseline["baseline_add_dolly_samples"])
    result["crane"]=compare(capture(bpy.data.objects["WAR116_CraneCamera"]),baseline["baseline_add_crane_samples"])
    assert result["dolly"]["max_position_error"]<0.001,result["dolly"]
    assert result["crane"]["max_position_error"]<0.001,result["crane"]
out_name="p0_reopen_factory_reincluded.json" if 'bl_ext.blender_org.autocam' not in bpy.context.preferences.addons else "p0_reopen_enabled_reincluded.json"
(OUT/out_name).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
print("WAR116_PERSISTENCE_PASS",out_name,json.dumps(result,ensure_ascii=False),flush=True)
