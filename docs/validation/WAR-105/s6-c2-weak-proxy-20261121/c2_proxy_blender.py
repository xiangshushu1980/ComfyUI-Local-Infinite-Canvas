"""WAR-105 C2: neutral proxy, exact actor heights, unchanged S6 route/camera/speed.
USAGE Blender 5.3 --background <S6 frozen source.blend> --python c2_proxy_blender.py -- preflight|formal
No H3 inference here. Never overwrites S6 source or C2 existing output.
"""
import bpy,math,json,time,sys,traceback
from pathlib import Path
from mathutils import Vector
HERE=Path(__file__).resolve().parent
OUT=Path(r"I:\BlenderAssets\Incoming\WAR105-s6-c2-weak-proxy-20261121")
OUT.mkdir(parents=True,exist_ok=True)
MODE=sys.argv[sys.argv.index("--")+1] if "--" in sys.argv else "preflight"
assert MODE in ("preflight","formal")
VISUAL_BU_PER_M=0.45 # User approved human heights, NOT metric-calibrated 3DGS
HEIGHT_M={"lead_woman":1.62,"follow_man":1.76}
FPS=24;N=144
REPORT={"stage":"WAR105-S6-C2","mode":MODE,"status":"PENDING",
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
 mat=bpy.data.materials.new("C2_neutral_matte_gray_identical_for_both_actors")
 mat.use_nodes=True
 shader=mat.node_tree.nodes.get("Principled BSDF")
 shader.inputs["Base Color"].default_value=(.43,.46,.49,1)
 shader.inputs["Roughness"].default_value=.86
 # Same material for both, no identity-carrying clothing color. No dynamic limb pose.
 for label,root,h in (("lead_woman",lead,1.62),("follow_man",follow,1.76)):
  objs=[o for o in sc.objects if o.parent==root and o.type=="MESH"]
  assert len(objs)==6,(label,len(objs),[o.name for o in objs])
  for o in objs:
   o.animation_data_clear()
   o.rotation_euler=(0.,0.,0.)
   o.data.materials.clear();o.data.materials.append(mat)
  old_lo,old_hi=minmax_z(root,objs)
  old_height=old_hi-old_lo
  target=h*VISUAL_BU_PER_M
  factor=target/old_height
  for o in objs:
   o.location=(o.location-Vector((0,0,old_lo)))*factor
   o.scale=o.scale*factor
   if "HEAD" in o.name:
    for poly in o.data.polygons:poly.use_smooth=True
   elif o.type=="MESH":
    bevel=o.modifiers.new("C2_soft_edges_no_motion","BEVEL")
    bevel.width=.010*factor
    bevel.segments=3
  new_lo,new_hi=minmax_z(root,objs)
  assert abs(new_lo)<0.0001,(label,"feet",new_lo)
  assert abs((new_hi-new_lo)-target)<.00015,(label,target,new_hi-new_lo)
  root["c2HeightMeters"]=h
  root["c2HeightBU"]=target
  root["c2NoLimbAnimation"]=True
  REPORT["audit"][label]={"heightM":h,"actualHeightBU":round(new_hi-new_lo,8),
       "minLocalZ":round(new_lo,8),"maxLocalZ":round(new_hi,8),
       "oldHeightBU":round(old_height,8),"scaleFactor":round(factor,8),
       "meshCount":len(objs),"limbAnimationCount":sum(bool(o.animation_data) for o in objs),
       "sameNeutralMaterial":all(o.data.materials[0] is mat for o in objs)}
 REPORT["heightDiffMeters"]=round(HEIGHT_M["follow_man"]-HEIGHT_M["lead_woman"],2)
 REPORT["heightRatio"]=round(1.76/1.62,5)
 # All motion source paths preserved. Camera/look and path keyframes never changed.
 REPORT["trajectoryAuditAfter"]=verify_trajectory(sc,lead,follow,cam)
 sc["c2ReviewStatus"]="USER_APPROVED_PROXY_HEIGHTS_ONLY_VISUAL_SCALE_EXPERIMENT"
 sc["c2LeadHeightMeters"]=1.62
 sc["c2FollowerHeightMeters"]=1.76
 sc["c2UnitsPerMeterVisualAssumption"]=.45
 sc["c2MotionReference"]="WEAK_SIZE_FACING_SPEED_PATH_GENTLE_CAMERA_ONLY"
 sc["c2OriginalFile"]="WAR105_S6_dual_walk_B_6s_FORMAL.blend"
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
  save=OUT/"WAR105_S6_C2_neutral_1p62_1p76_6s.blend"
  assert not save.exists(),"Freeze: C2 file exists; do not overwrite"
  frames=OUT/"frames"
  assert not frames.exists(),"Freeze: C2 frames already exist; do not overwrite"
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
   frame=folder/f"C2_{f:04d}.png"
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
 print("C2_RESULT",MODE,REPORT["status"],"HEIGHTS",REPORT["audit"],"FRAMES",REPORT.get("renderedFrames"),flush=True)
if REPORT["status"]!="PASS":raise SystemExit(2)
