import bpy,json,collections,math
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
O=Path("I:/BlenderAssets/Incoming/WAR121-P3-20261123")
base=json.loads((O/"p3_blender_report.json").read_text())
raw=next(o for o in bpy.data.objects if o.name.startswith("WAR116_P10_Studio11_GS_Collision"))
bvh=BVHTree.FromObject(raw,bpy.context.evaluated_depsgraph_get());inv=raw.matrix_world.inverted()
items={}
for typ in ("actor","camera"):
 data=base["actorPaths"] if typ=="actor" else base["cameraPaths"]
 res=[]
 for fi,p in enumerate(data,1):
  zlist=(.75,1.10,1.40) if typ=="actor" else (float(p[2]),)
  options=[]
  for z in zlist:
   pp=Vector((p[0],p[1],z));hit=bvh.find_nearest(inv@pp)
   if hit[0] is not None:
    wp=raw.matrix_world@hit[0];wn=(raw.matrix_world.to_3x3()@hit[1]).normalized()
    options.append(((wp-pp).length,wp,wn,int(hit[2]),z))
  if not options:continue
  dd,q,n,tri,z=min(options,key=lambda t:t[0])
  res.append({"frame":fi,"source":[round(float(x),3) for x in p],"sampleZ":round(float(z),3),
   "distanceM":round(float(dd),4),"nearestSurface":[round(float(x),3) for x in q],
   "normal":[round(float(x),3) for x in n],"faceIndex":tri,
   "belowRadius":bool(dd<(.28 if typ=="actor" else .20))})
 blocks=[];current=[]
 for row in res:
  if row["belowRadius"]:
   if current and row["frame"]!=current[-1]["frame"]+1:
    blocks.append(current);current=[]
   current.append(row)
  elif current:blocks.append(current);current=[]
 if current:blocks.append(current)
 parts=[{"frames":[seg[0]["frame"],seg[-1]["frame"]],"durationFrames":len(seg),
         "representative":seg[len(seg)//2],"minDistanceM":min(x["distanceM"] for x in seg)} for seg in blocks]
 print("COARSE_CONFLICT",typ,"segments",[(p["frames"],p["minDistanceM"],p["representative"]["nearestSurface"],p["representative"]["normal"]) for p in parts],flush=True)
 items[typ]={"framesBelowRadius":sum(q["belowRadius"] for q in res),"segments":parts,"rows":res}
result={"status":"COARSE_15CM_MESH_CONFLICTS_NOT_PROVEN_PHYSICAL_PENETRATION",
"notes":["Nearest-surface distances do not encode inside/outside and can include bulky approximation artifacts",
"Using sample z0.75,1.10,1.40 for actor excludes explicit floor z near 0",
"Need compare visual scene, collider decomposition, ground contact and multiobject segmentation before claim pass"],
"items":items}
(O/"p3_coarse_conflict_segments.json").write_text(json.dumps(result,indent=2))
