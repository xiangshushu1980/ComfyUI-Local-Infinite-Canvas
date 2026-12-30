"""WAR-101: reuse a frozen DA3 GLB inside Blender, no DA3 or model inference.
All original positions retained under a single documented GLB→Blender axis basis:
    Blender (X,Y,Z) = DA3 (x,-z,y); no per-object translation/scale/pose.
Masks are existing HUMAN polygons (not automatic semantic segmentation).
"""
import bpy, json, math, struct, hashlib, time, sys
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

T0=time.perf_counter()
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[3]
SRC=ROOT/"docs/validation/WAR-96/experiment-012-dining-props/qwen_source.png"
GLB=ROOT/"docs/validation/WAR-96/experiment-012-dining-props/da3_run_01/surface.glb"
assert SRC.exists() and GLB.exists()
OUT=HERE/"result-v2.json"
assert not OUT.exists(), "Never overwrite frozen evidence"
raw=GLB.read_bytes()
assert raw[:4]==b"glTF"
jlen=struct.unpack_from("<I",raw,12)[0]
gltf=json.loads(raw[20:20+jlen])
binoff=20+jlen+8
assert len(gltf["meshes"])==1 and len(gltf["meshes"][0]["primitives"])==1
p=gltf["meshes"][0]["primitives"][0]
accessors=gltf["accessors"]; views=gltf["bufferViews"]
def unpack_accessor(index):
    a=accessors[index]; v=views[a["bufferView"]]
    comp={5126:("f",4),5125:("I",4),5123:("H",2)}
    fmt,size=comp[a["componentType"]]
    n={"SCALAR":1,"VEC2":2,"VEC3":3}[a["type"]]
    stride=v.get("byteStride",n*size)
    start=binoff+v.get("byteOffset",0)+a.get("byteOffset",0)
    if stride==n*size:
        arr=struct.unpack_from("<"+fmt*(a["count"]*n),raw,start)
        return list(zip(*[iter(arr)]*n)) if n>1 else list(arr)
    return [struct.unpack_from("<"+fmt*n,raw,start+i*stride) for i in range(a["count"])]
coords=unpack_accessor(p["attributes"]["POSITION"])
uv=unpack_accessor(p["attributes"]["TEXCOORD_0"])
indices=unpack_accessor(p["indices"])
assert len(coords)==len(uv)==132307 and len(indices)==771444
W,H=1024,576
# Existing hand-painted polygons, same vertices as third-round WAR-101 run.py
NEAR=[
 [(125,288),(142,285),(248,346),(255,355),(252,369),(235,358),(141,311),(132,302)],
 [(156,331),(174,339),(225,461),(212,459),(199,426)],
 [(219,365),(234,373),(287,501),(270,501),(258,472)],
 [(126,289),(145,305),(202,482),(216,529),(201,523),(162,408)],
 [(239,373),(256,380),(307,517),(299,527),(279,499)],
 [(212,521),(239,503),(282,482),(303,488),(322,516),(295,547),(255,554),(218,540)]]
FAR=[
 [(230,178),(355,146),(363,155),(367,181),(244,212),(237,197)],
 [(252,196),(271,189),(290,246),(274,251)],
 [(304,178),(325,172),(339,238),(323,244)]]
FLOOR=[
 [(869,467),(1023,516),(1023,575),(859,575)],
 [(0,562),(118,519),(162,573),(0,575)]]
def inside(x,y,poly):
    is_in=False
    j=len(poly)-1
    for i in range(len(poly)):
        xi,yi=poly[i]; xj,yj=poly[j]
        if (yi>y)!=(yj>y) and x<(xj-xi)*(y-yi)/(yj-yi)+xi: is_in=not is_in
        j=i
    return is_in
def classify(tx,ty):
    for ps,tag in ((NEAR,"near"),(FAR,"far"),(FLOOR,"floor")):
        if any(inside(tx,ty,poly) for poly in ps):return tag
    return "other"
faces_by={k:[] for k in ("near","far","floor","other")}
# Classify by original GLB UV triangles. Regions are visible *parts*, not full object masks.
for i in range(0,len(indices),3):
    f=(indices[i],indices[i+1],indices[i+2])
    x=(uv[f[0]][0]+uv[f[1]][0]+uv[f[2]][0])*W/3
    y=(uv[f[0]][1]+uv[f[1]][1]+uv[f[2]][1])*H/3
    faces_by[classify(x,y)].append(f)
axis=lambda c:(c[0],-c[2],c[1])
converted=[axis(c) for c in coords]
bpy.ops.object.select_all(action="SELECT");bpy.ops.object.delete(use_global=False)
for col in list(bpy.data.collections):
    if col.name=="Collection" and not col.objects:bpy.data.collections.remove(col)
def collection(name):
    co=bpy.data.collections.new(name);bpy.context.scene.collection.children.link(co);return co
original_col=collection("00_FROZEN_DA3_ORIGINAL_DO_NOT_EDIT")
raw_col=collection("01_MANUALLY_SEGMENTED_VISIBLE_EXACT")
simpl_col=collection("02_EDITABLE_SIMPLIFIED_SAME_COORDINATES")
meta_col=collection("03_CAMERA")
def material(name,color):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1.0);return m
mats={
 "near":material("near chair candidate: amber",(0.93,0.44,0.12)),
 "far":material("far chair upper parts: cyan",(0.13,0.75,0.95)),
 "floor":material("floor seed, not all floor",(0.38,0.70,0.42)),
 "other":material("not segmented: gray",(0.58,0.59,0.62)),
 "source":material("unaltered original",(0.74,0.74,0.74))}
def make_mesh(name,faces,col,mat,all_coords=False):
    if all_coords:
        vertex_array=converted; triangle_array=faces
    else:
        used=sorted({x for f in faces for x in f})
        idmap={old:new for new,old in enumerate(used)}
        vertex_array=[converted[x] for x in used]
        triangle_array=[tuple(idmap[t] for t in f) for f in faces]
    mesh=bpy.data.meshes.new(name+"_mesh")
    mesh.from_pydata(vertex_array,[],triangle_array)
    mesh.update()
    ob=bpy.data.objects.new(name,mesh);col.objects.link(ob)
    ob.data.materials.append(mat)
    ob["source"]="frozen WAR-96 012 DA3 surface.glb"
    ob["coordinateContract"]="Blender=(DA3.x,-DA3.z,DA3.y), origin unchanged"
    ob["segmentation"]="manual existing 2D polygons, incomplete visible surfaces, not semantic instance"
    assert all(abs(v)<1e-9 for v in ob.location) and all(abs(v-1)<1e-9 for v in ob.scale)
    return ob
allfaces=[(indices[i],indices[i+1],indices[i+2]) for i in range(0,len(indices),3)]
source_ob=make_mesh("DA3_SOURCE_WHOLE_VISIBLE_SURFACE",allfaces,original_col,mats["source"],True)
source_ob.hide_render=True
source_ob.hide_set(True)
raw_objects={}
simple_objects={}
for tag in ("near","far","floor","other"):
    face_set=faces_by[tag]
    if not face_set:continue
    ob=make_mesh("EXACT_"+tag.upper()+"_VISIBLE",face_set,raw_col,mats[tag])
    raw_objects[tag]=ob
    ob.hide_render=True
    ob.hide_set(True)
    if tag in ("near","far"):
        dup=ob.copy();dup.data=ob.data.copy();dup.name="SIMPLIFIED_"+tag.upper()+"_VISIBLE"
        simpl_col.objects.link(dup)
        mod=dup.modifiers.new("Collapse_to_25_percent_faces","DECIMATE")
        mod.ratio=0.25
        bpy.context.view_layer.objects.active=dup
        dup.select_set(True)
        before=len(dup.data.polygons)
        bpy.ops.object.modifier_apply(modifier=mod.name)
        dup.select_set(False)
        simple_objects[tag]=dup
# Keep other visible geometry and floor as exact so saved scene is in-place.
for tag in ("floor","other"):
    raw_objects[tag].hide_render=False
    raw_objects[tag].hide_set(False)

camdata=bpy.data.cameras.new("DA3_self_camera_NOT_ground_truth")
cam=bpy.data.objects.new("CAM_DA3_GLTF_APPROX",camdata);meta_col.objects.link(cam)
cam.rotation_euler=(math.pi/2,0,0)
camdata.type="PERSP";camdata.sensor_fit="HORIZONTAL";camdata.sensor_width=36.0
fx,fy,cx,cy=718.2027166604291,719.2975429562201,512.5009714787352,288.50174150443723
camdata.lens=36*fx/W
camdata.shift_x=(W/2-cx)/W
camdata.shift_y=(cy-H/2)/W
camdata.clip_start=0.01;camdata.clip_end=100.0
bpy.context.scene.camera=cam
scene=bpy.context.scene
scene.render.resolution_x=W;scene.render.resolution_y=H;scene.render.resolution_percentage=100
scene.render.engine="BLENDER_WORKBENCH"
scene.display.shading.color_type="MATERIAL"
scene.display.shading.light="STUDIO"
scene.display.shading.show_cavity=True
# Make new camera world transform current in the depsgraph BEFORE testing projection.
bpy.context.view_layer.update()
# Perspective check against original GLB UVs, explicitly a self-consistency check only.
from bpy_extras.object_utils import world_to_camera_view
sample=range(0,len(coords),max(1,len(coords)//350))
err=[]
for i in sample:
    pt=world_to_camera_view(scene,cam,Vector(converted[i]))
    dx=pt.x*W-uv[i][0]*W
    dy=(1-pt.y)*H-uv[i][1]*H
    err.append((dx*dx+dy*dy)**.5)
# Geometric area distortion assessed in DA3-relative units only.
metrics={}
for tag in ("near","far"):
    o=raw_objects[tag]; s=simple_objects[tag]
    src_pts=[tuple(v.co) for v in o.data.vertices]
    dst_pts=[tuple(v.co) for v in s.data.vertices]
    assert s.matrix_world==o.matrix_world
    # BVH closest-point samples from exact surface to simplified; measures surface change.
    bvh=BVHTree.FromPolygons(dst_pts,[tuple(v.vertices) for v in s.data.polygons],all_triangles=True)
    polylist=list(o.data.polygons)
    distances=[]
    for face in polylist[::max(1,len(polylist)//2000)]:
        center=sum((o.data.vertices[idx].co for idx in face.vertices),Vector((0,0,0)))/len(face.vertices)
        closest,_,_,d=bvh.find_nearest(center)
        if closest is not None: distances.append(float(d))
    bb=lambda ob:[[float(min(v.co[j] for v in ob.data.vertices)),float(max(v.co[j] for v in ob.data.vertices))] for j in range(3)]
    metrics[tag]={"exactVerts":len(o.data.vertices),"exactTriangles":len(o.data.polygons),
                  "simplifiedVerts":len(s.data.vertices),"simplifiedTriangles":len(s.data.polygons),
                  "triangleReductionPct":100*(1-len(s.data.polygons)/len(o.data.polygons)),
                  "sameObjectLocationRotationScale":(list(s.location)==list(o.location) and list(s.rotation_euler)==list(o.rotation_euler) and list(s.scale)==list(o.scale)),
                  "exactBBoxBlender":bb(o),"simplifiedBBoxBlender":bb(s),
                  "simplifiedSurfaceDeviationMeanDA3Units":sum(distances)/max(len(distances),1),
                  "simplifiedSurfaceDeviationMaxDA3Units":max(distances) if distances else None,
                  "sampledSurfacePoints":len(distances)}
scene["WAR_101_NOTICE"]="Local study, visible surface only. Manual polygons. No semantic segmentation, no hidden geometry, no true metric calibration."
blend=HERE/"DA3_visible_mesh_manual_parts_simplified_v2.blend"
assert not blend.exists()
bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
sha=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
report={
 "status":"BLENDER_EDITABLE_VISIBLE_SURFACES_HUMAN_REGION_ONLY",
 "inputGLBSha256":sha(GLB),"inputImageSha256":sha(SRC),
 "blenderVersion":bpy.app.version_string,"sourceVertices":len(coords),
 "sourceTriangles":len(allfaces),"facesPartition":{"near":len(faces_by["near"]),"far":len(faces_by["far"]),"floor":len(faces_by["floor"]),"other":len(faces_by["other"])},
 "sourceUnshiftedAndFrozen":True,
 "axisContract":"Blender XYZ=(DA3.x,-DA3.z,DA3.y); no translation/scale applied to individual meshes",
 "sameSourceCameraProjectionMeanErrorPx":sum(err)/len(err),
 "sameSourceCameraProjectionMaxErrorPx":max(err),
 "projectionScope":"DA3 UV/XYZ internal self-fit only, NOT physical source calibration",
 "simplification":metrics,"blendFile":str(blend),"blendSha256":sha(blend),
 "elapsedSeconds":round(time.perf_counter()-T0,3),
 "limitations":["Manual 2D polygons delineate only observed candidate surfaces; chair instance is incomplete.",
                "No semantic instance segmentation or object generation used.",
                "Mesh simplification changes local surface shape; per-object transforms stay exactly unchanged.",
                "The floor and other residual surfaces are NOT clean independent objects.",
                "No DA3 rerun, GPU neural inference, cloud inference, WAR-96 modification or CAST original model."]
}
OUT.write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n")
print("WAR101_RESULT "+json.dumps({k:report[k] for k in ("status","sourceTriangles","facesPartition","sameSourceCameraProjectionMeanErrorPx","simplification","elapsedSeconds")},ensure_ascii=False),flush=True)
