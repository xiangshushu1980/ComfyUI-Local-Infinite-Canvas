# WAR-116 P9: isolated generic two-room portal demo. NOT Studio11 geometry.
import bpy,math,json,time
from mathutils import Vector
from pathlib import Path
OUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p9-portal-route-20261123")
OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)
S=bpy.context.scene;S.frame_start=1;S.frame_end=145;S.render.fps=24
S.render.engine="BLENDER_EEVEE";S.eevee.taa_render_samples=16
S.render.resolution_x=1920;S.render.resolution_y=1080
def mat(name,color):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);return m
floor_a=mat("ROOM_A_Ochre",(0.65,0.36,0.12))
floor_b=mat("ROOM_B_Slate",(0.16,0.50,0.45))
wall=mat("WALL_ColliderBlue",(0.22,0.3,0.5))
def cube(name,loc,scale,material):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
 o=bpy.context.object;o.name=name;o.dimensions=scale
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(material)
 return o
# A x<0, B x>0; opening centered at (0,0) width 1.8 m
cube("RoomA_Floor",(-2.5,0,-0.08),(5,5,0.16),floor_a)
cube("RoomB_Floor",(2.5,0,-0.08),(5,5,0.16),floor_b)
cube("WallUpperNorth",(0,1.7,1.5),(.22,1.6,3),wall)
cube("WallLowerSouth",(0,-1.7,1.5),(.22,1.6,3),wall)
for name,x in (("RoomA_Back",-5),("RoomB_Back",5)):
 cube(name,(x,0,1.5),(.2,5,3),wall)
for room,x in (("A",-2.5),("B",2.5)):
 cube("Room"+room+"_North",(x,2.5,1.5),(5,.2,3),wall)
 cube("Room"+room+"_South",(x,-2.5,1.5),(5,.2,3),wall)
def empty(name,position,display=.35):
 o=bpy.data.objects.new(name,None);S.collection.objects.link(o)
 o.empty_display_type="SPHERE";o.empty_display_size=display;o.location=position
 return o
start=empty("NAV_START_A",(-3.0,-0.8,1.60))
portal=empty("NAV_PORTAL_DoorCenter",(0,0,1.60))
end=empty("NAV_END_B",(3.0,0.8,1.60))
focus=empty("NAV_AIM_B",(4.25,0.0,1.60))
# Authoritative bounds for this synthetic demo, camera is a point+0.25m clearance.
colliders=[o for o in bpy.data.objects if o.name.startswith(("Wall","RoomA_Back","RoomB_Back","RoomA_North","RoomB_North","RoomA_South","RoomB_South"))]
def clearance(pt,ob,r=.25):
 # Works because boxes are axis aligned and dimensions are baked.
 x,y,z=pt
 return any(abs(pt[i]-ob.location[i])>ob.dimensions[i]/2+r for i in range(3))
# Predict a 3-anchor smooth route and create native source camera keys.
cam_data=bpy.data.cameras.new("P9_Source_CameraData");cam_data.lens=28
cam=bpy.data.objects.new("P9_Source_Camera",cam_data);S.collection.objects.link(cam)
cam.rotation_mode="QUATERNION"
control=[(1,Vector(start.location)),(73,Vector(portal.location)),(145,Vector(end.location))]
for f,loc in control:
 cam.location=loc
 cam.rotation_quaternion=(Vector(focus.location)-loc).to_track_quat("-Z","Y")
 cam.keyframe_insert(data_path="location",frame=f)
 cam.keyframe_insert(data_path="rotation_quaternion",frame=f)
# AutoCam plugin converted native keys to editable Bezier path + rig + bake.
assert bpy.context.preferences.addons.get("bl_ext.blender_org.autocam"),list(bpy.context.preferences.addons.keys())
bpy.ops.object.select_all(action="DESELECT");cam.select_set(True);bpy.context.view_layer.objects.active=cam
S.frame_set(1)
assert bpy.ops.autocam.camera_to_curve(frame_mode="CUSTOM",frame_start=1,frame_end=145,frame_step=2,tolerance=.01,spline_type="BEZIER")=={"FINISHED"}
curve=bpy.context.view_layer.objects.active;curve.name="P9_EDITABLE_PORTAL_ROUTE"
assert bpy.ops.autocam.build_camera_rig()=={"FINISHED"}
rig=curve.autocam.rigcam
aim=bpy.data.objects["AutoCam_Rig01_Aim"];aim.location=focus.location
# Collect evaluated rig trajectory before the bake operator modifies evaluation dependencies.
rig_before=[]
for fr in range(1,146):
 S.frame_set(fr)
 rig_before.append(rig.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world.translation.copy())
bpy.ops.object.select_all(action="DESELECT");curve.select_set(True);bpy.context.view_layer.objects.active=curve
bake=S.autocam_bake;bake.range_mode="SCENE";bake.step=1;bake.replace_scene_camera=True;bake.dof_mode="KEYFRAMES"
assert bpy.ops.autocam.bake_autocam()=={"FINISHED"}
baked=S.camera;baked.name="P9_BAKED_CAMERA"
trajectory=[];errors=[]
for f in range(1,146):
 S.frame_set(f)
 deps=bpy.context.evaluated_depsgraph_get()
 mp=rig_before[f-1]
 pb=baked.evaluated_get(deps).matrix_world.translation.copy()
 errors.append((mp-pb).length)
 trajectory.append([float(v) for v in pb])
# Evaluate wall clearance numerically; also check crossover is inside portal.
collisions=[{"frame":i+1,"collider":o.name} for i,pt in enumerate(trajectory) for o in colliders if not clearance(pt,o)]
crossings=[p for p in trajectory if abs(p[0])<.16]
doorOK=bool(crossings) and all(abs(p[1])<.9-.25 for p in crossings)
report={"sceneType":"SYNTHETIC_TWO_ROOM_DEMO_NOT_STUDIO11","status":"PASS" if not collisions and doorOK and max(errors)<.005 else "FAILED",
"frames":145,"fps":24,"start":list(start.location),"portal":list(portal.location),"end":list(end.location),
"openingWidth":1.8,"clearanceRadius":.25,"collisions":collisions[:30],"collisionCount":len(collisions),
"crossingSamples":crossings,"doorOK":doorOK,"maxRigBakeError":max(errors),"samples":[trajectory[i-1] for i in (1,36,73,109,145)],
"bezierPoints":sum(len(sp.bezier_points) for sp in curve.data.splines if sp.type=="BEZIER"),"camera":baked.name,"route":curve.name}
S.frame_set(1)
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=="VIEW_3D":
   area.spaces.active.region_3d.view_perspective="CAMERA"
   area.spaces.active.shading.type="SOLID"
assert report["status"]=="PASS",json.dumps({"collisions":report["collisions"][:4],"count":report["collisionCount"],"doorOK":doorOK,"maxRigBakeError":max(errors)})
output=OUT/"WAR116_P9_PortalRoute_AtoB_AutoCam_145f.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(output),check_existing=False,compress=True)
report["file"]=str(output)
(OUT/"p9-report.json").write_text(json.dumps(report,indent=2,ensure_ascii=False))
print("P9_PORTAL_PASS",json.dumps(report,ensure_ascii=False),flush=True)
