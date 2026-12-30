import bpy,sys,json,time,traceback
from pathlib import Path
from datetime import datetime,timezone
args=sys.argv[sys.argv.index("--")+1:]
name=args[0]
assert name in ("orbit","follow")
base=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p7-full-video-20261122")
out=base/name;frames=out/"frames";frames.mkdir(parents=True,exist_ok=True)
S=bpy.context.scene
expected="AutoCam_Rig01_Camera_Baked" if name=="orbit" else "WAR116_P6_Follow_Baked"
assert S.camera.name==expected,(S.camera.name,expected)
assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
assert not list(frames.glob("shot_*.png")),"already rendered; preserve old evidence"
S.render.engine="BLENDER_EEVEE"
S.eevee.taa_render_samples=16
S.render.resolution_x=1920;S.render.resolution_y=1080;S.render.resolution_percentage=100
S.render.fps=24
S.render.image_settings.file_format="PNG";S.render.image_settings.color_mode="RGB"
S.render.image_settings.color_depth="8";S.render.image_settings.compression=18
S.render.film_transparent=False
S.frame_start=1;S.frame_end=141
S.render.filepath=str(frames/"shot_")
R={"shot":name,"source":bpy.data.filepath,"started":datetime.now(timezone.utc).isoformat(),
"frames":[1,141],"fps":24,"resolution":[1920,1080],"eeveeSamples":16,"status":"START"}
t=time.monotonic()
try:
 bpy.ops.render.render(animation=True)
 found=sorted(frames.glob("shot_*.png"))
 assert len(found)==141 and [int(x.stem[-4:]) for x in found]==list(range(1,142))
 R.update({"status":"PASS","renderSeconds":round(time.monotonic()-t,3),"numFrames":141,"totalBytes":sum(x.stat().st_size for x in found)})
 print("WAR116_P7_FULL_PASS",json.dumps(R),flush=True)
except Exception:
 R["status"]="FAILED";R["error"]=traceback.format_exc();raise
finally:
 (out/"render-receipt.json").write_text(json.dumps(R,indent=2),encoding="utf-8")
