#!/usr/bin/env python3
"""WAR121 R2 Blender 5.3: independently named automated table + manually seeded corrected doorway.
Read-only R1 source; freeze new output. No render and no GPU.
"""
import bpy, json, math, time, hashlib
from pathlib import Path
from mathutils import Matrix, Vector
start=time.perf_counter()
O=Path("I:/BlenderAssets/Incoming/WAR121-second-round-20261123")
R=Path("I:/BlenderAssets/Incoming/WAR121-first-round-20261123")
auto=json.loads((O/"r2_auto_segmentation_3d.json").read_text())
qa=json.loads((O/"r2_quality_audit.json").read_text())
S=bpy.context.scene
assert bpy.app.version[:2]==(5,3)
assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5_000_000
assert bpy.data.collections.get("WAR121_A_WholeMesh_LooseParts_Test")
assert bpy.data.collections.get("WAR121_B_SemanticProxy_Colliders")
assert not bpy.data.collections.get("WAR121_R2_AutoSemantic_Table")
old_rigid=[]
for o in bpy.data.objects:
 if o.rigid_body:
  old_rigid.append(o.name)
  o["war121_r1_collidable_original"]=bool(o.rigid_body.enabled)
  o.rigid_body.enabled=False
  o.hide_set(True)
assert len(old_rigid)==7
COL=bpy.data.collections.new("WAR121_R2_AutoSemantic_Table")
DOOR=bpy.data.collections.new("WAR121_R2_RobustDoor_ManualSeed")
S.collection.children.link(COL);S.collection.children.link(DOOR)
def root(col,name,location,category,origin):
 e=bpy.data.objects.new(name,None);col.objects.link(e)
 e.location=location;e.empty_display_type="SPHERE";e.empty_display_size=0.12;e.show_name=True
 e["category"]=category;e["semantic_origin"]=origin
 return e
def collider(col,name,center,dims,angle,parent,cat):
 bpy.ops.mesh.primitive_cube_add(size=1, location=center)
 o=bpy.context.object;o.name=name
 for c in list(o.users_collection):c.objects.unlink(o)
 col.objects.link(o)
 o.rotation_euler.z=angle
 o.scale=dims
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 world=o.matrix_world.copy();o.parent=parent;o.matrix_world=world
 o.display_type="WIRE";o.show_in_front=True;o.show_name=True;o.hide_render=True
 o.color=(1,.48,.05,.75)
 o["collision_role"]=cat;o["collider_type"]="BOX"
 bpy.context.view_layer.objects.active=o;bpy.ops.rigidbody.object_add()
 o.rigid_body.type="PASSIVE";o.rigid_body.collision_shape="BOX";o.rigid_body.enabled=True
 return o
table=auto['table'];center=table['centerXYZ'];dims=table['dimsXY'];yaw=table['yawPcaDeg']
e=root(COL,"WAR121_R2_Auto_Table_01",center,"dining table","YOLO11m-seg CPU class 60")
e["auto_semantic"]=True
e["source_model_sha"]=auto['modelSHA256']
e["model_confidences"]=", ".join(f"{float(v['confidence']):.3f}" for v in auto['detections'].values())
e["fitted_box_xyz_m"]=[round(float(x),3) for x in [*dims,center[2]]]
e["position_xyz_m"]=[round(float(x),4) for x in center]
e["yaw_world_deg"]=float(yaw)
e["table_supports"]="not modeled: table legs not independently recovered"
c=collider(COL,"WAR121_R2_Auto_Table_01_Collider_Top",(center[0],center[1],center[2]-.035),
           (dims[0],dims[1],.07),math.radians(yaw),e,"top_surface")
c["accuracy"]="estimated automated tabletop, false negatives at occluded edges"
c["evidence_file"]="r2_auto_segmentation_3d.json"
# The doorway still has HUMAN-provided category and image corner correspondences.
door=qa['doorwayRobust']
l=Vector(door['left_lintel']['pos']);r=Vector(door['right_lintel']['pos'])
p=(l+r)*.5
width=float(door["width_xy_m"])
door0=root(DOOR,"WAR121_R2_ManuallySeeded_Passage_01",(p.x,p.y,p.z*.5),"open passage","R1 human-labeled opening corners; R2 robust multiview triangulation")
door0["auto_semantic"]=False
door0["corner_inliers"]="left: "+",".join(map(str,door['left_lintel']['inliers']))+"; right: "+",".join(map(str,door['right_lintel']['inliers']))
door0["rejected_frame"]="right corner frame 1"
door0["opening_width_m"]=width
door0["floor_z_assumed"]=0.
door0["wall_thickness_m_assumed"]=.15
door0["missing_semantic_model"]="SAM3 weights missing; YOLO11 COCO has no doorway class"
for side,y in (("Left",l.y-.06),("Right",r.y+.06)):
 collider(DOOR,f"WAR121_R2_ManuallySeeded_Passage_Collider_{side}",(p.x,y,p.z*.5),(.15,.12,p.z),0,door0,"door_jamb")
collider(DOOR,"WAR121_R2_ManuallySeeded_Passage_Collider_Lintel",(p.x,p.y,p.z+.09),(.15,width+.24,.18),0,door0,"door_lintel")
# Use frozen WAR-116 45 degree baked orbit at F71 for convenient inspection; no render
trajectory=json.loads(Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p2-orbit45-20261122/studio11_orbit45_141f_camera.json").read_text())
frame=next(z for z in trajectory["frames"] if z["frame"]==71)
lens=bpy.data.cameras.new("WAR121_R2_Review_Frame71_Data")
lens.lens=float(frame["lens_mm"])
camera=bpy.data.objects.new("WAR121_R2_Review_Frame71",lens)
S.collection.objects.link(camera)
camera.rotation_mode="QUATERNION"
camera.location=frame["loc"];camera.rotation_quaternion=frame["quat"]
S.camera=camera;S.frame_set(71)
bpy.ops.object.select_all(action="DESELECT")
e.select_set(True);bpy.context.view_layer.objects.active=e
# Compare 4 rays against only R2 true active colliders
r2_colliders=[o for o in list(COL.objects)+list(DOOR.objects) if o.rigid_body]
def hits(frm,to):
 a,b=Vector(frm),Vector(to);out=[]
 for o in r2_colliders:
  mat=o.matrix_world.inverted();st=mat@a;vec=mat@b-st
  ok,coord,normal,face=o.ray_cast(st,vec.normalized(),distance=vec.length)
  if ok:out.append(o.name)
 return out
ray_tests={
 "passage_center":hits((3.12,p.y,1.12),(2.12,p.y,1.12)),
 "passage_left_jamb":hits((3.12,l.y-.06,1.12),(2.12,l.y-.06,1.12)),
 "passage_top_lintel":hits((3.12,p.y,p.z+.09),(2.12,p.y,p.z+.09)),
 "table_top":hits((center[0],center[1],1.5),(center[0],center[1],.15))
}
assert not ray_tests["passage_center"],ray_tests
assert any("Left" in x for x in ray_tests["passage_left_jamb"]),ray_tests
assert any("Lintel" in x for x in ray_tests["passage_top_lintel"]),ray_tests
assert any("Table_01" in x for x in ray_tests["table_top"]),ray_tests
out=O/"WAR121_R2_Studio11_AutoTable_CorrectedManualDoor.blend"
assert not out.exists()
bpy.ops.wm.save_as_mainfile(filepath=str(out),check_existing=False,compress=True)
r={"status":"SUCCESS_CREATED_NOT_TRUE_NAVIGATION","sourceBlender":bpy.app.version_string,"sourceBlend":str(R/"WAR121_R1_Studio11_AB_SurfaceAndSemanticColliders.blend"),
"outputBlend":str(out),"r1_colliders_disabled":old_rigid,"r2_active_colliders":[o.name for o in r2_colliders],
"tableCenter":[round(float(x),4) for x in center],"tableYawDeg":round(float(yaw),3),"tableDims":[round(float(x),3) for x in dims],
"doorWidthM":width,"doorOldLabelSource":"R1 hand marked","doorR2RansacRejection":door["right_lintel"]["rejected"],
"doorHeightFloorAssumptionM":round(float(p.z),3),"rays":ray_tests,"elapsedSec":round(time.perf_counter()-start,3)}
(O/"r2_blender_build_receipt.json").write_text(json.dumps(r,indent=2))
print("WAR121_R2_BLENDER_PASS",json.dumps(r),flush=True)
