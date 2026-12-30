import bpy,json,math
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
O=Path("I:/BlenderAssets/Incoming/WAR121-P3-20261123")
data=json.loads((O/"p3_cpu_routes.json").read_text())
raw=next(x for x in bpy.data.objects if x.name.startswith("WAR116_P10_Studio11_GS_Collision"))
bvh=BVHTree.FromObject(raw,bpy.context.evaluated_depsgraph_get())
inv=raw.matrix_world.inverted()
report={"source":raw.name,"meshTriangles":len(raw.data.polygons)}
for who in ("person","camera"):
 d=data["results"][who];pts=d["sampledPolylineXY"]
 samples=[]
 for k,p in enumerate(pts):
  for z in ([.38,.75,1.10,1.40] if who=="person" else [1.6]):
   pos=Vector((p[0],p[1],z));q=inv@pos;result=bvh.find_nearest(q)
   if result[0] is not None:
    distance=(raw.matrix_world@result[0]-pos).length
    samples.append({"index":k,"x":round(p[0],3),"y":round(p[1],3),"z":z,"meshDistanceM":round(distance,5),"nearestPoint":[round(float(v),3) for v in (raw.matrix_world@result[0])],"tri":result[2]})
 samples.sort(key=lambda q:q["meshDistanceM"])
 report[who]={"minM":samples[0]["meshDistanceM"],"belowRadius":sum(s["meshDistanceM"]<d["radiusM"] for s in samples),"sampleCount":len(samples),"closestTop25":samples[:25]}
 print("COARSE_MESH_CLEARANCE",who,"MIN",report[who]["minM"],"BELOW_RADIUS",report[who]["belowRadius"],"CLOSEST",samples[:3],flush=True)
(O/"p3_coarse_mesh_proximity.json").write_text(json.dumps(report,indent=2))
