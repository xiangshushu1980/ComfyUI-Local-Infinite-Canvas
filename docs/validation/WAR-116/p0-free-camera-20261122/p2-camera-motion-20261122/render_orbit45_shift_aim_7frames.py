import bpy,json,time,traceback
from pathlib import Path
from datetime import datetime,timezone
OUT=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p3-orbit45-shift-aim-20261122")
F=OUT/"review-7frames-1080p16"
F.mkdir(parents=True,exist_ok=True)
frames=[1,24,48,71,94,118,141]
r={"source":bpy.data.filepath,"frames":frames,"started":datetime.now(timezone.utc).isoformat(),"status":"START"}
try:
    s=bpy.context.scene
    assert s.camera.name=="AutoCam_Rig01_Camera_Baked"
    assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
    assert not list(F.glob("p3_*.png"))
    s.render.engine="BLENDER_EEVEE"
    s.render.resolution_x=1920;s.render.resolution_y=1080;s.render.resolution_percentage=100
    s.render.fps=24;s.render.image_settings.file_format="PNG"
    s.render.image_settings.color_mode="RGBA";s.render.image_settings.color_depth="8"
    s.render.image_settings.compression=18
    s.render.film_transparent=False
    s.eevee.taa_render_samples=16
    r.update({"engine":s.render.engine,"samples":s.eevee.taa_render_samples,"size":[1920,1080]})
    start=time.monotonic()
    for n in frames:
        s.frame_set(n); s.render.filepath=str(F/("p3_%04d.png"%n))
        bpy.ops.render.render(write_still=True)
        print("RENDERED",n,round(time.monotonic()-start,3),flush=True)
    r["renderSeconds"]=round(time.monotonic()-start,3)
    r["status"]="PASS"
    r["files"]={str(f.name):f.stat().st_size for f in sorted(F.glob("p3_*.png"))}
    assert len(r["files"])==len(frames)
except Exception:
    r["status"]="FAILED";r["error"]=traceback.format_exc()
    raise
finally:
    (OUT/"p3_render_receipt.json").write_text(json.dumps(r,indent=2),encoding="utf-8")
    print("P3_FINAL",r["status"],flush=True)
