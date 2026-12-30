# WAR-116 first-pass Cycles GPU benchmark: 1 frozen sample frame.
# User authorized rendering; independent output; original .blend remains unchanged.
import bpy,json,time,traceback,hashlib
from pathlib import Path
from datetime import datetime,timezone
SOURCE=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR116_Studio11_AutoCamOrbit75_141f.blend")
OUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/cycles32-benchmark-20261122")
OUT.mkdir(parents=True,exist_ok=True)
FILE=OUT/"cycles_f0071_32s_optix.png"
RECEIPT=OUT/"receipt.json"
t0=time.monotonic()
R={"startedUtc":datetime.now(timezone.utc).isoformat(),"blender":bpy.app.version_string,
   "source":str(SOURCE),"frame":71,"status":"SETUP","output":str(FILE)}
try:
    assert Path(bpy.data.filepath).resolve()==SOURCE.resolve(),bpy.data.filepath
    assert not FILE.exists() and not RECEIPT.exists(),"previous run evidence exists; do not overwrite"
    scene=bpy.context.scene
    assert scene.camera and scene.camera.name=="AutoCam_Rig01_Camera_Baked"
    assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
    prev={"renderEngine":scene.render.engine,"cyclesSamples":scene.cycles.samples,
          "cyclesDevice":scene.cycles.device,"resolution":[scene.render.resolution_x,
          scene.render.resolution_y,scene.render.resolution_percentage]}
    addon=bpy.context.preferences.addons["cycles"]
    prefs=addon.preferences
    previousType=prefs.compute_device_type
    prefs.compute_device_type="OPTIX"
    prefs.get_devices()
    devices=[{"name":d.name,"type":d.type,"use":bool(d.use)} for d in prefs.devices]
    hasOptix=any(x["type"]=="OPTIX" and "4090" in x["name"] and x["use"] for x in devices)
    assert hasOptix, "No active 4090 OptiX device; abort before rendering"
    scene.render.engine="CYCLES"
    scene.cycles.device="GPU"
    scene.cycles.samples=32
    scene.cycles.use_denoising=True
    scene.render.resolution_x=960
    scene.render.resolution_y=540
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    scene.render.image_settings.color_mode="RGBA"
    scene.render.image_settings.color_depth="8"
    scene.render.filepath=str(FILE)
    scene.frame_set(71)
    R.update({"status":"RENDERING","original":prev,"originalPrefsCyclesDevice":previousType,
              "cyclesDevices":devices,"engine":scene.render.engine,"cyclesDevice":scene.cycles.device,
              "samples":scene.cycles.samples,"denoising":scene.cycles.use_denoising,
              "resolution":[960,540],"fps":scene.render.fps,
              "setupSeconds":round(time.monotonic()-t0,3)})
    RECEIPT.write_text(json.dumps(R,ensure_ascii=False,indent=2),encoding="utf-8")
    print("WAR116_CYCLES_START",json.dumps(R,ensure_ascii=False),flush=True)
    renderStart=time.monotonic()
    bpy.ops.render.render(write_still=True)
    renderEnd=time.monotonic()
    assert FILE.exists() and FILE.stat().st_size>1000, "Cycles did not write image"
    R["renderSeconds"]=round(renderEnd-renderStart,3)
    R["totalSeconds"]=round(renderEnd-t0,3)
    R["pngBytes"]=FILE.stat().st_size
    R["outputSha256"]=hashlib.sha256(FILE.read_bytes()).hexdigest()
    R["status"]="RENDER_PASS"
    print("WAR116_CYCLES_PASS",json.dumps({"renderSeconds":R["renderSeconds"],"totalSeconds":R["totalSeconds"],
           "bytes":R["pngBytes"],"outputSha256":R["outputSha256"]},ensure_ascii=False),flush=True)
except Exception:
    R["status"]="RENDER_FAILED"
    R["error"]=traceback.format_exc()
    R["totalSeconds"]=round(time.monotonic()-t0,3)
    print("WAR116_CYCLES_FAIL",R["error"],flush=True)
    raise
finally:
    R["finishedUtc"]=datetime.now(timezone.utc).isoformat()
    RECEIPT.write_text(json.dumps(R,ensure_ascii=False,indent=2),encoding="utf-8")
