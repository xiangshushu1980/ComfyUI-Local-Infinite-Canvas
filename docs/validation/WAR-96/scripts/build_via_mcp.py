"""WAR-96: build isolated static, procedural graybox through existing Blender MCP only.
No source .blend read, no model/API, no people. Must execute inside leased Blender MCP.
"""
import bpy
import math
import hashlib
import json
import shutil
import tempfile
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
RUN=ROOT/"run1"

def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def read(name):
    return json.loads((RUN/name).read_text(encoding="utf-8"))

def write_new(name,obj):
    p=RUN/name
    assert not p.exists(),f"Refuse to overwrite {p}"
    p.write_text(json.dumps(obj,indent=2,ensure_ascii=False,sort_keys=True)+"\n",encoding="utf-8")

def cube_part(vertices,faces,x0,x1,y0,y1,z0,z1):
    assert x1>x0 and y1>y0 and z1>z0
    idx=len(vertices)
    vertices.extend([(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),
                     (x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)])
    faces.extend([tuple(idx+i for i in face) for face in
                  [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]])

def make_mesh(name,parts,parent=None):
    vs,fs=[],[]
    for part in parts:cube_part(vs,fs,*part)
    mesh=bpy.data.meshes.new(name+"-mesh")
    mesh.from_pydata(vs,[],fs)
    mesh.update()
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(ob)
    if parent: ob.parent=parent
    ob["war96_id"]=name
    return ob

def rgba(hexcolor):
    h=hexcolor.strip("#")
    return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))+(1,)

def mat(name,color,emission=False):
    m=bpy.data.materials.new(name)
    m.diffuse_color=rgba(color)
    m.use_nodes=True
    nt=m.node_tree
    nt.nodes.clear()
    out=nt.nodes.new("ShaderNodeOutputMaterial")
    shader=nt.nodes.new("ShaderNodeEmission" if emission else "ShaderNodeBsdfPrincipled")
    if emission:shader.inputs["Color"].default_value=rgba(color)
    else:
        shader.inputs["Base Color"].default_value=rgba(color)
        shader.inputs["Roughness"].default_value=0.95
    nt.links.new(shader.outputs[0],out.inputs["Surface"])
    return m

def colorize(o,m):
    o.data.materials.clear()
    o.data.materials.append(m)

def aim_camera(name,location,target,lens=35,ortho=False):
    cd=bpy.data.cameras.new(name)
    cam=bpy.data.objects.new(name,cd)
    bpy.context.collection.objects.link(cam)
    cam.location=location
    cam.rotation_euler=(Vector(target)-cam.location).to_track_quat("-Z","Y").to_euler()
    if ortho:
        cd.type="ORTHO"
        cd.ortho_scale=6.25
    else:cd.lens=lens
    cam["war96_id"]=name
    return cam

def bounds(obj):
    from mathutils import Vector
    coords=[obj.matrix_world@Vector(c) for c in obj.bound_box]
    return [[round(min(v[i] for v in coords),6) for i in range(3)],
            [round(max(v[i] for v in coords),6) for i in range(3)]]

def render_png(outname):
    dest=RUN/outname
    assert not dest.exists(),f"Refusing existing {dest}"
    temp=Path(tempfile.gettempdir())/("WAR96_"+outname)
    scene=bpy.context.scene
    scene.render.filepath=str(temp)
    bpy.ops.render.render(write_still=True)
    assert temp.exists() and temp.stat().st_size>200
    shutil.copyfile(temp,dest)
    temp.unlink()
    return {"file":outname,"sha256":sha(dest),"bytes":dest.stat().st_size}

def main():
    proposal=read("proposal.json")
    compiled=read("compiled-scene.json")
    assert compiled["layout_validation"]["layout_sha256"]==sha(RUN/"layout.json")
    assert proposal["revision"]=="B0-provisional"
    expected={i["id"]:i for i in compiled["instances"]}
    assert set(expected)=={"north_table","paper_stack","blue_folder","key_K"}
    assert len(bpy.data.objects)<=3 and {o.name for o in bpy.data.objects}<={"Cube","Camera","Light"}, "MCP lease not a fresh safe scene"
    for ob in list(bpy.data.objects):bpy.data.objects.remove(ob,do_unlink=True)
    scene=bpy.context.scene
    scene["war96_scene_id"]=proposal["scene_id"]
    scene["war96_proposal_sha256"]=sha(RUN/"proposal.json")
    scene["war96_compiled_sha256"]=sha(RUN/"compiled-scene.json")
    scene["war96_route"]="B0_geometry_proposal_only"
    scene.render.engine="CYCLES"
    scene.cycles.device="CPU"
    scene.cycles.samples=5
    scene.cycles.use_denoising=False
    scene.render.threads_mode="FIXED"
    scene.render.threads=2
    scene.render.resolution_x=640
    scene.render.resolution_y=400
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    scene.render.image_settings.color_mode="RGB"
    scene.render.film_transparent=False
    scene.view_settings.view_transform="Standard"
    scene.view_settings.look="Medium High Contrast"
    scene.render.use_file_extension=True
    world=bpy.data.worlds.new("WAR96-world")
    world.use_nodes=True
    world.node_tree.nodes.get("Background").inputs["Color"].default_value=(0.76,0.79,0.82,1)
    world.node_tree.nodes.get("Background").inputs["Strength"].default_value=0.7
    scene.world=world
    room=proposal["assumptions"]["room"]
    op=proposal["assumptions"]["east_opening"]
    w=room["width_x"];dep=room["depth_y"];H=room["height_z"];th=room["wall_thickness"]
    cx=w/2;cy=dep/2
    ylow=op["center_y"]-op["clear_width"]/2
    yhigh=op["center_y"]+op["clear_width"]/2
    assert -cy<ylow<yhigh<cy
    root=bpy.data.objects.new("room_shell",None)
    root.empty_display_type="CUBE"
    bpy.context.collection.objects.link(root)
    root["war96_id"]="room_shell"
    root["war96_role"]="parameterized_environment_parent"
    floor=make_mesh("room_shell:floor",[(-cx,cx,-cy,cy,-0.12,0)],root)
    north=make_mesh("room_shell:north",[(-cx,cx,cy-th/2,cy+th/2,0,H)],root)
    south=make_mesh("room_shell:south",[(-cx,cx,-cy-th/2,-cy+th/2,0,H)],root)
    west=make_mesh("room_shell:west",[(-cx-th/2,-cx+th/2,-cy,cy,0,H)],root)
    east=make_mesh("room_shell:east",[
        (cx-th/2,cx+th/2,-cy,ylow,0,H),
        (cx-th/2,cx+th/2,yhigh,cy,0,H),
        (cx-th/2,cx+th/2,ylow,yhigh,op["clear_height"],H)
    ],root)
    # Door arch belongs to east opening; none of the bars narrows its declared clear width.
    door=make_mesh("east_door",[
        (cx-th/2-0.02,cx-th/2,ylow-0.06,ylow,0,op["clear_height"]+0.06),
        (cx-th/2-0.02,cx-th/2,yhigh,yhigh+0.06,0,op["clear_height"]+0.06),
        (cx-th/2-0.02,cx-th/2,ylow,yhigh,op["clear_height"],op["clear_height"]+0.06),
    ])
    door["war96_role"]="doorframe_opening_without_leaf"
    colors={
        "room_shell":"#D0D6D9","east_door":"#AD8B68",
        "north_table":"#817E77","paper_stack":"#F3EBDD",
        "blue_folder":"#386FC1","key_K":"#DDBB54"
    }
    by_req={a["requirement"]:read(a["record"]["path"])["data"] for a in read("manifest.json")["assets"]}
    mesh_objects={}
    for objid in ["north_table","paper_stack","blue_folder","key_K"]:
        item=expected[objid]
        gd=by_req[item["requirement"]]
        sx,sy,sz=gd["size"]
        parts=[]
        if objid=="north_table":
            t=gd["tabletop_t"];leg=gd["leg_side"]
            parts.append((-sx/2,sx/2,-sy/2,sy/2,sz-t,sz))
            for xi in [-1,1]:
                for yi in [-1,1]:
                    mx=xi*(sx/2-leg*1.2);my=yi*(sy/2-leg*1.2)
                    parts.append((mx-leg/2,mx+leg/2,my-leg/2,my+leg/2,0,sz-t))
        elif objid=="paper_stack":
            # Five slightly staggered sheets; lowest sheet touches tabletop.
            for i in range(5):
                dx=i*0.001;dy=i*0.001
                parts.append((-sx/2+dx,sx/2+dx,-sy/2+dy,sy/2+dy,i*sz/5,(i+1)*sz/5))
        elif objid=="blue_folder":
            parts.extend([(-sx/2,sx/2,-sy/2,sy/2,0,sz*.8),
                          (-sx/2,sx/2,-sy/2,sy/2,sz*.8,sz)])
        else:
            # Plan-view key icon geometry, not a high-detail key asset.
            # Six bars form hollow ring left and a shaft + teeth to the right.
            z0,z1=0,sz
            parts.extend([
                (-0.13,-0.115,-0.039,0.039,z0,z1),
                (-0.115,-0.070,-0.046,-0.031,z0,z1),
                (-0.115,-0.070,0.031,0.046,z0,z1),
                (-0.071,-0.055,-0.039,0.039,z0,z1),
                (-0.055,0.13,-0.01,0.01,z0,z1),
                (0.08,0.095,-0.045,-0.006,z0,z1),
                (0.11,0.125,-0.034,-0.006,z0,z1)])
        obj=make_mesh(objid,parts)
        obj.location=item["location"]
        obj.rotation_euler.z=math.radians(item["rotation_z"])
        obj.scale=(item["scale"],)*3
        obj["war96_requirement"]=item["requirement"]
        mesh_objects[objid]=obj
    for obj in [floor,north,south,west,east,door]+list(mesh_objects.values()):
        owner="room_shell" if obj.name.startswith("room_shell:") else obj.name
        colorize(obj,mat("material:"+obj.name,colors[owner]))
        obj.pass_index={"room_shell":1,"east_door":2,"north_table":3,
                        "paper_stack":4,"blue_folder":5,"key_K":6}[owner]
    # Distinct stable camera IDs, all within the same scene.
    poses=compiled["camera"]["poses"]
    cameras={
        "main":aim_camera("camera:main",poses[0]["location"],poses[0]["target"],lens=35),
        "reverse":aim_camera("camera:reverse",poses[1]["location"],poses[1]["target"],lens=35),
        "top":aim_camera("camera:top",poses[2]["location"],poses[2]["target"],ortho=True)
    }
    ld=bpy.data.lights.new("WAR96-light","AREA")
    light=bpy.data.objects.new("light:area",ld)
    bpy.context.collection.objects.link(light)
    light.location=(0,-0.3,2.65)
    ld.energy=700
    ld.shape="DISK"
    ld.size=3
    bpy.context.view_layer.update()
    # Numeric checks from evaluated Blender mesh points, independent of the compiler's proposed transforms.
    numeric={"bounds":{i:bounds(o) for i,o in mesh_objects.items()},"checks":{}}
    table_bbox=numeric["bounds"]["north_table"]
    for name in ["paper_stack","blue_folder","key_K"]:
        bb=numeric["bounds"][name]
        support_gap=bb[0][2]-table_bbox[1][2]
        fully_xy=all(table_bbox[0][axis]-1e-6<=bb[0][axis] and
                     bb[1][axis]<=table_bbox[1][axis]+1e-6 for axis in [0,1])
        numeric["checks"][f"{name}_tabletop_contact"]={"gap_m":round(support_gap,7),"inside_tabletop_xy":fully_xy,
                                                      "passed":abs(support_gap)<1e-5 and fully_xy}
    numeric["checks"]["table_floor"]={"gap_m":table_bbox[0][2],"passed":abs(table_bbox[0][2])<1e-5}
    lane=proposal["assumptions"]["corridor"]["polygon_xy"]
    lane_top=max(p[1] for p in lane)
    numeric["checks"]["table_lane_clearance"]={"y_gap_m":round(table_bbox[0][1]-lane_top,6),
                                               "passed":table_bbox[0][1]>=lane_top}
    numeric["checks"]["east_opening_width"]={"width_m":round(yhigh-ylow,6),
                                            "passed":abs(yhigh-ylow-op["clear_width"])<1e-6}
    numeric["checks"]["no_characters"]={"passed":not any("character" in o.name.lower() or "proxy" in o.name.lower()
                                                        for o in scene.objects)}
    numeric["checks"]["compiled_transforms"]={"passed":all(
        (mesh_objects[k].location-Vector(v["location"])).length<1e-7
        for k,v in expected.items())}
    for name,value in numeric["checks"].items():
        assert value["passed"],f"Geometry check failed: {name}={value}"
    # Save baseline before any render-material mask overrides.
    scene.camera=cameras["main"]
    blend=RUN/"scene.blend"
    assert not blend.exists()
    bpy.ops.wm.save_as_mainfile(filepath=str(blend),check_existing=False)
    images=[]
    for role,cam in cameras.items():
        scene.camera=cam
        images.append({"view":role,"type":"rgb",**render_png(role+".png")})
    # Semantic color-index masks derived from identical evaluated scene meshes;
    # masks are category color previews, not byte-exact integer object-ID masks.
    mask_colors={"room_shell":"#999999","east_door":"#FF9200",
                 "north_table":"#1049CC","paper_stack":"#F7F700",
                 "blue_folder":"#0DC568","key_K":"#FF00AC"}
    material_original={o.name:list(o.data.materials) for o in bpy.data.objects if o.type=="MESH"}
    masks={n:mat("mask:"+n,h,emission=True) for n,h in mask_colors.items()}
    for ob in bpy.data.objects:
        if ob.type=="MESH":
            owner="room_shell" if ob.name.startswith("room_shell:") else ob.name
            colorize(ob,masks[owner])
    scene.cycles.samples=1
    for role,cam in cameras.items():
        scene.camera=cam
        images.append({"view":role,"type":"semantic_color_mask",**render_png(role+"-mask.png")})
    for name,materials in material_original.items():
        obj=bpy.data.objects[name]
        obj.data.materials.clear()
        for mat_orig in materials:obj.data.materials.append(mat_orig)
    # Fresh load from the saved file within this leased MCP Blender (not a separate process).
    bpy.ops.wm.open_mainfile(filepath=str(blend))
    sc=bpy.context.scene
    assert sc.get("war96_compiled_sha256")==sha(RUN/"compiled-scene.json")
    mesh_byid={o.get("war96_id"):o for o in sc.objects if o.type=="MESH" and "war96_id" in o}
    assert set(expected).issubset(set(mesh_byid))
    assert all((mesh_byid[k].location-Vector(v["location"])).length<1e-7 for k,v in expected.items())
    out={"status":"BUILT_RENDERED_REOPENED","blender_version":bpy.app.version_string,
         "render":{"engine":"CYCLES","device":"CPU","samples_rgb":5,"samples_mask":1,"resolution":[640,400]},
         "scene_id":proposal["scene_id"],"proposal_sha256":sha(RUN/"proposal.json"),
         "compiled_sha256":sha(RUN/"compiled-scene.json"),"blend_sha256":sha(blend),
         "mesh_objects":sorted(o.name for o in sc.objects if o.type=="MESH"),
         "compiled_ids":sorted(expected),"images":images,
         "numeric":numeric,
         "reopen_same_mcp_session":True,"reopen_separate_process":False,
         "limits":["Procedural proxy manifest is not 3D production ready manifest",
                   "Real mesh support uses explicit analytical checks, not full production geometry_checks.py",
                   "Semantic masks use emission color, not pixel-exact object-index pass",
                   "No human visual review or photographed image proposal","No candidate change diff performed"]}
    write_new("scene-build-report.json",out)
    print("WAR96_MCP_BUILT_RENDERED_REOPENED",json.dumps({"view_count":len(images),"checks":list(numeric["checks"]),
        "scene_sha256":out["blend_sha256"]},ensure_ascii=False),flush=True)

if __name__=="__main__":
    main()
