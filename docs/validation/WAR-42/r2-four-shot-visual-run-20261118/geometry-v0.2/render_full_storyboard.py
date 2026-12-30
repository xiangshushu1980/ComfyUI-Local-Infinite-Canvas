"""Render 15 narrative states from one v0.2 shared scene; CPU Blender background."""
import bpy,json,hashlib
from pathlib import Path
from mathutils import Vector
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
SPEC=json.loads((ROOT/"visual-run-spec.json").read_text("utf8"))
GEO=json.loads((HERE/"geometry-report.json").read_text("utf8"))
assert GEO["status"]=="TECHNICAL_TEST_NOT_FORMAL_APPROVAL"
assert hashlib.sha256((HERE/GEO["blend"]).read_bytes()).hexdigest()==GEO["blendSha256"]
sc=bpy.data.scenes.get("WAR42_R2_AllFour_V02_GEOMETRY_CANDIDATE")
assert sc is not None and not sc.get("formal_approval")
sc.render.resolution_x=960
sc.render.resolution_y=540
sc.render.resolution_percentage=100
sc.render.engine="BLENDER_WORKBENCH"
def get(id_):
    o=[o for o in sc.objects if o.get("war42_id")==id_]
    assert len(o)==1,id_
    return o[0]
cams={n:get("camera:"+n) for n in ["Shot01","Shot02","Shot03","Shot04"]}
lh=get("actor:lin:left_hand")
rh=get("actor:lin:right_hand")
zrh=get("actor:zhou:right_hand")
lroot=get("actor:Lin")
zroot=get("actor:Zhou")
folder=get("prop:blueFolder")
paper=get("prop:paper")
stack=get("prop:shiftedStack")
keyroot=get("prop:key:shared_motion_root")
def positions(frame):
    sc.frame_set(frame)
    bpy.context.view_layer.update()
    def world(o):
        v=o.matrix_world.translation
        return [round(float(v[i]),4) for i in range(3)]
    return {
       "linRightWorld":world(rh),"linLeftWorld":world(lh),"zhouRightWorld":world(zrh),
       "linRootWorld":world(lroot),"zhouRootWorld":world(zroot),
       "paperWorld":world(paper),"stackWorld":world(stack),
       "folderWorld":world(folder),"uniqueKeyGroupTranslation":world(keyroot),
    }
states={str(f):positions(f) for f in [1,8,18,28,35,39,40,41,53,54,61,67,68,73,80,85,94,101,111]}
# Mathematical continuity only, no physics or dramatic effectiveness claims.
def distance(a,b):
    return round(sum((x-y)**2 for x,y in zip(a,b))**.5,4)
checks={
 "shot02To03RHandDisplacementMeters":distance(states["40"]["linRightWorld"],states["41"]["linRightWorld"]),
 "shot03To04KeyMovementMeters":distance(states["67"]["uniqueKeyGroupTranslation"],states["68"]["uniqueKeyGroupTranslation"]),
 "preShot04KeyStationary":all(states[str(f)]["uniqueKeyGroupTranslation"]==states["1"]["uniqueKeyGroupTranslation"] for f in [1,18,35,40,41,54,61,67,68,73,80]),
 "folderStaysPutAtCut":states["40"]["folderWorld"]==states["41"]["folderWorld"],
 "paperStackStaysPutAtCut":states["40"]["stackWorld"]==states["41"]["stackWorld"],
 "keyNotDuplicated":sum(1 for ob in sc.objects if str(ob.get("war42_id","")).startswith("prop:key:ringseg:"))==16,
 "noFormalApproval":sc.get("formal_approval")==False,
}
assert checks["preShot04KeyStationary"] and checks["folderStaysPutAtCut"] and checks["paperStackStaysPutAtCut"] and checks["keyNotDuplicated"] and checks["noFormalApproval"]
assert checks["shot02To03RHandDisplacementMeters"]<.06
images=[]
for row in SPEC["sceneGeometryCandidate"]["frames"]:
    sid=row["shot"]
    fr=row["frame"]
    sc.frame_set(fr)
    sc.camera=cams[sid]
    filename=f"storyboard-{sid.lower()}-f{fr:03}.png"
    file=HERE/filename
    if file.exists():raise RuntimeError("No overwrite: "+str(file))
    sc.render.filepath=str(file)
    bpy.ops.render.render(write_still=True,scene=sc.name)
    assert file.exists() and file.stat().st_size>3000
    images.append({"shot":sid,"frame":fr,"filename":file.name,"sha256":hashlib.sha256(file.read_bytes()).hexdigest(),
                   "bytes":file.stat().st_size,"narrativeState":row["name"],"audienceKnowledge":row["audienceKnowledge"]})
report={
 "status":"FULL_4_SHOT_STORYBOARD_RENDERED-REVIEW_PENDING",
 "case":SPEC["case"],
 "sourceSha":SPEC["source"]["sourceSha"],
 "pilotRevision":SPEC["source"]["pilotRevision"],
 "sourceSpecSha":hashlib.sha256((ROOT/"visual-run-spec.json").read_bytes()).hexdigest(),
 "blenderSceneSha":GEO["blendSha256"],
 "geometryReportSha":hashlib.sha256((HERE/"geometry-report.json").read_bytes()).hexdigest(),
 "fourShots":["Shot01","Shot02","Shot03","Shot04"],
 "frames":images,"checks":checks,"sampledState":states,
 "geometryKeyVisibility":GEO["metrics"],
 "unknown":["No formal Beat binding or WAR-35 approval","Proxy actors have no face acting/IK/continuous hand contact",
            "No audience key comprehension test","Timing 35–40s not evaluated",
            "Still render does not prove continuous motion, pose, gaze or handoff validity"],
}
file=HERE/"full-storyboard-report.json"
assert not file.exists()
file.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
print("FULL_STORYBOARD_RESULT",json.dumps({"shotCount":4,"frameCount":len(images),"checks":checks,
"geo":GEO["metrics"],"report":str(file)},ensure_ascii=False),flush=True)
