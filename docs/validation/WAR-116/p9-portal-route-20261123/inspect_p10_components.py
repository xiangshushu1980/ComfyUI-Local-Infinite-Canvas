import bpy,collections,json
from pathlib import Path
o=next(o for o in bpy.data.objects if o.name.startswith("WAR116_P10_Studio11_GS_Collision"))
verts=len(o.data.vertices)
parents=list(range(verts))
def root(v):
 while v!=parents[v]:
  parents[v]=parents[parents[v]]
  v=parents[v]
 return v
def union(a,b):
 x,y=root(a),root(b)
 if x!=y:parents[x]=y
for edge in o.data.edges:
 a,b=edge.vertices
 union(a,b)
groups=collections.Counter(root(i) for i in range(verts))
result={"object":o.name,"meshVertices":verts,"meshFaces":len(o.data.polygons),"connectedComponents":len(groups),"componentSizesTop25":sorted(groups.values(),reverse=True)[:25],"hasSemanticRooms":False,"hasNamedObjectParts":False}
out=Path("/home/sean/projects/canvas-lab/docs/validation/WAR-116/p9-portal-route-20261123/p10-components.json")
out.write_text(json.dumps(result,indent=2))
print("P10_COMPONENTS",json.dumps(result),flush=True)
