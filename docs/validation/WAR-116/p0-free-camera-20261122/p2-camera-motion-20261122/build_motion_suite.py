# WAR-116 P4: real Blender 5.3 CPU rig + editable camera movement demonstrations.
# Load P2 orbit45 .blend read-only, save only independent P4 project.
import bpy, math, json, time, traceback
from pathlib import Path
from mathutils import Vector
OUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p4-movement-suite-20261122")
OUT.mkdir(parents=True,exist_ok=True)
S=bpy.context.scene; S.frame_start=1;S.frame_end=141;S.render.fps=24
target=Vector((2.60,-1.32,1.47))
report={"blender":bpy.app.version_string,"source":bpy.data.filepath,"modes":{}}
def sample(cam):
 v={}
 for f in (1,71,141):
  S.frame_set(f);bpy.context.view_layer.update()
  ev=cam.evaluated_get(bpy.context.evaluated_depsgraph_get())
  mat=ev.matrix_world.copy()
  v[str(f)]={"pos":[round(float(x),5) for x in mat.translation],"quat":[round(float(q),5) for q in mat.to_quaternion()]}
 return v
def newcam(label,keys):
 d=bpy.data.cameras.new("WAR116_"+label+"_data");d.lens=22
 c=bpy.data.objects.new("WAR116_"+label,d);S.collection.objects.link(c)
 c.rotation_mode="QUATERNION"
 for frame,pos,aim in keys:
  c.location=pos;c.rotation_quaternion=(Vector(aim)-Vector(pos)).to_track_quat("-Z","Y")
  c.keyframe_insert(data_path="location",frame=frame)
  c.keyframe_insert(data_path="rotation_quaternion",frame=frame)
 report["modes"][label]={"camera":c.name,"source":"Blender native keyframed camera; independent of addon","samples":sample(c)}
 return c
try:
 assert "WAR116_P2_Studio11_AutoCamOrbit45_141f.blend" in bpy.data.filepath
 assert bpy.context.preferences.addons.get("bl_ext.blender_org.add_camera_rigs")
 old=S.camera
 # Dolly and Crane reuse actual Add Camera Rigs operator and their documented controls.
 for name in ("DOLLY","CRANE"):
  bpy.ops.object.select_all(action="DESELECT")
  res=bpy.ops.object.build_camera_rig(mode=name)
  assert res=={"FINISHED"}
  rig=bpy.context.view_layer.objects.active;cam=S.camera
  rig.name="WAR116_P4_"+name+"_Rig"
  cam.name="WAR116_P4_"+name+"_Camera"
  if name=="DOLLY":
   rig.location=(4.1,-0.7,0)
   for f,y in ((1,0),(71,0.35),(141,0.7)):
    rig.location.y=-0.7+y;rig.keyframe_insert(data_path="location",frame=f)
  else:
   rig.location=(4.1,-0.7,0)
   for f,h,arm in ((1,1.0,1.0),(71,1.2,1.15),(141,1.4,1.3)):
    rig.pose.bones["Crane_Height"].scale.y=h
    rig.pose.bones["Crane_Arm"].scale.y=arm
    rig.pose.bones["Crane_Height"].keyframe_insert(data_path="scale",frame=f)
    rig.pose.bones["Crane_Arm"].keyframe_insert(data_path="scale",frame=f)
  report["modes"][name]={"operator":"bpy.ops.object.build_camera_rig","rig":rig.name,"camera":cam.name,"samples":sample(cam),
                         "control":("armature/root location" if name=="DOLLY" else "Crane_Height.scale.y and Crane_Arm.scale.y")}
 # Native complementary moves: actual editable camera actions (already baked natively).
 truck=newcam("Truck",[ (1,(4.50,0.20,1.55),target),(71,(4.50,-0.15,1.55),target),(141,(4.50,-0.50,1.55),target)])
 dolly_out=newcam("Pull",[ (1,(4.2,-0.45,1.55),target),(71,(4.55,-0.45,1.55),target),(141,(4.90,-0.45,1.55),target)])
 pan=newcam("PanTilt",[ (1,(4.6,-0.3,1.55),(2.6,-1.9,1.1)),(71,(4.6,-0.3,1.55),(2.6,-1.3,1.5)),(141,(4.6,-0.3,1.55),(2.6,-0.8,2.0))])
 # Moving proxy subject and following camera; both remain independently editable.
 t=bpy.data.objects.new("WAR116_P4_FollowTarget",None);S.collection.objects.link(t)
 keys=[]
 for f,aim in ((1,(2.6,-1.2,1.5)),(71,(2.6,-0.8,1.5)),(141,(2.6,-0.4,1.5))):
  t.location=aim;t.keyframe_insert(data_path="location",frame=f)
  keys.append((f,(aim[0]+1.7,aim[1]+0.55,1.67),aim))
 follow=newcam("Follow",keys)
 report["modes"]["Follow"]["target"]=t.name
 # Mechanical invariants. Rotation-only has identical world location; moving cameras must move.
 def delta(label):
  r=report["modes"][label]["samples"]
  return (Vector(r["1"]["pos"])-Vector(r["141"]["pos"])).length
 assert delta("PanTilt") < 1e-5
 assert all(delta(k)>0.15 for k in ["DOLLY","CRANE","Truck","Pull","Follow"])
 assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
 S.camera=old
 out=OUT/"WAR116_P4_Studio11_CameraMovementSuite_141f.blend"
 bpy.ops.wm.save_as_mainfile(filepath=str(out),check_existing=False,compress=True)
 report["output"]=str(out);report["status"]="PASS"
 print("P4_PASS",json.dumps({k:{"first":v["samples"]["1"]["pos"],"last":v["samples"]["141"]["pos"]} for k,v in report["modes"].items()}),flush=True)
except Exception:
 report["status"]="FAILED";report["error"]=traceback.format_exc()
 print("P4_FAIL",report["error"],flush=True)
 raise
finally:
 (OUT/"suite-report.json").write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding="utf-8")
