"""Test editing one simplified object without changing any source/peer object."""
import bpy,json,hashlib
from pathlib import Path
H=Path(__file__).resolve().parent
n="SIMPLIFIED_NEAR_VISIBLE"
ob=bpy.data.objects[n]
peers={x.name:[list(row) for row in x.matrix_world] for x in bpy.data.objects if x.type=="MESH" and x.name!=n}
orig_src=bpy.data.objects["DA3_SOURCE_WHOLE_VISIBLE_SURFACE"]
orig_count=(len(orig_src.data.vertices),len(orig_src.data.polygons))
before=list(ob.location)
ob.location.x+=.10
bpy.context.view_layer.update()
assert abs(ob.location.x-before[0]-.10)<1e-7
assert all([list(row) for row in bpy.data.objects[name].matrix_world]==mtx for name,mtx in peers.items())
assert (len(orig_src.data.vertices),len(orig_src.data.polygons))==orig_count
dst=H/"isolation_move_test_only.blend";assert not dst.exists()
bpy.ops.wm.save_as_mainfile(filepath=str(dst),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(dst))
assert abs(bpy.data.objects[n].location.x-before[0]-.10)<1e-7
assert all([list(row) for row in bpy.data.objects[name].matrix_world]==mtx for name,mtx in peers.items())
assert (len(bpy.data.objects["DA3_SOURCE_WHOLE_VISIBLE_SURFACE"].data.vertices),len(bpy.data.objects["DA3_SOURCE_WHOLE_VISIBLE_SURFACE"].data.polygons))==orig_count
obj={"status":"ISOLATION_MOVE_REOPEN_PASS","movedObject":n,"testDeltaBlender":[.10,0,0],
     "otherMeshObjectsUnchanged":len(peers),"originalSourceUnchanged":True,
     "testVariant":str(dst),"testVariantSha256":hashlib.sha256(dst.read_bytes()).hexdigest(),
     "baseVersionUnmodified":True}
r=H/"isolation-result.json";assert not r.exists()
r.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+"\n")
print("WAR101_ISOLATION "+json.dumps(obj,ensure_ascii=False))
