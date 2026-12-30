# WAR-116 1080p EEVEE 10 contiguous frames, reproducible comparison with 540p.
# In-memory render settings only; the source .blend and prior experiments are immutable.
import bpy, json, time, traceback, hashlib
from pathlib import Path
from datetime import datetime, timezone
SOURCE=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR116_Studio11_AutoCamOrbit75_141f.blend")
OUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/eevee540p-steady10-comparable-20261122")
FRAMES=OUT/"frames"
FRAMES.mkdir(parents=True,exist_ok=True)
RECEIPT=OUT/"receipt.json"
start=time.monotonic()
R={"startedUtc":datetime.now(timezone.utc).isoformat(),"blender":bpy.app.version_string,
   "source":str(SOURCE),"output":str(OUT),"frameStart":71,"frameEnd":80,"numExpected":10,
   "status":"SETUP"}
try:
    assert Path(bpy.data.filepath).resolve()==SOURCE.resolve()
    assert not RECEIPT.exists() and not list(FRAMES.glob("eevee_*.png")), "existing evidence; abort"
    s=bpy.context.scene
    assert s.camera and s.camera.name=="AutoCam_Rig01_Camera_Baked"
    assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
    original={"engine":s.render.engine,"resolution":[s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage],
      "frameStart":s.frame_start,"frameEnd":s.frame_end,"fps":s.render.fps,
      "imageSettings":[s.render.image_settings.file_format,s.render.image_settings.color_mode,
                       s.render.image_settings.color_depth,s.render.image_settings.compression]}
    assert s.render.engine=="BLENDER_EEVEE"
    s.render.engine="BLENDER_EEVEE"
    s.frame_start=71;s.frame_end=80;s.render.fps=24
    s.render.resolution_x=960;s.render.resolution_y=540;s.render.resolution_percentage=100
    s.render.image_settings.file_format="PNG"
    s.render.image_settings.color_mode="RGBA"
    s.render.image_settings.color_depth="8"
    s.render.image_settings.compression=18
    s.render.film_transparent=False
    s.render.filepath=str(FRAMES/"eevee_")
    R.update({"status":"RENDERING","originalSettings":original,
       "effectiveSettings":{"engine":s.render.engine,"resolution":[960,540],
          "fps":24,"frames":[71,80],"format":"PNG","colorMode":"RGBA","compression":18},
       "setupSeconds":round(time.monotonic()-start,3)})
    RECEIPT.write_text(json.dumps(R,ensure_ascii=False,indent=2),encoding="utf-8")
    print("WAR116_EEVEE540_START",json.dumps(R,ensure_ascii=False),flush=True)
    run_start=time.monotonic()
    bpy.ops.render.render(animation=True)
    render_seconds=time.monotonic()-run_start
    actual=sorted(FRAMES.glob("eevee_*.png"))
    assert len(actual)==10 and [int(x.stem[-4:]) for x in actual]==list(range(71,81)),[x.name for x in actual]
    assert all(x.stat().st_size>20000 for x in actual)
    R.update({"status":"RENDER_PASS","numFrames":len(actual),
      "renderSeconds":round(render_seconds,3),"averageSecondsPerFrame":round(render_seconds/10,4),
      "totalSeconds":round(time.monotonic()-start,3),"totalPngBytes":sum(x.stat().st_size for x in actual)})
    print("WAR116_EEVEE540_PASS",json.dumps(R,ensure_ascii=False),flush=True)
except Exception:
    R["status"]="RENDER_FAILED";R["error"]=traceback.format_exc()
    print("WAR116_EEVEE540_FAIL",R["error"],flush=True)
    raise
finally:
    R["finishedUtc"]=datetime.now(timezone.utc).isoformat()
    RECEIPT.write_text(json.dumps(R,ensure_ascii=False,indent=2),encoding="utf-8")
