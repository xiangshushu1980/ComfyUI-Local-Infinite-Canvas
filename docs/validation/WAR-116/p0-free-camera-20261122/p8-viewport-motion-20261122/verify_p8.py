import bpy,json
from pathlib import Path
from mathutils import Vector
s=bpy.context.scene
assert s.frame_start==1 and s.frame_end==141 and s.render.fps==24
baked=s.camera
rig=bpy.data.objects["AutoCam_Rig01_Camera"]
path=bpy.data.objects["AutoCam_Rig01_Path"]
assert baked.name=="AutoCam_Rig01_Camera_Baked"
assert path.type=="CURVE" and rig.type=="CAMERA"
assert baked.animation_data and baked.animation_data.action
base=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p8-dolly-viewport-20261122")
trajectory=json.loads((base/"studio11_dolly_141f_camera.json").read_text())["frames"]
assert len(trajectory)==141
errors=[]
for item in trajectory:
 f=item["frame"]
 s.frame_set(f)
 deps=bpy.context.evaluated_depsgraph_get()
 b=baked.evaluated_get(deps).matrix_world.copy()
 errors.append((Vector(item["loc"])-b.translation).length)
assert max(errors)<0.00001,max(errors)
has_camera_view=any(area.type=="VIEW_3D" and area.spaces.active.region_3d.view_perspective=="CAMERA" for screen in bpy.data.screens for area in screen.areas)
assert has_camera_view
report={"status":"PASS","frames":141,"fps":24,"maxBakeSavedTrajectoryError":max(errors),"hasCameraViewSaved":has_camera_view,"bakedCamera":baked.name,"rigCamera":rig.name,"bezierCurve":path.name,"renderExecuted":False,"liveRigWithoutAddon":"UNVERIFIED_AND_NOT_REQUIRED"}
(base/"p8_verify.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
print("P8_REOPEN_PASS",json.dumps(report),flush=True)
