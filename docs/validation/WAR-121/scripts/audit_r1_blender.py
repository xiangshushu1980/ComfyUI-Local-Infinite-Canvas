import bpy,json,hashlib
from pathlib import Path
from mathutils import Vector
OUT=Path("I:/BlenderAssets/Incoming/WAR121-first-round-20261123")
A=bpy.data.collections.get("WAR121_A_WholeMesh_LooseParts_Test")
B=bpy.data.collections.get("WAR121_B_SemanticProxy_Colliders")
assert A and B
parts=sorted([o for o in A.objects if o.type=="MESH"],key=lambda x:len(x.data.vertices),reverse=True)
bodies=[o for o in B.objects if o.rigid_body]
assert len(parts)==9 and len(bodies)==6
assert all(o.rigid_body.type=="PASSIVE" and o.rigid_body.collision_shape=="BOX" for o in bodies)
assert any(o.name=="WAR121_B_Table_01" for o in B.objects)
assert any(o.name=="WAR121_B_Door_Passage_01" for o in B.objects)
assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
def passage_test(start,end):
 a=Vector(start); b=Vector(end)
 hits=[]
 for o in bodies:
  M=o.matrix_world.inverted();oo=M@a;dd=M@b-oo
  hit,co,n,idx=o.ray_cast(oo,dd.normalized(),distance=dd.length)
  if hit:hits.append(o.name)
 return hits
tests={
 "doorway_center_clear":passage_test((3.1,-1.,1.15),(2.1,-1.,1.15)),
 "doorway_left_jamb_hit":passage_test((3.1,-1.81,1.15),(2.1,-1.81,1.15)),
 "doorway_lintel_hit":passage_test((3.1,-1.,2.22),(2.1,-1.,2.22)),
 "tabletop_vertical_hit":passage_test((1.046,-1.583,1.5),(1.046,-1.583,0.1)),
}
assert tests["doorway_center_clear"]==[],tests
assert any("Left" in v for v in tests["doorway_left_jamb_hit"]),tests
assert any("Lintel" in v for v in tests["doorway_lintel_hit"]),tests
assert any("Top" in v for v in tests["tabletop_vertical_hit"]),tests
r={"status":"PASS_GEOMETRIC_PROXY_TESTS","blender":bpy.app.version_string,"source":bpy.data.filepath,"gaussians":5000000,"AComponentSizes":[len(o.data.vertices) for o in parts],"B_rigidBodies":len(bodies),"B_colliders":[{"name":o.name,"dimensionsM":[round(float(x),4) for x in o.dimensions]} for o in bodies],"testRays":tests}
(OUT/"r1_reopen_audit.json").write_text(json.dumps(r,indent=2))
print("REOPEN_AUDIT_PASS",json.dumps(r),flush=True)
