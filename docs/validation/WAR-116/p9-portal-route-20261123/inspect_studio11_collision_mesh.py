import bpy,json,math,hashlib
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
source=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123")
glb=source/"Studio11_500k_raw.collision.glb"
assert glb.exists()
old=set(bpy.data.objects.keys())
bpy.ops.import_scene.gltf(filepath=str(glb))
added=[o for o in bpy.data.objects if o.name not in old]
meshes=[o for o in added if o.type=="MESH"]
assert meshes,[(x.name,x.type) for x in added]
report={"inputBlender":bpy.data.filepath,"sourceGlb":str(glb),"sourceGlbSha256":hashlib.sha256(glb.read_bytes()).hexdigest(),"importedObjects":[],"cameraClearance":[]}
for o in meshes:
 o.name="WAR116_P10_Studio11Collision_"+o.name
 o.display_type="WIRE";o.hide_render=True
 corners=[o.matrix_world @ Vector(p) for p in o.bound_box]
 lo=[min(p[i] for p in corners) for i in range(3)]
 hi=[max(p[i] for p in corners) for i in range(3)]
 item={"name":o.name,"vertices":len(o.data.vertices),"triangles":sum(len(p.vertices)-2 for p in o.data.polygons),"boundsMin":lo,"boundsMax":hi,"dimensions":list(o.dimensions),"materials":len(o.data.materials)}
 report["importedObjects"].append(item)
from mathutils.bvhtree import BVHTree
for i in (1,24,48,71,94,118,141):
 s=bpy.context.scene;s.frame_set(i)
 pos=s.camera.matrix_world.translation.copy()
 vals=[]
 for o in meshes:
  bvh=BVHTree.FromObject(o,bpy.context.evaluated_depsgraph_get())
  q=o.matrix_world.inverted()@pos
  ret=bvh.find_nearest(q)
  if ret[0] is not None:
   d=(o.matrix_world@ret[0]-pos).length
   vals.append({"mesh":o.name,"distanceM":round(d,4)})
 report["cameraClearance"].append({"frame":i,"cameraWorld":list(pos),"nearestSurface":min(vals,key=lambda x:x["distanceM"]) if vals else None})
S=bpy.context.scene
S.frame_set(1)
# Do not modify original source. Save independent collision-overlay scene.
out=source/"WAR116_P10_Studio11_500k_CollisionOverlay.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(out),check_existing=False,compress=True)
report["overlayFile"]=str(out)
(source/"mesh_import_inspection.json").write_text(json.dumps(report,indent=2))
print("COLLISION_IMPORT_INSPECT",json.dumps(report)[:7000],flush=True)
