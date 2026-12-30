"""WAR-105 C3: neutral proxy, exact actor heights, unchanged S6 route/camera/speed.
USAGE Blender 5.3 --background <S6 frozen source.blend> --python c3_proxy_blender.py -- preflight|formal
No H3 inference here. Never overwrites S6 source or C3 existing output.
"""
import bpy,math,json,time,sys,traceback
from pathlib import Path
from mathutils import Vector
HERE=Path(__file__).resolve().parent
OUT=Path(r"I:\BlenderAssets\Incoming\WAR105-s6-c3-head-facing-20261121")
OUT.mkdir(parents=True,exist_ok=True)
MODE=sys.argv[sys.argv.index("--")+1] if "--" in sys.argv else "preflight"
assert MODE in ("preflight","formal")
VISUAL_BU_PER_M=0.45 # User approved human heights, NOT metric-calibrated 3DGS
HEIGHT_M={"lead_woman":1.62,"follow_man":1.76}
FPS=24;N=144
REPORT={"stage":"WAR105-S6-C3","mode":MODE,"status":"PENDING",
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
 mat=bpy.data.materials.new("C3_identical_neutral_head_facing")
 mat.diffuse_color=(.48,.50,.53,1)
 for label,root,h in (("lead_woman",lead,1.62),("follow_man",follow,1.76)):
  old=[o for o in list(sc.objects) if o.parent==root and o.type=="MESH"]
  assert len(old)==6,(label,len(old))
  for o in old:bpy.data.objects.remove(o,do_unlink=True)
  target=h*VISUAL_BU_PER_M
  # One minimal head-center marker, plus a directional wedge. Both attached to frozen actor root.
  # Head center at 94% human total height. Its radius is only a symbol, NOT body height.
  bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=.045,location=(0,0,0))
  head=bpy.context.object;head.name="C3_HEAD_"+label
  head.parent=root;head.location=(0,0,target*.94)
  head.data.materials.append(mat)
  # Arrow wedge along local +Y; this is a facing hint, not a physical body.
  bpy.ops.mesh.primitive_cone_add(vertices=3,radius1=.034,radius2=0,depth=.11,location=(0,0,0))
  arrow=bpy.context.object;arrow.name="C3_FACING_"+label
  arrow.parent=root;arrow.location=(0,.075,target*.94);arrow.rotation_euler=(1.5707963268,0,0)
  arrow.data.materials.append(mat)
  root["c3HeightMeters"]=h;root["c3HeadCenterBU"]=target*.94
  root["c3EstimatedFullHeightBU"]=target
  REPORT["audit"][label]={"heightM":h,"fullHeightAnchorBU":target,
    "headCenterLocalZBU":target*.94,"meshCount":2,"limbAnimationCount":0,
    "headSymbolNotBody":True}
 REPORT["heightDiffMeters"]=round(HEIGHT_M["follow_man"]-HEIGHT_M["lead_woman"],2)
 REPORT["heightRatio"]=round(1.76/1.62,5)
 # All motion source paths preserved. Camera/look and path keyframes never changed.
 REPORT["trajectoryAuditAfter"]=verify_trajectory(sc,lead,follow,cam)
 sc["c3ReviewStatus"]="USER_APPROVED_PROXY_HEIGHTS_ONLY_VISUAL_SCALE_EXPERIMENT"
 sc["c3LeadHeightMeters"]=1.62
 sc["c3FollowerHeightMeters"]=1.76
 sc["c3UnitsPerMeterVisualAssumption"]=.45
 sc["c3MotionReference"]="WEAK_SIZE_FACING_SPEED_PATH_GENTLE_CAMERA_ONLY"
 sc["c3OriginalFile"]="WAR105_S6_dual_walk_B_6s_FORMAL.blend"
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
  save=OUT/"WAR105_S6_C3_head_facing_1p62_1p76_6s.blend"
  assert not save.exists(),"Freeze: C3 file exists; do not overwrite"
  frames=OUT/"frames"
  assert not frames.exists(),"Freeze: C3 frames already exist; do not overwrite"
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
   frame=folder/f"C3_{f:04d}.png"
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
 print("C3_RESULT",MODE,REPORT["status"],"HEIGHTS",REPORT["audit"],"FRAMES",REPORT.get("renderedFrames"),flush=True)
if REPORT["status"]!="PASS":raise SystemExit(2)
