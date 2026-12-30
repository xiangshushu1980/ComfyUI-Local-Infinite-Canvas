# WAR-121 / P3 live Blender 5.3 scene validation against Studio11 R2 ground geometry.
# Source R2 open read-only. CPU-only scene manipulation, no rendering.
import bpy,math,json,time
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
T0=time.perf_counter()
OUT=Path("I:/BlenderAssets/Incoming/WAR121-P3-20261123")
data=json.loads((OUT/"p3_cpu_routes_v2.json").read_text())
# Independent route revision from coarse-BVH-aware A*, preserving original v1 evidence.
coarse_routes=json.loads((OUT/"p3_coarse_constrained_routes.json").read_text())["results"]
assert all(coarse_routes[k]["status"]=="PASS_COARSE_BVH_GRID_CANDIDATE" for k in ("person","camera"))
for k in ("person","camera"):
 data["results"][k]["waypoints"]=coarse_routes[k]["waypoints"]
 data["results"][k]["sampledPolylineXY"]=coarse_routes[k]["samplesXY"]

SRC=bpy.data.filepath
assert 'WAR121_R2_Studio11_AutoTable_AutoGeometryPassage' in SRC,SRC
assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
assert bpy.app.version[:2]==(5,3)
S=bpy.context.scene
S.frame_start=1;S.frame_end=169;S.render.fps=24
S.unit_settings.system="METRIC";S.unit_settings.scale_length=1
G=data['wallFromAutoGeometry'];T=data['tableFromAutoYOLO']
x=G['xWallM'];ylo=G['yMinM'];yhi=G['yMaxM'];z=G['openingTopZEstimateM']
root=bpy.data.collections.new("WAR121_P3_Studio11_NAV")
S.collection.children.link(root)
NAV=bpy.data.collections.new("P3_Navigation_Objects")
PROXY=bpy.data.collections.new("P3_RegionalFloor_AndWallProxies")
ANIM=bpy.data.collections.new("P3_Actor_And_CameraPaths")
root.children.link(NAV);root.children.link(PROXY);root.children.link(ANIM)
# baseline R2 present and active. No mutations to source file, only derived scene.
def relocate(o,col):
 for c in list(o.users_collection):c.objects.unlink(o)
 col.objects.link(o)
def mat(name,col):
 m=bpy.data.materials.get(name) or bpy.data.materials.new(name)
 m.diffuse_color=(*col,1.0)
 return m
green=mat("P3_Actor_Green",(.05,.9,.5))
blue=mat("P3_WallProxy_Blue",(.12,.22,.9))
floor_m=mat("P3_FloorProxy_Gray",(.24,.26,.32))
def passive_box(name,position,dimensions,category,material):
 bpy.ops.mesh.primitive_cube_add(size=1,location=position)
 o=bpy.context.object
 o.name=name
 relocate(o,PROXY)
 o.dimensions=dimensions
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(material)
 o.display_type="WIRE";o.show_in_front=True;o.hide_render=True;o.show_name=True
 o["war121_p3_source"]="Gaussian-derived door wall plane + local approximation"
 o["semantic_category"]=category
 bpy.context.view_layer.objects.active=o
 bpy.ops.rigidbody.object_add()
 o.rigid_body.type="PASSIVE";o.rigid_body.collision_shape="BOX"
 return o
# Regional wall ends are approximate: search scope x/y from R2, not complete room.
walls=[
 passive_box("P3_Wall_LeftOfOpening",(x,(-3.0+ylo)/2,z/2),(.15,ylo+3.0,z),"wall_local_proxy",blue),
 passive_box("P3_Wall_RightOfOpening",(x,(.6+yhi)/2,z/2),(.15,.6-yhi,z),"wall_local_proxy",blue)]
floor=passive_box("P3_Floor_LocalSupport_Inferred",((-.8+4.7)/2,(-3+.6)/2,-.065),(5.5,3.6,.13),"region_floor_proxy",floor_m)
floor["not_globally_validated"]=True
floor["foot_support_test"]="p3_cpu_routes_v2.json: 500k Gaussian near z=0; radius 0.23m; min 18 splats"
# explicit semantic labels and anchors, not hard-coded numerical positions
table_obj=bpy.data.objects["WAR121_R2_Auto_Table_01"]
portal=bpy.data.objects["WAR121_R2_AutoGeometry_OpenPassage_01"]
def empty(name,xyz,category):
 o=bpy.data.objects.new(name,None);NAV.objects.link(o)
 o.empty_display_type="SPHERE";o.empty_display_size=.16;o.show_name=True
 o.location=xyz;o["navigation_category"]=category
 return o
start_xy=data["results"]["person"]["waypoints"][0]
end_xy=data["results"]["person"]["waypoints"][-1]
navstart=empty("P3_Start_FromLivingSide",(start_xy[0],start_xy[1],.05),"room_approx_living")
navend=empty("P3_End_BeyondTable",(end_xy[0],end_xy[1],.05),"table_far_side")
doorcenter=empty("P3_Passage_AutoCenter",(x,(ylo+yhi)/2,.85),"geometry_open_passage")
navstart["source"]="auto passage + 1.0m offset; floor support tested"
navend["source"]="auto table long-side extent + far-side goal; floor support tested"
# 3D capsule mesh with Blender Rigid Body collision_shape CAPSULE and animation.
r=.28;bodyh=1.70;seg=24
ring=[(.0,0.0),(.038,math.sqrt(r*r-(r-.038)**2)),(.11,math.sqrt(r*r-(r-.11)**2)),(.20,math.sqrt(r*r-(r-.20)**2)),(r,r)]
# param ring z=0..r hemisphere from bottom pole
prof=[]
for dz,rad in ring:prof.append((dz,rad))
for height in (r,bodyh-r):prof.append((height,r))
for dz,rad in reversed(ring[:-1]):prof.append((bodyh-dz,rad))
verts=[(rad*math.cos(j*math.tau/seg),rad*math.sin(j*math.tau/seg),height)
 for height,rad in prof for j in range(seg)]
faces=[]
for k in range(len(prof)-1):
 for j in range(seg):
  a=k*seg+j;b=k*seg+(j+1)%seg;c=(k+1)*seg+(j+1)%seg;dd=(k+1)*seg+j
  faces.append((a,b,c,dd))
mes=bpy.data.meshes.new("P3_ActorCapsule_R028_H170")
mes.from_pydata(verts,[],faces);mes.update()
actor=bpy.data.objects.new("P3_KinematicPerson_Capsule",mes);ANIM.objects.link(actor)
actor.data.materials.append(green)
actor.show_name=True;actor.show_in_front=True
actor["capsule_radius_m"]=r;actor["capsule_height_m"]=bodyh
actor["route_source"]="p3_coarse_constrained_routes.json"
actor["simulation_kind"]="kinematic Blender Rigidbody; per-frame deterministic path; not dynamic physics response"
bpy.ops.object.select_all(action="DESELECT")
actor.select_set(True);bpy.context.view_layer.objects.active=actor
bpy.ops.rigidbody.object_add()
actor.rigid_body.type="ACTIVE";actor.rigid_body.collision_shape="CAPSULE";actor.rigid_body.kinematic=True
# Angle of capsule and route marks; parent-independent actor moves in true world coords.
def arclength_route(poly,frame,frames=169):
 pos=[Vector((q[0],q[1])) for q in poly]
 d=[0.]
 for a,b in zip(pos,pos[1:]):d.append(d[-1]+(b-a).length)
 v=(frame-1)/(frames-1)*d[-1]
 for i in range(1,len(d)):
  if v<=d[i]+1e-9:
   t=0 if d[i]==d[i-1] else (v-d[i-1])/(d[i]-d[i-1])
   a=pos[i-1].lerp(pos[i],max(0.,min(1.,t)))
   return a,d[-1]
 return pos[-1],d[-1]
personRoute=data["results"]["person"]["waypoints"]
cameraRoute=data["results"]["camera"]["waypoints"]
for frame in range(1,170):
 p,length=arclength_route(personRoute,frame)
 prev,_=arclength_route(personRoute,max(1,frame-1))
 nxt,_=arclength_route(personRoute,min(169,frame+1))
 direction=nxt-prev
 actor.location=(p.x,p.y,0)
 actor.rotation_euler.z=math.atan2(direction.y,direction.x)
 actor.keyframe_insert(data_path="location",frame=frame)
 actor.keyframe_insert(data_path="rotation_euler",frame=frame)
# real curve geometry for inspection: 3D path with height for person foot
def curve_for_points(name,pts,zheight,material):
 c=bpy.data.curves.new(name+"Curve","CURVE");c.dimensions="3D";c.resolution_u=12
 sp=c.splines.new("POLY");sp.points.add(len(pts)-1)
 for i,p in enumerate(pts):sp.points[i].co=(p[0],p[1],zheight,1)
 c.bevel_depth=.012;c.bevel_resolution=2
 obj=bpy.data.objects.new(name,c);ANIM.objects.link(obj)
 obj.data.materials.append(material);obj.hide_render=True;obj.show_in_front=True
 return obj
curve_for_points("P3_Person_AStar_ProxyRoute",personRoute,.05,green)
# camera trajectory with AutoCam Free 2.1.1. Native source camera first.
camdata=bpy.data.cameras.new("P3_AutoCam_Source_Data")
camdata.lens=28
source=bpy.data.objects.new("P3_Camera_Source_Editable",camdata);ANIM.objects.link(source)
source.rotation_mode="QUATERNION"
# Camera trails the person's tested path by fixed world XY offset, in the same Studio11.
# Target is the capsule's approximate head, not an obstructed tabletop centre.
follow_dx=.8;follow_dy=-.5;head_z=1.45
aim=Vector((0,0,head_z))
for frame in range(1,170):
 p,_=arclength_route(personRoute,frame)
 source.location=(p.x+follow_dx,p.y+follow_dy,1.6)
 target=Vector((p.x,p.y,head_z))
 source.rotation_quaternion=(target-source.location).to_track_quat("-Z","Y")
 source.keyframe_insert(data_path="location",frame=frame)
 source.keyframe_insert(data_path="rotation_quaternion",frame=frame)
assert bpy.context.preferences.addons.get("bl_ext.blender_org.autocam"),"AutoCam Free addon unavailable"
bpy.ops.object.select_all(action="DESELECT")
source.select_set(True);bpy.context.view_layer.objects.active=source
S.frame_set(1)
op=bpy.ops.autocam.camera_to_curve(frame_mode="CUSTOM",frame_start=1,frame_end=169,frame_step=2,tolerance=.01,spline_type="BEZIER")
assert op=={'FINISHED'},op
cv=bpy.context.view_layer.objects.active
cv.name="P3_AutoCam_Free_Editable_Curve"
res=bpy.ops.autocam.build_camera_rig()
assert res=={'FINISHED'},res
rig=cv.autocam.rigcam
aimobj=bpy.data.objects.get("AutoCam_Rig01_Aim")
if not aimobj:
 aimobj=next((o for o in bpy.data.objects if o.name.startswith("AutoCam_Rig") and o.name.endswith("_Aim")),None)
assert aimobj is not None
for frame in range(1,170):
 p,_=arclength_route(personRoute,frame)
 aimobj.location=(p.x,p.y,head_z)
 aimobj.keyframe_insert(data_path="location",frame=frame)
rig_points=[]
for fr in range(1,170):
 S.frame_set(fr)
 rig_points.append(rig.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world.translation.copy())
bpy.ops.object.select_all(action="DESELECT")
cv.select_set(True);bpy.context.view_layer.objects.active=cv
bake=S.autocam_bake;bake.range_mode="SCENE";bake.step=1;bake.replace_scene_camera=True;bake.dof_mode="KEYFRAMES"
assert bpy.ops.autocam.bake_autocam()=={'FINISHED'}
baked=S.camera;baked.name="P3_Studio11_AutoCam_Baked"
baked.hide_render=False
framepoints=[];bake_errors=[];person_positions=[]
def obbdist(px,py,obj):
 # oriented local XY coords, dimensions from Blender object
 v=obj.matrix_world.inverted()@Vector((px,py,obj.matrix_world.translation.z))
 return math.hypot(max(abs(v.x)-obj.dimensions.x/2,0),max(abs(v.y)-obj.dimensions.y/2,0))
table=bpy.data.objects["WAR121_R2_Auto_Table_01_Collider_Top"]
proxies=[table]+walls+[bpy.data.objects[k] for k in ("WAR121_R2_AutoPassage_01_Collider_Left","WAR121_R2_AutoPassage_01_Collider_Right","WAR121_R2_AutoPassage_01_Collider_Lintel")]
def box_clearance(p,z0,z1,radius):
 vals=[]
 for ob in proxies:
  low=ob.matrix_world.translation.z-ob.dimensions.z/2
  high=ob.matrix_world.translation.z+ob.dimensions.z/2
  if z1<low or z0>high:continue
  vals.append((obbdist(p.x,p.y,ob)-radius,ob.name))
 return min(vals,default=(999.,None))
person_qa=[];camera_qa=[]
for fr in range(1,170):
 S.frame_set(fr);deps=bpy.context.evaluated_depsgraph_get()
 pp=actor.evaluated_get(deps).matrix_world.translation.copy()
 cp=baked.evaluated_get(deps).matrix_world.translation.copy()
 framepoints.append(cp);person_positions.append(pp)
 bake_errors.append((cp-rig_points[fr-1]).length)
 person_qa.append({"frame":fr,"p":[round(float(v),4) for v in pp],"nearestCollider":box_clearance(pp,0,1.7,.28)})
 camera_qa.append({"frame":fr,"p":[round(float(v),4) for v in cp],"nearestCollider":box_clearance(cp,1.4,1.8,.20)})
# coarse mesh as diagnostic baseline, not active obstacle (many false surface positives)
coarse=next(o for o in bpy.data.objects if o.name.startswith("WAR116_P10_Studio11_GS_Collision"))
bvh=BVHTree.FromObject(coarse,bpy.context.evaluated_depsgraph_get());inv=coarse.matrix_world.inverted()
def raw_dist(pos):
 p=Vector(pos);t=bvh.find_nearest(inv@p)
 return (coarse.matrix_world@t[0]-p).length if t[0] is not None else 10.
rawp=[];rawc=[]
for fr,(p,cam) in enumerate(zip(person_positions,framepoints),1):
 dist=min(raw_dist((p.x,p.y,zz)) for zz in (.75,1.1,1.4))
 rawp.append({"frame":fr,"closestSurfaceDistM":round(dist,4)})
 dc=raw_dist(cam);rawc.append({"frame":fr,"closestSurfaceDistM":round(dc,4)})
CROSS=[q for q in person_qa if abs(q["p"][0]-x)<.075]
cross_camera=[q for q in camera_qa if abs(q["p"][0]-x)<.075]
result={
 "status":"FOLLOW_PILOT_REQUIRES_VIEW_QA",
 "source":SRC,"blender":bpy.app.version_string,"fps":S.render.fps,"frames":169,
 "source5MGaussians":len(bpy.data.objects["Studio11_Gaussian_5M"].data.points),
 "actor":{"name":actor.name,"collisionShape":actor.rigid_body.collision_shape,"kinematic":bool(actor.rigid_body.kinematic),"radius":r,"height":bodyh,"roughLengthM":length},
 "floorProxy":{"name":floor.name,"inferred":True},
 "wallProxyNames":[o.name for o in walls],
 "camera":{"name":baked.name,"autoCamCurve":cv.name,"numCurvePoints":sum(len(sp.bezier_points) for sp in cv.data.splines if sp.type=="BEZIER"),"maxRigToBakedPositionDeltaM":max(bake_errors)},
 "person":{"minProxyClearanceOverRadiusM":min(x["nearestCollider"][0] for x in person_qa),"collidingFramesProxy":[x["frame"] for x in person_qa if x["nearestCollider"][0]<0],"doorCrossingFrames":CROSS},
 "cameraCheck":{"minProxyClearanceOverRadiusM":min(x["nearestCollider"][0] for x in camera_qa),"collidingFramesProxy":[x["frame"] for x in camera_qa if x["nearestCollider"][0]<0],"doorCrossingFrames":cross_camera},
 "coarseGlobalMeshQA":{"personFrameBelowBodyRadius":sum(x["closestSurfaceDistM"]<.28 for x in rawp),"cameraFrameBelowSphereRadius":sum(x["closestSurfaceDistM"]<.20 for x in rawc),
 "personMinDistM":min(x["closestSurfaceDistM"] for x in rawp),"cameraMinDistM":min(x["closestSurfaceDistM"] for x in rawc),
 "personFirstIssues":[x for x in rawp if x["closestSurfaceDistM"]<.28][:15],
 "cameraFirstIssues":[x for x in rawc if x["closestSurfaceDistM"]<.2][:15],
 "limit":"BVH nearest-surface warning on original 15cm voxel collision mesh, cannot distinguish intended floor contact vs reconstruction artifact without filtering and signed-inside test"},
 "bakeSampleFrames":[{"frame":i,"camera":[float(v) for v in framepoints[i-1]],"actor":[float(v) for v in person_positions[i-1]]} for i in (1,32,64,96,128,169)],
 "cpuRoutes":str(OUT/"p3_coarse_constrained_routes.json"),"cameraPaths":[[float(v) for v in p] for p in framepoints],
 "actorPaths":[[float(v) for v in p] for p in person_positions],
 "elapsedSeconds":round(time.perf_counter()-T0,3),
 "limitations":["sampled floor is local; complete real wall/table legs/chairs/sofa not reconstructed",
 "Blender kinematic rigid body animation is not a Bullet response simulation",
 "P10 global mesh proximity alerts are independent blockers; do not assert unconditional physical navigation PASS",
 "director framing/visibility, active camera view not yet visually judged"]
}
# P3 constrained status reflects Blender per-frame BVH warnings, not only 2D candidate.
result["status"]=("PASS_RECORDED_PATHS_COARSE_BVH_PROXIMITY_SAMPLED" if
  result["coarseGlobalMeshQA"]["personFrameBelowBodyRadius"]==0 and
  result["coarseGlobalMeshQA"]["cameraFrameBelowSphereRadius"]==0 and
  len(result["person"]["collidingFramesProxy"])==0 and
  len(result["cameraCheck"]["collidingFramesProxy"])==0
  else "FAIL_CONSTRAINED_BVH_OR_PROXY")
result["coarseMethod"]="BVH minimum surface distance at person body z=.75/1.1/1.4 and camera lens z=1.6; not a full mesh-mesh signed overlap"
result["AStarGridCandidate"]={k:{key:val for key,val in coarse_routes[k].items() if key in ["status","minBVHClearanceM","meshCountBelowRadius","sampleCount","validGridCount"]} for k in ("person","camera")}
# Check actor/camera mutual clearance; fixed world offset means both move safely only
# if actual AutoCam fitting has not deformed the camera path too close to the capsule.
separations=[math.hypot(p.x-c.x,p.y-c.y) for p,c in zip(person_positions,framepoints)]
result["follow"]={"cameraOffsetXYM":[follow_dx,follow_dy],"headAimZ":head_z,
 "minHorizontalCameraActorDistanceM":min(separations),
 "minCameraActorSpatialDistanceM":min((Vector((p.x,p.y,head_z))-c).length for p,c in zip(person_positions,framepoints)),
 "framesUnder0p55m":sum(v<.55 for v in separations),
 "cameraToActorFrame0M":separations[0],
 "target":"moving person capsule head"}
if result["follow"]["framesUnder0p55m"]>0:
 result["status"]="FAIL_CAMERA_ACTOR_MUTUAL_CLEARANCE"
# Separate exact coarse triangle overlap and camera-view ray QA performed after final reopen.
# Make accessible for review, original scene source unchanged
S.frame_set(1)
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=="VIEW_3D":
   area.spaces.active.region_3d.view_perspective="CAMERA"
   area.spaces.active.shading.type="MATERIAL" if False else "SOLID"
newblend=OUT/"WAR121_P3_Studio11_FollowActor_AutoCam_CoarseConstrained.blend"
assert not newblend.exists()
bpy.ops.wm.save_as_mainfile(filepath=str(newblend),check_existing=False,compress=True)
result["outputBlend"]=str(newblend)
(OUT/"p3_blender_report_follow.json").write_text(json.dumps(result,indent=2))
print("WAR121_P3_SCENE_RESULT",json.dumps({k:v for k,v in result.items() if k not in ["cameraPaths","actorPaths","bakeSampleFrames","limitations"]},ensure_ascii=False)[:7000],flush=True)
