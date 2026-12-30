"""WAR-121 P4: create one independently identified high-confidence chair collider,
retain 3 uncertain furniture candidates as non-colliding semantic anchors.
Re-run 169-frame moving person and camera against new chair box.
No modifications to source P3 .blend.
"""
import bpy,json,math,time,hashlib
from pathlib import Path
from mathutils import Vector
OUT=Path("I:/BlenderAssets/Incoming/WAR121-P4-20261123")
SRC=Path("I:/BlenderAssets/Incoming/WAR121-P3-20261123")
D=json.loads((OUT/"p4_multiview_furniture_candidates.json").read_text())
R=json.loads((SRC/"p3_blender_report_follow.json").read_text())
S=bpy.context.scene
assert bpy.app.version[:2]==(5,3)
assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
assert S.frame_end==169 and S.camera.name=="P3_Studio11_AutoCam_Baked"
assert not bpy.data.collections.get("WAR121_P4_FurnitureColliders")
coll=bpy.data.collections.new("WAR121_P4_FurnitureColliders")
candidate=bpy.data.collections.new("WAR121_P4_UnverifiedFurniture_NoColliders")
S.collection.children.link(coll);S.collection.children.link(candidate)
reliable=[p for p in D["candidates"] if p['highConfidenceGeometrySeed']]
assert len(reliable)==1,[p['id'] for p in reliable]
def add_root(col,label,position,status,meta):
 o=bpy.data.objects.new(label,None);col.objects.link(o)
 o.location=position;o.empty_display_type="CUBE";o.empty_display_size=.25
 o.show_in_front=True;o.show_name=True
 o['war121_source']='YOLO11m-seg 7 frames + 500k Gaussian spatial voting + floor-contact ray'
 o['evidence_id']=meta['id'];o['category']=meta['class'];o['status']=status
 o['confidence_median']=meta['medianScore']
 o['frames_observed']=','.join(str(f) for f in meta['frames'])
 o['cropped_views']=int(meta['croppedObservations'])
 o['floor_support_points']=int(meta['floorSupportPoints'])
 o['3d_mask_voted_points']=int(meta['maskVotedPointsN'])
 o['approx_location_method']='floor contact weighted by detections, not GT annotated'
 return o
def proxy_extents(g):
 xy=g['centerFootXY'];lo=g['maskMatchedBoundsXYZ'][0];hi=g['maskMatchedBoundsXYZ'][1]
 # Conservative blended XY range: contact foot ±0.13 plus visible 3D splat bounds.
 x0=min(lo[0],xy[0]-.13)-.06
 x1=max(hi[0],xy[0]+.13)+.06
 y0=min(lo[1],xy[1]-.13)-.06
 y1=max(hi[1],xy[1]+.13)+.06
 z1=max(.90,min(1.20,hi[2]+.15))
 return [x0,y0,0.],[x1,y1,z1]
active=[]
for p in reliable:
 lo,hi=proxy_extents(p)
 dims=[hi[i]-lo[i] for i in range(3)]
 ctr=[(lo[i]+hi[i])/2 for i in range(3)]
 root=add_root(coll,"P4_Chair_01_AutoSemantic",ctr,"provisional_active_navigation_test",p)
 root['bounds_min_m']=lo;root['bounds_max_m']=hi
 root['uncertainty']='conservative union of floor ray and PLY segmented surface; exact 3D chair bounding box unverified'
 bpy.ops.mesh.primitive_cube_add(size=1,location=ctr)
 ob=bpy.context.object;ob.name="P4_Chair_01_ApproxBox_Collider"
 for collection in list(ob.users_collection):collection.objects.unlink(ob)
 coll.objects.link(ob)
 ob.dimensions=dims
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 prior=ob.matrix_world.copy();ob.parent=root;ob.matrix_world=prior
 ob.display_type="WIRE";ob.show_name=True;ob.show_in_front=True
 ob.hide_render=True
 ob.color=(.95,.4,.12,.7)
 ob['semantic_category']='chair'
 ob['semantic_origin']='YOLO11m-seg'
 ob['collision_quality']='approximate_conservative'
 ob['source_frames']=root['frames_observed']
 bpy.context.view_layer.objects.active=ob
 bpy.ops.rigidbody.object_add()
 ob.rigid_body.type='PASSIVE';ob.rigid_body.collision_shape='BOX'
 active.append(ob)
# keep uncertain detections as anchors only, no physical obstacles.
pending=[]
for p in D['candidates']:
 if p['highConfidenceGeometrySeed']:continue
 xyz=[*p['centerFootXY'],.55]
 o=add_root(candidate,p['id']+"_Unverified",xyz,"UNVERIFIED_NO_COLLIDER",p)
 o['reason']="cropped imagery / insufficient 3D floor support / ambiguous object extent"
 o.empty_display_size=.2
 pending.append(o.name)
# Do not fabricate table support collider from mixed visible points.
tbl=bpy.data.objects['WAR121_R2_Auto_Table_01']
tbl['p4_support_status']='UNVERIFIED; low points ambiguous, no new support collider'
tbl['p4_support_evidence']='p4_table_support_inspection.json'
# true overlap capsule vs new chair collider, not just XY; sample 169 frames.
from mathutils.bvhtree import BVHTree
actor=bpy.data.objects['P3_KinematicPerson_Capsule']
camera=bpy.data.objects['P3_Studio11_AutoCam_Baked']
act_faces=[tuple(p.vertices) for p in actor.data.polygons]
chair=active[0]
chair_vertices=[chair.matrix_world@v.co for v in chair.data.vertices]
chair_faces=[tuple(p.vertices) for p in chair.data.polygons]
chair_bvh=BVHTree.FromPolygons(chair_vertices,chair_faces,all_triangles=False,epsilon=1e-7)
act_overlaps=[];camera_nearest=[];act_xy_clearances=[]
def clearance(point,obj,r):
 objz=obj.matrix_world.translation.z
 local=obj.matrix_world.inverted()@Vector((point.x,point.y,objz))
 return math.hypot(max(abs(local.x)-obj.dimensions.x/2,0),max(abs(local.y)-obj.dimensions.y/2,0))-r
for fr in range(1,170):
 S.frame_set(fr);deps=bpy.context.evaluated_depsgraph_get()
 p=actor.evaluated_get(deps).matrix_world.translation.copy()
 c=camera.evaluated_get(deps).matrix_world.translation.copy()
 actor_world=[actor.evaluated_get(deps).matrix_world@v.co for v in actor.data.vertices]
 b=BVHTree.FromPolygons(actor_world,act_faces,all_triangles=False,epsilon=1e-7)
 pair=b.overlap(chair_bvh)
 if pair:act_overlaps.append({'frame':fr,'triangles':len(pair)})
 act_xy_clearances.append(clearance(p,chair,.28))
 # camera at 1.6m is above collider top (~0.95m); full vertical distance sphere check
 near=chair_bvh.find_nearest(c)
 camera_nearest.append((near[0]-c).length if near[0] is not None else 100)
assert not act_overlaps,act_overlaps[:10]
assert min(act_xy_clearances)>=0.04,min(act_xy_clearances)
assert min(camera_nearest)>=0.20
# Maintain source P3 GUI defaults; preserve existing active 8 + one new 9
S.frame_set(1)
allactive=[o.name for o in bpy.data.objects if o.rigid_body and o.rigid_body.enabled]
assert len(allactive)==9,allactive
output=OUT/"WAR121_P4_Studio11_FurnitureCandidate_And_Nav.blend"
assert not output.exists()
bpy.ops.object.select_all(action='DESELECT')
root.select_set(True);bpy.context.view_layer.objects.active=root
bpy.ops.wm.save_as_mainfile(filepath=str(output),check_existing=False,compress=True)
receipt={"status":"CHAIR1_COLLIDER_AND_P3_REPLAY_PASS_WITH_LIMITATIONS",
 "sourceP3":bpy.data.filepath if False else str(SRC/"WAR121_P3_Studio11_FollowActor_AutoCam_CoarseConstrained.blend"),
 "outputBlend":str(output),"blender":bpy.app.version_string,"reliableFurnitureCount":len(reliable),
 "activeFurnitureCollider":chair.name,"chairDimensionsM":[round(float(x),4) for x in chair.dimensions],
 "chairCenterM":[round(float(x),4) for x in chair.matrix_world.translation],
 "chairBoundingRangeWorld":[lo,hi],
 "uncertainFurnitureMarkers":pending,"uncertainHaveCollider":False,
 "actorMeshOverlapFrameCount":len(act_overlaps),"actorMinXYClearanceOutsideRadiusM":round(min(act_xy_clearances),4),
 "cameraMinDistanceToChairSurfaceM":round(min(camera_nearest),4),"cameraSafetyRadiusM":.20,
 "totalActiveRigidBodies":len(allactive),"completeValidation":False,
 "additionalLimits":["Only one chair passes automatic evidence filter","Chair bounding shape conservative Box, actual legs/back and world yaw unknown",
 "Sofa and partial chair candidates excluded from active path obstacles","Existing table support unresolved, no invented table legs",
 "No actual Blender Bullet simulation of actor collision response"]}
(OUT/"p4_blender_furniture_receipt.json").write_text(json.dumps(receipt,indent=2))
print("P4_FURNITURE_BLENDER_PASS",json.dumps(receipt),flush=True)
