"""WAR96 X1 C1: A1 image ROI/proportions -> independent Blender proxy scaffold.
Two explicit stages: IMAGE_OBSERVED (door on same rear wall/no key) and
SCRIPT_RECONCILED (north table/east door/one K, all edits tracked).
Not a model-generated room; CPU via isolated existing Blender MCP only.
"""
import bpy
import hashlib,json,math,shutil,tempfile
from pathlib import Path
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
PLAN=ROOT/"consistency-scaffold-proposal.json"
S=json.loads(PLAN.read_text(encoding="utf8"))
SOURCE=ROOT.parent/"image-guided-a1/execution_01/output-00.png"
SOURCE_SHA=S["source_image_sha256"]
def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert digest(SOURCE)==SOURCE_SHA
assert S["coordinate_contract"]["room_estimate_m"]==[5,4,2.8]
assert {x["id"] for x in S["observed_rois_px"]}==set(S["image_guess_proxies"])
assert not (ROOT/"run2_proxy_r3").exists() and not (ROOT/"run3_fused_r3").exists(),"Do not overwrite versioned results"
assert set(o.name for o in bpy.data.objects)<={"Cube","Light","Camera"},"Not a fresh isolated Blender pool instance."
def write_new(p,obj):
    assert not p.exists()
    p.write_text(json.dumps(obj,ensure_ascii=False,indent=2,sort_keys=True)+"\n",encoding="utf8")
def rgba(hexcode):
    h=hexcode.strip("#");return tuple(int(h[x:x+2],16)/255 for x in (0,2,4))+(1,)
def mat(name,col):
    m=bpy.data.materials.new(name)
    m.diffuse_color=rgba(col);m.use_nodes=True
    bsdf=m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value=rgba(col)
    bsdf.inputs["Roughness"].default_value=0.85
    return m
def mesh_blocks(name,blocks,material,kind="observed"):
    vs=[];fs=[]
    for x0,x1,y0,y1,z0,z1 in blocks:
        assert x1>x0 and y1>y0 and z1>z0
        k=len(vs)
        vs.extend([(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),
                   (x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)])
        fs.extend([tuple(k+i for i in q) for q in [(0,3,2,1),(4,5,6,7),
                   (0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]])
    mesh=bpy.data.meshes.new(name+"-mesh")
    mesh.from_pydata(vs,[],fs);mesh.update()
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(material)
    ob["war96_x1_id"]=name
    ob["war96_x1_provenance"]=kind
    return ob
def box(name,center,size,material,kind="observed"):
    x,y,z=center; sx,sy,sz=size
    return mesh_blocks(name,[(x-sx/2,x+sx/2,y-sy/2,y+sy/2,z,z+sz)],material,kind)
def aim(name,loc,target,ortho=False):
    dat=bpy.data.cameras.new(name)
    cam=bpy.data.objects.new(name,dat);bpy.context.collection.objects.link(cam)
    cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat("-Z","Y").to_euler()
    if ortho:
        dat.type="ORTHO";dat.ortho_scale=6.0
    else:dat.lens=33
    return cam
def snapshot():
    return {o.name:{"position":[round(float(x),6) for x in o.location],
                    "vertex_count":len(o.data.vertices),
                    "role":o.get("war96_x1_provenance")} for o in bpy.context.scene.objects if o.type=="MESH"}
def reset_scene(route):
    for o in list(bpy.data.objects):bpy.data.objects.remove(o,do_unlink=True)
    sc=bpy.context.scene
    sc["WAR96_X1_route"]=route
    sc["WAR96_X1_source_image_sha256"]=SOURCE_SHA
    sc["WAR96_X1_plan_sha256"]=digest(PLAN)
    sc["WAR96_X1_note"]="heuristic proxy, NOT metric image-to-3D reconstruction"
    sc.render.engine="CYCLES";sc.cycles.device="CPU";sc.cycles.samples=3
    sc.cycles.use_denoising=False
    sc.render.threads_mode="FIXED";sc.render.threads=2
    sc.render.resolution_x=720;sc.render.resolution_y=450;sc.render.resolution_percentage=100
    sc.render.image_settings.file_format="PNG";sc.render.image_settings.color_mode="RGB"
    sc.render.film_transparent=False
    sc.view_settings.view_transform="Standard";sc.view_settings.look="Medium High Contrast"
    sc.view_settings.exposure=-1.1
    world=bpy.data.worlds.new("WAR96-X1-world-"+route);world.use_nodes=True
    bg=world.node_tree.nodes.get("Background");bg.inputs["Strength"].default_value=0.65
    bg.inputs["Color"].default_value=(0.8,0.83,0.86,1)
    sc.world=world
    light_data=bpy.data.lights.new("WAR96-X1-key","AREA")
    light=bpy.data.objects.new("WAR96-X1-area-light",light_data)
    bpy.context.collection.objects.link(light);light.location=(0.5,-1.0,2.6)
    light_data.energy=100;light_data.shape="DISK";light_data.size=3
    return sc
def build(route):
    fusion=route=="script_reconciled"
    sc=reset_scene(route)
    c={
        "wall":mat(route+"-walls","#C5D0DC"),"floor":mat(route+"-floor","#A2AEB1"),
        "door":mat(route+"-door","#ADB59B"),"doorframe":mat(route+"-doorframe","#6F7781"),
        "table":mat(route+"-table","#927D69"),"chair":mat(route+"-chair","#303A45"),
        "cabinet":mat(route+"-cabinet","#B3A48D"),"shelf":mat(route+"-shelf","#CEC1A7"),
        "paper":mat(route+"-paper","#F8F1E2"),"blue":mat(route+"-blue","#306ABC"),
        "key":mat(route+"-key","#DCC463")}
    roomw,roomd,roomh=S["coordinate_contract"]["room_estimate_m"]
    assert roomw==5 and roomd==4
    mesh_blocks("room_floor",[(-2.5,2.5,-2,2,-0.12,0)],c["floor"],"scale_assumption")
    wallt=.11
    # All scenes include only 3 walls, deliberate near-south cutaway to see the interior.
    mesh_blocks("room_west",[(-2.55,-2.45,-2,2,0,roomh)],c["wall"],"inferred_hidden")
    if fusion:
        # Back wall now unbroken; right/east wall contains door.
        mesh_blocks("room_back_north",[(-2.5,2.5,1.945,2.055,0,roomh)],c["wall"],"script_north")
        cy=-0.48; a=cy-.45;b=cy+.45
        mesh_blocks("room_east",[(2.445,2.555,-2,a,0,roomh),
                                 (2.445,2.555,b,2,0,roomh),
                                 (2.445,2.555,a,b,2.05,roomh)],c["wall"],"script_east")
        mesh_blocks("east_door",[(2.425,2.445,a,b,0,2.05)],c["door"],"script_corrected")
        mesh_blocks("east_door_frame",[(2.42,2.45,a-.055,a,0,2.1),
                                       (2.42,2.45,b,b+.055,0,2.1),
                                       (2.42,2.45,a,b,2.05,2.11)],c["doorframe"],"script_corrected")
        door_wall="east"
        table_center=[-0.48,1.60,0]
    else:
        # Deliberately preserve visual conflict: door same BACK wall as the table.
        cx=S["image_guess_proxies"]["door"]["center_axis_m"];a=cx-.45;b=cx+.45
        mesh_blocks("room_back_north",[(-2.5,a,1.945,2.055,0,roomh),
                 (b,2.5,1.945,2.055,0,roomh),
                 (a,b,1.945,2.055,2.05,roomh)],c["wall"],"image_observed_same_wall")
        mesh_blocks("room_east",[(2.445,2.555,-2,2,0,roomh)],c["wall"],"inferred_hidden")
        mesh_blocks("rear_door",[(a,b,1.915,1.945,0,2.05)],c["door"],"image_observed_same_wall")
        mesh_blocks("rear_door_frame",[(a-.055,a,1.92,1.95,0,2.1),
                                       (b,b+.055,1.92,1.95,0,2.1),
                                       (a,b,1.92,1.95,2.05,2.11)],c["doorframe"],"image_observed_same_wall")
        door_wall="same_back_wall_as_table"
        table_center=S["image_guess_proxies"]["table"]["center_xyz_m"]
    # Furniture footprint & scale are inferred from IMAGE plus assumed standard sizes, not measured.
    table_size=S["image_guess_proxies"]["table"]["size_xyz_m"]
    tx,ty,_=table_center; sx,sy,ht=table_size
    blocks=[(tx-sx/2,tx+sx/2,ty-sy/2,ty+sy/2,ht-0.065,ht)]
    for signx in (-1,1):
        for signy in (-1,1):
            px=tx+signx*(sx/2-.09);py=ty+signy*(sy/2-.08)
            blocks.append((px-.04,px+.04,py-.04,py+.04,0,ht-.065))
    mesh_blocks("north_table",blocks,c["table"],"image_size_script_wall" if fusion else "image_based_heuristic")
    chair=S["image_guess_proxies"]["chair"]
    x,y,_=chair["center_xyz_m"];sw,sd,sh=chair["size_xyz_m"]
    blocks=[(x-sw*.48,x+sw*.48,y-sd*.48,y+sd*.48,0.44,0.49),
            (x-sw*.48,x+sw*.48,y+sd*.37,y+sd*.48,0.48,sh)]
    for side_x in (-1,1):
        for side_y in (-1,1):
            px=x+side_x*sw*.41;py=y+side_y*sd*.39
            blocks.append((px-.025,px+.025,py-.025,py+.025,0,.48))
    mesh_blocks("visitor_chair",blocks,c["chair"],"image_based_heuristic")
    cabinet=S["image_guess_proxies"]["cabinet"]
    box("west_cabinet",cabinet["center_xyz_m"],cabinet["size_xyz_m"],c["cabinet"],"image_based_heuristic")
    shelf=S["image_guess_proxies"]["shelf"]
    x,y,z=shelf["center_xyz_m"];sw,sd,sh=shelf["size_xyz_m"]
    parts=[]
    for zbottom in (0.05,.48,.96,1.52):
        parts.append((x-sw/2,x+sw/2,y-sd/2,y+sd/2,zbottom,zbottom+.06))
    for xx in (x-sw/2+.026,x+sw/2-.026):
        parts.append((xx-.03,xx+.03,y-sd/2,y+sd/2,0,sh))
    mesh_blocks("west_shelf",parts,c["shelf"],"image_based_heuristic")
    for item in ["documents","blue_folder"]:
        record=S["image_guess_proxies"][item];off=record["offset_local_xyz_m"];sz=record["size_xyz_m"]
        box(item,[tx+off[0],ty+off[1],ht],sz,c["paper" if item=="documents" else "blue"],"image_observed_support")
    if fusion:
        # Key not seen in the image. Add exactly one only as screenplay-required proxy.
        mesh_blocks("key_K",[
            (tx+.68,tx+.76,ty+.16,ty+.22,ht,ht+.017),
            (tx+.74,tx+.86,ty+.18,ty+.2,ht,ht+.017),
            (tx+.80,tx+.82,ty+.15,ty+.20,ht,ht+.017),
            ],c["key"],"script_only_not_visible_in_A1")
    cameras={
        "front":aim("camera_front",[0,-5.2,2.7],[0,.7,1.1]),
        "reverse":aim("camera_reverse",[.15,4.8,2.85],[0,.45,.82]),
        "top":aim("camera_top",[0,0,7.5],[0,0,0],True),
        "side":aim("camera_side",[4.7,-1.25,3.3],[-.1,.65,1.0]),
    }
    # Reverse camera outside the north wall will use cutaway (wall hidden in render);
    # geometry remains present/stored, not edited.
    sc.camera=cameras["front"]
    bpy.context.view_layer.update()
    actual=snapshot()
    assert ("key_K" in actual)==fusion
    assert ("rear_door" in actual)==(not fusion)
    assert ("east_door" in actual)==fusion
    assert {"north_table","visitor_chair","west_cabinet","west_shelf","documents","blue_folder"}.issubset(actual)
    assert max(o.name.count("key_K") for o in sc.objects)==1 if fusion else True
    assert len(cameras)==4
    return sc,cameras,actual,door_wall
def render(outfile):
    p=ROOT/subdir/outfile
    assert not p.exists()
    temp=Path(tempfile.gettempdir())/("war96_x1_"+subdir+"_"+outfile)
    sc=bpy.context.scene;sc.render.filepath=str(temp)
    bpy.ops.render.render(write_still=True)
    assert temp.is_file() and temp.stat().st_size>250
    shutil.copyfile(temp,p);temp.unlink()
    return {"file":outfile,"bytes":p.stat().st_size,"sha256":digest(p)}
def do_depth(sc):
    # Blender 5.0+ removed Scene.node_tree / CompositorNodeComposite.
    # A standalone node-group's Image output is the scene compositor output.
    tree=bpy.data.node_groups.new("WAR96-X1-depth-0-12", "CompositorNodeTree")
    tree.interface.new_socket(name="Image",in_out="OUTPUT",socket_type="NodeSocketColor")
    rl=tree.nodes.new("CompositorNodeRLayers")
    mapper=tree.nodes.new("ShaderNodeMapRange")
    mapper.inputs["From Min"].default_value=0
    mapper.inputs["From Max"].default_value=12
    mapper.inputs["To Min"].default_value=1
    mapper.inputs["To Max"].default_value=0
    mapper.use_clamp=True
    out=tree.nodes.new("NodeGroupOutput")
    tree.links.new(rl.outputs["Depth"],mapper.inputs["Value"])
    tree.links.new(mapper.outputs["Value"],out.inputs["Image"])
    sc.compositing_node_group=tree
    sc.render.use_compositing=True
def main():
    global subdir
    all_reports=[]
    for fusion,subdir,route in [(False,"run2_proxy_r3","image_observation"),
                                (True,"run3_fused_r3","script_reconciled")]:
        folder=ROOT/subdir;folder.mkdir(parents=True,exist_ok=False)
        sc,cameras,objects,door_wall=build(route)
        blend=folder/"scene.blend"
        assert not blend.exists()
        bpy.ops.wm.save_as_mainfile(filepath=str(blend),check_existing=False)
        assert blend.is_file()
        # Diagnostic cut-away rules are per camera, not persistent changes in the saved .blend.
        images=[]
        for name,cam in cameras.items():
            sc.camera=cam
            back_wall=bpy.data.objects.get("room_back_north")
            back_door=bpy.data.objects.get("rear_door")
            back_frame=bpy.data.objects.get("rear_door_frame")
            for o in [back_wall,back_door,back_frame]:
                if o:o.hide_render=(name=="reverse")
            sc.render.use_compositing=False
            sc.cycles.samples=3
            sc.render.image_settings.color_mode="RGB"
            sc.view_settings.view_transform="Standard"
            images.append({"camera":name,"pass":"rgb",**render(name+"-rgb.png")})
            sc.view_layers[0].use_pass_z=True
            do_depth(sc)
            sc.cycles.samples=1
            sc.render.image_settings.color_mode="BW"
            sc.view_settings.view_transform="Raw"
            images.append({"camera":name,"pass":"z_clamped_0_12",**render(name+"-depth.png")})
        # Reopen original saved blend; validate identities persisted.
        bpy.ops.wm.open_mainfile(filepath=str(blend))
        reloaded=snapshot()
        assert reloaded==objects,"Saved .blend object state drifted after reopen"
        write_new(folder/"scene-report.json",{
            "status":"CPU_PROXY_SINGLE_WORLD_MULTI_VIEW_VERIFIED",
            "route":route,"scene_blend_sha256":digest(blend),
            "proposed_image_sha256":SOURCE_SHA,"scaffold_plan_sha256":digest(PLAN),
            "blender_version":bpy.app.version_string,
            "is_true_image_to_3d_model":False,
            "image_pixel_depth_model_used":False,
            "all_object_geometry_stable_for_view_renders":True,
            "same_mcp_session_reopen_verified":True,
            "north_east_binding":"script_only" if fusion else "undefined_from_image",
            "door_wall":door_wall,
            "key_K":{"included":fusion,"source":"script_only" if fusion else "not_observed"},
            "objects":objects,"images":images,
            "render":{"engine":"CYCLES","device":"CPU","samples_rgb":3,"samples_depth":1,
                      "resolution":[720,450],"depth_white_near_black_far_mapped_range":[0,12],
                      "depth_units":"assumed_blender_units_not_metric_reconstruction",
                      "reverse_view_cutaway":"back north wall/door hidden at render only"},
            "source_of_box_positions":"manual approximate image ROIs and heuristic size hypotheses",
            "known_limits":["Positions not calibrated from inferred DA3 pixel depth",
                            "Hidden faces/whole room from single photo unverified",
                            "No user approval of dimensions or hard spatial correctness",
                            "No people or rig or H3"]}
        )
        all_reports.append(route)
        print("WAR96_X1_STAGE_OK",route,len(objects),len(images),flush=True)
    print("WAR96_X1_PROXY_SCENES_CREATED",all_reports,flush=True)
if __name__=="__main__":main()
