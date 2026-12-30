import bpy,json,math
from pathlib import Path
from mathutils import Vector
o=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p7-follow-video-20261122")
o.mkdir(parents=True,exist_ok=True)
s=bpy.context.scene
live=bpy.data.objects["WAR116_P6_FollowLive"]
baked=bpy.data.objects["WAR116_P6_Follow_Baked"]
target=bpy.data.objects["WAR116_P6_TargetAnimated"]
live.location=(4.15,-0.70,1.62)
baked.animation_data_clear()
baked.rotation_mode="QUATERNION"
samples=[]
for frame in range(1,142):
 s.frame_set(frame)
 deps=bpy.context.evaluated_depsgraph_get()
 m=live.evaluated_get(deps).matrix_world.copy()
 baked.location=m.translation
 baked.rotation_quaternion=m.to_quaternion()
 baked.keyframe_insert(data_path="location",frame=frame)
 baked.keyframe_insert(data_path="rotation_quaternion",frame=frame)
 if frame in (1,71,141):
  v=target.evaluated_get(deps).matrix_world.translation
  samples.append({"frame":frame,"camera":list(m.translation),"target":list(v)})
assert min(x["camera"][2] for x in samples)>1.5,samples
s.camera=baked
f=o/"WAR116_P7_Studio11_FollowReframed_141f.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(f),check_existing=False,compress=True)
(o/"p7_follow_reframe_report.json").write_text(json.dumps({"status":"PASS","samples":samples,"output":str(f)},indent=2))
print("P7_FOLLOW_REFRAME_PASS",samples,flush=True)
