import bpy,json,hashlib
from pathlib import Path
HERE=Path(__file__).resolve().parent
D=HERE/"yolo11m-seg"/"da3-mapping"
assert not (D/"reopen-audit.json").exists()
scene=bpy.context.scene
objs={o.name:o for o in bpy.data.objects if o.type=="MESH"}
src=objs["FROZEN_DA3_ALL_VISIBLE"]
assert len(src.data.vertices)==132307 and len(src.data.polygons)==257148
inst=[o for o in objs.values() if o.name.startswith("EXACT_INSTANCE_")]
simple=[o for o in objs.values() if o.name.startswith("DECIMATED_INSTANCE_")]
assert len(inst)==len(simple)==4
assert len([o for o in inst if "CHAIR" in o.name])==3
assert scene.camera.name=="CAM_DA3_ORIGINAL_VIEW"
for o in inst+simple:
    assert all(abs(z)<1e-8 for z in o.location),o.name
    assert all(abs(z-1)<1e-8 for z in o.scale),o.name
report={"status":"REOPEN_PASS","meshObjects":len(objs),"sourceVertices":len(src.data.vertices),
        "sourceTriangles":len(src.data.polygons),"instanceExactTriangles":sum(len(o.data.polygons) for o in inst),
        "instanceSimplifiedTriangles":sum(len(o.data.polygons) for o in simple),
        "cameras":[o.name for o in bpy.data.objects if o.type=="CAMERA"],
        "sha256":hashlib.sha256(Path(bpy.data.filepath).read_bytes()).hexdigest()}
(D/"reopen-audit.json").write_text(json.dumps(report,indent=2)+"\n")
print("WAR101_REOPEN "+json.dumps(report))
