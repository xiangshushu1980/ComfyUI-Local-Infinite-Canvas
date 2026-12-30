import bpy,json,math
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
O=Path('I:/BlenderAssets/Incoming/WAR121-P3-20261123')
r=json.loads((O/'p3_blender_report_constrained.json').read_text())
source=next(o for o in bpy.data.objects if o.name.startswith("WAR116_P10_Studio11_GS_Collision"))
verts=[source.matrix_world@v.co for v in source.data.vertices]
faces=[tuple(f.vertices) for f in source.data.polygons if max(verts[i].z for i in f.vertices)>.45]
bvh=BVHTree.FromPolygons(verts,faces,all_triangles=False)
candidates=[]
for dx,dy in ((.7,-.5),(.7,-.4),(.8,-.5),(.8,-.4),(.9,-.5),(.9,-.4),(1.0,-.5)):
 for ztarget in (1.25,1.35,1.45,1.55):
  hits=[]; mincam=100.;mindistance=100.
  for fr,a in enumerate(r['actorPaths'],1):
   cam=Vector((a[0]+dx,a[1]+dy,1.6));tar=Vector((a[0],a[1],ztarget));vec=tar-cam
   hit=bvh.ray_cast(cam,vec.normalized(),max(0,vec.length-.18))
   if hit[0] is not None:
    hits.append({"frame":fr,"hit":[round(float(q),3) for q in hit[0]],"hitDist":round(float(hit[3]),3)})
   cl=bvh.find_nearest(cam)
   if cl[0] is not None:mincam=min(mincam,(cl[0]-cam).length)
   mindistance=min(mindistance,vec.length)
  candidates.append({"offset":[dx,dy],"targetHeadZ":ztarget,"occludedFrames":len(hits),"firstOcclusion":hits[:5],"minCameraToCoarseSurfaceM":round(mincam,4),"minCameraToTargetM":round(mindistance,4)})
best=sorted(candidates,key=lambda x:(x['occludedFrames'],-x['minCameraToCoarseSurfaceM']))[:16]
out={"model":"Camera follows actor with fixed XY world offset; ray looks at actor proxy head; use 15cm coarse mesh filtered low floor",
 "candidateCount":len(candidates),"best":best,"all":candidates,"warning":"Target camera offset is not rendered or animated; this is feasibility preflight only"}
(O/'p3_follow_view_candidates.json').write_text(json.dumps(out,indent=2))
print("FOLLOW_VIEW_BEST",json.dumps(best)[:4800],flush=True)
