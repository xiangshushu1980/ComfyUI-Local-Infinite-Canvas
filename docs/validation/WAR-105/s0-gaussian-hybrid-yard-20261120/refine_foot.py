"""Stage S0b: relocate same actor using PLY positions projected into camera image path samples.
Path surface is still a *visual surface estimate*, not verified walkable ground.
"""
import bpy,os,time,json,traceback
from mathutils import Vector
home=os.path.dirname(os.path.abspath(__file__))
scene=bpy.context.scene;cam=scene.camera;gs=next(o for o in scene.objects if o.type=='POINTCLOUD')
actor=[o for o in scene.objects if o.name.startswith("ACTOR_")]
assert len(actor)==6
original=(-0.8,-0.25,-0.72)
steps=[]
placements={
 "path_left":(-1.03,0.65,-0.71),
 "path_right":(-0.54,0.80,-0.68),
}
def camera(pos,target,lens=28):
    cam.location=pos
    cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.type="PERSP";cam.data.lens=lens
    bpy.context.view_layer.update()
def move_to(world):
    for part in actor:
        part.location.x += world[0]-move_to.prev[0]
        part.location.y += world[1]-move_to.prev[1]
        part.location.z += world[2]-move_to.prev[2]
    move_to.prev=world
move_to.prev=original
def render(name):
    scene.render.filepath=os.path.join(home,name+".png")
    t=time.perf_counter();bpy.ops.render.render(write_still=True)
    dt=round(time.perf_counter()-t,3)
    steps.append({"image":name+".png","seconds":dt})
    print("WAR105_REFINE",name,dt,flush=True)
try:
    scene.render.engine="BLENDER_EEVEE"
    scene.render.resolution_x=960;scene.render.resolution_y=540
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    gs.hide_render=False
    for part in actor:part.hide_render=False
    for proxy in scene.objects:
        if proxy.name.startswith("PROXY_"):proxy.hide_render=True
    for name,p in placements.items():
        move_to(p)
        camera((2,-2,1.65),(-3,1.5,0),28)
        render("A_"+name+"_GS")
        camera((2.5,-2.8,1.8),(-3,1.5,0),26)
        render("B_"+name+"_GS")
        camera((0.6,-1.2,1.55),(-2.7,1.45,0),27)
        render("C_"+name+"_GS")
    # Save a proxy edit candidate without superseding initial source.
    move_to(placements["path_left"])
    camera((2,-2,1.65),(-3,1.5,0),28)
    blendpath=r"I:\BlenderAssets\Incoming\WAR105-gaussian-hybrid-yard-20261120\WAR105_S0_projection_selected_proxy.blend"
    bpy.ops.wm.save_as_mainfile(filepath=blendpath,compress=True)
    result={"status":"PASS_RENDER_ONLY","placements":placements,"foot_pixels_source":{"path_left":(550,475),"path_right":(625,495)},"path_meters_calibrated":False,"times":steps,"blend":blendpath}
except Exception:
    result={"status":"ERROR","exception":traceback.format_exc()}
    traceback.print_exc()
open(os.path.join(home,"refine_results.json"),"w").write(json.dumps(result,ensure_ascii=False,indent=2))
print("WAR105_REFINEMENT",result["status"],flush=True)
if result["status"]!="PASS_RENDER_ONLY":raise SystemExit(2)
