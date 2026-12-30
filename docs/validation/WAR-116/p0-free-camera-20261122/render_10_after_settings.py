# WAR-116 after-user-Blender-settings 10-frame controlled re-render
# No .blend save; render precisely ten evenly distributed camera frames.
import bpy,json,time,hashlib,traceback
from pathlib import Path
from datetime import datetime,timezone
OUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/render-10frames-after-settings-20261122")
OUT.mkdir(parents=True,exist_ok=True)
INPUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/WAR116_Studio11_AutoCamOrbit75_141f.blend")
FRAMES=[1,17,32,48,63,79,94,110,125,141]
st=time.monotonic()
scene=bpy.context.scene
sys=bpy.context.preferences.system
cy=bpy.context.preferences.addons.get("cycles")
cy_pref=cy.preferences if cy else None
record={"version":bpy.app.version_string,"input":str(INPUT),"capturedAt":datetime.now(timezone.utc).isoformat(),
    "framesRequested":FRAMES,"output":str(OUT),"blenderUserPrefGPUBackend":str(getattr(sys,"gpu_backend","unknown")),
    "cyclesDeviceType":str(getattr(cy_pref,"compute_device_type","unknown")),
    "cyclesDevices":[{"name":d.name,"type":d.type,"enabled":bool(d.use)} for d in cy_pref.devices] if cy_pref else [],
    "status":"SETUP","completedFrames":[]}
try:
    assert Path(bpy.data.filepath).resolve()==INPUT.resolve(),bpy.data.filepath
    assert scene.camera and scene.camera.name=="AutoCam_Rig01_Camera_Baked"
    assert scene.render.fps==24 and scene.frame_end==141
    assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
    assert not any(OUT.glob("after_*.png")), "Output dir has existing frame; never overwrite"
    record["sceneOriginalEngine"]=scene.render.engine
    record["sceneOriginalResolution"]=[scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage]
    # Match the previous WAR-116 completed benchmark: EEVEE, 960x540, PNG.
    scene.render.engine="BLENDER_EEVEE"
    scene.render.resolution_x=960
    scene.render.resolution_y=540
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    scene.render.image_settings.color_mode="RGBA"
    scene.render.image_settings.color_depth="8"
    scene.render.image_settings.compression=18
    scene.render.film_transparent=False
    record["status"]="RENDERING"
    record["effectiveEngine"]=scene.render.engine
    record["effectiveResolution"]=[960,540]
    print("WAR116_10_START",json.dumps(record,ensure_ascii=False),flush=True)
    for f in FRAMES:
        scene.frame_set(f)
        scene.render.filepath=str(OUT/f"after_{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        path=OUT/f"after_{f:04d}.png"
        assert path.exists() and path.stat().st_size>10000,path
        entry={"frame":f,"filename":path.name,"bytes":path.stat().st_size,
            "elapsedSec":round(time.monotonic()-st,3)}
        record["completedFrames"].append(entry)
        print("WAR116_10_FRAME_OK",json.dumps(entry),flush=True)
    assert len(record["completedFrames"])==10
    record["elapsedSeconds"]=round(time.monotonic()-st,3)
    record["status"]="RENDER_PASS"
    print("WAR116_10_PASS",json.dumps({"frames":FRAMES,"elapsedSeconds":record["elapsedSeconds"],"backend":record["blenderUserPrefGPUBackend"]}),flush=True)
except Exception:
    record["status"]="RENDER_FAILED"
    record["error"]=traceback.format_exc()
    print("WAR116_10_FAILURE",record["error"],flush=True)
    raise
finally:
    record["finishedAt"]=datetime.now(timezone.utc).isoformat()
    (OUT/"receipt.json").write_text(json.dumps(record,ensure_ascii=False,indent=2),encoding="utf-8")
