# WAR-116 Studio11 141-frame persistence and plug-in-free proof.
import bpy, json, math
from pathlib import Path
from mathutils import Vector, Quaternion
OUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122")
reference=json.loads((OUT/"studio11_orbit75_141f_camera.json").read_text(encoding="utf-8"))
baseline=json.loads((OUT/"studio11_p0_report.json").read_text(encoding="utf-8"))
scene=bpy.context.scene
camera=bpy.data.objects["AutoCam_Rig01_Camera_Baked"]
assert camera==scene.camera
assert camera.animation_data and camera.animation_data.action
assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
assert bpy.data.objects.get("Studio11_DirectorCamera")
assert not any(c.type in {"FOLLOW_PATH","COPY_TRANSFORMS"} for c in camera.constraints)
position_max=rotation_max=lens_max=fov_max=0.0
for ref in reference["frames"]:
    scene.frame_set(ref["frame"])
    actual=camera.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world
    p=(actual.translation-Vector(ref["loc"])).length
    q=math.degrees(actual.to_quaternion().rotation_difference(Quaternion(ref["quat"])).angle)
    lens=abs(camera.data.lens-ref["lens_mm"])
    fov=abs(camera.data.angle_x-ref["fov_x_rad"])
    position_max=max(position_max,p)
    rotation_max=max(rotation_max,q)
    lens_max=max(lens_max,lens)
    fov_max=max(fov_max,fov)
assert position_max<0.0005,position_max
assert rotation_max<0.01,rotation_max
assert lens_max<0.0005,lens_max
assert fov_max<0.00001,fov_max
result={"file":bpy.data.filepath,"blender":bpy.app.version_string,"plugin_enabled":"bl_ext.blender_org.autocam" in bpy.context.preferences.addons,"frames":len(reference["frames"]),"pointcloud_points":5000000,"original_camera_retained":True,"max_position_error":position_max,"max_rotation_error_deg":rotation_max,"max_lens_error_mm":lens_max,"max_fov_error_rad":fov_max,"baked_independent_of_rig":True}
if result["plugin_enabled"]:
    def reveal(layer):
        if layer.collection.name=="AutoCam_Rig01":
            layer.exclude=False
            return True
        return any(reveal(child) for child in layer.children)
    assert reveal(bpy.context.view_layer.layer_collection)
    bpy.context.view_layer.update()
    rig=bpy.data.objects["AutoCam_Rig01_Camera"]
    max_rig_position=0
    for ref in baseline["baked_sample"]:
        scene.frame_set(ref["frame"])
        m=rig.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world
        max_rig_position=max(max_rig_position,(m.translation-Vector(ref["loc"])).length)
    assert max_rig_position<0.0005,max_rig_position
    result["max_editable_rig_error"]=max_rig_position
filename="studio11_reopen_enabled.json" if result["plugin_enabled"] else "studio11_reopen_factory.json"
(OUT/filename).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
print("WAR116_STUDIO_REOPEN_PASS",filename,json.dumps(result,ensure_ascii=False),flush=True)
