# WAR-116 Cycles steady-state 10 contiguous frames.
# Render settings only in memory; do not save original .blend.
import bpy,json,time,traceback,hashlib
from pathlib import Path
from datetime import datetime,timezone
SOURCE=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR116_Studio11_AutoCamOrbit75_141f.blend")
OUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/cycles32-steady10-after-clean-20261122")
OUT.mkdir(parents=True,exist_ok=True)
FRAMES=OUT/"frames"
FRAMES.mkdir(parents=True,exist_ok=True)
REC=OUT/"receipt.json"
start=time.monotonic()
R={"startedUtc":datetime.now(timezone.utc).isoformat(),"blender":bpy.app.version_string,
    "source":str(SOURCE),"status":"SETUP","frames":[71,80],"samples":32,
    "output":str(OUT)}
try:
    assert Path(bpy.data.filepath).resolve()==SOURCE.resolve()
    assert not REC.exists() and not list(FRAMES.glob("cyc_*.png")), "output exists; never overwrite"
    s=bpy.context.scene
    assert s.camera.name=="AutoCam_Rig01_Camera_Baked"
    assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
    prefs=bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type="OPTIX"
    prefs.get_devices()
    assert any(d.type=="OPTIX" and d.use and "4090" in d.name for d in prefs.devices)
    s.render.engine="CYCLES";s.cycles.device="GPU"
    s.cycles.samples=32;s.cycles.use_denoising=True
    s.frame_start=71;s.frame_end=80;s.render.fps=24
    s.render.resolution_x=960;s.render.resolution_y=540
    s.render.resolution_percentage=100
    s.render.image_settings.file_format="PNG"
    s.render.image_settings.color_mode="RGBA"
    s.render.image_settings.color_depth="8"
    s.render.image_settings.compression=18
    s.render.filepath=str(FRAMES/"cyc_")
    R.update({"status":"RENDERING","settings":{"engine":s.render.engine,"gpu":s.cycles.device,
       "computeDeviceType":prefs.compute_device_type,"samples":s.cycles.samples,
       "resolution":[960,540],"frames":[s.frame_start,s.frame_end],"denoise":s.cycles.use_denoising},
       "setupSeconds":round(time.monotonic()-start,3)})
    REC.write_text(json.dumps(R,ensure_ascii=False,indent=2),encoding="utf-8")
    print("WAR116_CYCLES10_START",json.dumps(R,ensure_ascii=False),flush=True)
    st=time.monotonic()
    bpy.ops.render.render(animation=True)
    rendered=time.monotonic()-st
    files=sorted(FRAMES.glob("cyc_*.png"))
    assert len(files)==10, [p.name for p in files]
    assert all(p.stat().st_size>1000 for p in files)
    assert [int(p.stem[-4:]) for p in files]==list(range(71,81))
    R.update({"status":"RENDER_PASS","renderSeconds":round(rendered,3),
              "averageSecondsPerFrame":round(rendered/10,4),
              "totalSeconds":round(time.monotonic()-start,3),
              "numFrames":len(files),"totalPngBytes":sum(p.stat().st_size for p in files)})
    print("WAR116_CYCLES10_PASS",json.dumps(R,ensure_ascii=False),flush=True)
except Exception:
    R["status"]="RENDER_FAILED";R["error"]=traceback.format_exc()
    print("WAR116_CYCLES10_FAILED",R["error"],flush=True)
    raise
finally:
    R["finishedUtc"]=datetime.now(timezone.utc).isoformat()
    REC.write_text(json.dumps(R,ensure_ascii=False,indent=2),encoding="utf-8")
