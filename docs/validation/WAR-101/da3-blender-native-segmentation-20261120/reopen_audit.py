"""Independent Blender fresh-process re-open audit. Does not modify the .blend."""
import bpy,json,time,hashlib
from pathlib import Path
H=Path(__file__).resolve().parent
path=H/"result-v2.json"
prior=json.loads(path.read_text())
orig=bpy.data.objects.get("DA3_SOURCE_WHOLE_VISIBLE_SURFACE")
assert orig is not None
assert len(orig.data.vertices)==prior["sourceVertices"]
assert len(orig.data.polygons)==prior["sourceTriangles"]
assert orig.hide_render
result={"status":"REOPEN_PASS","blenderVersion":bpy.app.version_string,
        "blend":bpy.data.filepath,"originalVerts":len(orig.data.vertices),
        "originalFaces":len(orig.data.polygons),
        "camera":bpy.context.scene.camera.name,
        "parts":{}}
for tag in ("near","far"):
 exact=bpy.data.objects.get("EXACT_"+tag.upper()+"_VISIBLE")
 simple=bpy.data.objects.get("SIMPLIFIED_"+tag.upper()+"_VISIBLE")
 assert exact is not None and simple is not None
 assert len(exact.data.polygons)==prior["simplification"][tag]["exactTriangles"]
 assert len(simple.data.polygons)==prior["simplification"][tag]["simplifiedTriangles"]
 assert all(abs(v)<1e-8 for v in exact.location) and all(abs(v)<1e-8 for v in simple.location)
 assert all(abs(v-1)<1e-8 for v in simple.scale)
 assert simple.matrix_world==exact.matrix_world
 result["parts"][tag]={"exactTriangles":len(exact.data.polygons),
                       "simplifiedTriangles":len(simple.data.polygons),
                       "sameTransform":True,"editableMeshes":True}
assert len(bpy.data.collections.get("00_FROZEN_DA3_ORIGINAL_DO_NOT_EDIT").objects)==1
assert bpy.context.scene.camera.name=="CAM_DA3_GLTF_APPROX"
file_sha=hashlib.sha256(Path(bpy.data.filepath).read_bytes()).hexdigest()
assert file_sha==prior["blendSha256"]
result["sha256"]=file_sha
dest=H/"reopen-audit.json";assert not dest.exists()
dest.write_text(json.dumps(result,indent=2,ensure_ascii=False)+"\n")
print("WAR101_REOPEN "+json.dumps(result,ensure_ascii=False),flush=True)
