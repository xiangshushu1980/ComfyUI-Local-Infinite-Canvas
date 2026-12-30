"""WAR-95 stage B: build a NEW scene from a structured Blocking spec.
Only writes under run1; does not open or modify any WAR-72/91/92 .blend.
Based on low-poly primitives and methods seen in WAR-72; not a replay of that experiment.
"""
import bpy, math, json, hashlib
from pathlib import Path
from mathutils import Vector
P = Path(__file__).resolve().parents[1]
RUN = P / "run1"
spec = json.loads((RUN / "scene-spec.json").read_text(encoding="utf-8"))
s = spec["derivedAssumptions"]
source_root = P.parent / "WAR-65"  # docs/validation/WAR-65
for k, digest in spec["frozenSources"].items():
    target = source_root / k.rsplit("/", 1)[1]
    assert target.is_file() and hashlib.sha256(target.read_bytes()).hexdigest() == digest, k
assert spec["sceneId"] == "war95-key-room-v0"
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.name = "WAR95_New_From_Blocking"
sc["clab_scene_id"] = spec["sceneId"]
sc["clab_input_sha256"] = hashlib.sha256((RUN/"scene-spec.json").read_bytes()).hexdigest()
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = 5
sc.render.threads_mode = "FIXED"
sc.render.threads = 2
sc.render.resolution_x = 960
sc.render.resolution_y = 540
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = "PNG"
sc.render.film_transparent = False
sc.view_settings.view_transform = "Standard"
sc.frame_end = 40
sc.render.fps = 24
sc.unit_settings.system = "METRIC"
sc.unit_settings.scale_length = 1.0

def tag(o, oid, role):
    assert not any(x.get("clab_id")==oid for x in sc.objects), "Duplicate ID: "+oid
    o["clab_id"] = oid
    o["clab_role"] = role
    return o

def material(name, color):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*color,1.0)
    m.use_nodes=True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value=(*color,1.0)
    m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value=0.75
    return m

gray=material("graybox",(0.40,0.45,0.48))
floor_mat=material("floor",(0.30,0.33,0.35))
wood=material("table",(0.41,0.31,0.24))
sheet=material("paper",(0.87,0.86,0.77))
blue=material("folder",(0.08,0.25,0.75))
silver=material("key",(0.85,0.88,0.89))
lin=material("LIN",(0.21,0.27,0.31))
zhou=material("ZHOU",(0.77,0.7,0.55))
skin=material("skin",(0.72,0.58,0.48))

def cube(id, pos, dims, mat):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
    o=bpy.context.object
    o.name=id.replace(":","_")
    o.dimensions=dims
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(mat)
    return tag(o,id,"geometry")
def ball(id,pos,dims,mat,parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,location=pos if parent is None else (0,0,0))
    o=bpy.context.object
    o.name=id.replace(":","_")
    o.scale=dims
    o.data.materials.append(mat)
    if parent is not None:
        o.parent=parent
        o.location=pos
    return tag(o,id,"proxy")
def beam(id,a,b,r,mat,parent=None):
    a,b=Vector(a),Vector(b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=1,depth=2)
    o=bpy.context.object
    o.name=id.replace(":","_")
    o.location=(a+b)*0.5
    o.rotation_euler=(b-a).to_track_quat("Z","Y").to_euler()
    o.scale=(r,r,(b-a).length/2)
    if parent:
        # Preserve local position/rotation so it follows the root.
        o.parent=parent
    o.data.materials.append(mat)
    return tag(o,id,"proxy")

def eye(id,pos,parent=None):
    o=bpy.data.objects.new(id.replace(":","_"),None)
    sc.collection.objects.link(o)
    if parent:o.parent=parent
    o.location=pos
    o.empty_display_type="SPHERE"
    o.empty_display_size=0.03
    return tag(o,id,"eye")

def cam(id,position,target,lens):
    dat=bpy.data.cameras.new(id)
    obj=bpy.data.objects.new(id.replace(":","_"),dat)
    sc.collection.objects.link(obj)
    obj.location=position
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat("-Z","Y").to_euler()
    dat.lens=lens
    dat.sensor_width=36
    dat.sensor_fit="HORIZONTAL"
    dat.clip_start=0.04
    dat.clip_end=50
    obj["clab_aim"]=list(target)
    return tag(obj,id,"camera")

def key_loc(o, frame, p):
    o.location = p
    o.keyframe_insert(data_path="location",frame=frame)
def light(id,p,energy):
    dat=bpy.data.lights.new(id,"AREA")
    o=bpy.data.objects.new(id,dat)
    sc.collection.objects.link(o)
    o.location=p;dat.energy=energy;dat.size=3.0
    o.rotation_euler=(Vector((0,0,.72))-o.location).to_track_quat("-Z","Y").to_euler()
    return tag(o,id,"light")

cube("scene:floor",(0,-.8,-.025),(5.8,5.3,.05),floor_mat)
cube("scene:north-wall",(0,.87,1.3),(5.4,.1,2.6),gray)
cube("scene:east-wall-upper",(2.4,.4,1.3),(.1,.95,2.6),gray)
cube("scene:east-wall-lower",(2.4,-2.15,1.3),(.1,.75,2.6),gray)
cube("scene:east-door",(2.4,-1.25,1.05),(.045,.88,2.1),wood)
cube("scene:desk",s["tableCenter"],s["tableDimensions"],wood)
for ix,x in enumerate((-.95,.95)):
    for iy,y in enumerate((.14,.67)):
        cube(f"scene:desk-leg-{ix}-{iy}",(x,y,.35),(.07,.07,.70),wood)

K=Vector(s["keyCenter"])
bpy.ops.mesh.primitive_torus_add(major_radius=.019,minor_radius=.004,location=K,major_segments=20,minor_segments=8)
o=bpy.context.object;o.name="prop_key_ring";o.data.materials.append(silver);tag(o,"prop:key:ring","key")
beam("prop:key:stem",K+Vector((.019,0,0)),K+Vector((.082,0,0)),.0035,silver)
cube("prop:key:tooth",K+Vector((.078,.012,0)),(.011,.022,.007),silver)
for i in range(4):
    cube(f"prop:stack:{i}",(-.53,.46,.789+.009*i),(.38,.26,.007),sheet)
paper=cube("prop:paper",(-.265,.45,.764),(.31,.22,.006),sheet)
for f,p in [(1,(-.265,.45,.764)),(8,(-.40,.45,.91)),(20,(-.53,.45,.836)),(40,(-.53,.45,.836))]: key_loc(paper,f,p)
folder=cube("prop:folder",(-.8,.13,.765),(.46,.3,.014),blue)
for f,p in [(1,(-.8,.13,.765)),(20,(-.8,.13,.765)),(30,(-.66,.30,1.07)),(34,(-.48,.43,.91)),(40,(-.37,.46,.8265))]: key_loc(folder,f,p)

x,y=s["linXY"]
ball("actor:lin:torso",(x,y,1.27),(.30,.17,.46),lin)
ball("actor:lin:shoulders",(x,y+.012,1.52),(.345,.16,.16),lin)
ball("actor:lin:head",(x,y+.07,1.72),(.119,.106,.147),skin)
ball("actor:lin:hips",(x,y,.89),(.245,.16,.24),lin)
for side in (-1,1):
    beam(f"actor:lin:leg:{side}",(x+side*.13,y,.82),(x+side*.13,y-.015,.1),.09,lin)
eye("actor:lin:eye-left",(x-.032,y+.16,1.70))
eye("actor:lin:eye-right",(x+.032,y+.16,1.70))
Lshoulder=(x-.235,y+.015,1.46)
Rshoulder=(x+.235,y+.015,1.46)
for side,start,elbow,hand in [
    ("left",Lshoulder,(-.10,0,1.14),(-.53,.45,.89)),
    ("right",Rshoulder,(.56,-.03,1.16),(.45,.1,.98))]:
    beam(f"actor:lin:upper-{side}",start,elbow,.07,lin)
    beam(f"actor:lin:forearm-{side}",elbow,hand,.056,skin)
    ball(f"actor:lin:hand-{side}",hand,(.061,.049,.034),skin)

root=bpy.data.objects.new("actor_zhou_root",None)
sc.collection.objects.link(root);tag(root,"actor:zhou:root","actor-root")
p0=Vector(s["zhouStart"]);p1=Vector(s["zhouEnd"])
direction=(p1-p0).normalized()
root.rotation_euler.z=math.atan2(-direction.x,direction.y)
ball("actor:zhou:torso",(0,0,1.26),(.225,.145,.43),zhou,root)
ball("actor:zhou:shoulders",(0,0,1.51),(.26,.16,.14),zhou,root)
ball("actor:zhou:head",(0,.035,1.68),(.112,.108,.14),skin,root)
for side in (-1,1):
    beam(f"actor:zhou:leg:{side}",(side*.12,0,.9),(side*.12,0,.09),.08,zhou,root)
for side,name in ((-1,"left"),(1,"right")):
    eye(f"actor:zhou:eye-{name}",(side*.032,.125,1.60),root)
for f,t in ((1,0),(20,.55),(40,1)):
    key_loc(root,f,p0*(1-t)+p1*t)

c2=cam("camera:shot02",s["cameraShot02"],s["shot02Aim"],40)
c3=cam("camera:shot03",s["cameraShot03"],s["shot03Aim"],85)
sc.camera=c2
light("light:soft",(-.5,-.8,3.0),650)
light("light:fill",(1.5,-.8,2.8),260)
sc.frame_set(20)
bpy.context.view_layer.update()
all_ids=[x["clab_id"] for x in sc.objects]
assert len(all_ids)==len(set(all_ids))
assert len([x for x in all_ids if x.startswith("prop:key:")])==3
output=RUN/"baseline.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(output),check_existing=False)
meta={"status":"BUILT","blender":bpy.app.version_string,"sceneId":spec["sceneId"],"sourceSha256":sc["clab_input_sha256"],"objectCount":len(sc.objects),"ids":sorted(all_ids),"cameraIds":["camera:shot02","camera:shot03"],"sceneWasNew":True,"engine":sc.render.engine,"device":sc.cycles.device,"blend":str(output)}
(RUN/"build-result.json").write_text(json.dumps(meta,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
print("WAR95_BUILD_OK",meta["objectCount"],str(output),flush=True)
