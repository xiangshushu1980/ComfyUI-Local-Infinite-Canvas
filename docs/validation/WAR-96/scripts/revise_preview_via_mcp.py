"""WAR-96 B1: preserve B0, change ONLY light/exposure and reverse camera framing.
Use inside Blender MCP isolated lease; same mesh, IDs, proposed transforms, no character.
"""
import bpy
import json
import hashlib
import shutil
import tempfile
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
B0=ROOT/"run1"
RUN=ROOT/"run2"

def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()

def write(path,obj):
    assert not path.exists()
    path.write_text(json.dumps(obj,sort_keys=True,indent=2,ensure_ascii=False)+"\n",encoding="utf8")

def material(name,color):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nt=m.node_tree;nt.nodes.clear()
    out=nt.nodes.new("ShaderNodeOutputMaterial")
    em=nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value=color
    nt.links.new(em.outputs[0],out.inputs["Surface"])
    return m

def render(tag):
    sc=bpy.context.scene
    target=RUN/(tag+".png")
    assert not target.exists()
    temp=Path(tempfile.gettempdir())/("WAR96_B1_"+tag+".png")
    sc.render.filepath=str(temp)
    bpy.ops.render.render(write_still=True)
    assert temp.is_file() and temp.stat().st_size>200
    shutil.copyfile(temp,target);temp.unlink()
    return {"file":target.name,"sha256":sha(target),"bytes":target.stat().st_size}

def main():
    assert not RUN.exists()
    RUN.mkdir()
    source=B0/"scene.blend"
    assert source.is_file() and (B0/"scene-build-report.json").is_file()
    expected=json.loads((B0/"compiled-scene.json").read_text(encoding="utf8"))
    expected_map={i["id"]:i for i in expected["instances"]}
    # Isolated MCP process only; do not copy or manipulate active user's Blender scene.
    assert len(bpy.data.objects)<=3 and set(o.name for o in bpy.data.objects)<={"Cube","Camera","Light"}
    bpy.ops.wm.open_mainfile(filepath=str(source))
    sc=bpy.context.scene
    assert sc.get("war96_compiled_sha256")==sha(B0/"compiled-scene.json")
    def geometry_snapshot():
        return {o.name:(
            tuple(round(float(v),7) for v in o.location),
            tuple(round(float(v),7) for v in o.rotation_euler),
            tuple(round(float(v),7) for v in o.scale),
            len(o.data.vertices),
            hashlib.sha256((";".join(",".join(f"{float(v.co[i]):.8f}" for i in range(3)) for v in o.data.vertices)).encode()).hexdigest()
        ) for o in sc.objects if o.type=="MESH"}
    before=geometry_snapshot()
    light=bpy.data.objects["light:area"]
    assert light.type=="LIGHT"
    original_energy=light.data.energy
    light.data.energy=80
    background=sc.world.node_tree.nodes.get("Background")
    old_strength=background.inputs["Strength"].default_value
    background.inputs["Strength"].default_value=0.32
    old_exposure=sc.view_settings.exposure
    sc.view_settings.exposure=-2.1
    rev=bpy.data.objects["camera:reverse"]
    original_camera={"location":list(rev.location),"lens":rev.data.lens}
    rev.location=(0,1.86,2.54)
    look_at=Vector((0,1.4,0.75))
    rev.rotation_euler=(look_at-rev.location).to_track_quat("-Z","Y").to_euler()
    rev.data.lens=26
    assert geometry_snapshot()==before,"Unplanned object-geometry change"
    sc["war96_revision"]="B1_visual_preview_only"
    sc["war96_source_blend_sha256"]=sha(source)
    sc.render.engine="CYCLES";sc.cycles.device="CPU";sc.cycles.samples=5
    sc.render.threads_mode="FIXED";sc.render.threads=2
    sc.render.image_settings.file_format="PNG";sc.render.image_settings.color_mode="RGB"
    sc.render.resolution_x=640;sc.render.resolution_y=400
    sc.render.resolution_percentage=100
    sc.render.film_transparent=False
    destination=RUN/"scene.blend"
    assert not destination.exists()
    bpy.ops.wm.save_as_mainfile(filepath=str(destination),check_existing=False)
    views={"main":"camera:main","reverse":"camera:reverse","top":"camera:top"}
    images=[]
    for view,cn in views.items():
        sc.camera=bpy.data.objects[cn]
        images.append({"type":"rgb","view":view,**render(view)})
    mask_colors={
        "room_shell":(0.55,0.55,0.55,1),"east_door":(1,0.5,0,1),
        "north_table":(.04,.25,.90,1),"paper_stack":(1,1,0,1),
        "blue_folder":(0,.85,.28,1),"key_K":(1,0,.6,1)
    }
    original={o.name:list(o.data.materials) for o in sc.objects if o.type=="MESH"}
    masks={k:material("B1-mask:"+k,v) for k,v in mask_colors.items()}
    for obj in sc.objects:
        if obj.type=="MESH":
            cat="room_shell" if obj.name.startswith("room_shell:") else obj.name
            obj.data.materials.clear()
            obj.data.materials.append(masks[cat])
    sc.cycles.samples=1
    for view,cn in views.items():
        sc.camera=bpy.data.objects[cn]
        images.append({"type":"semantic_color_mask","view":view,**render(view+"-mask")})
    for n,mats in original.items():
        obj=bpy.data.objects[n];obj.data.materials.clear()
        for m in mats:obj.data.materials.append(m)
    bpy.ops.wm.open_mainfile(filepath=str(destination))
    sc=bpy.context.scene
    assert geometry_snapshot()==before,"Saved Blender mesh changed across reopen"
    assert sc.get("war96_source_blend_sha256")==sha(source)
    assert sc.render.engine=="CYCLES" and sc.cycles.device=="CPU"
    assert all((bpy.data.objects[i].location-Vector(v["location"])).length<1e-7 for i,v in expected_map.items())
    result={
        "status":"B1_RENDERED_REOPENED","input_blend_sha256":sha(source),
        "blend_sha256":sha(destination),"geometry_unchanged":True,
        "layout_compiler_transform_unchanged":True,"mcp_isolated":True,
        "camera_revision":{"camera:reverse":{"original":original_camera,
            "new_location":[0,1.86,2.54],"new_lens_mm":26,"target":[0,1.4,.75]}},
        "lighting_revision":{"area_energy":{"old":original_energy,"new":80},
             "world_strength":{"old":old_strength,"new":.32},
             "exposure":{"old":old_exposure,"new":-2.1}},
        "images":images,"visual_review":"pending",
        "same_session_reopen":True,"separate_process_reopen":False,
        "limits":["No production manifest or real prepared assets",
                  "Masks are semantic emissive color previews, not integer-ID buffers"]
    }
    write(RUN/"scene-report.json",result)
    print("WAR96_B1_RENDERED_REOPENED",json.dumps({"files":[i["file"] for i in images],
                                                   "mesh_unchanged":True,
                                                   "blend_sha256":result["blend_sha256"]}),flush=True)

if __name__=="__main__":main()
