"""WAR-105 S5: draft double-person path and speeds, no H3.
Run Blender: --python preview_dual_walk.py -- preflight|previews
"""
import bpy,math,time,sys,traceback,json
from pathlib import Path
from mathutils import Vector
HERE=Path(__file__).resolve().parent
OUT=Path(r"I:\BlenderAssets\Incoming\WAR105-s5-walk-follow-20261121")
OUT.mkdir(parents=True,exist_ok=True)
mode=sys.argv[sys.argv.index("--")+1] if "--" in sys.argv else "preflight"
assert mode in ["preflight","previews"]
fps=24;N=144;height=1.73*.45;distance=.45
path=[(-.824,.677,-.720),(-.972,.782,-.663),(-1.009,1.071,-.678),
      (-1.298,1.374,-.610),(-1.790,1.862,-.564),(-1.789,2.113,-.396)]
speeds={"slow":.16,"normal":.20,"brisk":.24}
accum=[0.]
for p,q in zip(path,path[1:]):accum.append(accum[-1]+(Vector(q)-Vector(p)).length)
length=accum[-1]
assert length>.45+6*.24
def sample(d):
 d=max(0,min(d,length))
 for i in range(1,len(path)):
  if d<=accum[i]:
   return Vector(path[i-1]).lerp(Vector(path[i]),(d-accum[i-1])/(accum[i]-accum[i-1]))
 return Vector(path[-1])
def tang(d):
 v=sample(d+.025)-sample(d-.025);v.z=0
 return v.normalized()
def mat(name,rgb):
 m=bpy.data.materials.new(name);m.use_nodes=True
 n=m.node_tree.nodes.get("Principled BSDF");n.inputs["Base Color"].default_value=(*rgb,1)
 n.inputs["Roughness"].default_value=.8
 return m
def meshcube(name,root,loc,size,m):
 bpy.ops.mesh.primitive_cube_add(size=1)
 o=bpy.context.object;o.name=name;o.parent=root;o.location=loc;o.dimensions=size
 o.data.materials.append(m);return o
def human(label,rgb):
 s=height/1.73
 root=bpy.data.objects.new(label+"_ROOT",None);bpy.context.scene.collection.objects.link(root)
 root.empty_display_type="PLAIN_AXES"
 coat=mat(label+"_COAT",rgb);legs=mat(label+"_PANTS",(.18,.23,.25));face=mat(label+"_FACE",(.66,.57,.46))
 parts=[meshcube(label+"_TORSO",root,(0,0,1.05*s),(.4*s,.24*s,.66*s),coat)]
 bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=.18*s)
 head=bpy.context.object;head.name=label+"_HEAD";head.parent=root;head.location=(0,0,1.53*s)
 head.data.materials.append(face);parts.append(head)
 for nm,dx,dz,m in [("LL",-.11,.38,legs),("RL",.11,.38,legs),("LA",-.29,1.00,coat),("RA",.29,1.00,coat)]:
  dims=(.14*s,.19*s,(.76 if nm in ("LL","RL") else .62)*s)
  parts.append(meshcube(label+"_"+nm,root,(dx*s,0,dz*s),dims,m))
 return root,parts
sc=bpy.context.scene
report={"mode":mode,"status":"pending","pathPoints":path,"lengthBU":length,"speedsBUperSec":speeds,
        "followerGapBU":distance,"assumedHeightBU":height,"scaleStatus":"UNAPPROVED","shots":{}}
try:
 gs=[o for o in sc.objects if o.type=="POINTCLOUD"];assert len(gs)==1 and len(gs[0].data.points)==1801850
 for o in sc.objects:
  if o.name.startswith(("ACTOR_","PROXY_","CALIB_")):o.hide_render=True
 sc.frame_start=1;sc.frame_end=N;sc.render.fps=fps
 sc.render.engine="BLENDER_EEVEE"
 sc.render.resolution_x=960 if mode=="preflight" else 640
 sc.render.resolution_y=540 if mode=="preflight" else 360
 sc.render.resolution_percentage=100
 sc.render.image_settings.file_format="PNG"
 if not sc.world:sc.world=bpy.data.worlds.new("S5_world")
 sc.world.use_nodes=True
 light=bpy.data.lights.new("S5_AREA","AREA");light.energy=300;light.shape="DISK";light.size=4
 lamp=bpy.data.objects.new("S5_LAMP",light);sc.collection.objects.link(lamp)
 lamp.location=(.5,-.5,3.5);lamp.rotation_euler=(Vector((-1.,1.,-.3))-lamp.location).to_track_quat("-Z","Y").to_euler()
 camdata=bpy.data.cameras.new("S5_36mm");camdata.lens=36;camdata.sensor_width=36
 camera=bpy.data.objects.new("S5_CAMERA",camdata);sc.collection.objects.link(camera)
 aim=bpy.data.objects.new("S5_LOOK",None);sc.collection.objects.link(aim)
 con=camera.constraints.new("TRACK_TO");con.target=aim;con.track_axis="TRACK_NEGATIVE_Z";con.up_axis="UP_Y"
 sc.camera=camera
 for label,speed in speeds.items():
  lead,lead_parts=human("S5_"+label+"_LEAD",(.46,.28,.21))
  follow,follow_parts=human("S5_"+label+"_FOLLOW",(.12,.34,.37))
  opts={"speedBUperS":speed,"speedMetersPerS_conditional_045":round(speed/.45,3),
        "frames":[],"leadOffsetBU":distance};report["shots"][label]=opts
  frames=sorted(set(list(range(1,145,4))+[144]))
  for f in frames:
   t=(f-1)/fps
   for root,parts,d,phase,side in [(lead,lead_parts,distance+speed*t,0.,0),
                                   (follow,follow_parts,speed*t,.6,.19)]:
    pos=sample(d);direction=tang(d);lateral=Vector((direction.y,-direction.x,0))
    root.location=pos+side*lateral
    root.rotation_euler=(0,0,-math.atan2(direction.x,direction.y))
    root.keyframe_insert(data_path="location",frame=f)
    root.keyframe_insert(data_path="rotation_euler",frame=f)
    swing=.20*math.sin(2*math.pi*1.15*t+phase)
    for idx,part in enumerate(parts):
     if idx in (2,5):part.rotation_euler.x=swing
     elif idx in (3,4):part.rotation_euler.x=-swing
     else:continue
     part.keyframe_insert(data_path="rotation_euler",frame=f)
   norm=(f-1)/(N-1)
   camera.location=Vector((1.88,-1.82,1.56)).lerp(Vector((1.43,-1.38,1.51)),norm)
   mid=(sample(distance+speed*t)+sample(speed*t))*.5
   aim.location=mid+Vector((-.09,.10,height*.51))
   camera.keyframe_insert(data_path="location",frame=f)
   aim.keyframe_insert(data_path="location",frame=f)
  if mode=="preflight":
   for f in (1,72,144):
    sc.frame_set(f);target=HERE/f"s5_{label}_{f:04d}.png";sc.render.filepath=str(target)
    tic=time.perf_counter();bpy.ops.render.render(write_still=True)
    opts["frames"].append({"frame":f,"file":str(target),"sec":round(time.perf_counter()-tic,3)})
    print("S5_RENDERED",label,f,flush=True)
  else:
   folder=OUT/label;folder.mkdir(exist_ok=True);framesfolder=folder/"frames";framesfolder.mkdir(exist_ok=True)
   sc.frame_set(1);sc.render.filepath=str(framesfolder/"frame_")
   blend=folder/("S5_"+label+"_DRAFT.blend")
   bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True);opts["blend"]=str(blend)
   tic=time.perf_counter();bpy.ops.render.render(animation=True)
   opts["renderSeconds"]=round(time.perf_counter()-tic,3)
   opts["frameCount"]=len(list(framesfolder.glob("frame_*.png")))
   assert opts["frameCount"]==144
   print("S5_FULL_OK",label,opts["renderSeconds"],flush=True)
  for o in [lead,follow]+lead_parts+follow_parts:bpy.data.objects.remove(o,do_unlink=True)
 report["status"]="PASS"
except Exception:
 report["status"]="ERROR";report["error"]=traceback.format_exc();traceback.print_exc()
finally:
 (HERE/(mode+"_report.json")).write_text(json.dumps(report,ensure_ascii=False,indent=2))
 print("S5_FINISHED",mode,report["status"],flush=True)
if report["status"]!="PASS":raise SystemExit(2)
