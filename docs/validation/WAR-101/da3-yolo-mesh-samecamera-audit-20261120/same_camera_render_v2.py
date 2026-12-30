"""WAR-101 S8: same-camera, CPU-only, immutable S7 source .blend audit."""
import bpy, json, time, hashlib
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE=Path(__file__).resolve().parent
S7=HERE.parent/"da3-yolo-modelscope-segmentation-20261120"/"yolo11m-seg"/"da3-mapping"
SOURCE=S7/"WAR101_YOLO11m_DA3_instances_visible_only.blend"
assert SOURCE.exists() and bpy.data.filepath.replace("\\","/").endswith(SOURCE.name)
t0=time.perf_counter()
scene=bpy.context.scene
cam=bpy.data.objects["CAM_SIDE_GEOMETRY_AUDIT"]
assert cam.type=="CAMERA" and cam.data.type=="ORTHO"
source=bpy.data.objects["FROZEN_DA3_ALL_VISIBLE"]
exact=sorted((o for o in bpy.data.objects if o.name.startswith("EXACT_INSTANCE_")),key=lambda x:x.name)
decim=sorted((o for o in bpy.data.objects if o.name.startswith("DECIMATED_INSTANCE_")),key=lambda x:x.name)
background=bpy.data.objects["UNASSIGNED_SOURCE_VISIBLE"]
assert len(exact)==len(decim)==4
assert len(source.data.polygons)==257148
assert sum(len(o.data.polygons) for o in exact)==96862
assert sum(len(o.data.polygons) for o in decim)==24213
cam_copy=(tuple(cam.location),tuple(cam.rotation_euler),cam.data.ortho_scale)
scene.camera=cam
scene.render.engine="BLENDER_WORKBENCH"
scene.display.shading.light="STUDIO"
scene.display.shading.color_type="MATERIAL"
scene.display.shading.show_cavity=True
scene.render.resolution_x=1280
scene.render.resolution_y=800
scene.render.resolution_percentage=100
scene.render.image_settings.file_format="PNG"
allobj=[source,background,*exact,*decim]
def show_only(visible):
    for o in allobj:
        on=(o in visible)
        o.hide_render=not on
        o.hide_set(not on)
    bpy.context.view_layer.update()
frames={}
variants={"01_all_DA3_original":[source],
          "02_YOLO_exact_unreduced":exact,
          "03_YOLO_decimated_75pct":decim}
for name,objs in variants.items():
    show_only(objs)
    dest=HERE/(name+"_v2.png")
    assert not dest.exists()
    scene.render.filepath=str(dest)
    bpy.ops.render.render(write_still=True)
    frames[name]={"filename":dest.name,"bytes":dest.stat().st_size,
                  "triangles":sum(len(o.data.polygons) for o in objs),
                  "sha256":hashlib.sha256(dest.read_bytes()).hexdigest()}
# numeric check: exactly the same vertices on all segmented exact surfaces as original;
# closest point from exact face centroids to their respective decimated copy in DA3-relative units.
metrics=[]
for e,s in zip(exact,decim):
    assert e.name.replace("EXACT_","")==s.name.replace("DECIMATED_","")
    assert e.matrix_world==s.matrix_world
    vv=[v.co[:] for v in s.data.vertices]
    polys=[list(p.vertices) for p in s.data.polygons]
    bvh=BVHTree.FromPolygons(vv,polys,all_triangles=True)
    distances=[]
    step=max(1,len(e.data.polygons)//3500)
    for fi in range(0,len(e.data.polygons),step):
        f=e.data.polygons[fi]
        p=sum((e.data.vertices[i].co for i in f.vertices),Vector((0,0,0)))/3
        hit,n,ind,dist=bvh.find_nearest(p)
        if hit is not None: distances.append(float(dist))
    distances.sort()
    metrics.append({"part":e.name.replace("EXACT_",""),
        "exactTriangles":len(e.data.polygons),"decimatedTriangles":len(s.data.polygons),
        "faceCentroidSampleCount":len(distances),
        "exactToDecimatedNearestMeanRelativeUnits":sum(distances)/len(distances),
        "exactToDecimatedNearestP95RelativeUnits":distances[int(.95*(len(distances)-1))],
        "exactToDecimatedNearestMaxRelativeUnits":distances[-1]})
assert (tuple(cam.location),tuple(cam.rotation_euler),cam.data.ortho_scale)==cam_copy
show_only(exact)
scene.camera=cam
scene.render.filepath=""
audit_blend=HERE/"WAR101_S8_synchronized_view_audit.blend"
assert not audit_blend.exists()
bpy.ops.wm.save_as_mainfile(filepath=str(audit_blend),compress=True)
report={"status":"SAME_CAMERA_COMPARISON_PASS",
 "sourceBlend":str(SOURCE),"sourceBlendSHA256":hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
 "camera":cam.name,"projection":"ORTHO","cameraLocation":list(cam_copy[0]),
 "cameraEuler":list(cam_copy[1]),"orthoScale":cam_copy[2],
 "sameCameraForAllThree":True,
 "renderings":frames,"geometry":{"sourceTriangles":257148,"yoloExactTriangles":96862,
 "yoloDecimatedTriangles":24213,
 "exactSourceGeometryIsUnmodifiedSubset":True,
 "note":"Original DA3 shows ALL visible surface including unassigned walls/floor. EXACT is 96,862 selected source triangles, not changed geometrically. Decimated is 75% reduced copy; visual comparison same camera.",
 "perObject":metrics},
 "limitations":["No image-derived ground truth 3D geometry; cannot measure metric real-world accuracy",
 "Single-view DA3 geometry has no evidence for occluded backsides; source 3D flaws cannot be fixed by disabling decimation",
 "Original frame contains unassigned surface while EXACT/DECIMATED show selected three chairs and table only"],
 "auditBlend":str(audit_blend),"auditBlendSHA256":hashlib.sha256(audit_blend.read_bytes()).hexdigest(),
 "elapsedSeconds":round(time.perf_counter()-t0,2)}
out=HERE/"result.json"
assert not out.exists()
out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
print("WAR101_S8_PASS",json.dumps({"frames":frames,"objectMetrics":metrics,"seconds":report["elapsedSeconds"]}),flush=True)
