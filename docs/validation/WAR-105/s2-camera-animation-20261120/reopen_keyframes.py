"""WAR-105 S2 | re-open saved animated .blend; audit camera & output 1536x864 clean reference keyframes.
Leaves saved master blend unmodified.
"""
import bpy, os, json, time, traceback
from pathlib import Path
ROOT=Path(__file__).resolve().parent
report={"status":"PENDING","version":bpy.app.version_string,"frames":[]}
try:
 scene=bpy.context.scene
 clouds=[o for o in scene.objects if o.type=="POINTCLOUD"]
 assert len(clouds)==1 and len(clouds[0].data.points)==1801850
 assert scene.frame_start==1 and scene.frame_end==168 and scene.render.fps==24
 assert scene.camera.name=="SHOT01_CAMERA_ANIMATED"
 cam=scene.camera
 track=[c for c in cam.constraints if c.type=="TRACK_TO"]
 assert len(track)==1 and track[0].target.name=="SHOT01_LOOK_AT_ANIMATED"
 assert cam.animation_data and cam.animation_data.action
 assert track[0].target.animation_data and track[0].target.animation_data.action
 for obj in scene.objects:
  if obj.name.startswith("ACTOR_") or obj.name.startswith("PROXY_"):
   assert obj.hide_render
 scene.render.engine="BLENDER_EEVEE"
 scene.render.resolution_x=1536;scene.render.resolution_y=864
 scene.render.resolution_percentage=100
 scene.render.image_settings.file_format="PNG"
 for frame,label in ((1,"start"),(84,"middle"),(168,"end")):
  scene.frame_set(frame)
  scene.render.filepath=str(ROOT/("shot01_"+label+"_1536x864.png"))
  t=time.perf_counter();bpy.ops.render.render(write_still=True)
  report["frames"].append({"frame":frame,"file":scene.render.filepath,"elapsedSec":round(time.perf_counter()-t,3),"bytes":os.path.getsize(scene.render.filepath)})
  print("REF_FRAME",label,report["frames"][-1]["elapsedSec"],flush=True)
 report["gaussians"]=len(clouds[0].data.points)
 report["status"]="REOPEN_AND_REFERENCES_PASS"
except Exception:
 report["status"]="FAIL";report["error"]=traceback.format_exc()
 traceback.print_exc()
finally:
 (ROOT/"reopen_reference_report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf8")
if report["status"]!="REOPEN_AND_REFERENCES_PASS":raise SystemExit(2)
