"""Project S10 Blender objects through frozen DA3 internal original camera for mask overlap."""
import json,hashlib
from pathlib import Path
import bpy
from bpy_extras.object_utils import world_to_camera_view
H=Path(__file__).resolve().parent
assert Path(bpy.data.filepath).name=="WAR101_S10_four_props_AB.blend"
scene=bpy.context.scene
cam=bpy.data.objects["CAM_DA3_ORIGINAL"]
scene.camera=cam;scene.render.resolution_x=1024;scene.render.resolution_y=576
bpy.context.view_layer.update()
names=["napkin","plate","fork","cup"]; modes=["A_2D_on_table","B_plus_DA3"]
shapes={}
for mode in modes:
 shapes[mode]={}
 for name in names:
  ob=bpy.data.objects[mode+"_"+name]
  vv=[ob.matrix_world@v.co for v in ob.data.vertices]
  uv=[]
  for p in vv:
   x=world_to_camera_view(scene,cam,p)
   uv.append([float(x.x*1024),float((1-x.y)*576)])
  faces=[[uv[i] for i in poly.vertices] for poly in ob.data.polygons]
  shapes[mode][name]=faces
f=H/"projected_shapes.json";assert not f.exists()
f.write_text(json.dumps({"status":"PROJECTED_FROM_BLENDER_SAVED_MESH","camera":cam.name,"objects":shapes},indent=2)+"\n")
print("S10_PROJECTED",sum(len(v) for x in shapes.values() for v in x.values()))
