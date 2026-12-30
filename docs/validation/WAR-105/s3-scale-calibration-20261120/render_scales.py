"""WAR-105 S3: compare human proxy scale on the SAME 3DGS under frozen A/B cameras.
No source edits, no AI generation. Three prior scale candidates + legacy uncalibrated comparator.
Build actual neutral Principled BSDF human mesh and keep editable candidate .blend.
"""
import bpy, os, json, time, traceback
from pathlib import Path
from mathutils import Vector

HERE=Path(__file__).resolve().parent
OUT=r"I:\BlenderAssets\Incoming\WAR105-s3-scale-calibration-20261120"
os.makedirs(OUT,exist_ok=True)
report={"startUnix":time.time(),"status":"STARTED","blender":bpy.app.version_string,"frames":[],"unitsPerMeterCandidates":[0.35,0.45,0.55,1.0],"legacy":1.0,
        "positions":{"left":(-1.03,.65,-.71),"right":(-.54,.80,-.68)},
        "cameras":{"A":{"pos":(2,-2,1.65),"aim":(-3,1.5,0),"lens":28},"B":{"pos":(2.5,-2.8,1.8),"aim":(-3,1.5,0),"lens":26}}}
def record(): (HERE/"render_report.json").write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf8')
try:
 scene=bpy.context.scene
 assert len([o for o in scene.objects if o.type=="POINTCLOUD"])==1
 assert len(next(o.data for o in scene.objects if o.type=="POINTCLOUD").points)==1801850
 scene.render.engine='BLENDER_EEVEE'
 scene.render.resolution_x=960
 scene.render.resolution_y=540
 scene.render.resolution_percentage=100
 scene.render.image_settings.file_format='PNG'
 scene.view_settings.view_transform='Standard'
 if scene.world is None: scene.world=bpy.data.worlds.new("GS_Calibration_Neutral_World")
 scene.world.use_nodes=True
 background=scene.world.node_tree.nodes.get('Background')
 if background:
  background.inputs['Color'].default_value=(.68,.70,.69,1)
  background.inputs['Strength'].default_value=.8
 for ob in list(scene.objects):
  if ob.name.startswith('ACTOR_') or ob.name.startswith('CALIB_'):
   bpy.data.objects.remove(ob,do_unlink=True)
   continue
  if ob.name.startswith('PROXY_'): ob.hide_render=True
 # Do not turn GS radiance into physical lit material; this light affects only proxy.
 bpy.ops.object.light_add(type='AREA',location=(-1.0,-.7,4.0))
 lamp=bpy.context.object;lamp.name='CALIB_SOFT_KEY_LIGHT';lamp.data.energy=330.;lamp.data.shape='DISK';lamp.data.size=5.0
 aim=Vector((-1.2,.7,-.4));lamp.rotation_euler=(aim-lamp.location).to_track_quat('-Z','Y').to_euler()
 def mat(name,rgb):
  m=bpy.data.materials.new(name);m.use_nodes=True
  shader=m.node_tree.nodes.get('Principled BSDF')
  shader.inputs['Base Color'].default_value=(*rgb,1)
  shader.inputs['Roughness'].default_value=.72
  shader.inputs['Metallic'].default_value=0
  return m
 tunic=mat("CALIB_PBR_Fabric_DarkGrey",(.39,.42,.41))
 face=mat("CALIB_PBR_Head_LightGrey",(.58,.60,.56))
 limb=mat("CALIB_PBR_Limbs_Slate",(.28,.33,.34))
 def cube(name,position,dims,material):
  bpy.ops.mesh.primitive_cube_add(size=1,location=position)
  ob=bpy.context.object;ob.name=name
  ob.dimensions=dims
  bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
  ob.data.materials.append(material)
  return ob
 def sphere(name,position,radius,material):
  bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=radius,location=position)
  ob=bpy.context.object;ob.name=name;ob.data.materials.append(material)
  for p in ob.data.polygons:p.use_smooth=True
  return ob
 def clear_actor():
  for ob in list(scene.objects):
   if ob.name.startswith("CALIB_HUMAN_"):bpy.data.objects.remove(ob,do_unlink=True)
 def make_actor(p,height):
  x,y,z=p;s=height/1.73
  def pos(dx,dy,dz):return (x+s*dx,y+s*dy,z+s*dz)
  parts=[
   cube("CALIB_HUMAN_Torso",pos(0,0,1.05),(.4*s,.23*s,.68*s),tunic),
   sphere("CALIB_HUMAN_Head",pos(0,0,1.53),.20*s,face),
   cube("CALIB_HUMAN_LeftLeg",pos(-.11,0,.38),(.14*s,.19*s,.76*s),limb),
   cube("CALIB_HUMAN_RightLeg",pos(.11,0,.38),(.14*s,.19*s,.76*s),limb),
   cube("CALIB_HUMAN_LeftArm",pos(-.29,0,1.00),(.14*s,.18*s,.62*s),limb),
   cube("CALIB_HUMAN_RightArm",pos(.29,0,1.00),(.14*s,.18*s,.62*s),limb)
  ]
  return parts
 camera=scene.camera
 def set_cam(kind):
  spec=report['cameras'][kind]
  camera.location=spec["pos"]
  camera.rotation_euler=(Vector(spec["aim"])-camera.location).to_track_quat('-Z','Y').to_euler()
  camera.data.type='PERSP';camera.data.lens=spec["lens"]
 def render(name,info):
  scene.render.filepath=str(HERE/(name+".png"))
  t=time.perf_counter();bpy.ops.render.render(write_still=True)
  dt=round(time.perf_counter()-t,3)
  o={"name":name,"renderSeconds":dt,**info}
  report["frames"].append(o);print("SCALE_FRAME",name,dt,flush=True)
 # One baseline for camera A/B and both walkable candidates and four sizes.
 for site,foot in report["positions"].items():
  for camname in ("A","B"):
   set_cam(camname)
   for unitsPerMeter in [0.35,0.45,0.55,1.0]:
    clear_actor()
    h=1.73*unitsPerMeter
    actor=make_actor(foot,h)
    scene["calibrationStatus"]="B_PRIOR_UNREVIEWED"
    scene["candidateUnitsPerMeter"]=unitsPerMeter
    scene["actorHeightTargetMeters_ASSUMED"]=1.73
    scene["actorHeightBU"]=h
    name=f"{site}_{camname}_scale_{int(unitsPerMeter*100):03d}"
    render(name,{"site":site,"camera":camname,"unitsPerMeter":unitsPerMeter,
                  "actorHeightBU":round(h,5),"footXYZ":foot})
 # Non-production file retains middle prior candidate and two cameras can be adjusted.
 clear_actor()
 parts=make_actor(report["positions"]["left"],1.73*.45)
 set_cam("A")
 scene["calibrationStatus"]="B_PRIOR_UNREVIEWED"
 scene["candidateUnitsPerMeter"]=.45
 scene["scaleMetersKnown"]=False
 scene["actorHeightTargetMeters_ASSUMED"]=1.73
 scene["actorHeightBU"]=1.73*.45
 saved=os.path.join(OUT,"WAR105_S3_scale_0p45_UNAPPROVED.blend")
 bpy.ops.wm.save_as_mainfile(filepath=saved,compress=True)
 report["blendPath"]=saved
 report["status"]="PASS_RENDER_ONLY_UNAPPROVED_SCALE"
except Exception:
 report["status"]="ERROR";report["error"]=traceback.format_exc();traceback.print_exc()
finally:
 report["totalElapsedSeconds"]=round(time.time()-report["startUnix"],3)
 record()
 print("S3_RESULT",report["status"],flush=True)
if report["status"]!="PASS_RENDER_ONLY_UNAPPROVED_SCALE":raise SystemExit(2)
