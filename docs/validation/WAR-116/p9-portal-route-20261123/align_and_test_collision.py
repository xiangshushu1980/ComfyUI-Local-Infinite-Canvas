import bpy,json,math,hashlib,statistics
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
base=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122/p10-gaussian-collision-20261123")
glb=base/"Studio11_500k_raw.collision.glb"
old=set(bpy.data.objects.keys())
bpy.ops.import_scene.gltf(filepath=str(glb))
meshes=[o for o in bpy.data.objects if o.name not in old and o.type=="MESH"]
assert len(meshes)==1,len(meshes)
o=meshes[0]
# PlayCanvas voxel engine applies 180° Z from PLY, then Blender glTF import transforms Y-up -> Z-up.
# Raw imported GLB coords therefore (x,y,z) = (-ply_x, -ply_z, -ply_y).
# Inverse is same signed-permutation matrix. Apply it for Blender world overlay.
T=Matrix(((-1,0,0,0),(0,0,-1,0),(0,-1,0,0),(0,0,0,1)))
o.matrix_world=T@o.matrix_world
o.name="WAR116_P10_Studio11_GS_Collision_500k_Aligned"
o.display_type="WIRE"
o.hide_render=True
o.hide_set(False)
def bounds(obj):
 points=[obj.matrix_world@Vector(p) for p in obj.bound_box]
 return {"min":[round(min(v[i] for v in points),4) for i in range(3)],"max":[round(max(v[i] for v in points),4) for i in range(3)]}
object_gs=bpy.data.objects["Studio11_Gaussian_5M"]
target=bounds(object_gs)
meshbounds=bounds(o)
camera=bpy.context.scene.camera
S=bpy.context.scene
bvh=BVHTree.FromObject(o,bpy.context.evaluated_depsgraph_get())
rows=[]
for f in range(1,142):
 S.frame_set(f)
 p=camera.matrix_world.translation
 point=o.matrix_world.inverted()@p
 neighbor=bvh.find_nearest(point)
 dist=(o.matrix_world@neighbor[0]-p).length if neighbor[0] is not None else None
 rows.append({"frame":f,"surfaceDistanceM":round(dist,5) if dist is not None else None})
assert all(row["surfaceDistanceM"] is not None for row in rows)
distances=[x["surfaceDistanceM"] for x in rows]
report={"status":"IMPORTED_NOT_YET_PHYSICALLY_VALIDATED","sourceBounds":target,"collisionBounds":meshbounds,"sourceWorldMtx":[list(row) for row in object_gs.matrix_world],"appliedBasisMatrix":[list(row) for row in T],"verts":len(o.data.vertices),"triangles":sum(len(poly.vertices)-2 for poly in o.data.polygons),"originalCamera":camera.name,"cameraSamples":[rows[i-1] for i in (1,24,48,71,94,118,141)],"pathMinDistanceM":round(min(distances),5),"pathMeanDistanceM":round(statistics.mean(distances),5),"framesLessThan25cm":sum(d<0.25 for d in distances),"framesLessThan50cm":sum(d<0.5 for d in distances),"note":"Mesh is rough approximate surface, not validated occupancy; proximity not same as collision test"}
S.frame_set(1)
output=base/"WAR116_P10_Studio11_GaussianPlusAlignedCollision.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(output),check_existing=False,compress=True)
report["overlayFile"]=str(output)
(base/"aligned_collision_check.json").write_text(json.dumps(report,indent=2))
print("P10_ALIGNED_IMPORT_PASS",json.dumps(report),flush=True)
