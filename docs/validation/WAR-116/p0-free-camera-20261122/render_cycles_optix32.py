# WAR-116 Cycles one-frame benchmark after user GPU preference update.
# One intentional render, no .blend save, preserves existing evidence and assets.
import bpy,time,json,traceback,hashlib
from pathlib import Path
from datetime import datetime,timezone
OUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/cycles-benchmark-20261122")
OUT.mkdir(parents=True,exist_ok=True)
PATH=OUT/"cycles_optix32_f0071.png"
REPORT=OUT/"receipt.json"
INPUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR116_Studio11_AutoCamOrbit75_141f.blend")
t0=time.perf_counter()
s=bpy.context.scene
prefs=bpy.context.preferences.addons["cycles"].preferences
r={"status":"SETUP","startedAt":datetime.now(timezone.utc).isoformat(),
   "blender":bpy.app.version_string,"source":str(INPUT),"output":str(PATH),
   "frame":71,"resolution":[960,540],"engine":"CYCLES","samples":32,
   "device":"GPU","compute_device_type":"OPTIX","denoise":True}
try:
    assert Path(bpy.data.filepath).resolve()==INPUT.resolve()
    assert not PATH.exists(), "No overwrite of previous benchmark"
    assert s.camera and s.camera.name=="AutoCam_Rig01_Camera_Baked"
    assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
    assert prefs.compute_device_type=="OPTIX",prefs.compute_device_type
    assert any(d.type=="OPTIX" and "4090" in d.name and d.use for d in prefs.devices)
    s.render.engine="CYCLES"
    s.render.resolution_x=960
    s.render.resolution_y=540
    s.render.resolution_percentage=100
    s.render.image_settings.file_format="PNG"
    s.render.image_settings.color_mode="RGBA"
    s.render.image_settings.color_depth="8"
    s.render.filepath=str(PATH)
    s.render.film_transparent=False
    s.cycles.device="GPU"
    s.cycles.samples=32
    s.cycles.use_adaptive_sampling=False
    s.cycles.use_denoising=True
    try:
        s.cycles.denoiser="OPTIX"
    except (AttributeError,TypeError,ValueError):
        pass
    s.frame_set(71)
    r["actualDevice"]=s.cycles.device
    r["actualDenoiser"]=str(s.cycles.denoiser)
    r["actualBackend"]=prefs.compute_device_type
    r["renderStartAt"]=datetime.now(timezone.utc).isoformat()
    (OUT/"receipt.json").write_text(json.dumps(r,ensure_ascii=False,indent=2),encoding="utf8")
    print("WAR116_CYCLES_START",json.dumps(r,ensure_ascii=False),flush=True)
    start=time.perf_counter()
    bpy.ops.render.render(write_still=True)
    r["renderCallSec"]=round(time.perf_counter()-start,3)
    assert PATH.is_file() and PATH.stat().st_size>10000,PATH
    r["totalScriptSec"]=round(time.perf_counter()-t0,3)
    r["outputBytes"]=PATH.stat().st_size
    r["sha256"]=hashlib.sha256(PATH.read_bytes()).hexdigest()
    r["status"]="RENDER_PASS"
    print("WAR116_CYCLES_PASS",json.dumps({k:r[k] for k in ("renderCallSec","totalScriptSec","outputBytes","sha256")}),flush=True)
except BaseException:
    r["status"]="RENDER_FAILED"
    r["error"]=traceback.format_exc()
    print("WAR116_CYCLES_FAILURE",r["error"],flush=True)
    raise
finally:
    r["finishedAt"]=datetime.now(timezone.utc).isoformat()
    REPORT.write_text(json.dumps(r,ensure_ascii=False,indent=2),encoding="utf8")
