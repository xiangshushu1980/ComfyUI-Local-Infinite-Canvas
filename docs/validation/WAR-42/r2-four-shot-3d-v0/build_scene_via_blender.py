"""WAR-42 experimental R2-four-shot white model. Run ONLY inside a leased Blender MCP instance.

New scene with unique name; no factory reset, no user scene/object deletion.
Does NOT make or approve a DirectorPlan. Workbench proxy preview, not H3/ComfyUI.
"""
import bpy, bmesh, json, hashlib, math
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

HERE = Path(__file__).parent
PATH = HERE / "scene-spec.json"
SPEC = json.loads(PATH.read_text(encoding="utf-8"))
assert SPEC["sceneId"] == "war42-r2-shot02-shot03-provisional-20261118"
assert SPEC["source"]["pilotRevision"] == "6cbcaf51a55e4bb0a097147eb34dd3cb"
assert SPEC["status"] == "draft-technical-test-not-director-approved"
assert not SPEC["source"]["formalWar35Approval"]
SPEC_SHA = hashlib.sha256(PATH.read_bytes()).hexdigest()
NAME = "WAR42_R2_Shot02_03_Provisional"
if bpy.data.scenes.get(NAME):
    raise RuntimeError("Scene already exists, refusing to overwrite a previous run")
sc = bpy.data.scenes.new(NAME)
assert bpy.context.window, "A leased Blender GUI window is required"
bpy.context.window.scene = sc
sc["war42_scene_spec_sha256"] = SPEC_SHA
sc["war42_scene_id"] = SPEC["sceneId"]
sc["study_only"] = True
sc["formal_approval"] = False
sc["source_sha"] = SPEC["source"]["sourceSha"]
sc["pilot_revision"] = SPEC["source"]["pilotRevision"]
sc.unit_settings.system = 'METRIC'
sc.render.engine = 'BLENDER_WORKBENCH'
sc.render.resolution_x = 800
sc.render.resolution_y = 450
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'
sc.render.film_transparent = False
sc.render.fps = 24
sc.frame_start, sc.frame_end = 1, 67
sc.display.shading.light = 'STUDIO'
sc.display.shading.color_type = 'MATERIAL'
sc.display.shading.show_shadows = True
sc.display.shading.show_cavity = True

def mat(name, color):
    m=bpy.data.materials.new("WAR42_"+name)
    m.diffuse_color=(*color,1)
    return m
M={
 "floor":mat("floor",(.36,.39,.44)), "wall":mat("wall",(.56,.58,.59)),
 "desk":mat("desk",(.48,.36,.27)), "paper":mat("paper",(.89,.84,.72)),
 "blue":mat("folder",(.06,.19,.75)), "silver":mat("key",(.8,.85,.89)),
 "lin":mat("lin",(.17,.32,.35)), "zhou":mat("zhou",(.73,.51,.30)),
 "skin":mat("skin",(.82,.65,.51)), "eye":mat("eyes",(.10,.1,.12)),
}
def link(obj, id_, role):
    assert not any(x.get("war42_id")==id_ for x in sc.objects)
    sc.collection.objects.link(obj)
    obj["war42_id"]=id_
    obj["war42_role"]=role
    obj["source_status"]="pilot-proxy-assumed"
    return obj
def box(id_, loc, dims, material, role="geometry", parent=None):
    hx,hy,hz=(x/2 for x in dims)
    verts=[(-hx,-hy,-hz),(-hx,-hy,hz),(-hx,hy,-hz),(-hx,hy,hz),
           (hx,-hy,-hz),(hx,-hy,hz),(hx,hy,-hz),(hx,hy,hz)]
    faces=[(0,4,6,2),(1,3,7,5),(0,1,5,4),(2,6,7,3),(0,2,3,1),(4,5,7,6)]
    me=bpy.data.meshes.new("WAR42_mesh_"+id_.replace(":","_"))
    me.from_pydata(verts,[],faces);me.update()
    o=bpy.data.objects.new("WAR42_"+id_.replace(":","_"),me)
    link(o,id_,role);o.location=loc;o.data.materials.append(material)
    if parent is not None:o.parent=parent
    return o
def sphere(id_, loc, radii, material, parent=None):
    me=bpy.data.meshes.new("WAR42_sphere_"+id_.replace(":","_"))
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=12,v_segments=8,radius=1.0)
    bm.to_mesh(me);bm.free();me.update()
    o=bpy.data.objects.new("WAR42_"+id_.replace(":","_"),me);link(o,id_,"actor")
    o.location=loc;o.scale=radii;o.data.materials.append(material)
    if parent is not None:o.parent=parent
    return o
def root(id_, xyz):
    o=bpy.data.objects.new("WAR42_"+id_,None);link(o,"actor:"+id_,"actor_root")
    o.location=xyz;return o
def keypose(o,steps):
    for f,p in steps:
        o.location=p;o.keyframe_insert(data_path="location",frame=f)
    for curve in (o.animation_data.action.fcurves if o.animation_data and hasattr(o.animation_data.action,"fcurves") else []):
        for pt in curve.keyframe_points:pt.interpolation="LINEAR"
def camera(id_, loc, target, lens):
    dat=bpy.data.cameras.new("WAR42_"+id_);o=bpy.data.objects.new("WAR42_"+id_,dat)
    link(o,"camera:"+id_,"camera")
    o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler()
    dat.lens=lens;dat.sensor_width=36;dat.clip_start=.03;dat.clip_end=40
    o["war42_aim"]=list(target);return o

G=SPEC["geometry"]
desk=G["desk"]
box("scene:floor",(0,-.8,-.028),(5.5,5.1,.05),M["floor"])
box("scene:north_wall",(0,.90,1.32),(5.0,.08,2.64),M["wall"])
box("scene:east_wall_top",(2.40,.45,1.32),(.08,.90,2.64),M["wall"])
box("scene:east_wall_bottom",(2.40,-2.0,1.32),(.08,.9,2.64),M["wall"])
box("scene:east_door",(2.40,-1.18,1.03),(.04,.8,2.06),M["desk"])
box("scene:desk",desk["center"],desk["dimensions"],M["desk"])
for x in (-.9,.9):
    for y in (.12,.68):
        box(f"scene:deskleg:{x}:{y}",(x,y,.36),(.05,.05,.72),M["desk"])
K=Vector(G["keyK"]["center"])
# Ring approximation with 16 short bars; exactly one underlying K, not duplicated.
for i in range(16):
    t=i*(math.tau/16)
    x=float(K.x)-.028 + .020*math.cos(t)
    y=float(K.y)+ .020*math.sin(t)
    bar=box(f"prop:key:ringseg:{i}",(x,y,K.z),(.012,.007,.006),M["silver"],"key")
    bar.rotation_euler[2]=t+math.pi/2
box("prop:key:shaft",(K.x+.035,K.y,K.z),(.08,.008,.006),M["silver"],"key")
box("prop:key:tooth",(K.x+.072,K.y+.008,K.z),(.012,.025,.006),M["silver"],"key")
st=G["shiftedStack"]
stack=box("prop:shiftedStack",st["center"],st["dimensions"],M["paper"],"paperstack")
paper=box("prop:paper",G["keyK"]["center"],G["paper"]["dimensions"],M["paper"],"paper")
keypose(paper,[(1,[-.265,.45,.765]),(9,[-.33,.45,.84]),(18,[-.53,.45,.848]),(35,[-.53,.45,.85]),(67,[-.53,.45,.85])])
folder=box("prop:blueFolder",[-.79,.12,.770],G["folder"]["dimensions"],M["blue"],"folder")
keypose(folder,[(1,[-.79,.12,.770]),(18,[-.79,.12,.770]),(28,[-.52,.44,1.03]),(35,[-.43,.45,.827]),(40,[-.43,.45,.827]),(41,[-.43,.45,.827]),(54,[-.43,.45,.827]),(61,[.18,.20,1.13]),(67,[.18,.20,1.13])])

lroot=root("Lin",(G["lin"]["xy"][0],G["lin"]["xy"][1],0))
sphere("actor:lin:torso",(0,0,1.29),(.29,.20,.41),M["lin"],lroot)
sphere("actor:lin:head",(0,.07,1.75),(.118,.113,.143),M["skin"],lroot)
sphere("actor:lin:right_eye",(-.055,.168,1.76),(.022,.018,.019),M["eye"],lroot)
sphere("actor:lin:left_eye",(.055,.168,1.76),(.022,.018,.019),M["eye"],lroot)
sphere("actor:lin:legs",(-.02,-.015,.53),(.23,.17,.51),M["lin"],lroot)
lh=sphere("actor:lin:left_hand",(-.55,.44,.96),(.085,.045,.034),M["skin"],lroot)
rh=sphere("actor:lin:right_hand",(-.62,.37,.90),(.073,.04,.033),M["skin"],lroot)
keypose(lroot,[(1,[.42,-.28,0]),(35,[.42,-.28,0]),(40,[.30,-.40,0]),(67,[.30,-.40,0])])
keypose(lh,[(1,[-.52,.38,.92]),(18,[-.45,.37,.98]),(28,[-.69,.42,1.06]),(35,[-.56,.66,.94]),(40,[-.24,.37,.88]),(41,[-.24,.37,.88]),(54,[-.24,.37,.88]),(61,[-.14,.39,1.14]),(67,[-.14,.39,1.14])])
keypose(rh,[(1,[-.63,.39,.90]),(18,[-.60,.37,.89]),(35,[-.31,-.23,.91]),(40,[-.47,.48,.85]),(41,[-.48,.48,.85]),(54,[-.59,.46,.85]),(61,[-.59,.46,.85]),(67,[-.59,.46,.85])])

zroot=root("Zhou",(G["zhou"]["doorXY"][0],G["zhou"]["doorXY"][1],0))
sphere("actor:zhou:torso",(0,0,1.26),(.26,.17,.44),M["zhou"],zroot)
sphere("actor:zhou:head",(-.025,.07,1.73),(.116,.111,.14),M["skin"],zroot)
sphere("actor:zhou:right_eye",(-.075,.154,1.76),(.021,.017,.018),M["eye"],zroot)
sphere("actor:zhou:left_eye",(.035,.154,1.76),(.021,.017,.018),M["eye"],zroot)
sphere("actor:zhou:legs",(0,-.01,.54),(.21,.16,.5),M["zhou"],zroot)
keypose(zroot,[(1,[2,-1.3,0]),(18,[1.80,-1.05,0]),(35,[1.34,-.70,0]),(40,[1.17,-.55,0]),(41,[1.17,-.55,0]),(54,[1.1,-.52,0]),(67,[1.1,-.52,0])])

cams={}
for sid,dat in SPEC["cameraCandidates"].items():
    cams[sid]=camera(sid,dat["location"],dat["lookAt"],dat["lensMm"])
sc.camera=cams["Shot02"]

# Geometric ray check only, never a claim about audience recognition.
from mathutils import Vector as V
def sample_ray(from_, to_):
    direction=V(to_)-V(from_)
    maxdist=max(.01,direction.length-.012)
    source=V(from_)+direction.normalized()*.025
    ok, point, normal, index, hit, matrix = sc.ray_cast(bpy.context.evaluated_depsgraph_get(), source,
                                                         direction.normalized(), distance=maxdist-.025)
    return {"blocked": bool(ok), "blocker": hit.get("war42_id") if ok else None}

def evidence(sid, frame):
    sc.frame_set(frame)
    cam=cams[sid];pts=[]
    # Multiple key-area rays; many will miss the actual thin-ring geometry.
    for dx in (-.055,-.015,.025,.062):
        for dy in (-.009,0,.009):
            q=V((K.x+dx,K.y+dy,K.z+.006))
            p=world_to_camera_view(sc,cam,q)
            hit=sample_ray(cam.matrix_world.translation,q)
            pts.append({"nx":round(float(p.x),4),"ny":round(float(p.y),4),**hit})
    return {"shot":sid,"frame":frame,"camera":cam["war42_id"],
            "blockedRays":sum(x["blocked"] for x in pts),
            "rays":len(pts),"hits":sorted(set(str(x["blocker"]) for x in pts if x["blocked"])),
            "keyProjectedWidthPx":round((max(x["nx"] for x in pts)-min(x["nx"] for x in pts))*sc.render.resolution_x,1)}

# Always save under this new experiment directory, not an existing .blend path.
BLEND=HERE/"war42-r2-shot02-03-provisional.blend"
if BLEND.exists():raise RuntimeError("Existing .blend output; refusing overwrite")
sc.frame_set(18);sc.camera=cams["Shot02"]
bpy.ops.wm.save_as_mainfile(filepath=str(BLEND),check_existing=True)
metrics=[evidence("Shot02",18),evidence("Shot02",35),evidence("Shot03",41),evidence("Shot03",61)]
images=[]
for sid,frame,name in [("Shot02",18,"shot02-key-visible"),
                       ("Shot02",35,"shot02-blue-folder-covers"),
                       ("Shot03",41,"shot03-entry-continuous"),
                       ("Shot03",61,"shot03-folder-lift-reveals")]:
    sc.camera=cams[sid];sc.frame_set(frame)
    out=HERE/(name+".png")
    if out.exists():raise RuntimeError("Refusing overwrite PNG "+str(out))
    sc.render.filepath=str(out)
    bpy.ops.render.render(write_still=True,scene=sc.name)
    images.append({"shot":sid,"frame":frame,"path":out.name,"bytes":out.stat().st_size})
result={
 "status":"white_model_generated-provisional-NOT_approved",
 "sceneName":NAME,"sceneSpecSha256":SPEC_SHA,"blenderVersion":list(bpy.app.version),
 "sceneFile":BLEND.name,"sceneFileBytes":BLEND.stat().st_size,
 "sceneObjectCount":len(sc.objects),"studyOnly":True,
 "formalApproval":False,"sourceSha":SPEC["source"]["sourceSha"],
 "pilotRevision":SPEC["source"]["pilotRevision"],
 "metrics":metrics,"renders":images,
 "technicalDisclaimer":"ray sampling and 2D proxy preview are not audience recognition, POV validity or contact naturalness evidence"
}
OUT=HERE/"scene-build-result.json"
if OUT.exists():raise RuntimeError("Refusing overwrite JSON evidence")
OUT.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print("WAR42_WHITE_MODEL_RESULT",json.dumps(result,ensure_ascii=False))
