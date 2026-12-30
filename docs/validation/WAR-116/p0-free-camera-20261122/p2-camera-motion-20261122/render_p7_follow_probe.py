import bpy, json, time
from pathlib import Path
out=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p7-follow-video-20261122")
out.mkdir(exist_ok=True,parents=True)
s=bpy.context.scene
assert s.camera.name=="WAR116_P6_Follow_Baked",s.camera.name
s.render.engine="BLENDER_EEVEE"
s.eevee.taa_render_samples=16
s.render.resolution_x=1920;s.render.resolution_y=1080;s.render.resolution_percentage=100
s.render.image_settings.file_format="PNG";s.render.image_settings.color_mode="RGB"
s.render.image_settings.compression=18
for f in (1,71,141):
 s.frame_set(f)
 s.render.filepath=str(out/("probe_%04d.png"%f))
 bpy.ops.render.render(write_still=True)
 print("P7_PROBE_FRAME",f,flush=True)
print("P7_PROBE_PASS",flush=True)
