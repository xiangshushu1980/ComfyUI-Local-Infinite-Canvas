"""Blender CPU proof: independent YOLOm-mask → original DA3 UV mesh parts, exact & decimated."""
import bpy, json, math, hashlib, time
import numpy as np
from pathlib import Path
from mathutils import Vector
HERE=Path(__file__).resolve().parent
D=HERE/"yolo11m-seg"/"da3-mapping"
src=D/"uv-labeled-mesh.npz"
meta=json.loads((D/"result.json").read_text())
data=np.load(src)
coords=data["coords"]; faces=data["faces"]; labels=data["labels"]
assert len(faces)==meta["sourceTriangles"]==257148
out=D/"WAR101_YOLO11m_DA3_instances_visible_only.blend"
assert not out.exists(), "Do not overwrite frozen evidence"
t0=time.perf_counter()
bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)
for coll in list(bpy.data.collections):
    if coll.name=="Collection" and not coll.objects:bpy.data.collections.remove(coll)
def collection(name):
    c=bpy.data.collections.new(name);bpy.context.scene.collection.children.link(c);return c
original=collection("00_SOURCE_FROZEN_HIDDEN")
exact=collection("01_INSTANCE_VISIBLE_EXACT")
simplified=collection("02_INSTANCE_VISIBLE_DECIMATED")
othercol=collection("03_UNASSIGNED_VISIBLE_EXACT_HIDDEN")
camera_col=collection("04_CAMERAS")
def material(name,color):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);return m
pal=[(0.92,0.27,0.10),(0.09,0.62,0.91),(0.12,0.72,0.45),(0.94,0.7,0.14)]
allfaces=faces.tolist(); allcoords=coords.tolist()
def meshobj(name,indices,collection,mat,whole=False):
    subfaces=faces[indices]
    if whole:verts=allcoords; tri=subfaces.tolist()
    else:
        vs,inverse=np.unique(subfaces,return_inverse=True)
        verts=coords[vs].tolist();tri=inverse.reshape(-1,3).tolist()
    m=bpy.data.meshes.new(name+"_mesh")
    m.from_pydata(verts,[],tri);m.update()
    ob=bpy.data.objects.new(name,m);collection.objects.link(ob)
    ob.data.materials.append(mat)
    ob["coordinateBasis"]="Blender=(DA3.x,-DA3.z,DA3.y); same for every object"
    ob["limitations"]="YOLO mask maps only visible DA3 triangles; no hidden side reconstruction"
    return ob
source=meshobj("FROZEN_DA3_ALL_VISIBLE",np.arange(len(faces)),original,
               material("source original",(0.67,0.67,0.67)),True)
source.hide_render=True; source.hide_set(True)
background=meshobj("UNASSIGNED_SOURCE_VISIBLE",np.flatnonzero(labels<0),
                   othercol,material("not classified",(0.40,0.42,0.45)))
background.hide_render=True;background.hide_set(True)
inst=[]
for i,d in enumerate(meta["instances"]):
    tag="chair" if d["className"]=="chair" else "table"
    name=f'INSTANCE_{i+1:02d}_{tag.upper()}_YOLO_MASK'
    original_part=meshobj("EXACT_"+name,np.flatnonzero(labels==i),exact,material(name,pal[i]))
    original_part["confidence"]=float(d["confidence"])
    original_part["sourceDetectionIndex"]=int(d["sourceDetectionIndex"])
    dup=original_part.copy();dup.data=original_part.data.copy();dup.name="DECIMATED_"+name
    simplified.objects.link(dup)
    mod=dup.modifiers.new("DECIMATE_COLLAPSE_TO_25pct","DECIMATE");mod.ratio=0.25
    bpy.context.view_layer.objects.active=dup
    dup.select_set(True)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    dup.select_set(False)
    dup.hide_render=True;dup.hide_set(True)
    inst.append({"name":name,"exactTriangles":len(original_part.data.polygons),
                 "simplifiedTriangles":len(dup.data.polygons),
                 "rawObject":original_part,"simplifiedObject":dup})
scene=bpy.context.scene
scene.render.engine="BLENDER_WORKBENCH"
scene.display.shading.light="STUDIO"
scene.display.shading.color_type="MATERIAL"
scene.display.shading.show_cavity=True
scene.render.resolution_x=1280;scene.render.resolution_y=720
scene.render.resolution_percentage=100
cam_data=bpy.data.cameras.new("DA3_original_ray_camera_approx")
cam=bpy.data.objects.new("CAM_DA3_ORIGINAL_VIEW",cam_data);camera_col.objects.link(cam)
cam.rotation_euler=(math.pi/2,0,0)
fx,fy,cx,cy=718.2027166604291,719.2975429562201,512.5009714787352,288.50174150443723
cam_data.type="PERSP";cam_data.sensor_fit="HORIZONTAL";cam_data.sensor_width=36
cam_data.lens=36*fx/1024
cam_data.shift_x=(512-cx)/1024
cam_data.shift_y=(cy-288)/1024
cam_data.clip_start=.01;cam_data.clip_end=50
scene.camera=cam
scene.render.resolution_x=1024;scene.render.resolution_y=576
bpy.context.view_layer.update()
scene.render.filepath=str(D/"blender-original-view-exact.png")
bpy.ops.render.render(write_still=True)
# Hide exact, show simplified for genuine oblique Blender rendered shape check.
for x in inst:
    x["rawObject"].hide_render=True;x["rawObject"].hide_set(True)
    x["simplifiedObject"].hide_render=False;x["simplifiedObject"].hide_set(False)
v=coords[np.unique(faces[labels>=0])]
lo=v.min(axis=0);hi=v.max(axis=0)
focus=Vector(((lo+hi)/2).tolist())
span=float(max(hi-lo))
look=Vector((1.8,-1.75,1.15)).normalized()
cam2_data=bpy.data.cameras.new("oblique_ORTHO")
cam2=bpy.data.objects.new("CAM_SIDE_GEOMETRY_AUDIT",cam2_data);camera_col.objects.link(cam2)
cam2.location=focus+look*span*2.25
rot=(focus-cam2.location).to_track_quat("-Z","Y")
cam2.rotation_euler=rot.to_euler()
cam2_data.type="ORTHO";cam2_data.ortho_scale=max(span*1.85,1.0)
scene.camera=cam2
scene.render.resolution_x=1280;scene.render.resolution_y=800
scene.render.filepath=str(D/"blender-oblique-decimated.png")
bpy.context.view_layer.update()
bpy.ops.render.render(write_still=True)
# Save inspectable blend with exact active, original view selected; no geometry lost.
for x in inst:
    x["rawObject"].hide_render=False;x["rawObject"].hide_set(False)
    x["simplifiedObject"].hide_render=True;x["simplifiedObject"].hide_set(True)
scene.camera=cam
scene.render.resolution_x=1024;scene.render.resolution_y=576
scene.render.filepath=""
scene["WAR101_SCOPE"]="YOLO11m selected RGB masks -> DA3 visible surface by GLB UV, no hidden geometry. Three chairs and table candidates."
scene["WAR101_UNVERIFIED"]="Masks NOT ground-truth instances; original image and depth are single-view; no complete game-ready assets."
bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
report={"status":"BLENDER_REOPEN_PENDING","sourceVertices":len(coords),"sourceTriangles":len(faces),
        "segmentedInstances":[{k:v for k,v in x.items() if k not in ("rawObject","simplifiedObject")} for x in inst],
        "totalExactTriangles":sum(x["exactTriangles"] for x in inst),
        "totalSimplifiedTriangles":sum(x["simplifiedTriangles"] for x in inst),
        "blendFile":str(out),"blendSHA256":hashlib.sha256(out.read_bytes()).hexdigest(),
        "elapsedSeconds":round(time.perf_counter()-t0,2)}
(D/"blender-build-result.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
print("WAR101_BLENDER_RESULT "+json.dumps(report,ensure_ascii=False))
