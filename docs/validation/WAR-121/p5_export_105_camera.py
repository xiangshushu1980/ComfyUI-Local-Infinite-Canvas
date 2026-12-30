import bpy,json
from pathlib import Path
root=Path("I:/BlenderAssets/Incoming/WAR121-P5-20261123")
scene=bpy.context.scene
src=bpy.data.filepath
cam=scene.camera
assert cam and cam.type=="CAMERA"
a=[]
for f in range(1,142):
 scene.frame_set(f)
 deps=bpy.context.evaluated_depsgraph_get()
 obj=cam.evaluated_get(deps)
 mat=obj.matrix_world
 loc=mat.translation
 quat=mat.to_quaternion()
 a.append({"frame":f,"loc":[float(v) for v in loc],"quat":[float(v) for v in quat],
  "fov_x_rad":float(obj.data.angle_x),"lens_mm":float(obj.data.lens)})
out={"sourceBlend":src,"camera":cam.name,"renderRes":[scene.render.resolution_x,scene.render.resolution_y],"frames":a}
target=root/"p5_strong_truckdolly_141_camera.json"
target.write_text(json.dumps(out,indent=2))
print("CAMERA_EXPORTED",target,"f1",a[0],"f71",a[70],"f141",a[-1],flush=True)
