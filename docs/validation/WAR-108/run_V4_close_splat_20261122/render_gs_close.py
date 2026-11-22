"""WAR-108 isolated R0-close native 3DGS camera validation. Never mutate source .blend."""
import bpy, sys, json, time, traceback
from pathlib import Path
MODE=(sys.argv[sys.argv.index("--")+1] if "--" in sys.argv else "preflight")
PICK=(sys.argv[sys.argv.index("--")+2] if "--" in sys.argv and len(sys.argv)>sys.argv.index("--")+2 else "roof_approach")
assert MODE in ("preflight","full")
OUT=Path(r"I:\BlenderAssets\Incoming\WAR108-r0-close-20261122")
OUT.mkdir(exist_ok=True,parents=True)
SPECS={
 "roof_approach":{"camera":[(2.50,-2.80,1.80),(2.00,-2.40,1.72),(1.35,-1.93,1.60)],"aim":[(-3.,1.5,0.),(-2.8,1.46,0.),(-2.5,1.45,0.)]},
 "roof_lateral":{"camera":[(2.50,-2.80,1.80),(2.40,-2.25,1.75),(2.30,-1.70,1.66)],"aim":[(-3.,1.5,0.),(-2.9,1.5,0.),(-2.8,1.5,0.)]}
}
R={"mode":MODE,"pick":PICK,"source":bpy.data.filepath,"cameras":SPECS,"timestamp":time.time(),"state":"PENDING","rendered":[]}
def rec():(OUT/("report_"+MODE+"_"+PICK+".json")).write_text(json.dumps(R,indent=2,ensure_ascii=False))
def camera(name,spec):
 sc=bpy.context.scene;camdata=bpy.data.cameras.new("WAR108_"+name)
 camdata.lens=26;camdata.sensor_width=36
 cam=bpy.data.objects.new("WAR108_"+name+"_camera",camdata);sc.collection.objects.link(cam)
 aim=bpy.data.objects.new("WAR108_"+name+"_aim",None);sc.collection.objects.link(aim)
 con=cam.constraints.new(type="TRACK_TO");con.target=aim;con.track_axis="TRACK_NEGATIVE_Z";con.up_axis="UP_Y"
 for frame,xyz,look in zip((1,71,141),spec["camera"],spec["aim"]):
  cam.location=xyz;cam.keyframe_insert(data_path="location",frame=frame)
  aim.location=look;aim.keyframe_insert(data_path="location",frame=frame)
 sc.camera=cam
 return cam,aim
try:
 sc=bpy.context.scene
 assert bpy.app.version>=(5,3,0)
 pts=[o for o in sc.objects if o.type=="POINTCLOUD"]
 assert len(pts)==1 and len(pts[0].data.points)==1801850
 pts[0].hide_render=False
 for o in sc.objects:
  if o.name.startswith(("ACTOR_","PROXY_","CALIB_")):o.hide_render=True
 sc.render.engine="BLENDER_EEVEE"
 sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.resolution_percentage=100
 sc.frame_start=1;sc.frame_end=141;sc.render.fps=24;sc.render.fps_base=1
 sc.render.image_settings.file_format="PNG"
 sc.view_settings.view_transform="Standard"
 for key in (SPECS if MODE=="preflight" else [PICK]):
  cam,aim=camera(key,SPECS[key])
  if MODE=="preflight":
   for f in (1,71,141):
    sc.frame_set(f);path=OUT/("preflight_"+key+"_"+str(f).zfill(4)+".png")
    sc.render.filepath=str(path)
    t=time.perf_counter();bpy.ops.render.render(write_still=True)
    R["rendered"].append({"shot":key,"frame":f,"path":str(path),"elapsed":round(time.perf_counter()-t,2)})
    print("WAR108_R0 PREFLIGHT",key,f,flush=True)
  else:
   dest=OUT/key;(dest/"frames").mkdir(parents=True,exist_ok=True)
   new_blend=dest/("WAR108_"+key+"_GS.blend")
   bpy.ops.wm.save_as_mainfile(filepath=str(new_blend),compress=True)
   rows=[]
   for f in range(1,142):
    sc.frame_set(f);m=cam.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world
    rows.append({"frame":f,"t":round((f-1)/24,5),
                 "xyz":[round(float(v),6) for v in m.translation],
                 "quatWXYZ":[round(float(v),8) for v in m.to_quaternion()]})
   (dest/"trajectory.json").write_text(json.dumps(rows,indent=2))
   sc.render.filepath=str(dest/"frames"/"frame_")
   print("WAR108_R0 FULL START",key,flush=True)
   t=time.perf_counter();bpy.ops.render.render(animation=True)
   R["renderSeconds"]=round(time.perf_counter()-t,2)
   R["frameCount"]=len(list((dest/"frames").glob("frame_*.png")))
   assert R["frameCount"]==141,R["frameCount"]
   print("WAR108_R0 FULL DONE",R["frameCount"],flush=True)
  bpy.data.objects.remove(cam,do_unlink=True);bpy.data.objects.remove(aim,do_unlink=True)
 R["state"]="PASS"
except Exception:
 R["state"]="FAIL";R["exception"]=traceback.format_exc();traceback.print_exc()
finally:
 rec();print("WAR108_R0 RESULT",MODE,R["state"],flush=True)
if R["state"]!="PASS":raise SystemExit(2)
