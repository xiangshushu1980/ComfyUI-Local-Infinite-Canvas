#!/usr/bin/env python3
"""R2 final: replace manually seeded passage with CPU geometry-detected open passage.
Preserve all earlier objects as deactivated comparison evidence.
"""
import bpy,json,time,math
from pathlib import Path
from mathutils import Vector
start=time.perf_counter()
O=Path("I:/BlenderAssets/Incoming/WAR121-second-round-20261123")
j=json.loads((O/"r2_geometry_opening.json").read_text())
geo=j["auto"]
scene=bpy.context.scene
assert bpy.data.objects.get("WAR121_R2_Auto_Table_01")
assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5_000_000
old=bpy.data.collections["WAR121_R2_RobustDoor_ManualSeed"]
deactivated=[]
for ob in old.objects:
 if ob.rigid_body:
  assert ob.rigid_body.enabled
  ob.rigid_body.enabled=False;ob.hide_set(True);deactivated.append(ob.name)
assert len(deactivated)==3
# No manually marked corner enters this new collider geometry.
new=bpy.data.collections.new("WAR121_R2_AutoGeometry_OpenPassage")
scene.collection.children.link(new)
x,ylo,yhi,z=geo["xWallM"],geo["yMinM"],geo["yMaxM"],geo["openingTopZEstimateM"]
center=(ylo+yhi)/2
root=bpy.data.objects.new("WAR121_R2_AutoGeometry_OpenPassage_01",None)
new.objects.link(root)
root.location=(x,center,z/2)
root.empty_display_type="CUBE";root.empty_display_size=.14;root.show_name=True
root["semantic_class"]="open_passage_candidate"
root["semantic_label_from_model"]=False
root["geometry_detection_automatic"]=True
root["detector"]="wall-plane histogram peak + lower/upper splat occupancy gap (CPU)"
root["seed_source"]="YOLO11m-seg automatic table center"
root["xWallM"]=x;root["openingMinYM"]=ylo;root["openingMaxYM"]=yhi
root["openingTopZM"]=z;root["floorZ_assumed"]=0.
root["wallThickness_assumed"]=.15
root["requires_physical_nav_validation"]=True
width=yhi-ylo
def box(name,center,dims):
 bpy.ops.mesh.primitive_cube_add(size=1,location=center)
 ob=bpy.context.object;ob.name=name
 for c in list(ob.users_collection):c.objects.unlink(ob)
 new.objects.link(ob)
 ob.scale=dims
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 original=ob.matrix_world.copy();ob.parent=root;ob.matrix_world=original
 ob.display_type="WIRE";ob.show_in_front=True;ob.show_name=True;ob.hide_render=True
 ob.color=(.15,.8,.6,.9)
 ob["war121_geometry_source"]="automatic_3dgaussian_gap"
 ob["collision_shape"]="BOX"
 bpy.context.view_layer.objects.active=ob;bpy.ops.rigidbody.object_add()
 ob.rigid_body.type="PASSIVE";ob.rigid_body.collision_shape="BOX";ob.rigid_body.enabled=True
 return ob
colliders=[
box("WAR121_R2_AutoPassage_01_Collider_Left",(x,ylo-.06,z/2),(.15,.12,z)),
box("WAR121_R2_AutoPassage_01_Collider_Right",(x,yhi+.06,z/2),(.15,.12,z)),
box("WAR121_R2_AutoPassage_01_Collider_Lintel",(x,center,z+.09),(.15,width+.24,.18))]
top=bpy.data.objects.get("WAR121_R2_Auto_Table_01_Collider_Top")
assert top.rigid_body.enabled
def cast(a,b):
 a=Vector(a);b=Vector(b);hits=[]
 for ob in colliders+[top]:
  mat=ob.matrix_world.inverted();origin=mat@a;delta=mat@b-origin
  result=ob.ray_cast(origin,delta.normalized(),distance=delta.length)
  if result[0]:hits.append(ob.name)
 return hits
tests={
 "passage_center":cast((x+.5,center,1.15),(x-.5,center,1.15)),
 "passage_left_jamb":cast((x+.5,ylo-.06,1.15),(x-.5,ylo-.06,1.15)),
 "passage_right_jamb":cast((x+.5,yhi+.06,1.15),(x-.5,yhi+.06,1.15)),
 "passage_lintel":cast((x+.5,center,z+.09),(x-.5,center,z+.09)),
 "table_top":cast((top.matrix_world.translation.x,top.matrix_world.translation.y,1.5),(top.matrix_world.translation.x,top.matrix_world.translation.y,.1))}
assert not tests["passage_center"],tests
assert all(any(k in h for h in tests[key]) for k,key in [('Left','passage_left_jamb'),('Right','passage_right_jamb'),('Lintel','passage_lintel'),('Table','table_top')]),tests
# Count active colliders by source
active=[o.name for o in bpy.data.objects if o.rigid_body and o.rigid_body.enabled]
inactive=[o.name for o in bpy.data.objects if o.rigid_body and not o.rigid_body.enabled]
assert len(active)==4 and len(inactive)==10,(active,inactive)
bpy.ops.object.select_all(action="DESELECT");root.select_set(True);bpy.context.view_layer.objects.active=root
assert scene.camera.name=="WAR121_R2_Review_Frame71"
out=O/"WAR121_R2_Studio11_AutoTable_AutoGeometryPassage.blend"
assert not out.exists()
bpy.ops.wm.save_as_mainfile(filepath=str(out),check_existing=False,compress=True)
receipt={"status":"PASS_CREATED_REQUIRES_VISUAL_AND_NAVIGATION_QA","sourceBlend":"WAR121_R2_Studio11_AutoTable_CorrectedManualDoor.blend",
"output":str(out),"blender":bpy.app.version_string,"automaticGeometryDetected":{"center":geo['centerTopXYZ'],"width":width},
"activeColliderCount":len(active),"activeColliders":active,"baselineDisabledColliderCount":len(inactive),
"rayTests":tests,"elapsedSeconds":round(time.perf_counter()-start,3),
"notes":["Open passage inferred as geometry void from PLY and YOLO table center; not a learned semantic detection","Floor and wall depth remain heuristic","R1+R2a baseline rigid bodies disabled only in derived R2b, sources untouched"]}
(O/"r2_autogeometry_blender_receipt.json").write_text(json.dumps(receipt,indent=2))
print("R2_AUTOPASSAGE_PASS",json.dumps(receipt),flush=True)
