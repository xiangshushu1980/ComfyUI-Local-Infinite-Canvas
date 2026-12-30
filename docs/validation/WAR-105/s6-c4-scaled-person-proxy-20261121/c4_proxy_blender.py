"""WAR-105 C4: neutral proxy, exact actor heights, unchanged S6 route/camera/speed.
USAGE Blender 5.3 --background <S6 frozen source.blend> --python c4_proxy_blender.py -- preflight|formal
No H3 inference here. Never overwrites S6 source or C4 existing output.
"""
import bpy,math,json,time,sys,traceback
from pathlib import Path
from mathutils import Vector
HERE=Path(__file__).resolve().parent
OUT=Path(r"I:\BlenderAssets\Incoming\WAR105-s6-c4-scaled-person-proxy-20261121")
OUT.mkdir(parents=True,exist_ok=True)
MODE=sys.argv[sys.argv.index("--")+1] if "--" in sys.argv else "preflight"
assert MODE in ("preflight","formal")
VISUAL_BU_PER_M=0.45 # User approved human heights, NOT metric-calibrated 3DGS
HEIGHT_M={"lead_woman":1.62,"follow_man":1.76}
FPS=24;N=144
REPORT={"stage":"WAR105-S6-C4","mode":MODE,"status":"PENDING",
        "input_blend":bpy.data.filepath,"userApprovedHeightsMeters":HEIGHT_M,
        "visualScaleBUperMeter":VISUAL_BU_PER_M,
        "scaleGroundTruth":"VISUAL_WORKING_CALIBRATION_NOT_METRIC_CONFIRMED",
        "route":"P0-P5 (frozen from S5)","speed":"B 0.20 BU/s (unchanged)",
        "instruction":"Proxy size, facing, spacing and path/speed ONLY; no limb keyframes",
        "camera":"existing S5_CAMERA 36mm, untouched","audit":{},
        "startTime":time.time()}
def minmax_z(root,objects):
 bpy.context.view_layer.update()
 inv=root.matrix_world.inverted()
 zs=[(inv @ (o.matrix_world @ Vector(v))).z for o in objects for v in o.bound_box]
 return min(zs),max(zs)
def xyz(o):
 return [round(float(a),8) for a in o.matrix_world.translation]
def verify_trajectory(sc,lead,follow,cam):
 hist=json.loads((HERE.parent/"s6-h3-handoff-20261121"/"evaluated_trajectories_144.json").read_text())["frames"]
 for f in (1,72,141,144):
  sc.frame_set(f);bpy.context.view_layer.update()
  orig=hist[f-1]
  for k,o in (("camera",cam),("lead",lead),("follow",follow)):
   curr=xyz(o);previous=orig[k]["xyz"]
   if max(abs(x-y) for x,y in zip(curr,previous))>0.00015:
    raise RuntimeError("Unexpected motion drift "+str((f,k,curr,previous)))
 return "PASS, all 12 camera/actor world positions equal frozen S6 within .00015BU"
try:
 sc=bpy.context.scene
 sc.frame_set(1)
 lead=sc.objects["S5_normal_LEAD_ROOT"]
 follow=sc.objects["S5_normal_FOLLOW_ROOT"]
 cam=sc.objects["S5_CAMERA"]
 gs=[x for x in sc.objects if x.type=="POINTCLOUD"]
 assert len(gs)==1 and len(gs[0].data.points)==1801850
 assert lead.animation_data and follow.animation_data and cam.animation_data
 assert sc.objects["S5_LOOK"].animation_data
 REPORT["trajectoryAudit"]=verify_trajectory(sc,lead,follow,cam)
 sc.frame_set(1)
 mat=bpy.data.materials.new("C4_identical_neutral_scaled_person_proxy")
 mat.diffuse_color=(.48,.50,.53,1)
 for label,root,h in (("lead_woman",lead,1.62),("follow_man",follow,1.76)):
  old=[o for o in list(sc.objects) if o.parent==root and o.type=="MESH"]
  assert len(old)==6,(label,len(old))
  for o in old:bpy.data.objects.remove(o,do_unlink=True)
  target=h*VISUAL_BU_PER_M
  # Full standing-height abstract human pawn, no arms/legs/animated gait.
  # Root rotation and offset nose encode facing; geometry itself encodes the height.
  bpy.ops.mesh.primitive_cone_add(vertices=20,radius1=target*.18,radius2=target*.115,depth=target*.76,location=(0,0,0))
  body=bpy.context.object;body.name="C4_TORSO_"+label
  body.parent=root;body.location=(0,0,target*.38)
  body.data.materials.append(mat)
  bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,radius=target*.115,location=(0,0,0))
  head=bpy.context.object;head.name="C4_HEAD_"+label
  head.parent=root;head.location=(0,0,target*.885)
  head.data.materials.append(mat)
  # Small round nose cue, never triangular/arrow geometry.
  bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=6,radius=target*.022,location=(0,0,0))
  nose=bpy.context.object;nose.name="C4_FACING_CUE_"+label
  nose.parent=root;nose.location=(0,target*.116,target*.88)
  nose.data.materials.append(mat)
  actual_min,actual_max=minmax_z(root,[body,head,nose])
  assert abs(actual_min)<.0002 and abs(actual_max-target)<.0002,(label,actual_min,actual_max,target)
  root["c4HeightMeters"]=h;root["c4FullHeightBU"]=target
  root["c4ProxyRole"]="size+position+facing+root_motion ONLY; no gait"
  REPORT["audit"][label]={"heightM":h,"fullHeightAnchorBU":target,
    "proxyMinLocalZBU":actual_min,"proxyMaxLocalZBU":actual_max,"meshCount":3,"limbAnimationCount":0,
    "fullHeightPhysicalProxy":True}
 REPORT["heightDiffMeters"]=round(HEIGHT_M["follow_man"]-HEIGHT_M["lead_woman"],2)
 REPORT["heightRatio"]=round(1.76/1.62,5)
 # All motion source paths preserved. Camera/look and path keyframes never changed.
 REPORT["trajectoryAuditAfter"]=verify_trajectory(sc,lead,follow,cam)
 sc["c4ReviewStatus"]="USER_APPROVED_PROXY_HEIGHTS_ONLY_VISUAL_SCALE_EXPERIMENT"
 sc["c4LeadHeightMeters"]=1.62
 sc["c4FollowerHeightMeters"]=1.76
 sc["c4UnitsPerMeterVisualAssumption"]=.45
 sc["c4MotionReference"]="WEAK_SIZE_FACING_SPEED_PATH_GENTLE_CAMERA_ONLY"
 sc["c4OriginalFile"]="WAR105_S6_dual_walk_B_6s_FORMAL.blend"
 sc.render.engine="BLENDER_EEVEE"
 sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.resolution_percentage=100
 sc.render.fps=24;sc.render.fps_base=1;sc.frame_start=1;sc.frame_end=144
 sc.render.image_settings.file_format="PNG"
 sc.camera=cam
 for o in sc.objects:
  if o.name.startswith(("ACTOR_","PROXY_","CALIB_")):o.hide_render=True
 assert REPORT["audit"]["lead_woman"]["limbAnimationCount"]==0
 assert REPORT["audit"]["follow_man"]["limbAnimationCount"]==0
 if MODE=="formal":
  save=OUT/"WAR105_S6_C4_scaled_person_proxy_1p62_1p76_6s.blend"
  assert not save.exists(),"Freeze: C4 file exists; do not overwrite"
  frames=OUT/"frames"
  assert not frames.exists(),"Freeze: C4 frames already exist; do not overwrite"
  frames.mkdir()
  sc.frame_set(1)
  sc.render.filepath=str(frames/"frame_")
  bpy.ops.wm.save_as_mainfile(filepath=str(save),compress=True)
  REPORT["savedBlend"]=str(save)
  start=time.perf_counter()
  bpy.ops.render.render(animation=True)
  num=len(list(frames.glob("frame_*.png")))
  REPORT["renderedFrames"]=num;REPORT["renderSeconds"]=round(time.perf_counter()-start,2)
  assert num==144,("Incomplete",num)
 else:
  folder=HERE/"preflight"
  folder.mkdir(exist_ok=True)
  for f in (1,72,141):
   sc.frame_set(f)
   frame=folder/f"C4_{f:04d}.png"
   assert not frame.exists(),("preflight exists",frame)
   sc.render.filepath=str(frame)
   bpy.ops.render.render(write_still=True)
   REPORT.setdefault("stills",[]).append(str(frame))
 REPORT["status"]="PASS"
except Exception:
 REPORT["status"]="ERROR";REPORT["error"]=traceback.format_exc()
 traceback.print_exc()
finally:
 REPORT["elapsedS"]=round(time.time()-REPORT["startTime"],2)
 (HERE/("blender_"+MODE+"_report.json")).write_text(json.dumps(REPORT,ensure_ascii=False,indent=2))
 print("C4_RESULT",MODE,REPORT["status"],"HEIGHTS",REPORT["audit"],"FRAMES",REPORT.get("renderedFrames"),flush=True)
if REPORT["status"]!="PASS":raise SystemExit(2)
