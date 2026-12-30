import bpy,json,collections,math,hashlib
import numpy as np
from pathlib import Path
from mathutils import Vector
OUT=Path("I:/BlenderAssets/Incoming/WAR121-first-round-20261123")
raw=next(o for o in bpy.data.objects if o.name.startswith("WAR116_P10_Studio11_GS_Collision"))
A=bpy.data.collections.get("WAR121_A_WholeMesh_LooseParts_Test")
assert A and not bpy.data.objects.get("WAR121_A_HorizontalSurface_01_Visual")
M=raw.matrix_world; N=M.to_3x3()
vertices=[M@v.co for v in raw.data.vertices]
rows=[]
for p in raw.data.polygons:
 xyz=[vertices[j] for j in p.vertices];mean=sum(xyz,Vector())/len(xyz);normal=(N@p.normal).normalized()
 if .60<=mean.z<=1.10 and normal.z>=.75:rows.append((p.index,mean,normal))
vertex_to_faces=collections.defaultdict(list)
for fi,_,_ in rows:
 for k in raw.data.polygons[fi].vertices:vertex_to_faces[k].append(fi)
parent={fi:fi for fi,_,_ in rows}
def find(x):
 while x!=parent[x]:
  parent[x]=parent[parent[x]];x=parent[x]
 return x
for members in vertex_to_faces.values():
 for fi in members[1:]:
  a,b=find(members[0]),find(fi)
  if a!=b:parent[b]=a
groups=collections.defaultdict(list)
for fi,_,_ in rows:groups[find(fi)].append(fi)
best=max(groups.values(),key=len)
assert len(best)==42,len(best)
# Build an actual independent mesh from 42 planar triangle/polygon faces.
used=sorted(set(v for fi in best for v in raw.data.polygons[fi].vertices))
remap={v:i for i,v in enumerate(used)}
newverts=[tuple(vertices[i]) for i in used]
newfaces=[tuple(remap[v] for v in raw.data.polygons[fi].vertices) for fi in best]
mesh=bpy.data.meshes.new("WAR121_A_GeometricPatchMesh")
mesh.from_pydata(newverts,[],newfaces);mesh.update()
obj=bpy.data.objects.new("WAR121_A_HorizontalSurface_01_Visual",mesh);A.objects.link(obj)
obj.display_type="WIRE";obj.show_name=True;obj.show_in_front=True
obj["route"]="A_MESH_ONLY_UPWARD_PLANE_REGION_GROW"
obj["selection_rule"]="normal.z>=0.75, face center height 0.6..1.1m, largest connected patch"
obj["semantic_class"]="unlabeled_horizontal_surface"
obj["auto_table_classification"]=False
# collider uses a closed extruded version of the A-derived patch rather than a manually drawn box.
coll=obj.copy();coll.data=obj.data.copy();A.objects.link(coll)
coll.name="WAR121_A_HorizontalSurface_01_Collider"
bpy.ops.object.select_all(action="DESELECT")
coll.select_set(True);bpy.context.view_layer.objects.active=coll
m=coll.modifiers.new("PhysicsThickness_0p06m","SOLIDIFY")
m.thickness=.06;m.offset=-1
bpy.ops.object.modifier_apply(modifier=m.name)
coll.display_type="WIRE";coll.show_name=True;coll.show_in_front=True;coll.hide_render=True
coll["collider_shape"]="CONVEX_HULL";coll["semantic_class"]="unlabeled_horizontal_surface"
bpy.ops.rigidbody.object_add()
coll.rigid_body.type="PASSIVE";coll.rigid_body.collision_shape="CONVEX_HULL"
# Geometry QA, no semantic reference injected into patch selection.
xyz=np.array(newverts);cent=xyz.mean(0)
pca=xyz[:,:2]-cent[:2];cov=np.cov(pca.T)
vals,vecs=np.linalg.eigh(cov);ax=vecs[:,np.argmax(vals)]
if ax[0]<0:ax=-ax
yaw=math.degrees(math.atan2(ax[1],ax[0]))
S=bpy.context.scene; S.frame_set(71)
bpy.ops.object.select_all(action="DESELECT")
obj.select_set(True);bpy.context.view_layer.objects.active=obj
final=OUT/"WAR121_R1_Studio11_AB_SurfaceAndSemanticColliders.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(final),check_existing=False,compress=True)
B=json.loads((OUT/"b_semantic_proxy.json").read_text())
bc=np.array(B["table"]["center"])
q={"status":"PASS_GEOMETRIC_PATCH_BUILT","sourceMesh":raw.name,"heightHeuristicM":[0.6,1.1],"normalZMin":.75,
"candidateGroupCount":len(groups),"chosenFaceCount":len(best),"chosenVertexCount":len(used),
"positionMeanXYZ":[round(float(x),4) for x in cent],"minXYZ":[round(float(x),4) for x in xyz.min(0)],"maxXYZ":[round(float(x),4) for x in xyz.max(0)],
"principalYawDeg":round(yaw,3),"centerDifferenceFromBmeters":round(float(np.linalg.norm(cent-bc)),4),
"hasAutoSemanticLabel":False,"candidateCollider":"CONVEX_HULL from solidified geometry","outputBlend":str(final)}
(OUT/"r1_a_mesh_surface_candidate.json").write_text(json.dumps(q,indent=2))
print("A_SURFACE_AND_COLLIDER_PASS",json.dumps(q),flush=True)
