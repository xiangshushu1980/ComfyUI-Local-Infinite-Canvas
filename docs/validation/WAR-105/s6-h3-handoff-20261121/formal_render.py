"""WAR-105 S6 formal B-normal approved route/speed Blender preview.
Load frozen S5 normal DRAFT Blender; DO NOT modify original.
Export 144 original frames, editable formal blend, clean plates, 144 camera & actor transforms.
"""
import bpy,json,sys,time,traceback,math
from pathlib import Path
from mathutils import Vector
HERE=Path(__file__).resolve().parent
OUT=Path(r"I:\BlenderAssets\Incoming\WAR105-s6-formal-h3-handoff-20261121")
OUT.mkdir(exist_ok=True,parents=True)
FRAMES=OUT/"frames"
FRAMES.mkdir(exist_ok=True)
REPORT={"project":"WAR-105","stage":"S6_FORMAL_BLENDER_REFERENCE",
        "status":"PENDING","startTime":time.time(),"speedBUperSecond":0.2,
        "sceneScaleBUperMeter":"ESTIMATED_UNAPPROVED_0.45",
        "path":"/home/sean/projects/canvas-lab/docs/validation/WAR-105/s5-dual-walk-follow-20261121/README.md",
        "referenceVideosCanBeConditioningNotHardCameraControl":True,
        "inputBlend":bpy.data.filepath,
        "camera":"S5_CAMERA","leadingActor":"S5_normal_LEAD_ROOT",
        "followingActor":"S5_normal_FOLLOW_ROOT"}
def save_report():
 (HERE/"render_report.json").write_text(json.dumps(REPORT,ensure_ascii=False,indent=2))
try:
 scene=bpy.context.scene
 camera=scene.objects["S5_CAMERA"]
 lead=scene.objects["S5_normal_LEAD_ROOT"]
 follow=scene.objects["S5_normal_FOLLOW_ROOT"]
 scene.camera=camera
 clouds=[x for x in scene.objects if x.type=="POINTCLOUD"]
 assert len(clouds)==1 and len(clouds[0].data.points)==1801850
 actors=[x for x in scene.objects if x.name.startswith("S5_normal_") and x.type=="MESH"]
 assert len(actors)==12,(len(actors))
 assert camera.animation_data and lead.animation_data and follow.animation_data
 for x in scene.objects:
  if x.name.startswith(("ACTOR_","PROXY_","CALIB_")):x.hide_render=True
 scene.frame_start=1;scene.frame_end=144
 scene.render.fps=24;scene.render.fps_base=1.0
 scene.render.engine="BLENDER_EEVEE"
 scene.render.resolution_x=960;scene.render.resolution_y=540
 scene.render.resolution_percentage=100
 scene.render.image_settings.file_format="PNG"
 scene.view_settings.view_transform="Standard"
 scene["s6RouteDecision"]="USER_APPROVED_P0_TO_P5"
 scene["s6SpeedDecision"]="USER_APPROVED_B_0_20_BU_PER_SECOND"
 scene["s6ScaleDecision"]="UNAPPROVED_VISUAL_ESTIMATE_NOT_METRIC"
 scene["s6HumanModel"]="PREVIS_DUMMY_NOT_FINAL_ACTOR"
 scene["s6Output"]="S6_H3_REFERENCE_CANDIDATE"
 
 # record actual Blender evaluated world-space transforms and projection of actor origin
 evaluated=[]
 # only use evaluated time positions and rotations, no invented speed
 for f in range(1,145):
  scene.frame_set(f)
  dep=bpy.context.evaluated_depsgraph_get()
  transforms={}
  for name,obj in (("camera",camera),("lead",lead),("follow",follow)):
   m=obj.evaluated_get(dep).matrix_world
   transforms[name]={"xyz":[round(float(z),7) for z in m.translation],
                     "quaternionWXYZ":[round(float(z),9) for z in m.to_quaternion()]}
  aim=scene.objects["S5_LOOK"]
  transforms["lookAtXYZ"]=[round(float(z),7) for z in aim.evaluated_get(dep).matrix_world.translation]
  transforms["frame"]=f
  transforms["timeSeconds"]=round((f-1)/24,7)
  evaluated.append(transforms)
 (HERE/"evaluated_trajectories_144.json").write_text(json.dumps(
    {"fps":24,"frames":evaluated,"unit":"BU_approximate_not_meters",
     "cameraFocalLengthMm":camera.data.lens,
     "actorHeightBU":1.73*.45,
     "status":"USER_APPROVED_ROUTE_SPEED_ONLY"},ensure_ascii=False,indent=2))
 # Save immediately before rendering, no overwrite original
 scene.frame_set(1)
 scene.render.filepath=str(FRAMES/"frame_")
 dest=OUT/"WAR105_S6_dual_walk_B_6s_FORMAL.blend"
 assert not dest.exists(),f"Freeze protection: {dest} exists"
 bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
 REPORT["outputBlend"]=str(dest)
 REPORT["actualBlendVersion"]=bpy.app.version_string
 REPORT["gaussians"]=len(clouds[0].data.points)
 REPORT["actorMeshCount"]=len(actors)
 
 t0=time.perf_counter()
 bpy.ops.render.render(animation=True)
 REPORT["frameRenderSeconds"]=round(time.perf_counter()-t0,3)
 count=len(list(FRAMES.glob("frame_*.png")))
 REPORT["renderedFrames"]=count
 assert count==144,("missing frame",count)
 print("S6_FULL_RENDER_PASS",count,REPORT["frameRenderSeconds"],flush=True)
 
 # Render clean plate at matching camera frames without hiding GS / changing camera
 for actor in actors:actor.hide_render=True
 scene.frame_set(1)
 for f in (1,72,144):
  scene.frame_set(f)
  shot=HERE/f"cleanplate_frame_{f:04d}.png"
  scene.render.filepath=str(shot)
  bpy.ops.render.render(write_still=True)
  print("S6_CLEAN_PLATE",f,flush=True)
 REPORT["cleanPlateFrames"]=[1,72,144]
 REPORT["status"]="PASS"
except Exception:
 REPORT["status"]="ERROR"
 REPORT["error"]=traceback.format_exc()
 traceback.print_exc()
finally:
 REPORT["wallTimeSeconds"]=round(time.time()-REPORT["startTime"],3)
 save_report()
 print("S6_FORMAL_STATUS",REPORT["status"],flush=True)
if REPORT["status"]!="PASS":raise SystemExit(2)
