"""Separate v0.2 optical correction experiment, preserving frozen v0.1 output."""
import bpy,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
HERE=Path(__file__).resolve().parent
PARENT=HERE.parent
BASE=PARENT/"storyboard-v0.1.blend"
BASE_REPORT=json.loads((PARENT/"render-report.json").read_text(encoding="utf8"))
SPEC=json.loads((PARENT/"visual-run-spec.json").read_text(encoding="utf8"))
assert BASE.exists() and hashlib.sha256(BASE.read_bytes()).hexdigest()==BASE_REPORT["blendSha256"]
assert not (HERE/"geometry-v0.2.blend").exists()
sc=bpy.data.scenes.get("WAR42_R2_AllFour_V01_CANDIDATE")
assert sc is not None and sc.get("formal_approval") is False
sc.name="WAR42_R2_AllFour_V02_GEOMETRY_CANDIDATE"
sc["v0_1_blend_sha256"]=BASE_REPORT["blendSha256"]
sc["candidate"]="V02_FOLDER_OCCLUSION_STUDY"
sc["formal_approval"]=False
def get(id_):
    o=[o for o in sc.objects if o.get("war42_id")==id_]
    assert len(o)==1,id_
    return o[0]
f=get("prop:blueFolder")
f.animation_data_clear()
poses=[
  (1,[-.79,.12,.770]),(18,[-.79,.12,.770]),(24,[-.62,.22,.87]),
  (28,[-.26,.42,1.05]),(33,[-.12,.45,.88]),(35,[-.10,.45,.824]),
  (40,[-.10,.45,.824]),(41,[-.10,.45,.824]),(54,[-.10,.45,.824]),
  (58,[-.02,.45,.95]),(61,[.30,-.10,1.17]),(115,[.30,-.10,1.17])]
for fr,xyz in poses:
    f.location=xyz
    f.keyframe_insert(data_path="location",frame=fr)
camera=get("camera:Shot02")
camera.location=(-1.1,-.95,2.0)
aim=Vector((-.18,.42,.83))
camera.rotation_euler=(aim-camera.location).to_track_quat("-Z","Y").to_euler()
camera.data.lens=50
camera["war42_aim"]=list(aim)
sc.render.resolution_x=960
sc.render.resolution_y=540
sc.render.resolution_percentage=100
sc.render.engine="BLENDER_WORKBENCH"
K=Vector(SPEC["sceneGeometryCandidate"]["immutableKeyKAt"])
def probe(fr):
    sc.frame_set(fr)
    deps=bpy.context.evaluated_depsgraph_get()
    deps.update()
    c=camera
    out=[]
    for dx in (-.055,-.015,.025,.062):
      for dy in (-.009,0,.009):
        target=Vector((K.x+dx,K.y+dy,K.z+.007))
        ray=target-c.matrix_world.translation
        src=c.matrix_world.translation+ray.normalized()*.025
        yes,pos,normal,idx,ob,mat=sc.ray_cast(deps,src,ray.normalized(),distance=max(.01,ray.length-.035))
        uv=world_to_camera_view(sc,c,target)
        out.append({"blocked":bool(yes),"hit":ob.get("war42_id") if yes else None,
                    "nx":round(float(uv.x),4),"ny":round(float(uv.y),4)})
    return {"frame":fr,"rays":len(out),"blocked":sum(o["blocked"] for o in out),
            "blockers":sorted({o["hit"] for o in out if o["hit"]}),
            "inFrame":sum(0<o["nx"]<1 and 0<o["ny"]<1 for o in out),
            "keyAreaProjectedWidthPx":round((max(o["nx"] for o in out)-min(o["nx"] for o in out))*960,1)}
checks=[probe(n) for n in (18,28,35,40)]
sc.frame_set(18);sc.camera=camera
outblend=HERE/"geometry-v0.2.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(outblend),check_existing=True)
imgs=[]
for fr in (18,28,35,40):
    sc.frame_set(fr)
    img=HERE/("shot02-v02-f"+str(fr)+".png")
    assert not img.exists()
    sc.render.filepath=str(img)
    bpy.ops.render.render(write_still=True,scene=sc.name)
    imgs.append({"frame":fr,"name":img.name,"sha256":hashlib.sha256(img.read_bytes()).hexdigest()})
report={
 "status":"TECHNICAL_TEST_NOT_FORMAL_APPROVAL",
 "sourceSha":SPEC["source"]["sourceSha"],
 "pilotRevision":SPEC["source"]["pilotRevision"],
 "v01BlendSha256":BASE_REPORT["blendSha256"],
 "blend":outblend.name,
 "blendSha256":hashlib.sha256(outblend.read_bytes()).hexdigest(),
 "camera":{"location":list(camera.location),"aim":list(aim),"lens":camera.data.lens},
 "folderRest":poses[5],
 "metrics":checks,"renders":imgs,
 "stillOnly":True,"fullRigProved":False,"audienceComprehensionProved":False}
p=HERE/"geometry-report.json"
assert not p.exists()
p.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
print("WAR42_V02_METRICS",json.dumps(checks,ensure_ascii=False))
