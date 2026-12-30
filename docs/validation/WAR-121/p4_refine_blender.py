"""P4: use camera-constrained chair box fit (train unoccluded frames 1/24/48/71),
replace overly broad first-pass chair collider. No overwriting P4v1.
"""
import bpy,json,math
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
O=Path("I:/BlenderAssets/Incoming/WAR121-P4-20261123")
fit=json.loads((O/"p4_chair1_multiview_box_fit.json").read_text())
assert fit["trainMedianIoU"]>.80
assert fit["holdoutMedianIoU"]<.20 # explicitly recognize occluded-view unresolved
S=bpy.context.scene
assert S.frame_end==169 and len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
old=bpy.data.objects["P4_Chair_01_ApproxBox_Collider"]
assert old.rigid_body.enabled and old.rigid_body.type=="PASSIVE"
old.rigid_body.enabled=False;old.hide_set(True)
old["p4_status"]="superseded broad estimate, archived"
coll=bpy.data.collections["WAR121_P4_FurnitureColliders"]
root=bpy.data.objects["P4_Chair_01_AutoSemantic"]
f=fit["params"];cx,cy=f["x"],f["y"]
# Small, documented safety expansion from 3D best-fit box.
dims=(f["widthX"]+.12,f["widthY"]+.12,max(.95,f["height"]))
center=(cx,cy,dims[2]/2)
bpy.ops.mesh.primitive_cube_add(size=1,location=center)
ob=bpy.context.object;ob.name="P4_Chair_01_MultiviewBox_Collider"
for c in list(ob.users_collection):c.objects.unlink(ob)
coll.objects.link(ob)
ob.dimensions=dims
bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
world=ob.matrix_world.copy();ob.parent=root;ob.matrix_world=world
ob.display_type="WIRE";ob.show_name=True;ob.show_in_front=True;ob.hide_render=True
ob.color=(.95,.38,.10,.8)
ob["semantic_category"]="chair"
ob["p4_source"]="YOLO 7 view instance track, four-view 3D box fit + 0.06m horizontal margin"
ob["train_bbox_IoU_median"]=fit["trainMedianIoU"]
ob["heldout_bbox_IoU_median"]=fit["holdoutMedianIoU"]
ob["heldout_limit"]="partially occluded chair vs full projected box, needs visual hull"
ob["collision_precision"]="conservative approximation, not game-ready or 3D GT"
bpy.context.view_layer.objects.active=ob
bpy.ops.rigidbody.object_add()
ob.rigid_body.type="PASSIVE";ob.rigid_body.collision_shape="BOX"
assert ob.rigid_body.enabled and not old.rigid_body.enabled
# Preserve old root but root origin does not match newly fitted object center; store per version
root["p4_refined_fit_xyz_m"]=[cx,cy,0.]
root["p4_refined_dimensions_m"]=list(dims)
root["p4_primary_collider"]=ob.name
root["p4_status"]="experimental_active_collider_no_full_3d_GT"
actor=bpy.data.objects["P3_KinematicPerson_Capsule"]
camera=bpy.data.objects["P3_Studio11_AutoCam_Baked"]
act_faces=[tuple(p.vertices) for p in actor.data.polygons]
chairV=[ob.matrix_world@v.co for v in ob.data.vertices]
chairF=[tuple(p.vertices) for p in ob.data.polygons]
chairBVH=BVHTree.FromPolygons(chairV,chairF,all_triangles=False,epsilon=1e-7)
overlaps=[];minActor=100.;minCamera=100.
for fr in range(1,170):
 S.frame_set(fr);deps=bpy.context.evaluated_depsgraph_get()
 aa=actor.evaluated_get(deps);cc=camera.evaluated_get(deps).matrix_world.translation
 actorB=BVHTree.FromPolygons([aa.matrix_world@v.co for v in actor.data.vertices],act_faces,all_triangles=False,epsilon=1e-7)
 collision=actorB.overlap(chairBVH)
 if collision:overlaps.append([fr,len(collision)])
 near=chairBVH.find_nearest(cc)
 if near[0] is not None:minCamera=min(minCamera,(near[0]-cc).length)
 p=aa.matrix_world.translation;local=ob.matrix_world.inverted()@Vector((p.x,p.y,ob.matrix_world.translation.z))
 xy=math.hypot(max(abs(local.x)-dims[0]/2,0),max(abs(local.y)-dims[1]/2,0))-.28
 minActor=min(minActor,xy)
assert len(overlaps)==0 and minActor>=.08 and minCamera>=.20,(overlaps[:3],minActor,minCamera)
active=[o.name for o in bpy.data.objects if o.rigid_body and o.rigid_body.enabled]
assert len(active)==9,len(active)
S.frame_set(1)
root.select_set(True);bpy.context.view_layer.objects.active=root
out=O/"WAR121_P4_Studio11_Chair01Multiview_ColliderNavigation.blend"
assert not out.exists()
bpy.ops.wm.save_as_mainfile(filepath=str(out),check_existing=False,compress=True)
receipt={"status":"PASS_EXPERIMENTAL_CHAIR_REPLAY_FULL_NAV_NOT_ACCEPTED",
"sourceBlend":"WAR121_P4_Studio11_FurnitureCandidate_And_Nav.blend",
"outputBlend":str(out),"modelFitCenter":[cx,cy,0.],"expandedColliderCenter":list(center),
"expandedColliderDims":list(dims),"trainMedianIoU":fit["trainMedianIoU"],
"heldoutMedianIoU":fit["holdoutMedianIoU"],"heldoutStatus":"HEAVILY_OCCLUDED_LOW_IOU_NOT_GROUND_TRUTH",
"frameCount":169,"chairVsActorBVHOverlapFrames":len(overlaps),"minActorChairProxyClearanceM":minActor,
"minCameraChairMeshDistanceM":minCamera,"activeBodies":len(active),
"disabledCoarseChairCollider":old.name,"unverifiedFurnitureMarkerCount":len(bpy.data.collections["WAR121_P4_UnverifiedFurniture_NoColliders"].objects),
"limits":["Only one chair confident enough for active test","Cropped and occluded views not positive 3D GT","Table pedestal/sofa/second chair remain provisional","Body is kinematic, not Bullet dynamic response"]}
(O/"p4_multiview_collider_receipt.json").write_text(json.dumps(receipt,indent=2))
print("P4_REFINED_CHair_PASS",json.dumps(receipt),flush=True)
