# WAR-116 Studio11 baked AutoCam 75-degree full animation render, independent input.
# Run using Blender 5.3.0 background: -b input.blend -t 6 --python this_script.py.
import bpy, json, os, time, hashlib, traceback
from pathlib import Path
from datetime import datetime, timezone
INPUT = Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR116_Studio11_AutoCamOrbit75_141f.blend")
OUT = Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/render-orbit75-20261122")
FRAMES = OUT / "frames"
FRAMES.mkdir(parents=True, exist_ok=True)
RECEIPT = OUT/"render_receipt.json"
started=time.monotonic()
r={"startedAt":datetime.now(timezone.utc).isoformat(), "input":str(INPUT), "outDir":str(OUT),
   "engine":None,"frameStart":None,"frameEnd":None,"fps":None,"resolution":None,
   "status":"SETUP", "blenderVersion":bpy.app.version_string}
try:
    s=bpy.context.scene
    assert Path(bpy.data.filepath).resolve()==INPUT.resolve(), (bpy.data.filepath,str(INPUT))
    assert s.camera and s.camera.name=="AutoCam_Rig01_Camera_Baked"
    assert s.frame_start==1 and s.frame_end==141 and s.render.fps==24
    assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
    assert not list(FRAMES.glob("frame_*.png")), "Preexisting frames: refusing to overwrite prior evidence"
    s.render.engine="BLENDER_EEVEE"
    s.render.resolution_x=960
    s.render.resolution_y=540
    s.render.resolution_percentage=100
    s.render.image_settings.file_format="PNG"
    s.render.image_settings.color_mode="RGBA"
    s.render.image_settings.color_depth="8"
    s.render.film_transparent=False
    s.render.filepath=str(FRAMES/"frame_")
    s.render.use_file_extension=True
    s.render.image_settings.compression=18
    r.update({"status":"RENDERING","engine":s.render.engine,"camera":s.camera.name,
        "frameStart":s.frame_start,"frameEnd":s.frame_end,"fps":s.render.fps,
        "resolution":[s.render.resolution_x,s.render.resolution_y],"renderThreads":6})
    RECEIPT.write_text(json.dumps(r,ensure_ascii=False,indent=2),encoding="utf8")
    print("WAR116_RENDER_START",json.dumps(r,ensure_ascii=False),flush=True)
    bpy.ops.render.render(animation=True)
    actual=list(FRAMES.glob("frame_*.png"))
    assert len(actual)==141,("expected 141 PNG frames",len(actual))
    assert all(f.stat().st_size>10000 for f in actual), "Frame too small"
    r["status"]="RENDER_PASS"
    r["frames"]=len(actual)
    r["firstFrame"]=actual[0].name
    r["lastFrame"]=actual[-1].name
    r["elapsedSeconds"]=round(time.monotonic()-started,3)
    print("WAR116_RENDER_PASS",json.dumps({k:r[k] for k in ["status","frames","elapsedSeconds","resolution","engine"]}),flush=True)
except Exception as e:
    r["status"]="RENDER_FAILED"
    r["error"]=traceback.format_exc()
    print("WAR116_RENDER_ERROR",r["error"],flush=True)
    raise
finally:
    r["finishedAt"]=datetime.now(timezone.utc).isoformat()
    r["partialFrames"]=len(list(FRAMES.glob("frame_*.png")))
    RECEIPT.write_text(json.dumps(r,ensure_ascii=False,indent=2),encoding="utf8")
