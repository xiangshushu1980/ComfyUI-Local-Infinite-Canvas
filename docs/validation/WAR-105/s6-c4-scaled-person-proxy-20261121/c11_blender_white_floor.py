import bpy,json,time
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
HERE=Path(r"I:\BlenderAssets\Incoming\WAR105-S6-C11-white-floor-20261121")
HERE.mkdir(parents=True,exist_ok=True)
frames=HERE/"frames"
assert not frames.exists()
frames.mkdir()
sc=bpy.context.scene
lead=sc.objects["S5_normal_LEAD_ROOT"];follow=sc.objects["S5_normal_FOLLOW_ROOT"];cam=sc.objects["S5_CAMERA"]
assert abs(cam.data.lens-36)<.01
original=[(f,[tuple(o.matrix_world.translation) for o in [lead,follow,cam]]) for f in (1,72,141,144) for _ in (sc.frame_set(f),bpy.context.view_layer.update())]
# Remove pointcloud from render without mutating original C2 asset.
protected=set()
for root in (lead,follow):
 protected.add(root.name)
 for o in sc.objects:
  if o.parent==root and o.type=="MESH":protected.add(o.name)
assert sum(o.type=="MESH" and o.parent in (lead,follow) for o in sc.objects)==12
for ob in sc.objects:
 if ob.name not in protected and ob != cam:ob.hide_render=True
sc.world.color=(1.0,1.0,1.0)
# Same C2 proxy geometry, transforms and original animated camera unchanged.
white=bpy.data.materials.new("C11_white_floor")
white.diffuse_color=(.93,.93,.93,1)
white.use_nodes=True
white.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=(.93,.93,.93,1)
white.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value=.95
bpy.ops.mesh.primitive_plane_add(size=12,location=(-1.1,1.0,-.73))
floor=bpy.context.object;floor.name="C11_WHITE_GROUND";floor.data.materials.append(white)
# Two stationary markers, distinguishable from people and each other.
markers=[("C11_RED_REFERENCE",(-2.25,1.2,-.46),(.82,.15,.10,1)),("C11_YELLOW_REFERENCE",(-.15,1.75,-.46),(.95,.72,.06,1))]
for name,xyz,rgba in markers:
 mat=bpy.data.materials.new(name+"_material");mat.diffuse_color=rgba;mat.use_nodes=True
 mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=rgba
 bpy.ops.mesh.primitive_cube_add(size=1,location=xyz)
 ob=bpy.context.object;ob.name=name;ob.scale=(.16,.16,.50);ob.data.materials.append(mat)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
# Bright neutral illumination independent of original GS lighting.
light_data=bpy.data.lights.new("C11_soft_light","AREA");light_obj=bpy.data.objects.new("C11_soft_light",light_data);sc.collection.objects.link(light_obj);light_obj.location=(-.7,1.4,3.4);light_data.energy=850;light_data.shape="DISK";light_data.size=6
sc.render.engine="BLENDER_EEVEE"
sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.resolution_percentage=100
sc.render.fps=24;sc.frame_start=1;sc.frame_end=144;sc.camera=cam
sc.render.image_settings.file_format="PNG"
report={"status":"PREFLIGHT","preservedOriginal":"C2 Blender source unmodified","staticMarkers":[{"name":name,"xyz":xyz} for name,xyz,_ in markers],"samples":{}}
for f,old in original:
 sc.frame_set(f);bpy.context.view_layer.update()
 now=[tuple(o.matrix_world.translation) for o in [lead,follow,cam]]
 assert all(max(abs(x-y) for x,y in zip(p,q))<.00015 for p,q in zip(now,old)),f
 frame={}
 for ob in [lead,follow]+[sc.objects[name] for name,_,_ in markers]:
  uv=world_to_camera_view(sc,cam,ob.matrix_world.translation)
  frame[ob.name]=[round(float(uv.x),3),round(float(uv.y),3),round(float(uv.z),3)]
 report["samples"][str(f)]=frame
sc.frame_set(1)
save=HERE/"WAR105_C11_C2_proxies_white_floor_two_markers.blend"
assert not save.exists()
sc.render.filepath=str(frames/"frame_")
bpy.ops.wm.save_as_mainfile(filepath=str(save),compress=True)
start=time.perf_counter()
bpy.ops.render.render(animation=True)
report["renderSeconds"]=round(time.perf_counter()-start,1)
report["renderedFrames"]=len(list(frames.glob("frame_*.png")))
report["status"]="PASS" if report["renderedFrames"]==144 else "ERROR"
(HERE/"blender_report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
print("C11_BLENDER",report["status"],report["renderedFrames"],report["samples"],flush=True)
if report["status"]!="PASS":raise SystemExit(2)
