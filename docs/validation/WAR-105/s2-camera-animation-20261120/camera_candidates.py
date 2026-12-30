"""WAR-105 S2: compare 3 candidate real 3DGS camera paths before full animation.
Only rendering frames in isolated Blender 5.3; no inference, service changes, or source mutation.
"""
import bpy, os, json, time, traceback
from mathutils import Vector
from mathutils import Quaternion
BASE=os.path.dirname(os.path.abspath(__file__))
CAMERAS={
 "push": [
   ((2.05,-2.05,1.72),(-3.05,1.45,0.15),28),
   ((1.65,-1.88,1.68),(-2.95,1.45,0.11),28),
   ((1.25,-1.73,1.62),(-2.85,1.45,0.1),28)
 ],
 "orbit": [
   ((2.40,-2.55,1.72),(-3.05,1.45,0.12),28),
   ((1.85,-1.83,1.67),(-3.0,1.45,0.12),28),
   ((1.55,-1.50,1.67),(-2.95,1.45,0.10),28)
 ],
 "pan": [
   ((2,-2,1.65),(-3.55,1.45,0.10),28),
   ((2,-2,1.65),(-2.95,1.45,0.10),28),
   ((2,-2,1.65),(-2.3,1.60,0.10),28)
 ],
}
res={"candidates":CAMERAS,"renders":[],"version":bpy.app.version_string}
try:
    scene=bpy.context.scene
    scene.render.engine='BLENDER_EEVEE'
    scene.render.resolution_x=960
    scene.render.resolution_y=540
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform='Standard'
    for obj in scene.objects:
        if obj.name.startswith('ACTOR_') or obj.name.startswith('PROXY_'):
            obj.hide_render=True
    gs=[o for o in scene.objects if o.type=="POINTCLOUD"]
    assert len(gs)==1 and len(gs[0].data.points)==1801850
    cam=scene.camera
    for name,positions in CAMERAS.items():
        for i,(pos,target,lens) in enumerate(positions):
            cam.location=pos
            cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
            cam.data.lens=lens
            cam.data.type='PERSP'
            bpy.context.view_layer.update()
            fn=f'candidate_{name}_{i+1}.png'
            scene.render.filepath=os.path.join(BASE,fn)
            tic=time.perf_counter()
            bpy.ops.render.render(write_still=True)
            dt=round(time.perf_counter()-tic,3)
            res["renders"].append({"file":fn,"seconds":dt,"pos":pos,"target":target,"lens":lens})
            print("CAMERA_CANDIDATE",fn,"render",dt,flush=True)
    res['status']='PASS'
except Exception:
    res['status']='FAIL';res['error']=traceback.format_exc()
    traceback.print_exc()
finally:
    with open(os.path.join(BASE,"candidates.json"),"w",encoding="utf-8") as f:json.dump(res,f,ensure_ascii=False,indent=2)
if res['status']!='PASS':raise SystemExit(2)
