"""P4 geometry validation: retain low furniture triangles while excluding ONLY flat ground.
Do not exclude all objects below 0.45m as in P3.
"""
import bpy,json,math,collections,time
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
O=Path("I:/BlenderAssets/Incoming/WAR121-P4-20261123")
raw=next(o for o in bpy.data.objects if o.name.startswith("WAR116_P10_Studio11_GS_Collision"))
actor=bpy.data.objects["P3_KinematicPerson_Capsule"]
baked=bpy.data.objects["P3_Studio11_AutoCam_Baked"]
S=bpy.context.scene
rawV=[raw.matrix_world@v.co for v in raw.data.vertices]
R=raw.matrix_world.to_3x3()
keep=[];excluded=[];alllow=[];classes=collections.Counter()
for f in raw.data.polygons:
 p=[rawV[i] for i in f.vertices]
 avgz=sum(v.z for v in p)/len(p)
 dz=max(v.z for v in p)-min(v.z for v in p)
 norm=(R@f.normal).normalized()
 is_floor=(-.10<=avgz<=.17 and abs(norm.z)>.82 and dz<.18)
 if all(v.z<=.45 for v in p):alllow.append(f.index)
 if is_floor:excluded.append(f.index)
 else:keep.append(f.index)
classes['preserved_faces_below_0p45']=len(set(keep)&set(alllow))
classes['removed_floor_faces']=len(excluded)
classes['preserved_total_faces']=len(keep)
bvh=BVHTree.FromPolygons(rawV,[tuple(raw.data.polygons[i].vertices) for i in keep],all_triangles=False,epsilon=1e-7)
faces=[tuple(x.vertices) for x in actor.data.polygons]
viol=[]
for f in range(1,170):
 S.frame_set(f)
 a=actor.evaluated_get(bpy.context.evaluated_depsgraph_get())
 verts=[a.matrix_world@v.co for v in actor.data.vertices]
 bb=BVHTree.FromPolygons(verts,faces,all_triangles=False,epsilon=1e-7)
 ov=bb.overlap(bvh)
 if ov:
  viol.append({"frame":f,"count":len(ov),"sampleTriangleIndices":ov[:7]})
print('P4_REFINE_GROUND',dict(classes),'overlap_frames',len(viol),'examples',viol[:8],flush=True)
result={"status":"PASS_TRIANGLE_OVERLAP_NONFLOOR" if not viol else "FAIL_LOW_OBJECT_COLLISIONS",
"criterion":"abs(normalZ)>0.82 and centroidZ in [-0.1,0.17] and face vertical range<0.18 marks support floor; all other mesh triangles preserved",
"counts":dict(classes),"overlapFrames":len(viol),"overlapExamples":viol[:18],
"boundary":"Original 15cm voxel mesh may still misrepresent objects; zero triangle overlap does not assert continuous collision or full furniture semantics"}
(O/"p4_low_mesh_ground_qa.json").write_text(json.dumps(result,indent=2))
