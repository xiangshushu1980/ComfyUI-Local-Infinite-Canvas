"""WAR-105 S0: actual Blender 5.3 Gaussian + low-mesh actor, A/B occlusion/camera tests.
No inference. Source .blend kept unchanged. Output only isolated test assets.
"""
import bpy, json, os, time, traceback, math
from mathutils import Vector

BASE = os.path.dirname(os.path.abspath(__file__))
ASSET_OUT = r"I:\BlenderAssets\Incoming\WAR105-gaussian-hybrid-yard-20261120"
os.makedirs(ASSET_OUT,exist_ok=True)
report={"version":bpy.app.version_string,"start":time.time(),"steps":[],"cameras":{},"assumptions":{}}
def log(*args):print("WAR105",*args,flush=True)
def record():open(os.path.join(BASE,"results.json"),"w",encoding="utf-8").write(json.dumps(report,indent=2,ensure_ascii=False))
def create_material(name,rgb):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    node=mat.node_tree.nodes;node.clear()
    out=node.new("ShaderNodeOutputMaterial");em=node.new("ShaderNodeEmission")
    em.inputs['Color'].default_value=(*rgb,1)
    em.inputs['Strength'].default_value=1
    mat.node_tree.links.new(em.outputs[0],out.inputs['Surface'])
    return mat
def cube_part(name,center,scale,mat):
    bpy.ops.mesh.primitive_cube_add(size=1,location=center)
    obj=bpy.context.object;obj.name=name;obj.dimensions=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    obj.data.materials.append(mat);return obj
def sphere_part(name,center,radius,mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=radius,location=center)
    obj=bpy.context.object;obj.name=name
    obj.data.materials.append(mat);return obj
def actor_pose(x,y,foot_z):
    # Simplified human-like, 1.6 units tall; does not prove real-world meters.
    torso=create_material("Actor_Torso_Cyan",(0.0,0.8,1.0))
    face=create_material("Actor_Head_Magenta",(1.0,0.06,0.5))
    limbs=create_material("Actor_Limbs_Yellow",(1.0,0.65,0.02))
    pieces=[
      cube_part("ACTOR_Torso",(x,y,foot_z+1.05),(0.40,0.23,0.68),torso),
      sphere_part("ACTOR_Head",(x,y,foot_z+1.53),0.20,face),
      cube_part("ACTOR_LLeg",(x-0.11,y,foot_z+0.38),(0.14,0.19,0.76),limbs),
      cube_part("ACTOR_RLeg",(x+0.11,y,foot_z+0.38),(0.14,0.19,0.76),limbs),
      cube_part("ACTOR_LArm",(x-0.29,y,foot_z+1.00),(0.14,0.18,0.62),limbs),
      cube_part("ACTOR_RArm",(x+0.29,y,foot_z+1.00),(0.14,0.18,0.62),limbs),
    ]
    return pieces
try:
    scene=bpy.context.scene
    scene.render.engine="BLENDER_EEVEE"
    scene.render.resolution_x=960
    scene.render.resolution_y=540
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    scene.view_settings.view_transform="Standard"
    cloud=[o for o in scene.objects if o.type=='POINTCLOUD']
    assert len(cloud)==1 and len(cloud[0].data.points)==1801850
    gs=cloud[0]
    # Remove old WAR104 debug cube only, leaving original Gaussian unchanged.
    old=bpy.data.objects.get("Native_Mesh_Test_Cube")
    if old:bpy.data.objects.remove(old,do_unlink=True)
    cam=scene.camera
    assert cam is not None
    report["input_cloud_name"]=gs.name
    report["gaussians"]=len(gs.data.points)
    # The ground proxy uses estimated local Gaussian median z values.
    # Hidden in beauty frames: diagnostic only, not recovered collision mesh.
    proxy_mat=create_material("Proxy_Walkable_Blue",(0.05,0.3,1.0))
    bpy.ops.mesh.primitive_cube_add(size=1,location=(-0.8,-0.3,-0.79))
    ground=bpy.context.object;ground.name="PROXY_ESTIMATED_WALKWAY"
    ground.dimensions=(3.4,2.8,0.07)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    ground.data.materials.append(proxy_mat)
    ground.hide_render=True
    positions={
      "front":(0.9,-1.3,-0.68),
      "middle":(-0.8,-0.25,-0.72),
      "back":(-2.5,0.8,-0.40)
    }
    report["assumptions"]={"human_height_units":1.73,
      "actor_foot_points":positions,
      "walkway_proxy":"box at (-0.8,-0.3,-0.79) size 3.4x2.8; unvalidated XY coverage and not a collision surface",
      "coordinate_system":"source PLY/Blender local coordinates; no calibrated world meters",
      "claim":"Visual occlusion experiment only, not correct support/collision"}
    def set_cam(name,pos,target,lens):
      cam.location=Vector(pos)
      cam.rotation_euler=(Vector(target)-cam.location).to_track_quat("-Z","Y").to_euler()
      cam.data.type="PERSP";cam.data.lens=lens
      bpy.context.view_layer.update()
      report["cameras"][name]={"position":pos,"target":target,"lens":lens}
    def frame(name,actor=None,gs_visible=True,proxy=False):
      gs.hide_render=not gs_visible
      ground.hide_render=not proxy
      all_parts=[o for o in scene.objects if o.name.startswith("ACTOR_")]
      for o in all_parts:o.hide_render=actor is None
      scene.render.filepath=os.path.join(BASE,name+".png")
      t=time.perf_counter()
      bpy.ops.render.render(write_still=True)
      dt=round(time.perf_counter()-t,3)
      size=os.path.getsize(scene.render.filepath)
      report["steps"].append({"image":name+".png","actor":actor,"gs":gs_visible,"proxy":proxy,"render_sec":dt,"bytes":size})
      log("FRAME",name,"render_s",dt,"bytes",size)
    def clear_actor():
      for o in [o for o in scene.objects if o.name.startswith("ACTOR_")]:bpy.data.objects.remove(o,do_unlink=True)
    set_cam("A",(2,-2,1.65),(-3,1.5,0),28)
    frame("A_base")
    for stage in ["front","middle","back"]:
      clear_actor()
      create=actor_pose(*positions[stage])
      frame("A_"+stage+"_GS",stage)
      frame("A_"+stage+"_solo",stage,gs_visible=False)
    # Two further camera views of the same middle-position actor for camera coverage.
    clear_actor();actor_pose(*positions["middle"])
    set_cam("B",(2.5,-2.8,1.8),(-3,1.5,0),26)
    frame("B_base")
    frame("B_middle_GS","middle")
    set_cam("C",(0.6,-1.2,1.55),(-2.7,1.45,0.0),27)
    frame("C_base")
    frame("C_middle_GS","middle")
    # Report representative estimated ground mesh without changing beauty evidence.
    set_cam("A",(2,-2,1.65),(-3,1.5,0),28)
    frame("A_middle_proxy_debug","middle",proxy=True)
    # Save a useful editable scene with cloud+actor+diagnostic proxy for future inspection.
    ground.hide_render=True;gs.hide_render=False
    path=os.path.join(ASSET_OUT,"WAR105_S0_GS_actor_proxy.blend")
    bpy.ops.wm.save_as_mainfile(filepath=path,compress=True)
    report["saved_blend"]=path
    report["status"]="RENDER_PASS"
except Exception:
    report["status"]="ERROR";report["exception"]=traceback.format_exc()
    traceback.print_exc()
finally:
    record()
    log("RESULT",report["status"])
if report["status"]!="RENDER_PASS":
    raise SystemExit(2)
