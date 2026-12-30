# Blender 5.3 native Gaussian splat verification; executes with --factory-startup, no add-ons.
import bpy
import json
import math
import os
import sys
import time
import traceback
from mathutils import Vector

SAMPLE = r"C:\Users\xiang\Pictures\360\scene.ply"
EVIDENCE = os.path.dirname(os.path.abspath(__file__))
BLEND_DIR = r"I:\BlenderAssets\Incoming\blender53-native-gaussian-20261120"
os.makedirs(BLEND_DIR, exist_ok=True)
report = {"sample": SAMPLE, "blender_version": bpy.app.version_string,
          "blender_binary": bpy.app.binary_path, "start_epoch": time.time(),
          "engine": "BLENDER_EEVEE_NEXT"}
def log(*args):
    print("GAUSS_TEST", *args, flush=True)
def record():
    with open(os.path.join(EVIDENCE, "result.json"), "w", encoding="utf-8") as fp:
        json.dump(report, fp, ensure_ascii=False, indent=2)

try:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    report["enabled_addons"] = list(bpy.context.preferences.addons.keys())
    log("BLENDER", bpy.app.version_string, "ADDONS", report["enabled_addons"])
    t = time.perf_counter()
    bpy.ops.wm.ply_import(filepath=SAMPLE, import_attributes=True)
    report["import_seconds"] = round(time.perf_counter()-t, 3)
    objs = list(bpy.context.scene.objects)
    report["imported_objects"] = [
        {"name": ob.name, "type": ob.type, "data_type": type(ob.data).__name__}
        for ob in objs
    ]
    splats = [ob for ob in objs if ob.type == "POINTCLOUD"]
    if len(splats) != 1:
        raise RuntimeError("Expected one native POINTCLOUD, got " + str(report["imported_objects"]))
    ob = splats[0]
    report["count"] = len(ob.data.points)
    report["cloud_type"] = str(getattr(ob.data, "point_cloud_type", "unexposed"))
    report["attributes"] = [{"name": a.name, "type": a.data_type, "domain": a.domain}
                            for a in ob.data.attributes]
    report["materials"] = [mat.name if mat else None for mat in ob.data.materials]
    log("IMPORTED", report["count"], "POINTS IN", report["import_seconds"], "S", "TYPE",report["cloud_type"])
    # PLY import provides native geometry and radiance attributes, but no material.
    # Use Blender's built-in evaluated 'radiance' attribute for emission shading.
    gs_mat=bpy.data.materials.new(name='Native_Gaussian_Radiance')
    gs_mat.use_nodes=True
    gs_nodes=gs_mat.node_tree.nodes
    gs_nodes.clear()
    gs_out=gs_nodes.new('ShaderNodeOutputMaterial')
    gs_em=gs_nodes.new('ShaderNodeEmission')
    gs_at=gs_nodes.new('ShaderNodeAttribute')
    gs_at.attribute_name='radiance'
    gs_mat.node_tree.links.new(gs_at.outputs['Color'],gs_em.inputs['Color'])
    gs_mat.node_tree.links.new(gs_em.outputs['Emission'],gs_out.inputs['Surface'])
    ob.data.materials.append(gs_mat)
    report['native_shader']={'attribute':'radiance','shader':'Emission'}
    bpy.context.view_layer.update()
    corners = [ob.matrix_world @ Vector(corner) for corner in ob.bound_box]
    low = Vector(tuple(min(p[i] for p in corners) for i in range(3)))
    high = Vector(tuple(max(p[i] for p in corners) for i in range(3)))
    center = (low+high)/2
    size = high-low
    report["bbox_min"] = list(low)
    report["bbox_max"] = list(high)
    report["center"] = list(center)
    log("BOUNDING_BOX", list(low), list(high))
    maxdim = max(1.0, max(size))
    bpy.ops.object.camera_add(location=center + Vector((maxdim*1.7,-maxdim*1.7,maxdim*1.0)))
    cam=bpy.context.object
    direction=center-cam.location
    cam.rotation_euler=direction.to_track_quat('-Z','Y').to_euler()
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = maxdim * 2.25
    bpy.context.scene.camera=cam
    # Native mesh shares the camera and the renderer with the Gaussian cloud.
    bpy.ops.mesh.primitive_cube_add(size=maxdim*0.09,
                                   location=center + Vector((maxdim*0.35,-maxdim*0.4,maxdim*0.25)))
    cube=bpy.context.object
    cube.name="Native_Mesh_Test_Cube"
    material=bpy.data.materials.new(name="Test_Red_Emission")
    material.diffuse_color=(1.0,0.02,0.04,1)
    material.use_nodes=True
    nodes=material.node_tree.nodes
    nodes.clear()
    out=nodes.new('ShaderNodeOutputMaterial')
    emission=nodes.new('ShaderNodeEmission')
    emission.inputs['Color'].default_value=(1,0.02,0.04,1)
    emission.inputs['Strength'].default_value=1
    material.node_tree.links.new(emission.outputs[0],out.inputs['Surface'])
    cube.data.materials.append(material)
    scene=bpy.context.scene
    report["engine"]='BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [v.identifier for v in scene.render.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
    scene.render.engine=report["engine"]
    scene.render.resolution_x=640
    scene.render.resolution_y=360
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.world = bpy.data.worlds.new(name='Native_Gaussian_Test_World')
    scene.world.color=(0.05,0.05,0.05)
    report["scene_mesh_objects"]=len([o for o in scene.objects if o.type=='MESH'])
    blendpath=os.path.join(BLEND_DIR, "native_gaussian_yard.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blendpath,compress=True)
    report["blendpath"]=blendpath
    imgpath=os.path.join(EVIDENCE, "native_eevee.png")
    scene.render.filepath=imgpath
    t=time.perf_counter()
    bpy.ops.render.render(write_still=True)
    report["render_seconds"]=round(time.perf_counter()-t,3)
    report["image_path"]=imgpath
    report["image_bytes"]=os.path.getsize(imgpath)
    log("RENDER_DONE",imgpath,"seconds",report["render_seconds"])
    report["status"]="success"
except Exception:
    report["status"]="error"
    report["exception"]=traceback.format_exc()
    traceback.print_exc()
finally:
    record()
    log("REPORT",json.dumps(report,ensure_ascii=False))
if report["status"] != "success":
    sys.exit(2)
