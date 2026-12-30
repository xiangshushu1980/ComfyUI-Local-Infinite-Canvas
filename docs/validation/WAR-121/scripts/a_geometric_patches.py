import bpy,json,collections,math
from pathlib import Path
from mathutils import Vector
OUT=Path("I:/BlenderAssets/Incoming/WAR121-first-round-20261123")
raw=next(o for o in bpy.data.objects if o.name.startswith("WAR116_P10_Studio11_GS_Collision"))
M=raw.matrix_world;N=M.to_3x3()
vs=[M@v.co for v in raw.data.vertices]
polys=raw.data.polygons
rows=[]
for i,p in enumerate(polys):
 pts=[vs[j] for j in p.vertices]
 cen=sum(pts,Vector())/len(pts);norm=(N@p.normal).normalized()
 if 0.60<=cen.z<=1.10 and norm.z>=.75:
  rows.append((i,cen,norm,p.area))
idx={r[0] for r in rows}
verts=collections.defaultdict(list)
for i,_,_,_ in rows:
 for v in polys[i].vertices:verts[v].append(i)
parent={i:i for i in idx}
def find(i):
 while parent[i]!=i:
  parent[i]=parent[parent[i]];i=parent[i]
 return i
for keys in verts.values():
 for j in keys[1:]:
  x,y=find(keys[0]),find(j)
  if x!=y:parent[y]=x
groups=collections.defaultdict(list)
for r in rows: groups[find(r[0])].append(r)
def summary(g):
 xyz=[r[1] for r in g];area=sum(r[3] for r in g)
 return {"faces":len(g),"areaRawM2":round(area,3),"center":[round(sum(p[k] for p in xyz)/len(xyz),3) for k in range(3)],
 "xyzBounds":[[round(min(p[k] for p in xyz),3) for k in range(3)],[round(max(p[k] for p in xyz),3) for k in range(3)]]}
candidates=sorted((summary(g) for g in groups.values()),key=lambda d:d["faces"],reverse=True)
result={"method":"Mesh faces normal.z>=0.75 and center height 0.6..1.1m, shared-vertex connected components, NO semantic region input",
 "filteredFaces":len(rows),"horizontalPatches":len(candidates),"topPatches":candidates[:30]}
(OUT/"r1_a_geometric_patches.json").write_text(json.dumps(result,indent=2))
print("A_PATCHES",json.dumps(result)[:6500],flush=True)
