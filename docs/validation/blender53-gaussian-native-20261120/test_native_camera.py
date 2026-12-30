# Second-pass camera validation using the documented KIRI yard camera.
import bpy, os, time, json
from mathutils import Vector
evidence=os.path.dirname(os.path.abspath(__file__))
scene=bpy.context.scene
cam=scene.camera
camera_specs=[
    ("yard_cam_original", (2.0,-2.0,1.65),(-3.0,1.5,0),28),
    ("yard_cam_side", (2.5,-2.8,1.8),(-3.0,1.5,0),26),
]
scene.render.engine="BLENDER_EEVEE"
scene.render.resolution_x=960
scene.render.resolution_y=540
scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"
scene.view_settings.view_transform="Standard"
if hasattr(scene, "eevee") and hasattr(scene.eevee,"taa_render_samples"):
    scene.eevee.taa_render_samples=64
report=[]
for name,pos,target,lens in camera_specs:
    cam.location=pos
    cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.type="PERSP"
    cam.data.lens=lens
    scene.render.filepath=os.path.join(evidence, name+".png")
    t=time.perf_counter()
    bpy.ops.render.render(write_still=True)
    report.append(dict(name=name,pos=pos,target=target,lens=lens,
                       render_sec=round(time.perf_counter()-t,3),
                       output=scene.render.filepath,
                       bytes=os.path.getsize(scene.render.filepath)))
    print("CAMERA_TEST",json.dumps(report[-1]),flush=True)
# Keep useful camera and clean mesh annotation for eventual inspection.
scene.camera=cam
scene.render.filepath=os.path.join(evidence,"yard_cam_original.png")
with open(os.path.join(evidence,"camera_results.json"),"w") as f:
    json.dump(report,f,indent=2)
bpy.ops.wm.save_as_mainfile(filepath=r"I:\BlenderAssets\Incoming\blender53-native-gaussian-20261120\native_gaussian_yard_camera.blend",compress=True)
