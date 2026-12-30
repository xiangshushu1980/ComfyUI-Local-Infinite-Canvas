"""Export Blender camera-space projection of single key K, for precise UI markers.
Markers are annotations derived from known proxy geometry, not image recognition.
"""
import bpy,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
report=json.loads((HERE/"full-storyboard-report.json").read_text("utf8"))
sc=bpy.data.scenes.get("WAR42_R2_AllFour_V02_GEOMETRY_CANDIDATE")
assert sc and not sc.get("formal_approval")
spec=json.loads((ROOT/"visual-run-spec.json").read_text("utf8"))
def get(k):
    a=[x for x in sc.objects if x.get("war42_id")==k]
    assert len(a)==1,k
    return a[0]
baseline=Vector(spec["sceneGeometryCandidate"]["immutableKeyKAt"])
group=get("prop:key:shared_motion_root")
anchors=[]
for entry in report["frames"]:
    sc.frame_set(entry["frame"])
    bpy.context.view_layer.update()
    c=get("camera:"+entry["shot"])
    key_world=baseline+group.matrix_world.translation
    uv=world_to_camera_view(sc,c,key_world)
    anchors.append({
      "image":entry["filename"],"shot":entry["shot"],"frame":entry["frame"],
      "projection":{"x":round(float(uv.x),5),"yFromTop":round(1-float(uv.y),5),
                    "inFrame":bool(0<=uv.x<=1 and 0<=uv.y<=1)},
      "label":("暂不提示" if entry["shot"]=="Shot01" else
               "K 初露" if entry["shot"]=="Shot02" and entry["frame"]==18 else
               "K 被遮挡" if entry["shot"] in ["Shot02","Shot03"] and entry["frame"] in [35,40,41,54] else
               "K 归属位置（代理）"),
      "geometryOnly":True,
      "targetCenterWorld":[round(float(v),4) for v in key_world],
    })
p=HERE/"projected-key-anchors.json"
assert not p.exists()
doc={"status":"CAMERA_PROJECTED_GEOMETRY_MARKERS_ONLY",
     "sceneBlendSha256":report["blenderSceneSha"],
     "renderReportSha256":hashlib.sha256((HERE/"full-storyboard-report.json").read_bytes()).hexdigest(),
     "anchors":anchors,"isObjectDetection":False,"isAudienceVisibilityProof":False}
p.write_text(json.dumps(doc,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
print("ANCHOR_EXPORT",p,len(anchors))
