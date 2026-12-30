"""WAR-42 R2 four-shot 3D visual sample v0.1, background CPU Blender.

Uses frozen old v0 .blend as read-only input, outputs to independent folder.
This is experimental proxy animation/stills, not an approved DirectorPlan.
"""
import bpy,json,hashlib
from pathlib import Path
from mathutils import Vector,Matrix
from bpy_extras.object_utils import world_to_camera_view
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[3]
SPECFILE=HERE/"visual-run-spec.json"
SPEC=json.loads(SPECFILE.read_text("utf8"))
assert SPEC["schemaVersion"]=="war42-r2-visual-storyboard-v0.1"
assert not SPEC["source"]["formalApproval"]
OLD=ROOT/SPEC["oldBlend"]
assert OLD.exists() and not (HERE/"storyboard-v0.1.blend").exists()
assert hashlib.sha256((ROOT/SPEC["source"]["path"]).read_bytes()).hexdigest()==SPEC["source"]["sha256"]
assert hashlib.sha256((OLD.parent/"scene-spec.json").read_bytes()).hexdigest()==SPEC["oldSceneSpecSha256"]
sc=bpy.data.scenes.get("WAR42_R2_Shot02_03_Provisional")
assert sc and len(sc.objects)==47
sc.name="WAR42_R2_AllFour_V01_CANDIDATE"
sc["source_sha"]=SPEC["source"]["sourceSha"]
sc["pilot_revision"]=SPEC["source"]["pilotRevision"]
sc["visual_spec_sha"]=hashlib.sha256(SPECFILE.read_bytes()).hexdigest()
sc["candidate"]="TECHNICAL_V01_UNAPPROVED"
sc["formal_approval"]=False
sc.render.engine="BLENDER_WORKBENCH"
sc.render.resolution_x=960
sc.render.resolution_y=540
sc.render.resolution_percentage=100
sc.render.film_transparent=False
sc.render.image_settings.file_format="PNG"
sc.frame_end=115
def obj(id):
    a=[o for o in sc.objects if o.get("war42_id")==id]
    assert len(a)==1,(id,len(a))
    return a[0]
def steps(o,poses):
    o.animation_data_clear()
    for frame,position in poses:
        o.location=position
        o.keyframe_insert(data_path="location",frame=frame)
    act=o.animation_data.action if o.animation_data else None
    try:
        for curve in act.fcurves:
            for key in curve.keyframe_points:key.interpolation="LINEAR"
    except (AttributeError,TypeError):pass
g=SPEC["sceneGeometryCandidate"]
k=Vector(g["immutableKeyKAt"])
obj("prop:shiftedStack").location=g["shiftedPaperStack"]["center"]
steps(obj("prop:paper"),[(1,[-.265,.45,.765]),(8,[-.24,.45,.775]),(13,[-.06,.45,.83]),(18,[.07,.45,.828]),(115,[.07,.45,.828])])
steps(obj("prop:blueFolder"),[(1,[-.79,.12,.770]),(18,[-.79,.12,.770]),(24,[-.62,.22,.87]),(28,[-.26,.42,1.05]),(33,[-.07,.45,.88]),(35,[-.055,.45,.824]),(40,[-.055,.45,.824]),(41,[-.055,.45,.824]),(54,[-.055,.45,.824]),(58,[-.02,.45,.95]),(61,[.30,-.10,1.17]),(115,[.30,-.10,1.17])])
lroot=obj("actor:Lin")
zroot=obj("actor:Zhou")
steps(obj("actor:lin:right_hand"),[(1,[-.63,.39,.90]),(18,[-.60,.37,.89]),(35,[-.33,.05,.91]),(40,[-.46,.50,.86]),(41,[-.47,.50,.86]),(54,[-.59,.46,.86]),(67,[-.59,.46,.86]),(73,[-.59,.46,.86]),(81,[-.54,.65,.79]),(85,[-.56,.73,.82]),(94,[.20,.32,1.03]),(100,[.18,.3,1.02]),(109,[-.25,.3,.92]),(115,[-.25,.3,.92])])
steps(obj("actor:lin:left_hand"),[(1,[-.52,.38,.92]),(18,[-.45,.37,.98]),(28,[-.52,.40,1.06]),(35,[-.56,.66,.94]),(40,[-.24,.37,.88]),(41,[-.24,.37,.88]),(54,[-.24,.37,.88]),(61,[.14,.22,1.14]),(115,[.14,.22,1.14])])
steps(lroot,[(1,[.42,-.28,0]),(35,[.42,-.28,0]),(40,[.30,-.40,0]),(67,[.30,-.40,0]),(80,[.23,-.29,0]),(89,[.23,-.29,0]),(101,[.28,-.38,0]),(115,[.28,-.38,0])])
steps(zroot,[(1,[2,-1.30,0]),(18,[1.80,-1.05,0]),(35,[1.34,-.70,0]),(40,[1.17,-.55,0]),(41,[1.17,-.55,0]),(54,[1.1,-.52,0]),(101,[1.1,-.52,0]),(111,[1.72,-.96,0]),(115,[1.90,-1.22,0])])
# Independent right-palm proxy (no IK/hand physics).
hand=bpy.data.objects.new("WAR42_Zhou_right_palm_proxy",obj("actor:lin:right_hand").data.copy())
hand["war42_id"]="actor:zhou:right_hand"
hand["war42_role"]="actor"
hand["source_status"]="unapproved_palm_proxy"
sc.collection.objects.link(hand)
hand.parent=zroot
hand.scale=(.073,.045,.028)
steps(hand,[(1,[-.28,.32,.90]),(67,[-.28,.32,.90]),(73,[-.45,.39,.92]),(85,[-.60,.43,1.00]),(94,[-.60,.43,1.00]),(101,[-.54,.41,1.03]),(115,[-.54,.41,1.03])])
# Key never duplicates: the same original meshes share one root for Shot04.
group=bpy.data.objects.new("WAR42_KeyK_UNIQUE_OWNER",None)
group["war42_id"]="prop:key:shared_motion_root"
group["war42_role"]="key_owner_proxy"
sc.collection.objects.link(group)
pieces=[o for o in sc.objects if str(o.get("war42_id","")).startswith("prop:key:") and o!=group]
assert len(pieces)==18
for o in pieces:
    assert o.parent is None
    o.parent=group
    o.matrix_parent_inverse=Matrix.Identity(4)
steps(group,[(1,[0,0,0]),(80,[0,0,0]),(85,[0,0,.065]),(94,[.715,-.55,.245]),(101,[.715,-.55,.245]),(111,[.9,-.65,.32]),(115,[.9,-.65,.32])])
def cam(sid,params):
    exists=[o for o in sc.objects if o.get("war42_id")=="camera:"+sid]
    if exists:
        assert len(exists)==1
        c=exists[0]
    else:
        dat=bpy.data.cameras.new("WAR42_"+sid)
        c=bpy.data.objects.new("WAR42_"+sid,dat)
        sc.collection.objects.link(c)
        c["war42_id"]="camera:"+sid
        c["war42_role"]="camera"
    c.location=params["location"]
    c.rotation_euler=(Vector(params["lookAt"])-c.location).to_track_quat("-Z","Y").to_euler()
    c.data.lens=params["lensMm"]
    c.data.sensor_width=36
    c.data.clip_start=.03
    c.data.clip_end=45
    c["war42_aim"]=params["lookAt"]
    return c
cams={sid:cam(sid,params) for sid,params in g["cameraCandidates"].items()}
assert set(cams)=={"Shot01","Shot02","Shot03","Shot04"}
if bpy.context.window:bpy.context.window.scene=sc
sc.frame_set(18)
sc.camera=cams["Shot02"]
bpy.context.view_layer.update()
# Twelve sample sight rays in the same positions as baseline v0. This is only
# geometry, never a viewer recognition/acting or full-trajectory measurement.
def ray_probe(sid,frame):
    sc.frame_set(frame)
    deps=bpy.context.evaluated_depsgraph_get()
    deps.update()
    c=cams[sid]
    samples=[]
    for dx in (-.055,-.015,.025,.062):
        for dy in (-.009,0,.009):
            q=Vector((k.x+dx,k.y+dy,k.z+.007))
            v=q-c.matrix_world.translation
            origin=c.matrix_world.translation+v.normalized()*.025
            hit,pos,norm,idx,ob,m=sc.ray_cast(deps,origin,v.normalized(),distance=max(.01,v.length-.035))
            pr=world_to_camera_view(sc,c,q)
            samples.append({"blocked":bool(hit),"blocker":str(ob.get("war42_id")) if hit else None,"nx":round(float(pr.x),4),"ny":round(float(pr.y),4)})
    return {"shot":sid,"frame":frame,"sampleCount":len(samples),"blockedCount":sum(1 for x in samples if x["blocked"]),
            "blockers":sorted({x["blocker"] for x in samples if x["blocker"]}),
            "keyAreaProjectedWidthPx":round((max(x["nx"] for x in samples)-min(x["nx"] for x in samples))*sc.render.resolution_x,2),
            "inFrameSamples":sum(1 for x in samples if 0<x["nx"]<1 and 0<x["ny"]<1),
            "sampleDetails":samples}
probes=[ray_probe("Shot02",18),ray_probe("Shot02",35),ray_probe("Shot03",41),ray_probe("Shot03",61),ray_probe("Shot01",1),ray_probe("Shot04",73)]
sc.frame_set(18);sc.camera=cams["Shot02"]
blend=HERE/"storyboard-v0.1.blend"
if blend.exists():raise RuntimeError("Refusing overwrite blend file")
bpy.ops.wm.save_as_mainfile(filepath=str(blend),check_existing=True)
renders=[]
for row in g["frames"]:
    sid=row["shot"]
    frame=row["frame"]
    sc.frame_set(frame)
    sc.camera=cams[sid]
    output=HERE/(sid.lower()+"-f"+str(frame).zfill(3)+".png")
    if output.exists():raise RuntimeError("Refusing overwrite "+str(output))
    sc.render.filepath=str(output)
    bpy.ops.render.render(write_still=True,scene=sc.name)
    if not output.exists() or output.stat().st_size<3000:raise RuntimeError("Render missing "+str(output))
    renders.append({"shot":sid,"frame":frame,"file":output.name,"sha256":hashlib.sha256(output.read_bytes()).hexdigest(),
                    "bytes":output.stat().st_size,"name":row["name"],"audienceKnowledge":row["audienceKnowledge"]})
result={
 "status":"TECHNICAL_RENDER_COMPLETE-EDITORIAL_CANDIDATE_UNAPPROVED",
 "sourceSha":SPEC["source"]["sourceSha"],"pilotRevision":SPEC["source"]["pilotRevision"],
 "inputSpecSha256":hashlib.sha256(SPECFILE.read_bytes()).hexdigest(),
 "oldV0BlendSha256":hashlib.sha256(OLD.read_bytes()).hexdigest(),
 "blendFile":blend.name,"blendSha256":hashlib.sha256(blend.read_bytes()).hexdigest(),
 "renderEngine":sc.render.engine,"blenderVersion":list(bpy.app.version),
 "objectCount":len(sc.objects),"cameraCount":len(cams),"probes":probes,"renders":renders,
 "limitations":["Blender proxy still frames only","Unapproved camera/body/hand poses, no IK/physics/rig",
                "Six Beat labels are derived navigation interpretations, not authoritative typed Beat IDs",
                "No film timing, real audience observation, H3 or formal DirectorPlan Review"]}
outfile=HERE/"render-report.json"
if outfile.exists():raise RuntimeError("Refusing overwrite report")
outfile.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
print("WAR42_FULL_VISUAL_RUN",json.dumps({
 "renders":len(renders),"cams":len(cams),"objects":len(sc.objects),
 "probes":[{k:v for k,v in p.items() if k!="sampleDetails"} for p in probes],
 "report":str(outfile)},ensure_ascii=False),flush=True)
