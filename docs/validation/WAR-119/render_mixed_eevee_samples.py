# WAR-119 P0-A: EEVEE 3DGS + animated proxies 64/32/16 sample A/B.
# Only in-memory modifications; never save source .blend.
import bpy,json,time,traceback,math
from pathlib import Path
from datetime import datetime,timezone
BASE=Path("I:/BlenderAssets/Incoming/WAR116-camera-p0-20261122")
SOURCE=BASE/"WAR116_Studio11_AutoCamOrbit75_141f.blend"
OUT=BASE/"WAR119-EEVEE-mixed-64-32-16-20261122"
OUT.mkdir(parents=True,exist_ok=True)
REC=OUT/"receipt.json"
T0=time.monotonic()
info={"job":"WAR-119","startUtc":datetime.now(timezone.utc).isoformat(),
 "source":str(SOURCE),"blender":bpy.app.version_string,"status":"SETUP",
 "passes":[],"resolution":[1920,1080],"frames":[71,80],"fps":24}
def material(name,rgb):
 m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1)
 m.use_nodes=True;n=m.node_tree.nodes;n.clear()
 em=n.new("ShaderNodeEmission");em.inputs["Color"].default_value=(*rgb,1)
 out=n.new("ShaderNodeOutputMaterial")
 m.node_tree.links.new(em.outputs["Emission"],out.inputs["Surface"])
 return m
def part(root,name,kind,radius,xyz,mat):
 if kind=="body":bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=radius,depth=1.12)
 else:bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=radius)
 o=bpy.context.object;o.name=name;o.parent=root;o.location=xyz
 o.data.materials.append(mat)
 return o
def actor(label,rgb,start,end,angle):
 root=bpy.data.objects.new("WAR119_Actor_"+label,None)
 bpy.context.scene.collection.objects.link(root)
 body=material("WAR119_"+label+"_Emission",rgb)
 front=material("WAR119_"+label+"_Facing",(.95,.98,.08))
 part(root,label+"_Body","body",.21,(0,0,.72),body)
 part(root,label+"_Head","head",.19,(0,0,1.45),body)
 part(root,label+"_Facing","head",.085,(0,-.20,1.45),front)
 root.location=start;root.rotation_euler.z=angle
 root.keyframe_insert(data_path="location",frame=71)
 root.keyframe_insert(data_path="rotation_euler",frame=71)
 root.location=end;root.rotation_euler.z=angle+math.radians(20)
 root.keyframe_insert(data_path="location",frame=80)
 root.keyframe_insert(data_path="rotation_euler",frame=80)
 return root
try:
 assert Path(bpy.data.filepath).resolve()==SOURCE.resolve()
 assert not REC.exists(),"prior output exists, don't overwrite"
 s=bpy.context.scene
 assert s.camera and s.camera.name=="AutoCam_Rig01_Camera_Baked"
 assert len(bpy.data.objects["Studio11_Gaussian_5M"].data.points)==5000000
 assert s.render.engine=="BLENDER_EEVEE" and s.eevee.taa_render_samples==64
 p1=actor("A_CYAN",(.10,.85,1),(2.0,-1.78,0),(2.30,-1.78,0),0)
 p2=actor("B_ORANGE",(1,.25,.08),(2.89,-1.18,0),(2.59,-1.18,0),math.pi)
 bpy.ops.mesh.primitive_cube_add(size=1,location=(3.05,-1.75,.35))
 prop=bpy.context.object;prop.name="WAR119_Proxy_Prop_Cube"
 prop.scale=(.36,.36,.7)
 prop.data.materials.append(material("WAR119_Prop_Emission",(.12,.94,.34)))
 info["proxies"]=[p1.name,p2.name,prop.name]
 s.render.resolution_x=1920;s.render.resolution_y=1080
 s.render.resolution_percentage=100
 s.render.image_settings.file_format="PNG"
 s.render.image_settings.color_mode="RGBA"
 s.render.image_settings.color_depth="8"
 s.render.image_settings.compression=18
 s.render.film_transparent=False
 s.frame_start=71;s.frame_end=80;s.render.fps=24
 info["status"]="RENDERING"
 REC.write_text(json.dumps(info,ensure_ascii=False,indent=2),encoding="utf8")
 for label,samples in (("s64",64),("s32",32),("s16",16),("s64_repeat",64)):
  dest=OUT/label
  assert not dest.exists()
  dest.mkdir()
  s.eevee.taa_render_samples=samples
  assert s.eevee.taa_render_samples==samples
  s.render.filepath=str(dest/"mixed_")
  print("WAR119_START",label,samples,flush=True)
  t=time.monotonic()
  bpy.ops.render.render(animation=True)
  dt=time.monotonic()-t
  imgs=sorted(dest.glob("mixed_*.png"))
  assert [int(f.stem[-4:]) for f in imgs]==list(range(71,81))
  assert all(f.stat().st_size>10000 for f in imgs)
  entry={"pass":label,"samples":samples,"frames":[71,80],
         "count":10,"renderSeconds":round(dt,3),
         "avgSecPerFrame":round(dt/10,4),
         "totalBytes":sum(f.stat().st_size for f in imgs)}
  info["passes"].append(entry)
  REC.write_text(json.dumps(info,ensure_ascii=False,indent=2),encoding="utf8")
  print("WAR119_PASS_OK",json.dumps(entry),flush=True)
 info["status"]="PASS";info["totalSeconds"]=round(time.monotonic()-T0,3)
 print("WAR119_MIXED_AB_PASS",json.dumps(info,ensure_ascii=False),flush=True)
except Exception:
 info["status"]="FAILED";info["error"]=traceback.format_exc()
 print("WAR119_MIXED_AB_FAILED",info["error"],flush=True)
 raise
finally:
 info["endUtc"]=datetime.now(timezone.utc).isoformat()
 REC.write_text(json.dumps(info,ensure_ascii=False,indent=2),encoding="utf8")
