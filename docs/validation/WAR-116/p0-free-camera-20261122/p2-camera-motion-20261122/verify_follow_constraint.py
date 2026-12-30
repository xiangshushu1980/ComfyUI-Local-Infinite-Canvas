import bpy,json
from pathlib import Path
from mathutils import Vector
S=bpy.context.scene
b=bpy.data.objects["WAR116_P6_Follow_Baked"]
live=bpy.data.objects["WAR116_P6_FollowLive"]
assert S.camera==b
assert not b.constraints
assert {c.type for c in live.constraints}=={"CHILD_OF","TRACK_TO"}
errors=[]
for f in range(1,142):
 S.frame_set(f)
 deps=bpy.context.evaluated_depsgraph_get()
 a=live.evaluated_get(deps).matrix_world.copy()
 c=b.evaluated_get(deps).matrix_world.copy()
 errors.append((a.translation-c.translation).length)
assert max(errors)<0.00001,max(errors)
assert not [x for x in bpy.context.preferences.addons.keys() if "autocam" in x or "add_camera_rigs" in x]
r={"status":"PASS","factoryStartup":True,"externalCameraAddonsLoaded":[x for x in bpy.context.preferences.addons.keys() if "autocam" in x or "add_camera_rigs" in x],"frames":len(errors),"maxDistanceError":max(errors),"camera":b.name}
path=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p6-follow-constraint-20261122/factory-reopen-report.json")
path.write_text(json.dumps(r,indent=2),encoding="utf8")
print("P6_FACTORY_REOPEN_PASS",json.dumps(r))
