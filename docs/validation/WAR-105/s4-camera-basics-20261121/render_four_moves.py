"""WAR-105 S4: Four real native 3DGS Blender shots, 6s 24fps 960x540.
Run as --python render_four_moves.py -- preflight|full. New files only.
"""
import bpy,json,sys,time,traceback
from pathlib import Path
from mathutils import Vector
MODE=(sys.argv[sys.argv.index("--")+1] if "--" in sys.argv else "preflight")
assert MODE in ("preflight","full")
BASE=Path(__file__).resolve().parent
OUT=Path(r"I:\BlenderAssets\Incoming\WAR105-s4-camera-basics-20261121")
OUT.mkdir(parents=True,exist_ok=True)
SPECS={
 "A_push":{"nameCN":"推","camera":[(2.05,-2.05,1.72),(1.65,-1.88,1.68),(1.25,-1.73,1.62)],
           "aim":[(-3.05,1.45,.15),(-2.95,1.45,.11),(-2.85,1.45,.10)]},
 "B_pull":{"nameCN":"拉","camera":[(1.25,-1.73,1.62),(1.65,-1.88,1.68),(2.05,-2.05,1.72)],
           "aim":[(-2.85,1.45,.10),(-2.95,1.45,.11),(-3.05,1.45,.15)]},
 "C_pan":{"nameCN":"摇","camera":[(2.,-2.,1.65)]*3,
          "aim":[(-3.55,1.45,.10),(-3.,1.45,.10),(-2.45,1.45,.10)]},
 "D_truck":{"nameCN":"移","camera":[(1.78,-2.30,1.65),(2.,-2.,1.65),(2.22,-1.70,1.65)],
            "aim":[(-3.,1.50,.10)]*3}
}
report={"stage":MODE,"status":"PENDING","source":bpy.data.filepath,"fps":24,"frameRange":[1,144],
        "resolution":[960,540],"focalLengthMm":28,"shots":{},"specs":SPECS,
        "startUnix":time.time(),"sourceModified":False}
def rec():
 (BASE/(MODE+"_report.json")).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
def log(*s): print("WAR105_S4",*s,flush=True)
def create(name,spec):
 scene=bpy.context.scene
 dat=bpy.data.cameras.new(name+"_28mm")
 dat.type="PERSP";dat.lens=28;dat.sensor_width=36
 cam=bpy.data.objects.new(name+"_ANIMATED_CAMERA",dat)
 scene.collection.objects.link(cam)
 aim=bpy.data.objects.new(name+"_LOOK_AT",None)
 scene.collection.objects.link(aim)
 aim.empty_display_size=.12
 tr=cam.constraints.new(type="TRACK_TO")
 tr.target=aim;tr.track_axis="TRACK_NEGATIVE_Z";tr.up_axis="UP_Y"
 for frame,pos,pivot in zip((1,72,144),spec["camera"],spec["aim"]):
  cam.location=pos;cam.keyframe_insert(data_path="location",frame=frame,group="Camera XYZ")
  aim.location=pivot;aim.keyframe_insert(data_path="location",frame=frame,group="Look Target")
 cam["descriptionCN"]=spec["nameCN"]
 cam["durationSeconds"]=6
 cam["fps"]=24
 cam["sourceUnits"]="Original GS Blender scene units, not confirmed meters"
 scene.camera=cam
 return cam,aim
def trajectory(name,cam,aim):
 s=bpy.context.scene;rows=[]
 for n in range(1,145):
  s.frame_set(n)
  m=cam.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world
  rows.append({"frame":n,"t":round((n-1)/24,7),
               "xyz":[round(float(x),7) for x in m.translation],
               "quatWXYZ":[round(float(x),9) for x in m.to_quaternion()],
               "aimXYZ":[round(float(x),7) for x in aim.location]})
 (BASE/(name+"_trajectory.json")).write_text(json.dumps({"fps":24,"frames":rows,
        "units":"Original GS BU; uncalibrated"},ensure_ascii=False,indent=2))
try:
 sc=bpy.context.scene
 cloud=[o for o in sc.objects if o.type=="POINTCLOUD"]
 assert len(cloud)==1 and len(cloud[0].data.points)==1801850
 cloud[0].hide_render=False
 for o in sc.objects:
  if o.name.startswith(("ACTOR_","PROXY_","CALIB_")):o.hide_render=True
 sc.render.engine="BLENDER_EEVEE"
 sc.render.resolution_x=960;sc.render.resolution_y=540
 sc.render.resolution_percentage=100
 sc.render.image_settings.file_format="PNG"
 sc.view_settings.view_transform="Standard"
 sc.frame_start=1;sc.frame_end=144;sc.render.fps=24;sc.render.fps_base=1.
 for name,spec in SPECS.items():
  t0=time.perf_counter()
  cam,aim=create(name,spec)
  sc.frame_set(1)
  info={"shot":name,"frameCount":0}
  report["shots"][name]=info
  if MODE=="preflight":
   for n in (1,72,144):
    sc.frame_set(n)
    path=BASE/(name+f"_preflight_{n:04d}.png")
    sc.render.filepath=str(path)
    t=time.perf_counter();bpy.ops.render.render(write_still=True)
    info["frameCount"]+=1
    info.setdefault("frames",[]).append({"frame":n,"path":str(path),"seconds":round(time.perf_counter()-t,3)})
    log("PREFLIGHT_OK",name,n)
  else:
   trajectory(name,cam,aim)
   folder=OUT/name;folder.mkdir(exist_ok=True)
   frames=folder/"frames";frames.mkdir(exist_ok=True)
   sc.frame_set(1)
   sc.render.filepath=str(frames/"frame_")
   blend=folder/(name+"_gaussian_camera_6s.blend")
   bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
   info["blend"]=str(blend)
   log("RENDER_BEGIN",name)
   t=time.perf_counter();bpy.ops.render.render(animation=True)
   info["renderSeconds"]=round(time.perf_counter()-t,3)
   info["frameCount"]=len(list(frames.glob("frame_*.png")))
   assert info["frameCount"]==144,(name,info["frameCount"])
   log("RENDER_DONE",name,info["frameCount"],info["renderSeconds"])
  info["elapsed"]=round(time.perf_counter()-t0,3)
  rec()
  bpy.data.objects.remove(cam,do_unlink=True)
  bpy.data.objects.remove(aim,do_unlink=True)
 report["status"]="PASS"
except Exception:
 report["status"]="FAIL";report["exception"]=traceback.format_exc();traceback.print_exc()
finally:
 report["elapsed"]=round(time.time()-report["startUnix"],3);rec()
 log("STATUS",MODE,report["status"],report["elapsed"])
if report["status"]!="PASS":raise SystemExit(2)
