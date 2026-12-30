"""WAR-95 independent read-only scene audit and CPU still previews.
Called in NEW Blender background processes on separate baseline/candidate .blend files.
Does not save Blender scenes. See scene-spec.json for frozen input/hypothesis.
"""
import bpy, json, sys, hashlib, math
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
P = Path(__file__).resolve().parents[1]
RUN = P / "run1"
args=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
tag=args[args.index("--tag")+1] if "--tag" in args else "baseline"
assert tag in ("baseline","candidate")
s=json.loads((RUN/"scene-spec.json").read_text(encoding="utf8"))
scene=bpy.context.scene
assert scene.get("clab_scene_id")==s["sceneId"]
assert scene.get("clab_input_sha256")==hashlib.sha256((RUN/"scene-spec.json").read_bytes()).hexdigest()
assert scene.render.engine=="CYCLES" and scene.cycles.device=="CPU"
objs={o["clab_id"]:o for o in scene.objects if "clab_id" in o}
assert len(objs)==len(scene.objects), "untagged scene object"
assert len(objs)==len(set(objs))
assert sorted(k for k in objs if k.startswith("prop:key:"))==["prop:key:ring","prop:key:stem","prop:key:tooth"]
assert "camera:shot02" in objs and "camera:shot03" in objs
key=Vector(s["derivedAssumptions"]["keyCenter"])
frame_map=s["derivedAssumptions"]["frames"]
samples=tuple(range(1,41))
sig={}
def r(v):
    return round(float(v),7)
for sid,o in sorted(objs.items()):
    vlist=[]
    for f in samples:
        scene.frame_set(f);bpy.context.view_layer.update()
        vlist.append([r(x) for row in o.matrix_world for x in row])
    mesh=None
    if o.type=="MESH":
        mesh=hashlib.sha256(json.dumps([
            [r(v.co.x),r(v.co.y),r(v.co.z)] for v in o.data.vertices
        ],separators=(",",":")).encode()).hexdigest()
    dat={"id":sid,"kind":o.type,"worldEveryFrame1to40":vlist,"meshGeometryHash":mesh,
         "parentId":o.parent.get("clab_id") if o.parent else None}
    if o.type=="CAMERA":
        dat["lens"]=r(o.data.lens);dat["sensorWidth"]=r(o.data.sensor_width)
        dat["clipStart"]=r(o.data.clip_start);dat["clipEnd"]=r(o.data.clip_end)
        dat["aim"]=list(o.get("clab_aim",[]))
    sig[sid]=hashlib.sha256(json.dumps(dat,sort_keys=True,separators=(",",":")).encode()).hexdigest()

# Projections and finite rays follow WAR-72 methods but are evaluated only on THIS constructed scene.
ignore={"scene:floor","scene:north-wall","scene:east-wall-upper","scene:east-wall-lower","scene:east-door"}
blockers=[o for sid,o in objs.items() if o.type=="MESH" and not sid.startswith("prop:key:") and sid not in ignore]
def ray(a,b):
    a,b=Vector(a),Vector(b)
    best=(1.0,None)
    for obj in blockers:
        inv=obj.matrix_world.inverted()
        p=inv@a;q=inv@b;v=q-p
        if v.length<=1e-8:continue
        hit,where,_,_=obj.ray_cast(p,v.normalized(),distance=v.length*.995)
        if hit:
            t=(where-p).length/v.length
            if t<best[0]:best=(t,obj["clab_id"])
    return {"blocked":best[1] is not None,"blocker":best[1],"fraction":r(best[0])}
def inside(pt):
    return pt.x>=0 and pt.x<=1 and pt.y>=0 and pt.y<=1 and pt.z>0
def uv(cam,p):
    return world_to_camera_view(scene,cam,Vector(p))
def bbox(cam, ids):
    xys=[]
    for sid in ids:
        o=objs[sid]
        for v in o.data.vertices:
            p=uv(cam,o.matrix_world @ v.co)
            xys.append(p)
    return {"widthPx":round((max(p.x for p in xys)-min(p.x for p in xys))*960,2),
            "heightPx":round((max(p.y for p in xys)-min(p.y for p in xys))*540,2),
            "allVerticesInFrame":all(inside(p) for p in xys)}
def vec2(p):
    return [r(p.x),r(p.y),r(p.z)]
patch=[Vector((key.x+dx,key.y+dy,key.z)) for dx in (-.02,0,.02) for dy in (-.015,0,.015)]
checks={}
for frame_name,f in frame_map.items():
    scene.frame_set(f);bpy.context.view_layer.update()
    frame_info={}
    for cameraid in ("camera:shot02","camera:shot03"):
        c=objs[cameraid]
        patch_rays=[ray(c.location,q) for q in patch]
        projected=uv(c,key)
        frame_info[cameraid]={"position":vec2(c.location),"lens":float(c.data.lens),
            "keyInFrame":inside(projected),
            "keyBox":bbox(c,["prop:key:ring","prop:key:stem","prop:key:tooth"]),
            "keyPatchClearCount":sum(not x["blocked"] for x in patch_rays),
            "keyPatchBlockers":sorted(set(x["blocker"] for x in patch_rays if x["blocker"])),
            "linHeadInFrame":inside(uv(c,objs["actor:lin:head"].matrix_world.translation)),
            "zhouHeadInFrame":inside(uv(c,objs["actor:zhou:head"].matrix_world.translation)),
            "linHandInFrame":inside(uv(c,objs["actor:lin:hand-left"].matrix_world.translation))}
    frame_info["zhouEyesToKey"]={eid:ray(objs[eid].matrix_world.translation,key)
          for eid in ("actor:zhou:eye-left","actor:zhou:eye-right")}
    frame_info["paperCenter"]=vec2(objs["prop:paper"].matrix_world.translation)
    frame_info["folderCenter"]=vec2(objs["prop:folder"].matrix_world.translation)
    checks[frame_name]=frame_info

# Preserve zero-assumption claims: this coarse AABB approximation can flag proxies but cannot certify no collisions.
def intersect_aabb(a,b):
    pa=[a.matrix_world@Vector(pt) for pt in a.bound_box]
    pb=[b.matrix_world@Vector(pt) for pt in b.bound_box]
    return all(min(p[i] for p in pa)<=max(p[i] for p in pb) and min(p[i] for p in pb)<=max(p[i] for p in pa) for i in range(3))
scene.frame_set(frame_map["revealed"]);bpy.context.view_layer.update()
coarse={"linForearmDeskAABB":intersect_aabb(objs["actor:lin:forearm-left"],objs["scene:desk"]),
        "linOtherForearmDeskAABB":intersect_aabb(objs["actor:lin:forearm-right"],objs["scene:desk"]),
        "method":"AABB overlap only; false positives possible. Not a continuous collision proof."}
# CPU only. No permanent modifications: still renders outside input .blend.
rendered=[]
for cameraid, f in (("camera:shot02",frame_map["revealed"]),("camera:shot03",frame_map["recovered"])):
    scene.frame_set(f);scene.camera=objs[cameraid]
    scene.render.filepath=str(RUN/f"{tag}-{cameraid.split(':')[1]}-f{f}.png")
    bpy.ops.render.render(write_still=True)
    rendered.append(scene.render.filepath)
out={"task":"WAR-95","pass":"INDEPENDENT_REOPEN_AND_AUDIT","label":tag,
     "blendPath":str(Path(bpy.data.filepath)),"blenderVersion":bpy.app.version_string,
     "sceneId":s["sceneId"],"sourceHash":scene["clab_input_sha256"],
     "objects":len(objs),"objectStateHashesEveryFrame":sig,"checks":checks,
     "coarseIntersection":coarse,
     "render":{"engine":scene.render.engine,"device":scene.cycles.device,
               "resolution":[960,540],"files":rendered},
     "unknowns":["visual recognition of key by real people",
                 "natural acting and true hand-table contacts",
                 "continuous eye visibility between sampled points",
                 "H3 generation and formal DirectorPlan approval"]}
(RUN/f"{tag}-audit.json").write_text(json.dumps(out,indent=2,ensure_ascii=False)+"\n",encoding="utf8")
print("WAR95_AUDIT_OK",tag,"objects",len(objs),"Kclear",checks["revealed"]["camera:shot02"]["keyPatchClearCount"],flush=True)
